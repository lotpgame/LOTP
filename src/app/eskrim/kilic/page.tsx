import type { Metadata } from "next";
import Link from "next/link";
import { Cizimler, Kimlik, Rehber, Section } from "../parts";

export const metadata: Metadata = {
  title: "Kılıç Nedir? Kesme, Hedef ve Hız · Legends of the Piste",
  description: "Eskrimde kılıç rehberi: kesme ve saplama, belden yukarı hedef, fleş yasağı, 8 tuş molası, öncelik ve parat 5.",
  alternates: { canonical: "/eskrim/kilic" },
};

export default function KilicPage() {
  return (
    <Rehber title="Kılıç" sub="Kesmenin de sayıldığı, en hızlı silah" path="/eskrim/kilic">
      <Kimlik
        rows={[
          ["Hedef", "Belden yukarısı; kollar ve baş dahil"],
          ["Nasıl dokunulur", "Kesme ve saplama; namlunun her yanı sayılır"],
          ["Öncelik kuralı", "Var"],
          ["Ağırlık", "500 gramdan az"],
          ["Boy", "En çok 105 cm, namlu en çok 88 cm"],
          ["Uçtaki yay", "Yok; temas yeter"],
        ]}
      />
      <p className="mt-6">
        Kılıçta bir sayı çoğu zaman birkaç saniyede biter. İki sporcu “Başla” ile birlikte ortaya fırlar ve ilk iki adımda
        kimin hücumda, kimin savunmada olacağı belli olur.
      </p>

      <Cizimler
        items={[
          { src: "f-r/SABRE-L/gard", alt: "Kılıçta gard duruşu", text: "Kılıçta siper, elin dışını da saran bir yay gibidir." },
          { src: "f-r/SABRE-L/parat5", alt: "Kılıçta parat 5", text: "Parat 5: kılıç başın üstüne kalkar ve başa inen kesmeyi durdurur." },
        ]}
      />

      <Section title="Hedef dışı vuruş maçı durdurmaz">
        <p>
          Flöreden önemli bir farkı budur. Kılıçta bacağa gelen vuruş cihazda <strong>hiç görünmez</strong> ve hareket
          devam eder. Beyaz lamba beklemek yerine oynamaya devam etmelisin.
        </p>
      </Section>

      <Section title="Fleş yasak">
        <p>
          Kılıçta ileri giderken arka ayak ön ayağı tamamen geçemez. Yani koşarak hücum ve fleş yoktur. Yaparsan attığın
          tuş silinir ve sarı kart görürsün; rakibinin o sırada yaptığı doğru vuruş ise sayılır. Geri kaçarken ayakları
          çaprazlamak serbesttir.
        </p>
      </Section>

      <Section title="Hücumun son anı: ön ayak">
        <p>
          Hamleyle yapılan hücumda vuruş, en geç <strong>ön ayak yere bastığı anda</strong> varmalıdır. Ayak bastıktan
          sonra gelen vuruş artık yeni bir hareket sayılır ve öncelik kaybolabilir. Antrenörlerin “el, ayak” diye
          tekrar etmesinin sebebi budur.
        </p>
      </Section>

      <Section title="İkisi birden hücum ederse">
        <p>
          İki sporcu aynı anda ve doğru biçimde hücum ettiyse kimse sayı almaz; gard çizgisinden yeniden başlanır.
          Kılıçta bu çok görülür. İyi kılıççı bunu bozar: bir adımda kısa kalıp rakibini boşa düşürür ya da paratla
          bekler. Örnekler: <Link href="/eskrim/hakem-kararlari">Hakem kararları</Link>.
        </p>
      </Section>

      <Section title="8 tuş molası">
        <p>
          15 tuşluk eleme maçında ilk periyot, sporculardan biri 8 tuşa ulaşınca biter ve 1 dakika dinlenilir. Kılıçta 3
          dakikalık süre neredeyse hiç dolmadığı için mola skora bağlanmıştır.
        </p>
      </Section>

      <Section title="Kılıç kime uyar?">
        <p>
          Hızlı karar vermeyi ve patlayıcı hareketi seven sporcuya uyar. Ama yalnız hız yetmez: herkes hızlı olunca maçı,
          hızını doğru anda <strong>kesebilen</strong> kazanır.
        </p>
      </Section>
    </Rehber>
  );
}
