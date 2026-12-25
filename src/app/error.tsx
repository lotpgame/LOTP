"use client";

/**
 * Global hata sınırı (Next.js error boundary). Bir sayfa çökerse kullanıcı beyaz ekran
 * yerine dostça bir mesaj görür; "Tekrar dene" ve tek tıkla otomatik hata bildirme.
 */
import { usePathname } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { submitFeedbackAction } from "@/app/actions";
import { Icon } from "@/app/ui/Icon";
import { t, LOCALE_COOKIE, LOCALES, type Locale } from "@/i18n";

/** Dil çerezinden okunur (error boundary istemcide render edilir); yoksa TR. */
function cookieLocale(): Locale {
  if (typeof document === "undefined") return "tr";
  const m = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE}=([^;]+)`));
  const l = m?.[1] as Locale | undefined;
  return l && (LOCALES as readonly string[]).includes(l) ? l : "tr";
}

/** Tam sayfa yükleme: istemcide kalan bozuk durum da temizlenir. */
const toClub = () => window.location.assign("/kariyer/kulup");

export default function Error({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const pathname = usePathname();
  const inGame = /^\/(kariyer|dostluk|turnuva)/.test(pathname);
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const locale = cookieLocale();

  // Konsola da yaz (geliştirici incelemesi için).
  useEffect(() => {
    console.error(error);
  }, [error]);

  const report = () => {
    start(async () => {
      const fd = new FormData();
      fd.set("message", `[OTOMATIK HATA] ${error.message}${error.digest ? ` (digest: ${error.digest})` : ""}`);
      fd.set("page", pathname);
      fd.set("kind", "error");
      await submitFeedbackAction(fd);
      setSent(true);
    });
  };

  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-md flex-col items-center justify-center px-6 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-arena-1">
        <Icon name="info" size={26} />
      </span>
      <h1 className="display mt-3 text-[24px]">{t(locale, "error.title")}</h1>
      <p className="mt-2 text-[15px] text-steel">{t(locale, "error.body")}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {inGame && (
          <button type="button" onClick={toClub} className="btn-ghost press">
            {t(locale, "friendly.back")}
          </button>
        )}
        <button type="button" onClick={() => retry()} className="btn-ink press">
          {t(locale, "error.retry")}
        </button>
        {sent ? (
          <span role="status" className="flex min-h-11 items-center gap-1.5 px-3 text-[15px]">
            <Icon name="check" size={18} />
            {t(locale, "error.reported")}
          </span>
        ) : (
          <button type="button" onClick={report} disabled={pending} className="btn-ghost press disabled:opacity-50">
            {pending ? t(locale, "error.sending") : t(locale, "error.report")}
          </button>
        )}
      </div>
    </div>
  );
}
