import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './oba-waterlandplein-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * OBA Waterlandplein (Waterlandplein 302, 2013 mixed-use library, shopping podium & residential towers).
 * Native east/south metres from BAG pand 0363100012239985 (oba-waterlandplein-footprints.json).
 */
export function buildObaWaterlandplein(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Exact 5-vertex BAG Footprint Podium (0..9.80 m dark-brown brick podium, flat slate roof) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 9.80), 'brick');
  add(upwardRoofPlane(fullShape, 9.80), 'slate');

  // Main NNW Waterlandplein front (e1: (29.188,-46.036) -> (-44.719,-13.27), len = 80.84 m, brg 336 deg)
  const A: [number, number] = [29.188, -46.036];
  const Q: [number, number] = [-44.719, -13.27];
  const dx = Q[0] - A[0], dz = Q[1] - A[1], len = Math.hypot(dx, dz); // 80.84 m
  const ux = dx / len, uz = dz / len;
  const nx = -uz, nz = ux; // outward NNW 336 deg
  const ang = Math.atan2(nx, nz);
  const pt = (u: number, out = 0): [number, number] => [A[0] + ux * u + nx * out, A[1] + uz * u + nz * out];

  // ---- 2. Stepped 6-Storey Dark-Brown & Ochre Brick Residential Slab (y = 9.80..26.50 m) ----
  {
    const slabW = 46.0, slabD = 22.0;
    const [sx, sz] = pt(26.0, -slabD / 2 - 4.0);
    box(sx, 9.80, sz, slabW, 16.70, slabD, 'brick', ang);
    // Warm ochre upper accent wing on the right half of the slab (top +20 cm, sides & end +12 cm proud -> 0 zfight!)
    const [ox, oz] = pt(37.6, -slabD / 2 - 4.0);
    box(ox, 20.40, oz, 23.2, 6.30, slabD + 0.24, 'ochre', ang);
    // 5 storeys of paired residential windows + crisp horizontal white brick bands on the NNW slab face
    for (let fl = 0; fl < 5; fl++) {
      const y0 = 11.2 + fl * 3.0;
      const [bx, bz] = pt(26.0, -3.76);
      box(bx, y0 + 0.55, bz, slabW - 0.8, 0.36, 0.18, 'stone', ang);
      for (let i = 0; i < 10; i++) {
        const u = 4.6 + (i + 0.5) * ((slabW - 3.2) / 10);
        const [gx, gz] = pt(u, -3.90);
        box(gx, y0, gz, 2.75, 1.85, 0.26, 'glass', ang);
      }
    }
    // High corner residential tower (y = 9.80..48.00 m on the SE side of the podium, windows on all 4 sides!)
    const [tx, tz] = pt(20.0, -38.0);
    box(tx, 9.80, tz, 22.0, 38.20, 22.0, 'brick', ang);
    for (let fl = 0; fl < 11; fl++) {
      const y0 = 12.0 + fl * 3.2;
      for (let i = 0; i < 4; i++) {
        const u = 11.0 + (i + 0.5) * 4.5;
        const [gx, gz] = pt(u, -27.0);
        box(gx, y0, gz, 2.6, 1.9, 0.24, 'glass', ang);
        const [gx2, gz2] = pt(u, -49.0);
        box(gx2, y0, gz2, 2.6, 1.9, 0.24, 'glass', ang);
        // ENE & WSW faces of corner tower
        const [ex, ez] = pt(9.0, -29.0 - (i + 0.5) * 4.5);
        box(ex, y0, ez, 0.24, 1.9, 2.6, 'glass', ang);
        const [wx, wz] = pt(31.0, -29.0 - (i + 0.5) * 4.5);
        box(wx, y0, wz, 0.24, 1.9, 2.6, 'glass', ang);
      }
    }
  }

  // ---- 3. Podium Facades (All 5 Pentagon Sides: 2-Storey Commercial & OBA Library Glazing) ----
  const edges: [[number, number], [number, number], number][] = [
    [[29.188, -46.036], [-44.719, -13.27], 12], // e1 NNW 80.8 m (w01-336!)
    [[57.211, 17.212], [29.188, -46.036], 10],  // e0 ENE 69.2 m
    [[-44.719, -13.27], [-53.642, 4.827], 3],   // e2 WNW 20.2 m
    [[-53.642, 4.827], [11.964, 37.266], 11],   // e3 SSW 73.2 m
    [[11.964, 37.266], [57.211, 17.212], 7],    // e4 SSE 49.5 m
  ];
  for (const [a, q, n] of edges) {
    const l = Math.hypot(q[0] - a[0], q[1] - a[1]);
    const ux2 = (q[0] - a[0]) / l, uz2 = (q[1] - a[1]) / l;
    const nx2 = -uz2, nz2 = ux2;
    const ang2 = Math.atan2(nx2, nz2);
    const pt2 = (u: number, out = 0): [number, number] => [a[0] + ux2 * u + nx2 * out, a[1] + uz2 * u + nz2 * out];

    const pitch = (l - 3.6) / n;
    const winW = pitch * 0.78;
    for (let i = 0; i < n; i++) {
      const u = 1.8 + (i + 0.5) * pitch;
      const [gx, gz] = pt2(u, 0.0);
      // Ground-floor shopfront (y = 0.05..3.55 m) & 1st-floor library/health-centre band (y = 4.30..7.25 m)
      box(gx, 0.05, gz, winW, 3.50, 0.20, 'glass', ang2);
      box(gx, 4.30, gz, winW, 2.95, 0.20, 'glass', ang2);
    }
    // Crisp dark horizontal canopy band between ground & 1st floor (+0.18 front)
    const [cx, cz] = pt2(l / 2, 0.10);
    box(cx, 3.70, cz, l - 2.0, 0.42, 0.20, 'slate', ang2);
  }
}
