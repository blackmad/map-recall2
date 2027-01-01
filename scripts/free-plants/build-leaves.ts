/**
 * The leaf pictures of the grown trees (src/canalRecall/freePlants/grownTrees.ts), one cell a kind of leaf. Ash and oak are EZ-Tree's
 * own pictures (MIT, its textures/LICENSE.md); the others are drawn here. The trees themselves are grown in the browser.
 *   node --import tsx scripts/free-plants/build-leaves.ts --leaves <dir with ash.png, oak.png>
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { FREE_PLANTS_EXTRACT } from '../../src/canalRecall/freePlants/pack.ts';
import { LEAF_CELL, LEAF_SHEET } from '../../src/canalRecall/freePlants/grownTrees.ts';

const { values } = parseArgs({ options: { leaves: { type: 'string' }, out: { type: 'string', default: `public/data/extracts/amsterdam/${FREE_PLANTS_EXTRACT}` } } });
if (!values.leaves) throw new Error('--leaves is needed');
const CELL = 384, [COLS, ROWS] = LEAF_SHEET;
let seed = 7; const random = () => { seed = Math.imul(seed ^ seed >>> 15, 1 | seed) + 0x6d2b79f5 | 0; return ((seed ^ seed >>> 14) >>> 0) / 4294967296; };
type Drawn = { /** Outline of the right half from the stalk (0, 0) to the tip (0, 1): x, y. */ half: [number, number][]; /** Straight lines between the points (lobes, teeth), else a smooth curve. */ sharp?: boolean; /** Side veins: from how far up the middle, to which point. */ veins: [number, number, number][] };
const teeth = (half: [number, number][], n: number, deep: number): [number, number][] => half.flatMap((p, i) => {
  const q = half[i + 1]; if (!q) return [p];
  return Array.from({ length: n }, (_, k) => k / n).flatMap(t => [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], [p[0] + (q[0] - p[0]) * (t + 0.8 / n) + deep, p[1] + (q[1] - p[1]) * (t + 0.8 / n) + deep]] as [number, number][]);
});
const ribs = (n: number, reach: (y: number) => number, rise = 0.16): [number, number, number][] => Array.from({ length: n }, (_, i) => { const y = 0.1 + 0.72 * i / n; return [y, reach(y + rise), y + rise]; });
const LEAVES: Record<string, Drawn> = {
  // Five wide, shallow lobes with a few coarse teeth.
  plane: { sharp: true, half: [[0, 0.06], [0.2, -0.02], [0.34, 0.04], [0.36, 0.13], [0.5, 0.18], [0.42, 0.27], [0.4, 0.34], [0.5, 0.4], [0.64, 0.48], [0.56, 0.54], [0.54, 0.64], [0.4, 0.62], [0.28, 0.62], [0.3, 0.74], [0.2, 0.8], [0.16, 0.9], [0, 1.0]], veins: [[0.08, 0.44, 0.15], [0.08, 0.54, 0.5]] },
  // Five long pointed lobes, cut deep between.
  maple: { sharp: true, half: [[0, 0.1], [0.12, 0.02], [0.34, 0.02], [0.28, 0.12], [0.24, 0.2], [0.4, 0.3], [0.5, 0.28], [0.52, 0.38], [0.68, 0.5], [0.52, 0.54], [0.48, 0.64], [0.34, 0.54], [0.16, 0.48], [0.18, 0.62], [0.3, 0.68], [0.18, 0.76], [0.14, 0.88], [0, 1.08]], veins: [[0.1, 0.28, 0.05], [0.1, 0.58, 0.48]] },
  // An oval to a sharp tip, toothed, with straight close veins.
  elm: { sharp: true, half: teeth([[0, 0], [0.18, 0.06], [0.3, 0.22], [0.34, 0.42], [0.28, 0.64], [0.14, 0.84], [0, 1]], 3, 0.018), veins: ribs(7, y => 0.31 * Math.sin(Math.PI * Math.min(1, y))) },
  // Six times as long as wide.
  willow: { half: [[0, 0], [0.06, 0.12], [0.085, 0.4], [0.06, 0.72], [0, 1]], veins: [] },
  // Nearly round, with a blunt notched end.
  alder: { half: [[0, 0], [0.2, 0.1], [0.4, 0.36], [0.44, 0.62], [0.32, 0.86], [0.14, 0.95], [0, 0.9]], veins: ribs(5, y => 0.4 * Math.sin(Math.PI * Math.min(1, y * 0.95))) },
  // A heart to a point.
  lime: { half: [[0, 0.1], [0.14, 0], [0.34, 0.08], [0.45, 0.3], [0.4, 0.52], [0.22, 0.74], [0.07, 0.88], [0, 1.02]], veins: ribs(4, y => 0.36 * Math.sin(Math.PI * Math.min(1, y * 0.98)) * (y > 0.6 ? 0.8 : 1), 0.2) },
};
/** EZ-Tree's twigs: `n` copies, each `size` of the cell long. */
const TWIGS: Record<string, { n: number; size: number }> = { ash: { n: 7, size: 0.95 }, oak: { n: 5, size: 0.9 } };
/** Single leaves on `twigs` twigs of `n` each: `size` of the cell long, `open` radians from their twig. */
const SPRIG: Record<string, { twigs: number; n: number; size: number; open: number }> = {
  plane: { twigs: 13, n: 6, size: 0.18, open: 0.9 }, maple: { twigs: 15, n: 8, size: 0.155, open: 0.9 }, elm: { twigs: 16, n: 12, size: 0.12, open: 0.85 },
  willow: { twigs: 19, n: 15, size: 0.17, open: 0.45 }, alder: { twigs: 16, n: 10, size: 0.12, open: 0.9 }, lime: { twigs: 15, n: 9, size: 0.14, open: 0.95 },
};
type Put = { x: number; y: number; turn: number; size: number; depth: number };
function seats(name: string): Put[] {
  const T = TWIGS[name], S = SPRIG[name];
  // Whole twigs at the sunflower's spacing, the outermost first, so the middle lies on top; the lower ones are darker.
  if (T) return Array.from({ length: T.n }, (_, k) => { const r = 0.2 * Math.sqrt(1 - (k + 0.5) / T.n), a = k * 2.39996 + random() * 0.8; return { x: 0.5 + r * Math.cos(a), y: 0.5 + r * Math.sin(a), turn: a + Math.PI / 2 + (random() - 0.5) * 2, size: T.size, depth: 0.3 + 0.85 * (k + 1) / T.n }; });
  // Twigs out from the middle, long and short, so the edge is ragged: a round sprig reads as a ball. Leaves in turn left and right, the tip's last.
  return Array.from({ length: S.twigs }, (_, k) => k).flatMap(k => {
    const a = k * 2.39996 + random() * 0.5, long = [0.41, 0.24, 0.34][k % 3] + 0.05 * random(), bend = (random() - 0.5) * 0.9;
    return Array.from({ length: S.n }, (_, i): Put => {
      const t = (i + 0.6) / S.n, way = a + bend * t, tip = i === S.n - 1, out = way + (tip ? 0 : (i % 2 ? 1 : -1) * S.open * (0.8 + 0.4 * random())), size = S.size * (0.8 + 0.3 * random()) * (tip ? 0.85 : 1);
      return { x: 0.5 + long * t * Math.cos(way) + size * 0.45 * Math.cos(out), y: 0.5 + long * t * Math.sin(way) + size * 0.45 * Math.sin(out), turn: out + Math.PI / 2, size, depth: (0.26 + 0.84 * (k + 1) / S.twigs) * (0.66 + 0.56 * random()) };
    });
  });
}
/** One leaf, its middle in the middle of a cell-sized picture and as long as the picture: light and dark halves, pale veins. */
function drawn({ half, sharp: straight, veins }: Drawn): Buffer {
  const at = ([x, y]: readonly number[]) => `${(CELL * (0.5 + x * 0.94)).toFixed(1)} ${(CELL * (0.97 - y * 0.9)).toFixed(1)}`;
  const side = (s: number): string => {
    const p = half.map(([x, y]) => [s * x, y]);
    if (straight) return `M${p.map(at).join('L')}Z`;
    // Through every point, by quadratic curves between the middles.
    let d = `M${at(p[0])}`; for (let i = 1; i < p.length - 1; i++) d += `Q${at(p[i])} ${at(i === p.length - 2 ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2])}`; return `${d}Z`;
  };
  const lines = veins.flatMap(([from, x, y]) => [-1, 1].map(s => `<path d="M${at([0, from])}L${at([s * x * 0.9, y])}" stroke="#d2d2d2" stroke-width="${CELL * 0.014}"/>`)).join('');
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${CELL}" height="${CELL}"><defs><linearGradient id="g" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#808080"/><stop offset="1" stop-color="#c4c4c4"/></linearGradient></defs>
    <path d="${side(-1)}" fill="url(#g)" stroke="#5a5a5a" stroke-width="${CELL * 0.03}"/><path d="${side(1)}" fill="#8c8c8c" stroke="#5a5a5a" stroke-width="${CELL * 0.03}"/>${lines}<path d="M${at([0, -0.03])}L${at([0, 0.92])}" stroke="#dadada" stroke-width="${CELL * 0.022}"/></svg>`);
}
// Each cell is a dense sprig: EZ-Tree's own picture covers 16 % (ash) and 26 % (oak) of its card, and the graphics chip pays for
// the empty rest too. A sprig of many small ones fills about half the card, so a crown needs far fewer cards.
const W = CELL * COLS, H = CELL * ROWS, px = Buffer.alloc(W * H * 4);
for (const [name, cell] of Object.entries(LEAF_CELL)) {
  const corner = CELL * (cell % COLS) + W * CELL * Math.floor(cell / COLS), out = (x: number, y: number) => 4 * (corner + y * W + x);
  // As large as it is laid, so its veins are not broken up.
  const L = Math.round(CELL * (SPRIG[name]?.size ?? 1)), raw = await sharp(LEAVES[name] ? drawn(LEAVES[name]) : path.join(values.leaves, `${name}.png`)).ensureAlpha().resize(L, L).raw().toBuffer(), mean = [0, 0, 0]; let n = 0;
  for (let i = 0; i < raw.length; i += 4) if (raw[i + 3] > 200) { n++; for (let q = 0; q < 3; q++) mean[q] += raw[i + q]; }
  for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) for (let q = 0; q < 4; q++) px[out(x, y) + q] = q === 3 ? 0 : 205;
  for (const { x: px0, y: py0, turn, size, depth } of seats(name)) {
    const c = Math.cos(turn), s = Math.sin(turn), half = CELL * size / 2, cx = CELL * px0, cy = CELL * py0;
    for (let y = Math.max(0, Math.floor(cy - half * 1.42)); y < Math.min(CELL, cy + half * 1.42); y++) for (let x = Math.max(0, Math.floor(cx - half * 1.42)); x < Math.min(CELL, cx + half * 1.42); x++) {
      const k = L / (CELL * size), dx = (x - cx) * k, dy = (y - cy) * k, u = Math.round(L / 2 + dx * c + dy * s), v = Math.round(L / 2 - dx * s + dy * c);
      // Nothing touches the card's edge: a cut leaf shows as a straight line.
      if (u < 0 || v < 0 || u >= L || v >= L || Math.hypot(x - CELL / 2, y - CELL / 2) > CELL * 0.495) continue;
      const i = 4 * (v * L + u); if (raw[i + 3] < 110) continue;
      const o = out(x, y); px[o + 3] = 255;
      for (let q = 0; q < 3; q++) px[o + q] = Math.min(255, Math.max(0, (205 + (raw[i + q] - mean[q] / n) * 2) * depth));
    }
  }
  let full = 0; for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) if (px[out(x, y) + 3]) full++;
  console.log(name, `${(100 * full / CELL / CELL).toFixed(0)} % of its card`);
}
// The bark's own white corner (grownTrees.ts BARK_UV).
for (let y = H - 6; y < H; y++) for (let x = W - 6; x < W; x++) px.fill(255, 4 * (y * W + x), 4 * (y * W + x) + 4);
fs.mkdirSync(values.out!, { recursive: true });
const image = await sharp(px, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 72, alphaQuality: 80, exact: true }).toBuffer();
fs.writeFileSync(path.join(values.out!, 'trees.webp'), image);
console.log(`picture ${(image.length / 1024).toFixed(0)} kB`);
