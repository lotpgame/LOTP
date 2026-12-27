import type { Metadata } from "next";
import Link from "next/link";
import { Cizimler, Kimlik, Rehber, Section } from "../parts";

export const metadata: Metadata = {
  title: "Flöre Nedir? Hedef, Beyaz Lamba ve Öncelik · Legends of the Piste",
  description: "Flöre rehberi: gövde hedefi, renkli ve beyaz lamba, öncelik kuralı, ölçüler ve yeni başlayanın en sık yaptığı hatalar.",
  alternates: { canonical: "/eskrim/flore" },
};

export default function FlorePage() {
  return (
    <Rehber title="Flöre" sub="Gövdeye, uçla ve kurala göre" path="/eskrim/flore">
      <Kimlik
        rows={[
          ["Hedef", "Gövde (kollar, bacaklar ve baş hariç)"],
          ["Nasıl dokunulur", "Yalnız uçla"],
          ["Öncelik kuralı", "Var"],
          ["Ağırlık", "500 gramdan az"],
          ["Boy", "En çok 110 cm, namlu en çok 90 cm"],
          ["Uçtaki yay", "En az 500 gram baskı ister"],
        ]}
      />
      <p className="mt-6">
        Flöre, eskrimin temel hareketlerini öğretmek için sık seçilen silahtır. Hedef küçüktür, bu yüzden uç denetimi
        ister. Öncelik kuralı vardır, bu yüzden hücum ve savunma sırasını öğretir.
      </p>

      <Cizimler
        items={[
          { src: "f-r/FOIL-L/gard", alt: "Flörede gard duruşu", text: "Gümüş rengi elektrikli yelek, geçerli hedefi gösterir." },
          { src: "f-r/FOIL-L/hamle", alt: "Flörede hamle", text: "Hamlede uç hedefe önce varır, ayak arkasından gelir." },
        ]}
      />

      <Section title="Hedef: tam olarak neresi?">
        <p>
          Hedef gövdedir: göğüs, karın, sırt ve kasıklara inen bölüm. Maskenin boyun korumasının alt kısmı da hedefe
          dahildir. Kollar, bacaklar ve başın kendisi hedef değildir.
        </p>
      </Section>

      <Section title="Renkli lamba, beyaz lamba">
        <ul>
          <li><strong>Renkli lamba</strong> (kırmızı ya da yeşil): uç geçerli hedefe değdi.</li>
          <li><strong>Beyaz lamba:</strong> uç hedefin dışına değdi. Sayı yoktur ama <strong>hareket durur</strong>.</li>
        </ul>
        <p>
          Beyaz lambanın önemi buradadır: önce koluna değip sonra göğsüne dokunursan ikinci dokunuş sayılmaz. Hareket ilk
          dokunuşta bitmiştir. İki sporcu birden dokunduysa cihaz ikisini de gösterir ve kararı hakem verir. Cihaz, ilk
          dokunuştan yaklaşık 0,3 saniye sonra kapanır; daha geç gelen dokunuş hiç görünmez.
        </p>
      </Section>

      <Section title="Flörede hücum ne zaman hücumdur?">
        <p>
          Kural kitabına göre kol uzarken ucun hedefi tehdit etmesi, hamleden <strong>önce</strong> başlamalıdır. Kolu
          bükük koşan sporcu hücum etmiyor, hazırlık yapıyor sayılır. O sırada rakibi basit bir hücum yaparsa öncelik
          rakibindir.
        </p>
        <p>Örnekler: <Link href="/eskrim/hakem-kararlari">Hakem kararları</Link>.</p>
      </Section>

      <Section title="Yeni başlayanın sık yaptığı hatalar">
        <ul>
          <li><strong>Ayakla başlamak.</strong> Ayak koldan önce giderse hem öncelik kaybolur hem de rakip hamleyi görür.</li>
          <li><strong>Geniş parat.</strong> Hedef dardır; kılıcı omuzdan savurmak yerine elini küçük oynatman yeter.</li>
          <li><strong>Paratta kalmak.</strong> Paratın ödülü riposttur. Beklersen rakip hücumunu yeniler ve hak ona geçer.</li>
          <li><strong>Omuzu öne eğmek.</strong> Hedefi başka bir yerinle kapatmak kural dışıdır ve sarı kart getirir.</li>
        </ul>
      </Section>

      <Section title="Flöre kime uyar?">
        <p>
          Teknik çalışmayı, küçük hareketleri ve rakibi kandırmayı seven sporcuya uyar. Sabır ister, ama flörede öğrenilen
          mesafe ve parat alışkanlığı öteki silahlarda da işe yarar.
        </p>
      </Section>
    </Rehber>
  );
}
