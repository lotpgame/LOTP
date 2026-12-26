/**
 * "App gibi yükle" önerisinin durumu (InstallPrompt gösterir).
 * Bileşenin dışında durur: Chrome `beforeinstallprompt`'u sayfa yüklemesi başına bir kez verir; oyuncu SSS gibi
 * bir sayfadayken gelirse, `<Link>` ile ana sayfaya geçişte (tam yenileme yok) kaybolmamalı → HomeLink de dinler.
 */
type BIPEvent = Event & { prompt: () => void; userChoice: Promise<{ outcome: string }> };
export type InstallMode = "ios" | "android";

const DISMISSED_KEY = "lotp.installDismissed";
let deferred: BIPEvent | null = null;
let dismissed = false; // localStorage'a yazılamasa da bu oturumda kapalı kalsın
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function canOffer(): boolean {
  if (dismissed) return false;
  try {
    const nav = navigator as Navigator & { standalone?: boolean };
    // zaten yüklü (ana ekrandan açılmış) → gösterme
    if (window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true) return false;
    return !localStorage.getItem(DISMISSED_KEY);
  } catch {
    return false;
  }
}

function onBeforeInstall(e: Event) {
  if (!canOffer()) return;
  e.preventDefault();
  deferred = e as BIPEvent;
  notify();
}

export function subscribeInstall(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener("beforeinstallprompt", onBeforeInstall);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  };
}

export function installMode(): InstallMode | null {
  if (!canOffer()) return null;
  if (deferred) return "android";
  // iOS'ta otomatik prompt yok → yönerge göster
  const ua = navigator.userAgent;
  const isIOS = /iphone|ipad|ipod/i.test(ua);
  const isSafari = /safari/i.test(ua) && !/crios|fxios|edgios|opios/i.test(ua);
  return isIOS && isSafari ? "ios" : null;
}

export function dismissInstall() {
  dismissed = true;
  try {
    localStorage.setItem(DISMISSED_KEY, "1");
  } catch {}
  notify();
}

export async function runInstall() {
  if (!deferred) return;
  deferred.prompt();
  await deferred.userChoice;
  deferred = null;
  dismissInstall();
}
