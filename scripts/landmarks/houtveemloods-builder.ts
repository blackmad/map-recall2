import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './houtveemloods-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Houtveemloods (15,309 m2 sage-green corrugated-steel port timber warehouse hall, Houthavens/Minervahaven).
 * Native east/south metres from BAG pand 0363100012204406 (houtveemloods-footprints.json).
 */
export function buildHoutveemloods(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.facadeRing as [number, number][];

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

  // ---- 1. Dark Charcoal-Green Base Plinth (0..5.20 m) & Tall Sage-Green Corrugated Hall (5.20..23.20 m) ----
  const baseShape = makeShape(ring);
  add(openTopPrism(baseShape, 0, 5.20), 'slate');
  add(openTopPrism(baseShape, 5.20, 23.20), 'green');
  add(upwardRoofPlane(baseShape, 23.20), 'concrete');

  // ---- 2. Iconic Deep Dark Forest-Green Cantilevered Overhanging Roof Fascia (23.20..25.10 m, +1.85 m proud!) ----
  const fasciaShape = makeShape(offsetRing(ring, 1.85));
  add(closedPrism(fasciaShape, 23.20, 25.10), 'slate');

  // Shallow pitched warehouse roof monitor / ridge skylight (25.10..26.40 m)
  const e0a = ring[0], e0b = ring[1];
  const d0x = e0b[0] - e0a[0], d0z = e0b[1] - e0a[1], l0 = Math.hypot(d0x, d0z);
  const ang0 = Math.atan2(-d0z / l0, d0x / l0);
  box(-5.6, 25.10, 0.1, 66.0, 1.30, 128.0, 'concrete', ang0);

  // ---- 3. Giant Industrial Roller Loading Doors & Corrugated Standing-Seam Ribs ----
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 18.0) continue;

    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    // 4 symmetrical giant roller doors on NW (e0 / w03-323) and SE (e4), 5 on long SW/NE sides
    const nDoors = len > 110 ? 5 : len > 90 ? 4 : 1;
    const margin = len > 90 ? 12.0 : 4.0;
    const span = len - 2 * margin;
    const pitch = span / nDoors;
    for (let k = 0; k < nDoors; k++) {
      const u = margin + (k + 0.5) * pitch;
      // Giant roller loading door bay: dark recessed portal + slim pale-grey header & horizontal slats (>=9 cm clear!)
      const [dx0, dz0] = pt(u, 0.0);
      box(dx0, 0.05, dz0, 9.60, 4.75, 0.20, 'dark', ang);
      const [hx, hz] = pt(u, 0.14);
      box(hx, 4.82, hz, 9.80, 0.34, 0.24, 'stone', ang);
      for (const ySlat of [1.15, 2.35, 3.55]) {
        const [sx, sz] = pt(u, 0.22);
        box(sx, ySlat, sz, 9.20, 0.12, 0.06, 'stone', ang);
      }
    }

    // Subtle vertical corrugated-steel architectural seam ribs on the tall sage-green upper wall
    const nRibs = Math.max(4, Math.floor(len / 8.5));
    for (let r = 1; r < nRibs; r++) {
      const u = (r / nRibs) * len;
      const [rx, rz] = pt(u, 0.08);
      box(rx, 5.40, rz, 0.16, 17.50, 0.10, 'slate', ang);
    }
  }
}
