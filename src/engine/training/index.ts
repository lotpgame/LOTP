/**
 * Training Engine — antrenmanı ve gelişim uyarısını hesaplar (GDD 14).
 *
 * Sorumluluk: antrenman türü/verim/yorgunluk. Skill'in NİHAİ değerini Skill Engine belirler
 * (GDD 14.97–14.98). Burada gelişim "stimulus"u üretilir ve Skill Engine'in growSkill'i ile
 * uygulanır. M1: günde tek aktivite; verim yaş + yorgunluğa bağlı (GDD 14.32–14.39).
 */
import { clamp, type SkillCategory } from "../domain";
import { SKILLS, growSkill, skillAgeCeiling, type PlayerSkills, type SkillKey } from "../skill";

export type TrainingType = SkillCategory | "REST";

export const TRAINING_TYPES: readonly TrainingType[] = [
  "TECHNICAL",
  "PHYSICAL",
  "MENTAL",
  "TACTICAL",
  "REST",
] as const;

export const PLAN_DAYS = 7; // Pzt=0 … Paz=6

/** Hazır plan: hafta içi antrenman, hafta sonu dinlenme. */
export const DEFAULT_WEEKLY_PLAN: readonly TrainingType[] = ["TECHNICAL", "MENTAL", "PHYSICAL", "MENTAL", "TACTICAL", "REST", "REST"];

/**
 * Kayıtlı haftalık plan. Oyuncu planını kaydedince hep 7 gün yazılır; daha kısası veritabanının eski 3 günlük
 * varsayılanıdır (plana hiç dokunulmamış) → hazır plan geçerli olur, yoksa haftanın 5 günü boşa giderdi.
 */
export function weeklyPlan(saved: string | null | undefined): TrainingType[] {
  const days = (saved ?? "").split(",").filter(Boolean);
  if (days.length < PLAN_DAYS) return [...DEFAULT_WEEKLY_PLAN];
  return days.map((d) => (TRAINING_TYPES.includes(d as TrainingType) ? (d as TrainingType) : "REST"));
}

/** Antrenman türüne göre temel yorgunluk üretimi (GDD 14.35). REST negatif (toparlanma). */
const BASE_FATIGUE: Record<TrainingType, number> = {
  PHYSICAL: 16,
  TECHNICAL: 10,
  TACTICAL: 9,
  MENTAL: 6,
  REST: -28,
};

// #34 (kullanıcı 09-29): per-session büyüme düşürüldü (0.6→0.36) → çocuk yaş-tavanına birkaç haftada değil
// SEZON boyunca yaklaşır ("sürekli gelişiyorum" hissi). Tavan aynı (maturity); yalnız yolculuk yavaşlar.
// Tipik gösterim ~+0.3/seans (eski ~+0.5). Uzun vade (26'ya kadar potansiyele ulaşma) sim ile doğrulandı.
const PRIMARY_STIMULUS = 0.36;
// #18 + #34: çapraz katkı — çalışılan grup tam gelişir, diğerleri bunun küçük bir oranı kadar (yan kazanım).
// 0.12→0.10 (kullanıcı: yan etki ~0.1 fazlaydı, ~0.05 daha makul). Uzmanlaşma biraz daha belirgin olur.
const SPILL_FRACTION = 0.1;

export interface TrainingResult {
  skills: PlayerSkills;
  /** Yorgunluk değişimi (+ artar, − toparlanır). Çağıran 0–100 aralığında tutar. */
  fatigueDelta: number;
  /** Bu antrenmanda gelişen skill'ler ve miktarları (UI'da "Atak +0.3" göstermek için). */
  gains: Partial<Record<SkillKey, number>>;
}

/**
 * Oyuncuya yazılacak kazanımlar: ÇALIŞILAN alanda en küçük artış bile (0.01) görünür; öbür alanlara sızan küçük pay
 * ancak belirginse (0.05) yazılır. Günlük artış kulübe ve yaşa göre 0.01–0.12'dir → tek eşik emeği gizliyordu (29.12).
 */
export function visibleGains(
  gains: Partial<Record<SkillKey, number>>,
  trained: ReadonlySet<TrainingType>,
): { key: SkillKey; delta: number }[] {
  return SKILLS.map((s) => ({ key: s.key, delta: Math.round((gains[s.key] ?? 0) * 100) / 100, worked: trained.has(s.category) }))
    .filter((g) => g.delta >= (g.worked ? 0.01 : 0.05))
    .sort((a, b) => b.delta - a.delta)
    .map(({ key, delta }) => ({ key, delta }));
}

/** Yaşa bağlı öğrenme çarpanı (GDD 14.39): gençler hızlı, yaş ilerledikçe yavaşlar. */
function ageFactor(age: number): number {
  return clamp(1.3 - (age - 12) * 0.03, 0.6, 1.4);
}

/** Yorgunluğa bağlı verim (GDD 14.33): yorgun oyuncu tam verim alamaz. */
function fatigueEfficiency(currentFatigue: number): number {
  return clamp(1 - currentFatigue / 150, 0.4, 1);
}

/**
 * Bir günlük antrenmanı uygular. Saf: girdi skill'leri bozmaz, yeni skill seti döndürür.
 */
export function applyTraining(
  skills: PlayerSkills,
  opts: {
    type: TrainingType;
    age: number;
    currentFatigue: number;
    /** Çevre çarpanı (trait × psikoloji × koç × ekipman × profil). Varsayılan 1. */
    efficiencyMultiplier?: number;
    /** Seans tabanı (kulüp tesis kademesi: 0.05–0.09). Verilmezse PRIMARY_STIMULUS (test/yedek). */
    baseStimulus?: number;
    /** Skill'e özel çarpan (ör. ağırlık → hız gelişimi). Varsayılan 1. */
    skillMultipliers?: Partial<Record<SkillKey, number>>;
  },
): TrainingResult {
  const { type, age, currentFatigue } = opts;
  const fatigueDelta = BASE_FATIGUE[type];

  if (type === "REST") {
    return { skills, fatigueDelta, gains: {} };
  }

  const factor = ageFactor(age);
  const efficiency = fatigueEfficiency(currentFatigue);
  const stimulus = (opts.baseStimulus ?? PRIMARY_STIMULUS) * efficiency * (opts.efficiencyMultiplier ?? 1);

  const next: PlayerSkills = { ...skills };
  const gains: Partial<Record<SkillKey, number>> = {};
  for (const def of SKILLS) {
    // Çalışılan grup tam stimulus; diğer gruplar SPILL_FRACTION kadar (#18 çapraz katkı).
    const spill = def.category === type ? 1 : SPILL_FRACTION;
    const before = next[def.key].current;
    const skillMult = opts.skillMultipliers?.[def.key] ?? 1;
    // Yaşa uygun tavan: 10 yaşındaki oyuncu yetişkin potansiyeline gelişemez (GDD 9.35).
    const ageCap = skillAgeCeiling(next[def.key].potential, next[def.key].floor, age);
    next[def.key] = growSkill(next[def.key], stimulus * spill * skillMult, factor, ageCap);
    const delta = next[def.key].current - before;
    if (delta > 0) gains[def.key] = Math.round(delta * 100) / 100;
  }

  return { skills: next, fatigueDelta, gains };
}
