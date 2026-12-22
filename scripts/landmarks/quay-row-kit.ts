import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {disc, put, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand} from './hand-block-kit';

/**
 * Parts the quay houses of the Prins Hendrikkade and Binnenkant share (monument rows, 2026-12-22): the deep nineteenth-century
 * entablature with its dentils and frieze lights, white stone blocks at window jambs, the hardstone plinth and stoop.
 * Every part is a finished piece of geometry placed at measured metres; colours come from the builder.
 */

/** A deep entablature: architrave moulding, plain frieze, dentil course, projecting crown. `y` = underside, frieze top, crown top. */
export function entablature(b: BuildingTools, F: FR, y: [number, number, number], col: Col, o: {proj?: number; dentils?: number; t0?: number; t1?: number; shade?: Col} = {}) {
  const [y0, y1, y2] = y, proj = o.proj ?? 0.5, t0 = o.t0 ?? 0, t1 = o.t1 ?? F.len;
  longBand(b, F, t0, t1, y0, y0 + 0.16, 0.12, col);
  longBand(b, F, t0, t1, y0 + 0.16, y1, 0.06, col);
  if (o.dentils) {
    const n = Math.max(2, Math.round((t1 - t0) / o.dentils)), p = (t1 - t0) / n;
    longBand(b, F, t0, t1, y1, y1 + 0.18, 0.1, o.shade ?? col);
    for (let k = 0; k < n; k++) slab(b, F.f, t0 + p * (k + 0.5), y1 + 0.02, p * 0.52, 0.15, 0.24, col, 0);
  }
  const y3 = y1 + (o.dentils ? 0.18 : 0);
  longBand(b, F, t0, t1, y3, y3 + (y2 - y3) * 0.45, proj * 0.68, col);
  longBand(b, F, t0, t1, y3 + (y2 - y3) * 0.45, y2, proj, col);
}
/** A round frieze light (oeil-de-boeuf): a moulded ring and a dark disc on the frieze's face at `out`. */
export function friezeLight(b: BuildingTools, F: FR, s: number, y: number, r: number, c: {ring: Col; dark: Col}, out = 0.06) {
  disc(b, F.f, s, y, r, 0.05, c.dark, out);
  ringSlab(b, F.f, s, y, r, r + 0.13, 0.1, c.ring, out);
}
/** White stone blocks either side of an opening, at each height in `ys` (the blocks' undersides). */
export function jambBlocks(b: BuildingTools, F: FR, s: number, w: number, ys: number[], col: Col, size: [number, number] = [0.26, 0.17]) {
  for (const y of ys) for (const sg of [-1, 1]) slab(b, F.f, s + sg * (w / 2 + size[0] / 2 + 0.02), y, size[0], size[1], 0.05, col, 0);
}
/**
 * A stoop: the landing at the door sill `y`, `w` wide at `s`, and a flight of steps to one side (-1 the viewer's left, 1 the
 * right) or straight out (0), with a thin iron rail when `rail` is given.
 */
export function stoop(b: BuildingTools, F: FR, s: number, y: number, w: number, side: -1 | 0 | 1, c: {stone: Col; rail?: Col}, depth = 1.0) {
  const n = Math.max(2, Math.round(y / 0.19)), rise = y / n, going = 0.27;
  slab(b, F.f, s, 0, w, y, depth, c.stone, 0);
  for (let k = 1; k < n; k++) {
    const h = y - rise * k;
    if (side) slab(b, F.f, s + side * (w / 2 + going * (k - 0.5)), 0, going, h, depth - 0.04, c.stone, 0);
    else slab(b, F.f, s, 0, w - 0.06 * k, h, going, c.stone, depth + going * (k - 1));
  }
  if (!c.rail) return;
  const post = (t: number, foot: number, out: number) => slab(b, F.f, t, foot, 0.045, 0.9, 0.045, c.rail!, out);
  if (side) {
    const o = depth - 0.12, far = s + side * (w / 2 + going * (n - 1.5)), near = s - side * (w / 2 - 0.08), turn = s + side * w / 2;
    post(near, y, o); post(turn, y, o); post(far, rise, o);
    slab(b, F.f, (near + turn) / 2, y + 0.9, Math.abs(turn - near) + 0.045, 0.05, 0.05, c.rail, o);
    const dx = far - turn, dy = rise - y, L = Math.hypot(dx, dy);
    const g = new T.BoxGeometry(L, 0.05, 0.05).rotateZ(Math.atan2(dy, dx) + (dx < 0 ? Math.PI : 0)).translate(0, 0, 0.025);
    put(b, F.f, g, (far + turn) / 2, (y + rise) / 2 + 0.92, o, c.rail);
  } else for (const sg of [-1, 1]) {
    const t = s + sg * (w / 2 - 0.08);
    post(t, y, depth - 0.1);
    slab(b, F.f, t, y + 0.9, 0.05, 0.05, depth - 0.05, c.rail, 0);
  }
}
