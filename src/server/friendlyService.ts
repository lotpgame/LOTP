/**
 * Dostluk maçı servisi (kullanıcı kararı 24.12) — teklif, cevap, maçın çözümü ve listeler. Kurallar saf motorda
 * (src/engine/friendly); maç, turnuvayla AYNI Combat Engine'le sunucuda çözülür. Klasman/ödül/yorgunluk/malzemeye dokunmaz.
 */
import { prisma } from "@/db/client";
import { pisteSides } from "@/engine/physique";
import type { Combatant, Tactic } from "@/engine/combat";
import { ageToCategory } from "@/engine/domain";
import {
  canPlayFriendly,
  FRIENDLY_DAILY_LIMIT,
  FRIENDLY_FEE,
  FRIENDLY_OFFER_TTL_MS,
  FRIENDLY_XP,
  friendlyFormat,
  friendlySlotsLeft,
  pickPartners,
  type FriendlySide,
} from "@/engine/friendly";
import { FRIENDLY_ABANDON_MS, newFriendlyBout, playFriendlyPeriod, savedTactic, type FriendlyBout } from "@/engine/friendly/bout";
import { createRng } from "@/engine/probability";
import { quarterOf } from "@/engine/season";
import type { Locale } from "@/i18n";
import { getLocale } from "@/i18n/server";
import { careerQuarter, currentAge, GameError, loadState, nextLedgerJson, sceneLook, snapshotCombatant, type SceneLook } from "./careerService";
import { notifySoon } from "./pushService";
import { serverWorldDay } from "./world";

type Tx = Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

const RECENT_COUNT = 8;

function loadPlayer(where: { id: number } | { code: string }) {
  return prisma.player.findUnique({ where, include: { skills: true } });
}
type FriendlyPlayer = NonNullable<Awaited<ReturnType<typeof loadPlayer>>>;

