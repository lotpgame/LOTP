import Link from "next/link";
import { notFound } from "next/navigation";
import { ArenaPage } from "@/app/ArenaPage";
import { CanliMac } from "@/app/turnuva/[id]/CanliMac";
import { t } from "@/i18n";
import { getLocale } from "@/i18n/server";
import { getFriendlyMatch } from "@/server/friendlyService";

export const dynamic = "force-dynamic";

/** Dostluk maçı ekranı. `?izle=1` → maç satır satır akar (ilk izleme); yoksa skor + açılır döküm. */
export default async function DostlukMaciPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ izle?: string }>;
}) {
  const { id } = await params;
  const m = /^\d{1,9}$/.test(id) ? await getFriendlyMatch(Number(id)) : null;
  if (!m) notFound();
  const locale = await getLocale();
  const live = (await searchParams).izle === "1";
  const gain = <p className="panel p-3 text-center text-[14px] font-semibold">{t(locale, "friendly.gain", { n: m.xp })}</p>;

  return (
    <ArenaPage bg="/img/bg-kulup.webp" className="flex flex-col gap-3">
      <h1 className="display text-[28px] [@media(max-height:480px)]:sr-only">{t(locale, "friendly.title")}</h1>
      <CanliMac
        aName={m.aName}
        bName={m.bName}
        scoreA={m.scoreA}
        scoreB={m.scoreB}
        log={m.log}
        youSide={m.youSide}
        locale={locale}
        scene={m.looks}
        past={!live}
        autoPlay={live}
        instantThrough={1}
        afterDone={gain}
      />
      {!live && (
        <Link href={`/kariyer/dostluk/${id}?izle=1`} className="press flex min-h-11 items-center justify-center rounded-md border border-line text-[14px] font-semibold">
          {t(locale, "friendly.watch")}
        </Link>
      )}
      <Link href="/kariyer/kulup" className="btn-ink press flex h-12 items-center justify-center text-[15px]">
        {t(locale, "friendly.back")}
      </Link>
    </ArenaPage>
  );
}
