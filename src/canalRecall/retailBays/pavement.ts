// How high the pavement lies before each live shop bay (note 7246f9af, Oudezijds Voorburgwal: pots "floating" at a window).
// A bay's front, with what the shop puts outside, is drawn on its hand-made model's floor. That floor lies on the lowest ground
// near the model's anchor, while the street before one of its fronts may climb to a bridge. So the drawn ground is measured
// 0.75 m before each bay when the bays are published (scripts/retail-bays/build.ts) and kept as `RetailBay.pavedM`.
import { modelBaseOf, modelRise } from '../ownGround/modelBases.js';
import { LANDMARK_BASE_HALF_M, type RetailBay, type RetailBaysExtract } from './types.js';

type LngLat = readonly [number, number];
export interface PavementGround { ground: (x: number, y: number) => number; toLocal: (lng: number, lat: number) => [number, number]; /** Loads the ground of a box [x0, y0, x1, y1]. */ ready: (box: [number, number, number, number]) => Promise<unknown> }

const OUT_M = 0.75;
/** Ground further than this from the model's floor is a deck, a stair or a pit, not the pavement of this shop. */
export const PAVED_MAX_M = 2;

/** The ground before the middle of `bay` over the floor of its model at `at` (where its pand's front takes its base); undefined: unknown. */
export function pavedBefore(bay: RetailBay, model: string, anchor: LngLat, at: LngLat | undefined, g: PavementGround): number | undefined {
  const [ax, ay] = g.toLocal(anchor[0], anchor[1]);
  let floor = Infinity;
  for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) floor = Math.min(floor, g.ground(ax + dx * LANDMARK_BASE_HALF_M, ay + dy * LANDMARK_BASE_HALF_M));
  const [x, y] = at ? g.toLocal(at[0], at[1]) : [ax, ay]; floor += modelRise(modelBaseOf(model), x - ax, y - ay);
  const a = g.toLocal(bay.a[0], bay.a[1]), b = g.toLocal(bay.b[0], bay.b[1]), len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const nx = (b[1] - a[1]) / len, ny = -(b[0] - a[0]) / len; // out to the street, as bayEdge in frame.ts
  const z = g.ground((a[0] + b[0]) / 2 + nx * OUT_M, (a[1] + b[1]) / 2 + ny * OUT_M) - floor;
  return Number.isFinite(z) && Math.abs(z) <= PAVED_MAX_M ? Math.round(z * 100) / 100 : undefined;
}

/** Writes `pavedM` on every open bay of an extract whose model stands on an anchor (table.ts retailBayAnchor); returns how far each lies from its model's floor. */
export async function pavePublished(extract: Pick<RetailBaysExtract, 'bays' | 'anchors'>, g: PavementGround): Promise<number[]> {
  const found: number[] = [];
  for (const bays of Object.values(extract.bays)) {
    const open = bays.filter(b => b.mode === 'open'), first = open[0], anchor = first && extract.anchors?.[first.model];
    for (const b of bays) delete b.pavedM;
    if (!anchor) continue;
    // One pand's fronts share a base: the first bay's model's, at the mean of that model's bays (table.ts retailBayFloorPoint).
    const same = open.filter(b => b.model === first.model), mean = (k: 0 | 1) => same.reduce((v, b) => v + b.a[k] + b.b[k], 0) / (2 * same.length), at: LngLat = [mean(0), mean(1)];
    const pts = [g.toLocal(anchor[0], anchor[1]), ...open.flatMap(b => [g.toLocal(b.a[0], b.a[1]), g.toLocal(b.b[0], b.b[1])])], xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    await g.ready([Math.min(...xs) - 10, Math.min(...ys) - 10, Math.max(...xs) + 10, Math.max(...ys) + 10]);
    for (const b of open) { const z = pavedBefore(b, first.model, anchor, at, g); if (z !== undefined) { b.pavedM = z; found.push(z); } }
  }
  return found;
}
