import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {holedWall, type HoledOpening, type WallQuad} from '../../src/canalRecall/landmarks/holedWall';
import {archOpeningWall, type ArchOpening, type Tri} from '../../src/canalRecall/landmarks/archOpeningWall';
import source from './raadhuis-nieuwer-amstel-footprints.json';

/**
 * RAADHUIS NIEUWER-AMSTEL (Amsteldijk 67 / Tolstraat, BAG pand 0363100012131061, 1889-1892, Rijksmonument 527846).
 *
 * Designed by Roelof Kuipers (completed by W.J. de Groot & August Zinsmeister, sculpture by Bart van Hove) in
 * Neo-Holland-Renaissance style inspired by Bolsward town hall, with the 1914 Archiefbewaarplaats depot wing on the
 * west/south side and a modern two-tier glass atrium link.
 */

const RING = source.facadeRing as [number, number][];

type WallFrame = {
  origin: [number, number];
  tangent: [number, number];
  n: [number, number];
  len: number;
  yaw: number;
};

/** Right-handed wall frame for edge i of facadeRing (t: left->right seen from outside, y: up, o: outward). */
function edgeFrame(i: number): WallFrame {
  const a = RING[i], b = RING[(i + 1) % RING.length];
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  const tx = dx / len, tz = dz / len;
  const nx = -tz, nz = tx;
  return {origin: a, tangent: [tx, tz], n: [nx, nz], len, yaw: Math.atan2(nx, nz)};
}

function makeFrame(a: [number, number], b: [number, number]): WallFrame {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  const tx = dx / len, tz = dz / len;
  const nx = -tz, nz = tx;
  return {origin: a, tangent: [tx, tz], n: [nx, nz], len, yaw: Math.atan2(nx, nz)};
}

function toWorld(f: WallFrame, t: number, y: number, o: number): [number, number, number] {
  return [
    f.origin[0] + f.tangent[0] * t + f.n[0] * o,
    y,
    f.origin[1] + f.tangent[1] * t + f.n[1] * o,
  ];
}

function addWallQuads(b: BuildingTools, f: WallFrame, quads: WallQuad[], colour: string) {
  if (!quads.length) return;
  const pos: number[] = [];
  for (const q of quads) {
    const p = q.pts.map(([t, y, o]) => toWorld(f, t, y, o));
    pos.push(...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  b.add(g, colour);
}

function addWallTris(b: BuildingTools, f: WallFrame, tris: Tri[], colour: string) {
  if (!tris.length) return;
  const pos: number[] = [];
  for (const tr of tris) {
    for (const [t, y, o] of tr.pts) pos.push(...toWorld(f, t, y, o));
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  b.add(g, colour);
}

function wallBox(
  b: BuildingTools, f: WallFrame,
  t0: number, t1: number, y0: number, y1: number, oBack: number, oFront: number,
  colour: string,
) {
  const w = t1 - t0, h = y1 - y0, d = oFront - oBack;
  if (w <= 1e-4 || h <= 1e-4 || d <= 1e-4) return;
  const g = new T.BoxGeometry(w, h, d).translate(0, h / 2, (oBack + oFront) / 2);
  g.rotateY(f.yaw);
  const tm = (t0 + t1) / 2;
  g.translate(f.origin[0] + f.tangent[0] * tm, y0, f.origin[1] + f.tangent[1] * tm);
  b.add(g, colour);
}

function worldCyl(
  b: BuildingTools, x: number, z: number, y0: number, y1: number,
  rBot: number, rTop: number, segs: number, colour: string, rotY = 0,
) {
  const h = y1 - y0;
  if (h <= 1e-4) return;
  const g = new T.CylinderGeometry(rTop, rBot, h, segs);
  if (rotY) g.rotateY(rotY);
  g.translate(x, y0 + h / 2, z);
  b.add(g, colour);
}

/** World-space flat polygon cap at height y (correctly preserves +Z for both up=true and up=false). */
function worldPolyCap(b: BuildingTools, pts: [number, number][], y: number, colour: string, up = true) {
  const shape = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z)));
  const g = new T.ShapeGeometry(shape);
  g.rotateX(-Math.PI / 2);
  if (!up && g.index) {
    const arr = g.index.array as Uint16Array | Uint32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const tmp = arr[i + 1];
      arr[i + 1] = arr[i + 2];
      arr[i + 2] = tmp;
    }
    g.index.needsUpdate = true;
    g.computeVertexNormals();
  }
  g.translate(0, y, 0);
  b.add(g, colour);
}

/** Inset a 4-corner convex quad inward by `d` metres along its diagonals for roof setback behind parapets/gables. */
function insetQuad(
  quad: [[number, number], [number, number], [number, number], [number, number]],
  d: number,
): [[number, number], [number, number], [number, number], [number, number]] {
  const cx = (quad[0][0] + quad[1][0] + quad[2][0] + quad[3][0]) / 4;
  const cz = (quad[0][1] + quad[1][1] + quad[2][1] + quad[3][1]) / 4;
  return quad.map(([x, z]) => {
    const dx = cx - x, dz = cz - z, L = Math.hypot(dx, dz) || 1;
    return [x + (dx / L) * d, z + (dz / L) * d] as [number, number];
  }) as [[number, number], [number, number], [number, number], [number, number]];
}

/** Add a hipped roof over a 4-corner quad with a watertight flat slate gutter collar from outer to inner quad. */
function addHippedRoof(
  b: BuildingTools,
  outerQuad: [[number, number], [number, number], [number, number], [number, number]],
  yEaves: number, yRidge: number, ridgeInset: number, colour: string,
  gutterInset = 0.55,
) {
  const quad = gutterInset > 0 ? insetQuad(outerQuad, gutterInset) : outerQuad;
  const [p0, p1, p2, p3] = quad;
  const mA: [number, number] = [(p3[0] + p0[0]) / 2, (p3[1] + p0[1]) / 2];
  const mB: [number, number] = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
  const dx = mB[0] - mA[0], dz = mB[1] - mA[1], L = Math.hypot(dx, dz) || 1;
  const ux = dx / L, uz = dz / L;
  const ins = Math.min(ridgeInset, L * 0.42);
  const rA: [number, number, number] = [mA[0] + ux * ins, yRidge, mA[1] + uz * ins];
  const rB: [number, number, number] = [mB[0] - ux * ins, yRidge, mB[1] - uz * ins];

  const v0: [number, number, number] = [p0[0], yEaves, p0[1]];
  const v1: [number, number, number] = [p1[0], yEaves, p1[1]];
  const v2: [number, number, number] = [p2[0], yEaves, p2[1]];
  const v3: [number, number, number] = [p3[0], yEaves, p3[1]];

  const pos: number[] = [];
  const pushTri = (a: [number, number, number], c: [number, number, number], d: [number, number, number]) => {
    const ux1 = c[0] - a[0], uz1 = c[2] - a[2];
    const vx1 = d[0] - a[0], vz1 = d[2] - a[2];
    const ny = uz1 * vx1 - ux1 * vz1;
    if (ny >= 0) pos.push(...a, ...c, ...d);
    else pos.push(...a, ...d, ...c);
  };
  // Watertight flat gutter collar connecting outerQuad -> inner quad at yEaves (zero gap, zero overlap!)
  if (gutterInset > 0) {
    for (let i = 0; i < 4; i++) {
      const oA: [number, number, number] = [outerQuad[i][0], yEaves, outerQuad[i][1]];
      const oB: [number, number, number] = [outerQuad[(i + 1) % 4][0], yEaves, outerQuad[(i + 1) % 4][1]];
      const iA: [number, number, number] = [quad[i][0], yEaves, quad[i][1]];
      const iB: [number, number, number] = [quad[(i + 1) % 4][0], yEaves, quad[(i + 1) % 4][1]];
      pushTri(oA, oB, iB);
      pushTri(oA, iB, iA);
    }
  }
  pushTri(v0, v1, rB);
  pushTri(v0, rB, rA);
  pushTri(v2, v3, rA);
  pushTri(v2, rA, rB);
  pushTri(v1, v2, rB);
  pushTri(v3, v0, rA);

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  b.add(g, colour);

  const rLen = Math.hypot(rB[0] - rA[0], rB[2] - rA[2]);
  if (rLen > 0.2) {
    const rf = makeFrame([rA[0], rA[2]], [rB[0], rB[2]]);
    wallBox(b, rf, -0.08, rLen + 0.08, yRidge - 0.05, yRidge + 0.14, -0.12, 0.12, 'stone');
  }
}

