import type { Metadata } from "next";
import Link from "next/link";
import { Cizimler, Rehber, Section } from "../parts";

export const metadata: Metadata = {
  title: "Eskrimde Paratlar: 4, 6, 7, 8 ve Kılıçta 5 · Legends of the Piste",
  description: "Parat nedir, hangi numara nereyi korur, parattan sonra ripost nasıl yapılır? Flöre, epe ve kılıç için çizimli anlatım.",
  alternates: { canonical: "/eskrim/paratlar" },
};

export default function ParatlarPage() {
  return (
    <Rehber title="Paratlar" sub="Hangi numara nereyi korur?" path="/eskrim/paratlar">
      <p className="mt-6">
        <strong>Parat</strong>, rakibin hücumunu kendi kılıcınla durdurmaktır. Paratların numarası vardır, çünkü antrenör
        “dört!” dediğinde elin nereye gideceği tek kelimeyle anlaşılmalıdır.
      </p>

      <Section title="Önce dört bölge">
        <p>
          Hedefini, elinin durduğu yerden dörde böl: <strong>yukarı ve aşağı</strong>, <strong>iç ve dış</strong>. Dış
          taraf silahlı kolunun tarafıdır; iç taraf göğsünün öteki yanıdır. Sağlak sporcuda iç taraf soldur, solakta
          sağdır. Her temel parat bu dört bölgeden birini kapatır.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[15px] [&_td]:border [&_td]:border-line [&_td]:px-3 [&_td]:py-2 [&_th]:border [&_th]:border-line [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:text-ink">
            <thead>
              <tr><th></th><th>İç taraf</th><th>Dış taraf</th></tr>
            </thead>
            <tbody>
              <tr><th>Yukarı</th><td><strong>Parat 4</strong></td><td><strong>Parat 6</strong></td></tr>
              <tr><th>Aşağı</th><td><strong>Parat 7</strong></td><td><strong>Parat 8</strong></td></tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Cizimler
        items={[
          { src: "f-r/FOIL-L/parat4", alt: "Flörede parat 4", text: "Parat 4: el içe gider, uç yukarıda kalır. Göğse gelen hücumu kapatır." },
          { src: "f-r/FOIL-L/parat6", alt: "Flörede parat 6", text: "Parat 6: el dışa gider, uç yukarıda kalır. Silahlı kol tarafını kapatır." },
          { src: "f-r/FOIL-L/parat7", alt: "Flörede parat 7", text: "Parat 7: uç aşağı iner, el içe gider. Karnın iç tarafını kapatır." },
          { src: "f-r/FOIL-L/parat8", alt: "Flörede parat 8", text: "Parat 8: uç aşağı iner, el dışa gider. Böğür tarafını kapatır." },
        ]}
      />
      <p className="mt-3 text-[14px] text-steel">
        Yandan bakınca 4 ile 6, 7 ile 8 birbirine benzer. Aradaki fark, elin içe mi dışa mı gittiğidir.
      </p>

      <Section title="Kılıçta bir tane daha: parat 5">
        <p>
          Kılıçta baş da hedeftir ve kesme yukarıdan gelir. <strong>Parat 5</strong> bunun içindir: el yukarı kalkar,
          namlu başın üstünde yana doğru uzanır. Flöre ve epede yukarıdan kesme olmadığı için bu parata gerek duyulmaz.
        </p>
      </Section>
      <Cizimler
        items={[
          { src: "f-r/SABRE-L/parat5", alt: "Kılıçta parat 5", text: "Parat 5: başa inen kesmeyi durdurur." },
          { src: "f-r/SABRE-L/parat4", alt: "Kılıçta parat 4", text: "Kılıçta parat 4: göğse ve iç yanağa gelen kesmeyi kapatır." },
        ]}
      />

      <Section title="Parattan sonra: ripost">
        <p>
          Parat tek başına sayı getirmez. Sayıyı, parattan hemen sonra yaptığın karşı vuruş getirir; adı{" "}
          <strong>riposttur</strong>. Flöre ve kılıçta parat yapınca hak sana geçer, ama kural kitabı ripostun{" "}
          <strong>duraksamadan</strong> yapılmasını ister. Bekleyen sporcunun hakkı geri gider.
        </p>
        <ul>
          <li><strong>Doğrudan ripost:</strong> Paratı yaptığın taraftan düz gidersin. En hızlısıdır.</li>
          <li><strong>Degajeli ripost:</strong> Rakip o tarafı kapatırsa ucunu altından geçirip öteki taraftan dokunursun.</li>
          <li><strong>Kupeli ripost:</strong> Aynı şeyi rakibin ucunun üstünden geçerek yaparsın.</li>
          <li><strong>Temaslı ripost:</strong> Rakibin namlusunu bırakmadan üzerinden kayarsın. Epede özellikle işe yarar.</li>
        </ul>
      </Section>

      <Section title="Epede paratın farkı">
        <p>
          Epede öncelik kuralı yoktur. Paratı yapıp rakibin kılıcını bırakırsan rakip sana yine dokunabilir ve çift tuş
          olur. Bu yüzden epeciler, paratı kılıcı kontrol ederek bitirmeye çalışır. Bkz. <Link href="/eskrim/epe">Epe</Link>.
        </p>
      </Section>

      <Section title="Evde yapılabilecek üç çalışma">
        <ol>
          <li><strong>Kılıçsız el:</strong> Gardda dur, biri numara söylesin, elini o bölgeye götür. Omzunu oynatma.</li>
          <li><strong>Yavaş, sonra hızlı:</strong> 4–6–4–6 git gel. El her seferinde aynı yerde dursun, daha uzağa gitmesin.</li>
          <li><strong>Parat ve kol:</strong> Her numaradan sonra kolunu uzat. Paratla ripostu tek hareket gibi öğren.</li>
        </ol>
        <p>Kılıçla çalışma yalnız salonda, maskeyle ve antrenör gözetiminde yapılır.</p>
      </Section>
    </Rehber>
  );
}
