import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './da-costakade-49-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Da Costakade 49-85 / Complex "De Liefde" (Charles Vandenhove, 1992, Amsterdam Oud-West).
 * Exact 26-vertex H-shaped BAG pand 0363100012077314 and 3DBAG LoD2.2 roof heights (17.8 m main roof,
 * 20.3 m stepped central arched pediment crowns, 25.4 m courtyard lantern).
 * Features warm terracotta-red brick, cream-white classical stone window frames & projecting hoods,
 * recessed arched balcony loggias, ground-floor arched carriage portal, continuous 5th-storey
 * semi-circular arched attic windows, and stepped postmodern central pediment crowns.
 */
export function buildDaCostakade49(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const rawRing = source.nativeRing as [number, number][];
  const ring: [number, number][] = [];
  for (const p of rawRing) {
    const prev = ring[ring.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) >= 0.15) ring.push(p);
  }
  if (ring.length > 2 && Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) < 0.15) {
    ring.pop();
  }

  // ---- 1. Main 5-Storey Postmodern Brick Body on Exact 26-Vertex BAG Ring (0..17.80 m) ----
  const baseShape = new T.Shape(ring.map(p => new T.Vector2(p[0], p[1])));
  add(openTopPrism(baseShape, 0, 17.80), 'brick');
  add(upwardRoofPlane(baseShape, 17.80), 'concrete');

  // Helper: semi-circular arched attic window flush on wall
  function addArchedWindow(x: number, y0: number, z: number, winW: number, winH: number, ang: number) {
    const hw = winW / 2;
    const rectH = Math.max(0.2, winH - hw);
    const shape = new T.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, rectH);
    shape.absarc(0, rectH, hw, 0, Math.PI, false);
    shape.closePath();
    const g = new T.ExtrudeGeometry(shape, {depth: 0.22, bevelEnabled: false, curveSegments: 8});
    g.translate(0, 0, -0.11);
    g.rotateY(ang);
    g.translate(x, y0, z);
    add(g, 'glass');
  }

  // ---- 2. Facade Articulation Across All Perimeter Walls ----
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 4.5) continue;

    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const brg = (Math.atan2(nx, -nz) * 180 / Math.PI + 360) % 360;
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    const isCanalFront = Math.abs(brg - 292) < 12 && len > 35; // e22: 43.44 m Da Costakade main front
    const isEastFront = Math.abs(brg - 112) < 12 && len > 35;  // e8: 59.79 m Bilderdijkstraat main front

    // Continuous cream-stone cornice below the 5th-storey attic (14.65..15.05 m) & roof coping (17.80..18.24 m)
    const [cx, cz] = pt(len / 2, 0.08);
    box(cx, 14.65, cz, len - 0.16, 0.36, 0.26, 'stone', ang);
    box(cx, 17.80, cz, len - 0.16, 0.44, 0.34, 'stone', ang);

    const margin = len >= 10.0 ? 1.1 : 0.75;
    const span = len - 2 * margin;
    const bays = isCanalFront ? 11 : isEastFront ? 15 : Math.max(1, Math.round(span / 3.9));
    const bayW = span / bays;
    const winW = Math.min(2.05, Math.max(1.15, bayW - 1.55));

    // Ground floor (0.85..3.15 m) + 3 upper residential storeys (4.10, 7.60, 11.10 m)
    const floors: [number, number][] = [[0.85, 2.30], [4.10, 2.40], [7.60, 2.40], [11.10, 2.40]];
    for (let flIdx = 0; flIdx < floors.length; flIdx++) {
      const [y0, winH] = floors[flIdx];
      for (let k = 0; k < bays; k++) {
        const u = margin + (k + 0.5) * bayW;
        const isLoggiaBay = (isCanalFront || isEastFront) && (k === 2 || k === bays - 3);
        const isPortal = isCanalFront && flIdx === 0 && k === Math.floor(bays / 2);

        if (isPortal) {
          // Wide arched ground-floor courtyard carriage portal (w02-292)
          const [px, pz] = pt(u, 0.0);
          box(px, 0.0, pz, Math.min(bayW - 0.5, 3.2), 3.35, 0.24, 'dark', ang);
          const [hx, hz] = pt(u, 0.08);
          box(hx, 3.35, hz, Math.min(bayW - 0.3, 3.4), 0.26, 0.26, 'stone', ang);
        } else if (isLoggiaBay) {
          // Recessed shadowed postmodern arched loggia balcony (w01-112 & w02-292)
          const [gx, gz] = pt(u, 0.0);
          box(gx, y0, gz, winW + 0.35, winH, 0.22, 'dark', ang);
          // Cream-stone lintel & dark balcony balustrade bar
          const [sx, sz] = pt(u, 0.08);
          box(sx, y0 + winH, sz, winW + 0.55, 0.20, 0.26, 'stone', ang);
          box(sx, y0 + 0.85, sz, winW + 0.35, 0.08, 0.24, 'stone', ang);
        } else {
          // Classical cream-white framed postmodern window with projecting stone hood & sill
          const [gx, gz] = pt(u, 0.0);
          box(gx, y0, gz, winW, winH, 0.22, 'glass', ang);
          const [sx, sz] = pt(u, 0.08);
          box(sx, y0 + winH, sz, winW + 0.38, 0.22, 0.26, 'stone', ang);
          box(sx, y0 - 0.16, sz, winW + 0.28, 0.16, 0.24, 'stone', ang);
        }
      }
    }

    // 5th-storey continuous row of semi-circular arched attic windows (15.40..17.25 m, w02-292)
    for (let k = 0; k < bays; k++) {
      const u = margin + (k + 0.5) * bayW;
      const [ax, az] = pt(u, 0.0);
      addArchedWindow(ax, 15.40, az, Math.min(1.85, winW), 1.85, ang);
    }

    // Stepped central postmodern arched pediment crown (3DBAG idx 18 & 20: 17.80..20.30 m)
    if (isCanalFront || isEastFront) {
      const uMid = len / 2;
      // Stepped brick crown parapet & flanking shoulders (inset cleanly behind front face)
      const [kx, kz] = pt(uMid, -2.4);
      box(kx, 17.80, kz, 7.6, 2.45, 4.8, 'brick', ang);
      box(kx, 20.25, kz, 8.0, 0.36, 5.1, 'stone', ang);
      // Flanking stepped lower shoulders (17.80..19.20 m)
      for (const side of [-1, 1]) {
        const [shx, shz] = pt(uMid + side * 5.2, -2.4);
        box(shx, 17.80, shz, 2.8, 1.40, 4.4, 'brick', ang);
        box(shx, 19.20, shz, 3.0, 0.30, 4.6, 'stone', ang);
      }
      // Grand central arched pediment window facing the street
      const [pwx, pwz] = pt(uMid, 0.0);
      addArchedWindow(pwx, 18.10, pwz, 2.4, 1.95, ang);
    }
  }

  // ---- 3. Iconic Central Courtyard Bell/Stair Lantern (3DBAG idx 22: 17.80..25.39 m at X:16.8, Z:-1.2) ----
  box(16.8, 17.80, -1.2, 3.4, 5.80, 3.4, 'brick', 0);
  box(16.8, 23.60, -1.2, 3.7, 0.36, 3.7, 'stone', 0);
  const spire = new T.ConeGeometry(2.4, 1.45, 4);
  spire.rotateY(Math.PI / 4);
  spire.translate(16.8, 23.96 + 0.725, -1.2);
  add(spire, 'slate');
}
