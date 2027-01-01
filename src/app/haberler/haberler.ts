export interface Haber {
  slug: string;
  /** Yayın günü (YYYY-AA-GG). */
  date: string;
  title: string;
  summary: string;
  body: { heading?: string; text?: string; list?: string[] }[];
}

/** Oyun haberleri — en yenisi üstte. Yalnız oyuncuyu ilgilendiren şeyler; oyuncu adı yazılmaz (çoğu çocuk). */
export const HABERLER: Haber[] = [
  {
    slug: "macta-sure-sayaci",
    date: "2027-01-01",
    title: "Maçta artık süre işliyor",
    summary: "Skorun altında periyodun kalan süresi geri sayıyor. Süre biterse önde olan kazanır.",
    body: [
      { text: "Gerçek pistte herkesin gözü iki yerdedir: skor ve saat. Artık bizim maçlarda da saat var. Saat hızlandırılmış akar. Tuş olunca durur, eskrimciler garda dönünce yeniden işler." },
      {
        heading: "Süreler",
        list: [
          "Pul maçı: en çok 3 dakika.",
          "Eleme ve dostluk maçı: U10’da 2 dakikalık 2 periyot, U12’de 3 dakikalık 2 periyot, daha büyüklerde 3 dakikalık 3 periyot.",
          "Periyot süre dolunca biter. Biri maçın tuş sayısına ulaşırsa maç o anda biter.",
          "Kılıç çok hızlı olduğu için ilk periyot, biri yarıya ulaşınca da biter: U10’da 4, U12’de 5, daha büyüklerde 8 tuş.",
        ],
      },
      { heading: "Süre bitti, skor eşit", text: "Bir dakika daha oynanır ve ilk tuş kazandırır. O dakikada tuş olmazsa, başta çekilen kurada öncelik kimdeyse o kazanır." },
    ],
  },
  {
    slug: "telefona-bildirim",
    date: "2026-12-26",
    title: "Oyun kapalıyken de haberin olsun",
    summary: "Maç teklifi, şampiyona günü, sonuç ve hediye artık telefonuna bildirim olarak geliyor.",
    body: [
      { text: "Bir arkadaşın sana dostluk maçı teklif etti ama oyunu açmadığın için görmedin. Artık böyle olmayacak: izin verirsen haber telefonuna gelir." },
      {
        heading: "Neler haber verilir?",
        list: [
          "Sana gelen maç teklifi ve kabul edilen teklifinin sonucu",
          "Yarınki şampiyonaya kayıt, şampiyona günü ve son bir saat",
          "Biten şampiyonadaki derecen ve milli takım haberi",
          "Hediyeler, sakatlıktan iyileşme, yeni yaş ve yeni sezon",
        ],
      },
      { heading: "Gece rahatsız etmez", text: "Senin saatinle akşam 21.00 ile sabah 08.00 arasında bildirim gitmez. Aynı haber iki kez gelmez." },
      { heading: "Nasıl açılır?", text: "Oyunda Ayarlar’a gir, Bildirimler’i aç. İstemediğin konuyu tek tek kapatabilirsin. iPhone’da önce oyunu ana ekrana eklemen gerekir; bu Apple’ın kuralıdır ve ekranda adım adım anlatılır." },
    ],
  },
  {
    slug: "salon-ve-mac-sesleri",
    date: "2026-12-26",
    title: "Salonun sesi geldi",
    summary: "Seyirci uğultusu, kılıç sesleri, tuş cihazı ve alkış. Maçlar artık sessiz değil.",
    body: [
      { text: "Şampiyona günü bir spor salonuna girdiğini düşün: uzak pistlerden kılıç sesleri gelir, cihazlar öter, tribün uğuldar. Turnuva ve dostluk maçı ekranlarına bu havayı ekledik." },
      {
        heading: "Pistte ne duyarsın?",
        list: [
          "Ayak sesi ve hamle",
          "Paratta kılıcın kılıca çarpması",
          "Tuşta cihazın sesi; flörede beyaz lambanın sesi ayrıdır",
          "Tuştan sonra alkış, maç bitince tezahürat",
        ],
      },
      { heading: "Sessiz oynamak istersen", text: "Maç ekranının sağ üstündeki düğmeyle ya da Ayarlar’dan sesi kapatabilirsin. Başka bir uygulamaya geçince ses kendiliğinden susar. Sürekli çalan bir müzik yok." },
    ],
  },
  {
    slug: "sampiyonalar-pazar-gunu",
    date: "2026-12-25",
    title: "Şampiyonalar pazar gününe taşındı",
    summary: "Ulusal şampiyona artık her pazar 17.00 GMT’de. İlki 3 Ocak 2027’de.",
    body: [
      { text: "Perşembe akşamı ödev ve antrenman demek. Bu yüzden ulusal şampiyonayı pazar gününe aldık. Saat 17.00 GMT, Türkiye’de 20.00." },
      {
        heading: "Yeni takvim",
        list: [
          "Ulusal şampiyona: her pazar, 17.00 GMT. İlki 3 Ocak 2027.",
          "Uluslararası turnuvalar: cumartesi günleri.",
          "31 Aralık’ta turnuva yok. O güne kaydolanların Denar’ı geri verildi.",
        ],
      },
      { heading: "İl ve Open turnuvaları kalktı", text: "Onların yerine herkesin buluştuğu tek bir haftalık şampiyona var. Hafta içinde maç yapmak isteyenler için dostluk maçı geldi." },
      { heading: "Avrupa Şampiyonası U14’ten başlıyor", text: "Avrupa ve öteki kıta şampiyonalarına artık U14 milli takımları da katılabilir. Öteki uluslararası turnuvalar U17’den başlar. Ülke klasmanında ilk 4’e giren sporcu milli takıma seçilir." },
    ],
  },
  {
    slug: "yilbasi-hediyesi",
    date: "2026-12-25",
    title: "Yılbaşı hediyen çantanda",
    summary: "10 Ocak’a kadar oyuna gir, hediyeni aç; bütün malzemen yenilensin.",
    body: [
      { text: "Yeni yıla yıpranmış eldivenle girilmez. Oyuna girdiğinde açılan pencerede “Hediyemi Aç” düğmesine bas: çantandaki bütün malzeme yenilenir." },
      { list: ["Herkes bir kez alabilir.", "Son gün 10 Ocak 2027.", "Ücretsizdir; Denar harcamazsın."] },
      { text: "Malzemenin ömrünü de uzattık. Eskisi kadar çabuk yıpranmıyor ve maç günü kırılma olasılığı düştü." },
    ],
  },
  {
    slug: "dostluk-maci",
    date: "2026-12-24",
    title: "Arkadaşına maç teklif et",
    summary: "Pazarı bekleme: aynı ildeki ve aynı silahtaki oyunculara dostluk maçı teklif edebilirsin.",
    body: [
      { text: "Kulüp sayfasından bir sporcu seç ve “Maç teklif et”e bas. Kabul ederse maç hemen açılır." },
      {
        heading: "Kurallar",
        list: [
          "Rakibin seninle aynı ilde ve aynı silahta olmalı.",
          "Yaş ve cinsiyet fark etmez. Kız ve erkek sporcular birbirine teklif atabilir.",
          "U10’da 8 tuş ve 2 periyot, U12’de 10 tuş ve 2 periyot, daha büyüklerde 15 tuş ve 3 periyot oynanır. Yaşlar farklıysa küçüğün kuralı geçerlidir.",
          "Teklif 1 Denar’dır; kabul edilmezse geri gelir. Günde en çok 3 dostluk maçı.",
        ],
      },
      { heading: "Periyot arasında taktik", text: "Her periyottan önce 10 saniyen var: Atak, Dengeli ya da Defans. Rakibini izle ve planını değiştir. Maç başladıysa bitene kadar pisttesin; gerçek eskrimde de yarıda bırakılmaz." },
      { text: "Kulübünde rakip bulamazsan her gün değişen iki antrenman partneri seni bekler." },
    ],
  },
  {
    slug: "maclar-artik-pistte",
    date: "2026-12-24",
    title: "Maçlar artık pistte oynanıyor",
    summary: "Yazıyla anlatılan her hareketi artık çizilmiş iki eskrimci canlandırıyor.",
    body: [
      { text: "Oyunumuz maçı hep yazıyla anlattı: kim hücum etti, kim parat yaptı, tuş nereye geldi. Şimdi bu cümleleri piste taşıdık. Yazıda “bileğe ripost” geçiyorsa uç gerçekten bileğe gider." },
      {
        heading: "Dikkat edersen göreceklerin",
        list: [
          "Flöre, epe ve kılıç sporcuları kendi silahları ve giysileriyle çizildi.",
          "Paratlar numarasına göre ayrı: 4, 6, 7, 8 ve kılıçta 5.",
          "Solak sporcu sağlak rakiple karşılaşınca ekranda hep solda durur; gerçek maçta da hakemin solundadır.",
          "Maç başlamadan ve periyot aralarında eskrimciler kılıcını indirip nefes alır.",
        ],
      },
      { heading: "Turnuva tek ekranda", text: "Kura, pul, klasman, eleme ve sonuç artık aynı ekranda. Maçın başlayınca ekran kendiliğinden piste döner. Elensen bile o an oynanan maçları izleyebilirsin." },
      { text: "Paratları gerçekten merak ettiysen rehberimizde çizimlerle anlattık." },
    ],
  },
];

export const haberBul = (slug: string) => HABERLER.find((h) => h.slug === slug);

export const haberTarihi = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
