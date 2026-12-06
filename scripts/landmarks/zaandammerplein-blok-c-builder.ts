import polygonClipping, {type Polygon} from 'polygon-clipping';
import type {BuildingTools} from './cultural-builders';
import {buildBazelBlock, LEVELS, shiftLevels, type Bay, type BazelFront, type Dormer, type Gablet, type Lv} from './de-bazel-block-kit';
import type {P2, Src} from './hand-block-kit';
import dijk from './zaandammerplein-blok-c-dijk-footprints.json';
import houtrijk from './zaandammerplein-blok-c-houtrijk-footprints.json';

/**
 * Woonblok C of K.P.C. de Bazel's Zaandammerplein complex (1918-23; BAG 1922-25; rijksmonument 526722; ordekaart object
 * 14349, 24 BAG panden): the irregular ring of 179 dwellings between the curved Spaarndammerdijk and the kinked
 * Houtrijkstraat, round a court. (The building-tile union shows it as two pieces, 09748 and 20652 at the Uitgeeststraat
 * corner not welding to the rest; the 3DBAG outlines close the ring.) Drawn whole it is over the landmark budget, so it is
 * two models in one frame (block-complex-prepare.ts --complex): zaandammerplein-blok-c-dijk (the Spaarndammerdijk wing and
 * its Uitgeeststraat corner, 12 panden) and -houtrijk (the Houtrijkstraat wing round to the dike corner, 12).
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) rectified by landmark-brief.ts --pands (2025-09/10 and 2024; s in
 * metres from the viewer's left of each crop; scripts/landmarks/houtrijkstraat-de-bazel-brief.md). What differs from blok A:
 *  - the dike wing stands about 2.7 m over the court (3DBAG roof foot 16.2 m NAP against 13.5 on the Houtrijkstraat): its
 *    fronts are the standard storeys lifted (shiftLevels), its court walls get the court storey under them; the
 *    Houtrijkstraat climbs to the dike, so its SE front steps up pand by pand (the register's "hoogtesprongetje"; the
 *    steps read off the w01 crop's sill line, 0.3 to 2.0 m, less than the 3DBAG roof feet rise: the roof foot shows above);
 *  - octagonal lights flank the staircases (round on the west Houtrijkstraat), and on the dike the staircase windows sit
 *    at the storeys rather than the half landings;
 *  - canted bays on the dike front (in the BAG outline, so in the 3DBAG shell), a hipped tiled roof with paired brick chimneys, small dormers and a
 *    taller pointed dormer over every staircase;
 *  - on the Houtrijkstraat the loggias have a brick parapet on the first floor and projecting slabs and rails above, the
 *    cream eaves zigzag over them, tall pointed gablets mark the kinks, and the gateway to the court has its own gablet.
 */
type Part = Src & {nativeRings: number[][][]; complexRings: number[][][]};

const W = (s0: number, s1: number, o: {g?: 'win' | 'door' | 'none'; rows?: string} = {}): Bay => ({k: 'w', s0, s1, ...o});
/** The window in the front of a canted bay (the BAG outline and 3DBAG shell carry the bays; their cheeks stay plain brick). */
const O = W;
const Lg = (s0: number, s1: number, brick?: string): Bay => ({k: 'l', s0, s1, ...(brick ? {brick} : {})});
const Pb = (s0: number, s1: number): Bay => ({k: 'p', s0, s1});
const R = (s: number, rows?: string): Bay => ({k: 'r', s, ...(rows ? {rows} : {})});
/** The octagonal lights, taller than wide (0.68 x 0.9 m on the w01 and w05 crops). */
const X = (s: number): Bay => ({k: 'r', s, oct: true, wh: [0.68, 0.9]});
const D = (s0: number, s1: number): Bay => ({k: 'd', s0, s1});
const A = (s0: number, s1: number): Bay => ({k: 'a', s0, s1});
/** The low zigzag of the eaves over the Houtrijkstraat loggias and the dike's window pairs. */
const zig = (w: number, rise: number, ...ss: number[]): Gablet[] => ss.map(s => ({s, w, rise}));
/** The tall pointed gablets with an oculus at the Houtrijkstraat kinks. */
const tall = (...ss: number[]): Gablet[] => ss.map(s => ({s, w: 4.4, rise: 2.0, ped: 0.6, oculus: true}));
/** Small dormers, and the taller pointed one over a staircase. */
const dm = (...ss: number[]): Dormer[] => ss.map(s => ({s}));
const dp = (s: number): Dormer => ({s, hw: 0.8, rise: 0.95});
/** Dormers behind a zigzag gablet's roof. */
const bk = (...ss: number[]): Dormer[] => ss.map(s => ({s, back: 1.6}));

