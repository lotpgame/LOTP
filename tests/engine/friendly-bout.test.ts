import { describe, expect, it } from "vitest";
import { simulateBoutByPeriods, type Combatant } from "@/engine/combat";
import { newFriendlyBout, playFriendlyPeriod, savedTactic, type FriendlyBout } from "@/engine/friendly/bout";
import { createRng } from "@/engine/probability";
import { SKILL_KEYS, type PlayerSkills } from "@/engine/skill";

const fencer = (id: number, level: number, tactic: Combatant["tactic"]): Combatant => ({
  id,
  name: `F${id}`,
  weapon: "FOIL",
  fatigue: 0,
  tactic,
  skills: Object.fromEntries(SKILL_KEYS.map((k) => [k, level])) as unknown as PlayerSkills,
});
const start = (seed: string, by = 1): FriendlyBout =>
  newFriendlyBout({ by, left: fencer(1, 12, "BALANCED"), right: fencer(2, 12, "DEFENSIVE"), seed, touches: 10, periods: 2, locale: "tr" });
const finish = (b: FriendlyBout, tactic = savedTactic(b)): FriendlyBout => {
  while (!b.state.decided) b = playFriendlyPeriod(b, tactic);
  return b;
};

describe("Dostluk maçı periyot periyot (25.12)", () => {
  it("taktik değişmezse tek seferde çözülen maçla birebir aynı", () => {
    for (let i = 0; i < 20; i++) {
      const b = start(`s${i}`);
      const whole = simulateBoutByPeriods(b.left, b.right, createRng(b.seed), { touches: 10, periods: 2, locale: "tr" });
      const { state } = finish(b);
      expect([state.scoreA, state.scoreB, state.winnerId, state.log]).toEqual([whole.scoreA, whole.scoreB, whole.winnerId, whole.log]);
    }
  });
  it("kayıttan (JSON) dönen maç kaldığı yerden aynı sürer", () => {
    const first = playFriendlyPeriod(start("json"), "OFFENSIVE");
    expect(finish(JSON.parse(JSON.stringify(first)) as FriendlyBout, "DEFENSIVE").state).toEqual(finish(first, "DEFENSIVE").state);
  });
  it("seçilen taktik yalnız maçı başlatana uygulanır; ikinci periyotta değişebilir", () => {
    // İlk periyotta bitmeyen bir maç seçilir (periyot süreyle biter; kısa maçta ikinci periyot olmaz).
    let b = Array.from({ length: 20 }, (_, i) => playFriendlyPeriod(start(`taktik${i}`, 2), "OFFENSIVE")).find((x) => !x.state.decided)!;
    b = playFriendlyPeriod(b, "BALANCED");
    const heads = b.state.log.filter((l) => l.startsWith("▸"));
    expect(heads[0]).toContain("F1: Dengeli, F2: Atak");
    expect(heads[1]).toContain("F1: Dengeli, F2: Dengeli");
  });
  it("biten maçta fazladan istek hiçbir şeyi değiştirmez", () => {
    const done = finish(start("son"));
    expect(playFriendlyPeriod(done, "OFFENSIVE").state).toEqual(done.state);
  });
});
