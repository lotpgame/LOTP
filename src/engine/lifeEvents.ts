/**
 * Hayat Olayları (Event) Motoru — Dilim 3 (docs/EKIPMAN_VE_OLAYLAR.md §5). Bir çocuk→genç sporcunun
 * kariyerinde ~haftada 1 küçük olay yaşanır (psikoloji; kullanıcı 29.11: 2→1). Deterministik (seeded),
 * etkiler KÜÇÜK. Ton (olumlu/olumsuz) haftaya göre rng ile ~%50 → uzun vadede dengeli. 3-1: yalnız psikoloji;
 * malzeme olayları + fırsat teklifleri sonraki dilimler.
 */
import { clamp } from "./domain";
import type { Gender, Weapon } from "./domain";
import type { SeededRng } from "./probability";
import type { Psychology } from "./psychology";
import type { AgeCategory } from "./domain";
import { activeInSlot, BREAKABLE_AT, damageActive, itemsForWeapon, type EquipmentSlot, type KitItemState } from "./equipment";

export const EVENTS_PER_WEEK = 1;

export interface LifeEvent {
  key: string; // i18n: event.<key>
  tone: "pos" | "neg"; // DENGE: her hafta 1 olumlu + 1 olumsuz (oyuncu hep kötüden bırakmasın)
  weight: number; // seçilme ağırlığı (sık/nadir)
  morale?: number;
  motivation?: number;
  confidence?: number;
  stress?: number;
  minAge?: number; // yaş kapısı (örn. sınav/ergenlik)
  maxAge?: number;
}

// Etkiler KÜÇÜK (±2–5). Yaşa duyarlı olanlar min/maxAge taşır.
export const LIFE_EVENTS: readonly LifeEvent[] = [
  // — Olumlu —
  { key: "goodDay", tone: "pos", weight: 10, morale: 4 },
  { key: "coachPraise", tone: "pos", weight: 8, confidence: 4, motivation: 2 },
  { key: "familySupport", tone: "pos", weight: 7, morale: 4, stress: -3 },
  { key: "wellRested", tone: "pos", weight: 7, stress: -4 },
  { key: "smallGoal", tone: "pos", weight: 6, motivation: 4 },
  { key: "teammateWin", tone: "pos", weight: 6, morale: 3 },
  { key: "gearLove", tone: "pos", weight: 5, motivation: 3 },
  { key: "goodReport", tone: "pos", weight: 5, morale: 3, minAge: 9 }, // karne
  { key: "inPress", tone: "pos", weight: 3, morale: 4 },
  { key: "metIdol", tone: "pos", weight: 1, motivation: 8 }, // nadir, güçlü
  // — Olumsuz —
  { key: "badDay", tone: "neg", weight: 10, morale: -4 },
  { key: "coachCritique", tone: "neg", weight: 7, confidence: -4, stress: 3 },
  { key: "schoolBusy", tone: "neg", weight: 7, motivation: -3, stress: 3, minAge: 9 },
  { key: "examWeek", tone: "neg", weight: 6, motivation: -4, stress: 2, minAge: 10 },
  { key: "slumpTraining", tone: "neg", weight: 6, confidence: -4 },
  { key: "rivalryTension", tone: "neg", weight: 5, stress: 4, motivation: 2 },
  { key: "nervousBigMatch", tone: "neg", weight: 5, stress: 4 },
  { key: "travelTired", tone: "neg", weight: 4, stress: 2 },
  { key: "growthSpurt", tone: "neg", weight: 3, confidence: -3, minAge: 12, maxAge: 16 }, // ergenlik
  { key: "teammateLeft", tone: "neg", weight: 3, morale: -3 },
] as const;

function pickWeighted<T extends { weight: number }>(rng: SeededRng, pool: readonly T[]): T | null {
  if (pool.length === 0) return null;
  const total = pool.reduce((s, e) => s + e.weight, 0);
  let r = rng.next() * total;
  for (const e of pool) {
    r -= e.weight;
    if (r <= 0) return e;
  }
  return pool[pool.length - 1];
}

/**
 * Bir haftanın TEK psikoloji olayı (kullanıcı 29.11: 2→1/hafta). Ton (olumlu/olumsuz) rng ile ~%50/%50 seçilir
 * → her hafta tek olay ama uzun vadede dengeli (oyuncu hep kötüden yılmaz). Yaş kapısı seçilen tonu boşaltırsa
 * diğer tondan alınır. Ağırlıklı + deterministik (oyuncu+hafta tohumu).
 */
