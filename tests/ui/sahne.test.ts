import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BLADES } from "@/app/turnuva/canli/kilic";
import { actionOf, armShape, bladeStretch, choreograph, footwork, posesFor, sceneOf, SHOULDER, sizesOf, spriteKey, STAGE_W, targetOf, type FencerLook, type Looks, type ReachPose, type SceneEvent, type SceneWeapon, type Target } from "@/app/turnuva/canli/sahne";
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
    expect(actionOf("parat dört ile durdurup ripost yaptı", "FOIL")).toMatchObject({ kind: "PARRY", parry: "parat4" });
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

  it("yazıda geçen hedef sahnede de vurulur; savunulan baş hedef sayılmaz", () => {
    const t = (text: string, w: SceneWeapon) => actionOf(text, w).target;
    expect(t("el üstüne kısa ve temiz bir dokunuşla sayıyı aldı", "EPEE")).toBe("HAND");
    expect(t("ön kola hızlı bir kontr atakla değdi", "EPEE")).toBe("ARM");
    expect(t("bacağa/dize alçalan bir dokunuşla sayı aldı", "EPEE")).toBe("LEG");
    expect(t("feint–feint–yan–baş kesme kombinasyonuyla vurdu", "SABRE")).toBe("HEAD");
    expect(targetOf("parat beş ile başı koruyup ripost kesişi yaptı")).toBeUndefined();
    expect(targetOf("patlayıcı bir hücum başlattı")).toBeUndefined();
    expect(targetOf("uzun bir hazırlık dizisinin sonunda açığı buldu")).toBeUndefined();
  });

  it("aynı cümle her dilde aynı hareketi ve hedefi verir", () => {
    const read = (l: Locale, w: SceneWeapon) =>
      Object.values(TOUCH_LINES_BY_TEMPO[l]![w]).flat().map((p) => {
        const { kind, parry, feints, blade, remise } = actionOf(p, w);
        return { p, got: JSON.stringify({ kind, parry, feints, blade, remise, target: targetOf(p) }) };
      });
    const diff: string[] = [];
    for (const w of WEAPONS) {
      const tr = read("tr", w);
      for (const l of LOCALES) {
        const other = read(l, w);
        if (l === "en") continue; // İngilizce havuz daha kısa: satırlar birebir eşleşmez
        expect(other.length).toBe(tr.length);
        other.forEach((x, k) => x.got !== tr[k].got && diff.push(`${w} ${l}: ${x.p} → ${x.got} | tr: ${tr[k].p} → ${tr[k].got}`));
      }
    }
    expect(diff).toEqual([]);
  });

  it("paratlar: üç silahta 4-6-7-8, kılıçta ayrıca 5; parat 3 hiçbir dilde geçmez", () => {
    const parries = (w: SceneWeapon) => posesFor(w).filter((p) => p.startsWith("parat")).sort();
    for (const w of ["FOIL", "EPEE"] as const) expect(parries(w)).toEqual(["parat4", "parat6", "parat7", "parat8"]);
    expect(parries("SABRE")).toEqual(["parat4", "parat5", "parat6", "parat7", "parat8"]);
    for (const l of LOCALES) {
      const lines = Object.values(TOUCH_LINES_BY_TEMPO[l]!["SABRE"]).flat();
      expect(lines.map((p) => actionOf(p, "SABRE").parry), l).toEqual(expect.arrayContaining(["parat7", "parat8"]));
      for (const p of lines) expect(p).not.toMatch(/üç|tierce|terz|tercera|terça|терц|三号/i);
    }
  });

  it("kılıç anlatımında fleş geçmez (kural: ayak çaprazı yasak)", () => {
    for (const l of LOCALES) for (const p of Object.values(TOUCH_LINES_BY_TEMPO[l]!["SABRE"]).flat()) expect(p).not.toMatch(/fleş|flèche|flecha|frecci|флеш|飞刺/i);
  });

  const LOOKS = (weapon: SceneWeapon, [l, r]: readonly [Body, Body] = [GROWN, GROWN]): Looks[] =>
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((n) => ({
      left: { weapon, female: !!(n & 1), leftHanded: !!(n & 2), ...l },
      right: { weapon, female: !!(n & 4), leftHanded: !!(n & 8), ...r },
    }));
  // Oyunda olabilecek uçlar: 8 yaşın en kısası, 10 yaş, yetişkinin en uzunu.
  type Body = Pick<FencerLook, "heightCm" | "bladeSize">;
  const GROWN: Body = { heightCm: 175, bladeSize: 5 };
  const TINY: Body = { heightCm: 113, bladeSize: 0 };
  const TEN: Body = { heightCm: 140, bladeSize: 2 };
  const TALL: Body = { heightCm: 193, bladeSize: 5 };
  const PAIRS = [[GROWN, GROWN], [TINY, TINY], [TINY, TALL], [TALL, TINY], [TEN, TALL], [TALL, TALL], [TINY, TEN]] as const;

  it("koreografi: pistten taşmaz, tek temas, zamanında biter, gardda kapanır (her hareket × hedef × sporcu)", () => {
    const targets: Target[] = ["HEAD", "BODY", "FLANK", "ARM", "HAND", "LEG"];
    for (const weapon of WEAPONS)
      for (const looks of PAIRS.flatMap((p) => LOOKS(weapon, p)))
        for (const kind of ["ATTACK", "EXTEND", "FLECHE", "PARRY", "COUNTER"] as const)
          for (const target of targets)
            for (const side of ["left", "right"] as const) {
              const heavy = kind !== "PARRY" && kind !== "COUNTER";
              const ev: SceneEvent = { type: "touch", side, action: { kind, target, parry: "parat4", remise: kind === "PARRY", ...(heavy && { feints: 2, blade: "BIND" }) } };
              const beats = choreograph(ev, looks);
              const id = `${weapon} ${kind} ${target} ${side} ${JSON.stringify(looks)}`;
              expect(beats.filter((b) => b.hit), id).toHaveLength(1);
              expect(beats.at(-1)!.left.pose).toBe("gard");
              for (const b of beats) expect(b.left.x >= 120 && b.right.x <= STAGE_W - 120 && b.right.x > b.left.x, `${id} ${b.left.x} ${b.right.x}`).toBe(true);
              const hit = beats.find((b) => b.hit)!;
              expect(hit.at, id).toBeLessThanOrEqual(1600); // satır aralığından (1,8 sn) kısa
              expect(Math.abs(hit[side].aim!), id).toBeLessThan(65); // kol doğal sınırda döner
              expect(tipMiss(looks, side, hit[side] as Reaching, hit.hit![0]), id).toBeLessThan(6); // uç, kıvılcımın çaktığı yerde
            }
  });

  type Reaching = { pose: ReachPose; x: number; aim?: number };
  /** Çizilen kılıcın ucu ile temas noktası arasındaki uzaklık (px) — ekrandaki katmanların yaptığı hesabın aynısı. */
  const tipMiss = (looks: Looks, side: "left" | "right", f: Reaching, hit: { x: number; y: number }) => {
    const size = sizesOf(looks)[side];
    const b = BLADES[spriteKey(looks[side], side)][f.pose];
    const k = bladeStretch(b, size);
    const [px, py] = SHOULDER[armShape(looks[side], side, f.pose)];
    const [dx, dy] = [b[0] + (b[2] - b[0]) * k - px, b[1] + (b[3] - b[1]) * k - py];
    const a = ((f.aim ?? 0) * Math.PI) / 180;
    const ahead = (px - 100 + dx * Math.cos(a) - dy * Math.sin(a)) * size.body;
    const tipY = 700 - (700 - (py + dx * Math.sin(a) + dy * Math.cos(a))) * size.body;
    return Math.hypot(f.x + (side === "left" ? ahead : -ahead) - hit.x, tipY - hit.y);
  };

  it("çift temas: boy farkında da iki uç hedefine yetişir", () => {
    for (const weapon of ["EPEE"] as const) // çift tuş yalnız epede sayılır
      for (const looks of PAIRS.flatMap((p) => LOOKS(weapon, p)))
        for (const variant of [0, 1, 2]) {
          const hit = choreograph({ type: "double", variant }, looks).find((b) => b.hit)!;
          const id = `${weapon} ${variant} ${JSON.stringify(looks)}`;
          expect(tipMiss(looks, "left", hit.left as Reaching, hit.hit![0]), id).toBeLessThan(100); // en uç: 8 yaş – 193 cm
          expect(tipMiss(looks, "right", hit.right as Reaching, hit.hit![1]), id).toBeLessThan(100); // en uç: 8 yaş – 193 cm
        }
  });

  it("namlu boyu yalnız numaraya bağlıdır: sporcunun boyu ve poz değiştirmez", () => {
    for (const weapon of WEAPONS)
      for (const looks of LOOKS(weapon, [{ heightCm: 130, bladeSize: 2 }, { heightCm: 165, bladeSize: 2 }])) {
        const size = sizesOf(looks);
        const lengths = (["left", "right"] as const).flatMap((s) =>
          [...posesFor(weapon), "dinlen-kol"].map((p) => {
            const b = BLADES[spriteKey(looks[s], s)][p];
            const strip = Math.hypot(b[2] - b[0], b[3] - b[1]);
            expect(bladeStretch(b, size[s]), p).toBeGreaterThan(0.3);
            return (b[5] - strip + strip * bladeStretch(b, size[s])) * size[s].body;
          }),
        );
        expect(Math.max(...lengths) - Math.min(...lengths)).toBeLessThan(0.01);
      }
    const blade = (bladeSize: 0 | 2 | 5) => sizesOf({ left: { ...LOOKS("FOIL")[0].left, bladeSize }, right: LOOKS("FOIL")[0].right }).left.blade;
    expect(blade(0) / blade(5)).toBeCloseTo(77.5 / 90, 2);
    expect(blade(2) / blade(5)).toBeCloseTo(82.5 / 90, 2);
  });

  it("ayak oyunu: pistte kalır, uçlar rakibe değmez", () => {
    for (const w of WEAPONS)
      for (let seed = 0; seed < 12; seed++)
        for (let n = 0; n < 60; n++) {
          for (const p of PAIRS) for (const looks of LOOKS(w, p).slice(0, 4)) {
            const s = footwork(seed, n, looks);
            expect(s.left.x > 200 && s.right.x < STAGE_W - 200).toBe(true);
            for (const side of ["left", "right"] as const) {
              if (s[side].pose !== "goster") continue;
              const other = side === "left" ? "right" : "left";
              const hand = s[other].x + (other === "left" ? 1 : -1) * 390 * sizesOf(looks)[other].body;
              expect(tipMiss(looks, side, s[side] as Reaching, { x: hand, y: 0 })).toBeGreaterThan(10);
            }
          }
          const b = footwork(seed, n, LOOKS(w)[0]);
          expect(b.hit).toBeUndefined();
          expect(b.at).toBeGreaterThanOrEqual(b.ms - 1);
          expect(b.left.x > 200 && b.right.x < STAGE_W - 200).toBe(true);
          expect(b.right.x - b.left.x).toBeGreaterThanOrEqual(1300);
        }
  });

  it("her pozun çizimi var (cinsiyet × el × silah × taraf)", () => {
    for (const p of ["m-r", "m-l", "f-r", "f-l"])
      for (const w of WEAPONS)
        for (const s of ["L", "R"]) for (const pose of [...posesFor(w), "dinlen", "dinlen-kol"]) expect(existsSync(`public/img/pist/${p}/${w}-${s}/${pose}.webp`)).toBe(true);
  });
});
