/**
 * Stall rows traced on aerial photos (scripts/data/markets/traced-rows.json) as market lines. Pure.
 *
 * A square has no kerb to measure a row from (build-lines.ts does that for the street markets), but the orthophotos are
 * flown on weekdays around noon and show the canvas itself. A traced row is its canvas edge over the aisle, in pixels of
 * a named image, so anyone can lay the trace over the same photo again. Trees, house fronts and the rider's lines cut a
 * row into runs exactly as they do on the streets.
 */
import { ROUTE_CLEAR_M, distToLine } from './clearance.js';
import { FACADE_CLEAR_M, STALL_BACK_M } from './facades.js';
import { FRONT_SETBACK_M, MIN_DEPTH_M, ROOF_CLEAR_M, type LngLat, type MarketLine, type MarketPaletteId, type MarketSide, type RowFill, type Weekday } from './placer.js';

/** An orthophoto cut: its layer, centre, half sizes (m) and scale. North up. */
export type TraceImage = { layer: string; at: LngLat; halfW: number; halfH: number; pxPerM: number };
/** `front`: the canvas edge over the aisle, [x0, y0, x1, y1] in image pixels; `serves`: the side the aisle lies on. */
export type TracedRow = { front: [number, number, number, number]; serves: 'n' | 'e' | 's' | 'w'; fill?: RowFill };
export type TracedMarket = {
  id: string; street: string; name: string; palette: MarketPaletteId; hours: Partial<Record<Weekday, [number, number]>>;
  /** Walkway (m) the photo shows between stalls and house fronts, where it is narrower than FACADE_CLEAR_M. */
  walkwayM?: number;
  evidence: string; photos: string; traces: { image: TraceImage; rows: TracedRow[] }[];
};
export type TracedFile = { version: 1; about: string; markets: TracedMarket[] };

/** What may stand in a row's way, near the market (lng/lat). */
export type Obstacles = { trees: readonly LngLat[]; routed: readonly { name: string; line: LngLat[] }[]; houses: readonly LngLat[][] };

const KY = 110540, KX = (lat: number): number => 111320 * Math.cos(lat * Math.PI / 180);
const TOWARD = { n: [0, 1], e: [1, 0], s: [0, -1], w: [-1, 0] } as const;
const STEP_M = 0.25;
/** A trunk this near a stall's frame breaks the run. */
export const TRUNK_CLEAR_M = 0.45;

const inside = (p: LngLat, ring: readonly LngLat[]): boolean => {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
};

/** An image pixel as lng/lat. */
export function pixelLngLat(i: TraceImage, x: number, y: number): LngLat {
  return [i.at[0] + (x / i.pxPerM - i.halfW) / KX(i.at[1]), i.at[1] + (i.halfH - y / i.pxPerM) / KY];
}

/** The reverse of pixelLngLat. */
export function imagePixel(i: TraceImage, [lng, lat]: LngLat): [number, number] {
  return [((lng - i.at[0]) * KX(i.at[1]) + i.halfW) * i.pxPerM, (i.halfH - (lat - i.at[1]) * KY) * i.pxPerM];
}

export type RowReport = { side: string; lengthM: number; runM: number; blockedM: Record<string, number>; backM: number };
/** A row may stand this much off where it was photographed: back from its aisle to clear the rider's line, or into it to clear a front. */
export const NUDGE_MAX_M = 1.25;

/**
 * One traced row as a market side: its kerb ROOF_CLEAR_M before the canvas, its runs where nothing is in the way. Where a
 * routed way runs down a narrow aisle (Van der Pekstraat: 2 m between the canvases), the row steps back from it;
 * where the game's deeper stall would reach into a front (Reigersbos, under the arcade canopies), it steps into the aisle.
 */
