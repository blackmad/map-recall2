import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './moermanskkade-241b-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Mediahaven (Moermanskkade 107 — TV Studio Soundstages & Recessed Glass Atrium, Houthavens).
 * Native east/south metres from BAG pand 0363100012240348 (moermanskkade-241b-footprints.json).
 */
export function buildMoermanskkade241b(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.facadeRing as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Main Dark Anthracite Television Studio & Media Block on Exact 5-Vertex BAG Ring (0..22.20 m) ----
  const baseShape = makeShape(ring);
  add(openTopPrism(baseShape, 0, 22.20), 'slate');
  add(upwardRoofPlane(baseShape, 22.20), 'concrete');

  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 10.0) continue;

    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    // ---- 2. East Waterfront Mediahaven Atrium Front (e1: 33.12 m, 71.3 deg -> w04-71) ----
    if (i === 1) {
      // Monumental wide grey entry stair rising from street to recessed double-height glass atrium
      for (let st = 0; st < 5; st++) {
        const yStep = st * 0.44;
        const depth = 2.60 - st * 0.42;
        const [sx, sz] = pt(len * 0.48, depth / 2);
        box(sx, yStep, sz, 11.4, 0.44, depth, 'concrete', ang);
      }
      // Double-height glazed atrium lobby portal cleanly under the cantilevered overhang (y = 2.20..8.55 m)
      const [agx, agz] = pt(len * 0.48, 0.0);
      box(agx, 2.20, agz, 11.2, 6.35, 0.20, 'glass', ang);
      // Tall vertical atrium mullions clear of glazing (+0.22)
      for (let m = 0; m <= 4; m++) {
        const u = len * 0.48 - 5.6 + (m / 4) * 11.2;
        const [mx, mz] = pt(u, 0.22);
        box(mx, 2.20, mz, 0.14, 6.35, 0.12, 'frame', ang);
      }

      // Flanking ground-level office windows left & right of the atrium stair
      const [lgx, lgz] = pt(len * 0.14, 0.0);
      box(lgx, 2.20, lgz, 7.2, 6.20, 0.20, 'glass', ang);
      const [rgx, rgz] = pt(len * 0.84, 0.0);
      box(rgx, 2.20, rgz, 8.2, 6.20, 0.20, 'glass', ang);

      // Bold projecting dark-anthracite cantilevered overhang framing the atrium (y = 8.65..9.45 & roof rim)
      const [ox, oz] = pt(len / 2, 0.42);
      box(ox, 8.65, oz, len - 0.10, 0.72, 0.84, 'slate', ang);
      const [rx, rz] = pt(len / 2, 0.46);
      box(rx, 21.55, rz, len - 0.10, 0.65, 0.92, 'slate', ang);

      // Three upper bands of blue-tinted wraparound office curtain-wall glazing (6 uniform bays/row matching elevations.json)
      const margin = 1.2;
      const span = len - 2 * margin;
      const bays = 6;
      const bayW = span / bays;
      for (let fl = 0; fl < 3; fl++) {
        const y0 = 10.15 + fl * 3.80;
        const winH = 2.85;
        for (let k = 0; k < bays; k++) {
          const u = margin + (k + 0.5) * bayW;
          const [gx, gz] = pt(u, 0.0);
          box(gx, y0, gz, bayW - 0.48, winH, 0.20, 'glass', ang);
        }
        // Horizontal dark-metallic spandrel band between upper tiers (front +0.34)
        if (fl > 0) {
          const [sx, sz] = pt(len / 2, 0.18);
          box(sx, y0 - 0.76, sz, len - 0.20, 0.56, 0.34, 'slate', ang);
        }
        for (let m = 0; m <= bays; m++) {
          const u = margin + m * bayW;
          const [mx, mz] = pt(u, 0.22);
          box(mx, y0, mz, 0.12, winH, 0.10, 'frame', ang);
        }
      }
      continue;
    }

    // ---- 3. West Corrugated-Metal TV Studio Soundstage Rear (e3: 33.07 m, 251.4 deg -> w03-251) ----
    if (i === 3) {
      // Mid-height horizontal drip rail across the soundstage wall
      const [dx0, dz0] = pt(len / 2, 0.16);
      box(dx0, 11.40, dz0, len - 0.20, 0.24, 0.26, 'concrete', ang);
      // Standing-seam vertical architectural ribs
      const nRibs = 16;
      for (let r = 1; r < nRibs; r++) {
        const u = (r / nRibs) * len;
        const [rx, rz] = pt(u, 0.10);
        box(rx, 0.40, rz, 0.14, 10.80, 0.12, 'frame', ang);
        box(rx, 11.80, rz, 0.14, 10.10, 0.12, 'frame', ang);
      }
      // Twin dark double steel soundstage service doors
      for (const uDoor of [len * 0.14, len * 0.80]) {
        const [sx, sz] = pt(uDoor, 0.14);
        box(sx, 0.05, sz, 2.80, 2.85, 0.20, 'concrete', ang);
      }
      continue;
    }

    // ---- 4. Long N/S Elevations (e2, e4: ~79 m) — East Media-Office Glazing + West Studio Hall ----
    // e2 runs E -> W (office is first 36 m); e4 runs W -> E (office is last 36 m)
    const officeStart = i === 2 ? 1.5 : len - 37.5;
    const officeSpan = 36.0;
    const bays = 8;
    const bayW = officeSpan / bays;
    for (let fl = 0; fl < 4; fl++) {
      const y0 = 3.20 + fl * 4.50;
      const winH = 3.10;
      for (let k = 0; k < bays; k++) {
        const u = officeStart + (k + 0.5) * bayW;
        const [gx, gz] = pt(u, 0.0);
        box(gx, y0, gz, bayW - 0.46, winH, 0.20, 'glass', ang);
      }
      const [sx, sz] = pt(officeStart + officeSpan / 2, 0.18);
      box(sx, y0 - 0.72, sz, officeSpan, 0.48, 0.30, 'slate', ang);
    }
    // Roof coping along full length
    const [rx, rz] = pt(len / 2, 0.22);
    box(rx, 21.65, rz, len - 0.20, 0.55, 0.42, 'slate', ang);
  }

  // ---- 5. Rooftop Studio HVAC & Plant Housing (22.20..23.45 m) ----
  {
    const a = ring[2], c = ring[3];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    const nx = -dz / len, nz = dx / len;
    const ang = Math.atan2(nx, nz);
    box(-18.0, 22.20, 0.8, 28.0, 1.25, 12.0, 'concrete', ang);
  }
}
