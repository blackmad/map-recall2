// Points just outside a hand-built model whose catalogue entry has no footprint: read off the model itself. Everything of it that
// reaches 2.5 m high is drawn on a half-metre grid seen from above; the points stand along the outside of that, never in a courtyard.
import { loadMaterialSoup } from '../landmarks/material-soup.ts';
import { soupFootprint, type Footprint } from '../../src/canalRecall/landmarks/osmUnderModels.ts';

export type V = [number, number];
export interface Placed { anchor: V; northOffsetDegrees?: number; mirror?: boolean; horizontalBasis?: { x: V; y: V } }
const CELL_M = 0.5, PAD = 4, NEAR = 2;

/** A point outside the outline, with the direction straight away from the wall. */
export type OutsidePoint = [x: number, y: number, nx: number, ny: number];

/** The points 0.5 to 1 m outside the outline, about one per `step` metres, in the ground's own metres; none when nothing stands up. */
export function outsidePoints(fp: Footprint, toLocal: (lng: number, lat: number) => V, step = 2): OutsidePoint[] {
  const { w, s, e, n } = fp.bounds, [x0, y0] = toLocal(w, s), [x1, y1] = toLocal(e, n), kx = (e - w) / (x1 - x0), ky = (n - s) / (y1 - y0);
  const W = Math.ceil((x1 - x0) / CELL_M) + 2 * PAD, H = Math.ceil((y1 - y0) / CELL_M) + 2 * PAD, FREE = 0, MODEL = 1, OUT = 2, grid = new Uint8Array(W * H);
  const mid = (i: number) => (i - PAD + 0.5) * CELL_M;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (fp.contains([w + mid(i) * kx, s + mid(j) * ky])) grid[j * W + i] = MODEL;
  // From the corner inwards: what this does not reach is a courtyard.
  const queue = [0]; grid[0] = OUT;
  while (queue.length) {
    const k = queue.pop()!, i = k % W, j = (k - i) / W;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const u = i + a, v = j + b;
      if (u >= 0 && v >= 0 && u < W && v < H && grid[v * W + u] === FREE) { grid[v * W + u] = OUT; queue.push(v * W + u); }
    }
  }
  const taken = new Set<string>(), out: OutsidePoint[] = [], bin = Math.max(1, Math.round(step / CELL_M));
  for (let j = NEAR; j < H - NEAR; j++) for (let i = NEAR; i < W - NEAR; i++) {
    if (grid[j * W + i] !== OUT) continue;
    let gap = Infinity, wx = 0, wy = 0;
    for (let b = -NEAR; b <= NEAR; b++) for (let a = -NEAR; a <= NEAR; a++) if (grid[(j + b) * W + i + a] === MODEL) { gap = Math.min(gap, Math.hypot(a, b)); wx -= a; wy -= b; }
    if (gap <= 1 || gap > NEAR) continue;
    const key = `${Math.floor(i / bin)},${Math.floor(j / bin)}`;
    if (!taken.has(key)) { taken.add(key); const l = Math.hypot(wx, wy) || 1; out.push([x0 + mid(i), y0 + mid(j), wx / l, wy / l]); }
  }
  return out;
}

/** The outline of a model file as the game places it; null when nothing of it reaches 2.5 m. */
export async function modelFootprint(file: string, p: Placed): Promise<Footprint | null> {
  const soup = await loadMaterialSoup(file);
  return soupFootprint(soup.positions, soup.indices, p.anchor, p.northOffsetDegrees ?? 0, { mirror: p.mirror, basis: p.horizontalBasis });
}
