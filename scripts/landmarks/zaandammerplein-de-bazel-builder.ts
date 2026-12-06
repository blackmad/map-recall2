import polygonClipping, {type Polygon} from 'polygon-clipping';
import type {BuildingTools} from './cultural-builders';
import {buildBazelBlock, type Bay, type BazelFront, type Gablet} from './de-bazel-block-kit';
import type {P2, Src} from './hand-block-kit';
import zuid from './zaandammerplein-blok-a-zuid-footprints.json';
import west from './zaandammerplein-blok-a-west-footprints.json';
import oost from './zaandammerplein-blok-a-oost-footprints.json';

/**
 * Woonblok A of K.P.C. de Bazel's Zaandammerplein complex (1918-23; BAG 1923; rijksmonument 526721): the L-shaped block of
 * 249 dwellings between the Spaarndammerdijk, the Zaandammerplein, the Uitgeeststraat and the Zaandammerweg, round the
 * Polanenhof, over its 31 BAG panden (ordekaart object 14348). Drawn whole (77k triangles) it is twice the landmark budget,
 * so it is three models in one frame (block-complex-prepare.ts --complex): zaandammerplein-blok-a-zuid (the Zaandammerweg /
 * Uitgeeststraat wedge, 6 panden), -west (the Zaandammerweg north end, the west Spaarndammerdijk and square fronts, 13) and
 * -oost (the east Spaarndammerdijk, the square's east front and the Polanenstraat end, 12). Every part takes the whole
 * complex's front list; a part draws only the walls of its own panden. The fronts are read
 * from Gemeente Amsterdam panoramas (CC BY 4.0) rectified by landmark-brief.ts --pands, October 2025, s in metres from
 * the viewer's left of each crop (scripts/landmarks/zaandammerplein-de-bazel-brief.md); de-bazel-block-kit.ts draws them.
 */
type Part = Src & {nativeRings: number[][][]; complexRings: number[][][]};

const W = (s0: number, s1: number, g?: 'win' | 'door' | 'none', rows?: string): Bay => ({k: 'w', s0, s1, ...(g ? {g} : {}), ...(rows !== undefined ? {rows} : {})});
const Lg = (s0: number, s1: number): Bay => ({k: 'l', s0, s1});
const R = (s: number, rows?: string): Bay => ({k: 'r', s, ...(rows ? {rows} : {})});
const D = (s0: number, s1: number): Bay => ({k: 'd', s0, s1});
const A = (s0: number, s1: number): Bay => ({k: 'a', s0, s1});
/** Tall gablets with a pedestal and an oculus (Uitgeeststraat ends, the Spaarndammerdijk gateway, the Polanenstraat end). */
const big = (...ss: number[]): Gablet[] => ss.map(s => ({s, w: 5.0, rise: 2.6, ped: 0.9, oculus: true}));
/** The low wide gablets of the zigzag eaves on the square. */
const low = (...ss: number[]): Gablet[] => ss.map(s => ({s, w: 5.0, rise: 1.0}));
/** The small gablets of the Spaarndammerdijk and Zaandammerweg fronts. */
const small = (...ss: number[]): Gablet[] => ss.map(s => ({s, w: 5.2, rise: 0.85}));

/** The two identical Spaarndammerdijk wings (w06, w07): four window axes, two staircases. */
const DIJK: Bay[] = [W(2.0, 4.15), W(6.0, 7.45), W(8.95, 11.1), R(11.9), D(13.0, 14.1), R(15.0), W(15.85, 18.0), W(19.7, 21.85), R(22.7), D(23.6, 24.7), R(25.7), W(26.6, 28.75), W(30.2, 31.6), W(33.5, 35.6)];

