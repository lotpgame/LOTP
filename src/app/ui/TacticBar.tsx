"use client";

/** Taktik seçimi (Atak / Dengeli / Defans) — turnuva pisti ve dostluk maçı ortak. Dar ve ortalı: yer pistin. */
import { TACTICS, type Tactic } from "@/engine/combat";
import { t, type Locale } from "@/i18n";
import { Icon, type IconName } from "./Icon";

const ICON: Record<Tactic, IconName> = { OFFENSIVE: "attack", BALANCED: "balanced", DEFENSIVE: "defence" };

export function TacticBar({ value, disabled, onPick, locale }: { value: Tactic; disabled: boolean; onPick: (tactic: Tactic) => void; locale: Locale }) {
  return (
    <div className="mx-auto flex w-full max-w-[420px] rounded-md border border-line p-0.5" role="group" aria-label={t(locale, "live.tactic.title")}>
      {TACTICS.map((tactic) => (
        <button
          key={tactic}
          type="button"
          onClick={() => onPick(tactic)}
          disabled={disabled}
          aria-pressed={tactic === value}
          className={`flex min-h-8 flex-1 items-center justify-center gap-1.5 rounded-[5px] text-[13px] transition-colors disabled:opacity-50 ${
            tactic === value ? "bg-ink font-semibold text-arena-0 [text-shadow:none]" : "text-steel"
          }`}
        >
          <Icon name={ICON[tactic]} size={15} />
          {t(locale, `tactic.${tactic}`)}
        </button>
      ))}
    </div>
  );
}
