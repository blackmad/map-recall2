import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {dormer, entablature} from './quay-row-kit';

type V2 = [number, number];
type Span = {t0?: number; t1?: number};
/** The corner house of Kalkmarkt 1-2 and Prins Hendrikkade 155-156, two models that meet on the corner: the parts both fronts share. */
/** A cream frame 14 cm wide round a window, with a lid and a sill. */
export function wideFrame(t: BuildingTools, F: FR, s: number, w: number, [y0, y1]: [number, number], c: Col) {
  for (const sg of [-1, 1]) slab(t, F.f, s + sg * (w / 2 + 0.07), y0, 0.14, y1 - y0, 0.06, c, 0);
  slab(t, F.f, s, y1, w + 0.28, 0.15, 0.06, c, 0); slab(t, F.f, s, y1 + 0.15, w + 0.34, 0.06, 0.13, c, 0); slab(t, F.f, s, y0 - 0.13, w + 0.3, 0.13, 0.1, c, 0);
}
/** The cream cornice with dentils, its foot at `y`, 1.04 m high. */
export function cornerCrown(t: BuildingTools, F: FR, y: number, c: Col, o: Span = {}) {
  const t0 = o.t0 ?? 0, t1 = o.t1 ?? F.len;
  longBand(t, F, t0, t1, y, y + 0.14, 0.12, c); longBand(t, F, t0, t1, y + 0.14, y + 0.36, 0.05, c); entablature(t, F, [y + 0.36, y + 0.52, y + 1.04], c, {proj: 0.6, dentils: 0.3, t0, t1});
}
/** The cream lintel over the ground floor with the grey moulding on it, its foot at `y`. */
export function cornerBelt(t: BuildingTools, F: FR, y: number, c: {lintel: Col; moulding: Col}, o: Span = {}) {
  const t0 = o.t0 ?? 0, t1 = o.t1 ?? F.len;
  longBand(t, F, t0, t1, y, y + 0.34, 0.2, c.lintel); longBand(t, F, t0, t1, y + 0.34, y + 0.54, 0.08, c.moulding); longBand(t, F, t0, t1, y + 0.54, y + 0.68, 0.2, c.moulding);
}
/** The round-headed dormer behind the cornice (foot at `y`) with its hoist beam. */
export function cornerDormer(t: BuildingTools, F: FR, s: number, y: number, c: {trim: Col; frame: Col; dark: Col; beam: Col}) {
  dormer(t, F, s, y, 1.3, 1.2, c, {flat: true, out: 0.0, deep: 1.8});
  poly(t, F.f, s, y + 1.34, Array.from({length: 9}, (_, k): V2 => [0.72 * Math.cos(k * Math.PI / 8), 0.4 * Math.sin(k * Math.PI / 8)]), 1.7, c.trim, -1.7);
  drawHoistBeam(t, F, s, y + 1.7, {c: c.beam, reach: 1.2, out: 0.1});
}