const FRONTS: BazelFront[] = [
  {tag: 'w01-248', a: [-68.64, 34.58], b: [-42.68, 98.19], n: [-0.9259, 0.3779], gablets: big(12.0, 27.4, 43.0, 58.5),
    bays: [W(1.26, 3.36), W(5.3, 6.8), Lg(8.0, 10.8), R(12.46), D(13.9, 14.9), R(16.0), Lg(17.5, 20.2), Lg(22.1, 24.7), R(26.4, '123'), D(27.7, 28.8), R(30.0), Lg(31.7, 34.1), Lg(36.1, 38.6), R(40.3), D(41.4, 42.6), R(43.9), Lg(45.6, 48.2), Lg(50.1, 52.9), R(54.3), D(55.4, 56.4), R(57.6), Lg(59.9, 62.7), W(64.3, 65.8), W(67.0, 68.5)]},
  {tag: 'w02-182', a: [21.05, 0.17], b: [87, 2.42], n: [-0.0341, 0.9994], gablets: low(12.5, 17.0, 28.3, 33.3, 43.9, 48.8),
    bays: [W(0.7, 2.7), W(5.2, 7.3), R(8.6, '123'), R(13.25, '3'), Lg(13.9, 16.9), Lg(18.3, 21.3), R(22.3), D(25.35, 26.05), R(27.0), Lg(27.9, 30.5), Lg(32.4, 34.9), R(36.0), D(37.6, 38.5), R(40.6), Lg(41.7, 44.3), Lg(46.0, 48.8), R(49.7), R(54.2), W(55.4, 57.5), W(59.3, 61.3), W(62.8, 64.9)]},
  {tag: 'w03-68', a: [-12.66, 78.93], b: [-34.4, 25.59], n: [0.926, -0.3774], gablets: low(13.2, 21.7, 26.5, 35.0, 40.0, 48.4),
    bays: [W(2.4, 4.4), R(5.3), D(6.7, 7.6), R(8.4), Lg(9.1, 11.7), Lg(13.6, 16.0), R(16.9), D(18.1, 19.1), R(20.1), Lg(21.0, 23.4), Lg(25.4, 27.8), R(28.7), D(29.7, 30.7), R(31.9), Lg(32.9, 35.4), Lg(37.4, 40.0), R(40.8), D(41.8, 42.6), R(44.1), W(45.2, 47.3), W(49.5, 51.6), R(53.4, '123'), W(54.4, 55.2)]},
  {tag: 'w04-272', a: [-70.04, -36.97], b: [-71.78, 16.65], n: [-0.9995, -0.0324], gablets: big(13.1, 27.2, 41.6),
    bays: [W(1.9, 3.8), W(5.8, 6.8), W(8.9, 11.0), R(11.9, '123'), D(14.7, 15.5), R(16.7), Lg(17.4, 19.8), Lg(21.5, 23.8), R(24.7), D(26.5, 27.6), R(29.6), Lg(30.4, 32.8), Lg(34.4, 36.9), R(37.6), D(39.0, 39.6), R(42.6, '3'), W(43.5, 45.5), W(47.2, 48.7), W(50.7, 53.0)]},
  {tag: 'w05-182', a: [-32.98, -1.66], b: [15.06, 0.02], n: [-0.0349, 0.9994], gablets: low(10.5, 15.7, 26.6, 31.5),
    bays: [W(0.15, 1.3), W(2.9, 5.0), R(6.3), R(11.0), Lg(11.8, 14.5), Lg(16.4, 18.9), R(20.0), D(22.6, 23.4), R(24.6), Lg(25.8, 28.2), Lg(30.1, 32.4), R(33.5), D(34.7, 35.6), R(38.2), W(39.4, 41.5), W(43.7, 45.8), R(47.1)]},
  {tag: 'w06-2', a: [88.24, -37.52], b: [50.87, -38.79], n: [0.034, -0.9994], gablets: small(9.7, 16.9, 20.7, 27.9), bays: DIJK},
  {tag: 'w07-2', a: [-26.64, -41.34], b: [-64.01, -42.6], n: [0.0337, -0.9994], gablets: small(9.7, 16.9, 20.7, 27.9), bays: DIJK},
  {tag: 'w08-2', a: [8.91, -34.41], b: [-23.55, -35.42], n: [0.0311, -0.9995], gablets: small(14.7, 27.0),
    bays: [R(1.4, '123'), W(2.6, 4.8), W(6.9, 9.0), R(10.1), D(11.2, 12.3), R(13.3), W(14.4, 16.5), W(19.0, 20.9), R(21.9), D(22.9, 24.0), R(25.1), W(26.2, 28.4), W(29.9, 32.1)]},
  {tag: 'w09-156', a: [-39.75, 98.66], b: [-11.27, 85.84], n: [0.4105, 0.9119], gablets: big(14.5),
    bays: [R(3.0, '123'), W(3.7, 4.4, 'win', ''), W(5.5, 7.7), Lg(9.7, 12.2), R(13.2), D(14.3, 15.4), R(16.5), Lg(17.5, 20.0), W(21.9, 23.0), W(24.1, 25.2), W(26.3, 27.4), W(29.8, 30.8)]},
  {tag: 'w10-2', a: [44.43, -33.16], b: [14.9, -34.14], n: [0.0332, -0.9994], gablets: small(9.9, 14.5),
    bays: [W(1.7, 3.8), R(4.9), D(6.0, 7.1), R(8.0), W(9.1, 11.2), W(13.4, 15.6), R(16.6), D(17.7, 18.8), R(19.8), W(20.9, 22.8), W(25.2, 27.4), R(28.6)]},
  {tag: 'w11-92', a: [92.41, -11.13], b: [92.84, -23.8], n: [0.9994, 0.0339], bays: [W(0.3, 1.8), R(3.2), D(4.8, 5.8), R(7.5), W(9.0, 10.5)]},
  {tag: 'w12-80', a: [-33.99, 25.37], b: [-36.22, 13.12], n: [0.9838, -0.1791], gablets: [{s: 6.0, w: 4.2, rise: 1.6, ped: 0.3, oculus: false}],
    bays: [W(0.95, 3.15), W(4.9, 7.1, 'none'), A(4.2, 7.7), W(8.9, 11.1)]},
  {tag: 'w13-92', a: [-36.63, 13.11], b: [-36.27, 1.43], n: [0.9995, 0.0308], bays: [R(0.5), D(1.6, 2.7), R(3.6), W(5.2, 7.3), W(8.8, 11.0)]},
  {tag: 'w14-260', a: [-66.15, 19.47], b: [-64.25, 29.94], n: [-0.9839, 0.1786], gablets: [{s: 5.2, w: 3.8, rise: 1.6, ped: 0.3, oculus: true}],
    bays: [W(0.5, 2.7), W(4.1, 6.3, 'none'), A(3.6, 6.85), W(7.7, 9.9)]},
  {tag: 'w18-181', a: [15.07, -0.98], b: [21.06, -0.83], n: [-0.025, 0.9997],
    bays: [W(0.2, 0.95, 'door', ''), W(1.7, 3.9, 'none'), A(1.5, 4.6), W(4.65, 5.45, 'door', ''), R(0.45, '123'), R(5.3, '123')]},
];

