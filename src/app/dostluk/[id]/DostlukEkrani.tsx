"use client";

/**
 * Dostluk maçı ekranı (25.12) — turnuva pistinin sade hali: ince başlık, skor, pist, altta taktik ya da anlatım.
 * Akış: geri sayım + taktik → periyot oynanır → sonuç yazısı → sıradaki periyot. Maç bitmeden ÇIKIŞ YOK (kullanıcı
 * kararı); sayfa kapanıp açılırsa kariyer sayfaları buraya geri yollar. Tuşlar sunucuda çözülür, skor tuş değince açılır.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { playFriendlyAction } from "@/app/actions";
import type { Tactic } from "@/engine/combat";
import { FRIENDLY_BREAK_SEC } from "@/engine/friendly/bout";
import { t, type Locale } from "@/i18n";
import { Icon } from "@/app/ui/Icon";
import { Salon, SesDugmesi } from "@/app/ui/Ses";
import { ScoreBug } from "@/app/ui/ScoreBug";
import { TacticBar } from "@/app/ui/TacticBar";
import { periodBand, whiteLampSide } from "@/app/ui/liveBand";
import { LogLines, Sayac, lastRevealedScore, scoringSide } from "@/app/turnuva/canli/matchParts";
import { PistSahnesi } from "@/app/turnuva/canli/PistSahnesi";
import { landGap } from "@/app/turnuva/canli/sahne";
import type { FriendlyMatchViewDTO } from "@/server/friendlyService";

const NO_LOG: string[] = [];
const HOLD_MS = 2500; // periyot sonucu ekranda kalır, sonra geri sayım
const EN_GARDE_SEC = 2; // geri sayımın sonunda eskrimciler garda geçer
const RETRY_SEC = 3; // bağlantı koparsa yeniden deneme

/** Satır başına süre: periyot ~28 sn; tuş canlandırması sığsın diye 1,8 sn'nin altına inmez. */
const lineMs = (lines: number) => Math.min(3000, Math.max(1800, Math.round(28000 / Math.max(1, lines))));

