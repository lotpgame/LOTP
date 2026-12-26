/**
 * Bildirimlerin cihaz tarafı: izin, abonelik ve cihazdaki tercih. Tercih cihazda durur (localStorage); sunucuya
 * abonelikle birlikte gider. Kurallar ve metinler sunucuda.
 */
import { removePushAction, savePushAction } from "@/app/actions";
import type { NoticeTopic } from "@/engine/notices";
import type { Locale } from "@/i18n";

export interface PushInfo {
  publicKey: string;
  playerCode: string;
  locale: Locale;
}
export type PushStatus = "on" | "off" | "denied" | "install" | "unsupported"; // install = iPhone: önce ana ekrana ekle

const KEY = "lotp.push";
interface Saved {
  on: boolean;
  muted: NoticeTopic[];
  sig: string; // son gönderilen abonelik (cihaz + oyuncu + dil + saat dilimi); değişince yeniden yollanır
}
const listeners = new Set<() => void>();

export function readPush(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Saved>;
    return { on: raw.on === true, muted: Array.isArray(raw.muted) ? raw.muted : [], sig: raw.sig ?? "" };
  } catch {
    return { on: false, muted: [], sig: "" };
  }
}
function write(next: Saved): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* gizli sekme: tercih saklanmaz */
  }
  listeners.forEach((l) => l());
}
export function subscribePush(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function pushStatus(): PushStatus {
  const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  // iPad masaüstü gibi tanıtır; dokunmatik "Mac" = iPad.
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  if (ios && !standalone) return "install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  return Notification.permission === "granted" && readPush().on ? "on" : "off";
}

function bytes(base64url: string): Uint8Array<ArrayBuffer> {
  const raw = atob(base64url.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

async function register(info: PushInfo, muted: NoticeTopic[], force: boolean): Promise<boolean> {
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(info.publicKey) }));
  const { endpoint, keys } = sub.toJSON();
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const sig = [endpoint, info.playerCode, info.locale, timeZone].join("|");
  if (!force && readPush().sig === sig) return true;
  const ok = await savePushAction({ endpoint, p256dh: keys?.p256dh, auth: keys?.auth, timeZone, locale: info.locale, muted });
  if (ok) write({ on: true, muted, sig });
  return ok;
}

/** Düğmeye basınca: izin ister ve bu cihazı kaydeder. */
export async function enablePush(info: PushInfo): Promise<boolean> {
  try {
    if ((await Notification.requestPermission()) !== "granted") {
      listeners.forEach((l) => l());
      return Notification.permission === "denied"; // reddedildi → ekran bunu ayrıca söyler
    }
    return await register(info, readPush().muted, true);
  } catch {
    return false;
  }
}

export async function disablePush(): Promise<void> {
  write({ ...readPush(), on: false, sig: "" });
  try {
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (!sub) return;
    await removePushAction(sub.endpoint);
    await sub.unsubscribe();
  } catch {
    /* çevrimdışı: telefon aboneliği kapanınca sunucu satırı kendisi siler */
  }
}

export async function muteTopic(info: PushInfo, topic: NoticeTopic, mute: boolean): Promise<void> {
  const cur = readPush();
  const muted = mute ? [...new Set([...cur.muted, topic])] : cur.muted.filter((x) => x !== topic);
  write({ ...cur, muted });
  if (!(await register(info, muted, true).catch(() => false))) write(cur); // kaydedilemedi → eski hal
}

/** Oyun açılınca: abonelik, oyuncu, dil ya da saat dilimi değiştiyse sunucuyu günceller. */
export async function syncPush(info: PushInfo): Promise<void> {
  if (pushStatus() === "on") await register(info, readPush().muted, false).catch(() => {});
}
