import type {BuildingTools} from './cultural-builders';
import {poly, roofHeightAt, slab, type Frame} from './nearbar-kit';
import {flushFaces, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, mergeGableHalves, retailBay, roofSlope, stripDormer, type Front, type P2, type Win} from './hand-block-kit';
import {type Shell} from './harmoniehof-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {cantedBayOn} from './canted-bay-kit';
import {mansardRoof, roofPlan} from './mansard-roof';
import nachtegaal from './berlage-nachtegaalstraat-footprints.json';
import spreeuwen from './berlage-spreeuwenpark-footprints.json';

/**
 * H.P. Berlage and J.C. van Epen's 1915 housing for the Algemeene Woningbouwvereniging round a court of garden sheds between
 * the Spreeuwenpark, Sperwerlaan, Nachtegaalstraat and Leeuwerikstraat (Vogelbuurt, Amsterdam-Noord; ordekaart object 14222,
 * orde 1, 32 BAG panden in artifacts/blocks/candidates.json; gemeentelijk monument 200719). The 16 addressed panden form one
 * ring with a gap (the passage into the court between Sperwerlaan 12 and Spreeuwenpark 85); the 16 court sheds (no address)
 * stay with the building tiles. Two models on one frame (block-complex-prepare --complex --surface-pand --party=shell
 * --foot-to-ground):
 *  - berlage-nachtegaalstraat (7 panden): Sperwerlaan 2-12, Nachtegaalstraat 116-154 and the one-storey Nachtegaalstraat 124;
 *  - berlage-spreeuwenpark (9 panden): Spreeuwenpark 85-113, Leeuwerikstraat 1-11 and Nachtegaalstraat 156-162.
 *
 * Read off the rectified Gemeente Amsterdam panoramas (CC BY 4.0, 2025-09-04 and 2024-10-22) of the two briefs, 50 px per
 * metre, the crop's bottom row at the street; positions in `LAYOUTS` in metres from each crop's left end. The register
 * (api.data.amsterdam.nl monumenten 200719) describes the fronts: brown brick in cross bond, coupled windows and entrances,
 * brick entrance bays with segmental (getoogde) heads, white three-sided oriels reaching the roof foot along the kinked
 * Nachtegaalstraat, corner houses with street gables at the Sperwerlaan and Leeuwerikstraat, red pantile roofs with dormers.
 *  - two storeys of brown brick under red pantile slopes and a flat deck; white dormers with white cheeks;
 *  - windows set in: cream outer frames, red-brown sashes with a transom; dark green doors in cream frames, single, in plain
 *    pairs, or in pairs under a corbelled segmental brick hood;
 *  - Sperwerlaan and Leeuwerikstraat: a brick street gable at each end, the entrance bays standing proud (3DBAG draws them)
 *    with a toothed course under the white boxed eaves on exposed rafter feet;
 *  - Spreeuwenpark and Nachtegaalstraat: white canted oriels through the first floor to the eaves, on stepped brick corbels;
 *    pairs of small square lights over the entrances.
 * Heights are read in crop metres and scaled per front by `k`, the 3DBAG eaves over the crop's eaves: the Spreeuwenpark
 * crops put the eaves 0.8-1.0 m higher than 3DBAG does (k 0.88), the Sperwerlaan and Leeuwerikstraat crops agree (k 1).
 * The court walls (no panorama sees them) take a plain three-storey grid; the 3DBAG court walls rise to 8.1-9.4 m.
 * Not modelled: the small panes of the top lights, downpipes, house numbers, the shop lettering, the iron street lamps.
 */
const C = {brick: 'brick', dark: 'greyBrick', cream: 'ochre', sash: 'red', white: 'stone', door: 'green', tile: 'copper',
  flat: 'slate', glass: 'glass'} as const satisfies Record<string, Col>;

type Src = Shell & {bagId: string; extraBagIds: string[]};

/** Crop heights (m over the crop's street line; scaled by the front's k). */
const GROUND: [number, number] = [1.2, 2.9], FIRST: [number, number] = [4.2, 6.0], DOOR: [number, number] = [0.1, 2.85];
const SQ: [number, number] = [5.2, 5.9], SHOP: [number, number] = [0.5, 2.7];
/** gable window over the eaves (crop metres, not scaled: the gables stand on the eaves line) */
const GABLE: [number, number] = [7.3, 8.5];

type Layout = {tag: string; a: P2; b: P2; k: number; eaves: 'rafter' | 'plain'; els: string};
/**
 * Elements `code:s[:w]`, s in metres from a: W / Ww window on both storeys (Ww two lights, 1.3 m); g / gw ground only;
 * u / uw first floor only; D single door with top light; P door pair under a segmental brick hood; p plain door pair;
 * S:s:w shop window; Sa:s:w shop window under a hood; Pc:s the corner porch (a door pair deep under a wide hood);
 * q a pair of small square lights over an entrance; T a light in the street gable; O / Os the white canted oriel (2.8 / 2.1 m);
 * d / d3 a dormer of two / three lights; C a chimney stack; H:s:w a hood over a ground window pair; B:s0:s1 an entrance bay's
 * toothed course under the eaves.
 */
