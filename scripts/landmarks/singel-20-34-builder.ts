import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, roofSlope, type Front, type P2, type Win, type WallGeom, type Zone} from './hand-block-kit';
import {clipSlab, houseShells, isParty, mansardPerPand} from './canal-ensemble-kit';
import {gableSeat, scrollNeckGable} from './canal-gables';
import {stoop, stoopFront} from './canal-front-kit';
import source from './singel-20-34-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Singel 16-36 and Brouwersgracht 1-5 (lane mon-oldlane-ensembles-20261209): eleven canal houses on the Singel between the
 * Brouwersgracht and Singel 38, and the two Brouwersgracht buildings beside the corner house, each redrawn whole from its BAG
 * footprint (`houseShells`) with its front drawn bay by bay from the panoramas.
 *
 * Pands (BAG, index k in [bagId, ...extraBagIds]) and addresses (BAG with the RCE register):
 *  - 0 = 0363100012171101: Singel 16 corner house (RM 5255), the double warehouse Brouwersgracht 1-3, Brouwersgracht 5, and,
 *    across pand 5, Singel 22 (RM 5258), 24 (RM 5259) and 26 (RM 5260). Cut into six houses: south of the line through pand
 *    5's south party wall are 22/24/26 (split at their party walls, s 34.1 and 40.1); north of it the Brouwersgracht s 9.0 and
 *    22.35 split corner house / warehouse / #5.
 *  - 1 = ...171074: Singel 32 (RM 5263) and 36 (RM 5265), wrapping round #34; split at s 8.9 along the Singel.
 *  - 2 = ...171080: Singel 34 (RM 5264). 3 = ...171081: Singel 30 (RM 5262). 4 = ...171111: Singel 28 (RM 5261).
 *  - 5 = ...179485: Singel 18 (RM 5256) and 20 (RM 5257), split at their party wall (s 51.2).
 * The Singel front bends: #36-#28, #26-#18 and #16 each stand on their own straight line (BAG, 1.1 m over 69 m).
 *
 * Read from the across-canal panoramas TMX7316010203-001975_pano_0000_001503 / _001505 / _001506 / _001508 (2021-01-22;
 * heights agree with 3DBAG at the tops, used 1:1) and, for the Brouwersgracht, TMX7316010203-002950_pano_0000_000393 (leaf-off,
 * rectified); near street panoramas only for layout and details (they are vertically unreliable at 5 m).
 * Drawn per house: plinth and stoops, doors with transoms and side lights, every window (white sashes, panes per storey),
 * shutters (28, 32), window railings (20, 22), cornices, friezes and consoles, the balustrades and attics of 24 and 36, the
 * urns of 32, the neck gables of 26 and 28 (`neckGable`), the attic storeys of 22 and 30, the hipped roof and dormers of 16,
 * the warehouse's loading stacks and balconies, #5's ribbon windows. Back walls on the closed courts carry the inferred sash
 * grid the precedents draw; side walls over the neighbours' yards stay plain brick (no panorama sees them).
 * Not drawn (kit limits): carving (door surrounds of 16/22/36, 32's basement, the attic crests) as plain stone shapes, the
 * ship relief and "VRIESLAND" on 24, frieze lettering, the warehouse's shoulder steps and hoist beam, curved claw scrolls.
 */
const C = {
  brick: 'brick',
  red: 'red',
  tan: 'pink',
  grey: 'copper',
  charcoal: 'greyBrick',
  stone: 'stone',
  plaster: 'white',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  door: 'bronze',
  shutter: 'green',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Pt = [number, number];
type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 3, frame: Col = C.frame, back?: Col): OpenOpts =>
  ({depth: 0.17, edge: 0.08, bar: 0.05, frame, cols, rows, ...slimSash(cols, rows), ...(back ? {back} : {})});
/** a door; `bars` are transom heights over its foot */
const DOOR = (bars: number[] = [], back: Col = C.dark, frame: Col = C.frame): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame, bars, back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => cols.map(s => ({s, w, y, o})));
const r3 = (v: number) => Math.round(v * 1000) / 1000;
const area = (r: Pt[]) => r.reduce((m, p, i) => { const q = r[(i + 1) % r.length]; return m + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/** the Singel chord (s from the south corner of #36 to the Brouwersgracht corner of #16) and points on it */
const A0: P2 = [-14.75, 46.4], B0: P2 = [22.87, -11.15];
const U = norm2(B0[0] - A0[0], B0[1] - A0[1]);
const N: P2 = [-U[1], U[0]];
const at2 = (s: number, o: number): P2 => [r3(A0[0] + U[0] * s + N[0] * o), r3(A0[1] + U[1] * s + N[1] * o)];
/** BAG's Singel front bends 1.1 m over its 69 m: #36-#28, #26-#18 and #16 each stand on their own straight line */
const o1 = (s: number) => -1.13 + 0.01268 * (s - 0.29);
const o2 = (s: number) => -0.77 + 0.02797 * (s - 28.69);
type Line = {a: P2; b: P2; u: P2; n: P2};
const line = (a: P2, b: P2): Line => { const u = norm2(b[0] - a[0], b[1] - a[1]); return {a, b, u, n: [-u[1], u[0]]}; };
const S1 = line(at2(0, o1(0)), at2(28.69, o1(28.69)));
const S2 = line(at2(0, o2(0)), at2(57.29, o2(57.29)));
const S3 = line(at2(0, 0), at2(68.85, 0));
/** the Brouwersgracht front, s from the Singel corner westward */
const BG = line([22.87, -11.21], [-4.36, -21.23]);
const sBG = (p: Pt) => (p[0] - BG.a[0]) * BG.u[0] + (p[1] - BG.a[1]) * BG.u[1];

/** house indices: the six BAG pands, then the houses cut from the two pands that hold several */
const P = {man: 0, n36: 1, n34: 2, n30: 3, n28: 4, n20: 5, n26: 6, n24: 7, n22: 8, wh: 9, bg5: 10, n32: 11, n18: 12} as const;

/** A light on a gable solid (it stands before the wall plane): frame bars round a dark pane. */
function gableLight(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, out = 0, mull = 0, frame: Col = C.frame, back: Col = C.dark) {
  const e = 0.08;
  slab(b, F.f, s, y0 + e, w - 2 * e, y1 - y0 - 2 * e, 0.06, back, out);
  for (const t of [s - w / 2 + e / 2, s + w / 2 - e / 2]) slab(b, F.f, t, y0, e, y1 - y0, 0.1, frame, out);
  for (const y of [y0, y1 - e]) slab(b, F.f, s, y, w - 2 * e, e, 0.1, frame, out);
  for (let k = 1; k <= mull; k++) slab(b, F.f, s - w / 2 + (w * k) / (mull + 1), y0 + e, 0.06, y1 - y0 - 2 * e, 0.1, frame, out);
}

/** a balustrade on a cornice: plinth, top rail and balusters between `s0` and `s1` */
function balustrade(b: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, out = 0) {
  slab(b, F.f, (s0 + s1) / 2, y0, s1 - s0, 0.18, 0.3, C.stone, out);
  slab(b, F.f, (s0 + s1) / 2, y1 - 0.16, s1 - s0, 0.16, 0.32, C.stone, out);
  const n = Math.max(2, Math.round((s1 - s0) / 0.32));
  for (let k = 0; k <= n; k++) slab(b, F.f, s0 + ((s1 - s0) * k) / n, y0 + 0.18, k % Math.ceil(n / 4) === 0 ? 0.24 : 0.12, y1 - y0 - 0.34, 0.2, C.stone, out + 0.04);
}

/** iron window railings (vensterhekjes): two rails and a few bars over the foot of a window */
function railing(b: BuildingTools, F: FR, s: number, w: number, y: number, h = 0.55) {
  for (const yy of [y, y + h - 0.04]) slab(b, F.f, s, yy, w, 0.04, 0.05, C.dark, 0.04);
  const n = Math.max(3, Math.round(w / 0.14));
  for (let k = 0; k <= n; k++) slab(b, F.f, s - w / 2 + (w * k) / n, y, 0.025, h, 0.04, C.dark, 0.04);
}

/** the shutter pair beside a window */
function shutters(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, sw = 0.55) {
  for (const t of [s - w / 2 - sw / 2 - 0.04, s + w / 2 + sw / 2 + 0.04]) slab(b, F.f, t, y0, sw, y1 - y0, 0.05, C.shutter, 0);
}

/**
 * A ring snapped onto a street line: corners within (-0.45, 0.3) m of the line move onto it, corners further out (the stoop
 * juts BAG draws before #36 and #22) are dropped, and of the corners on the line only the two ends stay (a front a fraction
 * of a millimetre off its own line gets cut into two walls by the body clip; keizersgracht-208-216).
 */
function onStreet(r0: Pt[], L: Line): {ring: P2[]; street: {a: P2; n: P2}} {
  const outOf = (p: P2) => (p[0] - L.a[0]) * L.n[0] + (p[1] - L.a[1]) * L.n[1];
  const sOf = (p: P2) => (p[0] - L.a[0]) * L.u[0] + (p[1] - L.a[1]) * L.u[1];
  const snapped = r0.map(p => [p[0], p[1]] as P2).filter(p => outOf(p) < 0.3)
    .map(p => (outOf(p) > -0.45 ? [L.a[0] + L.u[0] * sOf(p), L.a[1] + L.u[1] * sOf(p)] as P2 : p))
    .map(p => [r3(p[0]), r3(p[1])] as P2)
    .filter((p, i, all) => { const q = all[(i + 1) % all.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.02; });
  const front = snapped.filter(p => Math.abs(outOf(p)) < 0.01);
  if (front.length < 2) return {ring: snapped, street: {a: L.a, n: L.n}};
  const lo = front.reduce((m, p) => (sOf(p) < sOf(m) ? p : m)), hi = front.reduce((m, p) => (sOf(p) > sOf(m) ? p : m));
  const v = norm2(hi[0] - lo[0], hi[1] - lo[1]);
  return {ring: snapped.filter(p => p === lo || p === hi || Math.abs(outOf(p)) >= 0.01), street: {a: lo, n: [-v[1], v[0]]}};
}

/** the largest piece of `ring` where linear `f` lies in [lo, hi] */
function piece(ring: Pt[], f: (p: Pt) => number, lo: number, hi: number): Pt[] {
  const parts = clipSlab(ring, f, lo, hi).map(pl => pl[0]);
  return parts.reduce((m, r) => (Math.abs(area(r)) > Math.abs(area(m)) ? r : m));
}
/** signed distance to the line through `p0` along `d`, positive on the side that holds `keep` */
const sideOf = (p0: P2, d: P2, keep: P2) => {
  const sg = Math.sign(d[0] * (keep[1] - p0[1]) - d[1] * (keep[0] - p0[0]));
  return (p: Pt) => sg * (d[0] * (p[1] - p0[1]) - d[1] * (p[0] - p0[0]));
};
const inRing = (r: number[][], x: number, z: number) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    if ((r[i][1] > z) !== (r[j][1] > z) && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  }
  return c;
};

export function buildSingel2034(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const ringOf = (k: number) => raw0.nativeRings[k].map(p => [p[0], p[1]] as Pt);
  const sS = (p: Pt) => (p[0] - A0[0]) * U[0] + (p[1] - A0[1]) * U[1];

  // pand 0 (Singel 16 + Brouwersgracht 1-5, Singel 22-26) wraps round pand 5 (Singel 18-20): its part south of the line
  // through pand 5's south party wall is Singel 22-26, the rest the corner house and the two Brouwersgracht buildings
  const dL2 = norm2(-13.37, -6.30);
  const r0s = piece(ringOf(0), sideOf([10.30, 7.41], dL2, [0, 20]), 0, 1e4), r0n = piece(ringOf(0), sideOf([10.30, 7.41], dL2, [10, -10]), 0, 1e4);
  const cut2624 = sideOf(at2(34.1, o2(34.1)), norm2(-0.866, -0.5), at2(31, o2(31) - 3));
  const cut2422 = sideOf(at2(40.1, o2(40.1)), norm2(-0.886, -0.464), at2(37, o2(37) - 3));
  const r26 = piece(r0s, cut2624, 0, 1e4), r2422 = piece(r0s, p => -cut2624(p), 0, 1e4);
  const r24 = piece(r2422, cut2422, 0, 1e4), r22 = piece(r2422, p => -cut2422(p), 0, 1e4);
  const rMan = piece(r0n, sBG, -50, 9.0), rWh = piece(r0n, sBG, 9.0, 22.35), rBg5 = piece(r0n, sBG, 22.35, 80);
  // pand 1 holds Singel 32 and 36 and the deep back land behind #34 between them; pand 5 holds Singel 18 and 20
  const r36 = piece(ringOf(1), sS, -50, 8.9), r32 = piece(ringOf(1), sS, 8.9, 80);
  const cut2018 = sideOf(at2(51.2, o2(51.2)), norm2(-0.922, -0.386), at2(48, o2(48) - 3));
  const r20 = piece(ringOf(5), cut2018, 0, 1e4), r18 = piece(ringOf(5), p => -cut2018(p), 0, 1e4);

  const plan: [number, Pt[], Line][] = [
    [P.man, rMan, S3], [P.n36, r36, S1], [P.n34, ringOf(2), S1], [P.n30, ringOf(3), S1], [P.n28, ringOf(4), S1],
    [P.n20, r20, S2], [P.n26, r26, S2], [P.n24, r24, S2], [P.n22, r22, S2], [P.wh, rWh, BG], [P.bg5, rBg5, BG],
    [P.n32, r32, S1], [P.n18, r18, S2],
  ];
  const rings: number[][][] = [];
  const streets: {a: P2; n: P2}[] = [];
  for (const [k, r, L] of plan) { const s = onStreet(r, L); rings[k] = s.ring; streets[k] = s.street; }
  // a gable stands on its house's cut-down front, 0.3 m past the party lines; the roof runs back from it
  const seat = (l: {a: P2; u: P2}, s0: number, s1: number, y: number) => ({across: true, acrossOnFront: true, steps: [gableSeat([l.a[0] + l.u[0] * (s0 - 0.3), l.a[1] + l.u[1] * (s0 - 0.3)], [l.a[0] + l.u[0] * (s1 + 0.3), l.a[1] + l.u[1] * (s1 + 0.3)], y)]});
  const sh = houseShells(feet, raw0.surfacePand, rings, {a: S1.a, n: S1.n}, {
    [P.man]: {depth: 30, eaves: 15.4, ridge: 15.4, street: streets[P.man]},
    [P.n36]: {depth: 14, eaves: 16.3, ridge: 18.3, rear: 13.6, street: streets[P.n36]},
    [P.n34]: {depth: 12, eaves: 14.7, ridge: 16.6, rear: 10.5, street: streets[P.n34]},
    [P.n32]: {depth: 16, eaves: 16.4, ridge: 16.9, backEaves: 11.8, rear: 11.0, street: streets[P.n32]},
    [P.n30]: {depth: 15.5, eaves: 16.5, ridge: 16.8, backEaves: 12.0, rear: 11.0, street: streets[P.n30]},
    [P.n28]: {depth: 14, eaves: 12.6, ridge: 15.3, rear: 11.5, street: streets[P.n28], ...seat(S1, 23.04, 28.69, 12.5)},
    [P.n26]: {depth: 14, eaves: 12.75, ridge: 15.3, rear: 11.0, street: streets[P.n26], ...seat(S2, 28.69, 34.1, 12.65)},
    [P.n24]: {depth: 21, eaves: 16.8, ridge: 16.8, rear: 12.5, street: streets[P.n24]},
    [P.n22]: {depth: 12, eaves: 17.0, ridge: 17.0, rear: 12.0, street: streets[P.n22]},
    [P.n20]: {depth: 11, eaves: 12.77, ridge: 14.3, rear: 9.5, street: streets[P.n20]},
    [P.n18]: {depth: 11, eaves: 11.2, ridge: 12.6, rear: 9.0, street: streets[P.n18]},
    [P.wh]: {depth: 30, eaves: 12.2, ridge: 15.95, run: 3.0, across: true, street: streets[P.wh]},
    [P.bg5]: {depth: 12, eaves: 15.0, ridge: 15.0, rear: 12.0, street: streets[P.bg5]},
  });
  // the corner house's hipped roof (schilddak): slopes from the cornice on all four sides
  const hip = mansardPerPand(sh.surfaces, sh.pands, {[P.man]: {eaves: 15.4, top: 19.3, depth: 3.0}});
  const partyWall = isParty(sh.party);
  const src: Src = {...raw0, surfacePand: hip.pands, surfaces: hip.surfaces};

  // ---- the Singel, #36 to #28 (S1) ----
  const C36 = [1.52, 3.48, 5.42], C34 = [7.68, 8.95, 10.35], C32 = [12.52, 14.42, 16.28], C30 = [18.52, 20.25, 21.99];
  const fS1: Front = {
    tag: 'w03-124',
    ...S1,
    ownEdge: true, joinSplit: true,
    segs: [
      { // #36: dark brown brick, the carved door surround up the stoop, two tall windows, three storeys of three bays
        s: [0, 6.56],
        // the hardstone plinth with two barred souterrain windows and the cellar door under the landing (03-46-32_00911)
        bands: [[1.25, C.plinth], [14.95, C.brick], [99, C.stone]],
        wins: [
          {s: 1.55, w: 0.95, y: [1.3, 5.6], o: DOOR([3.3])},
          ...cells([3.48, 5.42], 1.3, [[1.75, 5.64]], SASH(2, 4)),
          {s: 1.55, w: 0.8, y: [0.05, 1.15], o: DOOR()},
          ...cells([3.48, 5.42], 1.15, [[0.15, 1.15]], SASH(2, 1, C.dark, C.dark)),
          ...cells(C36, 1.3, [[6.8, 9.3], [10.05, 12.25]], SASH(2, 3)),
          ...cells(C36, 1.3, [[12.9, 14.7]], SASH(2, 2)),
        ],
      },
      { // #34: orange-brown brick, the door and two windows, three storeys of three bays, the plastered frieze
        s: [6.56, 11.3],
        // the hardstone plinth with a souterrain window and the cellar door (00910); the stoop is hidden by shrubs: kept
        bands: [[1.15, C.plinth], [13.25, C.tan], [99, C.stone]],
        wins: [
          {s: 8.95, w: 0.9, y: [0.25, 1.05], o: SASH(2, 1)},
          {s: 10.35, w: 0.7, y: [0.05, 1.05], o: DOOR()},
          {s: 7.68, w: 0.95, y: [1.2, 4.6], o: DOOR([2.7])},
          ...cells([8.95, 10.35], 1.0, [[1.6, 4.63]], SASH(2, 3)),
          ...cells(C34, 1.0, [[5.34, 7.5], [8.04, 9.87]], SASH(2, 3)),
          ...cells(C34, 1.0, [[10.55, 12.15]], SASH(2, 2)),
        ],
      },
      { // #32: charcoal paint over the carved stone basement storey, the red door up the stoop, four storeys of three bays
        s: [11.3, 17.5],
        bands: [[1.7, C.plinth], [14.69, C.charcoal], [99, C.stone]],
        wins: [
          {s: 12.52, w: 1.1, y: [1.85, 4.7], o: DOOR([1.95], C.shutter)},
          ...cells([14.42, 16.28], 1.25, [[2.0, 4.7]], SASH(2, 4)),
          {s: 16.28, w: 1.05, y: [0.1, 1.55], o: DOOR([], C.shutter)},
          {s: 14.42, w: 0.8, y: [0.8, 1.35], o: SASH(3, 1, C.dark, C.dark)},
          ...cells(C32, 1.25, [[5.47, 7.76]], SASH(2, 4)),
          ...cells(C32, 1.25, [[8.48, 10.2], [10.97, 12.66]], SASH(2, 3)),
          ...cells(C32, 1.1, [[13.42, 14.6]], SASH(2, 2)),
        ],
      },
      { // #30: orange-brown brick, the door and two windows, three storeys of three bays, the attic storey in the entablature
        s: [17.5, 23.04],
        // the carved grey stone basement to the sills: a barred window and the cellar hatch (03-46-32_00908)
        bands: [[1.65, C.plinth], [12.9, C.tan], [99, C.stone]],
        wins: [
          {s: 18.52, w: 1.1, y: [1.7, 4.6], o: DOOR([2.2], C.door)},
          {s: 20.25, w: 1.0, y: [0.3, 1.4], o: SASH(3, 1, C.dark, C.dark)},
          {s: 21.99, w: 1.0, y: [0.05, 1.3], o: DOOR()},
          ...cells([20.25, 21.99], 1.25, [[1.85, 4.75]], SASH(2, 3)),
          ...cells(C30, 1.25, [[5.5, 7.72]], SASH(2, 3)),
          ...cells(C30, 1.25, [[8.42, 10.17], [10.97, 12.67]], SASH(2, 2)),
          ...cells(C30, 1.15, [[13.58, 14.17]], SASH(3, 1)),
        ],
      },
      { // #28: red-brown brick, two windows and the door under its oval light, three storeys, the neck gable
        s: [23.04, 28.69],
        // the plastered plinth with the black cellar hatch and a barred window (03-46-32_00907)
        bands: [[1.45, C.plinth], [99, C.red]],
        wins: [
          ...cells([24.15, 25.9], 1.05, [[1.6, 4.6]], SASH(2, 3)),
          {s: 27.65, w: 1.0, y: [1.2, 4.6], o: DOOR([2.75])},
          {s: 24.15, w: 1.2, y: [0.05, 1.35], o: DOOR()},
          {s: 25.9, w: 0.9, y: [0.3, 1.3], o: SASH(3, 1, C.dark, C.dark)},
          ...cells([24.15, 27.65], 1.0, [[5.55, 7.82]], SASH(2, 3)),
          {s: 25.9, w: 1.25, y: [5.55, 7.82], o: SASH(2, 3)},
          ...cells([24.15, 27.65], 1.0, [[8.58, 10.2], [10.9, 12.29]], SASH(2, 2)),
          ...cells([25.9], 1.25, [[8.58, 10.2], [10.9, 12.29]], SASH(2, 2)),
        ],
      },
    ],
    extra: (tools, F) => {
      // #36: the stoop, the carved door surround and its crest, the cornice under the lettered frieze, the cornice over it,
      // the balustrade and the crest of the gekuifde attiek
      stoop(tools, F.f, {t0: 0.75, t1: 2.35, top: 1.3, depth: 1.15, flights: [{t: 2.35, dir: 1, n: 5}], stone: C.plinth, rail: C.flatRoof}); // flight down north (00911)
      for (const t of [0.85, 2.25]) slab(tools, F.f, t, 1.3, 0.22, 4.4, 0.12, C.stone, 0);
      poly(tools, F.f, 0, 0, [[0.6, 5.7], [2.5, 5.7], [2.3, 6.2], [1.55, 6.7], [0.8, 6.2]], 0.16, C.stone, 0);
      longBand(tools, F, 0.27, 6.56, 14.95, 15.25, 0.15, C.stone);
      longBand(tools, F, 0.27, 6.56, 16.0, 16.3, 0.35, C.stone);
      balustrade(tools, F, 0.3, 6.5, 16.3, 17.7);
      poly(tools, F.f, 0, 0, [[2.25, 17.7], [4.65, 17.7], [4.2, 18.2], [3.45, 18.65], [2.7, 18.2]], 0.3, C.stone, 0);
      // #34: the stoop and the cornice over the plastered frieze
      slab(tools, F.f, 7.68, 0, 1.5, 1.2, 1.0, C.plinth, 0);
      longBand(tools, F, 6.56, 11.3, 14.1, 14.7, 0.4, C.stone);
      // #32: the stoop to the bel-etage door, the shutters of the two top storeys, the deep frieze and cornice, the urns
      stoop(tools, F.f, {t0: 11.75, t1: 13.3, top: 1.85, depth: 1.2, flights: [{t: 11.75, dir: -1, n: 5}], stone: C.plinth, rail: C.flatRoof}); // the flight to the red door descends south, its rail (00909/00910)
      for (const [y0, y1] of [[10.97, 12.66], [13.42, 14.6]]) shutters(tools, F, 14.42, 1.25, y0, y1);
      longBand(tools, F, 11.3, 17.5, 15.6, 16.4, 0.45, C.stone);
      for (const t of [12.1, 14.0, 15.9]) {
        slab(tools, F.f, t, 16.4, 0.3, 0.12, 0.3, C.stone, 0.05);
        poly(tools, F.f, 0, 0, [[t - 0.22, 16.52], [t + 0.22, 16.52], [t + 0.3, 16.8], [t + 0.12, 17.05], [t - 0.12, 17.05], [t - 0.3, 16.8]], 0.4, C.stone, 0.0);
      }
      // #30: the stoop, the consoles between the attic lights, the cornice, the attic panel's coping and its crest
      stoop(tools, F.f, {t0: 17.7, t1: 19.35, top: 1.7, depth: 1.2, flights: [{t: 19.35, dir: 1, n: 5}], stone: C.plinth, rail: C.flatRoof}); // flight down north (00908)
      for (const t of [17.75, 19.38, 21.12, 22.8]) slab(tools, F.f, t, 13.33, 0.3, 1.37, 0.22, C.stone, 0);
      longBand(tools, F, 17.5, 23.04, 14.7, 15.13, 0.4, C.stone);
      longBand(tools, F, 17.5, 23.04, 16.3, 16.5, 0.2, C.stone);
      poly(tools, F.f, 0, 0, [[19.6, 16.5], [20.9, 16.5], [20.6, 16.75], [20.25, 16.85], [19.9, 16.75]], 0.2, C.stone, 0);
      // #28: the stoop, the shutters, the neck gable with white claws and segmental crown, its window and shutters
      // #28 and #26 share one landing before both doors, a flight down each end (00906/00907)
      stoop(tools, F.f, {t0: 26.9, t1: 30.4, top: 1.25, depth: 1.2, flights: [{t: 26.9, dir: -1, n: 4}, {t: 30.4, dir: 1, n: 4}], stone: C.plinth, rail: C.flatRoof});
      shutters(tools, F, 25.9, 1.25, 10.9, 12.29, 0.5);
      scrollNeckGable(tools, F.f, {x0: 23.06, x1: 28.67, axis: 25.9, neckHalf: 1.24, shoulderY: 12.6, clawTopY: 15.4, corniceY: 15.85, corniceH: 0.26, corniceHalf: 1.46, apexY: 16.85, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.red, stone: C.stone, frame: C.frame, footY: 12.5, scroll: 0.32, wingTop: 0.3, crownHalf: 1.15, shell: true, lights: [{s: 25.9, w: 1.1, y: [12.75, 14.1], cols: 2, rows: 2, sill: C.stone}]});
      drawHoistBeam(tools, F, 25.9, 14.95, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      for (const t of [25.9 - 0.85, 25.9 + 0.85]) slab(tools, F.f, t, 12.75, 0.52, 1.35, 0.05, C.shutter, 0);
    },
  };

  // ---- the Singel, #26 to #18 (S2) ----
  const C26 = [29.65, 31.38, 33.1], C24 = [35.26, 37.24, 39.21], C22 = [41.48, 43.18, 45.04], C20 = [47.19, 48.68, 50.19], C18 = [52.37, 54.23, 56.08];
  const fS2: Front = {
    tag: 'w04-125',
    ...S2,
    ownEdge: true, joinSplit: true,
    segs: [
      { // #26: charcoal brick, the door between side lights in its white surround, two windows, three storeys, the neck gable
        s: [28.69, 34.1],
        bands: [[1.2, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 29.65, w: 0.85, y: [1.3, 4.6], o: DOOR([2.65])},
          ...cells([29.05, 30.25], 0.3, [[1.9, 3.9]], SASH(1, 2)),
          ...cells([31.38, 33.1], 1.15, [[1.5, 4.6]], SASH(2, 3)),
          ...cells([29.65, 33.1], 1.15, [[5.41, 7.76]], SASH(2, 3)),
          {s: 31.38, w: 1.3, y: [5.41, 7.76], o: SASH(2, 3)},
          ...cells(C26, 1.15, [[8.5, 10.34], [10.94, 12.5]], SASH(2, 2)),
        ],
      },
      { // #24: the grey stone pui (two windows and the door), three storeys of three tall bays under the lettered frieze
        s: [34.1, 40.1],
        bands: [[3.9, C.stone], [14.4, C.charcoal], [99, C.stone]], // the pui is pale rusticated stone (00904)
        wins: [
          ...cells([35.26, 37.24], 1.4, [[0.9, 3.4]], SASH(2, 2)),
          {s: 39.21, w: 1.2, y: [0.2, 3.4], o: DOOR([2.5])},
          ...cells(C24, 1.4, [[4.1, 7.5]], SASH(2, 4)),
          ...cells(C24, 1.4, [[8.8, 11.2]], SASH(2, 3)),
          ...cells(C24, 1.4, [[12.3, 14.07]], SASH(2, 2)),
        ],
      },
      { // #22: dark brown brick, the door with side lights in its surround up the stoop, two windows, three storeys, and the
        // plastered attic storey under the straight cornice that replaced the neck
        s: [40.1, 46.34],
        // the grey stone plinth with souterrain windows, one under the landing (03-46-32_00903)
        bands: [[1.35, C.plinth], [14.73, C.brick], [99, C.stone]],
        wins: [
          {s: 41.38, w: 0.95, y: [1.4, 4.25], o: DOOR([2.2])},
          ...cells([41.38, 43.18, 45.04], 0.9, [[0.2, 1.15]], SASH(2, 1, C.frame, C.dark)),
          ...cells([40.67, 42.09], 0.3, [[1.9, 4.2]], SASH(1, 2)),
          ...cells([43.18, 45.04], 1.2, [[1.6, 4.5]], SASH(2, 3)),
          ...cells([41.48, 45.04], 1.3, [[5.6, 7.9], [8.46, 10.73]], SASH(2, 3)),
          ...cells([43.18], 1.13, [[5.6, 7.9], [8.46, 10.73]], SASH(2, 3)),
          ...cells([41.48, 45.04], 1.3, [[11.95, 13.77]], SASH(2, 2)),
          ...cells([43.18], 1.13, [[11.95, 13.77]], SASH(2, 2)),
          ...cells(C22, 0.9, [[14.95, 15.85]], SASH(2, 1)),
        ],
      },
      { // #20: dark brown brick, two windows and the door, three storeys of three bays with railings, the console cornice
        s: [46.34, 51.2],
        // a white-painted plinth with the cellar door (03-46-32_00902)
        bands: [[1.5, C.stone], [11.31, C.brick], [99, C.stone]],
        wins: [
          {s: 47.19, w: 0.8, y: [0.05, 1.3], o: DOOR()},
          ...cells([47.19, 48.68], 1.15, [[1.6, 3.85]], SASH(2, 2)),
          {s: 50.19, w: 1.0, y: [0.9, 3.85], o: DOOR([2.35])},
          ...cells(C20, 1.15, [[4.31, 6.56]], SASH(2, 3)),
          ...cells(C20, 1.15, [[7.13, 8.75], [9.26, 10.9]], SASH(2, 2)),
        ],
      },
      { // #18: grey-brown brick, two windows and the door, two storeys of three bays, the console cornice
        s: [51.2, 57.29],
        // a cream-painted plinth with two souterrain windows (03-46-32_00901)
        bands: [[1.5, C.stone], [9.95, C.grey], [99, C.stone]],
        wins: [
          ...cells([52.37, 54.23], 1.1, [[0.2, 1.3]], SASH(2, 2)),
          ...cells([52.37, 54.23], 1.25, [[1.6, 4.39]], SASH(2, 3)),
          {s: 56.08, w: 1.0, y: [1.0, 4.3], o: DOOR([2.55])},
          ...cells(C18, 1.25, [[5.16, 6.96], [7.55, 9.35]], SASH(2, 3)),
        ],
      },
    ],
    extra: (tools, F) => {
      // #26: the door surround with its cornice, the neck gable with white claws and the segmental crown, its light
      for (const t of [28.85, 30.45]) slab(tools, F.f, t, 1.2, 0.22, 3.7, 0.12, C.stone, 0);
      slab(tools, F.f, 29.65, 4.9, 1.9, 0.25, 0.25, C.stone, 0);
      scrollNeckGable(tools, F.f, {x0: 28.71, x1: 34.08, axis: 31.38, neckHalf: 1.18, shoulderY: 12.75, clawTopY: 15.2, corniceY: 15.65, corniceH: 0.27, corniceHalf: 1.42, apexY: 16.55, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.charcoal, stone: C.stone, frame: C.frame, footY: 12.65, scroll: 0.3, wingTop: 0.26, crownHalf: 1.0, shell: true, lights: [{s: 31.38, w: 1.25, y: [12.85, 14.05], cols: 1, sill: C.stone}]});
      drawHoistBeam(tools, F, 31.38, 14.75, {c: C.stone, hookC: C.dark, hood: {}, hook: {}});
      // #24: the lettered frieze, the triglyph cornice and the attic band, the balustrade and the sandstone attic at the middle
      longBand(tools, F, 34.1, 40.1, 14.9, 15.25, 0.3, C.stone);
      longBand(tools, F, 34.1, 40.1, 16.55, 16.8, 0.35, C.stone);
      for (let t = 34.5; t < 40.0; t += 0.75) slab(tools, F.f, t, 15.35, 0.22, 1.1, 0.1, C.stone, 0);
      balustrade(tools, F, 34.15, 36.0, 16.8, 18.1);
      balustrade(tools, F, 38.5, 40.05, 16.8, 18.1);
      poly(tools, F.f, 0, 0, [[36.0, 16.8], [38.5, 16.8], [38.5, 18.1], [38.0, 18.5], [37.6, 18.9], [37.25, 19.2], [36.9, 18.9], [36.5, 18.5], [36.0, 18.1]], 0.35, C.stone, 0);
      // #22: the stoop, the door surround, the second-storey railings, the straight cornice, the attic storey's pilasters
      // and its cornice
      stoop(tools, F.f, {t0: 40.35, t1: 42.4, top: 1.4, depth: 1.1, flights: [{t: 42.4, dir: 1, n: 5}], stone: C.plinth, rail: C.flatRoof}); // flight down north, scrolled rail (00903)
      for (const t of [40.42, 42.34]) slab(tools, F.f, t, 1.4, 0.2, 3.5, 0.12, C.stone, 0);
      slab(tools, F.f, 41.38, 4.9, 2.2, 0.25, 0.25, C.stone, 0);
      for (const s of C22) railing(tools, F, s, s === 43.18 ? 1.05 : 1.2, 8.5, 0.5);
      longBand(tools, F, 40.1, 46.34, 14.47, 14.73, 0.25, C.stone);
      for (const t of [40.35, 42.33, 44.11, 46.1]) slab(tools, F.f, t, 14.73, 0.3, 1.9, 0.1, C.stone, 0);
      longBand(tools, F, 40.1, 46.34, 16.65, 17.0, 0.3, C.stone);
      // #20: the stoop, the window railings of the first two storeys, the console frieze and cornice
      stoopFront(tools, F.f, {t: 50.19, w: 1.3, top: 0.9, depth: 0.4, n: 3, stone: C.plinth, rail: C.flatRoof}); // steps straight out between scrolled rails (00902)
      for (const s of C20) { railing(tools, F, s, 1.1, 4.31, 0.5); railing(tools, F, s, 1.1, 7.13, 0.45); }
      for (const t of [46.45, 48.0, 49.5, 51.05]) slab(tools, F.f, t, 11.35, 0.3, 0.95, 0.3, C.stone, 0);
      longBand(tools, F, 46.34, 51.2, 12.34, 12.77, 0.45, C.stone);
      // #18: the stoop, the frieze consoles and the cornice
      stoop(tools, F.f, {t0: 55.3, t1: 56.9, top: 1.0, depth: 1.1, flights: [{t: 55.3, dir: -1, n: 4}], stone: C.plinth, rail: C.flatRoof}); // flight down south (00901)
      for (const t of [51.4, 57.05]) slab(tools, F.f, t, 9.95, 0.3, 0.65, 0.3, C.stone, 0);
      longBand(tools, F, 51.2, 57.29, 10.6, 11.2, 0.45, C.stone);
    },
  };

  // ---- the corner house, Singel 16 (S3): six bays on the Singel ----
  const CMAN = [58.55, 60.35, 62.17, 63.98, 65.78, 67.55];
  const fS3: Front = {
    tag: 'w05-123',
    ...S3,
    ownEdge: true, joinSplit: true,
    segs: [{
      s: [57.29, 68.85],
      bands: [[2.0, C.plinth], [13.9, C.brick], [99, C.stone]],
      wins: [
        ...cells([58.55, 60.35, 63.98, 65.78, 67.55], 1.3, [[2.3, 5.25]], SASH(2, 4)),
        {s: 62.17, w: 1.1, y: [2.0, 5.25], o: DOOR([2.05])},
        {s: 62.17, w: 1.0, y: [0.05, 1.75], o: DOOR()},
        ...cells([58.55, 65.78], 0.9, [[0.6, 1.2]], SASH(3, 1, C.dark, C.dark)),
        ...cells(CMAN, 1.3, [[6.53, 8.63]], SASH(2, 3)),
        ...cells(CMAN, 1.3, [[9.55, 11.18]], SASH(2, 2)),
        ...cells(CMAN, 1.3, [[12.25, 13.67]], SASH(2, 2)),
      ],
    }],
    extra: (tools, F) => {
      // the double stoop, the white door surround and its cornice with the name tablet, the console cornice, the dormer
      stoop(tools, F.f, {t0: 61.3, t1: 63.05, top: 2.0, depth: 1.2, flights: [{t: 61.3, dir: -1, n: 7}, {t: 63.05, dir: 1, n: 7}], stone: C.plinth, rail: C.flatRoof}); // a flight down each side, the cellar door under (00899)
      for (const t of [61.15, 63.2]) slab(tools, F.f, t, 2.0, 0.35, 3.5, 0.15, C.stone, 0);
      slab(tools, F.f, 62.17, 5.5, 2.5, 0.28, 0.3, C.stone, 0);
      slab(tools, F.f, 62.17, 6.0, 1.3, 0.3, 0.06, C.stone, 0);
      longBand(tools, F, 57.29, 68.8, 13.9, 14.2, 0.12, C.stone);
      for (let k = 0; k <= 12; k++) slab(tools, F.f, 57.5 + k * 0.94, 14.2, 0.22, 0.5, 0.35, C.stone, 0);
      longBand(tools, F, 57.29, 68.8, 14.7, 15.4, 0.55, C.stone);
      slab(tools, F.f, 63.1, 15.4, 1.6, 1.6, 1.4, C.stone, -1.7);
      gableLight(tools, F, 63.1, 1.0, 15.95, 16.8, -0.3, 1);
    },
  };

  // ---- the Brouwersgracht: the corner house's side, the double warehouse (plastered trapezium gable), and #5 ----
  const fBG: Front = {
    tag: 'w01-20',
    ...BG,
    ownEdge: true, joinSplit: true,
    segs: [
      { // the corner house's Brouwersgracht side: four tall windows below, three bays on three storeys above
        s: [-0.1, 9.0],
        bands: [[2.0, C.plinth], [14.27, C.brick], [99, C.stone]],
        wins: [
          ...cells([1.7, 3.53, 6.07, 7.92], 1.2, [[2.3, 5.3]], SASH(2, 4)),
          ...cells([2.6, 4.82, 6.97], 1.25, [[6.57, 8.74]], SASH(2, 3)),
          ...cells([2.6, 4.82, 6.97], 1.25, [[9.57, 11.28], [12.28, 13.75]], SASH(2, 2)),
        ],
      },
      { // the double warehouse: white plaster, two mirrored halves, each with its loading stack between two window columns
        s: [9.0, 22.35],
        bands: [[99, C.plaster]],
        wins: [
          ...cells([10.07, 14.4, 16.9, 21.22], 0.95, [[1.93, 3.68], [4.91, 6.81], [7.6, 9.57]], SASH(2, 2, C.dark)),
          ...cells([10.07, 14.4, 16.9, 21.22], 0.95, [[10.73, 12.09]], SASH(2, 2, C.dark)),
          ...cells([12.21, 19.03], 1.6, [[1.85, 3.7], [7.36, 9.57]], DOOR([], C.dark, C.dark)),
          ...cells([12.21, 19.03], 1.6, [[4.91, 6.81], [10.73, 12.09]], SASH(2, 2, C.dark)),
        ],
      },
      { // #5: red brick piers round three white bands of ribbon windows, a four-light window and the gable light above
        s: [22.35, 29.1],
        bands: [[9.57, C.plaster], [99, C.red]],
        wins: [
          ...[23.71, 25.56, 27.39].flatMap((s, k) => [
            {s, w: [1.56, 1.81, 1.64][k], y: [2.02, 3.77] as [number, number], o: {...SASH(2, 2), bars: [3.2 - 2.02]}},
            {s, w: [1.56, 1.81, 1.64][k], y: [4.88, 6.7] as [number, number], o: {...SASH(2, 2), bars: [6.1 - 4.88]}},
            {s, w: [1.56, 1.81, 1.64][k], y: [7.86, 9.4] as [number, number], o: {...SASH(2, 2), bars: [8.9 - 7.86]}},
          ]),
          {s: 25.66, w: 3.6, y: [10.67, 11.96], o: SASH(4, 1)},
          {s: 25.68, w: 1.95, y: [12.37, 13.6], o: SASH(2, 2)},
          {s: 25.56, w: 1.0, y: [0.1, 1.9], o: DOOR([], C.dark, C.dark)},
        ],
      },
    ],
    extra: (tools, F) => {
      // the corner house's console cornice round the corner, its dormer on the hip
      longBand(tools, F, 0, 9.0, 14.27, 14.6, 0.12, C.stone);
      longBand(tools, F, 0, 9.0, 14.7, 15.3, 0.55, C.stone);
      slab(tools, F.f, 4.7, 15.4, 1.6, 1.6, 1.4, C.stone, -1.7);
      gableLight(tools, F, 4.7, 1.0, 15.95, 16.8, -0.3, 1);
      // the warehouse's gable lights: above its eaves the front is the gable solid (no grid there), so they stand on it
      for (const s of [12.21, 19.03]) gableLight(tools, F, s, 1.1, 13.2, 14.0, 0, 1, C.dark);
      gableLight(tools, F, 15.68, 0.95, 13.1, 14.4, 0, 1, C.dark);
      // the warehouse balconies before the second-storey loading doors
      for (const s of [12.21, 19.03]) {
        slab(tools, F.f, s, 7.3, 1.75, 0.08, 0.35, C.dark, 0);
        railing(tools, F, s, 1.75, 7.38, 0.95);
      }
      // #5: the brick piers either side of the white bands, the white lintels over the two upper windows
      for (const [t, w] of [[22.61, 0.52], [28.7, 0.8]] as [number, number][]) slab(tools, F.f, t, 0, w, 9.57, 0.05, C.red, 0);
      for (const [s, w, y] of [[25.66, 3.9, 11.96], [25.68, 2.25, 13.6]] as [number, number, number][]) slab(tools, F.f, s, y, w, 0.18, 0.06, C.stone, 0);
    },
  };

  // which house a wall stands on: the ring holding a point just inside it
  const houseOf = (w: WallGeom) => rings.findIndex(r => r && inRing(r, w.cx - w.n[0] * 0.2, w.cz - w.n[1] * 0.2));
  const colourOf: Record<number, Col> = {
    [P.man]: C.brick, [P.n36]: C.brick, [P.n34]: C.tan, [P.n32]: C.charcoal, [P.n30]: C.tan, [P.n28]: C.red, [P.n26]: C.charcoal,
    [P.n24]: C.charcoal, [P.n22]: C.brick, [P.n20]: C.brick, [P.n18]: C.grey, [P.wh]: C.plaster, [P.bg5]: C.red,
  };
  // a Singel house's side walls (over the neighbours' yards; no panorama shows them) stay plain brick: only back walls are gridded
  const isSide = (w: WallGeom) => ![P.man, P.wh, P.bg5].includes(houseOf(w) as never) && Math.abs(w.n[0] * U[0] + w.n[1] * U[1]) > 0.9;
  const isPlain = (w: WallGeom) => partyWall(w) || isSide(w) || w.len < 2.5 || w.yt - w.yb < 3.4;
  const zoneForWall = (w: WallGeom): Zone | null => {
    if (isPlain(w)) return null;
    // the back walls on closed courts (no panorama reaches them): an inferred sash grid, as the precedents
    const rows = ([[3.0, 5.0], [6.6, 8.4], [9.2, 11.0], [11.8, 13.4]] as [number, number][]).filter(y => y[1] < w.yt - 0.6 && y[0] > w.yb + 0.5);
    return {bands: [[99, colourOf[houseOf(w)] ?? C.brick]], rows: rows.map(y => ({y, pitch: 2.6, w: 1.05, o: {...SASH(2, 2), depth: 0.10}}))};
  };

  // houseShells splits a front wall at its neighbours' roof corners: an opening across such a split is one window cut on both pieces
  for (const f of [fS1, fS2, fS3, fBG]) for (const g of f.segs) g.wins = g.wins.map(w => ({...w, across: true}));
  buildHandBlock(b, {
    src: src as never,
    fronts: [fS1, fS2, fS3, fBG],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    wallFor: w => colourOf[houseOf(w)] ?? C.brick,
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
