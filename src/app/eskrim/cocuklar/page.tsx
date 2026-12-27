import type { Metadata } from "next";
import Link from "next/link";
import { Rehber, Section } from "../parts";

export const metadata: Metadata = {
  title: "Çocuklar İçin Eskrim: Veli Rehberi · Legends of the Piste",
  description: "Çocuğum eskrime nasıl başlar? Yaş, ilk ders, hangi silah, malzeme, güvenlik, kulüp seçimi ve ilk yarışma günü için veli rehberi.",
  alternates: { canonical: "/eskrim/cocuklar" },
};

export default function CocuklarPage() {
  return (
    <Rehber title="Çocuklar için eskrim" sub="Başlamak isteyen çocuklar ve velileri için" path="/eskrim/cocuklar">
      <p className="mt-6">
        Çocuk kılıcı görünce heyecanlanır, veli ise iki şeyi merak eder: tehlikeli mi, pahalı mı? Bu sayfa o soruları ve
        ilk ayları anlatır.
      </p>

      <Section title="Kaç yaşında başlanır?">
        <p>
          Kulüplerin çoğu 7–8 yaş civarında başlatır; daha küçükler için oyun ağırlıklı gruplar olabilir. Geç kalmak diye
          bir şey de yoktur. 12 yaşında başlayıp iyi yerlere gelen sporcular vardır, çünkü eskrimde anlamak ve sabretmek
          en az beden kadar önemlidir.
        </p>
      </Section>

      <Section title="Tehlikeli mi?">
        <p>
          Kılıçların ucu küttür, maske ve koruyucu giysi zorunludur, maçta her dokunuşu hakem izler. En sık görülen
          şeyler küçük morluklar ve her sporda olduğu gibi bilek burkulmasıdır. Güvenliği asıl sağlayan salonun
          disiplinidir:
        </p>
        <ul>
          <li>Maske takılı değilken kimseye kılıç doğrultulmaz.</li>
          <li>Yürürken kılıcın ucu yere bakar.</li>
          <li>Antrenör “dur” deyince herkes durur.</li>
        </ul>
        <p>Kulüp gezerken buna bak: bu üç kural kendiliğinden işliyorsa iyi bir salondasın.</p>
      </Section>

      <Section title="İlk ayda ne öğrenir?">
        <ol>
          <li><strong>Duruş ve adım:</strong> Gard, ileri, geri. Eskrimin yarısı ayaktır.</li>
          <li><strong>Mesafe oyunları:</strong> Eldiven yakalama, aynalama, çizgide kaçma.</li>
          <li><strong>Kol ve hamle:</strong> Önce kol, sonra ayak.</li>
          <li><strong>Selam ve kurallar:</strong> Rakibe, hakeme ve salona saygı.</li>
          <li><strong>İlk maçlar:</strong> Az tuşlu, kısa ve bol gülmeli.</li>
        </ol>
      </Section>

      <Section title="Hangi silah?">
        <p>
          Çoğu zaman bunu kulüp belirler, çünkü her salonda üç silahın da antrenörü olmaz. Seçme şansı varsa çocuğun huyuna
          bakabilirsin: tekniği seven için <Link href="/eskrim/flore">flöre</Link>, beklemeyi seven için{" "}
          <Link href="/eskrim/epe">epe</Link>, hareketi seven için <Link href="/eskrim/kilic">kılıç</Link>. Yanlış seçim
          yoktur; silah sonradan da değiştirilebilir.
        </p>
      </Section>

      <Section title="Malzemeye ne zaman para harcanır?">
        <p>
          İlk gün değil. Eşofman, spor ayakkabı ve su yeterlidir. Birçok kulüp başlangıçta maske, ceket ve kılıç verir;
          kayıt olurken sor. Çocuk birkaç ay sonra da istekliyse şu sırayla alınabilir:
        </p>
        <ol>
          <li>Eldiven (en kişisel parça, en ucuzu)</li>
          <li>Maske</li>
          <li>Ceket, pantolon ve iç koruyucu</li>
          <li>Kılıç ve vücut kablosu</li>
        </ol>
        <p>
          Çocuk kılıçları kısadır ve numarayla anılır: <strong>0 ve 2 numara</strong> küçükler, <strong>5 numara</strong>{" "}
          büyükler içindir. Almadan önce antrenöre sor; yanlış boy hem eli yorar hem yarışmada kabul edilmez. Çocuk hızlı
          büyüdüğü için ikinci el ceket ve pantolon akıllıcadır, maskenin ise sağlam ve denetimden geçmiş olması gerekir.
        </p>
      </Section>

      <Section title="Kulüp seçerken sorulacak beş soru">
        <ol>
          <li>Bir deneme dersi yapabilir miyiz?</li>
          <li>Çocuğumun grubunda kaç çocuk, kaç antrenör var?</li>
          <li>Hangi silah öğretiliyor?</li>
          <li>Malzemeyi siz mi veriyorsunuz? Ne zaman kendimiz almalıyız?</li>
          <li>Yarışmaya ne zaman gidiliyor? Zorunlu mu?</li>
        </ol>
      </Section>

      <Section title="İlk yarışma günü">
        <ul>
          <li><strong>Erken gidin.</strong> Kayıt, malzeme denetimi ve ısınma zaman alır.</li>
          <li><strong>Yedek götürün.</strong> Kablo ve kılıç en beklenmedik anda bozulur.</li>
          <li><strong>Bekleme uzundur.</strong> Su, hafif yiyecek ve kalın bir üst alın.</li>
          <li><strong>Tribünden taktik vermeyin.</strong> Çocuk antrenörünü ve hakemi duymalı; sizin işiniz alkış.</li>
          <li><strong>Sonuçtan önce şunu sorun:</strong> “Bugün en çok hangi tuşunu sevdin?”</li>
        </ul>
        <p>
          Yarışmanın düzenini anlatmak için: <Link href="/eskrim">Eskrim nedir?</Link>. Neden rakibe sayı verildiğini
          anlamak için: <Link href="/eskrim/hakem-kararlari">Hakem kararları</Link>.
        </p>
      </Section>

      <Section title="Eskrim çocuğa ne kazandırır?">
        <p>
          Eskrimde kimse senin yerine karar veremez. Çocuk pistte tek başınadır, saniyeler içinde plan yapar, yanlış çıkarsa
          yenisini dener. Kaybettiği tuşun ardından yeniden garda geçmeyi, maç bitince de rakibinin elini sıkmayı öğrenir.
        </p>
      </Section>

      <Section title="Salona gitmeden tatmak isteyenlere">
        <p>
          Oyunumuzda çocuk 8 yaşında bir sporcu yaratır; antrenmanını, dinlenmesini ve şampiyonalarını kendisi yönetir.
          Oyun ücretsizdir, giriş için Google hesabı gerekir. Küçüklerin bir büyüğüyle birlikte oynamasını öneririz.{" "}
          <Link href="/nasil-oynanir">Nasıl oynanır?</Link>
        </p>
      </Section>
    </Rehber>
  );
}