const LAYOUTS: Record<string, Layout[]> = {
  'berlage-nachtegaalstraat': [
    /** w02-278 (recording_2025-09-04_06-44-53_02210, the 2024 alt _00752): Sperwerlaan 2-12, north to south. */
    {tag: 'n02', a: [-29.01, -41.09], b: [-33.45, -8.18], k: 1, eaves: 'rafter', els:
      'SB:1.25:1.9 g:3.4 H:2.95:1.8 D:4.25 u:3.05 T:1.9 W:6.25 D:7.8 W:9.3 P:11.65 u:11.4 W:13.75 W:14.95 W:17.65 W:18.85 P:20.9 u:21.0 ' +
      'W:23.2 D:24.8 W:26.25 P:28.9 u:29.2 W:30.8 W:32.0 T:30.8 B:10.5:13.2 B:19.6:22.3 B:27.4:29.6 ' +
      'd:6.7 d:9.6 d:12.25 d:14.65 d:18.3 d:21.0 d:23.2 d:25.6'},
    /** w01-41 (recording_2024-10-22_09-10-27_00991, 5 m out at 52 deg: oriel ends corrected to the wall plane from a camera
     * at about 17 m): Nachtegaalstraat 154 to 126, south-east to north-west. */
    {tag: 'n01', a: [29.22, -2.65], b: [-2.67, -30.23], k: 0.95, eaves: 'plain', els:
      'D:0.4 p:2.75 g:4.7 D:8.1 g:9.6 g:11.5 p:13.5 p:15.4 g:17.3 g:19.1 D:20.6 g:21.95 p:25.55 p:27.55 g:29.4 D:31.2 g:32.6 g:34.05 ' +
      'g:35.8 D:37.55 g:39.75 g:41.3 u:6.85 u:9.3 u:19.35 u:21.65 u:33.75 u:40.8 O:4.1 O:11.2 Os:17.35 O:24.1 O:30.0 O:36.5 ' +
      'd:4.1 d:7.7 d:11.3 d:17.3 d:20.4 d:24.0 d:30.0 d:33.1 d:36.6 d:40.0'},
    /** w05-39 (_02321, 5 m out at 53 deg): Nachtegaalstraat 122-116 past the kink, to the corner house. */
    {tag: 'n05', a: [-5.71, -32.92], b: [-14.31, -39.99], k: 1, eaves: 'plain', els:
      'p:2.6 g:4.35 Os:4.35 W:5.9 D:7.45 W:8.8 W:10.2 d:4.35 d3:7.85'},
    /** w04-8 (_01952): the north end, the corner house's side with its shop windows and the one-storey link. */
    {tag: 'n04', a: [-14.31, -39.99], b: [-27.99, -41.86], k: 1, eaves: 'plain', els:
      'u:2.0 D:3.0 g:4.05 G:5.8 u:8.05 u:9.75 S:8.05:1.1 S:9.75:1.1 S:12.4:1.9 d:2.4'},
    /** w11-221 (_02307): Sperwerlaan 12's end on the court passage. */
    {tag: 'n11', a: [-33.45, -8.18], b: [-27.83, -3.36], k: 0.95, eaves: 'plain', els: 'W:1.5 D:3.9 W:5.4'},
    /** w14-131 (_02302): the passage return. */
    {tag: 'n14', a: [-27.83, -3.36], b: [-25.15, -6.46], k: 0.93, eaves: 'plain', els: 'W:2.0'},
  ],
  'berlage-spreeuwenpark': [
    /** w01-221 (recording_2025-09-04_06-44-53_02301, the 2024 alt _01054): Spreeuwenpark 85-105, north-west to south-east;
     * the ground floor mostly behind hedges (doors from the 2024 alt). */
    {tag: 's01', a: [-26.81, -2.46], b: [10.22, 29.49], k: 0.88, eaves: 'plain', els:
      'O:1.5 gw:1.5 W:5.1 W:6.4 q:8.5 p:8.5 O:10.8 gw:10.8 Ww:13.95 W:16.75 W:18.05 uw:20.05 uw:22.45 P:20.2 P:22.45 W:24.55 W:25.9 ' +
      'Ww:28.65 O:31.6 gw:31.6 q:34.3 p:34.3 q:37.3 p:37.3 O:39.3 gw:39.3 W:42.0 W:44.3 W:45.6 ' +
      'd:6.6 d:11.7 d:17.65 d:25.1 d3:30.65 d3:37.4 d:43.75 C:27.0 C:42.1'},
    /** w06-221 (_02294, 10 m out, square on): Spreeuwenpark 107-113, the one-storey link, the Leeuwerikstraat corner house. */
    {tag: 's06', a: [10.42, 29.49], b: [23.9, 41.04], k: 0.88, eaves: 'plain', els:
      'W:0.7 W:1.9 D:3.45 g:5.05 D:6.65 O:5.0 d:1.9 g:8.7 W:11.2 W:12.95 W:16.15 d3:14.8'},
    /** w02-131 (_02121, the 2024 alt _00977): Leeuwerikstraat 1-11, south-west to north-east. */
    {tag: 's02', a: [23.9, 41.04], b: [47.15, 14.04], k: 1, eaves: 'rafter', els:
      'W:1.55 W:2.8 P:4.55 T:2.6 W:7.4 D:8.9 W:10.5 P:12.65 u:12.55 W:15.5 W:16.65 W:19.25 W:20.45 P:23.3 u:23.25 W:25.3 D:26.85 ' +
      'W:28.4 W:32.1 W:34.1 T:33.05 B:3.4:6.1 B:11.6:14.4 B:21.6:24.3 d:7.95 d:10.95 d:13.45 d:16.35 d:19.8 d:22.6 d:25.0 d:28.0'},
    /** w03-41 (_02130 at 37 deg, the 2024 alt _01078; partly behind a tree): Nachtegaalstraat 162-156 from the Leeuwerikstraat
     * corner: the corner shop's segmental shop window and the porch in 3DBAG's recess under a wide corbelled hood. */
    {tag: 's03', a: [47.09, 12.82], b: [29.22, -2.65], k: 0.95, eaves: 'plain', els:
      'u:3.0 u:5.4 Sa:5.6:2.6 Pc:8.4 g:11.0 D:12.6 W:14.6 u:11.0 O:17.6 g:17.6 W:20.7 W:22.3 d:3.0 d:11.8 d:17.6 d:20.8'},
    /** w09-312 (_02211): Spreeuwenpark 85's end on the court passage. */
    {tag: 's09', a: [-21.4, -8.44], b: [-26.81, -2.46], k: 1, eaves: 'plain', els: 'D:0.35 W:1.55 P:3.45 u:3.65 W:4.85 W:5.55'},
  ],
};

