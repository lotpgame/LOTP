import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { ArenaPage } from "@/app/ArenaPage";
import { t, type Locale } from "@/i18n";
import { getLocale } from "@/i18n/server";
import { getCareerHistory, type CareerDiaryRow } from "@/server/careerService";
import { DenarMark } from "../DenarMark";
import { Icon } from "@/app/ui/Icon";
import { ACH_ICON } from "@/app/ui/achievementBadge";
import { buildShowcase, buildTimeline, nextGoal, type Badge, type BadgeKey } from "@/app/ui/showcase";
import { Stat } from "../parts";
import { Avatar } from "../Avatar";
import { avatarSrc } from "../avatarImage";
import { CollapsibleSection } from "../CollapsibleSection";
import { TournamentsFilter } from "./TournamentsFilter";

export const dynamic = "force-dynamic";

// Kupa vitrini (docs/GORSEL_ETKILESIM.md §7): rozet → kullanıcının özel gold görseli (public/img/career).
// Kazanılmışsa tam renkli; henüz değilse soluk/gri; üst kademe kilitliyse kilit rozeti.
const BADGE: Record<BadgeKey, string> = {
  champion: "sampiyonluk",
  gold: "altin-madalya",
  silver: "gumus-madalya",
  bronze: "bronz-madalya",
  national: "milli-takim",
  rankingOne: "klasman-birinciligi",
  european: "avrupa-sampiyonasi",
  worldCup: "dunya-kupasi",
  olympics: "olimpiyat",
};
const careerImg = (name: string) => `/img/career/${name}.webp`;

const DATE_LOCALE: Partial<Record<Locale, string>> = { en: "en-GB", de: "de-DE" };

/** Tam tarih (gün · ay · yıl, GMT) dünya gününden; eski kayıtta tarih yoksa çeyrek (Q). */
function fmtDate(locale: Locale, d: { dateMs: number | null; quarter: number }, month: "short" | "long"): string {
  if (d.dateMs == null) return `Q${d.quarter}`;
  return new Date(d.dateMs).toLocaleDateString(DATE_LOCALE[locale] ?? "tr-TR", { timeZone: "UTC", day: "numeric", month, year: "numeric" });
}

function badgeLabel(locale: Locale, key: BadgeKey): string {
  if (key === "european") return t(locale, "tournament.EUROPEAN");
  if (key === "worldCup") return t(locale, "tournament.WORLD_CUP");
  return t(locale, `gecmis.badge.${key}`);
}

/** Günlük tarihi: gün.ay.yıl (GMT), ör. "22.11.2026". */
function diaryDate(locale: Locale, ms: number): string {
  return new Date(ms).toLocaleDateString(DATE_LOCALE[locale] ?? "tr-TR", { timeZone: "UTC", day: "2-digit", month: "2-digit", year: "numeric" });
}

/** Bir günlük satırının metni — kaynak tipine göre (antrenman / olay / para / turnuva). */
function diaryLine(locale: Locale, row: CareerDiaryRow): ReactNode {
  switch (row.kind) {
    case "start":
      return <span className="font-medium text-sig-red">{t(locale, "diary.firstStep", { club: row.club })}</span>;
    case "train": {
      if (row.session === "REST") return <span className="text-steel">{t(locale, "training.REST")}</span>;
      if (row.session === "INJURED") return <span className="text-sig-red">{t(locale, "diary.injured")}</span>;
      if (row.session === "NONE") return <span className="text-steel">{t(locale, "diary.noTraining")}</span>;
      // Gün-gün: o günün seansı (Teknik/Fizik/…) + kazanımlar, "+0.07 Zamanlama" biçiminde (visibleGains).
      const sessionLabel = row.session ? t(locale, `training.${row.session}`) : "";
      // Eski kayıtlarda session olmayabilir → sadece gains; yenilerde ikisi birlikte.
      const gains = row.gains ?? [];
      return (
        <span className="inline-flex flex-wrap items-center gap-x-1.5">
          <span className="font-medium">{t(locale, "diary.train")}</span>
          {sessionLabel ? <span className="text-steel">— {sessionLabel}</span> : null}
          {gains.map((g) => (
            <span key={g.key} className="num text-sig-green">
              +{g.delta.toFixed(2)} <span className="text-ink/80">{t(locale, `skill.${g.key}`)}</span>
            </span>
          ))}
          {row.gains?.length === 0 ? <span className="text-steel">· {t(locale, "diary.noGain")}</span> : null}
        </span>
      );
    }
    case "event":
      return (
        <span className="inline-flex flex-wrap items-center gap-x-1.5">
          {t(locale, `event.${row.key}`)}
          {row.denar != null && row.denar > 0 ? (
            <span className="num inline-flex items-center gap-0.5 text-sig-green">
              +{row.denar} <DenarMark size={11} />
            </span>
          ) : null}
        </span>
      );
    case "tournament":
      return (
        <span>
          {row.level} <span className="num text-steel">— {row.position}.</span>
        </span>
      );
  }
}

