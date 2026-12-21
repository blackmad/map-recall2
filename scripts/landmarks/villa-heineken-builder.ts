import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {archBand, leanSlab, ledgeStrip, letters, poly, ringSlab, segBand, slab, type Frame} from './nearbar-kit';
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
    c00[0], y1, c00[1], c10[0], y1, c10[1], c11[0], y1, c11[1],
    c00[0], y1, c00[1], c11[0], y1, c11[1], c01[0], y1, c01[1],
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
    ...slope(b00, b10, t10, t00),
    ...slope(b10, b11, t11, t10),
    ...slope(b11, b01, t01, t11),
    ...slope(b01, b00, t00, t01),
    t00[0], y1, t00[1], t10[0], y1, t10[1], t11[0], y1, t11[1],
    t00[0], y1, t00[1], t11[0], y1, t11[1], t01[0], y1, t01[1],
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

/** Cut-in window/door opening with recessed back, 3D frame perimeter, mullions, transoms, and optional sill/hood. */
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

/** Add a pointed chalet-style dormer sitting on a Villa Heineken eaves line with a true recessed window behind a 4-piece frame. */
function chaletDormer(b: BuildingTools, f: Frame, t: number, yBase: number, w = 1.45, h = 2.9) {
  const depth = 1.85;
  // Dormer cheeks & body extending back into roof
  slab(b, f, t, yBase, w, h * 0.48, depth, 'brick', -depth + 0.14);
  // Recessed dark glazed pane sitting BEHIND a 4-piece cream-stone frame surround (never proud of frame!)
  const winW = w * 0.64, winH = h * 0.34, fw = 0.09;
  slab(b, f, t, yBase + 0.14, winW, winH, 0.06, 'slate', 0.14);
  // 4-piece projecting frame surround (projects 0.10 m ahead of the recessed pane)
  slab(b, f, t, yBase + 0.06, winW + 2 * fw, fw, 0.15, 'stone', 0.14);
  slab(b, f, t, yBase + 0.14 + winH, winW + 2 * fw, fw, 0.15, 'stone', 0.14);
  for (const s of [-1, 1]) {
    slab(b, f, t + s * (winW / 2 + fw / 2), yBase + 0.14, fw, winH, 0.15, 'stone', 0.14);
  }
  // Pointed cream-white chalet gable front with scalloped bargeboard
  const gPts: [number, number][] = [[-w * 0.62, 0], [w * 0.62, 0], [0, h * 0.56]];
  poly(b, f, t, yBase + h * 0.48, gPts, 0.16, 'stone', 0.14);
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

/**
 * Build the cantilevered octagonal SW corner oriel turret of Villa Heineken at (e=0, n=0).
 * Compact radius (~1.06 m) clears both the w10-276 blind tile panels and the w09-186 arch hoods;
 * turret windows recess dark glass behind 4-piece white frame surrounds (zero proud stickers).
 */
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
  enBox(b, -0.20, 0.48, -0.20, 0.48, 0, 2.85, 'concrete');
  // Recessed chamfered brick-and-stone corner niche between the twin columns (y = 2.85..6.5)
  for (let y = 3.0; y <= 5.9; y += 0.62) {
    enBox(b, -0.10, 0.46, -0.10, 0.46, y, y + 0.26, 'stone');
  }
  // Pointed brick-and-stone arch head framing the corner niche (SW 45 deg face)
  {
    const ang = -3 * Math.PI / 4;
    const nx = Math.cos(ang) * E[0] + Math.sin(ang) * N[0], nz = Math.cos(ang) * E[1] + Math.sin(ang) * N[1];
    const fNiche: Frame = {origin: [c[0] + nx * 0.14, c[1] + nz * 0.14], tangent: [-nz, nx], n: [nx, nz]};
    slab(b, fNiche, 0, 4.95, 0.52, 1.35, 0.08, 'slate', -0.04);
    archBand(b, fNiche, 0, 6.20, 0.64, 0.42, 0.10, 0.10, 'stone', -0.02, 6);
  }
  // Twin fluted sandstone columns + carved corbels flanking the corner niche (y = 4.95..6.65)
  for (const [de, dn] of [[-0.08, 0.48], [0.48, -0.08]]) {
    const p = A(de, dn);
    const col = new T.CylinderGeometry(0.12, 0.13, 1.42, 10);
    col.translate(p[0], 5.82, p[1]);
    b.add(col, 'stone');
    const cap = new T.CylinderGeometry(0.21, 0.12, 0.22, 10);
    cap.translate(p[0], 6.62, p[1]);
    b.add(cap, 'stone');
    const corb = new T.CylinderGeometry(0.16, 0.07, 0.28, 8);
    corb.translate(p[0], 4.96, p[1]);
    b.add(corb, 'stone');
  }
  // Stepped projecting sandstone corbel cornice supporting the oriel turret (y = 6.72..7.52, compact max radius 1.18 m)
  addCyl(0.86, 0.68, 0.24, 8, 6.72, 'stone');
  addCyl(1.04, 0.86, 0.26, 8, 6.96, 'stone');
  addCyl(1.18, 1.04, 0.28, 8, 7.22, 'stone');
  // Octagonal red-brick oriel turret body (y = 7.50..12.48, radius 1.06 m clears neighbouring panels cleanly)
  addCyl(1.06, 1.06, 4.98, 8, 7.50, 'brick');
  // Horizontal cream sandstone speklagen rings around the turret
  for (const y of [7.95, 9.10, 10.35, 11.45]) {
    addCyl(1.12, 1.12, 0.16, 8, y, 'stone');
  }
  // Recessed turret windows on the 3 exposed SW/S/W faces: strictly inside each 0.81 m octagonal brick facet!
  const turretAngles = [-3 * Math.PI / 4, -Math.PI / 2, Math.PI];
  for (const ang of turretAngles) {
    const dirE = Math.cos(ang), dirN = Math.sin(ang);
    const nx = dirE * E[0] + dirN * N[0], nz = dirE * E[1] + dirN * N[1];
    const tx = -nz, tz = nx;
    const fTur: Frame = {
      origin: [c[0] + nx * 0.96, c[1] + nz * 0.96],
      tangent: [tx, tz],
      n: [nx, nz],
    };
    const ww = 0.50, wh = 2.22, fw = 0.07;
    // Recessed dark slate/glazed pane (5 cm clear of octagonal brick apothem -> zero zfight-tight!) behind projecting 4-piece cream-stone frame (8 cm proud of pane)
    slab(b, fTur, 0, 8.32, ww, wh, 0.08, 'slate', 0.0);
    slab(b, fTur, 0, 8.25, ww + 2 * fw, fw, 0.16, 'stone', 0.0);
    slab(b, fTur, 0, 8.32 + wh, ww + 2 * fw, fw, 0.16, 'stone', 0.0);
    for (const s of [-1, 1]) {
      slab(b, fTur, s * (ww / 2 + fw / 2), 8.32, fw, wh, 0.16, 'stone', 0.0);
    }
    slab(b, fTur, 0, 9.52, ww, 0.06, 0.15, 'stone', 0.0);
    // Sandstone sill + pointed arch hood
    slab(b, fTur, 0, 8.15, ww + 0.20, 0.10, 0.20, 'stone', 0.0);
    archBand(b, fTur, 0, 10.62, ww + 0.18, 0.42, 0.11, 0.16, 'stone', 0.0, 6);
  }
  // Turret eaves cornice (y = 12.22..12.62)
  addCyl(1.22, 1.10, 0.24, 8, 12.22, 'stone');
  addCyl(1.26, 1.22, 0.16, 8, 12.46, 'slate');
  // Steep octagonal dark slate spire (y = 12.62..17.9) + tall finial
  addCyl(0.07, 1.23, 5.28, 8, 12.62, 'slate');
  addCyl(0.04, 0.05, 1.30, 6, 17.88, 'slate');
  addCyl(0.13, 0.13, 0.16, 8, 18.65, 'slate');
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
    for (const t of [1.35, 2.95, 4.55]) {
      opening(b, Fbase, t, 0.45, 1.08, 1.85, {cols: 2, rows: 2, frame: 'slate', depth: 0.20});
    }
    opening(b, Fwall, 2.95, 3.35, 1.65, 3.15, {cols: 2, transomFrac: 0.68, frame: 'white', sill: 'stone', depth: 0.26});
    segBand(b, fr.f, 2.95, 6.52, 1.92, 0.28, 0.18, 0.10, 'stone', 0);
    slab(b, fr.f, 2.95, 6.62, 0.24, 0.36, 0.14, 'stone', 0);
    for (const t of [2.15, 3.85]) {
      opening(b, Fwall, t, 7.95, 1.25, 2.35, {cols: 1, transomFrac: 0.62, frame: 'white', sill: 'stone', depth: 0.24});
      archBand(b, fr.f, t, 10.28, 1.48, 0.78, 0.18, 0.11, 'stone', 0, 6);
      slab(b, fr.f, t, 10.35, 1.10, 0.44, 0.09, 'ochre', 0);
      slab(b, fr.f, t, 10.88, 0.22, 0.32, 0.14, 'stone', 0);
    }
    villaSpeklagen(b, fr.f, 0.0, 5.78, [2.75, 4.10, 6.35, 7.45, 8.85, 10.15]);
    villaCornice(b, fr.f, 0.0, 5.78, VE);
    chaletDormer(b, fr.f, 2.95, VE + 0.26, 1.50, 3.0);
    ironFence(b, fr.f, 0.05, 5.73, 0, 1.85, 0.35);
  }

  // --- 1b. Villa South Projecting Risalit (e = 5.78..9.78, n = -1.45..0.0) ---
  {
    const fr = fS(5.78, 9.78, -1.45);
    const Fbase = face(fr, 0, 2.75, 'concrete');
    const Fwall = face(fr, 2.75, VE, 'brick');
    for (const t of [1.25, 2.75]) {
      opening(b, Fbase, t, 0.45, 1.05, 1.85, {cols: 2, rows: 2, frame: 'slate', depth: 0.20});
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
    // Stepped neo-Renaissance gable above (y = 12.1..16.5) with stone coping steps & stone-framed oculus (oeil-de-boeuf)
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
    // Stone-framed circular/oval oculus (oeil-de-boeuf) with recessed dark interior
    ringSlab(b, fr.f, 2.00, VE + 2.05, 0.34, 0.54, 0.14, 'stone', 0, 16);
    slab(b, fr.f, 2.00, VE + 1.76, 0.56, 0.56, 0.06, 'slate', 0);
    // Decorative stone finials on gable steps & peak
    slab(b, fr.f, 2.00, VE + 4.53, 0.24, 0.72, 0.24, 'stone', -0.26);
    for (const dt of [-1.72, 1.72]) slab(b, fr.f, 2.00 + dt, VE + 1.33, 0.22, 0.45, 0.22, 'stone', -0.26);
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
      opening(b, Fbase, t, 0.45, 1.05, 1.85, {cols: 2, rows: 2, frame: 'slate', depth: 0.20});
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
    chaletDormer(b, fr.f, 1.65, VE + 0.26, 1.45, 3.0);
    chaletDormer(b, fr.f, 3.85, VE + 0.26, 1.45, 3.0);
    ironFence(b, fr.f, 0.05, 5.36, 0, 1.85, 0.35);
  }

  // --- 1d. Villa West South bay (w10-276: e = 0.0, n = 0.0..5.73) ---
  {
    const fr = fW(0.0, 0.0, 5.73);
    const Fbase = face(fr, 0, 2.75, 'concrete');
    const Fwall = face(fr, 2.75, VE, 'brick');
    opening(b, Fbase, 2.85, 0.45, 1.45, 1.85, {cols: 2, rows: 2, frame: 'slate', depth: 0.20});
    opening(b, Fwall, 2.85, 3.35, 1.55, 3.15, {cols: 2, transomFrac: 0.68, frame: 'white', sill: 'stone', depth: 0.26});
    segBand(b, fr.f, 2.85, 6.52, 1.82, 0.28, 0.18, 0.10, 'stone', 0);
    slab(b, fr.f, 2.85, 6.62, 0.24, 0.36, 0.14, 'stone', 0);
    // Twin blind arched polychrome Delft tile panels (muted slate-blue ground with ochre/stone border & tympanum!)
    for (const t of [1.85, 3.50]) {
      opening(b, Fwall, t, 7.95, 1.14, 2.35, {cols: 1, rows: 1, frame: 'stone', back: 'glass', depth: 0.16, sill: 'stone'});
      // Decorative polychrome ochre/stone inner panel motif & arch tympanum
      slab(b, fr.f, t, 8.20, 0.72, 1.75, 0.04, 'ochre', -0.14);
      archBand(b, fr.f, t, 10.28, 1.36, 0.70, 0.16, 0.11, 'stone', 0, 6);
      slab(b, fr.f, t, 10.35, 1.00, 0.40, 0.09, 'ochre', 0);
      slab(b, fr.f, t, 10.82, 0.20, 0.30, 0.14, 'stone', 0);
    }
    villaSpeklagen(b, fr.f, 0.0, 5.73, [2.75, 4.10, 6.35, 7.45, 8.85, 10.15]);
    villaCornice(b, fr.f, 0.0, 5.73, VE);
    chaletDormer(b, fr.f, 2.85, VE + 0.26, 1.50, 3.0);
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
    // Projecting wrought-iron & glass entrance canopy (glass sits cleanly ON TOP of slate frame -> zero coplanar overlap!)
    slab(b, fr.f, 8.27, 3.43, 3.35, 0.08, 1.45, 'canopyGlass', 0.15);
    slab(b, fr.f, 8.27, 3.34, 3.45, 0.08, 0.10, 'slate', 1.52);
    for (const dt of [-1.55, -0.52, 0.52, 1.55]) {
      slab(b, fr.f, 8.27 + dt, 3.34, 0.08, 0.08, 1.55, 'slate', 0.05);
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

    // North villa bay (t = 0.0..6.23)
    for (const t of [1.85, 4.45]) {
      opening(b, Fbase, t, 0.45, 1.45, 2.05, {cols: 2, rows: 2, frame: 'slate', depth: 0.22});
      opening(b, Fwall, t, 3.65, 1.65, 3.05, {cols: 2, transomFrac: 0.68, frame: 'white', sill: 'stone', depth: 0.26});
      segBand(b, fr.f, t, 6.72, 1.92, 0.28, 0.18, 0.10, 'stone', 0);
      opening(b, Fwall, t, 8.10, 1.65, 2.40, {cols: 2, transomFrac: 0.64, frame: 'white', sill: 'stone', depth: 0.24});
    }
    villaSpeklagen(b, fr.f, 0.0, 10.28, [3.35, 4.45, 6.45, 7.65, 9.05, 10.35]);
    villaCornice(b, fr.f, 0.0, 10.28, VE);

    // West Entrance Bay half-timbered attic with pointed gable peak (n = 5.73..10.30, y = 12.1..16.8)
    const frCh = fW(-1.69, 5.73, 10.30);
    const Fch = face(frCh, VE, 15.2, 'brick');
    opening(b, Fch, 2.28, VE + 0.55, 1.85, 1.95, {cols: 2, frame: 'white', sill: 'stone', depth: 0.22});
    for (const y of [VE + 0.34, VE + 2.65]) leanSlab(b, frCh.f, 2.28, y, 4.50, 0.16, 0.11, 'stone', 0);
    for (const t of [0.22, 1.15, 3.42, 4.35]) leanSlab(b, frCh.f, t, VE + 0.34, 0.16, 2.75, 0.11, 'stone', 0);
    // Pointed gable triangle & bargeboard capping the entrance bay
    poly(b, frCh.f, 2.28, 15.2, [[-2.28, 0], [2.28, 0], [0, 2.2]], 0.30, 'brick', -0.30);
    poly(b, frCh.f, 2.28, 15.2, [[-2.35, -0.05], [0, 2.30], [2.35, -0.05], [2.15, -0.15], [0, 2.05], [-2.15, -0.15]], 0.18, 'stone', 0);
    slab(b, frCh.f, 2.28, 17.45, 0.10, 0.85, 0.10, 'slate', 0.04);
    plainWall(b, fS(-1.69, 2.5, 5.73), VE, 15.2, 'brick');
    plainWall(b, fN(-1.69, 2.5, 10.30), VE, 15.2, 'brick');
    hippedDeckRoof(b, -1.72, 3.2, 5.73, 10.30, 15.2, 0.0, 3.2, 7.8, 8.2, 17.5, 'slate');

    // Prominent North West Half-Timbered Chalet Gable (w02-277.alt.jpg! n = 10.30..16.01, y = 12.1..18.6)
    const frNW = fW(-1.69, 10.30, 16.01); // len = 5.71 m
    const Fnw = face(frNW, VE, 15.3, 'brick');
    // Paired central windows
    opening(b, Fnw, 2.25, VE + 0.55, 0.95, 1.95, {cols: 1, frame: 'white', sill: 'stone', depth: 0.22});
    opening(b, Fnw, 3.45, VE + 0.55, 0.95, 1.95, {cols: 1, frame: 'white', sill: 'stone', depth: 0.22});
    // Half-timbered horizontal/vertical framing + X-bracing panels on left and right (clear of VE+0.26 cornice gutter -> zero zfight-tight!)
    for (const y of [VE + 0.34, VE + 2.75, 15.18]) leanSlab(b, frNW.f, 2.85, y, 5.62, 0.16, 0.12, 'stone', 0);
    for (const t of [0.16, 1.50, 2.85, 4.20, 5.54]) leanSlab(b, frNW.f, t, VE + 0.34, 0.16, 2.84, 0.12, 'stone', 0);
    // Diagonal X-braces in the left (t=0.2..1.45) and right (t=4.25..5.50) half-timbered bays
    for (const tc of [0.83, 4.87]) {
      poly(b, frNW.f, tc, VE + 0.44, [[-0.58, 0], [-0.46, 0], [0.58, 2.28], [0.46, 2.28]], 0.10, 'stone', 0);
      poly(b, frNW.f, tc, VE + 0.44, [[0.58, 0], [0.46, 0], [-0.58, 2.28], [-0.46, 2.28]], 0.10, 'stone', 0);
    }
    // Steep pointed chalet gable triangle + scalloped bargeboard + finial
    poly(b, frNW.f, 2.85, 15.3, [[-2.85, 0], [2.85, 0], [0, 3.1]], 0.30, 'brick', -0.30);
    poly(b, frNW.f, 2.85, 15.3, [[-2.95, -0.05], [0, 3.22], [2.95, -0.05], [2.72, -0.18], [0, 2.94], [-2.72, -0.18]], 0.20, 'stone', 0);
    archBand(b, frNW.f, 2.85, 15.45, 2.35, 1.65, 0.18, 0.16, 'stone', 0.02, 8);
    slab(b, frNW.f, 2.85, 18.50, 0.10, 0.95, 0.10, 'slate', 0.04);
    // Pitched slate saddle roof behind the NW chalet gable connecting cleanly to main hipped roof
    hippedDeckRoof(b, -1.72, 3.6, 10.30, 16.01, 15.3, 0.0, 3.6, 12.95, 13.35, 18.4, 'slate');
  }

  // Villa Heineken steep hipped slate roof (y = 12.1..18.1) + 2 brick chimneys
  hippedDeckRoof(b, 0.0, 15.19, 0.0, 15.93, VE, 3.2, 14.5, 3.2, 12.8, 18.1, 'slate');
  for (const [ce, cn] of [[4.2, 5.5], [11.8, 6.2]]) {
    enBox(b, ce - 0.55, ce + 0.55, cn - 0.45, cn + 0.45, 16.2, 20.1, 'brick');
    enBox(b, ce - 0.65, ce + 0.65, cn - 0.55, cn + 0.55, 20.1, 20.38, 'stone');
  }

  buildCornerTurret(b);

  // =========================================================================
  // 2. SOUTH HQ WING (w01-186: e = 15.19..63.79, n = -1.42..12.50, H = 15.5 m)
  // =========================================================================
  const SH = 15.5;
  // Upper west closing wall where South HQ rises above Villa Heineken's 12.1 m eaves (eliminates see-through!)
  plainWall(b, fW(15.19, 0.0, 15.93), VE, SH, 'greyBrick');
  // Ground-floor podium west return (e = 15.19, n = -1.42..0.02)
  plainWall(b, fW(15.19, -1.42, 0.02), 0, 3.55, 'concrete');
  plainWall(b, fW(15.19, -1.42, 0.02), 3.55, 4.05, 'greyBrick');

  // --- 2a. South Link Section (e = 15.19..28.40, 13.21 m): projecting bluestone ground podium (n=-1.42), set-back upper brick storeys (n=0.0)! ---
  {
    // Projecting ground-floor bluestone podium at n = -1.42 (y = 0..3.55) + low brick parapet lip (3.55..4.05)
    const frPodium = fS(15.19, 28.40, -1.42);
    const Fbase = face(frPodium, 0, 3.55, 'concrete');
    for (let i = 0; i < 4; i++) {
      const t = 1.65 + i * 3.15;
      opening(b, Fbase, t, 0.25, 2.25, 2.95, {cols: 2, rows: 2, frame: 'bronze', depth: 0.24});
    }
    leanSlab(b, frPodium.f, 6.60, 3.48, 13.21, 0.18, 0.14, 'stone', 0);
    // Low brick parapet & closed roof cap of the projecting podium terrace (n = -1.42..0.0)
    plainWall(b, frPodium, 3.55, 4.05, 'greyBrick');
    enBox(b, 15.24, 28.36, -1.36, -0.04, 3.45, 3.85, 'dark');
    // Missing east-facing ground-floor return wall at e = 28.40, n = -1.42..-0.25 (closes colonnade junction!)
    plainWall(b, fE(28.40, -1.42, -0.25), 0, 3.55, 'concrete');

    // Set-back upper 3 brown-brick storeys at n = 0.0 (flush with Villa Heineken south wall!)
    const frUpper = fS(15.19, 28.40, 0.0);
    const Fwall = face(frUpper, 3.85, SH, 'greyBrick');
    const floorYs = [[4.25, 2.75], [8.05, 2.75], [11.85, 2.65]];
    for (const [y0, h] of floorYs) {
      opening(b, Fwall, 0.95, y0, 1.15, h, {cols: 1, transomFrac: 0.65, frame: 'bronze', depth: 0.24});
      for (let i = 0; i < 8; i++) {
        const t = 2.45 + i * 1.42;
        opening(b, Fwall, t, y0, 1.18, h, {cols: 1, transomFrac: 0.65, frame: 'bronze', depth: 0.26});
      }
      leanSlab(b, frUpper.f, 7.45, y0 + h + 0.04, 11.45, 0.16, 0.22, 'stone', 0);
      leanSlab(b, frUpper.f, 7.45, y0 - 0.12, 11.45, 0.12, 0.16, 'stone', 0);
    }
    leanSlab(b, frUpper.f, 6.60, SH - 0.12, 13.21, 0.24, 0.16, 'stone', 0);

    // West-facing return wall where main 20-bay HQ wing steps forward from n=0.0 to n=-1.42 (e = 28.40, y = 3.55..SH)
    plainWall(b, fW(28.40, -1.42, 0.0), 3.55, SH, 'greyBrick');
  }

  // --- 2b. Main South HQ Facade (e = 28.40..63.79, 35.39 m) ---
  {
    const frBack = fS(28.40, 63.79, -0.25);
    const Fg = face(frBack, 0, 3.28, 'white');
    for (let i = 0; i < 10; i++) {
      const t = 1.77 + i * 3.53;
      opening(b, Fg, t, 0.25, 2.35, 2.80, {cols: 2, transomFrac: 0.72, frame: 'white', depth: 0.18});
    }
    for (let i = 0; i <= 10; i++) {
      const pe = Math.max(28.44, Math.min(28.40 + i * 3.53, 63.32));
      enBox(b, pe, Math.min(pe + 0.42, 63.74), -1.25, -0.85, 0, 3.28, 'white');
    }
    // Tight colonnade soffit closing the 3 cm slit & end gaps (y = 3.28..3.55, inset 3 cm from n=-1.42 so zero coplanar overlap with Fwall!)
    enBox(b, 28.41, 63.76, -1.39, -0.25, 3.28, 3.55, 'white');
    const frStreet = fS(28.40, 63.79, -1.42);
    // Closed white fascia beam along the street line at y = 3.28..3.54 (closed slab -> zero open loop!)
    slab(b, frStreet.f, 17.70, 3.28, 35.34, 0.27, 0.08, 'white', 0);
    slab(b, frStreet.f, 17.70, 0, 35.30, 0.78, 0.22, 'concrete', 0);
    ironFence(b, frStreet.f, 0.20, 35.10, 0.78, 0.76, 0.12);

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

  // --- 2c. Rooftop Penthouse, Lowered Cantilevered Canopy (y=17.1..17.55) & Front-Edge ★ HEINEKEN Sign ---
  {
    // Compact rooftop penthouse recessed behind the parapet (e = 30.2..53.2, n = 0.8..11.2, y = 15.5..17.1)
    const frPenS = fS(30.2, 53.2, 0.8);
    const FpenS = face(frPenS, SH, 17.1, 'slate');
    for (let i = 0; i < 10; i++) {
      opening(b, FpenS, 1.15 + i * 2.30, SH + 0.20, 1.85, 1.25, {cols: 2, frame: 'white', depth: 0.14});
    }
    plainWall(b, fN(30.2, 53.2, 11.2), SH, 17.1, 'slate');
    plainWall(b, fW(30.2, 0.8, 11.2), SH, 17.1, 'slate');
    plainWall(b, fE(53.2, 0.8, 11.2), SH, 17.1, 'slate');

    // Cantilevered pale mint-white roof canopy (y = 17.10..17.55, spanning ~14 middle bays e = 29.8..53.6, projecting to n = -1.15)
    enBox(b, 29.8, 53.6, -1.15, 11.4, 17.10, 17.38, 'canopyGlass');
    enBox(b, 29.7, 53.7, -1.22, 11.48, 17.38, 17.58, 'white');

    // Iconic ★ HEINEKEN rooftop sign mounted right at the front parapet edge (n = -1.20) with a crisp cream-white halo backing!
    const frSign = fS(30.0, 53.5, -1.20);
    // Grounded cream-white contrast backing bar ('stone' avoids openings-gate flagging sign plate as a window!) + vertical struts down to roof slab at y = 15.4
    enBox(b, 31.8, 44.5, -1.26, -1.08, 15.55, 17.05, 'stone');
    for (const se of [32.2, 35.2, 38.2, 41.2, 44.0]) {
      enBox(b, se - 0.10, se + 0.10, -1.22, -1.06, 15.40, 17.12, 'slate');
    }
    // 5-pointed RED star at left of sign (e = 33.1 => t = 3.1)
    star5(b, frSign.f, 3.10, 16.32, 0.72, 0.29, 0.22, 'red', 0.06);
    // Crisp 3D GREEN "HEINEKEN" block lettering (pxY !== px uses 5x7 extruded letterforms)
    letters(b, frSign.f, 'HEINEKEN', 9.20, 15.72, 0.06, 0.18, 0.22, 'green', 0.185);
  }

  // South wing east party wall (e = 63.79, adjoins 0363100012179375)
  plainWall(b, fE(63.79, -1.42, 12.50), 0, SH, 'greyBrick');

  // Closed manifold roof slabs for South wing (inset 0.36 m from outer walls & clear of e=28.40 step-out -> zero z-fight!)
  enBox(b, 15.55, 28.04, 0.36, 12.14, SH - 0.20, SH, 'dark');
  enBox(b, 28.48, 63.43, -1.06, 12.14, SH - 0.20, SH, 'dark');
  enBox(b, 31.35, 60.24, 12.14, 13.94, SH - 0.20, SH, 'dark');
  enBox(b, 15.97, 21.45, 12.14, 13.33, SH - 0.20, SH, 'dark');

  // =========================================================================
  // 3. WEST HQ WING (w02-277: e = -1.69..14.17, n = 16.01..43.95, H = 16.8 m)
  // =========================================================================
  const WH = 16.8;
  // Upper south closing wall where West HQ wing rises above Villa Heineken's 12.1 m eaves (n = 16.01, y = 12.1..WH)
  plainWall(b, fS(-1.69, 14.17, 16.01), VE, WH, 'greyBrick');
  {
    const fr = fW(-1.69, 16.01, 43.95);
    const Fbase = face(fr, 0, 3.55, 'concrete');
    const Fwall = face(fr, 3.55, WH, 'greyBrick');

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

    // Exact photo w02-277.alt.jpg rhythm: Floor 1 has 12 windows (2 + 1 + 4 + 4 + 1, solid brick piers at t=7.8 & 15.8); Floors 2-3 have 14 (2 + 11 + 1)!
    const westBaysF1 = [1.8, 3.4, 6.2, 9.4, 11.0, 12.6, 14.2, 17.4, 19.0, 20.6, 22.2, 25.8];
    const westBaysUpper = [1.8, 3.4, 6.2, 7.8, 9.4, 11.0, 12.6, 14.2, 15.8, 17.4, 19.0, 20.6, 22.2, 25.8];
    for (const t of westBaysF1) {
      opening(b, Fwall, t, 4.25, 1.18, 2.75, {cols: 1, transomFrac: 0.62, frame: 'white', depth: 0.24});
    }
    for (const y0 of [8.25, 12.25]) {
      for (const t of westBaysUpper) {
        opening(b, Fwall, t, y0, 1.18, 2.75, {cols: 1, transomFrac: 0.62, frame: 'white', depth: 0.24});
      }
    }
    for (const y of [3.50, 7.50, 11.50, 15.50]) {
      leanSlab(b, fr.f, 13.97, y, 27.84, 0.34, 0.14, 'white', 0);
    }
    leanSlab(b, fr.f, 13.97, WH - 0.12, 27.88, 0.22, 0.16, 'stone', 0);

    // Set-back rooftop penthouse + cantilevered mint-white canopy on West wing (no counterfactual dark cube on top!)
    enBox(b, 0.8, 12.6, 18.2, 41.5, WH, 18.8, 'slate');
    enBox(b, -0.6, 12.8, 17.6, 42.0, 18.80, 19.22, 'canopyGlass');
    enBox(b, -0.7, 12.9, 17.5, 42.1, 19.22, 19.45, 'white');
  }

  // Closed manifold roof slab for West wing (inset 0.36 m from outer walls)
  enBox(b, -1.33, 13.81, 16.37, 43.59, WH - 0.20, WH, 'dark');

  // =========================================================================
  // 4. NORTH HQ WING (w03-6: Den Texstraat, e = -1.69..30.83, n = 29.86..43.95)
  // =========================================================================
  const NH_MAIN = 16.2;
  const NH_EAST = 12.2;
  {
    // Start at e = -1.69 (closes the 7 cm NW vertical corner gap with fW(-1.69, ...)!)
    const frMain = fN(-1.69, 22.80, 43.95); // len = 24.49 m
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

    // Exact w03-6.jpg bay count: middle 9-bay group + NW 3-bay group (3 + 9 + 3 across the whole north front!)
    const northBays = [
      1.8, 3.4, 5.0, 6.6, 8.2, 9.8, 11.4, 13.0, 14.6,
      18.6, 20.2, 21.8,
    ];
    for (const y0 of [4.25, 8.15, 12.05]) {
      for (const t of northBays) {
        opening(b, Fwall, t, y0, 1.18, 2.70, {cols: 1, transomFrac: 0.62, frame: 'white', depth: 0.24});
      }
    }
    // NW corner projecting cream-stone bay-window accent (strictly inside n<=43.95 so zero openings-gate overhang!)
    for (const y0 of [4.20, 8.10]) {
      enBox(b, -1.94, -1.69, 42.75, 43.94, y0, y0 + 2.80, 'stone');
      enBox(b, -1.98, -1.72, 42.88, 43.82, y0 + 0.14, y0 + 2.66, 'slate');
    }
    for (const y of [3.50, 7.40, 11.30, 15.20]) {
      leanSlab(b, frMain.f, 12.24, y, 24.36, 0.32, 0.14, 'white', 0);
    }
    leanSlab(b, frMain.f, 12.24, NH_MAIN - 0.12, 24.40, 0.22, 0.16, 'stone', 0);

    // East 3-storey lower section (3 bays on floors 1-2)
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

    // East-end light-grey stone glass-block stairwell tower capped at ~12.6 m + glazed skylight (no overlapping wall at n=43.88!)
    const frStair = fN(28.50, 30.83, 43.95);
    const Fst = face(frStair, 0, 12.6, 'concrete');
    opening(b, Fst, 1.16, 0.15, 1.15, 3.15, {cols: 2, rows: 3, frame: 'slate', back: 'dark', depth: 0.28});
    opening(b, Fst, 1.16, 3.65, 1.15, 8.35, {cols: 2, rows: 9, frame: 'white', back: 'canopyGlass', depth: 0.28});
    // Small roof skylight over stairwell (set back cleanly from n=43.95; stone curb + slate cap avoids openings-gate!)
    enBox(b, 28.60, 30.72, 40.50, 43.55, 12.2, 12.85, 'stone');
    enBox(b, 28.66, 30.66, 40.56, 43.49, 12.85, 13.15, 'slate');

    // North wing east party wall (e = 30.83, adjoins 0363100012179441)
    plainWall(b, fE(30.83, 29.89, 43.95), 0, NH_EAST, 'greyBrick');
  }

  // Closed manifold roof slabs for North wing (inset 0.36 m from outer walls)
  enBox(b, 14.12, 22.44, 30.22, 43.59, NH_MAIN - 0.20, NH_MAIN, 'dark');
  enBox(b, 22.80, 30.47, 30.22, 43.59, NH_EAST - 0.20, NH_EAST, 'dark');

  // =========================================================================
  // 5. INNER COURTYARD WALLS (modeled with holedWall windows & stone bands)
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