const OPEN = (h: number, cols = 1): OpenOpts => ({depth: 0.2, edge: 0.09, bar: 0.05, frame: C.cream, barCol: C.sash, cols, bars: [h * 0.7]});
const win = (s: number, y: [number, number], w = 0.95, cols = 1): Win => ({s, w, y, o: OPEN(y[1] - y[0], cols)});
const doorW = (s: number, y: [number, number], w = 0.85): Win => ({s, w, y, o: {depth: 0.22, edge: 0.08, bar: 0.06, frame: C.cream, bars: [(y[1] - y[0]) * 0.8], back: C.door}});

type El = {k: string; s: number; w?: number};
type Made = {F: Front; L: Layout; len: number; u: P2; els: El[]};
const K = (y: [number, number], k: number): [number, number] => [y[0] * k, y[1] * k];

function makeFront(L: Layout): Made {
  const len = Math.hypot(L.b[0] - L.a[0], L.b[1] - L.a[1]), u: P2 = [(L.b[0] - L.a[0]) / len, (L.b[1] - L.a[1]) / len];
  const n: P2 = [-u[1], u[0]];
  const els: El[] = L.els.split(/\s+/).filter(Boolean).map(e => { const [k, v, w] = e.split(':'); return {k, s: Number(v), ...(w ? {w: Number(w)} : {})}; });
  const wins: Win[] = [], k = L.k, G = K(GROUND, k), F1 = K(FIRST, k), DR = K(DOOR, k);
  for (const {k: c, s, w} of els) {
    if (c === 'W' || c === 'g') { wins.push(win(s, G)); if (c === 'W') wins.push(win(s, F1)); }
    else if (c === 'Ww' || c === 'gw') { wins.push(win(s, G, 1.3, 2)); if (c === 'Ww') wins.push(win(s, F1, 1.3, 2)); }
    else if (c === 'u') wins.push(win(s, F1));
    else if (c === 'uw') wins.push(win(s, F1, 1.3, 2));
    else if (c === 'D') wins.push(doorW(s, DR, 0.9));
    else if (c === 'G') wins.push({s, w: 1.3, y: [DR[0], DR[1] - 0.2], o: {depth: 0.15, edge: 0.06, frame: C.cream, back: C.flat}});
    else if (c === 'P' || c === 'p' || c === 'Pc') wins.push(doorW(s - 0.45, DR), doorW(s + 0.45, DR));
    // SB: the shop window's span as an open retail bay (live retail, 2D sweep 2026-12-18)
    else if (c === 'SB') wins.push(retailBay(s, w ?? 1.9, K(SHOP, k)));
    else if (c === 'S' || c === 'Sa') wins.push({s, w: w ?? 1.9, y: K(SHOP, k), o: {depth: 0.2, edge: 0.09, bar: 0.05, frame: C.cream, barCol: C.sash, cols: Math.max(1, Math.round((w ?? 1.9) / 0.9)), bars: [SHOP[1] * k - 0.6]}});
    else if (c === 'q') wins.push(...[-0.4, 0.4].map(d => ({s: s + d, w: 0.55, y: K(SQ, k), o: {depth: 0.18, edge: 0.08, frame: C.cream}} as Win)));
  }
  const F: Front = {tag: L.tag, a: L.a, b: L.b, n, ownEdge: true, segs: [{s: [0, len], bands: [[99, C.brick]], wins}]};
  return {F, L, len, u, els};
}

