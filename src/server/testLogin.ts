/**
 * Test hesapları girişi (kullanıcı kararı 24.12) — canlı kontrol için İKİ sabit hesap; Google girişi gerekmez.
 * Güvenlik sınırı: buradan yalnız aşağıdaki iki hesaba girilebilir, gerçek oyuncu hesabına ASLA. Anahtar
 * (`TEST_LOGIN_KEY`, Vercel env) yoksa ya da kısaysa özellik kapalıdır (404). Anahtar URL'e/loga yazılmaz (yalnız POST).
 */
import { createHash, timingSafeEqual } from "node:crypto";

/** `.invalid` hiçbir zaman gerçek olamaz (RFC 2606) → Google girişiyle bu hesaplara ulaşılamaz. */
export const TEST_ACCOUNTS = { "1": "test-1@lotpgame.invalid", "2": "test-2@lotpgame.invalid" } as const;
export type TestAccountNo = keyof typeof TEST_ACCOUNTS;

const MIN_KEY_LENGTH = 32;

export function testLoginEnabled(expected: string | undefined): expected is string {
  return !!expected && expected.length >= MIN_KEY_LENGTH;
}

export function testKeyMatches(given: string, expected: string | undefined): boolean {
  if (!testLoginEnabled(expected)) return false;
  const h = (s: string) => createHash("sha256").update(s).digest(); // eşit uzunluk → sabit süreli karşılaştırma
  return timingSafeEqual(h(given), h(expected));
}

export function testAccountEmail(who: string): string | null {
  return Object.hasOwn(TEST_ACCOUNTS, who) ? TEST_ACCOUNTS[who as TestAccountNo] : null;
}

export function isTestAccount(email: string | null | undefined): boolean {
  return !!email && Object.values<string>(TEST_ACCOUNTS).includes(email);
}
