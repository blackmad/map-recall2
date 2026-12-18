/**
 * Apollohal (Apollolaan 2 / Stadionweg, Albert Boeken & W. Zweedijk 1934, renovated by André van Stigt 2004-2005,
 * Rijksmonument). BAG pand 0363100012134507, native east/south metres (apollohal-footprints.json).
 *
 * The hall is a 91.9 x 41.4 m box under a shallow barrel roof. From the rectified panoramas and the PDOK 2025 aerial:
 *  - Stadionweg flank (w01-231, 25.9 px/m): a sand-brick wall to 4.55 m with two grey service doors (15.4-21.2 m,
 *    67-70.7 m), a 5.7 m metal door rising to the glazing (45.7-51.4 m), two round vents near the NW end, APOLLOHAL in
 *    dark letters twice; above it a continuous steel-and-glass clerestory to 12 m on a ~1.05 m square grid, four
 *    silver downpipes (5.2, 22.6, 40.0, 57.1 m) running the full height; the glazed SE entrance corner with its flat
 *    cantilevered canopy (w06-231, w11-231).
 *  - Apollolaan end (w04-322, w05-321, w07-321): glazed ground floor, a pale panel band to 6.1 m under a ledge,
 *    clerestory glazing up into the arch; two glazed barrel porch canopies; the three-storey brick house on the NE corner
 *    with its round window and two ribbon windows.
 *  - Roof (aerial): white barrel with a glazed ridge rooflight most of its length, transverse joints every ~11.5 m and
 *    solar arrays in the bays either side of the rooflight.
 * The NE flank and the SE end have no panorama: the NE flank repeats the Stadionweg system (inferred), the SE end keeps
 * the full-height glazed end of the earlier model (inferred; the aerial shows a glazed strip at that end).
 *
 * Frame: x east, z south, y up; u along the Stadionweg flank from the west corner, v across towards the NE.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import source from './apollohal-footprints.json';
import {Acc, blockLetters, roof, type C} from './tier-kit';
import {bar, buildBlocks, frameOfFace, type Block, type Face, type FaceDesign, type Op} from './block-massing-kit';
import type {PlanPoint} from '../../src/canalRecall/landmarks/roofTiers';

const O: PlanPoint = [-36.833, -16.094], SE_SW: PlanPoint = [20.687, 55.556], SE_NE: PlanPoint = [53.57, 29.157];
const LU = Math.hypot(SE_SW[0] - O[0], SE_SW[1] - O[1]);                      // 91.9 m
const U: PlanPoint = [(SE_SW[0] - O[0]) / LU, (SE_SW[1] - O[1]) / LU];
const WV = Math.hypot(SE_NE[0] - SE_SW[0], SE_NE[1] - SE_SW[1]);
const V: PlanPoint = [(SE_NE[0] - SE_SW[0]) / WV, (SE_NE[1] - SE_SW[1]) / WV];
const uv = (u: number, v: number): PlanPoint => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v];
const rectUV = (u0: number, u1: number, v0: number, v1: number): PlanPoint[] => [uv(u0, v0), uv(u1, v0), uv(u1, v1), uv(u0, v1)];

/** Hall extent and levels (m). W is BAG's straight NE edge (v 41.4). */
export const AH = {L: 91.85, W: 41.4, eave: 12.1, ridge: 14.5, brickTop: 4.55, nwBand: 6.1};
const vaultY = (v: number) => { const t = (v - AH.W / 2) / (AH.W / 2); return AH.eave + (AH.ridge - AH.eave) * Math.max(0, 1 - t * t); };

/** Which side a face is on, from its outward normal in the u/v frame. */
function side(f: Face): 'sw' | 'ne' | 'nw' | 'se' {
  const du = f.n[0] * U[0] + f.n[1] * U[1], dv = f.n[0] * V[0] + f.n[1] * V[1];
  return Math.abs(du) > Math.abs(dv) ? (du > 0 ? 'se' : 'nw') : (dv > 0 ? 'ne' : 'sw');
}
/** t on a face of a plan point given in u/v. */
const tOf = (f: Face, u: number, v: number) => { const p = uv(u, v); return (p[0] - f.b[0]) * f.u[0] + (p[1] - f.b[1]) * f.u[1]; };

