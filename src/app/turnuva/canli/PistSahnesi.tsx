"use client";

/**
 * 2D pist sahnesi: iki eskrimci, o an açılan anlatım satırını canlandırır. Hareket `sahne.ts`ten gelir; burada yalnız
 * çizilir. Tuşun değdiği an `onLand(step)` çağrılır → skor/lamba/yazı o anda açılır (sonuç hareketten önce sızmaz).
 * Hareketi azalt tercihinde kayma yok: doğrudan tuş karesi gösterilir.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { hallLevel, play } from "@/app/ui/sesCalar";
import { lastRevealedScore } from "./matchParts";
import { cuesOf, reactionOf } from "./sesler";
import { BLADES } from "./kilic";
import { armShape, bladeStretch, choreograph, footwork, posesFor, sceneOf, SHOULDER, sizesOf, spriteKey, STAGE_W, type ArmShape, type Beat, type FencerFrame, type FencerLook, type Pose, type ReachPose, type Size } from "./sahne";

const SPRITE_W = 1200;
const SPRITE_H = 720;
const FOOT = 100;
const COLOR = { red: "var(--sig-red)", green: "var(--sig-green)", white: "#fff" } as const;

// Silahlı kol ayrı katman olarak omuzdan döner (uç cümledeki hedefe insin diye). Sınırlar 1200×720 çizim pikseli;
// gövdedeki kesik birkaç piksel içeride başlar → dönünce omuzda boşluk görünmez.
type Points = readonly (readonly [number, number])[];
const ARM: Record<ArmShape, { arm: Points; hole: Points }> = {
  goster: {
    arm: [[305, 188], [372, 172], [520, 90], [1200, 40], [1200, 330], [345, 300], [305, 270]],
    hole: [[335, 180], [372, 172], [520, 90], [1200, 40], [1200, 330], [345, 300], [335, 285]],
  },
  hamle: {
    arm: [[478, 202], [545, 182], [700, 90], [1200, 0], [1200, 330], [520, 300], [478, 275]],
    hole: [[508, 193], [545, 182], [700, 90], [1200, 0], [1200, 330], [520, 300], [508, 290]],
  },
  fles: {
    arm: [[465, 200], [530, 182], [690, 90], [1200, 0], [1200, 330], [510, 300], [465, 275]],
    hole: [[495, 192], [530, 182], [690, 90], [1200, 0], [1200, 330], [510, 300], [495, 290]],
  },
  flesOn: {
    arm: [[532, 216], [592, 210], [720, 150], [1200, 60], [1200, 330], [590, 312], [532, 288]],
    hole: [[562, 213], [592, 210], [720, 150], [1200, 60], [1200, 330], [590, 312], [562, 302]],
  },
};
const at = (x: number, y: number, flip: boolean) => `${((flip ? SPRITE_W - x : x) / SPRITE_W) * 100}% ${(y / SPRITE_H) * 100}%`;
const ring = (pts: Points, flip: boolean) => [...pts, pts[0]].map(([x, y]) => at(x, y, flip)).join(", ");
const WHOLE: Points = [[0, 0], [SPRITE_W, 0], [SPRITE_W, SPRITE_H], [0, SPRITE_H]];
/** `keep` bölgesi kalır, içindeki `hole` kesilir. */
const clip = (keep: Points, flip: boolean, hole?: Points) =>
  hole ? `polygon(evenodd, ${ring(keep, flip)}, ${ring(hole, flip)}, ${at(keep[0][0], keep[0][1], flip)})` : `polygon(${ring(keep, flip)})`;

