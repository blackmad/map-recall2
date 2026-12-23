/**
 * The leaf sprays of the `lush` tree style: drawn here, not photographed, so there is no image to load or license. A
 * 256 px RGBA atlas of four cells: three sprays of pointed leaves with clear outlines (alpha), and one closed leaf cover
 * for the clump cores (opaque). RGB is a tone (near white) that multiplies the species colour. The mip levels are made
 * here too: each keeps the share of texels over the alpha test, so a crown does not thin out as it recedes.
 * Pure. Tested in treeModels.test.ts.
 */
export const LEAF_ATLAS_PX = 256;
export const LEAF_ALPHA_TEST = 0.5;
/** Where bark points in the atlas: one white texel. */
export const BARK_UV = 2 / LEAF_ATLAS_PX;
export type LeafLevel = { data: Uint8Array; width: number; height: number };

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

let made: LeafLevel[] | null = null;
export function leafAtlas(): LeafLevel[] {
  if (made) return made;
  const N = LEAF_ATLAS_PX, C = N / 2, px = new Float32Array(4 * N * N), rand = rng(20261222);
  // Transparent texels carry the mid tone, so a filtered leaf edge has no dark rim.
  for (let i = 0; i < N * N; i++) { px[4 * i] = 0.92; px[4 * i + 1] = 0.95; px[4 * i + 2] = 0.9; }
  /** One pointed leaf from (x, y) along `a`, clipped or wrapped to cell (cx, cy). */
  const leaf = (cx: number, cy: number, x: number, y: number, a: number, len: number, tone: number, wrap: boolean) => {
    const ca = Math.cos(a), sa = Math.sin(a), r = Math.ceil(len), mx = x + (ca * len) / 2, my = y + (sa * len) / 2;
    for (let py = Math.floor(my - r); py <= my + r; py++) for (let qx = Math.floor(mx - r); qx <= mx + r; qx++) {
      const dx = qx + 0.5 - x, dy = py + 0.5 - y, t = (dx * ca + dy * sa) / len, s = (-dx * sa + dy * ca) / len;
      if (t < 0 || t > 1) continue;
      const half = 0.3 * Math.sin(Math.PI * Math.pow(t, 0.75)) * (1 - 0.25 * t);
      if (Math.abs(s) > half) continue;
      let u = qx, v = py;
      if (wrap) { u = ((u % C) + C) % C; v = ((v % C) + C) % C; } else if (u < 6 || v < 6 || u >= C - 6 || v >= C - 6) continue;
      // One half of the leaf catches the light; the rib and the rim are drawn in.
      const rib = Math.abs(s) < 0.022 ? 0.1 : 0, rim = Math.abs(s) > half - 0.045 ? -0.13 : 0, l = tone * (s > 0 ? 1.04 : 0.93) + rib + rim, o = 4 * ((cy * C + v) * N + cx * C + u);
      px[o] = l * 0.97; px[o + 1] = l; px[o + 2] = l * 0.9; px[o + 3] = 1;
    }
  };
  for (let cell = 0; cell < 3; cell++) {
    const cx = cell % 2, cy = cell >> 1;
    for (let i = 0; i < 46; i++) {
      // From the rim inwards, later leaves on top: a loose rosette with an uneven edge.
      const q = 1 - i / 46, a = i * 2.39996 + rand() * 0.5, d = C * 0.36 * Math.sqrt(q) * (0.75 + 0.3 * rand()), len = C * (0.24 + 0.08 * rand());
      leaf(cx, cy, C / 2 + Math.cos(a) * d * 0.85, C / 2 + Math.sin(a) * d * 0.85, a + (rand() - 0.5) * 1.3, len, 0.8 + 0.24 * (1 - q) + 0.1 * rand(), false);
    }
  }
  for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const o = 4 * ((C + y) * N + C + x); px[o] = 0.6; px[o + 1] = 0.66; px[o + 2] = 0.6; px[o + 3] = 1; }
  for (let i = 0; i < 190; i++) leaf(1, 1, rand() * C, rand() * C, rand() * 6.283, C * (0.2 + 0.08 * rand()), 0.72 + 0.32 * (i / 190) + 0.08 * rand(), true);

  // A plain white block in the clear margin: the bark's texture coordinate (BARK_UV), which reads this one texel only.
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) px.fill(1.12, 4 * (y * N + x), 4 * (y * N + x) + 4);

  const share = (a: Float32Array, k: number) => { let n = 0; for (let i = 3; i < a.length; i += 4) if (a[i] * k > LEAF_ALPHA_TEST) n++; return n / (a.length / 4); };
  const want = share(px, 1), out: LeafLevel[] = [];
  for (let level = px, w = N; ; w >>= 1) {
    let k = 1;
    if (w < N && w > 2) { let lo = 0.5, hi = 4; for (let i = 0; i < 12; i++) { k = (lo + hi) / 2; if (share(level, k) < want) lo = k; else hi = k; } }
    const data = new Uint8Array(4 * w * w);
    for (let i = 0; i < data.length; i++) data[i] = Math.round(255 * Math.min(1, Math.max(0, level[i] * (i % 4 === 3 ? k : 1 / 1.12))));
    out.push({ data, width: w, height: w });
    if (w === 1) break;
    const h = w >> 1, next = new Float32Array(4 * h * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) for (let c = 0; c < 4; c++) {
      const at = (i: number, j: number) => level[4 * ((2 * y + j) * w + 2 * x + i) + c];
      next[4 * (y * h + x) + c] = (at(0, 0) + at(1, 0) + at(0, 1) + at(1, 1)) / 4;
    }
    level = next;
  }
  return (made = out);
}

let means: { rgb: [number, number, number]; cover: number }[] | null = null;
/** The mean colour of the leaves in the atlas cell at (u, v), and the share of it they cover. */
export function leafMean(u: number, v: number): { rgb: [number, number, number]; cover: number } {
  if (!means) {
    const { data, width } = leafAtlas()[0], half = width / 2;
    means = [0, 1, 2, 3].map(cell => {
      const rgb: [number, number, number] = [0, 0, 0]; let n = 0;
      for (let y = 0; y < half; y++) for (let x = 0; x < half; x++) { const o = 4 * (((cell >> 1) * half + y) * width + (cell % 2) * half + x); if (data[o + 3] < 255 * LEAF_ALPHA_TEST) continue; n++; for (let q = 0; q < 3; q++) rgb[q] += data[o + q] / 255; }
      return { rgb: rgb.map(c => c / Math.max(1, n)) as [number, number, number], cover: n / (half * half) };
    });
  }
  return means[(u >= 0.5 ? 1 : 0) + (v >= 0.5 ? 2 : 0)];
}
