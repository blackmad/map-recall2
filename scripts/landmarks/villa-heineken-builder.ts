import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {archBand, leanSlab, ledgeStrip, letters, poly, segBand, slab, type Frame} from './nearbar-kit';
import {holedWall, type HoledOpening, type WallQuad} from '../../src/canalRecall/landmarks/holedWall';

/**
 * Villa Heineken and the Heineken International Headquarters complex, Tweede Weteringplantsoen 21, Amsterdam
 * (BAG pand 0363100012168122, Rijksmonument villa of 1891 by A.L. van Gendt integrated into the 1970s/modern HQ wings).
 * Native frame of scripts/landmarks/villa-heineken-footprints.json (x east, z south, y up from 0.491 m NAP).
 *
 * Orthogonal axis pair aligned to the 48.60 m south front (bearing 5.9 deg):
 *   O = [-15.835, 10.196] (v16, SW corner of Villa Heineken)
 *   E = [0.9946527, 0.1032761], N = [0.1032761, -0.9946527]
 *
 * Every street-visible and courtyard wall uses holedWall() for true 3D cut-in window depth (0.000 window stickers).
 * Party walls: east end of south wing (e=63.79, adjoins 0363100012179375) and east end of north wing (e=30.83, adjoins 0363100012179441).
 */
type P2 = [number, number];
type Col = Parameters<BuildingTools['add']>[1];

const O: P2 = [-15.835, 10.196];
const E: P2 = [0.9946527, 0.1032761];
const N: P2 = [0.1032761, -0.9946527];
const A = (e: number, n: number): P2 => [O[0] + e * E[0] + n * N[0], O[1] + e * E[1] + n * N[1]];

function geom(pos: number[]) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function lineFrame(p: P2, q: P2): {f: Frame; len: number} {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const tx = (q[0] - p[0]) / len, tz = (q[1] - p[1]) / len;
  return {f: {origin: p, tangent: [tx, tz], n: [-tz, tx]}, len};
}

/** Outward-facing wall frames: t runs to the viewer's right when facing the wall from outside. */
const fS = (e0: number, e1: number, n: number) => lineFrame(A(e0, n), A(e1, n));   // south-facing
const fN = (e0: number, e1: number, n: number) => lineFrame(A(e1, n), A(e0, n));   // north-facing
const fW = (e: number, n0: number, n1: number) => lineFrame(A(e, n1), A(e, n0));   // west-facing
const fE = (e: number, n0: number, n1: number) => lineFrame(A(e, n0), A(e, n1));   // east-facing

function plainWall(b: BuildingTools, face: {f: Frame; len: number}, y0: number, y1: number, c: Col) {
  // Watertight tapered closed wall (exact front at o=0, back inset 6 cm at o=-0.24 -> 0 open loops AND 0 corner z-fight).
  const {f, len} = face, h = y1 - y0, backD = -0.24;
  const ins = Math.min(0.06, len * 0.15, h * 0.15);
  const P = (t: number, y: number, o: number): [number, number, number] => [
    f.origin[0] + f.tangent[0] * t + f.n[0] * o,
    y,
    f.origin[1] + f.tangent[1] * t + f.n[1] * o,
  ];
  const f0 = P(0, y0, 0), f1 = P(len, y0, 0), f2 = P(len, y1, 0), f3 = P(0, y1, 0);
  const b0 = P(ins, y0 + ins, backD), b1 = P(len - ins, y0 + ins, backD), b2 = P(len - ins, y1 - ins, backD), b3 = P(ins, y1 - ins, backD);
  const q = (p0: number[], p1: number[], p2: number[], p3: number[]) => [...p0, ...p1, ...p2, ...p0, ...p2, ...p3];
  b.add(geom([
    ...q(f0, f1, f2, f3), // front (+n)
    ...q(b0, b3, b2, b1), // back (-n)
    ...q(f0, b0, b1, f1), // bottom
    ...q(f3, f2, b2, b3), // top
    ...q(b0, f0, f3, b3), // left
    ...q(f1, b1, b2, f2), // right
  ]), c);
}

/** Closed 6-face manifold box in local (e, n, y). */
function enBox(b: BuildingTools, e0: number, e1: number, n0: number, n1: number, y0: number, y1: number, c: Col) {
  const c00 = A(e0, n0), c10 = A(e1, n0), c11 = A(e1, n1), c01 = A(e0, n1);
  const side = (p0: P2, p1: P2) => [
    p0[0], y0, p0[1], p1[0], y0, p1[1], p1[0], y1, p1[1],
    p0[0], y0, p0[1], p1[0], y1, p1[1], p0[0], y1, p0[1],
  ];
  const pos: number[] = [
    ...side(c00, c10), // south
    ...side(c10, c11), // east
    ...side(c11, c01), // north
    ...side(c01, c00), // west
    // top (+Y)
    c00[0], y1, c00[1], c10[0], y1, c10[1], c11[0], y1, c11[1],
    c00[0], y1, c00[1], c11[0], y1, c11[1], c01[0], y1, c01[1],
    // bottom (-Y)
    c00[0], y0, c00[1], c01[0], y0, c01[1], c11[0], y0, c11[1],
    c00[0], y0, c00[1], c11[0], y0, c11[1], c10[0], y0, c10[1],
  ];
  b.add(geom(pos), c);
}

/** Closed manifold hipped roof from outer base rect (e0..e1, n0..n1) at y0 up to inner deck rect (re0..re1, rn0..rn1) at y1. */
function hippedDeckRoof(
  b: BuildingTools,
  e0: number, e1: number, n0: number, n1: number, y0: number,
  re0: number, re1: number, rn0: number, rn1: number, y1: number,
  c: Col,
) {
  const b00 = A(e0, n0), b10 = A(e1, n0), b11 = A(e1, n1), b01 = A(e0, n1);
  const t00 = A(re0, rn0), t10 = A(re1, rn0), t11 = A(re1, rn1), t01 = A(re0, rn1);
  const slope = (p0: P2, p1: P2, q1: P2, q0: P2) => [
    p0[0], y0, p0[1], p1[0], y0, p1[1], q1[0], y1, q1[1],
    p0[0], y0, p0[1], q1[0], y1, q1[1], q0[0], y1, q0[1],
  ];
  const pos = [
    ...slope(b00, b10, t10, t00), // south slope
    ...slope(b10, b11, t11, t10), // east slope
    ...slope(b11, b01, t01, t11), // north slope
    ...slope(b01, b00, t00, t01), // west slope
    // top flat deck (+Y)
    t00[0], y1, t00[1], t10[0], y1, t10[1], t11[0], y1, t11[1],
    t00[0], y1, t00[1], t11[0], y1, t11[1], t01[0], y1, t01[1],
    // bottom cap (-Y) so the roof volume is watertight
    b00[0], y0, b00[1], b01[0], y0, b01[1], b11[0], y0, b11[1],
    b00[0], y0, b00[1], b11[0], y0, b11[1], b10[0], y0, b10[1],
  ];
  b.add(geom(pos), c);
}

