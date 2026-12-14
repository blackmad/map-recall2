import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './oba-geuzenveld-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * OBA Geuzenveld (Albardakade 3, 2002 library podium + 47.8 m residential tower).
 * Native east/south metres from BAG pand 0363100012121137 (oba-geuzenveld-footprints.json).
 */
export function buildObaGeuzenveld(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Exact 49-vertex BAG Footprint Podium (0..7.80 m grey-blue brick base, flat slate roof) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 7.80), 'brick');
  add(upwardRoofPlane(fullShape, 7.80), 'slate');
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i], q = ring[i + 1];
    const l = Math.hypot(q[0] - a[0], q[1] - a[1]);
    if (l < 0.8) continue;
    box((a[0] + q[0]) / 2, 7.68, (a[1] + q[1]) / 2, l + 0.12, 0.22, 0.34, 'stone', Math.atan2(-(q[1] - a[1]) / l, (q[0] - a[0]) / l));
  }

  // Setback 2nd-floor grey-brick library block on east podium (x = 18..48, z = -9..9, y = 7.80..11.60 m)
  box(33.0, 7.80, 0.0, 29.0, 3.80, 17.5, 'brick', 0);
  box(33.0, 11.58, 0.0, 29.2, 0.24, 17.7, 'stone', 0);
  // Windows on setback 2nd-floor block (S & N faces) with mullions & sills
  for (const sz of [8.75, -8.75]) {
    const out = sz > 0 ? 0.14 : -0.14;
    for (let i = 0; i < 6; i++) {
      const wx = 21.0 + i * 4.8;
      box(wx, 8.60, sz, 2.8, 2.2, 0.24, 'glass', 0);
      box(wx, 8.62, sz + out, 0.08, 2.16, 0.06, 'frame', 0);
      box(wx, 9.75, sz + out, 2.76, 0.07, 0.06, 'frame', 0);
      box(wx, 8.56, sz + out, 2.90, 0.09, 0.10, 'stone', 0);
    }
  }

  // ---- 2. Soaring 47.8 m Pale-Cream Residential Tower on the West Half (x = -11..15, z = -10..10, y = 7.80..47.80 m) ----
  box(2.0, 7.80, 0.0, 25.0, 40.00, 19.6, 'stone', 0);
  box(2.0, 47.78, 0.0, 25.3, 0.26, 19.9, 'slate', 0);
  // 12 regular residential storeys of framed windows on S, N, E, W tower faces
  for (let fl = 0; fl < 12; fl++) {
    const y0 = 9.4 + fl * 3.1;
    // S & N faces of tower
    for (const tz of [9.80, -9.80]) {
      const out = tz > 0 ? 0.14 : -0.14;
      for (let i = 0; i < 6; i++) {
        const wx = -8.0 + i * 4.0;
        box(wx, y0, tz, 2.4, 2.1, 0.24, 'glass', 0);
        box(wx, y0 + 0.02, tz + out, 0.07, 2.04, 0.06, 'frame', 0);
        box(wx, y0 + 1.15, tz + out, 2.36, 0.06, 0.06, 'frame', 0);
        box(wx, y0 - 0.03, tz + out, 2.48, 0.08, 0.08, 'dark', 0);
      }
    }
    // W & E faces of tower
    for (const tx of [-10.50, 14.50]) {
      const out = tx > 0 ? 0.14 : -0.14;
      for (let i = 0; i < 4; i++) {
        const wz = -6.6 + i * 4.4;
        box(tx, y0, wz, 0.24, 2.1, 2.4, 'glass', 0);
        box(tx + out, y0 + 0.02, wz, 0.06, 2.04, 0.07, 'frame', 0);
        box(tx + out, y0 + 1.15, wz, 0.06, 0.06, 2.36, 'frame', 0);
        box(tx + out, y0 - 0.03, wz, 0.08, 0.08, 2.48, 'dark', 0);
      }
    }
  }

  // ---- 3. Podium S (w01-179, 33.2 m) & N (w02-359, 33.2 m) Cantilevered White-Framed Library Ribbon ----
  for (const [a, q] of [
    [[16.115, 11.802], [49.34, 11.156]],
    [[48.825, -12.643], [15.62, -12.011]],
  ] as [[number, number], [number, number]][]) {
    const dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz); // 33.23 m
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    // Ground floor: grey-blue brick with regular horizontal ribbon windows (y = 0.80..3.10 m)
    const [ggx, ggz] = pt(len / 2, 0.0);
    box(ggx, 0.80, ggz, len - 3.6, 2.30, 0.20, 'glass', ang);

    // 1st floor: bold cantilevered white-framed 10-bay glazed library ribbon (y = 4.10..7.50 m)
    const span = len - 2.0; // 31.23 m
    const nBays = 10;
    const step = span / nBays;
    const u0 = 1.0;
    const [lgx, lgz] = pt(len / 2, 0.0);
    box(lgx, 4.10, lgz, span, 3.40, 0.20, 'glass', ang);
    // White top & bottom cantilevered fascia bands (+0.20 front, 10 cm clear of glass)
    const [fx, fz] = pt(len / 2, 0.14);
    box(fx, 3.82, fz, len - 0.6, 0.28, 0.16, 'stone', ang);
    box(fx, 7.50, fz, len - 0.6, 0.26, 0.16, 'stone', ang);
    // 11 crisp white vertical frame mullions dividing the 10 library bays (+0.28 front, 8 cm proud of fascia)
    for (let i = 0; i <= nBays; i++) {
      const [mx, mz] = pt(u0 + i * step, 0.21);
      box(mx, 4.04, mz, 0.34, 3.52, 0.14, 'stone', ang);
    }
  }

  // ---- 4. East End of Podium (w03-89: [53.163,10.352] -> [52.732,-11.972], len = 22.33 m) ----
  {
    const a: [number, number] = [53.163, 10.352];
    const q: [number, number] = [52.732, -11.972];
    const dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];
    const [gx, gz] = pt(len / 2, 0.0);
    box(gx, 0.80, gz, len - 2.4, 2.30, 0.20, 'glass', ang);
    box(gx, 4.10, gz, len - 2.0, 3.40, 0.20, 'glass', ang);
    const [fx, fz] = pt(len / 2, 0.14);
    box(fx, 3.82, fz, len - 0.6, 0.28, 0.16, 'stone', ang);
    box(fx, 7.50, fz, len - 0.6, 0.26, 0.16, 'stone', ang);
  }
}
