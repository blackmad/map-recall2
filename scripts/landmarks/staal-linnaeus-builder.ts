import type {BuildingTools} from './cultural-builders';
import {roofHeightAt, slab} from './nearbar-kit';
import {addPolys, flushFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, mergeGableHalves, roofSlope, stripDormer, type Front, type P2, type Seg, type Win} from './hand-block-kit';
import {type Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import noordSrc from './staal-pythagoras-noord-footprints.json';
import zuidSrc from './staal-pythagoras-zuid-footprints.json';
import copSrc from './staal-copernicus-footprints.json';

/**
 * J.F. Staal's 1925-26 housing on the Pythagorasstraat, Copernicusstraat, Galileiplantsoen and Linnaeusparkweg (Watergraafsmeer;
 * ordekaart object 13078, orde 1, 40 BAG panden in artifacts/blocks/candidates.json, each a portiek house of three flats).
 * Three models over the panden, prepared with block-complex-prepare --complex --surface-pand --party=shell --foot-to-ground
 * --merge-coplanar (one frame for the whole complex):
 *  - staal-pythagoras-noord: Pythagorasstraat 44-100 and Copernicusstraat 3-7 (16 panden), the 132 m row north of the
 *    Copernicusstraat;
 *  - staal-pythagoras-zuid: Pythagorasstraat 104-144, Galileiplantsoen 3-15 and Linnaeusparkweg 121-125 (16 panden), the row
 *    south of it with its return along the Galileiplantsoen;
 *  - staal-copernicus: Pythagorasstraat 102, Copernicusstraat 4-16 and Linnaeusparkweg 87-99 (8 panden), the L between them.
 *
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/staal-*-brief.md, positions in metres
 * from each crop's left end (`LAYOUTS`):
 *  - two storeys of purple-brown brick under a steep red pantile roof (3DBAG: 42 deg from the wall top at 8.0 m to a 12.3 m
 *    ridge, the garden side 9.0 m) with a kicked tile eaves; a darker course at 6.0 m under a plain brick frieze;
 *  - the street rows in a 10.8 m module (one per pand, the crop compressed by 2-3 % as the 3DBAG walls stand 0.3 m behind its
 *    line): a group of three black doors in white frames, then three two-light ground windows, the doors and windows set in one
 *    white boarded band (0.9-2.55 m) ended by a brick pier; three-light first-floor windows with a transom at -2.0 and +3.2 m
 *    from the door group; one white dormer of four lights between zinc cheeks per module; chimneys on the ridge;
 *  - the street ends (Copernicusstraat / Galileiplantsoen and Linnaeusparkweg corners): a steep brick gable with a recessed
 *    loggia in its top and small windows, a lower roof over a white weatherboarded first floor (3.6-5.5 m) set with three-light
 *    windows, a thin white ledge over the ground floor; on the far corners wide ground windows under the white ledge, a row of
 *    narrow first-floor windows, a rounded white corner dormer and a tall brick chimney stack.
 * The garden sides (no panorama) take an inferred grid of three rows (the back wall rises to 9.0 m under the rear slope).
 * Not modelled: the rounded plan of the corner walls (3DBAG's facets are kept), the half-round end of the corner dormer (a square
 * white dormer), small panes, downpipes, house numbers, the small vents in the frieze.
 */
const C = {brick: 'brick', board: 'stone', sash: 'frame', door: 'green', tile: 'red', flat: 'slate', glass: 'glass',
  course: 'greyBrick', zinc: 'blue'} as const satisfies Record<string, Col>;

type Src = Shell & {bagId: string; extraBagIds: string[]};

const GROUND: [number, number] = [1.0, 2.4], WIDE: [number, number] = [0.85, 2.45], FIRST: [number, number] = [4.0, 5.35];
const DOOR: [number, number] = [0.15, 2.35];
const ZONE: [number, number] = [0.9, 2.55], BOARD: [number, number] = [3.6, 5.5];
/** first-floor windows in the weatherboarded band, under its walls' 5.2-5.8 m tops (3DBAG) */
const BOARDED: [number, number] = [3.8, 5.05];
const SASH = (h: number, cols: number, o: Partial<OpenOpts> = {}): OpenOpts => ({depth: 0.2, edge: 0.08, bar: 0.05, frame: C.sash, cols, bars: [h * 0.7], ...o});
const win = (s: number, w: number, y: [number, number], cols: number): Win => ({s, w, y, o: SASH(y[1] - y[0], cols)});
const door = (s: number): Win => ({s, w: 0.78, y: DOOR, o: {depth: 0.22, edge: 0.1, bar: 0.06, frame: C.sash, bars: [DOOR[1] - DOOR[0] - 0.45], back: C.door}});

/**
 * Elements `kind:s[:w]`, s in metres from the crop's left end a:
 * D: three doors (at s-1, s, s+1) in white frames; P: a door pair (s -+ 0.55); d: one door; g: two-light ground window (w 1.15);
 * G: wide ground window (w, three lights; under the white ledge); f: three-light first-floor window (w 1.95, transom); h: two-light
 * first-floor window (w 1.3); Z/B/L: from s to w (an end, not a width): the white boarded ground band, the white weatherboarded
 * first floor, the white ledge over the ground floor; R: a white dormer of width w; Q: the corner dormer (white, w); K: a chimney
 * on the ridge; T: the tall corner chimney stack; Y: the gable loggia (w wide, 7.6-8.7 m); q: a small window high in a gable
 * (w 1.0 at 8.0 m), x: a small window by the first floor (w 1.0 at 4.9 m).
 */
type Layout = {tag: string; a: P2; b: P2; els: string};

/** The street-row module, per door group at D (the noord w02-46 and zuid w02-46 crops). `skipLeft` drops the first-floor window
 * at D-2 (taken by a corner's own window). */
function modules(ds: number[], o: {skipFirstLeftAt?: number[]; dormerShift?: Record<number, number>} = {}): string {
  return ds.map(D => [`Z:${(D - 1.65).toFixed(2)}:${(D + 7.65).toFixed(2)}`, `D:${D}`, `g:${(D + 2.8).toFixed(2)}`, `g:${(D + 4.85).toFixed(2)}`,
    `g:${(D + 6.9).toFixed(2)}`, ...(o.skipFirstLeftAt?.includes(D) || D - 2.0 < 1.0 ? [] : [`f:${(D - 2.0).toFixed(2)}`]), `f:${(D + 3.2).toFixed(2)}`,
    `R:${(D + 5.3 + (o.dormerShift?.[D] ?? 0)).toFixed(2)}:3.3`, `K:${(D - 0.5).toFixed(2)}`, `K:${(D + 5.0).toFixed(2)}`].join(' ')).join(' ');
}
const range = (d0: number, n: number, p = 10.8) => Array.from({length: n}, (_, k) => Math.round((d0 + k * p) * 100) / 100);

/** The gable corner (copernicus w04-316, w05-226; zuid w06-136, w07-46): a brick gable to ~12 m with the loggia, the white
 * weatherboarded first floor under a lower roof, the white ledge, two door groups. `x` shifts the template (m). */
const GABLE_CORNER = (x: number, len: number) => {
  const e = (k: string, s: number, w?: number) => `${k}:${(s + x).toFixed(2)}${w === undefined ? '' : `:${w}`}`;
  const els = [e('Y', 1.4, 2.2), e('q', 3.3), e('x', 3.2), `L:${Math.max(0, 1.6 + x).toFixed(2)}:${len}`, e('f', 1.2, 1.7), e('g', 2.3),
    e('P', 4.4), e('Z', 6.6, 12.5 + x), e('g', 7.6), e('g', 9.5), e('g', 11.4), e('D', 14.65), e('Z', 16.4, 21.9 + x), e('g', 17.3), e('g', 19.2), e('g', 21.1),
    e('d', 23.1), e('B', 7.8, 19.6 + x), e('f', 6.9), e('f', 12.6), e('f', 18.0), e('f', 21.3, 2.3), e('R', 10.4, 2.9), e('R', 19.6, 2.7), e('K', 14.0), e('K', 22.5)];
  return els.join(' ');
};
/** The far corner with the tall chimney (copernicus w03-316 at len 29.47, zuid w05-226 at 27.24, zuid w04-136 at 29.76): x the
 * distance from the corner end (the end at b, right in the crop). */
const CHIMNEY_CORNER = (len: number) => {
  const e = (k: string, x: number, w?: number) => `${k}:${(len - x).toFixed(2)}${w === undefined ? '' : `:${w}`}`;
  return [e('D', 16.8), e('Z', 18.45, len - 15.5), e('g', 13.55), e('L', 11.5, len - 0.9), e('G', 10.2, 2.1), e('G', 6.4, 2.0), e('G', 2.8, 1.5),
    e('f', 10.15, 2.7), e('h', 7.4), e('h', 5.35), e('h', 3.3), e('R', 13.0, 3.3), e('R', 7.1, 3.0), e('Q', 3.9, 1.8), e('T', 2.8), e('K', 9.0),
    e('f', 19.0), e('R', 21.3, 3.2), e('K', 16.0)].join(' ');
};

const LAYOUTS: Record<string, Layout[]> = {
  'staal-pythagoras-noord': [
    /** w02-46 (recording_2024-09-17_09-46-52_02808; 0-33 m and 112-132 m blurred in both years: the module carried on). Door
     * groups at 1.75 + 10.8 k (measured 56.35, 66.6, 77.3, 88.0, 98.4, 109.2 on the crop, 2.4 % short). */
    {tag: 'w02', a: [-23.08, -46.38], b: [-114.25, -142.19], els: modules(range(1.75, 12)) + ' P:130.2 f:129.35'},
    /** w03-47 (_02792, the 2022 alt): the Copernicusstraat end of the row, the gable corner seen from the Pythagorasstraat. */
    {tag: 'w03', a: [-9.2, -33.16], b: [-22.33, -47.04], els: 'L:0:19.1 P:0.9 g:3.0 g:4.85 g:6.7 Z:2.2:7.4 D:9.75 Z:8.1:17.5 g:12.45 g:14.3 g:16.2 d:18.5 ' +
      'B:3.6:14.4 f:2.5:2.2 f:7.75 f:13.1 f:16.3 R:6.4:2.9 R:15.0:2.9 K:9.5'},
    /** w04-137 (recording_2025-06-20_07-01-07_03337): the Copernicusstraat end: wide ground windows under the white ledge, two
     * first-floor windows, the white strip dormer with the rounded corner dormer. */
    {tag: 'w04', a: [-16.46, -26.31], b: [-9.2, -33.16], els: 'L:0:9.6 G:1.5:2.9 G:6.5:2.1 f:2.8:1.8 f:5.7:1.8 h:0.45:0.8 R:2.0:3.9 Q:5.3:2.4 T:8.3'},
  ],
  'staal-pythagoras-zuid': [
    /** w02-46 (recording_2025-06-20_07-01-07_03320, the 2022 alt): door groups at 6.2 + 10.8 k (measured 39.0, 49.4, 59.8,
     * 70.1, 90.7 on the crop); the Galileiplantsoen corner at a: the white weatherboarded first floor and ledge. */
    {tag: 'w02', a: [86.98, 69.13], b: [22.54, 1.53], els: 'B:0:5.0 f:3.0:3.4 L:0:4.6 G:2.4:2.6 ' + modules(range(6.2, 8), {skipFirstLeftAt: [6.2], dormerShift: {27.8: 1.0}}) /* at D+5.3 and D+5.8 its lights read through a roof in the openings gate */ +
      ' g:84.6 g:86.65 g:88.7'},
    /** w04-136 (_03287): the Galileiplantsoen front to the Linnaeusparkweg corner and its tall chimney. */
    {tag: 'w04', a: [79.75, 104.25], b: [101.27, 83.69], els: 'D:1.7 Z:0.05:3.3 f:4.8 g:5.6 g:7.5 g:9.4 Z:3.9:10.1 R:7.8:3.1 ' + CHIMNEY_CORNER(29.76)},
    /** w05-226 (_03035): the Linnaeusparkweg front (121-125) from the court corner to the Galileiplantsoen corner. */
    {tag: 'w05', a: [42.97, 101.8], b: [61.79, 121.5], els: 'Z:0:7.65 g:2.1 g:4.2 g:6.5 f:2.5 ' + CHIMNEY_CORNER(27.24)},
    /** w06-136 (_03291): the Galileiplantsoen 3-13 return, the gable corner. */
    {tag: 'w06', a: [62.95, 121.61], b: [80.42, 105.03], els: GABLE_CORNER(-0.2, 24.09)},
    /** w07-46 (_03309): the Pythagorasstraat front of the Galileiplantsoen corner (the gable corner mirrored on the crop). */
    {tag: 'w07', a: [101.07, 82.57], b: [87.67, 68.47], els: GABLE_CORNER(-4.2, 19.45)},
    /** w08-46 (_03288, 2025 only, too close to read): the court side of Galileiplantsoen 7-9, three storeys to 9.2 m: inferred. */
    {tag: 'w08', a: [58.55, 105.23], b: [49.41, 95.6], els: 'D:9.0 g:5.4 g:3.3 f:3.0 f:8.9 f:6.0:1.6'},
  ],
  'staal-copernicus': [
    /** w03-316 (recording_2025-06-20_07-01-07_03344): Copernicusstraat 4-16, the Pythagorasstraat corner to the Linnaeusparkweg
     * corner with the tall chimney. */
    {tag: 'w03', a: [-6.72, 6.8], b: [-28.04, 27.14], els: 'D:2.0 Z:0.35:3.65 Z:3.9:10.05 g:5.1 g:7.15 g:9.25 f:0.55:1.1 f:5.5 R:8.4:3.2 K:6.6 ' + CHIMNEY_CORNER(29.47)},
    /** w04-316 (_03338): the Copernicusstraat front of the Pythagorasstraat corner, the gable corner. */
    {tag: 'w04', a: [9.87, -10.35], b: [-7.4, 6.13], els: GABLE_CORNER(0, 23.87)},
    /** w05-226 (_03055): Linnaeusparkweg 87-91, the gable corner at the Copernicusstraat. */
    {tag: 'w05', a: [-28.04, 28.47], b: [-11.73, 45.6], els: GABLE_CORNER(0.4, 23.65)},
    /** w06-47 (_03331): Pythagorasstraat 102, the corner: door, a ground window, then wide windows under the ledge. */
    {tag: 'w06', a: [22.54, 1.53], b: [11.31, -10.34], els: 'd:0.6 g:2.75 Z:0:3.6 L:4.6:15.2 G:6.0:2.0 G:9.6:2.0 G:13.0:1.5 h:2.2:1.5 f:5.9:2.5 h:8.5 h:10.5 h:12.4 ' +
      'R:3.8:3.2 R:8.6:1.4 K:3.0 K:9.6'},
    /** w07-227 (_03052): the Linnaeusparkweg end of the leg (93-99). */
    {tag: 'w07', a: [-11.05, 44.94], b: [-1.98, 54.56], els: 'D:1.6 Z:0:10.6 g:4.75 g:7.15 g:8.95 P:12.1 f:5.15 f:10.55 R:7.8:3.2 K:3.4 K:10.1'},
  ],
};

/**
 * The lower roof over a weatherboarded first floor as one hand-drawn slope (noord w03-47: in the photo one even pantile slope from
 * the eaves over the boarding at ~5.5 m up to the ridge, two dormers on it). 3DBAG draws it as four pieces on two pands: a steep
 * 57-61 deg skirt to 8.5-10.9 m under a 43 deg slope, a 0.5 m step between them on the second pand (its riser open from behind),
 * step walls round the gable corner's slope and the first dormer, and party walls standing through it (sky through the slits).
 * On the front `tag` from the gable corner's slope (kept; its inner vertices on the front half move onto the plane) to s1 (the
 * next pand's end wall): the roof pieces and step walls go, the party walls under the slope go, the front walls' tops move onto
 * the plane through (eavesO, eavesY) and (ridgeO, ridgeY), one roof ring replaces the pieces (the ridge and the end wall's
 * vertices kept as they are) and a wall closes the end at s1 under the next pand's higher roof.
 */
export type HandRoof = {tag: string; s1: number; eavesO: number; eavesY: number; ridgeO: number; ridgeY: number};
const HAND_ROOFS: Record<string, HandRoof[]> = {
  'staal-pythagoras-noord': [{tag: 'w03', s1: 21.6, eavesO: -0.3, eavesY: 5.5, ridgeO: -6.0, ridgeY: 12.29}],
};
export function handRoof<S extends {type: string; rings: number[][][]}>(surfs: S[], L: {a: P2; b: P2}, H: HandRoof): S[] {
  const len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]), u: P2 = [(L.b[0] - L.a[0]) / len, (L.b[1] - L.a[1]) / len], n: P2 = [-u[1], u[0]];
  const sOf = (p: number[]) => (p[0] - L.a[0]) * u[0] + (p[2] - L.a[1]) * u[1], oOf = (p: number[]) => (p[0] - L.a[0]) * n[0] + (p[2] - L.a[1]) * n[1];
  const k = (H.ridgeY - H.eavesY) / (H.eavesO - H.ridgeO), plane = (o: number) => H.ridgeY - k * (o - H.ridgeO);
  const at = (s: number, o: number, y: number) => [L.a[0] + u[0] * s + n[0] * o, y, L.a[1] + u[1] * s + n[1] * o];
  const inBox = (p: number[]) => sOf(p) > -0.15 && sOf(p) < H.s1 + 0.1 && oOf(p) > H.ridgeO - 0.2 && oOf(p) < 0.15;
  const onFront = (p: number[]) => sOf(p) < 0.1 && oOf(p) > -0.5;
  // the vertices that move onto the plane: off the gable end (s > 3) and on the front half of the slope
  const moves = (p: number[]) => sOf(p) > 3 && oOf(p) > (H.eavesO + H.ridgeO) / 2;
  const gable = surfs.find(sf => sf.type === 'RoofSurface' && sf.rings[0].every(inBox) && sf.rings[0].some(onFront));
  if (!gable) throw new Error(`handRoof ${H.tag}: no gable-corner roof at s 0`);
  const dedupe = (ring: number[][]) => ring.filter((p, i) => i === 0 || Math.hypot(p[0] - ring[i - 1][0], p[1] - ring[i - 1][1], p[2] - ring[i - 1][2]) > 1e-3);
  const out: S[] = [];
  let party = 0, gone = 0;
  for (const sf of surfs) {
    const r = sf.rings[0];
    if (sf === gable) { out.push({...sf, rings: [r.map(p => (moves(p) ? [p[0], plane(oOf(p)), p[2]] : p))]}); continue; }
    if (!r.every(inBox)) { out.push(sf); continue; }
    if (sf.type === 'RoofSurface') { gone++; continue; }
    if (sf.type !== 'WallSurface') { out.push(sf); continue; }
    const ss = r.map(sOf), os = r.map(oOf), ys = r.map(p => p[1]);
    // the step walls on the old pieces, and the party walls under the slope (one s, from the ground)
    if (Math.min(...ys) > 3 && Math.min(...ss) > 3) { gone++; continue; }
    if (Math.max(...ss) - Math.min(...ss) < 0.05 && Math.min(...ss) > 3 && Math.max(...ss) < H.s1 - 0.5 && Math.min(...os) < -1.5) { party++; continue; }
    // the front walls (and the gable front's foot of its slope): their tops onto the plane
    if (Math.max(...ss) > 3 && Math.min(...os) > -1.5) { out.push({...sf, rings: [dedupe(r.map(p => (p[1] > 2 && moves(p) ? [p[0], plane(oOf(p)), p[2]] : p)))]}); continue; }
    out.push(sf);
  }
  if (gone < 3 || !party) throw new Error(`handRoof ${H.tag}: expected the old pieces (${gone}) and the party walls (${party})`);
  // the roof ring: the front walls' feet left to right on the plane, the ridge right to left, the gable slope's inner edge back to front
  const front: number[][] = [];
  const feet = out.filter(sf => sf.type === 'WallSurface' && sf.rings[0].every(p => oOf(p) > -1.5 && oOf(p) < 0.15 && sOf(p) < H.s1 + 0.1))
    .flatMap(sf => sf.rings[0].filter(p => p[1] < 0.05 && sOf(p) > 3));
  for (const p of feet.sort((p, q) => sOf(p) - sOf(q))) if (!front.some(q => Math.hypot(q[0] - p[0], q[2] - p[2]) < 0.05)) front.push(p);
  // at a step in the front (two feet at one s) the foot on the line coming in goes first
  for (let i = 1; i + 1 < front.length; i++) {
    const [p, q] = [front[i], front[i + 1]];
    if (Math.abs(sOf(q) - sOf(p)) < 0.1 && Math.abs(oOf(q) - oOf(front[i - 1])) < Math.abs(oOf(p) - oOf(front[i - 1]))) [front[i], front[i + 1]] = [q, p];
  }
  const ridge: number[][] = [];
  for (const p of surfs.flatMap(sf => (sf.type === 'RoofSurface' && sf.rings[0].every(inBox) ? sf.rings[0] : [])).filter(p => sOf(p) > -0.15 && sOf(p) < H.s1 + 0.15 && Math.abs(oOf(p) - H.ridgeO) < 0.2 && Math.abs(p[1] - H.ridgeY) < 0.1)
    .sort((p, q) => sOf(q) - sOf(p))) if (!ridge.some(q => Math.hypot(q[0] - p[0], q[2] - p[2]) < 0.05)) ridge.push(p);
  const inner = gable.rings[0].filter(p => !onFront(p) && oOf(p) > H.ridgeO + 0.3 && !front.some(q => Math.hypot(q[0] - p[0], q[2] - p[2]) < 0.05))
    .sort((p, q) => oOf(p) - oOf(q)).map(p => (moves(p) ? [p[0], plane(oOf(p)), p[2]] : p));
  if (front.length < 2 || ridge.length < 2) throw new Error(`handRoof ${H.tag}: front ${front.length}, ridge ${ridge.length}`);
  let ring = [...front.map(p => [p[0], plane(oOf(p)), p[2]]), ...ridge, ...inner];
  // up-facing (Newell normal y > 0)
  let ny = 0;
  for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; ny += (p[2] - q[2]) * (p[0] + q[0]); }
  if (ny < 0) ring = ring.reverse();
  // the end at s1, under the next pand's roof: the plane at the front's last foot up to that pand's wall top there, to the ridge
  const e = front[front.length - 1], eo = oOf(e);
  const nextTop = surfs.flatMap(sf => (sf.type === 'WallSurface' && !sf.rings[0].every(inBox) ? sf.rings[0] : []))
    .filter(p => Math.abs(sOf(p) - H.s1) < 0.1 && Math.abs(oOf(p) - eo) < 0.1 && p[1] > plane(eo) + 0.2);
  // wound as 3DBAG's end wall there (facing back along the front, toward s 0)
  const end = nextTop.length ? [{type: 'WallSurface', rings: [[ridge[0], at(H.s1, eo, plane(eo)), at(H.s1, eo, Math.min(...nextTop.map(p => p[1])))]]} as unknown as S] : [];
  return [...out, {type: 'RoofSurface', rings: [ring]} as unknown as S, ...end];
}

