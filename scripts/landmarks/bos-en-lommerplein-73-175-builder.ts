import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {put, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, retailBay, type Front, type P2, type Win} from './hand-block-kit';
import {front, line, windowKinds, type Line} from './canal-monument-row-kit';
import {at} from './quay-row-kit';
import {joinShells, prisms, raiseBoxes} from './hip-block-kit';
import source from './bos-en-lommerplein-73-175-footprints.json';

/**
 * Bos en Lommerplein 73-175 (2004), a horseshoe of brown-brick flats round a raised court. North wing on the Bos en Lommerweg: an open
 * colonnade you look through into the court, six rows of wide windows and a row of small ones under a toothed parapet, the west end bent
 * round to the side street. East wing on the square: five rows of paired windows over shops, a toothed parapet, four blank brick towers with
 * one window column each and a taller tower at the corner. Court sides carry white balcony bands between brick piers.
 * Heights and roof plan from the national height scan (0.5 m), window places from straightened municipal panoramas. Read from the plan only:
 * the south end of the east wing and the west side of the west wing.
 */
const C = {brick: 'brick', roof: 'slate', deck: 'concrete', white: 'white', frame: 'frame', dark: 'dark', rail: 'bronze'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
const run = (n: number, from: number, step: number) => Array.from({length: n}, (_, k) => from + k * step);

/** The square's front from its south end: `s` metres north, `d` metres out. The north wing stands square on it. */
const E = line([75.823, 75.801], [40.445, -34.161]), P = (s: number, d: number): P2 => [E.A[0] + E.U[0] * s + E.N[0] * d, E.A[1] + E.U[1] * s + E.N[1] * d];
/** The north wing's front from its east end to where the bend begins. */
const NW: P2 = [-12.566, -17.818], NE: P2 = [28.486, -31.018], N = line(NE, NW), Q = (s: number, d: number): P2 => [N.A[0] + N.U[0] * s + N.N[0] * d, N.A[1] + N.U[1] * s + N.N[1] * d];
/** The west wing's outer line, from the north. */
const WS: P2 = [-43.202, 33.509], WN: P2 = [-29.62, -17.99], W = line(WN, WS), R = (s: number, d: number): P2 => [W.A[0] + W.U[0] * s + W.N[0] * d, W.A[1] + W.U[1] * s + W.N[1] * d];
const BEND: P2[] = [NW, [-16.81, -16.75], [-21.18, -16.45], [-25.53, -16.91], WN];

/** The flats over the colonnade: the north wing with its bend, and the shallower strip along the court. */
const UPPER: P2[] = [NE, ...BEND, [-33.4, -3.1], [-21.0, -0.7], Q(54, -12.8), Q(0, -12.8)], STRIP: V2 = [6.2, 52];
const TOWERS: V2[] = [[12.3, 19.8], [34.2, 42], [55.9, 64.3], [77.4, 86.1]], BAYS: V2[] = [[19.8, 34.2], [42, 55.9], [64.3, 77.4], [86.1, 98.7]];
const SOFFIT = 9.6, NORTH = 31.5, COURT = 28.4, TERRACE = 22.5, EAST = 28.5, PODIUM = 7.7;
const box = (f: (s: number, d: number) => P2, [s0, s1]: V2, [d0, d1]: V2, y: number, y0 = 0) => ({ring: [f(s0, d0), f(s1, d0), f(s1, d1), f(s0, d1)], y, y0});
/** Bodies that may start above the ground: the flats over the colonnade. */
function bodies(list: {ring: P2[]; y: number; y0?: number}[]) {
  const shell = prisms(list); let k = 0;
  for (const {ring, y0 = 0} of list) { for (let i = 0; i < ring.length; i++) { const r = shell.surfaces[k + i].rings[0]; r[0][1] = y0; r[1][1] = y0; } k += ring.length + 1; }
  return shell;
}
/** Teeth along a parapet, `pitch` apart. */
function teeth(b: BuildingTools, F: FR, s0: number, s1: number, y: number, pitch: number, h: number) {
  longBand(b, F, s0, s1, y, y + 0.55, 0.02, C.brick);
  const n = Math.max(1, Math.round((s1 - s0) / pitch)), p = (s1 - s0) / n;
  for (let k = 0; k < n; k++) slab(b, F.f, s0 + (k + 0.5) * p, y + 0.55, p * 0.64, h - 0.55, 0.42, C.brick, -0.4);
}
/** Balconies between brick piers: a white band in front of every floor in `ys`, `deep` metres out, over the bays in `at`. */
function balconies(b: BuildingTools, F: FR, piers: number[], ys: number[], y: V2, deep: number, band: Col = C.white) {
  for (const p of piers) slab(b, F.f, p, y[0], 0.55, y[1] - y[0], deep - 0.08, C.brick, 0);
  const s0 = piers[0] - 0.27, s1 = piers[piers.length - 1] + 0.27;
  for (const f of ys) { slab(b, F.f, (s0 + s1) / 2, f - 0.22, s1 - s0, 0.2, deep, C.deck, 0); slab(b, F.f, (s0 + s1) / 2, f - 0.3, s1 - s0, 1.05, 0.12, band, deep); }
}
const wide = (s: number, w: number, y0: number, h: number, cols: number): Win => at(s, w, [y0, y0 + h], SASH(cols, 1, {edge: 0.08, bar: 0.09, sill: false}));

export function buildBosEnLommerplein73(b: BuildingTools) {
  const Es = P(0, 0), En = P(106.2, 0), eastRows = run(5, 8.06, 2.91), shopFloor = (s: number) => 2.9 + 0.0115 * s;
  const roofs: {ring: P2[]; y: number; y0?: number}[] = [
    {ring: UPPER, y: NORTH, y0: SOFFIT}, // north wing and bend, on columns
    box(Q, STRIP, [-12.8, -15.6], COURT, SOFFIT),
    box(P, [98.7, 106.2], [0, -18.4], NORTH), // corner tower
    box(P, [7.5, 98.7], [-2.9, -15.4], EAST), box(P, [0, 7.5], [0, -17], TERRACE), box(P, [7.5, 98.7], [0, -2.9], TERRACE),
    ...TOWERS.map(t => box(P, t, [0, -6.5], 29.8)),
    ...TOWERS.map(t => box(P, t, [-15.4, -16.7], TERRACE)), ...[[7.5, 12.3], ...BAYS].map(t => box(P, t as V2, [-15.4, -16.7], 25.5)), box(P, [7.5, 98.7], [-16.7, -18], 19.6),
    box(P, [0, 98.7], [-17, -24.2], PODIUM), box(R, [14, 53], [-5.6, -17.7], 25.55),
    // glazed rooms under the north wing, set back behind the columns, with the way through between them
    box(Q, [0.4, 14.5], [-2.8, -13], SOFFIT), {ring: [Q(41, -2.8), [-21.6, -13.6], [-28.4, -14.6], [-31.2, -4.4], [-21.5, -2.6], Q(41, -12.6)], y: SOFFIT},
  ];
  const eastWin: Win[] = [...BAYS.flatMap(([a, z], k) => { const n = k === 3 ? 4 : 5; return run(n, a + (z - a) / n / 2, (z - a) / n); }), 1.6, 4.4, 7.2, 10.2].flatMap(s => eastRows.map(y => wide(s, 1.65, y, 1.95, 2)));
  const towerWin = [...TOWERS.map(t => t[1] - 1.1), 105.1].flatMap(s => [...eastRows, 22.65].map(y => wide(s, 1.55, y, 1.9, 1)));
  const shops = [[7.4, 12], ...BAYS].flatMap(([a, z]) => { const n = Math.round((z - a) / 4.5), w = (z - a) / n; return run(n, a + w / 2, w).map((s): Win => retailBay(s, w - 0.6, [shopFloor(s), 6.35], {depth: 2.6})); });
  const mid = run(8, 3.0, 5.35), northRows = run(6, 11.15, 3.04);
  const teethN = (t: BuildingTools, F: FR) => { teeth(t, F, 0, F.len, NORTH - 0.35, 1.78, 1.45); longBand(t, F, 0, F.len, SOFFIT, SOFFIT + 0.3, 0.05, C.deck); };
  const northWin = (ss: number[], w: number): Win[] => ss.flatMap(s => [...northRows.map(y => wide(s, w, y, 2.05, 4)), ...[-0.33, 0, 0.33].map(k => wide(s + k * (w + 1.05), 0.72, 29.75, 1.3, 1))]);
  const bend = BEND.slice(1).map((q, k): Front => { const G = line(BEND[k], q); return {...front(`bln${k}`, G, [[99, C.brick]], northWin([G.L / 2], 3.3), teethN), facing: 0.995}; });
  const courtN = line(Q(STRIP[1], -15.6), Q(STRIP[0], -15.6)), cn = courtN.L, loft = line(Q(STRIP[1], -12.8), Q(STRIP[0], -12.8));
  const west = line(P(98.7, -18), P(7.5, -18)), upper = line(P(98.7, -16.7), P(7.5, -16.7)), pod = line(P(98.7, -24.2), P(0, -24.2)), flat = run(18, west.L / 36, west.L / 18);
  const ww = line(R(53, -17.7), R(14, -17.7)), wo = line(R(14, -5.6), R(53, -5.6)), we = line(R(53, -5.6), R(53, -17.7)), wRows = run(6, 8.35, 2.95);
  const roomN = line(Q(0.4, -2.8), Q(14.5, -2.8)), roomS = line(Q(14.5, -13), Q(0.4, -13)), roomW = line(Q(41, -2.8), [-21.6, -13.6]), thru = line(Q(14.5, -2.8), Q(14.5, -13)), bendIn = line([-21.6, -13.6], [-28.4, -14.6]), roomC = line([-21.5, -2.6], Q(41, -12.6));
  const glass = (G: Line, y0: number): Win[] => { const n = Math.max(1, Math.round(G.L / 3.2)); return run(n, G.L / n / 2, G.L / n).map(s => wide(s, G.L / n - 0.35, y0, 8.6 - y0, 2)); };
  const fronts: Front[] = [
    // first: the rooms behind the columns stand under the lofts' line and would take its front
    ...([[roomN, 5.1], [roomS, 4.8], [roomW, 5.9], [thru, 4.9], [bendIn, 6], [roomC, 5.4]] as [Line, number][]).map(([G, y], k) => front(`blg${k}`, G, [[99, C.dark]], glass(G, y), () => {})),
    front('ble', line(Es, En), [[99, C.brick]], [...eastWin, ...towerWin, ...shops], (t, F) => {
      for (const [a, z] of [[0, 12.3], ...BAYS]) { teeth(t, F, a, z, TERRACE, 1.67, 1.9); longBand(t, F, a + 0.1, z - 0.1, 6.55, 6.95, 0.9, C.white); }
      for (const s of [...TOWERS.map(v => v[1] - 1.1), 105.1]) slab(t, F.f, s, shopFloor(s) - 0.05, 1.2, 2.4, 0.05, C.dark, 0.01);
    }),
    front('blu', line(P(7.5, -2.9), P(98.7, -2.9)), [[99, C.brick]], BAYS.flatMap(([a, z]) => run(5, (z - a) / 10, (z - a) / 5).flatMap(s => [23.0, 25.95].map(y => wide(a - 7.5 + s, 2.0, y, 2.1, 2)))), () => {}),
// the south end: one slim window a floor, white bands, a stack of deep balconies and a pale shop storey
    front('bls', line(P(0, -17), Es), [[99, C.brick]], [...eastRows.flatMap(y => [wide(3.9, 1.3, y - 0.45, 2.45, 1), wide(9.4, 2.6, y - 0.2, 2.2, 2), wide(12.9, 2.6, y - 0.2, 2.2, 2)]), ...[[4.5, 5.2], [11.2, 4.6], [15.6, 2.2]].map(([s, w]) => wide(s, w, 4.0, 2.4, 2))], (t, F) => {
      teeth(t, F, 0, F.len, TERRACE, 1.67, 1.9); longBand(t, F, 0, F.len, 6.5, 7.1, 0.06, C.deck); longBand(t, F, 0, F.len, 3.4, 3.95, 0.05, C.deck);
      for (const y of eastRows.slice(1)) longBand(t, F, 0.1, 7.3, y - 1.05, y - 0.6, 0.05, C.white);
      for (const s of [7.6, 15.3]) slab(t, F.f, s, 7.1, 0.4, TERRACE - 7.3, 0.35, C.brick, 0);
      for (const y of eastRows) { slab(t, F.f, 11.45, y - 0.5, 7.9, 0.24, 1.5, C.deck, 0); slab(t, F.f, 11.45, y - 0.5, 7.9, y < 9 ? 1.2 : 0.55, 0.12, y < 9 ? C.brick : C.white, 1.5); }
    }),
    // its court side: a row of four lights a floor over the garden wall
    front('blsw', line(P(7.5, -17), P(0, -17)), [[99, C.brick]], eastRows.map(y => wide(3.1, 3.9, y - 0.1, 2.1, 4)), (t, F) => { for (const y of eastRows.slice(1)) longBand(t, F, 0.1, F.len - 0.1, y - 0.95, y - 0.5, 0.05, C.white); }),
    front('bln', N, [[99, C.brick]], northWin(mid, 4.25), teethN), ...bend,
    front('blne', line(Q(0, -10), NE), [[99, C.brick]], northRows.map(y => wide(5, 3.6, y, 2.1, 3)), (t, F) => balconies(t, F, [2.8, 7.2], northRows.map(y => y - 0.2), [SOFFIT, NORTH - 1], 1.5, C.deck)),
    front('blnc', courtN, [[99, C.brick]], run(7, 2.68, cn / 7).flatMap(s => northRows.map(y => wide(s, 4.3, y - 0.35, 2.3, 4))), (t, F) => { balconies(t, F, run(8, 0.28, (cn - 0.56) / 7), northRows.map(y => y - 0.2), [SOFFIT, COURT], 1.4); longBand(t, F, 0, F.len, COURT - 0.25, COURT + 0.35, 1.4, C.white); }),
    front('blnl', loft, [[99, C.brick]], run(7, 2.68, cn / 7).map(s => wide(s, 2.6, 28.75, 2.1, 3)), () => {}),
    front('blt', line(P(106.2, 0), P(106.2, -10)), [[99, C.brick]], run(6, 11.15, 3.04).map(y => wide(2.2, 1.5, y, 1.9, 1)), () => {}),
    front('blw', west, [[99, C.brick]], flat.flatMap(s => [8.0, 10.9, 13.85, 16.8].map(y => wide(s, 4.1, y, 2.25, 4))), (t, F) => balconies(t, F, run(19, 0.28, (F.len - 0.56) / 18), [10.65, 13.6, 16.55, 19.6], [PODIUM, 19.6], 1.9)),
    front('blv', upper, [[99, C.brick]], flat.flatMap(s => [19.9, 22.85].map(y => wide(s, 3.6, y, 2.2, 4))), (t, F) => longBand(t, F, 0, F.len, TERRACE - 0.25, TERRACE + 0.1, 0.5, C.white)),
    front('blx', line(P(98.7, -15.4), P(7.5, -15.4)), [[99, C.brick]], flat.map(s => wide(s, 3.4, 25.8, 2.2, 4)), () => {}),
    front('blp', pod, [[99, C.brick]], run(46, 3.2, 2.05).flatMap(s => [wide(s, 0.75, 4.3, 2.5, 1), wide(s, 0.75, 2.6, 1.2, 1)]), (t, F) => {
      longBand(t, F, 0, F.len, 10.1, 10.5, 0.02, C.brick); for (const s of run(20, 0.4, (F.len - 0.8) / 19)) slab(t, F.f, s, PODIUM, 0.75, 2.45, 0.42, C.brick, -0.4); longBand(t, F, 0, F.len, PODIUM, 8.3, 0.02, C.brick);
    }),
    front('blwc', ww, [[99, C.brick]], run(10, ww.L / 20, ww.L / 10).flatMap(s => [5.4, ...wRows].map(y => wide(s, 3.25, y, 2.2, 3))), (t, F) => { for (const y of [5.4, ...wRows, 25.9]) longBand(t, F, 0, F.len, y - 0.65, y - 0.1, 0.5, C.white); for (const s of run(11, 0.25, (F.len - 0.5) / 10)) slab(t, F.f, s, 5, 0.42, 20.5, 0.42, C.brick, 0); }),
    // the bend's court side, beside and over the west wing's roof: no photo shows it, so it repeats the court's windows
    front('blwj', line([-33.4, -3.1], [-21.0, -0.7]), [[99, C.brick]], [...northRows.map(y => wide(2.4, 2.8, y - 0.35, 2.3, 3)), ...[6.4, 10.2].map(s => wide(s, 2.8, 28.1, 2.1, 3))], () => {}),
    front('blwo', wo, [[99, C.brick]], run(7, wo.L / 14, wo.L / 7).flatMap(s => wRows.map(y => wide(s, 3.6, y, 2.0, 4))), () => {}),
    front('blwe', we, [[99, C.brick]], [...wRows.map(y => wide(9.6, 0.75, y, 1.9, 1)), ...wRows.map(y => wide(3.6, 3.6, y - 0.2, 2.25, 3)), ...[2.2, 5.9, 9.6].map(s => wide(s, 2.9, 2.5, 1.6, 3))], (t, F) => { balconies(t, F, [1.5, 5.7], wRows.map(y => y - 0.2), [4.9, 25.4], 1.6, C.deck); longBand(t, F, 0, F.len, 4.3, 4.85, 0.06, C.deck); }),
  ];
  raiseBoxes(b, source, joinShells(bodies(roofs)), fronts, {wall: C.brick, roof: C.roof, ledge: C.deck, frame: C.frame}, () => true);
  // columns and ceiling of the colonnade
  const G = {f: {origin: N.A, tangent: N.U, n: N.N}, len: N.L} as unknown as FR;
  for (const s of run(8, 0.45, 5.35)) for (const d of [-0.9, -14.9]) if (d > -5 || s > STRIP[0]) slab(b, G.f, s, 4, 0.75, SOFFIT - 4, 0.75, C.deck, d);
  for (const [k, q] of BEND.entries()) if (k < 4) { const L = line(q, BEND[k + 1]); slab(b, {origin: L.A, tangent: L.U, n: L.N}, L.L * 0.5, 4.6, 0.75, SOFFIT - 4.6, 0.75, C.deck, -1); }
  for (const [ring, y] of [[UPPER, SOFFIT], [[Q(STRIP[0], -12.8), Q(STRIP[1], -12.8), Q(STRIP[1], -15.6), Q(STRIP[0], -15.6)], SOFFIT]] as [P2[], number][])
    put(b, {origin: [0, 0], tangent: [1, 0], n: [0, 1]}, new T.ExtrudeGeometry(new T.Shape(ring.map(p => new T.Vector2(p[0], p[1]))), {depth: 0.12, bevelEnabled: false}).rotateX(Math.PI / 2), 0, y + 0.06, 0, C.deck);
}