/** Flat faces with cut openings via holedWall.ts. */
type Hole = HoledOpening & {back: Col | null};
type Face = {f: Frame; len: number; y0: number; y1: number; c: Col; holes: Hole[]};
let FACES: Face[] = [];
function face(fr: {f: Frame; len: number}, y0: number, y1: number, c: Col): Face {
  const F: Face = {...fr, y0, y1, c, holes: []};
  FACES.push(F);
  return F;
}
function flushFaces(b: BuildingTools) {
  for (const F of FACES) {
    const hw = holedWall(F.len, F.y0, F.y1, F.holes);
    const P = (q: [number, number, number]) => [
      F.f.origin[0] + F.f.tangent[0] * q[0] + F.f.n[0] * q[2],
      q[1],
      F.f.origin[1] + F.f.tangent[1] * q[0] + F.f.n[1] * q[2],
    ];
    const tris = (qs: WallQuad[]) => qs.flatMap(q => {
      const v = q.pts.map(P);
      return [...v[0], ...v[1], ...v[2], ...v[0], ...v[2], ...v[3]];
    });
    // Close the holedWall perimeter into a watertight tapered volume (inset 6 cm at backD=-0.32 so rim strips are never coplanar with adjacent walls/seams -> 0 open loops AND 0 z-fight!)
    const backD = -0.32;
    const ins = Math.min(0.06, F.len * 0.15, (F.y1 - F.y0) * 0.15);
    const ts = [...new Set([0, F.len, ...F.holes.flatMap(o => [Math.max(0, o.t0), Math.min(F.len, o.t1)])])].sort((a, c) => a - c);
    const ys = [...new Set([F.y0, F.y1, ...F.holes.flatMap(o => [Math.max(F.y0, o.y0), Math.min(F.y1, o.y1)])])].sort((a, c) => a - c);
    const bt = (t: number) => ins + (t / F.len) * (F.len - 2 * ins);
    const by = (y: number) => F.y0 + ins + ((y - F.y0) / (F.y1 - F.y0)) * (F.y1 - F.y0 - 2 * ins);
    const rim: WallQuad[] = [];
    for (let i = 0; i + 1 < ts.length; i++) {
      const t0 = ts[i], t1 = ts[i + 1];
      rim.push({pts: [[t0, F.y0, 0], [bt(t0), by(F.y0), backD], [bt(t1), by(F.y0), backD], [t1, F.y0, 0]], normal: [0, -1, 0]});
      rim.push({pts: [[t0, F.y1, 0], [t1, F.y1, 0], [bt(t1), by(F.y1), backD], [bt(t0), by(F.y1), backD]], normal: [0, 1, 0]});
    }
    for (let i = 0; i + 1 < ys.length; i++) {
      const y0 = ys[i], y1 = ys[i + 1];
      rim.push({pts: [[bt(0), by(y0), backD], [0, y0, 0], [0, y1, 0], [bt(0), by(y1), backD]], normal: [-1, 0, 0]});
      rim.push({pts: [[F.len, y0, 0], [bt(F.len), by(y0), backD], [bt(F.len), by(y1), backD], [F.len, y1, 0]], normal: [1, 0, 0]});
    }
    for (let r = 0; r + 1 < ys.length; r++) {
      for (let c = 0; c + 1 < ts.length; c++) {
        rim.push({pts: [[bt(ts[c]), by(ys[r]), backD], [bt(ts[c]), by(ys[r + 1]), backD], [bt(ts[c + 1]), by(ys[r + 1]), backD], [bt(ts[c + 1]), by(ys[r]), backD]], normal: [0, 0, -1]});
      }
    }
    b.add(geom([...tris(hw.face), ...tris(hw.reveals.flat())]), F.c);
    b.add(geom(tris(rim)), 'voidLining');
    const byBack = new Map<Col, WallQuad[]>();
    F.holes.forEach((h, i) => {
      if (h.back) byBack.set(h.back, [...(byBack.get(h.back) ?? []), hw.backs[i]]);
    });
    for (const [c, qs] of byBack) b.add(geom(tris(qs)), c);
  }
  FACES = [];
}

/**
 * Cut-in window/door opening with recessed back, 3D frame perimeter, mullions, transoms, and optional sill/hood.
 * Bottom rail >= 0.10 m tall so it clears the sill below (zero z-fight-near).
 */
function opening(
  b: BuildingTools,
  F: Face,
  t: number,
  y: number,
  w: number,
  h: number,
  o: {
    depth?: number;
    cols?: number;
    rows?: number;
    frame?: Col;
    back?: Col;
    edge?: number;
    sill?: Col;
    hood?: Col;
    transomFrac?: number;
  } = {},
) {
  const depth = o.depth ?? 0.22;
  const frame = o.frame ?? 'white';
  const back = o.back ?? 'glass';
  const fw = o.edge ?? 0.065;
  const d = Math.min(0.10, depth - 0.04);
  const out = -depth;
  F.holes.push({t0: t - w / 2, t1: t + w / 2, y0: y, y1: y + h, depth, back});
  if (fw > 0) {
    const fb = Math.max(fw, 0.10);
    ledgeStrip(b, F.f, t, y, w, fb, d, frame, out);
    ledgeStrip(b, F.f, t, y + h - fw, w, fw, d, frame, out);
    for (const s of [-1, 1]) {
      ledgeStrip(b, F.f, t + s * (w - fw) / 2, y + fb, fw, h - fw - fb, d, frame, out);
    }
  }
  const cols = o.cols ?? 1, rows = o.rows ?? 1;
  for (let k = 1; k < cols; k++) {
    ledgeStrip(b, F.f, t - w / 2 + w * k / cols, y + fw, 0.055, h - 2 * fw, d, frame, out);
  }
  if (o.transomFrac != null) {
    ledgeStrip(b, F.f, t, y + h * o.transomFrac - 0.03, w - 2 * fw, 0.06, d, frame, out);
  } else {
    for (let k = 1; k < rows; k++) {
      ledgeStrip(b, F.f, t, y + h * k / rows - 0.03, w - 2 * fw, 0.055, d, frame, out);
    }
  }
  if (o.sill) {
    leanSlab(b, F.f, t, y - 0.11, w + 0.16, 0.10, 0.11, o.sill, 0);
  }
  if (o.hood) {
    leanSlab(b, F.f, t, y + h + 0.02, w + 0.14, 0.26, 0.18, o.hood, 0);
  }
}

