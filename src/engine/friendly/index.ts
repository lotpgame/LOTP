/**
 * Dostluk maçı kuralları (kullanıcı kararı 24.12). Aynı ildeki iki sporcu birbirine maç teklif eder. SAF modül: I/O yok.
 * Klasman puanı, ödül, yorgunluk ve malzeme aşınması YOK — kazanç yalnız bir antrenman seansının tecrübesi.
 */
import { MATCH_FORMATS } from "../combat";
import type { AgeCategory } from "../domain";
import { TRAINING_XP } from "../ranking";

/** Teklif ücreti (Denar) — yalnız teklif eden öder; kabul edilmezse geri verilir. */
export const FRIENDLY_FEE = 1;
/** Bir sporcunun bir oyun gününde yapabileceği en çok dostluk maçı. */
export const FRIENDLY_DAILY_LIMIT = 3;
export const FRIENDLY_TOUCHES = MATCH_FORMATS.POOL;
export const FRIENDLY_XP = TRAINING_XP;
/** En fazla kaç yaş kategorisi fark (U10 ile büyükler eşleşmesin). */
export const FRIENDLY_MAX_AGE_GAP = 1;
/** Cevapsız teklif bu süre sonunda düşer ve ücret iade edilir. */
export const FRIENDLY_OFFER_TTL_MS = 24 * 60 * 60 * 1000;

const AGE_ORDER: readonly AgeCategory[] = ["U10", "U12", "U14", "U17", "U21", "SENIOR"];

export interface FriendlySide {
  id: number;
  clubId: number | null; // her şehirde tek kulüp var → aynı kulüp = aynı il
  weapon: string;
  ageCategory: AgeCategory;
}

/** İki sporcu dostluk maçı yapabilir mi: farklı kişi, aynı il, aynı silah, en fazla 1 yaş kategorisi fark. */
export function canPlayFriendly(a: FriendlySide, b: FriendlySide): boolean {
  if (a.id === b.id || a.clubId == null || a.clubId !== b.clubId || a.weapon !== b.weapon) return false;
  return Math.abs(AGE_ORDER.indexOf(a.ageCategory) - AGE_ORDER.indexOf(b.ageCategory)) <= FRIENDLY_MAX_AGE_GAP;
}

/** Bugün kalan hak. Cevap bekleyen kendi teklifin de hakkından yer (kabul edilince maç oynanacak). */
export function friendlySlotsLeft(playedToday: number, pendingSent: number): number {
  return Math.max(0, FRIENDLY_DAILY_LIMIT - playedToday - pendingSent);
}