/**
 * Fronts whose 3DBAG wall stops ~1 m under the eaves the photo shows (the gable corners' far wing: copernicus w04-316 3.7-4.7 m,
 * w05-226 4.6-5.6 m, zuid w06-136 3.9 m, against a 5.4 m eaves over the white weatherboarded band in the crops): the wall corners
 * on the front between s0 and s1 and the roof corners up to 3 m behind it are lifted to `y`.
 */
const RAISE: Record<string, {tag: string; s0: number; s1: number; y: number}[]> = {
  'staal-copernicus': [{tag: 'w04', s0: 15.0, s1: 24.3, y: 5.5}, {tag: 'w05', s0: 15.0, s1: 23.8, y: 5.6}],
  'staal-pythagoras-zuid': [{tag: 'w06', s0: 15.0, s1: 24.2, y: 5.5}],
};
function raise<S extends {type: string; rings: number[][][]}>(surfs: S[], id: string): S[] {
  const rs = (RAISE[id] ?? []).map(r => {
    const L = LAYOUTS[id].find(l => l.tag === r.tag)!, len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]);
    const u = [(L.b[0] - L.a[0]) / len, (L.b[1] - L.a[1]) / len], n = [-u[1], u[0]];
    return {...r, a: L.a, u, n};
  });
  if (!rs.length) return surfs;
  // a lifted wall's top corners now stand level: the ones between two others on that level go (a wall ring with corners
  // between its ends is not a rectangle, and the hand-block kit leaves it as shell, without its openings)
  const level = (ring: number[][]) => ring.filter((p, k) => {
    const a = ring[(k + ring.length - 1) % ring.length], c = ring[(k + 1) % ring.length];
    return !(p[1] > 1 && Math.abs(a[1] - p[1]) < 1e-3 && Math.abs(c[1] - p[1]) < 1e-3);
  });
  return surfs.map(sf => ({...sf, rings: sf.rings.map(ring0 => { const ring = ring0.map(p => {
    for (const r of rs) {
      const t = (p[0] - r.a[0]) * r.u[0] + (p[2] - r.a[1]) * r.u[1], o = (p[0] - r.a[0]) * r.n[0] + (p[2] - r.a[1]) * r.n[1];
      if (t < r.s0 - 0.05 || t > r.s1 + 0.05 || p[1] >= r.y) continue;
      if (sf.type === 'WallSurface' ? Math.abs(o) < 1.3 && p[1] > 1 : sf.type === 'RoofSurface' && o > -3 && o < 0.6) return [p[0], r.y, p[2]];
    }
    return p;
  }); return sf.type === 'WallSurface' ? level(ring) : ring; })}));
}