/** Add a cross-window frame (kruiskozijn) cleanly inside a cut reveal, plus sill, lintel and relieving arch. */
function addCrossWindowDressings(
  b: BuildingTools, f: WallFrame,
  t0: number, t1: number, y0: number, y1: number, depth: number,
  opts: {
    frameCol?: string;
    mullions?: number;
    transomFrac?: number;
    arch?: 'segmental' | 'flat-voussoir' | 'round' | 'none';
    corbels?: boolean;
    jambQuoins?: boolean;
  } = {},
) {
  const fc = opts.frameCol ?? 'frame';
  const w = t1 - t0, h = y1 - y0;
  // Sit >= 9 cm in front of glass (-depth) and >= 9 cm behind wall plane (0) when depth >= 0.26
  const oF0 = -depth + 0.09, oF1 = Math.min(-0.04, -depth + 0.17);
  const fw = 0.075;

  if (opts.arch === 'round') {
    // Semicircular arched opening: keep side frames below springing line so nothing pokes behind the arch spandrels!
    const ySpring = Math.max(y0 + 0.10, y1 - w / 2);
    wallBox(b, f, t0 + 0.01, t0 + fw, y0, ySpring, oF0, oF1, fc);
    wallBox(b, f, t1 - fw, t1 - 0.01, y0, ySpring, oF0, oF1, fc);
    wallBox(b, f, t0 + 0.01, t1 - 0.01, y0, y0 + fw, oF0, oF1, fc);
    // Central vertical mullion up to arch apex and horizontal transom at springing line
    const tm = (t0 + t1) / 2;
    wallBox(b, f, tm - 0.04, tm + 0.04, y0 + fw, y1 - 0.04, oF0, oF1, fc);
    wallBox(b, f, t0 + 0.02, t1 - 0.02, ySpring - 0.04, ySpring + 0.04, oF0, oF1, fc);
    // Keystone & springer blocks proud by >= 9 cm
    wallBox(b, f, tm - 0.14, tm + 0.14, y1 - 0.02, y1 + 0.28, -0.02, 0.14, 'stone');
    wallBox(b, f, t0 - 0.20, t0 - 0.01, ySpring - 0.12, ySpring + 0.10, -0.02, 0.10, 'stone');
    wallBox(b, f, t1 + 0.01, t1 + 0.20, ySpring - 0.12, ySpring + 0.10, -0.02, 0.10, 'stone');
    return;
  }

  // Rectangular frame inside reveal
  wallBox(b, f, t0 + 0.01, t0 + fw, y0, y1, oF0, oF1, fc);
  wallBox(b, f, t1 - fw, t1 - 0.01, y0, y1, oF0, oF1, fc);
  wallBox(b, f, t0 + fw, t1 - fw, y0, y0 + fw, oF0, oF1, fc);
  wallBox(b, f, t0 + fw, t1 - fw, y1 - fw, y1, oF0, oF1, fc);
  const muls = opts.mullions ?? 1;
  for (let m = 1; m <= muls; m++) {
    const tm = t0 + (w * m) / (muls + 1);
    wallBox(b, f, tm - 0.04, tm + 0.04, y0 + fw, y1 - fw, oF0, oF1, fc);
  }
  if (opts.transomFrac && opts.transomFrac > 0) {
    const yt = y0 + h * opts.transomFrac;
    wallBox(b, f, t0 + fw, t1 - fw, yt - 0.045, yt + 0.045, oF0, oF1, fc);
  }
  // Sandstone sill (>= 14 cm proud, no overlap with frame)
  wallBox(b, f, t0 - 0.12, t1 + 0.12, y0 - 0.15, y0 - 0.01, -0.04, 0.15, 'stone');
  if (opts.corbels) {
    wallBox(b, f, t0 - 0.04, t0 + 0.16, y0 - 0.42, y0 - 0.16, -0.02, 0.13, 'stone');
    wallBox(b, f, t1 - 0.16, t1 + 0.04, y0 - 0.42, y0 - 0.16, -0.02, 0.13, 'stone');
  }
  if (opts.jambQuoins) {
    for (let y = y0 + 0.18; y < y1 - 0.30; y += 1.25) {
      wallBox(b, f, t0 - 0.22, t0 - 0.01, y, y + 0.30, -0.02, 0.095, 'stone');
      wallBox(b, f, t1 + 0.01, t1 + 0.22, y, y + 0.30, -0.02, 0.095, 'stone');
    }
  }
  if (opts.arch === 'segmental') {
    wallBox(b, f, t0 - 0.16, t1 + 0.16, y1 + 0.01, y1 + 0.20, -0.02, 0.15, 'stone');
    const tm = (t0 + t1) / 2;
    wallBox(b, f, t0 - 0.06, tm - 0.16, y1 + 0.22, y1 + 0.56, -0.02, 0.10, 'red');
    wallBox(b, f, tm + 0.16, t1 + 0.06, y1 + 0.22, y1 + 0.56, -0.02, 0.10, 'red');
    wallBox(b, f, tm - 0.15, tm + 0.15, y1 + 0.22, y1 + 0.76, -0.02, 0.16, 'stone');
  } else if (opts.arch === 'flat-voussoir') {
    wallBox(b, f, t0 - 0.16, t1 + 0.16, y1 + 0.01, y1 + 0.20, -0.02, 0.15, 'stone');
    const tm = (t0 + t1) / 2;
    wallBox(b, f, t0 - 0.08, tm - 0.18, y1 + 0.22, y1 + 0.56, -0.02, 0.10, 'red');
    wallBox(b, f, tm + 0.18, t1 + 0.08, y1 + 0.22, y1 + 0.56, -0.02, 0.10, 'red');
    wallBox(b, f, tm - 0.16, tm + 0.16, y1 + 0.22, y1 + 0.72, -0.02, 0.16, 'stone');
  }
}

/** Horizontal sandstone speklagen bands (>= 9 cm proud so zero zfight-near). */
function addSpeklagen(
  b: BuildingTools, f: WallFrame, tMin: number, tMax: number,
  ys: number[], openings: {t0: number; t1: number; y0: number; y1: number}[],
  bandH = 0.20, oFront = 0.095, colour = 'stone',
) {
  for (const yb of ys) {
    const cuts = openings
      .filter(o => o.y0 < yb + bandH + 0.04 && o.y1 > yb - 0.04)
      .map(o => [Math.max(tMin, o.t0 - 0.04), Math.min(tMax, o.t1 + 0.04)] as [number, number])
      .filter(([a, c]) => c > a)
      .sort((a, c) => a[0] - c[0]);
    let cur = tMin;
    for (const [a, c] of cuts) {
      if (a > cur + 0.08) wallBox(b, f, cur, a, yb, yb + bandH, -0.02, oFront, colour);
      cur = Math.max(cur, c);
    }
    if (tMax > cur + 0.08) wallBox(b, f, cur, tMax, yb, yb + bandH, -0.02, oFront, colour);
  }
}

function addBracketedCornice(b: BuildingTools, f: WallFrame, yEaves: number, t0 = 0, t1 = f.len, bracketSpacing = 1.60) {
  wallBox(b, f, t0, t1, yEaves - 0.80, yEaves - 0.62, -0.02, 0.14, 'stone');
  wallBox(b, f, t0 - 0.04, t1 + 0.04, yEaves - 0.24, yEaves - 0.04, 0.0, 0.44, 'white');
  wallBox(b, f, t0 - 0.02, t1 + 0.02, yEaves - 0.36, yEaves - 0.25, 0.0, 0.29, 'white');
  const n = Math.max(2, Math.round((t1 - t0) / bracketSpacing));
  for (let i = 0; i <= n; i++) {
    const tc = t0 + 0.22 + ((t1 - t0 - 0.44) * i) / n;
    wallBox(b, f, tc - 0.08, tc + 0.08, yEaves - 0.60, yEaves - 0.36, -0.02, 0.26, 'white');
  }
}

function addCornerQuoins(b: BuildingTools, f: WallFrame, y0: number, y1: number, left: boolean, right: boolean) {
  for (let y = y0; y < y1 - 0.40; y += 1.45) {
    if (left) wallBox(b, f, 0.01, 0.38, y, y + 0.36, -0.02, 0.095, 'stone');
    if (right) wallBox(b, f, f.len - 0.38, f.len - 0.01, y, y + 0.36, -0.02, 0.095, 'stone');
  }
}

function addSpireDormer(b: BuildingTools, f: WallFrame, tCenter: number, yBase: number, oBase: number, scale = 1.0) {
  const w = 1.20 * scale, h = 1.30 * scale, d = 2.05 * scale;
  // Solid dormer body anchored deeply into the roof slope (-d..oBase-0.22) with cut-in front window proud of slate
  wallBox(b, f, tCenter - w / 2, tCenter + w / 2, yBase - 0.75, yBase + h, oBase - d, oBase - 0.22, 'slate');
  const subF: WallFrame = {
    origin: [
      f.origin[0] + f.tangent[0] * (tCenter - w / 2) + f.n[0] * oBase,
      f.origin[1] + f.tangent[1] * (tCenter - w / 2) + f.n[1] * oBase,
    ],
    tangent: f.tangent, n: f.n, len: w, yaw: f.yaw,
  };
  const hw = holedWall(w, yBase, yBase + h, [{t0: w * 0.16, t1: w * 0.84, y0: yBase + 0.16 * scale, y1: yBase + h - 0.14 * scale, depth: 0.14}]);
  addWallQuads(b, subF, hw.face, 'white');
  for (const r of hw.reveals) addWallQuads(b, subF, r, 'white');
  addWallQuads(b, subF, hw.backs, 'glass');
  // Small overhanging white dormer eaves & tall pointed slate spire + stone piron
  wallBox(b, f, tCenter - w * 0.56, tCenter + w * 0.56, yBase + h - 0.02, yBase + h + 0.10, oBase - 0.24, oBase + 0.12, 'white');
  const cx = toWorld(f, tCenter, yBase + h + 0.10, oBase - d * 0.28);
  const cone = new T.ConeGeometry(w * 0.76, 1.70 * scale, 4);
  cone.rotateY(Math.PI / 4 + f.yaw);
  cone.translate(cx[0], yBase + h + 0.10 + 0.85 * scale, cx[2]);
  b.add(cone, 'slate');
  worldCyl(b, cx[0], cx[2], yBase + h + 1.72 * scale, yBase + h + 2.30 * scale, 0.055 * scale, 0.02 * scale, 4, 'stone');
}

