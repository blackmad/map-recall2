import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './danzigerkade-15-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Danzigerkade 15-55 ("The Rig" Houthavens steel-frame office campus, 2020).
 * Native east/south metres from BAG pand 0363100012249437 (danzigerkade-15-footprints.json).
 */
export function buildDanzigerkade15(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Main 6-Storey Office Campus on Exact 125-Vertex BAG Ring (0..22.80 m) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 22.80), 'concrete');
  add(upwardRoofPlane(fullShape, 22.80), 'slate');

  // Campus main orthogonal grid direction from e29 (164.4 deg south facade)
  const gA = ring[29], gB = ring[30];
  const gdx = gB[0] - gA[0], gdz = gB[1] - gA[1], glen = Math.hypot(gdx, gdz);
  const gux = gdx / glen, guz = gdz / glen;
  const gnx = -guz, gnz = gux;
  const gridAng = Math.atan2(gnx, gnz);

  // ---- 2. Stepped-Back Upper Office Volumes (22.80..30.90 m, matching 3DBAG LoD2.2 plateaus) ----
  function addUpperBlock(cx: number, cz: number, bw: number, bd: number, h: number) {
    box(cx, 22.80, cz, bw, h - 0.48, bd, 'concrete', gridAng);
    // Projecting dark roof rim sitting cleanly on top (48 cm clear of main roof plane -> 0 zfight-near!)
    box(cx, 22.80 + h - 0.48, cz, bw + 0.70, 0.48, bd + 0.70, 'slate', gridAng);
    // Two upper storeys of steel-framed ribbon windows on all 4 sides
    const floors = h > 6.5 ? 2 : 1;
    const off = (u: number, v: number): [number, number] => [cx + gux * u + gnx * v, cz + guz * u + gnz * v];
    for (let fl = 0; fl < floors; fl++) {
      const y0 = 23.45 + fl * 3.55;
      for (const s of [-1, 1]) {
        const [gx, gz] = off(0, s * (bd / 2));
        box(gx, y0, gz, bw - 1.6, 2.55, 0.20, 'glass', gridAng);
        const [gx2, gz2] = off(s * (bw / 2), 0);
        box(gx2, y0, gz2, bd - 1.6, 2.55, 0.20, 'glass', gridAng + Math.PI / 2);
      }
      // Horizontal dark steel spandrel belt
      box(cx, y0 - 0.42, cz, bw + 0.44, 0.34, bd + 0.44, 'slate', gridAng);
    }
  }

  // East main wing upper 2 storeys (inside 3DBAG 31.0 m plateau X:[-24.4,17.9], Z:[-40.8,36.1])
  addUpperBlock(-1.5, -2.5, 22.0, 56.0, 8.10);
  // West wing upper 2 storeys (inside 3DBAG 30.9 m plateau X:[-61.4,-31.0], Z:[7.6,49.3])
  addUpperBlock(-46.5, 27.5, 24.0, 29.0, 8.05);
  // Connecting mid-bridge setback (inside 3DBAG 26.7 m plateau)
  addUpperBlock(-26.0, 22.5, 16.0, 14.0, 4.10);

  // ---- 3. Exposed Dark Charcoal-Green Steel Exoskeleton, Multi-Pane Glazing & Fire-Escape Stairs ----
  const stairEdges = new Set([19, 21, 58, 86, 94, 103, 105, 107, 116, 123]);
  const entryEdges = new Set([36, 49]); // w16-75 and w12-75 atrium entrance slots

  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 4.15) continue;

    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    // Special case: e12 (13.99 m, 344.6 deg -> w06-345) is the solid red-brown brick north gable wall with mural
    if (i === 12) {
      const [bx, bz] = pt(len / 2, 0.10);
      box(bx, 0.0, bz, len - 0.30, 22.65, 0.20, 'brick', ang);
      // Framed colorful street-art mural panel (stacked cleanly: ochre lower field + blue upper sky -> 0 zfight-near!)
      const [mx, mz] = pt(len / 2, 0.26);
      box(mx, 9.40, mz, 9.2, 9.60, 0.10, 'blue', ang);
      box(mx, 4.20, mz, 9.2, 5.20, 0.10, 'ochre', ang);
      continue;
    }

    const margin = 0.55;
    const span = len - 2 * margin;
    const nBays = i === 19 ? 2 : i === 21 ? 4 : i === 22 ? 2 : Math.max(1, Math.round(span / 4.4));
    const bayW = span / nBays;

    // Ground floor: tall glazed storefronts + warm red-brown brick recessed inner piers
    for (let k = 0; k < nBays; k++) {
      const u = margin + (k + 0.5) * bayW;
      const [gx, gz] = pt(u, 0.0);
      box(gx, 0.08, gz, bayW - 0.52, 4.42, 0.20, 'glass', ang);
      // Warm brick inner pier flanking the storefront bay
      const uPier = margin + k * bayW + 0.18;
      const [px, pz] = pt(uPier, 0.14);
      box(px, 0.08, pz, 0.34, 4.42, 0.16, 'brick', ang);
    }

    // Glazed entrance canopy on atrium entry slots (w12-75 / w16-75)
    if (entryEdges.has(i)) {
      const [cx, cz] = pt(len / 2, 0.90);
      box(cx, 4.40, cz, Math.min(len - 0.4, 4.4), 0.32, 1.55, 'slate', ang);
    }

    // Five upper storeys of floor-to-ceiling multi-pane glazing
    for (let fl = 0; fl < 5; fl++) {
      const y0 = 5.12 + fl * 3.50;
      const winH = 2.78;
      for (let k = 0; k < nBays; k++) {
        const u = margin + (k + 0.5) * bayW;
        const [gx, gz] = pt(u, 0.0);
        box(gx, y0, gz, bayW - 0.42, winH, 0.20, 'glass', ang);
        // Vertical center mullion + transom clear of glass (+0.18..+0.26)
        const [mx, mz] = pt(u, 0.21);
        box(mx, y0, mz, 0.09, winH, 0.08, 'frame', ang);
      }
      // Horizontal exposed dark steel I-beam floor spandrel (front at +0.32, 10 cm behind H-columns)
      const [sx, sz] = pt(len / 2, 0.22);
      box(sx, y0 - 0.46, sz, len - 0.20, 0.40, 0.20, 'slate', ang);
    }

    // Projecting dark steel roof cornice beam (y = 22.34..22.76, front at +0.48)
    const [rx, rz] = pt(len / 2, 0.28);
    box(rx, 22.34, rz, len - 0.15, 0.42, 0.42, 'slate', ang);

    // Bold vertical exposed dark steel H-columns (front at +0.44, 12 cm proud of horizontal beams -> 0 zfight!)
    for (let k = 0; k <= nBays; k++) {
      const u = margin + k * bayW;
      const [cx, cz] = pt(u, 0.28);
      box(cx, 0.0, cz, 0.30, 22.30, 0.32, 'slate', ang);
    }

    // Exterior diagonal steel fire-escape staircases on street bays
    if (stairEdges.has(i)) {
      const stairU = i === 19 || i === 21 ? margin + bayW * 0.5 : len / 2;
      const stairW = Math.min(3.4, bayW - 0.5);
      for (let fl = 0; fl < 4; fl++) {
        const yLand = 4.66 + fl * 3.50;
        // Landing deck projecting +0.48..+1.14 proud
        const [lx, lz] = pt(stairU, 0.80);
        box(lx, yLand, lz, stairW, 0.18, 0.66, 'slate', ang);
        // Outer handrail bar
        const [hx, hz] = pt(stairU, 1.09);
        box(hx, yLand + 0.96, hz, stairW, 0.09, 0.08, 'slate', ang);
        // Diagonal stair flight connecting this landing to the next floor
        const dir = fl % 2 === 0 ? 1 : -1;
        const steps = 4;
        for (let s = 0; s < steps; s++) {
          const frac = (s + 0.5) / steps;
          const uStep = stairU + dir * (frac - 0.5) * (stairW - 0.6);
          const yStep = yLand + 0.30 + frac * 3.10;
          const [sx, sz] = pt(uStep, 0.82);
          box(sx, yStep, sz, 0.72, 0.14, 0.48, 'slate', ang);
        }
      }
    }
  }
}
