/**
 * "Dinlenme" pozu üretici: hazır GARD çizimindeki iki kolu indirir (yeni çizim/AI yok; asıl çizimlere dokunmaz).
 * Kol kesilip döndürülmez, omuzdan ve dirsekten kumaş gibi BÜKÜLÜR → çizgiler kopmaz.
 * Çıktı: public/img/pist/<..>/dinlen.webp (gövde + arka kol) ve dinlen-kol.webp (silahlı kol; oyunda nefesle oynar).
 * Koordinatlar 1200×720, sola yerleşik (L) çizim; R çizimi L'nin aynasıdır.   Çalıştırma: node scripts/dinlen-uret.mjs [önizleme.png]
 */
import sharp from "sharp";

const W = 1200;
const H = 720;
const FAR = [[1200, 345], [1200, 0], [600, 0]];
// front/rear: kolun gövdeden ayrıldığı sınır · fs/fe, rs/re: omuz/dirsek · b: arka kolun [omuz, dirsek] bükülmesi (°)
const BACK = {
  behind: true,
  front: [[322, 186], [316, 203], [304, 238], [313, 258], [318, 278], [330, 305], [352, 336], [380, 345], ...FAR, [400, 150], [360, 176]],
  fs: [330, 212], fe: [372, 306],
  rear: [[190, 176], [184, 200], [183, 248], [186, 262], [170, 290], [50, 290], [50, 100], [175, 100]],
  rs: [194, 206],
};
const BACK_F = {
  behind: true,
  front: [[316, 183], [311, 203], [298, 228], [301, 254], [312, 274], [325, 300], [345, 330], [370, 345], ...FAR, [400, 150], [345, 176]],
  fs: [324, 214], fe: [366, 302],
  rear: [[190, 176], [184, 202], [184, 250], [188, 266], [172, 300], [50, 300], [50, 100], [175, 100]],
  rs: [194, 211],
};
const BACK_FOIL = {
  behind: true,
  front: [[371, 186], [357, 210], [344, 238], [349, 259], [358, 272], [378, 300], [400, 330], [425, 345], ...FAR, [420, 150], [388, 178]],
  fs: [376, 218], fe: [426, 306],
  rear: [[227, 174], [219, 195], [217, 215], [219, 250], [222, 262], [205, 290], [0, 290], [0, 60], [210, 100]],
  rs: [230, 208], re: [146, 245], b: [-52, -78],
};
const FRONT = {
  front: [[358, 186], [355, 205], [350, 232], [344, 262], [343, 280], [352, 300], [372, 328], [395, 345], ...FAR, [420, 150]],
  fs: [354, 228], fe: [384, 300],
  rear: [[212, 162], [222, 172], [230, 187], [233, 212], [230, 235], [218, 246], [208, 246], [195, 275], [0, 290], [0, 60], [200, 100]],
  rs: [212, 206], re: [148, 243], b: [-44, -76],
};
const FRONT_SABRE = {
  front: [[376, 186], [376, 205], [372, 232], [364, 262], [363, 286], [372, 304], [392, 336], [415, 355], [1200, 355], [1200, 0], [600, 0], [430, 150]],
  fs: [374, 232], fe: [408, 312],
  rear: [[228, 163], [238, 175], [246, 192], [248, 217], [243, 239], [226, 251], [216, 251], [205, 285], [0, 300], [0, 60], [205, 100]],
  rs: [226, 210], re: [159, 254], b: [-44, -68],
};
const FRONT_F = {
  front: [[340, 190], [335, 208], [336, 235], [328, 268], [327, 290], [334, 305], [350, 336], [375, 350], ...FAR, [400, 150]],
  fs: [338, 230], fe: [366, 307],
  rear: [[204, 166], [214, 178], [221, 200], [219, 233], [205, 249], [196, 250], [188, 280], [0, 300], [0, 60], [190, 100]],
  rs: [199, 208], re: [127, 250], b: [-44, -68],
};
const RIG = {
  "m-r/EPEE": BACK, "m-r/SABRE": BACK, "m-r/FOIL": BACK_FOIL, "f-r/EPEE": BACK_F, "f-r/SABRE": BACK_F, "f-r/FOIL": BACK_FOIL,
  "m-l/EPEE": FRONT, "m-l/FOIL": FRONT, "m-l/SABRE": FRONT_SABRE, "f-l/EPEE": FRONT_F, "f-l/FOIL": FRONT_F, "f-l/SABRE": FRONT_F,
};
// Sırtı dönük epe/kılıçta arka kol çok bükük çizilmiş, açılınca bozuluyor → aynı sporcunun flöre çizimindeki kol kullanılır.
const DONOR = BACK_FOIL;
const FOREARM = { EPEE: 28, FOIL: 28, SABRE: 40 }; // silahlı kolun dirsekten ek dönüşü
const UPPER = 24;