/** Symmetric Neo-Renaissance stepped gable (trapgevel) with zero coplanar overlap & clean attic window reveal. */
function addSteppedGable(
  b: BuildingTools, f: WallFrame,
  tCenter: number, baseW: number, yBase: number, stepHeights: number[], stepWidths: number[],
  winSpecs: {t0: number; t1: number; y0: number; y1: number}[],
  brickCol: string, frameCol: string, depth = 0.26,
) {
  const wallThick = 0.62;
  const yMid = stepHeights[0];
  const localOps: HoledOpening[] = winSpecs.map(w => ({
    t0: w.t0 - (tCenter - baseW / 2),
    t1: w.t1 - (tCenter - baseW / 2),
    y0: w.y0, y1: w.y1, depth,
  }));
  const subF: WallFrame = {
    origin: [f.origin[0] + f.tangent[0] * (tCenter - baseW / 2), f.origin[1] + f.tangent[1] * (tCenter - baseW / 2)],
    tangent: f.tangent, n: f.n, len: baseW, yaw: f.yaw,
  };
  const hw = holedWall(baseW, yBase, yMid, localOps);
  addWallQuads(b, subF, hw.face, brickCol);
  for (const r of hw.reveals) addWallQuads(b, subF, r, brickCol);
  addWallQuads(b, subF, hw.backs, 'glass');

  // Solid backing >= 12 cm behind glass (zero zfight-near with glass!)
  wallBox(b, f, tCenter - baseW / 2, tCenter + baseW / 2, yBase, yMid, -wallThick, -depth - 0.12, brickCol);
  // Side returns behind the face plane
  wallBox(b, f, tCenter - baseW / 2, tCenter - baseW / 2 + 0.12, yBase, yMid, -depth - 0.11, -0.02, brickCol);
  wallBox(b, f, tCenter + baseW / 2 - 0.12, tCenter + baseW / 2, yBase, yMid, -depth - 0.11, -0.02, brickCol);

  for (const w of winSpecs) {
    addCrossWindowDressings(b, f, w.t0, w.t1, w.y0, w.y1, depth, {
      frameCol, mullions: 1, transomFrac: 0.60, arch: 'none',
    });
  }

  // Stone coping on base tier shoulders (starts cleanly at yMid, zero overlap with brick below)
  if (stepWidths.length > 0) {
    const nextW = stepWidths[0];
    wallBox(b, f, tCenter - baseW / 2 - 0.06, tCenter - nextW / 2 - 0.02, yMid + 0.01, yMid + 0.16, -wallThick - 0.02, 0.14, 'stone');
    wallBox(b, f, tCenter + nextW / 2 + 0.02, tCenter + baseW / 2 + 0.06, yMid + 0.01, yMid + 0.16, -wallThick - 0.02, 0.14, 'stone');
  }

  let prevY = yMid;
  for (let i = 0; i < stepWidths.length; i++) {
    const sw = stepWidths[i], ny = stepHeights[i + 1];
    wallBox(b, f, tCenter - sw / 2, tCenter + sw / 2, prevY + 0.01, ny, -wallThick, 0.0, brickCol);
    wallBox(b, f, tCenter - sw / 2, tCenter + sw / 2, prevY + 0.26, prevY + 0.44, -0.02, 0.095, 'stone');
    const nextW = i + 1 < stepWidths.length ? stepWidths[i + 1] : 0;
    if (nextW > 0) {
      wallBox(b, f, tCenter - sw / 2 - 0.06, tCenter - nextW / 2 - 0.02, ny + 0.01, ny + 0.16, -wallThick - 0.02, 0.14, 'stone');
      wallBox(b, f, tCenter + nextW / 2 + 0.02, tCenter + sw / 2 + 0.06, ny + 0.01, ny + 0.16, -wallThick - 0.02, 0.14, 'stone');
    } else {
      wallBox(b, f, tCenter - sw / 2 - 0.08, tCenter + sw / 2 + 0.08, ny + 0.01, ny + 0.18, -wallThick - 0.02, 0.16, 'stone');
    }
    prevY = ny;
  }
}

function addObeliskFinial(b: BuildingTools, x: number, z: number, yBase: number, scale = 1.0) {
  worldCyl(b, x, z, yBase - 0.08, yBase + 0.56 * scale, 0.34 * scale, 0.30 * scale, 4, 'stone');
  worldCyl(b, x, z, yBase + 0.54 * scale, yBase + 2.08 * scale, 0.24 * scale, 0.05 * scale, 4, 'stone');
  const orb = new T.SphereGeometry(0.12 * scale, 6, 4).translate(x, yBase + 2.12 * scale, z);
  b.add(orb, 'stone');
}

function buildFrontWing(b: BuildingTools, edgeIdx: number, isSE: boolean) {
  const f = edgeFrame(edgeIdx);
  const EAVES = 14.75, L = f.len;
  const tBays = [L * 0.28, L * 0.72];

  const archOps: ArchOpening[] = [];
  for (const tc of tBays) {
    archOps.push({t0: tc - 0.78, t1: tc + 0.78, y0: 1.05, y1: 2.75, depth: 0.28, arch: 0.5, segments: 4});
    archOps.push({t0: tc - 0.82, t1: tc + 0.82, y0: 4.10, y1: 7.10, depth: 0.28, arch: 0});
    archOps.push({t0: tc - 0.86, t1: tc + 0.86, y0: 9.20, y1: 12.65, depth: 0.28, arch: 0});
  }
  const aw = archOpeningWall(L, 0.0, EAVES, archOps);
  addWallTris(b, f, aw.face, 'brick');
  for (const r of aw.reveals) addWallTris(b, f, r, 'brick');
  for (const bk of aw.backs) addWallTris(b, f, bk, 'glass');

  wallBox(b, f, 0.0, L, 0.0, 0.84, -0.02, 0.12, 'concrete');
  wallBox(b, f, 0.0, L, 0.85, 1.02, -0.02, 0.16, 'stone');
  wallBox(b, f, 0.0, L, 3.15, 3.45, -0.02, 0.16, 'stone');
  wallBox(b, f, 0.0, L, 8.20, 8.55, -0.02, 0.18, 'stone');
  addSpeklagen(b, f, 0, L, [1.55, 2.25, 4.95, 6.25, 10.15, 11.65], archOps, 0.20, 0.095, 'stone');

  for (const tc of tBays) {
    addCrossWindowDressings(b, f, tc - 0.78, tc + 0.78, 1.05, 2.75, 0.28, {mullions: 1, transomFrac: 0.52, arch: 'round'});
    addCrossWindowDressings(b, f, tc - 0.82, tc + 0.82, 4.10, 7.10, 0.28, {mullions: 1, transomFrac: 0.65, arch: 'segmental', corbels: true, jambQuoins: true});
    addCrossWindowDressings(b, f, tc - 0.86, tc + 0.86, 9.20, 12.65, 0.28, {mullions: 1, transomFrac: 0.66, arch: 'flat-voussoir', jambQuoins: true});
  }

  addCornerQuoins(b, f, 1.08, EAVES - 0.9, isSE, !isSE);
  addBracketedCornice(b, f, EAVES, 0, L, 1.05);
  const cornerPt = isSE ? toWorld(f, 0.45, 0, -0.35) : toWorld(f, L - 0.45, 0, -0.35);
  addObeliskFinial(b, cornerPt[0], cornerPt[2], EAVES + 0.05, 0.85);
}