type Piece = {s0: number; s1: number; y: number; top: number; o: number};
/** The 3DBAG wall pieces standing on a front's line (within 1.2 m): span on the front, lowest top corner (eaves), offset. */
function piecesOf(src: Shell, M: Made): Piece[] {
  const pcs: Piece[] = [];
  for (const sf of src.surfaces) {
    if (sf.type !== 'WallSurface') continue;
    const r = sf.rings[0], foot = r.filter(p => p[1] < 0.4);
    if (foot.length < 2) continue;
    const off = foot.map(p => (p[0] - M.L.a[0]) * M.F.n[0] + (p[2] - M.L.a[1]) * M.F.n[1]);
    if (off.some(o => Math.abs(o) > 1.2)) continue;
    const ss = foot.map(p => (p[0] - M.L.a[0]) * M.u[0] + (p[2] - M.L.a[1]) * M.u[1]);
    const s0 = Math.min(...ss), s1 = Math.max(...ss);
    if (s1 - s0 < 0.3 || s1 < 0 || s0 > M.len) continue;
    const tops = r.filter(p => p[1] > 2).map(p => p[1]);
    if (tops.length) pcs.push({s0, s1, y: Math.min(...tops), top: Math.max(...tops), o: off.reduce((a, v) => a + v, 0) / off.length});
  }
  return pcs;
}
/** An opening read off the crop that straddles a seam between 3DBAG pieces moves clear of it, by at most 0.6 m. */
function clearSeams(M: Made, pcs: Piece[]) {
  const seams = pcs.flatMap(p => [p.s0, p.s1]).filter(x => x > 0.3 && x < M.len - 0.3 && pcs.some(q => Math.abs(q.s0 - x) < 0.1) && pcs.some(q => Math.abs(q.s1 - x) < 0.1));
  for (const w of M.F.segs[0].wins) {
    const x = seams.find(x => w.s - w.w / 2 < x - 0.08 && w.s + w.w / 2 > x + 0.08);
    if (x === undefined) continue;
    const left = x - 0.1 - (w.s + w.w / 2), right = x + 0.1 - (w.s - w.w / 2), shift = -left < right ? left : right;
    if (Math.abs(shift) <= 0.6) w.s += shift;
  }
}
const eavesAt = (pcs: Piece[], s: number, fallback = 6.0) => {
  const hit = pcs.filter(p => s >= p.s0 - 0.05 && s <= p.s1 + 0.05);
  if (hit.length) return Math.min(...hit.map(p => p.y));
  const near = pcs.slice().sort((p, q) => Math.min(Math.abs(s - p.s0), Math.abs(s - p.s1)) - Math.min(Math.abs(s - q.s0), Math.abs(s - q.s1)));
  return near[0]?.y ?? fallback;
};
/** A frame on one piece's own plane (the pieces stand up to 1.2 m off the crop line; FF stands at the front's mean plane). */
function onPiece(FF: FR, M: Made, o: number): Frame {
  const at = (FF.f.origin[0] - M.L.a[0]) * FF.f.n[0] + (FF.f.origin[1] - M.L.a[1]) * FF.f.n[1], d = o - at;
  return {origin: [FF.f.origin[0] + FF.f.n[0] * d, FF.f.origin[1] + FF.f.n[1] * d], tangent: FF.f.tangent, n: FF.f.n};
}

/** The white eaves: a fascia box over each wall piece's eaves (runs of one height), 0.55 m out; on the Sperwerlaan and
 * Leeuwerikstraat the soffit is open on rafter feet every 0.6 m. Pieces under 4.5 m (the one-storey links) take a thin coping. */
function eaves(b: BuildingTools, FF: FR, M: Made, pcs: Piece[]) {
  const runs: {s0: number; s1: number; y: number; o: number}[] = [];
  for (const p of pcs.slice().sort((x, y) => x.s0 - y.s0)) {
    const s0 = Math.max(p.s0, -0.3), s1 = Math.min(p.s1, M.len + 0.3), r = runs[runs.length - 1];
    if (s1 - s0 < 0.2) continue;
    if (r && Math.abs(r.y - p.y) < 0.2 && Math.abs(r.o - p.o) < 0.25 && s0 - r.s1 < 0.3) r.s1 = Math.max(r.s1, s1); else runs.push({s0, s1, y: p.y, o: p.o});
  }
  for (const r of runs) {
    const f = onPiece(FF, M, r.o), w = r.s1 - r.s0, low = r.y < 4.5;
    if (low) { slab(b, f, (r.s0 + r.s1) / 2, r.y - 0.25, w + 0.1, 0.25, 0.12, C.white, -0.05); continue; }
    const out = M.L.eaves === 'rafter' ? 0.75 : 0.5;
    // a wall that rises to the flat deck (the three-storey passage end, 9.4 m): the box's top 3 cm under the deck, not 2 cm over it
    const yb = r.y > 9.0 ? r.y - 0.29 : r.y - 0.24;
    slab(b, f, (r.s0 + r.s1) / 2, yb, w + 0.3, 0.26, out + 0.12, C.white, -0.12);
    if (M.L.eaves !== 'rafter') continue;
    for (let s = r.s0 + 0.3; s < r.s1 - 0.2; s += 0.6) slab(b, f, s, r.y - 0.42, 0.08, 0.18, out, C.white, -0.05);
  }
}

