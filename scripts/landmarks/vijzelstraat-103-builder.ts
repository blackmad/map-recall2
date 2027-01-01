import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Front, type P2, type Win} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import {archBand, at, dormer, quayRow, type RowSource} from './quay-row-kit';
import {hipBoxes, hippedPrism, joinShells, lump, raiseBoxes, type HipBox} from './hip-block-kit';
import {halfGable, hoist, neckHalf, openRows, shopBays, shopWood, steppedEaves, trimRows, type Row, type ShopFloor} from './corner-house-kit';
import source from './vijzelstraat-103-footprints.json';

/**
 * Vijzelstraat 105-111 and the houses behind it on the Kerkstraat, one building in the register: a black house with a cream shop floor, a narrow
 * dark red one with a painted bay, a small black one, the yellow-brown corner house of about 1890 with its green wooden corner turret, and round
 * the corner a brown bell-gabled house and a red one six windows wide. Measured on straightened municipal panoramas of 2018 to 2021,
 * roofs from the national height scan; the court sides are on no photo.
 */
const C = {black: 'bronze', wine: 'pink', yellow: 'brick', brown: 'greyBrick', red: 'red', cream: 'stone', green: 'green', trim: 'sandstone', roof: 'slate', frame: 'frame', dark: 'dark'} as const satisfies Record<string, Col>;
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark), DARK = windowKinds(C.green, C.dark).SASH;
type V2 = [number, number];
const H1 = 5.73, H2 = 9.18, H3 = 12.53, SIDE = 18.69, CH = 1.29, TOP = 16.9;
const F1: V2 = [5.5, 7.55], F2: V2 = [8.7, 11.0], F3: V2 = [12.45, 14.25];

/** Brown stone strings and the heavy bracketed cornice of the corner house. */
function crown(t: BuildingTools, F: FR, t0: number, t1: number, turn: V2, dy = 0) {
  for (const y of [4.85, 8.05, 11.6]) { longBand(t, F, t0, t1, y + dy, y + 0.2 + dy, 0.12, C.trim); longBand(t, F, t0, t1, y + 0.32 + dy, y + 0.4 + dy, 0.06, C.trim); }
  longBand(t, F, t0, t1, 14.75 + dy, 14.95 + dy, 0.12, C.trim); steppedEaves(t, F, [[16.0 + dy, 16.3 + dy, 0.34], [16.3 + dy, 16.6 + dy, 0.56], [16.6 + dy, TOP + 0.05 + dy, 0.78]], C.trim, turn, t0, t1);
  const n = Math.max(1, Math.round((t1 - t0) / 0.85)); for (let k = 0; k < n; k++) slab(t, F.f, t0 + (k + 0.5) * (t1 - t0) / n, 15.2, 0.2, 0.8, 0.32, C.trim, 0);
}
/** Arched brick heads and stone sills of the corner house's windows. */
const heads = (t: BuildingTools, F: FR, ss: number[], w: number) => { for (const s of ss) { archBand(t, F, s, F2[1] - 0.1, w + 0.2, 0.22, C.trim, 0.22, 0.08); slab(t, F.f, s, F1[1] + 0.03, w + 0.24, 0.2, 0.07, C.trim, 0); slab(t, F.f, s, F3[1] + 0.03, w + 0.2, 0.18, 0.07, C.trim, 0); for (const y of [F1, F2, F3]) slab(t, F.f, s, y[0] - 0.14, w + 0.3, 0.14, 0.12, C.trim, 0); } };

