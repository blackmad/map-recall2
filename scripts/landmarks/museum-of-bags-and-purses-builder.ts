import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './museum-of-bags-and-purses-footprints.json';
import {upwardRoofPlane} from './house-geometry';
import {makeFrontKit, type Sec} from './street-front-kit';
import {slab as slabK} from './nearbar-kit';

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

  // Main Herengracht 571-573 canal front (S 163 deg): (-6.779, 12.606) -> (18.963, 4.77), len = 26.91 m
  const A: [number, number] = [-6.779, 12.606];
  const Q: [number, number] = [18.963, 4.77];
  const dx = Q[0] - A[0], dz = Q[1] - A[1], len = Math.hypot(dx, dz); // 26.91 m
  const ux = dx / len, uz = dz / len;
  const nx = -uz, nz = ux; // outward S 163 deg
  const ang = Math.atan2(nx, nz);
  const pt = (u: number, out = 0): [number, number] => [A[0] + ux * u + nx * out, A[1] + uz * u + nz * out];

  // ---- 1. Massing from the BAG ring, split by what stands where (footprints.json roofs, 3DBAG CC BY 4.0) ----
  // main house: the full 26.9 x 18.5 m double mansion (ring 0, 1, 10, 11, 18, 19..), walls to the cornice at 12.95 m;
  // rear wing (ring 1..10): the flat-roofed garden wing behind 571 (3DBAG roof at 6.1 m);
  // west appendix (ring 11..18): no 3DBAG roof, so a low garden room (inferred, 3.0 m).
  // Previously the whole ring was extruded to 12.95 m, which stood the appendices up as a carved-out block.
  // The east (73 deg) and west (253 deg) side walls are party walls with Herengracht 575 and 569 (see -spec.json).
  const R = (i: number) => ring[i];
  const main: [number, number][] = [R(0), R(1), R(10), R(11), R(18), ...ring.slice(19)];
  const wing: [number, number][] = ring.slice(1, 11);
  const appendix: [number, number][] = ring.slice(11, 19);
  const WING_TOP = 6.15, ANNEX_TOP = 3.0, PLINTH = 3.15, EAVE = 12.95;
  const K = makeFrontKit(b, 0);
  const inside = (P: [number, number][], x: number, z: number) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [xi, zi] = P[i], [xj, zj] = P[j];
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
    }
    return c;
  };
  /** One wall face from p to q of polygon P, oriented so the kit's chord normal (-tz, tx) faces out of P. */
  const face = (P: [number, number][], p: [number, number], q: [number, number], y0: number, y1: number, c: Colour) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, tx = (q[0] - p[0]) / l, tz = (q[1] - p[1]) / l;
    const [a, e] = inside(P, mx - tz * 0.05, mz + tx * 0.05) ? [q, p] : [p, q];
    const S = K.sec({a, b: e}, 0, l, y0, y1, c);
    /** chord coordinate of a plan point */
    const at = (w: [number, number]) => ((w[0] - a[0]) * (e[0] - a[0]) + (w[1] - a[1]) * (e[1] - a[1])) / l;
    return {S, at, len: l};
  };
  const win = (S: Sec, s: number, y: number, w: number, h: number, cols = 2, rows = 3) => {
    K.opening(S, s, y, w, h, {depth: 0.16, cols, rows, frame: 'white', sash: 'white', barW: 0.05});
    slabK(b, K.faceFrame(S), s, y - 0.12, w + 0.16, 0.12, 0.07, 'white');
  };
  /** Stone souterrain and brick above for every edge of P but `skip` (edge i runs P[i] -> P[i + 1]). */
  const shell = (P: [number, number][], top: number, skip: number) => {
    const out: {i: number; lo: ReturnType<typeof face>; hi: ReturnType<typeof face> | null}[] = [];
    for (let i = 0; i < P.length; i++) {
      if (i === skip) continue;
      const p = P[i], q = P[(i + 1) % P.length];
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.03) continue;
      const lo = face(P, p, q, 0, Math.min(PLINTH, top), 'stone');
      const hi = top > PLINTH ? face(P, p, q, PLINTH, top, 'brick') : null;
      out.push({i, lo, hi});
    }
    return out;
  };
  // main house: canal front (dressed below) and party walls plain; the garden front per bay. Edge 1 (R1 -> R10) stands
  // over the wing roof and edge 3 (R11 -> R18) over the garden room, so those two start at the annexes' roofs.
  const mainEdges = shell(main, EAVE, 1).filter(e => e.i !== 3);
  const r110 = face(main, R(1), R(10), WING_TOP, EAVE, 'brick');
  face(main, R(11), R(18), ANNEX_TOP, EAVE, 'brick');
  const bayU = (k: number) => (k + 0.5) * (len / 10);
  const rearAt = (u: number) => pt(u, -18.47);
  // garden-front bays on the canal front's ten axes (inferred: no panorama reaches the gardens)
  for (const {i, lo, hi} of mainEdges) {
    if ((i !== 0 && i !== 2) || !hi) continue;              // 0: R0 -> R1 (bay 10), 2: R10 -> R11 (bays 2-4)
    for (let k = 0; k < 10; k++) {
      const s = lo.at(rearAt(bayU(k)));
      if (s < 0.9 || s > lo.len - 0.9) continue;
      win(lo.S, s, 0.6, 1.4, 1.9, 2, 2);
      win(hi.S, s, 3.55, 1.5, 3.7, 2, 4);
      win(hi.S, s, 8.6, 1.5, 2.8, 2, 3);
    }
  }
  for (let k = 0; k < 10; k++) {                             // upper storey over the wing roof
    const s = r110.at(rearAt(bayU(k)));
    if (s < 0.9 || s > r110.len - 0.9) continue;
    win(r110.S, s, 8.6, 1.5, 2.8, 2, 3);
  }
  // rear wing: souterrain and one storey; a garden door in the middle of its garden front (w02-343, inferred)
  for (const {i, lo, hi} of shell(wing, WING_TOP, wing.length - 1)) {
    if (!hi || lo.len < 3) continue;
    const n = Math.max(1, Math.floor(lo.len / 2.8)), pitch = lo.len / n;
    for (let k = 0; k < n; k++) {
      const s = pitch * (k + 0.5);
      if (i === 1 && k === Math.floor(n / 2)) K.opening(lo.S, s, 0.05, 1.3, 2.6, {depth: 0.18, cols: 2, rows: 1, frame: 'white', back: 'frame'});
      else win(lo.S, s, 0.7, 1.3, 1.8, 2, 2);
      win(hi.S, s, 3.6, 1.4, 2.1, 2, 3);
    }
    K.coping(hi.S, WING_TOP + 0.02, 0.16, 0.06, 'stone');
  }
  // west garden room (inferred): stone base, windows on its long west side
  for (const {lo} of shell(appendix, ANNEX_TOP, appendix.length - 1)) {
    if (lo.len > 3) {
      const n = Math.floor(lo.len / 2.6), pitch = lo.len / n;
      for (let k = 0; k < n; k++) win(lo.S, pitch * (k + 0.5), 0.8, 1.2, 1.7, 2, 2);
    }
    K.coping(lo.S, ANNEX_TOP + 0.02, 0.14, 0.05, 'stone');
  }
  K.flush();
  add(upwardRoofPlane(makeShape(wing), WING_TOP), 'slate');
  add(upwardRoofPlane(makeShape(appendix), ANNEX_TOP), 'slate');

  // ---- 2. Watertight Hipped Slate Roof over the front double-mansion block (y = 12.95..16.25 m) ----
  {
    // the full 18.5 m depth of the main house (3DBAG ridge 16.3 m), so the cornice-height wall tops are all covered
    const roofLen = len + 0.13;
    const roofDepth = 18.72;
    const prof = new T.Shape([
      new T.Vector2(-roofDepth / 2, 0),
      new T.Vector2(roofDepth / 2, 0),
      new T.Vector2(roofDepth / 2 - 3.6, 3.30),
      new T.Vector2(-roofDepth / 2 + 3.6, 3.30),
    ]);
    const g = new T.ExtrudeGeometry(prof, {depth: roofLen, bevelEnabled: false});
    g.translate(0, 0, -roofLen / 2);
    g.rotateY(ang + Math.PI / 2);
    const [rx, rz] = pt(len / 2 + 0.015, -roofDepth / 2 + 0.12);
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