function BadgeTile({ b, locale }: { b: Badge; locale: Locale }) {
  const earned = !b.locked && b.count > 0;
  return (
    <li className={`panel flex flex-col items-center px-2 py-3 text-center ${b.locked ? "opacity-60" : ""}`}>
      <span className="relative flex h-14 w-14 items-center justify-center">
        <img src={careerImg(BADGE[b.key])} alt="" aria-hidden="true" className={`h-full w-full object-contain ${earned ? "" : "opacity-35 grayscale"}`} />
        {b.locked && (
          <span className="absolute inset-0 flex items-center justify-center text-steel">
            <Icon name="lock" size={18} />
          </span>
        )}
      </span>
      <span className="mt-2 text-[13px] font-medium leading-tight">{badgeLabel(locale, b.key)}</span>
      {b.locked ? (
        <span className="mt-1 text-[13px] text-steel">{t(locale, "gecmis.locked")}</span>
      ) : earned && b.last ? (
        <>
          <span className="num mt-0.5 text-[18px] leading-tight">×{b.count}</span>
          <span className="text-[13px] leading-tight text-steel">{t(locale, "gecmis.last", { date: fmtDate(locale, b.last, "short") })}</span>
        </>
      ) : (
        <span className="mt-1 text-[13px] text-steel">{t(locale, "gecmis.notYet")}</span>
      )}
    </li>
  );
}