/** The dike: storeys lifted 2.7 m, staircase windows at the storeys, and a court storey on the court walls. */
const DIKE = 2.7;
const DIJK_LV: Lv = shiftLevels(LEVELS, DIKE, {stair: LEVELS.uppers.map(([a, c]) => [a + DIKE, c + DIKE])});
const lift = (dy: number): Lv | undefined => (Math.abs(dy) < 0.05 ? undefined : shiftLevels(LEVELS, dy));

/** One front cut at pand boundaries into pieces with their own lift (bays and roof items go to the piece holding their centre). */
function stepped(F: BazelFront, cuts: number[], dys: number[]): BazelFront[] {
  const L = Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]), u: P2 = [(F.b[0] - F.a[0]) / L, (F.b[1] - F.a[1]) / L];
  const edges = [0, ...cuts, L], pt = (s: number): P2 => [+(F.a[0] + u[0] * s).toFixed(3), +(F.a[1] + u[1] * s).toFixed(3)];
  return dys.map((dy, i) => {
    const c0 = edges[i], c1 = edges[i + 1], inP = (s: number) => s >= c0 && s < c1;
    const mid = (b: Bay) => (b.k === 'r' ? b.s : (b.s0 + b.s1) / 2);
    const sh = (b: Bay): Bay => (b.k === 'r' ? {...b, s: b.s - c0} : {...b, s0: b.s0 - c0, s1: b.s1 - c0});
    const lv = lift(dy);
    return {
      tag: `${F.tag}-${i}`, a: pt(c0), b: pt(c1), n: F.n, bays: F.bays.filter(b => inP(mid(b))).map(sh),
      ...(F.gablets ? {gablets: F.gablets.filter(g => inP(g.s)).map(g => ({...g, s: g.s - c0}))} : {}),
      ...(F.dormers ? {dormers: F.dormers.filter(d => inP(d.s)).map(d => ({...d, s: d.s - c0}))} : {}),
      ...(F.chimneys ? {chimneys: F.chimneys.filter(inP).map(s => s - c0)} : {}),
      ...(lv ? {levels: lv} : {}),
    };
  });
}

