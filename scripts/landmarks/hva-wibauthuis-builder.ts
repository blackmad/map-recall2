import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './hva-wibauthuis-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Hogeschool van Amsterdam — Wibauthuis (Wibautstraat 3b, Amstelcampus, 2015).
 * Native east/south metres from BAG pand 0363100012241500 (hva-wibauthuis-footprints.json).
 */
export function buildHvaWibauthuis(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.facadeRing as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Main Warm Red-Brown Brick Campus Base on Exact 32-Vertex BAG Ring (0..27.90 m) ----
  const baseShape = makeShape(ring);
  add(openTopPrism(baseShape, 0, 27.90), 'brick');
  add(upwardRoofPlane(baseShape, 27.90), 'slate');

  // Campus main axis from e30 (47.6 m, 160 deg SSE)
  const gA = ring[30], gB = ring[31];
  const gdx = gB[0] - gA[0], gdz = gB[1] - gA[1], glen = Math.hypot(gdx, gdz);
  const gux = gdx / glen, guz = gdz / glen;
  const gnx = -guz, gnz = gux;
  const gridAng = Math.atan2(gnx, gnz);

  // ---- 2. Stepped Wibautstraat Slab (27.90..38.70 m) & NW Corner Tower (27.90..55.70 m) ----
  function addUpperBrickBlock(cx: number, cz: number, bw: number, bd: number, h: number, floors: number) {
    box(cx, 27.90, cz, bw, h, bd, 'brick', gridAng);
    box(cx, 27.90 + h, cz, bw + 0.50, 0.45, bd + 0.50, 'stone', gridAng);
    const off = (u: number, v: number): [number, number] => [cx + gux * u + gnx * v, cz + guz * u + gnz * v];
    const stepH = (h - 0.8) / floors;
    const nW = Math.max(2, Math.round((bw - 2) / 4.6));
    const nD = Math.max(2, Math.round((bd - 2) / 4.6));
    for (let fl = 0; fl < floors; fl++) {
      const y0 = 28.55 + fl * stepH;
      const winH = Math.min(2.35, stepH - 1.05);
      // Horizontal pale stone grid stringcourse on all 4 sides (embedded -> 0 detached!)
      for (const s of [-1, 1]) {
        const [bx, bz] = off(0, s * (bd / 2 + 0.04));
        box(bx, y0 - 0.32, bz, bw + 0.24, 0.22, 0.26, 'stone', gridAng);
        const [bx2, bz2] = off(s * (bw / 2 + 0.04), 0);
        box(bx2, y0 - 0.32, bz2, bd + 0.24, 0.22, 0.26, 'stone', gridAng + Math.PI / 2);
      }
      for (let k = 0; k < nW; k++) {
        const u = -bw / 2 + 1.2 + (k + 0.5) * ((bw - 2.4) / nW);
        for (const s of [-1, 1]) {
          const [gx, gz] = off(u, s * (bd / 2));
          box(gx, y0, gz, ((bw - 2.4) / nW) - 0.85, winH, 0.20, 'glass', gridAng);
        }
      }
      for (let k = 0; k < nD; k++) {
        const v = -bd / 2 + 1.2 + (k + 0.5) * ((bd - 2.4) / nD);
        for (const s of [-1, 1]) {
          const [gx, gz] = off(s * (bw / 2), v);
          box(gx, y0, gz, ((bd - 2.4) / nD) - 0.85, winH, 0.20, 'glass', gridAng + Math.PI / 2);
        }
      }
    }
  }

  // SW Wibautstraat slab (3DBAG 38.7 m plateau X:[-25,18], Z:[-6,56])
  addUpperBrickBlock(-3.5, 25.0, 28.0, 44.0, 10.80, 3);
  // NW corner tower (3DBAG 55.7 m plateau X:[-33,-4], Z:[-33,-4])
  addUpperBrickBlock(-18.5, -18.0, 21.0, 21.0, 27.80, 8);

  // ---- 3. Main Campus Facades: Brick + Stone Grid Joints, Multi-Pane Windows & Entrance Canopy ----
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 7.5) continue;

    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    const margin = i === 30 ? 2.2 : 1.1;
    const span = len - 2 * margin;
    // e30 (47.6 m, 160 deg SSE) uses 9 symmetrical bays matching hva-wibauthuis-elevations.json
    const bays = i === 30 ? 9 : Math.max(2, Math.round(span / 4.8));
    const bayW = span / bays;

    // Ground double-height university glazing (0.10..4.20 m)
    for (let k = 0; k < bays; k++) {
      const u = margin + (k + 0.5) * bayW;
      const [gx, gz] = pt(u, 0.0);
      box(gx, 0.10, gz, bayW - 0.85, 4.10, 0.20, 'glass', ang);
    }

    // Sleek projecting silver-grey entrance canopy on courtyard entrance (e13 / w07-71)
    if (i === 13) {
      const [cx, cz] = pt(len / 2, 0.90);
      box(cx, 4.35, cz, len - 0.6, 0.36, 2.20, 'stone', ang);
    }

    // Six upper storeys of regular aluminium-framed windows + crisp pale horizontal stone joints
    for (let fl = 0; fl < 6; fl++) {
      const y0 = 5.15 + fl * 3.70;
      const winH = 2.45;
      const [bx, bz] = pt(len / 2, 0.04);
      box(bx, y0 - 0.36, bz, len - 0.20, 0.22, 0.26, 'stone', ang);
      for (let k = 0; k < bays; k++) {
        const u = margin + (k + 0.5) * bayW;
        const [gx, gz] = pt(u, 0.0);
        box(gx, y0, gz, bayW - 0.92, winH, 0.20, 'glass', ang);
        // Slim center mullion (+0.20)
        const [mx, mz] = pt(u, 0.20);
        box(mx, y0, mz, 0.10, winH, 0.08, 'frame', ang);
      }
    }
    // Roof parapet coping sitting cleanly on 27.90 (27.90..28.34 -> 44 cm clear!)
    const [rx, rz] = pt(len / 2, 0.06);
    box(rx, 27.90, rz, len - 0.10, 0.44, 0.34, 'stone', ang);
  }
}