export function tracedSide(image: TraceImage, row: TracedRow, side: string, near: Obstacles, walkwayM = FACADE_CLEAR_M): { side: MarketSide; report: RowReport } {
  let best = sideAt(image, row, side, near, 0, walkwayM);
  const step = best.report.blockedM['routed way'] ? STEP_M : best.report.blockedM.house ? -STEP_M : 0;
  for (let k = 1; step && k * STEP_M <= NUDGE_MAX_M && Object.keys(best.report.blockedM).length; k++) {
    const next = sideAt(image, row, side, near, k * step, walkwayM);
    if (next.report.runM > best.report.runM + STEP_M) best = next;
  }
  return best;
}
function sideAt(image: TraceImage, row: TracedRow, side: string, near: Obstacles, backM: number, walkwayM: number): { side: MarketSide; report: RowReport } {
  const a = pixelLngLat(image, row.front[0], row.front[1]), b = pixelLngLat(image, row.front[2], row.front[3]), kx = KX(a[1]);
  const dx = (b[0] - a[0]) * kx, dy = (b[1] - a[1]) * KY, len = Math.hypot(dx, dy), tx = dx / len, ty = dy / len;
  // Unit normal toward the aisle, and which side of the drawn direction that is.
  const [sx, sy] = TOWARD[row.serves], left = -ty * sx + tx * sy > 0, nx = left ? -ty : ty, ny = left ? tx : -tx;
  const at = (s: number, o: number): LngLat => { const out = ROOF_CLEAR_M + o - backM; return [a[0] + (tx * s + nx * out) / kx, a[1] + (ty * s + ny * out) / KY]; };
  const why = (s: number): string => {
    const back = -(FRONT_SETBACK_M + STALL_BACK_M);
    for (let o = -ROOF_CLEAR_M; o >= back; o -= STEP_M) {
      const p = at(s, o);
      if (near.routed.some(l => distToLine(p, l.line) < ROUTE_CLEAR_M + STEP_M)) return 'routed way';
      if (o <= -FRONT_SETBACK_M && near.trees.some(t => Math.hypot((t[0] - p[0]) * kx, (t[1] - p[1]) * KY) < TRUNK_CLEAR_M)) return 'tree';
    }
    for (const o of [0, back, back - walkwayM]) if (near.houses.some(h => inside(at(s, o), h))) return 'house';
    return '';
  };
  const runs: [number, number][] = [], blockedM: Record<string, number> = {};
  let from: number | null = null;
  const n = Math.max(1, Math.round(len / STEP_M));
  for (let i = 0; i <= n; i++) {
    const s = len * i / n, w = why(s);
    if (w) blockedM[w] = (blockedM[w] ?? 0) + STEP_M;
    if (!w && from === null) from = s;
    if (from !== null && (w || i === n)) { const to = w ? len * (i - 1) / n : s; if (to - from > 1) runs.push([+from.toFixed(2), +to.toFixed(2)]); from = null; }
  }
  const kerb = [at(0, 0), at(len, 0)].map(p => p.map(v => +v.toFixed(7)) as LngLat);
  return {
    side: { side, kerb, aisle: left ? 1 : -1, depthM: MIN_DEPTH_M, runs, ...(row.fill ? { fill: row.fill } : {}) },
    report: { side, lengthM: +len.toFixed(1), runM: +runs.reduce((t, [p, q]) => t + q - p, 0).toFixed(1), blockedM, backM },
  };
}

/** A traced market as the line file's record, with what blocked each row. */
export function tracedLine(m: TracedMarket, near: Obstacles): { line: MarketLine; report: RowReport[] } {
  const sides: MarketSide[] = [], report: RowReport[] = [];
  for (const t of m.traces) for (const r of t.rows) { const x = tracedSide(t.image, r, `row ${sides.length + 1}`, near, m.walkwayM); sides.push(x.side); report.push(x.report); }
  return { line: { id: m.id, name: m.name, hours: m.hours, palette: m.palette, sides }, report };
}

/** Bounds [w, s, e, n] of a market's traced images. */
export function traceBox(m: TracedMarket): [number, number, number, number] {
  const c = m.traces.flatMap(({ image: i }) => [pixelLngLat(i, 0, 2 * i.halfH * i.pxPerM), pixelLngLat(i, 2 * i.halfW * i.pxPerM, 0)]);
  return [Math.min(...c.map(p => p[0])), Math.min(...c.map(p => p[1])), Math.max(...c.map(p => p[0])), Math.max(...c.map(p => p[1]))];
}
