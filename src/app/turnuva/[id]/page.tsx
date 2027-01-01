/**
 * Turnuva ekranı — canlı ve bitmiş turnuva aynı kabukta (TurnuvaKabugu): Pist/Sonuç · Pul · Klasman · Çatal.
 * Sunucu her istekte turnuvayı "şimdi"ye getirir; pistteki maçın skoru oynama bitene kadar hiçbir bölümde görünmez.
 */
import { notFound } from "next/navigation";
import { leaveTournamentAction } from "@/app/actions";
import { t, type Locale } from "@/i18n";
import { getLocale } from "@/i18n/server";
import { getTournament, type TournamentResultDTO } from "@/server/careerService";
import { Bracket } from "./Bracket";
import { LiveAutoRefresh } from "./LiveAutoRefresh";
import { PistEkrani, type PistMaci } from "./PistEkrani";
import { PulKagidi } from "./PulKagidi";
import { TurnuvaKabugu } from "./TurnuvaKabugu";
import { Icon } from "@/app/ui/Icon";
import { Avatar } from "@/app/kariyer/Avatar";
import { avatarSrc } from "@/app/kariyer/avatarImage";
import { DenarMark } from "@/app/kariyer/DenarMark";
import { HeadlineCard, whatsAppHref } from "@/app/ui/HeadlineCard";
import { buildHeadline, lastBoutFrom } from "@/app/ui/headlineText";

type MatchDTO = TournamentResultDTO["matches"][number];
type RevealedMatch = MatchDTO & { isPending: false; aName: string; bName: string; scoreA: number; scoreB: number; log: string[] };

function positionLabel(locale: Locale, pos: number): string {
  switch (pos) {
    case 1:
      return t(locale, "pos.champion");
    case 2:
      return t(locale, "pos.finalist");
    case 3:
      return t(locale, "pos.semi");
    case 5:
      return t(locale, "pos.quarter");
    case 9:
      return t(locale, "round.last", { n: 16 });
    case 17:
      return t(locale, "round.last", { n: 32 });
    case 33:
      return t(locale, "round.last", { n: 64 });
    default:
      return t(locale, "pos.nth", { n: pos });
  }
}

/** Elemede yalnız SON periyot akar: ondan önceki satırların sayısı (tek periyotsa 0). */
function floorFor(m: MatchDTO): number {
  if (m.phase !== "DE" || !m.log) return 0;
  const headers = m.log.flatMap((l, i) => (l.startsWith("▸") ? [i] : []));
  return headers.length >= 2 ? headers[headers.length - 1] : 0;
}

