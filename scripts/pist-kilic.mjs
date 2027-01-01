/**
 * Pist çizimlerinde kılıç ağzının (namlu) yerini ölçer → src/app/turnuva/canli/kilic.ts
 * Sporcu boyuna göre ölçeklenirken namlu kendi numarasında (0/2/5) kalsın diye sahnede ayrı katman olarak çizilir.
 * Kullanım: node scripts/pist-kilic.mjs   — çizimler (public/img/pist) değişirse yeniden çalıştırılır.
 */
import { readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const ROOT = "public/img/pist";
const W = 1200;
const H = 720;
const CORE = 5; // bundan kalın yerler beden/siper, ince kalanlar namlu
const MARGIN = 14; // siperin kenarı bedende kalsın

/** Toplam-alan tablosu: dikdörtgen içindeki dolu nokta sayısını anında verir. */
function counter(mask) {
  const t = new Int32Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) for (let x = 0, r = 0; x < W; x++) t[(y + 1) * (W + 1) + x + 1] = t[y * (W + 1) + x + 1] + (r += mask[y * W + x]);
  return (x, y, r) => {
    const [x0, y0, x1, y1] = [Math.max(0, x - r), Math.max(0, y - r), Math.min(W, x + r + 1), Math.min(H, y + r + 1)];
    return t[y1 * (W + 1) + x1] - t[y0 * (W + 1) + x1] - t[y1 * (W + 1) + x0] + t[y0 * (W + 1) + x0];
  };
}

/** İnce parçalar, uzundan kısaya: noktaları ve iki ucu. Çizim sola bakıyorsa aynalanmış (sağa bakar) ölçülür. */
async function thinParts(file, flip) {
  const img = sharp(await sharp(file).ensureAlpha().resize(W, H).extractChannel(3).png().toBuffer());
  const a = await (flip ? img.flop() : img).extractChannel(0).raw().toBuffer();
  const ink = Uint8Array.from(a, (v) => (v > 60 ? 1 : 0));
  const full = counter(ink);
  const core = counter(ink.map((_, i) => (full(i % W, (i / W) | 0, CORE) === (2 * CORE + 1) ** 2 ? 1 : 0)));
  const thin = ink.map((v, i) => (v && !core(i % W, (i / W) | 0, CORE + 2) ? 1 : 0));
  const parts = [];
  for (let i = 0; i < thin.length; i++) {
    if (!thin[i]) continue;
    thin[i] = 0;
    const q = [i];
    for (let k = 0; k < q.length; k++)
      for (let dy = -3; dy <= 3; dy++)
        for (let dx = -3; dx <= 3; dx++) {
          const x = (q[k] % W) + dx;
          const y = ((q[k] / W) | 0) + dy;
          if (x < 0 || y < 0 || x >= W || y >= H || !thin[y * W + x]) continue;
          thin[y * W + x] = 0;
          q.push(y * W + x);
        }
    const pts = q.map((n) => [n % W, (n / W) | 0]);
    const far = (o) => pts.reduce((b, p) => (dist(p, o) > dist(b, o) ? p : b));
    const p = far(pts[0]);
    const r = far(p);
    parts.push({ pts, ends: p[0] < r[0] ? [p, r] : [r, p], length: dist(p, r) });
  }
  return parts.sort((x, y) => y.length - x.length);
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

async function measure(file, flip, overHead) {
  const [main, second] = await thinParts(file, flip);
  // Parat 5: namlu başın önünden geçer. Yalnız başın ötesindeki uç kısmı ayrılır; tam boy siperden ölçülür.
  const pieces = overHead ? [main, second].sort((x, y) => x.ends[0][0] - y.ends[0][0]) : [main];
  const [tip, root] = overHead ? pieces[0].ends : [main.ends[1], main.ends[0]];
  const guard = overHead ? pieces[1].ends[1] : root;
  const n = dist(root, tip);
  const u = [(tip[0] - root[0]) / n, (tip[1] - root[1]) / n];
  const from = [root[0] + u[0] * MARGIN, root[1] + u[1] * MARGIN];
  const off = pieces[0].pts
    .filter(([x, y]) => (x - from[0]) * u[0] + (y - from[1]) * u[1] > 0)
    .map(([x, y]) => Math.abs((x - from[0]) * u[1] - (y - from[1]) * u[0]));
  return [...from, ...tip, off.reduce((m, v) => Math.max(m, v), 0) + 4, dist(guard, tip)].map(Math.round);
}

const jobs = [];
for (const who of await readdir(ROOT))
  for (const dir of await readdir(join(ROOT, who)))
    for (const f of await readdir(join(ROOT, who, dir))) {
      const pose = f.replace(".webp", "");
      if (pose !== "dinlen") jobs.push({ key: `${who}/${dir}`, pose, file: join(ROOT, who, dir, f), flip: dir.endsWith("R") });
    }
const table = {};
const queue = [...jobs];
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (let j = queue.shift(); j; j = queue.shift()) (table[j.key] ??= {})[j.pose] = await measure(j.file, j.flip, j.pose === "parat5");
  }),
);
const rows = Object.keys(table).sort().map((k) => {
  const poses = Object.keys(table[k]).sort().map((p) => `${p === "dinlen-kol" ? '"dinlen-kol"' : p}: [${table[k][p].join(", ")}]`);
  return `  "${k}": { ${poses.join(", ")} },`;
});
await writeFile(
  "src/app/turnuva/canli/kilic.ts",
  `/**
 * ÜRETİLMİŞ DOSYA — elle düzenleme: \`node scripts/pist-kilic.mjs\`.
 * Her çizimde namlunun yeri: [başlangıç x, y, uç x, y, şeridin yarı eni, siperden uca tam boy].
 * 1200×720 çizim pikseli; sağdaki sporcununki aynalanmış ölçülür (arka ayak hep x=100).
 */
export type Blade = readonly [number, number, number, number, number, number];
export const BLADES: Record<string, Record<string, Blade>> = {
${rows.join("\n")}
};
`,
);
const lengths = Object.values(table).flatMap((t) => Object.values(t).map((b) => b[5]));
console.log(`${jobs.length} çizim ölçüldü; namlu boyu ${Math.min(...lengths)}–${Math.max(...lengths)} px, en geniş şerit ${Math.max(...Object.values(table).flatMap((t) => Object.values(t).map((b) => b[4])))}`);
