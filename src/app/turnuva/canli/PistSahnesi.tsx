"use client";

/**
 * 2D pist sahnesi: iki eskrimci, o an açılan anlatım satırını canlandırır. Hareket `sahne.ts`ten gelir; burada yalnız
 * çizilir. Tuşun değdiği an `onLand(step)` çağrılır → skor/lamba/yazı o anda açılır (sonuç hareketten önce sızmaz).
 * Hareketi azalt tercihinde kayma yok: doğrudan tuş karesi gösterilir.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { choreograph, posesFor, sceneOf, STAGE_W, type Beat, type FencerFrame, type FencerLook, type Pose } from "./sahne";

const SPRITE_W = 1200;
const SPRITE_H = 720;
const FOOT = 100;
const COLOR = { red: "var(--sig-red)", green: "var(--sig-green)", white: "#fff" } as const;

function Fencer({ look, side, frame, ms }: { look: FencerLook; side: "left" | "right"; frame: FencerFrame; ms: number }) {
  const poses = useMemo(() => posesFor(look.weapon), [look.weapon]);
  const dir = `/img/pist/${look.female ? "f" : "m"}-${look.leftHanded ? "l" : "r"}/${look.weapon}-${side === "left" ? "L" : "R"}`;
  // translateX yüzdesi öğenin kendi genişliğine göredir → sahne genişliğinden bağımsız ölçeklenir.
  const px = side === "left" ? frame.x - FOOT : frame.x - (SPRITE_W - FOOT);
  const show = (p: Pose) => p === frame.pose;
  return (
    <div
      className="absolute bottom-[6%] left-0"
      style={{
        width: `${(SPRITE_W / STAGE_W) * 100}%`,
        aspectRatio: "5 / 3",
        transform: `translate(${(px / SPRITE_W) * 100}%, ${((frame.y ?? 0) / SPRITE_H) * 100}%)`,
        zIndex: (frame.y ?? 0) > 0 ? 1 : undefined, // öne çıkan önde çizilir
        transition: `transform ${ms}ms cubic-bezier(0.23, 1, 0.32, 1)`,
      }}
    >
      <span
        className="absolute bottom-[0.5%] h-[5%] w-[46%] rounded-[50%] bg-black/45 blur-[3px]"
        style={side === "left" ? { left: "4%" } : { right: "4%" }}
      />
      <div className={`absolute inset-0 ${frame.pose === "gard" ? "pist-bob" : ""}`} style={side === "right" ? { animationDelay: "-420ms" } : undefined}>
        {poses.map((p) => (
          // Pozlar üst üste hazır bekler; geçişte yalnız görünürlük değişir (yükleme beklemesi/titreme olmaz).
          // eslint-disable-next-line @next/next/no-img-element
          <img key={p} src={`${dir}/${p}.webp`} alt="" draggable={false} className={`absolute inset-0 h-full w-full ${show(p) ? "" : "opacity-0"}`} />
        ))}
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
  onLand: (step: number) => void;
}) {
  const { weapon } = left;
  const [beat, setBeat] = useState<Beat>(() => choreograph({ type: "idle" }, weapon)[0]);
  const land = useRef(onLand);
  useEffect(() => {
    land.current = onLand;
  }, [onLand]);

  useEffect(() => {
    const beats = choreograph(sceneOf(log, step - 1, { aName, bName, scoreA, scoreB, weapon }), weapon);
    const hitAt = beats.find((b) => b.hit)?.at ?? 0;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timers = calm
      ? [setTimeout(() => setBeat({ ...(beats.find((b) => b.hit) ?? beats[0]), ms: 0 }), 0)]
      : beats.map((b) => setTimeout(() => setBeat(b), b.at));
    timers.push(setTimeout(() => land.current(step), calm ? 0 : hitAt));
    return () => timers.forEach(clearTimeout);
    // `log` her sunucu yenilemesinde yeni dizi olabilir; aynı adımı baştan oynatmamak için bağımlılık değil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, weapon]);

  return (
    <div
      aria-hidden="true"
      data-scope="console"
      className="relative mx-auto mt-2 w-full overflow-hidden rounded-md"
      style={{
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
      <Fencer look={left} side="left" frame={beat.left} ms={beat.ms} />
      <Fencer look={right} side="right" frame={beat.right} ms={beat.ms} />
      {beat.hit?.map((h) => (
        <span
          key={`${step}-${h.color}`}
          className="pist-spark absolute z-[2] h-[9%] w-[3.6%] rounded-full"
          style={{ left: `${(h.x / STAGE_W) * 100}%`, bottom: `${((700 - h.y + 70) / 830) * 100}%`, background: COLOR[h.color], boxShadow: `0 0 18px 6px ${COLOR[h.color]}` }}
        />
      ))}
    </div>
  );
}