export default async function TurnuvaPage({ params }: PageProps<"/turnuva/[id]">) {
  const { id } = await params;
  const tour = /^\d{1,9}$/.test(id) ? await getTournament(Number(id)) : null;
  if (!tour) notFound();
  const locale = await getLocale();
  const live = tour.isFullyRevealed ? null : tour.live;

  // Eleme turları göründükleri sırada (bekleyen maçlar da tur taşır → çatalın tamamı görünür).
  const deRounds = [...new Set(tour.matches.filter((m) => m.phase === "DE").map((m) => m.round))];
  const podium = live?.podium ?? null;
  const stageMatch = podium ? tour.matches[podium.matchIndex] : null;
  const playing =
    podium != null && new Date(live!.serverNow).getTime() < new Date(podium.playStartAt).getTime() + podium.animMs + podium.holdMs;
  const isMine = (m: MatchDTO) => m.aIsHuman || m.bIsHuman;
  const pist: PistMaci | null =
    stageMatch?.log && stageMatch.aName && stageMatch.bName
      ? {
          aName: stageMatch.aName,
          bName: stageMatch.bName,
          scoreA: stageMatch.scoreA ?? 0,
          scoreB: stageMatch.scoreB ?? 0,
          log: stageMatch.log,
          clock: stageMatch.clock,
          aWon: stageMatch.aWon,
          youSide: stageMatch.aIsHuman ? "left" : stageMatch.bIsHuman ? "right" : undefined,
          floor: floorFor(stageMatch),
        }
      : null;

  const mine = tour.matches.filter(isMine);
  const played = mine.filter((m): m is RevealedMatch => !m.isPending && !(playing && m === stageMatch));
  const nextMine = playing ? stageMatch : (mine.find((m) => m.isPending) ?? null);

  const myMatches = (phase: "POOL" | "DE") => {
    const list = mine.filter((m) => m.phase === phase);
    if (list.length === 0) return null;
    return (
      <section className="panel p-3">
        <h2 className="kicker">{t(locale, phase === "POOL" ? "canli.poolMatches" : "canli.deMatches")}</h2>
        <ul className="mt-1">
          {list.map((m, i) => (
            <li key={i} className="border-t border-line first:border-t-0">
              <MatchRow m={m} open={played.some((x) => x === m)} now={m === nextMine} locale={locale} />
            </li>
          ))}
        </ul>
      </section>
    );
  };

  // ——— Pul ———
  const myPool = tour.poolSheets.find((s) => s.players.some((p) => p.isHuman));
  const pul =
    tour.poolSheets.length > 0 ? (
      <div className="flex flex-col gap-3">
        {myPool && (
          <div className="grid gap-3 sm:grid-cols-[1.1fr_1fr]">
            <section className="panel p-3">
              <h2 className="kicker">{t(locale, "round.pool", { n: myPool.poolNumber })}</h2>
              <ol className="mt-1">
                {[...myPool.players]
                  .sort((a, b) => a.place - b.place)
                  .map((p) => (
                    <li key={p.name} className={`flex min-h-10 items-center gap-2 border-t border-line text-[14px] first:border-t-0 ${p.isHuman ? "font-semibold text-me" : ""}`}>
                      <span className="num w-5 shrink-0">{p.place}</span>
                      <span className="min-w-0 flex-1 truncate">{p.name}</span>
                      <span className="num shrink-0">{p.v}</span>
                      <span className="num w-9 shrink-0 text-right text-steel">
                        {p.ind > 0 ? "+" : ""}
                        {p.ind}
                      </span>
                    </li>
                  ))}
              </ol>
            </section>
            {myMatches("POOL")}
          </div>
        )}
        <div>
          <h2 className="kicker">{t(locale, "canli.poolSheets")}</h2>
          <p className="mt-1 mb-2 text-[12px] text-steel">{t(locale, "idp.poolSheetsNote")}</p>
          <div className="space-y-3">
            {[...tour.poolSheets].sort((a, b) => Number(b === myPool) - Number(a === myPool)).map((sheet) => (
              <PulKagidi key={sheet.poolNumber} sheet={sheet} locale={locale} />
            ))}
          </div>
        </div>
      </div>
    ) : null;

  // ——— Klasman: pul sonrası sıralama; turnuva bitince solda turnuva sıralaması ———
  const firstDeRound = mine.find((m) => m.phase === "DE")?.round;
  const hadBye = firstDeRound != null && firstDeRound !== deRounds[0];
  const klasman =
    tour.seeding.length > 0 || tour.standings.length > 0 ? (
      <div className="flex flex-col gap-3">
        {tour.yourSeedRank != null && tour.seeding.length > 0 && (
          <div className="panel p-3 text-[14px]">
            {t(locale, "idp.seedFrom", { n: tour.yourSeedRank })}
            {hadBye && (
              <span className="mt-1 flex items-start gap-1.5 text-[13px] text-prio">
                <Icon name="flag" size={15} className="mt-px shrink-0" />
                {t(locale, "idp.byeInfo", { round: deRounds[0], first: firstDeRound })}
              </span>
            )}
          </div>
        )}
        <div className={`grid gap-3 ${tour.standings.length > 0 && tour.seeding.length > 0 ? "sm:grid-cols-2" : ""}`}>
          {tour.standings.length > 0 && <FinalStandings standings={tour.standings} locale={locale} />}
          {tour.seeding.length > 0 && <Seeding seeding={tour.seeding} locale={locale} />}
        </div>
      </div>
    ) : null;

  // ——— Çatal ———
  const catal =
    deRounds.length > 0 && tour.showBracket ? (
      <div className="flex flex-col gap-3">
        <Bracket matches={tour.matches} deRounds={deRounds} locale={locale} currentLive={stageMatch} podiumPlaying={playing} />
        {myMatches("DE")}
      </div>
    ) : null;

  return (
    <>
      {!tour.isFullyRevealed && <LiveAutoRefresh everyMs={live ? 4_000 : 15_000} />}
      <TurnuvaKabugu
        tournamentId={tour.tournamentId}
        title={tour.name}
        stage={tour.isFullyRevealed ? { index: 4, label: null } : (live?.stage ?? { index: 1, label: null })}
        live={live != null}
        // Kendi maçın başlayınca / turnuva bitince piste (sonuca) dön; başkasının maçında oyuncu rahat gezsin.
        focusKey={tour.isFullyRevealed ? "son" : podium && stageMatch && isMine(stageMatch) ? podium.playStartAt : "izle"}
        panels={{
          pist: live ? (
            <PistEkrani tournamentId={tour.tournamentId} live={live} match={pist} locale={locale} />
          ) : (
            <Sonuc tour={tour} locale={locale} />
          ),
          pul,
          klasman,
          catal,
        }}
        locale={locale}
      />
    </>
  );
}