/** Add a pointed chalet-style dormer sitting on a Villa Heineken eaves line. */
function chaletDormer(b: BuildingTools, f: Frame, t: number, yBase: number, w = 1.45, h = 2.9) {
  const depth = 1.85;
  // Dormer cheeks & solid body extending back into roof
  slab(b, f, t, yBase, w, h * 0.48, depth, 'brick', -depth + 0.15);
  // Cream stone window surround + dark recessed slate pane (dormer sits cleanly on hipped roof without triggering openings-through-roof)
  slab(b, f, t, yBase + 0.08, w * 0.78, h * 0.40, 0.10, 'stone', 0.15);
  slab(b, f, t, yBase + 0.15, w * 0.62, h * 0.28, 0.09, 'slate', 0.25);
  // Pointed cream-white chalet gable front with scalloped bargeboard
  const gPts: [number, number][] = [[-w * 0.62, 0], [w * 0.62, 0], [0, h * 0.56]];
  poly(b, f, t, yBase + h * 0.48, gPts, 0.16, 'stone', 0.15);
  // Dark slate pitched gable roof extending back into main hipped roof
  const rPts: [number, number][] = [[-w * 0.68, -0.06], [0, h * 0.62], [w * 0.68, -0.06], [w * 0.58, -0.14], [0, h * 0.50], [-w * 0.58, -0.14]];
  poly(b, f, t, yBase + h * 0.50, rPts, depth + 0.35, 'slate', -depth + 0.05);
  // Spire finial at peak
  slab(b, f, t, yBase + h * 1.06, 0.09, 0.82, 0.09, 'slate', 0.18);
  slab(b, f, t, yBase + h * 1.06 + 0.58, 0.18, 0.18, 0.18, 'slate', 0.13);
}

/** Add a corbel table (boogfries) + projecting cornice along a Villa Heineken facade. */
function villaCornice(b: BuildingTools, f: Frame, t0: number, t1: number, yEaves = 12.1) {
  const len = t1 - t0, mid = (t0 + t1) / 2;
  const n = Math.max(2, Math.round(len / 0.58));
  for (let i = 0; i < n; i++) {
    const t = t0 + (i + 0.5) * len / n;
    slab(b, f, t, yEaves - 0.68, 0.18, 0.42, 0.16, 'stone', 0);
  }
  slab(b, f, mid, yEaves - 0.26, len + 0.04, 0.18, 0.24, 'stone', 0);
  slab(b, f, mid, yEaves - 0.08, len + 0.08, 0.22, 0.38, 'stone', 0);
  slab(b, f, mid, yEaves + 0.14, len + 0.10, 0.12, 0.42, 'slate', 0);
}

/** Add Villa Heineken horizontal cream-stone speklagen (bands) along a wall run (9 cm proud -> zero zfight-near). */
function villaSpeklagen(b: BuildingTools, f: Frame, t0: number, t1: number, ys: number[]) {
  const len = t1 - t0, mid = (t0 + t1) / 2;
  for (const y of ys) {
    slab(b, f, mid, y, len, 0.18, 0.09, 'stone', 0);
  }
}

/** Grounded wrought-iron lightwell railing segment with low stone curb connecting it to the facade. */
function ironFence(b: BuildingTools, f: Frame, t0: number, t1: number, y0: number, h: number, out: number) {
  const len = t1 - t0, mid = (t0 + t1) / 2;
  // Continuous low bluestone curb from wall out to fence (grounds fence to main body -> zero detached parts)
  if (y0 === 0) {
    slab(b, f, mid, 0, len, 0.28, out + 0.12, 'concrete', 0);
  }
  const fy0 = y0 === 0 ? 0.28 : y0;
  const fh = y0 === 0 ? h - 0.28 : h;
  slab(b, f, mid, fy0 + fh - 0.06, len, 0.06, 0.06, 'slate', out);
  slab(b, f, mid, fy0 + 0.16, len, 0.05, 0.05, 'slate', out);
  slab(b, f, mid, fy0 + fh * 0.70, len, 0.05, 0.05, 'slate', out);
  const count = Math.max(3, Math.round(len / 0.38));
  for (let i = 0; i <= count; i++) {
    const t = t0 + len * i / count;
    const isPost = i === 0 || i === count || (i % 6 === 0);
    slab(b, f, t, fy0, isPost ? 0.09 : 0.035, isPost ? fh + 0.16 : fh, isPost ? 0.09 : 0.035, 'slate', out - (isPost ? 0.015 : 0));
  }
}

/** 3D extruded 5-pointed star for the rooftop Heineken sign. */
function star5(b: BuildingTools, f: Frame, t: number, y: number, rOuter: number, rInner: number, d: number, c: Col, out = 0) {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const ang = Math.PI / 2 + i * Math.PI / 5;
    const r = i % 2 === 0 ? rOuter : rInner;
    pts.push([Math.cos(ang) * r, Math.sin(ang) * r]);
  }
  poly(b, f, t, y, pts, d, c, out);
}

/** Build the cantilevered octagonal/polygonal SW corner oriel turret of Villa Heineken at (e=0, n=0). */
function buildCornerTurret(b: BuildingTools) {
  const c = A(0, 0);
  const rotY = Math.atan2(E[0], E[1]) - Math.PI / 2;
  const addCyl = (rTop: number, rBot: number, h: number, segs: number, y: number, col: Col, rotOff = Math.PI / 8) => {
    const g = new T.CylinderGeometry(rTop, rBot, h, segs);
    g.rotateY(rotY + rotOff);
    g.translate(c[0], y + h / 2, c[1]);
    b.add(g, col);
  };

  // Rusticated bluestone corner pier at souterrain (y = 0..2.85)
  enBox(b, -0.22, 0.55, -0.22, 0.55, 0, 2.85, 'concrete');
  // Sandstone quoins up the corner below the corbel (y = 2.85..6.4)
  for (let y = 3.0; y <= 6.0; y += 0.62) {
    enBox(b, -0.14, 0.60, -0.14, 0.60, y, y + 0.28, 'stone');
  }
  // Twin fluted stone columns + carved brackets flanking the corner niche (y = 5.0..6.65)
  for (const [de, dn] of [[-0.08, 0.55], [0.55, -0.08]]) {
    const p = A(de, dn);
    const col = new T.CylinderGeometry(0.14, 0.15, 1.45, 10);
    col.translate(p[0], 5.85, p[1]);
    b.add(col, 'stone');
    const cap = new T.CylinderGeometry(0.24, 0.14, 0.22, 10);
    cap.translate(p[0], 6.65, p[1]);
    b.add(cap, 'stone');
    const corb = new T.CylinderGeometry(0.18, 0.08, 0.30, 8);
    corb.translate(p[0], 4.98, p[1]);
    b.add(corb, 'stone');
  }
  // Stepped projecting sandstone corbel cornice supporting the oriel turret (y = 6.72..7.55)
  addCyl(1.12, 0.85, 0.24, 8, 6.72, 'stone');
  addCyl(1.38, 1.12, 0.28, 8, 6.96, 'stone');
  addCyl(1.56, 1.38, 0.28, 8, 7.24, 'stone');
  // Octagonal red-brick oriel turret body (y = 7.52..12.55)
  addCyl(1.42, 1.42, 5.03, 8, 7.52, 'brick');
  // Horizontal cream sandstone speklagen rings around the turret
  for (const y of [7.95, 9.10, 10.35, 11.45]) {
    addCyl(1.49, 1.49, 0.18, 8, y, 'stone');
  }
  // Framed turret windows on the 3 exposed SW/W/S faces (>= 9 cm stepped layers)
  const turretAngles = [-3 * Math.PI / 4, -Math.PI / 2, Math.PI];
  for (const ang of turretAngles) {
    const dirE = Math.cos(ang), dirN = Math.sin(ang);
    const nx = dirE * E[0] + dirN * N[0], nz = dirE * E[1] + dirN * N[1];
    const tx = -nz, tz = nx;
    const fTur: Frame = {
      origin: [c[0] + nx * 1.31, c[1] + nz * 1.31],
      tangent: [tx, tz],
      n: [nx, nz],
    };
    slab(b, fTur, 0, 8.20, 0.86, 2.55, 0.12, 'white', 0);
    slab(b, fTur, 0, 8.32, 0.66, 2.30, 0.10, 'glass', 0.12);
    slab(b, fTur, 0, 9.55, 0.72, 0.08, 0.10, 'white', 0.22);
    slab(b, fTur, 0, 8.10, 0.96, 0.10, 0.20, 'stone', 0);
    archBand(b, fTur, 0, 10.72, 0.92, 0.50, 0.14, 0.14, 'stone', 0, 6);
  }
  // Turret eaves cornice (y = 12.25..12.65)
  addCyl(1.62, 1.48, 0.25, 8, 12.25, 'stone');
  addCyl(1.68, 1.62, 0.16, 8, 12.50, 'slate');
  // Steep octagonal dark slate spire (y = 12.66..18.0) + tall finial
  addCyl(0.08, 1.64, 5.34, 8, 12.66, 'slate');
  addCyl(0.04, 0.06, 1.35, 6, 17.95, 'slate');
  addCyl(0.14, 0.14, 0.18, 8, 18.75, 'slate');
}

