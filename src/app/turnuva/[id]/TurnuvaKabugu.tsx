"use client";

/**
 * Turnuva kabuğu (24.12): tek ekran, uzun kaydırma yok. Üstte çıkış + yol çizgisi (Kura → Pul → Klasman → Eleme →
 * Sonuç), solda bölümler, ortada seçili bölüm. Bölüm düğmeleri menüdekilerle aynı görünür. `focusKey` değişince (yeni
 * maçın başladı) ekran kendiliğinden piste döner; aynı maç boyunca oyuncunun seçtiği bölüm açık kalır.
 */
import { useState, type ReactNode } from "react";
import { leaveTournamentAction } from "@/app/actions";
import { t, type Locale } from "@/i18n";
import { Icon } from "@/app/ui/Icon";
import { Salon, SesDugmesi } from "@/app/ui/Ses";

type TabId = "pist" | "pul" | "klasman" | "catal";
const STEPS = ["tshell.draw", "tshell.pools", "canli.tab.klasman", "canli.eleme", "canli.tab.sonuc"];
const TABS: { id: TabId; key: string; img: string }[] = [
  { id: "pist", key: "tshell.piste", img: "antrenman" },
  { id: "pul", key: "tshell.pools", img: "bugun" },
  { id: "klasman", key: "canli.tab.klasman", img: "klasman" },
  { id: "catal", key: "tshell.bracket", img: "turnuvalar" },
];

export function TurnuvaKabugu({
  tournamentId,
  title,
  stage,
  live,
  focusKey,
  panels,
  locale,
}: {
  tournamentId: number;
  title: string;
  stage: { index: number; label: string | null };
  live: boolean;
  focusKey: string;
  panels: Record<TabId, ReactNode | null>; // null → henüz kilitli
  locale: Locale;
}) {
  const [picked, setPicked] = useState<{ tab: TabId; key: string }>({ tab: "pist", key: focusKey });
  const tab = picked.key === focusKey && panels[picked.tab] ? picked.tab : "pist";
  const done = stage.index === STEPS.length - 1;

  return (
    <main
      data-scope="console"
      data-arena=""
      className="fixed inset-0 z-30 flex flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]"
    >
      {live && <Salon announce={stage.index} />}
      <header className="flex h-11 shrink-0 items-center gap-3 border-b border-line px-2">
        <form action={leaveTournamentAction} className="shrink-0">
          <input type="hidden" name="tournamentId" value={tournamentId} />
          <button className="btn-ghost press text-[13px]" style={{ minHeight: "2.25rem", padding: "0 0.75rem 0 0.5rem", gap: "0.25rem" }}>
            <Icon name="chevron-right" size={16} className="rotate-180" />
            {t(locale, "tshell.exit")}
          </button>
        </form>
        <h1 className="min-w-0 flex-1 truncate font-display text-[16px] font-bold">{title}</h1>
        <ol className="flex shrink-0 items-center gap-1.5 text-[12px]">
          {STEPS.map((key, i) => {
            const on = i === stage.index;
            const past = i < stage.index;
            return (
              <li key={key} aria-current={on ? "step" : undefined} className="flex items-center gap-1.5 whitespace-nowrap">
                {i > 0 && <span className={`h-px w-2.5 ${past || on ? "bg-ink" : "bg-line"}`} aria-hidden="true" />}
                <span className={on ? "rounded-md bg-ink px-2 py-1 font-semibold text-arena-0 [text-shadow:none]" : past ? "flex items-center gap-1" : "text-steel/70"}>
                  {past && <Icon name="check" size={12} />}
                  <span className={on ? "" : "max-[760px]:sr-only"}>{t(locale, key)}</span>
                  {!on && !past && <span className="hidden h-1.5 w-1.5 rounded-full bg-line max-[760px]:block" aria-hidden="true" />}
                  {on && stage.label ? ` · ${stage.label}` : ""}
                </span>
              </li>
            );
          })}
        </ol>
        {live && (
          <span className="flex shrink-0 items-center gap-1.5 font-display text-[13px] font-bold uppercase">
            <span className="lamp lamp-red anim-live h-2.5 w-2.5" aria-hidden="true" />
            {t(locale, "tour.live")}
          </span>
        )}
        {live && <SesDugmesi locale={locale} />}
      </header>

      <div className="flex min-h-0 flex-1">
        <nav className="flex w-[68px] shrink-0 flex-col border-r border-line" aria-label={title}>
          {TABS.map((b) => {
            const on = b.id === tab;
            const locked = !panels[b.id];
            return (
              <button
                key={b.id}
                type="button"
                disabled={locked}
                aria-current={on ? "page" : undefined}
                onClick={() => setPicked({ tab: b.id, key: focusKey })}
                className={`press relative flex max-h-24 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${
                  on ? "bg-arena-2 font-semibold text-ink" : "text-steel"
                }`}
              >
                {on && <span className="absolute inset-y-3 left-0 w-[3px] rounded-r-full bg-sig-red" aria-hidden="true" />}
                <img
                  src={`/img/menu/${b.id === "pist" && done ? "kariyer-gecmisi" : b.img}.webp`}
                  alt=""
                  aria-hidden="true"
                  className={`h-8 w-8 object-contain ${on ? "" : locked ? "opacity-25 grayscale" : "opacity-60"}`}
                />
                <span className="flex max-w-full items-center gap-0.5 px-0.5">
                  {locked && <Icon name="lock" size={11} className="shrink-0" />}
                  <span className="truncate">{t(locale, b.id === "pist" && done ? "canli.tab.sonuc" : b.key)}</span>
                </span>
              </button>
            );
          })}
        </nav>
        <section className="relative min-w-0 flex-1">
          {tab === "pist" ? panels.pist : <div key={tab} className="absolute inset-0 overflow-y-auto p-3">{panels[tab]}</div>}
        </section>
      </div>
    </main>
  );
}
