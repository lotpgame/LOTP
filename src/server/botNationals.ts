/**
 * Bot şampiyonaları (kullanıcı 25.12): gerçek oyuncunun olmadığı ülke/kategorilerde ulusal şampiyonayı botlar kendi
 * arasında oynar → klasman dolar, milli takım oluşur.
 *
 * Yük az tutulur: turnuva bellekte tek seferde çözülür, maç/katılımcı satırı YAZILMAZ — yalnız turnuva kaydı
 * (scopeKey tekil → bir kez oynanır) ve klasman puanı. Oyuncuyu bekletmez: sayfa yanıtından SONRA (`after`) ve günde
 * bir cron'la, süre bütçesiyle çalışır; yarım kalırsa sonraki çağrı kaldığı yerden sürer.
 *
 * Gerçek oyuncusu olan kapsam gün BİTMEDEN çözülmez (oyuncu o gün hâlâ girebilir). Kayıtlı oyuncu varsa normal turnuva
 * kurulur; oyuncu sonradan girdiğinde sonucunu hazır bulur.
 */
import { prisma } from "@/db";
import { deFormat, poolTouches } from "@/engine/combat";
import { GENDERS, WEAPONS, makeCategoryId } from "@/engine/domain";
import { COUNTRIES } from "@/engine/geo";
import { createRng } from "@/engine/probability";
import { FIRST_SUNDAY_CHAMPIONSHIP, monthOfQuarter, quarterOf } from "@/engine/season";
import { simulateTournament } from "@/engine/tournament";
import { BOT_FIELD_MAX, botCategory, nationalDays, nationalPointGroups } from "@/engine/tournament/botNational";
import { careerQuarter, currentIdentity, dayDate, ensureLiveTournament, snapshotCombatant, tournamentScopeKey } from "./careerService";
import { liveSeedKey, tickLiveTournament } from "./liveTournament";
import { serverEventDay, serverEventStartMs, serverWorldDay } from "./world";

const LEVEL = "TURKIYE" as const;
const SCOPE = "DOMESTIC";
/** İlk işlenecek gün: 2. quarter'ın başı (14 Aralık 2026) — milli takımlar bu quarter için hemen oluşsun. */
const FIRST_DAY = 84;
/** Geriye en çok bu kadar gün yakalanır (kaçan hafta sonu + bir yedek). */
const LOOKBACK_DAYS = 14;

interface BotScope {
  day: number;
  country: string;
  gender: string;
  weapon: string;
  categoryId: string;
  key: string;
}

let running = false;
let doneFor = ""; // bu sunucu örneğinde bitirildiği görülen "etkinlik günü:dünya günü" → boş yere sorgu atılmaz

/** Bekleyen bot şampiyonalarını süre bütçesi kadar oynatır. `left` = kalan kapsam sayısı. */
export async function runBotNationals(budgetMs: number): Promise<{ played: number; left: number }> {
  const eventDay = serverEventDay();
  const today = serverWorldDay();
  const mark = `${eventDay}:${today}`;
  if (running || doneFor === mark) return { played: 0, left: 0 };
  running = true;
  try {
    const deadline = Date.now() + budgetMs;
    const days = nationalDays(Math.max(FIRST_DAY, eventDay - LOOKBACK_DAYS), eventDay);
    const humans = await loadHumans();
    const registered = await resolveRegistered(days, today, humans, deadline);
    let played = registered.played;

    const due: BotScope[] = [];
    for (const day of days) {
      const ageCategory = botCategory(quarterOf(day));
      const humanScopes = new Set(humans.map((h) => scopeOf(h, day)));
      for (const { code: country } of COUNTRIES)
        for (const gender of GENDERS)
          for (const weapon of WEAPONS) {
            const categoryId = makeCategoryId(ageCategory, gender, weapon);
            const key = tournamentScopeKey(LEVEL, country, "", categoryId, day);
            if (humanScopes.has(key) && (day < FIRST_SUNDAY_CHAMPIONSHIP || day >= today)) continue;
            if (registered.pending.has(key)) continue; // kayıtlı oyuncunun turnuvasını botlar kapmasın
            due.push({ day, country, gender, weapon, categoryId, key });
          }
    }
    const have = new Set(
      (await prisma.tournament.findMany({ where: { scopeKey: { in: due.map((s) => s.key) } }, select: { scopeKey: true } })).map((t) => t.scopeKey),
    );
    const todo = due.filter((s) => !have.has(s.key));
    let left = todo.length + registered.pending.size;
    for (const s of todo) {
      if (Date.now() > deadline) break;
      try {
        await playBots(s);
        played++;
        left--;
      } catch {
        // Başka bir sunucu aynı anda oynadıysa (scopeKey tekil) ya da geçici hata: sonraki çağrı yeniden bakar.
      }
    }
    if (todo.length + registered.pending.size === 0) doneFor = mark;
    return { played, left };
  } finally {
    running = false;
  }
}

async function loadHumans() {
  const players = await prisma.player.findMany({
    where: { isAI: false, status: { not: "RETIRED" } },
    select: { id: true, gender: true, weapon: true, birthDate: true, nationality: { select: { code: true } } },
  });
  const states = await prisma.gameState.findMany({ select: { humanPlayerId: true, careerStartDay: true } });
  const start = new Map(states.map((s) => [s.humanPlayerId, s.careerStartDay]));
  return players.filter((p) => start.has(p.id)).map((p) => ({ ...p, careerStartDay: start.get(p.id)! }));
}
type HumanRow = Awaited<ReturnType<typeof loadHumans>>[number];