export function buildVijzelstraat103(b: BuildingTools) {
  const raw = source as unknown as RowSource & {outline: P2[]}, {P} = quayRow({...raw, nativeRings: []}, raw.outline[0], raw.outline[1]);
  const D5 = -9.6, D6 = -12.8, END = -22.95;
  const boxes: HipBox[] = [
    {s: [0, H1], d: [0, -18.6], levels: [{y: 12.0, in: [0, 0, 0, 0]}, {y: 13.6, in: [0.9, 0, 0.9, 0]}]}, {s: [H1 + 0.02, H2], d: [0, -18.6], levels: [{y: 15.35, in: [0, 0, 0, 0]}]},
    {s: [H2 + 0.02, H3], d: [0, -12.8], levels: [{y: 10.95, in: [0, 0, 0, 0]}, {y: 12.35, in: [0.75, 0, 0.75, 0]}]},
    {s: [H2 + 0.2, SIDE], d: [D5 - 0.02, D6], levels: [{y: 8.7, in: [0, 0, 0, 0]}, {y: 8.7, in: [0, 0.4, 0, 0]}, {y: 10.7, in: [1.52, 0.4, 1.52, 0]}]},
    {s: [H2, SIDE], d: [D6 - 0.02, END], levels: [{y: 15.5, in: [0, 0, 0, 0]}, {y: 16.7, in: [0, 1.0, 0, 0]}]},
  ];
  const corner: P2[] = [P(H3 + 0.02, 0), P(17.42, 0), P(SIDE, -CH), P(SIDE, D5), P(H3 + 0.02, D5)], shell = joinShells(hipBoxes(P, boxes), hippedPrism(corner, TOP, 19.3, [1.5, 1.3, 1.5, 0, 0]));
  const on = (a: number, z: number) => line(P(a, 0), P(z, 0)), round = (a: number, z: number) => line(P(SIDE, a), P(SIDE, z)), sash = SASH(2, 2), fine = SASH(4, 4);
  // ---- Vijzelstraat
  const r1: Row[] = [{s: [0.95, 2.86, 4.78], w: 1.2, y: [4.3, 6.55], o: sash, trim: 'case'}, {s: [0.95, 2.86, 4.78], w: 1.2, y: [7.8, 10.05], o: sash, trim: 'case'}], s1: ShopFloor = {bays: [[0.3, 5.43]], top: 3.95, c: C.cream, y: [0.12, 3.35]};
  const w2 = H2 - H1 - 0.02, m2 = w2 / 2, s2: ShopFloor = {bays: [[0.3, w2 - 0.3]], top: 4.75, c: C.wine, y: [0.12, 3.7]}, r2: Row[] = [{s: [m2 - 0.68, m2 + 0.68], w: 0.95, y: [5.35, 7.1], o: SASH(1, 2), trim: 'sill'}, {s: [m2 - 1.0, m2, m2 + 1.0], w: 0.72, y: [12.3, 14.2], o: SASH(1, 2), head: 0.34}];
  const w3 = H3 - H2 - 0.02, s3: ShopFloor = {bays: [[0.25, w3 - 0.25]], top: 3.7, c: C.cream, y: [0.12, 3.2]}, c3 = [0.82, w3 - 0.82], r3: Row[] = ([[3.95, 5.2], [5.95, 7.35], [8.1, 9.35]] as V2[]).map(y => ({s: c3, w: 1.05, y, o: fine, trim: 'case'}));
  const L4 = on(H3 + 0.02, 17.42), c4 = [1.35, 3.0], s4: ShopFloor = {bays: [[0.35, 4.45]], top: 4.6, c: C.green, y: [0.12, 3.35]}, four = (ss: number[], w: number): Row[] => [F1, F2, F3].map(y => ({s: ss, w, y, o: SASH(1, 2, {bar: 0.09}), ...(y === F2 ? {head: 0.18} : {})}));
  // ---- the side street
  const L5 = round(-CH, D5), sideShop: ShopFloor = {bays: [[0.17, 2.47]], top: 4.6, c: C.green, y: [0.55, 3.7], t: [0, 2.75]}, cs = [5.0, 6.75], rs: Row[] = [...four(cs, 1.3).slice(0, 2), {s: [4.72, 5.88, 7.02], w: 0.85, y: F3, o: SASH(1, 2)}, {s: cs, w: 1.3, y: [1.55, 3.95], o: SASH(2, 2), trim: 'sill'}];
  const G = round(D5 - 0.02, D6), g = G.L / 2, s5: ShopFloor = {bays: [], top: 3.65, c: C.cream, y: [0.12, 3.2]}, r5: Row[] = [{s: [g - 0.78, g + 0.78], w: 1.02, y: [4.35, 6.15], o: SASH(2, 3), trim: 'case'}, {s: [g], w: 1.7, y: [7.05, 8.35], o: SASH(3, 2), trim: 'case'}];
  const K = round(D6 - 0.02, END), step = K.L / 6, c6 = [0, 1, 2, 3, 4, 5].map(k => (k + 0.5) * step + (k < 3 ? 0.1 : -0.1)), r6: Row[] = ([[4.95, 6.95], [8.15, 10.2], [11.25, 12.85]] as V2[]).map(y => ({s: c6, w: 1.16, y, o: SASH(1, 2, {bar: 0.09}), head: 0.14, trim: 'sill'}));
  const p6: V2[] = c6.map(s => [s - 0.58, s + 0.58]), low6: Win[] = c6.map((s, k) => at(s, 1.16, [0.12, 3.7], k === 2 || k === 3 ? SHOP(1, [2.6]) : DOOR(2.6)));
  const fronts: Front[] = [
    front('vz1', on(0, H1), [[99, C.black]], [...openRows(r1), ...shopBays(s1)], (t, F) => {
      shopWood(t, F, s1); trimRows(t, F, r1, C.cream, 0.12); for (const s of [0.95, 2.86, 4.78]) for (const y of [6.75, 10.25]) lump(t, F, s, y + 0.18, 0.15, 0.24, 0.12, C.cream);
      poly(t, F.f, 2.86, 6.7, [[-0.85, 0], [0.85, 0], [0.5, 0.35], [0, 0.6], [-0.5, 0.35]], 0.12, C.cream, 0); for (const x of [-0.82, 0.82]) slab(t, F.f, 2.86 + x, 4.2, 0.16, 2.5, 0.1, C.cream, 0);
      steppedEaves(t, F, [[10.95, 11.5, 0.08], [11.5, 11.75, 0.24], [11.75, 12.05, 0.45]], C.cream); dormer(t, F, 2.86, 12.0, 1.4, 1.35, {trim: C.cream, frame: C.frame, dark: C.dark}, {out: 0.1, deep: 1.6}); hoist(t, F, 2.86, 13.75, C.cream, 1.0);
    }),
    front('vz2', on(H1 + 0.02, H2), [[4.75, C.wine], [99, C.wine]], [...openRows(r2), ...shopBays(s2)], (t, F) => {
      shopWood(t, F, s2); trimRows(t, F, r2, C.trim, 0.08); for (const s of [m2 - 1.0, m2, m2 + 1.0]) archBand(t, F, s, 13.86, 0.9, 0.42, C.trim, 0.12, 0.09);
      // the painted bay on the second storey under its own roof
      poly(t, F.f, m2, 7.45, [[-0.7, 0], [0.7, 0], [1.2, 0.85], [-1.2, 0.85]], 0.55, C.wine, 0); slab(t, F.f, m2, 8.3, 2.4, 0.75, 0.62, C.wine, 0); slab(t, F.f, m2, 9.05, 2.3, 2.2, 0.5, C.dark, 0);
      for (const x of [-1.12, -0.56, 0.56, 1.12]) slab(t, F.f, m2 + x, 9.05, 0.15, 2.2, 0.6, C.wine, 0); slab(t, F.f, m2, 10.5, 2.3, 0.1, 0.58, C.wine, 0); slab(t, F.f, m2, 11.25, 2.5, 0.3, 0.7, C.wine, 0); slab(t, F.f, m2, 11.55, 2.1, 0.3, 0.45, C.wine, 0);
      longBand(t, F, 0, F.len, 7.3, 7.42, 0.1, C.trim); longBand(t, F, 0, F.len, 11.95, 12.1, 0.12, C.trim); steppedEaves(t, F, [[14.55, 14.8, 0.2], [14.8, 15.1, 0.34], [15.1, 15.4, 0.55]], C.wine); const n = 12; for (let k = 0; k < n; k++) slab(t, F.f, (k + 0.5) * F.len / n, 15.4, 0.12, 0.3, 0.08, C.wine, 0.3); for (const s of [0.12, F.len - 0.12]) { slab(t, F.f, s, 15.4, 0.24, 0.5, 0.3, C.wine, 0.1); lump(t, F, s, 16.05, 0.12, 0.2, 0.2, C.wine, 0.15); }
    }),
    front('vz3', on(H2 + 0.02, H3), [[99, C.black]], [...openRows(r3), ...shopBays(s3)], (t, F) => {
      shopWood(t, F, s3); trimRows(t, F, r3, C.cream, 0.09); steppedEaves(t, F, [[9.85, 10.45, 0.07], [10.45, 10.7, 0.22], [10.7, 11.0, 0.42]], C.trim); dormer(t, F, w3 / 2, 10.98, 1.15, 0.95, {trim: C.trim, frame: C.frame, dark: C.dark}, {out: -0.05, deep: 1.3, lights: 2}); hoist(t, F, w3 / 2, 12.1, C.trim, 0.9);
    }),
    front('vz4', L4, [[4.6, C.green], [99, C.yellow]], [...openRows(four(c4, 1.12)), ...shopBays(s4)], (t, F) => {
      shopWood(t, F, s4); heads(t, F, c4, 1.12); crown(t, F, 0, F.len - 0.3, [0, 0]);
      // the brick gable over the two windows
      slab(t, F.f, 2.18, TOP, 2.5, 1.25, 1.0, C.yellow, -0.9); slab(t, F.f, 2.18, TOP + 0.15, 1.0, 1.05, 0.05, C.frame, 0.1); slab(t, F.f, 2.18, TOP + 0.22, 0.8, 0.9, 0.03, C.dark, 0.15); slab(t, F.f, 2.18, TOP + 1.25, 2.1, 0.75, 0.95, C.yellow, -0.87); poly(t, F.f, 2.18, TOP + 2.0, [[-1.25, 0], [1.25, 0], [0, 0.75]], 1.15, C.trim, -0.95); slab(t, F.f, 0.2, TOP, 0.4, 0.9, 0.5, C.yellow, -0.4);
    }),
    front('vzc', line(P(17.42, 0), P(SIDE, -CH)), [[4.6, C.green], [99, C.green]], [at(0.9, 1.1, [0.1, 3.4], DOOR(2.5)), ...[F1, F2, F3].map(y => at(0.9, 1.2, y, DARK(2, 2)))], (t, F) => {
      // the wooden turret: glass on three sides, storey by storey, a hipped cap with a spike
      const m = F.len / 2; poly(t, F.f, m, 3.7, [[-0.55, 0], [0.55, 0], [1.02, 1.0], [-1.02, 1.0]], 0.85, C.green, 0);
      for (const [y0, y1] of [[4.7, 5.6], [7.65, 8.75], [11.1, 12.3], [14.5, 17.0]]) slab(t, F.f, m, y0, 2.04, y1 - y0, 0.95, C.green, 0); for (const [y0, y1] of [[5.6, 7.65], [8.75, 11.1], [12.3, 14.5]]) { slab(t, F.f, m, y0, 1.86, y1 - y0, 0.86, C.dark, 0); for (const x of [-0.93, 0, 0.93]) slab(t, F.f, m + x, y0, 0.15, y1 - y0, 0.95, C.green, 0); slab(t, F.f, m, y0 + (y1 - y0) * 0.68, 1.95, 0.09, 0.92, C.green, 0); }
      for (const y of [5.5, 7.6, 11.05, 14.45, 16.9]) slab(t, F.f, m, y, 2.2, 0.14, 1.05, C.green, 0); slab(t, F.f, m, 17.04, 1.9, 0.95, 1.7, C.green, -0.85); for (const x of [-0.55, 0, 0.55]) slab(t, F.f, m + x, 17.2, 0.38, 0.62, 0.03, C.dark, 0.85); slab(t, F.f, m, 17.99, 2.3, 0.16, 2.1, C.green, -1.05);
      for (let k = 0; k < 6; k++) slab(t, F.f, m, 18.15 + k * 0.32, 1.9 - k * 0.32, 0.32, 1.7 - k * 0.28, C.roof, -0.85 + k * 0.14); slab(t, F.f, m, 20.05, 0.1, 1.3, 0.1, C.green, -0.05);
      shopWood(t, F, {bays: [], top: 4.5, c: C.green, y: [0.12, 3.5], proj: 0.1}, [[0.35, 1.45]]);
    }),
    front('vzs', L5, [[99, C.yellow]], [...openRows(rs), ...shopBays(sideShop)], (t, F) => {
      // the side-street window is an open bay the live shop furnishes (it had a roomless side bay, a flat picture)
      shopWood(t, F, sideShop); slab(t, F.f, 1.32, 0, 2.3, 0.5, 0.1, C.green, 0); heads(t, F, cs, 1.3); crown(t, F, 0.35, F.len, [0, 0]); longBand(t, F, 2.75, F.len, 0, 0.9, 0.09, C.trim); for (const y of [1.3, 2.2, 3.1, 4.1]) { longBand(t, F, 2.75, cs[0] - 0.8, y, y + 0.1, 0.05, C.trim); longBand(t, F, cs[1] + 0.8, F.len, y, y + 0.1, 0.05, C.trim); }
      slab(t, F.f, 1.7, 6.05, 1.7, 0.8, 0.08, C.trim, 0); slab(t, F.f, 1.7, 6.18, 1.4, 0.54, 0.05, C.yellow, 0.08); for (const y of [9.6, 12.9]) poly(t, F.f, 1.7, y, [[-0.42, 0], [0, -0.42], [0.42, 0], [0, 0.42]], 0.07, C.trim, 0); slab(t, F.f, 2.85, 0.9, 0.12, 14, 0.12, C.brown, 0);
      for (const [s, w] of [[1.9, 1.2], [5.85, 1.8]]) dormer(t, F, s, TOP, w, 1.35, {trim: C.cream, frame: C.frame, dark: C.dark}, {out: 0.1, deep: 1.7}); hoist(t, F, 5.85, 18.4, C.trim, 1.0);
    }),
    front('vzb', G, [[99, C.brown]], [...openRows(r5), at(0.95, 1.45, [0.6, 3.1], SHOP(2)), at(2.5, 0.95, [0.12, 3.1], DOOR(2.3))], (t, F) => {
      shopWood(t, F, s5, [[0.22, 1.68], [2.02, 2.98]]); trimRows(t, F, r5, C.cream, 0.09); halfGable(t, F, g, 8.7, neckHalf(g, 0.1, 0.72, 1.3, 1.75, 0.5), C.brown, {c: C.cream, w: 0.09, from: 1}); slab(t, F.f, g, 9.0, 0.75, 0.75, 0.05, C.frame, 0.05); slab(t, F.f, g, 9.07, 0.6, 0.6, 0.03, C.dark, 0.1); hoist(t, F, g, 10.35, C.black, 0.9);
    }),
    front('vzr', K, [[4.3, C.cream], [99, C.red]], [...openRows(r6), ...low6], (t, F) => {
      shopWood(t, F, {bays: [], top: 4.35, c: C.cream, y: [0.12, 3.75], foot: C.brown}, p6); trimRows(t, F, r6, C.cream, 0.1); for (const y of [7.25, 10.5]) for (const s of c6) slab(t, F.f, s, y, 0.22, 0.34, 0.09, C.cream, 0);
      for (const y of [7.62, 10.85]) longBand(t, F, 0, F.len, y, y + 0.1, 0.08, C.cream); longBand(t, F, 0, F.len, 13.35, 13.9, 0.07, C.cream); steppedEaves(t, F, [[14.55, 14.85, 0.42], [14.85, 15.2, 0.62], [15.2, 15.6, 0.88]], C.cream); for (const s of [0.12, ...c6.slice(1).map((s, k) => (s + c6[k]) / 2), F.len - 0.12]) { poly(t, F.f, s, 13.2, [[-0.1, 0], [0.1, 0], [0.14, 1.35], [-0.14, 1.35]], 0.42, C.cream, 0); lump(t, F, s, 13.05, 0.12, 0.2, 0.2, C.cream); }
      for (const s of [c6[1], c6[4]]) { dormer(t, F, s, 15.5, 1.8, 1.0, {trim: C.cream, frame: C.cream, dark: C.dark}, {round: true, out: 0.15, deep: 1.6, lights: 2}); hoist(t, F, s, 16.7, C.cream, 1.0); }
    }),
  ];
  const n = line(P(0, 0), P(1, 0)).N, away = (w: {n: P2}) => w.n[0] * n[0] + w.n[1] * n[1];
  raiseBoxes(b, raw, shell, fronts, {wall: C.brown, roof: C.roof, ledge: C.cream, frame: C.frame, walls: [C.black, C.wine, C.black, C.brown, C.red, C.yellow]}, w => away(w) > -0.7);
}
