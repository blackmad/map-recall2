import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './oba-slotermeer-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * OBA Slotermeer / De Honingraat (Slotermeerlaan 103, 2013).
 * Native east/south metres from BAG pand 0363100012241007 (oba-slotermeer-footprints.json, with 1 courtyard hole).
 */
export function buildObaSlotermeer(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const rings = source.rings as [number, number][][];

  function makeShape(pts: [number, number][], holes: [number, number][][] = []) {
    const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
    for (const h of holes) s.holes.push(new T.Path(h.map(p => new T.Vector2(p[0], p[1]))));
    return s;
  }

  // ---- 1. Exact BAG Footprint Shell with interior courtyard (0..18.80 m warm taupe-grey brick) ----
  const fullShape = makeShape(rings[0], rings.slice(1));
  add(openTopPrism(fullShape, 0, 18.80), 'brick');
  add(upwardRoofPlane(fullShape, 18.80), 'slate');

  // Main N street front (e2: (32.786,-9.632) -> (-14.019,-22.071), len = 48.43 m, brg 15 deg)
  const A: [number, number] = [32.786, -9.632];
  const Q: [number, number] = [-14.019, -22.071];
  const dx = Q[0] - A[0], dz = Q[1] - A[1], len = Math.hypot(dx, dz);
  const ux = dx / len, uz = dz / len;
  const nx = -uz, nz = ux;
  const ang = Math.atan2(nx, nz);
  const pt = (u: number, out = 0): [number, number] => [A[0] + ux * u + nx * out, A[1] + uz * u + nz * out];

  // ---- 2. Stepped 6-storey East Wing (left side of w02-15.jpg, u = 0.5..20.5 m, y = 18.80..25.20 m) ----
  {
    const wingW = 19.6, wingD = 14.0;
    const [wx, wz] = pt(10.4, -wingD / 2 - 0.15);
    box(wx, 18.80, wz, wingW, 6.40, wingD, 'brick', ang);
    // Two extra upper storeys of residential windows on the 6-storey east wing
    for (const y0 of [19.4, 22.4]) {
      for (let i = 0; i < 5; i++) {
        const u = 1.6 + (i + 0.5) * (17.2 / 5);
        const [gx, gz] = pt(u, -0.15);
        box(gx, y0, gz, 2.20, 2.00, 0.24, 'glass', ang);
      }
    }
    // Recessed rooftop penthouse behind the right 4-storey wing (y = 18.80..20.80 m)
    const [px, pz] = pt(34.0, -5.5);
    box(px, 18.80, pz, 24.0, 2.00, 8.0, 'brick', ang);
  }

  // ---- 3. Main North Facade (e2, 48.43 m): Ground shopfronts, 1st-floor panoramic library windows, 11 upper axes ----
  {
    // Ground-floor retail / library glazing (y = 0.05..3.55 m)
    const [rgx, rgz] = pt(len / 2, 0.0);
    box(rgx, 0.05, rgz, len - 3.0, 3.50, 0.20, 'glass', ang);
    // Signature tall 1st-floor panoramic library windows in crisp white frames (y = 4.30..7.85 m)
    box(rgx, 4.30, rgz, len - 3.0, 3.55, 0.20, 'glass', ang);
    for (let i = 0; i <= 14; i++) {
      const u = 1.5 + i * ((len - 3.0) / 14);
      const [mx, mz] = pt(u, 0.15);
      box(mx, 4.26, mz, 0.12, 3.63, 0.08, 'stone', ang);
    }
    // 11 symmetrical upper residential window axes across 2nd & 3rd storeys (y = 9.20..11.60 & 13.00..15.40 m)
    const pitch = (len - 3.6) / 11;
    for (let i = 0; i < 11; i++) {
      const u = 1.8 + (i + 0.5) * pitch;
      const [gx, gz] = pt(u, 0.0);
      for (const y0 of [9.20, 13.40]) {
        box(gx, y0, gz, 2.35, 2.35, 0.20, 'glass', ang);
        const [sx, sz] = pt(u, 0.15);
        box(sx, y0 - 0.06, sz, 2.45, 0.10, 0.08, 'stone', ang);
      }
    }
  }

  // ---- 4. Other Perimeter Facades (East e0/e11, South e9/e10, West e6/e8) ----
  const otherEdges: [[number, number], [number, number], number][] = [
    [[32.053, 5.237], [35.767, -8.869], 4],
    [[25.956, 28.243], [32.053, 5.237], 6],
    [[-23.836, 15.044], [2.645, 22.064], 7],
    [[2.645, 22.064], [25.956, 28.243], 6],
    [[-17.479, -8.991], [-20.1, 0.919], 3],
    [[-21.203, 5.088], [-23.836, 15.044], 3],
  ];
  for (const [a, q, n] of otherEdges) {
    const l = Math.hypot(q[0] - a[0], q[1] - a[1]);
    const ux2 = (q[0] - a[0]) / l, uz2 = (q[1] - a[1]) / l;
    const nx2 = -uz2, nz2 = ux2;
    const ang2 = Math.atan2(nx2, nz2);
    const pt2 = (u: number, out = 0): [number, number] => [a[0] + ux2 * u + nx2 * out, a[1] + uz2 * u + nz2 * out];
    const [gx, gz] = pt2(l / 2, 0.0);
    box(gx, 0.10, gz, l - 2.4, 3.40, 0.20, 'glass', ang2);
    box(gx, 4.30, gz, l - 2.4, 3.45, 0.20, 'glass', ang2);
    const pitch = (l - 2.4) / n;
    for (let i = 0; i < n; i++) {
      const u = 1.2 + (i + 0.5) * pitch;
      const [wx, wz] = pt2(u, 0.0);
      for (const y0 of [9.20, 13.40]) box(wx, y0, wz, Math.min(2.2, pitch * 0.56), 2.30, 0.20, 'glass', ang2);
    }
  }
}
