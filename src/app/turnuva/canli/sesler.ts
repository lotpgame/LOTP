/**
 * Sahnedeki hareketin sesi: `sahne.ts`in kareleri → çalınacak sesler. Saf; çalan `ui/sesCalar.ts`.
 * Kılıç yalnız gerçekten değdiğinde çınlar (parat, bağlama, ayak oyunundaki hafif dokunuş); aldatmada yalnız hışırtı.
 */
import type { Cue } from "@/app/ui/sesCalar";
import { STAGE_W, type Beat, type FencerFrame, type Pose, type SceneEvent, type SceneWeapon } from "./sahne";

const BLADE = ["kilic-0", "kilic-1", "kilic-2", "kilic-3"] as const;
const STEP = ["ayak-0", "ayak-1", "ayak-2", "ayak-3"] as const;
const STOMP = ["hamle-0", "hamle-1"] as const;
const SWISH = ["savur-0", "savur-1"] as const;
const CLAP = ["alkis-0", "alkis-1"] as const;
// Flöre ince ve tiz, epe daha dolgun, kılıç arada.
const PITCH: Record<SceneWeapon, readonly [number, number]> = { FOIL: [1.12, 1.35], EPEE: [0.95, 1.1], SABRE: [1.02, 1.2] };

const isParry = (p: Pose) => p.startsWith("parat");
const isLunge = (p: Pose) => p === "hamle" || p === "fles";

export function cuesOf(prev: Beat, next: Beat, weapon: SceneWeapon): Cue[] {
  const out: Cue[] = [];
  let clash = false;
  const move = (me: FencerFrame, was: FencerFrame, opp: FencerFrame, right: boolean) => {
    const pan = (me.x / STAGE_W - 0.5) * 0.9;
    if (me.pose !== was.pose) {
      if (isParry(me.pose)) {
        if (next.glide) out.push({ files: BLADE, gain: 0.13, delay: 0.1, pan, rate: PITCH[weapon] });
        else if (isLunge(opp.pose) || isParry(opp.pose)) clash = true;
        else out.push({ files: SWISH, gain: 0.13, pan, rate: [1.2, 1.4] });
      }
      if (isLunge(me.pose)) {
        out.push({ files: SWISH, gain: 0.2, pan, rate: [1, 1.2] });
        out.push({ files: STOMP, gain: 0.7, delay: 0.1, pan, rate: [1, 1.1] });
      }
    }
    const step = Math.abs(me.x - was.x);
    if (step > 25 && !isLunge(me.pose) && !isLunge(was.pose))
      out.push({ files: STEP, gain: Math.min(0.38, 0.13 + step / 550), delay: (next.ms / 1000) * 0.75 + (right ? 0.035 : 0), pan, rate: [0.95, 1.2] });
  };
  move(next.left, prev.left, next.right, false);
  move(next.right, prev.right, next.left, true);
  if (clash) out.push({ files: BLADE, gain: 0.8, delay: 0.13, rate: PITCH[weapon] });
  // Boş `hit` hakemin durdurmasıdır: cihaz çalmaz.
  if (next.hit?.length) out.push({ files: [next.hit.some((h) => h.color === "white") ? "cihaz-beyaz" : "cihaz"], gain: 0.17 });
  return out;
}

/** Tuştan sonra salonun tepkisi: alkış; başa baş maçın sonunda daha güçlü; maç bitince tezahürat. Beyaz lambada yok. */
export function reactionOf(ev: SceneEvent, over: boolean, score: { a: number; b: number } | null): Cue | null {
  if (over) return { files: ["tezahurat"], gain: 0.95 };
  if (ev.type !== "touch" && ev.type !== "double") return null;
  const tense = score != null && Math.max(score.a, score.b) >= 4 && Math.abs(score.a - score.b) <= 1;
  return { files: CLAP, gain: tense ? 0.42 : 0.26, pan: ev.type === "double" ? 0 : ev.side === "left" ? -0.3 : 0.3, rate: [0.95, 1.05] };
}
