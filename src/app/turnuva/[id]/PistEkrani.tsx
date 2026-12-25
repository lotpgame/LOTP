"use client";

/**
 * Turnuvanın PİST bölümü — aynı pist hep ekranda, yalnız üstündekiler değişir (hepsi sunucu saatine göre):
 *  - maç akarken: skor bandı + 2D sahne + alttaki son anlatım satırı (dokununca döküm açılır);
 *  - parça bitince birkaç saniye sonuç ("Kazandın" / "1. periyot bitti");
 *  - sonra hazırlık: sıradaki rakibinle gardda, geri sayım ve taktik seçimi. Maçın yoksa sıradaki tur beklenir.
 * Kimin/hangi parçanın görüneceği `engine/tournament/stage.ts`te. Skor, tuş sahnede değince açılır (sonuç sızmaz).
 */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { submitLiveTacticAction } from "@/app/actions";
import { TACTICS, type Tactic } from "@/engine/combat";
import { stageView } from "@/engine/tournament/stage";
import { t, type Locale } from "@/i18n";
import { Icon, type IconName } from "@/app/ui/Icon";
import { ScoreBug } from "@/app/ui/ScoreBug";
import { periodBand, whiteLampSide } from "@/app/ui/liveBand";
import type { SceneLook, TournamentLiveDTO } from "@/server/careerService";
import { LogLines, lastRevealedScore, scoringSide } from "../canli/matchParts";
import { PistSahnesi } from "../canli/PistSahnesi";

const TACTIC_ICON: Record<Tactic, IconName> = { OFFENSIVE: "attack", BALANCED: "balanced", DEFENSIVE: "defence" };
const NO_LOG: string[] = [];

export interface PistMaci {
  aName: string;
  bName: string;
  scoreA: number;
  scoreB: number;
  log: string[];
  youSide?: "left" | "right"; // başkasının maçıysa yok
  floor: number; // elemede önceki periyotların satır sayısı (anında açık)
}

function fmtLeft(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Sunucuya hizalı "şimdi" (ms); ilk karede sunucunun verdiği an. */
function useServerNow(serverNow: string): number {
  const serverNowMs = new Date(serverNow).getTime();
  const skew = useRef(0);
  useEffect(() => {
    skew.current = serverNowMs - Date.now();
  }, [serverNowMs]);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now() + skew.current);
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, []);
  return now ?? serverNowMs;
}

