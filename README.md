# Project Engarde

Eskrim temalı, metin-tabanlı kariyer ve yönetim simülasyonu (Hattrick / Championship
Manager tarzı). Oyuncu bir eskrimci yaratır ve yıllar süren kariyerini yönetir.

> 🟢 **Canlı (test haftası):** https://www.lotpgame.com — arkadaşlarla ortak dünya testi.
> Her sayfada sağ altta **💬 Bildir** butonu var (hata/fikir). Bildirimler gizli-anahtarlı
> panoda toplanır: `/geribildirim?key=…` (anahtar Vercel env `FEEDBACK_ADMIN_KEY`).
> Canlı kontrol için iki test hesabı: `/api/test-login` (Vercel env `TEST_LOGIN_KEY`; yoksa kapalı).
> Sunucu bölgesi `vercel.json` → `fra1` (Frankfurt); Neon veritabanıyla AYNI bölgede kalmalı, yoksa sayfalar yavaşlar.

- **Yol haritası / teknik plan:** [`docs/ROADMAP.md`](docs/ROADMAP.md) — nasıl ve hangi
  sırayla inşa ediliyor (mimari kararlar + M0–M8 aşamaları).
- Çalışma kuralları ve mimari: [`CLAUDE.md`](CLAUDE.md)
- Ekonomi & para kazanma planı (Denar, monetization): [`docs/EKONOMI.md`](docs/EKONOMI.md)
- Gerçek-zamanlı çok-oyunculu turnuva tasarımı (256+ oyuncu, tek gerçeklik): [`docs/TURNUVA_MULTIPLAYER.md`](docs/TURNUVA_MULTIPLAYER.md)
- Değişiklik geçmişi: [`CHANGELOG.md`](CHANGELOG.md)
- Arayüz tasarım sistemi ("Pist Konsolu" — renk, ikon, navigasyon kuralları):
  [`docs/tasarim/pist-konsolu.md`](docs/tasarim/pist-konsolu.md)
- Şenlik katmanı / görsel & etkileşim şartnameleri (Yusuf): [`docs/GORSEL_ETKILESIM.md`](docs/GORSEL_ETKILESIM.md) —
  #2 kutlama efektleri (tuş "+1", beyaz lamba, madalya konfetisi, şampiyonluk katmanı), #3 kupa vitrini + kariyer
  zaman çizgisi ve #4 Bugün ekranı cilası (büyük profil, yetenek radarı, ışıltı, son başarılar) uygulandı
- Katkı kuralları (branch + PR, canlı veri koruma): [`CONTRIBUTING.md`](CONTRIBUTING.md) ·
  bilinen riskler: [`docs/ROADMAP.md`](docs/ROADMAP.md) §H
- Tam tasarım dokümanları: [`docs/gdd/`](docs/gdd/) (GDD, 26 bölüm)

---

## Teknoloji

TypeScript · Next.js 16 (React 19, App Router) · Tailwind CSS · ESLint · Vitest
Veritabanı: SQLite (geliştirme) → PostgreSQL (multiplayer fazı), **Prisma 7 ORM** ile
(SQLite için `better-sqlite3` driver adapter).

## Kurulum ve çalıştırma

Önkoşul: **Node.js** (kuruldu — v24.19.0). Yeni bir terminalde `node --version` sürüm
yazdırmalı. (Not: Node winget ile kurulduğu için, kurulumdan önce açılmış terminaller
PATH'i görmez — terminali/Claude Code'u bir kez yeniden başlatmak yeterli.)

İlk kurulumda `.env` gerekir: `cp .env.example .env` (SQLite yolu hazır gelir).

```bash
npm install       # bağımlılıkları kur (+ prisma client'ı otomatik üretir)
npm run db:migrate  # veritabanı şemasını uygula (ilk sefer / şema değişince)
npm run dev       # geliştirme sunucusu → http://localhost:3000
npm run build     # production build
npm run lint      # ESLint
npm test          # Vitest testleri (249) — CI her PR'da lint + test + build çalıştırır
npm run sim       # başsız denge raporu (combat/gelişim/turnuva/sakatlık)
npm run db:studio # veritabanını görsel incele (Prisma Studio)
npm run db:backup # veritabanının zaman damgalı yedeğini al
```

### Offline canlı turnuva testi (prod verisine dokunmadan)

