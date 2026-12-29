import { describe, expect, it } from "vitest";
import { clubTrainingBase } from "@/engine/environment";
import { createRng } from "@/engine/probability";
import { generateStartingSkills, SKILLS } from "@/engine/skill";
import { applyTraining, visibleGains, type TrainingType } from "@/engine/training";

const TYPES: TrainingType[] = ["TECHNICAL", "PHYSICAL", "MENTAL", "TACTICAL"];

describe("Antrenmanın katkısı oyuncuya görünür", () => {
  it("yeni sporcunun ilk antrenmanı her yaşta ve kulüpte bir artış yazar", () => {
    for (const facility of [40, 60, 90])
      for (const age of [8, 10, 12, 15, 20])
        for (const type of TYPES) {
          const skills = generateStartingSkills(createRng(`g:${facility}:${age}`), { age, profile: "BALANCED" });
          const { gains } = applyTraining(skills, { type, age, currentFatigue: 1, baseStimulus: clubTrainingBase(facility) });
          expect(visibleGains(gains, new Set([type])).length, `${facility}/${age}/${type}`).toBeGreaterThan(0);
        }
  });
  it("öbür alanlara sızan küçük pay yazılmaz, belirginse yazılır", () => {
    const worked = SKILLS.find((s) => s.category === "TECHNICAL")!.key;
    const other = SKILLS.find((s) => s.category === "PHYSICAL")!.key;
    const only = new Set<TrainingType>(["TECHNICAL"]);
    expect(visibleGains({ [worked]: 0.02, [other]: 0.02 }, only)).toEqual([{ key: worked, delta: 0.02 }]);
    expect(visibleGains({ [worked]: 0.02, [other]: 0.06 }, only).map((g) => g.key)).toEqual([other, worked]);
    expect(visibleGains({ [worked]: 0 }, only)).toEqual([]);
  });
});