/**
 * --merge-coplanar gives one wall to a whole row (132 m on the noord Pythagorasstraat), and the kit redraws it as one quad under
 * the 3DBAG roof's per-pand eaves vertices: its top edge and the roof's edges then chain into one open boundary loop twice the
 * row long (audit:glb holes, 147 m against 30 m). A level-topped wall over 20 m long is cut at the roof corners standing on its
 * top edge (the pand seams), at those at least 4 m apart and clear (8 cm) of every opening laid out on the fronts (`clear`).
 * The roof surfaces are copied first: their eaves corners are levelled in place.
 */
function splitLongWalls<S extends {type: string; rings: number[][][]}>(surfs0: S[], pands: number[], clear: (x: number, z: number) => boolean): {surfaces: S[]; pands: number[]} {
  const surfs = surfs0.map(sf => ({...sf, rings: sf.rings.map(r => r.map(p => [...p]))}));
  const roofPts = surfs.filter(s => s.type === 'RoofSurface').flatMap(s => s.rings.flat());
  const out: S[] = [], po: number[] = [];
  surfs.forEach((sf, i) => {
    const keep = () => { out.push(sf); po.push(pands[i]); };
    const r = sf.rings[0];
    if (sf.type !== 'WallSurface' || sf.rings.length !== 1) return keep();
    // the foot's two far ends, the run between them, and every other corner either on the foot or on an end edge
    const foot = r.filter(p => p[1] < 0.05);
    if (foot.length < 2) return keep();
    let a = foot[0], b = foot[1], best = -1;
    for (const p of foot) for (const q of foot) { const d = Math.hypot(q[0] - p[0], q[2] - p[2]); if (d > best) { best = d; a = p; b = q; } }
    const L = best;
    if (L < 20) return keep();
    const u = [(b[0] - a[0]) / L, (b[2] - a[2]) / L], t = (p: number[]) => (p[0] - a[0]) * u[0] + (p[2] - a[2]) * u[1];
    if (r.some(p => p[1] >= 0.05 && t(p) > 0.05 && t(p) < L - 0.05)) return keep();
    const yA = Math.max(...r.filter(p => t(p) < 0.05).map(p => p[1])), yB = Math.max(...r.filter(p => t(p) > L - 0.05).map(p => p[1]));
    if (Math.abs(yA - yB) > 0.15 || yA < 2) return keep();
    // the top runs up to 7 cm over a row (7.90-7.97 m): the kit redraws a wall as a rectangle to one height, which leaves the
    // roof's eaves edge over it (an open seam); the top and the eaves corners on it are levelled to the mean
    const y = (yA + yB) / 2;
    for (const p of roofPts) if (Math.abs(p[1] - y) < 0.12 && Math.abs((p[0] - a[0]) * -u[1] + (p[2] - a[2]) * u[0]) < 0.06) p[1] = y;
    const ts = [...roofPts.filter(p => Math.abs(p[1] - y) < 0.01 && Math.abs((p[0] - a[0]) * -u[1] + (p[2] - a[2]) * u[0]) < 0.06), ...foot].map(t)
      .filter(v => v > 2 && v < L - 2).sort((p, q) => p - q);
    const cuts: number[] = [];
    for (const v of ts) if ((!cuts.length || v - cuts[cuts.length - 1] >= 4) && L - v >= 2 && clear(a[0] + u[0] * v, a[2] + u[1] * v)) cuts.push(v);
    const at = (v: number, yy: number) => [a[0] + u[0] * v, yy, a[2] + u[1] * v];
    // keep the winding: the ring's normal (Newell) against the quad a -> b -> up
    let nx = 0, nz = 0;
    for (let k = 0; k < r.length; k++) { const p = r[k], q = r[(k + 1) % r.length]; nx += (p[1] - q[1]) * (p[2] + q[2]); nz += (p[0] - q[0]) * (p[1] + q[1]); }
    const forward = nx * -u[1] + nz * u[0] < 0;
    const edges = [0, ...cuts, L];
    for (let k = 0; k + 1 < edges.length; k++) {
      const [p0, p1] = [edges[k], edges[k + 1]];
      const q = [at(p0, 0), at(p1, 0), at(p1, y), at(p0, y)];
      out.push({...sf, rings: [forward ? q : q.reverse()]}); po.push(pands[i]);
    }
  });
  return {surfaces: out, pands: po};
}