/** Namlu: bedenden kesilen şerit ve kendi boyuna getirilmiş ayrı katmanın biçimi. */
function bladeLayer(sprite: string, pose: string, size: Size, flip: boolean) {
  const blade = BLADES[sprite][pose];
  const [x0, y0, x1, y1, w] = blade;
  const n = Math.hypot(x1 - x0, y1 - y0);
  const [ux, uy] = [(x1 - x0) / n, (y1 - y0) / n];
  // Şerit uçtan biraz taşar; `back`: namlu katmanı birkaç piksel geriden başlar → ek yerinde çizgi görünmez.
  const strip = (back: number): Points => [
    [x0 - ux * back - uy * w, y0 - uy * back + ux * w],
    [x1 + ux * 12 - uy * w, y1 + uy * 12 + ux * w],
    [x1 + ux * 12 + uy * w, y1 + uy * 12 - ux * w],
    [x0 - ux * back + uy * w, y0 - uy * back - ux * w],
  ];
  return { hole: strip(0), style: { clipPath: clip(strip(3), flip), transform: `scale(${bladeStretch(blade, size).toFixed(3)})`, transformOrigin: at(x0, y0, flip) } };
}
const reaches = (p: Pose): p is ReachPose => p === "goster" || p === "hamle" || p === "fles";

// Hamle birden fırlar ve yumuşak durur; ayak oyunu ise durmadan akar (her adım bir öncekinin bittiği yerde başlar).
const DART = "cubic-bezier(0.23, 1, 0.32, 1)";
const GLIDE = "cubic-bezier(0.45, 0.05, 0.55, 0.95)";

// Dinlenme (geri sayım): kılıç inik, bel çizgisinden yukarısı nefesle kalkıp iner; silahlı kol ayrı katmandır.
const REST_FILES = ["dinlen", "dinlen-kol"];
const WAIST = 50.7; // % — bacaklar bunun altında sabit durur
const REST_BACK = 60; // dinlenirken yarım adım geride; garda geçerken öne yürür