/** A white dormer of two (or three) lights with red-brown sashes, white cheeks and a white cap, on the street slope. */
function dormer(b: BuildingTools, src: Shell, FF: FR, s: number, wide: boolean, eavesY: number) {
  const roofAt = (t: number, o: number) => roofHeightAt(src.surfaces as never, FF.f.origin[0] + FF.f.tangent[0] * t + FF.f.n[0] * o, FF.f.origin[1] + FF.f.tangent[1] * t + FF.f.n[1] * o);
  const w = wide ? 2.6 : 1.75, out = -0.6, depth = 2.2, t0 = s - w / 2, t1 = s + w / 2;
  const yF = roofAt(s, out), yB = roofAt(s, out - depth);
  if (yF === null || yB === null || yF < eavesY - 0.3 || yF > eavesY + 1.8 || yB < yF + 0.8) return;
  const y0 = yF - 0.1, y1 = Math.max(yF + 1.5, eavesY + 1.7);
  const lights: Win[] = [{s, w: w - 0.36, y: [y0 + 0.25, y1 - 0.2], o: {depth: 0.1, edge: 0.07, frame: C.sash, barCol: C.sash, cols: wide ? 3 : 2, bars: [(y1 - y0 - 0.45) * 0.7]}}];
  stripDormer(b, {f: FF.f, len: FF.len}, {t0, t1, y0, y1, out, depth, wall: C.white, cap: C.white, cheek: C.white, lights});
}

/** A stack: from the roof at s (2.5 m behind the front) to 1.7 m over it, brick with a darker cap. */
function chimney(b: BuildingTools, src: Shell, FF: FR, s: number) {
  const o = -2.6, x = FF.f.origin[0] + FF.f.tangent[0] * s + FF.f.n[0] * o, z = FF.f.origin[1] + FF.f.tangent[1] * s + FF.f.n[1] * o;
  const y = roofHeightAt(src.surfaces as never, x, z);
  if (y === null) return;
  slab(b, FF.f, s, y - 0.4, 0.75, 2.1, 0.55, C.brick, o - 0.275);
  slab(b, FF.f, s, y + 1.7, 0.9, 0.15, 0.7, C.dark, o - 0.35);
}

/** The corbelled segmental brick hood over an entrance (or a shop window): an arched band 0.32 m deep in a darker header
 * course, 0.1 m proud, springing at `y` over a span `w`, with three corbelled steps at each foot. */
function hood(b: BuildingTools, f: Frame, s: number, y: number, w: number) {
  const rise = Math.min(0.35, w * 0.18), band = 0.32, N = 8, half = w / 2;
  const arc = (h: number, r: number) => Array.from({length: N + 1}, (_, i) => { const t = -1 + (2 * i) / N; return [t * h, r * (1 - t * t)] as [number, number]; });
  const outer = arc(half + band, rise + band).map(([x, yy]) => [x, yy] as [number, number]);
  const inner = arc(half, rise).reverse();
  poly(b, f, s, y, [...outer, ...inner], 0.1, C.dark, 0);
  for (const sg of [-1, 1] as const) for (let k = 0; k < 3; k++) slab(b, f, s + sg * (half + band / 2 + 0.06 - k * 0.04), y - 0.12 * (k + 1), band + 0.12 - k * 0.06, 0.12, 0.1 - k * 0.03, C.dark, 0);
}

/** A light in the street gable (over the eaves, where the kit's front leaves the 3DBAG gable as shell): glass in a cream
 * frame with a red-brown transom, 4 cm proud of the gable's own plane. */
function gableLight(b: BuildingTools, f: Frame, s: number, y: [number, number], w = 0.85) {
  slab(b, f, s, y[0], w, y[1] - y[0], 0.03, C.glass, 0.01);
  for (const sg of [-1, 1]) slab(b, f, s + sg * (w / 2 - 0.045), y[0], 0.09, y[1] - y[0], 0.07, C.cream, 0.01);
  for (const yy of [y[0], y[1] - 0.09]) slab(b, f, s, yy, w, 0.09, 0.07, C.cream, 0.01);
  slab(b, f, s, y[0] + (y[1] - y[0]) * 0.68, w - 0.18, 0.05, 0.05, C.sash, 0.01);
  slab(b, f, s, y[0] - 0.08, w + 0.14, 0.08, 0.12, C.cream, 0.01);
}