/**
 * 3DBAG gives neighbouring pands' ridges ends up to 0.3 m apart where the roofs turn a corner (copernicus at the Pythagorasstraat
 * corner: 2.43/12.45/4.73 against 2.60/12.35/4.91), which leaves a slot open to the sky between the two roofs (audit:glb holes,
 * 33 m). Ridge corners (over 11 m) within 0.35 m in plan and 0.15 m in height are welded to their mean, in place.
 */
export function weldRidges(surfs: {type: string; rings: number[][][]}[]): void {
  const pts = surfs.filter(s => s.type === 'RoofSurface' || s.type === 'WallSurface').flatMap(s => s.rings.flat()).filter(p => p[1] > 11);
  const seen = new Set<number[]>();
  for (const p of pts) {
    if (seen.has(p)) continue;
    const near = pts.filter(q => !seen.has(q) && Math.hypot(q[0] - p[0], q[2] - p[2]) < 0.35 && Math.abs(q[1] - p[1]) < 0.15);
    if (near.length < 2) continue;
    const m = [0, 1, 2].map(k => near.reduce((a, q) => a + q[k], 0) / near.length);
    for (const q of near) { q[0] = m[0]; q[1] = m[1]; q[2] = m[2]; seen.add(q); }
  }
}

/**
 * Where a hipped corner meets a pand's roof, 3DBAG can stand a party wall's corner at the other pand's ridge height with no roof
 * over it (copernicus, Pythagorasstraat corner: 12.45 m where the hip runs at about 8.5 m), a brick spike over the tiles. A wall
 * corner over 9 m that stands more than 0.25 m over every roof within 0.3 m of it in plan is lowered to the highest of them.
 */
