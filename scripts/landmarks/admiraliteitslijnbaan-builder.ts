import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Acc, ccw, type C} from './tier-kit';
import {bar, cutWall, faceOf, quad, rect, type Face, type Op, type V3} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';
import source from './admiraliteitslijnbaan-footprints.json';

/**
 * ADMIRALITEITSLIJNBAAN (BAG pand 0363100012180773, Oostenburgergracht 73, Amsterdam;
 * Rijksmonument 3960, built 1660 by Daniël Stalpaert as the front building of the
 * Admiralty of Amsterdam ropewalk).
 *
 * Exact BAG polygon (5 vertices, 186.05 m²):
 *   - Edge front (SW 210 deg, 14.92 m, Oostenburgergracht): 1660 Dutch Baroque truncated
 *     brick gable with raised shoulders (5.45 m), wide top cornice (t 3.02..11.90 m, 8.88 m wide,
 *     y 10.35 m), 6 ground bays (5 recessed segmental brick arches + bay-2 flat-headed double
 *     panelled entrance with divided transom; bays 1 & 3 with dark green lower shutters, bays 4-6
 *     full 4x6 multi-pane sash), 4 first-floor recessed arched 4x3 paired casements, 2 carved
 *     sandstone oval oculus windows (t 3.59 & 11.33 m) with projecting white hoist-beam hoods,
 *     central Admiralty coat of arms with smooth curved sandstone swags and tapered vertical fruit
 *     festoons (t 4.95 & 9.97 m, y 6.90..9.80 m), scrolled sandstone klauwstukken on 5.45 m
 *     shoulders, diagonal sandstone coping, corner ball finials, articulated crowning rampant
 *     lions + Admiralty crest sculpture, and vertical + diagonal iron wall anchors.
 *   - Edge SE (134 deg, 10.85 m): 4 recessed segmental brick arches (3 blind, bay 3 with full-height
 *     white-framed entrance doorway y 0..3.35 m: arched dark-green door, glazed sidelights, thick
 *     transom, and rectangular diamond/W-lattice bovenlicht), 4 iron wall anchors, white timber
 *     box gutter on 16 corbel brackets, steep dark-grey pantile saddle roof with zinc NE verge
 *     flashing, light-cheeked 4x4 paired-casement white dormer, and 3 brick chimneys.
 *   - Edge NE rear (45 deg, 14.60 m): full triangular brick gable with dark verge coping,
 *     apex brick chimney stack, and inferred cut-in multi-pane rear windows.
 *   - Edge NW exposed rear (314 deg, 7.86 m): 2 inferred cut-in courtyard windows with brick
 *     relieving arches, white box gutter with corbel brackets, and matching rear-slope dormer.
 *   - Edge NW party wall (313 deg, 6.86 m): plain brick against BAG 0363100012180772
 *     (Oostenburgergracht 75, h=12.51 m).
 */

const EAVES_Y = 4.85;
const SHOULDER_Y = 5.45;
const RIDGE_Y = 9.85;
const FRONT_TOP_Y = 10.35;
const REAR_APEX_Y = 10.05;

