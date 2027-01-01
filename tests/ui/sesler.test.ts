import { existsSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cuesOf, reactionOf } from "@/app/turnuva/canli/sesler";
import { choreograph, footwork, type FencerLook, type SceneEvent, type SceneWeapon } from "@/app/turnuva/canli/sahne";
import { SOUNDS } from "@/app/ui/sesCalar";

const WEAPONS: SceneWeapon[] = ["FOIL", "EPEE", "SABRE"];
const heard = (ev: SceneEvent, weapon: SceneWeapon) => {
  const look: FencerLook = { weapon, female: false, leftHanded: false, heightCm: 175, bladeSize: 5 };
  const beats = choreograph(ev, { left: look, right: look });
  return beats.slice(1).flatMap((b, i) => cuesOf(beats[i], b, weapon));
};
const count = (cues: ReturnType<typeof heard>, file: string, min = 0) => cues.filter((c) => c.files[0].startsWith(file) && c.gain >= min).length;

describe("maç sesleri — hareketle aynı şeyi söyler", () => {
  it("ses dosyaları yerinde ve toplamı küçük", () => {
    const paths = SOUNDS.map((s) => `public/ses/${s}.mp3`);
    expect(paths.filter((p) => !existsSync(p))).toEqual([]);
    expect(paths.reduce((n, p) => n + statSync(p).size, 0)).toBeLessThan(500_000);
  });

  it("her tuşta cihaz bir kez çalar; beyaz lambanın sesi ayrı; hakem durdurunca çalmaz", () => {
    for (const w of WEAPONS) {
      const action = { kind: "ATTACK", target: "BODY" } as const;
      expect(heard({ type: "touch", side: "left", action }, w).filter((c) => c.files[0] === "cihaz")).toHaveLength(1);
      expect(heard({ type: "touch", side: "right", action }, w).filter((c) => c.files[0] === "cihaz")).toHaveLength(1);
      expect(count(heard({ type: "halt" }, w), "cihaz")).toBe(0);
    }
    expect(heard({ type: "double", variant: 0 }, "EPEE").filter((c) => c.files[0] === "cihaz")).toHaveLength(1);
    const white = heard({ type: "white", side: "left", action: { kind: "ATTACK", target: "LEG" } }, "FOIL");
    expect(white.filter((c) => c.files[0] === "cihaz-beyaz")).toHaveLength(1);
    expect(white.filter((c) => c.files[0] === "cihaz")).toHaveLength(0);
  });

  it("paratta kılıç bir kez çınlar, düz hamlede çınlamaz ama ayak yere vurur", () => {
    for (const w of WEAPONS) {
      const parry = heard({ type: "touch", side: "left", action: { kind: "PARRY", target: "BODY", parry: "parat4" } }, w);
      expect(count(parry, "kilic", 0.5), w).toBe(1);
      const attack = heard({ type: "touch", side: "right", action: { kind: "ATTACK", target: "BODY" } }, w);
      expect(count(attack, "kilic"), w).toBe(0);
      expect(count(attack, "hamle"), w).toBe(1);
    }
  });

  it("ayak oyununda adımlar duyulur, kılıç yalnız hafifçe değer", () => {
    for (const w of WEAPONS) {
      const beats = Array.from({ length: 40 }, (_, n) => footwork(1, n, { left: { weapon: w, female: false, leftHanded: false, heightCm: 175, bladeSize: 5 }, right: { weapon: w, female: false, leftHanded: false, heightCm: 175, bladeSize: 5 } }));
      const cues = beats.slice(1).flatMap((b, i) => cuesOf(beats[i], b, w));
      expect(count(cues, "ayak")).toBeGreaterThan(10);
      expect(count(cues, "kilic", 0.5)).toBe(0);
      expect(count(cues, "cihaz")).toBe(0);
    }
  });

  it("salon: tuşta alkış, başa baş sonda daha güçlü, bitince tezahürat, beyaz lambada sessiz", () => {
    const touch: SceneEvent = { type: "touch", side: "left", action: { kind: "ATTACK", target: "BODY" } };
    expect(reactionOf(touch, false, { a: 4, b: 4 })!.gain).toBeGreaterThan(reactionOf(touch, false, { a: 2, b: 0 })!.gain);
    expect(reactionOf(touch, true, { a: 5, b: 4 })!.files).toEqual(["tezahurat"]);
    expect(reactionOf({ type: "white", side: "left", action: { kind: "ATTACK", target: "LEG" } }, false, null)).toBeNull();
    expect(reactionOf({ type: "idle" }, false, null)).toBeNull();
  });
});