export function clampWallSpikes(surfs: {type: string; rings: number[][][]}[]): number {
  let n = 0;
  for (const sf of surfs) {
    if (sf.type !== 'WallSurface') continue;
    for (const p of sf.rings[0]) {
      if (p[1] <= 9) continue;
      const hs = [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3], [0.21, 0.21], [-0.21, 0.21], [0.21, -0.21], [-0.21, -0.21]]
        .map(([dx, dz]) => roofHeightAt(surfs as never, p[0] + dx, p[2] + dz)).filter((h): h is number => h !== null);
      if (!hs.length) continue;
      const h = Math.max(...hs);
      if (p[1] > h + 0.25) { p[1] = h; n++; }
    }
  }
  return n;
}

type El = {k: string; s: number; w?: number};
type Made = {F: Front; L: Layout; len: number; u: P2; els: El[]; wins: Win[]};

function parse(L: Layout): El[] {
  return L.els.split(/\s+/).filter(Boolean).map(e => { const [k, v, w] = e.split(':'); return {k, s: Number(v), w: w === undefined ? undefined : Number(w)}; });
}

function makeFront(L: Layout): Made {
  const len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]), u: P2 = [(L.b[0] - L.a[0]) / len, (L.b[1] - L.a[1]) / len];
  const n: P2 = [-u[1], u[0]];
  const els = parse(L);
  const inBoard = (s: number) => els.some(e => e.k === 'B' && s >= e.s && s <= e.w!);
  const wins: {s: number; win: Win}[] = [];
  const add = (w: Win) => { if (w.s - w.w / 2 > -0.05 && w.s + w.w / 2 < len + 0.05) wins.push({s: w.s, win: w}); };
  for (const {k, s, w} of els) {
    if (k === 'D') for (const d of [-1, 0, 1]) add(door(s + d));
    else if (k === 'P') for (const d of [-0.55, 0.55]) add(door(s + d));
    else if (k === 'd') add(door(s));
    else if (k === 'g') add(win(s, w ?? 1.15, GROUND, 2));
    else if (k === 'G') add(win(s, w ?? 2.0, WIDE, 3));
    else if (k === 'f') add(win(s, w ?? 1.95, inBoard(s) ? BOARDED : FIRST, (w ?? 1.95) > 1.5 ? 3 : 2));
    else if (k === 'h') add(win(s, w ?? 1.3, inBoard(s) ? BOARDED : FIRST, (w ?? 1.3) > 1.0 ? 2 : 1));
    else if (k === 'Y') add({s, w: w ?? 2.2, y: [7.6, 8.7], o: {depth: 0.9, edge: 0.08, frame: C.sash, back: C.brick, reveal: C.board}});
    else if (k === 'q') add({s, w: w ?? 1.0, y: [8.0, 8.45], o: SASH(0.45, 2, {bars: []})});
    else if (k === 'x') add({s, w: w ?? 1.0, y: [4.9, 5.3], o: SASH(0.4, 2, {bars: []})});
  }
  const segs: Seg[] = [{s: [0, len], bands: [[99, C.brick]], wins: wins.map(o => o.win)}];
  const F: Front = {tag: L.tag, a: L.a, b: L.b, n, ownEdge: true, segs};
  return {F, L, len, u, els, wins: wins.map(o => o.win)};
}

