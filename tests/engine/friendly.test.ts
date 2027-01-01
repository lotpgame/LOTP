import { describe, expect, it } from "vitest";
import { canPlayFriendly, FRIENDLY_DAILY_LIMIT, FRIENDLY_FEE, FRIENDLY_XP, friendlyFormat, friendlySlotsLeft, pickPartners, type FriendlySide } from "@/engine/friendly";
import { TRAINING_XP } from "@/engine/ranking";

const side = (over: Partial<FriendlySide> = {}): FriendlySide => ({ id: 1, clubId: 7, weapon: "EPEE", ageCategory: "U12", ...over });

describe("Dostluk maçı kuralları (24.12)", () => {
  it("oyun sahibinin sayıları: 1 Đ, günde 3 maç, antrenman kadar tecrübe", () => {
    expect([FRIENDLY_FEE, FRIENDLY_DAILY_LIMIT, FRIENDLY_XP]).toEqual([1, 3, TRAINING_XP]);
  });
  it("eleme maçı gibi: küçüğün ölçüsü geçer (U10 8, U12 10, üstü 15 tuş); sıra fark etmez", () => {
    const u10 = { touches: 8, periods: 2, periodSeconds: 120 };
    expect(friendlyFormat("U10", "U10")).toEqual(u10);
    expect(friendlyFormat("U12", "U10")).toEqual(u10);
    expect(friendlyFormat("U10", "U12")).toEqual(u10);
    expect(friendlyFormat("SENIOR", "U10")).toEqual(u10);
    expect(friendlyFormat("U12", "U14")).toEqual({ touches: 10, periods: 2, periodSeconds: 180 });
    expect(friendlyFormat("SENIOR", "U21")).toEqual({ touches: 15, periods: 3, periodSeconds: 180 });
  });
  it("yalnız aynı il + aynı silah; yaş fark etmez (25.12)", () => {
    const me = side();
    expect(canPlayFriendly(me, side({ id: 2 }))).toBe(true);
    expect(canPlayFriendly(me, side({ id: 2, ageCategory: "U10" }))).toBe(true);
    expect(canPlayFriendly(me, side({ id: 2, ageCategory: "U17" }))).toBe(true);
    expect(canPlayFriendly(side({ ageCategory: "U10" }), side({ id: 2, ageCategory: "SENIOR" }))).toBe(true);
    expect(canPlayFriendly(me, side({ id: 2, clubId: 8 }))).toBe(false); // başka il
    expect(canPlayFriendly(me, side({ id: 2, weapon: "FOIL" }))).toBe(false);
    expect(canPlayFriendly(me, me)).toBe(false); // kendine teklif olmaz
    expect(canPlayFriendly(side({ clubId: null }), side({ id: 2, clubId: null }))).toBe(false);
  });
  it("antrenman partneri: bir kız bir erkek; biri yoksa ikisi de aynı (25.12)", () => {
    const p = (id: number, gender: string) => ({ id, gender });
    const ids = (list: { id: number; gender: string }[]) => pickPartners(list).map((x) => x.id);
    expect(ids([p(1, "MALE"), p(2, "MALE"), p(3, "FEMALE")])).toEqual([3, 1]);
    expect(ids([p(1, "MALE"), p(2, "MALE"), p(3, "MALE")])).toEqual([1, 2]);
    expect(ids([p(1, "FEMALE")])).toEqual([1]);
    expect(ids([])).toEqual([]);
  });
  it("kalan hak: oynanan + bekleyen teklif 3'ü geçemez", () => {
    expect(friendlySlotsLeft(0, 0)).toBe(3);
    expect(friendlySlotsLeft(1, 1)).toBe(1);
    expect(friendlySlotsLeft(3, 0)).toBe(0);
    expect(friendlySlotsLeft(2, 2)).toBe(0);
  });
});