Canlı turnuva akışını (pul → eleme → podyum) yerelde, ayrı bir SQLite DB + hızlandırılmış
dünya saatiyle iterasyonla denemek için (Vercel/Neon prod'a dokunmaz):

```bash
# 1) Şema sağlayıcısını geçici olarak sqlite yap: prisma/schema.prisma → datasource provider = "sqlite"
# 2) Yerel DB'yi kur + client'ı sqlite'tan üret:
DATABASE_URL="file:./prisma/dev-local.db" npx prisma db push
DATABASE_URL="file:./prisma/dev-local.db" npx prisma generate
# 3) Hızlı dünya saatiyle sunucuyu başlat (örn. 1 oyun günü = 36 sn; epoch = Cmt 17:00 GMT = etkinlik anı):
DATABASE_URL="file:./prisma/dev-local.db" WORLD_MS_PER_DAY=36000000 \
  WORLD_EPOCH_MS=$(node -e 'console.log(Date.now()-207000000)') npm run dev
```

> ⚠️ **Commit öncesi geri al:** `datasource provider` tekrar `postgresql` yapılır ve `npx prisma generate`
> çalıştırılır (Prisma 7'de driver adapter ile şema sağlayıcısı eşleşmek zorundadır — postgres client sqlite
> adapter ile, ya da tersi, çalışmaz). `prisma/dev-local.db` `.gitignore`'dadır; commit'e girmez.

## Proje yapısı

Şu an standart Next.js iskeleti (`src/app/`). Engine'ler eklendikçe hedeflenen yapı:

```
src/
  engine/     # saf simülasyon mantığı (I/O yok) — Player, Skill, Combat, Ranking...
  db/         # veritabanı erişimi (Prisma)
  server/     # engine ↔ DB orkestrasyonu (API, günlük döngü)
  app/        # Next.js arayüzü (React ekranları)  ← şu an burada
scripts/      # başsız dengeleme simülasyonları
tests/        # Vitest testleri
docs/gdd/     # tasarım dokümanları (26 bölüm)
```

## Yol haritası (özet)

GDD'nin engine öncelik sırasıyla ilerlenir: **Player → Skill → Trait → Psychology →
Coach → Club → Training → Equipment → Tournament → Combat → Probability → Ranking →
Economy → Memory → AI.** V1 hedefi: uçtan uca çalışan kariyer döngüsü.

Ayrıntılı aşamalar ve güncel durum: [`docs/ROADMAP.md`](docs/ROADMAP.md).

✅ **M0 — Altyapı** ve ✅ **M1 — Dikey dilim** tamam. Oyun artık uçtan uca oynanabilir:
oyuncu oluştur → antren yap (gün ilerler) → 8 kişilik turnuvaya katıl → maç sonuçlarını
metinle izle → kategori ranking'inde yerini gör. Kariyer veritabanında saklanır (kaldığın
yerden devam). `npm run dev` → http://localhost:3000.

✅ M2, ✅ M3 ve ✅ **M4 — Quarter Ranking + uluslararası + milli takım** tamam. Oyun artık
**hafta/quarter takvimiyle** ilerliyor (12 hafta = 1 oyun yılı): her hafta İl/Open (+ çift
haftalarda Türkiye) turnuvaları; Satellite/Grand Prix ilk 16'ya, Avrupa/Dünya Kupası
**milli takıma (ilk 4)** davetli. Quarter Ranking quarter sonunda sıfırlanır, yaş +1 ilerler.

✅ M5 ve ✅ **M6 — Gelişim çevresi** tamam: **Trait** (karakter), **Psychology** (moral/
motivasyon/özgüven/stres), **Coach/Club** (antrenman kalitesi + koç uzmanlığı), **Equipment**
(ekipman seviyesi), **Economy** (turnuva ödülü, para, ekipman yükseltme) — hepsi antrenman
verimine ve maç gücüne modifier olarak bağlı.

🎉 **V1 TAMAMLANDI (sürüm 1.0.0)** — M0'dan M8'e uçtan uca çalışan kariyer döngüsü:
oyuncu oluştur → haftalık antrenman planı (kondisyon/sakatlık) → gerçek FIE turnuvaları
(pul + eleme) → Quarter Ranking + milli takım → gelişim çevresi (trait/psikoloji/kulüp/
koç/ekipman/ekonomi) → canlı AI dünyası + başarılar & kariyer geçmişi. **76 test.**