const nameOf = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`;

/** Yaşın hesaplanacağı quarter: insanda kariyer başlangıcına göre, botta dünya quarter'ı. */
async function ageQuarters(players: readonly { id: number; isAI: boolean }[], today: number): Promise<Map<number, number>> {
  const humans = players.filter((p) => !p.isAI).map((p) => p.id);
  const states = humans.length
    ? await prisma.gameState.findMany({ where: { humanPlayerId: { in: humans } }, select: { humanPlayerId: true, careerStartDay: true } })
    : [];
  const start = new Map(states.map((s) => [s.humanPlayerId, s.careerStartDay]));
  return new Map(
    players.map((p) => {
      const from = start.get(p.id);
      return [p.id, from == null ? quarterOf(today) : careerQuarter(today, from)];
    }),
  );
}

function sideOf(p: { id: number; clubId: number | null; weapon: string; birthDate: Date }, quarter: number): FriendlySide {
  return { id: p.id, clubId: p.clubId, weapon: p.weapon, ageCategory: ageToCategory(currentAge(p.birthDate, quarter)) };
}

async function slotsLeft(playerId: number, today: number, db: Tx | typeof prisma = prisma): Promise<number> {
  const [played, pending] = await Promise.all([
    db.friendlyMatch.count({
      where: { status: { in: ["PLAYED", "PLAYING"] }, worldDay: today, OR: [{ challengerId: playerId }, { opponentId: playerId }] },
    }),
    db.friendlyMatch.count({ where: { status: "PENDING", challengerId: playerId, expiresAt: { gt: new Date() } } }),
  ]);
  return friendlySlotsLeft(played, pending);
}

const limitError = () => new GameError("friendly_limit", "Bugünkü 3 dostluk maçı hakkın doldu.");

/** Oyuncu satırını kilitler, sonra hakkı yeniden sayar: aynı anda gelen istekler günlük sınırı aşamaz. */
async function claimSlot(tx: Tx, playerId: number, today: number): Promise<void> {
  await tx.player.update({ where: { id: playerId }, data: { balance: { increment: 0 } } });
  if ((await slotsLeft(playerId, today, tx)) === 0) throw limitError();
}

/** Bakiye hareketi + Kasa satırı (tek yerden: ücret −, iade +). */
async function moveFee(tx: Tx, playerId: number, amount: number, key: "friendly" | "friendlyRefund"): Promise<void> {
  const res = await tx.player.updateMany({
    where: { id: playerId, ...(amount < 0 ? { balance: { gte: -amount } } : {}) },
    data: { balance: { increment: amount } },
  });
  if (res.count === 0) throw new GameError("friendly_fee", "Teklif için yeterli Denar yok.");
  const gs = await tx.gameState.findUnique({ where: { humanPlayerId: playerId }, select: { id: true, ledger: true } });
  if (gs) await tx.gameState.update({ where: { id: gs.id }, data: { ledger: nextLedgerJson(gs.ledger, { day: serverWorldDay(), key, amount }) } });
}

/** Bekleyen teklifi kapatır ve ücreti BİR kez iade eder (durum koşulu kilit görevi görür). */
async function closeOffer(offer: { id: number; challengerId: number }, status: "DECLINED" | "CANCELLED" | "EXPIRED"): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const res = await tx.friendlyMatch.updateMany({ where: { id: offer.id, status: "PENDING" }, data: { status } });
    if (res.count > 0) await moveFee(tx, offer.challengerId, FRIENDLY_FEE, "friendlyRefund");
  });
}

async function closeExpired(playerId: number): Promise<void> {
  const old = await prisma.friendlyMatch.findMany({
    where: { status: "PENDING", expiresAt: { lte: new Date() }, OR: [{ challengerId: playerId }, { opponentId: playerId }] },
    select: { id: true, challengerId: true },
  });
  for (const o of old) await closeOffer(o, "EXPIRED");
  const left = await prisma.friendlyMatch.findMany({
    where: { status: "PLAYING", playedAt: { lte: new Date(Date.now() - FRIENDLY_ABANDON_MS) }, OR: [{ challengerId: playerId }, { opponentId: playerId }] },
  });
  for (const m of left) {
    let bout = boutOf(m);
    while (!bout.state.decided) bout = playFriendlyPeriod(bout, savedTactic(bout));
    await saveBout(m, bout);
  }
}

/** Süren maçın (PLAYING) durumu `log` alanında JSON durur; maç bitince aynı alana anlatım yazılır (şema değişmedi). */
interface BoutRow {
  id: number;
  challengerId: number;
  opponentId: number;
  log: string | null;
}
const boutOf = (m: BoutRow): FriendlyBout => JSON.parse(m.log ?? "") as FriendlyBout;

/** Oynanan periyodu yazar; maç bittiyse sonucu ve tecrübeyi işler. Durum koşulu kilit: aynı periyot iki kez yazılmaz. */
async function saveBout(m: BoutRow, bout: FriendlyBout): Promise<boolean> {
  const { state, left } = bout;
  const saved = await prisma.$transaction(async (tx) => {
    const challengerLeft = left.id === m.challengerId;
    const res = await tx.friendlyMatch.updateMany({
      where: { id: m.id, status: "PLAYING", log: m.log },
      data: state.decided
        ? {
            status: "PLAYED",
            scoreA: challengerLeft ? state.scoreA : state.scoreB, // kayıtta A = teklif eden
            scoreB: challengerLeft ? state.scoreB : state.scoreA,
            winnerId: state.winnerId,
            log: state.log.join("\n"),
            challengerSeen: bout.by === m.challengerId, // maçı kendi oynattıysa sonucu zaten gördü
          }
        : { log: JSON.stringify(bout) },
    });
    if (res.count === 0) return false;
    if (state.decided) await grantXp(tx, [m.challengerId, m.opponentId]);
    return true;
  });
  if (saved && state.decided && bout.by !== m.challengerId) notifySoon(m.challengerId); // teklifi kabul edildi, maç oynandı
  return saved;
}

/** Oyuncunun başlattığı ve henüz bitmemiş maç — varsa kariyer sayfaları yerine maça dönülür (maçtan çıkılmaz). */
export async function activeFriendlyId(): Promise<number | null> {
  const state = await loadState();
  if (!state) return null;
  const me = state.human.id;
  const rows = await prisma.friendlyMatch.findMany({
    where: { status: "PLAYING", playedAt: { gt: new Date(Date.now() - FRIENDLY_ABANDON_MS) }, OR: [{ challengerId: me }, { opponentId: me }] },
  });
  return rows.find((m) => boutOf(m).by === me)?.id ?? null;
}

function combatantOf(p: FriendlyPlayer, quarter: number, seed: string): Combatant {
  const c = snapshotCombatant(p, !p.isAI, quarter, ageToCategory(currentAge(p.birthDate, quarter)), seed);
  return p.isAI ? c : { ...c, tactic: p.tactic as Tactic }; // insan, kayıtlı varsayılan taktiğiyle oynar
}

/** Maçı başlatır → kaydın PLAYING alanları. `by` = şu an oyunda olan, taktiği seçecek sporcu. */
function startMatch(a: FriendlyPlayer, b: FriendlyPlayer, by: number, quarters: Map<number, number>, today: number, locale: Locale) {
  // Pistte solak solda durur; soldaki tohumun başına yazılır (getFriendlyMatch tarafı oradan okur).
  const [left, right] = pisteSides(a, b, (p) => p.leftHanded);
  const seed = `friendly:${left.id}:${right.id}:${Date.now()}`;
  const format = friendlyFormat(sideOf(left, quarters.get(left.id)!).ageCategory, sideOf(right, quarters.get(right.id)!).ageCategory);
  const bout = newFriendlyBout({
    by,
    left: combatantOf(left, quarters.get(left.id)!, seed),
    right: combatantOf(right, quarters.get(right.id)!, seed),
    seed,
    ...format,
    locale,
  });
  return { status: "PLAYING", worldDay: today, playedAt: new Date(), seed, log: JSON.stringify(bout) };
}

/** Tek kazanç: antrenman tecrübesi — yalnız gerçek oyunculara. */
async function grantXp(tx: Tx, ids: number[]): Promise<void> {
  await tx.player.updateMany({ where: { id: { in: ids }, isAI: false }, data: { experience: { increment: FRIENDLY_XP } } });
}

/** Maç teklif eder. Rakip gerçek oyuncuysa cevabı beklenir; antrenman partneri (bot) hemen kabul eder → maç kimliği döner. */
export async function offerFriendly(code: string): Promise<{ matchId: number | null }> {
  const state = await loadState();
  if (!state) throw new Error("Aktif kariyer yok.");
  const meId = state.human.id;
  await closeExpired(meId);
  const today = serverWorldDay();
  const [me, opp] = await Promise.all([loadPlayer({ id: meId }), loadPlayer({ code })]);
  if (!me || !opp || opp.status === "RETIRED" || opp.skills.length === 0) throw new GameError("friendly_not_ready", "Rakip şu an maç yapamıyor.");
  if (me.injuryDaysRemaining > 0) throw new GameError("friendly_injured", "Sakatken dostluk maçı yapamazsın.");
  const quarters = await ageQuarters([me, opp], today);
  if (opp.injuryDaysRemaining > 0 || !canPlayFriendly(sideOf(me, quarters.get(me.id)!), sideOf(opp, quarters.get(opp.id)!))) {
    throw new GameError("friendly_not_ready", "Rakip şu an maç yapamıyor.");
  }
  if ((await slotsLeft(me.id, today)) === 0) throw limitError();

  if (opp.isAI) {
    const started = startMatch(me, opp, me.id, quarters, today, await getLocale());
    const matchId = await prisma.$transaction(async (tx) => {
      await claimSlot(tx, me.id, today);
      await moveFee(tx, me.id, -FRIENDLY_FEE, "friendly");
      const row = await tx.friendlyMatch.create({
        data: { challengerId: me.id, opponentId: opp.id, weapon: me.weapon, expiresAt: new Date(), ...started },
      });
      return row.id;
    });
    return { matchId };
  }

  const open = await prisma.friendlyMatch.count({
    where: {
      status: "PENDING",
      expiresAt: { gt: new Date() },
      OR: [
        { challengerId: me.id, opponentId: opp.id },
        { challengerId: opp.id, opponentId: me.id },
      ],
    },
  });
  if (open > 0) throw new GameError("friendly_pending", "Bu sporcuyla zaten bekleyen bir teklif var.");
  await prisma.$transaction(async (tx) => {
    await claimSlot(tx, me.id, today);
    await moveFee(tx, me.id, -FRIENDLY_FEE, "friendly");
    await tx.friendlyMatch.create({
      data: { challengerId: me.id, opponentId: opp.id, weapon: me.weapon, expiresAt: new Date(Date.now() + FRIENDLY_OFFER_TTL_MS) },
    });
  });
  notifySoon(opp.id);
  return { matchId: null };
}

/** Sıradaki periyodu seçilen taktikle oynatır (yalnız maçı başlatan sporcu). Eski istek tekrar gelirse hiçbir şey değişmez. */
export async function playFriendly(id: number, periodNo: number, tactic: Tactic): Promise<FriendlyMatchViewDTO | null> {
  const state = await loadState();
  if (!state) return null;
  const m = await prisma.friendlyMatch.findUnique({ where: { id } });
  if (m?.status === "PLAYING") {
    const bout = boutOf(m);
    if (bout.by === state.human.id && bout.state.periodsPlayed === periodNo - 1) await saveBout(m, playFriendlyPeriod(bout, tactic));
  }
  return getFriendlyMatch(id);
}

/** Gelen teklifi kabul eder (maç hemen başlar) ya da reddeder (ücret teklif edene döner). */
export async function respondFriendly(offerId: number, accept: boolean): Promise<{ matchId: number | null }> {
  const state = await loadState();
  if (!state) throw new Error("Aktif kariyer yok.");
  const meId = state.human.id;
  await closeExpired(meId);
  const offer = await prisma.friendlyMatch.findUnique({ where: { id: offerId } });
  if (!offer || offer.opponentId !== meId || offer.status !== "PENDING") throw new GameError("friendly_gone", "Bu teklif artık geçerli değil.");
  if (!accept) {
    await closeOffer(offer, "DECLINED");
    return { matchId: null };
  }
  const today = serverWorldDay();
  const [me, challenger] = await Promise.all([loadPlayer({ id: meId }), loadPlayer({ id: offer.challengerId })]);
  if (!me || !challenger) throw new GameError("friendly_gone", "Bu teklif artık geçerli değil.");
  if (me.injuryDaysRemaining > 0) throw new GameError("friendly_injured", "Sakatken dostluk maçı yapamazsın.");
  if ((await slotsLeft(meId, today)) === 0) throw limitError();
  if (challenger.injuryDaysRemaining > 0) throw new GameError("friendly_not_ready", "Rakip şu an maç yapamıyor.");
  const quarters = await ageQuarters([me, challenger], today);
  if (!canPlayFriendly(sideOf(me, quarters.get(me.id)!), sideOf(challenger, quarters.get(challenger.id)!))) {
    await closeOffer(offer, "EXPIRED"); // teklif verildikten sonra silah/il değişmiş → düşür, ücreti iade et
    throw new GameError("friendly_gone", "Bu teklif artık geçerli değil.");
  }
  const started = startMatch(challenger, me, me.id, quarters, today, await getLocale());
  const res = await prisma.$transaction(async (tx) => {
    await claimSlot(tx, meId, today);
    return tx.friendlyMatch.updateMany({ where: { id: offer.id, status: "PENDING" }, data: started });
  });
  if (res.count === 0) throw new GameError("friendly_gone", "Bu teklif artık geçerli değil.");
  return { matchId: offer.id };
}

/** Kendi bekleyen teklifini geri çeker (ücret iade). */
export async function cancelFriendly(offerId: number): Promise<void> {
  const state = await loadState();
  if (!state) return;
  const offer = await prisma.friendlyMatch.findUnique({ where: { id: offerId } });
  if (!offer || offer.challengerId !== state.human.id) return;
  await closeOffer(offer, "CANCELLED");
}

export interface FriendlyOfferDTO {
  id: number;
  name: string;
  age: number;
}

export interface FriendlyResultDTO {
  id: number;
  opponent: string;
  isNew: boolean; // teklif eden henüz izlemedi → skor gizli (spoiler olmasın)
  myScore: number;
  oppScore: number;
  won: boolean;
}

export interface FriendlyBoardDTO {
  left: number; // bugün kalan maç hakkı
  limit: number;
  fee: number;
  xp: number;
  canOffer: boolean; // hak + Denar + sağlık uygun
  eligibleCodes: string[]; // lisanslı sporcular listesinde "Maç teklif et" çıkacaklar
  pendingCodes: string[]; // aranızda bekleyen teklif olanlar
  incoming: FriendlyOfferDTO[];
  outgoing: FriendlyOfferDTO[];
  partners: { code: string; name: string; age: number; avatar: string | null }[];
  recent: FriendlyResultDTO[];
}

const personSelect = { select: { id: true, code: true, firstName: true, lastName: true, birthDate: true, isAI: true } } as const;

/** "Bugün" sayfası için hafif bildirim: gelen teklifler + izlenmemiş sonuçlar. */
export async function getFriendlyNotices(): Promise<{ incoming: FriendlyOfferDTO[]; results: { id: number; name: string }[] }> {
  const state = await loadState();
  if (!state) return { incoming: [], results: [] };
  const me = state.human.id;
  await closeExpired(me);
  const [incoming, results] = await Promise.all([
    prisma.friendlyMatch.findMany({ where: { opponentId: me, status: "PENDING" }, include: { challenger: personSelect }, orderBy: { id: "asc" } }),
    prisma.friendlyMatch.findMany({
      where: { challengerId: me, status: "PLAYED", challengerSeen: false },
      include: { opponent: personSelect },
      orderBy: { id: "desc" },
      take: RECENT_COUNT,
    }),
  ]);
  const quarters = await ageQuarters(incoming.map((o) => o.challenger), serverWorldDay());
  return {
    incoming: incoming.map((o) => ({ id: o.id, name: nameOf(o.challenger), age: currentAge(o.challenger.birthDate, quarters.get(o.challenger.id)!) })),
    results: results.map((r) => ({ id: r.id, name: nameOf(r.opponent) })),
  };
}

/** Kulüp sayfasındaki dostluk maçı bölümünün tamamı. */
export async function getFriendlyBoard(): Promise<FriendlyBoardDTO | null> {
  const state = await loadState();
  if (!state || state.human.clubId == null) return null;
  const { human } = state;
  const today = serverWorldDay();
  const { incoming } = await getFriendlyNotices(); // süresi geçenleri de kapatır
  const mates = { clubId: human.clubId, weapon: human.weapon, status: { not: "RETIRED" }, injuryDaysRemaining: 0, id: { not: human.id } };
  const select = { id: true, code: true, firstName: true, lastName: true, birthDate: true, isAI: true, clubId: true, weapon: true, gender: true, avatar: true } as const;
  const [left, mine, others, recent] = await Promise.all([
    slotsLeft(human.id, today),
    prisma.friendlyMatch.findMany({
      where: { status: "PENDING", OR: [{ challengerId: human.id }, { opponentId: human.id }] },
      include: { challenger: personSelect, opponent: personSelect },
      orderBy: { id: "asc" },
    }),
    prisma.player.findMany({ where: mates, select, orderBy: { id: "asc" } }),
    prisma.friendlyMatch.findMany({
      where: { status: "PLAYED", OR: [{ challengerId: human.id }, { opponentId: human.id }] },
      include: { challenger: personSelect, opponent: personSelect },
      orderBy: { playedAt: "desc" },
      take: RECENT_COUNT,
    }),
  ]);
  const quarters = await ageQuarters([human, ...others, ...mine.map((m) => m.opponent)], today);
  const me = sideOf(human, quarters.get(human.id)!);
  const eligible = others.filter((p) => canPlayFriendly(me, sideOf(p, quarters.get(p.id)!)));
  // Partnerler her gün değişir; aynı gün içinde sabit kalır.
  const pool = createRng(`partners:${human.id}:${today}`).shuffle(eligible.filter((p) => p.isAI));
  const ageOf = (p: { id: number; birthDate: Date }) => currentAge(p.birthDate, quarters.get(p.id)!);
  return {
    left,
    limit: FRIENDLY_DAILY_LIMIT,
    fee: FRIENDLY_FEE,
    xp: FRIENDLY_XP,
    canOffer: left > 0 && human.balance >= FRIENDLY_FEE && human.injuryDaysRemaining === 0,
    eligibleCodes: eligible.filter((p) => !p.isAI).map((p) => p.code),
    pendingCodes: mine.map((m) => (m.challengerId === human.id ? m.opponent.code : m.challenger.code)),
    incoming,
    outgoing: mine.filter((m) => m.challengerId === human.id).map((m) => ({ id: m.id, name: nameOf(m.opponent), age: ageOf(m.opponent) })),
    partners: pickPartners(pool).map((p) => ({ code: p.code, name: nameOf(p), age: ageOf(p), avatar: p.avatar })),
    recent: recent.map((m) => {
      const iAmA = m.challengerId === human.id;
      return {
        id: m.id,
        opponent: nameOf(iAmA ? m.opponent : m.challenger),
        isNew: iAmA && !m.challengerSeen,
        myScore: (iAmA ? m.scoreA : m.scoreB) ?? 0,
        oppScore: (iAmA ? m.scoreB : m.scoreA) ?? 0,
        won: m.winnerId === human.id,
      };
    }),
  };
}

export interface FriendlyMatchViewDTO {
  aName: string;
  bName: string;
  scoreA: number;
  scoreB: number;
  log: string[];
  youSide: "left" | "right";
  next: { periodNo: number; tactic: Tactic } | null; // sıradaki periyot + kayıtlı taktik; null → maç bitti
  periods: number; // maçın en çok periyot sayısı
  firstWatch: boolean; // teklif eden sonucu ilk kez izliyor
  looks: { left: SceneLook; right: SceneLook }; // 2D sahnede kimin nasıl çizileceği
  xp: number;
}

/** Oynanan/oynanmış maç — yalnız iki taraf görebilir; sürerken yalnız maçı başlatan. Teklif eden açınca "izlendi" sayılır. */
export async function getFriendlyMatch(id: number): Promise<FriendlyMatchViewDTO | null> {
  const state = await loadState();
  if (!state) return null;
  const me = state.human.id;
  const person = {
    select: { id: true, isAI: true, firstName: true, lastName: true, gender: true, birthDate: true, leftHanded: true, adultHeightCm: true, reachBiasCm: true, buildFactor: true },
  } as const;
  const m = await prisma.friendlyMatch.findUnique({ where: { id }, include: { challenger: person, opponent: person } });
  if (!m || (m.challengerId !== me && m.opponentId !== me)) return null;
  const bout = m.status === "PLAYING" ? boutOf(m) : null;
  if (bout ? bout.by !== me : m.status !== "PLAYED") return null;
  const firstWatch = !bout && m.challengerId === me && !m.challengerSeen;
  if (firstWatch) await prisma.friendlyMatch.update({ where: { id }, data: { challengerSeen: true } });
  // Boy maçın oynandığı günkü yaşa göre: eski maç sonradan izlenince sporcu büyümüş görünmez.
  const quarters = await ageQuarters([m.challenger, m.opponent], m.worldDay ?? serverWorldDay());
  const look = (p: typeof m.challenger) => sceneLook(p, m.weapon as SceneLook["weapon"], currentAge(p.birthDate, quarters.get(p.id)!));
  const challenger = { p: m.challenger, id: m.challengerId, score: m.scoreA ?? 0 };
  const opponent = { p: m.opponent, id: m.opponentId, score: m.scoreB ?? 0 };
  const [left, right] = Number(m.seed?.split(":")[1]) === m.opponentId ? [opponent, challenger] : [challenger, opponent];
  return {
    looks: { left: look(left.p), right: look(right.p) },
    aName: nameOf(left.p),
    bName: nameOf(right.p),
    scoreA: bout ? bout.state.scoreA : left.score,
    scoreB: bout ? bout.state.scoreB : right.score,
    log: bout ? bout.state.log : (m.log ?? "").split("\n").filter(Boolean),
    next: bout ? { periodNo: bout.state.periodsPlayed + 1, tactic: savedTactic(bout) } : null,
    periods: bout ? bout.periods : (m.log ?? "").split("\n").filter((l) => l.startsWith("▸")).length,
    firstWatch,
    youSide: left.id === me ? "left" : "right",
    xp: FRIENDLY_XP,
  };
}