function buildFrontRisalit(b: BuildingTools) {
  const f = edgeFrame(12);
  const EAVES = 14.75, L = f.len, mid = L / 2;
  const tAxes = [1.95, mid, L - 1.95];

  const archOps: ArchOpening[] = [
    {t0: 1.55, t1: 2.35, y0: 1.25, y1: 2.65, depth: 0.28, arch: 0.5, segments: 4},
    {t0: L - 2.35, t1: L - 1.55, y0: 1.25, y1: 2.65, depth: 0.28, arch: 0.5, segments: 4},
    {t0: tAxes[0] - 0.82, t1: tAxes[0] + 0.82, y0: 4.10, y1: 7.10, depth: 0.28, arch: 0},
    {t0: tAxes[2] - 0.82, t1: tAxes[2] + 0.82, y0: 4.10, y1: 7.10, depth: 0.28, arch: 0},
    {t0: mid - 0.92, t1: mid + 0.92, y0: 3.20, y1: 6.35, depth: 0.44, arch: 0.5, segments: 5},
    {t0: tAxes[0] - 0.88, t1: tAxes[0] + 0.88, y0: 9.20, y1: 12.65, depth: 0.28, arch: 0},
    {t0: tAxes[1] - 0.88, t1: tAxes[1] + 0.88, y0: 9.20, y1: 12.65, depth: 0.28, arch: 0},
    {t0: tAxes[2] - 0.88, t1: tAxes[2] + 0.88, y0: 9.20, y1: 12.65, depth: 0.28, arch: 0},
  ];
  const aw = archOpeningWall(L, 0.0, EAVES, archOps);
  addWallTris(b, f, aw.face, 'brick');
  for (const r of aw.reveals) addWallTris(b, f, r, 'brick');
  for (let i = 0; i < aw.backs.length; i++) {
    addWallTris(b, f, aw.backs[i], i === 4 ? 'dark' : 'glass');
  }
  // Portal double door + glazed fanlight cleanly inside reveal (o = -0.34..-0.22, well clear of -0.44 back)
  wallBox(b, f, mid - 0.80, mid + 0.80, 5.42, 5.56, -0.32, -0.20, 'red');
  wallBox(b, f, mid - 0.72, mid + 0.72, 5.58, 6.12, -0.34, -0.24, 'glass');
  wallBox(b, f, mid - 0.80, mid - 0.04, 3.22, 5.40, -0.32, -0.20, 'red');
  wallBox(b, f, mid + 0.04, mid + 0.80, 3.22, 5.40, -0.32, -0.20, 'red');

  wallBox(b, f, 0.0, L, 0.0, 0.84, -0.02, 0.12, 'concrete');
  wallBox(b, f, 0.0, L, 0.85, 1.02, -0.02, 0.16, 'stone');
  wallBox(b, f, 0.0, L, 3.15, 3.45, -0.02, 0.16, 'stone');
  wallBox(b, f, 0.0, L, 8.20, 8.58, -0.02, 0.20, 'stone');

  // 4 Monumental Rusticated Sandstone Pilasters (non-overlapping alternating stone/brick blocks!)
  const pilTs = [0.42, 3.56, L - 3.56, L - 0.42];
  for (const pt of pilTs) {
    wallBox(b, f, pt - 0.34, pt + 0.34, 8.05, 8.19, -0.02, 0.30, 'stone');
    for (let k = 0; k < 7; k++) {
      const y0 = 8.60 + k * 0.70;
      wallBox(b, f, pt - 0.31, pt + 0.31, y0, y0 + 0.34, -0.02, 0.24, 'stone');
      if (k < 6) wallBox(b, f, pt - 0.26, pt + 0.26, y0 + 0.35, y0 + 0.69, -0.02, 0.15, 'brick');
    }
    wallBox(b, f, pt - 0.36, pt + 0.36, 13.52, 13.92, -0.02, 0.30, 'stone');
    if (pt < 1.0 || pt > L - 1.0) {
      for (let y = 3.50; y < 8.00; y += 0.80) {
        wallBox(b, f, pt - 0.31, pt + 0.31, y, y + 0.34, -0.02, 0.20, 'stone');
      }
    }
  }

  // Main Portal Surround: paired sandstone columns, entablature, sculptural pediment & flanking lanterns
  wallBox(b, f, mid - 1.48, mid - 1.06, 3.20, 6.54, -0.02, 0.38, 'stone');
  wallBox(b, f, mid + 1.06, mid + 1.48, 3.20, 6.54, -0.02, 0.38, 'stone');
  wallBox(b, f, mid - 1.68, mid + 1.68, 6.55, 7.16, -0.02, 0.46, 'stone');
  wallBox(b, f, mid - 1.82, mid + 1.82, 7.17, 7.36, -0.02, 0.56, 'white');
  wallBox(b, f, mid - 0.55, mid + 0.55, 7.37, 8.19, -0.02, 0.42, 'stone');
  wallBox(b, f, mid - 1.38, mid - 0.56, 7.37, 7.95, -0.02, 0.34, 'stone');
  wallBox(b, f, mid + 0.56, mid + 1.38, 7.37, 7.95, -0.02, 0.34, 'stone');
  for (const s of [-1, 1]) {
    const lt = mid + s * 1.72;
    wallBox(b, f, lt - 0.06, lt + 0.06, 5.15, 5.68, -0.02, 0.42, 'red');
    wallBox(b, f, lt - 0.16, lt + 0.16, 5.64, 6.24, 0.24, 0.56, 'dark');
    wallBox(b, f, lt - 0.20, lt + 0.20, 6.21, 6.38, 0.20, 0.60, 'dark');
  }

  for (const tc of [tAxes[0], tAxes[2]]) {
    addCrossWindowDressings(b, f, tc - 0.82, tc + 0.82, 4.10, 7.10, 0.28, {mullions: 1, transomFrac: 0.65, arch: 'segmental', corbels: true});
  }
  for (const tc of tAxes) {
    addCrossWindowDressings(b, f, tc - 0.88, tc + 0.88, 9.20, 12.65, 0.28, {mullions: 1, transomFrac: 0.66, arch: 'segmental'});
  }
  addBracketedCornice(b, f, EAVES, -0.06, L + 0.06, 0.95);

  // === GRAND DOUBLE-FLIGHT STONE BORDESTRAP STAIRCASE (zero coplanar overlaps!) ===
  const landY = 3.15, landDepth = 2.60;
  const landT0 = mid - 1.95, landT1 = mid + 1.95;
  const stairFrontF: WallFrame = {
    origin: [f.origin[0] + f.tangent[0] * landT0 + f.n[0] * landDepth, f.origin[1] + f.tangent[1] * landT0 + f.n[1] * landDepth],
    tangent: f.tangent, n: f.n, len: landT1 - landT0, yaw: f.yaw,
  };
  const gateW = 1.15, gateMid = (landT1 - landT0) / 2;
  const gateWall = archOpeningWall(landT1 - landT0, 0.0, landY - 0.22, [
    {t0: gateMid - gateW / 2, t1: gateMid + gateW / 2, y0: 0.05, y1: 2.25, depth: 0.30, arch: 0.5, segments: 4},
  ]);
  addWallTris(b, stairFrontF, gateWall.face, 'brick');
  for (const r of gateWall.reveals) addWallTris(b, stairFrontF, r, 'stone');
  for (const bk of gateWall.backs) addWallTris(b, stairFrontF, bk, 'dark');
  // Core mass stops cleanly below the stone cap (y = 0 .. landY - 0.23) and behind the gate reveal (o = 0.08 .. landDepth - 0.38)
  wallBox(b, f, landT0 + 0.02, landT1 - 0.02, 0.0, landY - 0.23, 0.08, landDepth - 0.38, 'brick');
  // Stone landing cap slab (y = landY - 0.22 .. landY)
  wallBox(b, f, landT0 - 0.06, landT1 + 0.06, landY - 0.22, landY, 0.04, landDepth + 0.08, 'stone');
  // Landing stone balustrade
  wallBox(b, f, landT0 - 0.08, landT0 + 0.42, landY + 0.01, landY + 1.15, landDepth - 0.45, landDepth + 0.08, 'stone');
  wallBox(b, f, landT1 - 0.42, landT1 + 0.08, landY + 0.01, landY + 1.15, landDepth - 0.45, landDepth + 0.08, 'stone');
  wallBox(b, f, landT0 + 0.43, landT1 - 0.43, landY + 0.92, landY + 1.08, landDepth - 0.30, landDepth + 0.02, 'stone');
  wallBox(b, f, landT0 + 0.43, landT1 - 0.43, landY + 0.01, landY + 0.18, landDepth - 0.30, landDepth + 0.02, 'stone');
  for (let k = 0; k < 7; k++) {
    const bt = landT0 + 0.65 + (k * (landT1 - landT0 - 1.30)) / 6;
    wallBox(b, f, bt - 0.09, bt + 0.09, landY + 0.19, landY + 0.91, landDepth - 0.22, landDepth - 0.06, 'stone');
  }
  // Symmetric left & right flights (8 steps each, cleanly stacked with zero overlap)
  const nSteps = 8, flightLen = 3.00;
  for (const dir of [-1, 1]) {
    const tTop = dir < 0 ? landT0 - 0.01 : landT1 + 0.01;
    const tBot = tTop + dir * flightLen;
    for (let s = 0; s < nSteps; s++) {
      const f0 = s / nSteps, f1 = (s + 1) / nSteps;
      const stA = tTop + dir * flightLen * f0;
      const stB = tTop + dir * flightLen * f1;
      const yStep = landY * (1 - f1);
      const tLo = Math.min(stA, stB) + 0.005, tHi = Math.max(stA, stB) - 0.005;
      wallBox(b, f, tLo, tHi, 0.0, Math.max(0.14, yStep + 0.12), 0.12, landDepth - 0.20, 'brick');
      wallBox(b, f, tLo, tHi, Math.max(0.15, yStep + 0.13), yStep + 0.24, 0.10, landDepth - 0.10, 'concrete');
      if (s % 2 === 0) {
        const tm = (tLo + tHi) / 2;
        wallBox(b, f, tm - 0.08, tm + 0.08, yStep + 0.25, yStep + 0.95, landDepth - 0.30, landDepth - 0.12, 'stone');
      }
      wallBox(b, f, tLo, tHi, yStep + 0.96, yStep + 1.12, landDepth - 0.34, landDepth - 0.08, 'stone');
    }
    const nt0 = dir < 0 ? tBot - 0.46 : tBot + 0.01;
    wallBox(b, f, nt0, nt0 + 0.45, 0.0, 1.35, landDepth - 0.44, landDepth + 0.06, 'stone');
  }

  // === 4-STEP CENTRAL NEO-RENAISSANCE TRAPGEVEL + OBELISKS + STATUE ===
  addSteppedGable(
    b, f, mid, 9.6, EAVES + 0.04,
    [17.65, 18.85, 20.05, 21.25],
    [6.8, 4.4, 2.2],
    [{t0: mid - 0.80, t1: mid + 0.80, y0: 15.55, y1: 17.50}],
    'brick', 'frame', 0.26,
  );
  for (const s of [-1, 1]) {
    wallBox(b, f, mid + s * 1.30 - 0.22, mid + s * 1.30 + 0.22, EAVES + 0.10, 19.8, -0.02, 0.18, 'stone');
  }
  for (const pt of [0.35, L - 0.35]) {
    const wp = toWorld(f, pt, 0, -0.25);
    addObeliskFinial(b, wp[0], wp[2], EAVES + 0.05, 1.15);
  }
  const apexW = toWorld(f, mid, 0, -0.22);
  worldCyl(b, apexW[0], apexW[2], 21.38, 21.98, 0.40, 0.34, 4, 'stone');
  worldCyl(b, apexW[0], apexW[2], 21.94, 22.92, 0.25, 0.17, 6, 'stone');
  const head = new T.SphereGeometry(0.16, 6, 4).translate(apexW[0], 23.02, apexW[2]);
  b.add(head, 'stone');
}

