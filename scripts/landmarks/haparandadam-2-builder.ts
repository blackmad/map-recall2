import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './haparandadam-2-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Haparandadam 2 (George Waterfront / Semicircular Dark Metallic Bronze Tower, Houthavens, 43.4 m).
 * Native east/south metres from BAG pand 0363100012248827 (haparandadam-2-footprints.json).
 */
export function buildHaparandadam2(_w: number, _d: number, b: BuildingTools) {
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
        const dot = Math.max(0.72, mx * n2x + mz * n2z);
        const scale = Math.min(1.30, 1 / dot) * dist;
        out.push([cur[0] + mx * scale, cur[1] + mz * scale]);
      }
    }
    return out;
  }

  // ---- 1. Semicircular D-Shaped Dark Metallic Bronze Tower on Exact 76-Vertex BAG Ring (0..43.40 m) ----
  const baseShape = makeShape(ring);
  add(openTopPrism(baseShape, 0, 43.40), 'bronze');
  add(upwardRoofPlane(baseShape, 43.40), 'slate');

  // ---- 2. Eleven Curved Bronze Horizontal Spandrel Bands ----
  const bandShape = makeShape(offsetRing(ring, 0.36));
  for (let fl = 0; fl < 11; fl++) {
    const y0 = 6.35 + fl * 3.30;
    add(closedPrism(bandShape, y0, y0 + 0.56), 'bronze');
  }
  // Top bronze parapet coping sitting cleanly on 43.40 (43.40..44.05 -> 65 cm clear!)
  add(closedPrism(makeShape(offsetRing(ring, 0.44)), 43.40, 44.05), 'bronze');

  // ---- 3. Tall Double-Height Ground Restaurant Windows & Eleven Curved Loggia Glazing Storeys ----
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 1.6) continue;

    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    // Flat SW chord (e46: 41.01 m, 230 deg): 8 symmetrical bays per row matching haparandadam-2-elevations.json
    const isChord = i === 46;
    const margin = isChord ? 1.4 : 0.22;
    const span = len - 2 * margin;
    const bays = isChord ? 8 : 1;
    const bayW = span / bays;

    // Ground double-height waterfront restaurant glazing (y = 0.15..6.05 m) flanked by white limestone pier plinths!
    for (let k = 0; k < bays; k++) {
      const u = margin + (k + 0.5) * bayW;
      const [gx, gz] = pt(u, 0.0);
      box(gx, 0.15, gz, Math.max(0.9, bayW - (isChord ? 0.95 : 0.62)), 5.90, 0.20, 'glass', ang);
    }
    // White rustic limestone plinths on the structural piers between ground windows (matches w01-132!)
    for (let k = 0; k <= bays; k++) {
      const u = margin + k * bayW;
      const [px, pz] = pt(u, 0.10);
      box(px, 0.0, pz, isChord ? 0.68 : 0.44, 1.65, 0.24, 'stone', ang);
    }

    // Eleven upper storeys of recessed curved glazed loggias cleanly between bronze spandrel bands
    for (let fl = 0; fl < 11; fl++) {
      const y0 = 7.08 + fl * 3.30;
      const winH = 2.40;
      for (let k = 0; k < bays; k++) {
        const u = margin + (k + 0.5) * bayW;
        const [gx, gz] = pt(u, 0.0);
        box(gx, y0, gz, Math.max(0.9, bayW - (isChord ? 0.72 : 0.26)), winH, 0.20, 'glass', ang);
      }
      if (isChord) {
        for (let m = 0; m <= bays; m++) {
          const u = margin + m * bayW;
          const [mx, mz] = pt(u, 0.22);
          box(mx, y0, mz, 0.14, winH, 0.12, 'frame', ang);
        }
      }
    }
  }
}