function scopeOf(h: HumanRow, day: number): string {
  const { categoryId } = currentIdentity(h, careerQuarter(day, h.careerStartDay));
  return tournamentScopeKey(LEVEL, h.nationality.code, "", categoryId, day);
}

/**
 * Günü bitmiş, kayıtlısı olan ama hiç açılmamış turnuvaları kurup bitirir (kayıtlı oyuncu o gün hiç girmediyse).
 * `pending` = süre yetmediği/hata aldığı için henüz kurulamayanlar.
 */
async function resolveRegistered(days: number[], today: number, humans: HumanRow[], deadline: number): Promise<{ played: number; pending: Set<string> }> {
  const over = days.filter((d) => d >= FIRST_SUNDAY_CHAMPIONSHIP && d < today);
  if (over.length === 0) return { played: 0, pending: new Set() };
  const byId = new Map(humans.map((h) => [h.id, h]));
  const regs = await prisma.registration.findMany({ where: { worldDay: { in: over }, level: LEVEL }, orderBy: { id: "asc" } });
  const firstOf = new Map<string, { h: HumanRow; day: number }>();
  for (const r of regs) {
    const h = byId.get(r.playerId);
    if (!h) continue;
    const key = scopeOf(h, r.worldDay);
    if (!firstOf.has(key)) firstOf.set(key, { h, day: r.worldDay });
  }
  const have = new Set((await prisma.tournament.findMany({ where: { scopeKey: { in: [...firstOf.keys()] } }, select: { scopeKey: true } })).map((t) => t.scopeKey));
  const pending = new Set([...firstOf.keys()].filter((k) => !have.has(k)));
  let played = 0;
  for (const [key, { h, day }] of firstOf) {
    if (!pending.has(key)) continue;
    if (Date.now() > deadline) break;
    try {
      const human = await prisma.player.findUniqueOrThrow({ where: { id: h.id }, include: { skills: true, club: true, nationality: true } });
      const id = await ensureLiveTournament({ dayIndex: day, careerStartDay: h.careerStartDay, currentDate: dayDate(day) }, human, LEVEL, { attendee: false });
      if (id != null) await tickLiveTournament(id);
      played++;
      pending.delete(key);
    } catch {
      // Takılan turnuva diğerlerini durdurmasın; oyuncu girince kendi akışı da dener.
    }
  }
  return { played, pending };
}

async function playBots(s: BotScope): Promise<void> {
  const quarter = quarterOf(s.day);
  const ageCategory = botCategory(quarter);
  const bots = await prisma.player.findMany({
    where: { isAI: true, status: { not: "RETIRED" }, gender: s.gender, weapon: s.weapon, nationality: { code: s.country } },
    select: { id: true, birthDate: true },
    orderBy: { id: "asc" },
  });
  const pool = bots.filter((b) => currentIdentity({ ...s, birthDate: b.birthDate }, quarter).ageCategory === ageCategory);
  const ids = createRng(`${s.key}:field`).shuffle(pool).slice(0, BOT_FIELD_MAX).map((b) => b.id);
  const field = await prisma.player.findMany({ where: { id: { in: ids } }, include: { skills: true }, orderBy: { id: "asc" } });

  const { touches, periods, periodSeconds } = deFormat(ageCategory);
  const groups =
    field.length < 2
      ? []
      : nationalPointGroups(
          simulateTournament(
            field.map((p) => snapshotCombatant(p, false, quarter, ageCategory, s.key)),
            createRng(liveSeedKey(s.key)),
            { poolTouches: poolTouches(ageCategory), deTouches: touches, byPeriods: { periods, periodSeconds } },
          ).standings,
        );
  const where = { categoryId: s.categoryId, quarter, scope: SCOPE };
  await prisma.$transaction(async (tx) => {
    // Önce turnuva kaydı: scopeKey tekil olduğu için aynı şampiyona ikinci kez puan yazamaz.
    await tx.tournament.create({
      data: {
        name: `${ageCategory} ${s.country}`,
        categoryId: s.categoryId,
        level: LEVEL,
        quarter,
        week: monthOfQuarter(s.day),
        date: dayDate(s.day),
        status: "FINISHED",
        scopeKey: s.key,
        worldDay: s.day,
        startsAt: new Date(serverEventStartMs(s.day)),
      },
    });
    const old = new Set((await tx.ranking.findMany({ where: { ...where, playerId: { in: ids } }, select: { playerId: true } })).map((r) => r.playerId));
    const fresh = groups.flatMap((g) => g.playerIds.filter((id) => !old.has(id)).map((playerId) => ({ playerId, points: g.points, ...where })));
    if (fresh.length) await tx.ranking.createMany({ data: fresh });
    for (const g of groups) {
      const again = g.playerIds.filter((id) => old.has(id));
      if (again.length) await tx.ranking.updateMany({ where: { ...where, playerId: { in: again } }, data: { points: { increment: g.points } } });
    }
  });
}
