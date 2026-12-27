import type { Metadata } from "next";
import Link from "next/link";
import { HomeLink } from "@/app/HomeLink";
import { HABERLER, haberTarihi } from "./haberler";

export const metadata: Metadata = {
  title: "Haberler · Legends of the Piste",
  description: "Legends of the Piste’ten haberler: yeni özellikler, şampiyona takvimi, etkinlikler ve oyundaki değişiklikler.",
  alternates: { canonical: "/haberler" },
};

export default function HaberlerPage() {
  return (
    <main lang="tr" className="mx-auto w-full max-w-2xl px-5 py-10 text-[16px] leading-relaxed sm:px-6">
      <h1 className="font-display text-[30px] font-bold leading-tight">Haberler</h1>
      <p className="mt-1 text-[14px] text-steel">Oyunda neler değişti, sırada ne var?</p>
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {HABERLER.map((h) => (
          <li key={h.slug} className="py-5">
            <p className="text-[13px] text-steel"><time dateTime={h.date}>{haberTarihi(h.date)}</time></p>
            <h2 className="font-display text-[21px] font-bold leading-snug">
              <Link href={`/haberler/${h.slug}`} className="underline-offset-2 hover:underline">{h.title}</Link>
            </h2>
            <p className="mt-1 text-steel">{h.summary}</p>
          </li>
        ))}
      </ul>
      <p className="mt-8">
        <Link href="/eskrim" className="underline">Eskrim rehberi</Link> · <HomeLink>Ana sayfaya dön</HomeLink>
      </p>
    </main>
  );
}
