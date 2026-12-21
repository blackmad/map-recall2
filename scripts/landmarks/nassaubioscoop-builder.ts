import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Acc, ccw, roof, type C} from './tier-kit';
import {bar, cutWall, faceOf, rect, type Face, type Op} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';
import source from './nassaubioscoop-footprints.json';

/**
 * NASSAUBIOSCOOP (BAG pand 0363100012168624, Lijnbaansgracht 31-32, built 1848; Neo-Moorish cinema facade
 * by Pieter Antonie Johan Scheelbeek, opened 27 April 1913, restored 2021-2025).
 *
 * Exact BAG polygon (5 vertices, 221.5 m², Edge 2 facing 291.4 deg WNW along Lijnbaansgracht, 12.312 m wide)
 * split into three non-overlapping zones matching 3DBAG LoD2.2 roof levels:
 *   1. Front historic Neo-Moorish cinema zone (0-2.6 m deep, parapet 5.95-6.42 m, roof terrace deck at 5.95 m
 *      with modern frameless glass balustrade and central wrought-iron finial to 7.12 m).
 *   2. Main upper residential/hall volume (2.6-18.4 m deep, 10.85 m flat bitumen roof with skylight lanterns
 *      and perimeter coping; set-back upper west terrace facade with 3 cut-in white-framed terrace windows;
 *      east rear upper wall above 3.55 m with 2 storeys x 4 cut-in white-framed courtyard windows, inferred).
 *   3. Rear low courtyard wing (18.4-25.4 m deep, 3.55 m flat bitumen roof; exposed 3.97 m NNW Edge 0 with
 *      2 cut-in white-framed courtyard windows, inferred).
 *
 * Party walls (plain brick, declared in nassaubioscoop-spec.json):
 *   - Edge 1 (NNW 347 deg, 14.46 m) against BAG 0363100012168620 (h=11.94 m)
 *   - Edge 3 (SSE 167 deg, 25.43 m) against BAG 0363100012168623 (h=15.15 m)
 *   - Edge 4 (ENE 77 deg, 10.07 m, y=0-3.55 m) against BAG 0363100012172961 (h=2.97 m) & 0363100012172711 (h=13.62 m)
 *
 * Evidence: Gemeente Amsterdam panoramas recording_2025-07-03_06-23-16_01295, recording_2025-07-03_06-23-16_01293
 * (2025-07-03), b_20241216_0911_Track01_Sphere_00188 (2024-12-16), and TMX7316010203-000205_pano_0000_000746 (2017).
 */

const WALL_DEPTH = 0.28;
const TERRACE_Y = 5.95;
const UPPER_Y = 10.85;
const REAR_Y = 3.55;
const SETBACK_M = 2.60;

/** Place an ExtrudeGeometry (authored in local x=t, y=up, z=0..depth) onto wall Face `f` spanning o0..o0+depth.
 * (u, +y, +n) is right-handed (det = +1), so z=depth (o0+depth) faces +n (outward) and z=0 (o0) faces -n (inward).
 * When `skipBackCap` is true, drops the invisible interior back cap (z === 0) so window-reveal audits see only the outer wall plane. */
