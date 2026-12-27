import Link from "next/link";
import type { ReactNode } from "react";
import { HomeLink } from "@/app/HomeLink";

/** Rehberin bölümleri — rehber ana sayfası, sayfa altı bağlantılar ve site haritası bu listeyi kullanır. */
export const REHBER = [
  { href: "/eskrim/flore", title: "Flöre", text: "Gövde hedefi, beyaz lamba ve öncelik kuralı." },
  { href: "/eskrim/epe", title: "Epe", text: "Bütün vücut hedef, çift tuş var, öncelik kuralı yok." },
  { href: "/eskrim/kilic", title: "Kılıç", text: "Kesme ve saplama, belden yukarısı, en hızlı silah." },
  { href: "/eskrim/paratlar", title: "Paratlar", text: "4, 6, 7, 8 ve kılıçta 5: hangisi nereyi korur?" },
  { href: "/eskrim/hakem-kararlari", title: "Hakem kararları", text: "İki lamba yanınca sayı kimin? Örneklerle." },
  { href: "/eskrim/cocuklar", title: "Çocuklar için eskrim", text: "Veliler için: ilk ders, malzeme, ilk yarışma." },
  { href: "/eskrim/sozluk", title: "Eskrim sözlüğü", text: "Salonda duyacağın kelimeler, kısa açıklamalarla." },
] as const;

export function Rehber({ title, sub, path, children }: { title: string; sub: string; path: string; children: ReactNode }) {
  return (
    <main lang="tr" className="mx-auto w-full max-w-2xl px-5 py-10 text-[16px] leading-relaxed sm:px-6">
      {path !== "/eskrim" && (
        <p className="mb-3 text-[14px]">
          <Link href="/eskrim" className="underline">Eskrim rehberi</Link>
        </p>
      )}
      <h1 className="font-display text-[30px] font-bold leading-tight">{title}</h1>
      <p className="mt-1 text-[14px] text-steel">{sub}</p>
      {children}
      {path !== "/eskrim" && (
        <nav aria-label="Rehberin diğer bölümleri" className="mt-10 border-t border-line pt-5">
          <h2 className="font-display text-[18px] font-bold">Rehberin diğer bölümleri</h2>
          <Bolumler haric={path} />
        </nav>
      )}
      <p className="mt-8 text-[13px] text-steel">
        Kurallar FIE’nin (Uluslararası Eskrim Federasyonu) kural kitaplarına göre Aralık 2026’da kontrol edildi. Yerel
        yarışmalarda ve küçük yaşlarda süre ve tuş sayısı değişebilir; yarışmanın kendi duyurusuna bak.
      </p>
      <p className="mt-6">
        <HomeLink>← Ana sayfaya dön</HomeLink>
      </p>
    </main>
  );
}

export function Bolumler({ haric }: { haric?: string }) {
  return (
    <ul className="mt-3 divide-y divide-line border-y border-line">
      {REHBER.filter((b) => b.href !== haric).map((b) => (
        <li key={b.href}>
          <Link href={b.href} className="block py-3">
            <span className="font-semibold underline underline-offset-2">{b.title}</span>
            <span className="block text-[14px] text-steel">{b.text}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-display text-[21px] font-bold">{title}</h2>
      <div className="mt-2 space-y-3 text-steel [&_a]:text-ink [&_a]:underline [&_li]:mt-1.5 [&_ol]:ml-5 [&_ol]:list-decimal [&_strong]:text-ink [&_ul]:ml-5 [&_ul]:list-disc">
        {children}
      </div>
    </section>
  );
}

/** Oyunun kendi 2D eskrimci çizimleri (public/img/pist). Çizgiler açık renk → zemin her temada koyu. */
export function Cizimler({ items }: { items: { src: string; alt: string; text: string }[] }) {
  return (
    <div className={`mt-4 grid gap-3 ${items.length > 1 ? "sm:grid-cols-2" : ""}`}>
      {items.map((i) => (
        <figure key={i.src + i.text} className="overflow-hidden rounded-md border border-line">
          <div className="bg-[#1b222b] px-3 pt-3">
            <img src={`/img/pist/${i.src}.webp`} alt={i.alt} width={1200} height={720} loading="lazy" className="mx-auto h-auto w-full max-w-md" />
          </div>
          <figcaption className="px-3 py-2 text-[14px] text-steel">{i.text}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export function Kimlik({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="mt-5 divide-y divide-line border-y border-line text-[15px]">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-3 py-2">
          <dt className="text-steel">{k}</dt>
          <dd className="font-semibold">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
