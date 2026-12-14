import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './stadsloket-nieuw-west-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Stadsloket Nieuw-West (Osdorpplein 946, 2022).
 * Native east/south metres from BAG pand 0363100012253671 (stadsloket-nieuw-west-footprints.json, with 2 courtyard holes).
 */
export function buildStadsloketNieuwWest(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const rings = source.rings as [number, number][][];

  function makeShape(pts: [number, number][], holes: [number, number][][] = []) {
    const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
    for (const h of holes) {
      s.holes.push(new T.Path(h.map(p => new T.Vector2(p[0], p[1]))));
    }
    return s;
  }

  // ---- 1. Exact BAG Footprint Shell with 2 Interior Courtyards (0..3.60 m dark plinth, 3.60..12.40 m pale cream brick) ----
  const fullShape = makeShape(rings[0], rings.slice(1));
  add(openTopPrism(fullShape, 0, 3.60), 'concrete');
  add(openTopPrism(fullShape, 3.60, 12.40), 'stone');
  add(upwardRoofPlane(fullShape, 12.40), 'slate');
  for (let i = 0; i < rings[0].length - 1; i++) {
    const a = rings[0][i], q = rings[0][i + 1];
    const l = Math.hypot(q[0] - a[0], q[1] - a[1]);
    if (l < 0.8) continue;
    box((a[0] + q[0]) / 2, 12.28, (a[1] + q[1]) / 2, l + 0.12, 0.22, 0.34, 'stone', Math.atan2(-(q[1] - a[1]) / l, (q[0] - a[0]) / l));
  }

  // ---- 2. Stepped-up 6-storey Warm Brown-Brick Residential Wing on the East/SE side (y = 12.40..23.40 m) ----
  // Aligned with the east wing edges (e30 -> e39, ~20 m deep x 74 m long)
  {
    const a: [number, number] = [68.934, 0.946];
    const q: [number, number] = [45.587, -71.542];
    const dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz); // ~76 m
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux; // outward ENE 72 deg
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    const wingD = 18.0;
    const [wx, wz] = pt(len * 0.50, -wingD / 2 - 1.2);
    box(wx, 12.40, wz, len - 4.0, 11.00, wingD, 'brick', ang);
    box(wx, 23.38, wz, len - 3.6, 0.24, wingD + 0.32, 'stone', ang);
    // 3 upper tiers of framed residential windows & stringcourses on the east face of the 6-storey wing
    for (let fl = 0; fl < 3; fl++) {
      const y0 = 13.4 + fl * 3.3;
      const [lx, lz] = pt(len * 0.50, -1.16);
      box(lx, y0 - 0.14, lz, len - 4.2, 0.12, 0.16, 'stone', ang);
      for (let i = 0; i < 14; i++) {
        const u = 4.0 + (i + 0.5) * ((len - 8.0) / 14);
        const [gx, gz] = pt(u, -1.2);
        box(gx, y0, gz, 2.6, 2.2, 0.24, 'glass', ang);
        const [fx, fz] = pt(u, -1.03);
        box(fx, y0 + 2.12, fz, 2.58, 0.08, 0.06, 'frame', ang);
        box(fx, y0 + 1.15, fz, 2.58, 0.06, 0.06, 'frame', ang);
        box(fx, y0 + 0.08, fz, 0.07, 2.04, 0.06, 'frame', ang);
      }
    }
  }

  /** Place regular French-balcony vertical windows along a straight civic podium edge (a -> q). */
  function civicFacade(a: [number, number], q: [number, number], nBays: number, margin = 2.0) {
    const dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    // Dark glazed ground-floor civic ribbon (y = 0.05..3.35 m) + vertical mullions
    const [rgx, rgz] = pt(len / 2, 0.0);
    box(rgx, 0.05, rgz, len - margin * 2, 3.30, 0.20, 'glass', ang);
    const pitch = (len - margin * 2) / nBays;
    for (let i = 0; i <= nBays; i++) {
      const [mx, mz] = pt(margin + i * pitch, 0.14);
      box(mx, 0.05, mz, 0.10, 3.30, 0.06, 'frame', ang);
    }

    const winW = Math.min(2.10, pitch * 0.50);
    for (let i = 0; i < nBays; i++) {
      const u = margin + (i + 0.5) * pitch;
      const [gx, gz] = pt(u, 0.0);
      // 1st and 2nd upper storeys (French-balcony full-height windows, y = 4.25..6.85 & 7.85..10.45 m)
      for (const y0 of [4.25, 7.85]) {
        box(gx, y0, gz, winW, 2.60, 0.20, 'glass', ang);
        // Subtle bronze Juliet balcony rail + central frame mullion & transom (+0.15 proud, clear of glass)
        const [bx, bz] = pt(u, 0.15);
        box(bx, y0 + 0.95, bz, winW - 0.08, 0.07, 0.08, 'bronze', ang);
        box(bx, y0 + 1.85, bz, winW - 0.04, 0.06, 0.06, 'frame', ang);
        box(bx, y0 + 0.08, bz, 0.07, 2.44, 0.06, 'frame', ang);
      }
    }
  }

  // ---- 3. Main Civic Podium Facades ----
  // S Civic Front (e29: (0.305,30.852) -> (54.004,13.588), len = 56.41 m, 12 symmetrical French-balcony bays!)
  civicFacade([0.305, 30.852], [54.004, 13.588], 12, 2.2);
  // S East Corner Wing (e30: 17.75 m, 4 bays)
  civicFacade([54.004, 13.588], [70.919, 8.193], 4, 1.8);
  // W Front (e2: (-51.163,-20.205) -> (-34.894,30.56), len = 53.31 m, 12 bays)
  civicFacade([-51.163, -20.205], [-34.894, 30.56], 12, 2.2);
  // E Front (e37: 23.74 m + e39: 52.41 m)
  civicFacade([68.934, 0.946], [61.68, -21.663], 5, 1.8);
  civicFacade([61.602, -21.639], [45.587, -71.542], 11, 2.2);
  // N Fronts (e43: 29.27 m, e47: 32.39 m)
  civicFacade([32.983, -67.581], [5.119, -58.634], 6, 2.0);
  civicFacade([19.417, -30.678], [-11.438, -20.833], 7, 2.0);
}
