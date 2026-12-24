/**
 * Pist sahnesi — anlatım satırlarını harekete, hareketi koreografiye çevirir. Saf (I/O yok) → testli.
 * Çizim, motorun yazdığı SATIRDAN türetilir: yazıda "parat dört" diyorsa sahnede de parat 4 görünür; ikisi ayrışamaz.
 * Maç sonucuna etkisi yoktur (sonuç sunucuda bitmiştir).
 */
import { lastRevealedScore, scoringSide } from "./matchParts";
import { whiteLampSide } from "@/app/ui/liveBand";

export type SceneWeapon = "FOIL" | "EPEE" | "SABRE";
export type Side = "left" | "right";
export type ActionKind = "ATTACK" | "FLECHE" | "PARRY" | "COUNTER";
export type Pose = "gard" | "goster" | "hamle" | "fles" | "parat4" | "parat5" | "parat6" | "parat7" | "parat8";

export interface FencerLook {
  weapon: SceneWeapon;
  female: boolean;
  leftHanded: boolean;
}

export interface TouchAction {
  kind: ActionKind;
  parry?: Pose; // PARRY: savunanın paratı
  feint?: boolean; // önce aldatma → rakip boş parat alır
}

export type SceneEvent =
  | { type: "touch" | "white"; side: Side; action: TouchAction }
  | { type: "double" }
  | { type: "halt" } // sayı getirmeyen hakem olayı
  | { type: "idle" };

const PARRY = /\bpar(?:at|ry|ried|ada|ade|ata|ato|adas)(?![a-zçğıöşü])|защит|防守/iu;
const RIPOSTE = /rip[ou]st|respuesta|risposta|resposta|ответ|还击/iu;
const COUNTER =
  /karşı atak|kontr atak|uzatılmış kolla|counter-attack|stop-hit|held point-in-line|contre-attaqu|attendu pointe en ligne|coup d'arrêt|konterangriff|konterte|wartete mit klinge|stoppstoß|contraata[qc]|aguardó con punta|golpe de parada|contrattacc|atteso in punta|colpo d'arresto|контратак|контртемп|держал укол в линию|contra-ata[qc]|esperou com a ponta|保持直刺线|反攻|反击|截击|阻击/iu;
const FLECHE = /fleş|fl[eè]che|flecha|frecci|флеш|飞刺/iu;
const FEINT = /feint|\bfint|финт|佯攻|\bfinte/iu;
// Parat 3 (kılıç) için ayrı çizim yok; aynı hattı (dış-üst) kapatan parat 6 çizimi kullanılır.
const PARRY_NO: readonly [RegExp, Pose][] = [
  [/dört|quart|cuarta|кварт|四号/iu, "parat4"],
  [/beş|quint|квинт|五号/iu, "parat5"],
  [/altı|üç|sixt|sexta|sesta|сикст|六号|tierce|terz|tercera|terça|терц|三号/iu, "parat6"],
  [/yedi|septim|s[eé]ptim|settima|sétima|септим|七号/iu, "parat7"],
  [/sekiz|o[ck]tav|ottava|oitava|октав|八号/iu, "parat8"],
];
const PARRIES: Record<SceneWeapon, readonly Pose[]> = {
  FOIL: ["parat4", "parat6", "parat7", "parat8"],
  EPEE: ["parat6", "parat4", "parat8", "parat7"],
  SABRE: ["parat4", "parat6", "parat5"],
};

/** Anlatım kalıbı → hareket. `pick`: numarası yazmayan paratta hangi çizimin seçileceği (satıra göre sabit). */
export function actionOf(text: string, weapon: SceneWeapon, pick = 0): TouchAction {
  const pool = PARRIES[weapon];
  const feint = FEINT.test(text);
  if (PARRY.test(text) && RIPOSTE.test(text)) {
    const named = PARRY_NO.find(([re]) => re.test(text))?.[1];
    return { kind: "PARRY", parry: named && pool.includes(named) ? named : pool[pick % pool.length] };
  }
  if (COUNTER.test(text)) return { kind: "COUNTER" };
  // Kılıçta fleş yasak (ayak çaprazı) → çizimi de yok; hamle gösterilir.
  if (FLECHE.test(text) && weapon !== "SABRE") return { kind: "FLECHE", feint };
  return { kind: "ATTACK", feint };
}