function buildMainSideFlank(b: BuildingTools, f: WallFrame, doorOnLeft: boolean) {
  const EAVES = 14.75, L = f.len;
  const tBays = [L * 0.20, L * 0.50, L * 0.80];

  const archOps: ArchOpening[] = [];
  const archIdx = doorOnLeft ? 2 : 0;
  archOps.push({t0: tBays[archIdx] - 0.82, t1: tBays[archIdx] + 0.82, y0: 1.05, y1: 2.75, depth: 0.28, arch: 0.5, segments: 4});
  archOps.push({t0: tBays[1] - 0.62, t1: tBays[1] + 0.62, y0: 0.15, y1: 2.65, depth: 0.30, arch: 0});
  for (const tc of tBays) {
    archOps.push({t0: tc - 0.82, t1: tc + 0.82, y0: 4.10, y1: 7.10, depth: 0.28, arch: 0});
    archOps.push({t0: tc - 0.86, t1: tc + 0.86, y0: 9.20, y1: 12.65, depth: 0.28, arch: 0});
  }
  const aw = archOpeningWall(L, 0.0, EAVES, archOps);
  addWallTris(b, f, aw.face, 'brick');
  for (const r of aw.reveals) addWallTris(b, f, r, 'brick');
  for (let i = 0; i < aw.backs.length; i++) {
    addWallTris(b, f, aw.backs[i], i === 1 ? 'dark' : 'glass');
  }

  wallBox(b, f, 0.0, L, 0.0, 0.84, -0.02, 0.12, 'concrete');
  wallBox(b, f, 0.0, L, 0.85, 1.02, -0.02, 0.16, 'stone');
  wallBox(b, f, 0.0, L, 3.15, 3.45, -0.02, 0.16, 'stone');
  wallBox(b, f, 0.0, L, 8.20, 8.55, -0.02, 0.18, 'stone');
  const panelIdx = doorOnLeft ? 0 : 2;
  wallBox(b, f, tBays[panelIdx] - 0.90, tBays[panelIdx] + 0.90, 1.08, 2.45, -0.02, 0.10, 'stone');

  addSpeklagen(b, f, 0, L, [1.55, 2.25, 4.95, 6.25, 10.15, 11.65], archOps, 0.20, 0.095, 'stone');
  addCornerQuoins(b, f, 1.08, EAVES - 0.9, true, true);

  addCrossWindowDressings(b, f, tBays[archIdx] - 0.82, tBays[archIdx] + 0.82, 1.05, 2.75, 0.28, {mullions: 1, transomFrac: 0.52, arch: 'round'});
  for (const tc of tBays) {
    addCrossWindowDressings(b, f, tc - 0.82, tc + 0.82, 4.10, 7.10, 0.28, {mullions: 1, transomFrac: 0.65, arch: 'segmental', corbels: true, jambQuoins: true});
    addCrossWindowDressings(b, f, tc - 0.86, tc + 0.86, 9.20, 12.65, 0.28, {mullions: 1, transomFrac: 0.66, arch: 'flat-voussoir', jambQuoins: true});
  }
  addBracketedCornice(b, f, EAVES, 0, L, 1.05);

  addSteppedGable(
    b, f, L / 2, 4.6, EAVES + 0.04,
    [18.10, 19.35, 20.55],
    [3.2, 1.8],
    [{t0: L / 2 - 0.72, t1: L / 2 + 0.72, y0: 15.55, y1: 17.95}],
    'brick', 'frame', 0.26,
  );
  wallBox(b, f, L / 2 - 2.20, L / 2 + 2.20, EAVES + 0.04, 18.08, -2.8, -0.64, 'slate');
  const topW = toWorld(f, L / 2, 0, -0.25);
  worldCyl(b, topW[0], topW[2], 20.68, 21.45, 0.15, 0.04, 5, 'stone');
}

function buildMainRearWall(b: BuildingTools) {
  const f = edgeFrame(7);
  const EAVES = 14.75, L = f.len;
  const tBays = [2.2, 5.25, 8.3];
  const ops: HoledOpening[] = [];
  for (const tc of tBays) {
    ops.push({t0: tc - 0.72, t1: tc + 0.72, y0: 0.90, y1: 2.65, depth: 0.26});
    ops.push({t0: tc - 0.78, t1: tc + 0.78, y0: 4.10, y1: 7.05, depth: 0.28});
    ops.push({t0: tc - 0.80, t1: tc + 0.80, y0: 9.20, y1: 12.55, depth: 0.28});
  }
  const hw = holedWall(L, 0.0, EAVES, ops);
  addWallQuads(b, f, hw.face, 'brick');
  for (const r of hw.reveals) addWallQuads(b, f, r, 'brick');
  addWallQuads(b, f, hw.backs, 'glass');

  wallBox(b, f, 0.0, L, 0.0, 0.80, -0.02, 0.10, 'concrete');
  addSpeklagen(b, f, 0, L, [3.20, 5.10, 6.30, 8.30, 10.20, 11.65], ops, 0.20, 0.095, 'stone');
  for (const tc of tBays) {
    addCrossWindowDressings(b, f, tc - 0.72, tc + 0.72, 0.90, 2.65, 0.26, {mullions: 1, transomFrac: 0.5});
    addCrossWindowDressings(b, f, tc - 0.78, tc + 0.78, 4.10, 7.05, 0.28, {mullions: 1, transomFrac: 0.65, arch: 'segmental'});
    addCrossWindowDressings(b, f, tc - 0.80, tc + 0.80, 9.20, 12.55, 0.28, {mullions: 1, transomFrac: 0.66, arch: 'flat-voussoir'});
  }
  addBracketedCornice(b, f, EAVES, 0, L, 1.05);
}