export function rollWeeklyEvents(rng: SeededRng, age: number): LifeEvent[] {
  const fits = (e: LifeEvent) => (e.minAge == null || age >= e.minAge) && (e.maxAge == null || age <= e.maxAge);
  const primary = rng.next() < 0.5 ? "pos" : "neg";
  const pick =
    pickWeighted(rng, LIFE_EVENTS.filter((e) => e.tone === primary && fits(e))) ??
    pickWeighted(rng, LIFE_EVENTS.filter((e) => e.tone !== primary && fits(e)));
  return pick ? [pick] : [];
}

// ——— Malzeme olayları (Dilim 3-2): kırılma/yıpranma (NEGATİF). Harçlık/hediye (POZİTİF) artık AYRI grup (haftalık).
// Kırılma NADİR — her hafta değil; `MATERIAL_WEEK_CHANCE` ile kapılı. Kırılınca yedek devreye girer (2C).
export interface MaterialEvent {
  key: string; // i18n: event.<key>
  tone: "pos" | "neg";
  weight: number;
  denar?: number; // pos: harçlık/hediye (+Denar)
  effect?: "breakWeapon" | "wearWeapon" | "breakCord" | "breakMaskCord"; // neg: hangi parça kırılır/yıpranır
  durabilityHit?: number; // wearWeapon: aktif silahın dayanıklılığından düşülür
  weapons?: readonly Weapon[]; // yalnız bu silahlarda geçerli (ör. maske kordonu flöre+kılıç; epede yok). yoksa hepsi.
}

// Yalnız NEGATİF (kırılma/yıpranma). Harçlık ayrı (ALLOWANCE_EVENTS, haftalık).
export const MATERIAL_EVENTS: readonly MaterialEvent[] = [
  { key: "weaponBroke", tone: "neg", weight: 4, effect: "breakWeapon" },
  { key: "gearChipped", tone: "neg", weight: 7, effect: "wearWeapon", durabilityHit: 5 },
  { key: "bodyCordBroke", tone: "neg", weight: 4, effect: "breakCord" }, // vücut kordonu — tüm silahlar
  { key: "maskCordBroke", tone: "neg", weight: 3, effect: "breakMaskCord", weapons: ["FOIL", "SABRE"] }, // maske kordonu yalnız flöre/kılıç
] as const;

// Harçlık/hediye (POZİTİF, +Denar) — HER hafta 1 tane (kullanıcı 29.11: kırılmadan bağımsız, düzenli küçük gelir).
// Sıcak küçük anlar; oyuncuyu gülümsetsin. Doğum günü BURADA YOK → oyun yılında 1 kez, ayrı (BIRTHDAY_DENAR).
export const ALLOWANCE_EVENTS: readonly MaterialEvent[] = [
  { key: "pocketMoney", tone: "pos", weight: 8, denar: 8 },
  { key: "clubGift", tone: "pos", weight: 4, denar: 12 },
  { key: "mowedLawn", tone: "pos", weight: 6, denar: 6 },
  { key: "groceryRun", tone: "pos", weight: 6, denar: 5 },
  { key: "grandmaGift", tone: "pos", weight: 5, denar: 10 },
  { key: "washedCar", tone: "pos", weight: 5, denar: 6 }, // babanın arabası
  { key: "washedMomCar", tone: "pos", weight: 5, denar: 6 }, // annenin arabası
  { key: "foundMoney", tone: "pos", weight: 4, denar: 4 },
] as const;

/** Doğum günü harçlığı — oyun YILINDA 1 kez (quarter sınırı = yaş artışı, ~84 gün). (kullanıcı 29.11) i18n: event.birthdayMoney */
export const BIRTHDAY_DENAR = 15;

/** Haftada silah kırılma/yıpranma olasılığı (nadir). Harçlık ARTIK ayrı (haftalık, ALLOWANCE_EVENTS).
 *  %50 → %25 (kullanıcı 24.12): silah ~5 haftada gidiyordu, harçlıkla yenisi aylar sürüyordu. */
export const MATERIAL_WEEK_CHANCE = 0.25;

/** Bir hafta: olasılıkla (nadir) 1 malzeme olayı (silah/kordon kırılma ya da yıpranma). Harçlık ayrı rollWeeklyAllowance. */
export function rollWeeklyMaterial(rng: SeededRng, weapon: Weapon): MaterialEvent[] {
  if (rng.next() >= MATERIAL_WEEK_CHANCE) return [];
  const fits = (e: MaterialEvent) => !e.weapons || e.weapons.includes(weapon); // silaha uygun (ör. maske kordonu epede yok)
  const neg = pickWeighted(rng, MATERIAL_EVENTS.filter(fits));
  return neg ? [neg] : [];
}

