import type { Metadata } from "next";
import Link from "next/link";
import { Bolumler, Cizimler, Rehber, Section } from "./parts";

export const metadata: Metadata = {
  title: "Eskrim Nedir? Silahlar, Kurallar ve Puanlama · Legends of the Piste",
  description:
    "Eskrim rehberi: flöre, epe ve kılıcın farkı, öncelik kuralı, tuş ve süre, pul ve eleme, pist, malzeme, kartlar ve yaş grupları. Çizimlerle, sade Türkçeyle.",
  alternates: { canonical: "/eskrim" },
};

// Herkese açık spor rehberi: girişsiz okunur. Oyun tanıtımı değil, gerçek eskrim bilgisi.
export default function EskrimPage() {
  return (
    <Rehber title="Eskrim nedir?" sub="Silahlar, kurallar ve bir yarışma günü" path="/eskrim">
      <p className="mt-6">
        <strong>Eskrim</strong>, iki sporcunun dar bir pistte karşılaştığı ve rakibine ondan önce, kurala uygun
        biçimde dokunmaya çalıştığı bir spordur. Her geçerli dokunuşa <strong>tuş</strong> denir ve 1 sayı eder.
        Kazanmak için güçlü olmak yetmez: mesafeyi ayarlamak, rakibi okumak ve doğru anı beklemek gerekir.
      </p>
      <p className="mt-3">
        Eskrim, 1896’daki ilk modern Olimpiyat Oyunları’ndan beri programdadır. Türkiye’yi olimpiyatlarda temsil eden
        ilk kadın sporcular da eskrimciydi: <strong>Halet Çambel</strong> ve <strong>Suat Fetgeri Aşeni</strong>,
        1936 Berlin’de flörede yarıştı. Türkiye Eskrim Federasyonu
        1923’te kuruldu.
      </p>

      <Cizimler
        items={[
          { src: "f-r/FOIL-L/gard", alt: "Gard duruşunda flöre sporcusu", text: "Gard: her hareketin başladığı duruş. Dizler bükülü, uç rakibe bakar." },
          { src: "f-r/FOIL-L/hamle", alt: "Hamle yapan flöre sporcusu", text: "Hamle: önce kol uzar, sonra ön ayak ileri atılır." },
        ]}
      />

      <nav aria-labelledby="bolumler" className="mt-8">
        <h2 id="bolumler" className="font-display text-[21px] font-bold">Rehberin bölümleri</h2>
        <Bolumler />
      </nav>

      <Section title="Üç silah, üç ayrı oyun">
        <p>
          Eskrimde üç silah vardır ve çoğu sporcu bunlardan birini seçer. Aralarındaki fark yalnız kılıcın şekli
          değildir; hedef ve kural da değişir.
        </p>
        <ul>
          <li>
            <strong><Link href="/eskrim/flore">Flöre</Link>:</strong> Yalnız uçla dokunulur. Hedef gövdedir. İki sporcu
            birlikte dokunursa sayıyı öncelik kuralı belirler.
          </li>
          <li>
            <strong><Link href="/eskrim/epe">Epe</Link>:</strong> Yalnız uçla dokunulur. Hedef bütün vücuttur. Öncelik
            kuralı yoktur; aynı anda dokunan iki sporcu da sayı alır.
          </li>
          <li>
            <strong><Link href="/eskrim/kilic">Kılıç</Link>:</strong> Hem kesme hem saplama sayılır. Hedef belden
            yukarısıdır; kollar ve baş dahildir. Öncelik kuralı vardır.
          </li>
        </ul>
      </Section>

      <Section title="Öncelik kuralı kısaca">
        <p>
          Flöre ve kılıçta iki lamba birden yanabilir. O zaman hakem “kim önce dokundu?” diye değil,{" "}
          <strong>“hücum hakkı kimdeydi?”</strong> diye sorar. Hücumu doğru başlatan sporcu önceliklidir. Rakibi
          sayı almak istiyorsa önce bu hücumu paratla durdurmalı ya da tamamen boşa çıkarmalı, sonra kendi vuruşunu
          yapmalıdır.
        </p>
        <p>
          Kuralın nasıl işlediğini örnek örnek görmek için: <Link href="/eskrim/hakem-kararlari">Hakem kararları</Link>.
        </p>
      </Section>

      <Section title="Bir maç kaç tuş, kaç dakika?">
        <ul>
          <li><strong>Pul maçı:</strong> 5 tuş, en çok 3 dakika.</li>
          <li>
            <strong>Eleme maçı:</strong> 15 tuş, en çok üç periyot. Her periyot 3 dakikadır, aralarda 1 dakika dinlenilir.
            Kılıç hızlı bittiği için ilk periyot, sporculardan biri 8 tuşa ulaşınca da biter.
          </li>
          <li>
            <strong>Takım maçı:</strong> Üç sporcu sırayla çıkar, skor birinden diğerine taşınır ve 45’e kadar gidilir.
          </li>
        </ul>
        <p>
          Bunlar U14 ve üstünün ölçüsüdür. U10 ve U12’de maçlar daha kısadır:{" "}
          <Link href="/eskrim/cocuklar">yaşa göre tuş ve kılıç tablosu</Link>.
        </p>
        <p>
          Süre bitince önde olan kazanır. Skor eşitse 1 dakika daha oynanır ve ilk tuşu yapan kazanır. Bu dakika
          başlamadan hakem kura çeker: kimse tuş yapamazsa kurada çıkan sporcu maçı alır. Bu yüzden kurayı kaybeden
          sporcu o dakikada hücum etmek zorundadır.
        </p>
      </Section>

      <Section title="Bir yarışma günü nasıl geçer?">
        <ol>
          <li><strong>Pul (havuz):</strong> Sporcular küçük gruplara ayrılır, genelde 6 ya da 7 kişi. Herkes grubundaki herkesle oynar.</li>
          <li>
            <strong>Sıralama:</strong> Pul bitince bütün sporcular sıralanır. Önce galibiyet oranına, eşitse
            attığın ve yediğin tuşların farkına bakılır. Bu yüzden kaybettiğin maçta attığın tuş bile değerlidir.
          </li>
          <li><strong>Eleme:</strong> En iyi derece en düşük dereceyle eşleşir. Kaybeden elenir, kazanan devam eder. Bazı yarışmalarda puldan sonra en alttakiler tabloya giremez.</li>
          <li><strong>Final:</strong> Çoğu yarışmada üçüncülük maçı yoktur. Yarı finalde kaybeden iki sporcu da üçüncü olur.</li>
        </ol>
      </Section>

      <Section title="Pist">
        <p>
          Pist <strong>14 metre uzunluğunda ve 1,5 metre genişliğindedir</strong>. Sporcular ortadan ikişer metre geride,
          gard çizgisinde başlar. Son 2 metre ayrıca işaretlenir ki sporcu arkasının bittiğini anlasın.
        </p>
        <ul>
          <li>Arka çizgiyi iki ayağınla geçersen rakibin 1 sayı alır.</li>
          <li>Yandan çıkarsan hakem maçı durdurur ve 1 metre geriden başlarsın.</li>
        </ul>
      </Section>

      <Section title="Malzeme ve güvenlik">
        <p>
          Eskrim, görüntüsünün aksine korunaklı bir spordur. Uluslararası yarışmalarda ceket, pantolon ve iç koruyucu en
          az 800 Newton’luk, maskenin boyun koruması 1600 Newton’luk kumaştan yapılır.
        </p>
        <ul>
          <li><strong>Maske:</strong> Yüzü, başı ve boynu korur. Maskesiz kılıç kaldırılmaz; bu, salonun ilk kuralıdır.</li>
          <li><strong>Ceket, pantolon, iç koruyucu:</strong> İç koruyucu, silahlı kolun altına ikinci bir kat ekler.</li>
          <li><strong>Eldiven:</strong> Silahlı ele takılır ve ceketin kolunun üstüne gelir.</li>
          <li><strong>Elektrikli yelek:</strong> Flöre ve kılıçta geçerli hedefi kaplar. Epede gerekmez, çünkü her yer hedeftir.</li>
          <li><strong>Vücut kablosu:</strong> Silahı tuş cihazına bağlar.</li>
        </ul>
      </Section>

      <Section title="Yaş grupları">
        <p>
          Yarışmalar yaşa göre ayrılır: <strong>U10, U12, yıldızlar (U14 ve U17), gençler (20 yaş ve altı)</strong> ve{" "}
          <strong>büyükler</strong>. Türkiye’de resmî yarışmalara 8 yaşından itibaren girilir ve yaş, doğum yılına göre
          hesaplanır. Dünya şampiyonaları U17’den başlar. 40 yaşından sonra veteranlar kategorisi vardır; eskrim ileri
          yaşta da yarışılan bir spordur.
        </p>
      </Section>

      <Section title="Oyunumuzla ilgisi">
        <p>
          <strong>Legends of the Piste</strong>, bu sporu anlatan ücretsiz bir kariyer oyunudur. Kendi sporcunu kurar,
          antrenman yapar ve şampiyonalara girersin. Eskrim bilmen gerekmez.{" "}
          <Link href="/nasil-oynanir">Nasıl oynanır?</Link> · <Link href="/haberler">Haberler</Link>
        </p>
      </Section>
    </Rehber>
  );
}
