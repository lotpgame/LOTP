import { redirect } from "next/navigation";
import { getLocale } from "@/i18n/server";
import { getFriendlyMatch } from "@/server/friendlyService";
import { DostlukEkrani } from "./DostlukEkrani";

export const dynamic = "force-dynamic";

/** Dostluk maçı, tam ekran: süren maç periyot periyot oynanır; bitmiş maç baştan izlenir. */
export default async function DostlukPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const match = /^\d{1,9}$/.test(id) ? await getFriendlyMatch(Number(id)) : null;
  if (!match) redirect("/kariyer/kulup");
  return <DostlukEkrani key={id} id={Number(id)} initial={match} locale={await getLocale()} />;
}