/** Place an ExtrudeGeometry (authored in local x=t, y=up, z=0..depth) onto wall Face `f` spanning o0..o0+depth. */
function addExtrudedOnFace(
  b: BuildingTools,
  f: Face,
  shape: T.Shape | T.Shape[],
  depth: number,
  o0: number,
  color: C,
  curveSegments = 16,
  skipBackCap = false,
  skipEndCapsLen?: number,
) {
  const raw = new T.ExtrudeGeometry(shape, {depth, bevelEnabled: false, curveSegments});
  const geom = (skipBackCap || skipEndCapsLen !== undefined) ? (() => {
    const pos0 = raw.attributes.position;
    const kept: number[] = [];
    for (let i = 0; i < pos0.count; i += 3) {
      if (skipBackCap && pos0.getZ(i) < 1e-4 && pos0.getZ(i + 1) < 1e-4 && pos0.getZ(i + 2) < 1e-4) continue;
      if (skipEndCapsLen !== undefined) {
        const x0 = pos0.getX(i), x1 = pos0.getX(i + 1), x2 = pos0.getX(i + 2);
        if (x0 < 1e-4 && x1 < 1e-4 && x2 < 1e-4) continue;
        if (Math.abs(x0 - skipEndCapsLen) < 1e-4 && Math.abs(x1 - skipEndCapsLen) < 1e-4 && Math.abs(x2 - skipEndCapsLen) < 1e-4) continue;
      }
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
    const [wx, wy, wz] = f.P(pos.getX(i), pos.getY(i), o0 + pos.getZ(i));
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

/** Closed 2D Path for a segmental-arched niche or opening. */
function segmentalArchPath(t0: number, t1: number, y0: number, ySpring: number, yCrown: number, segs = 14): T.Path {
  const p = new T.Path();
  p.moveTo(t0, y0);
  p.lineTo(t1, y0);
  p.lineTo(t1, ySpring);
  const half = (t1 - t0) / 2;
  const tc = (t0 + t1) / 2;
  const rise = yCrown - ySpring;
  for (let i = 1; i < segs; i++) {
    const a = (i / segs) * Math.PI;
    p.lineTo(tc + Math.cos(a) * half, ySpring + Math.sin(a) * rise);
  }
  p.lineTo(t0, ySpring);
  p.closePath();
  return p;
}

/** Closed 2D Path for a rectangle. */
function rectPath(t0: number, t1: number, y0: number, y1: number): T.Path {
  const p = new T.Path();
  p.moveTo(t0, y0);
  p.lineTo(t1, y0);
  p.lineTo(t1, y1);
  p.lineTo(t0, y1);
  p.closePath();
  return p;
}

/** Closed 2D Path for an oval/ellipse. */
function ellipsePath(tc: number, yc: number, rx: number, ry: number, segs = 20): T.Path {
  const p = new T.Path();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const x = tc + Math.cos(a) * rx;
    const y = yc + Math.sin(a) * ry;
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  p.closePath();
  return p;
}

/** Add a 3D multi-pane muntin grid + outer frame inside a cut opening on face `f` (zero coplanar/tight overlaps). */
function addWindowJoinery(
  acc: Acc,
  f: Face,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  oBack: number,
  oFront: number,
  cols: number,
  rows: number,
  opts?: {
    frameW?: number;
    muntinW?: number;
    sill?: boolean;
    sillProj?: number;
    centerMullion?: boolean;
    shutterBottomY?: number;
    shutterColor?: C;
    transomY?: number;
    frameColor?: C;
  },
) {
  const fw = opts?.frameW ?? 0.085;
  const mw = opts?.muntinW ?? 0.028;
  const fc: C = opts?.frameColor ?? 'frame';
  // Outer frame jambs, head, bottom rail (non-overlapping)
  bar(acc, fc, f, t0, t0 + fw, y0, y1, oBack, oFront);
  bar(acc, fc, f, t1 - fw, t1, y0, y1, oBack, oFront);
  bar(acc, fc, f, t0 + fw, t1 - fw, y1 - fw, y1, oBack, oFront);
  bar(acc, fc, f, t0 + fw, t1 - fw, y0, y0 + fw, oBack, oFront);
  if (opts?.sill !== false) {
    const sp = opts?.sillProj ?? 0.06;
    // Sill sits cleanly in front of oFront below y0 (no overlap with bottom brick reveal)
    bar(acc, fc, f, t0 - 0.03, t1 + 0.03, y0 - 0.08, y0, oFront, oFront + sp);
  }

  const it0 = t0 + fw, it1 = t1 - fw;
  const iy0 = y0 + fw, iy1 = y1 - fw;
  const om0 = oBack + 0.05, om1 = Math.max(oBack + 0.08, oFront - 0.02);

  if (opts?.centerMullion) {
    const tm = (it0 + it1) / 2;
    bar(acc, fc, f, tm - 0.035, tm + 0.035, iy0, iy1, oBack, oFront);
  }

  let glazeY0 = iy0;
  if (opts?.shutterBottomY !== undefined) {
    const sy = opts.shutterBottomY;
    const sc: C = opts.shutterColor ?? 'green';
    bar(acc, fc, f, it0, it1, sy - 0.045, sy + 0.045, oBack, oFront);
    const tm = (it0 + it1) / 2;
    bar(acc, sc, f, it0, tm - 0.015, iy0, sy - 0.045, oBack, oFront - 0.04);
    bar(acc, sc, f, tm + 0.015, it1, iy0, sy - 0.045, oBack, oFront - 0.04);
    bar(acc, 'dark', f, tm - 0.015, tm + 0.015, iy0, sy - 0.045, oBack, oFront - 0.06);
    glazeY0 = sy + 0.045;
  } else if (opts?.transomY !== undefined) {
    const ty = opts.transomY;
    bar(acc, fc, f, it0, it1, ty - 0.04, ty + 0.04, oBack, oFront);
  }

  // Vertical muntins
  const vEdges: number[] = [it0];
  for (let c = 1; c < cols; c++) {
    const tc = it0 + ((it1 - it0) * c) / cols;
    if (opts?.centerMullion && Math.abs(tc - (it0 + it1) / 2) < 0.05) {
      const tm = (it0 + it1) / 2;
      vEdges.push(tm - 0.035, tm + 0.035);
      continue;
    }
    bar(acc, fc, f, tc - mw / 2, tc + mw / 2, glazeY0, iy1, om0, om1);
    vEdges.push(tc - mw / 2, tc + mw / 2);
  }
  vEdges.push(it1);
  // Horizontal muntins split cleanly between vertical muntins (zero coplanar intersection!)
  for (let r = 1; r < rows; r++) {
    const yr = glazeY0 + ((iy1 - glazeY0) * r) / rows;
    if (opts?.transomY !== undefined && Math.abs(yr - opts.transomY) < 0.06) continue;
    for (let s = 0; s + 1 < vEdges.length; s += 2) {
      if (vEdges[s + 1] - vEdges[s] > 0.02) {
        bar(acc, fc, f, vEdges[s], vEdges[s + 1], yr - mw / 2, yr + mw / 2, om0, om1);
      }
    }
  }
}

/** Add a projecting brick relieving arch ring above a segmental niche (0.06 m proud of wall). */
function addBrickArchRing(
  b: BuildingTools,
  f: Face,
  t0: number,
  t1: number,
  ySpring: number,
  yCrown: number,
  thick: number,
  o0: number,
  depth: number,
  color: C = 'greyBrick',
) {
  const half = (t1 - t0) / 2;
  const tc = (t0 + t1) / 2;
  const rise = yCrown - ySpring;
  const segs = 14;
  const sh = new T.Shape();
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI;
    const x = tc + Math.cos(a) * (half + thick);
    const y = ySpring + Math.sin(a) * (rise + thick);
    if (i === 0) sh.moveTo(x, y);
    else sh.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const a = (i / segs) * Math.PI;
    const x = tc + Math.cos(a) * half;
    const y = ySpring + Math.sin(a) * rise;
    sh.lineTo(x, y);
  }
  sh.closePath();
  addExtrudedOnFace(b, f, sh, depth, o0, color, 8, true);
}

/** Add a wrought-iron vertical wall anchor (muuranker), non-overlapping in y and 0.06 m proud. */
function addWallAnchor(acc: Acc, f: Face, tc: number, y0: number, y1: number, oBase = 0) {
  const ym = (y0 + y1) / 2;
  bar(acc, 'dark', f, tc - 0.06, tc + 0.06, y0 - 0.03, y0 + 0.04, oBase, oBase + 0.07);
  bar(acc, 'bronze', f, tc - 0.04, tc + 0.04, y0 + 0.04, ym - 0.04, oBase, oBase + 0.06);
  bar(acc, 'dark', f, tc - 0.07, tc + 0.07, ym - 0.04, ym + 0.04, oBase, oBase + 0.08);
  bar(acc, 'bronze', f, tc - 0.04, tc + 0.04, ym + 0.04, y1 - 0.04, oBase, oBase + 0.06);
  bar(acc, 'dark', f, tc - 0.06, tc + 0.06, y1 - 0.04, y1 + 0.03, oBase, oBase + 0.07);
}

/** Add an angled wrought-iron diagonal tie-bar anchor parallel to the gable slope. */
function addDiagonalAnchor(
  b: BuildingTools,
  f: Face,
  t0: number, y0: number,
  t1: number, y1: number,
  oBase = 0,
) {
  const dx = t1 - t0, dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const px = (-dy / len) * 0.042, py = (dx / len) * 0.042;
  const sh = new T.Shape();
  sh.moveTo(t0 - px, y0 - py);
  sh.lineTo(t1 - px, y1 - py);
  sh.lineTo(t1 + px, y1 + py);
  sh.lineTo(t0 + px, y0 + py);
  sh.closePath();
  addExtrudedOnFace(b, f, sh, 0.065, oBase, 'bronze', 2, true);
  // Central boss bolt
  const tm = (t0 + t1) / 2, ym = (y0 + y1) / 2;
  const boss = new T.Shape();
  boss.absellipse(tm, ym, 0.065, 0.065, 0, Math.PI * 2, false, 0);
  addExtrudedOnFace(b, f, boss, 0.085, oBase, 'dark', 8, true);
}

/** Add a smooth sculpted tapered vertical sandstone fruit festoon (ExtrudeGeometry). */
function addSculptedFestoon(
  b: BuildingTools,
  f: Face,
  tc: number,
  yBottom: number,
  yTop: number,
  maxHalfW: number,
  o0 = 0.0,
  depth = 0.16,
) {
  const steps = 18;
  const sh = new T.Shape();
  sh.moveTo(tc, yBottom);
  // Right edge rising from tapered tip to fuller lobed fruit garland
  for (let i = 1; i <= steps; i++) {
    const s = i / steps;
    const y = yBottom + (yTop - yBottom) * s;
    const env = Math.pow(s, 0.55) * (0.85 + 0.15 * Math.sin(s * Math.PI));
    const lobe = 1 + 0.16 * Math.sin(s * Math.PI * 9);
    const w = maxHalfW * env * lobe;
    sh.lineTo(tc + w, y);
  }
  // Left edge descending back to tapered tip
  for (let i = steps; i >= 1; i--) {
    const s = i / steps;
    const y = yBottom + (yTop - yBottom) * s;
    const env = Math.pow(s, 0.55) * (0.85 + 0.15 * Math.sin(s * Math.PI));
    const lobe = 1 + 0.16 * Math.sin(s * Math.PI * 9);
    const w = maxHalfW * env * lobe;
    sh.lineTo(tc - w, y);
  }
  sh.closePath();
  addExtrudedOnFace(b, f, sh, depth, o0, 'stone', 8, true);
}

/** Add a smooth curved draped sandstone swag garland (ExtrudeGeometry, zero stair-stepping). */
function addCurvedSwag(
  b: BuildingTools,
  f: Face,
  tA: number, yA: number,
  tB: number, yB: number,
  sag: number,
  midThick: number,
  o0 = 0.0,
  depth = 0.15,
) {
  const segs = 20;
  const topPts: [number, number][] = [];
  const botPts: [number, number][] = [];
  for (let i = 0; i <= segs; i++) {
    const s = i / segs;
    const t = tA + (tB - tA) * s;
    const yBase = yA + (yB - yA) * s - sag * 4 * s * (1 - s);
    const halfT = (0.045 + midThick * Math.sin(s * Math.PI)) * (1 + 0.10 * Math.sin(s * Math.PI * 8));
    topPts.push([t, yBase + halfT]);
    botPts.push([t, yBase - halfT]);
  }
  const sh = new T.Shape();
  sh.moveTo(topPts[0][0], topPts[0][1]);
  for (let i = 1; i <= segs; i++) sh.lineTo(topPts[i][0], topPts[i][1]);
  for (let i = segs; i >= 0; i--) sh.lineTo(botPts[i][0], botPts[i][1]);
  sh.closePath();
  addExtrudedOnFace(b, f, sh, depth, o0, 'stone', 8, true);
}

/** Add a white painted timber box gutter (bakgoot) with evenly spaced corbel brackets (zero overlaps!). */
function addEavesGutter(acc: Acc, f: Face, tStart: number, tEnd: number, yEaves: number, bracketCount: number) {
  bar(acc, 'stone', f, tStart, tEnd, yEaves - 0.18, yEaves, 0.0, 0.25);
  bar(acc, 'stone', f, tStart - 0.02, tEnd + 0.02, yEaves, yEaves + 0.09, 0.0, 0.33);
  for (let i = 0; i < bracketCount; i++) {
    const tc = tStart + 0.25 + ((tEnd - tStart - 0.50) * i) / Math.max(1, bracketCount - 1);
    bar(acc, 'stone', f, tc - 0.045, tc + 0.045, yEaves - 0.32, yEaves - 0.18, 0.0, 0.22);
  }
}

/** Add a world-space oriented box from a local frame (origin, u, v, n) for dormers and chimneys. */
function addOrientedBox(
  acc: Acc,
  c: C,
  origin: V3,
  u: V3,
  v: V3,
  n: V3,
  u0: number, u1: number,
  v0: number, v1: number,
  n0: number, n1: number,
) {
  const P = (su: number, sv: number, sn: number): V3 => [
    origin[0] + u[0] * su + v[0] * sv + n[0] * sn,
    origin[1] + u[1] * su + v[1] * sv + n[1] * sn,
    origin[2] + u[2] * su + v[2] * sv + n[2] * sn,
  ];
  quad(acc, c, P(u0, v0, n1), P(u1, v0, n1), P(u1, v1, n1), P(u0, v1, n1));
  quad(acc, c, P(u1, v0, n0), P(u0, v0, n0), P(u0, v1, n0), P(u1, v1, n0));
  quad(acc, c, P(u1, v0, n1), P(u1, v0, n0), P(u1, v1, n0), P(u1, v1, n1));
  quad(acc, c, P(u0, v0, n0), P(u0, v0, n1), P(u0, v1, n1), P(u0, v1, n0));
  quad(acc, c, P(u0, v1, n1), P(u1, v1, n1), P(u1, v1, n0), P(u0, v1, n0));
  quad(acc, c, P(u0, v0, n0), P(u1, v0, n0), P(u1, v0, n1), P(u0, v0, n1));
}

export function buildAdmiraliteitslijnbaan(b: BuildingTools) {
  const acc = new Acc(b);

  // Exact BAG polygon vertices (native east/south metres)
  const rawPoly = source.polygon as PlanPoint[];
  const ring = ccw(rawPoly);
  const faces: Face[] = ring.map((a, i) => faceOf(a, ring[(i + 1) % ring.length]));
  const bearingOf = (f: Face) => ((Math.atan2(f.n[0], -f.n[1]) * 180) / Math.PI + 360) % 360;

  const frontFace = faces.find(f => Math.abs(bearingOf(f) - 210) < 15)!;  // 14.92 m, SW Oostenburgergracht
  const seFace = faces.find(f => Math.abs(bearingOf(f) - 134) < 15)!;     // 10.85 m, SE side
  const rearFace = faces.find(f => Math.abs(bearingOf(f) - 45) < 15)!;    // 14.60 m, NE rear gable
  const nwExposed = faces.find(f => Math.abs(bearingOf(f) - 314) < 15 && f.L > 7.3)!; // 7.86 m, NW rear exposed
  const nwParty = faces.find(f => Math.abs(bearingOf(f) - 313) < 15 && f.L <= 7.3)!;  // 6.86 m, NW party wall

  // =========================================================================
  // 1. FRONT GABLE FACADE (SW Oostenburgergracht, 14.92 m, 1660 Dutch Baroque)
  // =========================================================================
  {
    const f = frontFace;
    const L = f.L; // 14.92 m
    const tc = L / 2; // 7.46 m
    // Raised shoulder (y = 5.45 m) and wide truncated top cornice (t = 3.02..11.90 m, 8.88 m wide, y = 10.35 m)
    const shL = 0.85, shR = L - 0.85;
    const topL = 3.02, topR = L - 3.02; // 3.02 .. 11.90 m

    const gBays = [1.48, 3.86, 6.24, 8.68, 11.06, 13.44];
    const uBays = [3.86, 6.24, 8.68, 11.06];
    const ocBays = [3.59, 11.33]; // Aligned cleanly inside wider diagonal gable slopes

    const makeFrontShape = (tInset = 0) => {
      const sh = new T.Shape();
      sh.moveTo(tInset, 0);
      sh.lineTo(L - tInset, 0);
      sh.lineTo(L - tInset, SHOULDER_Y);
      sh.lineTo(shR, SHOULDER_Y);
      sh.lineTo(topR, FRONT_TOP_Y);
      sh.lineTo(topL, FRONT_TOP_Y);
      sh.lineTo(shL, SHOULDER_Y);
      sh.lineTo(tInset, SHOULDER_Y);
      sh.closePath();
      return sh;
    };

    // (a) Outer brick wall layer (o = -0.11..0.0) with recessed segmental-arched niches (spaarvelden)
    const outerShape = makeFrontShape(0);
    gBays.forEach((bt, idx) => {
      if (idx === 1) {
        outerShape.holes.push(rectPath(bt - 0.92, bt + 0.92, 0.001, 3.60));
      } else {
        outerShape.holes.push(segmentalArchPath(bt - 0.94, bt + 0.94, 0.56, 3.55, 4.04));
      }
    });
    for (const bt of uBays) {
      outerShape.holes.push(segmentalArchPath(bt - 0.94, bt + 0.94, 5.14, 6.62, 7.12));
    }
    for (const bt of ocBays) {
      outerShape.holes.push(ellipsePath(bt, 8.32, 0.42, 0.55));
    }
    addExtrudedOnFace(b, f, outerShape, 0.11, -0.11, 'brick', 14, true, L);

    // (b) Continuous inner brick wall layer (o = -0.32..-0.11, inset 0.35 m from corners)
    const innerShape = makeFrontShape(0.35);
    gBays.forEach((bt, idx) => {
      if (idx === 1) {
        innerShape.holes.push(rectPath(bt - 0.88, bt + 0.88, 0.001, 3.56));
      } else {
        innerShape.holes.push(rectPath(bt - 0.81, bt + 0.81, 0.64, 3.52));
      }
    });
    for (const bt of uBays) {
      innerShape.holes.push(rectPath(bt - 0.83, bt + 0.83, 5.20, 6.56));
    }
    for (const bt of ocBays) {
      innerShape.holes.push(ellipsePath(bt, 8.32, 0.42, 0.55));
    }
    addExtrudedOnFace(b, f, innerShape, 0.29, -0.40, 'greyBrick', 14, false);

    // (c) Ground-floor openings
    gBays.forEach((bt, idx) => {
      if (idx === 1) {
        // Bay 2: recessed dark-green double panelled doors (y=0.08..2.38) + glazed transom (y=2.38..3.56)
        rect(acc, 'green', f, bt - 0.88, bt + 0.88, 0.08, 2.38, -0.31);
        rect(acc, 'glass', f, bt - 0.88, bt + 0.88, 2.38, 3.56, -0.31);
        bar(acc, 'frame', f, bt - 0.88, bt - 0.76, 0.08, 3.56, -0.30, -0.11);
        bar(acc, 'frame', f, bt + 0.76, bt + 0.88, 0.08, 3.56, -0.30, -0.11);
        bar(acc, 'frame', f, bt - 0.76, bt + 0.76, 3.44, 3.56, -0.30, -0.11);
        bar(acc, 'frame', f, bt - 0.76, bt + 0.76, 2.34, 2.46, -0.30, -0.12);
        bar(acc, 'frame', f, bt - 0.035, bt + 0.035, 2.46, 3.44, -0.26, -0.14);
        for (const side of [-1, 1]) {
          const st0 = side < 0 ? bt - 0.76 : bt + 0.035;
          const st1 = side < 0 ? bt - 0.035 : bt + 0.76;
          for (let c = 1; c <= 2; c++) {
            const x = st0 + ((st1 - st0) * c) / 3;
            bar(acc, 'frame', f, x - 0.014, x + 0.014, 2.46, 3.44, -0.25, -0.18);
          }
          for (let r = 1; r <= 2; r++) {
            const y = 2.46 + ((3.44 - 2.46) * r) / 3;
            bar(acc, 'frame', f, st0, st1, y - 0.014, y + 0.014, -0.25, -0.18);
          }
        }
        bar(acc, 'dark', f, bt - 0.02, bt + 0.02, 0.08, 2.34, -0.31, -0.24);
        for (const side of [-1, 1]) {
          const dx0 = side < 0 ? bt - 0.70 : bt + 0.08;
          const dx1 = side < 0 ? bt - 0.08 : bt + 0.70;
          bar(acc, 'dark', f, dx0, dx1, 1.32, 1.38, -0.31, -0.25);
          bar(acc, 'dark', f, dx0, dx1, 2.12, 2.18, -0.31, -0.25);
          bar(acc, 'dark', f, dx0, dx1, 0.28, 0.34, -0.31, -0.25);
          bar(acc, 'dark', f, dx0, dx1, 1.06, 1.12, -0.31, -0.25);
        }
        bar(acc, 'stone', f, bt - 0.92, bt + 0.92, 0.0, 0.08, -0.32, 0.06);
      } else {
        const wt0 = bt - 0.81, wt1 = bt + 0.81, wy0 = 0.64, wy1 = 3.52;
        const isShuttered = idx === 0 || idx === 2;
        if (isShuttered) {
          rect(acc, 'glass', f, wt0, wt1, 2.02, wy1, -0.31);
          addWindowJoinery(acc, f, wt0, wt1, wy0, wy1, -0.22, -0.11, 6, 4, {
            frameW: 0.10,
            muntinW: 0.022,
            shutterBottomY: 2.02,
            shutterColor: 'green',
            sillProj: 0.06,
          });
        } else {
          // Bays 4-6: 4x3 upper + 4x3 lower (4x6 total, matching w01-210.jpg!)
          rect(acc, 'glass', f, wt0, wt1, wy0, wy1, -0.31);
          addWindowJoinery(acc, f, wt0, wt1, wy0, wy1, -0.22, -0.11, 4, 6, {
            frameW: 0.10,
            muntinW: 0.026,
            transomY: 2.08,
            sillProj: 0.06,
          });
        }
        addBrickArchRing(b, f, bt - 0.94, bt + 0.94, 3.55, 4.04, 0.15, 0.0, 0.06, 'greyBrick');
      }
    });

    // (d) First-floor 4 arched niches + paired 2x3 casements (4x3 total per window, matching w01-210.jpg!)
    for (const bt of uBays) {
      const wt0 = bt - 0.83, wt1 = bt + 0.83, wy0 = 5.20, wy1 = 6.56;
      rect(acc, 'glass', f, wt0, wt1, wy0, wy1, -0.31);
      addWindowJoinery(acc, f, wt0, wt1, wy0, wy1, -0.22, -0.11, 4, 3, {
        frameW: 0.085,
        muntinW: 0.024,
        centerMullion: true,
        sillProj: 0.06,
      });
      addBrickArchRing(b, f, bt - 0.94, bt + 0.94, 6.62, 7.12, 0.14, 0.0, 0.06, 'greyBrick');
    }

    // (e) Two upper-gable oval oculus windows (t = 3.59 & 11.33, yc = 8.32) + white hoist-beam hoods
    for (const bt of ocBays) {
      const yc = 8.32;
      const gl = new T.Shape();
      gl.absellipse(bt, yc, 0.40, 0.53, 0, Math.PI * 2, false, 0);
      addPlanarOnFace(b, f, gl, -0.24, 'glass', 16);

      bar(acc, 'frame', f, bt - 0.032, bt + 0.032, yc - 0.51, yc + 0.51, -0.22, -0.11);
      bar(acc, 'frame', f, bt - 0.38, bt + 0.38, yc - 0.032, yc + 0.032, -0.22, -0.11);

      const wreath = new T.Shape();
      wreath.absellipse(bt, yc, 0.66, 0.80, 0, Math.PI * 2, false, 0);
      wreath.holes.push(ellipsePath(bt, yc, 0.40, 0.53));
      addExtrudedOnFace(b, f, wreath, 0.16, 0.0, 'stone', 18, true);
      bar(acc, 'stone', f, bt - 0.24, bt + 0.24, yc + 0.78, yc + 0.94, 0.0, 0.18);
      bar(acc, 'stone', f, bt - 0.22, bt + 0.22, yc - 0.94, yc - 0.78, 0.0, 0.18);
      bar(acc, 'stone', f, bt - 0.76, bt - 0.64, yc - 0.26, yc + 0.26, 0.0, 0.16);
      bar(acc, 'stone', f, bt + 0.64, bt + 0.76, yc - 0.26, yc + 0.26, 0.0, 0.16);

      // Projecting white painted timber hoist-beam hood cleanly clearing the widened diagonal coping
      const hy = 9.25;
      bar(acc, 'stone', f, bt - 0.42, bt + 0.42, hy + 0.12, hy + 0.28, 0.0, 0.54);
      bar(acc, 'stone', f, bt - 0.50, bt + 0.50, hy + 0.28, hy + 0.38, 0.0, 0.62);
      bar(acc, 'stone', f, bt - 0.34, bt - 0.20, hy - 0.06, hy + 0.12, 0.0, 0.40);
      bar(acc, 'stone', f, bt + 0.20, bt + 0.34, hy - 0.06, hy + 0.12, 0.0, 0.40);
      bar(acc, 'dark', f, bt - 0.07, bt + 0.07, hy + 0.02, hy + 0.12, 0.0, 0.56);
      bar(acc, 'dark', f, bt - 0.03, bt + 0.03, hy - 0.18, hy + 0.02, 0.42, 0.48);
    }

    // (f) Central Baroque Admiralty Coat of Arms, Smooth Curved Swags & Tapered Vertical Festoons
    {
      const shOuter = new T.Shape();
      shOuter.moveTo(tc - 0.42, 9.02);
      shOuter.lineTo(tc + 0.42, 9.02);
      shOuter.lineTo(tc + 0.40, 8.42);
      shOuter.lineTo(tc, 8.06);
      shOuter.lineTo(tc - 0.40, 8.42);
      shOuter.closePath();
      addExtrudedOnFace(b, f, shOuter, 0.14, 0.0, 'stone', 8, true);

      const shField = new T.Shape();
      shField.moveTo(tc - 0.30, 8.92);
      shField.lineTo(tc + 0.30, 8.92);
      shField.lineTo(tc + 0.28, 8.46);
      shField.lineTo(tc, 8.20);
      shField.lineTo(tc - 0.28, 8.46);
      shField.closePath();
      addExtrudedOnFace(b, f, shField, 0.06, 0.14, 'blue', 8, true);

      for (const dir of [-1, 1]) {
        const anchorBar = new T.Shape();
        const dx = 0.20 * dir;
        anchorBar.moveTo(tc - dx - 0.03, 8.34);
        anchorBar.lineTo(tc - dx + 0.03, 8.34);
        anchorBar.lineTo(tc + dx + 0.03, 8.84);
        anchorBar.lineTo(tc + dx - 0.03, 8.84);
        anchorBar.closePath();
        addExtrudedOnFace(b, f, anchorBar, 0.06, 0.20, 'stone', 4, true);
      }

      // Circular sandstone ring/medallion above shield (y = 9.52)
      const ringM = new T.Shape();
      ringM.absellipse(tc, 9.52, 0.32, 0.32, 0, Math.PI * 2, false, 0);
      ringM.holes.push(ellipsePath(tc, 9.52, 0.15, 0.15));
      addExtrudedOnFace(b, f, ringM, 0.16, 0.0, 'stone', 16, true);
      bar(acc, 'stone', f, tc - 0.14, tc + 0.14, 9.02, 9.21, 0.0, 0.15);

      // Tapered sculpted pendant hanging below the Admiralty shield (y = 6.95..8.06)
      addSculptedFestoon(b, f, tc, 6.95, 8.06, 0.17, 0.0, 0.15);

      // Two long tapered vertical carved sandstone fruit festoons at t = 4.95 and t = 9.97 (y = 6.90..9.80)
      addSculptedFestoon(b, f, 4.95, 6.90, 9.80, 0.20, 0.0, 0.16);
      addSculptedFestoon(b, f, 9.97, 6.90, 9.80, 0.20, 0.0, 0.16);

      // Two smooth curved draped sandstone swags connecting festoon tops (4.95 / 9.97, y=9.76) to central ring (tc, y=9.58)
      addCurvedSwag(b, f, 4.98, 9.76, tc - 0.26, 9.58, 0.44, 0.14, 0.0, 0.15);
      addCurvedSwag(b, f, tc + 0.26, 9.58, 9.94, 9.76, 0.44, 0.14, 0.0, 0.15);
    }

    // (g) Scrolled Bentheimer sandstone klauwstukken on raised 5.45 m shoulders + diagonal gable coping
    for (const side of [-1, 1]) {
      const sEdge = side < 0 ? 0 : L;
      const sIn = side < 0 ? shL : shR;
      const tTop = side < 0 ? topL : topR;

      // Horizontal sandstone shelf under klauwstuk at y = 5.45 m
      bar(acc, 'stone', f, Math.min(sEdge, sIn + side * 0.20), Math.max(sEdge, sIn + side * 0.20), SHOULDER_Y - 0.18, SHOULDER_Y + 0.06, -0.05, 0.24);
      // Carved sandstone volute scroll (klauwstuk) rising from 5.45 m to 6.45 m
      const kShape = new T.Shape();
      const k0 = side < 0 ? 0.05 : L - 0.05;
      const k1 = side < 0 ? shL + 0.22 : shR - 0.22;
      kShape.moveTo(k0, SHOULDER_Y + 0.06);
      kShape.lineTo(k1, SHOULDER_Y + 0.06);
      kShape.lineTo(k1, SHOULDER_Y + 1.00);
      kShape.lineTo(k0 + (k1 - k0) * 0.38, SHOULDER_Y + 0.72);
      kShape.lineTo(k0, SHOULDER_Y + 0.36);
      kShape.closePath();
      addExtrudedOnFace(b, f, kShape, 0.24, -0.06, 'stone', 8);
      const vc = side < 0 ? 0.48 : L - 0.48;
      const boss = new T.Shape();
      boss.absellipse(vc, SHOULDER_Y + 0.40, 0.26, 0.24, 0, Math.PI * 2, false, 0);
      addExtrudedOnFace(b, f, boss, 0.07, 0.18, 'stone', 14, true);

      // Diagonal sandstone coping (deklijst) along the widened gable slope from shoulder (5.45 m) to top cornice (10.35 m)
      const dx = tTop - sIn;
      const dy = FRONT_TOP_Y - SHOULDER_Y;
      const len = Math.hypot(dx, dy);
      const nx = (-dy / len) * (side < 0 ? 1 : -1) * 0.26;
      const ny = (dx / len) * (side < 0 ? 1 : -1) * 0.26;
      const cope = new T.Shape();
      cope.moveTo(sIn - side * 0.12, SHOULDER_Y + 0.05);
      cope.lineTo(tTop - side * 0.06, FRONT_TOP_Y - 0.18);
      cope.lineTo(tTop - side * 0.06 + nx, FRONT_TOP_Y - 0.18 + ny);
      cope.lineTo(sIn - side * 0.12 + nx, SHOULDER_Y + 0.05 + ny);
      cope.closePath();
      addExtrudedOnFace(b, f, cope, 0.34, -0.14, 'stone', 4);
    }

    // (h) Wide horizontal top sandstone cornice (t 3.02..11.90 m, y 10.35 m) + corner ball finials (t 3.33 & 11.59 m)
    bar(acc, 'stone', f, topL - 0.22, topR + 0.22, FRONT_TOP_Y - 0.20, FRONT_TOP_Y + 0.04, -0.32, 0.24);
    bar(acc, 'stone', f, topL - 0.32, topR + 0.32, FRONT_TOP_Y + 0.04, FRONT_TOP_Y + 0.18, -0.34, 0.34);

    for (const ft of [3.33, 11.59]) {
      bar(acc, 'stone', f, ft - 0.22, ft + 0.22, FRONT_TOP_Y + 0.18, FRONT_TOP_Y + 0.42, -0.20, 0.22);
      const ball = new T.Shape();
      ball.absellipse(ft, FRONT_TOP_Y + 0.60, 0.20, 0.20, 0, Math.PI * 2, false, 0);
      addExtrudedOnFace(b, f, ball, 0.36, -0.18, 'stone', 14);
    }

    // Articulated crowning sandstone sculpture: central crowned Admiralty crest flanked by two
    // distinct inward-facing rampant lions separated by real open sky gaps!
    {
      const baseY = FRONT_TOP_Y + 0.18; // 10.53 m
      bar(acc, 'stone', f, tc - 1.52, tc + 1.52, baseY, baseY + 0.18, -0.22, 0.24);
      // Central crowned Admiralty shield cartouche
      const crest = new T.Shape();
      crest.moveTo(tc - 0.36, baseY + 0.18);
      crest.lineTo(tc + 0.36, baseY + 0.18);
      crest.lineTo(tc + 0.42, baseY + 0.72);
      crest.lineTo(tc + 0.22, baseY + 0.94);
      crest.lineTo(tc, baseY + 1.06);
      crest.lineTo(tc - 0.22, baseY + 0.94);
      crest.lineTo(tc - 0.42, baseY + 0.72);
      crest.closePath();
      addExtrudedOnFace(b, f, crest, 0.34, -0.17, 'stone', 8);
      // Raised central crest boss
      const cboss = new T.Shape();
      cboss.absellipse(tc, baseY + 0.54, 0.22, 0.26, 0, Math.PI * 2, false, 0);
      addExtrudedOnFace(b, f, cboss, 0.07, 0.17, 'stone', 10, true);

      // Two articulated inward-facing rampant lions with real open sky gap between torso & crest
      for (const side of [-1, 1]) {
        const lion = new T.Shape();
        // Hind legs on plinth (outer) -> arched back -> raised head & mane -> front paws reaching to crest
        lion.moveTo(tc + side * 0.78, baseY + 0.18);
        lion.lineTo(tc + side * 1.42, baseY + 0.18);
        lion.lineTo(tc + side * 1.38, baseY + 0.48);
        lion.lineTo(tc + side * 1.18, baseY + 0.74); // curled tail/back
        lion.lineTo(tc + side * 0.94, baseY + 0.96); // raised head & mane
        lion.lineTo(tc + side * 0.64, baseY + 0.92); // snout facing inward
        lion.lineTo(tc + side * 0.40, baseY + 0.74); // upper paw touching crest
        lion.lineTo(tc + side * 0.40, baseY + 0.62);
        lion.lineTo(tc + side * 0.62, baseY + 0.64); // open sky gap under paw!
        lion.lineTo(tc + side * 0.58, baseY + 0.36); // inner chest & foreleg
        lion.closePath();
        addExtrudedOnFace(b, f, lion, 0.30, -0.15, 'stone', 8);
      }
    }

    // (i) Wrought-iron wall anchors: 5 first-floor + 2 mid-gable + 2 high vertical + 2 diagonal slope anchors!
    for (const at of [2.56, 5.05, 7.46, 9.87, 12.36]) {
      addWallAnchor(acc, f, at, 5.38, 6.28, 0.0);
    }
    for (const at of [6.24, 8.68]) {
      addWallAnchor(acc, f, at, 7.62, 8.52, 0.0);
    }
    // 2 high vertical anchors near t = 4.40 and t = 10.52 (y = 8.95..9.75)
    for (const at of [4.40, 10.52]) {
      addWallAnchor(acc, f, at, 8.95, 9.75, 0.0);
    }
    // 2 diagonal tie-bar anchors angled parallel to the gable coping outside the oval oculi
    addDiagonalAnchor(b, f, 2.38, 7.95, 2.82, 8.85, 0.0);
    addDiagonalAnchor(b, f, L - 2.38, 7.95, L - 2.82, 8.85, 0.0);

    // Split plinth around bay-2 entrance threshold + street-name plaque + corner downspout
    bar(acc, 'greyBrick', f, 0, gBays[1] - 0.92, 0.0, 0.34, 0.0, 0.06);
    bar(acc, 'greyBrick', f, gBays[1] + 0.92, L, 0.0, 0.34, 0.0, 0.06);
    bar(acc, 'blue', f, L - 0.85, L - 0.12, 4.02, 4.30, 0.0, 0.06);
    bar(acc, 'dark', f, 0.08, 0.19, 0.34, SHOULDER_Y - 0.18, 0.0, 0.12);

    // Back-face of front gable parapet placed cleanly behind ALL recessed glass (o = -0.58..-0.42)
    const backGable = new T.Shape();
    backGable.moveTo(0, EAVES_Y);
    backGable.lineTo(L, EAVES_Y);
    backGable.lineTo(L, SHOULDER_Y);
    backGable.lineTo(shR, SHOULDER_Y);
    backGable.lineTo(topR, FRONT_TOP_Y);
    backGable.lineTo(topL, FRONT_TOP_Y);
    backGable.lineTo(shL, SHOULDER_Y);
    backGable.lineTo(0, SHOULDER_Y);
    backGable.closePath();
    addExtrudedOnFace(b, f, backGable, 0.16, -0.58, 'greyBrick', 4);
  }

  // =========================================================================
  // 2. SE SIDE WALL (10.85 m, bearing 134 deg, w03-135 & w03-135.alt.jpg)
  //    4 recessed brick arches: bays 1, 2, 4 blind; bay 3 is a FULL-HEIGHT
  //    white-framed entrance doorway (y 0..3.35 m) with arched dark-green door,
  //    glazed sidelights, thick white transom & diamond-lattice bovenlicht!
  //    4 iron wall anchors (including left of bay 1 at t = 0.35 m).
  // =========================================================================
  {
    const f = seFace;
    const L = f.L; // 10.85 m
    const archBays = [1.45, 4.05, 6.65, 9.25];
    const bt3 = archBays[2];
    const wt0 = bt3 - 0.80, wt1 = bt3 + 0.80, wy0 = 0.001, wy1 = 3.35;

    // Outer brick layer (o = -0.11..0.0) with 4 recessed segmental-arched niches (bay 3 reaches ground)
    const outer = new T.Shape();
    outer.moveTo(0, 0);
    outer.lineTo(L, 0);
    outer.lineTo(L, EAVES_Y);
    outer.lineTo(0, EAVES_Y);
    outer.closePath();
    archBays.forEach((bt, idx) => {
      outer.holes.push(segmentalArchPath(bt - 0.96, bt + 0.96, idx === 2 ? 0.001 : 0.34, 3.45, 3.98));
    });
    addExtrudedOnFace(b, f, outer, 0.11, -0.11, 'brick', 12, true, L);

    // Continuous inner brick backing wall (o = -0.32..-0.11, inset 0.35 m from corners)
    const inner = new T.Shape();
    inner.moveTo(0.35, 0);
    inner.lineTo(L - 0.35, 0);
    inner.lineTo(L - 0.35, EAVES_Y);
    inner.lineTo(0.35, EAVES_Y);
    inner.closePath();
    inner.holes.push(rectPath(wt0, wt1, wy0, wy1));
    addExtrudedOnFace(b, f, inner, 0.21, -0.32, 'greyBrick', 8, true);

    // Bay 3 FULL-HEIGHT white-framed entrance doorway (y = 0.0..3.35 m)
    {
      const yTransom0 = 2.12, yTransom1 = 2.28;
      // Outer cream-white timber doorway frame (jambs, head, thick horizontal transom)
      bar(acc, 'frame', f, wt0, wt0 + 0.10, 0.06, wy1, -0.24, -0.11);
      bar(acc, 'frame', f, wt1 - 0.10, wt1, 0.06, wy1, -0.24, -0.11);
      bar(acc, 'frame', f, wt0 + 0.10, wt1 - 0.10, wy1 - 0.10, wy1, -0.24, -0.11);
      bar(acc, 'frame', f, wt0 + 0.10, wt1 - 0.10, yTransom0, yTransom1, -0.24, -0.11);

      // Inner door jambs separating central dark-green door from narrow flanking glazed sidelights
      const slInnerL = wt0 + 0.30, slInnerR = wt1 - 0.30;
      bar(acc, 'frame', f, slInnerL, slInnerL + 0.09, 0.06, yTransom0, -0.24, -0.11);
      bar(acc, 'frame', f, slInnerR - 0.09, slInnerR, 0.06, yTransom0, -0.24, -0.11);

      // Left & right glazed sidelights (y = 0.72..2.12 m) over solid white panelled lower aprons (y = 0.06..0.72 m)
      for (const [s0, s1] of [[wt0 + 0.10, slInnerL], [slInnerR, wt1 - 0.10]] as [number, number][]) {
        bar(acc, 'frame', f, s0, s1, 0.06, 0.72, -0.28, -0.14);
        rect(acc, 'glass', f, s0, s1, 0.72, yTransom0, -0.31);
        // Sidelight horizontal muntin bar
        bar(acc, 'frame', f, s0, s1, 1.40, 1.44, -0.25, -0.16);
      }

      // Central arched-head dark-green entrance door (t = slInnerL+0.09 .. slInnerR-0.09, y = 0.06..2.12 m)
      const d0 = slInnerL + 0.09, d1 = slInnerR - 0.09;
      rect(acc, 'green', f, d0, d1, 0.06, yTransom0, -0.31);
      // Curved white arch spandrels in upper corners of door opening (matches w03-135.alt.jpg!)
      const spandrelL = new T.Shape();
      spandrelL.moveTo(d0, yTransom0 - 0.18);
      spandrelL.lineTo(d0 + 0.20, yTransom0);
      spandrelL.lineTo(d0, yTransom0);
      spandrelL.closePath();
      addExtrudedOnFace(b, f, spandrelL, 0.12, -0.24, 'frame', 4, true);
      const spandrelR = new T.Shape();
      spandrelR.moveTo(d1, yTransom0 - 0.18);
      spandrelR.lineTo(d1, yTransom0);
      spandrelR.lineTo(d1 - 0.20, yTransom0);
      spandrelR.closePath();
      addExtrudedOnFace(b, f, spandrelR, 0.12, -0.24, 'frame', 4, true);
      // Recessed door panel rails (6 cm proud of -0.31 door back)
      bar(acc, 'dark', f, d0 + 0.08, d1 - 0.08, 1.05, 1.11, -0.31, -0.25);
      bar(acc, 'dark', f, d0 + 0.08, d1 - 0.08, 0.24, 0.30, -0.31, -0.25);
      // Low stone doorway threshold
      bar(acc, 'stone', f, wt0 - 0.04, wt1 + 0.04, 0.0, 0.06, -0.32, 0.06);

      // Upper rectangular diamond/W-lattice bovenlicht transom (y = 2.28..3.25 m)
      const btTop0 = wt0 + 0.10, btTop1 = wt1 - 0.10, by0 = yTransom1, by1 = wy1 - 0.10;
      rect(acc, 'glass', f, btTop0, btTop1, by0, by1, -0.31);
      const cx = (btTop0 + btTop1) / 2, cy = (by0 + by1) / 2;
      const hw = (btTop1 - btTop0) / 2, hh = (by1 - by0) / 2;
      const diagBars: [[number, number], [number, number]][] = [
        [[cx - hw, cy - hh], [cx, cy + hh]],
        [[cx, cy + hh], [cx + hw, cy - hh]],
        [[cx - hw, cy + hh], [cx, cy - hh]],
        [[cx, cy - hh], [cx + hw, cy + hh]],
        [[cx - hw * 0.5, cy], [cx, cy + hh]],
        [[cx + hw * 0.5, cy], [cx, cy + hh]],
      ];
      for (const [[x0, y0], [x1, y1]] of diagBars) {
        const dx = x1 - x0, dy = y1 - y0;
        const dl = Math.hypot(dx, dy);
        const px = (-dy / dl) * 0.022, py = (dx / dl) * 0.022;
        const dSh = new T.Shape();
        dSh.moveTo(x0 - px, y0 - py);
        dSh.lineTo(x1 - px, y1 - py);
        dSh.lineTo(x1 + px, y1 + py);
        dSh.lineTo(x0 + px, y0 + py);
        dSh.closePath();
        addExtrudedOnFace(b, f, dSh, 0.06, -0.25, 'dark', 2, true);
      }
    }

    for (const bt of archBays) {
      addBrickArchRing(b, f, bt - 0.96, bt + 0.96, 3.45, 3.98, 0.15, 0.0, 0.06, 'greyBrick');
    }
    // 4 vertical iron wall anchors (including left of Bay 1 at t = 0.35 m, matching w03-135.alt.jpg!)
    for (const at of [0.35, 2.75, 5.35, 7.95]) {
      addWallAnchor(acc, f, at, 3.10, 4.15, 0.0);
    }
    addEavesGutter(acc, f, 0.0, L, EAVES_Y, 16);
    bar(acc, 'dark', f, L - 0.42, L - 0.30, 0.34, EAVES_Y - 0.18, 0.0, 0.13);
    // Split plinth cleanly around Bay 3 full-height entrance doorway
    bar(acc, 'greyBrick', f, 0, wt0 - 0.04, 0.0, 0.34, 0.0, 0.06);
    bar(acc, 'greyBrick', f, wt1 + 0.04, L, 0.0, 0.34, 0.0, 0.06);
  }

  // =========================================================================
  // 3. NE REAR GABLE WALL (14.60 m, bearing 45 deg, w02-45)
  // =========================================================================
  {
    const f = rearFace;
    const L = f.L; // 14.60 m
    const tc = L / 2;

    const rearShape = new T.Shape();
    rearShape.moveTo(0, 0);
    rearShape.lineTo(L, 0);
    rearShape.lineTo(L, EAVES_Y);
    rearShape.lineTo(tc + 0.45, REAR_APEX_Y);
    rearShape.lineTo(tc - 0.45, REAR_APEX_Y);
    rearShape.lineTo(0, EAVES_Y);
    rearShape.closePath();

    const gBays = [2.4, 5.6, 9.0, 12.2];
    const uBays = [4.4, 7.3, 10.2];
    for (const bt of gBays) rearShape.holes.push(rectPath(bt - 0.75, bt + 0.75, 0.90, 3.20));
    for (const bt of uBays) rearShape.holes.push(rectPath(bt - 0.72, bt + 0.72, 5.05, 6.45));
    rearShape.holes.push(rectPath(tc - 0.62, tc + 0.62, 7.20, 8.48));

    addExtrudedOnFace(b, f, rearShape, 0.28, -0.28, 'brick', 8, true, L);

    for (const bt of gBays) {
      rect(acc, 'glass', f, bt - 0.75, bt + 0.75, 0.90, 3.20, -0.27);
      addWindowJoinery(acc, f, bt - 0.75, bt + 0.75, 0.90, 3.20, -0.26, -0.05, 4, 6, {
        frameW: 0.08,
        muntinW: 0.026,
        transomY: 2.05,
        sillProj: 0.13,
      });
      addBrickArchRing(b, f, bt - 0.80, bt + 0.80, 3.16, 3.48, 0.14, 0.0, 0.06, 'greyBrick');
    }
    for (const bt of uBays) {
      rect(acc, 'glass', f, bt - 0.72, bt + 0.72, 5.05, 6.45, -0.27);
      addWindowJoinery(acc, f, bt - 0.72, bt + 0.72, 5.05, 6.45, -0.26, -0.05, 4, 3, {
        frameW: 0.08,
        muntinW: 0.024,
        centerMullion: true,
        sillProj: 0.13,
      });
    }
    rect(acc, 'glass', f, tc - 0.62, tc + 0.62, 7.20, 8.48, -0.27);
    addWindowJoinery(acc, f, tc - 0.62, tc + 0.62, 7.20, 8.48, -0.26, -0.05, 4, 3, {
      frameW: 0.08,
      muntinW: 0.024,
      centerMullion: true,
      sillProj: 0.13,
    });

    // Wide zinc/lead gable verge flashing along both rear gable slopes (visible on right of w03-135.jpg!)
    for (const side of [-1, 1]) {
      const sEdge = side < 0 ? 0 : L;
      const tTop = side < 0 ? tc - 0.45 : tc + 0.45;
      const dx = tTop - sEdge, dy = REAR_APEX_Y - EAVES_Y;
      const len = Math.hypot(dx, dy);
      const nx = (-dy / len) * (side < 0 ? 1 : -1) * 0.28;
      const ny = (dx / len) * (side < 0 ? 1 : -1) * 0.28;
      const verge = new T.Shape();
      verge.moveTo(sEdge, EAVES_Y);
      verge.lineTo(tTop, REAR_APEX_Y);
      verge.lineTo(tTop + nx, REAR_APEX_Y + ny);
      verge.lineTo(sEdge + nx, EAVES_Y + ny);
      verge.closePath();
      addExtrudedOnFace(b, f, verge, 0.56, -0.48, 'slate', 4);
    }
    bar(acc, 'brick', f, tc - 0.46, tc + 0.46, REAR_APEX_Y, 10.95, -0.48, 0.08);
    bar(acc, 'stone', f, tc - 0.52, tc + 0.52, 10.95, 11.06, -0.52, 0.12);
    for (const at of [4.0, 7.3, 10.6]) {
      addWallAnchor(acc, f, at, 3.80, 4.65, 0.0);
    }
    bar(acc, 'greyBrick', f, 0, L, 0.0, 0.34, 0.0, 0.06);
  }

  // =========================================================================
  // 4. NW EXPOSED REAR WALL (7.86 m) + NW PARTY WALL (6.86 m)
  // =========================================================================
  {
    const f = nwExposed;
    const L = f.L; // 7.86 m
    const ops: Op[] = [
      {t0: 1.50, t1: 2.95, y0: 1.45, y1: 3.30, depth: 0.26, rev: 'greyBrick', back: 'glass'},
      {t0: 4.85, t1: 6.30, y0: 1.45, y1: 3.30, depth: 0.26, rev: 'greyBrick', back: 'glass'},
    ];
    cutWall(acc, f, 0, EAVES_Y, 'brick', ops);
    for (const op of ops) {
      addWindowJoinery(acc, f, op.t0, op.t1, op.y0, op.y1, -0.25, -0.04, 4, 4, {
        frameW: 0.08,
        muntinW: 0.025,
        centerMullion: true,
        sillProj: 0.12,
      });
      addBrickArchRing(b, f, op.t0 - 0.06, op.t1 + 0.06, op.y1 - 0.04, op.y1 + 0.34, 0.14, 0.0, 0.06, 'greyBrick');
    }
    addEavesGutter(acc, f, 0.0, L, EAVES_Y, 10);
    bar(acc, 'greyBrick', f, 0, L, 0.0, 0.34, 0.0, 0.06);

    // NW party wall (plain brick, declared in partyWallBearings: [313])
    rect(acc, 'brick', nwParty, 0, nwParty.L, 0, EAVES_Y, 0);
  }

  // =========================================================================
  // 5. STEEP DARK-GREY PANTILE SADDLE ROOF (zadeldak), DORMERS & 3 CHIMNEYS
  //    Clean slate roof slopes (no floating black ribs), trimmed ridge beam
  //    stopping inside both gables, light-cheeked 4x4 dormers, 3 brick chimneys
  // =========================================================================
  {
    const v1: V3 = [-10.264, EAVES_Y, 1.670];
    const v2: V3 = [2.719, EAVES_Y, 9.017];
    const v3: V3 = [10.264, EAVES_Y, 1.225];
    const v4: V3 = [-0.136, EAVES_Y, -9.017];
    const rFront: V3 = [(-10.264 + 2.719) / 2, RIDGE_Y, (1.670 + 9.017) / 2];
    const rRear: V3 = [(10.264 - 0.136) / 2, RIDGE_Y, (1.225 - 9.017) / 2];

    quad(acc, 'slate', v2, v3, rRear, rFront);
    quad(acc, 'slate', v4, v1, rFront, rRear);

    const lerp3 = (a: V3, c: V3, t: number): V3 => [
      a[0] + (c[0] - a[0]) * t,
      a[1] + (c[1] - a[1]) * t,
      a[2] + (c[2] - a[2]) * t,
    ];

    const rdx = rRear[0] - rFront[0], rdz = rRear[2] - rFront[2];
    const rLen = Math.hypot(rdx, rdz);
    const ru: V3 = [rdx / rLen, 0, rdz / rLen];
    const rv: V3 = [0, 1, 0];
    const rn: V3 = [-ru[2], 0, ru[0]];
    // Ridge beam trimmed cleanly inside BOTH gables [0.65 .. rLen - 0.35] in roof 'slate' material
    addOrientedBox(acc, 'slate', rFront, ru, rv, rn, 0.65, rLen - 0.35, -0.05, 0.18, -0.16, 0.16);

    // Dutch roof dormer (dakkapel): light grey-white cheeks ('stone'), 4x4 paired casements (2x4 per leaf)
    const addDormer = (face: Face, tCenter: number, yBase: number, width: number, height: number, oRoof: number) => {
      const f = face;
      const hw = width / 2;
      const u: V3 = [f.u[0], 0, f.u[1]];
      const v: V3 = [0, 1, 0];
      const n: V3 = [f.n[0], 0, f.n[1]];
      const orig = f.P(tCenter, yBase, oRoof);

      // Light grey-white cheek body trimmed cleanly into the roof slope (n = -1.75..-0.18)
      addOrientedBox(acc, 'stone', orig, u, v, n, -hw - 0.04, hw + 0.04, -0.18, height, -1.75, -0.18);
      // Cream-white front surround frame
      addOrientedBox(acc, 'frame', orig, u, v, n, -hw, hw, 0.0, 0.12, -0.18, 0.08);
      addOrientedBox(acc, 'frame', orig, u, v, n, -hw, hw, height - 0.14, height, -0.18, 0.08);
      addOrientedBox(acc, 'frame', orig, u, v, n, -hw, -hw + 0.12, 0.12, height - 0.14, -0.18, 0.08);
      addOrientedBox(acc, 'frame', orig, u, v, n, hw - 0.12, hw, 0.12, height - 0.14, -0.18, 0.08);
      // Projecting white flat cornice hood
      addOrientedBox(acc, 'stone', orig, u, v, n, -hw - 0.12, hw + 0.12, height, height + 0.14, -1.78, 0.22);
      // Recessed glass cleanly at n = -0.10
      const glOrig = f.P(tCenter, yBase, oRoof - 0.10);
      quad(
        acc,
        'glass',
        [glOrig[0] - u[0] * (hw - 0.12), yBase + 0.12, glOrig[2] - u[2] * (hw - 0.12)],
        [glOrig[0] + u[0] * (hw - 0.12), yBase + 0.12, glOrig[2] + u[2] * (hw - 0.12)],
        [glOrig[0] + u[0] * (hw - 0.12), yBase + height - 0.14, glOrig[2] + u[2] * (hw - 0.12)],
        [glOrig[0] - u[0] * (hw - 0.12), yBase + height - 0.14, glOrig[2] - u[2] * (hw - 0.12)],
      );
      // 4x4 paired casement muntins (2x4 per leaf: central mullion + 1 vertical muntin per leaf + 3 horizontal muntins)
      addOrientedBox(acc, 'frame', orig, u, v, n, -0.035, 0.035, 0.12, height - 0.14, -0.04, 0.06);
      const leafW = hw - 0.12;
      for (const frac of [-0.5, 0.5]) {
        const uu = frac * leafW;
        addOrientedBox(acc, 'frame', orig, u, v, n, uu - 0.015, uu + 0.015, 0.12, height - 0.14, -0.04, 0.03);
      }
      // Split horizontal muntins around vertical muntins (zero coplanar intersection!)
      const segsU: [number, number][] = [
        [-leafW, -0.5 * leafW - 0.015],
        [-0.5 * leafW + 0.015, -0.035],
        [0.035, 0.5 * leafW - 0.015],
        [0.5 * leafW + 0.015, leafW],
      ];
      for (let r = 1; r <= 3; r++) {
        const yy = 0.12 + ((height - 0.26) * r) / 4;
        for (const [u0, u1] of segsU) {
          addOrientedBox(acc, 'frame', orig, u, v, n, u0, u1, yy - 0.015, yy + 0.015, -0.04, 0.03);
        }
      }
    };

    addDormer(seFace, 6.65, 5.95, 1.62, 1.56, -1.65);
    addDormer(nwExposed, 3.93, 5.95, 1.50, 1.48, -1.65);

    // Two ridge brick chimneys
    const c1Pos = lerp3(rFront, rRear, 0.18);
    addOrientedBox(acc, 'brick', c1Pos, ru, rv, rn, -0.45, 0.45, -0.90, 0.72, -0.38, 0.38);
    addOrientedBox(acc, 'stone', c1Pos, ru, rv, rn, -0.50, 0.50, 0.72, 0.82, -0.43, 0.43);
    addOrientedBox(acc, 'dark', c1Pos, ru, rv, rn, -0.26, -0.08, 0.82, 0.96, -0.10, 0.10);
    addOrientedBox(acc, 'dark', c1Pos, ru, rv, rn, 0.08, 0.26, 0.82, 0.96, -0.10, 0.10);

    const c2Pos = lerp3(rFront, rRear, 0.74);
    addOrientedBox(acc, 'brick', c2Pos, ru, rv, rn, -0.55, 0.55, -0.90, 0.78, -0.44, 0.44);
    addOrientedBox(acc, 'stone', c2Pos, ru, rv, rn, -0.60, 0.60, 0.78, 0.88, -0.49, 0.49);
    addOrientedBox(acc, 'dark', c2Pos, ru, rv, rn, -0.28, -0.10, 0.88, 1.00, -0.10, 0.10);
    addOrientedBox(acc, 'dark', c2Pos, ru, rv, rn, 0.10, 0.28, 0.88, 1.00, -0.10, 0.10);
  }

  acc.flush();
}