const pointsOf = (poly) => poly.map((p) => p.join(",")).join(" ");
const maskOf = async (poly, grow) =>
  sharp(Buffer.from(`<svg width="${W}" height="${H}"><polygon points="${pointsOf(poly)}" fill="#fff" stroke="#fff" stroke-width="${grow}"/></svg>`))
    .ensureAlpha()
    .extractChannel(3)
    .raw()
    .toBuffer();
/** Ön çarpımlı (premultiplied) RGBA → bükerken kenarda koyu hale oluşmaz. */
const masked = (src, mask, invert) => {
  const out = new Float32Array(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const a = (src[i * 4 + 3] / 255) * ((invert ? 255 - mask[i] : mask[i]) / 255);
    for (let k = 0; k < 3; k++) out[i * 4 + k] = src[i * 4 + k] * a;
    out[i * 4 + 3] = a;
  }
  return out;
};
const over = (dst, i, r, g, b, a) => {
  const keep = 1 - a;
  dst[i] = r + dst[i] * keep;
  dst[i + 1] = g + dst[i + 1] * keep;
  dst[i + 2] = b + dst[i + 2] * keep;
  dst[i + 3] = a + dst[i + 3] * keep;
};
const layer = (dst, src) => {
  for (let i = 0; i < src.length; i += 4) if (src[i + 3]) over(dst, i, src[i], src[i + 1], src[i + 2], src[i + 3]);
};
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const spin = ([x, y], [px, py], deg) => {
  const t = (deg * Math.PI) / 180;
  return [px + (x - px) * Math.cos(t) - (y - py) * Math.sin(t), py + (x - px) * Math.sin(t) + (y - py) * Math.cos(t)];
};
const unit = (a, b) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};

