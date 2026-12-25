import type {BuildingTools} from './cultural-builders';
import {facetFrame, planPrism} from './canted-bay-kit';
import type {Col, FR} from './modern-front-kit';
import {ironRail} from './quay-row-kit';
import {timberWindow} from './wallen-more-kit';

type V2 = [number, number];
/**
 * A rounded house corner on the short wall that cuts it off: a drum in plan facets that swells `out` m from the wall over its whole length,
 * window rows bent along the drum (each facet its own light between `from` and `to`, counted from 0), moulded rings, and iron rails at chosen heights.
 * A ring's `e` is how far it stands out from the drum.
 */
export type RoundCorner = {
  out: number; y: [number, number]; facets?: number; wall: Col; frame: Col; windows: {y: [number, number]; rows?: number}[]; from?: number; to?: number;
  rings: {y: number; h: number; e: number; col: Col}[]; rails?: {y: number; h: number; e: number; col: Col}[];
};
export function roundCorner(b: BuildingTools, F: FR, o: RoundCorner) {
  const n = o.facets ?? 6, c = F.len / 2, plan = (e: number): V2[] => Array.from({length: n + 1}, (_, k): V2 => [c - (c + e) * Math.cos(k * Math.PI / n), (o.out + e) * Math.sin(k * Math.PI / n)]);
  const facet = (p: V2[], k: number) => { const [a, z] = [p[k], p[k + 1]], w = Math.hypot(z[0] - a[0], z[1] - a[1]), nn: V2 = [-(z[1] - a[1]) / w, (z[0] - a[0]) / w]; return {w, f: facetFrame(F.f, {a, b: z, normal: nn, width: w, index: k} as never)}; };
  planPrism(b, F.f, plan(0), o.y[0], o.y[1] - o.y[0], o.wall);
  for (const r of o.rings) planPrism(b, F.f, plan(r.e), r.y, r.h, r.col);
  for (let k = o.from ?? 1; k < (o.to ?? n - 1); k++) { const {w, f} = facet(plan(0), k); for (const r of o.windows) timberWindow(b, f, w / 2, r.y[0], w - 0.05, r.y[1] - r.y[0], {cols: 1, rows: r.rows ?? 2, frame: o.frame, glass: 'glass', sill: null, out: 0.02}); }
  for (const r of o.rails ?? []) for (let k = 0; k < n; k++) { const {w, f} = facet(plan(r.e), k); ironRail(b, {f, len: w} as FR, w / 2, w, r.y, r.h, r.col, -0.06); }
}