function buildMainRoofAndClockTower(b: BuildingTools) {
  const EAVES = 14.75, RIDGE = 22.30;
  const p0: [number, number] = [19.65, 0.68];
  const p1: [number, number] = [6.46, -18.88];
  const p2: [number, number] = [-3.94, -12.02];
  const p3: [number, number] = [9.43, 7.63];
  // Inset hipped roof 0.70 m behind cornice/gables so roof slope never pierces gable windows!
  addHippedRoof(b, [p0, p1, p2, p3], EAVES, RIDGE, 5.2, 'slate', 0.70);
  worldPolyCap(b, [[15.96, -4.89], [16.36, -5.14], [10.43, -13.88], [10.00, -13.58]], EAVES - 0.08, 'slate', true);

  // Spire dormers placed cleanly proud of the hipped roof slope (oRoof(y) = -0.70 - (y - 14.75) * 0.732)
  const fSEWing = edgeFrame(10);
  addSpireDormer(b, fSEWing, 3.0, 15.10, -0.78, 0.95);
  addSpireDormer(b, fSEWing, 4.7, 17.50, -2.32, 0.82);
  const fNWWing = edgeFrame(14);
  addSpireDormer(b, fNWWing, 3.4, 15.10, -0.78, 0.95);
  addSpireDormer(b, fNWWing, 1.7, 17.50, -2.32, 0.82);
  const fRear = edgeFrame(7);
  addSpireDormer(b, fRear, 2.2, 15.10, -0.78, 0.90);
  addSpireDormer(b, fRear, 5.2, 17.60, -2.38, 0.80);
  addSpireDormer(b, fRear, 8.2, 15.10, -0.78, 0.90);

  // === MULTI-TIER OCTAGONAL NEO-RENAISSANCE CLOCK TOWER / BELFRY ===
  // Aligned to frontYaw + pi/8 so the 4 cardinal flat octagon facets face NE, SE, SW, NW (perpendicular to Amsteldijk front!)
  const tx = 8.30, tz = -5.50;
  const frontYaw = Math.atan2(0.83, -0.55);
  const octRot = frontYaw + Math.PI / 8;
  worldCyl(b, tx, tz, 20.2, 24.08, 2.15, 2.00, 8, 'slate', octRot);
  worldCyl(b, tx, tz, 24.04, 24.40, 2.10, 2.55, 8, 'white', octRot);
  worldCyl(b, tx, tz, 24.36, 24.60, 2.55, 2.55, 8, 'stone', octRot);
  for (let i = 0; i < 8; i++) {
    const ang = octRot + (i * Math.PI * 2) / 8;
    worldCyl(b, tx + Math.cos(ang) * 2.28, tz + Math.sin(ang) * 2.28, 24.56, 25.35, 0.10, 0.10, 4, 'white', octRot);
  }
  worldCyl(b, tx, tz, 25.32, 25.48, 2.44, 2.44, 8, 'white', octRot);
  // Octagonal belfry & clock stage (R = 1.70 m -> flat facet apothem = 1.571 m)
  worldCyl(b, tx, tz, 24.56, 28.58, 1.70, 1.70, 8, 'white', octRot);
  for (let i = 0; i < 8; i++) {
    const ang = octRot + (i * Math.PI * 2) / 8;
    worldCyl(b, tx + Math.cos(ang) * 1.78, tz + Math.sin(ang) * 1.78, 25.44, 28.58, 0.11, 0.10, 4, 'stone', octRot);
  }
  // Dark recessed bell-chamber openings on all 8 facets below the clock dials (y = 25.55..26.52 m)
  for (let i = 0; i < 8; i++) {
    const ang = frontYaw + (i * Math.PI) / 4;
    const nx = Math.sin(ang), nz = Math.cos(ang);
    const bf = makeFrame(
      [tx + nx * 1.57 - nz * 0.42, tz + nz * 1.57 + nx * 0.42],
      [tx + nx * 1.57 + nz * 0.42, tz + nz * 1.57 - nx * 0.42],
    );
    wallBox(b, bf, 0.10, 0.74, 25.56, 26.48, 0.01, 0.08, 'dark');
  }
  // 4 gilded clock bezels + dark dials + golden hands mounted cleanly proud of the 4 cardinal flat facets (apothem 1.57 m)
  for (let k = 0; k < 4; k++) {
    const ang = frontYaw + (k * Math.PI) / 2;
    const nx = Math.sin(ang), nz = Math.cos(ang);
    const cf = makeFrame(
      [tx + nx * 1.57 - nz * 0.6, tz + nz * 1.57 + nx * 0.6],
      [tx + nx * 1.57 + nz * 0.6, tz + nz * 1.57 - nx * 0.6],
    );
    const bezel = new T.CylinderGeometry(0.56, 0.56, 0.12, 10);
    bezel.rotateX(Math.PI / 2);
    bezel.rotateY(ang);
    bezel.translate(tx + nx * 1.62, 27.32, tz + nz * 1.62);
    b.add(bezel, 'gold');
    const dial = new T.CylinderGeometry(0.46, 0.46, 0.08, 10);
    dial.rotateX(Math.PI / 2);
    dial.rotateY(ang);
    dial.translate(tx + nx * 1.70, 27.32, tz + nz * 1.70);
    b.add(dial, 'dark');
    // Golden hands (10:10) proud of dial face
    wallBox(b, cf, 0.56, 0.64, 27.30, 27.68, 0.16, 0.21, 'gold');
    wallBox(b, cf, 0.62, 0.90, 27.28, 27.36, 0.16, 0.21, 'gold');
  }
  worldCyl(b, tx, tz, 28.54, 29.06, 1.72, 2.32, 8, 'white', octRot);
  worldCyl(b, tx, tz, 29.02, 29.24, 2.32, 1.85, 8, 'slate', octRot);
  worldCyl(b, tx, tz, 29.20, 30.06, 1.85, 1.30, 8, 'slate', octRot);
  worldCyl(b, tx, tz, 30.02, 30.78, 1.30, 0.92, 8, 'slate', octRot);
  worldCyl(b, tx, tz, 30.74, 30.94, 1.12, 1.12, 8, 'white', octRot);
  worldCyl(b, tx, tz, 30.90, 31.90, 0.58, 0.58, 8, 'dark', octRot);
  for (let i = 0; i < 8; i++) {
    const ang = octRot + (i * Math.PI * 2) / 8;
    worldCyl(b, tx + Math.cos(ang) * 0.95, tz + Math.sin(ang) * 0.95, 30.90, 31.90, 0.08, 0.08, 4, 'white', octRot);
  }
  worldCyl(b, tx, tz, 31.86, 32.10, 1.16, 0.96, 8, 'white', octRot);
  worldCyl(b, tx, tz, 32.06, 32.76, 0.96, 0.14, 8, 'slate', octRot);
  worldCyl(b, tx, tz, 32.70, 33.50, 0.07, 0.02, 4, 'gold', octRot);
  const finialOrb = new T.SphereGeometry(0.18, 6, 4).translate(tx, 32.90, tz);
  b.add(finialOrb, 'gold');
}

