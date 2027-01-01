import { describe, expect, it } from "vitest";
import { HALT_MS, clockAt } from "@/app/turnuva/canli/matchParts";
import { landGap, type FencerLook } from "@/app/turnuva/canli/sahne";

describe("maç saati", () => {
  it("tuştan sonra durur, garda dönülünce akar, sıradaki tuşta tam süresine varır", () => {
    const at = (ms: number) => clockAt(108, 98, 2800, ms);
    expect([0, 500, HALT_MS].map(at)).toEqual([108, 108, 108]);
    expect(at(1900)).toBe(103);
    expect(at(2700)).toBeGreaterThanOrEqual(98);
    expect([2800, 5000].map(at)).toEqual([98, 98]);
  });

  it("satırlar çok sıksa durma kısalır, saat yine yetişir", () => {
    expect(clockAt(60, 50, 1200, 600)).toBe(60);
    expect(clockAt(60, 50, 1200, 1200)).toBe(50);
  });

  it("sıradaki tuşun değme gecikmesi hesaba katılır (geç değen hareket → saat daha uzun akar)", () => {
    const look: FencerLook = { weapon: "EPEE", female: false, leftHanded: false, heightCm: 140, bladeSize: 0 };
    const m = { aName: "Ali", bName: "Can", scoreA: 2, scoreB: 0 };
    const log = ["Maç gücü", "▸ 1. Periyot başladı", "Ali parat altı ile savunup ripost yaptı. 1–0", "Ali hamleyle tuşu buldu. 2–0"];
    const looks = { left: look, right: look };
    expect(landGap(log, 2, 2000, m, looks)).toBeGreaterThan(2000); // başlık hemen açılır, ripost geç değer
    expect(landGap(log, 2, 2000, m, looks) + landGap(log, 3, 2000, m, looks)).toBeGreaterThan(4000);
  });
});
