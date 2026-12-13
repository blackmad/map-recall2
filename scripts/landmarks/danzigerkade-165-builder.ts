import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './danzigerkade-165-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Danzigerkade 165 (PVH Europe / Tommy Hilfiger HQ, Houthavens, 2018).
 * Native east/south metres from BAG pand 0363100012240529 (danzigerkade-165-footprints.json).
 */
export function buildDanzigerkade165(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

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

  // Outward miter offset for a negative-signed-area (CCW in X-east/Z-south) polygon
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

  // ---- 1. Main Chamfered Tower Shaft on Exact 13-Vertex BAG Ring (0..45.80 m) ----
  const baseShape = makeShape(ring);
  add(openTopPrism(baseShape, 0, 45.80), 'stone');
  add(upwardRoofPlane(baseShape, 45.80), 'slate');

  // ---- 2. Sculptural White Cantilevered Prow Apron & Ten Horizontal Floor-Slab Fins ----
  const prowShape = makeShape(offsetRing(ring, 0.90));
  add(closedPrism(prowShape, 6.85, 8.20), 'stone');

  const finShape = makeShape(offsetRing(ring, 0.66));
  for (let fl = 0; fl < 10; fl++) {
    const y0 = 11.40 + fl * 3.70;
    add(closedPrism(finShape, y0, y0 + 0.66), 'stone');
  }

  // ---- 3. Continuous Recessed Dark Ribbon Glazing & Ground Lobby on All Major Walls ----
  const lobbyEdges = new Set([0, 6, 11]); // w05-74, w01-322 NW front, w03-75 E entry
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 4.5) continue;

    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    const margin = Math.min(0.85, len * 0.12);
    const span = len - 2 * margin;
    const midU = len / 2;

    // Ground-floor double-height lobby glass or podium glazing
    if (lobbyEdges.has(i)) {
      const [gx, gz] = pt(midU, 0.0);
      box(gx, 0.05, gz, span, 6.55, 0.20, 'glass', ang);
      const nMull = Math.max(2, Math.round(span / 2.6));
      for (let m = 0; m <= nMull; m++) {
        const u = margin + (m / nMull) * span;
        const [mx, mz] = pt(u, 0.23);
        box(mx, 0.05, mz, 0.11, 6.55, 0.12, 'frame', ang);
      }
      // Revolving dark entrance door on main east entry (e11 / w03-75)
      if (i === 11) {
        const [dx0, dz0] = pt(len * 0.56, 0.42);
        box(dx0, 0.05, dz0, 3.20, 3.10, 0.60, 'slate', ang);
        const [dgx, dgz] = pt(len * 0.56, 0.78);
        box(dgx, 0.20, dgz, 2.50, 2.75, 0.10, 'glass', ang);
      }
    } else if (i === 7) {
      // West wall (w04-254): sculpted white structural corner pier + tall recessed ground glass
      const [px, pz] = pt(2.2, 0.38);
      box(px, 0.0, pz, 2.6, 6.80, 0.76, 'stone', ang);
      const [gx, gz] = pt(len * 0.60, 0.0);
      box(gx, 0.10, gz, len * 0.68, 6.45, 0.20, 'glass', ang);
    } else {
      // Secondary podium ribbon window
      const [gx, gz] = pt(midU, 0.0);
      box(gx, 2.40, gz, span, 4.10, 0.20, 'glass', ang);
    }

    // Ten upper ribbon glazing bands cleanly between the cantilevered white floor-slab fins
    // Uniform ~4.1 m bay rhythm across the 51.9 m NW chamfered facade (e1:1, e3:3, e4:1, e6:6 -> 11 uniform bays)
    const bays = i === 6 ? 6 : i === 3 ? 3 : i === 1 || i === 4 ? 1 : Math.max(1, Math.round(span / 4.4));
    for (let fl = 0; fl < 10; fl++) {
      const y0 = 8.42 + fl * 3.70; // 22 cm above slab top (8.20, 12.06, ...) and 23 cm below next slab
      const winH = 2.72;
      const bayW = span / bays;
      for (let k = 0; k < bays; k++) {
        const u = i === 1 ? len - 2.35 : margin + (k + 0.5) * bayW;
        const [gx, gz] = pt(u, 0.0);
        const paneW = i === 1 || i === 3 || i === 4 || i === 6 ? 3.25 : Math.max(1.2, bayW - 0.48);
        box(gx, y0, gz, Math.min(paneW, bayW - 0.45), winH, 0.20, 'glass', ang);
      }
      // Slim dark vertical mullions clear of glazing front (+0.10 -> +0.18..+0.28)
      const nMull = bays;
      for (let m = 0; m <= nMull; m++) {
        const u = margin + (m / nMull) * span;
        const [mx, mz] = pt(u, 0.23);
        box(mx, y0, mz, 0.14, winH, 0.10, 'frame', ang);
      }
    }
  }

  // ---- 4. Stepped-Back Top Crown (45.80..49.60 m) & Rooftop Mechanical Penthouse (49.60..50.85 m) ----
  {
    const a = ring[11], c = ring[12]; // e11 (74.5 deg east axis)
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);

    // Crown strictly inside 3DBAG 49.6 m roof plateau (X:[-16.9,9.0], Z:[-7.6,26.2])
    const cx = -2.2, cz = 9.5;
    const cw = 21.0, cd = 16.0;
    box(cx, 45.80, cz, cw, 3.60, cd, 'stone', ang);
    // Crown projecting white roof rim sitting cleanly on top (49.40..49.86 -> 46 cm clear of 49.40!)
    box(cx, 49.40, cz, cw + 0.90, 0.46, cd + 0.90, 'stone', ang);
    // Ribbon glazing on all 4 crown sides
    const offU = (u: number, v: number): [number, number] => [cx + ux * u + nx * v, cz + uz * u + nz * v];
    for (const s of [-1, 1]) {
      const [gx, gz] = offU(0, s * (cd / 2));
      box(gx, 46.30, gz, cw - 1.6, 2.55, 0.20, 'glass', ang);
      const [gx2, gz2] = offU(s * (cw / 2), 0);
      box(gx2, 46.30, gz2, cd - 1.6, 2.55, 0.20, 'glass', ang + Math.PI / 2);
    }
    // Mechanical penthouse matching 3DBAG 50.8 m plate
    box(-0.6, 49.86, 12.2, 8.8, 1.00, 5.4, 'slate', ang);
  }
}