function buildConnectingWing(b: BuildingTools) {
  const EAVES = 13.50;
  const f17 = edgeFrame(17);
  const L17 = f17.len;
  const ops17: HoledOpening[] = [
    {t0: 1.5, t1: 2.3, y0: 0.75, y1: 2.25, depth: 0.26},
    {t0: 2.8, t1: 3.6, y0: 0.75, y1: 2.25, depth: 0.26},
    {t0: 5.0, t1: 5.8, y0: 0.75, y1: 2.25, depth: 0.26},
    {t0: 6.4, t1: 7.2, y0: 0.75, y1: 2.25, depth: 0.26},
    {t0: 7.8, t1: 8.6, y0: 0.75, y1: 2.25, depth: 0.26},
    {t0: 11.4, t1: 12.4, y0: 0.75, y1: 2.25, depth: 0.26},
    {t0: 1.6, t1: 3.6, y0: 3.90, y1: 6.85, depth: 0.28},
    {t0: 5.8, t1: 8.4, y0: 3.90, y1: 6.85, depth: 0.28},
    {t0: 11.2, t1: 12.9, y0: 3.90, y1: 6.85, depth: 0.28},
    {t0: 1.4, t1: 2.45, y0: 8.65, y1: 11.80, depth: 0.28},
    {t0: 2.95, t1: 4.00, y0: 8.65, y1: 11.80, depth: 0.28},
    {t0: 5.8, t1: 8.4, y0: 8.65, y1: 11.80, depth: 0.28},
    {t0: 11.2, t1: 12.9, y0: 8.65, y1: 11.80, depth: 0.28},
  ];
  const hw17 = holedWall(L17, 0.0, EAVES, ops17);
  addWallQuads(b, f17, hw17.face, 'brick');
  for (const r of hw17.reveals) addWallQuads(b, f17, r, 'brick');
  addWallQuads(b, f17, hw17.backs, 'glass');

  wallBox(b, f17, 0.0, L17, 0.0, 0.65, -0.02, 0.10, 'concrete');
  wallBox(b, f17, 0.0, L17, 2.75, 3.05, -0.02, 0.16, 'stone');
  wallBox(b, f17, 0.0, L17, 7.75, 8.05, -0.02, 0.16, 'stone');
  addSpeklagen(b, f17, 0, L17, [1.50, 4.90, 6.00, 9.65, 11.00], ops17, 0.20, 0.095, 'stone');
  for (const o of ops17) {
    const isBase = o.y1 < 3.0;
    const isTriple = o.t1 - o.t0 > 2.2;
    addCrossWindowDressings(b, f17, o.t0, o.t1, o.y0, o.y1, o.depth, {
      mullions: isBase ? 0 : isTriple ? 2 : 1,
      transomFrac: isBase ? 0.55 : 0.65,
      arch: isBase ? 'none' : o.y0 < 6.0 ? 'segmental' : 'none',
    });
  }
  addBracketedCornice(b, f17, EAVES, 0, L17, 1.50);
  addSpireDormer(b, f17, 4.8, 13.75, -0.68, 0.85);
  addSpireDormer(b, f17, 11.5, 13.75, -0.68, 0.85);

  // Close the SW end wall of the connecting wing (RING[18] -> RING[3], y = 8.95..13.50 m) above the lower glass atrium roof,
  // with cut-in upper window (clear of the recessed glass clerestory) & stepped brick end parapet (seen in w01-325.jpg)!
  const fSWEnd = makeFrame(RING[18], RING[3]);
  const swOps: HoledOpening[] = [
    {t0: 1.5, t1: 2.8, y0: 9.60, y1: 12.10, depth: 0.24},
  ];
  const hwSW = holedWall(fSWEnd.len, 8.95, EAVES, swOps);
  addWallQuads(b, fSWEnd, hwSW.face, 'brick');
  for (const r of hwSW.reveals) addWallQuads(b, fSWEnd, r, 'brick');
  addWallQuads(b, fSWEnd, hwSW.backs, 'glass');
  addSpeklagen(b, fSWEnd, 0, fSWEnd.len, [9.50, 10.80, 12.20], swOps, 0.20, 0.095, 'stone');
  for (const o of swOps) addCrossWindowDressings(b, fSWEnd, o.t0, o.t1, o.y0, o.y1, o.depth, {mullions: 1, transomFrac: 0.62});
  // Stepped brick parapet crown at the SW end of the connecting wing (y = 13.50..15.60 m)
  wallBox(b, fSWEnd, 0.0, fSWEnd.len, EAVES, EAVES + 0.70, -0.55, 0.0, 'brick');
  wallBox(b, fSWEnd, 0.0, fSWEnd.len * 0.75, EAVES + 0.71, EAVES + 1.40, -0.55, 0.0, 'brick');
  wallBox(b, fSWEnd, 0.0, fSWEnd.len * 0.45, EAVES + 1.41, EAVES + 2.10, -0.55, 0.0, 'brick');
  wallBox(b, fSWEnd, -0.04, fSWEnd.len * 0.45 + 0.04, EAVES + 2.11, EAVES + 2.24, -0.58, 0.12, 'stone');

  const f4 = edgeFrame(4);
  const L4 = f4.len;
  const ops4: HoledOpening[] = [
    {t0: 0.6, t1: 3.4, y0: 0.25, y1: 3.05, depth: 0.24},
    {t0: 3.8, t1: 6.6, y0: 0.25, y1: 3.05, depth: 0.24},
    {t0: 7.0, t1: 9.8, y0: 0.25, y1: 3.05, depth: 0.24},
    {t0: 10.2, t1: 12.4, y0: 0.25, y1: 3.05, depth: 0.24},
    {t0: 1.4, t1: 3.0, y0: 4.10, y1: 7.05, depth: 0.28},
    {t0: 4.0, t1: 5.6, y0: 4.10, y1: 7.05, depth: 0.28},
    {t0: 7.6, t1: 9.2, y0: 4.10, y1: 7.05, depth: 0.28},
    {t0: 1.4, t1: 3.0, y0: 8.90, y1: 12.10, depth: 0.28},
    {t0: 4.0, t1: 5.6, y0: 8.90, y1: 12.10, depth: 0.28},
    {t0: 7.6, t1: 9.2, y0: 8.90, y1: 12.10, depth: 0.28},
  ];
  const hw4 = holedWall(L4, 0.0, EAVES, ops4);
  addWallQuads(b, f4, hw4.face, 'brick');
  for (const r of hw4.reveals) addWallQuads(b, f4, r, 'brick');
  addWallQuads(b, f4, hw4.backs, 'glass');

  wallBox(b, f4, 0.0, L4, 3.08, 3.42, -0.02, 0.34, 'dark');
  for (const mt of [0.4, 2.0, 3.6, 5.2, 6.8, 8.4, 10.0, 11.4, 12.6]) {
    wallBox(b, f4, mt - 0.06, mt + 0.06, 0.0, 3.07, -0.02, 0.22, 'dark');
  }
  addSpeklagen(b, f4, 0, L4, [4.85, 6.10, 8.10, 9.85, 11.20], ops4, 0.20, 0.095, 'stone');
  for (const o of ops4.slice(4)) {
    addCrossWindowDressings(b, f4, o.t0, o.t1, o.y0, o.y1, o.depth, {mullions: 1, transomFrac: 0.65, arch: 'flat-voussoir'});
  }
  addBracketedCornice(b, f4, EAVES, 0, L4, 1.05);

  // Tall Cylindrical Banded Brick Chimney (w05-146)
  const chimW = toWorld(f4, 6.6, 0, 0.34);
  worldCyl(b, chimW[0], chimW[2], 3.43, 17.34, 0.60, 0.54, 8, 'brick');
  for (let y = 4.3; y <= 16.3; y += 1.20) {
    worldCyl(b, chimW[0], chimW[2], y, y + 0.28, 0.65, 0.65, 8, 'stone');
  }
  worldCyl(b, chimW[0], chimW[2], 17.35, 17.65, 0.72, 0.66, 8, 'stone');

  const f5 = edgeFrame(5);
  const ops5: HoledOpening[] = [
    {t0: 1.2, t1: 2.8, y0: 4.10, y1: 7.00, depth: 0.26},
    {t0: 1.2, t1: 2.8, y0: 8.90, y1: 12.00, depth: 0.26},
  ];
  const hw5 = holedWall(f5.len, 0.0, EAVES, ops5);
  addWallQuads(b, f5, hw5.face, 'brick');
  for (const r of hw5.reveals) addWallQuads(b, f5, r, 'brick');
  addWallQuads(b, f5, hw5.backs, 'glass');
  addSpeklagen(b, f5, 0, f5.len, [3.2, 5.1, 8.1, 10.2, 11.4], ops5, 0.20, 0.095, 'stone');
  for (const o of ops5) addCrossWindowDressings(b, f5, o.t0, o.t1, o.y0, o.y1, o.depth, {mullions: 1, transomFrac: 0.65});
  addBracketedCornice(b, f5, EAVES, 0, f5.len, 1.0);

  const f6 = edgeFrame(6);
  const ops6: HoledOpening[] = [
    {t0: 0.65, t1: 1.75, y0: 4.10, y1: 7.00, depth: 0.26},
    {t0: 0.65, t1: 1.75, y0: 8.90, y1: 12.00, depth: 0.26},
  ];
  const hw6 = holedWall(f6.len, 0.0, EAVES, ops6);
  addWallQuads(b, f6, hw6.face, 'brick');
  for (const r of hw6.reveals) addWallQuads(b, f6, r, 'brick');
  addWallQuads(b, f6, hw6.backs, 'glass');
  addSpeklagen(b, f6, 0, f6.len, [3.2, 5.1, 8.1, 10.2, 11.4], ops6, 0.20, 0.095, 'stone');
  for (const o of ops6) addCrossWindowDressings(b, f6, o.t0, o.t1, o.y0, o.y1, o.depth, {mullions: 0, transomFrac: 0.65});
  addBracketedCornice(b, f6, EAVES, 0.08, f6.len - 0.08, 1.2);

  // Connecting wing roof: single clean hipped slate roof over NW half + flat slate deck over SE courtyard at EAVES
  worldPolyCap(b, [RING[4], RING[5], RING[6], RING[7], [1.60, -4.40], [-11.50, 4.40], RING[3]], EAVES, 'slate', true);
  addHippedRoof(b, [
    [-3.70, -11.68], [-16.89, -2.79], [-11.50, 4.40], [1.60, -4.40],
  ], EAVES, 17.65, 2.4, 'slate', 0.45);
  wallBox(b, f4, 9.0, L4 - 0.05, EAVES + 0.92, EAVES + 1.02, -0.15, -0.05, 'dark');
  for (let t = 9.1; t <= L4 - 0.15; t += 0.85) {
    wallBox(b, f4, t - 0.03, t + 0.03, EAVES - 0.02, EAVES + 0.94, -0.14, -0.06, 'dark');
  }
}

function buildGlassAtrium(b: BuildingTools) {
  const H_LOW = 9.00, H_HIGH = 17.00;
  for (const eIdx of [19, 20]) {
    const f = edgeFrame(eIdx);
    const L = f.len;
    const cols = eIdx === 19 ? 6 : 5;
    const rows = 3;
    const cw = (L - 0.30) / cols;
    const rh = (H_LOW - 0.50) / rows;
    const ops: HoledOpening[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ops.push({
          t0: 0.15 + c * cw + 0.07,
          t1: 0.15 + (c + 1) * cw - 0.07,
          y0: 0.18 + r * rh + 0.07,
          y1: 0.18 + (r + 1) * rh - 0.07,
          depth: 0.20,
        });
      }
    }
    const hw = holedWall(L, 0.0, H_LOW, ops);
    addWallQuads(b, f, hw.face, 'dark');
    for (const rv of hw.reveals) addWallQuads(b, f, rv, 'dark');
    addWallQuads(b, f, hw.backs, 'glass');
    // Proud dark steel curtain-wall mullions strictly inside [0.05..L-0.05] x [0.0..H_LOW] (zero overhang!)
    for (let c = 1; c < cols; c++) {
      const tm = 0.15 + c * cw;
      wallBox(b, f, tm - 0.05, tm + 0.05, 0.05, H_LOW - 0.05, -0.02, 0.10, 'dark');
    }
    for (let r = 1; r < rows; r++) {
      const ym = 0.18 + r * rh;
      wallBox(b, f, 0.06, L - 0.06, ym - 0.06, ym + 0.06, -0.02, 0.10, 'dark');
    }
  }
  worldPolyCap(b, [RING[18], RING[19], RING[20], RING[21], RING[2], RING[3]], H_LOW - 0.05, 'slate', true);

  // Recessed upper glass clerestory (y = 9.00..17.00 m)
  const pA: [number, number] = [-15.2, -0.2];
  const pB: [number, number] = [-21.0, 3.8];
  const pC: [number, number] = [-18.8, 9.2];
  const pD: [number, number] = [-12.8, 5.2];
  const clEdges: [[number, number], [number, number]][] = [[pA, pB], [pB, pC], [pC, pD], [pD, pA]];
  for (const [a, c] of clEdges) {
    const cf = makeFrame(a, c);
    const cols = Math.max(3, Math.round(cf.len / 1.6));
    const cw = (cf.len - 0.24) / cols;
    const ops: HoledOpening[] = [];
    for (let r = 0; r < 2; r++) {
      for (let k = 0; k < cols; k++) {
        ops.push({
          t0: 0.12 + k * cw + 0.06,
          t1: 0.12 + (k + 1) * cw - 0.06,
          y0: H_LOW + 0.20 + r * 3.70,
          y1: H_LOW + 3.65 + r * 3.70,
          depth: 0.18,
        });
      }
    }
    const hw = holedWall(cf.len, H_LOW, H_HIGH, ops);
    addWallQuads(b, cf, hw.face, 'dark');
    for (const rv of hw.reveals) addWallQuads(b, cf, rv, 'dark');
    addWallQuads(b, cf, hw.backs, 'glass');
  }
  worldPolyCap(b, [pA, pB, pC, pD], H_HIGH, 'slate', true);
}

