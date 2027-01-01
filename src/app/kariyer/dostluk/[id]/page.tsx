import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArenaPage } from "@/app/ArenaPage";
import { CanliMac } from "@/app/turnuva/[id]/CanliMac";
import { t } from "@/i18n";
import { getLocale } from "@/i18n/server";
import { getFriendlyMatch } from "@/server/friendlyService";

export const dynamic = "force-dynamic";

/** Eski dostluk maçı: skor + açılır döküm. Maçın kendisi tam ekranda oynanır/izlenir (/dostluk/[id]). */
export default async function DostlukMaciPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ izle?: string }> }) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  if ((await searchParams).izle === "1") redirect(`/dostluk/${id}`); // eski bağlantılar
  const m = await getFriendlyMatch(Number(id));
  if (!m) notFound();
  const locale = await getLocale();

  return (
    <ArenaPage bg="/img/bg-kulup.webp" className="flex flex-col gap-3">
      <h1 className="display text-[28px] [@media(max-height:480px)]:sr-only">{t(locale, "friendly.title")}</h1>
      <CanliMac aName={m.aName} bName={m.bName} scoreA={m.scoreA} scoreB={m.scoreB} aWon={m.aWon} log={m.log} youSide={m.youSide} locale={locale} past />
      <Link href={`/dostluk/${id}`} className="btn-ink press flex h-12 items-center justify-center text-[15px]">
        {t(locale, "friendly.watch")}
      </Link>
      <Link href="/kariyer/kulup" className="press flex min-h-11 items-center justify-center rounded-md border border-steel text-[14px] font-semibold">
        {t(locale, "friendly.back")}
      </Link>
    </ArenaPage>
  );
}