const BREAK_SLOT: Partial<Record<NonNullable<MaterialEvent["effect"]>, EquipmentSlot>> = {
  breakWeapon: "WEAPON",
  breakCord: "CORD",
  breakMaskCord: "MASK_CORD",
};

/**
 * Malzeme olayını çantaya uygular. Sağlam parça (dayanıklılık > BREAKABLE_AT) kırılmaz: silah yalnız hırpalanır,
 * kordona bir şey olmaz. Kullanılabilir parça yoksa olay da yok. `event` = oyuncuya gösterilecek olay (null → hiçbiri).
 */
export function applyMaterialEvent(
  kit: readonly KitItemState[],
  ev: MaterialEvent,
  age: number,
  ageCategory: AgeCategory,
): { kit: KitItemState[]; event: MaterialEvent | null } {
  const slot = (ev.effect && BREAK_SLOT[ev.effect]) || "WEAPON";
  const active = activeInSlot(kit, slot, age, ageCategory);
  if (!active) return { kit: [...kit], event: null };
  if (ev.effect === "wearWeapon") return { kit: damageActive(kit, slot, age, ageCategory, { hit: ev.durabilityHit }), event: ev };
  if (active.durability <= BREAKABLE_AT) return { kit: damageActive(kit, slot, age, ageCategory, { break: true }), event: ev };
  if (slot !== "WEAPON") return { kit: [...kit], event: null };
  const chipped = MATERIAL_EVENTS.find((e) => e.effect === "wearWeapon")!;
  return { kit: damageActive(kit, slot, age, ageCategory, { hit: chipped.durabilityHit }), event: chipped };
}

/** HER hafta 1 harçlık/hediye olayı (kullanıcı 29.11): kırılmadan bağımsız, düzenli küçük Denar geliri. Hep bir olay döner. */
export function rollWeeklyAllowance(rng: SeededRng): MaterialEvent {
  return pickWeighted(rng, ALLOWANCE_EVENTS)!;
}

// ——— Fırsat / indirim teklifleri (Dilim 3-3): HER malzeme için süreli indirim. Kaçırırsan gider. ———
export interface GearOffer {
  itemId: string;
  discountPct: number; // 30/40/50
  expiresDay: number; // bu dünya gününe kadar geçerli (dahil)
}
export const OFFER_WEEK_CHANCE = 0.5; // beta canlılığı: %50 (kullanıcı 29.11) → ortalama ~2 haftada 1 fırsat

/** Bir hafta: olasılıkla, oyuncunun silahına uygun RASTGELE bir parça için süreli indirim teklifi (her malzeme). */
export function rollOffer(rng: SeededRng, weapon: Weapon, currentDay: number, gender?: Gender): GearOffer | null {
  if (rng.next() >= OFFER_WEEK_CHANCE) return null;
  const items = itemsForWeapon(weapon, gender);
  if (items.length === 0) return null;
  const item = rng.pick(items);
  return { itemId: item.id, discountPct: rng.pick([30, 40, 50]), expiresDay: currentDay + rng.int(2, 4) };
}

/** Teklif hâlâ geçerli mi (süre geçmedi)? */
export function offerActive(offer: GearOffer | null | undefined, currentDay: number): offer is GearOffer {
  return offer != null && currentDay <= offer.expiresDay;
}

/** İndirimli fiyat (yuvarlanmış). Teklif yoksa/uyuşmuyorsa tam fiyat. */
export function discountedPrice(fullDenar: number, discountPct: number): number {
  return Math.max(1, Math.round(fullDenar * (1 - discountPct / 100)));
}

/** Olayların psikolojiye toplam etkisini uygular (0–100 sınırlı). */
export function applyEventsToPsych(p: Psychology, events: readonly LifeEvent[]): Psychology {
  const sum = (f: "morale" | "motivation" | "confidence" | "stress") => events.reduce((s, e) => s + (e[f] ?? 0), 0);
  return {
    morale: clamp(p.morale + sum("morale"), 0, 100),
    motivation: clamp(p.motivation + sum("motivation"), 0, 100),
    confidence: clamp(p.confidence + sum("confidence"), 0, 100),
    stress: clamp(p.stress + sum("stress"), 0, 100),
  };
}