/** Kendi maçın: oynanan → skor + dokununca tuş tuş döküm; sıradaki/pistteki → yanan lamba; gelecek → soluk. */
function MatchRow({ m, open, now, locale }: { m: MatchDTO; open: boolean; now: boolean; locale: Locale }) {
  const left = m.aIsHuman;
  const opp = (left ? m.bName : m.aName) ?? "—";
  const label = (
    <span className="flex min-w-0 flex-1 items-center gap-2">
      {open ? (
        <Icon name={(m.scoreA! > m.scoreB!) === left ? "check" : "close"} size={15} className="shrink-0 text-steel" />
      ) : (
        <span className="flex w-[15px] shrink-0 justify-center">{now && <span className="lamp lamp-red anim-live h-2 w-2" aria-hidden="true" />}</span>
      )}
      <span className={`truncate ${now ? "font-semibold" : open ? "" : "text-steel"}`}>{opp}</span>
      {m.phase === "DE" && <span className="shrink-0 text-[12px] text-steel">{m.round}</span>}
    </span>
  );
  if (!open)
    return (
      <div className="flex min-h-10 items-center gap-2 text-[14px]">
        {label}
        {now && <span className="shrink-0 text-[12px] text-steel">{t(locale, "canli.nextUp")}</span>}
      </div>
    );
  return (
    <details className="group">
      <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 text-[14px] [&::-webkit-details-marker]:hidden">
        {label}
        {/* Skor senden başlar: "5–1" = sen 5 */}
        <span className="num shrink-0 text-[15px]">
          {left ? m.scoreA : m.scoreB}
          <span className="mx-1 text-steel">–</span>
          {left ? m.scoreB : m.scoreA}
        </span>
        <Icon name="chevron-down" size={15} className="shrink-0 text-steel transition-transform group-open:rotate-180" />
      </summary>
      <ul className="space-y-0.5 pb-2 pl-6 text-[13px] text-steel">
        {m.log!.map((line, i) => (
          <li key={i} className={line.startsWith("⚪") ? "font-medium text-ink" : ""}>{line}</li>
        ))}
      </ul>
    </details>
  );
}

