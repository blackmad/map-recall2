import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './antoni-van-leeuwenhoek-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Antoni van Leeuwenhoek / NKI Cancer Institute (Plesmanlaan 121, Amsterdam Nieuw-West).
 * Native east/south metres from BAG pand 0363100012149452 (antoni-van-leeuwenhoek-footprints.json).
 */
export function buildAntoniVanLeeuwenhoek(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const rawRing = source.nativeRing as [number, number][];
  // Remove sub-5 cm micro-steps in the 178-vertex BAG ring to prevent degenerate extrusion triangles
  const ring: [number, number][] = [];
  for (const p of rawRing) {
    const prev = ring[ring.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) >= 0.05) ring.push(p);
  }
  if (ring.length > 2 && Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) < 0.05) {
    ring.pop();
  }

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Main Clinical Hospital Podium on Exact 178-Vertex BAG Ring (0..12.00 m) ----
  const baseShape = makeShape(ring);
  add(openTopPrism(baseShape, 0, 12.00), 'stone');
  add(upwardRoofPlane(baseShape, 12.00), 'concrete');

  // ---- 2. Stepped Multi-Wing Ward & Research Towers (Matching 3DBAG LoD2.2 Roof Plateaus) ----
  function addWardTower(
    cx: number,
    cz: number,
    bw: number,
    bd: number,
    yBase: number,
    h: number,
    mat: Parameters<typeof box>[6],
    floors: number,
  ) {
    box(cx, yBase, cz, bw, h, bd, mat, 0);
    box(cx, yBase + h, cz, bw + 0.50, 0.45, bd + 0.50, 'concrete', 0);
    const stepH = (h - 0.8) / floors;
    const nW = Math.max(3, Math.round((bw - 2.4) / 4.8));
    const nD = Math.max(3, Math.round((bd - 2.4) / 4.8));
    for (let fl = 0; fl < floors; fl++) {
      const y0 = yBase + 0.65 + fl * stepH;
      const winH = Math.min(2.15, stepH - 1.0);
      for (let k = 0; k < nW; k++) {
        const x = cx - bw / 2 + 1.2 + (k + 0.5) * ((bw - 2.4) / nW);
        box(x, y0, cz + bd / 2, ((bw - 2.4) / nW) - 0.55, winH, 0.20, 'glass', 0);
        box(x, y0, cz - bd / 2, ((bw - 2.4) / nW) - 0.55, winH, 0.20, 'glass', 0);
      }
      for (let k = 0; k < nD; k++) {
        const z = cz - bd / 2 + 1.2 + (k + 0.5) * ((bd - 2.4) / nD);
        box(cx + bw / 2, y0, z, 0.20, winH, ((bd - 2.4) / nD) - 0.55, 'glass', 0);
        box(cx - bw / 2, y0, z, 0.20, winH, ((bd - 2.4) / nD) - 0.55, 'glass', 0);
      }
    }
  }

  // Central-west ward wing (3DBAG 26.4 m plateau X:[-75,-13], Z:[6,62] -> cleanly clear of SW clinic wing!)
  addWardTower(-44.0, 34.0, 52.0, 56.0, 12.00, 14.40, 'stone', 4);
  // North-west research wing (3DBAG 28.4 m plateau X:[-111,-57], Z:[-56,-35])
  addWardTower(-84.0, -45.5, 48.0, 18.0, 12.00, 16.40, 'slate', 5);
  // East tall clinical ward tower (3DBAG 33.6 m plateau X:[19,39], Z:[-40,26]) + rooftop penthouse (36.8 m)
  addWardTower(29.0, -7.0, 18.0, 58.0, 12.00, 21.60, 'stone', 6);
  box(29.0, 34.05, -7.0, 10.0, 2.75, 22.0, 'concrete', 0);
  // Clerestory glazing on rooftop penthouse
  for (let k = 0; k < 4; k++) {
    const pz = -15.25 + k * 5.5;
    box(34.0, 34.65, pz, 0.20, 1.45, 4.4, 'glass', 0);
    box(24.0, 34.65, pz, 0.20, 1.45, 4.4, 'glass', 0);
  }
  box(29.0, 34.65, -18.0, 7.6, 1.45, 0.20, 'glass', 0);
  box(29.0, 34.65, 4.0, 7.6, 1.45, 0.20, 'glass', 0);
  // South-west pale blue-teal outpatient clinic wing (inset cleanly inside nativeRing west notch X:[-71,-29], Z:[66,94])
  addWardTower(-50.0, 80.0, 42.0, 28.0, 12.00, 5.30, 'blue', 1);

  // ---- 3. Podium Clinical Facades (Plesmanlaan South Entrance & Perimeter Ribbon Glazing) ----
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 10.0) continue;

    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    const margin = len >= 6.0 ? 1.2 : 0.65;
    const span = len - 2 * margin;
    // South Plesmanlaan front edges (brg ~179 deg: e4, e6, e14) combine into 12 bays per row
    const brg = (Math.atan2(nx, -nz) * 180 / Math.PI + 360) % 360;
    const isSouth = Math.abs(brg - 179) < 8;
    const bays = isSouth ? (len > 15 ? 4 : 3) : Math.max(2, Math.round(span / 5.2));
    const bayW = span / bays;
    const winW = Math.max(1.2, bayW - 0.65);

    // Ground hospital entrance glazing (0.15..3.55 m) + two clinical ribbon storeys (4.45 & 8.15 m)
    const floors: [number, number][] = [[0.15, 3.55], [4.45, 6.95], [8.15, 10.65]];
    for (const [y0, y1] of floors) {
      for (let k = 0; k < bays; k++) {
        const u = margin + (k + 0.5) * bayW;
        const [gx, gz] = pt(u, 0.0);
        box(gx, y0, gz, winW, y1 - y0, 0.20, 'glass', ang);
      }
    }
    // Crisp podium parapet coping (12.00..12.42 -> 42 cm clear!)
    if (len >= 6.0) {
      const [rx, rz] = pt(len / 2, 0.06);
      box(rx, 12.00, rz, len - 0.20, 0.42, 0.34, 'concrete', ang);
    }
  }
}
