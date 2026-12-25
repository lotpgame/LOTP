/**
 * Pist sahnesi — anlatım satırlarını harekete, hareketi koreografiye çevirir. Saf (I/O yok) → testli.
 * Çizim, motorun yazdığı SATIRDAN türetilir: yazıda "parat dört" diyorsa sahnede de parat 4 görünür; ikisi ayrışamaz.
 * Maç sonucuna etkisi yoktur (sonuç sunucuda bitmiştir).
 */
import { lastRevealedScore, scoringSide } from "./matchParts";
import { whiteLampSide } from "@/app/ui/liveBand";

export type SceneWeapon = "FOIL" | "EPEE" | "SABRE";
export type Side = "left" | "right";
export type ActionKind = "ATTACK" | "EXTEND" | "FLECHE" | "PARRY" | "COUNTER";
export type Target = "HEAD" | "BODY" | "FLANK" | "ARM" | "HAND" | "LEG";
export type Pose = "gard" | "goster" | "hamle" | "fles" | "parat4" | "parat5" | "parat6" | "parat7" | "parat8";

export interface FencerLook {
  weapon: SceneWeapon;
  female: boolean;
  leftHanded: boolean;
}

export interface TouchAction {
  kind: ActionKind;
  parry?: Pose; // PARRY: savunanın paratı
  target: Target; // ucun değdiği yer: yazıda geçiyorsa o, geçmiyorsa silahın geçerli bölgelerinden biri
  feints?: 1 | 2; // önce aldatma → rakip boş parat alır
  blade?: "BEAT" | "BIND"; // hücumdan önce rakip silaha vuruş (bate) / silahı kontrol (priz de fer)
  remise?: boolean; // ripost boşa gider, kolu çekmeden yenisi sayı olur
}

export type SceneEvent =
  | { type: "touch" | "white"; side: Side; action: TouchAction }
  | { type: "double"; variant: number }
  | { type: "halt" } // sayı getirmeyen hakem olayı
  | { type: "idle" };

const PARRY = /\bpar(?:at|ry|ried|ada|ade|ata|ato|adas|ierte|é|ó|ou)(?![a-zçğıöşü])|защит|防守/iu;
const RIPOSTE = /rip[ou]st|respuesta|risposta|resposta|ответ|还击/iu;
const COUNTER =
  /karşı atak|kontr atak|uzatılmış kolla|counter-attack|stop-hit|held point-in-line|contre-attaqu|attendu pointe en ligne|coup d'arrêt|konterangriff|konterte|wartete mit klinge|stoppstoß|contraata[qc]|aguardó con punta|golpe de parada|contrattacc|atteso in punta|colpo d'arresto|контратак|контртемп|держал укол в линию|contra-ata[qc]|esperou com a ponta|保持直刺线|反攻|反击|截击|阻击/iu;
