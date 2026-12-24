/**
 * Pist sahnesi görselleri: 1200×720 hizalı eskrimci çizimlerini (zemin y=700, arka ayak x=100) telefona uygun
 * webp'ye çevirir → public/img/pist/{m|f}-{r|l}/{FOIL|EPEE|SABRE}-{L|R}/{poz}.webp  (r/l = el, L/R = pistteki taraf).
 * Kullanım: node scripts/pist-gorsel.mjs "<2D-Fencer-Oyun klasörü>"  — kaynak dosyalara dokunmaz.
 */
import { mkdir, readdir } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const src = process.argv[2];
if (!src) throw new Error("Kaynak klasörü ver.");
const GENDER = { Erkek: "m", Kadin: "f" };
const HAND = { Sag_El: "r", Sol_El: "l" };
const WEAPON = { Epe: "EPEE", Flore: "FOIL", Kilic: "SABRE" };
let n = 0;
for (const [g, gk] of Object.entries(GENDER))
  for (const [h, hk] of Object.entries(HAND))
    for (const [w, wk] of Object.entries(WEAPON))
      for (const back of [false, true]) {
        // Sırtı dönük çizim, sağlakta sol tarafa; önü dönük çizim sağ tarafa bakar. Solakta tersi.
        const side = (hk === "r") === back ? "L" : "R";
        const dir = join(src, g, h, back ? `${w}_arkasidonuk` : w);
        const out = join("public/img/pist", `${gk}-${hk}`, `${wk}-${side}`);
        await mkdir(out, { recursive: true });
        await Promise.all(
          (await readdir(dir)).filter((f) => f.endsWith(".png")).map(async (f) => {
            await sharp(join(dir, f)).resize(600).webp({ quality: 80, alphaQuality: 90 }).toFile(join(out, f.toLowerCase().replace(".png", ".webp")));
            n++;
          }),
        );
      }
console.log(`${n} çizim hazır`);
