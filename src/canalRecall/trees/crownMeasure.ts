/**
 * How tall and how wide each inventory tree really is, from the national laser height survey (AHN, 0.5 m, flown leaf-off).
 *
 * The top is the highest return within 2 m of the stem. The width is twice the mean reach over 16 directions: outward from
 * the stem while the canopy stays above 40 % of that top, ending where a neighbour's stem is nearer for its size, so two
 * crowns that meet share the gap. A direction that runs into a building says nothing and is left out.
 */
export interface Canopy {
  width: number; height: number; cell: number;
  /** Metres above the ground, row-major, south row first; NaN over buildings and where nothing is known. */
  above: Float32Array;
  /** 1 over a building. */
  building: Uint8Array;
}
export interface Stem { x: number; y: number }
/** Metres. `w` is null where buildings close in the crown on most sides. */
export interface Crown { h: number; w: number | null }

/** Lower than this is planting, a bench or a car, not a crown, metres. */
export const CROWN_MIN_M = 2.5;
const RAYS = 16, FREE = 6, STEM_R = 2, EDGE = 0.4, STEP = 0.5;

/** Each cell takes the highest of its 3 x 3: leaf-off returns are sparse inside a crown. Adds one cell to every edge. */
function closed(c: Canopy): Float32Array {
  const out = new Float32Array(c.above.length).fill(NaN);
  for (let r = 0; r < c.height; r++) for (let q = 0; q < c.width; q++) {
    const i = r * c.width + q; if (c.building[i]) continue;
    let m = -Infinity;
    for (let a = Math.max(0, r - 1); a <= Math.min(c.height - 1, r + 1); a++) for (let b = Math.max(0, q - 1); b <= Math.min(c.width - 1, q + 1); b++) { const v = c.above[a * c.width + b]; if (v > m) m = v; }
    if (m > -Infinity) out[i] = m;
  }
  return out;
}

/** One crown per stem (metres from the grid's south-west corner), null where nothing tall stands there. */
export function measureCrowns(c: Canopy, stems: readonly Stem[]): (Crown | null)[] {
  const g = closed(c), at = (x: number, y: number): number => { const q = Math.floor(x / c.cell), r = Math.floor(y / c.cell); return q < 0 || r < 0 || q >= c.width || r >= c.height ? -1 : r * c.width + q; };
  const tops = stems.map(s => {
    let top = 0;
    for (let dx = -STEM_R; dx <= STEM_R; dx += STEP) for (let dy = -STEM_R; dy <= STEM_R; dy += STEP) if (dx * dx + dy * dy <= STEM_R * STEM_R) { const i = at(s.x + dx, s.y + dy); if (i >= 0 && g[i] > top) top = g[i]; }
    return top;
  });
  const B = 25, bin = new Map<string, number[]>(), key = (x: number, y: number) => `${Math.floor(x / B)}_${Math.floor(y / B)}`;
  stems.forEach((s, i) => { const k = key(s.x, s.y), l = bin.get(k); if (l) l.push(i); else bin.set(k, [i]); });
  return stems.map((s, i) => {
    const top = tops[i]; if (top < CROWN_MIN_M) return null;
    const near: number[] = [];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of bin.get(key(s.x + a * B, s.y + b * B)) ?? []) if (j !== i && tops[j] >= CROWN_MIN_M && Math.hypot(stems[j].x - s.x, stems[j].y - s.y) < 25) near.push(j);
    const limit = Math.max(2, EDGE * top), reach = Math.min(14, 0.8 * top + 1);
    let sum = 0, free = 0;
    for (let k = 0; k < RAYS; k++) {
      const dx = Math.cos((k / RAYS) * 2 * Math.PI), dy = Math.sin((k / RAYS) * 2 * Math.PI);
      let r = 0, miss = 0, wall = false;
      for (let d = STEP; d <= reach; d += STEP) {
        const x = s.x + dx * d, y = s.y + dy * d, q = at(x, y);
        if (q < 0) break;
        if (c.building[q]) { wall = true; break; }
        if (near.some(j => Math.hypot(stems[j].x - x, stems[j].y - y) / Math.sqrt(tops[j]) < d / Math.sqrt(top))) break;
        if (g[q] >= limit) { r = d; miss = 0; } else if (++miss > 2) break;
      }
      if (wall) continue;
      sum += Math.max(0, r - c.cell); free++;
    }
    return { h: top, w: free >= FREE ? Math.max(1, (2 * sum) / free) : null };
  });
}
