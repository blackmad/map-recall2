import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './oba-bijlmerplein-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * OBA Bijlmerplein / OBA Imagine (Bijlmerplein 393, Amsterdam Zuidoost).
 * Curved dark-brown brick mixed-use crescent on BAG pand 0363100012079410 with ground-floor library
 * and retail plinth, 5 upper dark-brick residential storeys with horizontal concrete sill bands,
 * set-back 2-storey pale glazed rooftop penthouse crown, and SE cream-yellow brick shopping drum.
 */
export function buildObaBijlmerplein(_w: number, _d: number, b: BuildingTools) {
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

  // ---- 1. Commercial & OBA Imagine Library Plinth on Exact BAG Ring (0..8.40 m) ----
  const baseShape = new T.Shape(ring.map(p => new T.Vector2(p[0], p[1])));
  add(openTopPrism(baseShape, 0, 8.40), 'brick');
  add(upwardRoofPlane(baseShape, 8.40), 'concrete');

  // Helper for rotated stepped upper wings with 4-sided ribbon glazing & concrete sill bands
  function addWing(
    cx: number,
    cz: number,
    bw: number,
    bd: number,
    yBase: number,
    h: number,
    ang: number,
    mat: Parameters<typeof box>[6],
    floors: number,
    addSills: boolean,
  ) {
    box(cx, yBase, cz, bw, h, bd, mat, ang);
    box(cx, yBase + h, cz, bw + 0.40, 0.44, bd + 0.40, 'concrete', ang);
    const cosA = Math.cos(ang), sinA = Math.sin(ang);
    const stepH = (h - 0.8) / floors;
    const nW = Math.max(3, Math.round((bw - 2.4) / 5.2));
    const nD = Math.max(2, Math.round((bd - 2.4) / 5.2));
    for (let fl = 0; fl < floors; fl++) {
      const y0 = yBase + 0.65 + fl * stepH;
      const winH = Math.min(2.10, stepH - 1.0);
      for (let k = 0; k < nW; k++) {
        const lx = -bw / 2 + 1.2 + (k + 0.5) * ((bw - 2.4) / nW);
        for (const side of [-1, 1]) {
          const lz = side * (bd / 2);
          const wx = cx + lx * cosA + lz * sinA;
          const wz = cz - lx * sinA + lz * cosA;
          box(wx, y0, wz, ((bw - 2.4) / nW) - 0.60, winH, 0.20, 'glass', ang);
        }
      }
      for (let k = 0; k < nD; k++) {
        const lz = -bd / 2 + 1.2 + (k + 0.5) * ((bd - 2.4) / nD);
        for (const side of [-1, 1]) {
          const lx = side * (bw / 2);
          const wx = cx + lx * cosA + lz * sinA;
          const wz = cz - lx * sinA + lz * cosA;
          box(wx, y0, wz, 0.20, winH, ((bd - 2.4) / nD) - 0.60, 'glass', ang);
        }
      }
      if (addSills) {
        // Flush concrete sill strips on long faces
        for (const side of [-1, 1]) {
          const lz = side * (bd / 2 + 0.04);
          const wx = cx + lz * sinA;
          const wz = cz + lz * cosA;
          box(wx, y0 - 0.22, wz, bw - 0.4, 0.18, 0.18, 'concrete', ang);
        }
      }
    }
  }

  // ---- 2. Main NW Curved Dark-Brown Brick Crescent (8.40..27.60 m) + Pale Glazed Crown (27.60..34.10 m) ----
  // Aligned with w01-331 (brg 331 deg -> ang = -29 deg), cleanly inside 3DBAG 34.06 m plateau X:[-101.5,32.5], Z:[-28.9,43.5]
  const nwAng = 29 * Math.PI / 180;
  addWing(-44.0, 12.0, 96.0, 26.0, 8.40, 19.20, nwAng, 'brick', 5, true);
  // Set-back bright pale-grey/white 2-storey glazed rooftop crown (w01-331, w14-61, w15-241)
  addWing(-44.0, 12.0, 84.0, 18.0, 27.60, 6.50, nwAng, 'white', 2, false);

  // ---- 3. SE Curved Cream-Yellow Shopping & Residential Drum (8.40..15.35 m) ----
  // Cleanly inside 3DBAG 15.35 m plateau X:[-85.2,-7.0], Z:[8.1,104.1] (w02-106, w03-241, w05-196)
  const seAng = 29 * Math.PI / 180;
  addWing(-54.0, 68.0, 32.0, 36.0, 8.40, 6.95, seAng, 'stone', 2, true);

  // ---- 4. Ground & Mezzanine Plinth Facades (OBA Imagine & Retail Storefronts) ----
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 6.0) continue;

    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    const margin = 1.2, span = len - 2 * margin;
    const bays = Math.max(2, Math.round(span / 5.4));
    const bayW = span / bays;
    const winW = Math.min(bayW - 0.55, Math.max(1.2, bayW - 0.65));

    // Ground floor retail/library glazing (0.15..3.80 m) + mezzanine floor glazing (4.70..7.30 m)
    for (const [y0, y1] of [[0.15, 3.80], [4.70, 7.30]] as [number, number][]) {
      for (let k = 0; k < bays; k++) {
        const u = margin + (k + 0.5) * bayW;
        const [gx, gz] = pt(u, 0.0);
        box(gx, y0, gz, winW, y1 - y0, 0.20, 'glass', ang);
      }
    }
    // Dark retail canopy band between ground & mezzanine (3.85..4.35 m)
    const [fx, fz] = pt(len / 2, 0.14);
    box(fx, 3.85, fz, len - 0.24, 0.48, 0.34, 'dark', ang);
    // Crisp plinth parapet coping (8.40..8.84 m -> 44 cm clear of roof)
    const [rx, rz] = pt(len / 2, 0.05);
    box(rx, 8.40, rz, len - 0.20, 0.44, 0.32, 'concrete', ang);
  }
}
