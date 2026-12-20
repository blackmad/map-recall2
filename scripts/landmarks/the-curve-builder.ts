/**
 * Bespoke landmark builder for The Curve (TT Vasumweg 58, Amsterdam-Noord, BAG pand 0363100012240291).
 *
 * Architects: Ed Veenendaal & OeverZaaijer (OZ Architect); point-fixed glass facade by Octatube (2011–2012).
 * Built on the exact BAG ground polygon (nativeRing) lofted to the 3DBAG LoD2.2 top roof ellipse with the
 * signature convex barrel profile: nearly vertical on the NW end and sweeping dramatically inward on the SE nose.
 *
 * Every curtain-wall panel is a true 3D recessed coffer (0.18 m reveal, structural mullions, floor-slab spandrels,
 * stainless-steel spider-bolt point fixings) — zero flat sticker glass quads. Includes both recessed ground-floor
 * entrances (slanted silver-framed NE portal + vertical WSW portal), the continuous pale aqua-green rooftop glass
 * windscreen crown with diagonal steel raking struts, recessed rooftop mechanical penthouse, and curved white
 * "THE CURVE" rooftop lettering.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import type {BuildingTools, Colour} from './cultural-builders';
import {Acc} from './tier-kit';
import {quad, type V3} from './block-massing-kit';

interface FootprintFile {
  nativeRing: [number, number][];
  attributes: {roofMaxNAP: number; roofMinNAP: number; roof70pNAP: number};
  groundNAP: number;
}

const FP_PATH = path.join(import.meta.dirname, 'the-curve-footprints.json');

// Major/minor ellipse axes fitted from BAG nativeRing (angle 35.84 deg south of east: +u = SE nose, +v = SW flank)
const AXIS_ANG = 35.84 * Math.PI / 180;
const CA = Math.cos(AXIS_ANG);
const SA = Math.sin(AXIS_ANG);
const toUV = (x: number, z: number): [number, number] => [x * CA + z * SA, -x * SA + z * CA];
const fromUV = (u: number, v: number): [number, number] => [u * CA - v * SA, u * SA + v * CA];

// Ground ellipse extents from nativeRing; roof ellipse extents from 3DBAG RoofSurface 48
const G_CU = 0.69, G_CV = 0.26, G_A = 27.13, G_B = 13.11;
const R_CU = -8.54, R_CV = 0.02, R_A = 17.68, R_B = 9.03;

const BASE_Y = 0.35;       // low ground plinth kerb height
const MAIN_H = 25.85;      // main roof rim height above 3DBAG ground (RoofSurface 48)
const CROWN_H = 1.75;      // pale aqua-green glass windscreen parapet height
const PENTHOUSE_H = 2.90;  // mechanical penthouse above main roof -> total ~28.75 m
const COLS = 40;           // faceted curtain-wall columns around the elliptical perimeter
const ROWS = 12;           // 6 storeys x 2 glass panel courses per storey
const REVEAL = 0.18;       // genuine 3D glass reveal depth (m)

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const lerp3 = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** Bilinear interpolation on quad (p00, p10, p11, p01). */
function bilerp(p00: V3, p10: V3, p11: V3, p01: V3, u: number, v: number): V3 {
  return lerp3(lerp3(p00, p10, u), lerp3(p01, p11, u), v);
}

