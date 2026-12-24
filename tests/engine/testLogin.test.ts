import { describe, expect, it } from "vitest";
import { isTestAccount, TEST_ACCOUNTS, testAccountEmail, testKeyMatches, testLoginEnabled } from "@/server/testLogin";

const KEY = "k".repeat(40);

describe("test hesabı girişi", () => {
  it("anahtar yoksa ya da kısaysa kapalıdır; boş anahtar boş ayarla eşleşmez", () => {
    for (const e of [undefined, "", "kisa", "k".repeat(31)]) {
      expect(testLoginEnabled(e)).toBe(false);
      expect(testKeyMatches(e ?? "", e)).toBe(false);
    }
  });
  it("yalnız tam anahtar geçer", () => {
    expect(testKeyMatches(KEY, KEY)).toBe(true);
    for (const k of ["", KEY.slice(1), KEY + "k", KEY.toUpperCase()]) expect(testKeyMatches(k, KEY)).toBe(false);
  });
  it("yalnız iki sabit hesaba çıkar; gerçek e-postaya asla", () => {
    expect(testAccountEmail("1")).toBe(TEST_ACCOUNTS["1"]);
    for (const w of ["", "3", "a@gmail.com", "constructor", "__proto__"]) expect(testAccountEmail(w)).toBeNull();
    for (const e of [null, undefined, "", "a@gmail.com", "test-3@lotpgame.invalid"]) expect(isTestAccount(e)).toBe(false);
    expect(Object.values(TEST_ACCOUNTS).every((e) => e.endsWith(".invalid"))).toBe(true);
  });
});