export function DostlukEkrani({ id, initial, locale }: { id: number; initial: FriendlyMatchViewDTO; locale: Locale }) {
  const router = useRouter();
  const [m, setM] = useState(initial);
  const [floor, setFloor] = useState(initial.next ? initial.log.length : 0); // bu satıra kadarı önceden oynandı
  const [step, setStep] = useState(floor);
  const [landed, setLanded] = useState(floor);
  const [playing, setPlaying] = useState(!initial.next); // false → periyot öncesi geri sayım
  const [left, setLeft] = useState(FRIENDLY_BREAK_SEC);
  const [tactic, setTactic] = useState<Tactic>(initial.next?.tactic ?? "BALANCED");
  const [logOpen, setLogOpen] = useState(false);

  const total = m.log.length;
  const revealed = playing ? Math.max(floor, Math.min(step, landed)) : total;
  const settled = playing && revealed >= total;
  const over = settled && !m.next;

  // Periyot akarken satır satır ilerle.
  useEffect(() => {
    if (!playing || step >= total) return;
    const timer = setTimeout(() => setStep(step + 1), step === floor ? 300 : lineMs(total - floor));
    return () => clearTimeout(timer);
  }, [playing, step, total, floor]);

  // Periyot bitti → sonuç yazısı → sıradaki geri sayım.
  useEffect(() => {
    if (!settled || !m.next) return;
    const timer = setTimeout(() => {
      setPlaying(false);
      setLogOpen(false);
      setLeft(FRIENDLY_BREAK_SEC);
    }, HOLD_MS);
    return () => clearTimeout(timer);
  }, [settled, m.next]);

  useEffect(() => {
    if (playing || left <= 0) return;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [playing, left]);

  // Süre doldu → seçili taktikle periyodu oynat.
  const asked = useRef(false);
  useEffect(() => {
    if (playing || left > 0 || !m.next || asked.current) return;
    asked.current = true;
    playFriendlyAction(id, m.next.periodNo, tactic)
      .then((next) => {
        if (!next) return router.replace("/kariyer/kulup");
        setFloor(m.log.length);
        setStep(m.log.length);
        setLanded(m.log.length);
        setM(next);
        setPlaying(true);
      })
      .catch(() => setLeft(RETRY_SEC))
      .finally(() => {
        asked.current = false;
      });
  }, [playing, left, m, id, tactic, router]);

  // Kapanış satırı skoru kazanan-önce yazar → son skor satırdan değil maçtan okunur.
  const closing = playing && !m.next && revealed >= total;
  const prev = closing ? (lastRevealedScore(m.log.slice(0, -1)) ?? { a: 0, b: 0 }) : null;
  const touch = prev
    ? m.scoreA > prev.a
      ? "left"
      : m.scoreB > prev.b
        ? "right"
        : undefined
    : playing && !settled
      ? scoringSide(m.log, revealed)
      : undefined;
  const score = !playing || settled ? { a: m.scoreA, b: m.scoreB } : (lastRevealedScore(m.log.slice(0, revealed)) ?? { a: 0, b: 0 });
  const period = m.log.slice(0, Math.max(1, revealed)).filter((l) => l.startsWith("▸")).length || 1; // ekrandaki periyot
  const current = playing ? period : (m.next?.periodNo ?? period);
  const won = (m.youSide === "left") === m.aWon;

  return (
    <main data-scope="console" data-arena="" className="fixed inset-0 z-30 flex flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]">
      <Salon />
      <header className="flex h-6 shrink-0 items-center gap-3 px-3 text-[12px] leading-none">
        <h1 className="min-w-0 flex-1 truncate font-display text-[13px] font-bold">{t(locale, "friendly.title")}</h1>
        <ol className="flex shrink-0 items-center gap-2">
          {Array.from({ length: m.periods }, (_, i) => i + 1).map((n) => (
            <li key={n} aria-current={n === current && !over ? "step" : undefined} className={n === current && !over ? "font-semibold text-ink" : "text-steel/70"}>
              {(n < current || over) && <Icon name="check" size={11} className="mr-0.5 inline" />}
              {t(locale, "live.periodBand", { n })}
            </li>
          ))}
        </ol>
        {!initial.next && !initial.firstWatch && !over && (
          <Link href="/kariyer/kulup" className="shrink-0 font-semibold text-steel underline underline-offset-2">
            {t(locale, "tshell.exit")}
          </Link>
        )}
        <SesDugmesi locale={locale} slim />
      </header>

      <div
        className="relative flex min-h-0 flex-1 flex-col bg-cover"
        style={{ backgroundImage: "linear-gradient(rgb(8 10 16 / 0.6), rgb(8 10 16 / 0.35)), url(/img/bg-kulup.webp)", backgroundPosition: "30% 78%" }}
      >
        <ScoreBug
          compact
          left={m.aName}
          right={m.bName}
          scoreL={score.a}
          scoreR={score.b}
          youSide={m.youSide}
          flash={touch}
          white={playing && !settled ? whiteLampSide(m.log, revealed, m.aName, m.bName) : undefined}
          hitFx
          band={playing ? periodBand(locale, m.log, revealed) : undefined}
          clock={playing && <Sayac clock={m.clock} shown={revealed} ms={landGap(m.log, revealed, lineMs(total - floor), m, m.looks)} />}
        />

        <div className="relative min-h-0 flex-1">
          {/* Eskrimciler pistin %86'sı kadar yer tutar: sayaç ve sonuç yazısı başlarının üstüne sığar. */}
          <div className="absolute inset-x-0 bottom-0 h-[86%] [container-type:size]">
            <PistSahnesi
              fit
              left={m.looks.left}
              right={m.looks.right}
              log={playing ? m.log : NO_LOG}
              step={playing ? step : 0}
              aName={m.aName}
              bName={m.bName}
              scoreA={m.scoreA}
              scoreB={m.scoreB}
              resting={!playing && left > EN_GARDE_SEC}
              onLand={setLanded}
            />
          </div>

          {settled && (
            <div className="anim-rise absolute inset-x-0 top-1 z-[3] flex justify-center px-3">
              <span role="status" className="display rounded-md bg-arena-0/85 px-4 py-1.5 text-[22px] leading-none">
                {over ? t(locale, won ? "pist.won" : "pist.lost") : t(locale, "podium.periodBreak", { n: period })}
              </span>
            </div>
          )}

          {!playing && m.next && (
            <div className="absolute inset-x-0 top-0 z-[3] flex h-7 items-center justify-center gap-3 bg-arena-0/80 px-3 whitespace-nowrap">
              <span className="kicker text-ink">
                {m.next.periodNo > 1 ? t(locale, "live.periodStartsIn", { p: m.next.periodNo }) : t(locale, "live.startsIn")}
              </span>
              <span className="num text-[20px] leading-none">0:{String(left).padStart(2, "0")}</span>
            </div>
          )}

          {logOpen && playing && (
            <div className="absolute inset-0 z-[4] overflow-y-auto bg-arena-0/90 px-3 pb-3">
              <LogLines log={m.log} shown={revealed} live={!settled} />
            </div>
          )}
        </div>
      </div>

      <div className="flex min-h-12 shrink-0 items-center border-t border-line bg-arena-0/85 px-3 py-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
        {over ? (
          <div className="flex w-full items-center justify-center gap-4">
            {/* Tecrübe yalnız maç oynanırken kazanılır; tekrar izlemede yazmaz. */}
            {(initial.next || initial.firstWatch) && <span className="text-[14px] font-semibold">{t(locale, "friendly.gain", { n: m.xp })}</span>}
            <Link href="/kariyer/kulup" className="press flex min-h-9 items-center rounded-md bg-ink px-6 text-[14px] font-semibold text-arena-0 [text-shadow:none]">
              {t(locale, "friendly.back")}
            </Link>
          </div>
        ) : playing ? (
          <button type="button" onClick={() => setLogOpen((o) => !o)} aria-expanded={logOpen} className="flex min-h-10 w-full items-center gap-2 text-left">
            <span
              className={`min-w-0 flex-1 border-l-2 pl-2 text-[14px] leading-tight font-medium ${
                { left: "border-sig-red", right: "border-sig-green", both: "border-ink" }[touch ?? "both"]
              }`}
            >
              {m.log[revealed - 1]?.replace(/^[▸⚪]\s*/, "") ?? ""}
            </span>
            <Icon name="chevron-down" size={18} className={`shrink-0 text-steel transition-transform ${logOpen ? "" : "rotate-180"}`} />
            <span className="sr-only">{t(locale, "mac.detail")}</span>
          </button>
        ) : (
          <TacticBar value={tactic} disabled={left <= 0} onPick={setTactic} locale={locale} />
        )}
      </div>
    </main>
  );
}
