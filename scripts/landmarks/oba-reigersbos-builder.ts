import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './oba-reigersbos-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * OBA Reigersbos (Rossumplein 1, Amsterdam Zuidoost, 1984).
 * Curved shopping-plaza podium on BAG pand 0363100012073560 with dark anthracite cantilevered retail fascia,
 * crowned by a stepped 4-storey curved white modernist slab with horizontal ribbon glazing and
 * twin barrel-vault arched roof pavilions.
 */
export function buildObaReigersbos(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const rawRing = source.nativeRing as [number, number][];
  const ring: [number, number][] = [];
  for (const p of rawRing) {
    const prev = ring[ring.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) >= 0.12) ring.push(p);
  }
  if (ring.length > 2 && Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) < 0.12) {
    ring.pop();
  }

  // ---- 1. Curved Retail & Library Podium on Exact BAG Ring (0..4.95 m) ----
  const baseShape = new T.Shape(ring.map(p => new T.Vector2(p[0], p[1])));
  add(openTopPrism(baseShape, 0, 4.95), 'stone');
  add(upwardRoofPlane(baseShape, 4.95), 'concrete');

  // ---- 2. Stepped 4-Storey White Modernist Curved Slab (4.95..16.65 m) ----
  // Aligned with the 15-deg curved spine (brg 75 / 255 deg)
  const spineAng = -15 * Math.PI / 180;
  function addWhiteSlab(cx: number, cz: number, bw: number, bd: number, yBase: number, h: number, floors: number) {
    box(cx, yBase, cz, bw, h, bd, 'white', spineAng);
    box(cx, yBase + h, cz, bw + 0.36, 0.44, bd + 0.36, 'concrete', spineAng);
    const cosA = Math.cos(spineAng), sinA = Math.sin(spineAng);
    const stepH = (h - 0.8) / floors;
    const nD = Math.max(3, Math.round((bd - 2.0) / 4.2));
    for (let fl = 0; fl < floors; fl++) {
      const y0 = yBase + 0.75 + fl * stepH;
      const winH = Math.min(1.95, stepH - 1.0);
      for (let k = 0; k < nD; k++) {
        const lz = -bd / 2 + 1.0 + (k + 0.5) * ((bd - 2.0) / nD);
        for (const side of [-1, 1]) {
          const lx = side * (bw / 2);
          const wx = cx + lx * cosA + lz * sinA;
          const wz = cz - lx * sinA + lz * cosA;
          box(wx, y0, wz, 0.20, winH, ((bd - 2.0) / nD) - 0.55, 'glass', spineAng);
        }
      }
      // End-wall ribbon windows so gable ends are never blank
      for (const end of [-1, 1]) {
        const lz = end * (bd / 2);
        const wx = cx + lz * sinA;
        const wz = cz + lz * cosA;
        box(wx, y0, wz, bw - 2.2, winH, 0.20, 'glass', spineAng);
      }
    }
  }

  // Three stepped segments following the 3DBAG 16.65 m curved spine cleanly inside nativeRing
  addWhiteSlab(-9.2, -4.2, 11.2, 19.2, 4.95, 11.70, 3);
  addWhiteSlab(-3.4, 18.4, 11.2, 19.2, 4.95, 11.70, 3);
  addWhiteSlab(2.8, 41.0, 11.2, 19.2, 4.95, 11.70, 3);

  // Twin arched barrel-vault portal bridges connecting the 3 curved white slabs (3DBAG 19.77 m plateaus)
  const cosS = Math.cos(spineAng), sinS = Math.sin(spineAng);
  for (const [cx, cz] of [[-6.3, 7.1], [-0.3, 29.7]] as [number, number][]) {
    // Upper arched bridge entablature (11.20..19.80 m) clearly separated from flanking slab faces
    box(cx, 11.20, cz, 10.6, 8.60, 4.4, 'white', spineAng);
    box(cx, 19.80, cz, 11.0, 0.42, 4.8, 'concrete', spineAng);
    // Flanking bridge piers grounding each arched portal solidly onto the podium roof (4.95..11.20 m)
    for (const end of [-1, 1]) {
      const lz = end * 1.55;
      const px = cx + lz * sinS;
      const pz = cz + lz * cosS;
      box(px, 4.95, pz, 10.4, 6.25, 1.2, 'white', spineAng);
    }
    // Dark recessed barrel-vault soffit accent facing west plaza (above ribbon window band)
    const wx = cx - 5.3 * cosS;
    const wz = cz + 5.3 * sinS;
    box(wx, 16.65, wz, 0.24, 2.40, 3.2, 'dark', spineAng);
  }

  // NE rear wing (3DBAG 7.0 m plateau X:[9.1,26.9], Z:[-28.5,-6.1], inset cleanly inside ring)
  box(16.8, 4.95, -15.8, 10.5, 2.05, 12.5, 'slate', spineAng);
  box(16.8, 7.00, -15.8, 10.9, 0.42, 12.9, 'concrete', spineAng);

  // ---- 3. Ground Podium Facades: Dark Anthracite Plaza Canopy & Storefront Glazing ----
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 4.5) continue;

    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const brg = (Math.atan2(nx, -nz) * 180 / Math.PI + 360) % 360;
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    const isWestPlaza = brg > 235 && brg < 275;
    const margin = len >= 8.0 ? 1.0 : 0.65;
    const span = len - 2 * margin;
    const bays = Math.max(1, Math.round(span / 4.2));
    const bayW = span / bays;
    const winW = Math.min(bayW - 0.45, Math.max(1.1, bayW - 0.55));

    // Storefront / service glazing (0.15..3.35 m)
    for (let k = 0; k < bays; k++) {
      const u = margin + (k + 0.5) * bayW;
      const [gx, gz] = pt(u, 0.0);
      box(gx, 0.15, gz, winW, 3.20, 0.20, 'glass', ang);
    }

    if (isWestPlaza) {
      // Bold dark anthracite cantilevered retail fascia band (w04-260, w05-250, w06-255)
      const [fx, fz] = pt(len / 2, 0.22);
      box(fx, 3.55, fz, len - 0.16, 1.40, 0.52, 'dark', ang);
    }
    // Podium parapet coping (4.95..5.39 m -> 44 cm clear of roof)
    const [rx, rz] = pt(len / 2, 0.05);
    box(rx, 4.95, rz, len - 0.16, 0.44, 0.30, 'concrete', ang);
  }
}
