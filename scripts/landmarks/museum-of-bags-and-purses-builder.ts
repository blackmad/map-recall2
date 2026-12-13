import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './museum-of-bags-and-purses-footprints.json';
import {openTopPrism, upwardRoofPlane} from './house-geometry';

type Colour = Parameters<BuildingTools['add']>[1];

/**
 * Museum of Bags and Purses / Tassenmuseum Hendrikje (Herengracht 571-573, 1665 double canal mansion).
 * Native east/south metres from BAG pand 0363100012178853 (museum-of-bags-and-purses-footprints.json).
 */
export function buildMuseumOfBagsAndPurses(_w: number, _d: number, b: BuildingTools) {
  const {add, box} = b;
  const ring = source.rings[0] as [number, number][];

  function makeShape(pts: [number, number][]) {
    return new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
  }

  // ---- 1. Exact BAG Footprint Shell (0..3.15 m rusticated sandstone souterrain, 3.15..12.95 m dark brown brick) ----
  const fullShape = makeShape(ring);
  add(openTopPrism(fullShape, 0, 3.15), 'stone');
  add(openTopPrism(fullShape, 3.15, 12.95), 'brick');
  add(upwardRoofPlane(fullShape, 12.95), 'slate');

  // Main Herengracht 571-573 canal front (S 163 deg): (-6.779, 12.606) -> (18.963, 4.77), len = 26.91 m
  const A: [number, number] = [-6.779, 12.606];
  const Q: [number, number] = [18.963, 4.77];
  const dx = Q[0] - A[0], dz = Q[1] - A[1], len = Math.hypot(dx, dz); // 26.91 m
  const ux = dx / len, uz = dz / len;
  const nx = -uz, nz = ux; // outward S 163 deg
  const ang = Math.atan2(nx, nz);
  const pt = (u: number, out = 0): [number, number] => [A[0] + ux * u + nx * out, A[1] + uz * u + nz * out];

  // ---- 2. Watertight Hipped Slate Roof over the front double-mansion block (y = 12.95..16.25 m) ----
  {
    const roofLen = len - 0.50;
    const roofDepth = 15.2;
    const prof = new T.Shape([
      new T.Vector2(-roofDepth / 2, 0),
      new T.Vector2(roofDepth / 2, 0),
      new T.Vector2(roofDepth / 2 - 3.6, 3.30),
      new T.Vector2(-roofDepth / 2 + 3.6, 3.30),
    ]);
    const g = new T.ExtrudeGeometry(prof, {depth: roofLen, bevelEnabled: false});
    g.translate(0, 0, -roofLen / 2);
    g.rotateY(ang + Math.PI / 2);
    const [rx, rz] = pt(len / 2, -roofDepth / 2 - 0.15);
    g.translate(rx, 12.95, rz);
    add(g, 'slate');
  }

  // ---- 3. Flush Front Wall Backing (bridges tiny 8 cm BAG survey jogs), Sandstone Plinth & 573 Central Risalit ----
  {
    const [fx, fz] = pt(len / 2, 0.06);
    box(fx, 0.0, fz, len - 0.20, 3.15, 0.24, 'stone', ang);
    box(fx, 3.15, fz, len - 0.20, 9.30, 0.24, 'brick', ang);
    // Stringcourse capping the souterrain plinth (y = 3.00..3.22)
    const [cx, cz] = pt(len / 2, 0.20);
    box(cx, 3.00, cz, len - 0.10, 0.22, 0.16, 'stone', ang);
  }
  // Signature rusticated sandstone central risalit on Herengracht 573 (bay 8, u = 20.18 m, y = 3.22..12.05 m)
  const risU = len * 0.75; // 20.18 m (center of right half = bay 8 of 10)
  {
    const [rx, rz] = pt(risU, 0.16);
    box(rx, 3.24, rz, 3.10, 8.80, 0.16, 'stone', ang);
    // Horizontal rustication joints across the sandstone risalit (subtle projecting ashlar bands)
    for (let ry = 3.60; ry <= 11.80; ry += 0.55) {
      const [bx, bz] = pt(risU, 0.25);
      box(bx, ry, bz, 3.14, 0.08, 0.04, 'white', ang);
    }
    // Curved segmental hood pediment over the piano-nobile window of Herengracht 573 (y = 7.75..8.35 m)
    const [hx, hz] = pt(risU, 0.34);
    box(hx, 7.72, hz, 2.55, 0.22, 0.32, 'stone', ang);
    const hoodShape = new T.Shape();
    hoodShape.absarc(0, 0, 1.22, 0, Math.PI, false);
    hoodShape.closePath();
    const hg = new T.ExtrudeGeometry(hoodShape, {depth: 0.30, bevelEnabled: false, curveSegments: 12});
    hg.scale(1.0, 0.38, 1.0);
    hg.translate(0, 0, -0.15);
    hg.rotateY(ang);
    const [ahx, ahz] = pt(risU, 0.34);
    hg.translate(ahx, 7.94, ahz);
    add(hg, 'stone');
  }

  // ---- 4. Ten Symmetrical Window Axes across Piano Nobile (y=3.55..7.45) & Upper Storey (y=8.55..11.45) ----
  // Helper: zero-z-fight cream-framed cross-mullion window (glass embedded -0.22..+0.14, frame +0.23, mullions +0.23)
  function mansionWindow(u: number, y0: number, w: number, h: number, outBase = 0.0) {
    const fw = 0.13;
    const [gx, gz] = pt(u, outBase - 0.04);
    box(gx, y0 + fw * 0.5, gz, w - fw, h - fw, 0.36, 'glass', ang);
    // Outer cream frame bars (flush with +0.23 proud, separated 9 cm from glass front +0.14)
    const fo = outBase + 0.18;
    const [tx, tz] = pt(u, fo);
    box(tx, y0 + h - fw, tz, w + 0.16, fw + 0.06, 0.14, 'white', ang); // lintel
    box(tx, y0 - 0.04, tz, w + 0.12, fw + 0.02, 0.16, 'white', ang); // sill
    const [lx, lz] = pt(u - w / 2 + fw / 2, fo);
    const [rx, rz] = pt(u + w / 2 - fw / 2, fo);
    box(lx, y0 + fw, lz, fw, h - fw * 2, 0.12, 'white', ang);
    box(rx, y0 + fw, rz, fw, h - fw * 2, 0.12, 'white', ang);
    // Dark green cross-mullion sash (transom at 68% height + lower vertical mullion)
    const mo = outBase + 0.21;
    const [mx, mz] = pt(u, mo);
    box(mx, y0 + h * 0.66, mz, w - fw * 2, 0.09, 0.05, 'frame', ang);
    box(mx, y0 + fw, mz, 0.08, h * 0.66 - fw, 0.05, 'frame', ang);
  }

  // 10 evenly spaced axes: u = 1.345 + i * 2.691 (exact 10-bay symmetry across 26.91 m!)
  const bayPitch = len / 10; // 2.691 m
  for (let i = 0; i < 10; i++) {
    const u = (i + 0.5) * bayPitch;
    const isRisalit = i === 7; // bay 8 (3rd bay of Herengracht 573)
    const wallOut = 0.14; // flush with the front backing plate (+0.18 front)
    const ob = isRisalit ? wallOut + 0.10 : wallOut;
    // Piano nobile (tall reception floor)
    mansionWindow(u, 3.55, 1.56, 3.85, ob);
    // Upper storey (shorter bedroom floor)
    mansionWindow(u, 8.60, 1.56, 2.85, ob);

    // Souterrain ground-floor openings (y = 0.20..2.65 m)
    const isDoor = i === 2 || i === 5 || i === 7 || i === 9;
    const [sx, sz] = pt(u, wallOut + 0.02);
    if (isDoor) {
      box(sx, 0.05, sz, 1.48, 2.60, 0.28, 'frame', ang); // dark green panelled door
      const [dx2, dz2] = pt(u, wallOut + 0.18);
      box(dx2, 2.55, dz2, 1.72, 0.22, 0.16, 'white', ang);
      box(pt(u - 0.78, wallOut + 0.18)[0], 0.05, pt(u - 0.78, wallOut + 0.18)[1], 0.16, 2.50, 0.14, 'white', ang);
      box(pt(u + 0.78, wallOut + 0.18)[0], 0.05, pt(u + 0.78, wallOut + 0.18)[1], 0.16, 2.50, 0.14, 'white', ang);
    } else {
      box(sx, 0.55, sz, 1.48, 1.95, 0.28, 'glass', ang);
      const [gx2, gz2] = pt(u, wallOut + 0.21);
      box(gx2, 2.42, gz2, 1.66, 0.14, 0.12, 'white', ang);
      box(gx2, 0.45, gz2, 1.66, 0.12, 0.14, 'white', ang);
      // Wrought-iron security bars (bronze material)
      box(gx2, 1.45, gz2, 1.40, 0.05, 0.05, 'bronze', ang);
    }
  }

  // Two wrought-iron street lanterns flanking Herengracht 573 risalit (u = risU ± 1.65 m, y = 5.4 m)
  for (const s of [-1, 1]) {
    const [lx, lz] = pt(risU + s * 1.68, 0.45);
    box(lx, 5.20, lz, 0.34, 0.58, 0.34, 'bronze', ang);
    const [bx, bz] = pt(risU + s * 1.68, 0.20);
    box(bx, 5.10, bz, 0.08, 0.10, 0.45, 'bronze', ang);
  }

  // ---- 5. Crowning Classical Cornice, 571 Triangular Pediment, 573 Curved Pediment + Finial, & Dormers ----
  // Full-width stepped cream classical cornice & frieze (y = 12.10..12.90 m, 5 cm below roof plane 12.95!)
  {
    const [cx, cz] = pt(len / 2, 0.26);
    box(cx, 12.10, cz, len + 0.10, 0.45, 0.56, 'stone', ang);
    const [cx2, cz2] = pt(len / 2, 0.38);
    box(cx2, 12.56, cz2, len + 0.24, 0.32, 0.74, 'stone', ang);
  }
  // Herengracht 571 grand triangular classical pediment (spanning bays 2-4, u = 2.6..10.8 m, y = 12.96..14.85 m)
  {
    const pedW = 8.20;
    const pedShape = new T.Shape([
      new T.Vector2(-pedW / 2, 0),
      new T.Vector2(pedW / 2, 0),
      new T.Vector2(0, 1.90),
    ]);
    const pg = new T.ExtrudeGeometry(pedShape, {depth: 0.52, bevelEnabled: false});
    pg.translate(0, 0, -0.26);
    pg.rotateY(ang);
    const [px, pz] = pt(len * 0.25, 0.18);
    pg.translate(px, 12.96, pz);
    add(pg, 'stone');
  }
  // Herengracht 573 curved segmental roof pediment + carved central scroll/shell finial (u = risU, y = 12.96..14.75 m)
  {
    const pedShape = new T.Shape();
    pedShape.absarc(0, 0, 2.05, 0, Math.PI, false);
    pedShape.closePath();
    const pg = new T.ExtrudeGeometry(pedShape, {depth: 0.56, bevelEnabled: false, curveSegments: 14});
    pg.scale(1.0, 0.55, 1.0);
    pg.translate(0, 0, -0.28);
    pg.rotateY(ang);
    const [px, pz] = pt(risU, 0.26);
    pg.translate(px, 12.96, pz);
    add(pg, 'stone');
    // Carved central crest/shell finial rising above the segmental pediment
    const [fx, fz] = pt(risU, 0.32);
    box(fx, 14.08, fz, 0.48, 0.92, 0.32, 'stone', ang);
  }
  // Three curved roof dormers (u = 11.9, 15.8, 24.4 m, sitting on the slate roof slope y = 13.0..14.35 m)
  for (const du of [11.9, 15.8, 24.4]) {
    const [dx2, dz2] = pt(du, -0.65);
    box(dx2, 13.02, dz2, 1.35, 1.15, 1.40, 'stone', ang);
    const [dgx, dgz] = pt(du, 0.04);
    box(dgx, 13.18, dgz, 0.90, 0.80, 0.18, 'glass', ang);
  }
}
