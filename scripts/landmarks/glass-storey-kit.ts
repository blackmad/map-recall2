import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {Col} from './modern-front-kit';
import type {Pt} from './monument-front-kit';

/** Office volumes of glass storeys between floor edges, on any outline, round corners and curves included. Used by the Breitner tower and ABN AMRO. */

/** The outline moved outward by `d`; points run so that the inside lies on one side throughout. */
export function offset(ring: Pt[], d: number): Pt[] {
  const area = ring.reduce((a, p, i) => { const q = ring[(i + 1) % ring.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0), s = area > 0 ? 1 : -1;
  const normal = (p: Pt, q: Pt): Pt => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [s * (q[1] - p[1]) / l, -s * (q[0] - p[0]) / l]; };
  return ring.map((p, i) => {
    const a = normal(ring[(i + ring.length - 1) % ring.length], p), c = normal(p, ring[(i + 1) % ring.length]), k = 1 + a[0] * c[0] + a[1] * c[1];
    return [p[0] + d * (a[0] + c[0]) / k, p[1] + d * (a[1] + c[1]) / k];
  });
}
/** A flat slab of an outline between two heights. */
export function slabOf(b: BuildingTools, ring: Pt[], y0: number, y1: number, c: Col) {
  const g = new T.ExtrudeGeometry(new T.Shape(ring.map(p => new T.Vector2(p[0], p[1]))), {depth: y1 - y0, bevelEnabled: false}); g.rotateX(Math.PI / 2); b.add(g, c, 0, y1, 0);
}
/** A rectangle as an outline. */
export const rect = (x0: number, x1: number, z0: number, z1: number): Pt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** A rectangle with round corners. */
export function round(x0: number, x1: number, z0: number, z1: number, r: number): Pt[] {
  const out: Pt[] = [];
  for (const [cx, cz, a0] of [[x1 - r, z0 + r, -90], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, 90], [x0 + r, z0 + r, 180]]) for (let i = 0; i <= 4; i++) { const a = (a0 + i * 22.5) * Math.PI / 180; out.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); }
  return out;
}

export interface StoreyOptions {
  /** Leaves out the upright bars at places no rider can see, where another part stands against the glass. */
  skip?: (x: number, z: number) => boolean;
  /** Height of a floor edge, the distance between bars, and how far the edges stand before the glass. */
  band?: number; pitch?: number; proud?: number;
  glass?: Col; edge?: Col; bar?: Col;
}
/** Glass storeys inside an outline: a floor edge at every height in `bands` and thin upright bars on the sides longer than 1.2 m. */
export function storeys(b: BuildingTools, ring: Pt[], y0: number, y1: number, bands: number[], o: StoreyOptions = {}) {
  const band = o.band ?? 0.55, pitch = o.pitch ?? 1.75, edge = o.edge ?? 'white';
  slabOf(b, ring, y0, y1, o.glass ?? 'glass');
  for (const y of bands) slabOf(b, offset(ring, o.proud ?? 0.14), Math.max(y0 - 0.06, y), y + band > y1 - 0.1 ? y1 + 0.06 : y + band, edge);
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / pitch); if (l < 1.2) return;
    for (let k = 1; k < n; k++) {
      const x = p[0] + (q[0] - p[0]) * k / n, z = p[1] + (q[1] - p[1]) * k / n;
      if (!o.skip?.(x, z)) b.box(x, y0 + 0.02, z, 0.07, y1 - y0 - 0.04, 0.16, o.bar ?? 'bronze', -Math.atan2(q[1] - p[1], q[0] - p[0]));
    }
  });
}
