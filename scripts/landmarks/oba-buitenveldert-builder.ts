import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './oba-buitenveldert-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * OBA Buitenveldert (Willem van Weldammelaan 5, 1968 modernist library).
 * Native east/south metres from BAG pand 0363100012135359 (oba-buitenveldert-footprints.json).
 */
export function buildObaBuitenveldert(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Exact 80-vertex BAG Footprint Shell (0..9.60 m smooth light-grey stucco, flat slate roof) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 9.60), 'concrete');
  add(upwardRoofPlane(fullShape, 9.60), 'slate');
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i], q = ring[i + 1];
    const l = Math.hypot(q[0] - a[0], q[1] - a[1]);
    if (l < 0.8) continue;
    box((a[0] + q[0]) / 2, 9.48, (a[1] + q[1]) / 2, l + 0.10, 0.20, 0.28, 'stone', Math.atan2(-(q[1] - a[1]) / l, (q[0] - a[0]) / l));
  }

  // Compact rooftop mechanical penthouse (visible in w02-270.jpg, y = 9.60..11.80 m)
  box(3.5, 9.60, -8.5, 6.5, 2.20, 5.2, 'concrete', 0);
  box(3.5, 11.72, -8.5, 6.7, 0.18, 5.4, 'stone', 0);

  // ---- 2. West Street Front (e26: (-7.635,-21.714) -> (-7.719,-0.964), len = 20.75 m, w02-270.jpg) ----
  {
    const a: [number, number] = [-7.635, -21.714];
    const q: [number, number] = [-7.719, -0.964];
    const dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz); // 20.75 m
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux; // outward W 270 deg
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    // Bold OBA-red base spandrel band (y = 0.0..0.72 m, +0.16 proud)
    const [rx, rz] = pt(len / 2, 0.08);
    box(rx, 0.0, rz, len - 0.30, 0.72, 0.16, 'red', ang);
    // Continuous silver-framed ground-floor library storefront glazing (y = 0.76..2.85 m)
    const [gx, gz] = pt(len / 2, 0.0);
    box(gx, 0.76, gz, len - 0.40, 2.10, 0.20, 'glass', ang);
    // Crisp pale-silver vertical storefront mullions (+0.19 proud, 9 cm clear of glass)
    for (let i = 0; i <= 10; i++) {
      const u = 0.20 + i * ((len - 0.40) / 10);
      const [mx, mz] = pt(u, 0.15);
      box(mx, 0.74, mz, 0.08, 2.14, 0.08, 'stone', ang);
    }
    // Thin silver canopy drip-edge above storefront (y = 2.88..3.00 m)
    const [cx, cz] = pt(len / 2, 0.12);
    box(cx, 2.88, cz, len - 0.20, 0.12, 0.24, 'stone', ang);

    // Eight symmetrical narrow tall vertical slit windows across the light-grey stucco upper wall (y = 3.85..5.85 m)
    const slitPitch = (len - 2.6) / 8; // 2.27 m
    for (let i = 0; i < 8; i++) {
      const u = 1.3 + (i + 0.5) * slitPitch;
      const [sx, sz] = pt(u, 0.0);
      box(sx, 3.85, sz, 0.48, 2.00, 0.20, 'glass', ang);
      const [fx, fz] = pt(u, 0.14);
      box(fx, 3.83, fz, 0.58, 0.08, 0.08, 'stone', ang);
      box(fx, 5.79, fz, 0.54, 0.08, 0.06, 'stone', ang);
    }

    // High 3-pane horizontal ribbon window at the south-west corner (u = 15.8..20.2 m, y = 7.45..8.55 m)
    const [hx, hz] = pt(18.0, 0.0);
    box(hx, 7.45, hz, 4.40, 1.10, 0.20, 'glass', ang);
    for (const du of [-0.75, 0.75]) {
      const [mx, mz] = pt(18.0 + du, 0.15);
      box(mx, 7.48, mz, 0.08, 1.04, 0.08, 'stone', ang);
    }
  }

  // ---- 3. East Front (e1: (17.958,12.109) -> (18.177,-22.6), len = 34.71 m) ----
  {
    const a: [number, number] = [17.958, 12.109];
    const q: [number, number] = [18.177, -22.6];
    const dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    const [gx, gz] = pt(len / 2, 0.0);
    box(gx, 0.75, gz, len - 2.4, 2.10, 0.20, 'glass', ang);
    box(gx, 4.40, gz, len - 2.4, 2.00, 0.20, 'glass', ang);
    for (let u = 2.0; u <= len - 2.0; u += 3.0) {
      const [mx, mz] = pt(u, 0.15);
      box(mx, 0.75, mz, 0.10, 2.10, 0.08, 'stone', ang);
      box(mx, 4.40, mz, 0.10, 2.00, 0.08, 'stone', ang);
    }
  }

  // ---- 4. South Wing West (e68: 14.55 m) & East (e78: 10.58 m) ----
  for (const [a, q] of [
    [[1.538, 11.988], [1.481, 26.538]],
    [[14.961, 26.297], [15.002, 15.716]],
  ] as [[number, number], [number, number]][]) {
    const dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];
    const [gx, gz] = pt(len / 2, 0.0);
    box(gx, 0.75, gz, len - 1.6, 2.10, 0.20, 'glass', ang);
    box(gx, 4.40, gz, len - 1.6, 1.90, 0.20, 'glass', ang);
    for (let u = 0.8; u <= len - 0.8 + 0.01; u += (len - 1.6) / 4) {
      const [mx, mz] = pt(u, 0.14);
      box(mx, 0.75, mz, 0.09, 2.10, 0.06, 'stone', ang);
      box(mx, 4.40, mz, 0.09, 1.90, 0.06, 'stone', ang);
    }
  }
}
