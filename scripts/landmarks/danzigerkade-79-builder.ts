import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './danzigerkade-79-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Danzigerkade 79 (Calvin Klein / PVH Europe rounded-corner waterfront tower, Houthavens, 2018).
 * Native east/south metres from BAG pand 0363100012249414 (danzigerkade-79-footprints.json).
 */
export function buildDanzigerkade79(_w: number, _d: number, b: BuildingTools) {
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
        const dot = Math.max(0.70, mx * n2x + mz * n2z);
        const scale = Math.min(1.35, 1 / dot) * dist;
        out.push([cur[0] + mx * scale, cur[1] + mz * scale]);
      }
    }
    return out;
  }

  // ---- 1. Main Rounded-Corner Tower Shaft on Exact 84-Vertex BAG Ring (0..33.30 m) ----
  const baseShape = makeShape(ring);
  add(openTopPrism(baseShape, 0, 33.30), 'slate');
  add(upwardRoofPlane(baseShape, 33.30), 'concrete');

  // ---- 2. Continuous Rounded-Corner Cantilevered Horizontal Spandrel Ribbons ----
  // Sculptural double-height lobby cantilevered soffit (pale-silver stone underside + dark bronze fascia)
  const canopyShape = makeShape(offsetRing(ring, 0.68));
  add(closedPrism(canopyShape, 5.22, 5.56), 'stone');
  add(closedPrism(canopyShape, 5.56, 6.08), 'bronze');

  // Lower sculptural undulating tiers (floors 2 & 3 with crisp pale-silver stone soffit trim)
  const lowerRibbon = makeShape(offsetRing(ring, 0.56));
  for (const yBase of [8.70, 12.15]) {
    add(closedPrism(lowerRibbon, yBase, yBase + 0.28), 'stone');
    add(closedPrism(lowerRibbon, yBase + 0.28, yBase + 0.72), 'bronze');
  }

  // Upper six continuous dark-bronze horizontal spandrel bands wrapping all 4 curved corners
  const upperRibbon = makeShape(offsetRing(ring, 0.42));
  for (let fl = 0; fl < 6; fl++) {
    const yBase = 15.65 + fl * 3.45;
    add(closedPrism(upperRibbon, yBase, yBase + 0.56), 'bronze');
  }

  // ---- 3. Reflective Curtain-Wall Glazing, Closely Spaced Mullions & Pilotis Lobby ----
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 1.8) continue;

    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    const margin = len >= 5.0 ? 0.55 : 0.14;
    const span = len - 2 * margin;
    const midU = len / 2;

    // Ground-floor double-height curved lobby glass (0.06..5.04 m)
    const [lgx, lgz] = pt(midU, 0.0);
    box(lgx, 0.06, lgz, span, 4.98, 0.20, 'glass', ang);

    // Slender dark pilotis columns along the double-height lobby perimeter (long walls)
    if (len >= 5.5) {
      const nCols = Math.max(2, Math.round(span / 5.4));
      for (let k = 0; k <= nCols; k++) {
        const u = margin + (k / nCols) * span;
        const [px, pz] = pt(u, 0.46);
        box(px, 0.0, pz, 0.34, 5.20, 0.34, 'slate', ang);
      }
      // Dark revolving entrance door on east entry (e27 / w03-74)
      if (i === 27) {
        const [rx, rz] = pt(len * 0.48, 0.42);
        box(rx, 0.05, rz, 3.10, 3.05, 0.58, 'slate', ang);
        const [rgx, rgz] = pt(len * 0.48, 0.77);
        box(rgx, 0.20, rgz, 2.40, 2.70, 0.10, 'glass', ang);
      }
    }

    // Eight upper storeys of tall reflective ribbon glazing cleanly between spandrel slabs
    const bays = i === 48 ? 7 : i === 49 ? 1 : len >= 5.5 ? Math.max(1, Math.round(span / 4.8)) : 1;
    const bayW = span / bays;
    for (let fl = 0; fl < 8; fl++) {
      const y0 = 6.22 + fl * 3.45;
      const winH = fl < 2 ? 2.34 : 2.66;
      for (let k = 0; k < bays; k++) {
        const u = margin + (k + 0.5) * bayW;
        const [gx, gz] = pt(u, 0.0);
        const gap = len >= 5.5 ? 0.52 : 0.14;
        box(gx, y0, gz, Math.max(0.8, bayW - gap), winH, 0.20, 'glass', ang);
      }
      // Closely spaced dark vertical mullions on straight walls (+0.19..+0.27, clear of glass +0.10)
      // Skip mullions where projecting bay capsules attach (e67 fl 4-5, e27 fl 2-3)
      const skipCaps = (i === 67 && (fl === 4 || fl === 5)) || (i === 27 && (fl === 2 || fl === 3));
      if (len >= 5.0 && !skipCaps) {
        const nMull = Math.max(2, Math.round(span / 1.85));
        for (let m = 0; m <= nMull; m++) {
          const u = margin + (m / nMull) * span;
          const [mx, mz] = pt(u, 0.23);
          box(mx, y0, mz, 0.09, winH, 0.09, 'frame', ang);
        }
      }
    }

    // Sculptural projecting dark-bronze bay capsules on w02-254 (e67) and w03-74 (e27)
    if (i === 67 || i === 27) {
      const capY = i === 67 ? 19.65 : 12.85;
      const [bx, bz] = pt(len * 0.45, 0.55);
      box(bx, capY, bz, 7.6, 5.80, 1.10, 'bronze', ang);
      const [bgx, bgz] = pt(len * 0.45, 1.10);
      box(bgx, capY + 0.65, bgz, 6.4, 4.50, 0.20, 'glass', ang);
    }
  }

  // ---- 4. Stepped-Back Upper Crown (33.30..38.30 m) & Rooftop Mechanical Plant (38.30..38.90 m) ----
  {
    const a = ring[48], c = ring[49]; // e48 (344.1 deg north axis)
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);

    // Crown strictly inside 3DBAG 38.3 m plateau (X:[-29.5,19.1], Z:[-24.2,15.0])
    const cx = -3.8, cz = -5.0;
    const cw = 32.0, cd = 20.0;
    box(cx, 33.30, cz, cw, 4.56, cd, 'slate', ang);
    box(cx, 37.86, cz, cw + 0.84, 0.46, cd + 0.84, 'bronze', ang);
    const off = (u: number, v: number): [number, number] => [cx + ux * u + nx * v, cz + uz * u + nz * v];
    for (const s of [-1, 1]) {
      const [gx, gz] = off(0, s * (cd / 2));
      box(gx, 34.00, gz, cw - 2.0, 3.40, 0.20, 'glass', ang);
      const [gx2, gz2] = off(s * (cw / 2), 0);
      box(gx2, 34.00, gz2, cd - 2.0, 3.40, 0.20, 'glass', ang + Math.PI / 2);
    }
    // Rooftop plant matching 3DBAG 38.9 m plate
    box(5.6, 38.32, 0.5, 5.2, 0.60, 7.6, 'concrete', ang);
  }
}
