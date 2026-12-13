import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './moermanskkade-241-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

/**
 * Moermanskkade 241 (BARTS HQ — Iconic Timber-Diagrid Waterfront Office, Houthavens).
 * Native east/south metres from BAG pand 0363100012240446 (moermanskkade-241-footprints.json).
 */
export function buildMoermanskkade241(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.facadeRing as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Main 3-Storey Pale Architectural Concrete Volume on Exact 9-Vertex BAG Ring (0..15.20 m) ----
  const baseShape = makeShape(ring);
  add(openTopPrism(baseShape, 0, 15.20), 'stone');
  add(upwardRoofPlane(baseShape, 15.20), 'concrete');

  // Helper to place a true smooth rotated 3D weathered-oak timber beam along an edge (zero stair-stepping, zero z-fight!)
  function addTimberStrut(
    pt: (u: number, out?: number) => [number, number],
    u0: number,
    y0: number,
    u1: number,
    y1: number,
    out: number,
    _ang: number,
  ) {
    const [x0, z0] = pt(u0, out);
    const [x1, z1] = pt(u1, out);
    const p0 = new T.Vector3(x0, y0, z0);
    const p1 = new T.Vector3(x1, y1, z1);
    const dir = new T.Vector3().subVectors(p1, p0);
    const beamLen = dir.length();
    dir.normalize();
    // Outward normal of the wall edge (difference between out+1 and out)
    const [nx0, nz0] = pt(u0, out + 1);
    const normal = new T.Vector3(nx0 - x0, 0, nz0 - z0).normalize();
    const side = new T.Vector3().crossVectors(dir, normal).normalize();
    const geom = new T.BoxGeometry(0.46, beamLen, 0.16);
    const m = new T.Matrix4().makeBasis(side, dir, normal);
    geom.applyMatrix4(m);
    geom.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    add(geom, 'ochre');
  }

  // ---- 2. Facades: Iconic Timber-Diagrid East Waterfront, Colonnaded West Front & Long Ribbon Sides ----
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const c = ring[(i + 1) % ring.length];
    const dx = c[0] - a[0], dz = c[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 6.0) continue;

    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);
    const pt = (u: number, out = 0): [number, number] => [a[0] + ux * u + nx * out, a[1] + uz * u + nz * out];

    // East waterfront fronts (e4: 11.76 m, e8: 18.53 m -> w05-73 & w04-71): crisp white frame + timber diagrid!
    if (i === 4 || i === 8) {
      const margin = 1.0;
      const span = len - 2 * margin;
      // Full-height double-storey glazing behind the diagonal timber exoskeleton
      const [gx, gz] = pt(len / 2, 0.0);
      box(gx, 0.25, gz, span, 13.45, 0.20, 'glass', ang);
      // Crisp projecting white architectural concrete outer portal frame (top beam & flanking piers)
      const [tx, tz] = pt(len / 2, 0.34);
      box(tx, 13.90, tz, len - 0.10, 1.25, 0.68, 'stone', ang);
      for (const uSide of [0.48, len - 0.48]) {
        const [px, pz] = pt(uSide, 0.34);
        box(px, 0.0, pz, 0.90, 13.85, 0.68, 'stone', ang);
      }
      // Subtle mezzanine floor slab behind timber diagrid
      const [mx, mz] = pt(len / 2, 0.20);
      box(mx, 9.20, mz, span, 0.36, 0.16, 'concrete', ang);

      // Iconic criss-crossing diagonal weathered-oak timber exoskeleton!
      // Forward-leaning (/) struts at +0.34, backward-leaning (\) struts at +0.52 -> 18 cm clear, 0 z-fight!
      const nDiag = i === 8 ? 3 : 2;
      const stepU = span / nDiag;
      for (let d = 0; d < nDiag; d++) {
        const uL = margin + d * stepU + 0.3;
        const uR = margin + (d + 1) * stepU - 0.3;
        addTimberStrut(pt, uL, 0.50, uR, 13.50, 0.34, ang);
        addTimberStrut(pt, uR, 0.50, uL, 13.50, 0.52, ang);
      }

      // Warm timber-framed entrance portal on e4 (w05-73 BARTS entry; glass front +0.52 -> 10 cm clear of frame +0.42!)
      if (i === 4) {
        const [ex, ez] = pt(len * 0.42, 0.28);
        box(ex, 0.05, ez, 2.90, 3.60, 0.28, 'ochre', ang);
        const [egx, egz] = pt(len * 0.42, 0.47);
        box(egx, 0.10, egz, 2.20, 3.15, 0.10, 'glass', ang);
      }
      continue;
    }

    // West street front (e2: 34.47 m -> w03-251) & long N/S office walls (e1, e3: 77.5 m)
    const margin = 1.2;
    const span = len - 2 * margin;
    const isWest = i === 2;

    // Ground floor: recessed colonnade & piers on west front, glazing bays on long sides
    const gBays = isWest ? 5 : 12;
    const gBayW = span / gBays;
    for (let k = 0; k < gBays; k++) {
      const u = margin + (k + 0.5) * gBayW;
      const [gx, gz] = pt(u, 0.0);
      box(gx, 0.15, gz, gBayW - 0.70, 4.25, 0.20, 'glass', ang);
    }
    for (let k = 0; k <= gBays; k++) {
      const u = margin + k * gBayW;
      const [px, pz] = pt(u, 0.30);
      box(px, 0.0, pz, 0.58, 4.65, 0.40, 'stone', ang);
    }

    // Two upper pale-concrete horizontal ribbon office storeys (e2 has 7 symmetrical bays matching elevations.json)
    const bays = isWest ? 7 : 15;
    const bayW = span / bays;
    for (let fl = 0; fl < 2; fl++) {
      const y0 = 5.55 + fl * 4.60;
      const winH = 3.15;
      for (let k = 0; k < bays; k++) {
        const u = margin + (k + 0.5) * bayW;
        const [gx, gz] = pt(u, 0.0);
        box(gx, y0, gz, bayW - 0.46, winH, 0.20, 'glass', ang);
      }
      // Slim dark vertical mullions (+0.22, clear of glass +0.10)
      for (let m = 0; m <= bays; m++) {
        const u = margin + m * bayW;
        const [mx, mz] = pt(u, 0.22);
        box(mx, y0, mz, 0.10, winH, 0.10, 'frame', ang);
      }
      // Crisp projecting pale-concrete floor-slab ledge (+0.42 proud)
      const [lx, lz] = pt(len / 2, 0.24);
      box(lx, y0 - 0.72, lz, len - 0.15, 0.56, 0.46, 'stone', ang);
    }
    // Main roof fascia ledge (y = 14.35..15.10)
    const [rx, rz] = pt(len / 2, 0.26);
    box(rx, 14.35, rz, len - 0.10, 0.72, 0.52, 'stone', ang);
  }

  // ---- 3. Set-Back Glazed Penthouse (15.20..21.40 m) & Soaring Cantilevered White Roof Wing (21.40..22.25 m) ----
  {
    const a = ring[1], c = ring[2]; // e1 (77.53 m, 341.4 deg)
    const dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    const nx = -uz, nz = ux;
    const ang = Math.atan2(nx, nz);

    // Center of main rectangular footprint
    const cx = -18.2, cz = 0.6;
    const pw = 62.0, pd = 22.0;
    box(cx, 15.20, cz, pw, 6.20, pd, 'concrete', ang);
    // Wraparound penthouse glazing on all 4 sides
    const off = (u: number, v: number): [number, number] => [cx + ux * u + nx * v, cz + uz * u + nz * v];
    for (const s of [-1, 1]) {
      const [gx, gz] = off(0, s * (pd / 2));
      box(gx, 16.00, gz, pw - 2.4, 4.40, 0.20, 'glass', ang);
      const [gx2, gz2] = off(s * (pw / 2), 0);
      box(gx2, 16.00, gz2, pd - 2.4, 4.40, 0.20, 'glass', ang + Math.PI / 2);
    }
    // Iconic thin cantilevered white roof wing overhanging the penthouse terrace on all 4 sides
    box(cx, 21.40, cz, pw + 6.4, 0.85, pd + 6.2, 'stone', ang);
    // Low rooftop mechanical core
    box(cx, 22.25, cz, 14.0, 1.85, 8.5, 'slate', ang);
  }
}