/** Maç dökümünün her satırı için sahne olayı. Kapanış satırı (🏁) skoru kazanan-önce yazdığı için taraf son skordan bulunur. */
export function sceneOf(
  log: string[],
  i: number,
  m: { aName: string; bName: string; scoreA: number; scoreB: number; weapon: SceneWeapon },
): SceneEvent {
  const line = log[i];
  if (line == null) return { type: "idle" };
  // Oyuncu adı kalıplarla karışmasın ("Dört", "Quinta" gibi soyadlar).
  const text = line.replaceAll(m.aName, "").replaceAll(m.bName, "");
  const action = actionOf(text, m.weapon, i + line.length);
  if (line.startsWith("🏁")) {
    const before = lastRevealedScore(log.slice(0, i)) ?? { a: 0, b: 0 };
    if (before.a === m.scoreA && before.b === m.scoreB) return { type: "idle" };
    return { type: "touch", side: m.scoreA >= m.scoreB ? "left" : "right", action };
  }
  if (line.startsWith("⚪")) {
    const white = whiteLampSide(log, i + 1, m.aName, m.bName);
    return white ? { type: "white", side: white.side, action: { kind: "ATTACK" } } : { type: "halt" };
  }
  const side = scoringSide(log, i + 1);
  if (side === "both") return { type: "double" };
  if (side) return { type: "touch", side, action };
  // Başlık satırları (maç gücü, taktik, periyot) hareket değildir; kalan sayısız satırlar hakem olayıdır.
  return i === 0 || line.startsWith("▸") || line.includes(m.aName) ? { type: "idle" } : { type: "halt" };
}

/* ——— Koreografi ——— Birim: çizim pikseli (1200×720 kare; arka ayak x=100, zemin y=700). */

export const STAGE_W = 2100;
const TIP: Record<SceneWeapon, { goster: number; hamle: number; fles: number }> = {
  FOIL: { goster: 885, hamle: 1010, fles: 1070 },
  EPEE: { goster: 860, hamle: 995, fles: 1060 },
  SABRE: { goster: 900, hamle: 1040, fles: 1040 },
};
const CHEST = { gard: 345, hamle: 480 }; // gövde önü (gardda / hamlede)
const FOOT = 100;
// Çizimlerde hamle ucu maske hizasında bitiyor; flörede maske geçersiz hedef → iki sporcu pist derinliğinde hafifçe
// ayrılır, uç göğse iner. Epe ve kılıçta maske geçerli hedef olduğu için gerek yok.
const DEPTH: Record<SceneWeapon, { hitter: number; target: number }> = {
  FOIL: { hitter: 42, target: -24 },
  EPEE: { hitter: 0, target: 0 },
  SABRE: { hitter: 0, target: 0 },
};
const NEUTRAL = 1340; // iki arka ayak arası: uçlar birbirine yeni değiyor

export interface FencerFrame {
  pose: Pose;
  x: number; // arka ayağın pistteki yeri
  y?: number; // pist derinliği: + izleyiciye yakın (aşağı), − uzak
}
export interface Beat {
  at: number; // olay başından itibaren ms
  ms: number; // bu konuma geçiş süresi
  left: FencerFrame;
  right: FencerFrame;
  hit?: { x: number; y: number; color: "red" | "green" | "white" }[]; // temas anı → lamba + kıvılcım
}

const mirror = (x: number) => STAGE_W - x;
const L0 = (STAGE_W - NEUTRAL) / 2;