🛠️ **V1 sonrası oynanış iyileştirmeleri** (playtest, bkz. [`docs/NOTLAR.md`](docs/NOTLAR.md)):
şehir seçimi → kulüp; fiziksel yapı (boy/kulaç/bacak/kilo/el); **canlı maç izleme** (CM tarzı);
**turnuva kayıt → bekle → oyna akışı** — "Katıl" ile kaydolursun, tek **"Haftayı İlerle"**
düğmesi zamanı sürer ve turnuva haftası gelince seni turnuva ekranına götürür (online'da bunu
sunucu saati yapar); **canlı turnuva** — gerçek zamanlı, **maç-maç sıralı** akış: pul maçları
teker teker açılır, **her maçın kendi taktiği** (ofansif/dengeli/defansif, skill+trait ile
etkileşir), eleme tur tur; turnuva-içi gerçekçi saat, kariyer saati turnuva boyunca durur;
panelde **kondisyon** (dolu başlar, azalır) ve tüm göstergeler %'li; terim **"pul"** (poule);
**mobil öncelikli arayüz** — üstte ad + avatar, gizli/açılır **☰ menü** (Profil / Antrenman /
Turnuvalar / Klasman / Kulüp / Ekipman / Geçmiş sayfaları); **gün-bazlı zaman** — Q=1 oyun yılı,
12 ay (H1–H12), her ay 7 günlük sabit program (Pazar ulusal şampiyona · diğer günler antrenman · uluslararası
yılda 1; kıta şampiyonası U14+, diğerleri U17+); alt çubuktan **İlerle** (antrenmanları uygular, turnuva gününde durur) → **Katıl / Geç**
(Geç = o gün planındaki antrenman/dinlenme); **7 günlük antrenman planı** (her güne antrenman veya
**Dinlenme**); **kondisyon Dayanıklılık'a bağlı** — kademeli toparlanma (her sabah %100 değil), fit
sporcu maçta az yorulur/çabuk toparlar; makul planla maça ~%80+ girilir, üst üste ağır antrenman+turnuva
kondisyonu düşürür ve sakatlık riskini artırır (dinlenme gerçek kaldıraç); Turnuvalar **aylık takvim**;
**Klasman** (kategori sıralaması + kulüpler + yaş/cinsiyet/silah filtresi); **botlar kendi ulusal şampiyonalarını oynar**
(18 ülke; klasman + milli takım hep dolu, günlük cron `/api/world`); **herkese açık eskrim rehberi** (`/eskrim`, 8 sayfa) ve **haberler** (`/haberler`); **telefon bildirimleri** (maç teklifi, şampiyona, hediye, reklam; Ayarlar'dan konu konu kapanır, saatlik cron `/api/bildirim`); kulüplerde **2 antrenör**
(farklı uzmanlık); sakatlık **gün** cinsinden;
**yaş-kategori ilerlemesi** (U10→U12→…→Senior, saha rakip kadrosuyla birlikte atlar);
**tuş-tuş maç anlatımı** — her sayı silaha uygun eskrim terimiyle ayrı satırda; **zamanlı atak
eventleri** yaşa göre (U10 tek zamanlı → üst kategoride çift/3-4 zamanlı feint dizileri);
**periyot sistemi** — eleme maçları 3×3 dk, her devre arası taktik değişir, epe 3. periyoda sarkar,
beraberlikte altın tuş (la belle, FIE); **tuş sayısı yaşa göre, federasyonun ölçüsüyle**: U10 pul 4, eleme 8 (2×2 dk) · U12 pul 5, eleme 10 (2×3 dk) · U14+ 5 ve 15 (3×3 dk); periyot süreyle biter (kılıçta ilk periyot hedefin yarısında da biter, FIE), kalan süre skorun altında geri sayar ve tuşta durur, pul maçı en çok 3 dk;
**tek ekran turnuva** (24.12: üstte Kura → Pul → Klasman → Eleme → Sonuç yolu ve "Çık", solda Pist · Pul ·
Klasman · Çatal; Pist'te maç 2D sahnede sesli akar (sağ üstten aç/kapa), solak hakemin solunda durur) — sekmeler
turnuva ilerledikçe **kilitli açılır**, geçmiş bölümler serbest gezilir, gelecek bölümler kilitli olduğu
için **spoiler yok** (elemede yalnız o turun kurası + senin maçın; tam çatal turnuva bitince Geçmiş'te);
**pul kağıdı** ilk maçtan sonra açılır ve **canlı dolar** (yalnız senin pulun), **pul maçları** sekmesi
tüm maçları sabit listeler (oynanan/sıradaki/kilitli), **klasman** gerçek pul klasmanı gibi G-M/averaj/tuş
gösterir; maç bitince **"Sonuçlar işleniyor…"** beklemesi sonrası ilgili sekme otomatik açılır (geri sayım
sayısı gösterilmez); **antrenman açıklamaları** (hangi antrenman neyi geliştirir)
ve **antrenman sonrası haber kartı** (skill kazanımı + kondisyon/keskinlik değişimi);
**geçmiş turnuvalar** Kariyer Geçmişi'nden yeniden izlenebilir; **görsel cila** (Profil kimlik afişi,
kartlar) sürüyor; **her sayfaya temalı tam-sayfa arka plan** (Champ Manager tarzı; `ArenaPage` bileşeni +
`public/img/bg-*.webp`, her sayfanın anlamına göre özgün görsel); **oyun yalnız yatay oynanır** (app
kararı; dik tutunca "telefonu yan çevir" uyarısı — `RotateGate`; **Instagram/TikTok iç tarayıcısından** gelen —
ekranı döndüremeyen — kullanıcıya bunun yerine "Oyunu tarayıcıda aç" + linki kopyala yönlendirmesi, `OpenInBrowserGate`);
**Ayarlar sayfası** (dil/ses/kariyer) + **tam 9 dil desteği** (TR/EN/DE/FR/ES/IT/RU/PT/ZH;
arayüz + maç anlatımları + hata mesajları; cookie tabanlı, oluşturma ekranından seçilebilir);
**ekipman yaşam döngüsü** (bedava başlangıç takımı, beden/büyüme, dayanıklılık + yavaş yıpranma/kırılma, dolap + market,
yedekler, çöp at); **dostluk maçı** (aynı il + aynı silahtan sporcuya teklif: 1 Đ, günde 3, yaş ve cinsiyet fark etmez, eleme formatı 8/10/15 tuş, yalnız antrenman tecrübesi; tam ekran **2D pistte periyot periyot** oynanır, her periyottan önce taktik seçilir, bitmeden çıkılmaz; sporcular kendi boyu ve kategorisinin kılıç numarasıyla çizilir; uç, anlatımda geçen hedefe değer, tuş aralarında ayak oyunu vardır);
**hayat & malzeme olayları** (haftada dengeli 1 olumlu + 1 olumsuz; harçlık/kırılma; süreli
fırsatlar); **monetization** — Market'teki "Denar Kazan & Al" köşesinde **ödüllü reklam** (+2 Denar, günde 3) +
**Denar paketleri** (lansmanta Stripe'a bağlanır). İlke: ödeyen daha güçlü olmaz, yalnız kesintisiz oynar (pay-to-win yok);
**oyun logosu** ("Legends of the Piste" amblemi — `public/img/logo.png`): giriş hero'su + masaüstü sidebar başlığı,
telefon/PWA ikonları + favicon logodan üretilir (link önizleme görseli `opengraph-image.tsx`'ten);
**kulüp tesis büyümesi** (`src/engine/club.ts`): tesis kalitesi, kulübün **gerçek oyuncu** sayısı ve **başarı
oranına** göre canlı hesaplanır (taban 30 + üye×1.5 + başarılı mezun×4 × oran; botlar sayılmaz); **antrenör kalitesi**
tesisi takip eder — tesis +%20 artıp 1 hafta sabit kalınca antrenörler yenilenir (yeni isim, yetenek = tesis).

**🎯 V2 — Çok Oyunculu / Ortak Dünya (asıl hedef, başladı):** Tüm dünyadaki eskrimciler tek paylaşılan
dünyada, aynı turnuvalarda karşılaşır (asenkron/Hattrick: sunucu oynatır, sen replay izlersin). Aşamalar
[`docs/ROADMAP.md`](docs/ROADMAP.md) §B2: **M9** kimlik + kalıcı DB (User + `Player.userId`, AI ortak;
Postgres) → **M10** ortak dünya + sunucu saati → **M11** ortak turnuva simülasyonu + klasman → **M12**
ölçek/servis. **İlerleme:** M9.1 (kimlik/veri sahipliği), M9.2 (telefonla giriş — auth yönü Google+IP'ye
dönecek), M10 (ortak dünya saati — GMT, etkinlik 17:00 GMT — + turnuva kaydı/önceden taktik), M11 (ortak
turnuva + klasman) yapıldı. **Gerçek-zamanlı çok-oyunculu turnuva (B):** Faz 0-4 canlıda (sunucu-otoriteli,
tek gerçeklik; 06.10'dan beri kilitli çizelgeyle TUR TUR çözüm, tur aralarında taktik penceresi, 4 sn'de bir
yenilenen canlı panel, kilitli/tekrarlanabilir tur çözümü, taktik doğrulama + istek sınırı + olay kaydı,
256 kişilik başsız test). Şenlik katmanı: kutlama efektleri (GORSEL #2) ve kupa vitrini + kariyer zaman çizgisi
(#3) ve Bugün ekranı cilası (#4: büyük profil, yetenek radarı, ışıltı, son başarılar) dal + PR'da, yayına Yusuf alır.
Sıradaki: M12 (ölçek/servis).

Diğer derinlik maddeleri (§G backlog): AI'ların bağımsız turnuvaları + emeklilik/yeni nesil,
gelişmiş taktik (counter/pressure).
