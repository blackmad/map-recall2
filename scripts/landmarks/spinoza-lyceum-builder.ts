import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './spinoza-lyceum-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

type Colour = Parameters<BuildingTools['add']>[1];

/**
 * Spinoza Lyceum (Peter van Anrooystraat 8, 2013 building on canal-side plot).
 * Native east/south metres from BAG pand 0363100012237427 (spinoza-lyceum-footprints.json).
 */
export function buildSpinozaLyceum(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Exact BAG Footprint Shell (0..2.8 m dark charcoal plinth, 2.8..11.2 m warm red-brown brick, flat roof) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 2.8), 'concrete');
  add(openTopPrism(fullShape, 2.8, 11.2), 'brick');
  add(upwardRoofPlane(fullShape, 11.2), 'slate');
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i], q = ring[i + 1];
    const l = Math.hypot(q[0] - a[0], q[1] - a[1]);
    if (l < 0.8) continue;
    box((a[0] + q[0]) / 2, 11.08, (a[1] + q[1]) / 2, l + 0.12, 0.22, 0.34, 'stone', Math.atan2(-(q[1] - a[1]) / l, (q[0] - a[0]) / l));
  }

  /** Helper to place a crisp curtain-wall band with white pilasters along any straight BAG edge (a -> b). */
  function pilasterCurtainWall(a: [number, number], q: [number, number], u0: number, u1: number, pilasterStep = 2.8) {
    const dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux; // outward normal for CW ring in (x,z)
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    const span = u1 - u0;
    const um = (u0 + u1) / 2;
    const nBays = Math.max(1, Math.round(span / pilasterStep));
    const step = span / nBays;
    // Continuous two-storey glazing (y = 3.2 .. 10.2 m, embedded -0.10 into wall, front +0.10 proud)
    const [gx, gz] = pt(um, 0.0);
    box(gx, 3.20, gz, span, 7.00, 0.20, 'glass', ang);
    // Horizontal mid-storey floor band (front at +0.20, 10 cm proud of glass -> 0 zfight-near)
    const [mx, mz] = pt(um, 0.14);
    box(mx, 6.50, mz, span, 0.40, 0.12, 'concrete', ang);
    // Horizontal transoms & sill (+0.15, clear of glass)
    box(mx, 3.16, mz, span, 0.10, 0.10, 'stone', ang);
    box(mx, 4.95, mz, span, 0.08, 0.08, 'white', ang);
    box(mx, 8.45, mz, span, 0.08, 0.08, 'white', ang);
    box(mx, 10.18, mz, span, 0.10, 0.10, 'stone', ang);
    // Crisp projecting white vertical pilasters (front at +0.29, 9 cm proud of band)
    for (let i = 0; i <= nBays; i++) {
      const [px, pz] = pt(u0 + i * step, 0.22);
      box(px, 3.15, pz, 0.36, 7.10, 0.14, 'white', ang);
      box(px, 1.75, pz, 0.10, 0.80, 0.06, 'white', ang);
    }
    // Ground-floor clerestory ribbon glazing on dark plinth (y = 1.75 .. 2.55 m)
    const [cx, cz] = pt(um, 0.0);
    box(cx, 1.75, cz, span, 0.80, 0.20, 'glass', ang);
  }

  // ---- 2. NNW Canal Front (e10: (18.504,-41.24) -> (-14.739,-26.683), len = 36.29 m) ----
  pilasterCurtainWall([18.504, -41.24], [-14.739, -26.683], 1.8, 34.5, 2.72);

  // ---- 3. NW Corner Continuation (e11: (-14.739,-26.683) -> (-23.89,-23.795), len = 9.60 m) ----
  pilasterCurtainWall([-14.739, -26.683], [-23.89, -23.795], 1.2, 6.2, 2.4);

  // ---- 4. West Front (e12: (-23.89,-23.795) -> (-12.731,11.303), len = 36.83 m) ----
  pilasterCurtainWall([-23.89, -23.795], [-12.731, 11.303], 2.0, 34.8, 2.72);

  // ---- 5. South Schoolyard Front (e6: (-0.51,5.971) -> (33.936,-9.101), len = 37.60 m) ----
  pilasterCurtainWall([-0.51, 5.971], [33.936, -9.101], 2.0, 35.6, 2.8);

  // ---- 6. East Front (e8: (33.585,-9.903) -> (19.651,-41.745), len = 34.76 m, w04-66!) ----
  // Left half (u = 0.8..15.2): sweeping panoramic two-storey glazed hall with bold white fascia band above!
  // Right half (u = 15.2..34.0): monumental warm-brick gym wall pierced by a single tall vertical stair slot!
  {
    const a: [number, number] = [33.585, -9.903];
    const q: [number, number] = [19.651, -41.745];
    const dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz); // 34.76 m
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux; // outward ENE
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    // Panoramic glazed corner hall (u = 1.0..15.0, y = 2.9..8.8 m) + bold white fascia band (y = 8.8..10.4 m)
    const [gx, gz] = pt(8.0, 0.0);
    box(gx, 2.95, gz, 14.0, 5.85, 0.20, 'glass', ang);
    const [fx, fz] = pt(8.0, 0.06);
    box(fx, 8.85, fz, 14.2, 1.55, 0.24, 'white', ang);
    for (let u = 1.2; u <= 15.0; u += 3.4) {
      const [px, pz] = pt(u, 0.12);
      box(px, 2.95, pz, 0.18, 5.85, 0.12, 'white', ang);
    }
    // Ground-floor clerestory ribbon under the whole east facade
    const [cx, cz] = pt(17.4, 0.0);
    box(cx, 1.85, cz, 32.0, 0.75, 0.20, 'glass', ang);
    // Single tall vertical stair slot window in the monumental warm-brick gym wall (u = 28.5, y = 3.0..10.4 m)
    const [sx, sz] = pt(28.5, 0.0);
    box(sx, 3.05, sz, 1.85, 7.35, 0.20, 'glass', ang);
  }
}