/** The white canted oriel through the first floor to the eaves, on stepped brick corbels (Nachtegaalstraat, Spreeuwenpark). */
function oriel(b: BuildingTools, FF: FR, s: number, base: number, k: number, top: number) {
  const f: Frame = {origin: [FF.f.origin[0] + FF.f.tangent[0] * s, FF.f.origin[1] + FF.f.tangent[1] * s], tangent: FF.f.tangent, n: FF.f.n};
  const out = 0.6, front = base - 1.2, y0 = 3.3 * k, y1 = top - 0.26;
  if (y1 - 0.25 - 4.4 * k < 0.8) return;
  cantedBayOn(b, f, {plan: {t: 0, base, front, out}, body: [y0, y1],
    windows: [{y0: 4.4 * k, y1: y1 - 0.25, cols: 2, rows: 1, margin: 0.12, sideCols: 1, out: 0.02}],
    bands: [{y: y0, h: 0.12, d: 0.04, colour: C.white}],
    colours: {wall: C.white, trim: C.white, glass: C.glass, frame: C.sash}});
  // the stepped corbels under the oriel's ends: three courses, each 0.15 m less proud going down (clear of the ground openings' heads)
  for (const sg of [-1, 1] as const) for (let j = 0; j < 3; j++) slab(b, f, sg * (base / 2 - 0.25), y0 - 0.13 * (j + 1), 0.36, 0.13, out - 0.12 - j * 0.15, C.brick, 0);
}

/**
 * The Nachtegaalstraat and Spreeuwenpark rows' roof as 3DBAG measures it away from the dormers (probe across n01 and s01): a
 * steep pantile slope from the 5.9-6.1 m eaves to the 9.3 m deck about 2 m in, the deck running back to the court walls,
 * which rise to it (three storeys on the court side). 3DBAG draws every dormer on the slope as a lump of short walls and
 * shards (ragged from above and from the street). Over the rows' own spans 3DBAG's roof is replaced by one hand mansard
 * (handMansard: mansard-roof.ts over the plan, the street edges sloped from EAVES to DECK, walls snapped to the eaves); the
 * dormers are drawn by hand. The hipped Sperwerlaan and Leeuwerikstraat rows and the gabled corner houses keep 3DBAG's roofs,
 * with their dormer lumps brought down onto the 45 deg street slope (clampHipped).
 */
const DECK = 9.35, SLOPE_RUN = 2.0, EAVES = 6.0;
const MANSARD: Record<string, {a: P2; b: P2; s: [number, number]}[]> = {
  'berlage-nachtegaalstraat': [
    {a: [29.22, -2.65], b: [-2.67, -30.23], s: [-0.5, 42.6]},
    {a: [-5.71, -32.92], b: [-14.31, -39.99], s: [-0.5, 11.0]},
  ],
  'berlage-spreeuwenpark': [
    {a: [-26.81, -2.46], b: [10.22, 29.49], s: [-0.3, 49.2]},
    {a: [47.09, 12.82], b: [29.22, -2.65], s: [7.6, 24.0]},
    {a: [10.42, 29.49], b: [23.9, 41.04], s: [-0.3, 7.3]},
  ],
};
type Surf = {type: string; rings: number[][][]};
/** The rows' roofs replaced by one hand mansard (mansard-roof.ts: slopes from the 6.0 m eaves on the street edges up 2 m in to
 * the 9.35 m deck, the deck running flat to the court and end edges, which take no slope); walls standing on the old roof (the
 * dormer lumps, the step walls between deck shards) go, and the walls under the slope stop on its profile, the street walls
 * at the eaves. The new roof pieces take the first replaced roof's pand. */
function handMansard(id: string, surfs: Surf[], pands: number[]): {surfaces: Surf[]; pands: number[]} {
  const lines = MANSARD[id].map(m => { const L = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]), u: P2 = [(m.b[0] - m.a[0]) / L, (m.b[1] - m.a[1]) / L]; return {...m, u, n: [-u[1], u[0]] as P2}; });
  const depthAt = (x: number, z: number): number | null => {
    let best: number | null = null;
    for (const l of lines) {
      const s = (x - l.a[0]) * l.u[0] + (z - l.a[1]) * l.u[1], d = -((x - l.a[0]) * l.n[0] + (z - l.a[1]) * l.n[1]);
      if (s < l.s[0] || s > l.s[1] || d < -1.2 || d > 9.5) continue;
      if (best === null || d < best) best = d;
    }
    return best;
  };
  const cap = (d: number) => EAVES + (DECK - EAVES) * Math.min(1, Math.max(0, d) / SLOPE_RUN);
  const centre = (sf: Surf) => { const r = sf.rings[0]; return [r.reduce((t, p) => t + p[0], 0) / r.length, r.reduce((t, p) => t + p[2], 0) / r.length]; };
  const out: Surf[] = [], po: number[] = [], gone: Surf[] = [];
  let pandNew = -1;
  surfs.forEach((sf, i) => {
    const [cx, cz] = centre(sf), dc = depthAt(cx, cz);
    if (dc !== null && sf.type === 'RoofSurface' && Math.max(...sf.rings[0].map(p => p[1])) > EAVES - 0.8) { gone.push(sf); if (pandNew < 0) pandNew = pands[i]; return; }
    if (dc !== null && sf.type === 'WallSurface') {
      if (Math.min(...sf.rings[0].map(p => p[1])) > EAVES - 0.4) return;
      const rings = sf.rings.map(r => r.map(p => {
        const d = depthAt(p[0], p[2]);
        if (d === null || p[1] < 0.5) return p;
        if (d < 1.2 && p[1] > EAVES - 0.45 && p[1] < EAVES + 1.5) return [p[0], EAVES, p[2]];
        return p[1] > cap(d) ? [p[0], cap(d), p[2]] : p;
      }));
      const ys = rings[0].map(p => p[1]);
      if (Math.max(...ys) - Math.min(...ys) < 0.05) return;
      out.push({...sf, rings}); po.push(pands[i]); return;
    }
    out.push(sf); po.push(pands[i]);
  });
  /** isSeam gets plan points as (x, 0, z) */
  const street = (a: number[], b: number[]) => lines.some(l => [a, b].every(p => {
    const s = (p[0] - l.a[0]) * l.u[0] + (p[2] - l.a[1]) * l.u[1], d = (p[0] - l.a[0]) * l.n[0] + (p[2] - l.a[1]) * l.n[1];
    return s > l.s[0] - 0.5 && s < l.s[1] + 0.5 && Math.abs(d) < 0.9;
  }));
  const roof = mansardRoof(roofPlan(gone as never), {eaves: EAVES, top: DECK, depth: SLOPE_RUN, isSeam: (a, b) => !street(a, b)});
  for (const r of roof) { out.push(r as Surf); po.push(pandNew); }
  return {surfaces: out, pands: po};
}

