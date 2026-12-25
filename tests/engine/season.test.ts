import { describe, expect, it } from "vitest";
import {
  DAYS_PER_MONTH,
  DAYS_PER_QUARTER,
  FIRST_SUNDAY_CHAMPIONSHIP,
  NEW_CALENDAR_FROM_DAY,
  SUNDAY_CALENDAR_FROM_DAY,
  activityForDay,
  dayOfWeek,
  levelAllowedForCategory,
  monthOfQuarter,
  qualifies,
  quarterOf,
} from "@/engine/season";
import { ageToCategory } from "@/engine/domain";
import { worldDayStartMs, worldEventStartMs } from "@/engine/worldclock";

describe("Season/zaman modeli (gün-bazlı)", () => {
  it("Q = 12 ay × 7 gün = 84 gün", () => {
    expect(DAYS_PER_MONTH).toBe(7);
    expect(DAYS_PER_QUARTER).toBe(84);
    expect(quarterOf(0)).toBe(1);
    expect(quarterOf(83)).toBe(1);
    expect(quarterOf(84)).toBe(2);
    expect(monthOfQuarter(0)).toBe(1); // h1
    expect(monthOfQuarter(6)).toBe(1);
    expect(monthOfQuarter(7)).toBe(2); // h2
    expect(monthOfQuarter(83)).toBe(12);
    expect(dayOfWeek(0)).toBe(0); // Pazartesi
    expect(dayOfWeek(6)).toBe(6); // Pazar
    expect(dayOfWeek(7)).toBe(0); // sonraki ayın Pazartesi'si
  });

  it("hafta sonu programı (25.12): ulusal her Pazar, uluslararası Cumartesi, Perşembe antrenman; ilki 3 Ocak 17:00 GMT", () => {
    expect(new Date(worldDayStartMs(NEW_CALENDAR_FROM_DAY, {})).toISOString()).toBe("2026-12-25T00:00:00.000Z");
    expect(new Date(worldEventStartMs(SUNDAY_CALENDAR_FROM_DAY, {})).toISOString()).toBe("2026-12-31T17:00:00.000Z");
    expect(new Date(worldEventStartMs(FIRST_SUNDAY_CHAMPIONSHIP, {})).toISOString()).toBe("2027-01-03T17:00:00.000Z");
    // 25 Aralık – 2 Ocak arası turnuva yok; sıradaki ilk turnuva 3 Ocak Pazar.
    for (let d = NEW_CALENDAR_FROM_DAY; d < FIRST_SUNDAY_CHAMPIONSHIP; d++) expect(activityForDay(d).kind).toBe("TRAINING");
    const intl: string[] = [];
    const yearStart = 2 * DAYS_PER_QUARTER; // tam bir yeni-program yılı
    for (let d = SUNDAY_CALENDAR_FROM_DAY; d < yearStart + DAYS_PER_QUARTER; d++) {
      const a = activityForDay(d);
      if (dayOfWeek(d) === 6) expect(a).toEqual({ kind: "TOURNAMENT", level: "TURKIYE", qualification: "OPEN" });
      else if (dayOfWeek(d) !== 5) expect(a.kind).toBe("TRAINING");
      else if (a.kind === "TOURNAMENT" && d >= yearStart) intl.push(a.level);
    }
    expect(intl).toEqual(["SATELLITE", "EUROPEAN", "GRAND_PRIX", "WORLD_CUP"]);
  });

  it("eski program (geçişten önceki günler): Salı İl, Perşembe Türkiye, 2 haftada bir Cmt Open", () => {
    expect(activityForDay(0).kind).toBe("TRAINING"); // Pazartesi
    expect(activityForDay(2).kind).toBe("TRAINING"); // Çarşamba
    expect(activityForDay(4).kind).toBe("TRAINING"); // Cuma
    const sali = activityForDay(1);
    expect(sali).toEqual({ kind: "TOURNAMENT", level: "IL", qualification: "OPEN" });
    const persembe = activityForDay(3);
    expect(persembe.kind).toBe("TOURNAMENT");
    if (persembe.kind === "TOURNAMENT") expect(persembe.level).toBe("TURKIYE");
    const cmt = activityForDay(5);
    if (cmt.kind === "TOURNAMENT") expect(cmt.level).toBe("OPEN");
  });

  it("uluslararası yılda 1 kez, doğru ayların Pazar günü", () => {
    const sundayOf = (month: number) => (month - 1) * DAYS_PER_MONTH + 6;
    const lvl = (d: number) => {
      const a = activityForDay(d);
      return a.kind === "TOURNAMENT" ? a.level : null;
    };
    expect(lvl(sundayOf(4))).toBe("SATELLITE");
    expect(lvl(sundayOf(6))).toBe("EUROPEAN");
    expect(lvl(sundayOf(8))).toBe("GRAND_PRIX");
    expect(lvl(sundayOf(10))).toBe("WORLD_CUP");
    // Normal ayın Pazar'ı antrenman
    expect(activityForDay(sundayOf(1)).kind).toBe("TRAINING");
    expect(activityForDay(sundayOf(2)).kind).toBe("TRAINING");
  });

  it("yaş kapısı: kıta şampiyonası U14'ten, diğer uluslararası U17'den; ulusal herkese", () => {
    const from = (level: Parameters<typeof levelAllowedForCategory>[0]) =>
      (["U10", "U12", "U14", "U17", "U21", "SENIOR"] as const).filter((c) => levelAllowedForCategory(level, c))[0];
    expect(from("TURKIYE")).toBe("U10");
    expect(from("EUROPEAN")).toBe("U14");
    expect(from("SATELLITE")).toBe("U17");
    expect(from("GRAND_PRIX")).toBe("U17");
    expect(from("WORLD_CUP")).toBe("U17");
  });

  it("ilk U14 kıta şampiyonası (8 yaşında başlayan ilk kuşak 12 olunca) 2 Ekim 2027 Cumartesi", () => {
    const day = Array.from({ length: 800 }, (_, i) => i).find((d) => {
      const a = activityForDay(d);
      return a.kind === "TOURNAMENT" && a.level === "EUROPEAN" && levelAllowedForCategory(a.level, ageToCategory(8 + quarterOf(d) - 1));
    })!;
    expect(new Date(worldEventStartMs(day)).toISOString()).toBe("2027-10-02T17:00:00.000Z");
  });

  it("uygunluk: OPEN serbest, TOP16/TOP4 sıralamaya bağlı", () => {
    expect(qualifies("OPEN", null)).toBe(true);
    expect(qualifies("TOP16", null)).toBe(false);
    expect(qualifies("TOP16", 16)).toBe(true);
    expect(qualifies("TOP16", 17)).toBe(false);
    expect(qualifies("TOP4", 4)).toBe(true);
    expect(qualifies("TOP4", 5)).toBe(false);
  });
});