/** Resample a closed 2D ring into N evenly spaced points along its perimeter, oriented CCW on map (x east, -z north). */
function resampleRing(raw: [number, number][], n: number): [number, number][] {
  // Signed area in (x, z): negative means CCW on map (east->north->west->south), so outward normal of (a->b) is (-dz, dx).
  let area2 = 0;
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i], b = raw[(i + 1) % raw.length];
    area2 += a[0] * b[1] - b[0] * a[1];
  }
  const ring = area2 > 0 ? [...raw].reverse() : [...raw];
  const cum: number[] = [0];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cum[cum.length - 1];
  const out: [number, number][] = [];
  let seg = 0;
  for (let k = 0; k < n; k++) {
    const target = (k / n) * total;
    while (seg < ring.length - 1 && cum[seg + 1] < target) seg++;
    const segLen = cum[seg + 1] - cum[seg] || 1;
    const t = (target - cum[seg]) / segLen;
    const a = ring[seg], b = ring[(seg + 1) % ring.length];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

/** Add an extruded 3D prism between an outer quad (o00,o10,o11,o01) and inner quad (i00,i10,i11,i01). */
function addPrismQuad(
  acc: Acc,
  c: Colour,
  o00: V3, o10: V3, o11: V3, o01: V3,
  i00: V3, i10: V3, i11: V3, i01: V3,
  caps: {front?: boolean; back?: boolean; left?: boolean; right?: boolean; top?: boolean; bottom?: boolean} = {},
) {
  const {front = true, back = true, left = true, right = true, top = true, bottom = true} = caps;
  if (front) quad(acc, c, o00, o10, o11, o01);
  if (back) quad(acc, c, i10, i00, i01, i11);
  if (left) quad(acc, c, i00, o00, o01, i01);
  if (right) quad(acc, c, o10, i10, i11, o11);
  if (top) quad(acc, c, o01, o11, i11, i01);
  if (bottom) quad(acc, c, i00, i10, o10, o00);
}

/** Add a 3D beam (rectangular cross-section) from point A to point B with given up/side half-widths. */
function addBeam(acc: Acc, c: Colour, a: V3, b: V3, hw: number, hh: number) {
  const dir = norm(sub(b, a));
  const ref: V3 = Math.abs(dir[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  const right = norm(cross(dir, ref));
  const up = norm(cross(right, dir));
  const p = (pt: V3, sx: number, sy: number): V3 => add(pt, add(scale(right, sx * hw), scale(up, sy * hh)));
  const a0 = p(a, -1, -1), a1 = p(a, 1, -1), a2 = p(a, 1, 1), a3 = p(a, -1, 1);
  const b0 = p(b, -1, -1), b1 = p(b, 1, -1), b2 = p(b, 1, 1), b3 = p(b, -1, 1);
  // Outward faces along beam
  quad(acc, c, a0, a1, b1, b0);
  quad(acc, c, a1, a2, b2, b1);
  quad(acc, c, a2, a3, b3, b2);
  quad(acc, c, a3, a0, b0, b3);
  // End caps
  quad(acc, c, a3, a2, a1, a0);
  quad(acc, c, b0, b1, b2, b3);
}

/** Compact 5x5 pixel font for crisp 3D rooftop and entrance "THE CURVE" lettering. */
const FONT: Record<string, string[]> = {
  T: ['11111', '00100', '00100', '00100', '00100'],
  H: ['10001', '10001', '11111', '10001', '10001'],
  E: ['11111', '10000', '11110', '10000', '11111'],
  C: ['01111', '10000', '10000', '10000', '01111'],
  U: ['10001', '10001', '10001', '10001', '01110'],
  R: ['11110', '10001', '11110', '10010', '10001'],
  V: ['10001', '10001', '10001', '01010', '00100'],
  ' ': ['00', '00', '00', '00', '00'],
};

/** Place 3D block letters curved along a sequence of top-rim points, with slim brackets connecting to the rim. */
function addCurvedSign(
  acc: Acc,
  text: string,
  samplePos: (s: number) => {pt: V3; tangent: V3; outward: V3},
  sStart: number,
  sStep: number,
  yBase: number,
  pxH: number,
  depth: number,
  letterCol: Colour,
  bracketCol: Colour,
) {
  let cursor = sStart;
  for (const ch of text) {
    const rows = FONT[ch];
    if (!rows) continue;
    const cols = rows[0].length;
    // Slim vertical mounting bracket behind each non-space letter touching the rim
    if (ch !== ' ') {
      const mid = samplePos(cursor + (cols * 0.5) * sStep);
      const bBot: V3 = [mid.pt[0], yBase - 0.14, mid.pt[2]];
      const bTop: V3 = [mid.pt[0] + mid.outward[0] * (depth + 0.04), yBase + pxH * 2.5, mid.pt[2] + mid.outward[2] * (depth + 0.04)];
      addBeam(acc, bracketCol, bBot, bTop, 0.035, 0.035);
    }
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < cols; c++) {
        if (rows[r][c] !== '1') continue;
        const s0 = cursor + c * sStep;
        const s1 = cursor + (c + 0.92) * sStep;
        const p0 = samplePos(s0);
        const p1 = samplePos(s1);
        const y0 = yBase + (rows.length - 1 - r) * pxH;
        const y1 = y0 + pxH * 0.92;
        const o00: V3 = [p0.pt[0] + p0.outward[0] * (depth + 0.14), y0, p0.pt[2] + p0.outward[2] * (depth + 0.14)];
        const o10: V3 = [p1.pt[0] + p1.outward[0] * (depth + 0.14), y0, p1.pt[2] + p1.outward[2] * (depth + 0.14)];
        const o11: V3 = [p1.pt[0] + p1.outward[0] * (depth + 0.14), y1, p1.pt[2] + p1.outward[2] * (depth + 0.14)];
        const o01: V3 = [p0.pt[0] + p0.outward[0] * (depth + 0.14), y1, p0.pt[2] + p0.outward[2] * (depth + 0.14)];
        const i00: V3 = [p0.pt[0] + p0.outward[0] * 0.14, y0, p0.pt[2] + p0.outward[2] * 0.14];
        const i10: V3 = [p1.pt[0] + p1.outward[0] * 0.14, y0, p1.pt[2] + p1.outward[2] * 0.14];
        const i11: V3 = [p1.pt[0] + p1.outward[0] * 0.14, y1, p1.pt[2] + p1.outward[2] * 0.14];
        const i01: V3 = [p0.pt[0] + p0.outward[0] * 0.14, y1, p0.pt[2] + p0.outward[2] * 0.14];
        addPrismQuad(acc, letterCol, o00, o10, o11, o01, i00, i10, i11, i01);
      }
    }
    cursor += (cols + 1.1) * sStep;
  }
}

export function buildTheCurve(b: BuildingTools): void {
  const fp: FootprintFile = JSON.parse(fs.readFileSync(FP_PATH, 'utf8'));
  const acc = new Acc(b);

  // 1. Resample exact BAG ground ring to COLS=40 stations (CCW on map: outward normal of edge i->i+1 is (-dz, dx)).
  const groundRing = resampleRing(fp.nativeRing, COLS);

  // Precompute top ellipse station (u1, v1) corresponding to each ground station (u0, v0).
  const groundUV = groundRing.map(([x, z]) => toUV(x, z));
  const topUV = groundUV.map(([u0, v0]): [number, number] => {
    const un = (u0 - G_CU) / G_A;
    const vn = (v0 - G_CV) / G_B;
    return [R_CU + un * R_A, R_CV + vn * R_B];
  });

  // Convex barrel profile s(t) in [0, 1] from y=0 to y=MAIN_H: steeper at bottom, curving smoothly inward near top.
  const profile = (y: number): number => {
    const t = Math.max(0, Math.min(1, y / MAIN_H));
    return 0.72 * t + 0.28 * t * t;
  };

  const stationAt = (i: number, y: number): V3 => {
    const idx = ((i % COLS) + COLS) % COLS;
    const s = profile(y);
    const u = groundUV[idx][0] + (topUV[idx][0] - groundUV[idx][0]) * s;
    const v = groundUV[idx][1] + (topUV[idx][1] - groundUV[idx][1]) * s;
    const [x, z] = fromUV(u, v);
    return [x, y, z];
  };

  // Row elevations from BASE_Y (0.35 m) to MAIN_H (25.85 m): 12 equal courses (~2.125 m each, 2 courses per storey).
  const rowY: number[] = [];
  for (let j = 0; j <= ROWS; j++) {
    rowY.push(BASE_Y + (MAIN_H - BASE_Y) * (j / ROWS));
  }

  // Locate the two real ground-floor entrances by outward edge bearing:
  //   NE slanted entrance: ~44 deg (visible in w05-38, w02-51, w12-62)
  //   WSW vertical entrance: ~248 deg (visible in w11-248, w10-239, w01-228)
  const edgeBearing = (i: number): number => {
    const a = groundRing[i], c = groundRing[(i + 1) % COLS];
    const dx = c[0] - a[0], dz = c[1] - a[1];
    const nx = -dz, nz = dx; // outward normal in (x east, z south)
    return (Math.atan2(nx, -nz) * 180 / Math.PI + 360) % 360;
  };
  const closestCol = (targetDeg: number): number => {
    let best = 0, bestDiff = 999;
    for (let i = 0; i < COLS; i++) {
      const bDeg = edgeBearing(i);
      const diff = Math.abs(((bDeg - targetDeg + 540) % 360) - 180);
      if (diff < bestDiff) { bestDiff = diff; best = i; }
    }
    return best;
  };
  const neEntranceCol = closestCol(44);
  const wswEntranceCol = closestCol(248);

  // 2. Low ground plinth kerb (y = 0 .. BASE_Y) along exact BAG footprint, plus solid ground floor cap.
  for (let i = 0; i < COLS; i++) {
    const a0 = stationAt(i, 0), b0 = stationAt(i + 1, 0);
    const a1 = stationAt(i, BASE_Y), b1 = stationAt(i + 1, BASE_Y);
    quad(acc, 'concrete', a0, b0, b1, a1);
  }
  // Bottom cap (downward-facing) so the solid shell is closed.
  const gCenter: V3 = [
    groundRing.reduce((s, p) => s + p[0], 0) / COLS,
    0,
    groundRing.reduce((s, p) => s + p[1], 0) / COLS,
  ];
  for (let i = 0; i < COLS; i++) {
    acc.tri('concrete', gCenter, stationAt(i + 1, 0), stationAt(i, 0));
  }

  // 3. Build 40 x 12 = 480 real 3D recessed curtain-wall panels (with 0.18 m reveal, mullions, floor spandrels, spider bolts).
  for (let i = 0; i < COLS; i++) {
    for (let j = 0; j < ROWS; j++) {
      // Skip regular panels where the two recessed ground-floor entrance portals stand (2 courses tall: j = 0, 1).
      if ((i === neEntranceCol || i === wswEntranceCol) && (j === 0 || j === 1)) continue;

      const p00 = stationAt(i, rowY[j]);
      const p10 = stationAt(i + 1, rowY[j]);
      const p11 = stationAt(i + 1, rowY[j + 1]);
      const p01 = stationAt(i, rowY[j + 1]);

      const eU = sub(p10, p00);
      const eV = sub(p01, p00);
      const outN = norm(cross(eU, eV));
      const inN = scale(outN, -1);

      const panelW = Math.hypot(eU[0], eU[1], eU[2]);
      const panelH = Math.hypot(eV[0], eV[1], eV[2]);

      // Heavier horizontal spandrel mullions at floor-slab boundaries (every 2 courses) and roof rim.
      const isFloorBottom = j % 2 === 0;
      const isFloorTop = (j + 1) % 2 === 0;
      const mLeft = Math.min(0.18, 0.075 / panelW);
      const mRight = Math.min(0.18, 0.075 / panelW);
      const mBot = Math.min(0.22, (isFloorBottom ? 0.14 : 0.06) / panelH);
      const mTop = Math.min(0.22, (isFloorTop ? 0.14 : 0.06) / panelH);

      // Inner opening corners on outer surface plane
      const o00 = bilerp(p00, p10, p11, p01, mLeft, mBot);
      const o10 = bilerp(p00, p10, p11, p01, 1 - mRight, mBot);
      const o11 = bilerp(p00, p10, p11, p01, 1 - mRight, 1 - mTop);
      const o01 = bilerp(p00, p10, p11, p01, mLeft, 1 - mTop);

      // Outer mullion surround (4 frame strips on the outer envelope, zero overlap with glass)
      quad(acc, 'slate', p00, p10, o10, o00); // bottom transom / floor spandrel
      quad(acc, 'slate', o01, o11, p11, p01); // top transom / floor spandrel
      quad(acc, 'slate', p00, o00, o01, p01); // left vertical rib
      quad(acc, 'slate', o10, p10, p11, o11); // right vertical rib

      // Recessed glass corners (0.18 m inward along surface normal)
      const g00 = add(o00, scale(inN, REVEAL));
      const g10 = add(o10, scale(inN, REVEAL));
      const g11 = add(o11, scale(inN, REVEAL));
      const g01 = add(o01, scale(inN, REVEAL));

      // 4 genuine 3D reveal cheeks (sill, head, left jamb, right jamb)
      quad(acc, 'slate', o00, o10, g10, g00); // sill
      quad(acc, 'slate', g01, g11, o11, o01); // head
      quad(acc, 'slate', o00, g00, g01, o01); // left jamb
      quad(acc, 'slate', g10, o10, o11, g11); // right jamb

      // Recessed architectural blue-grey glass pane (at back of 0.18 m reveal)
      quad(acc, 'glass', g00, g10, g11, g01);

      // Subtle floor-slab silver accent drip line on floor boundaries (j = 2, 4, 6, 8, 10), 9 cm proud (> 8 cm zfight-near band)
      if (j > 0 && isFloorBottom) {
        const s0 = bilerp(p00, p10, p11, p01, 0.04, 0.01);
        const s1 = bilerp(p00, p10, p11, p01, 0.96, 0.01);
        const s2 = bilerp(p00, p10, p11, p01, 0.96, 0.038);
        const s3 = bilerp(p00, p10, p11, p01, 0.04, 0.038);
        const off = scale(outN, 0.09);
        addPrismQuad(
          acc, 'sandstone',
          add(s0, off), add(s1, off), add(s2, off), add(s3, off),
          s0, s1, s2, s3,
          {back: false},
        );
      }

      // Octatube stainless-steel spider-bolt point fixing at top-left node (i, j+1) for j < ROWS - 1 (9 cm proud)
      if (j < ROWS - 1) {
        const node = p01;
        const uDir = norm(sub(p11, p01));
        const vDir = norm(sub(p01, p00));
        const r = 0.07;
        const b00 = add(node, add(scale(uDir, -r), scale(vDir, -r)));
        const b10 = add(node, add(scale(uDir, r), scale(vDir, -r)));
        const b11 = add(node, add(scale(uDir, r), scale(vDir, r)));
        const b01 = add(node, add(scale(uDir, -r), scale(vDir, r)));
        const outOff = scale(outN, 0.09);
        addPrismQuad(
          acc, 'sandstone',
          add(b00, outOff), add(b10, outOff), add(b11, outOff), add(b01, outOff),
          b00, b10, b11, b01,
          {back: false},
        );
      }
    }
  }

  // 4. Two real recessed ground-floor entrance portals (NE slanted silver portal + WSW vertical portal).
  const buildEntrance = (col: number, withFasciaSign: boolean) => {
    const p00 = stationAt(col, BASE_Y);
    const p10 = stationAt(col + 1, BASE_Y);
    const p11 = stationAt(col + 1, rowY[2]);
    const p01 = stationAt(col, rowY[2]);
    const eU = sub(p10, p00);
    const eV = sub(p01, p00);
    const outN = norm(cross(eU, eV));
    const inN = scale(outN, -1);

    const frameW = 0.11; // fraction of bay width for thick brushed-silver portal surround
    const frameTop = 0.10;
    const o00 = bilerp(p00, p10, p11, p01, frameW, 0);
    const o10 = bilerp(p00, p10, p11, p01, 1 - frameW, 0);
    const o11 = bilerp(p00, p10, p11, p01, 1 - frameW, 1 - frameTop);
    const o01 = bilerp(p00, p10, p11, p01, frameW, 1 - frameTop);

    // Projecting brushed-silver aluminum portal surround (0.16 m proud of facade, flush back to outer wall)
    const proud = scale(outN, 0.16);
    // Left jamb bar
    addPrismQuad(acc, 'frame', add(p00, proud), add(o00, proud), add(o01, proud), add(p01, proud), p00, o00, o01, p01, {back: false});
    // Right jamb bar
    addPrismQuad(acc, 'frame', add(o10, proud), add(p10, proud), add(p11, proud), add(o11, proud), o10, p10, p11, o11, {back: false});
    // Top lintel bar
    addPrismQuad(acc, 'frame', add(p01, proud), add(p11, proud), add(p11, proud), add(p01, proud), p01, p11, p11, p01, {front: false, back: false, left: false, right: false, top: false, bottom: false});
    addPrismQuad(acc, 'frame', add(o01, proud), add(o11, proud), add(p11, proud), add(p01, proud), o01, o11, p11, p01, {back: false});

    // Deep recessed vestibule (1.15 m inward along horizontal inward normal)
    const hIn = norm([inN[0], 0, inN[2]]);
    const d00 = add(o00, scale(hIn, 1.15));
    const d10 = add(o10, scale(hIn, 1.15));
    const d11 = add(o11, scale(hIn, 1.15));
    const d01 = add(o01, scale(hIn, 1.15));

    // Vestibule cheek walls, soffit, and concrete floor threshold
    quad(acc, 'bronze', o00, d00, d01, o01); // left vestibule wall
    quad(acc, 'bronze', d10, o10, o11, d11); // right vestibule wall
    quad(acc, 'bronze', d01, d11, o11, o01); // vestibule soffit
    quad(acc, 'concrete', o00, o10, d10, d00); // threshold floor

    // Recessed double glass doors + transom + silver center mullion at back of vestibule
    const transomV = 0.72;
    const t0 = lerp3(d00, d01, transomV);
    const t1 = lerp3(d10, d11, transomV);
    // Upper transom glass
    quad(acc, 'glass', t0, t1, d11, d01);
    // Left and right door glass leaves separated by slim silver center stile
    const mL0 = lerp3(d00, d10, 0.48), mR0 = lerp3(d00, d10, 0.52);
    const mL1 = lerp3(t0, t1, 0.48), mR1 = lerp3(t0, t1, 0.52);
    quad(acc, 'glass', d00, mL0, mL1, t0);
    quad(acc, 'glass', mR0, d10, t1, mR1);
    // Silver center door meeting stile + transom bar (proud 0.09 m into vestibule)
    const vOut = scale(hIn, -0.09);
    addPrismQuad(acc, 'frame', add(mL0, vOut), add(mR0, vOut), add(mR1, vOut), add(mL1, vOut), mL0, mR0, mR1, mL1, {back: false});
    const tb0 = lerp3(d00, d01, transomV - 0.025), tb1 = lerp3(d10, d11, transomV - 0.025);
    const tt0 = lerp3(d00, d01, transomV + 0.025), tt1 = lerp3(d10, d11, transomV + 0.025);
    addPrismQuad(acc, 'frame', add(tb0, vOut), add(tb1, vOut), add(tt1, vOut), add(tt0, vOut), tb0, tb1, tt1, tt0, {back: false});

    // Optional white "THE CURVE" lettering above the WSW entrance portal (seen in w11-248)
    if (withFasciaSign) {
      const signLeft = add(p01, proud);
      const signRight = add(p11, proud);
      const bayLen = Math.hypot(signRight[0] - signLeft[0], signRight[2] - signLeft[2]);
      const sampleLint = (s: number) => {
        const t = Math.max(0, Math.min(1, s / bayLen));
        const pt = lerp3(signLeft, signRight, t);
        return {pt, tangent: norm(sub(signRight, signLeft)), outward: outN};
      };
      addCurvedSign(acc, 'THE CURVE', sampleLint, bayLen * 0.12, (bayLen * 0.76) / 52, rowY[2] - 0.36, 0.055, 0.05, 'stone', 'slate');
    }
  };
  buildEntrance(neEntranceCol, false);
  buildEntrance(wswEntranceCol, true);

  // 5. Roof rim coping, flat bitumen roof deck (y = MAIN_H), and signature pale aqua-green glass crown (y = MAIN_H .. MAIN_H + CROWN_H).
  const topRing: V3[] = [];
  for (let i = 0; i < COLS; i++) topRing.push(stationAt(i, MAIN_H));
  const topCenter: V3 = [
    topRing.reduce((s, p) => s + p[0], 0) / COLS,
    MAIN_H,
    topRing.reduce((s, p) => s + p[2], 0) / COLS,
  ];

  // Flat roof deck (upward-facing normal)
  for (let i = 0; i < COLS; i++) {
    acc.tri('slate', topCenter, topRing[i], topRing[(i + 1) % COLS]);
  }

  // Continuous dark-grey roof rim coping + pale aqua-green glass crown + posts + handrail + diagonal steel raking struts
  const crownTopY = MAIN_H + CROWN_H;
  const crownInset = 0.22; // gentle inward cant of the glass crown following the funnel curve
  const crownBotPt = (i: number): V3 => topRing[((i % COLS) + COLS) % COLS];
  const crownTopPt = (i: number): V3 => {
    const p = crownBotPt(i);
    const toC = norm([topCenter[0] - p[0], 0, topCenter[2] - p[2]]);
    return [p[0] + toC[0] * crownInset, crownTopY, p[2] + toC[2] * crownInset];
  };

  for (let i = 0; i < COLS; i++) {
    const b0 = crownBotPt(i), b1 = crownBotPt(i + 1);
    const t0 = crownTopPt(i), t1 = crownTopPt(i + 1);
    const eU = sub(b1, b0);
    const eV = sub(t0, b0);
    const outN = norm(cross(eU, eV));
    const inOff = scale(outN, -0.07);

    // Roof rim coping band (slate, 0.16 m tall at base of glass crown; no bottom face to avoid inverted-roof)
    const c0 = lerp3(b0, t0, 0.09), c1 = lerp3(b1, t1, 0.09);
    addPrismQuad(acc, 'slate', b0, b1, c1, c0, add(b0, scale(outN, -0.35)), add(b1, scale(outN, -0.35)), add(c1, scale(outN, -0.35)), add(c0, scale(outN, -0.35)), {bottom: false, left: false, right: false});

    // Translucent pale aqua-green glass windscreen panel (copper overridden to #8ec6ca, double-sided 9 cm glass)
    const gB0 = lerp3(b0, t0, 0.10), gB1 = lerp3(b1, t1, 0.10);
    const gT0 = lerp3(b0, t0, 0.94), gT1 = lerp3(b1, t1, 0.94);
    const gIn = scale(outN, -0.09);
    addPrismQuad(acc, 'copper', gB0, gB1, gT1, gT0, add(gB0, gIn), add(gB1, gIn), add(gT1, gIn), add(gT0, gIn), {top: false, bottom: false, left: false, right: false});

    // Continuous silver top handrail cap (sandstone overridden to brushed silver, 10 cm proud/back)
    const hB0 = lerp3(b0, t0, 0.94), hB1 = lerp3(b1, t1, 0.94);
    const hOut = scale(outN, 0.09);
    const hIn = scale(outN, -0.14);
    addPrismQuad(acc, 'sandstone', add(hB0, hOut), add(hB1, hOut), add(t1, hOut), add(t0, hOut), add(hB0, hIn), add(hB1, hIn), add(t1, hIn), add(t0, hIn), {left: false, right: false});

    // Vertical dark-steel mullion post at station i
    addBeam(acc, 'slate', add(b0, scale(outN, -0.05)), add(t0, scale(outN, -0.05)), 0.045, 0.055);

    // Signature angled diagonal steel raking strut behind the glass crown (seen in w01-228, w11-248, w12-62)
    const strutTop = add(lerp3(b0, t0, 0.86), scale(outN, -0.08));
    const toC = norm([topCenter[0] - b0[0], 0, topCenter[2] - b0[2]]);
    const strutFoot: V3 = [b0[0] + toC[0] * 1.35, MAIN_H, b0[2] + toC[2] * 1.35];
    addBeam(acc, 'slate', strutFoot, strutTop, 0.045, 0.045);
  }

  // 6. Recessed rooftop mechanical penthouse / elevator core (matching 3DBAG RoofSurface 47: u=[-10.2..+5.4], v=[-6.0..+5.6]).
  const phU0 = -10.2, phU1 = 5.4, phV0 = -6.0, phV1 = 5.6;
  const phPtsUV: [number, number][] = [
    [phU0 + 1.4, phV0], [phU1 - 1.4, phV0], [phU1, phV0 + 1.4], [phU1, phV1 - 1.4],
    [phU1 - 1.4, phV1], [phU0 + 1.4, phV1], [phU0, phV1 - 1.4], [phU0, phV0 + 1.4],
  ];
  // Ensure CCW on map (outward normal = (-dz, dx))
  const phRing = resampleRing(phPtsUV.map(([u, v]) => fromUV(u, v)), 16);
  const phTopY = MAIN_H + PENTHOUSE_H;
  const phCenter: V3 = [
    phRing.reduce((s, p) => s + p[0], 0) / phRing.length,
    phTopY,
    phRing.reduce((s, p) => s + p[1], 0) / phRing.length,
  ];
  for (let i = 0; i < phRing.length; i++) {
    const a = phRing[i], c = phRing[(i + 1) % phRing.length];
    const p00: V3 = [a[0], MAIN_H, a[1]], p10: V3 = [c[0], MAIN_H, c[1]];
    const p11: V3 = [c[0], phTopY, c[1]], p01: V3 = [a[0], phTopY, a[1]];
    const outN = norm(cross(sub(p10, p00), sub(p01, p00)));
    // Penthouse wall split cleanly around the recessed mechanical louvre band (zero overlapping faces!)
    const l0 = lerp3(p00, p01, 0.45), l1 = lerp3(p10, p11, 0.45);
    const l2 = lerp3(p10, p11, 0.78), l3 = lerp3(p00, p01, 0.78);
    const k0 = lerp3(p00, p01, 0.92), k1 = lerp3(p10, p11, 0.92);
    quad(acc, 'slate', p00, p10, l1, l0); // lower penthouse wall
    quad(acc, 'slate', l3, l2, k1, k0);   // upper penthouse wall below coping
    // Recessed mechanical louvre band (0.12 m inward recess)
    const lIn = scale(outN, -0.12);
    quad(acc, 'bronze', add(l0, lIn), add(l1, lIn), add(l2, lIn), add(l3, lIn));
    quad(acc, 'slate', l0, l1, add(l1, lIn), add(l0, lIn));
    quad(acc, 'slate', add(l3, lIn), add(l2, lIn), l2, l3);
    // Silver coping cap along penthouse roof rim (10 cm proud, no duplicate wall behind)
    const kOff = scale(outN, 0.10);
    addPrismQuad(acc, 'sandstone', add(k0, kOff), add(k1, kOff), add(p11, kOff), add(p01, kOff), k0, k1, p11, p01, {back: false, left: false, right: false});
    // Penthouse roof cap
    acc.tri('slate', phCenter, p01, p11);
  }

  // 7. Curved white 3D "THE CURVE" rooftop lettering on the SE curved nose (visible in w02-51, w05-38, w12-62, w07-199).
  // Locate the SE nose station (bearing ~125 deg) and place the sign spanning ~7.5 m centered around bearing ~110 deg (ESE-SE).
  const seSignCenterCol = closestCol(110);
  // Cumulative arc length along the top ring starting 3 columns before seSignCenterCol
  const startIdx = (seSignCenterCol - 2 + COLS) % COLS;
  const arcPts: V3[] = [];
  const arcLens: number[] = [0];
  for (let k = 0; k <= 6; k++) {
    const pt = crownBotPt(startIdx + k);
    arcPts.push(pt);
    if (k > 0) arcLens.push(arcLens[k - 1] + Math.hypot(pt[0] - arcPts[k - 1][0], pt[2] - arcPts[k - 1][2]));
  }
  const sampleRoofArc = (s: number) => {
    const clamped = Math.max(0, Math.min(arcLens[arcLens.length - 1] - 1e-4, s));
    let k = 0;
    while (k < arcLens.length - 2 && arcLens[k + 1] < clamped) k++;
    const segL = arcLens[k + 1] - arcLens[k] || 1;
    const t = (clamped - arcLens[k]) / segL;
    const pt = lerp3(arcPts[k], arcPts[k + 1], t);
    const tang = norm(sub(arcPts[k + 1], arcPts[k]));
    const out = norm([-tang[2], 0, tang[0]]);
    return {pt, tangent: tang, outward: out};
  };
  const totalArc = arcLens[arcLens.length - 1];
  const signSpan = Math.min(totalArc * 0.78, 8.2);
  addCurvedSign(
    acc,
    'THE CURVE',
    sampleRoofArc,
    (totalArc - signSpan) * 0.5,
    signSpan / 53,
    MAIN_H + 0.25,
    0.17,
    0.10,
    'stone',
    'slate',
  );

  // Flush accumulated geometry into BuildingTools
  acc.flush();
}
