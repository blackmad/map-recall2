import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './koivistokade-24-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Koivistokade 24-34 (OSCAR Offices / VUE Cinema Houthavens — 2024/2025 terraced timber & concrete office complex).
 * Native east/south metres from BAG pand 0363100012254404 (koivistokade-24-footprints.json).
 */
export function buildKoivistokade24(_w: number, _d: number, b: BuildingTools) {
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
        const dot = Math.max(0.70, mx * n2x + mz * n2z);
        const scale = Math.min(1.30, 1 / dot) * dist;
        out.push([cur[0] + mx * scale, cur[1] + mz * scale]);
      }
    }
    return out;
  }

  // ---- 1. 4-Storey Warm Timber-Clad Core on Exact 72-Vertex BAG Ring (0..15.80 m) ----
  const baseShape = makeShape(ring);
  add(openTopPrism(baseShape, 0, 15.80), 'ochre');
  add(upwardRoofPlane(baseShape, 15.80), 'concrete');

  // ---- 2. Four Projecting Pale-Concrete Cantilevered Balcony Decks Wrapping All 72 Vertices ----
  const deckShape = makeShape(offsetRing(ring, 0.85));
  for (const yDeck of [4.15, 7.80, 11.45]) {
    add(closedPrism(deckShape, yDeck, yDeck + 0.44), 'stone');
  }
  // Overhanging pale-concrete roof canopy sitting cleanly on 15.80 (15.80..16.32 -> 52 cm clear!)
  add(closedPrism(makeShape(offsetRing(ring, 1.10)), 15.80, 16.32), 'stone');

  // ---- 3. Full-Height Warm Timber-Framed Office Glazing & Terrace Balustrades ----
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    if (len < 2.5) continue;

    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    const margin = len >= 8.0 ? 0.65 : 0.20;
    const span = len - 2 * margin;
    // e67 (16.42 m, 344.8 deg) and e11 (14.08 m, 344.2 deg) use 3 uniform bays matching koivistokade-24-elevations.json
    const bays = i === 67 || i === 11 ? 3 : len >= 6.0 ? Math.max(2, Math.round(span / 4.6)) : 1;
    const bayW = span / bays;

    // Ground floor (0.10..3.95 m) + 3 uniform 2.90 m upper terraced office floors (4.72, 8.37, 12.02 m)
    const floors: [number, number][] = [[0.10, 3.95], [4.72, 7.62], [8.37, 11.27], [12.02, 14.92]];
    for (let fl = 0; fl < floors.length; fl++) {
      const [y0, y1] = floors[fl];
      for (let k = 0; k < bays; k++) {
        const u = margin + (k + 0.5) * bayW;
        const [gx, gz] = pt(u, 0.0);
        const paneW = i === 11 || i === 13 || i === 67 ? Math.min(3.55, bayW - 0.52) : Math.max(0.8, bayW - 0.52);
        box(gx, y0, gz, paneW, y1 - y0, 0.20, 'glass', ang);
      }
      // Warm timber vertical mullions clear of glazing (+0.20)
      if (len >= 5.0) {
        for (let m = 0; m <= bays; m++) {
          const u = margin + m * bayW;
          const [mx, mz] = pt(u, 0.22);
          box(mx, y0, mz, 0.14, y1 - y0, 0.12, 'ochre', ang);
        }
      }
      // Continuous balustrade seated directly on the concrete balcony deck (0 detached!)
      if (fl > 0 && len >= 5.0) {
        const [rx, rz] = pt(len / 2, 0.78);
        box(rx, y0 - 0.14, rz, len - 0.30, 0.96, 0.08, 'slate', ang);
      }
    }
  }

  // ---- 4. Sculptural Glass Elevator Shaft & Rooftop Cinema Volume ----
  {
    const a = ring[0], c = ring[1];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    const ang = Math.atan2(-dz / len, dx / len);
    // Low cinema auditorium roof monitor over the central hall
    box(11.0, 16.32, 18.0, 26.0, 2.60, 22.0, 'concrete', ang);
  }
}