type Piece = {s0: number; s1: number; y: number; flat: boolean; o: number};
/** The 3DBAG wall pieces on a front: their span, lowest top corner and whether the top is level (not a gable). */
function piecesOf(src: Shell, M: Made): Piece[] {
  const pcs: Piece[] = [];
  for (const sf of src.surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], foot = r.filter(p => p[1] < 0.4);
    if (foot.length < 2) continue;
    const off = foot.map(p => (p[0] - M.L.a[0]) * M.F.n[0] + (p[2] - M.L.a[1]) * M.F.n[1]);
    if (off.some(o => Math.abs(o) > 1.2)) continue;
    const ss = foot.map(p => (p[0] - M.L.a[0]) * M.u[0] + (p[2] - M.L.a[1]) * M.u[1]);
    const s0 = Math.max(0, Math.min(...ss)), s1 = Math.min(M.len, Math.max(...ss));
    if (s1 - s0 < 0.3) continue;
    const tops = r.filter(p => p[1] > 2).map(p => p[1]);
    if (!tops.length) continue;
    pcs.push({s0, s1, y: Math.min(...tops), flat: Math.max(...tops) - Math.min(...tops) < 0.35, o: off.reduce((a, v) => a + v, 0) / off.length});
  }
  return pcs;
}

/**
 * The white boarding: the ground band (Z, 0.9-2.55 m; from the ground between the doors of a group) and the weatherboarded first
 * floor (B, 3.6-5.5 m), as boards 3 cm proud of each wall piece in the gaps between the openings (bands of the wall itself would
 * cut the front into segments, and an opening across a segment edge is dropped).
 */
/** the boarding stands 9 cm proud of the brick: nearer, its face z-fights the wall behind at distance (audit:glb zfight-near) */
const BOARD_PROUD = 0.09;
function boards(b: BuildingTools, FF: FR, M: Made, pcs: Piece[]) {
  const at = (FF.f.origin[0] - M.L.a[0]) * FF.f.n[0] + (FF.f.origin[1] - M.L.a[1]) * FF.f.n[1];
  const run = (s0: number, s1: number, y0: number, y1: number) => {
    const wins = M.wins.filter(w => w.y[0] < y1 && w.y[1] > y0).sort((p, q) => p.s - q.s);
    for (const p of pcs) {
      const top = Math.min(y1, p.y - 0.03);
      if (top < y0 + 0.5) continue;
      let c = Math.max(s0, p.s0 + 0.02);
      const end = Math.min(s1, p.s1 - 0.02), o = p.o - at;
      const put = (a: number, z: number, ya: number, yz: number) => { if (z - a > 0.05 && yz - ya > 0.05) slab(b, FF.f, (a + z) / 2, ya, z - a, yz - ya, BOARD_PROUD, C.board, o); };
      for (const w of wins) {
        const h0 = w.s - w.w / 2, h1 = w.s + w.w / 2;
        if (h1 <= c || h0 >= end) continue;
        put(c, Math.min(h0, end), y0, top);
        // over and under the opening, within the band
        const a = Math.max(h0, c), z = Math.min(h1, end);
        put(a, z, y0, Math.min(w.y[0], top));
        put(a, z, Math.max(w.y[1], y0), top);
        c = Math.max(c, h1);
      }
      put(c, end, y0, top);
    }
  };
  for (const e of M.els) {
    if (e.k === 'Z') run(e.s, e.w!, ZONE[0], ZONE[1]);
    else if (e.k === 'B') run(e.s, e.w!, BOARD[0], BOARD[1]);
    else if (e.k === 'D' || e.k === 'P') { const h = e.k === 'D' ? 1.45 : 0.95; if (M.els.some(z => z.k === 'Z' && e.s > z.s && e.s < z.w!)) run(e.s - h, e.s + h, DOOR[0], ZONE[0]); }
  }
}

