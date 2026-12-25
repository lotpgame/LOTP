/**
 * Canlı turnuva ekranında PİSTTE hangi maçın görüneceği ve o an ne kadarının açıldığı (saf; I/O yok).
 * Sunucu maçı seçer (`pickStageMatch`), istemci sunucu saatine göre akıtır (`stageView`) → yenileme baştan sardırmaz.
 */
import { LIVE_RESULTS_STEP } from "../schedule";

/** Parça (maç/periyot) bitince sonucun pistte kalma süresi (gerçek ms; dünya saati kısaysa orantılı kısalır). */
export const RESULT_HOLD_MS = 5_000;

export interface StageMatch {
  phase: string; // POOL | DE
  status: string; // PENDING | RESOLVED
  roundNo: number | null;
  orderIndex: number;
  playerAId: number | null;
  playerBId: number | null;
  winnerId: number | null;
  log: string | null;
}

/** Maçın görünen son parçasını üreten çözüm adımı; henüz hiçbir şeyi açılmadıysa null. */
export function shownStep(m: StageMatch, dePeriods: number): number | null {
  if (m.playerAId == null || m.playerBId == null || m.roundNo == null) return null;
  if (m.phase === "POOL") return m.status === "RESOLVED" ? m.roundNo : null;
  if (m.log == null) return null;
  const periods = Math.max(1, m.log.split("\n").filter((l) => l.startsWith("▸")).length);
  return LIVE_RESULTS_STEP + (m.roundNo - 1) * dePeriods + periods;
}

/**
 * Pistteki maç. Turnuvadaki oyuncu → kendi son maçı (elendiyse son parçası bitene kadar); izleyen/elenen →
 * en son oynanan adımın ilk maçı. Gösterilecek maç yoksa null.
 */
export function pickStageMatch(
  matches: readonly StageMatch[],
  viewerId: number | null, // turnuvada değilse null
  dePeriods: number,
  endOfStep: (step: number) => number, // o adımın pistten ineceği an (oynama + sonuç bekletme)
  nowMs: number,
): { index: number; step: number } | null {
  const shown = matches
    .map((m, index) => ({ m, index, step: shownStep(m, dePeriods) }))
    .filter((s): s is { m: StageMatch; index: number; step: number } => s.step != null);
  const latest = (list: typeof shown) =>
    list.reduce<(typeof shown)[number] | null>(
      (best, s) => (!best || s.step > best.step || (s.step === best.step && s.m.orderIndex < best.m.orderIndex) ? s : best),
      null,
    );
  if (viewerId != null) {
    const mine = matches.filter((m) => m.playerAId === viewerId || m.playerBId === viewerId);
    const out = mine.some((m) => m.phase === "DE" && m.status === "RESOLVED" && m.winnerId != null && m.winnerId !== viewerId);
    const last = latest(shown.filter((s) => s.m.playerAId === viewerId || s.m.playerBId === viewerId));
    if (!out || (last && nowMs < endOfStep(last.step))) return last && { index: last.index, step: last.step };
  }
  const best = latest(shown);
  return best && { index: best.index, step: best.step };
}

export interface StageClock {
  playStart: number;
  animMs: number;
  holdMs: number;
  floor: number; // önceden açılmış satırlar (elemede önceki periyotlar)
  lines: number;
}

/** Şu an: maç akıyor (`play`, açılan satır sayısı), sonucu duruyor (`result`) ya da pist boşta (`idle`). */
export function stageView(nowMs: number, c: StageClock | null): { mode: "play" | "result" | "idle"; step: number } {
  if (!c) return { mode: "idle", step: 0 };
  const end = c.playStart + c.animMs;
  if (nowMs >= end + c.holdMs) return { mode: "idle", step: 0 };
  if (nowMs >= end) return { mode: "result", step: c.lines };
  const floor = Math.min(c.floor, c.lines);
  const progress = Math.max(0, (nowMs - c.playStart) / c.animMs);
  return { mode: "play", step: Math.min(c.lines, floor + Math.ceil(progress * (c.lines - floor))) };
}
