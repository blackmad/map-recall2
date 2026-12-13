import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './metis-montessori-lyceum-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Metis Montessori Lyceum (Derde Oosterparkstraat 360, 1991 modernist school).
 * Native east/south metres from BAG pand 0363100012080098 (metis-montessori-lyceum-footprints.json).
 */
export function buildMetisMontessoriLyceum(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Exact BAG Footprint Shell (0..7.40 m olive-taupe brick, flat slate roof) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 7.40), 'brick');
  add(upwardRoofPlane(fullShape, 7.40), 'slate');

  /** Place a wide rectangular classroom window with slate-blue frame, white lower side spandrels & concrete lintel. */
  function schoolWindow(
    a: [number, number],
    q: [number, number],
    u: number,
    y0: number,
    w = 2.65,
    h = 2.20,
  ) {
    const dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (uu: number, out = 0): [number, number] => [a[0] + ux * uu + nx * out, a[1] + uz * uu + nz * out];

    // Glazing embedded -0.10 into wall, front +0.10 proud
    const [gx, gz] = pt(u, 0.0);
    box(gx, y0, gz, w, h, 0.20, 'glass', ang);
    // Concrete lintel above window (+0.16 proud, clear of glass by 6 cm)
    const [lx, lz] = pt(u, 0.08);
    box(lx, y0 + h + 0.02, lz, w + 0.16, 0.24, 0.16, 'concrete', ang);
    // Slate-blue vertical mullions (+0.19 proud, 9 cm clear of glass -> zero zfight-near)
    for (const du of [-w * 0.34, w * 0.34]) {
      const [mx, mz] = pt(u + du, 0.15);
      box(mx, y0 + 0.04, mz, 0.08, h - 0.08, 0.08, 'frame', ang);
    }
    // Lower side white spandrel panels (left & right corners of each bay, matching w01-337.jpg)
    for (const s of [-1, 1]) {
      const [sx, sz] = pt(u + s * (w * 0.42), 0.14);
      box(sx, y0 + 0.06, sz, w * 0.14, 0.44, 0.06, 'stone', ang);
    }
  }

  // ---- 2. Main NW Street Front (e1: (12.035,-20.954) -> (-21.56,-6.882), len = 36.42 m, 10 symmetrical bays) ----
  {
    const a: [number, number] = [12.035, -20.954];
    const q: [number, number] = [-21.56, -6.882];
    const dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (uu: number, out = 0): [number, number] => [a[0] + ux * uu + nx * out, a[1] + uz * uu + nz * out];

    const pitch = (len - 2.4) / 10; // 3.402 m
    for (let i = 0; i < 10; i++) {
      const u = 1.2 + (i + 0.5) * pitch;
      // Upper storey: all 10 symmetrical bays (y = 4.15..6.35 m)
      schoolWindow(a, q, u, 4.15, 2.65, 2.20);
      // Ground storey: 4 bays left + 4 bays right flanking the central 2-bay entrance
      if (i < 4 || i > 5) {
        schoolWindow(a, q, u, 0.65, 2.65, 2.20);
      }
    }
    // Central recessed two-bay main entrance (u = len / 2, width 6.8 m, y = 0.0..3.35 m)
    const [ex, ez] = pt(len / 2, 0.0);
    box(ex, 0.05, ez, 6.40, 2.85, 0.20, 'glass', ang);
    // Dark horizontal entrance fascia with motto stripe (y = 2.95..3.38 m)
    const [fx, fz] = pt(len / 2, 0.12);
    box(fx, 2.95, fz, 7.10, 0.42, 0.28, 'bronze', ang);
    // Entrance vertical door mullions
    for (const du of [-2.0, -0.75, 0.0, 0.75, 2.0]) {
      const [mx, mz] = pt(len / 2 + du, 0.15);
      box(mx, 0.08, mz, 0.10, 2.80, 0.08, 'frame', ang);
    }
  }

  // ---- 3. SW Side Front (e3..e4: (-21.51,-6.764) -> (-13.033,13.475), len = 21.95 m, 6 bays) ----
  {
    const a: [number, number] = [-21.51, -6.764];
    const q: [number, number] = [-13.033, 13.475];
    const len = Math.hypot(q[0] - a[0], q[1] - a[1]);
    const pitch = (len - 2.4) / 6;
    for (let i = 0; i < 6; i++) {
      const u = 1.2 + (i + 0.5) * pitch;
      schoolWindow(a, q, u, 4.15, 2.45, 2.20);
      schoolWindow(a, q, u, 0.65, 2.45, 2.20);
    }
  }

  // ---- 4. NE Side Front (e17: (20.564,-0.599) -> (12.101,-20.854), len = 21.95 m, 6 bays) ----
  {
    const a: [number, number] = [20.564, -0.599];
    const q: [number, number] = [12.101, -20.854];
    const len = Math.hypot(q[0] - a[0], q[1] - a[1]);
    const pitch = (len - 2.4) / 6;
    for (let i = 0; i < 6; i++) {
      const u = 1.2 + (i + 0.5) * pitch;
      schoolWindow(a, q, u, 4.15, 2.45, 2.20);
      schoolWindow(a, q, u, 0.65, 2.45, 2.20);
    }
  }

  // ---- 5. Stepped SE Rear Facades (e5, e7, e14, e16) ----
  const rearEdges: [[number, number], [number, number]][] = [
    [[-13.033, 13.475], [-5.921, 10.496]],
    [[-7.312, 7.175], [0.316, 3.98]],
    [[4.426, 2.258], [12.053, -0.937]],
    [[13.444, 2.384], [20.564, -0.599]],
  ];
  for (const [a, q] of rearEdges) {
    const len = Math.hypot(q[0] - a[0], q[1] - a[1]);
    for (const f of [0.30, 0.70]) {
      schoolWindow(a, q, len * f, 4.15, 2.30, 2.20);
      schoolWindow(a, q, len * f, 0.65, 2.30, 2.20);
    }
  }
}