const FLECHE = /fleş|fl[eè]che|flecha|frecci|флеш|飞刺/iu;
const FEINT = /feint|\bfint|финт|佯攻/giu;
const DOUBLE_FEINT = /çift feint|double feint|doppelten? finte|doble finta|doppia finta|dupla finta|двойного финта|双重佯攻/iu;
const THREAT = /tehdid|threaten|menac|drohte|amenaz|minacc|пригроз|ameaç|威胁/iu; // uzatılmış kolu gösterip hat değiştirme
const BEAT = /\bbate|\bbeat|battement|batt?uta|batimiento|батман|batida|击打/iu;
const BIND = /priz de|prise.de.fer|presa di ferro|toma de hierro|tomada de ferro|захват|压剑/iu;
const REMISE = /römiz|remise|rimessa|ремиз|续攻|再刺|延续|karşı kesme|counter-cut|gegenhieb|contre-taille|contracorte|contro-colpo|контрудар|contragolpe|反劈/iu;
const LUNGE = /hamle|lunge|fente|ausfall|fondo|afundo|выпад|弓步/iu;
const EXTEND = /uzanış|extension|allonge|streckung|extensión|extensão|allungo|выпрямлен|伸臂|kısa ve|short,|court et|kurzen,|corto [ye] |коротким|curto e|短促/iu;
// Sıra önemli: "el üstü" ile "ön kol" aynı cümlede geçmez, ama "yan–baş kesme"de son hedef baştır.
const TARGETS: readonly [RegExp, Target][] = [
  [/bacağ|\bleg\b|knee|jambe|genou|\bbein|knie|pierna|rodilla|gamba|ginocchio|ногу|колен|perna|joelho|腿|膝/iu, "LEG"],
  [/bile[kğ]|\bel üst|wrist|\bhand|poignet|\bmain\b|muñeca|\bmano\b|\bpolso|кист|punho|\bmão|手腕|手部|手背/iu, "HAND"],
  [/ön kol|\bkola\b|forearm|\barm\b|avant-bras|au bras|unterarm|zum arm|antebra[cçz]|al brazo|no braço|avambraccio|al braccio|предплеч|по руке|前臂|手臂/iu, "ARM"],
  [/(?<![a-zçğıöşü])baş[ıa]?(?![a-zçğıöşü])|yana[kğ]|\bhead|cheek|tête|joue|kopf|wange|cabeza|mejilla|testa|guancia|маск|голов|щек|щёк|máscara|cabeça|bochecha|头|脸颊/iu, "HEAD"],
  [/\byan\b|flan[ckq]|fianco|фланг|侧/iu, "FLANK"],
  [/gövde|göğ[sü]|\bbody|chest|\bcorps|poitrine|körper|brust|cuerpo|pecho|\bcorpo|petto|корпус|груд|tronco|peito|躯干|胸/iu, "BODY"],
];
const NOT_TARGET = /başı koruyup|护头|bileği kontrol/iu; // savunanın kendi başı / kontrol edilen silah: hedef değil
const ANY_TARGET: Record<SceneWeapon, readonly Target[]> = {
  FOIL: ["BODY", "BODY", "FLANK"],
  EPEE: ["BODY", "ARM", "HAND", "HEAD"],
  SABRE: ["HEAD", "BODY", "FLANK", "ARM"],
};
const OFF_TARGET: readonly Target[] = ["ARM", "LEG", "HEAD"]; // flörede geçersiz bölge (beyaz lamba)
const PARRY_NO: readonly [RegExp, Pose][] = [
  [/dört|quart|cuarta|кварт|四号/iu, "parat4"],
  [/beş|quint|квинт|五号/iu, "parat5"],
  [/altı|sixt|sexta|sesta|сикст|六号/iu, "parat6"],
  [/yedi|septim|s[eé]ptim|settima|sétima|септим|七号/iu, "parat7"],
  [/sekiz|o[ck]tav|ottava|oitava|октав|八号/iu, "parat8"],
];
// Oyun sahibinin kararı: üç silahta 4-6-7-8, kılıçta ayrıca 5; parat 3 yok.
const PARRIES: Record<SceneWeapon, readonly Pose[]> = {
  FOIL: ["parat4", "parat6", "parat7", "parat8"],
  EPEE: ["parat6", "parat4", "parat8", "parat7"],
  SABRE: ["parat4", "parat6", "parat7", "parat8", "parat5"],
};

/** Cümlede adı geçen hedef; geçmiyorsa undefined. */
export const targetOf = (text: string): Target | undefined => TARGETS.find(([re]) => re.test(text.replace(NOT_TARGET, "")))?.[1];

