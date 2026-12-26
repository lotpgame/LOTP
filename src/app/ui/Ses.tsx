"use client";

/** Salon sesi (ekran açıkken) ve ses aç/kapa düğmesi. Çalar `sesCalar.ts`te. */
import { useEffect, useSyncExternalStore } from "react";
import { t, type Locale } from "@/i18n";
import { Icon } from "./Icon";
import { enterHall, playWhenLoaded, setSound, soundOn, subscribeSound } from "./sesCalar";

/** Ekranda kaldıkça salon duyulur. `announce` değişince salon anonsu çalar (yeni aşama). */
export function Salon({ announce }: { announce?: string | number }) {
  useEffect(() => enterHall(), []);
  useEffect(() => {
    if (announce != null) playWhenLoaded({ files: ["anons"], gain: 0.3 });
  }, [announce]);
  return null;
}

export const useSound = () => useSyncExternalStore(subscribeSound, soundOn, () => true);

/** Ekranın üst şeridindeki hoparlör; `slim` = ince şerit (çizim küçük, dokunma alanı yine 44 px). */
export function SesDugmesi({ locale, slim = false }: { locale: Locale; slim?: boolean }) {
  const on = useSound();
  return (
    <button
      type="button"
      onClick={() => setSound(!on)}
      aria-pressed={on}
      aria-label={t(locale, "settings.sound")}
      className={`press relative flex shrink-0 items-center justify-center ${on ? "text-ink" : "text-steel"} ${
        slim ? "z-10 h-6 w-8 before:absolute before:-inset-x-1.5 before:-inset-y-2.5" : "h-11 w-11"
      }`}
    >
      <Icon name={on ? "sound" : "sound-off"} size={slim ? 17 : 20} />
    </button>
  );
}
