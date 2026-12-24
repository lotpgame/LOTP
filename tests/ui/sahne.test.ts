import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { actionOf, choreograph, posesFor, sceneOf, STAGE_W, type SceneEvent, type SceneWeapon } from "@/app/turnuva/canli/sahne";
import { MATCH_FORMATS, simulateMatch, TOUCH_LINES_BY_TEMPO, type Combatant } from "@/engine/combat";
import { createRng } from "@/engine/probability";
import { SKILL_KEYS, type PlayerSkills } from "@/engine/skill";
import type { Locale } from "@/i18n";

const WEAPONS: SceneWeapon[] = ["FOIL", "EPEE", "SABRE"];
const LOCALES: Locale[] = ["tr", "en", "de", "fr", "es", "it", "ru", "pt", "zh"];
const kinds = (l: Locale, w: SceneWeapon) =>
  Object.values(TOUCH_LINES_BY_TEMPO[l]![w]).flat().map((p) => actionOf(p, w).kind);

describe("pist sahnesi — yazı ile çizim aynı hareketi gösterir", () => {
  it("adı geçen parat çizilir", () => {
    expect(actionOf("parat dört ile durdurup ripost yaptı", "FOIL")).toEqual({ kind: "PARRY", parry: "parat4" });
    expect(actionOf("parat sekiz sonrası ripost ile el üstüne dokundu", "EPEE").parry).toBe("parat8");
    expect(actionOf("parat beş ile başı koruyup ripost kesişi yaptı", "SABRE").parry).toBe("parat5");
  });

  it("fleş yalnız flöre/epede çizilir; bate savunmayı aştıysa parat sayılmaz", () => {
    expect(actionOf("hızlı bir fleşle öne çıkıp vurdu", "FOIL").kind).toBe("FLECHE");
    expect(actionOf("fleşle patlayıp baş kesişi yaptı", "SABRE").kind).toBe("ATTACK");
    expect(actionOf("прошёл защиту батман–переводом и попал", "FOIL").kind).toBe("ATTACK");
    expect(actionOf("tocó el antebrazo con un golpe de parada rápido", "EPEE").kind).toBe("COUNTER");
  });

  it("her dilde flörede fleş ve parat, epede kontra tanınır", () => {
    for (const l of LOCALES) {
      expect(kinds(l, "FOIL"), l).toEqual(expect.arrayContaining(["FLECHE", "PARRY"]));
      expect(kinds(l, "EPEE").filter((k) => k === "COUNTER").length, l).toBeGreaterThanOrEqual(3);
      expect(kinds(l, "SABRE"), l).toContain("PARRY");
    }
  });

  it("sahnedeki tuşlar maçın gerçek skoruna eşittir (tüm silahlar, tüm diller)", () => {
    const skills = Object.fromEntries(SKILL_KEYS.map((k) => [k, { current: 60, potential: 100, floor: 0, ceiling: 100 }])) as PlayerSkills;
    const c = (id: number, name: string, weapon: SceneWeapon): Combatant => ({ id, name, weapon, skills, fatigue: 0 });
    for (const weapon of WEAPONS)
      for (const locale of LOCALES)
        for (let i = 0; i < 6; i++) {
          const r = simulateMatch(c(1, "Dört Quinta", weapon), c(2, "Ada Sexta", weapon), createRng(`s${i}`), MATCH_FORMATS.POOL, locale);
          const m = { aName: "Dört Quinta", bName: "Ada Sexta", scoreA: r.scoreA, scoreB: r.scoreB, weapon };
          const n = { left: 0, right: 0 };
          r.log.forEach((_, k) => {
            const e = sceneOf(r.log, k, m);
            if (e.type === "touch") n[e.side]++;
            if (e.type === "double") (n.left++, n.right++);
          });
          expect(n, `${weapon} ${locale} ${i}: ${r.log.join(" / ")}`).toEqual({ left: r.scoreA, right: r.scoreB });
        }
  });

  it("koreografi: pistten taşmaz, her tuşun tek teması var, gardda biter; sağ taraf solun aynasıdır", () => {
    for (const weapon of WEAPONS)
      for (const kind of ["ATTACK", "FLECHE", "PARRY", "COUNTER"] as const) {
        const ev = (side: "left" | "right"): SceneEvent => ({ type: "touch", side, action: { kind, feint: kind === "ATTACK", parry: "parat4" } });
        const L = choreograph(ev("left"), weapon);
        const R = choreograph(ev("right"), weapon);
        expect(L.filter((b) => b.hit)).toHaveLength(1);
        expect(L.at(-1)!.left.pose).toBe("gard");
        for (const b of L) expect(b.left.x > 150 && b.right.x < STAGE_W - 150 && b.right.x > b.left.x).toBe(true);
        expect(L.find((b) => b.hit)!.at).toBeLessThan(1500); // satır aralığından (1,8 sn) kısa
        L.forEach((b, i) => expect(R[i].right.x).toBe(STAGE_W - b.left.x));
      }
  });

  it("her pozun çizimi var (cinsiyet × el × silah × taraf)", () => {
    for (const p of ["m-r", "m-l", "f-r", "f-l"])
      for (const w of WEAPONS)
        for (const s of ["L", "R"]) for (const pose of posesFor(w)) expect(existsSync(`public/img/pist/${p}/${w}-${s}/${pose}.webp`)).toBe(true);
  });
});