function buildArchiveFacade(
  b: BuildingTools, edgeIdx: number,
  colTs: number[], colW: number,
  opts: {hasBasementDoors?: number[]; blindBasement?: boolean; hasGable?: boolean; gableW?: number},
) {
  const f = edgeFrame(edgeIdx);
  const EAVES = 14.15, L = f.len;
  const depth = 0.26;

  const tierYs: [number, number][] = [
    [3.45, 5.40],
    [5.85, 7.70],
    [8.75, 10.55],
    [11.15, 12.85],
  ];
  const ops: HoledOpening[] = [];
  const isDoorFlags: boolean[] = [];
  const isBlindFlags: boolean[] = [];

  for (let i = 0; i < colTs.length; i++) {
    const tc = colTs[i];
    const isDoor = opts.hasBasementDoors?.includes(i) ?? false;
    const isBlind = !isDoor && (opts.blindBasement ?? false);
    ops.push({
      t0: tc - colW / 2, t1: tc + colW / 2,
      y0: isDoor ? 0.08 : 0.72, y1: 2.30,
      depth: isBlind ? 0.16 : 0.28,
    });
    isDoorFlags.push(isDoor);
    isBlindFlags.push(isBlind);
  }
  for (const [y0, y1] of tierYs) {
    for (const tc of colTs) {
      ops.push({t0: tc - colW / 2, t1: tc + colW / 2, y0, y1, depth});
      isDoorFlags.push(false);
      isBlindFlags.push(false);
    }
  }

  const hw = holedWall(L, 0.0, EAVES, ops);
  addWallQuads(b, f, hw.face, 'greyBrick');
  for (const r of hw.reveals) addWallQuads(b, f, r, 'greyBrick');
  for (let i = 0; i < hw.backs.length; i++) {
    const col = isBlindFlags[i] ? 'brick' : isDoorFlags[i] ? 'dark' : 'glass';
    addWallQuads(b, f, [hw.backs[i]], col);
  }

  wallBox(b, f, 0.0, L, 0.0, 0.65, -0.02, 0.12, 'concrete');
  wallBox(b, f, 0.0, L, 2.72, 3.04, -0.02, 0.22, 'stone');
  wallBox(b, f, 0.0, L, 8.05, 8.40, -0.02, 0.22, 'stone');
  addSpeklagen(b, f, 0, L, [1.55, 4.35, 6.75, 9.60, 12.00], ops, 0.20, 0.095, 'stone');
  addCornerQuoins(b, f, 0.72, EAVES - 0.85, true, true);

  // Clean recessed cross-mullions inside the deep 34 cm reveals (o = -0.25..-0.17, 9 cm clear of glass and 17 cm behind wall!)
  for (let i = 0; i < ops.length; i++) {
    const o = ops[i];
    if (isBlindFlags[i]) {
      wallBox(b, f, o.t0 - 0.04, o.t1 + 0.04, o.y1 + 0.03, o.y1 + 0.28, -0.02, 0.10, 'red');
      continue;
    }
    const oF0 = -o.depth + 0.09, oF1 = -o.depth + 0.17;
    if (o.y0 > 3.0) {
      const tm = (o.t0 + o.t1) / 2, ym = (o.y0 + o.y1) / 2;
      wallBox(b, f, tm - 0.035, tm + 0.035, o.y0 + 0.02, o.y1 - 0.02, oF0, oF1, 'bronze');
      wallBox(b, f, o.t0 + 0.02, o.t1 - 0.02, ym - 0.035, ym + 0.035, oF0, oF1, 'bronze');
    } else {
      wallBox(b, f, o.t0 - 0.04, o.t1 + 0.04, o.y1 + 0.03, o.y1 + 0.28, -0.02, 0.10, 'red');
    }
  }
  // Terracotta spandrels & carved stone cartouches recessed neatly between the deep brick piers
  const isStreetArchive = edgeIdx === 22 || edgeIdx === 0;
  for (const tc of colTs) {
    wallBox(b, f, tc - colW / 2, tc + colW / 2, 5.44, 5.81, -0.16, -0.06, 'red');
    wallBox(b, f, tc - colW / 2, tc + colW / 2, 10.59, 11.11, -0.16, -0.06, 'red');
    if (isStreetArchive) {
      wallBox(b, f, tc - colW * 0.26, tc + colW * 0.26, 10.70, 11.00, -0.05, 0.06, 'stone');
      wallBox(b, f, tc - colW / 2 - 0.02, tc + colW / 2 + 0.02, 12.88, 13.22, 0.0, 0.10, 'red');
    }
  }

  addBracketedCornice(b, f, EAVES, 0, L, 1.05);

  if (opts.hasGable) {
    const gw = opts.gableW ?? 5.6;
    const mid = L / 2;
    addSteppedGable(
      b, f, mid, gw, EAVES + 0.04,
      [15.55, 16.45, 17.35, 18.25],
      [gw * 0.72, gw * 0.48, gw * 0.24],
      [
        {t0: mid - 0.85, t1: mid - 0.12, y0: 14.42, y1: 15.42},
        {t0: mid + 0.12, t1: mid + 0.85, y0: 14.42, y1: 15.42},
      ],
      'greyBrick', 'bronze', 0.24,
    );
  }
}

function buildShortJogEdges(b: BuildingTools) {
  const shortEdges: [number, number, string][] = [
    [2, 14.15, 'greyBrick'],
    [11, 14.75, 'brick'],
    [13, 14.75, 'brick'],
    [16, 14.75, 'brick'],
    [18, 13.50, 'brick'],
    [21, 14.15, 'greyBrick'],
  ];
  for (const [idx, topY, col] of shortEdges) {
    const f = edgeFrame(idx);
    const hw = holedWall(f.len, 0.0, topY, []);
    addWallQuads(b, f, hw.face, col);
    wallBox(b, f, 0, f.len, 0.0, 0.84, -0.02, 0.10, 'concrete');
    addSpeklagen(b, f, 0, f.len, [3.2, 5.0, 8.2, 10.2, 11.7], [], 0.20, 0.095, 'stone');
  }
}

export function buildRaadhuisNieuwerAmstel(_w: number, _d: number, b: BuildingTools) {
  // === Zone A: Below-ground bluestone foundation skirt (-1.0..0.0 m) ===
  for (let i = 0; i < RING.length; i++) {
    if (i === 8 || i === 9) continue; // replaced by unified chord RING[8]->RING[10] matching SE main flank
    const f = edgeFrame(i);
    const hw = holedWall(f.len, -1.0, 0.0, []);
    addWallQuads(b, f, hw.face, 'concrete');
  }
  const fSESkirt = makeFrame(RING[8], RING[10]);
  addWallQuads(b, fSESkirt, holedWall(fSESkirt.len, -1.0, 0.0, []).face, 'concrete');
  worldPolyCap(b, RING, -1.0, 'concrete', false);

  // === Zone B: Main Town Hall (Raadhuis van Nieuwer-Amstel, 1889-1892) ===
  buildFrontWing(b, 10, true);
  buildFrontRisalit(b);
  buildFrontWing(b, 14, false);

  const fSE = makeFrame(RING[8], RING[10]);
  buildMainSideFlank(b, fSE, false);
  buildMainSideFlank(b, edgeFrame(15), true);
  buildMainRearWall(b);
  buildMainRoofAndClockTower(b);

  // === Zone C: Middle Connecting Wing ===
  buildConnectingWing(b);

  // === Zone D: Modern Two-Tier Glass Atrium Link ===
  buildGlassAtrium(b);

  // === Zone E: 1914 Archiefbewaarplaats Depot Wing ===
  const longArchiveTs = [1.45, 3.65, 4.85, 6.05, 7.80, 9.00, 10.20, 11.95, 13.15, 14.35, 16.50];
  buildArchiveFacade(b, 22, longArchiveTs, 0.92, {hasBasementDoors: [1, 2, 9], hasGable: true, gableW: 5.8});
  buildArchiveFacade(b, 1, longArchiveTs, 0.92, {hasBasementDoors: [], hasGable: true, gableW: 5.8});
  const southArchiveTs = [1.95, 3.15, 5.38, 6.58, 8.82, 10.02];
  buildArchiveFacade(b, 0, southArchiveTs, 0.94, {hasBasementDoors: [2, 3], blindBasement: true, hasGable: true, gableW: 5.6});
  buildArchiveFacade(b, 3, [2.25, 4.75], 0.92, {hasBasementDoors: [], hasGable: false});

  // Archive Depot Steep Slate Hipped Roof inset 0.70 m behind stepped gables so roof never pierces gable windows!
  addHippedRoof(b, [
    [-22.05, 9.45], [-15.72, 26.25], [-4.63, 21.76], [-11.12, 5.02],
  ], 14.15, 21.40, 4.2, 'slate', 0.70);
  const f1 = edgeFrame(1);
  addSpireDormer(b, f1, 4.5, 17.40, -2.55, 0.90);

  buildShortJogEdges(b);
}
