"use client";

/**
 * Yılbaşı duyurusu + hediye paketi (kullanıcı 25.12): solda yenilikler, sağda "Hediyemi Aç" → bütün malzeme yenilenir.
 * Hediye alınana kadar her girişte çıkar (X yalnız o an kapatır), alınınca bir daha çıkmaz. Yatay kısa ekranda kayar.
 */
import { useState, useSyncExternalStore, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { claimNewYearGiftAction } from "@/app/actions";
import { dateLocale, t, type Locale } from "@/i18n";
import { Celebration } from "@/app/ui/Celebration";
import { Icon } from "@/app/ui/Icon";
import type { NewYearNewsDTO } from "@/server/careerService";

const noop = () => () => {};
const hhmm = (ms: number, timeZone?: string) => new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone });

export function NewYearDialog({ news, locale }: { news: NewYearNewsDTO; locale: Locale }) {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();
  // Yerel saat yalnız tarayıcıda bilinir (sunucuda boş).
  const local = useSyncExternalStore(noop, () => hhmm(news.firstMs), () => "");
  if (!open || !local) return null;

  const day = (ms: number) => new Date(ms).toLocaleDateString(dateLocale(locale), { timeZone: "UTC", day: "numeric", month: "long", weekday: "long" });
  const gmt = hhmm(news.firstMs, "UTC");
  const items: { img: string; text: string }[] = [
    { img: "menu/bugun", text: t(locale, "news.sunday", { time: gmt, first: day(news.firstMs), off: day(news.cancelledMs) }) + (local !== gmt ? ` ${t(locale, "news.localTime", { time: local })}` : "") },
    { img: "menu/turnuvalar", text: t(locale, "news.removed", { il: t(locale, "tournament.IL"), open: t(locale, "tournament.OPEN") }) },
    { img: "menu/klasman", text: t(locale, "news.friendly") },
    { img: "menu/antrenman", text: t(locale, "news.piste") },
    { img: "ui/market", text: t(locale, "news.wear") },
  ];
  const close = () => {
    setOpen(false);
    if (done) router.refresh(); // yenilenen malzeme ekrana yansısın
  };
  const claim = () =>
    startTransition(async () => {
      await claimNewYearGiftAction();
      setDone(true);
    });

  // body'ye taşınır: sayfanın içinde kalırsa üst menü pencerenin başlığını örtüyor.
  return createPortal(
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/75 p-3" role="dialog" aria-modal="true" aria-labelledby="yeni-yil">
      <div className="panel relative max-h-[calc(100svh-1.5rem)] w-full max-w-3xl overflow-y-auto rounded-xl border border-line bg-arena-0 shadow-2xl">
        <button
          type="button"
          onClick={close}
          aria-label={t(locale, "common.close")}
          className="absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white active:scale-95"
        >
          <Icon name="close" size={18} />
        </button>
        <div className="grid gap-4 p-4 sm:grid-cols-[1.5fr_1fr]">
          <div>
            <h2 id="yeni-yil" className="display pr-10 text-[22px] leading-tight">{t(locale, "news.title")}</h2>
            <ul className="mt-2">
              {items.map((it) => (
                <li key={it.img} className="flex items-center gap-3 border-t border-line py-1.5 text-[13px] leading-snug first:border-t-0">
                  <img src={`/img/${it.img}.webp`} alt="" aria-hidden="true" className="h-8 w-8 shrink-0 object-contain" />
                  <span>{it.text}</span>
                </li>
              ))}
            </ul>
          </div>
          <div data-scope="console" className="mesh relative flex flex-col items-center justify-center gap-2 rounded-lg border border-prio p-4 text-center">
            {done && <Celebration level="medal" />}
            <img src="/img/menu/ekipman.webp" alt="" aria-hidden="true" className={`h-20 w-20 object-contain ${done ? "anim-rise" : ""}`} />
            <p className="font-display text-[19px] font-bold leading-tight text-prio">{t(locale, "news.giftTitle")}</p>
            <p className="text-[13px] leading-snug text-console-steel" role="status">{t(locale, done ? "news.giftDone" : "news.giftDesc")}</p>
            <button type="button" onClick={done ? close : claim} disabled={pending} className="btn-ink press mt-1 h-11 w-full text-[15px] [text-shadow:none] disabled:opacity-60">
              {t(locale, done ? "news.ok" : "news.giftOpen")}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
