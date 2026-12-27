import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Rehber, Section } from "../parts";

export const metadata: Metadata = {
  title: "Eskrimde Hakem Kararları ve Kartlar · Legends of the Piste",
  description: "İki lamba yanınca sayı kime verilir? Öncelik kuralı yedi örnekle, hakemin komutları, sarı, kırmızı ve siyah kart, pasiflik.",
  alternates: { canonical: "/eskrim/hakem-kararlari" },
};

export default function HakemPage() {
  return (
    <Rehber title="Hakem kararları" sub="İki lamba yandı, sayı kimin?" path="/eskrim/hakem-kararlari">
      <p className="mt-6">
        Tribünde en çok sorulan soru şudur: “İkisi de dokundu, neden ona verdi?” Cevap <strong>öncelik kuralıdır</strong>{" "}
        (avantaj ya da İngilizce adıyla <em>right of way</em> da denir). Yalnız flöre ve kılıçta geçerlidir. Epede kural
        basittir: iki lamba yanarsa iki sporcu da sayı alır.
      </p>

      <Section title="Kuralın özü">
        <ol>
          <li>Hücumu doğru başlatanın hakkı vardır: kol uzar, uç ya da ağız hedefi tehdit eder, ayak arkasından gelir.</li>
          <li>Rakip bu hücumu paratla durdurursa ya da tamamen boşa çıkarırsa hak ona geçer.</li>
          <li>Hakkı alan duraksarsa hak yine karşı tarafa döner.</li>
        </ol>
        <p>Hakem de hareketi bu sırayla, bir cümle gibi okur: “Hücum soldan, parat, ripost sağdan. Sayı sağa.”</p>
      </Section>

      <Section title="Yedi örnek">
        <p>Hepsinde iki sporcu da geçerli hedefe dokunuyor ve iki renkli lamba yanıyor. Kararı kendin ver, sonra oku.</p>
        <Ornek n={1} durum="Ayşe hücum ediyor. Berk parat yapmadan kolunu uzatıyor." karar="Sayı Ayşe’nin.">
          Hücum doğru başladı ve durdurulmadı. Berk’in yaptığı karşı hücumdur; basit bir hücumun üstüne yapılırsa hakkı yoktur.
        </Ornek>
        <Ornek n={2} durum="Ayşe hücum ediyor. Berk parat yapıp hemen ripost atıyor. Ayşe de kolunu çekmeden yeniden dokunuyor." karar="Sayı Berk’in.">
          Parat hakkı Berk’e geçirdi ve Berk beklemedi. Ayşe’nin yenilediği vuruşa <em>römiz</em> denir, riposttan sonra gelir.
        </Ornek>
        <Ornek n={3} durum="Aynı durum, ama Berk parattan sonra bir an duruyor. Ayşe o arada yeniden dokunuyor." karar="Sayı Ayşe’nin.">
          Geciken ripost hakkını kaybeder. Hak, hücumunu yenileyen Ayşe’ye döner.
        </Ornek>
        <Ornek n={4} durum="İki sporcu aynı anda ve aynı biçimde hücum ediyor." karar="Kimseye sayı yok.">
          Buna eşzamanlı hareket denir. Sporcular bulundukları yerden yeniden başlar.
        </Ornek>
        <Ornek n={5} durum="Berk kolunu uzatmış, ucu Ayşe’nin hedefinde bekliyor. Ayşe bu kılıca hiç dokunmadan hücum ediyor." karar="Sayı Berk’in.">
          Berk hücumdan önce hazır bir tehdit kurmuştu. Ayşe’nin önce o kılıcı yana itmesi gerekirdi; hafifçe değmesi de yetmez.
        </Ornek>
        <Ornek n={6} durum="Ayşe ilerlerken Berk’in kılıcını arıyor. Berk kılıcını kaçırıyor ve kolunu uzatıyor." karar="Sayı Berk’in.">
          Kılıcı arayıp bulamayan sporcu hakkını kaybeder.
        </Ornek>
        <Ornek n={7} durum="Ayşe kolu bükük, adım adım geliyor. Berk o sırada basit bir hamle yapıyor." karar="Sayı Berk’in.">
          Bükük kolla ilerlemek hücum değil hazırlıktır. İlk gerçek hücumu Berk yaptı.
        </Ornek>
      </Section>

      <Section title="Flörede beyaz lamba işi değiştirir">
        <p>
          Öncelikli sporcunun vuruşu flörede hedef dışına giderse kimse sayı almaz; rakibinin renkli lambası yansa bile.
          Çünkü hareket, hakkı olan vuruşla bitmiştir. Kılıçta hedef dışı vuruş hiç görünmez, bu yüzden böyle bir durum
          olmaz.
        </p>
      </Section>

      <Section title="Hakemin komutları">
        <p>Uluslararası yarışmalarda komutlar Fransızcadır:</p>
        <ul>
          <li><strong>En garde</strong> (an gard): “Garda geç.” Çizgine gelir ve kıpırdamadan beklersin.</li>
          <li><strong>Êtes-vous prêts?</strong> (et vu pre): “Hazır mısınız?” Değilsen hemen söyle; ses çıkmazsa maç başlar.</li>
          <li><strong>Allez</strong> (ale): “Başla.” Bundan önce yaptığın hiçbir hareket sayılmaz.</li>
          <li><strong>Halte</strong> (alt): “Dur.” Yeni bir harekete başlayamazsın. Komuttan önce başlamış vuruş ise geçerlidir.</li>
        </ul>
        <p>“Dur” denmeden kendin durursan ve rakip dokunursa sayı onundur. Maçı yalnız hakem durdurur.</p>
      </Section>

      <Section title="Kartlar">
        <ul>
          <li><strong>Sarı kart:</strong> Uyarı. Aynı maçta ikinci bir hata kırmızı karttır.</li>
          <li><strong>Kırmızı kart:</strong> Rakibine 1 sayı yazılır. Maçın son sayısı bile böyle gelebilir.</li>
          <li><strong>Siyah kart:</strong> Yarışmadan çıkarılırsın.</li>
        </ul>
        <p>En sık sarı kart sebepleri:</p>
        <ul>
          <li>Rakibe arkasını dönmek.</li>
          <li>Hedefi kolla, omuzla ya da başla kapatmak.</li>
          <li>Tuştan kaçmak için pistin yanından çıkmak.</li>
          <li>“Dur” denmeden maskeyi çıkarmak.</li>
          <li>Kurala uymayan ya da çalışmayan malzemeyle piste gelmek.</li>
          <li>Kılıçta öne doğru ayak çaprazlamak.</li>
        </ul>
        <p>Silahsız eli kullanmak ise doğrudan kırmızı karttır.</p>
      </Section>

      <Section title="Selam bir kuraldır">
        <p>
          Maçtan önce ve son tuştan sonra rakibini, hakemi ve seyircileri selamlarsın. Bu yalnız nezaket değildir:{" "}
          <strong>selam vermeyi reddeden sporcu siyah kart görür</strong>. Kaybettiğin maçtan sonra da böyledir.
        </p>
      </Section>

      <Section title="Hiçbir şey olmazsa: pasiflik">
        <p>
          1 dakika boyunca tuş olmazsa hakem maçı durdurur. Flörede beyaz lamba yanması da bu süreyi yeniden başlatır.
          FIE’nin Aralık 2026 kitabına göre:
        </p>
        <ul>
          <li><strong>İlkinde</strong> iki sporcu da kırmızı pasiflik kartı görür; ikisinin de hanesine 1 sayı yazılır.</li>
          <li>
            <strong>İkincisinde</strong> maç biter. Önde olan kazanır; skor eşitse yarışmaya daha iyi sıradan başlayan
            sporcu kazanır.
          </li>
          <li>Pul maçında 4–4, eleme maçında 14–14 iken bu kart gösterilmez.</li>
        </ul>
        <p>
          Bu kart öteki kartlarla toplanmaz. Kural son yıllarda birkaç kez değişti; yarışmadan önce antrenörüne sor.
        </p>
      </Section>

      <Section title="Karara itiraz edilir mi?">
        <p>
          Hakemin <strong>gördüğüne</strong> itiraz edilmez: “Bence parat vardı” demek sonuç getirmez, sarı kart
          getirebilir. Kuralın yanlış <strong>uygulandığını</strong> düşünüyorsan saygıyla ve hemen, yeni tuş başlamadan
          sorabilirsin.
        </p>
        <p>
          İlgili: <Link href="/eskrim/flore">Flöre</Link> · <Link href="/eskrim/kilic">Kılıç</Link> ·{" "}
          <Link href="/eskrim/paratlar">Paratlar</Link>
        </p>
      </Section>
    </Rehber>
  );
}

function Ornek({ n, durum, karar, children }: { n: number; durum: string; karar: string; children: ReactNode }) {
  return (
    <div className="rounded-md border border-line px-4 py-3">
      <p><strong>{n}.</strong> {durum}</p>
      <p className="mt-1.5"><strong>{karar}</strong> {children}</p>
    </div>
  );
}
