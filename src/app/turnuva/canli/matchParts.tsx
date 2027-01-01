"use client";

/**
 * Canlı maç gösterimlerinin ortak parçaları (turnuva + dostluk maçı).
 * Log satırlarındaki skor "A–B" sırasındadır; A = sol (kırmızı), B = sağ (yeşil).
 */
import { useEffect, useState } from "react";

export { periodBand } from "@/app/ui/liveBand";

/** Açıklanan son tuş satırından güncel skoru sayı çifti olarak çıkarır ("… 3–2" → {a:3,b:2}). */
export function lastRevealedScore(lines: string[]): { a: number; b: number } | null {
  for (let i = lines.length - 1; i >= 0; i--) {
    const m = lines[i].match(/(\d+)\s*[–-]\s*(\d+)/);
    if (m) return { a: Number(m[1]), b: Number(m[2]) };
  }
  return null;
}

/** Son açılan satırda hangi tarafın skoru arttı? → o tarafın lambası yanıp söner (epede çift tuş: ikisi). */
export function scoringSide(log: string[], shown: number): "left" | "right" | "both" | undefined {
  if (shown <= 0) return undefined;
  const now = lastRevealedScore(log.slice(0, shown));
  const before = lastRevealedScore(log.slice(0, shown - 1)) ?? { a: 0, b: 0 };
  if (!now) return undefined;
  if (now.a > before.a && now.b > before.b) return "both";
  if (now.a > before.a) return "left";
  if (now.b > before.b) return "right";
  return undefined;
}

/** Anlatım satırları: en yeni satır belirgin (sol çizgi, tuşu alan tarafın renginde), eskiler soluk.
 * TERS sıra (kullanıcı 11.10): SON gelen tuş EN ÜSTTE kalır; eskiler aşağı iner (yukarıdan aşağıya yeni→eski). */
export function LogLines({ log, shown, live }: { log: string[]; shown: number; live: boolean }) {
  const side = live ? scoringSide(log, shown) : undefined;
  const edge = side === "left" ? "border-sig-red" : side === "right" ? "border-sig-green" : "border-ink";
  return (
    <ul className="mt-3 space-y-1 text-[14px]">
      {log
        .slice(0, shown)
        .map((line, i) => ({ line, i }))
        .reverse()
        .map(({ line, i }) => {
        const newest = live && i === shown - 1;
        const header = line.startsWith("▸");
        const whiteLight = line.startsWith("⚪"); // beyaz lamba — hedef dışı, sayı yok (flöre)
        return (
          <li
            key={i}
            className={
              whiteLight
                ? "my-1 flex items-center gap-1.5 rounded-md bg-arena-2 px-2 py-1 font-medium text-ink"
                : newest
                  ? `border-l-2 ${edge} pl-2 font-medium text-ink`
                  : header
                    ? "kicker pt-1"
                    : "pl-2.5 text-steel"
            }
          >
            {whiteLight && <span className={`lamp lamp-white h-2 w-2 shrink-0 ${newest ? "fx-lamp anim-hit" : ""}`} aria-hidden="true" />}
            {line}
          </li>
        );
      })}
    </ul>
  );
}

const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

/** Hakem "dur" dedikten sonra saatin durduğu süre: eskrimciler garda dönene kadar. */
export const HALT_MS = 1000;
/** Son "dur"dan `elapsed` ms sonra saatte görünen süre: önce durur, "başla"yla akar, sıradaki "dur" anında (`ms`) `to`ya varır. */
export function clockAt(from: number, to: number, ms: number, elapsed: number): number {
  const halt = Math.min(HALT_MS, ms / 2); // satırlar çok sıksa durma da kısalır
  return Math.round(from + (to - from) * Math.min(1, Math.max(0, (elapsed - halt) / (ms - halt))));
}

/** Oyun saati gerçek saatten hızlı akar (periyot ~1 dk izlenir). */
function GeriSay({ from, to, ms }: { from: number; to: number; ms: number }) {
  const [sec, setSec] = useState(from);
  useEffect(() => {
    if (to >= from) return;
    const start = performance.now();
    const id = setInterval(() => {
      const elapsed = performance.now() - start;
      setSec(clockAt(from, to, ms, elapsed));
      if (elapsed >= ms) clearInterval(id);
    }, 50);
    return () => clearInterval(id);
  }, [from, to, ms]);
  return <span role="timer" className="num text-[13px] leading-none text-ink">{mmss(sec)}</span>;
}

/**
 * Periyodun kalan süresi, pistteki cihaz gibi: tuşta ve hakem durdurunca durur, garda dönülünce yeniden işler.
 * `shown` = açılan satır sayısı, `ms` = sıradaki tuşun değmesine kalan süre (`landGap`). Süresi olmayan eski maçta çizilmez.
 */
export function Sayac({ clock, shown, ms }: { clock: (number | null)[]; shown: number; ms: number }) {
  const from = clock[Math.max(0, shown - 1)];
  const to = clock[shown] ?? from;
  if (from == null || to == null) return null;
  return <GeriSay key={shown} from={from} to={Math.min(from, to)} ms={ms} />; // periyot bitince 0:00'da bekler
}

/** Bitmiş maç skoru (satır içi): sol kırmızı, sağ yeşil; kazananı kalınlık söyler. */
export function SideScore({ a, b }: { a: number | null; b: number | null }) {
  return (
    <span className="num shrink-0 text-[15px]">
      <span className="text-sig-red">{a ?? "•"}</span>
      <span className="mx-1 text-steel">–</span>
      <span className="text-sig-green">{b ?? "•"}</span>
    </span>
  );
}