type Glazed = Op & {grid?: [number, number]};
/** A glazed opening (glass back) with a frame grid at pitch [along, up]. */
const glazed = (t0: number, t1: number, y0: number, y1: number, depth: number, grid?: [number, number]): Glazed =>
  ({t0: Math.min(t0, t1), t1: Math.max(t0, t1), y0, y1, depth, back: 'glass', rev: 'frame', grid});
const door = (t0: number, t1: number, y0: number, y1: number, back: C = 'frame', depth = 0.2): Op =>
  ({t0: Math.min(t0, t1), t1: Math.max(t0, t1), y0, y1, depth, back, rev: 'frame'});

/** Mullions and transoms inside each kept glazed opening, standing 10 cm off the glass. */
function frameGrids(acc: Acc, f: Face, kept: Op[]) {
  for (const o of kept as Glazed[]) {
    if (!o.grid || o.back !== 'glass') continue;
    const [pt, py] = o.grid, back = -o.depth, front = back + 0.1;
    const nt = Math.max(1, Math.round((o.t1 - o.t0) / pt)), ny = Math.max(1, Math.round((o.y1 - o.y0) / py));
    for (let k = 1; k < nt; k++) { const t = o.t0 + (o.t1 - o.t0) * k / nt; bar(acc, 'frame', f, t - 0.04, t + 0.04, o.y0, o.y1, back, front); }
    for (let k = 1; k < ny; k++) { const y = o.y0 + (o.y1 - o.y0) * k / ny; bar(acc, 'frame', f, o.t0, o.t1, y - 0.04, y + 0.04, back, front); }
  }
}