/** Sonuç: solda manşet, sağda kazandıkların + kariyere dönüş — tek ekrana sığar. */
async function Sonuc({ tour, locale }: { tour: TournamentResultDTO; locale: Locale }) {
  const me = tour.standings.find((s) => s.isHuman);
  const myPool = tour.pools.flatMap((p) => p.players).find((p) => p.isHuman);
  const mine = tour.matches.filter((m): m is RevealedMatch => !m.isPending && (m.aIsHuman || m.bIsHuman));
  const headline = me
    ? buildHeadline(locale, {
        name: me.name,
        tournament: tour.name,
        position: tour.yourPosition ?? 0,
        fieldSize: tour.standings.length,
        pool: myPool ? { wins: myPool.wins, losses: myPool.losses, indicator: myPool.indicator } : null,
        lastBout: lastBoutFrom(mine),
      })
    : null;
  const r = tour.rewards;
  const cells = r && [
    r.points != null && { k: "canli.earned", v: `+${r.points}` },
    { k: "canli.xp", v: `+${r.xp}` },
    { k: "ledger.prize", v: String(r.prize), denar: true },
    r.rank != null && { k: "canli.rankPlace", v: `#${r.rank}` },
  ].filter((c) => c !== false);

  return (
    <div
      className="absolute inset-0 overflow-y-auto bg-cover"
      style={{ backgroundImage: "linear-gradient(rgb(8 10 16 / 0.7), rgb(8 10 16 / 0.7)), url(/img/bg-turnuvalar.webp)", backgroundPosition: "50% 100%", backgroundSize: "auto 175%" }}
    >
      <div className="mx-auto grid min-h-full max-w-4xl content-center gap-4 p-4 sm:grid-cols-[1.2fr_1fr] sm:items-center">
        <div>
          {!tour.isFullyRevealed ? (
            <p className="panel p-4 text-[14px]">{t(locale, "idp.live.nextSoon")}</p>
          ) : headline ? (
            <HeadlineCard h={headline} kicker={t(locale, "idp.result")} shareHref={await whatsAppHref(locale, headline)} locale={locale}>
              {!headline.champion && tour.championName && (
                <p className="mt-1 text-[14px] text-steel">{t(locale, "canli.champion", { name: tour.championName })}</p>
              )}
            </HeadlineCard>
          ) : (
            <div className="border-t-2 border-ink pt-3">
              <div className="kicker">{tour.dateLabel}</div>
              <h2 className="display mt-1.5 text-[26px] leading-[1.02]">{t(locale, "canli.champion", { name: tour.championName ?? "—" })}</h2>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          {cells ? (
            <dl className="grid grid-cols-2 gap-2">
              {cells.map((c, i) => (
                <div key={c.k} className="panel px-3 py-2 text-center">
                  <dt className="text-[12px] text-steel">{t(locale, c.k)}</dt>
                  <dd className="num anim-rise mt-0.5 flex items-center justify-center gap-1 text-[20px]" style={{ animationDelay: `${i * 90}ms` }}>
                    {"denar" in c && <DenarMark size={16} />}
                    {c.v}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            tour.standings.length > 0 && (
              <ol className="panel divide-y divide-line overflow-hidden">
                {tour.standings.slice(0, 4).map((s, i) => (
                  <li key={i} className="flex min-h-10 items-center justify-between gap-2 px-3 text-[14px]">
                    <span className="truncate">{s.name}</span>
                    <span className="shrink-0 text-steel">{positionLabel(locale, s.position)}</span>
                  </li>
                ))}
              </ol>
            )
          )}
          <form action={leaveTournamentAction}>
            <input type="hidden" name="tournamentId" value={tour.tournamentId} />
            <button className="btn-ink press h-12 w-full text-[16px] [text-shadow:none]">{t(locale, "idp.backHome")}</button>
          </form>
        </div>
      </div>
    </div>
  );
}

/** Pul sonrası turnuva klasmanı (seed sırası): galibiyet-mağlubiyet · averaj. */
function Seeding({ seeding, locale }: { seeding: TournamentResultDTO["seeding"]; locale: Locale }) {
  return (
    <section>
      <h2 className="kicker">{t(locale, "idp.seedingTitle")}</h2>
      <ol className="mt-2 panel divide-y divide-line overflow-hidden">
        {seeding.map((p) => (
          <li key={p.position} className={`relative flex items-center gap-3 px-3 py-1.5 text-[14px] ${p.isHuman ? "bg-arena-2 font-semibold" : ""}`}>
            {p.isHuman && <span className="absolute inset-y-0 left-0 w-[3px] bg-me" aria-hidden="true" />}
            <span className="num w-6 shrink-0 text-steel">{p.position}.</span>
            <Avatar name={p.name} src={avatarSrc(p.avatar, p.age)} size={26} />
            <span className={`min-w-0 flex-1 truncate ${p.isHuman ? "text-me" : ""}`}>{p.name}</span>
            <span className="num shrink-0 text-[13px] text-steel">
              {p.wins}-{p.losses} · {p.indicator >= 0 ? "+" : ""}
              {p.indicator}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function FinalStandings({ standings, locale }: { standings: TournamentResultDTO["standings"]; locale: Locale }) {
  return (
    <section>
      <h2 className="kicker">{t(locale, "idp.standings")}</h2>
      <ol className="mt-2 panel overflow-hidden divide-y divide-line">
        {standings.map((s, i) => (
          <li
            key={i}
            className={`relative flex items-center justify-between px-3 py-2 text-[14px] ${
              s.isHuman ? "bg-arena-2 font-semibold" : ""
            }`}
          >
            {(s.isHuman || s.position === 1) && (
              <span className={`absolute inset-y-0 left-0 w-[3px] ${s.isHuman ? "bg-me" : "bg-prio"}`} aria-hidden="true" />
            )}
            <span className="flex min-w-0 items-center gap-2.5">
              <Avatar name={s.name} src={avatarSrc(s.avatar, s.age)} size={26} />
              <span className={`truncate ${s.isHuman ? "text-me" : ""}`}>{s.name}</span>
            </span>
            <span className="shrink-0 text-steel">{positionLabel(locale, s.position)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
