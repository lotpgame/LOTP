/**
 * Telefon bildirimi kuralları (kullanıcı 26.12): bir oyuncuya ŞU AN hangi haberler gönderilmeli. SAF modül: veriyi alır,
 * bildirim listesi döner; gönderen `server/pushService.ts`. Aynı `key` bir oyuncuya bir kez gider.
 *
 * Çocuk oyunu: gece bildirim yok (oyuncunun YEREL saatine göre), reklam hatırlatması her izlemeden sonra en çok bir kez.
 */
import { AD_COOLDOWN_MS, AD_REWARD } from "./ads";

export const NOTICE_TOPICS = ["match", "tournament", "club", "ad"] as const;
export type NoticeTopic = (typeof NOTICE_TOPICS)[number];

export interface Notice {
  key: string; // tekrar gönderimi önler
  text: string; // i18n: push.<text>.t (başlık) + push.<text>.b (gövde)
  topic: NoticeTopic; // oyuncunun kapatabildiği konu
  url: string;
  ttlSec: number; // telefon kapalıysa bu süreden sonra iletilmez (bayat haber gitmesin)
  vars?: Record<string, string | number>;
  tourDay?: number; // metindeki {tour}: o günün turnuvasının adı (alıcının dilinde, sunucuda yazılır)
}

export interface NoticeFacts {
  nowMs: number;
  localHour: number; // oyuncunun yerel saati (0–23)
  offers: readonly { id: number; name: string }[]; // cevap bekleyen gelen teklifler
  results: readonly { id: number; name: string }[]; // teklifi kabul edildi, maç oynandı, sonucu izlenmedi
  today: { day: number; startMs: number; registered: boolean } | null; // bugünün, girebileceği turnuvası
  tomorrow: { day: number; kitReady: boolean } | null; // yarının turnuvası — yalnız kaydı YOKSA
  finishedDay: number | null; // kayıtlı olduğu, bitmiş ve henüz bakmadığı turnuva
  teamQuarter: number | null; // bu quarter milli takımda
  lastAdMs: number | null;
  gift: string | null; // açık ve alınmamış hediye (etkinlik)
  healedDay: number | null;
  birthday: { quarter: number; age: number } | null; // yeni oyun yılının ilk günleri
}

export const QUIET_FROM_HOUR = 21;
export const QUIET_TO_HOUR = 8;
/** Bir seferde en çok bu kadar bildirim; kalanı bir sonraki saate kalır. */
export const MAX_PER_RUN = 2;

const HOUR = 3600;
const SOON_MS = 60 * 60 * 1000;
/** Günler önce izlenmiş reklam için hatırlatma gitmez. */
const AD_STALE_MS = 24 * 60 * 60 * 1000;

export function isQuiet(localHour: number): boolean {
  return localHour >= QUIET_FROM_HOUR || localHour < QUIET_TO_HOUR;
}

/** Gönderilecekler, önem sırasıyla. `sent` = daha önce gönderilmiş anahtarlar, `muted` = kapatılan konular. */
export function dueNotices(f: NoticeFacts, sent: ReadonlySet<string>, muted: ReadonlySet<string>): Notice[] {
  if (isQuiet(f.localHour)) return [];
  const out: Notice[] = [];
  const toStart = f.today ? f.today.startMs - f.nowMs : 0;

  if (f.today && toStart > 0 && toStart <= SOON_MS)
    out.push({ key: `soon:${f.today.day}`, text: "soon", topic: "tournament", url: "/kariyer/turnuvalar", ttlSec: Math.ceil(toStart / 1000), tourDay: f.today.day, vars: { n: Math.ceil(toStart / 60000) } });
  for (const o of f.offers)
    out.push({ key: `offer:${o.id}`, text: "offer", topic: "match", url: "/kariyer", ttlSec: 12 * HOUR, vars: { name: o.name } });
  for (const r of f.results)
    out.push({ key: `result:${r.id}`, text: "result", topic: "match", url: `/dostluk/${r.id}`, ttlSec: 24 * HOUR, vars: { name: r.name } });
  if (f.today?.registered && toStart > SOON_MS)
    out.push({ key: `today:${f.today.day}`, text: "today", topic: "tournament", url: "/kariyer/turnuvalar", ttlSec: Math.ceil(toStart / 1000), tourDay: f.today.day });
  if (f.tomorrow)
    out.push({ key: `register:${f.tomorrow.day}`, text: f.tomorrow.kitReady ? "register" : "registerKit", topic: "tournament", url: f.tomorrow.kitReady ? "/kariyer/turnuvalar" : "/kariyer/ekipman", ttlSec: 8 * HOUR, tourDay: f.tomorrow.day });
  if (f.finishedDay != null)
    out.push({ key: `finish:${f.finishedDay}`, text: "finish", topic: "tournament", url: "/kariyer", ttlSec: 24 * HOUR, tourDay: f.finishedDay });
  if (f.teamQuarter != null)
    out.push({ key: `team:${f.teamQuarter}`, text: "team", topic: "tournament", url: "/kariyer/milli", ttlSec: 24 * HOUR });
  if (f.gift) out.push({ key: `gift:${f.gift}`, text: f.gift, topic: "club", url: "/kariyer", ttlSec: 24 * HOUR });
  if (f.birthday)
    out.push({ key: `age:${f.birthday.quarter}`, text: "age", topic: "club", url: "/kariyer", ttlSec: 24 * HOUR, vars: { age: f.birthday.age } });
  if (f.healedDay != null) out.push({ key: `healed:${f.healedDay}`, text: "healed", topic: "club", url: "/kariyer/antrenman", ttlSec: 24 * HOUR });
  if (f.lastAdMs != null && f.nowMs >= f.lastAdMs + AD_COOLDOWN_MS && f.nowMs < f.lastAdMs + AD_STALE_MS)
    out.push({ key: `ad:${Math.floor(f.lastAdMs / 1000)}`, text: "ad", topic: "ad", url: "/kariyer/ekipman", ttlSec: 3 * HOUR, vars: { n: AD_REWARD } });

  return out.filter((n) => !sent.has(n.key) && !muted.has(n.topic)).slice(0, MAX_PER_RUN);
}

/**
 * Bildirim adresi yalnız bilinen telefon/tarayıcı servislerine ait olabilir: sunucu bu adrese istek atar, oyuncunun
 * yolladığı rastgele bir adrese (ör. iç ağ) atmamalı.
 */
export function isPushEndpoint(raw: string): boolean {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.port !== "" || u.username !== "" || raw.length > 1000) return false;
  const h = u.hostname;
  return (
    h === "fcm.googleapis.com" ||
    h === "web.push.apple.com" ||
    h.endsWith(".push.apple.com") ||
    h.endsWith(".push.services.mozilla.com") ||
    h.endsWith(".notify.windows.com")
  );
}
