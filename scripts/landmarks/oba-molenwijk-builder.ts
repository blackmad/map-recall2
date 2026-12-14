import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './oba-molenwijk-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * OBA Molenwijk (Molenwijk 21, Amsterdam Noord).
 * Single-storey modernist pale beige-brick community library pavilion on BAG pand 0363100012098534,
 * with a taller 4.5 m main hall wrapped in a deep dark-charcoal upper fascia band and lower 3.4 m side wings.
 */
export function buildObaMolenwijk(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const rawRing = source.nativeRing as [number, number][];
  const ring: [number, number][] = [];
  for (const p of rawRing) {
    const prev = ring[ring.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) >= 0.10) ring.push(p);
  }
  if (ring.length > 2 && Math.hypot(ring[0][0] - ring[ring.length - 1][0], ring[0][1] - ring[ring.length - 1][1]) < 0.10) {
    ring.pop();
  }

  const baseShape = new T.Shape(ring.map(p => new T.Vector2(p[0], p[1])));
  // ---- 1. Lower Pavilion Wings & Perimeter Base (0..3.40 m) ----
  add(openTopPrism(baseShape, 0, 3.40), 'stone');
  add(upwardRoofPlane(baseShape, 3.40), 'concrete');

  // ---- 2. Taller Main Library Hall Volume (3.40..4.50 m, cleanly inside nativeRing) ----
  // 3DBAG 4.48 m plateau: X:[-5.4, 15.0], Z:[-13.0, 7.3]; inset slightly inside ring
  box(4.6, 3.40, -2.8, 17.6, 1.10, 17.8, 'dark', 0);
  box(4.6, 4.50, -2.8, 17.9, 0.22, 18.1, 'concrete', 0);

  // ---- 3. Facades: Multi-pane North Windows, Deep Dark Fascia Band, Side Horizontal Window Strips ----
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 3.5) continue;

    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const brg = (Math.atan2(nx, -nz) * 180 / Math.PI + 360) % 360;
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    // Thin dark roof coping strip on all perimeter walls (3.40..3.76 m -> clear of roof)
    const [cx, cz] = pt(len / 2, 0.04);
    box(cx, 3.40, cz, len - 0.16, 0.36, 0.24, 'dark', ang);

    const isNorth = brg > 340 || brg < 20;
    if (isNorth) {
      // Bold deep dark-charcoal upper fascia band on north entrance front (w01-358: 2.75..3.40 m)
      const [fx, fz] = pt(len / 2, 0.06);
      box(fx, 2.75, fz, len - 0.20, 0.65, 0.16, 'dark', ang);

      // 4 regular multi-pane square library windows + glazed entry bay (w01-358)
      const margin = 2.0, span = len - 2 * margin;
      const bays = 4;
      const bayW = span / bays;
      for (let k = 0; k < bays; k++) {
        const u = margin + (k + 0.5) * bayW;
        const [gx, gz] = pt(u, 0.0);
        const winW = 2.6;
        box(gx, 0.85, gz, winW, 1.75, 0.20, 'glass', ang);
        // Crisp white frame mullions (0.32 m deep -> 6 cm proud of glass, zero z-fight!)
        box(gx, 1.68, gz, winW, 0.08, 0.32, 'white', ang);
        const [mx, mz] = pt(u - winW * 0.18, 0.0);
        box(mx, 0.85, mz, 0.08, 1.75, 0.32, 'white', ang);
        const [mx2, mz2] = pt(u + winW * 0.18, 0.0);
        box(mx2, 0.85, mz2, 0.08, 1.75, 0.32, 'white', ang);
      }
    } else {
      // West, south, east park wings: horizontal recessed dark-spandrel window strips (w04-268, w06-268)
      const margin = len > 8 ? 1.5 : 0.75;
      const span = len - 2 * margin;
      const bays = Math.max(1, Math.round(span / 4.4));
      const bayW = span / bays;
      for (let k = 0; k < bays; k++) {
        const u = margin + (k + 0.5) * bayW;
        const [gx, gz] = pt(u, 0.0);
        const winW = Math.max(1.4, bayW - 1.1);
        box(gx, 1.05, gz, winW, 1.35, 0.20, 'glass', ang);
      }
    }
  }
}
