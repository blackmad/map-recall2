import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './spinoza20first-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Spinoza20first (H.J.E. Wenckebachweg 44, 2022 secondary school).
 * Native east/south metres from BAG pand 0363100012253721 (spinoza20first-footprints.json).
 */
export function buildSpinoza20first(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Exact BAG Footprint Shell (0..13.40 m pale architectural concrete 3-storey podium, flat slate roof) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 13.40), 'concrete');
  add(upwardRoofPlane(fullShape, 13.40), 'slate');
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i], q = ring[i + 1];
    const l = Math.hypot(q[0] - a[0], q[1] - a[1]);
    if (l < 0.8) continue;
    box((a[0] + q[0]) / 2, 13.28, (a[1] + q[1]) / 2, l + 0.12, 0.22, 0.34, 'stone', Math.atan2(-(q[1] - a[1]) / l, (q[0] - a[0]) / l));
  }

  // Main ENE front chord along w01-62: (13.489, 4.278) -> (-22.72, -63.637), len = 76.96 m, brg 62 deg
  const A: [number, number] = [13.489, 4.278];
  const Q: [number, number] = [-22.72, -63.637];
  const dx = Q[0] - A[0], dz = Q[1] - A[1], len = Math.hypot(dx, dz); // 76.96 m
  const ux = dx / len, uz = dz / len;
  const nx = -uz, nz = ux; // outward ENE 62 deg
  const ang = Math.atan2(nx, nz);
  const pt = (u: number, out = 0): [number, number] => [A[0] + ux * u + nx * out, A[1] + uz * u + nz * out];

  // ---- 2. Stepped 4th-Storey North-East Wing (right half of w01-62.jpg, u = 38..76 m, y = 13.40..17.60 m) ----
  {
    const wingW = 37.0, wingD = 26.0;
    const [wx, wz] = pt(57.5, -wingD / 2 - 0.4);
    box(wx, 13.40, wz, wingW, 4.20, wingD, 'concrete', ang);
    // Dark charcoal rooftop fascia band above the 4th storey (y = 17.50..18.40 m, matching w01-62.jpg!)
    const [fx, fz] = pt(57.5, -wingD / 2 - 0.4);
    box(fx, 17.55, fz, wingW - 0.2, 0.85, wingD - 0.2, 'slate', ang);
    // 9 modular concrete bays across the 4th storey
    const pitch4 = (wingW - 1.6) / 9;
    for (let i = 0; i < 9; i++) {
      const u = 39.8 + (i + 0.5) * pitch4;
      const bw = pitch4 * 0.68;
      const [gx, gz] = pt(u, -0.40);
      box(gx, 14.0, gz, bw, 3.00, 0.24, 'glass', ang);
      const [fx, fz] = pt(u, -0.23);
      box(fx, 15.55, fz, bw, 0.07, 0.06, 'frame', ang);
      box(fx, 14.05, fz, 0.07, 2.90, 0.06, 'frame', ang);
      const [px, pz] = pt(u + pitch4 * 0.5, -0.22);
      box(px, 13.42, pz, 0.44, 4.10, 0.36, 'stone', ang);
    }
  }

  // ---- 3. Main 76.9 m ENE Modular Concrete Grid Facade (18 bays x 3 storeys + double-height central portal) ----
  {
    const nBays = 18;
    const margin = 2.0;
    const pitch = (len - margin * 2) / nBays; // 4.05 m
    const winW = pitch * 0.66;

    // Horizontal pale concrete floor-slab bands (front +0.26, clear of glass +0.10)
    for (const ly of [4.10, 8.30, 12.60]) {
      const [lx, lz] = pt(len / 2, 0.12);
      box(lx, ly, lz, len - 1.2, 0.52, 0.28, 'stone', ang);
    }
    // Projecting vertical concrete modular piers (front +0.36 -> 10 cm proud of bands -> 0 zfight!)
    for (let i = 0; i <= nBays; i++) {
      const pu = margin + i * pitch;
      const inPortal = i >= 8 && i <= 10; // double-height central entrance stair-hall (u = 33..45 m)
      const [px, pz] = pt(pu, 0.18);
      if (inPortal) {
        box(px, 8.30, pz, 0.44, 4.85, 0.36, 'stone', ang);
      } else {
        box(px, 0.0, pz, 0.44, 13.15, 0.36, 'stone', ang);
      }
    }

    // 18 bays across all 3 storeys (2nd floor continuous 18 bays; ground & 1st interrupted by central stair-hall)
    for (let i = 0; i < nBays; i++) {
      const u = margin + (i + 0.5) * pitch;
      const inPortal = i >= 7 && i <= 10;
      const [gx, gz] = pt(u, 0.0);
      // 2nd floor: continuous 18 regular bays (y = 8.95..12.40 m)
      box(gx, 8.95, gz, winW, 3.45, 0.20, 'glass', ang);
      const [mx, mz] = pt(u - winW * 0.18, 0.15);
      const [tx, tz] = pt(u - winW * 0.18, 0.15);
      // Ribbed grey aluminium ventilation louver panel on right third of each bay (+0.19, 9 cm clear of glass)
      const [lvx, lvz] = pt(u + winW * 0.24, 0.15);
      box(lvx, 9.00, lvz, winW * 0.36, 3.35, 0.08, 'dark', ang);

      if (!inPortal) {
        // Ground floor (y = 0.10..3.95 m) & 1st floor (y = 4.75..8.15 m)
        box(gx, 0.10, gz, winW, 3.85, 0.20, 'glass', ang);
        box(mx, 0.15, mz, 0.07, 3.75, 0.06, 'frame', ang);
        box(gx, 4.75, gz, winW, 3.40, 0.20, 'glass', ang);
        box(mx, 4.80, mz, 0.07, 3.30, 0.06, 'frame', ang);
        box(tx, 6.60, tz, winW * 0.56, 0.07, 0.06, 'frame', ang);
        box(lvx, 4.80, lvz, winW * 0.36, 3.30, 0.08, 'dark', ang);
      }
    }

    // Double-height recessed central entrance stair-hall glazing (u = 30.5..46.5 m, y = 0.10..8.15 m)
    const [px, pz] = pt(margin + 9 * pitch, 0.0);
    box(px, 0.10, pz, pitch * 3.8, 8.05, 0.20, 'glass', ang);
  }

  // ---- 4. Other Perimeter Facades (WSW e0/e2/e4, SSE e5, NNW e20) ----
  const otherEdges: [[number, number], [number, number], number][] = [
    [[-52.535, -47.72], [-22.581, 8.41], 14],
    [[-25.86, 10.156], [-15.351, 29.847], 5],
    [[-12.078, 28.104], [0.657, 51.955], 6],
    [[0.657, 51.955], [30.317, 36.152], 8],
    [[-23.238, -63.36], [-52.535, -47.72], 8],
  ];
  for (const [a, q, n] of otherEdges) {
    const l = Math.hypot(q[0] - a[0], q[1] - a[1]);
    const ux2 = (q[0] - a[0]) / l, uz2 = (q[1] - a[1]) / l;
    const nx2 = -uz2, nz2 = ux2;
    const ang2 = Math.atan2(nx2, nz2);
    const pt2 = (u: number, out = 0): [number, number] => [a[0] + ux2 * u + nx2 * out, a[1] + uz2 * u + nz2 * out];
    const pitch = (l - 3.2) / n;
    for (const ly of [4.10, 8.30, 12.60]) {
      const [lx, lz] = pt2(l / 2, 0.12);
      box(lx, ly, lz, l - 1.2, 0.48, 0.26, 'stone', ang2);
    }
    for (let i = 0; i < n; i++) {
      const u = 1.6 + (i + 0.5) * pitch;
      const [wx, wz] = pt2(u, 0.0);
      for (const [y0, h] of [[0.15, 3.8], [4.75, 3.4], [8.95, 3.4]] as [number, number][]) {
        box(wx, y0, wz, pitch * 0.64, h, 0.20, 'glass', ang2);
      }
    }
  }
}
