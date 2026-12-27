import type { Metadata } from "next";
import Link from "next/link";
import { Cizimler, Kimlik, Rehber, Section } from "../parts";

export const metadata: Metadata = {
  title: "Epe Nedir? Çift Tuş, Hedef ve Taktik · Legends of the Piste",
  description: "Epe rehberi: bütün vücudun hedef olması, çift tuş, el ve kol tuşları, mesafe, ölçüler ve skora göre taktik.",
  alternates: { canonical: "/eskrim/epe" },
};

export default function EpePage() {
  return (
    <Rehber title="Epe" sub="Bütün vücut hedef, önce dokunan alır" path="/eskrim/epe">
      <Kimlik
        rows={[
          ["Hedef", "Bütün vücut; giysi ve malzeme dahil"],
          ["Nasıl dokunulur", "Yalnız uçla"],
          ["Öncelik kuralı", "Yok"],
          ["Ağırlık", "770 gramdan az"],
          ["Boy", "En çok 110 cm, namlu en çok 90 cm"],
          ["Uçtaki yay", "En az 750 gram baskı ister"],
        ]}
      />
      <p className="mt-6">
        Epe izlemesi en kolay silahtır: kim dokunursa sayıyı o alır. Ayak ucundan maskeye kadar her yer hedeftir ve hakemin
        “hücum kimdeydi?” diye sorması gerekmez. Oynaması ise sabır ister, çünkü her hücum bir açık bırakır.
      </p>

      <Cizimler
        items={[
          { src: "m-r/EPEE-L/gard", alt: "Epede gard duruşu", text: "Epenin büyük siperi, en yakın hedef olan eli korur." },
          { src: "m-r/EPEE-L/fles", alt: "Epede fleş", text: "Fleş: arka ayağın öne geçtiği, koşarak yapılan hücum." },
        ]}
      />

      <Section title="Çift tuş">
        <p>
          İki sporcu birbirine neredeyse aynı anda dokunursa <strong>ikisi de 1 sayı alır</strong>. “Neredeyse aynı an”
          saniyenin yirmide biri kadardır: cihaz, arada 40 milisaniyeden az varsa iki lambayı da yakar, 50
          milisaniyeden çok varsa yalnız ilkini yakar.
        </p>
        <p>
          Çift tuşun bir istisnası var. Pul maçında skor 4–4 ise çift tuş sayılmaz ve maç, tek bir sporcu dokunana
          kadar sürer.
        </p>
      </Section>

      <Section title="En yakın hedef: el ve kol">
        <p>
          Rakibin eli sana gövdesinden çok daha yakındır. Bu yüzden epede el, bilek ve ön kol sık vurulan yerlerdir. İyi
          epeci elini siperinin arkasında saklar; hücum eden rakibin açılan koluna da karşı hücumla dokunur.
        </p>
      </Section>

      <Section title="Paratta dikkat">
        <p>
          Flörede parat yapınca hak sana geçer. Epede böyle bir hak yoktur; parat yapıp kılıcı bırakırsan rakip yine
          dokunabilir. Bu yüzden epede rakibin kılıcını <strong>temasta tutarak</strong> ripost yapmak daha güvenlidir.
          Ayrıntı: <Link href="/eskrim/paratlar">Paratlar</Link>.
        </p>
      </Section>

      <Section title="Skor taktiği değiştirir">
        <ul>
          <li><strong>Öndeysen</strong> çift tuş işine gelir. Fark aynı kalır, maç sona yaklaşır.</li>
          <li><strong>Gerideysen</strong> çift tuş zarardır. Tek lamba yakacak temiz bir fırsat kurman gerekir.</li>
          <li><strong>Süre azaldıysa</strong> geride olan hücum etmek zorundadır; önde olan bunu bekler.</li>
        </ul>
        <p>
          Beklemenin de sınırı var: 1 dakika boyunca tuş olmazsa pasiflik kuralı işler. Bkz.{" "}
          <Link href="/eskrim/hakem-kararlari">Hakem kararları</Link>.
        </p>
      </Section>

      <Section title="Epe kime uyar?">
        <p>
          Beklemeyi, rakibi ölçmeyi ve doğru anı seçmeyi seven sporcuya uyar. Uzun boy ve uzun kol yardımcı olur ama
          yetmez: mesafeyi iyi ayarlayan kısa sporcu, uzun rakibinin eline daha sık dokunur.
        </p>
      </Section>
    </Rehber>
  );
}
