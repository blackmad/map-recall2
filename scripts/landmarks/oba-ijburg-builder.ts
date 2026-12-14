import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './oba-ijburg-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * OBA IJburg courtyard block (Diemerparklaan 79, 2008).
 * Native east/south metres from BAG pand 0363100012070481 (oba-ijburg-footprints.json).
 */
export function buildObaIjburg(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Exact BAG Footprint Shell (0..18.40 m warm tan/buff brick, flat slate roof) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 18.40), 'brick');
  add(upwardRoofPlane(fullShape, 18.40), 'slate');
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i], q = ring[i + 1];
    const l = Math.hypot(q[0] - a[0], q[1] - a[1]);
    if (l < 0.8) continue;
    box((a[0] + q[0]) / 2, 18.28, (a[1] + q[1]) / 2, l + 0.14, 0.24, 0.36, 'stone', Math.atan2(-(q[1] - a[1]) / l, (q[0] - a[0]) / l));
  }

  /**
   * Build the signature 5-storey OBA IJburg structural brick pier & recessed loggia grid on any side.
   * Ground floor: dark glazed shopfronts; 1st floor: tall 3-pane glazed band; 2nd-4th floors: recessed loggias.
   */
  function buildFacadeGrid(
    a: [number, number],
    q: [number, number],
    nBays: number,
    margin: number,
    obaBayIdx = -1,
  ) {
    const dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux; // outward normal for CCW ring in (x,z)
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    const usable = len - margin * 2;
    const pitch = usable / nBays;
    const bayW = pitch * 0.78;
    const pierW = pitch - bayW;

    // Projecting vertical brick piers framing the loggia grid (front at +0.44, embedded -0.25 into wall)
    for (let i = 0; i <= nBays; i++) {
      const pu = margin + i * pitch;
      const [px, pz] = pt(pu, 0.10);
      box(px, 0.0, pz, pierW * 0.88, 18.28, 0.68, 'brick', ang);
    }

    // Horizontal brick floor-slab ledges separating the 5 tiers (front at +0.34 -> 10 cm behind piers -> 0 zfight!)
    for (const ly of [3.70, 7.60, 11.10, 14.60, 17.90]) {
      const [lx, lz] = pt(len / 2, 0.04);
      box(lx, ly, lz, usable + pierW * 0.6, 0.42, 0.60, 'brick', ang);
    }

    // Populate each bay across all 5 storeys (glass embedded -0.25..+0.12 so 22 cm recessed inside piers/ledges!)
    for (let i = 0; i < nBays; i++) {
      const u = margin + (i + 0.5) * pitch;
      const [gx, gz] = pt(u, -0.06);

      // Ground floor: shopfront / entrance glazing (y = 0.05..3.55 m) + vertical mullions
      box(gx, 0.05, gz, bayW, 3.50, 0.36, 'glass', ang);
      for (const s of [-1, 0, 1]) {
        const [mx, mz] = pt(u + s * (bayW * 0.24), 0.17);
        box(mx, 0.05, mz, 0.09, 3.50, 0.08, 'frame', ang);
      }
      if (i === obaBayIdx) {
        // Signature red OBA library fascia sign above the entrance bay on Diemerparklaan (w02-131)
        const [ox, oz] = pt(u, 0.24);
        box(ox, 3.12, oz, bayW * 0.86, 0.48, 0.16, 'red', ang);
      }

      // 1st floor: tall 3-pane glazed band (y = 4.20..7.45 m) with 2 dark vertical mullions (+0.21)
      box(gx, 4.20, gz, bayW, 3.25, 0.36, 'glass', ang);
      for (const s of [-1, 1]) {
        const [mx, mz] = pt(u + s * (bayW * 0.17), 0.17);
        box(mx, 4.25, mz, 0.09, 3.15, 0.08, 'frame', ang);
      }

      // 2nd, 3rd, 4th floors: deeply recessed loggias (y = 8.15..10.95, 11.65..14.45, 15.15..17.75 m)
      for (const [y0, h] of [[8.15, 2.80], [11.65, 2.80], [15.15, 2.60]] as [number, number][]) {
        box(gx, y0, gz, bayW, h, 0.36, 'glass', ang);
        // Shadowed dark loggia soffit / top frame bar + vertical mullions + balcony rail (+0.18..0.22)
        const [sx, sz] = pt(u, 0.18);
        box(sx, y0 + h - 0.16, sz, bayW - 0.06, 0.16, 0.10, 'frame', ang);
        box(sx, y0 + 0.92, sz, bayW - 0.06, 0.07, 0.08, 'frame', ang);
        for (const s of [-1, 1]) {
          const [mx, mz] = pt(u + s * (bayW * 0.18), 0.17);
          box(mx, y0 + 0.05, mz, 0.08, h - 0.20, 0.08, 'frame', ang);
        }
      }
    }
  }

  // ---- 2. Four Main Facades of the 80 m x 56.7 m Courtyard Block ----
  // SE Front (w02-131, Diemerparklaan, 80.0 m, 10 bays, OBA library in bay 6)
  buildFacadeGrid([-5.097, 48.747], [47.678, -11.34], 10, 3.2, 6);
  // NE Front (w04-41, 56.7 m, 8 bays)
  buildFacadeGrid([47.678, -11.34], [5.091, -48.757], 8, 4.4);
  // NW Front (w01-311, 80.0 m, 10 bays)
  buildFacadeGrid([5.091, -48.757], [-47.698, 11.348], 10, 3.2);
  // SW Front (w03-221, 56.7 m, 8 bays)
  buildFacadeGrid([-47.698, 11.348], [-5.097, 48.747], 8, 4.4);
}
