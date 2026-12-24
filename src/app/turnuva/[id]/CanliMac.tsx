"use client";

/**
 * Maç gösterimi iki kipte:
 * - Canlı (past=false, autoPlay): maç o an oynanıyor — anlatım satır satır gecikmeyle akar (GDD 18.54).
 *   `instantThrough` ile ÖNCEKİ periyotlar anında görünür, yalnız O ANKİ periyot animasyonla akar →
 *   sayfa tazelenince "baştan sarma" olmaz (yeni periyot geldikçe oraya atlar). Kontrol yok (otomatik).
 * - Geçmiş (past=true): maç bitmiş — skor doğrudan görünür; "Skor detayı" ile tuş-tuş döküm açılır.
 * Taraf renkleri eskrim cihazı gibi: A = sol = kırmızı, B = sağ = yeşil (iyi/kötü anlamı yok).
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { t, type Locale } from "@/i18n";
import { Icon } from "@/app/ui/Icon";
import { ScoreBug } from "@/app/ui/ScoreBug";
import { whiteLampSide } from "@/app/ui/liveBand";
import { PistSahnesi } from "../canli/PistSahnesi";
import type { FencerLook } from "../canli/sahne";
import { LogLines, SideScore, lastRevealedScore, periodBand, scoringSide } from "../canli/matchParts";

export interface CanliMacProps {
  aName: string;
  bName: string;
  scoreA: number;
  scoreB: number;
  log: string[];
  autoPlay?: boolean; // canlı ekranda o an oynanan maç kendiliğinden akar
  past?: boolean; // geçmiş/bitmiş maç → canlı izleme yerine skor + açılır detay
  afterDone?: ReactNode; // animasyon bitince gösterilir (ör. "pul sonuçlarını gör" paneli — spoiler önler)
  instantThrough?: number; // bu indeksten öncesi anında görünür (yalnız o anki periyodu animasyonla göster)
  youSide?: "left" | "right"; // oyuncu hangi tarafta (SEN etiketi); verilmezse etiket yok
  locale?: Locale;
  scene?: { left: FencerLook; right: FencerLook }; // verilirse 2D pist sahnesi; skor/yazı tuş değince açılır
  // #51: SUNUCU-ZAMAN senkronu. Üçü de verilirse animasyon mount'tan değil sunucu saatinden sürer:
  // reveal = floor + ((now−playStart)/animMs)×kalan satır. Pure fonksiyon → tazeleme/remount baştan sardırmaz,
  // biten maç (now ≫ playStart+animMs) anında tam açılır (replay/asılı yok), sonuç oynama bitene dek sızmaz.
  serverNow?: string; // ISO — sunucu "şimdi"si (saat farkı düzeltmesi)
  playStartAt?: string; // ISO — bu parçanın (maç/periyot) oynanmaya başladığı sunucu anı
  animMs?: number; // parçanın animasyon süresi (gerçek ms; dünya saati kısaysa kısa)
}

export function CanliMac({
  aName,
  bName,
  scoreA,
  scoreB,
  log,
  autoPlay = false,
  past = false,
  afterDone,
  instantThrough = 0,
  youSide,
  locale = "tr",
  scene,
  serverNow,
  playStartAt,
  animMs,
}: CanliMacProps) {
  const live = !past;
  const floor = autoPlay ? Math.min(instantThrough, log.length) : 0;
  const animatingLines = Math.max(1, log.length - floor);

  // #51: sunucu-zaman senkronu etkin mi? (canlı podyum maçı — playStart + animMs verildiğinde)
  const synced = live && autoPlay && playStartAt != null && animMs != null;
  const [detail, setDetail] = useState(false);

  // — Sunucu-zaman kipi —: reveal = sunucu "şimdi"sinin saf fonksiyonu (mount'tan bağımsız). skew ile sunucuya
  // hizalanır; `nowMs` yalnız interval'de güncellenir (render'da Date.now() ÇAĞIRMAYIZ → saf). Kaynak gerçek
  // sunucu zamanı olduğu için remount/tazeleme baştan sardırmaz; biten maç anında tam açılır.
  const skewRef = useRef(0);
  useEffect(() => {
    if (serverNow) skewRef.current = new Date(serverNow).getTime() - Date.now();
  }, [serverNow]);
  const [nowMs, setNowMs] = useState<number | null>(null);
  useEffect(() => {
    if (!synced) return;
    const sync = () => setNowMs(Date.now() + skewRef.current);
    sync();
    const id = setInterval(sync, 200);
    return () => clearInterval(id);
  }, [synced]);
  const syncedRevealed = (): number => {
    if (nowMs == null) return floor; // ilk kare: skew/interval henüz çalışmadı → sadece önceki periyotlar
    const start = new Date(playStartAt!).getTime();
    const progress = animMs! <= 0 ? 1 : Math.max(0, Math.min(1, (nowMs - start) / animMs!));
    return Math.min(log.length, floor + Math.ceil(progress * animatingLines));
  };

  // — Eski (mount-tabanlı) kip —: yalnız senkron verisi YOKken (eski çağrılar için güvenli yedek).
  const [shown, setShown] = useState(past ? 0 : autoPlay ? instantThrough : log.length);
  const stepMs = Math.min(3800, Math.max(1800, Math.round(50000 / animatingLines)));
  const legacyRevealed = Math.max(shown, floor);
  useEffect(() => {
    if (synced || !live || !autoPlay || legacyRevealed >= log.length) return;
    const id = setTimeout(() => setShown(legacyRevealed + 1), stepMs);
    return () => clearTimeout(id);
  }, [synced, live, autoPlay, legacyRevealed, stepMs, log.length]);

  const step = synced ? syncedRevealed() : legacyRevealed; // zamanlayıcının açtığı satır
  const [landed, setLanded] = useState(floor); // sahnede canlandırması tuşa ulaşan satır
  const revealed = scene ? Math.max(floor, Math.min(step, landed)) : step;
  const started = revealed > 0 || autoPlay;
  const done = revealed >= log.length && started;
  const aWon = scoreA >= scoreB;

  // Geçmiş maç: skor açık; "Skor detayı" tuş-tuş dökümü açar (canlı tekrar yok — NOTLAR #47).
  if (!live) {
    return (
      <div className="panel">
        <div className="grid min-h-12 grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 py-2 text-[14px]">
          <span className={`min-w-0 truncate ${aWon ? "font-semibold" : "text-steel"}`}>{aName}</span>
          <SideScore a={scoreA} b={scoreB} />
          <span className={`min-w-0 truncate text-right ${!aWon ? "font-semibold" : "text-steel"}`}>{bName}</span>
        </div>
        <div className="border-t border-line text-[13px] text-steel">
          <button
            type="button"
            onClick={() => setDetail((d) => !d)}
            aria-expanded={detail}
            className="flex min-h-11 w-full items-center justify-center gap-1"
          >
            {t(locale, "mac.detail")}
            <Icon name="chevron-down" size={15} className={`transition-transform ${detail ? "rotate-180" : ""}`} />
          </button>
        </div>
        {detail && (
          <ul className="space-y-0.5 border-t border-line px-3 py-2 text-[13px] text-steel">
            {log.map((line, i) =>
              line.startsWith("⚪") ? (
                <li key={i} className="my-1 flex items-center gap-1.5 rounded-md bg-arena-2 px-2 py-1 font-medium text-ink">
                  <span className="lamp lamp-white h-2 w-2 shrink-0" aria-hidden="true" />
                  {line}
                </li>
              ) : (
                <li key={i}>{line}</li>
              ),
            )}
          </ul>
        )}
      </div>
    );
  }

  const s = done ? { a: scoreA, b: scoreB } : started ? lastRevealedScore(log.slice(0, revealed)) : null;

  // Canlı maç: üstte skor bandı (lamba/juice), altında o anki periyot satır satır akar. Kontrol yok (otomatik).
  return (
    <>
      <div className="panel p-3">
        <ScoreBug
          className={started ? "sticky top-2 z-10" : ""}
          left={aName}
          right={bName}
          scoreL={s?.a ?? 0}
          scoreR={s?.b ?? 0}
          youSide={youSide}
          flash={started && !done ? scoringSide(log, revealed) : undefined}
          white={started && !done ? whiteLampSide(log, revealed, aName, bName) : undefined}
          hitFx
          band={started ? periodBand(locale, log, revealed) : undefined}
        />
        {scene && (
          <PistSahnesi
            left={scene.left}
            right={scene.right}
            log={log}
            step={step}
            aName={aName}
            bName={bName}
            scoreA={scoreA}
            scoreB={scoreB}
            onLand={setLanded}
          />
        )}
        {started && <LogLines log={log} shown={revealed} live={!done} />}
      </div>
      {done && afterDone ? <div className="mt-3">{afterDone}</div> : null}
    </>
  );
}