export function buildApollohal(_w: number, _d: number, b: BuildingTools) {
  const acc = new Acc(b);
  void source;

  const blocks: Block[] = [
    {id: 'hall', ring: rectUV(0, AH.L, 0, AH.W), base: 0, top: AH.eave, roof: false},
    {id: 'house', ring: rectUV(-0.3, 7.0, 35.2, 45.0), base: 0, top: 9.6},
    {id: 'annex', ring: rectUV(7.0, 25.8, AH.W, 45.0), base: 0, top: 3.6},
    {id: 'lobby', ring: rectUV(77.3, 87.4, -1.8, 0), base: 0, top: 3.6},
    {id: 'porch1', ring: rectUV(-2.4, 0, 11.1, 13.5), base: 0, top: 3.0},
    {id: 'porch2', ring: rectUV(-2.4, 0, 22.4, 24.8), base: 0, top: 3.0},
  ];

  const design = (bl: Block, f: Face): FaceDesign | null => {
    const s = side(f), T0 = (u: number, v: number) => tOf(f, u, v);
    if (bl.id === 'hall') {
      if (s === 'sw' || s === 'ne') {
        const v = s === 'sw' ? 0 : AH.W;
        const ops: Op[] = [];
        // clerestory: one continuous steel-and-glass band on a 1.05 m grid (w01-231)
        ops.push(glazed(T0(s === 'sw' ? 0.4 : 7.3, v), T0(76.2, v), AH.brickTop + 0.1, 11.95, 0.3, [1.05, 1.05]));
        if (s === 'sw') {
          ops.push(door(T0(15.4, 0), T0(21.2, 0), 0, 3.4, 'concrete', 0.25), door(T0(45.7, 0), T0(51.4, 0), 0, AH.brickTop - 0.05, 'gold', 0.3), door(T0(67.0, 0), T0(70.7, 0), 0, 3.1, 'concrete', 0.25));
          ops.push(door(T0(1.3, 0), T0(2.1, 0), 1.7, 2.5, 'dark', 0.15), door(T0(2.7, 0), T0(3.5, 0), 1.7, 2.5, 'dark', 0.15));
          // the glazed SE entrance corner, full height (w06-231, w11-231)
          // (split explicitly around the lobby box: buildBlocks would lift a covered opening to the highest block top)
          ops.push(glazed(T0(76.5, 0), T0(77.15, 0), 0.1, 11.95, 0.35, [0.65, 2.8]), glazed(T0(77.45, 0), T0(87.25, 0), 3.9, 11.95, 0.35, [2.95, 2.7]), glazed(T0(87.55, 0), T0(91.6, 0), 0.1, 11.95, 0.35, [2.0, 2.8]));
        } else {
          // inferred NE flank: the SW system mirrored where the annex leaves the brick wall free
          ops.push(door(T0(30.0, v), T0(35.8, v), 0, 3.4, 'concrete', 0.25), door(T0(48.0, v), T0(53.7, v), 0, AH.brickTop - 0.05, 'gold', 0.3), door(T0(70.0, v), T0(73.7, v), 0, 3.1, 'concrete', 0.25));
          for (const u of [40.0, 60.0, 80.0, 85.0]) ops.push(door(T0(u, v), T0(u + 0.8, v), 1.7, 2.5, 'dark', 0.15));
          ops.push(door(T0(88.0, v), T0(89.1, v), 0, 2.3, 'concrete'));
          ops.push(glazed(T0(76.5, v), T0(91.6, v), AH.brickTop + 0.1, 11.95, 0.3, [1.05, 1.05]));
        }
        return {wall: 'ochre', ops, extra: (a, ff, kept) => {
          frameGrids(a, ff, kept);
          // brick wall head band under the clerestory and silver downpipes over the full height (SW measured, NE inferred)
          const b0 = s === 'sw' ? 0.4 : 7.2;
          bar(a, 'white', ff, Math.min(T0(b0, v), T0(76.2, v)), Math.max(T0(b0, v), T0(76.2, v)), AH.brickTop - 0.05, AH.brickTop + 0.1, 0, 0.12);
          for (const u of s === 'sw' ? [5.2, 22.6, 40.0, 57.1] : [29.0, 44.5, 62.0, 74.5]) { const t = T0(u, v); bar(a, 'white', ff, t - 0.08, t + 0.08, 0.15, AH.eave - 0.1, 0.12, 0.3); bar(a, 'white', ff, t - 0.06, t + 0.06, AH.eave - 0.4, AH.eave - 0.3, 0, 0.12); bar(a, 'white', ff, t - 0.06, t + 0.06, 2.0, 2.1, 0, 0.12); }
          if (s === 'sw') {
            const fr = frameOfFace(ff);
            blockLetters(a, fr, 'APOLLOHAL', (T0(6.0, 0) + T0(11.2, 0)) / 2, 3.62, 0.12, 0.12, 0.085, 'dark');
            blockLetters(a, fr, 'APOLLOHAL', (T0(61.4, 0) + T0(66.6, 0)) / 2, 3.62, 0.12, 0.12, 0.085, 'dark');
          }
        }};
      }
      if (s === 'nw') {
        // Apollolaan end (w05-321): glazed ground floor between the porches, panel band to 6.1 m, clerestory above
        const ops: Op[] = [];
        for (const [v0, v1] of [[0.6, 10.6], [13.9, 22.0], [25.2, 34.6]]) ops.push(glazed(T0(0, v0), T0(0, v1), 0.15, 2.9, 0.25, [2.0, 2.75]));
        for (const [v0, v1] of [[11.4, 13.2], [22.7, 24.5]]) ops.push(glazed(T0(0, v0), T0(0, v1), 0.05, 2.6, 0.25, [0.9, 2.55]));
        ops.push(glazed(T0(0, 0.42), T0(0, 34.8), AH.nwBand + 0.25, 11.95, 0.3, [1.05, 1.05]));
        return {wall: 'concrete', ops, extra: (a, ff, kept) => {
          frameGrids(a, ff, kept);
          bar(a, 'dark', ff, Math.min(T0(0, 0), T0(0, 35.2)), Math.max(T0(0, 0), T0(0, 35.2)), AH.nwBand, AH.nwBand + 0.22, 0, 0.6);
          // APOLLOHAL in silver letters across the Apollolaan clerestory (w04-322)
          blockLetters(a, frameOfFace(ff), 'APOLLOHAL', T0(0, 19.5), 9.9, 0.14, 0.14, 0.17, 'gold');
        }};
      }
      // SE end: glazed full height between 4.1 m steel bays (inferred)
      const ops: Op[] = [];
      const n = 10, w = (AH.W - 0.6) / n;
      for (let k = 0; k < n; k++) ops.push(glazed(T0(AH.L, 0.3 + k * w + 0.12), T0(AH.L, 0.3 + (k + 1) * w - 0.12), 0.2, 11.95, 0.3, [1.37, 1.4]));
      return {wall: 'concrete', ops, extra: frameGrids};
    }
    if (bl.id === 'house') {
      // brick house (w04-322): round window on the ground floor, two ribbon windows (NW measured, NE inferred)
      if (s !== 'nw' && s !== 'ne') return {wall: 'brick', ops: []};
      const a0 = s === 'nw' ? T0(-0.3, 35.6) : T0(0.1, 45.0), a1 = s === 'nw' ? T0(-0.3, 44.6) : T0(6.6, 45.0);
      const lo = Math.min(a0, a1), hi = Math.max(a0, a1), mid = (lo + hi) / 2;
      const ops: Op[] = [glazed(lo + 0.5, hi - 0.5, 3.75, 5.6, 0.2, [1.2, 1.85]), glazed(lo + 0.5, hi - 0.5, 6.95, 8.8, 0.2, [1.2, 1.85])];
      if (s === 'nw') ops.push(glazed(mid + 0.15, mid + 1.95, 0.75, 2.55, 0.2, [0.9, 0.9]));
      else ops.push(door(mid - 0.5, mid + 0.5, 0, 2.3, 'concrete'));
      return {wall: 'brick', ops, extra: (a, ff, kept) => {
        frameGrids(a, ff, kept);
        for (const y of [3.3, 6.5]) bar(a, 'white', ff, lo, hi, y, y + 0.22, 0, 0.15);
        bar(a, 'white', ff, lo, hi, 9.35, 9.6, 0, 0.15);
      }};
    }
    if (bl.id === 'annex') {
      // NE annex (inferred): brick with a door and two windows on the canal side
      if (s !== 'ne') return {wall: 'ochre', ops: []};
      const t0 = T0(7.0, 45.0), t1 = T0(25.8, 45.0), lo = Math.min(t0, t1), hi = Math.max(t0, t1);
      return {wall: 'ochre', ops: [door(lo + 2, lo + 3.1, 0, 2.4, 'concrete'), glazed(lo + 5, lo + 9, 1.0, 2.6, 0.2, [1.0, 1.6]), glazed(hi - 8, hi - 4, 1.0, 2.6, 0.2, [1.0, 1.6])], extra: frameGrids};
    }
    if (bl.id === 'lobby') {
      // glazed entrance box under the canopy (w06-231): doors and side lights
      return {wall: 'frame', ops: [glazed(0.15, f.L - 0.15, 0.05, 3.35, 0.15, [1.25, 3.3])], extra: frameGrids};
    }
    // porches: glazed fronts and sides
    return {wall: 'frame', ops: s === 'nw' ? [glazed(0.15, f.L - 0.15, 0.05, 2.8, 0.15, [0.8, 2.75])] : [], extra: frameGrids};
  };
  buildBlocks(b, acc, blocks, design, 'concrete', 'ochre');
  // the hall's ceiling at the eave closes the box under the barrel slab
  roof(b, [[rectUV(0, AH.L, 0, AH.W)]], AH.eave, 'concrete');

  // ---- barrel roof slab, white fascia, end tympanums with recessed arched glazing
  const nArc = 16, fasciaT = 0.44;
  const angSE = Math.atan2(U[0], U[1]);
  {
    const rs = new T.Shape(), v0 = -0.45, v1 = AH.W + 0.45;
    // (the slab edge stands inside the fascia box below, so only the fascia shows)
    for (let i = 0; i <= nArc; i++) { const vv = v0 + (v1 - v0) * i / nArc, yy = vaultY(Math.max(0, Math.min(AH.W, vv))) + fasciaT; if (i === 0) rs.moveTo(vv - AH.W / 2, yy); else rs.lineTo(vv - AH.W / 2, yy); }
    for (let i = nArc; i >= 0; i--) { const vv = v0 + (v1 - v0) * i / nArc; rs.lineTo(vv - AH.W / 2, vaultY(Math.max(0, Math.min(AH.W, vv)))); }
    rs.closePath();
    const [rx, rz] = uv(-0.45, AH.W / 2);
    b.add(new T.ExtrudeGeometry(rs, {depth: AH.L + 0.9, bevelEnabled: false}), 'slate', rx, 0, rz, angSE);
    const angSW = Math.atan2(-V[0], -V[1]), angNE = Math.atan2(V[0], V[1]);
    const swF = uv(AH.L / 2, -0.46), neF = uv(AH.L / 2, AH.W + 0.46);
    b.box(swF[0], AH.eave - 0.02, swF[1], AH.L + 0.94, fasciaT + 0.04, 0.2, 'white', angSW);
    b.box(neF[0], AH.eave - 0.02, neF[1], AH.L + 0.94, fasciaT + 0.04, 0.2, 'white', angNE);
  }
  /** Extruded arch segment (v0..v1, from yBot up to the vault) of thickness `depth` along +u from uStart. */
  const arch = (uStart: number, depth: number, vs: number, ve: number, yBot: number, c: C, lift = 0) => {
    const s = new T.Shape();
    s.moveTo(vs - AH.W / 2, yBot); s.lineTo(ve - AH.W / 2, yBot);
    for (let i = nArc; i >= 0; i--) { const vv = vs + (ve - vs) * i / nArc; s.lineTo(vv - AH.W / 2, vaultY(vv) + lift); }
    s.closePath();
    const [ax, az] = uv(uStart, AH.W / 2);
    b.add(new T.ExtrudeGeometry(s, {depth, bevelEnabled: false}), c, ax, 0, az, angSE);
  };
  // tympanums: concrete backing inside, arched glass 0.3 m behind the wall plane, mullions in front of it
  arch(0.9, 0.4, 0.2, AH.W - 0.2, AH.eave, 'concrete');
  arch(AH.L - 1.3, 0.4, 0.2, AH.W - 0.2, AH.eave, 'concrete');
  arch(0.4, 0.5, 0.3, AH.W - 0.3, AH.eave, 'glass');
  arch(AH.L - 0.9, 0.5, 0.3, AH.W - 0.3, AH.eave, 'glass');
  for (const [u0, sgn] of [[0.4, -1], [AH.L - 0.4, 1]] as [number, number][]) {
    for (let v = 1.4; v < AH.W - 0.5; v += 1.38) {
      const h = vaultY(v) - AH.eave - 0.05;
      if (h < 0.6) continue;
      const p = uv(u0 + sgn * 0.11, v);
      b.box(p[0], AH.eave, p[1], 0.08, h, 0.22, 'white', angSE);
    }
  }

  // ---- roof: glazed ridge rooflight, transverse joints, solar arrays (PDOK 2025 aerial)
  const vaultPt = (u: number, v: number, lift: number): [number, number, number] => { const p = uv(u, v); return [p[0], vaultY(v) + fasciaT + lift, p[1]]; };
  const vaultStrip = (u0: number, u1: number, va: number, vb: number, lift: number, c: C, segs: number) => {
    for (let i = 0; i < segs; i++) {
      const a = va + (vb - va) * i / segs, z = va + (vb - va) * (i + 1) / segs;
      const p = [vaultPt(u0, a, lift), vaultPt(u1, a, lift), vaultPt(u1, z, lift), vaultPt(u0, z, lift)];
      const e1 = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]], e2 = [p[3][0] - p[0][0], p[3][1] - p[0][1], p[3][2] - p[0][2]];
      const ny = e1[2] * e2[0] - e1[0] * e2[2];
      if (ny >= 0) { acc.tri(c, p[0], p[1], p[2]); acc.tri(c, p[0], p[2], p[3]); } else { acc.tri(c, p[0], p[2], p[1]); acc.tri(c, p[0], p[3], p[2]); }
    }
  };
  /** A raised slab on the vault: top strip plus its four low sides. */
  const vaultSlab = (u0: number, u1: number, va: number, vb: number, h: number, c: C, sideC: C, segs: number) => {
    vaultStrip(u0, u1, va, vb, h, c, segs);
    const sidesAlongV = (u: number, out: number) => {
      for (let i = 0; i < segs; i++) {
        const a = va + (vb - va) * i / segs, z = va + (vb - va) * (i + 1) / segs;
        const q = [vaultPt(u, a, 0), vaultPt(u, z, 0), vaultPt(u, z, h), vaultPt(u, a, h)];
        const want = [U[0] * out, 0, U[1] * out], e1 = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], e2 = [q[3][0] - q[0][0], q[3][1] - q[0][1], q[3][2] - q[0][2]];
        const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        if (n[0] * want[0] + n[2] * want[2] >= 0) { acc.tri(sideC, q[0], q[1], q[2]); acc.tri(sideC, q[0], q[2], q[3]); } else { acc.tri(sideC, q[0], q[2], q[1]); acc.tri(sideC, q[0], q[3], q[2]); }
      }
    };
    sidesAlongV(u0, -1); sidesAlongV(u1, 1);
    for (const [vv, out] of [[va, -1], [vb, 1]] as [number, number][]) {
      const q = [vaultPt(u0, vv, 0), vaultPt(u1, vv, 0), vaultPt(u1, vv, h), vaultPt(u0, vv, h)];
      const e1 = [q[1][0] - q[0][0], 0, q[1][2] - q[0][2]], e2 = [q[3][0] - q[0][0], q[3][1] - q[0][1], q[3][2] - q[0][2]];
      const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const want = [V[0] * out, 0, V[1] * out];
      if (n[0] * want[0] + n[2] * want[2] >= 0) { acc.tri(sideC, q[0], q[1], q[2]); acc.tri(sideC, q[0], q[2], q[3]); } else { acc.tri(sideC, q[0], q[2], q[1]); acc.tri(sideC, q[0], q[3], q[2]); }
    }
  };
  // ridge rooflight 6 m wide, u 6..86, with glazing bars every 3 m
  vaultSlab(6, 86, AH.W / 2 - 3, AH.W / 2 + 3, 0.3, 'glass', 'white', 4);
  for (let u = 7.6; u < 86; u += 3.2) vaultSlab(u - 0.08, u + 0.08, AH.W / 2 - 3, AH.W / 2 + 3, 0.42, 'slate', 'slate', 4);
  // transverse joints every ~11.5 m (they stop at the rooflight)
  for (let k = 1; k < 8; k++) {
    const u = k * AH.L / 8;
    vaultSlab(u - 0.15, u + 0.15, 0.3, AH.W / 2 - 3, 0.12, 'white', 'white', 6);
    vaultSlab(u - 0.15, u + 0.15, AH.W / 2 + 3, AH.W - 0.3, 0.12, 'white', 'white', 6);
  }
  // solar arrays: one per bay either side of the rooflight, set in from the joints (aerial)
  for (let k = 0; k < 8; k++) {
    const u0 = k * AH.L / 8 + 1.5, u1 = (k + 1) * AH.L / 8 - 1.5;
    if (k === 0 || k === 7) continue;
    const [aS, aE] = k % 2 ? [6.5, 15.5] : [5.0, 14.0];
    vaultSlab(u0, u1, aS, aE, 0.25, 'dark', 'frame', 3);
    vaultSlab(u0, u1, AH.W - aE, AH.W - aS, 0.25, 'dark', 'frame', 3);
  }

  // ---- canopies: the flat cantilevered entrance canopy (w06-231) and the two glazed barrel porch canopies (w05-321)
  {
    const angSW = Math.atan2(-V[0], -V[1]), angNW = Math.atan2(-U[0], -U[1]);
    const canP = uv(82.7, -1.9);
    b.box(canP[0], 3.6, canP[1], 11.0, 0.42, 3.8, 'white', angSW);
    for (const pv of [12.3, 23.6]) {
      const pp = uv(-1.2, pv);
      const pc = new T.CylinderGeometry(1.3, 1.3, 2.6, 12, 1, false, 0, Math.PI);
      pc.rotateZ(Math.PI / 2); pc.rotateY(Math.PI / 2);
      b.add(pc, 'canopyGlass', pp[0], 3.0, pp[1], angNW);
    }
  }
  acc.flush();
}
