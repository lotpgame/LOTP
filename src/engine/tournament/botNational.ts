/**
 * Yalnız botların oynadığı ulusal şampiyonalar — SAF kurallar (kullanıcı 25.12): gerçek oyuncusu olmayan ülkelerde de
 * şampiyona yapılır, klasman ve milli takım (ilk 4) oluşur. Kalıcılık ve sıra: src/server/botNationals.ts.
 */
import { ageToCategory, type AgeCategory } from "../domain";
import { START_AGE } from "../player";
import { rankingPointsForPosition } from "../ranking";
import { activityForDay } from "../season";

/** Bot şampiyonasına en çok kaç sporcu girer (Türkiye gibi çok şehirli ülkede her hafta başka bir grup). */
export const BOT_FIELD_MAX = 64;

/** [from, to] aralığındaki ulusal şampiyona günleri. */
export function nationalDays(from: number, to: number): number[] {
  const days: number[] = [];
  for (let d = Math.max(0, from); d <= to; d++) {
    const a = activityForDay(d);
    if (a.kind === "TOURNAMENT" && a.level === "TURKIYE") days.push(d);
  }
  return days;
}

/** Dünya botlarının o quarter'daki yaş kategorisi: hepsi 8 yaşında başladı, quarter başına bir yaş büyür. */
export function botCategory(quarter: number): AgeCategory {
  return ageToCategory(START_AGE + quarter - 1);
}

/** Dereceleri puana göre gruplar: aynı puanı alanlar tek yazmada güncellenir. Puansız derece atlanır. */
export function nationalPointGroups(standings: readonly { playerId: number; position: number }[]): { points: number; playerIds: number[] }[] {
  const groups = new Map<number, number[]>();
  for (const s of standings) {
    const points = rankingPointsForPosition(s.position, "TURKIYE");
    if (points > 0) groups.set(points, [...(groups.get(points) ?? []), s.playerId]);
  }
  return [...groups].map(([points, playerIds]) => ({ points, playerIds }));
}
