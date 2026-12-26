/**
 * Ses çalar (26.12) — turnuva salonu + maç sesleri. Yalnız salon açıkken (turnuva / dostluk maçı ekranı) çalışır.
 * Tarayıcı, ekrana dokunulmadan ses çaldırmaz: o ana kadar efektler atlanır (biriktirilmez), ilk dokunuşta salon başlar.
 * Dosyalar `scripts/ses-uret.py` ile üretilir (public/ses). Tercih cihazda saklanır; varsayılan açık.
 */
export const SOUNDS = [
  "salon", "anons", "tezahurat", "cihaz", "cihaz-beyaz", "alkis-0", "alkis-1", "kilic-0", "kilic-1", "kilic-2", "kilic-3",
  "ayak-0", "ayak-1", "ayak-2", "ayak-3", "hamle-0", "hamle-1", "savur-0", "savur-1",
] as const;
export type SoundFile = (typeof SOUNDS)[number];
export interface Cue {
  files: readonly SoundFile[]; // birden çoksa her seferinde biri seçilir (aynı ses üst üste tekrar etmesin)
  gain: number;
  delay?: number; // sn
  pan?: number; // -1 sol … 1 sağ
  rate?: readonly [number, number]; // hız/perde aralığı
}

const KEY = "engarde_sound";
const HALL_GAIN = 1.3;
const HALL_LOOP = [0.25, 20.25] as const; // sn — dosyanın uçlarında çeyrek saniyelik pay var

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let hall: GainNode | null = null;
let visitors = 0; // açık salon ekranı sayısı
let calm = 1; // maç oynanırken salon kısılır
const buffers = new Map<SoundFile, AudioBuffer>();
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

export function soundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}
export function setSound(on: boolean): void {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* gizli sekme: tercih saklanmaz */
  }
  listeners.forEach((l) => l());
  sync();
}
export function subscribeSound(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

function load(c: AudioContext): Promise<void> {
  return (loading ??= Promise.all(
    SOUNDS.map(async (f) => {
      try {
        const res = await fetch(`/ses/${f}.mp3`);
        if (res.ok) buffers.set(f, await c.decodeAudioData(await res.arrayBuffer()));
      } catch {
        /* ses süstür: yüklenemeyen dosya oyunu durdurmaz */
      }
    }),
  ).then(() => undefined));
}

function startHall(): void {
  const buffer = buffers.get("salon");
  if (!ctx || !master || hall || !buffer) return;
  hall = ctx.createGain();
  hall.gain.value = 0;
  hall.gain.setTargetAtTime(HALL_GAIN * calm, ctx.currentTime, 0.5);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  [src.loopStart, src.loopEnd] = HALL_LOOP;
  src.connect(hall).connect(master);
  src.start(0, HALL_LOOP[0]);
}

/** Salon açık + tercih açık + sekme önde → çalar; değilse ses donanımı uyur (pil). */
function sync(): void {
  const want = visitors > 0 && soundOn() && !document.hidden;
  if (!want) {
    if (ctx?.state === "running") void ctx.suspend();
    return;
  }
  if (!ctx) {
    if (typeof AudioContext === "undefined") return;
    ctx = new AudioContext();
    master = ctx.createGain();
    // Üst üste binen sesler (kılıç + cihaz + alkış) hoparlörü çatlatmasın.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.knee.value = 4;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.12;
    master.connect(limiter).connect(ctx.destination);
    document.addEventListener("visibilitychange", sync);
    // iPhone bir aramadan sonra sesi keser; sıradaki dokunuş yeniden açar.
    document.addEventListener("pointerup", sync, { passive: true });
    document.addEventListener("keydown", sync);
  }
  if (ctx.state !== "running") ctx.resume().catch(() => {});
  void load(ctx).then(startHall);
}

export function enterHall(): () => void {
  visitors++;
  sync();
  return () => {
    visitors--;
    // Ekran değişirken hemen yeni salon açılabilir (maç → sonuç) → kesip yeniden başlatma.
    setTimeout(sync, 200);
  };
}
export function hallLevel(level: number): void {
  calm = level;
  if (ctx && hall) hall.gain.setTargetAtTime(HALL_GAIN * level, ctx.currentTime, 0.6);
}

export function play(cue: Cue): void {
  if (!ctx || !master || ctx.state !== "running" || visitors === 0) return;
  const buffer = buffers.get(cue.files[Math.floor(Math.random() * cue.files.length)]);
  if (!buffer) return;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  if (cue.rate) src.playbackRate.value = cue.rate[0] + Math.random() * (cue.rate[1] - cue.rate[0]);
  const gain = ctx.createGain();
  gain.gain.value = cue.gain;
  const pan = ctx.createStereoPanner();
  pan.pan.value = cue.pan ?? 0;
  src.connect(gain).connect(pan).connect(master);
  src.start(ctx.currentTime + (cue.delay ?? 0));
}
/** Dosyalar hazır olunca çalar (ekran yeni açıldığında gelen anons için). */
export function playWhenLoaded(cue: Cue): void {
  void loading?.then(() => play(cue));
}
