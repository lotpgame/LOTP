/**
 * Bugünkü turnuva kartı (Bugün + Turnuvalar): duruma göre TEK düğme — sahadaysan "Turnuvaya Gir", değilsen "İzle",
 * bittiyse "Sonucu Gör". Kariyer günü hâlâ bugündeyse giriş aksiyonla yapılır (saha henüz kurulmadıysa kurulur).
 */
import Link from "next/link";
import { attendTournamentAction } from "@/app/actions";
import { t, type Locale } from "@/i18n";
import { Icon } from "@/app/ui/Icon";
import type { CareerHeaderDTO, TodayTournamentDTO } from "@/server/careerService";

export function TodayTournamentCard({
  header,
  tour,
  locale,
  liveOnly = false,
}: {
  header: CareerHeaderDTO | null;
  tour: TodayTournamentDTO | null;
  locale: Locale;
  liveOnly?: boolean;
}) {
  const canAttend = !!header?.canAttend;
  const live = tour ? tour.live : canAttend;
  if (!live && (liveOnly || !tour)) return null;
  const enters = tour ? tour.youIn : canAttend; // saha kurulmadıysa ilk giren sahaya alınır
  const label = t(locale, !live ? "mac.result" : enters ? "tour.enter" : "tour.watch");
  const inner = (
    <>
      {label}
      <Icon name="chevron-right" size={18} />
    </>
  );
  const button = "btn-ink press h-11 shrink-0 text-[15px] [text-shadow:none]";
  return (
    <section className="panel flex items-center gap-3 border-ink p-4">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          {live && <span className="lamp lamp-red anim-live h-2.5 w-2.5" aria-hidden="true" />}
          <span className="kicker text-ink">{t(locale, live ? "tour.live" : "time.today")}</span>
        </div>
        <div className="mt-1 font-display text-[20px] font-bold leading-tight">{tour?.name ?? header?.today.label}</div>
        <p className="mt-0.5 text-[13px] text-steel">{t(locale, !live ? "tour.overDesc" : enters ? "tour.liveDesc" : "tour.watchDesc")}</p>
      </div>
      {tour ? (
        <Link href={`/turnuva/${tour.id}`} className={button}>
          {inner}
        </Link>
      ) : (
        <form action={attendTournamentAction} className="shrink-0">
          <button className={button}>{inner}</button>
        </form>
      )}
    </section>
  );
}