/**
 * The hipped Sperwerlaan and Leeuwerikstraat rows (probe across n02: 6.7 m eaves, a 45 deg street slope to the 10.7-11.1 m ridge
 * 4 m in): 3DBAG draws their dormers as lumps on the slope too. Every corner over the street slope above eaves + d (d the depth
 * behind the front) comes down onto it, and walls standing wholly on the slope go; the dormers are drawn by hand. The gabled
 * corner houses at both ends are outside the spans and keep 3DBAG's roofs.
 */
const HIPPED: Record<string, {a: P2; b: P2; s: [number, number]; eaves: number; from?: number}[]> = {
  'berlage-nachtegaalstraat': [{a: [-29.01, -41.09], b: [-33.45, -8.18], s: [4.8, 29.5], eaves: 6.8}],
  'berlage-spreeuwenpark': [{a: [23.9, 41.04], b: [47.15, 14.04], s: [6.2, 29.0], eaves: 6.95},
    // Leeuwerikstraat 1's Spreeuwenpark side (s06 past the link): its 3DBAG dormer lump hid the white three-light dormer
    // (its cheek triangles stand on the front plane itself, so the clamp reaches from 0.3 m in front of it)
    {a: [10.42, 29.49], b: [23.9, 41.04], s: [9.9, 18.6], eaves: 6.7, from: -0.3}],
};
function clampHipped(id: string, surfs: Surf[], pands: number[]): {surfaces: Surf[]; pands: number[]} {
  const lines = HIPPED[id].map(m => { const L = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]), u: P2 = [(m.b[0] - m.a[0]) / L, (m.b[1] - m.a[1]) / L]; return {...m, u, n: [-u[1], u[0]] as P2}; });
  const cap = (x: number, z: number): number => {
    let best = Infinity;
    for (const l of lines) {
      const s = (x - l.a[0]) * l.u[0] + (z - l.a[1]) * l.u[1], d = -((x - l.a[0]) * l.n[0] + (z - l.a[1]) * l.n[1]);
      if (s >= l.s[0] && s <= l.s[1] && d > (l.from ?? 0.15) && d < 4.0) best = Math.min(best, l.eaves + Math.max(d, 0.15));
    }
    return best;
  };
  const out: Surf[] = [], po: number[] = [];
  surfs.forEach((sf, i) => {
    const capped = sf.rings[0].map(p => cap(p[0], p[2]));
    if (sf.type === 'WallSurface' && capped.every(c => c < Infinity) && Math.min(...sf.rings[0].map(p => p[1])) > 6.4) return;
    const rings = sf.rings.map(r => r.map(p => { const c = cap(p[0], p[2]); return p[1] > c + 0.05 ? [p[0], c, p[2]] : p; }));
    if (sf.type === 'WallSurface') { const ys = rings[0].map(p => p[1]); if (Math.max(...ys) - Math.min(...ys) < 0.05) return; }
    out.push({...sf, rings}); po.push(pands[i]);
  });
  return {surfaces: out, pands: po};
}

/**
 * A wall that welding left with extra vertices on its straight edges (the hand mansard's densified eaves points along its top,
 * a lower neighbour's corner up its side) is a rectangle again without them. Kept, they failed the kit's rectangle test and the
 * corner of a one-storey link (3.2 m) became the wall's step: only the part under it was rebuilt with openings and the first
 * floor over it stayed blank shell (the Spreeuwenpark 107-113 front). A wall that is not a rectangle keeps its vertices.
 */
