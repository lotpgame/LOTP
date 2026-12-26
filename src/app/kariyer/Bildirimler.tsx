"use client";

/** Bildirim arayüzü (26.12): "Bugün"deki davet kartı, Ayarlar'daki pencere ve açılışta sessiz eşitleme. */
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { createPortal } from "react-dom";
import { NOTICE_TOPICS } from "@/engine/notices";
import { t, type Locale } from "@/i18n";
import { Icon } from "@/app/ui/Icon";
import { disablePush, enablePush, muteTopic, pushStatus, readPush, subscribePush, syncPush, type PushInfo, type PushStatus } from "./bildirim";

const HIDE_KEY = "lotp.pushCardHidden";

const usePushStatus = () => useSyncExternalStore<PushStatus | null>(subscribePush, pushStatus, () => null);
const useMuted = () => useSyncExternalStore(subscribePush, () => readPush().muted.join(","), () => "");

export function BildirimEsitle({ info }: { info: PushInfo }) {
  const { publicKey, playerCode, locale } = info;
  useEffect(() => {
    void syncPush({ publicKey, playerCode, locale });
  }, [publicKey, playerCode, locale]);
  return null;
}

function useEnable(info: PushInfo) {
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const enable = () =>
    start(async () => {
      setFailed(!(await enablePush(info)));
    });
  return { pending, failed, enable };
}

const hidden = () => {
  try {
    return localStorage.getItem(HIDE_KEY) === "1";
  } catch {
    return true;
  }
};

/** "Bugün" sayfasında bir kez sorulur; kapatılırsa bir daha çıkmaz (Ayarlar'dan açılır). */
export function BildirimKarti({ info }: { info: PushInfo }) {
  const status = usePushStatus();
  const isHidden = useSyncExternalStore(subscribePush, hidden, () => true);
  const [closed, setClosed] = useState(false);
  const { pending, failed, enable } = useEnable(info);
  if (closed || isHidden || (status !== "off" && status !== "install")) return null;
  const close = () => {
    setClosed(true);
    try {
      localStorage.setItem(HIDE_KEY, "1");
    } catch {
      /* yoksay */
    }
  };
  return (
    <section className="panel flex flex-wrap items-center gap-x-3 gap-y-2 p-3">
      <Icon name="bell" size={20} className="shrink-0" />
      <p className="min-w-0 flex-1 text-[14px] leading-snug">
        {t(info.locale, status === "install" ? "push.ios" : "push.card")}
        {failed && <span className="block text-[13px] text-sig-red">{t(info.locale, "push.failed")}</span>}
      </p>
      {status === "off" && (
        <button type="button" onClick={enable} disabled={pending} className="btn-ink press shrink-0 px-4 text-[14px]">
          {t(info.locale, "push.enable")}
        </button>
      )}
      <button type="button" onClick={close} aria-label={t(info.locale, "common.close")} className="-my-1 -mr-1 flex h-11 w-11 shrink-0 items-center justify-center text-steel">
        <Icon name="close" size={18} />
      </button>
    </section>
  );
}

function OnOff({ on, set, label, locale, disabled }: { on: boolean; set: (v: boolean) => void; label: string; locale: Locale; disabled?: boolean }) {
  return (
    <div className="flex min-h-14 items-center gap-3">
      <span className="flex-1 text-[15px]">{label}</span>
      <div className="flex w-44 shrink-0 rounded-md border border-line p-0.5" role="group" aria-label={label}>
        {([true, false] as const).map((v) => (
          <button
            key={String(v)}
            type="button"
            onClick={() => on !== v && set(v)}
            disabled={disabled}
            aria-pressed={on === v}
            className={`press flex min-h-11 flex-1 items-center justify-center rounded-[5px] text-[15px] ${on === v ? "bg-ink font-semibold text-arena-0" : "text-steel"}`}
          >
            {t(locale, v ? "settings.soundOn" : "settings.soundOff")}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Ayarlar satırı → pencere: aç/kapa + konu konu seçim. */
export function BildirimModal({ info, rowClassName }: { info: PushInfo; rowClassName: string }) {
  const { locale } = info;
  const dialog = useRef<HTMLDialogElement>(null);
  const [mounted, setMounted] = useState(false);
  const status = usePushStatus();
  const muted = useMuted().split(",");
  const { pending, failed, enable } = useEnable(info);
  const [busy, start] = useTransition();

  useEffect(() => {
    const id = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(id);
  }, []);

  const close = () => dialog.current?.close();
  const note = status === "denied" || status === "unsupported" ? `push.${status}` : status === "install" ? "push.ios" : null;

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog" className={rowClassName}>
        <span className="flex-1 text-left">{t(locale, "push.title")}</span>
        {status && <span className="text-[14px] text-steel">{t(locale, status === "on" ? "settings.soundOn" : "settings.soundOff")}</span>}
        <Icon name="chevron-right" size={18} className="shrink-0 text-steel" />
      </button>
      {mounted &&
        createPortal(
          <dialog
            ref={dialog}
            className="modal"
            aria-label={t(locale, "push.title")}
            onClick={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            <div className="flex max-h-[82svh] flex-col p-4">
              <div className="mb-1 flex items-center justify-between">
                <span className="font-display text-[19px] font-bold">{t(locale, "push.title")}</span>
                <button type="button" onClick={close} className="-mr-2 flex h-11 w-11 items-center justify-center text-steel" aria-label={t(locale, "common.close")}>
                  <Icon name="close" />
                </button>
              </div>
              <div className="-mr-1 flex-1 overflow-y-auto pr-1">
                {note ? (
                  <p className="py-2 text-[15px] leading-snug">{t(locale, note)}</p>
                ) : (
                  <>
                    <OnOff on={status === "on"} set={(v) => (v ? enable() : void disablePush())} label={t(locale, "push.title")} locale={locale} disabled={pending} />
                    {failed && <p className="text-[13px] text-sig-red">{t(locale, "push.failed")}</p>}
                    {status === "on" && (
                      <div className="mt-1 border-t border-line pt-1">
                        {NOTICE_TOPICS.map((topic) => (
                          <OnOff
                            key={topic}
                            on={!muted.includes(topic)}
                            set={(v) => start(() => muteTopic(info, topic, !v))}
                            label={t(locale, `push.topic.${topic}`)}
                            locale={locale}
                            disabled={busy}
                          />
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </dialog>,
          document.body,
        )}
    </>
  );
}
