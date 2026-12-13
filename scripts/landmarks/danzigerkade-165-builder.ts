import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './danzigerkade-165-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Danzigerkade 165 (PVH Europe / Tommy Hilfiger HQ — MVSA Architects, 2018).
 * Native east/south metres from BAG pand 0363100012240529 (danzigerkade-165-footprints.json).
 *
 * Massing from 3DBAG LoD2.2 + Amsterdam panoramas:
 *  - Full 13-vertex BAG footprint forms the low 1-storey sculptural white folded-origami podium & glass lobby (0..4.40 m),
 *    leaving the west prow (X: -32.8..-19) open as a dramatic low entrance pavilion.
 *  - 11-storey cantilevered tower rises on the central/eastern ~950 m2 footprint (4.40..45.70 m) with a flared white
 *    boat-prow belly (7.0..11.4 m), ten bold 1.30 m-deep pure-white cantilevered horizontal blade fins, continuous dark
 *    ribbon glazing, and a solid white sculptural west shear spine.
 *  - Stepped 12th-storey upper plateau (45.70..49.60 m, matching 3DBAG's 498 m2 49.6 m plate) + rooftop skylight (50.85 m).
 */
export function buildDanzigerkade165(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const fullRing = source.rings[0] as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  function closedPrism(shape: T.Shape, bottom: number, top: number): T.BufferGeometry {
    const g = new T.ExtrudeGeometry(shape, {depth: top - bottom, bevelEnabled: false});
    g.rotateX(Math.PI / 2);
    g.translate(0, top, 0);
    g.computeVertexNormals();
    return g;
  }

  function offsetRing(pts: [number, number][], dist: number): [number, number][] {
    const n = pts.length;
    const out: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const prev = pts[(i - 1 + n) % n];
      const cur = pts[i];
      const next = pts[(i + 1) % n];
      const dx1 = cur[0] - prev[0], dz1 = cur[1] - prev[1];
      const l1 = Math.hypot(dx1, dz1) || 1;
      const n1x = -dz1 / l1, n1z = dx1 / l1;
      const dx2 = next[0] - cur[0], dz2 = next[1] - cur[1];
      const l2 = Math.hypot(dx2, dz2) || 1;
      const n2x = -dz2 / l2, n2z = dx2 / l2;
      let mx = n1x + n2x, mz = n1z + n2z;
      const ml = Math.hypot(mx, mz);
      if (ml < 1e-4) {
        out.push([cur[0] + n2x * dist, cur[1] + n2z * dist]);
      } else {
        mx /= ml;
        mz /= ml;
        const dot = Math.max(0.65, mx * n2x + mz * n2z);
        const scale = Math.min(1.45, 1 / dot) * dist;
        out.push([cur[0] + mx * scale, cur[1] + mz * scale]);
      }
    }
    return out;
  }

  // ---- 1. Low 1-Storey Sculptural White Podium Pavilion on Full 13-Vertex BAG Ring (0..4.40 m) ----
  const fullShape = makeShape(fullRing);
  add(openTopPrism(fullShape, 0, 4.40), 'stone');
  add(upwardRoofPlane(fullShape, 4.40), 'slate');
  // Projecting crisp white folded-origami roof overhang around the low podium pavilion (4.40..4.88 m -> 48 cm clear!)
  add(closedPrism(makeShape(offsetRing(fullRing, 0.55)), 4.40, 4.88), 'stone');

  // Ground-floor lobby glazing on the low podium perimeter (e6 NW pavilion, e11 E main entry, e7 W)
  for (let i = 0; i < fullRing.length; i++) {
    const a = fullRing[i], c = fullRing[(i + 1) % fullRing.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 5.0) continue;
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    if (i === 11 || i === 6 || i === 0) {
      const margin = 1.0, span = len - 2 * margin;
      const [gx, gz] = pt(len / 2, 0.0);
      box(gx, 0.08, gz, span, 4.10, 0.20, 'glass', ang);
      const nMull = Math.max(2, Math.round(span / 2.6));
      for (let m = 0; m <= nMull; m++) {
        const u = margin + (m / nMull) * span;
        const [mx, mz] = pt(u, 0.22);
        box(mx, 0.08, mz, 0.10, 4.10, 0.10, 'frame', ang);
      }
      // Dark revolving entrance door portal on east main entry (e11 / w03-75)
      if (i === 11) {
        const [dx0, dz0] = pt(len * 0.56, 0.36);
        box(dx0, 0.05, dz0, 3.20, 3.10, 0.56, 'slate', ang);
      }
    }
  }

  // ---- 2. Main 11-Storey Cantilevered Tower Footprint (Central/East ~950 m2, Stepped Back from West Podium!) ----
  // Follows exact BAG edges on NE/NW/S/E and cuts cleanly across the 3DBAG 45.7 m tower line on the west side.
  const nwCut: [number, number] = [-21.48, 3.00];  // on e6 (t=0.48), leaves west low podium open!
  const swCut: [number, number] = [-14.90, 28.14]; // on e8 (t=0.30), leaves west low podium open!
  const towerRing: [number, number][] = [
    fullRing[0],  // [9.989, -14.445]
    fullRing[1],  // [8.411, -19.954]
    fullRing[3],  // [2.49, -15.576]
    nwCut,        // [-21.48, 3.00]  -> clean 30.2 m straight NW waterfront tower facade!
    swCut,        // [-14.90, 28.14] -> 25.9 m sculptural white west shear spine!
    fullRing[9],  // [13.415, 20.193]
    fullRing[11], // [20.611, 18.127]
    fullRing[12], // [11.316, -15.465]
  ];
  const towerShape = makeShape(towerRing);
  add(openTopPrism(towerShape, 4.40, 49.40), 'stone');
  add(upwardRoofPlane(towerShape, 49.40), 'slate');

  // ---- 3. Sculptural Flared White Boat-Prow Belly (7.20..11.40 m) & Eleven Bold 1.35 m-Deep White Blade Fins ----
  // Flared white boat-prow collar hovering over the low 4.4 m podium
  const prowShape = makeShape(offsetRing(towerRing, 1.50));
  add(closedPrism(prowShape, 7.10, 8.20), 'stone');
  add(closedPrism(prowShape, 10.65, 11.45), 'stone');

  // Eleven iconic 1.35 m-deep pure-white cantilevered horizontal floor-slab blade fins!
  const bladeShape = makeShape(offsetRing(towerRing, 1.35));
  for (let fl = 0; fl < 11; fl++) {
    const y0 = 14.40 + fl * 3.40;
    if (y0 + 0.56 <= 49.20) {
      add(closedPrism(bladeShape, y0, y0 + 0.56), 'stone');
    }
  }
  // Crisp flat overhanging white roof blade sitting cleanly on 49.40 (49.40..49.95 -> 55 cm clear!)
  add(closedPrism(bladeShape, 49.40, 49.95), 'stone');

  // ---- 4. Continuous Recessed Ribbon Glazing & Sculptural White West Shear Spine ----
  for (let i = 0; i < towerRing.length; i++) {
    const a = towerRing[i], c = towerRing[(i + 1) % towerRing.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 5.0) continue;

    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    // Edge 3 (nwCut -> swCut, 25.9 m west end): iconic SOLID bright-white sculptural shear spine framing the blades!
    if (i === 3) {
      const [sx, sz] = pt(len / 2, 0.50);
      box(sx, 7.10, sz, len * 0.42, 42.20, 1.00, 'stone', ang);
      // Recessed glazing on the right half of the west elevation
      for (let fl = 0; fl < 11; fl++) {
        const y0 = 11.65 + fl * 3.40;
        if (y0 + 2.55 > 49.2) break;
        const [gx, gz] = pt(len * 0.78, 0.0);
        box(gx, y0, gz, len * 0.36, 2.55, 0.20, 'glass', ang);
      }
      continue;
    }

    const margin = 0.90;
    const span = len - 2 * margin;

    // Recessed mezzanine ribbon glass (5.05..6.90 m) + prow-belly ribbon glass (8.35..10.45 m)
    const [mgx, mgz] = pt(len / 2, 0.0);
    box(mgx, 5.05, mgz, span, 1.85, 0.20, 'glass', ang);
    box(mgx, 8.35, mgz, span, 2.10, 0.20, 'glass', ang);

    // Eleven continuous dark ribbon glazing storeys cleanly between the 1.35 m cantilevered white blade fins
    // Edge 1 (7.3 m) = 2 bays + Edge 2 (30.2 m) = 8 bays -> 10 uniform ~3.1 m bays along the 322 deg NW tower front!
    const bays = i === 2 ? 8 : i === 1 ? 2 : Math.max(1, Math.round(span / 3.8));
    const bayW = span / bays;
    for (let fl = 0; fl < 11; fl++) {
      const y0 = 11.65 + fl * 3.40;
      const winH = 2.55;
      if (y0 + winH > 49.25) break;
      for (let k = 0; k < bays; k++) {
        const u = margin + (k + 0.5) * bayW;
        const [gx, gz] = pt(u, 0.0);
        const paneW = i === 1 || i === 2 ? Math.min(2.95, bayW - 0.46) : Math.max(0.8, bayW - 0.46);
        box(gx, y0, gz, paneW, winH, 0.20, 'glass', ang);
      }
      for (let m = 0; m <= bays; m++) {
        const u = margin + m * bayW;
        const [mx, mz] = pt(u, 0.22);
        box(mx, y0, mz, 0.10, winH, 0.10, 'frame', ang);
      }
    }
  }
}
