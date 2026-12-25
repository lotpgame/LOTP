import { describe, expect, it } from "vitest";
import { pickStageMatch, shownStep, stageView, type StageMatch } from "@/engine/tournament/stage";

const m = (o: Partial<StageMatch>): StageMatch => ({
  phase: "POOL", status: "RESOLVED", roundNo: 1, orderIndex: 0, playerAId: 1, playerBId: 2, winnerId: 1, log: "a\nb", ...o,
});
const end = (step: number) => step * 100 + 60; // adım s, s*100'de başlar, 60 sürer

describe("Pistteki maç seçimi", () => {
  it("adım: havuz turu; eleme = sonuç adımı + tur + açılan periyot", () => {
    expect(shownStep(m({ roundNo: 3 }), 3)).toBe(3);
    expect(shownStep(m({ status: "PENDING", log: null }), 3)).toBeNull();
    expect(shownStep(m({ phase: "DE", status: "PENDING", roundNo: 2, log: "▸ 1\nx\n▸ 2\ny" }), 3)).toBe(6 + 3 + 2);
    expect(shownStep(m({ phase: "DE", status: "PENDING", log: null }), 3)).toBeNull();
  });

  it("turnuvadaki oyuncu kendi son maçını görür, beş kişilik pulda boş geçtiği tur adımı kaydırmaz", () => {
    const list = [m({ roundNo: 1, playerAId: 9 }), m({ roundNo: 3, playerBId: 9, orderIndex: 5 }), m({ roundNo: 4, orderIndex: 6 })];
    expect(pickStageMatch(list, 9, 3, end, 400)).toEqual({ index: 1, step: 3 });
  });

  it("elenen, son maçı pistten inene kadar kendini; sonra en son oynanan maçı görür", () => {
    const lost = m({ phase: "DE", roundNo: 1, playerAId: 9, winnerId: 2, log: "▸ 1\nx" }); // adım 7
    const other = m({ phase: "DE", roundNo: 1, orderIndex: 3, log: "▸ 1\nx" });
    expect(pickStageMatch([other, lost], 9, 1, end, end(7) - 1)?.index).toBe(1);
    expect(pickStageMatch([other, lost], 9, 1, end, end(7))?.index).toBe(1); // aynı adım: sırası önde olan
    const later = m({ phase: "DE", roundNo: 2, orderIndex: 9, log: "▸ 1\nx" });
    expect(pickStageMatch([other, lost, later], 9, 1, end, end(7))?.index).toBe(2);
  });

  it("izleyici en son oynanan adımın ilk maçını görür; hiç maç yoksa boş", () => {
    expect(pickStageMatch([m({ roundNo: 2, orderIndex: 4 }), m({ roundNo: 2, orderIndex: 2 }), m({ roundNo: 1 })], null, 3, end, 0)?.index).toBe(1);
    expect(pickStageMatch([m({ status: "PENDING", log: null })], null, 3, end, 0)).toBeNull();
  });
});

describe("Pistin akışı", () => {
  const c = { playStart: 1000, animMs: 1000, holdMs: 200, floor: 4, lines: 14 };
  it("satırlar oynama süresine yayılır, önceki periyotlar baştan açıktır", () => {
    expect(stageView(1000, c)).toEqual({ mode: "play", step: 4 });
    expect(stageView(1500, c)).toEqual({ mode: "play", step: 9 });
    expect(stageView(1999, c)).toEqual({ mode: "play", step: 14 });
  });
  it("bitince sonuç bekler, sonra pist boşalır", () => {
    expect(stageView(2000, c)).toEqual({ mode: "result", step: 14 });
    expect(stageView(2199, c).mode).toBe("result");
    expect(stageView(2200, c)).toEqual({ mode: "idle", step: 0 });
    expect(stageView(0, null)).toEqual({ mode: "idle", step: 0 });
  });
});