const FRONTS: BazelFront[] = [
  // the Spaarndammerdijk, west to east
  {tag: 'nw04-316', a: [-51.36, -34.22], b: [-54.72, -31.02], n: [-0.6897, -0.7241], levels: DIJK_LV, bays: [X(0.7), D(1.9, 2.8), X(4.0)]},
  {tag: 'w09-2', a: [-25.96, -35.82], b: [-43.45, -36.5], n: [0.0389, -0.9992], levels: DIJK_LV, gablets: zig(3.0, 0.9, 6.6, 15.6),
    bays: [W(1.45, 3.6), W(5.5, 7.7), X(9.4), D(10.5, 11.5), X(12.6), W(14.3, 16.4)],
    dormers: [...dm(3.1), ...bk(5.8, 7.2), dp(11.0), ...bk(14.5, 15.8)], chimneys: [1.6, 5.1, 9.5, 11.4, 15.2]},
  {tag: 'w25-3', a: [-20.39, -34.11], b: [-25.97, -34.37], n: [0.0465, -0.9989], levels: DIJK_LV, bays: [X(1.8), D(2.8, 3.8), X(5.0)]},
  {tag: 'w10-5', a: [-6.58, -33.68], b: [-15.76, -34.41], n: [0.0793, -0.9969], levels: DIJK_LV,
    bays: [X(2.2), D(3.3, 4.4), X(5.4), O(7.9, 9.3)], dormers: [dp(3.8), ...dm(7.4, 8.8)], chimneys: [2.9, 5.0]},
  {tag: 'w12-14', a: [2.61, -32.95], b: [-6.16, -35.12], n: [0.2402, -0.9707], levels: DIJK_LV, bays: [W(1.2, 3.4), W(5.5, 7.6)], dormers: dm(3.0, 5.7), chimneys: [4.4]},
  {tag: 'w06-26', a: [22.61, -21.24], b: [2.19, -31.39], n: [0.4451, -0.8955], levels: DIJK_LV,
    bays: [X(2.2), D(3.3, 4.4), X(5.4), O(7.7, 9.1), A(10.6, 12.0), O(13.8, 15.2), X(17.0), D(18.1, 19.2), X(20.3)],
    dormers: [dp(3.8), ...dm(7.6, 9.1, 13.4, 14.8), dp(18.6)], chimneys: [3.6, 5.8, 11.3, 16.7, 18.8]},
  {tag: 'w13-39', a: [30.68, -16.84], b: [23.64, -22.45], n: [0.6232, -0.7821], levels: DIJK_LV, bays: [W(1.2, 3.4), W(5.4, 7.6)], dormers: dm(2.9, 5.6), chimneys: [4.2]},
  {tag: 'w07-51', a: [42.0, -0.51], b: [29.78, -15.62], n: [0.7775, -0.6288], levels: DIJK_LV,
    bays: [X(0.6), D(1.75, 2.8), O(6.1, 7.5), O(10.3, 11.7), X(13.6), D(14.7, 15.7), X(16.9)],
    dormers: [dp(2.2), ...dm(6.0, 7.5, 9.9, 11.4), dp(15.2)], chimneys: [2.0, 8.8, 13.5, 15.6]},
  {tag: 'w05-51', a: [59.09, 18.19], b: [43.09, -1.4], n: [0.7745, -0.6326], levels: DIJK_LV, gablets: zig(2.8, 0.8, 9.3, 18.5),
    bays: [W(1.5, 3.66), W(5.5, 6.96), W(8.6, 10.8), X(12.5), D(13.6, 14.7), X(15.74), W(17.46, 19.6), W(21.66, 23.8)],
    dormers: [...dm(2.76, 6.36), ...bk(9.0, 10.4), dp(14.1), ...bk(17.84, 19.24), ...dm(21.8)], chimneys: [5.6, 8.76, 13.16, 15.3, 20.0]},
  // the Houtrijkstraat, climbing from the Hembrugstraat corner to the dike (pand by pand: 09303, 38043, 44723, 37501, 02016)
  ...stepped({tag: 'w01-142', a: [17.35, 58.51], b: [58.08, 26.3], n: [0.6203, 0.7844], gablets: tall(7.0, 22.9, 38.8), dormers: dm(44.2, 47.8),
    bays: [W(0.1, 1.6), W(2.9, 4.3), X(6.5), D(8.3, 9.5), X(11.0), W(12.5, 14.8), W(16.9, 19.2), X(20.7), D(22.3, 23.5), X(25.1), W(26.7, 29.0),
      W(30.9, 33.1), X(34.7), D(36.2, 37.3), X(39.1), W(40.7, 42.8), W(44.4, 45.8), W(47.8, 49.8)]}, [7.4, 23.1, 37.0, 44.0], [0.3, 0.5, 1.1, 1.7, 2.0]),
  ...stepped({tag: 'w04-244', a: [-1.02, 28.34], b: [12.39, 56.25], n: [-0.9014, 0.4331], gablets: [{s: 9.5, w: 4.6, rise: 1.3, ped: 0.3}],
    bays: [W(1.3, 3.6), W(5.6, 7.3), W(8.3, 10.6, {g: 'none'}), A(8.2, 10.9), W(12.2, 14.4), X(15.9), D(17.2, 18.2), X(19.8), W(21.2, 23.4), W(24.9, 26.4), W(27.9, 30.0)],
    dormers: [dp(17.7)]}, [26.6], [0.3, 0.7]),
  {tag: 'w08-244', a: [-5.63, 5.49], b: [2.83, 22.91], n: [-0.8995, 0.4369], levels: lift(0.2), dormers: [],
    bays: [W(2.3, 4.4), W(6.2, 8.5), R(9.3), D(10.5, 11.4), R(12.4), Pb(13.2, 15.6), W(16.0, 18.2)]},
  {tag: 'w02-182', a: [-52.58, 3.27], b: [-6.51, 4.82], n: [-0.0336, 0.9994], gablets: zig(4.6, 1.0, 15.0, 20.0, 28.2, 33.2), dormers: dm(12.7, 24.0, 35.0),
    bays: [W(0.1, 2.3), W(4.4, 6.0), W(7.6, 10.0), R(10.8), D(12.3, 13.2), R(14.1), Lg(14.9, 17.5, '1'), Lg(19.1, 21.7, '1'), R(22.5), D(23.5, 24.5), R(25.6),
      Lg(26.5, 29.0, '1'), Lg(30.5, 33.1, '1'), R(33.7), D(34.5, 35.5), R(36.7), W(37.6, 39.7), W(41.6, 43.5)]},
  {tag: 'w18-272', a: [-57.86, -10.56], b: [-58.12, -2.67], n: [-0.9995, -0.0329], levels: lift(0.2), dormers: [], bays: [W(0.5, 2.0), W(3.9, 6.1)]},
  {tag: 'nw01-272', a: [-56.68, -23.24], b: [-57.11, -10.56], n: [-0.9994, -0.0339], dormers: [], bays: [R(4.3), D(5.6, 6.7), R(8.1), W(9.5, 11.7)]},
];

