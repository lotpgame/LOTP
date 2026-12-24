import { describe, expect, it } from "vitest";
import { canPlayFriendly, FRIENDLY_DAILY_LIMIT, FRIENDLY_FEE, FRIENDLY_TOUCHES, FRIENDLY_XP, friendlySlotsLeft, type FriendlySide } from "@/engine/friendly";
import { TRAINING_XP } from "@/engine/ranking";

const side = (over: Partial<FriendlySide> = {}): FriendlySide => ({ id: 1, clubId: 7, weapon: "EPEE", ageCategory: "U12", ...over });

describe("Dostluk maçı kuralları (24.12)", () => {
  it("oyun sahibinin sayıları: 1 Đ, günde 3 maç, 5 tuş, antrenman kadar tecrübe", () => {
    expect([FRIENDLY_FEE, FRIENDLY_DAILY_LIMIT, FRIENDLY_TOUCHES, FRIENDLY_XP]).toEqual([1, 3, 5, TRAINING_XP]);
  });
  it("yalnız aynı il + aynı silah + en fazla 1 yaş kategorisi fark", () => {
    const me = side();
    expect(canPlayFriendly(me, side({ id: 2 }))).toBe(true);
    expect(canPlayFriendly(me, side({ id: 2, ageCategory: "U10" }))).toBe(true);
    expect(canPlayFriendly(me, side({ id: 2, ageCategory: "U14" }))).toBe(true);
    expect(canPlayFriendly(me, side({ id: 2, ageCategory: "U17" }))).toBe(false);
    expect(canPlayFriendly(me, side({ id: 2, clubId: 8 }))).toBe(false); // başka il
    expect(canPlayFriendly(me, side({ id: 2, weapon: "FOIL" }))).toBe(false);
    expect(canPlayFriendly(me, me)).toBe(false); // kendine teklif olmaz
    expect(canPlayFriendly(side({ clubId: null }), side({ id: 2, clubId: null }))).toBe(false);
  });
  it("kalan hak: oynanan + bekleyen teklif 3'ü geçemez", () => {
    expect(friendlySlotsLeft(0, 0)).toBe(3);
    expect(friendlySlotsLeft(1, 1)).toBe(1);
    expect(friendlySlotsLeft(3, 0)).toBe(0);
    expect(friendlySlotsLeft(2, 2)).toBe(0);
  });
});
