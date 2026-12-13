import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './danzigerkade-179-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Danzigerkade 179 (Residence Inn by Marriott / Moxy Hotel waterfront tower, Houthavens, 2018).
 * Native east/south metres from BAG pand 0363100012249130 (danzigerkade-179-footprints.json).
 */
export function buildDanzigerkade179(_w: number, _d: number, b: BuildingTools) {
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
        const scale = Math.min(1.35, 1 / dot) * dist;
        out.push([cur[0] + mx * scale, cur[1] + mz * scale]);
      }
    }
    return out;
  }

  // ---- 1. Ribbed Light-Grey Concrete Podium (0..6.20 m) & Pewter Metallic Tower Shaft (6.20..36.40 m) ----
  const baseShape = makeShape(ring);
  add(openTopPrism(baseShape, 0, 6.20), 'concrete');
  add(openTopPrism(baseShape, 6.20, 36.40), 'slate');
  add(upwardRoofPlane(baseShape, 36.40), 'concrete');

  // ---- 2. Ten Projecting Pewter-Grey Horizontal Slab Ledges Wrapping All 36 Faceted Vertices ----
  const ledgeShape = makeShape(offsetRing(ring, 0.44));
  // Podium cap cornice + 9 upper floor slab ledges
  add(closedPrism(ledgeShape, 6.05, 6.45), 'concrete');
  for (let fl = 0; fl < 9; fl++) {
    const y0 = 8.45 + fl * 3.05;
    add(closedPrism(ledgeShape, y0, y0 + 0.40), 'stone');
  }
  // Top roof coping rim sitting cleanly on top of 36.40 roof (45 cm clear -> 0 zfight-near!)
  add(closedPrism(ledgeShape, 36.40, 36.85), 'stone');

  // ---- 3. Ribbon Glazing, Closely Spaced Mullions & Hotel Entrance Portals ----
  const lobbyEdges = new Set([2, 11, 29]); // w02-251 Residence Inn entry, w05-164, w09-344
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 4.5) continue;

    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    const margin = 0.55;
    const span = len - 2 * margin;

    // Ground podium: wide glazed hotel lobby on entry edges, ribbed concrete panels elsewhere
    if (lobbyEdges.has(i)) {
      const [gx, gz] = pt(len / 2, 0.0);
      box(gx, 0.08, gz, span - 0.8, 4.70, 0.20, 'glass', ang);
      if (i === 2) {
        // Curved/projecting Residence Inn entrance canopy embedded cleanly into wall (0 detached!)
        const [cx, cz] = pt(len / 2, 0.60);
        box(cx, 4.85, cz, span, 0.55, 1.50, 'concrete', ang);
      }
    } else {
      // Subtle vertical concrete ribs along the closed podium wall
      const nRibs = Math.max(2, Math.floor(span / 1.4));
      for (let r = 0; r <= nRibs; r++) {
        const u = margin + (r / nRibs) * span;
        const [rx, rz] = pt(u, 0.14);
        box(rx, 0.15, rz, 0.12, 5.75, 0.12, 'stone', ang);
      }
    }

    // Recessed dark shadow-gap mezzanine glazing (6.65..8.25 m)
    const [mgx, mgz] = pt(len / 2, 0.0);
    box(mgx, 6.65, mgz, span, 1.60, 0.20, 'glass', ang);

    // Nine upper storeys of pewter-framed curtain-wall ribbon glazing
    // e32 (w01-340, 21.63 m) uses 6 uniform bays matching danzigerkade-179-elevations.json
    const bays = i === 32 ? 6 : Math.max(1, Math.round(span / 3.4));
    const bayW = span / bays;
    for (let fl = 0; fl < 9; fl++) {
      const y0 = 9.02 + fl * 3.05;
      const winH = 2.28;
      for (let k = 0; k < bays; k++) {
        const u = margin + (k + 0.5) * bayW;
        const [gx, gz] = pt(u, 0.0);
        box(gx, y0, gz, Math.max(0.8, bayW - 0.46), winH, 0.20, 'glass', ang);
      }
      // Vertical pewter-grey mullions clear of glazing (+0.19..+0.27)
      const nMull = bays * 2;
      for (let m = 0; m <= nMull; m++) {
        const u = margin + (m / nMull) * span;
        const [mx, mz] = pt(u, 0.23);
        box(mx, y0, mz, 0.09, winH, 0.09, 'frame', ang);
      }
    }
  }

  // ---- 4. Stepped-Back Rooftop Mechanical Crown (36.40..38.40 m) ----
  {
    const a = ring[32], c = ring[33];
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    const nx = -dz / len, nz = dx / len;
    const ang = Math.atan2(nx, nz);
    box(-2.5, 36.85, -9.5, 22.0, 1.55, 14.0, 'slate', ang);
  }
}