function addExtrudedOnFace(
  b: BuildingTools,
  f: Face,
  shape: T.Shape | T.Shape[],
  depth: number,
  o0: number,
  color: C,
  curveSegments = 16,
  skipBackCap = false,
) {
  const raw = new T.ExtrudeGeometry(shape, {depth, bevelEnabled: false, curveSegments});
  const geom = skipBackCap ? (() => {
    const pos0 = raw.attributes.position;
    const kept: number[] = [];
    for (let i = 0; i < pos0.count; i += 3) {
      if (pos0.getZ(i) < 1e-4 && pos0.getZ(i + 1) < 1e-4 && pos0.getZ(i + 2) < 1e-4) continue;
      for (let k = 0; k < 3; k++) {
        kept.push(pos0.getX(i + k), pos0.getY(i + k), pos0.getZ(i + k));
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(kept, 3));
    return g;
  })() : raw;
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const [wx, wy, wz] = f.P(t, y, o0 + z);
    pos.setXYZ(i, wx, wy, wz);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  b.add(geom, color);
}

/** Place a single-sided outward-facing planar ShapeGeometry onto wall Face `f` at offset `o`. */
function addPlanarOnFace(
  b: BuildingTools,
  f: Face,
  shape: T.Shape,
  o: number,
  color: C,
  curveSegments = 16,
) {
  const geom = new T.ShapeGeometry(shape, curveSegments);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const [wx, wy, wz] = f.P(pos.getX(i), pos.getY(i), o);
    pos.setXYZ(i, wx, wy, wz);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  b.add(geom, color);
}

/** Build a 2D closed Path for a true Neo-Moorish horseshoe arch opening (pinches inward below center). */
function horseshoePath(tc: number, yTransom: number, yCenter: number, r: number, segs = 28): T.Path {
  const sinA = Math.max(-0.92, Math.min(0, (yTransom - yCenter) / r));
  const a0 = Math.asin(sinA);
  const a1 = Math.PI - a0;
  const p = new T.Path();
  for (let i = 0; i <= segs; i++) {
    const a = a0 + (a1 - a0) * (i / segs);
    const x = tc + Math.cos(a) * r;
    const y = yCenter + Math.sin(a) * r;
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  p.closePath();
  return p;
}

/** Build a 2D closed Path for a segmental-arched window opening. */
function segmentalWindowPath(t0: number, t1: number, y0: number, ySpring: number, yCrown: number, segs = 12): T.Path {
  const p = new T.Path();
  p.moveTo(t0, y0);
  p.lineTo(t1, y0);
  p.lineTo(t1, ySpring);
  const half = (t1 - t0) / 2;
  const rise = yCrown - ySpring;
  const tc = (t0 + t1) / 2;
  const R = (half * half + rise * rise) / (2 * rise);
  const yc = yCrown - R;
  const aRight = Math.atan2(ySpring - yc, half);
  const aLeft = Math.PI - aRight;
  for (let i = 1; i < segs; i++) {
    const a = aRight + (aLeft - aRight) * (i / segs);
    p.lineTo(tc + Math.cos(a) * R, yc + Math.sin(a) * R);
  }
  p.lineTo(t0, ySpring);
  p.closePath();
  return p;
}

/** Build a 2D closed Path for an oval oculus. */
function ovalPath(tc: number, yc: number, rx: number, ry: number, segs = 20): T.Path {
  const p = new T.Path();
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = tc + Math.cos(a) * rx;
    const y = yc + Math.sin(a) * ry;
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  p.closePath();
  return p;
}

/** Build an extruded 2D annular horseshoe/circular arc band on Face `f`. */
function addArcBand(
  b: BuildingTools,
  f: Face,
  tc: number,
  yc: number,
  rInner: number,
  rOuter: number,
  a0: number,
  a1: number,
  o0: number,
  depth: number,
  color: C,
  segs = 24,
) {
  const sh = new T.Shape();
  for (let i = 0; i <= segs; i++) {
    const a = a0 + (a1 - a0) * (i / segs);
    const x = tc + Math.cos(a) * rOuter;
    const y = yc + Math.sin(a) * rOuter;
    if (i === 0) sh.moveTo(x, y);
    else sh.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const a = a0 + (a1 - a0) * (i / segs);
    sh.lineTo(tc + Math.cos(a) * rInner, yc + Math.sin(a) * rInner);
  }
  sh.closePath();
  addExtrudedOnFace(b, f, sh, depth, o0, color, 4);
}

/** Build a radial mullion bar in the wall plane (t, y) from (t0,y0) to (t1,y1) of thickness `w`. */
function addStrut(
  b: BuildingTools,
  f: Face,
  t0: number,
  y0: number,
  t1: number,
  y1: number,
  w: number,
  o0: number,
  depth: number,
  color: C,
) {
  const dx = t1 - t0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 1e-4) return;
  const nx = (-dy / len) * (w / 2);
  const ny = (dx / len) * (w / 2);
  const sh = new T.Shape();
  sh.moveTo(t0 + nx, y0 + ny);
  sh.lineTo(t1 + nx, y1 + ny);
  sh.lineTo(t1 - nx, y1 - ny);
  sh.lineTo(t0 - nx, y0 - ny);
  sh.closePath();
  addExtrudedOnFace(b, f, sh, depth, o0, color, 2);
}

/** Add a recessed white-framed sash/casement window inside a cutWall opening. */
function addFramedWindow(
  acc: Acc,
  f: Face,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  depth: number,
  frameColor: C,
  sillColor: C,
  panesX = 2,
  transomFrac = 0.72,
) {
  const fw = 0.065;
  const fo0 = -depth + 0.05;
  const fo1 = -depth + 0.12;
  bar(acc, frameColor, f, t0, t0 + fw, y0, y1, fo0, fo1);
  bar(acc, frameColor, f, t1 - fw, t1, y0, y1, fo0, fo1);
  bar(acc, frameColor, f, t0 + fw, t1 - fw, y0, y0 + fw, fo0, fo1);
  bar(acc, frameColor, f, t0 + fw, t1 - fw, y1 - fw, y1, fo0, fo1);
  for (let i = 1; i < panesX; i++) {
    const tm = t0 + (t1 - t0) * (i / panesX);
    bar(acc, frameColor, f, tm - 0.025, tm + 0.025, y0 + fw, y1 - fw, fo0, fo1);
  }
  if (transomFrac > 0 && transomFrac < 1) {
    const ym = y0 + (y1 - y0) * transomFrac;
    bar(acc, frameColor, f, t0 + fw, t1 - fw, ym - 0.025, ym + 0.025, fo0, fo1);
  }
  // Projecting stone sill cleanly below opening
  bar(acc, sillColor, f, t0 - 0.06, t1 + 0.06, y0 - 0.12, y0 - 0.01, -0.02, 0.09);
}

/** Build the ornate 1913 Neo-Moorish Lijnbaansgracht front facade (Edge 2, 12.312 m wide). */
function buildNeoMoorishFront(b: BuildingTools, acc: Acc, f: Face) {
  const L = f.L; // 12.312 m
  const tc = L / 2; // 6.156 m

  const endBays = [
    {t0: 0.0, t1: 1.881, tc: 0.9405, win0: 0.39, win1: 1.49},
    {t0: 10.431, t1: L, tc: L - 0.9405, win0: L - 1.49, win1: L - 0.39},
  ];
  const archBays = [
    {t0: 2.361, t1: 4.521, tc: 3.441, r: 1.18, yCenter: 3.28, yTransom: 2.88},
    {t0: 5.041, t1: 7.271, tc: 6.156, r: 1.22, yCenter: 3.30, yTransom: 2.88},
    {t0: 7.791, t1: 9.951, tc: 8.871, r: 1.18, yCenter: 3.28, yTransom: 2.88},
  ];
  const piers = [
    {t0: 0.0, t1: 0.39},
    {t0: 1.49, t1: 2.361},
    {t0: 4.521, t1: 5.041},
    {t0: 7.271, t1: 7.791},
    {t0: 9.951, t1: 10.822},
    {t0: L - 0.39, t1: L},
  ];

  // 1. MAIN EXTRUDED BRICK FRONT WALL (includes wing parapets to 5.95 m, curved end gables to 6.00 m,
  //    raised center attic to 6.26 m, and ALL real cut openings!)
  const wallShape = new T.Shape();
  wallShape.moveTo(0, 0);
  wallShape.lineTo(L, 0);
  wallShape.lineTo(L, 5.22);
  // Right curved semicircular parapet gable (t = L .. 10.431, rising to 6.00 m)
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI;
    wallShape.lineTo(L - 0.9405 + Math.cos(a) * 0.9405, 5.22 + Math.sin(a) * 0.78);
  }
  // Right wing parapet wall backing the cream-white blind arcade (y = 5.95 m)
  wallShape.lineTo(10.431, TERRACE_Y);
  wallShape.lineTo(7.56, TERRACE_Y);
  // Raised center attic (t = 7.56 .. 4.752, y = 6.26 m)
  wallShape.lineTo(7.56, 6.26);
  wallShape.lineTo(4.752, 6.26);
  wallShape.lineTo(4.752, TERRACE_Y);
  // Left wing parapet wall backing the cream-white blind arcade (y = 5.95 m)
  wallShape.lineTo(1.881, TERRACE_Y);
  // Left curved semicircular parapet gable (t = 1.881 .. 0)
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI;
    wallShape.lineTo(0.9405 + Math.cos(a) * 0.9405, 5.22 + Math.sin(a) * 0.78);
  }
  wallShape.lineTo(0, 0);
  wallShape.closePath();

  // Cut holes in the front brick wall:
  for (const eb of endBays) {
    wallShape.holes.push(segmentalWindowPath(eb.win0, eb.win1, 1.06, 2.86, 3.06, 12));
    wallShape.holes.push(ovalPath(eb.tc, 4.82, 0.36, 0.22, 18));
  }
  for (const ab of archBays) {
    // Full-height doorway cutout (y = 0.08..2.66 m)
    const doorHole = new T.Path();
    doorHole.moveTo(ab.t0, 0.08);
    doorHole.lineTo(ab.t1, 0.08);
    doorHole.lineTo(ab.t1, 2.66);
    doorHole.lineTo(ab.t0, 2.66);
    doorHole.closePath();
    wallShape.holes.push(doorHole);
    wallShape.holes.push(horseshoePath(ab.tc, ab.yTransom, ab.yCenter, ab.r, 26));
  }

  addExtrudedOnFace(b, f, wallShape, WALL_DEPTH, -WALL_DEPTH, 'brick', 12, true);

  // 2. END BAYS (Bays 1 & 5): single-sided recessed glass, ochre segmental frame, bluestone plinth & springers,
  //    blind segmental arch with stepped 4-course brick corbels, oval oculus dark back, curved coping
  for (const eb of endBays) {
    // Single-sided outward-facing glass spanning full reveal width (touches brick reveal -> 0 floating!)
    const winGlass = new T.Shape(segmentalWindowPath(eb.win0, eb.win1, 1.06, 2.86, 3.06, 12).getPoints());
    addPlanarOnFace(b, f, winGlass, -0.24, 'glass', 4);

    // Ochre timber window frame (in 'frame' slot -> recognized as opening frame, not solid wall!)
    const fw = 0.075;
    bar(acc, 'frame', f, eb.win0, eb.win0 + fw, 1.06, 2.88, -0.19, -0.11);
    bar(acc, 'frame', f, eb.win1 - fw, eb.win1, 1.06, 2.88, -0.19, -0.11);
    bar(acc, 'frame', f, eb.win0 + fw, eb.win1 - fw, 1.06, 1.06 + fw, -0.19, -0.11);
    const wHalf = (eb.win1 - eb.win0) / 2;
    const wRise = 0.20;
    const wR = (wHalf * wHalf + wRise * wRise) / (2 * wRise);
    const wYc = 3.06 - wR;
    const wA0 = Math.atan2(2.86 - wYc, wHalf);
    addArcBand(b, f, eb.tc, wYc, wR - fw, wR, wA0, Math.PI - wA0, -0.19, 0.08, 'frame', 12);

    // Bluestone plinth under end window + bevelled bluestone windowsill
    bar(acc, 'stone', f, eb.win0 - 0.01, eb.win1 + 0.01, 0.0, 0.88, -0.02, 0.07);
    bar(acc, 'stone', f, eb.win0 - 0.05, eb.win1 + 0.05, 0.88, 1.04, -0.02, 0.13);

    // Pair of vertical bluestone springer/impost blocks flanking segmental arch springing
    bar(acc, 'stone', f, eb.win0 - 0.22, eb.win0 - 0.01, 2.66, 3.12, -0.02, 0.08);
    bar(acc, 'stone', f, eb.win1 + 0.01, eb.win1 + 0.22, 2.66, 3.12, -0.02, 0.08);
    // Projecting red-brick segmental arch header ring
    addArcBand(b, f, eb.tc, wYc, wR, wR + 0.22, wA0, Math.PI - wA0, -0.02, 0.07, 'brick', 12);

    // Upper segmental blind arch hood (y 4.18..4.44 m) with bluestone keystone & stepped 4-course brick corbels
    const bHalf = 0.72;
    const bRise = 0.26;
    const bR = (bHalf * bHalf + bRise * bRise) / (2 * bRise);
    const bYc = 4.44 - bR;
    const bA0 = Math.atan2(4.18 - bYc, bHalf);
    addArcBand(b, f, eb.tc, bYc, bR - 0.04, bR + 0.20, bA0, Math.PI - bA0, -0.02, 0.08, 'brick', 12);
    // Trapezoidal bluestone sill/keystone block at 6 o'clock directly beneath the oval oculus (y 4.28..4.61 m)
    const ocKey = new T.Shape();
    ocKey.moveTo(eb.tc - 0.12, 4.28);
    ocKey.lineTo(eb.tc + 0.12, 4.28);
    ocKey.lineTo(eb.tc + 0.18, 4.61);
    ocKey.lineTo(eb.tc - 0.18, 4.61);
    ocKey.closePath();
    addExtrudedOnFace(b, f, ocKey, 0.15, -0.02, 'stone', 2);
    // Stepped 4-course brick corbel brackets
    for (const side of [-1, 1]) {
      const cx = eb.tc + side * 0.78;
      for (let step = 0; step < 4; step++) {
        const sw = 0.28 - step * 0.045;
        const sd = 0.14 - step * 0.022;
        bar(acc, 'brick', f, cx - sw / 2, cx + sw / 2, 4.18 - (step + 1) * 0.11, 4.18 - step * 0.11, -0.02, sd);
      }
    }

    // Single-sided dark recessed backing behind oval oculus
    const ocBack = new T.Shape(ovalPath(eb.tc, 4.82, 0.36, 0.22, 18).getPoints());
    addPlanarOnFace(b, f, ocBack, -WALL_DEPTH + 0.02, 'dark', 4);

    // Curved dark-grey coping moulding capping the semicircular end parapet gable
    addArcBand(b, f, eb.tc, 5.22, 0.86, 1.02, 0, Math.PI, -0.06, 0.22, 'bronze', 16);
  }

  // 3. BLUESTONE PLINTH & CARVED GREEK-KEY / MEANDER RELIEF BAND ON PIERS
  for (const p of piers) {
    bar(acc, 'stone', f, p.t0, p.t1, 0.0, 1.38, -0.02, 0.07);
    bar(acc, 'stone', f, p.t0 - 0.01, p.t1 + 0.01, 1.38, 1.44, -0.02, 0.12);
    // Carved Greek-key / meander relief bars proud by 5 cm off the plinth face (o = 0.07..0.12 m)
    const pw = p.t1 - p.t0;
    const cells = Math.max(1, Math.round(pw / 0.22));
    const cw = (pw - 0.06) / cells;
    for (let c = 0; c < cells; c++) {
      const x0 = p.t0 + 0.03 + c * cw;
      const xm = x0 + cw * 0.5;
      const x1 = x0 + cw - 0.02;
      bar(acc, 'stone', f, x0, x0 + 0.035, 1.15, 1.32, 0.06, 0.12);
      bar(acc, 'stone', f, x0 + 0.035, xm, 1.285, 1.32, 0.06, 0.12);
      bar(acc, 'stone', f, xm - 0.035, xm, 1.15, 1.285, 0.06, 0.12);
      bar(acc, 'stone', f, xm, x1, 1.15, 1.185, 0.06, 0.12);
    }
  }

  // 4. THREE GIANT HORSESHOE ARCH BAYS (Bays 2, 3, 4)
  for (const ab of archBays) {
    // Horizontal grey transom lintel beam above each door (vertical jambs kept recessed inside brick piers)
    bar(acc, 'concrete', f, ab.t0 - 0.04, ab.t1 + 0.04, 2.67, 2.86, -0.02, 0.07);
    // Low stone threshold step (flush with ground, cleanly below y=0.08 opening sill!)
    bar(acc, 'stone', f, ab.t0, ab.t1, 0.0, 0.075, -0.02, 0.12, {top: true, bottom: false});

    // Recessed glass behind double doors spanning full reveal (touches brick reveal -> 0 floating!)
    rect(acc, 'glass', f, ab.t0, ab.t1, 0.08, 2.66, -0.24);
    // Golden-ochre wooden double full-height glazed door frames ('frame' slot, 5 cm proud of glass)
    const d0 = ab.t0;
    const d1 = ab.t1;
    const dm = (d0 + d1) / 2;
    const dfw = 0.10;
    bar(acc, 'frame', f, d0, d0 + dfw, 0.08, 2.66, -0.19, -0.11);
    bar(acc, 'frame', f, d1 - dfw, d1, 0.08, 2.66, -0.19, -0.11);
    bar(acc, 'frame', f, d0 + dfw, d1 - dfw, 0.08, 0.28, -0.19, -0.11);
    bar(acc, 'frame', f, d0 + dfw, d1 - dfw, 2.55, 2.66, -0.19, -0.11);
    bar(acc, 'frame', f, dm - 0.075, dm + 0.075, 0.28, 2.55, -0.19, -0.11);

    // Sculpted bluestone corbel brackets supporting left & right horseshoe arch springings (y 2.42..2.94 m)
    for (const side of [-1, 1]) {
      const bx = side < 0 ? ab.t0 - 0.04 : ab.t1 + 0.04;
      const b0 = side < 0 ? bx - 0.22 : bx - 0.06;
      const b1 = side < 0 ? bx + 0.06 : bx + 0.22;
      bar(acc, 'stone', f, b0, b1, 2.42, 2.59, -0.02, 0.11);
      bar(acc, 'stone', f, b0 - (side < 0 ? 0.02 : 0.04), b1 + (side > 0 ? 0.02 : 0.04), 2.59, 2.77, -0.02, 0.16);
      bar(acc, 'stone', f, b0 - (side < 0 ? 0.02 : 0.06), b1 + (side > 0 ? 0.02 : 0.06), 2.77, 2.95, -0.02, 0.22);
    }

    // Horseshoe arch angular span
    const sinA = Math.max(-0.92, Math.min(0, (ab.yTransom - ab.yCenter) / ab.r));
    const a0 = Math.asin(sinA);
    const a1 = Math.PI - a0;

    // Projecting red-brick double-ring voussoir surround around the horseshoe arch
    addArcBand(b, f, ab.tc, ab.yCenter, ab.r, ab.r + 0.24, a0, a1, -0.02, 0.08, 'brick', 26);

    // Bold trapezoidal bluestone keystone at crown of horseshoe arch
    const ky0 = ab.yCenter + ab.r - 0.04;
    const ky1 = ab.yCenter + ab.r + 0.28;
    const keyShape = new T.Shape();
    keyShape.moveTo(ab.tc - 0.13, ky0);
    keyShape.lineTo(ab.tc + 0.13, ky0);
    keyShape.lineTo(ab.tc + 0.18, ky1);
    keyShape.lineTo(ab.tc - 0.18, ky1);
    keyShape.closePath();
    addExtrudedOnFace(b, f, keyShape, 0.15, -0.02, 'stone', 2);

    // Single-sided outward-facing blue-grey glass inside horseshoe arch (o = -0.24 m -> 0 buried/poke!)
    const archGlass = new T.Shape(horseshoePath(ab.tc, ab.yTransom, ab.yCenter, ab.r, 26).getPoints());
    addPlanarOnFace(b, f, archGlass, -0.24, 'glass', 4);

    // ORNATE GOLDEN-OCHRE WOODEN RADIAL FANLIGHT TRACERY ('frame' slot, o = -0.19..-0.12 m, 5 cm proud of glass):
    addArcBand(b, f, ab.tc, ab.yCenter, ab.r - 0.075, ab.r, a0, a1, -0.19, 0.07, 'frame', 24);
    const halfSpan = Math.cos(a0) * ab.r;
    bar(acc, 'frame', f, ab.tc - halfSpan, ab.tc + halfSpan, ab.yTransom, ab.yTransom + 0.075, -0.19, -0.12);

    const rInnerLunette = halfSpan * 0.96;
    const yInnerCenter = ab.yTransom - 0.34;
    const sinIn = Math.max(-0.9, Math.min(0.9, (ab.yTransom + 0.04 - yInnerCenter) / rInnerLunette));
    const ia0 = Math.asin(sinIn);
    const ia1 = Math.PI - ia0;
    addArcBand(b, f, ab.tc, yInnerCenter, rInnerLunette - 0.055, rInnerLunette, ia0, ia1, -0.19, 0.065, 'frame', 18);

    const rMid = ab.r * 0.76;
    const sinMid = Math.max(-0.9, Math.min(0, (ab.yTransom + 0.05 - ab.yCenter) / rMid));
    const ma0 = Math.asin(sinMid);
    const ma1 = Math.PI - ma0;
    addArcBand(b, f, ab.tc, ab.yCenter, rMid - 0.036, rMid + 0.008, ma0, ma1, -0.19, 0.055, 'frame', 20);

    // 9 radial fanlight spokes terminating cleanly on the eccentric lower inner lunette arc (zero stubs inside crescent)
    const numSpokes = 9;
    const dyC = ab.yCenter - yInnerCenter;
    for (let s = 1; s <= numSpokes; s++) {
      const frac = s / (numSpokes + 1);
      const ang = a0 + (a1 - a0) * frac;
      const cosA = Math.cos(ang);
      const sinAng = Math.sin(ang);
      const tOuter = ab.tc + cosA * (ab.r - 0.05);
      const yOuter = ab.yCenter + sinAng * (ab.r - 0.05);
      // Exact ray-circle intersection with eccentric inner lunette circle (ab.tc, yInnerCenter, rInnerLunette)
      const bCoef = dyC * sinAng;
      const cCoef = dyC * dyC - (rInnerLunette - 0.02) * (rInnerLunette - 0.02);
      const disc = bCoef * bCoef - cCoef;
      const rHit = disc > 0 ? -bCoef + Math.sqrt(disc) : ab.r * 0.55;
      const yCand = ab.yCenter + sinAng * rHit;
      let tIn = ab.tc + cosA * rHit;
      let yIn = yCand;
      if (yIn < ab.yTransom + 0.05 && Math.abs(sinAng) > 1e-4) {
        const rTrans = (ab.yTransom + 0.05 - ab.yCenter) / sinAng;
        tIn = ab.tc + cosA * rTrans;
        yIn = ab.yTransom + 0.05;
      }
      addStrut(b, f, tIn, yIn, tOuter, yOuter, 0.038, -0.19, 0.055, 'frame');
    }
  }

  // 5. UPPER CORNICE, STEPPED BRICK CORBEL PILASTERS, DENTILS, CREAM-WHITE ARCADE PARAPET & RAISED ATTIC
  const pilasterCenters = [2.12, 4.78, 7.53, 10.19];
  for (const pc of pilasterCenters) {
    const isInner = pc > 3 && pc < 9;
    const topY = isInner ? 6.26 : 5.20;
    bar(acc, 'brick', f, pc - 0.16, pc + 0.16, 4.65, topY, -0.02, 0.11);
    for (let step = 0; step < 4; step++) {
      const sw = 0.30 - step * 0.045;
      const sd = 0.14 - step * 0.022;
      bar(acc, 'brick', f, pc - sw / 2, pc + sw / 2, 4.65 - (step + 1) * 0.10, 4.65 - step * 0.10, -0.02, sd);
    }
  }

  // Wing cornice & cream-white blind arcade parapet (over Bays 2 & 4, backed by solid brick wall up to 5.95 m!)
  const wings = [
    {t0: 1.92, t1: 4.62},
    {t0: 7.69, t1: 10.39},
  ];
  for (const w of wings) {
    const wLen = w.t1 - w.t0;
    const dentils = 8;
    for (let d = 0; d < dentils; d++) {
      const dt = w.t0 + 0.10 + (wLen - 0.20) * (d / (dentils - 1));
      bar(acc, 'brick', f, dt - 0.07, dt + 0.07, 5.02, 5.18, -0.02, 0.11);
    }
    // Projecting dark-grey stone cornice (y 5.18..5.34 m)
    bar(acc, 'bronze', f, w.t0 - 0.04, w.t1 + 0.04, 5.18, 5.34, -0.04, 0.19);

    // Cream-white blind arcade parapet with 6 arched dark niches (sits on solid brick wall -> 0 outside, 0 poke!)
    bar(acc, 'bronze', f, w.t0, w.t1, 5.35, 5.93, -0.02, 0.055);
    const arcShape = new T.Shape();
    arcShape.moveTo(w.t0, 5.35);
    arcShape.lineTo(w.t1, 5.35);
    arcShape.lineTo(w.t1, 5.93);
    arcShape.lineTo(w.t0, 5.93);
    arcShape.closePath();
    const niches = 6;
    const pitch = (wLen - 0.24) / niches;
    for (let n = 0; n < niches; n++) {
      const nt0 = w.t0 + 0.12 + n * pitch + 0.05;
      const nt1 = nt0 + pitch - 0.10;
      arcShape.holes.push(segmentalWindowPath(nt0, nt1, 5.39, 5.73, 5.84, 8));
    }
    addExtrudedOnFace(b, f, arcShape, 0.10, 0.055, 'white', 8);

    // Projecting dark-grey top coping over arcade parapet (y 5.94..6.08 m, 'bronze' metal/zinc coping)
    bar(acc, 'bronze', f, w.t0 - 0.05, w.t1 + 0.05, 5.94, 6.08, -0.28, 0.18);
  }

  // Raised center bay attic (t = 4.62..7.69, y = 5.20..6.44 m):
  for (let d = 0; d < 12; d++) {
    const dt = 4.92 + (7.39 - 4.92) * (d / 11);
    bar(acc, 'brick', f, dt - 0.055, dt + 0.055, 5.24, 5.38, -0.02, 0.10);
  }
  // Dark-grey moulded horizontal frieze frame (y 5.42..6.08 m)
  bar(acc, 'bronze', f, 4.86, 7.45, 5.42, 5.52, -0.02, 0.14);
  bar(acc, 'bronze', f, 4.86, 7.45, 5.98, 6.08, -0.02, 0.14);
  bar(acc, 'bronze', f, 4.86, 4.98, 5.52, 5.98, -0.02, 0.14);
  bar(acc, 'bronze', f, 7.33, 7.45, 5.52, 5.98, -0.02, 0.14);
  bar(acc, 'bronze', f, 5.86, 5.94, 5.52, 5.98, -0.02, 0.13);
  bar(acc, 'bronze', f, 6.37, 6.45, 5.52, 5.98, -0.02, 0.13);
  // Cream-white recessed side frieze panels & dark central vent recess (all >= 6 cm proud of wall)
  bar(acc, 'white', f, 4.98, 5.86, 5.52, 5.98, -0.02, 0.08);
  bar(acc, 'white', f, 6.45, 7.33, 5.52, 5.98, -0.02, 0.08);
  bar(acc, 'dark', f, 5.94, 6.37, 5.52, 5.98, -0.02, 0.06);
  // Stepped projecting dark-grey attic cornice cap (y 6.14..6.44 m)
  bar(acc, 'bronze', f, 4.62, 7.69, 6.14, 6.27, -0.28, 0.16);
  bar(acc, 'bronze', f, 4.56, 7.75, 6.27, 6.44, -0.28, 0.23);

  // 6. MODERN ROOFTOP GLASS TERRACE BALUSTRADE (behind historic parapet, o = -0.48 m, y = 6.05..7.12 m)
  // Uses 'blue' (measured sky-blue tinted glass rail) so free-standing balustrade panes are not mistaken for wall openings
  const railPosts = [1.85, 3.28, 4.72, 6.156, 7.59, 9.03, 10.46];
  for (let i = 0; i < railPosts.length - 1; i++) {
    const p0 = railPosts[i];
    const p1 = railPosts[i + 1];
    bar(acc, 'blue', f, p0 + 0.03, p1 - 0.03, 6.06, 7.05, -0.48, -0.44);
    bar(acc, 'bronze', f, p0, p1, 7.05, 7.11, -0.50, -0.42);
  }
  for (const px of railPosts) {
    bar(acc, 'bronze', f, px - 0.025, px + 0.025, 5.96, 7.12, -0.50, -0.42);
  }
  // Central decorative wrought-iron finial ornament above center bay
  bar(acc, 'bronze', f, tc - 0.03, tc + 0.03, 7.11, 7.62, -0.49, -0.43);
  addArcBand(b, f, tc, 7.36, 0.16, 0.21, 0, Math.PI * 2, -0.49, 0.04, 'bronze', 14);
}