/** Olayı kare kare harekete döker. Hareket soldan yazılır; sağdaki yapıyorsa aynalanır. */
export function choreograph(ev: SceneEvent, weapon: SceneWeapon): Beat[] {
  const rest: Beat = { at: 0, ms: 320, left: { pose: "gard", x: L0 }, right: { pose: "gard", x: L0 + NEUTRAL } };
  if (ev.type === "idle") return [rest];
  const back = (at: number): Beat => ({ ...rest, at, ms: 520 });
  const tip = TIP[weapon];
  const reach = (t: number, chest: number) => t + chest - 2 * FOOT;

  if (ev.type === "halt") {
    const f = (d: number) => ({ left: { pose: "gard" as Pose, x: (STAGE_W - d) / 2 }, right: { pose: "gard" as Pose, x: (STAGE_W + d) / 2 } });
    return [rest, { at: 380, ms: 300, ...f(1080) }, { at: 760, ms: 0, ...f(1080), hit: [] }, back(1150)];
  }
  if (ev.type === "double") {
    const d = reach(tip.hamle, CHEST.hamle);
    const l = (STAGE_W - d) / 2;
    const pose: Pose = "hamle";
    return [
      rest,
      { at: 650, ms: 190, left: { pose, x: l }, right: { pose, x: l + d } },
      {
        at: 800,
        ms: 0,
        left: { pose, x: l },
        right: { pose, x: l + d },
        hit: [
          { x: l + tip.hamle - FOOT, y: 215, color: "red" },
          { x: l + d - tip.hamle + FOOT, y: 215, color: "green" },
        ],
      },
      back(1500),
    ];
  }

  // Soldaki sporcu sayıyı alıyormuş gibi yazılır: s = sayan, o = rakip.
  const { action } = ev;
  const color = ev.type === "white" ? "white" : ev.side === "left" ? "red" : "green";
  const oppX = L0 + NEUTRAL;
  const depth = DEPTH[weapon];
  type Raw = { at: number; ms: number; s: FencerFrame; o: FencerFrame; hitX?: number };
  const beats: Raw[] = [];
  if (action.kind === "PARRY") {
    const parry = action.parry ?? "parat4";
    const attackX = L0 + reach(tip.hamle, CHEST.gard) + 90; // rakip hamle yapar, ucu parata takılır
    beats.push({ at: 360, ms: 260, s: { pose: "gard", x: L0 }, o: { pose: "gard", x: attackX + 40 } });
    beats.push({ at: 660, ms: 190, s: { pose: parry, x: L0 }, o: { pose: "hamle", x: attackX } });
    const sx = attackX - reach(tip.goster, CHEST.hamle);
    beats.push({ at: 1000, ms: 170, s: { pose: "goster", x: sx }, o: { pose: "hamle", x: attackX } });
    beats.push({ at: 1130, ms: 0, s: { pose: "goster", x: sx }, o: { pose: "hamle", x: attackX }, hitX: sx + tip.goster - FOOT });
  } else if (action.kind === "COUNTER") {
    const d = reach(tip.goster, CHEST.gard); // rakip mesafeye girerken uzanan kol onu durdurur
    beats.push({ at: 360, ms: 420, s: { pose: "gard", x: L0 }, o: { pose: "gard", x: L0 + d + 120 } });
    beats.push({ at: 700, ms: 180, s: { pose: "goster", x: L0 }, o: { pose: "gard", x: L0 + d } });
    beats.push({ at: 850, ms: 0, s: { pose: "goster", x: L0 }, o: { pose: "gard", x: L0 + d }, hitX: L0 + tip.goster - FOOT });
  } else {
    const pose: Pose = action.kind === "FLECHE" ? "fles" : "hamle";
    const t = pose === "fles" ? tip.fles : tip.hamle;
    const sx = oppX - reach(t, CHEST.gard);
    let at = 380;
    const opp: FencerFrame = { pose: action.feint ? PARRIES[weapon][0] : "gard", x: oppX, y: depth.target };
    beats.push({ at, ms: 280, s: { pose: "gard", x: sx - 60 }, o: { pose: "gard", x: oppX, y: depth.target } });
    at += 320;
    if (action.feint) {
      beats.push({ at, ms: 160, s: { pose: "goster", x: sx - 30 }, o: opp });
      at += 260;
    }
    beats.push({ at, ms: 190, s: { pose, x: sx, y: depth.hitter }, o: opp });
    beats.push({ at: at + 150, ms: 0, s: { pose, x: sx, y: depth.hitter }, o: opp, hitX: sx + t - FOOT });
  }
  const last = beats[beats.length - 1];
  const flip = ev.side === "right";
  const out = beats.map((b): Beat => {
    const hit = b.hitX == null ? undefined : [{ x: flip ? mirror(b.hitX) : b.hitX, y: 215, color } as const];
    return flip
      ? { at: b.at, ms: b.ms, left: { ...b.o, x: mirror(b.o.x) }, right: { ...b.s, x: mirror(b.s.x) }, hit }
      : { at: b.at, ms: b.ms, left: b.s, right: b.o, hit };
  });
  return [rest, ...out, back(last.at + 750)];
}

/** Bir silahta sahnede görülebilecek pozlar (önceden yüklenir). */
export function posesFor(weapon: SceneWeapon): Pose[] {
  const base: Pose[] = ["gard", "goster", "hamle", ...PARRIES[weapon]];
  return weapon === "SABRE" ? base : [...base, "fles"];
}
