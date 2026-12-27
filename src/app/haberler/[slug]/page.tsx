import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HomeLink } from "@/app/HomeLink";
import { HABERLER, haberBul, haberTarihi } from "../haberler";

export async function generateMetadata({ params }: PageProps<"/haberler/[slug]">): Promise<Metadata> {
  const h = haberBul((await params).slug);
  if (!h) return {};
  return { title: `${h.title} · Legends of the Piste`, description: h.summary, alternates: { canonical: `/haberler/${h.slug}` } };
}

export default async function HaberPage({ params }: PageProps<"/haberler/[slug]">) {
  const { slug } = await params;
  const h = haberBul(slug);
  if (!h) notFound();
  const others = HABERLER.filter((x) => x.slug !== h.slug).slice(0, 3);
  return (
    <main lang="tr" className="mx-auto w-full max-w-2xl px-5 py-10 text-[16px] leading-relaxed sm:px-6">
      <p className="mb-3 text-[14px]"><Link href="/haberler" className="underline">Haberler</Link></p>
      <article>
        <h1 className="font-display text-[30px] font-bold leading-tight">{h.title}</h1>
        <p className="mt-1 text-[14px] text-steel"><time dateTime={h.date}>{haberTarihi(h.date)}</time></p>
        <p className="mt-5 font-semibold">{h.summary}</p>
        {h.body.map((b, i) => (
          <section key={i} className="mt-5">
            {b.heading && <h2 className="font-display text-[20px] font-bold">{b.heading}</h2>}
            {b.text && <p className="mt-1 text-steel">{b.text}</p>}
            {b.list && (
              <ul className="ml-5 mt-2 list-disc space-y-1.5 text-steel">
                {b.list.map((x) => <li key={x}>{x}</li>)}
              </ul>
            )}
          </section>
        ))}
      </article>
      <nav aria-label="Diğer haberler" className="mt-10 border-t border-line pt-5">
        <h2 className="font-display text-[18px] font-bold">Diğer haberler</h2>
        <ul className="mt-2 space-y-1.5">
          {others.map((x) => <li key={x.slug}><Link href={`/haberler/${x.slug}`} className="underline">{x.title}</Link></li>)}
        </ul>
      </nav>
      <p className="mt-8">
        <Link href="/eskrim" className="underline">Eskrim rehberi</Link> · <HomeLink>Ana sayfaya dön</HomeLink>
      </p>
    </main>
  );
}