/** Kolu önce dirsekten, sonra omuzdan büker. Her nokta ekleme uzaklığına göre kademeli döner. */
function bend(dst, src, { s, e, tip, up, low, from, to, soft, move = [0, 0] }) {
  const u = unit(s, e);
  const [a, b] = [unit(e, tip), unit(e, s)];
  const c = unit([0, 0], [a[0] - b[0], a[1] - b[1]]); // dirsek açıortayına dik yön: üst kol (−) → ön kol (+)
  const map = (p) => {
    const alongArm = (p[0] - s[0]) * u[0] + (p[1] - s[1]) * u[1];
    const pastElbow = (p[0] - e[0]) * c[0] + (p[1] - e[1]) * c[1];
    const q = spin(p, e, low * smooth((pastElbow + soft) / (2 * soft)));
    const w = Math.max(smooth((alongArm - from) / (to - from)), pastElbow > 0 ? 1 : 0);
    const out = spin(q, s, up * w);
    return [out[0] + move[0], out[1] + move[1]];
  };
  const N = 3;
  for (let y = 0; y < H; y += N)
    for (let x = 0; x < W; x += N) {
      let any = false;
      for (let j = y; j <= Math.min(H - 1, y + N) && !any; j++) for (let i = x; i <= Math.min(W - 1, x + N); i++) if (src[(j * W + i) * 4 + 3] > 0) { any = true; break; }
      if (!any) continue;
      const g = [[x, y], [x + N, y], [x + N, y + N], [x, y + N]];
      const m = g.map(map);
      fill(dst, src, [g[0], g[1], g[2]], [m[0], m[1], m[2]]);
      fill(dst, src, [g[0], g[2], g[3]], [m[0], m[2], m[3]]);
    }
}
function sample(src, x, y) {
  const x0 = Math.max(0, Math.min(W - 2, Math.floor(x)));
  const y0 = Math.max(0, Math.min(H - 2, Math.floor(y)));
  const fx = Math.max(0, Math.min(1, x - x0));
  const fy = Math.max(0, Math.min(1, y - y0));
  const i = (y0 * W + x0) * 4;
  return [0, 1, 2, 3].map((k) => (src[i + k] * (1 - fx) + src[i + 4 + k] * fx) * (1 - fy) + (src[i + W * 4 + k] * (1 - fx) + src[i + W * 4 + 4 + k] * fx) * fy);
}
/** Üçgeni hedefe boyar; her hedef piksel yalnız bir üçgene düşer (üst-sol kuralı) → ek yeri izi kalmaz. */
function fill(dst, src, from, to) {
  const [A, B, C] = to;
  const det = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
  if (Math.abs(det) < 1e-6) return;
  const [x0, x1] = [Math.min(A[0], B[0], C[0]), Math.max(A[0], B[0], C[0])];
  const [y0, y1] = [Math.min(A[1], B[1], C[1]), Math.max(A[1], B[1], C[1])];
  for (let y = Math.max(0, Math.ceil(y0)); y <= Math.min(H - 1, y1); y++)
    for (let x = Math.max(0, Math.ceil(x0)); x <= Math.min(W - 1, x1); x++) {
      const v = ((x - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (y - A[1])) / det;
      const w = ((B[0] - A[0]) * (y - A[1]) - (x - A[0]) * (B[1] - A[1])) / det;
      if (v < 0 || w < 0 || v + w >= 1) continue;
      const t = 1 - v - w;
      const [r, g, b, a] = sample(src, from[0][0] * t + from[1][0] * v + from[2][0] * w, from[0][1] * t + from[1][1] * v + from[2][1] * w);
      if (a > 0.004) over(dst, (y * W + x) * 4, r, g, b, a);
    }
}
const toPng = (buf) => {
  const out = Buffer.alloc(W * H * 4);
  for (let i = 0; i < buf.length; i += 4) {
    const a = buf[i + 3];
    if (a <= 0) continue;
    for (let k = 0; k < 3; k++) out[i + k] = Math.min(255, Math.round(buf[i + k] / a));
    out[i + 3] = Math.min(255, Math.round(a * 255));
  }
  return sharp(out, { raw: { width: W, height: H, channels: 4 } }).png().toBuffer();
};

const preview = process.argv[2];
const tiles = await Promise.all(
  Object.entries(RIG).map(async ([key, r], n) => {
    const [who, weapon] = key.split("/");
    const src = await sharp(`public/img/pist/${who}/${weapon}-L/gard.webp`).resize(W, H).ensureAlpha().raw().toBuffer();
    // Kol maskesi gövdeden silinen yerden bir tık geniş → dikişte saydam çizgi kalmaz.
    const [fm, rm, fw, rw] = await Promise.all([maskOf(r.front, 0), maskOf(r.rear, 0), maskOf(r.front, 3), maskOf(r.rear, 3)]);
    const torso = masked(src, fm.map((v, i) => Math.max(v, rm[i])), true);
    const body = new Float32Array(W * H * 4);
    const front = new Float32Array(W * H * 4);
    const d = r.re ? r : DONOR;
    let armSrc = masked(src, rw);
    if (d !== r) {
      const foil = await sharp(`public/img/pist/${who}/FOIL-L/gard.webp`).resize(W, H).ensureAlpha().raw().toBuffer();
      armSrc = masked(foil, await maskOf(d.rear, 3));
      if (weapon === "SABRE") for (let i = 0; i < armSrc.length; i += 4) {
        // Kılıçta kol da iletken (gri); el ten rengi kalır.
        if (armSrc[i] - armSrc[i + 2] > 28 * armSrc[i + 3]) continue;
        for (const [k, m] of [0.88, 0.865, 0.81].entries()) armSrc[i + k] *= m;
      }
    }
    const rear = { s: d.rs, e: d.re, tip: [d.re[0] - 60, d.re[1] - 75], up: d.b[0], low: d.b[1], move: [r.rs[0] - d.rs[0], r.rs[1] - d.rs[1]], from: 2, to: 48, soft: 34 };
    if (r.behind) bend(body, armSrc, rear);
    layer(body, torso);
    if (!r.behind) bend(body, armSrc, rear);
    bend(front, masked(src, fw), { s: r.fs, e: r.fe, tip: [r.fe[0] + 100, r.fe[1] - 20], up: UPPER, low: FOREARM[weapon], from: -18, to: 48, soft: 26 });
    const layers = await Promise.all([toPng(body), toPng(front)]);
    const mirror = who.replace(/[rl]$/, (h) => (h === "r" ? "l" : "r"));
    const opt = { quality: 88, alphaQuality: 95, effort: 6 };
    await Promise.all(
      ["dinlen", "dinlen-kol"].map(async (name, i) => {
        const small = await sharp(layers[i]).resize(600, 360).png().toBuffer();
        await sharp(small).webp(opt).toFile(`public/img/pist/${who}/${weapon}-L/${name}.webp`);
        await sharp(small).flop().webp(opt).toFile(`public/img/pist/${mirror}/${weapon}-R/${name}.webp`);
      }),
    );
    if (!preview) return null;
    const flat = await sharp({ create: { width: W, height: H, channels: 4, background: "#2a3140" } }).composite(layers.map((input) => ({ input }))).png().toBuffer();
    return { input: await sharp(flat).extract({ left: 40, top: 40, width: 660, height: 680 }).resize(480).png().toBuffer(), left: (n % 4) * 484, top: Math.floor(n / 4) * 498 };
  }),
);
if (preview) await sharp({ create: { width: 1936, height: 1494, channels: 3, background: "#000" } }).composite(tiles).png().toFile(preview);
