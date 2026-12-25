/**
 * 7 günlük hafta şeridi verisi — bugünden itibaren 7 gün. YALNIZ mevcut veriden: sabit haftalık program
 * (engine), yaklaşan turnuvalar + kayıt durumu (sunucu DTO'su) ve oyuncunun haftalık antrenman planı.
 * Yaklaşan listede olmayan program günü (yaşa kapalı uluslararası Pazar) antrenman sayılır.
 * Şerit, başlıktaki "bugün" (kariyer günü) ile başlar → "Bugün" kartı ve alt çubukla hep aynı gün. Kariyer günü
 * dünya gününün gerisindeyse (örn. dünkü turnuva hâlâ "Katıl/Geç" bekliyor) aradaki günlerin kaydı kapanmıştır ve
 * yaklaşan listede yoktur → programdan okunur (yalnız yurt içi turnuva; uluslararası yaş kuralı sunucuda, burada
 * tekrar edilmez). Bugünkü turnuva bitince kariyer günü yarına geçer → şerit de yarından başlar.
 */
import { activityForDay, dayOfWeek } from "@/engine/season";

const DOMESTIC = new Set(["IL", "TURKIYE", "OPEN"]);

export interface WeekDay {
  worldDay: number;
  dow: number; // 0 = Pazartesi … 6 = Pazar
  today: boolean;
  kind: "TOURNAMENT" | "TRAINING";
  level?: string;
  label?: string;
  registered?: boolean; // yalnız gelecek günler (bugünün kaydı kapanmıştır)
  qualified?: boolean;
  training?: string; // plan seansı (TECHNICAL … REST)
}

/** Başlık DTO'sundan bugünün bilgisi + kariyer günü. */
export function todayFromHeader(
  h: { careerDay: number; today: { kind: "TRAINING" | "TOURNAMENT"; level?: string; label?: string; qualified?: boolean } } | null,
) {
  return h && { ...h.today, day: h.careerDay };
}

export function buildWeek(
  worldToday: number,
  plan: readonly string[],
  upcoming: readonly { worldDay: number; level: string; label: string; registered: boolean; qualified: boolean }[],
  todayInfo: { day: number; kind: "TRAINING" | "TOURNAMENT"; level?: string; label?: string; qualified?: boolean } | null,
): WeekDay[] {
  const byDay = new Map(upcoming.map((u) => [u.worldDay, u]));
  const start = todayInfo?.day ?? worldToday;
  return Array.from({ length: 7 }, (_, i) => {
    const d = start + i;
    const dow = dayOfWeek(d);
    const training = plan[dow] ?? "REST";
    if (i === 0 && todayInfo?.kind === "TOURNAMENT") {
      return { worldDay: d, dow, today: true, kind: "TOURNAMENT", level: todayInfo.level, label: todayInfo.label, qualified: todayInfo.qualified };
    }
    if (i > 0 && d <= worldToday) {
      const act = activityForDay(d);
      if (act.kind === "TOURNAMENT" && DOMESTIC.has(act.level)) return { worldDay: d, dow, today: false, kind: "TOURNAMENT", level: act.level };
    }
    const u = byDay.get(d);
    if (i > 0 && u) {
      return { worldDay: d, dow, today: false, kind: "TOURNAMENT", level: u.level, label: u.label, registered: u.registered, qualified: u.qualified };
    }
    return { worldDay: d, dow, today: i === 0, kind: "TRAINING", training };
  });
}
