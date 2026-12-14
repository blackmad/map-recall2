import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './oba-ganzenhoef-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * OBA Ganzenhoef / Ganzenhoef Educatief Centrum (Bijlmerdreef 1289, Amsterdam Zuidoost).
 * Sweeping curved pale-concrete educational centre on BAG pand 0363100012131914,
 * articulated with vertical silver-aluminium pilasters, 3 horizontal ribbon-window bands,
 * SW entrance colonnade, and set-back pale blue-grey metallic rooftop attic.
 */
export function buildObaGanzenhoef(_w: number, _d: number, b: BuildingTools) {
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

  // ---- 1. Main Curved Pale-Concrete Educational Volume (0..14.80 m) ----
  const baseShape = new T.Shape(ring.map(p => new T.Vector2(p[0], p[1])));
  add(openTopPrism(baseShape, 0, 14.80), 'stone');
  add(upwardRoofPlane(baseShape, 14.80), 'concrete');

  // ---- 2. Set-Back Pale Blue-Grey Metallic Rooftop Attic / Penthouse (14.80..18.20 m) ----
  // 3DBAG 17.87 m plateau along west wing (X:[-66,-22], Z:[-20,43]); inset cleanly inside curved ring!
  const atticAng = Math.atan2(-23.4, -42.3); // aligned with SW wing (241 deg)
  box(-45.0, 14.80, 10.5, 16.0, 3.40, 38.0, 'blue', atticAng);
  box(-45.0, 18.20, 10.5, 16.4, 0.35, 38.4, 'concrete', atticAng);
  // Clerestory glazing on attic long sides
  const cosA = Math.cos(atticAng), sinA = Math.sin(atticAng);
  for (let k = 0; k < 6; k++) {
    const lz = -14.5 + k * 5.8;
    for (const side of [-1, 1]) {
      const lx = side * 8.0;
      const wx = -45.0 + lx * cosA + lz * sinA;
      const wz = 10.5 - lx * sinA + lz * cosA;
      box(wx, 15.65, wz, 0.20, 1.65, 4.5, 'glass', atticAng);
    }
  }

  // ---- 3. Curved Perimeter Facades: Vertical Aluminium Pilasters & 3 Horizontal Ribbon Storeys ----
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 3.8) continue;

    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const brg = (Math.atan2(nx, -nz) * 180 / Math.PI + 360) % 360;
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    // Crisp parapet coping (14.80..15.24 m -> 44 cm clear of roof)
    const [rx, rz] = pt(len / 2, 0.05);
    box(rx, 14.80, rz, len - 0.16, 0.44, 0.30, 'concrete', ang);

    const margin = len >= 10.0 ? 1.2 : 0.65;
    const span = len - 2 * margin;
    const bays = Math.max(1, Math.round(span / 5.4));
    const bayW = span / bays;
    const winW = Math.min(bayW - 0.55, Math.max(1.2, bayW - 0.70));

    // Ground floor full-height glazing (0.15..3.90 m) + 3 upper horizontal ribbon storeys
    const floors: [number, number][] = [[0.15, 3.90], [4.95, 6.85], [8.15, 10.05], [11.35, 13.25]];
    for (const [y0, y1] of floors) {
      for (let k = 0; k < bays; k++) {
        const u = margin + (k + 0.5) * bayW;
        const [gx, gz] = pt(u, 0.0);
        box(gx, y0, gz, winW, y1 - y0, 0.20, 'glass', ang);
      }
    }

    // Crisp vertical silver-aluminium structural pilasters between bays (0.00..14.80 m)
    for (let k = 1; k < bays; k++) {
      const u = margin + k * bayW;
      const [px, pz] = pt(u, 0.08);
      box(px, 0.0, pz, 0.26, 14.80, 0.22, 'concrete', ang);
    }

    // SW plaza entrance colonnade (w02-241): tall cylindrical concrete columns at ground level
    if (Math.abs(brg - 241) < 10 && len > 20) {
      for (let k = 0; k <= bays; k += 2) {
        const u = margin + k * bayW;
        const [cx, cz] = pt(u, 0.22);
        const col = new T.CylinderGeometry(0.28, 0.28, 4.45, 10);
        col.translate(cx, 2.225, cz);
        add(col, 'concrete');
      }
    }
  }
}
