import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './oba-postjesweg-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * OBA Postjesweg / New West (Postjesweg 340, 2019).
 * Native east/south metres from BAG pand 0363100012248844 (oba-postjesweg-footprints.json).
 */
export function buildObaPostjesweg(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Exact BAG Footprint Base Volume (0..14.80 m dark charcoal-brown brick podium, flat slate roof) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 14.80), 'brick');
  add(upwardRoofPlane(fullShape, 14.80), 'slate');

  // ---- 2. High South Tower Volume rising above the Postjesweg half (z = -2..28.85 m, y = 14.80..39.80 m) ----
  // Matches 3DBAG roofMax 39.9 m NAP (-0.73 ground -> 40.6 m) and w03-180.jpg!
  box(0.05, 14.80, 13.7, 44.3, 25.00, 30.2, 'brick', 0);

  /**
   * Place the signature pale precast concrete exoskeleton grid + dark brick vertical slit windows on any side.
   */
  function concreteGridFacade(
    a: [number, number],
    q: [number, number],
    heightM: number,
    nBays: number,
    withAtrium = false,
  ) {
    const dx = q[0] - a[0], dz = q[1] - a[1], len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    const nFloors = Math.floor((heightM - 4.0) / 3.5);
    const margin = 1.6;
    const usable = len - margin * 2;
    const pitch = usable / nBays;

    // Ground floor: nBays glazed retail / OBA bays aligned cleanly between the vertical concrete piers (y = 0.05..3.90 m)
    for (let i = 0; i < nBays; i++) {
      const gu = margin + (i + 0.5) * pitch;
      const [gx, gz] = pt(gu, 0.0);
      box(gx, 0.05, gz, pitch - 0.85, 3.85, 0.24, 'glass', ang);
      if (withAtrium && i === 0) {
        // Signature red OBA sign accent in the left-most bay on Postjesweg (w03-180.jpg)
        const [ox, oz] = pt(gu, 0.18);
        box(ox, 1.85, oz, 1.80, 0.55, 0.10, 'red', ang);
      }
      if (withAtrium && i === 5) {
        // Gold "NEW WEST" residential lobby transom bar
        const [nx2, nz2] = pt(gu, 0.18);
        box(nx2, 2.75, nz2, 2.40, 0.55, 0.10, 'gold', ang);
      }
    }

    // Horizontal pale precast concrete bands separating every storey (front +0.26, clear of glass +0.12)
    for (let fl = 0; fl <= nFloors; fl++) {
      const ly = 4.0 + fl * 3.5;
      if (ly > heightM - 0.5) break;
      const [lx, lz] = pt(len / 2, 0.12);
      if (withAtrium && fl >= 1 && fl <= 3) {
        // Split horizontal band around the monumental 4-storey central glass atrium (u = 13.5..30.9 m)
        const sideW = 12.8;
        const [llx, llz] = pt(sideW / 2 + 0.4, 0.12);
        const [rlx, rlz] = pt(len - sideW / 2 - 0.4, 0.12);
        box(llx, ly, llz, sideW, 0.48, 0.28, 'stone', ang);
        box(rlx, ly, rlz, sideW, 0.48, 0.28, 'stone', ang);
      } else {
        box(lx, ly, lz, len - 0.6, 0.48, 0.28, 'stone', ang);
      }
    }

    // Vertical pale precast concrete piers (front +0.34 -> 8 cm proud of horizontal bands -> 0 zfight!)
    for (let i = 0; i <= nBays; i++) {
      const pu = margin + i * pitch;
      if (withAtrium && pu > 13.8 && pu < 30.6) {
        // Above the 4-storey atrium only (y = 18.5..heightM)
        const [px, pz] = pt(pu, 0.18);
        box(px, 18.5, pz, 0.52, heightM - 18.7, 0.32, 'stone', ang);
      } else {
        const [px, pz] = pt(pu, 0.18);
        box(px, 0.0, pz, 0.52, heightM - 0.2, 0.32, 'stone', ang);
      }
    }

    // Tall narrow vertical window slits in every upper bay
    for (let fl = 0; fl < nFloors; fl++) {
      const y0 = 4.55 + fl * 3.5;
      if (y0 + 2.8 > heightM) break;
      for (let i = 0; i < nBays; i++) {
        const u = margin + (i + 0.5) * pitch;
        if (withAtrium && fl < 4 && u > 13.5 && u < 30.9) continue;
        const [gx, gz] = pt(u, 0.0);
        box(gx, y0, gz, 1.35, 2.75, 0.24, 'glass', ang);
      }
    }

    // Monumental 4-storey central glass atrium on Postjesweg (w03-180.jpg, y = 4.55..18.25 m)
    if (withAtrium) {
      const [ax, az] = pt(len / 2, 0.0);
      box(ax, 4.55, az, 16.6, 13.70, 0.24, 'glass', ang);
      // Thin steel atrium mullion grid (+0.21, 9 cm clear of glass)
      for (const my of [7.95, 11.45, 14.95]) {
        const [mx, mz] = pt(len / 2, 0.17);
        box(mx, my, mz, 16.5, 0.10, 0.08, 'stone', ang);
      }
      for (let k = -3; k <= 3; k++) {
        const [mx, mz] = pt(len / 2 + k * 2.35, 0.17);
        box(mx, 4.60, mz, 0.09, 13.60, 0.08, 'stone', ang);
      }
    }
  }

  // ---- 3. Four Main Facades ----
  // South Main Postjesweg Front (w03-180, 44.4 m, 40 m tall tower + 4-storey glass atrium!)
  concreteGridFacade([-22.138, 28.863], [22.299, 28.751], 39.8, 8, true);
  // East Front (47.6 m, 14.8 m podium; flush backing bridges 5 cm BAG steps)
  box(22.16, 0.0, 5.0, 0.26, 14.70, 47.0, 'brick', 0);
  concreteGridFacade([22.29, 28.751], [22.29, -18.85], 14.8, 9, false);
  // West Front (47.6 m, 14.8 m podium; flush backing bridges 5 cm BAG steps)
  box(-22.12, 0.0, 5.0, 0.26, 14.70, 47.0, 'brick', 0);
  concreteGridFacade([-22.25, -18.766], [-22.25, 28.863], 14.8, 9, false);
  // North Courtyard Front (w04-0, 44.4 m, 14.8 m podium; flush backing bridges 6 cm BAG north steps)
  box(0.0, 0.0, -18.76, 44.0, 14.70, 0.26, 'brick', 0);
  concreteGridFacade([22.157, -18.88], [-22.251, -18.88], 14.8, 8, false);
  // Upper East & West tower walls above the 14.8 m podium (x = 22.20 / -22.10, y = 16.0..39.2 m)
  for (const [sideX, signN] of [[22.20, 1], [-22.10, -1]] as [number, number][]) {
    for (let fl = 0; fl < 6; fl++) {
      const y0 = 16.8 + fl * 3.5;
      for (let i = 0; i < 6; i++) {
        const z = 0.8 + (i + 0.5) * (25.6 / 6);
        box(sideX, y0, z, 0.24, 2.6, 1.4, 'glass', 0);
      }
      box(sideX + signN * 0.12, y0 - 0.5, 13.7, 0.28, 0.45, 29.4, 'stone', 0);
    }
  }
  // Upper North tower wall facing the courtyard (z = -1.40, y = 16.0..39.2 m)
  for (let fl = 0; fl < 6; fl++) {
    const y0 = 16.8 + fl * 3.5;
    for (let i = 0; i < 8; i++) {
      const x = -19.5 + (i + 0.5) * (39.0 / 8);
      box(x, y0, -1.40, 1.4, 2.6, 0.24, 'glass', 0);
    }
    box(0.05, y0 - 0.5, -1.52, 43.4, 0.45, 0.28, 'stone', 0);
  }
}