/** The kicked pantile eaves: from each level wall top a tile skirt 0.75 m out and 0.7 m down (the photos' eaves stand 0.7-1.0 m
 * under 3DBAG's wall top, where its roof plane meets the outline), a dark gutter on its edge; and the
 * darker course at 6.0 m on the full-height walls. */
function eaves(b: BuildingTools, FF: FR, M: Made, pcs: Piece[]) {
  const at = (FF.f.origin[0] - M.L.a[0]) * FF.f.n[0] + (FF.f.origin[1] - M.L.a[1]) * FF.f.n[1];
  for (const p of pcs) {
    // only where 3DBAG's roof plane meets the outline high (8.0 m): over the lower wings its roof already kicks down to the eaves
    if (!p.flat || p.y < 7.6) continue;
    const o = p.o - at, y = p.y, t0 = p.s0 - 0.05, t1 = p.s1 + 0.05;
    for (let c = t0; c < t1 - 0.01; c += 12) {
      const c1 = Math.min(t1, c + 12);
      addPolys(b, FF.f, [{pts: [[c, y - 0.7, o + 0.75], [c1, y - 0.7, o + 0.75], [c1, y + 0.02, o - 0.02], [c, y + 0.02, o - 0.02]]}], C.tile);
      slab(b, FF.f, (c + c1) / 2, y - 0.82, c1 - c, 0.14, 0.14, C.flat, o + 0.65);
      if (y > 7.2) slab(b, FF.f, (c + c1) / 2, 5.95, c1 - c, 0.12, 0.1, C.course, o);
    }
  }
}

/** Where the roof is highest behind s (the ridge), as an offset along the front's normal and its height. */
function ridgeAt(src: Shell, FF: FR, s: number): {o: number; y: number} | null {
  let best: {o: number; y: number} | null = null;
  for (let o = -0.3; o > -12; o -= 0.25) {
    const y = roofHeightAt(src.surfaces as never, FF.f.origin[0] + FF.f.tangent[0] * s + FF.f.n[0] * o, FF.f.origin[1] + FF.f.tangent[1] * s + FF.f.n[1] * o);
    if (y !== null && (!best || y > best.y + 0.01)) best = {o, y};
  }
  return best;
}

function chimney(b: BuildingTools, src: Shell, FF: FR, s: number) {
  const r = ridgeAt(src, FF, s);
  if (!r || r.y < 8.5) return;
  slab(b, FF.f, s, r.y - 0.6, 0.95, 1.75, 0.6, C.brick, r.o - 0.3);
  slab(b, FF.f, s, r.y + 1.15, 1.1, 0.12, 0.72, C.course, r.o - 0.36);
  for (const d of [-0.22, 0.22]) slab(b, FF.f, s + d, r.y + 1.27, 0.18, 0.3, 0.18, C.tile, r.o - 0.09);
}

/** The tall corner stack: a brick shaft 2.4 x 1.5 m from the roof to 14 m, a darker cap; 4 m behind the wall, clear of the corner
 * dormer in front of it. */
function tallChimney(b: BuildingTools, FF: FR, s: number) {
  slab(b, FF.f, s, 6.5, 2.4, 7.5, 1.5, C.brick, -4.0);
  slab(b, FF.f, s, 13.85, 2.6, 0.2, 1.7, C.course, -4.1);
}

/** A white dormer on the street slope: four (or w/0.8) lights in white frames, zinc cheeks, a white cap. Its front stands 0.5 m
 * behind the wall piece under it (`wallO`, off the front's frame): a front within a few cm of the wall's plane reads as part of
 * that wall in the openings gate, its lights over the wall top. */
function dormer(b: BuildingTools, src: Shell, FF: FR, s: number, w: number, corner: boolean, wallO: number) {
  if (w < 0.8) return;
  const roofAt = (t: number, o: number) => roofHeightAt(src.surfaces as never, FF.f.origin[0] + FF.f.tangent[0] * t + FF.f.n[0] * o, FF.f.origin[1] + FF.f.tangent[1] * t + FF.f.n[1] * o);
  const out = wallO - 0.5, depth = 2.2, t0 = s - w / 2, t1 = s + w / 2;
  const yF = roofAt(s, out), yB = roofAt(s, out - depth);
  if (yF === null || yB === null || yB < yF + 0.8) return;
  // the whole dormer on one even slope (not over a hip, a gable or a step in the roof), its back buried in the roof
  let yMax = yF;
  for (let k = 0; k <= 6; k++) {
    const t = t0 - 0.1 + (w + 0.2) * k / 6, f = roofAt(t, out), m = roofAt(t, out - depth / 2), bk = roofAt(t, out - depth);
    if (f === null || m === null || bk === null || Math.abs(f - yF) > 0.12 || m < f + 0.4 || bk < f + 1.55) return;
    yMax = Math.max(yMax, f);
  }
  const y0 = yMax - 0.05, y1 = y0 + 1.4;
  const cols = Math.max(2, Math.round(w / 0.8));
  const lights: Win[] = [{s, w: w - 0.25, y: [y0 + 0.12, y1 - 0.12], o: {depth: 0.1, edge: 0.07, frame: C.sash, cols, bars: [(y1 - y0 - 0.24) * 0.72]}}];
  stripDormer(b, {f: FF.f, len: FF.len}, {t0, t1, y0, y1, out, depth, wall: C.board, cap: C.board, cheek: corner ? C.board : C.zinc, lights});
}