/** Anlatım kalıbı → hareket. `pick`: yazıda belirtilmeyen ayrıntının (parat no, hedef) seçimi — satıra göre sabit. */
export function actionOf(text: string, weapon: SceneWeapon, pick = 0): TouchAction {
  const pool = PARRIES[weapon];
  const any = ANY_TARGET[weapon];
  const named = targetOf(text);
  const target = named ?? any[pick % any.length];
  if (PARRY.test(text) && RIPOSTE.test(text)) {
    const no = PARRY_NO.find(([re]) => re.test(text))?.[1];
    return { kind: "PARRY", target, parry: no && pool.includes(no) ? no : pool[pick % pool.length], ...(REMISE.test(text) && { remise: true }) };
  }
  // Uzatılmış kol hamle yapanın en öndeki yerini, elini/kolunu bulur.
  if (COUNTER.test(text)) return { kind: "COUNTER", target: named ?? (weapon === "FOIL" ? "BODY" : "HAND") };
  const n = text.match(FEINT)?.length ?? 0;
  const prep: Partial<TouchAction> = {
    ...(n > 1 || DOUBLE_FEINT.test(text) ? { feints: 2 as const } : (n === 1 || THREAT.test(text)) && { feints: 1 as const }),
    ...(BIND.test(text) ? { blade: "BIND" as const } : BEAT.test(text) && { blade: "BEAT" as const }),
  };
  // Kılıçta fleş yasak (ayak çaprazı) → çizimi de yok; hamle gösterilir.
  if (FLECHE.test(text) && weapon !== "SABRE") return { kind: "FLECHE", target, ...prep };
  return { kind: EXTEND.test(text) && !LUNGE.test(text) ? "EXTEND" : "ATTACK", target, ...prep };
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
    return white ? { type: "white", side: white.side, action: { kind: "ATTACK", target: OFF_TARGET[i % OFF_TARGET.length] } } : { type: "halt" };
  }
  const side = scoringSide(log, i + 1);
  if (side === "both") return { type: "double", variant: i % 3 };
  if (side) return { type: "touch", side, action };
  // Başlık satırları (maç gücü, taktik, periyot) hareket değildir; kalan sayısız satırlar hakem olayıdır.
  return i === 0 || line.startsWith("▸") || line.includes(m.aName) ? { type: "idle" } : { type: "halt" };
}

/* ——— Koreografi ——— Birim: çizim pikseli (1200×720 kare; arka ayak x=100, zemin y=700). */

export const STAGE_W = 2100;
const FOOT = 100;
const NEUTRAL = 1340; // iki arka ayak arası: uçlar birbirine yeni değiyor
const L0 = (STAGE_W - NEUTRAL) / 2;

type Pt = readonly [number, number];
/** Kolun uzadığı pozlar. `flesOn`: önü dönük kadın fleş çizimi — gövde daha öne yatık, omuz ileride. */
export type ReachPose = "goster" | "hamle" | "fles";
export type ArmShape = ReachPose | "flesOn";
/** Sağlak solda, solak sağda izleyiciye sırtını döner. */
const turnsBack = (look: FencerLook, side: Side) => (side === "left") !== look.leftHanded;
export const armShape = (look: FencerLook, side: Side, pose: ReachPose): ArmShape =>
  pose === "fles" && look.female && !turnsBack(look, side) ? "flesOn" : pose;