function Fencer({ look, size, side, frame, ms, glide, resting }: { look: FencerLook; size: Size; side: "left" | "right"; frame: FencerFrame; ms: number; glide?: boolean; resting: boolean }) {
  const poses = useMemo(() => posesFor(look.weapon), [look.weapon]);
  const sprite = spriteKey(look, side);
  const dir = `/img/pist/${sprite}`;
  // translateX yüzdesi öğenin kendi genişliğine göredir → sahne genişliğinden bağımsız ölçeklenir.
  const px = side === "left" ? frame.x - FOOT - (resting ? REST_BACK : 0) : frame.x - (SPRITE_W - FOOT) + (resting ? REST_BACK : 0);
  // Pozlar maç başlamadan açılır; ilk hamlede resim açma beklemesi olmaz.
  useEffect(() => {
    for (const p of [...poses, ...REST_FILES]) {
      const img = new Image();
      img.src = `${dir}/${p}.webp`;
      img.decode().catch(() => {});
    }
  }, [dir, poses]);
  const flip = side === "right";
  const { pose, aim = 0 } = frame;
  const turned = aim !== 0 && reaches(pose) ? pose : null;
  const shape = turned && armShape(look, side, turned);
  const blades = useMemo(
    () => Object.fromEntries([...poses, "dinlen-kol"].map((p) => [p, bladeLayer(sprite, p, size, flip)])),
    [poses, sprite, size, flip],
  );
  const turn = shape
    ? { transform: `rotate(${flip ? -aim : aim}deg)`, transformOrigin: at(SHOULDER[shape][0], SHOULDER[shape][1], flip) }
    : undefined;
  return (
    <div
      className="absolute bottom-[6%] left-0"
      style={{
        width: `${(SPRITE_W / STAGE_W) * 100}%`,
        aspectRatio: "5 / 3",
        // Boy: sporcu arka ayağının bastığı yerden büyür/küçülür.
        transform: `translateX(${(px / SPRITE_W) * 100}%) scale(${size.body.toFixed(3)})`,
        transformOrigin: at(FOOT, 700, flip),
        transition: `transform ${ms}ms ${glide ? GLIDE : DART}`,
        willChange: "transform", // hazır katman: telefon eskrimciyi her harekette baştan boyamaz
      }}
    >
      <span
        className="absolute bottom-[0.5%] h-[5%] w-[46%] rounded-[50%] bg-black/45 blur-[3px]"
        style={flip ? { right: "4%" } : { left: "4%" }}
      />
      <div
        className="absolute inset-0"
        style={{ transform: `scaleX(${frame.wide ? 1.05 : 1})`, transformOrigin: flip ? "91.7% 100%" : "8.3% 100%", transition: `transform ${ms}ms ${glide ? GLIDE : "ease-out"}`, willChange: "transform" }}
      >
        <div className={`absolute inset-0 will-change-transform ${pose === "gard" && !resting ? "pist-bob" : ""}`} style={flip ? { animationDelay: "-420ms" } : undefined}>
          {poses.map((p) => (
            // Pozlar üst üste hazır bekler; geçişte yalnız görünürlük değişir (yükleme beklemesi/titreme olmaz).
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={p}
              src={`${dir}/${p}.webp`}
              alt=""
              draggable={false}
              // Yeni poz hemen görünür, eskisi kısa bir iz bırakarak söner → geçiş kopuk durmaz.
              className={`absolute inset-0 h-full w-full ${p === pose && !resting ? "" : "opacity-0 transition-opacity duration-100"}`}
              style={{ clipPath: clip(WHOLE, flip, p === turned && shape ? ARM[shape].hole : blades[p].hole) }}
            />
          ))}
          <div className={`absolute inset-0 ${resting ? "" : "opacity-0 transition-opacity duration-200"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${dir}/dinlen.webp`} alt="" draggable={false} className="absolute inset-0 h-full w-full" style={{ clipPath: `inset(${WAIST - 0.3}% 0 0 0)` }} />
            <div className={`absolute inset-0 ${resting ? "pist-breath" : ""}`} style={{ transformOrigin: `50% ${WAIST}%`, animationDelay: flip ? "-1100ms" : undefined }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${dir}/dinlen.webp`} alt="" draggable={false} className="absolute inset-0 h-full w-full" style={{ clipPath: `inset(0 0 ${100 - WAIST}% 0)` }} />
              <div
                className={`absolute inset-0 ${resting ? "pist-breath-arm" : ""}`}
                style={{ transformOrigin: `${flip ? 71 : 29}% 30.5%`, animationDelay: flip ? "-1100ms" : undefined, ["--breath" as string]: flip ? "2.6deg" : "-2.6deg" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${dir}/dinlen-kol.webp`} alt="" draggable={false} className="absolute inset-0 h-full w-full" style={{ clipPath: clip(WHOLE, flip, blades["dinlen-kol"].hole) }} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${dir}/dinlen-kol.webp`} alt="" draggable={false} className="absolute inset-0 h-full w-full" style={blades["dinlen-kol"].style} />
              </div>
            </div>
          </div>
          {shape && !resting && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`${dir}/${turned}.webp`}
              alt=""
              draggable={false}
              className="absolute inset-0 h-full w-full"
              style={{ ...turn, clipPath: clip(ARM[shape].arm, flip, blades[pose].hole) }}
            />
          )}
          {!resting && (
            <div className="absolute inset-0" style={turn}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${dir}/${pose}.webp`} alt="" draggable={false} className="absolute inset-0 h-full w-full" style={blades[pose].style} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function PistSahnesi({
  left,
  right,
  log,
  step,
  aName,
  bName,
  scoreA,
  scoreB,
  bg = "/img/bg-kulup.webp",
  fit = false,
  alone,
  resting = false,
  onLand,
}: {
  left: FencerLook;
  right: FencerLook;
  log: string[];
  step: number; // açılan satır sayısı; canlandırılan = son açılan satır
  aName: string;
  bName: string;
  scoreA: number;
  scoreB: number;
  bg?: string;
  fit?: boolean; // turnuva pisti: kapsayıcıya (container-type: size) sığar, zemini kapsayıcı çizer
  alone?: "left" | "right"; // rakip henüz belli değil → yalnız bu taraf çizilir
  resting?: boolean; // geri sayım: kılıçlar inik, nefes alıp verirler; false olunca garda geçerler
  onLand: (step: number) => void;
}) {
  const { weapon } = left;
  const size = useMemo(() => sizesOf({ left, right }), [left, right]);
  const [beat, setBeat] = useState<Beat>(() => choreograph({ type: "idle" }, { left, right })[0]);
  const shown = useRef(beat); // ekrandaki son kare: sesler bir önceki kareden farka göre çalar
  const land = useRef(onLand);
  useEffect(() => {
    land.current = onLand;
  }, [onLand]);

  useEffect(() => {
    const show = (b: Beat) => {
      cuesOf(shown.current, b, weapon).forEach(play);
      shown.current = b;
      setBeat(b);
    };
    const event = sceneOf(log, step - 1, { aName, bName, scoreA, scoreB, weapon });
    const beats = choreograph(event, { left, right });
    const hitAt = beats.find((b) => b.hit)?.at ?? 0;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timers = calm
      ? [setTimeout(() => show({ ...(beats.find((b) => b.hit) ?? beats[0]), ms: 0 }), 0)]
      : beats.map((b) => setTimeout(() => show(b), b.at));
    timers.push(setTimeout(() => land.current(step), calm ? 0 : hitAt));
    const crowd = reactionOf(event, !!log[step - 1]?.startsWith("🏁"), lastRevealedScore(log.slice(0, step)));
    if (crowd) timers.push(setTimeout(() => play(crowd), (calm ? 0 : hitAt) + 300));
    hallLevel(step > 0 && step < log.length ? 0.7 : 1);
    // Sonraki tuşa kadar ayak oyunu; maç bitince gardda kalırlar.
    let idle: ReturnType<typeof setTimeout> | undefined;
    if (!calm && step < log.length) {
      let n = 0;
      const move = () => {
        const b = footwork(step, n++, { left, right });
        show(b);
        idle = setTimeout(move, b.at);
      };
      const last = beats[beats.length - 1];
      idle = setTimeout(move, last.at + last.ms);
    }
    return () => {
      timers.forEach(clearTimeout);
      clearTimeout(idle);
    };
    // `log` her sunucu yenilemesinde yeni dizi olabilir; aynı adımı baştan oynatmamak için bağımlılık değil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, weapon]);

  return (
    <div
      aria-hidden="true"
      data-scope="console"
      className={fit ? "absolute bottom-0 left-1/2 w-full -translate-x-1/2" : "relative mx-auto mt-2 w-full overflow-hidden rounded-md"}
      style={fit ? { aspectRatio: "2100 / 830", background: "none", maxWidth: "calc(100cqh * 2.53)" } : {
        aspectRatio: "2100 / 830",
        backgroundSize: "auto, 190%", // salondaki tabela yazısı kadraja girmesin
        backgroundPosition: "0 0, 0% 100%",
        // Yatay telefonda sahne + skor + son anlatım satırı kaydırmadan sığsın.
        maxWidth: "clamp(400px, calc((100dvh - 200px) * 2.53), 680px)",
        backgroundImage: `linear-gradient(rgb(8 10 16 / 0.6), rgb(8 10 16 / 0.35)), url(${bg})`,
      }}
    >
      <svg viewBox="0 0 2100 830" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
        <polygon points="70,690 2030,690 2100,815 0,815" fill="#59616d" />
        <polygon points="70,690 170,690 110,815 0,815" fill="#8f3a42" />
        <polygon points="1930,690 2030,690 2100,815 1990,815" fill="#8f3a42" />
        <path d="M70 690H2030M0 815H2100M1050 690V815M760 690L735 815M1340 690L1365 815" stroke="#e8ecf2" strokeWidth="5" fill="none" />
      </svg>
      {alone !== "right" && <Fencer look={left} size={size.left} side="left" frame={beat.left} ms={beat.ms} glide={beat.glide} resting={resting} />}
      {alone !== "left" && <Fencer look={right} size={size.right} side="right" frame={beat.right} ms={beat.ms} glide={beat.glide} resting={resting} />}
      {beat.hit?.map((h) => (
        <span
          key={`${step}-${h.color}`}
          className="pist-spark absolute z-[2] h-[9%] w-[3.6%] rounded-full"
          style={{ left: `${(h.x / STAGE_W) * 100}%`, bottom: `${((700 - h.y + 70) / 830) * 100}%`, background: COLOR[h.color],
            // Beyaz ışık beyaz kıyafette kaybolmasın diye koyu halkayla çizilir.
            boxShadow: `${h.color === "white" ? "0 0 0 3px rgb(12 16 24 / 0.75), " : ""}0 0 18px 6px ${COLOR[h.color]}`,
          }}
        />
      ))}
    </div>
  );
}