/** White ledge over the ground floor (y 2.62-2.74, 0.3 out). */
function ledge(b: BuildingTools, FF: FR, s0: number, s1: number) {
  for (let c = s0; c < s1 - 0.01; c += 12) { const c1 = Math.min(s1, c + 12); slab(b, FF.f, (c + c1) / 2, 2.62, c1 - c, 0.12, 0.3, C.board); }
}

function build(b: BuildingTools, id: string, src0: Src) {
  let raw0 = src0;
  for (const H of HAND_ROOFS[id] ?? []) {
    if (raw0.surfacePand) throw new Error(`${id}: handRoof drops surfaces; it needs a source without surfacePand`);
    raw0 = {...raw0, surfaces: handRoof(raw0.surfaces as {type: string; rings: number[][][]}[], LAYOUTS[id].find(l => l.tag === H.tag)!, H) as never};
  }
  // --merge-coplanar writes no surfacePand: each surface takes the member whose outline is nearest its centre
  const rings = (raw0 as unknown as {nativeRings: number[][][]}).nativeRings;
  const near = (r: number[][]) => { const x = r.reduce((t, p) => t + p[0], 0) / r.length, z = r.reduce((t, p) => t + p[2], 0) / r.length;
    let bi = 0, bd = Infinity; rings.forEach((g, i) => { const d = Math.min(...g.map(p => Math.hypot(p[0] - x, p[1] - z))); if (d < bd) { bd = d; bi = i; } }); return bi; };
  const pand0 = raw0.surfacePand ?? raw0.surfaces.map(sf => near(sf.rings[0]));
  const dd = dropDoubledWalls(raw0.surfaces as {type: string; rings: number[][][]}[], pand0);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const raised = raise(weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never, id) as {type: string; rings: number[][][]}[];
  // the openings laid out on the fronts, in plan, for the wall cuts to stay clear of
  const spans = LAYOUTS[id].flatMap(L => { const M = makeFront(L); return M.wins.map(w => ({M, t0: w.s - w.w / 2 - 0.08, t1: w.s + w.w / 2 + 0.08})); });
  const clear = (x: number, z: number) => !spans.some(({M, t0, t1}) => {
    const t = (x - M.L.a[0]) * M.u[0] + (z - M.L.a[1]) * M.u[1], o = (x - M.L.a[0]) * M.F.n[0] + (z - M.L.a[1]) * M.F.n[1];
    return Math.abs(o) < 1.3 && t > t0 && t < t1;
  });
  weldRidges(raised);
  clampWallSpikes(raised);
  const cut = splitLongWalls(raised, pandOf.length === raised.length ? pandOf : raised.map(() => 0), clear);
  const src: Shell = {...raw0, surfacePand: cut.pands, surfaces: cut.surfaces as never};
  // the kit gives a wall to the first front on its line that it overlaps by 0.3 m: collinear fronts meet end to end at the
  // corners (copernicus w04-316 / w03-316), so the shorter fronts go first and keep the walls at their ends
  const flen = (L: Layout) => Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]);
  const made = [...LAYOUTS[id]].sort((p, q) => flen(p) - flen(q)).map(makeFront);
  // the garden sides: three rows (ground, first floor, the rear attic storey under the 9 m eaves)
  const court = () => ({bands: [[99, C.brick]] as [number, Col][], rows: [GROUND, FIRST, [6.6, 7.9] as [number, number]].map(y => ({y, pitch: 2.7, w: 1.3, o: SASH(y[1] - y[0], 2)}))});
  for (const M of made) {
    const pcs = piecesOf(src, M);
    M.F.extra = (bb, FF) => {
      eaves(bb, FF, M, pcs);
      boards(bb, FF, M, pcs);
      for (const e of M.els) {
        if (e.k === 'L') ledge(bb, FF, Math.max(0, e.s), Math.min(M.len, e.w!));
        else if (e.k === 'R' || e.k === 'Q') {
          const at = (FF.f.origin[0] - M.L.a[0]) * FF.f.n[0] + (FF.f.origin[1] - M.L.a[1]) * FF.f.n[1];
          const p = pcs.find(q => e.s >= q.s0 && e.s <= q.s1);
          dormer(bb, src, FF, e.s, e.w ?? 3.0, e.k === 'Q', (p?.o ?? at) - at);
        }
        else if (e.k === 'K') {
          // a chimney clear of the dormers on the slope in front of it (a pot by a dormer's light reads as a roof through it)
          const spans = M.els.filter(d => (d.k === 'R' || d.k === 'Q') && (d.w ?? 3) > 0.8).map(d => [d.s - (d.w ?? 3) / 2 - 0.7, d.s + (d.w ?? 3) / 2 + 0.7]);
          const hit = spans.find(([a, c]) => e.s > a && e.s < c);
          chimney(bb, src, FF, hit ? (e.s - hit[0] < hit[1] - e.s ? hit[0] : hit[1]) : e.s);
        }
        else if (e.k === 'T') tallChimney(bb, FF, e.s);
      }
    };
  }
  buildHandBlock(b, {
    src, fronts: made.map(m => m.F), wall: C.brick, roof: C.tile, ledge: C.brick, setbackAbove: 99, setbackColour: C.brick,
    gridDefaults: {depth: 0.2, edge: 0.08, frame: C.sash},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flat),
    shellWallFor: s => { const y = Math.min(...s.rings[0].map(p => p[1])); return y > 6.0 ? C.brick : undefined; },
    zoned: w => (w.yt - w.yb > 8.5 && w.len > 2.4 && w.yb < 1 ? court() : null),
    runGrid: {endClear: 0.5},
    plain: w => w.yt - w.yb < 2.6 || w.len < 1.8,
  });
  flushFaces(b);
}

export const STAAL_LINNAEUS_IDS = ['staal-pythagoras-noord', 'staal-pythagoras-zuid', 'staal-copernicus'] as const;
const SOURCES: Record<string, Src> = {'staal-pythagoras-noord': noordSrc as unknown as Src, 'staal-pythagoras-zuid': zuidSrc as unknown as Src, 'staal-copernicus': copSrc as unknown as Src};
export const buildStaalLinnaeus = (id: string) => (_w: number, _d: number, b: BuildingTools) => build(b, id, SOURCES[id]);