/** Kolun döndüğü omuz noktası. Uç, kol buradan döndürülerek hedefin yüksekliğine indirilir. */
export const SHOULDER: Record<ArmShape, Pt> = { goster: [325, 220], hamle: [495, 235], fles: [480, 235], flesOn: [555, 248] };
// Silah ucunun çizimdeki yeri [sırtı dönük, önü dönük] — çizimden çizime 100 piksele kadar oynadığı için tek tek ölçüldü.
const TIPS: Record<"m" | "f", Record<SceneWeapon, Record<ReachPose, readonly [Pt, Pt]>>> = {
  m: {
    EPEE: { goster: [[842, 166], [856, 192]], hamle: [[1030, 120], [968, 182]], fles: [[1010, 142], [986, 198]] },
    FOIL: { goster: [[930, 212], [848, 180]], hamle: [[1054, 172], [974, 172]], fles: [[1056, 170], [986, 196]] },
    SABRE: { goster: [[838, 154], [918, 146]], hamle: [[1006, 124], [1014, 142]], fles: [[1006, 124], [1014, 142]] },
  },
  f: {
    EPEE: { goster: [[874, 208], [850, 152]], hamle: [[1034, 140], [1014, 156]], fles: [[1018, 170], [1162, 198]] },
    FOIL: { goster: [[928, 202], [854, 150]], hamle: [[1054, 174], [1044, 114]], fles: [[1086, 162], [1172, 192]] },
    SABRE: { goster: [[966, 118], [842, 148]], hamle: [[1076, 174], [1002, 118]], fles: [[1076, 174], [1002, 118]] },
  },
};
/** Rakibin vücudunda hedefin yeri (gardda / hamlede). */
const SPOT: Record<"gard" | "hamle", Record<Target, Pt>> = {
  gard: { HEAD: [325, 115], BODY: [325, 240], FLANK: [308, 320], ARM: [425, 292], HAND: [490, 262], LEG: [390, 465] },
  hamle: { HEAD: [495, 135], BODY: [476, 270], FLANK: [452, 345], ARM: [640, 215], HAND: [698, 202], LEG: [570, 470] },
};
/** Ucu `at` hedefine değdirmek için kolun açısı (°, + aşağı) ve iki arka ayak arası mesafe. */
function reachTo(look: FencerLook, side: Side, pose: ReachPose, at: Pt): { aim: number; dist: number } {
  const [tx, ty] = TIPS[look.female ? "f" : "m"][look.weapon][pose][turnsBack(look, side) ? 0 : 1];
  const [px, py] = SHOULDER[armShape(look, side, pose)];
  const r = Math.hypot(tx - px, ty - py);
  const angle = Math.asin((at[1] - py) / r);
  const aim = ((angle - Math.atan2(ty - py, tx - px)) * 180) / Math.PI;
  return { aim: Math.round(aim * 10) / 10, dist: Math.round(px + r * Math.cos(angle) + at[0] - 2 * FOOT) };
}

export interface FencerFrame {
  pose: Pose;
  x: number; // arka ayağın pistteki yeri
  aim?: number; // silahlı kolun omuzdan dönüşü (°, + aşağı); yalnız kolun uzadığı pozlarda
  wide?: boolean; // adımın ilk yarısı: ayaklar açılır
}
export interface Beat {
  at: number; // olay başından itibaren ms
  ms: number; // bu konuma geçiş süresi
  left: FencerFrame;
  right: FencerFrame;
  glide?: boolean; // ayak oyunu: duraksamadan akan geçiş
  hit?: { x: number; y: number; color: "red" | "green" | "white" }[]; // temas anı → lamba + kıvılcım
}

const mirror = (x: number) => STAGE_W - x;