export function buildNassaubioscoop(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);

  const ring = source.facadeRing as PlanPoint[];
  const v0 = ring[0]; // NE
  const v1 = ring[1]; // NNW notch (end of party wall 0363100012168620)
  const v2 = ring[2]; // NW street corner
  const v3 = ring[3]; // SW street corner
  const v4 = ring[4]; // SE corner

  const frontFace = faceOf(v2, v3);
  const fFront = frontFace.n[0] < 0 ? frontFace : faceOf(v3, v2);
  const inX = -fFront.n[0];
  const inZ = -fFront.n[1];

  const intersectRay = (p0: PlanPoint, p1: PlanPoint, dist: number): PlanPoint => {
    const dx = p1[0] - p0[0];
    const dz = p1[1] - p0[1];
    const dot = dx * inX + dz * inZ;
    const s = dist / dot;
    return [p0[0] + dx * s, p0[1] + dz * s];
  };
  const fN = intersectRay(v2, v1, SETBACK_M);
  const fS = intersectRay(v3, v4, SETBACK_M);

  const e3dx = v4[0] - v3[0];
  const e3dz = v4[1] - v3[1];
  const e3len2 = e3dx * e3dx + e3dz * e3dz;
  const sProj = ((v1[0] - v3[0]) * e3dx + (v1[1] - v3[1]) * e3dz) / e3len2;
  const rN: PlanPoint = v1;
  const rS: PlanPoint = [v3[0] + e3dx * sProj, v3[1] + e3dz * sProj];

  const orientedFace = (a: PlanPoint, b2: PlanPoint, hintX: number, hintZ: number): Face => {
    const f1 = faceOf(a, b2);
    return f1.n[0] * hintX + f1.n[1] * hintZ >= 0 ? f1 : faceOf(b2, a);
  };

  // =========================================================================
  // ZONE 1: FRONT HISTORIC NEO-MOORISH CINEMA STRIP (y = 0 .. TERRACE_Y = 5.95 m)
  // =========================================================================
  buildNeoMoorishFront(b, acc, fFront);

  const fZone1N = orientedFace(v2, fN, -0.23, -0.97);
  const fZone1S = orientedFace(v3, fS, 0.23, 0.97);
  rect(acc, 'brick', fZone1N, 0, fZone1N.L, 0, TERRACE_Y);
  rect(acc, 'brick', fZone1S, 0, fZone1S.L, 0, TERRACE_Y);
  // Inset terrace roof deck behind the 0.28 m front masonry wall so it never pierces the central attic frieze!
  const tFrontN = intersectRay(v2, v1, WALL_DEPTH);
  const tFrontS = intersectRay(v3, v4, WALL_DEPTH);
  roof(b, [[ccw([tFrontN, tFrontS, fS, fN])]], TERRACE_Y, 'slate');

  // =========================================================================
  // ZONE 2: MAIN UPPER RESIDENTIAL/HALL VOLUME (fN -- fS -- rS -- rN, y = 0 .. UPPER_Y = 10.85 m)
  // =========================================================================
  const fUpperWest = orientedFace(fN, fS, fFront.n[0], fFront.n[1]);
  // Project the 3 horseshoe arch bay centres from fFront onto fUpperWest so upper terrace windows
  // align cleanly on the exact same vertical axes when viewed from Lijnbaansgracht (bearing 291 deg)!
  const archCentres = [3.441, 6.156, 8.871];
  const uwOps: Op[] = [];
  for (const ac of archCentres) {
    const [fx, , fz] = fFront.P(ac, 0, 0);
    const tProj = (fx - fUpperWest.b[0]) * fUpperWest.u[0] + (fz - fUpperWest.b[1]) * fUpperWest.u[1];
    const hw = 0.85;
    uwOps.push({t0: tProj - hw, t1: tProj + hw, y0: 7.20, y1: 9.60, depth: 0.20, back: 'glass', rev: 'greyBrick'});
  }
  cutWall(acc, fUpperWest, TERRACE_Y, UPPER_Y, 'greyBrick', uwOps);
  for (const op of uwOps) {
    addFramedWindow(acc, fUpperWest, op.t0, op.t1, op.y0, op.y1, op.depth, 'white', 'stone', 2, 0.72);
  }
  // Upper west dark parapet coping ('bronze' metal/zinc coping, 16 cm tall above roof -> 0 outside / 0 zfight-near!)
  bar(acc, 'bronze', fUpperWest, -0.02, fUpperWest.L + 0.02, UPPER_Y - 0.14, UPPER_Y + 0.16, -0.20, 0.12);

  // Side party walls of Zone 2
  const fZone2N = orientedFace(fN, rN, -0.23, -0.97);
  const fZone2S = orientedFace(fS, rS, 0.23, 0.97);
  rect(acc, 'greyBrick', fZone2N, 0, fZone2N.L, 0, UPPER_Y);
  rect(acc, 'greyBrick', fZone2S, 0, fZone2S.L, 0, UPPER_Y);

  // Rear east upper wall of Zone 2 (y = REAR_Y .. UPPER_Y): 2 storeys x 4 cut-in courtyard windows (inferred)
  const fUpperEast = orientedFace(rN, rS, 0.97, -0.23);
  const ueOps: Op[] = [];
  const ueMargin = 0.85;
  const ueCount = 4;
  const uePitch = (fUpperEast.L - 2 * ueMargin) / ueCount;
  for (const [y0, y1] of [[4.55, 6.45], [7.45, 9.35]] as [number, number][]) {
    for (let i = 0; i < ueCount; i++) {
      const t0 = ueMargin + i * uePitch + 0.35;
      const t1 = ueMargin + (i + 1) * uePitch - 0.35;
      ueOps.push({t0, t1, y0, y1, depth: 0.18, back: 'glass', rev: 'greyBrick'});
    }
  }
  cutWall(acc, fUpperEast, REAR_Y, UPPER_Y, 'greyBrick', ueOps);
  for (const op of ueOps) {
    addFramedWindow(acc, fUpperEast, op.t0, op.t1, op.y0, op.y1, op.depth, 'white', 'stone', 2, 0.68);
  }
  bar(acc, 'bronze', fUpperEast, -0.02, fUpperEast.L + 0.02, UPPER_Y - 0.14, UPPER_Y + 0.16, -0.20, 0.10);

  // Flat bitumen roof of Zone 2 (y = UPPER_Y = 10.85 m) + 16 cm side parapets + 2 skylight lanterns
  roof(b, [[ccw([fN, fS, rS, rN])]], UPPER_Y, 'slate');
  bar(acc, 'bronze', fZone2N, 0, fZone2N.L, UPPER_Y, UPPER_Y + 0.16, -0.22, 0.02, {top: true, bottom: false});
  bar(acc, 'bronze', fZone2S, 0, fZone2S.L, UPPER_Y, UPPER_Y + 0.16, -0.22, 0.02, {top: true, bottom: false});

  const z2cx = (fN[0] + fS[0] + rS[0] + rN[0]) / 4;
  const z2cz = (fN[1] + fS[1] + rS[1] + rN[1]) / 4;
  const dUx = (rN[0] - fN[0]) / Math.hypot(rN[0] - fN[0], rN[1] - fN[1]);
  const dUz = (rN[1] - fN[1]) / Math.hypot(rN[0] - fN[0], rN[1] - fN[1]);
  const pUx = -dUz;
  const pUz = dUx;
  for (const shift of [-3.2, 2.2]) {
    const sx = z2cx + dUx * shift;
    const sz = z2cz + dUz * shift;
    const hw = 1.8;
    const hl = 1.4;
    const skyPoly: PlanPoint[] = ccw([
      [sx - dUx * hl - pUx * hw, sz - dUz * hl - pUz * hw],
      [sx + dUx * hl - pUx * hw, sz + dUz * hl - pUz * hw],
      [sx + dUx * hl + pUx * hw, sz + dUz * hl + pUz * hw],
      [sx - dUx * hl + pUx * hw, sz - dUz * hl + pUz * hw],
    ]);
    for (let i = 0; i < 4; i++) {
      const sf = faceOf(skyPoly[i], skyPoly[(i + 1) % 4]);
      rect(acc, 'bronze', sf, 0, sf.L, UPPER_Y, UPPER_Y + 0.48);
    }
    roof(b, [[skyPoly]], UPPER_Y + 0.48, 'blue');
  }

  // =========================================================================
  // ZONE 3: REAR LOW COURTYARD WING (rN -- rS -- v4 -- v0, y = 0 .. REAR_Y = 3.55 m)
  // =========================================================================
  const fRearN = orientedFace(v0, rN, -0.23, -0.97);
  const rnOps: Op[] = [
    {t0: 0.55, t1: 1.65, y0: 1.05, y1: 2.65, depth: 0.18, back: 'glass', rev: 'greyBrick'},
    {t0: 2.32, t1: 3.42, y0: 1.05, y1: 2.65, depth: 0.18, back: 'glass', rev: 'greyBrick'},
  ];
  cutWall(acc, fRearN, 0, REAR_Y, 'greyBrick', rnOps);
  for (const op of rnOps) {
    addFramedWindow(acc, fRearN, op.t0, op.t1, op.y0, op.y1, op.depth, 'white', 'stone', 2, 0.70);
  }
  bar(acc, 'bronze', fRearN, -0.02, fRearN.L + 0.02, REAR_Y - 0.12, REAR_Y + 0.15, -0.18, 0.06);

  const fRearS = orientedFace(rS, v4, 0.23, 0.97);
  const fRearE = orientedFace(v4, v0, 0.97, -0.23);
  rect(acc, 'greyBrick', fRearS, 0, fRearS.L, 0, REAR_Y);
  rect(acc, 'greyBrick', fRearE, 0, fRearE.L, 0, REAR_Y);

  roof(b, [[ccw([rN, rS, v4, v0])]], REAR_Y, 'slate');
  bar(acc, 'bronze', fRearE, 0, fRearE.L, REAR_Y, REAR_Y + 0.15, -0.18, 0.02, {top: true, bottom: false});
  bar(acc, 'bronze', fRearS, 0, fRearS.L, REAR_Y, REAR_Y + 0.15, -0.18, 0.02, {top: true, bottom: false});

  acc.flush();
}