export default async function GecmisPage() {
  const h = await getCareerHistory();
  if (!h) redirect("/");
  const locale = await getLocale();

  // Vitrin dereceleri turnuva sonuçlarından, milli takım / klasman 1.liği başarılardan (yalnız okunur).
  const results = h.tournaments.map((tr) => ({ position: tr.position, level: tr.levelCode, dateMs: tr.dateMs, quarter: tr.quarter, order: tr.order }));
  const badges = buildShowcase(h.achievements, results);
  const timeline = buildTimeline(h.achievements);
  const goal = nextGoal(h.achievements, badges);

  return (
    <ArenaPage bg="/img/bg-gecmis.webp">
      <h1 className="display text-[28px]">{t(locale, "gecmis.title")}</h1>

      {/* Kupa vitrini — koleksiyon: her rozet kaç kez + son kazanım; üst kademe hedefleri kilitli */}
      <CollapsibleSection title={t(locale, "gecmis.showcase")} defaultOpen>
        <p className="text-[14px] text-steel">{t(locale, "gecmis.showcaseNote")}</p>
        <ul className="mt-3 grid grid-cols-3 gap-2">
          {badges.map((b) => (
            <BadgeTile key={b.key} b={b} locale={locale} />
          ))}
        </ul>
      </CollapsibleSection>

      {/* İstatistikler */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat img={careerImg("turnuva")} label={t(locale, "gecmis.tournaments")} value={String(h.stats.totalTournaments)} />
        <Stat img={careerImg("kupa")} label={t(locale, "gecmis.championships")} value={String(h.stats.championships)} />
        <Stat img={careerImg("madalya")} label={t(locale, "gecmis.medals")} value={String(h.stats.medals)} />
        <Stat img={careerImg("final")} label={t(locale, "gecmis.finals")} value={String(h.stats.finals)} />
        <Stat img={careerImg("mac")} label={t(locale, "gecmis.matches")} value={String(h.stats.matchesPlayed)} />
        <Stat icon="check" label={t(locale, "gecmis.wins")} value={String(h.stats.matchWins)} />
        <Stat
          img={careerImg("en-iyi-ranking")}
          label={t(locale, "gecmis.bestRank")}
          value={h.stats.careerBestRank != null ? `#${h.stats.careerBestRank}` : "—"}
        />
      </section>

      {/* Kariyer zaman çizgisi — eskiden yeniye; dönüm noktaları vurgulu; sonda "sırada" hedefi */}
      <CollapsibleSection title={t(locale, "gecmis.timeline")}>
        {timeline.length === 0 && <p className="text-[14px] text-steel">{t(locale, "gecmis.noAchievements")}</p>}
        <ol className="ml-4 border-l-2 border-line pl-6">
          {timeline.map((n, i) => (
            <li key={i} className="relative pb-5">
              <span
                className={`absolute top-0 -left-[41px] flex h-8 w-8 items-center justify-center rounded-full border ${
                  n.milestone ? "border-prio bg-arena-0 text-prio" : "border-line bg-arena-1 text-ink"
                }`}
              >
                <Icon name={ACH_ICON[n.type] ?? "rating"} size={16} />
              </span>
              <div className="text-[13px] text-steel">{fmtDate(locale, n, "long")}</div>
              <div className="text-[15px] leading-snug">
                <span className="font-medium">{t(locale, `ach.${n.type}`)}</span>
                {n.detail ? <span className="text-steel"> — {n.detail}</span> : null}
              </div>
              {n.milestone && (
                <span className="kicker mt-1 inline-block rounded-md border border-prio px-1.5 text-prio">{t(locale, "gecmis.milestone")}</span>
              )}
            </li>
          ))}
          <li className="relative">
            <span className="absolute top-0 -left-[41px] flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-line bg-arena-0 text-steel">
              <Icon name="lock" size={16} />
            </span>
            <div className="kicker">{t(locale, "gecmis.next")}</div>
            <div className="text-[15px] text-steel">{t(locale, `gecmis.goal.${goal}`)}</div>
          </li>
        </ol>
      </CollapsibleSection>

      {/* Oynanan turnuvalar — maçları yeniden izlemek için tıkla */}
      <CollapsibleSection title={t(locale, "gecmis.myTournaments")} defaultOpen>
        {h.tournaments.length === 0 ? (
          <p className="text-[14px] text-steel">{t(locale, "gecmis.noTournaments")}</p>
        ) : (
          <>
            <p className="text-[14px] text-steel">{t(locale, "gecmis.tapHint")}</p>
            <TournamentsFilter tournaments={h.tournaments} locale={locale} />
          </>
        )}
      </CollapsibleSection>

      {/* Rakiplikler */}
      <CollapsibleSection title={t(locale, "gecmis.rivals")}>
        {h.rivals.length === 0 ? (
          <p className="text-[14px] text-steel">{t(locale, "gecmis.noRivals")}</p>
        ) : (
          <ol className="panel divide-y divide-line overflow-hidden">
            {h.rivals.map((r, i) => (
              <li key={i} className="flex min-h-12 items-center justify-between gap-3 px-3 py-2 text-[15px]">
                <span className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={r.name} src={avatarSrc(r.avatar, r.age)} size={28} />
                  <span className="truncate">{r.name}</span>
                </span>
                <span className="num shrink-0 text-[14px] text-steel">
                  {t(locale, "gecmis.record", { m: r.matches, w: r.wins, l: r.losses })}
                </span>
              </li>
            ))}
          </ol>
        )}
      </CollapsibleSection>

      {/* Kariyer Günlüğü — tarihli tek akış (antrenman + olay + para + turnuva). En altta, kapalı başlar. */}
      <CollapsibleSection title={t(locale, "diary.title")}>
        {h.diary.length === 0 ? (
          <p className="text-[14px] text-steel">{t(locale, "diary.empty")}</p>
        ) : (
          <ol className="panel divide-y divide-line overflow-hidden">
            {h.diary.map((row, i) => (
              <li key={i} className="flex items-start gap-3 px-3 py-2 text-[14px]">
                <span className="num w-[76px] shrink-0 pt-px text-[12px] tabular-nums text-steel">{diaryDate(locale, row.dateMs)}</span>
                <span className="min-w-0">{diaryLine(locale, row)}</span>
              </li>
            ))}
          </ol>
        )}
      </CollapsibleSection>
    </ArenaPage>
  );
}