/** Olayı kare kare harekete döker. Hareket soldan yazılır; sağdaki yapıyorsa aynalanır. */
export function choreograph(ev: SceneEvent, looks: { left: FencerLook; right: FencerLook }): Beat[] {
  const rest: Beat = { at: 0, ms: 360, glide: true, left: { pose: "gard", x: L0 }, right: { pose: "gard", x: L0 + NEUTRAL } };
  if (ev.type === "idle") return [rest];
  const back = (at: number): Beat => ({ ...rest, at, ms: 460 });

  if (ev.type === "halt") {
    const f = (d: number) => ({ left: { pose: "gard" as Pose, x: (STAGE_W - d) / 2 }, right: { pose: "gard" as Pose, x: (STAGE_W + d) / 2 } });
    return [rest, { at: 380, ms: 300, ...f(1080) }, { at: 760, ms: 0, ...f(1080), hit: [] }, back(1150)];
  }
  if (ev.type === "double") {
    // 0: ikisi de hamle · 1/2: biri hamle yapar, öteki aynı anda kolunu uzatır.
    const pl: ReachPose = ev.variant === 2 ? "goster" : "hamle";
    const pr: ReachPose = ev.variant === 1 ? "goster" : "hamle";
    const spotL = SPOT[pl === "hamle" ? "hamle" : "gard"].BODY;
    const spotR = SPOT[pr === "hamle" ? "hamle" : "gard"].BODY;
    const l = reachTo(looks.left, "left", pl, spotR);
    const r = reachTo(looks.right, "right", pr, spotL);
    const d = Math.round((l.dist + r.dist) / 2);
    const x = Math.round((STAGE_W - d) / 2);
    const both = { left: { pose: pl, x, aim: l.aim }, right: { pose: pr, x: x + d, aim: r.aim } };
    return [
      rest,
      { at: 360, ms: 260, left: { pose: "gard", x: x - 50 }, right: { pose: "gard", x: x + d + 50 } },
      { at: 650, ms: 190, ...both },
      {
        at: 800,
        ms: 0,
        ...both,
        hit: [
          { x: x + d + FOOT - spotR[0], y: spotR[1], color: "red" },
          { x: x - FOOT + spotL[0], y: spotL[1], color: "green" },
        ],
      },
      back(1500),
    ];
  }

  // Soldaki sporcu sayıyı alıyormuş gibi yazılır: s = sayan, o = rakip.
  const { action, side } = ev;
  const { weapon } = looks[side];
  const color = ev.type === "white" ? "white" : side === "left" ? "red" : "green";
  const oppX = L0 + NEUTRAL;
  const other: Side = side === "left" ? "right" : "left";
  const guards = PARRIES[weapon];
  type Raw = { at: number; ms: number; s: FencerFrame; o: FencerFrame; hit?: Pt };
  const beats: Raw[] = [];
  const strike = (pose: ReachPose, opp: "gard" | "hamle") => reachTo(looks[side], side, pose, SPOT[opp][action.target]);
  const land = (at: number, s: FencerFrame, o: FencerFrame, opp: "gard" | "hamle") => {
    const [hx, hy] = SPOT[opp][action.target];
    beats.push({ at, ms: 0, s, o, hit: [o.x + FOOT - hx, hy] });
  };

  if (action.kind === "PARRY") {
    const parry = action.parry ?? "parat4";
    const { aim, dist } = strike("goster", "hamle");
    const range = reachTo(looks[other], other, "hamle", SPOT.gard.BODY).dist + 90; // rakip hamle yapar, ucu parata takılır
    const x0 = Math.max(L0, 190 + dist - range); // ele/kola ripostta savunan geri çekilir → pistin ucuna taşmasın
    const attackX = x0 + range;
    const o: FencerFrame = { pose: "hamle", x: attackX };
    beats.push({ at: 360, ms: 240, s: { pose: "gard", x: x0 }, o: { pose: "gard", x: attackX + 40 } });
    beats.push({ at: 540, ms: 90, s: { pose: "gard", x: x0 }, o: { pose: "goster", x: attackX + 45 } }); // önce kol, sonra bacak
    beats.push({ at: 620, ms: 190, s: { pose: parry, x: x0 }, o });
    const s: FencerFrame = { pose: "goster", x: attackX - dist, aim };
    if (action.remise) {
      beats.push({ at: 900, ms: 150, s: { ...s, x: s.x - 40, aim: aim - 14 }, o }); // ilk ripost omzun üstünden geçer
      beats.push({ at: 1120, ms: 120, s, o });
      land(1230, s, o, "hamle");
    } else {
      beats.push({ at: 960, ms: 170, s, o });
      land(1100, s, o, "hamle");
    }
  } else if (action.kind === "COUNTER") {
    const opp = action.target === "HAND" || action.target === "ARM" ? "hamle" : "gard";
    const { aim, dist } = strike("goster", opp); // hamlede uzanan el/kol, gövdeye ulaşamadan karşı ucun üstüne gelir
    const s: FencerFrame = { pose: "goster", x: L0, aim };
    const o: FencerFrame = { pose: opp, x: L0 + dist };
    beats.push({ at: 360, ms: 300, s: { pose: "gard", x: L0 }, o: { pose: "gard", x: o.x + 70 } });
    beats.push({ at: 700, ms: 180, s, o });
    land(850, s, o, opp);
  } else {
    const pose: ReachPose = action.kind === "FLECHE" ? "fles" : action.kind === "EXTEND" ? "goster" : "hamle";
    const { aim, dist } = strike(pose, "gard");
    const s: FencerFrame = { pose, x: oppX - dist, aim };
    const o: FencerFrame = { pose: "gard", x: oppX };
    beats.push({ at: 360, ms: 300, s: { pose: "gard", x: s.x - 60 }, o });
    let at = 700;
    if (action.blade) {
      const bind = action.blade === "BIND";
      beats.push({ at: at - 40, ms: 120, s: { pose: bind ? "parat6" : "parat4", x: s.x - 45 }, o: { pose: "parat8", x: oppX } });
      at += bind ? 230 : 130;
    }
    for (let k = 0; k < (action.feints ?? 0); k++) {
      beats.push({ at, ms: 140, s: { pose: "goster", x: s.x - 50 + k * 15, aim: k ? 12 : 0 }, o: { pose: guards[k], x: oppX } });
      at += 210;
    }
    if (pose !== "goster" && !action.feints) {
      beats.push({ at, ms: 90, s: { pose: "goster", x: s.x - 45, aim: 0 }, o }); // önce kol uzar, sonra hamle
      at += 80;
    }
    beats.push({ at, ms: 190, s, o });
    land(at + 150, s, o, "gard");
  }
  const last = beats[beats.length - 1];
  const flip = side === "right";
  const out = beats.map((b): Beat => {
    const hit = b.hit && [{ x: flip ? mirror(b.hit[0]) : b.hit[0], y: b.hit[1], color } as const];
    return flip
      ? { at: b.at, ms: b.ms, left: { ...b.o, x: mirror(b.o.x) }, right: { ...b.s, x: mirror(b.s.x) }, hit }
      : { at: b.at, ms: b.ms, left: b.s, right: b.o, hit };
  });
  return [rest, ...out, back(last.at + 560)];
}

