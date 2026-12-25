/**
 * Dostluk maçı kuralları (kullanıcı kararı 24.12). Aynı ildeki iki sporcu birbirine maç teklif eder. SAF modül: I/O yok.
 * Klasman puanı, ödül, yorgunluk ve malzeme aşınması YOK — kazanç yalnız bir antrenman seansının tecrübesi.
 */
import { deFormat } from "../combat";
import type { AgeCategory } from "../domain";
import { TRAINING_XP } from "../ranking";

/** Teklif ücreti (Denar) — yalnız teklif eden öder; kabul edilmezse geri verilir. */
export const FRIENDLY_FEE = 1;
/** Bir sporcunun bir oyun gününde yapabileceği en çok dostluk maçı. */
export const FRIENDLY_DAILY_LIMIT = 3;
export const FRIENDLY_XP = TRAINING_XP;
/** Cevapsız teklif bu süre sonunda düşer ve ücret iade edilir. */
export const FRIENDLY_OFFER_TTL_MS = 24 * 60 * 60 * 1000;

const AGE_ORDER: readonly AgeCategory[] = ["U10", "U12", "U14", "U17", "U21", "SENIOR"];

export interface FriendlySide {
  id: number;
  clubId: number | null; // her şehirde tek kulüp var → aynı kulüp = aynı il
  weapon: string;
  ageCategory: AgeCategory;
}

/**
 * İki sporcu dostluk maçı yapabilir mi: farklı kişi, aynı il, aynı silah.
 * Yaşa ve cinsiyete BAKILMAZ (kullanıcı 25.12): antrenmandaki gibi herkes birbiriyle oynar.
 */
export function canPlayFriendly(a: FriendlySide, b: FriendlySide): boolean {
  return a.id !== b.id && a.clubId != null && a.clubId === b.clubId && a.weapon === b.weapon;
}

/** Eleme maçı formatı (kullanıcı 25.12): U10 10 tuş, üstü 15 tuş; kategoriler farklıysa KÜÇÜĞÜN formatı. */
export function friendlyFormat(a: AgeCategory, b: AgeCategory): { touches: number; periods: number } {
  return deFormat(AGE_ORDER[Math.min(AGE_ORDER.indexOf(a), AGE_ORDER.indexOf(b))]);
}

/** Günün iki antrenman partneri: bir kız bir erkek (kullanıcı 25.12). Biri hiç yoksa yerini öbürü doldurur. Sıra girdiden gelir. */
export function pickPartners<T extends { gender: string }>(shuffled: readonly T[]): T[] {
  const girl = shuffled.find((p) => p.gender === "FEMALE");
  const boy = shuffled.find((p) => p.gender === "MALE");
  return girl && boy ? [girl, boy] : shuffled.slice(0, 2);
}

/** Bugün kalan hak. Cevap bekleyen kendi teklifin de hakkından yer (kabul edilince maç oynanacak). */
export function friendlySlotsLeft(playedToday: number, pendingSent: number): number {
  return Math.max(0, FRIENDLY_DAILY_LIMIT - playedToday - pendingSent);
}
