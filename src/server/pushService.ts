/**
 * Telefon bildirimleri (kullanıcı 26.12) — abonelik kaydı ve gönderim. Ne zaman ne gönderileceği saf motorda
 * (src/engine/notices.ts). İki tetik: olay anında tek oyuncu (`notifySoon`: maç teklifi / oynanan maç) ve saat başı
 * herkes (`/api/bildirim`, vercel.json cron). Bildirim yan iştir: hatası oyunu asla durdurmaz.
 */
import { after } from "next/server";
import { generateVAPIDKeys, sendNotification } from "web-push";
import { z } from "zod";
import { prisma } from "@/db";
import type { Gender, Weapon } from "@/engine/domain";
import { resolveKit, validateKit } from "@/engine/equipment";
import { dueNotices, isPushEndpoint, NOTICE_TOPICS, type Notice, type NoticeFacts } from "@/engine/notices";
import { activityForDay, DAYS_PER_QUARTER, levelAllowedForCategory, quarterOf } from "@/engine/season";
import { LOCALES, t, type Locale } from "@/i18n";
import { careerQuarter, currentIdentity, loadState, NATIONAL_TEAM_SIZE, newYearGiftOpen, tournamentDisplayName, tournamentHostCity } from "./careerService";
import { serverEventDay, serverEventStartMs, serverWorldDay } from "./world";

const CONTACT = "mailto:lotpgame@gmail.com"; // bildirim servislerinin istediği iletişim adresi (sitede de yayında)
const MAX_DEVICES = 5;
const KEEP_SENT_DAYS = 120; // en uzun ömürlü anahtar bir quarter (84 gün)

// ——— Anahtar ———

let keyCache: { publicKey: string; privateKey: string } | null = null;

async function pushKeys() {
  if (keyCache) return keyCache;
  let row = await prisma.pushKey.findUnique({ where: { id: 1 } });
  if (!row) {
    // Aynı anda iki sunucu üretirse yalnız ilki yazılır; ikisi de yazılanı okur.
    await prisma.pushKey.create({ data: { id: 1, ...generateVAPIDKeys() } }).catch(() => {});
    row = await prisma.pushKey.findUniqueOrThrow({ where: { id: 1 } });
  }
  return (keyCache = { publicKey: row.publicKey, privateKey: row.privateKey });
}

/** İstemcinin abone olurken kullandığı açık anahtar; bildirim tabloları henüz yoksa null (arayüz gizlenir). */
export async function pushPublicKey(): Promise<string | null> {
  try {
    return (await pushKeys()).publicKey;
  } catch {
    return null;
  }
}

// ——— Abonelik ———

const saveSchema = z.object({
  endpoint: z.string().max(1000).refine(isPushEndpoint),
  p256dh: z.string().regex(/^[\w-]{80,100}={0,2}$/),
  auth: z.string().regex(/^[\w-]{16,40}={0,2}$/),
  timeZone: z.string().max(64),
  locale: z.enum(LOCALES as unknown as [Locale, ...Locale[]]),
  muted: z.array(z.enum(NOTICE_TOPICS)).max(NOTICE_TOPICS.length),
});

function hourIn(timeZone: string, nowMs: number): number {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", hourCycle: "h23" }).format(nowMs));
}

/** Bu cihazı oyuncuya bağlar (aynı cihaz tekrar gelirse satır güncellenir). İlk kez açanın telefonuna hoş geldin gider. */
export async function savePushSubscription(input: unknown): Promise<boolean> {
  const parsed = saveSchema.safeParse(input);
  const state = await loadState();
  if (!parsed.success || !state) return false;
  const { endpoint, muted, ...rest } = parsed.data;
  let timeZone = rest.timeZone;
  try {
    hourIn(timeZone, 0);
  } catch {
    timeZone = "UTC";
  }
  const playerId = state.human.id;
  const data = { ...rest, timeZone, muted: [...new Set(muted)].join(","), playerId };
  const row = await prisma.pushSubscription.upsert({ where: { endpoint }, create: { endpoint, ...data }, update: data });
  const old = await prisma.pushSubscription.findMany({ where: { playerId }, orderBy: { id: "desc" }, skip: MAX_DEVICES, select: { id: true } });
  if (old.length > 0) await prisma.pushSubscription.deleteMany({ where: { id: { in: old.map((s) => s.id) } } });
  after(async () => {
    try {
      await deliver(playerId, { key: "hello", text: "hello", topic: "club", url: "/kariyer", ttlSec: 600 }, [row], () => "");
      await notifyPlayers([playerId]);
    } catch {
      /* bildirim yan iştir */
    }
  });
  return true;
}