export function PistEkrani({ tournamentId, live, match, locale }: { tournamentId: number; live: TournamentLiveDTO; match: PistMaci | null; locale: Locale }) {
  const router = useRouter();
  const now = useServerNow(live.serverNow);
  const [landed, setLanded] = useState(0); // sahnede canlandırması tuşa ulaşan satır
  const [logOpen, setLogOpen] = useState(false);

  // Geri sayım bitince bir kez tazele → sunucu sıradaki adımı çözer.
  const nextAtMs = live.nextAt ? new Date(live.nextAt).getTime() : null;
  const refreshedFor = useRef<string | null>(null);
  useEffect(() => {
    if (nextAtMs == null || now < nextAtMs || refreshedFor.current === live.nextAt) return;
    refreshedFor.current = live.nextAt;
    router.refresh();
  }, [now, nextAtMs, live.nextAt, router]);

  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const send = (tactic: Tactic) => {
    setError(null);
    startTransition(async () => {
      const res = await submitLiveTacticAction(tournamentId, tactic);
      if (!res.ok) setError(t(locale, `live.tactic.err.${res.reason}`));
      router.refresh();
    });
  };

  const p = live.podium;
  const view = stageView(
    now,
    p && match ? { playStart: new Date(p.playStartAt).getTime(), animMs: p.animMs, holdMs: p.holdMs, floor: match.floor, lines: match.log.length } : null,
  );
  const you = live.you;
  const next = you?.nextMatch ?? null;

  let looks: { left: SceneLook; right: SceneLook } | null = p?.looks ?? null;
  let alone: "left" | "right" | undefined;
  let bug: { left: string; right: string; l: number; r: number; youSide?: "left" | "right" } | null =
    match && { left: match.aName, right: match.bName, l: match.scoreA, r: match.scoreB, youSide: match.youSide };
  const onStage = view.mode !== "idle" && match != null;
  const revealed = onStage ? Math.max(Math.min(match.floor, match.log.length), Math.min(view.step, landed)) : 0;
  const settled = view.mode === "result" && match != null && revealed >= match.log.length;
  const between = !onStage && next != null && next.periodNo != null && next.periodNo > 1 && match != null; // periyot arası

  // Maçın kapanış satırı skoru kazanan-önce yazar ("5–1 kazandı") → orada satırdan değil maçın skorundan okunur.
  const closing = onStage && !!p?.over && revealed >= match.log.length;
  let touch: "left" | "right" | "both" | undefined;
  if (closing) {
    const prev = lastRevealedScore(match.log.slice(0, -1)) ?? { a: 0, b: 0 };
    touch = match.scoreA > prev.a ? "left" : match.scoreB > prev.b ? "right" : undefined;
  } else if (onStage) touch = scoringSide(match.log, revealed);

  if (onStage && !settled && !closing) {
    const s = lastRevealedScore(match.log.slice(0, revealed));
    bug = { left: match.aName, right: match.bName, l: s?.a ?? 0, r: s?.b ?? 0, youSide: match.youSide };
  } else if (!onStage && next && !between) {
    // Hazırlık: maçta hangi taraftaysan burada da oradasın. Rakip belli değilse pistte tek başına beklersin.
    const left = next.youSide === "left";
    const opp = next.opponentName ?? "—";
    const me = live.youName ?? "";
    const oppLook = next.opponentLook ?? next.youLook;
    bug = { left: left ? me : opp, right: left ? opp : me, l: 0, r: 0, youSide: next.youSide };
    looks = left ? { left: next.youLook, right: oppLook } : { left: oppLook, right: next.youLook };
    alone = next.opponentLook ? undefined : next.youSide;
  }

  // — Pistin ortası —
  const resolving = nextAtMs != null && now >= nextAtMs;
  const countTo = next ? new Date(next.at).getTime() : nextAtMs;
  const count = countTo == null ? null : resolving ? t(locale, "live.resolving") : fmtLeft(countTo - now);
  const windowOpen = !!you?.windowOpen && !resolving;
  const counting = !!next?.isNextStep && !!next.opponentName && windowOpen; // kendi maçına geri sayım
  const periods = match ? match.log.filter((l) => l.startsWith("▸")).length : 0;
  const aWon = match != null && match.scoreA > match.scoreB;
  const verdict = !match || !p
    ? ""
    : !p.over
      ? t(locale, "podium.periodBreak", { n: periods })
      : match.youSide
        ? t(locale, (match.youSide === "left") === aWon ? "pist.won" : "pist.lost")
        : t(locale, "pist.wonBy", { name: aWon ? match.aName : match.bName });

  const waitText = you?.eliminated
    ? t(locale, "live.you.eliminated")
    : you
      ? t(locale, live.nextKind === "RESULTS" ? "live.you.waitBracket" : "live.you.none")
      : t(locale, "pist.watching");

  return (
    <div
      className="absolute inset-0 flex flex-col bg-cover"
      style={{
        backgroundImage: "linear-gradient(rgb(8 10 16 / 0.55), rgb(8 10 16 / 0.35)), url(/img/bg-turnuvalar.webp)",
        backgroundPosition: "50% 100%",
        backgroundSize: "auto 175%",
      }}
    >
      {bug && (
        <ScoreBug
          compact
          left={bug.left}
          right={bug.right}
          scoreL={bug.l}
          scoreR={bug.r}
          youSide={bug.youSide}
          flash={touch}
          white={onStage ? whiteLampSide(match.log, revealed, match.aName, match.bName) : undefined}
          hitFx
          band={onStage || between ? periodBand(locale, match!.log, onStage ? revealed : match!.log.length) : undefined}
        />
      )}

      <div className="relative min-h-0 flex-1 [container-type:size]">
        {looks && (
          <PistSahnesi
            fit
            alone={alone}
            left={looks.left}
            right={looks.right}
            log={onStage ? match.log : NO_LOG}
            step={view.step}
            aName={match?.aName ?? ""}
            bName={match?.bName ?? ""}
            scoreA={match?.scoreA ?? 0}
            scoreB={match?.scoreB ?? 0}
            onLand={setLanded}
          />
        )}

        {settled && (
          <div className="anim-rise absolute inset-x-0 top-2 z-[3] flex justify-center px-3">
            <span role="status" className="display rounded-md bg-arena-0/85 px-4 py-1.5 text-[24px] leading-none">{verdict}</span>
          </div>
        )}

        {!onStage && (
          // Tek ince satır: eskrimcilerin başını ve çapraz duran kılıçları kapatmaz.
          <div className="absolute inset-x-0 top-0 z-[3] flex h-8 items-center justify-center gap-3 bg-arena-0/80 px-3 whitespace-nowrap">
            <span className="kicker text-ink">
              {next
                ? `${next.round} · ${next.periodNo != null && next.periodNo > 1 ? t(locale, counting ? "live.periodStartsIn" : "podium.periodStarts", { p: next.periodNo }) : t(locale, counting ? "live.startsIn" : "podium.matchStarts")}`
                : `${t(locale, "live.next")}${live.stepLabel ? ` · ${live.stepLabel}` : ""}`}
            </span>
            {count && <span className={resolving ? "text-[13px]" : "num text-[22px] leading-none"}>{count}</span>}
            {/* Kendi maçına sayarken yalnız süre yazar: seçili taktik zaten alttaki düğmede görünür. */}
            {next && (error || !counting) && (
              <span className="min-w-0 truncate text-[12px] text-steel" role="status">
                {error ??
                  (!next.isNextStep
                    ? t(locale, "live.you.bye", { round: next.round })
                    : !next.opponentName
                      ? t(locale, "live.you.tbd")
                      : t(locale, "live.tactic.locked"))}
              </span>
            )}
          </div>
        )}

        {logOpen && onStage && (
          <div className="absolute inset-0 z-[4] overflow-y-auto bg-arena-0/90 px-3 pb-3">
            <LogLines log={match.log} shown={revealed} live={!settled} />
          </div>
        )}
      </div>

      {/* Alt şerit: maçta son anlatım satırı, hazırlıkta taktik, beklerken durum */}
      <div className="shrink-0 border-t border-line bg-arena-0/85 px-3 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))]">
        {onStage ? (
          <button type="button" onClick={() => setLogOpen((o) => !o)} aria-expanded={logOpen} className="flex min-h-11 w-full items-center gap-2 text-left">
            <span
              className={`min-w-0 flex-1 border-l-2 pl-2 text-[14px] leading-tight font-medium ${
                { left: "border-sig-red", right: "border-sig-green", both: "border-ink" }[touch ?? "both"]
              }`}
            >
              {match.log[revealed - 1]?.replace(/^[▸⚪]\s*/, "") ?? ""}
            </span>
            <Icon name="chevron-down" size={18} className={`shrink-0 text-steel transition-transform ${logOpen ? "" : "rotate-180"}`} />
            <span className="sr-only">{t(locale, "mac.detail")}</span>
          </button>
        ) : next?.isNextStep && you ? (
          <div className="flex w-full rounded-md border border-line p-0.5" role="group" aria-label={t(locale, "live.tactic.title")}>
            {TACTICS.map((tac) => {
              const active = tac === you.effectiveTactic;
              return (
                <button
                  key={tac}
                  type="button"
                  onClick={() => send(tac)}
                  disabled={!windowOpen || pending}
                  aria-pressed={active}
                  className={`flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-[5px] text-[14px] transition-colors disabled:opacity-50 ${
                    active ? "bg-ink font-semibold text-arena-0 [text-shadow:none]" : "text-steel"
                  }`}
                >
                  <Icon name={TACTIC_ICON[tac]} size={17} />
                  {t(locale, `tactic.${tac}`)}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="flex min-h-11 items-center justify-center text-center text-[14px] leading-tight">
            {next ? t(locale, "live.you.bye", { round: next.round }) : waitText}
          </p>
        )}
      </div>
    </div>
  );
}