/** Court walls: the point 3 m out of the wall lies inside the block's outline but in no pand. Seam walls: against another part. */
function courtTest(src: Part) {
  const polys: Polygon[] = src.complexRings.map(r => [r.map(p => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100] as [number, number])]);
  const u = polygonClipping.union(polys[0], ...polys.slice(1));
  const outer = u.map(p => p[0]);
  const inRing = (r: number[][], x: number, z: number) => {
    let ins = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) ins = !ins;
    return ins;
  };
  const others = src.complexRings.filter(r => !src.nativeRings.some(m => m.length === r.length && m[0][0] === r[0][0] && m[0][1] === r[0][1]));
  const court = (w: {n: P2; cx: number; cz: number}) => {
    const x = w.cx + w.n[0] * 3, z = w.cz + w.n[1] * 3;
    return outer.some(r => inRing(r, x, z)) && !src.complexRings.some(r => inRing(r, x, z));
  };
  return {
    court,
    seam: (w: {n: P2; cx: number; cz: number}) => others.some(r => inRing(r, w.cx + w.n[0] * 0.6, w.cz + w.n[1] * 0.6)),
    /** walls no front owns: lifted to their own roof foot (3DBAG wall top less the Houtrijkstraat's 12.8 m); a court wall
     * lifted over 2 m (the dike wing) gets the court storey under the lifted ground storey */
    zoneLevels: (w: {n: P2; cx: number; cz: number; yt: number}) => {
      const dy = Math.round((w.yt - 12.8) * 10) / 10;
      if (dy < 0.4) return undefined;
      return shiftLevels(LEVELS, dy, dy > 2 && court(w) ? {extra: [[0.9, 2.4]]} : {});
    },
  };
}

const PARTS = {dijk, houtrijk} as unknown as Record<'dijk' | 'houtrijk', Part>;
export function buildZaandammerpleinBlokC(part: 'dijk' | 'houtrijk', b: BuildingTools) {
  const src = PARTS[part];
  buildBazelBlock(b, {src, fronts: FRONTS, ...courtTest(src)});
}