/** Bu cihazın bildirimlerini kapatır. */
export async function removePushSubscription(endpoint: string): Promise<void> {
  const state = await loadState();
  if (state) await prisma.pushSubscription.deleteMany({ where: { endpoint, playerId: state.human.id } });
}

// ——— Gönderim ———

type Sub = Awaited<ReturnType<typeof prisma.pushSubscription.findMany>>[number];
const nameOf = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`;
const mutedOf = (s: Sub) => new Set(s.muted.split(",").filter(Boolean));

/** Olay anında tek oyuncuya: sayfa yanıtından sonra çalışır, kimseyi bekletmez. */
export function notifySoon(playerId: number): void {
  after(() => notifyPlayers([playerId]).catch(() => {}));
}

/** Saat başı: bildirimi açık herkese bakar. */
export async function notifyEveryone(budgetMs: number): Promise<{ players: number; sent: number }> {
  await prisma.pushSent.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - KEEP_SENT_DAYS * 86_400_000) } } });
  const rows = await prisma.pushSubscription.findMany({ distinct: ["playerId"], select: { playerId: true }, orderBy: { playerId: "asc" } });
  return { players: rows.length, sent: await notifyPlayers(rows.map((r) => r.playerId), Date.now() + budgetMs) };
}

async function notifyPlayers(ids: number[], deadline = Infinity): Promise<number> {
  let sent = 0;
  for (let i = 0; i < ids.length && Date.now() < deadline; i += 5) {
    const done = await Promise.allSettled(ids.slice(i, i + 5).map(notifyPlayer));
    for (const r of done) if (r.status === "fulfilled") sent += r.value;
  }
  return sent;
}

async function notifyPlayer(playerId: number): Promise<number> {
  const subs = await prisma.pushSubscription.findMany({ where: { playerId }, orderBy: { id: "desc" } });
  if (subs.length === 0) return 0;
  const p = await prisma.player.findUnique({ where: { id: playerId }, include: { nationality: { select: { code: true } }, club: { select: { city: true } } } });
  const gs = await prisma.gameState.findUnique({ where: { humanPlayerId: playerId } });
  if (!p || !gs || p.status === "RETIRED") return 0;

  const nowMs = Date.now();
  const today = serverWorldDay(nowMs);
  const country = p.nationality.code;
  const identity = (day: number) => currentIdentity(p, careerQuarter(day, gs.careerStartDay));
  // Herkese açık (ulusal) turnuva; uluslararası olanlarda yalnız kayıtlı oyuncuya haber verilir.
  const tournamentOn = (day: number) => {
    const act = activityForDay(day);
    return act.kind === "TOURNAMENT" && levelAllowedForCategory(act.level, identity(day).ageCategory) ? act : null;
  };
  const [sentRows, regs, offers, results] = await Promise.all([
    prisma.pushSent.findMany({ where: { playerId }, select: { key: true } }),
    prisma.registration.findMany({ where: { playerId, worldDay: { gte: today - 2, lte: today + 1 } }, select: { worldDay: true } }),
    prisma.friendlyMatch.findMany({ where: { opponentId: playerId, status: "PENDING", expiresAt: { gt: new Date(nowMs) } }, include: { challenger: true }, orderBy: { id: "asc" } }),
    prisma.friendlyMatch.findMany({
      where: { challengerId: playerId, status: "PLAYED", challengerSeen: false, playedAt: { gt: new Date(nowMs - 2 * 86_400_000) } },
      include: { opponent: true },
      orderBy: { id: "asc" },
    }),
  ]);
  const sent = new Set(sentRows.map((s) => s.key));
  const registered = new Set(regs.map((r) => r.worldDay));
  const healsAfter = gs.dayIndex + p.injuryDaysRemaining; // bu güne gelindiğinde sakatlık bitmiş olur
  const injuredOn = (day: number) => p.injuryDaysRemaining > 0 && day < healsAfter;
  const processed = serverEventDay(nowMs) + 1;

  const now = tournamentOn(today);
  const next = tournamentOn(today + 1);
  const tomorrowId = identity(today + 1);
  const quarter = quarterOf(today);
  const quarterDay = today % DAYS_PER_QUARTER;
  const facts: NoticeFacts = {
    nowMs,
    localHour: hourIn(subs[0].timeZone, nowMs),
    offers: offers.map((o) => ({ id: o.id, name: nameOf(o.challenger) })),
    results: results.map((r) => ({ id: r.id, name: nameOf(r.opponent) })),
    today:
      now && !injuredOn(today) && (now.qualification === "OPEN" || registered.has(today))
        ? { day: today, startMs: serverEventStartMs(today), registered: registered.has(today) }
        : null,
    tomorrow:
      next && next.qualification === "OPEN" && !registered.has(today + 1) && !injuredOn(today + 1)
        ? { day: today + 1, kitReady: validateKit(resolveKit(p.equipmentState, p.weapon as Weapon), p.weapon as Weapon, tomorrowId.age, tomorrowId.ageCategory, p.gender as Gender) === null }
        : null,
    // Kariyeri o günü henüz geçmediyse oyuncu turnuvadan sonra oyuna girmemiştir.
    finishedDay: regs.map((r) => r.worldDay).filter((d) => d < today && d >= gs.dayIndex).sort((a, b) => b - a)[0] ?? null,
    teamQuarter: !sent.has(`team:${quarter}`) && gs.dayIndex >= processed && (await inNationalTeam(playerId, identity(today).categoryId, quarter, country)) ? quarter : null,
    lastAdMs: p.lastAdAt?.getTime() ?? null,
    gift: gs.welcomeSeen && newYearGiftOpen(gs) ? "newYear" : null,
    healedDay: p.injuryDaysRemaining > 0 && processed >= healsAfter && processed - healsAfter < 3 ? healsAfter : null,
    birthday: quarterDay < 3 && careerQuarter(today, gs.careerStartDay) > 1 ? { quarter, age: identity(today).age } : null,
  };

  const tourName = (locale: Locale, day: number) => {
    const act = activityForDay(day);
    if (act.kind !== "TOURNAMENT") return "";
    return tournamentDisplayName(locale, identity(day).ageCategory, act.level, tournamentHostCity(act.level, day, p.club?.city ?? "", country), country);
  };
  // Bir konu yalnız BÜTÜN cihazlarda kapalıysa elenir; cihaz bazlı kapatma gönderirken uygulanır.
  const mutedEverywhere = new Set(NOTICE_TOPICS.filter((topic) => subs.every((s) => mutedOf(s).has(topic))));
  let count = 0;
  for (const notice of dueNotices(facts, sent, mutedEverywhere)) if (await deliver(playerId, notice, subs, tourName)) count++;
  return count;
}

async function inNationalTeam(playerId: number, categoryId: string, quarter: number, country: string): Promise<boolean> {
  const top = await prisma.ranking.findMany({
    where: { categoryId, quarter, scope: "DOMESTIC", points: { gt: 0 }, player: { nationality: { code: country } } },
    orderBy: [{ points: "desc" }, { playerId: "asc" }],
    take: NATIONAL_TEAM_SIZE,
    select: { playerId: true },
  });
  return top.some((r) => r.playerId === playerId);
}

/** Haberi önce "gönderildi" diye işaretler (iki sunucu aynı anda göndermesin), sonra cihazlara yollar. */
async function deliver(playerId: number, notice: Notice, subs: Sub[], tourName: (locale: Locale, day: number) => string): Promise<boolean> {
  const keys = await pushKeys();
  try {
    await prisma.pushSent.create({ data: { playerId, key: notice.key } });
  } catch {
    return false; // zaten gönderilmiş
  }
  const targets = subs.filter((s) => !mutedOf(s).has(notice.topic));
  const results = await Promise.all(
    targets.map(async (s) => {
      const locale = s.locale as Locale;
      const vars = { ...notice.vars, ...(notice.tourDay != null ? { tour: tourName(locale, notice.tourDay) } : {}) };
      const payload = JSON.stringify({ title: t(locale, `push.${notice.text}.t`, vars), body: t(locale, `push.${notice.text}.b`, vars), url: notice.url, tag: notice.key });
      try {
        await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
          vapidDetails: { subject: CONTACT, ...keys },
          TTL: notice.ttlSec,
          urgency: "high",
          timeout: 8000,
        });
        return "ok";
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status !== 404 && status !== 410) return "retry";
        await prisma.pushSubscription.deleteMany({ where: { id: s.id } }); // telefon aboneliği bitirmiş
        return "gone";
      }
    }),
  );
  if (results.includes("ok")) return true;
  if (results.includes("retry")) await prisma.pushSent.deleteMany({ where: { playerId, key: notice.key } }); // geçici hata: sonraki saat yeniden
  return false;
}
