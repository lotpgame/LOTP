/**
 * Dostluk maçının periyot periyot akışı (kullanıcı 25.12) — SAF: durum alır, yeni durum döner. Maçı başlatan sporcu
 * (`by`) her periyottan önce taktiğini seçer; oyunda olmayan taraf kayıtlı taktiğiyle oynar. Tuşlar turnuvayla aynı
 * çekirdekte (`advanceDeBoutPeriod`) çözülür. Durum maçın başındaki sporcu görüntülerini taşır: arada antrenman yapmak
 * süren maçı değiştirmez.
 */
import { advanceDeBoutPeriod, deBoutFinishLine, newDeBout, type Combatant, type DeBoutState, type Tactic } from "../combat";
import type { Locale } from "@/i18n";

/** Periyot öncesi taktik seçme süresi (sn). */
export const FRIENDLY_BREAK_SEC = 10;
/** Yarıda bırakılan maç bu süre sonunda kayıtlı taktiklerle tamamlanır → rakip sonuçsuz kalmaz. */
export const FRIENDLY_ABANDON_MS = 10 * 60 * 1000;

export interface FriendlyBout {
  by: number;
  left: Combatant;
  right: Combatant;
  seed: string;
  touches: number;
  periods: number;
  periodSeconds?: number; // 01.01.2027 öncesi başlamış maçlarda yok → 3 dk
  locale: Locale;
  state: DeBoutState;
}

export function newFriendlyBout(init: Omit<FriendlyBout, "state">): FriendlyBout {
  return { ...init, state: newDeBout() };
}

/** `by` sporcusunun kayıtlı taktiği (seçim yapmazsa bu geçerli). */
export function savedTactic(b: FriendlyBout): Tactic {
  return (b.by === b.left.id ? b.left : b.right).tactic ?? "BALANCED";
}

/** Sıradaki periyodu `by` sporcusunun taktiğiyle oynatır. */
export function playFriendlyPeriod(b: FriendlyBout, tactic: Tactic): FriendlyBout {
  const of = (c: Combatant): Tactic => (c.id === b.by ? tactic : (c.tactic ?? "BALANCED"));
  const { touches, periods, periodSeconds, locale } = b;
  const state = advanceDeBoutPeriod(b.left, b.right, b.seed, b.state, { touches, periods, periodSeconds, locale, tacticA: of(b.left), tacticB: of(b.right) });
  if (state.decided && !b.state.decided) state.log = [...state.log, deBoutFinishLine(b.left, b.right, state, locale)];
  return { ...b, state };
}
