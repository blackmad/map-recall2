// Finding the posts along a kerb in several street panoramas at once (lane street-realism, 2026-12-23). An Amsterdammertje
// is a dark upright a metre high: at its foot every photo round it shows a dark column with lighter paving on both sides,
// and nothing dark above it. One photo has that along a whole line of sight; two that cross pin the place. Pure: no IO.
type P2 = readonly [number, number];
/** A panorama in grey: `rd` where it was taken (Rijksdriehoek metres, as north-aligned as the picture). */
export interface GreyPano { data: Uint8Array; w: number; h: number; rd: P2 }

export const EYE_M = 2.44, NEAR_M = 1.5, FAR_M = 8;
const HALF_M = 0.1, UP = [0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85], OVER = [1.3, 1.45, 1.6], DARKER = 0.12, SOFT = 12;
/** The photos' places are some centimetres off, so each may look this many steps to either side. */
const SIDE_STEPS = 3, SIDE_M = 0.05, SIDE_COST = 0.02, CROSSING = 0.4;

/** The picture row of each height, per distance: the same for every photo of one size. */
const ROW_M = 0.05, rows = new Map<number, Int32Array>(), HEIGHTS = [...UP, ...OVER];
function rowsOf(w: number, h: number): Int32Array {
  let t = rows.get(h); if (t) return t;
  const n = Math.ceil(FAR_M / ROW_M) + 2; t = new Int32Array(n * HEIGHTS.length);
  for (let i = 0; i < n; i++) HEIGHTS.forEach((z, k) => { t![i * HEIGHTS.length + k] = Math.floor((0.5 - Math.atan2(z - EYE_M, Math.max(ROW_M, i * ROW_M)) / Math.PI) * h) * w; });
  rows.set(h, t); return t;
}
/** The heights in the order that tells soonest: most places are nothing like a post. */
const ORDER = [4, 2, 6, 1, 5, 3, 7, 0], MISSES = 4;
/** How much one photo looks like a post at this bearing and distance, 0 to 1. */
export function postIn(p: GreyPano, angle: number, d: number): number {
  const { data, w } = p, row = rowsOf(w, p.h), r = Math.round(d / ROW_M) * HEIGHTS.length, x = (angle / (2 * Math.PI) + 0.5) * w, dx = HALF_M / d / (2 * Math.PI) * w, col = (v: number) => { const c = Math.floor(v) % w; return c < 0 ? c + w : c; };
  const x1 = col(x - dx * 0.3), x2 = col(x + dx * 0.3), xl = col(x - dx * 2), xr = col(x + dx * 2);
  let dark = 0, depth = 0, miss = 0;
  for (const i of ORDER) {
    const y = row[r + i], m = (data[y + x1] + data[y + x2]) / 2, n = Math.min(data[y + xl], data[y + xr]), k = (n - m) / (n + SOFT);
    if (k > DARKER) dark++; else if (++miss > MISSES || (miss > 1 && !dark)) return 0;
    depth += Math.max(0, Math.min(0.4, k)) / 0.4;
  }
  let over = 0; const c = col(x);
  for (let i = 0; i < OVER.length; i++) { const y = row[r + UP.length + i], n = Math.min(data[y + xl], data[y + xr]); if ((n - data[y + c]) / (n + SOFT) > DARKER) over++; }
  return dark / UP.length * 0.7 + depth / UP.length * 0.3 - (over >= 2 ? 0.35 : 0);
}
export interface Sight { pano: number; angle: number; d: number; score: number }
/** A place on the ground seen by `panos`: the score, and the two crossing sights it rests on. */
export function scorePlace(rd: P2, panos: readonly GreyPano[]): { score: number; sights: [Sight, Sight] } | null {
  const seen: Sight[] = [];
  for (const [i, p] of panos.entries()) {
    const dx = rd[0] - p.rd[0], dy = rd[1] - p.rd[1], d = Math.hypot(dx, dy); if (d < NEAR_M || d > FAR_M) continue;
    const a = Math.atan2(dx, dy); let best: Sight = { pano: i, angle: a, d, score: 0 };
    for (let k = -SIDE_STEPS; k <= SIDE_STEPS; k++) { const angle = a + k * SIDE_M / d, s = postIn(p, angle, d) - Math.abs(k) * SIDE_COST; if (s > best.score) best = { pano: i, angle, d, score: s }; }
    seen.push(best);
  }
  if (seen.length < 2) return null;
  seen.sort((a, b) => b.score - a.score);
  const first = seen[0], second = seen.find(q => q !== first && Math.abs(Math.sin(q.angle - first.angle)) > CROSSING); if (!second) return null;
  const rest = seen.filter(q => q !== first && q !== second), more = rest.length ? rest.reduce((s, q) => s + q.score, 0) / rest.length * 0.15 : 0.05;
  return { score: (first.score + second.score) / 2 * 0.85 + more, sights: [first, second] };
}