function unweldRect(sf: Surf): Surf {
  if (sf.type !== 'WallSurface') return sf;
  const r = sf.rings[0], n = r.length;
  const keep = r.filter((p, k) => {
    const a = r[(k + n - 1) % n], c = r[(k + 1) % n];
    const ab = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], bc = [c[0] - p[0], c[1] - p[1], c[2] - p[2]];
    const cr = Math.hypot(ab[1] * bc[2] - ab[2] * bc[1], ab[2] * bc[0] - ab[0] * bc[2], ab[0] * bc[1] - ab[1] * bc[0]);
    return cr > 1e-3 * Math.hypot(...ab) * Math.hypot(...bc) + 1e-9;
  });
  if (keep.length !== 4 || keep.length === n) return sf;
  const ys = keep.map(p => p[1]).sort((x, y) => x - y);
  return ys[1] - ys[0] < 0.02 && ys[3] - ys[2] < 0.02 ? {...sf, rings: [keep]} : sf;
}

function build(b: BuildingTools, id: string, raw0: Src) {
  const hp = clampHipped(id, raw0.surfaces as Surf[], raw0.surfacePand);
  const hm = handMansard(id, hp.surfaces, hp.pands);
  const dd = dropDoubledWalls(hm.surfaces, hm.pands);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never])), pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const welded = weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as unknown as Surf[];
  const src: Shell = {...raw0, surfacePand: pandOf, surfaces: welded.map(unweldRect) as never};
  const made = LAYOUTS[id].map(makeFront);
  const pieces = new Map(made.map(M => [M, piecesOf(src, M)]));
  for (const M of made) clearSeams(M, pieces.get(M)!);
  for (const M of made) {
    const pcs = pieces.get(M)!, k = M.L.k;
    M.F.extra = (bb, FF) => {
      eaves(bb, FF, M, pcs);
      // a hood, oriel or bay course stands on the wall piece under it (the entrance bays stand 0.16 m proud of the run)
      const plane = (t: number): FR => { const p = pcs.find(q => t >= q.s0 && t <= q.s1); return p ? {f: onPiece(FF, M, p.o), len: FF.len} : FF; };
      for (const e of M.els) {
        const ey = eavesAt(pcs, e.s);
        if (e.k === 'd' || e.k === 'd3') dormer(bb, src, FF, e.s, e.k === 'd3', ey);
        else if (e.k === 'O' || e.k === 'Os') oriel(bb, plane(e.s), e.s, e.k === 'O' ? 2.8 : 2.1, k, ey);
        else if (e.k === 'C') chimney(bb, src, FF, e.s);
        else if (e.k === 'P' || e.k === 'Pc') hood(bb, plane(e.s).f, e.s, DOOR[1] * k + 0.05, e.k === 'Pc' ? 2.6 : 1.9);
        else if (e.k === 'H' || e.k === 'Sa') hood(bb, plane(e.s).f, e.s, SHOP[1] * k + 0.05, (e.w ?? 1.9) + (e.k === 'Sa' ? 0.2 : 0));
        else if (e.k === 'T') {
          const p = pcs.find(q => e.s >= q.s0 && e.s <= q.s1 && q.top > GABLE[1] + 0.4);
          if (p) gableLight(bb, onPiece(FF, M, p.o), e.s, GABLE);
        } else if (e.k === 'B') {
          const s1 = e.w ?? e.s, s0 = e.s, p = pcs.find(q => (s0 + s1) / 2 >= q.s0 && (s0 + s1) / 2 <= q.s1);
          if (p) slab(bb, onPiece(FF, M, p.o), (s0 + s1) / 2, p.y - 0.62, s1 - s0 - 0.04, 0.2, 0.1, C.dark, 0);
        }
      }
    };
  }
  const court = () => ({bands: [[99, C.brick]] as [number, Col][], rows: [[1.0, 2.6], [3.9, 5.5], [6.8, 8.2]].map(y => ({y: y as [number, number], pitch: 2.7, w: 1.1, o: OPEN(y[1] - y[0])}))});
  buildHandBlock(b, {
    src, fronts: made.map(m => m.F), wall: C.brick, roof: C.tile, ledge: C.brick, setbackAbove: 99, setbackColour: C.brick,
    storey: 2.9, firstSill: 3.9, gridWin: 1.0,
    gridDefaults: {depth: 0.2, edge: 0.08, frame: C.cream, barCol: C.sash},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flat),
    zoned: w => (w.yt - w.yb > 7.5 && w.len > 2.4 && w.yb < 1 ? court() : null),
    runGrid: {endClear: 0.5},
    plain: w => w.yt - w.yb < 2.6 || w.len < 1.8,
  });
  flushFaces(b);
}

export const BERLAGE_SPREEUWEN_IDS = ['berlage-nachtegaalstraat', 'berlage-spreeuwenpark'] as const;
export const buildBerlageSpreeuwen = (id: string) => (_w: number, _d: number, b: BuildingTools) =>
  build(b, id, (id === 'berlage-nachtegaalstraat' ? nachtegaal : spreeuwen) as unknown as Src);
