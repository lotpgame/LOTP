import type { Metadata } from "next";
import { Rehber, Section } from "../parts";

export const metadata: Metadata = {
  title: "Eskrim Sözlüğü: Terimler ve Anlamları · Legends of the Piste",
  description: "Parat, ripost, römiz, degaje, fleş, kontratak, pul, averaj… Eskrim salonunda duyacağın kelimelerin kısa ve sade açıklamaları.",
  alternates: { canonical: "/eskrim/sozluk" },
};

const GRUPLAR: { title: string; terms: [string, string][] }[] = [
  {
    title: "Hücum",
    terms: [
      ["Hücum (atak)", "Kolu uzatıp hedefi tehdit ederek başlatılan ilk hareket."],
      ["Hamle", "Ön ayağın ileri atıldığı temel hücum adımı. Arka ayak yerde kalır ve iter."],
      ["Fleş", "Arka ayağın öne geçtiği, koşarak yapılan hücum. Kılıçta yasaktır."],
      ["Basit hücum", "Tek harekette yapılan hücum."],
      ["Bileşik hücum", "Önünde bir ya da birkaç aldatma olan hücum."],
      ["Feint", "Rakibi parata zorlamak için gösterilen, ama bitirilmeyen vuruş."],
      ["Degaje", "Ucu rakibin kılıcının altından geçirip öteki tarafa gitmek."],
      ["Kupe", "Ucu rakibin kılıcının üstünden geçirip öteki tarafa gitmek."],
      ["Bate", "Yolu açmak için rakibin namlusuna kısa ve sert vurmak."],
      ["Priz de fer", "Rakibin namlusunu temasla alıp yönünü değiştirmek."],
      ["Römiz", "Parattan sonra kolu çekmeden aynı yere yeniden vurmak."],
      ["Röpriz", "Garda dönüp hemen yeni bir hücum yapmak."],
    ],
  },
  {
    title: "Savunma ve karşılık",
    terms: [
      ["Gard", "Her hareketin başladığı temel duruş."],
      ["Parat", "Rakibin hücumunu kılıçla durdurmak. Numaraları vardır: 4, 6, 7, 8 ve kılıçta 5."],
      ["Ripost", "Parattan sonra yapılan vuruş."],
      ["Kontr-ripost", "Rakibin ripostunu paratladıktan sonra yapılan vuruş."],
      ["Kontratak", "Rakip hücum ederken onun üstüne yapılan vuruş."],
      ["Uzatılmış kol", "Kol düz, uç rakibin hedefinde beklemek. Flöre ve kılıçta, rakip hücumdan önce bu kılıcı itmek zorundadır."],
      ["Derobman", "Kılıcını arayan rakipten ucunu kaçırmak."],
      ["Mesafe", "İki sporcunun arasındaki açıklık. Çoğu tuş, kılıçtan önce mesafeyle kazanılır."],
      ["Tempo", "Bir basit hareketin süresi. “Tempoda vurmak”, rakibin hareketinin içinde boşluğu yakalamaktır."],
    ],
  },
  {
    title: "Karar ve cihaz",
    terms: [
      ["Tuş", "Geçerli dokunuş. 1 sayı eder."],
      ["Öncelik", "Flöre ve kılıçta, iki sporcu birden dokununca sayının kime verileceğini belirleyen kural."],
      ["Çift tuş", "Epede iki sporcunun aynı anda dokunması. İkisi de sayı alır."],
      ["Eşzamanlı hareket", "Flöre ve kılıçta iki doğru hücumun aynı anda yapılması. Kimse sayı almaz."],
      ["Beyaz lamba", "Flörede hedef dışına değen dokunuş. Sayı yoktur, hareket durur."],
      ["Elektrikli yelek (lame)", "Flöre ve kılıçta geçerli hedefi kaplayan iletken giysi."],
      ["Siper", "Eli koruyan metal kısım."],
      ["Namlu", "Kılıcın uzun metal kısmı. Sipere yakın üçte biri kuvvetli, gerisi zayıf bölümdür."],
      ["Vücut teması", "İki sporcunun birbirine çarpması. Hakem maçı durdurur; tuştan kaçmak için yapılırsa kart gelir."],
    ],
  },
  {
    title: "Yarışma",
    terms: [
      ["Pist", "14 metreye 1,5 metrelik maç alanı."],
      ["Pul (havuz)", "Yarışmanın ilk bölümü. Küçük grupta herkes herkesle oynar."],
      ["Averaj", "Attığın tuşlardan yediğin tuşları çıkarınca kalan sayı. Sıralamada eşitliği bozar."],
      ["Eleme", "Kaybedenin yarışmadan çıktığı bölüm."],
      ["Bay", "Bir eleme turunu maç yapmadan geçmek. En iyi sıradakilere verilir."],
      ["Periyot (devre)", "Eleme maçının 3 dakikalık bölümü (U10’da 2 dakika)."],
      ["Tablo", "Eleme maçlarının eşleşme çizelgesi: 64’lü, 32’li, 16’lı, 8’li."],
      ["Klasman", "Sporcuların puana göre sıralandığı liste."],
      ["Maç komutları", "En garde (garda geç), Êtes-vous prêts? (hazır mısınız?), Allez (başla), Halte (dur)."],
    ],
  },
];

export default function SozlukPage() {
  return (
    <Rehber title="Eskrim sözlüğü" sub="Salonda duyacağın kelimeler" path="/eskrim/sozluk">
      <p className="mt-6">
        Eskrimin dili Fransızcadır. Türkçede kelimelerin çoğu okunduğu gibi yazılır; bu yüzden ilk duyuşta yabancı gelir. En
        çok kullanılanlar burada.
      </p>
      {GRUPLAR.map((g) => (
        <Section key={g.title} title={g.title}>
          <dl className="divide-y divide-line border-y border-line">
            {g.terms.map(([term, text]) => (
              <div key={term} className="py-2.5 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-4">
                <dt className="font-semibold text-ink">{term}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </Section>
      ))}
    </Rehber>
  );
}