/** Court walls: the point 3 m out of the wall lies inside the block's outline but in no pand (the Polanenhof). Seam walls: see below. */
function courtTest(src: Part) {
  const polys: Polygon[] = src.complexRings.map(r => [r.map(p => [p[0], p[1]] as [number, number])]);
  const u = polygonClipping.union(polys[0], ...polys.slice(1));
  const outer = u.map(p => p[0]);
  const inRing = (r: number[][], x: number, z: number) => {
    let ins = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) ins = !ins;
    return ins;
  };
  const others = src.complexRings.filter(r => !src.nativeRings.some(m => m.length === r.length && m[0][0] === r[0][0] && m[0][1] === r[0][1]));
  return {
    court: (w: {n: P2; cx: number; cz: number}) => {
      const x = w.cx + w.n[0] * 3, z = w.cz + w.n[1] * 3;
      return outer.some(r => inRing(r, x, z)) && !src.complexRings.some(r => inRing(r, x, z));
    },
    /** against another part of the block: the point 0.6 m out lies in one of the other parts' panden */
    seam: (w: {n: P2; cx: number; cz: number}) => others.some(r => inRing(r, w.cx + w.n[0] * 0.6, w.cz + w.n[1] * 0.6)),
  };
}

const PARTS = {zuid, west, oost} as unknown as Record<'zuid' | 'west' | 'oost', Part>;
export function buildZaandammerpleinBlokA(part: 'zuid' | 'west' | 'oost', b: BuildingTools) {
  const src = PARTS[part];
  buildBazelBlock(b, {src, fronts: FRONTS, ...courtTest(src)});
}