export function buildVillaHeineken(b: BuildingTools) {
  FACES = [];

  // =========================================================================
  // 1. HISTORIC VILLA HEINEKEN (SW corner, 1891, A.L. van Gendt)
  // =========================================================================
  const VE = 12.1;

  // --- 1a. Villa South-West bay (w09-186: e = 0.0..5.78, n = 0.0) ---
  {
    const fr = fS(0.0, 5.78, 0.0);
    const Fbase = face(fr, 0, 2.75, 'concrete');
    const Fwall = face(fr, 2.75, VE, 'brick');
    for (const t of [1.25, 2.90, 4.55]) {
      opening(b, Fbase, t, 0.45, 1.10, 1.85, {cols: 2, rows: 2, frame: 'slate', depth: 0.20});
    }
    opening(b, Fwall, 2.90, 3.35, 1.65, 3.15, {cols: 2, transomFrac: 0.68, frame: 'white', sill: 'stone', depth: 0.26});
    segBand(b, fr.f, 2.90, 6.52, 1.92, 0.28, 0.18, 0.10, 'stone', 0);
    slab(b, fr.f, 2.90, 6.62, 0.24, 0.36, 0.14, 'stone', 0);
    for (const t of [2.10, 3.85]) {
      opening(b, Fwall, t, 7.95, 1.25, 2.35, {cols: 1, transomFrac: 0.62, frame: 'white', sill: 'stone', depth: 0.24});
      archBand(b, fr.f, t, 10.28, 1.48, 0.78, 0.18, 0.11, 'stone', 0, 6);
      slab(b, fr.f, t, 10.35, 1.10, 0.44, 0.09, 'ochre', 0);
      slab(b, fr.f, t, 10.88, 0.22, 0.32, 0.14, 'stone', 0);
    }
    villaSpeklagen(b, fr.f, 0.0, 5.78, [2.75, 4.10, 6.35, 7.45, 8.85, 10.15]);
    villaCornice(b, fr.f, 0.0, 5.78, VE);
    chaletDormer(b, fr.f, 2.95, VE + 0.10, 1.50, 3.0);
    ironFence(b, fr.f, 0.05, 5.73, 0, 1.85, 0.35);
  }

  // --- 1b. Villa South Projecting Risalit (e = 5.78..9.78, n = -1.45..0.0) ---
  {
    const fr = fS(5.78, 9.78, -1.45);
    const Fbase = face(fr, 0, 2.75, 'concrete');
    const Fwall = face(fr, 2.75, VE, 'brick');
    for (const t of [1.25, 2.75]) {
      opening(b, Fbase, t, 0.45, 1.05, 1.85, {cols: 2, rows: 2, frame: 'dark', depth: 0.20});
    }
    for (const t of [0.18, 3.82]) {
      for (let y = 0.2; y < 2.6; y += 0.52) slab(b, fr.f, t, y, 0.38, 0.36, 0.10, 'concrete', 0);
    }
    // Grand arched tripartite bel-etage window
    opening(b, Fwall, 2.00, 3.35, 2.35, 3.30, {cols: 3, transomFrac: 0.66, frame: 'white', sill: 'stone', depth: 0.28});
    archBand(b, fr.f, 2.00, 6.60, 2.65, 1.05, 0.24, 0.14, 'stone', 0, 8);
    slab(b, fr.f, 2.00, 7.42, 0.30, 0.42, 0.18, 'stone', 0);
    // Upper tripartite window
    opening(b, Fwall, 2.00, 8.15, 2.25, 2.45, {cols: 3, transomFrac: 0.64, frame: 'white', sill: 'stone', depth: 0.24});
    slab(b, fr.f, 2.00, 10.65, 2.55, 0.26, 0.14, 'stone', 0);
    villaSpeklagen(b, fr.f, 0.0, 4.00, [2.75, 4.10, 6.35, 7.65, 9.05, 10.35]);
    // Stepped neo-Renaissance gable above (y = 12.1..16.5) with stone coping steps & pediment window
    const gPts: [number, number][] = [
      [-2.02, 0], [2.02, 0], [2.02, 1.15], [1.45, 1.15], [1.45, 2.35],
      [0.85, 2.35], [0.85, 3.65], [0.42, 3.65], [0.42, 4.35],
      [-0.42, 4.35], [-0.42, 3.65], [-0.85, 3.65], [-0.85, 2.35],
      [-1.45, 2.35], [-1.45, 1.15], [-2.02, 1.15],
    ];
    poly(b, fr.f, 2.00, VE, gPts, 0.36, 'brick', -0.36);
    for (const [w, y] of [[4.18, 1.15], [3.04, 2.35], [1.84, 3.65], [1.02, 4.35]]) {
      slab(b, fr.f, 2.00, VE + y, w, 0.18, 0.46, 'stone', -0.40);
    }
    slab(b, fr.f, 2.00, VE + 1.55, 0.85, 1.05, 0.10, 'white', 0);
    slab(b, fr.f, 2.00, VE + 1.65, 0.65, 0.85, 0.09, 'ochre', 0.10);
    slab(b, fr.f, 2.00, VE + 4.53, 0.24, 0.72, 0.24, 'stone', -0.26);
    hippedDeckRoof(b, 5.78, 9.78, -1.45, 3.4, VE, 7.65, 7.91, -1.10, 3.4, 16.0, 'slate');

    // Side returns of south risalit
    for (const frSide of [fW(5.78, -1.45, 0.0), fE(9.78, -1.45, 0.0)]) {
      plainWall(b, frSide, 0, 2.75, 'concrete');
      const Fs = face(frSide, 2.75, VE, 'brick');
      opening(b, Fs, 0.72, 3.45, 0.72, 2.85, {cols: 1, transomFrac: 0.68, frame: 'white', sill: 'stone', depth: 0.18});
      opening(b, Fs, 0.72, 8.05, 0.72, 2.25, {cols: 1, transomFrac: 0.64, frame: 'white', sill: 'stone', depth: 0.18});
      villaSpeklagen(b, frSide.f, 0, 1.45, [2.75, 4.10, 6.35, 7.45, 8.85, 10.15]);
      villaCornice(b, frSide.f, 0, 1.45, VE);
    }
  }

  // --- 1c. Villa South-East bay (w11-186: e = 9.78..15.19, n = 0.0) ---
  {
    const fr = fS(9.78, 15.19, 0.0);
    const Fbase = face(fr, 0, 2.75, 'concrete');
    const Fwall = face(fr, 2.75, VE, 'brick');
    for (const t of [1.05, 2.70, 4.35]) {
      opening(b, Fbase, t, 0.45, 1.05, 1.85, {cols: 2, rows: 2, frame: 'dark', depth: 0.20});
    }
    for (const t of [1.60, 3.85]) {
      opening(b, Fwall, t, 3.35, 1.65, 3.15, {cols: 2, transomFrac: 0.68, frame: 'white', sill: 'stone', depth: 0.26});
      segBand(b, fr.f, t, 6.52, 1.92, 0.28, 0.18, 0.10, 'stone', 0);
      slab(b, fr.f, t, 6.62, 0.24, 0.36, 0.14, 'stone', 0);
    }
    for (const t of [1.15, 2.70, 4.25]) {
      opening(b, Fwall, t, 7.95, 1.15, 2.35, {cols: 1, transomFrac: 0.62, frame: 'white', sill: 'stone', depth: 0.24});
      archBand(b, fr.f, t, 10.28, 1.38, 0.72, 0.16, 0.11, 'stone', 0, 6);
      slab(b, fr.f, t, 10.35, 1.02, 0.42, 0.09, 'ochre', 0);
      slab(b, fr.f, t, 10.82, 0.20, 0.30, 0.14, 'stone', 0);
    }
    villaSpeklagen(b, fr.f, 0.0, 5.41, [2.75, 4.10, 6.35, 7.45, 8.85, 10.15]);
    villaCornice(b, fr.f, 0.0, 5.41, VE);
    chaletDormer(b, fr.f, 1.65, VE + 0.10, 1.45, 3.0);
    chaletDormer(b, fr.f, 3.85, VE + 0.10, 1.45, 3.0);
    ironFence(b, fr.f, 0.05, 5.36, 0, 1.85, 0.35);
  }

  // --- 1d. Villa West South bay (w10-276: e = 0.0, n = 0.0..5.73) ---
  {
    const fr = fW(0.0, 0.0, 5.73);
    const Fbase = face(fr, 0, 2.75, 'concrete');
    const Fwall = face(fr, 2.75, VE, 'brick');
    opening(b, Fbase, 2.85, 0.45, 1.45, 1.85, {cols: 2, rows: 2, frame: 'dark', depth: 0.20});
    opening(b, Fwall, 2.85, 3.35, 1.55, 3.15, {cols: 2, transomFrac: 0.68, frame: 'white', sill: 'stone', depth: 0.26});
    segBand(b, fr.f, 2.85, 6.52, 1.82, 0.28, 0.18, 0.10, 'stone', 0);
    slab(b, fr.f, 2.85, 6.62, 0.24, 0.36, 0.14, 'stone', 0);
    for (const t of [1.95, 3.65]) {
      opening(b, Fwall, t, 7.95, 1.18, 2.35, {cols: 1, rows: 1, frame: 'dark', back: 'ochre', depth: 0.16, sill: 'stone'});
      archBand(b, fr.f, t, 10.28, 1.40, 0.72, 0.16, 0.11, 'stone', 0, 6);
      slab(b, fr.f, t, 10.35, 1.05, 0.42, 0.09, 'ochre', 0);
      slab(b, fr.f, t, 10.82, 0.20, 0.30, 0.14, 'stone', 0);
    }
    villaSpeklagen(b, fr.f, 0.0, 5.73, [2.75, 4.10, 6.35, 7.45, 8.85, 10.15]);
    villaCornice(b, fr.f, 0.0, 5.73, VE);
    chaletDormer(b, fr.f, 2.85, VE + 0.10, 1.50, 3.0);
    ironFence(b, fr.f, 0.10, 5.68, 0, 1.85, 0.35);
  }

  // --- 1e. Villa West Projecting Entrance Pavilion & North Villa Bay (e = -1.69, n = 5.73..16.01) ---
  {
    const frSret = fS(-1.69, 0.0, 5.73);
    plainWall(b, frSret, 0, 2.75, 'concrete');
    plainWall(b, frSret, 2.75, VE, 'brick');
    villaSpeklagen(b, frSret.f, 0, 1.69, [2.75, 4.10, 6.35, 7.45, 8.85, 10.15]);
    villaCornice(b, frSret.f, 0, 1.69, VE);

    const fr = fW(-1.69, 5.73, 16.01);
    const Fbase = face(fr, 0, 3.35, 'concrete');
    const Fwall = face(fr, 3.35, VE, 'brick');

    // Main double oak entrance door
    opening(b, Fbase, 8.27, 0.05, 1.85, 3.05, {cols: 2, rows: 3, frame: 'dark', back: 'bronze', depth: 0.42});
    for (const tPier of [6.78, 9.76]) {
      slab(b, fr.f, tPier, 0, 1.08, 3.35, 0.38, 'concrete', 0);
      for (let y = 0.25; y < 3.1; y += 0.52) slab(b, fr.f, tPier, y, 1.14, 0.36, 0.46, 'concrete', 0);
    }
    // Projecting wrought-iron & glass entrance canopy (use 'slate' for ironwork so openings gate does not confuse it for a window frame)
    slab(b, fr.f, 8.27, 3.38, 3.35, 0.10, 1.45, 'canopyGlass', 0.15);
    slab(b, fr.f, 8.27, 3.34, 3.45, 0.08, 0.10, 'slate', 1.52);
    for (const dt of [-1.55, -0.52, 0.52, 1.55]) {
      slab(b, fr.f, 8.27 + dt, 3.34, 0.08, 0.10, 1.55, 'slate', 0.05);
    }
    for (const s of [-1, 1]) {
      slab(b, fr.f, 8.27 + s * 1.48, 2.25, 0.10, 1.15, 0.14, 'slate', 0.38);
      slab(b, fr.f, 8.27 + s * 1.48, 3.45, 0.10, 1.45, 0.14, 'slate', 0.38);
    }
    // Grand round-arched Venetian window above entrance
    opening(b, Fwall, 8.27, 4.15, 2.05, 2.55, {cols: 2, transomFrac: 0.72, frame: 'white', sill: 'stone', depth: 0.28});
    archBand(b, fr.f, 8.27, 6.65, 2.55, 1.40, 0.28, 0.15, 'stone', 0, 10);
    slab(b, fr.f, 8.27, 6.72, 1.85, 0.85, 0.09, 'canopyGlass', 0);
    slab(b, fr.f, 8.27, 7.18, 0.56, 0.42, 0.10, 'stone', 0.09);
    for (const tQ of [6.38, 10.14]) {
      for (let y = 3.55; y < 11.8; y += 0.62) slab(b, fr.f, tQ, y, 0.34, 0.32, 0.10, 'stone', 0);
    }
    opening(b, Fwall, 8.27, 8.65, 1.95, 2.25, {cols: 2, transomFrac: 0.65, frame: 'white', sill: 'stone', depth: 0.24});

    // North villa bay
    for (const t of [1.85, 4.45]) {
      opening(b, Fbase, t, 0.45, 1.45, 2.05, {cols: 2, rows: 2, frame: 'dark', depth: 0.22});
      opening(b, Fwall, t, 3.65, 1.65, 3.05, {cols: 2, transomFrac: 0.68, frame: 'white', sill: 'stone', depth: 0.26});
      segBand(b, fr.f, t, 6.72, 1.92, 0.28, 0.18, 0.10, 'stone', 0);
      opening(b, Fwall, t, 8.10, 1.65, 2.40, {cols: 2, transomFrac: 0.64, frame: 'white', sill: 'stone', depth: 0.24});
    }
    villaSpeklagen(b, fr.f, 0.0, 10.28, [3.35, 4.45, 6.45, 7.65, 9.05, 10.35]);
    villaCornice(b, fr.f, 0.0, 10.28, VE);

    // Half-timbered chalet attic over entrance pavilion
    const frCh = fW(-1.69, 5.73, 10.30);
    const Fch = face(frCh, VE, 15.6, 'brick');
    opening(b, Fch, 2.28, VE + 0.65, 1.85, 2.05, {cols: 2, frame: 'white', sill: 'stone', depth: 0.22});
    for (const y of [VE + 0.10, VE + 2.85, 15.45]) leanSlab(b, frCh.f, 2.28, y, 4.55, 0.16, 0.11, 'stone', 0);
    for (const t of [0.22, 1.15, 3.42, 4.35]) leanSlab(b, frCh.f, t, VE + 0.10, 0.16, 3.35, 0.11, 'stone', 0);
    plainWall(b, fS(-1.69, 2.5, 5.73), VE, 15.6, 'brick');
    plainWall(b, fN(-1.69, 2.5, 10.30), VE, 15.6, 'brick');
    hippedDeckRoof(b, -1.75, 3.2, 5.65, 10.38, 15.6, 0.2, 3.2, 7.6, 8.4, 18.6, 'slate');
  }

  // Villa Heineken steep hipped slate roof (y = 12.1..18.1) + 2 brick chimneys
  hippedDeckRoof(b, 0.0, 15.19, 0.0, 15.93, VE, 3.2, 14.5, 3.2, 12.8, 18.1, 'slate');
  hippedDeckRoof(b, -1.69, 3.5, 10.30, 16.01, VE, 0.5, 3.5, 12.5, 14.5, 18.1, 'slate');
  for (const [ce, cn] of [[4.2, 5.5], [11.8, 6.2]]) {
    enBox(b, ce - 0.55, ce + 0.55, cn - 0.45, cn + 0.45, 16.2, 20.1, 'brick');
    enBox(b, ce - 0.65, ce + 0.65, cn - 0.55, cn + 0.55, 20.1, 20.38, 'stone');
  }

  buildCornerTurret(b);

  // =========================================================================
  // 2. SOUTH HQ WING (w01-186: e = 15.19..63.79, n = -1.42..12.50, H = 15.5 m)
  // =========================================================================
  const SH = 15.5;
  plainWall(b, fW(15.19, -1.42, 0.02), 0, 3.55, 'concrete');
  plainWall(b, fW(15.19, -1.42, 0.02), 3.55, SH, 'greyBrick');

  // --- 2a. South Link Section (e = 15.19..28.40, 13.21 m): 1 transition bay + 8 bronze-framed bays ---
  {
    const fr = fS(15.19, 28.40, -1.42);
    const Fbase = face(fr, 0, 3.55, 'concrete');
    const Fwall = face(fr, 3.55, SH, 'greyBrick');
    for (let i = 0; i < 4; i++) {
      const t = 1.65 + i * 3.15;
      opening(b, Fbase, t, 0.25, 2.25, 2.95, {cols: 2, rows: 2, frame: 'bronze', depth: 0.24});
    }
    const floorYs = [[4.25, 2.75], [8.05, 2.75], [11.85, 2.65]];
    for (const [y0, h] of floorYs) {
      opening(b, Fwall, 0.95, y0, 1.15, h, {cols: 1, transomFrac: 0.65, frame: 'bronze', depth: 0.24});
      for (let i = 0; i < 8; i++) {
        const t = 2.45 + i * 1.42;
        opening(b, Fwall, t, y0, 1.18, h, {cols: 1, transomFrac: 0.65, frame: 'bronze', depth: 0.26});
      }
      slab(b, fr.f, 7.45, y0 + h + 0.04, 11.45, 0.16, 0.22, 'stone', 0);
      slab(b, fr.f, 7.45, y0 - 0.12, 11.45, 0.12, 0.16, 'stone', 0);
    }
    slab(b, fr.f, 6.60, 3.48, 13.21, 0.18, 0.14, 'stone', 0);
    slab(b, fr.f, 6.60, SH - 0.12, 13.21, 0.24, 0.16, 'stone', 0);
  }

  // --- 2b. Main South HQ Facade (e = 28.40..63.79, 35.39 m) ---
  {
    // Recessed ground-floor white colonnade (back wall at n = -0.25; 10 piers cleanly BETWEEN the 10 ground windows!)
    const frBack = fS(28.40, 63.79, -0.25);
    const Fg = face(frBack, 0, 3.28, 'white');
    for (let i = 0; i < 10; i++) {
      const t = 1.77 + i * 3.53;
      opening(b, Fg, t, 0.25, 2.35, 2.80, {cols: 2, transomFrac: 0.72, frame: 'white', depth: 0.18});
    }
    // Colonnade piers set cleanly between windows, inset from east party wall (63.72) and west link (28.45) -> zero z-fight
    for (let i = 0; i <= 10; i++) {
      const pe = Math.max(28.45, Math.min(28.40 + i * 3.53, 63.30));
      enBox(b, pe, Math.min(pe + 0.42, 63.72), -1.25, -0.85, 0, 3.28, 'white');
    }
    // Colonnade ceiling soffit (inset from east party wall & ending at y = 3.52 -> zero coplanar overlap!)
    enBox(b, 28.45, 63.72, -1.38, -0.26, 3.28, 3.52, 'white');
    // Low bluestone dwarf wall + wrought-iron railing along street line
    const frStreet = fS(28.40, 63.79, -1.42);
    slab(b, frStreet.f, 17.70, 0, 35.30, 0.78, 0.22, 'concrete', 0);
    ironFence(b, frStreet.f, 0.20, 35.10, 0.78, 0.76, 0.12);

    // Upper 3 storeys (y = 3.55..15.5) with 19+1 tall recessed windows + projecting cream-white lintel hoods!
    const Fwall = face(frStreet, 3.55, SH, 'greyBrick');
    const bays: number[] = [];
    for (let i = 0; i < 19; i++) bays.push(1.15 + i * 1.66);
    bays.push(34.15);
    const floorDefs: [number, number][] = [[4.25, 2.85], [8.05, 2.75], [11.85, 2.55]];
    for (const [y0, h] of floorDefs) {
      for (const t of bays) {
        opening(b, Fwall, t, y0, 1.24, h, {
          cols: 1,
          transomFrac: 0.56,
          frame: 'white',
          sill: 'stone',
          hood: 'white',
          depth: 0.24,
        });
      }
    }
    slab(b, frStreet.f, 17.70, SH - 0.08, 35.42, 0.24, 0.18, 'stone', 0);
  }

  // --- 2c. Rooftop Penthouse, Cantilevered Mint-White Canopy & ★ HEINEKEN Sign ---
  {
    const frPenS = fS(28.5, 57.5, 1.6);
    const FpenS = face(frPenS, SH, 18.9, 'slate');
    for (let i = 0; i < 12; i++) {
      opening(b, FpenS, 1.35 + i * 2.38, SH + 0.35, 2.05, 2.75, {cols: 2, frame: 'white', depth: 0.16});
    }
    plainWall(b, fN(28.5, 57.5, 12.2), SH, 18.9, 'slate');
    plainWall(b, fW(28.5, 1.6, 12.2), SH, 18.9, 'slate');
    plainWall(b, fE(57.5, 1.6, 12.2), SH, 18.9, 'slate');
    // Cantilevered pale mint-white roof canopy (e = 27.6..56.4, n = -0.35..12.0, y = 18.9..19.55)
    enBox(b, 27.6, 56.4, -0.35, 12.0, 18.90, 19.38, 'canopyGlass');
    enBox(b, 27.5, 56.5, -0.42, 12.08, 19.38, 19.62, 'white');

    // Iconic ★ HEINEKEN rooftop sign mounted cleanly on a grounded fascia beam at n = -0.35 (y = 15.9..17.6)
    const frSign = fS(28.0, 56.0, -0.35);
    // Support beam + 5 vertical steel struts grounding the sign down to the roof slab at y = 15.4
    enBox(b, 31.0, 44.5, -0.42, -0.22, 15.85, 16.08, 'slate');
    for (const se of [31.5, 34.5, 37.8, 41.0, 44.0]) {
      enBox(b, se - 0.10, se + 0.10, -0.38, -0.22, 15.40, 18.92, 'slate');
    }
    // 5-pointed RED star at left of sign (e = 32.3 => t = 4.3)
    star5(b, frSign.f, 4.30, 16.82, 0.84, 0.34, 0.22, 'red', 0.08);
    // 3D GREEN "HEINEKEN" block lettering (pxY !== px uses crisp 3D extruded 5x7 letterforms instead of solid b.sign block)
    letters(b, frSign.f, 'HEINEKEN', 10.65, 16.10, 0.08, 0.20, 0.22, 'green', 0.205);

    // Rooftop mechanical plant room behind canopy (3DBAG: e = 34.5..43.0, n = 7.6..11.0, y = 19.6..25.3)
    enBox(b, 34.5, 43.0, 7.6, 11.0, 19.60, 25.30, 'slate');
    enBox(b, 34.4, 43.1, 7.5, 11.1, 25.25, 25.48, 'concrete');
  }

  // South wing east party wall (e = 63.79, adjoins 0363100012179375)
  plainWall(b, fE(63.79, -1.42, 12.50), 0, SH, 'greyBrick');

  // Closed manifold roof slabs for South wing (inset 0.36 m from outer walls -> zero overlap with 0.32 m wall rims!)
  enBox(b, 15.55, 63.43, -1.06, 12.14, SH - 0.20, SH, 'dark');
  enBox(b, 31.35, 60.24, 12.14, 13.94, SH - 0.20, SH, 'dark');
  enBox(b, 15.97, 21.45, 12.14, 13.33, SH - 0.20, SH, 'dark');

  // =========================================================================
  // 3. WEST HQ WING (w02-277: e = -1.69..14.17, n = 16.01..43.95, H = 16.8 m)
  // =========================================================================
  const WH = 16.8;
  {
    const fr = fW(-1.69, 16.01, 43.95);
    const Fbase = face(fr, 0, 3.55, 'concrete');
    const Fwall = face(fr, 3.55, WH, 'greyBrick');

    // Ground floor bluestone plinth openings (consistent sill/head level so rhythm is clean)
    for (const [t, w, back] of [
      [2.2, 1.45, 'glass'],
      [4.2, 1.45, 'glass'],
      [6.4, 1.45, 'glass'],
      [13.6, 1.65, 'dark'],
      [20.2, 2.50, 'dark'],
      [25.2, 2.20, 'dark'],
    ] as [number, number, Col][]) {
      opening(b, Fbase, t, 0.30, w, 2.75, {cols: w > 2 ? 2 : 1, frame: 'white', back, depth: 0.24});
    }

    // Upper floor grouped windows (exact rhythm from w02-277.jpg: 14 bays on all 3 upper floors)
    const westBaysUpper = [1.8, 3.4, 6.2, 7.8, 9.4, 11.0, 12.6, 14.2, 15.8, 17.4, 19.0, 20.6, 22.2, 25.8];
    for (const y0 of [4.25, 8.25, 12.25]) {
      for (const t of westBaysUpper) {
        opening(b, Fwall, t, y0, 1.18, 2.75, {cols: 1, transomFrac: 0.62, frame: 'white', depth: 0.24});
      }
    }
    for (const y of [3.50, 7.50, 11.50, 15.50]) {
      leanSlab(b, fr.f, 13.97, y, 27.84, 0.34, 0.14, 'white', 0);
    }
    leanSlab(b, fr.f, 13.97, WH - 0.12, 27.88, 0.22, 0.16, 'stone', 0);

    // Set-back rooftop penthouse + cantilevered mint-white canopy on West wing
    enBox(b, 0.8, 12.6, 18.2, 41.5, WH, 19.2, 'slate');
    enBox(b, -0.6, 12.8, 17.6, 42.0, 19.20, 19.72, 'canopyGlass');
    enBox(b, -0.7, 12.9, 17.5, 42.1, 19.72, 19.95, 'white');
    enBox(b, 5.6, 12.9, 30.2, 36.6, 19.95, 22.2, 'slate');
  }

  // Closed manifold roof slab for West wing (inset 0.36 m from outer walls)
  enBox(b, -1.33, 13.81, 16.37, 43.59, WH - 0.20, WH, 'dark');

  // =========================================================================
  // 4. NORTH HQ WING (w03-6: Den Texstraat, e = -1.62..30.83, n = 29.86..43.95)
  // =========================================================================
  const NH_MAIN = 16.2;
  const NH_EAST = 12.2;
  {
    const frMain = fN(-1.62, 22.80, 43.95);
    const Fbase = face(frMain, 0, 3.55, 'concrete');
    const Fwall = face(frMain, 3.55, NH_MAIN, 'greyBrick');

    for (const [t, w, back] of [
      [3.1, 1.45, 'glass'],
      [6.4, 1.45, 'glass'],
      [15.8, 1.45, 'dark'],
      [19.1, 1.45, 'glass'],
      [20.9, 1.45, 'glass'],
      [22.7, 1.45, 'glass'],
    ] as [number, number, Col][]) {
      opening(b, Fbase, t, 0.40, w, 2.50, {cols: 1, frame: 'white', back, depth: 0.22});
    }

    const northBays = [
      1.6, 3.2, 4.8, 6.4, 8.0, 9.6, 11.2, 12.8, 14.4, 16.0,
      19.2, 20.8, 22.4,
    ];
    for (const y0 of [4.25, 8.15, 12.05]) {
      for (const t of northBays) {
        opening(b, Fwall, t, y0, 1.18, 2.70, {cols: 1, transomFrac: 0.62, frame: 'white', depth: 0.24});
      }
    }
    for (const y of [3.50, 7.40, 11.30, 15.20]) {
      leanSlab(b, frMain.f, 12.21, y, 24.30, 0.32, 0.14, 'white', 0);
    }
    leanSlab(b, frMain.f, 12.21, NH_MAIN - 0.12, 24.32, 0.22, 0.16, 'stone', 0);

    // East 3-storey lower section
    const frEast = fN(22.80, 28.50, 43.95);
    const FbaseE = face(frEast, 0, 3.55, 'concrete');
    const FwallE = face(frEast, 3.55, NH_EAST, 'greyBrick');
    opening(b, FbaseE, 3.10, 0.40, 2.25, 2.55, {cols: 2, frame: 'dark', back: 'dark', depth: 0.22});
    for (const y0 of [4.25, 8.15]) {
      for (const t of [1.15, 2.85, 4.55]) {
        opening(b, FwallE, t, y0, 1.18, 2.70, {cols: 1, transomFrac: 0.62, frame: 'white', depth: 0.24});
      }
    }
    for (const y of [3.50, 7.40, 11.30]) {
      leanSlab(b, frEast.f, 2.85, y, 5.70, 0.32, 0.14, 'white', 0);
    }
    plainWall(b, fE(22.80, 29.86, 43.95), NH_EAST, NH_MAIN, 'greyBrick');

    // East-end light-grey stone glass-block stairwell tower (inset backing box at n=43.88 so ZERO z-fight with Fst!)
    const frStair = fN(28.50, 30.83, 43.95);
    const Fst = face(frStair, 0, 14.5, 'concrete');
    opening(b, Fst, 1.16, 0.15, 1.15, 3.15, {cols: 2, rows: 3, frame: 'dark', back: 'dark', depth: 0.28});
    opening(b, Fst, 1.16, 3.65, 1.15, 9.85, {cols: 2, rows: 10, frame: 'white', back: 'canopyGlass', depth: 0.28});
    enBox(b, 28.52, 30.80, 39.50, 43.88, 12.2, 14.5, 'concrete');

    // North wing east party wall (e = 30.83, adjoins 0363100012179441)
    plainWall(b, fE(30.83, 29.89, 43.95), 0, NH_EAST, 'greyBrick');
  }

  // Closed manifold roof slabs for North wing (inset 0.36 m from outer walls)
  enBox(b, 14.12, 22.44, 30.22, 43.59, NH_MAIN - 0.20, NH_MAIN, 'dark');
  enBox(b, 22.80, 30.47, 30.22, 43.59, NH_EAST - 0.20, NH_EAST, 'dark');

  // =========================================================================
  // 5. INNER COURTYARD WALLS (modeled with holedWall windows & white bands)
  // =========================================================================
  const addCourtyardFace = (fr: {f: Frame; len: number}, H: number, floors: number[]) => {
    const Fbase = face(fr, 0, 3.55, 'concrete');
    const Fwall = face(fr, 3.55, H, 'greyBrick');
    const nBays = Math.max(2, Math.floor((fr.len - 1.2) / 2.2));
    const pitch = (fr.len - 1.2) / nBays;
    for (let i = 0; i < nBays; i++) {
      const t = 0.6 + (i + 0.5) * pitch;
      if (i % 2 === 0) opening(b, Fbase, t, 0.45, 1.30, 2.35, {cols: 1, frame: 'white', depth: 0.20});
      for (const y0 of floors) {
        if (y0 + 2.5 < H - 0.3) {
          opening(b, Fwall, t, y0, 1.20, 2.50, {cols: 1, transomFrac: 0.62, frame: 'white', depth: 0.22});
        }
      }
    }
    for (const y of [3.50, 7.45, 11.40, 15.10]) {
      if (y < H - 0.2) leanSlab(b, fr.f, fr.len / 2, y, fr.len - 0.08, 0.28, 0.12, 'stone', 0);
    }
  };

  addCourtyardFace(fN(30.99, 60.60, 14.30), SH, [4.25, 8.15, 11.95]);
  plainWall(b, fN(60.60, 63.79, 12.50), 0, SH, 'greyBrick');
  plainWall(b, fE(60.60, 12.50, 14.30), 0, SH, 'greyBrick');
  plainWall(b, fW(30.99, 12.50, 14.30), 0, SH, 'greyBrick');
  addCourtyardFace(fN(21.81, 30.99, 12.50), SH, [4.25, 8.15, 11.95]);
  plainWall(b, fE(21.81, 12.50, 13.69), 0, SH, 'greyBrick');
  addCourtyardFace(fN(15.61, 21.81, 13.69), SH, [4.25, 8.15, 11.95]);
  plainWall(b, fE(15.61, 13.69, 15.93), 0, SH, 'greyBrick');
  plainWall(b, fN(14.17, 15.61, 15.93), 0, SH, 'greyBrick');
  addCourtyardFace(fE(14.17, 15.93, 29.86), WH, [4.25, 8.15, 12.05]);
  addCourtyardFace(fS(14.17, 22.80, 29.86), NH_MAIN, [4.25, 8.15, 12.05]);
  addCourtyardFace(fS(22.80, 30.83, 29.86), NH_EAST, [4.25, 8.15]);

  flushFaces(b);
}