/* ——— Tuş arası ayak oyunu ——— [orta noktanın kayması, mesafe farkı, silah oyunu]. Uçlar değmez: sonuç sezdirmez. */
const FOOTWORK: readonly (readonly [number, number, ("threatL" | "threatR" | "play")?])[] = [
  [75, 20], [130, 0], [85, 50, "play"], [10, 30], [-65, 60, "threatR"], [-125, 10], [-55, 40], [15, 0, "play"], [90, 60, "threatL"], [30, 20],
];
/** Tuşlar arasında n. yarım adım: önce açılan ayak, sonra toplanan ayak. `at` = bu karede kalınacak süre (ms). */
export function footwork(seed: number, n: number, weapon: SceneWeapon): Beat {
  const place = (k: number) => {
    const [c, g, play] = FOOTWORK[(seed * 3 + k) % FOOTWORK.length];
    const dir = seed % 2 ? -1 : 1; // satırdan satıra baskı kuran taraf değişir
    const d = NEUTRAL + g;
    return { left: Math.round((STAGE_W - d) / 2 + c * dir), right: Math.round((STAGE_W + d) / 2 + c * dir), play };
  };
  const k = n >> 1;
  const to = place(k);
  const from = k ? place(k - 1) : { left: L0, right: L0 + NEUTRAL };
  const guards = PARRIES[weapon];
  const frame = (side: Side): FencerFrame => {
    if (n % 2 === 0) {
      // İleri adımda önce ön ayak açılır (arka ayak az gelir), geri adımda önce arka ayak gider; gövde hiç durmaz.
      const forward = side === "left" ? to.left > from.left : to.right < from.right;
      return { pose: "gard", x: Math.round(from[side] + (to[side] - from[side]) * (forward ? 0.4 : 0.6)), wide: from[side] !== to[side] };
    }
    if (to.play === (side === "left" ? "threatL" : "threatR")) return { pose: "goster", x: to[side], aim: 0 };
    if (to.play === "play" && (side === "left") === (seed % 2 === 0)) return { pose: guards[k % guards.length], x: to[side] };
    return { pose: "gard", x: to[side] };
  };
  const ms = n % 2 ? 230 + ((seed + k) % 3) * 60 : 170;
  return { at: ms, ms, glide: true, left: frame("left"), right: frame("right") };
}

/** Bir silahta sahnede görülebilecek pozlar (önceden yüklenir). */
export function posesFor(weapon: SceneWeapon): Pose[] {
  const base: Pose[] = ["gard", "goster", "hamle", ...PARRIES[weapon]];
  return weapon === "SABRE" ? base : [...base, "fles"];
}
