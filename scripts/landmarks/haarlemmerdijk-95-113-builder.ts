import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, type Front, type P2} from './hand-block-kit';
import {faceWindow, front, windowKinds} from './canal-monument-row-kit';
import {archBand, at, dormer, ironRail, quayRow, type RowSource} from './quay-row-kit';
import {behindGable, eaves, hipBoxes, lump, raiseBoxes, saddle, sides, type HipBox} from './hip-block-kit';
import {halfGable, hoist, openRows, shopBays, shopWood, steppedEaves, trimRows, type Row, type ShopFloor} from './corner-house-kit';
import source from './haarlemmerdijk-95-113-footprints.json';

/**
 * Haarlemmerdijk 95-113, up to the corner with its side street. From the left: a grey-brown house under a tall white cornice, a brown one with
 * cream windows, the double-gabled brick building of about 1910 with its bow window, a red infill with a glazed stair tower, two black shop
 * houses, a low brown one and the brown corner house under dark tiles. Measured on straightened municipal panoramas of 2018 to 2022,
 * roofs from the national height scan; the court side is on no photo.
 */
const C = {grey: 'greyBrick', brown: 'brick', red: 'red', black: 'bronze', white: 'white', cream: 'sandstone', wine: 'pink', steel: 'concrete', roof: 'slate', frame: 'frame', dark: 'dark', pale: 'ochre'} as const satisfies Record<string, Col>;
const {SASH, DOOR, SHOP} = windowKinds(C.frame, C.dark), GREY = windowKinds(C.steel, C.dark).SASH;
type V2 = [number, number];
/** Where each house ends along the street. */
const X = [0, 5.0, 11.0, 21.3, 26.3, 28.9, 33.3, 37.65, 41.9];

/** The foot under the houses and the court behind them: along the street from, to, behind the front from, to. */
const FOOT = [[0.02, 41.88, 0.05, 13], [41.92, 46.15, 0.05, 11.58], [-0.0, 28.88, 13, 20.38], [37.82, 41.78, 13, 17.08], [-1.38, 5.48, 20.38, 21.28], [5.52, 13.28, 20.38, 22.38], [21.52, 28.88, 20.38, 22.58], [-6.98, -0.02, 15.62, 19.88]] as const;

export function buildHaarlemmerdijk95113(b: BuildingTools) {
  const raw = source as unknown as RowSource & {outline: P2[]}, {P} = quayRow({...raw, nativeRings: []}, raw.outline[0], raw.outline[1]), W = Math.hypot(raw.outline[1][0] - raw.outline[0][0], raw.outline[1][1] - raw.outline[0][1]);
  const e = [...X, W], box = (k: number, back: number, levels: HipBox['levels']): HipBox => ({s: [e[k] + (k ? 0.02 : 0), e[k + 1]], d: [0, -back], levels}), wd = (k: number) => e[k + 1] - e[k] - (k ? 0.02 : 0), flat = (y: number): HipBox['levels'] => [{y, in: [0, 0, 0, 0]}];
  const boxes = [box(0, 13, flat(14.6)), box(1, 13, flat(14.0)), box(2, 13, [{y: 12.1, in: [0, 0, 0, 0]}, {y: 13.9, in: [2.6, 0, 2.6, 0]}]), box(3, 13, flat(12.35)), box(4, 13, flat(13.9)), box(5, 13, saddle(11.0, 12.9, 3.2)), box(6, 13, flat(11.9)), box(7, 9, flat(9.65)), box(8, 11.6, [{y: 9.75, in: [0, 0, 0, 0]}, {y: 12.6, in: [2.4, wd(8) / 2 - 0.05, 0, wd(8) / 2 - 0.05]}])];
  // behind them the low parts round the court of the Vinkenstraat, one storey under a flat deck with a raised strip;
  // the ground there lies 1.5 m under the dike in front, so everything stands on a foot of that height (`FOOT`)
  const low = (s0: number, s1: number, d0: number, d1: number, y: number): HipBox => ({s: [s0, s1], d: [-d0, -d1], levels: flat(y - 1.5)});
  boxes.push(low(0, 5.98, 13.02, 18.0, 4.4), low(6.0, 28.9, 13.02, 15.8, 6.7), low(6.0, 28.9, 15.82, 20.4, 3.1), low(-1.4, 5.48, 18.02, 21.3, 3.0), low(5.5, 13.3, 20.42, 22.4, 3.1), low(21.5, 28.9, 20.42, 22.6, 3.1), low(-7.0, -0.02, 15.6, 19.9, 2.95), low(37.8, 41.8, 9.02, 17.1, 4.9));
  const L = boxes.map(q => sides(P, q)[0]), side = sides(P, boxes[8])[1], dorm = {trim: C.white, frame: C.frame, dark: C.dark};
  const fine = SASH(3, 4), old = SASH(2, 2, {edge: 0.1}), fronts: Front[] = [], add = (k: number, S: ShopFloor, wall: Col, rows: Row[], extra: Front['extra'], trim: Col = C.cream, solid: V2[] = [], more: Parameters<typeof front>[3] = [], tw = 0.1) =>
    fronts.push(front(`hd${k}`, L[k], [[S.top, S.c], [99, wall]], [...openRows(rows), ...shopBays(S), ...more], (t, F) => { shopWood(t, F, S, solid); trimRows(t, F, rows, trim, tw); extra!(t, F); }));
  const three = (w: number, c: number, ys: V2[], o: Row['o'], trim: Row['trim'] = 'case', head?: number): Row[] => ys.map(y => ({s: [c - w, c, c + w], w: 1.13, y, o, trim, ...(head ? {head} : {})}));
  // 95: grey-brown, dark windows, a tall white cornice
  add(0, {bays: [[0.3, 4.7]], top: 4.55, c: C.cream, y: [0.12, 3.5]}, C.grey, three(1.55, 2.5, [[5.7, 7.6], [8.35, 9.85], [10.35, 11.85]], GREY(1, 2, {edge: 0.08}), 'sill'), (t, F) => { for (const [s0, s1, d0, d1] of FOOT) slab(t, F.f, (s0 + s1) / 2, -1.9, s1 - s0, 1.9, d1 - d0, C.brown, -d1); longBand(t, F, 0, F.len, 12.15, 13.3, 0.08, C.white); longBand(t, F, 0, F.len, 12.75, 12.9, 0.16, C.white); eaves(t, F, 13.3, 14.7, 0.6, C.pale); for (let s = 0.25; s < F.len; s += 0.5) slab(t, F.f, s, 13.45, 0.16, 0.7, 0.3, C.pale, 0); }, C.grey);
  // 97: cream windows and a curved cream head
  add(1, {bays: [[0.35, 3.6]], top: 4.0, c: C.cream, y: [0.12, 3.4]}, C.brown, three(1.75, 3.0, [[4.4, 6.05], [7.1, 8.75], [9.2, 10.8], [11.45, 12.55]], old, 'case', 0.1), (t, F) => {
    longBand(t, F, 0, F.len, 12.95, 13.12, 0.16, C.cream); const m = F.len / 2; poly(t, F.f, m, 13.1, [[-m, 0], [m, 0], [m, 0.8], [m - 0.7, 1.1], [1.4, 1.35], [0.9, 1.75], [-0.9, 1.75], [-1.4, 1.35], [-m + 0.7, 1.1], [-m, 0.8]], 0.3, C.cream, -0.2); longBand(t, F, 0, F.len, 13.72, 13.92, 0.36, C.cream); lump(t, F, m, 14.3, 0.4, 0.3, 0.12, C.cream, 0.1); hoist(t, F, m, 14.4, C.cream, 1.0);
  }, C.cream, [[4.2, 5.4]], [at(4.8, 1.1, [0.12, 3.3], DOOR(2.4))], 0.14);
  // 99-101: two pointed gables with a flat middle and a bow window
  const w2 = wd(2), m = w2 / 2, gx = [1.85, w2 - 1.85], cols = [1.15, 2.6, w2 - 2.6, w2 - 1.15];
  add(2, {bays: [[1.35, 3.3], [3.6, 6.7], [7.0, w2 - 0.35]], top: 4.35, c: C.grey, y: [0.12, 3.5]}, C.brown, [{s: cols, w: 1.2, y: [5.3, 7.25], o: SASH(2, 1, {bars: [1.35], edge: 0.09}), trim: 'sill'}, {s: [...cols, m - 1.0, m, m + 1.0], w: 0.98, y: [8.95, 10.75], o: SASH(2, 1, {bars: [1.25], edge: 0.08}), trim: 'sill'}], (t, F) => {
    for (const s of gx) {
      halfGable(t, F, s, 11.2, [[1.82, 0], [1.82, 0.75], [1.5, 0.95], [0.18, 3.3], [0, 3.3]], C.brown, {c: C.cream, w: 0.1, from: 2}, 0.5); poly(t, F.f, s, 12.1, [[-1.6, 0], [1.6, 0], [0, 2.1]], 3.2, C.roof, -3.6);
      faceWindow(t, F, s, 11.55, 1.25, 1.2, 0.05, {frame: C.frame, dark: C.dark}); for (const x of [-0.2, 0.2]) slab(t, F.f, s + x, 11.65, 0.05, 1.2, 0.04, C.frame, 0.14); longBand(t, F, s - 0.8, s + 0.8, 11.3, 11.42, 0.12, C.cream); longBand(t, F, s - 1.2, s + 1.2, 7.65, 7.95, 0.05, C.grey); longBand(t, F, s - 1.2, s + 1.2, 8.15, 8.3, 0.05, C.grey); hoist(t, F, s, 13.85, C.cream, 1.0);
    }
    steppedEaves(t, F, [[11.45, 11.8, 0.14], [11.8, 12.15, 0.42]], C.white, [0, 0], 3.75, w2 - 3.75); dormer(t, F, m, 12.1, 0.9, 0.7, {trim: C.cream, frame: C.frame, dark: C.dark}, {round: true, out: 0, deep: 1.6});
    // the bow: five flat faces round, a brick foot, a frieze and a lead cap
    const N = 5, r = 1.72, bow = (h: number, y: number, c: Col, q: number) => poly(t, F.f, m, y, [[-q, 0], [q, 0], [q, h], [-q, h]], 0.42, c, 0);
    bow(0.95, 4.75, C.brown, r); bow(2.0, 5.7, C.dark, r - 0.06); bow(0.85, 7.7, C.brown, r); for (const [y0, h, c] of [[4.9, 0.8, C.brown], [5.7, 2.0, C.dark], [7.7, 0.8, C.brown], [5.62, 0.1, C.cream], [7.62, 0.1, C.cream], [8.45, 0.14, C.cream]] as [number, number, Col][]) slab(t, F.f, m, y0, 2 * r - 0.9, h, 0.34, c, 0.42);
    for (let k = 0; k <= N; k++) slab(t, F.f, m - (r - 0.5) + (2 * r - 1) * k / N, 5.7, 0.09, 2.0, 0.38, C.frame, 0.42); slab(t, F.f, m, 7.1, 2 * r - 0.9, 0.08, 0.38, C.frame, 0.42); for (const q of [-1, 1]) { slab(t, F.f, m + q * (r - 0.12), 5.7, 0.12, 2.0, 0.47, C.frame, 0); slab(t, F.f, m + q * (r - 0.45), 5.7, 0.1, 2.0, 0.47, C.frame, 0); }
  }, C.cream, [[0.3, 1.15]], [at(0.72, 0.8, [0.12, 3.3], DOOR(2.4))], 0.05);
  // 103-105: red infill with French windows behind glass rails, and its stair tower
  const w3 = wd(3); add(3, {bays: [[0.3, w3 - 0.3]], top: 4.1, c: C.grey, y: [0.12, 3.6]}, C.red, ([[4.55, 6.5], [6.95, 8.8], [9.2, 11.0]] as V2[]).map(y => ({s: [1.55, w3 - 1.4], w: 1.5, y, o: GREY(2, 1, {edge: 0.1, bar: 0.1}), trim: 'case'})), (t, F) => {
    for (const y of [4.55, 6.95, 9.2]) for (const s of [1.55, w3 - 1.4]) { slab(t, F.f, s, y + 0.8, 1.6, 0.06, 0.05, C.steel, 0.1); slab(t, F.f, s, y + 0.35, 1.6, 0.05, 0.05, C.steel, 0.1); } longBand(t, F, 0, F.len, 11.3, 11.9, 0.08, C.white); steppedEaves(t, F, [[11.9, 12.15, 0.24], [12.15, 12.45, 0.45]], C.white);
  }, C.white, [], [], 0.06);
  const w4 = wd(4), lights = ([[0.15, 1.75], [1.95, 3.6], [3.85, 5.5], [5.7, 7.35], [7.55, 9.2], [9.4, 11.05], [11.25, 12.4], [12.55, 13.6]] as V2[]).flatMap(y => [0.75, w4 - 0.75].map(s => at(s, 1.02, y, SHOP(1, [], C.steel))));
  fronts.push(front('hd4', L[4], [[99, C.steel]], lights, (t, F) => { for (const s of [0.09, F.len / 2, F.len - 0.09]) slab(t, F.f, s, 0, 0.12, 13.9, 0.1, C.steel, 0); for (const y of [3.7, 7.45, 11.15, 13.7]) longBand(t, F, 0, F.len, y, y + 0.14, 0.13, C.steel); }));
  // 107 and 109: black shop houses, one with a dormer, one under a tall white cornice
  const w5 = wd(5); add(5, {bays: [[0.35, w5 - 0.4]], top: 4.0, c: C.wine, y: [0.12, 3.4]}, C.black, three(1.36, w5 / 2, [[4.35, 6.1], [7.1, 8.85]], fine, 'case', 0.12), (t, F) => { for (const s of [0.12, F.len - 0.12]) { slab(t, F.f, s, 0, 0.24, 3.85, 0.2, C.cream, 0); lump(t, F, s, 3.6, 0.16, 0.28, 0.3, C.cream); } longBand(t, F, 0, F.len, 9.55, 9.75, 0.12, C.cream); longBand(t, F, 0, F.len, 9.75, 10.4, 0.06, C.cream); steppedEaves(t, F, [[10.4, 10.7, 0.24], [10.7, 11.05, 0.46]], C.cream); for (const s of [0.15, F.len / 2, F.len - 0.15]) slab(t, F.f, s, 9.75, 0.24, 0.65, 0.16, C.cream, 0); dormer(t, F, 2.15, 11.0, 1.05, 1.15, {...dorm, trim: C.cream}, {out: -0.1, deep: 1.8}); hoist(t, F, 2.15, 12.2, C.black, 0.9); }, C.cream, [], [], 0.12);
  const w6 = wd(6); add(6, {bays: [[0.3, 2.7]], top: 4.65, c: C.wine, y: [0.12, 3.75]}, C.black, [{s: [0.85, 2.15, 3.45], w: 0.92, y: [5.3, 7.2], o: fine, trim: 'case'}, {s: [0.85, 2.15, 3.45], w: 0.86, y: [7.9, 9.05], o: SASH(3, 2), trim: 'case'}], (t, F) => { slab(t, F.f, 3.45, 0.15, 1.15, 3.7, 0.08, C.wine, 0); for (const x of [-0.28, 0.28]) slab(t, F.f, 3.45 + x, 0.4, 0.42, 3.2, 0.05, C.wine, 0.08); poly(t, F.f, 2.15, 4.7, [[-0.7, 0], [0.7, 0], [0.55, 0.3], [0, 0.48], [-0.55, 0.3]], 0.12, C.cream, 0); longBand(t, F, 0, F.len, 9.7, 9.85, 0.14, C.white); longBand(t, F, 0, F.len, 9.85, 10.95, 0.07, C.white); poly(t, F.f, 2.15, 10.35, Array.from({length: 10}, (_, k): V2 => [0.42 * Math.cos(k * Math.PI / 5), 0.15 * Math.sin(k * Math.PI / 5)]), 0.03, C.black, 0.07); steppedEaves(t, F, [[10.95, 11.3, 0.24], [11.3, 11.65, 0.42], [11.65, 11.95, 0.6]], C.white); }, C.white, [[2.9, 4.05]], [], 0.08);
  // 111: low, two windows wide
  add(7, {bays: [[1.45, 3.85]], top: 3.75, c: C.cream, y: [0.12, 3.05]}, C.brown, ([[4.3, 5.95], [6.5, 7.75]] as V2[]).map(y => ({s: [1.3, 2.97], w: 1.08, y, o: GREY(1, 1, {edge: 0.1}), trim: 'case'})), (t, F) => { longBand(t, F, 0, F.len, 8.35, 8.85, 0.07, C.white); longBand(t, F, 0, F.len, 8.55, 8.65, 0.14, C.white); steppedEaves(t, F, [[8.85, 9.2, 0.24], [9.2, 9.7, 0.46]], C.pale); }, C.cream, [[0.35, 1.2]], [at(0.78, 0.8, [0.12, 2.95], DOOR(2.2))], 0.05);
  // 113: the corner house, tiles round the corner
  const w8 = wd(8), shop: ShopFloor = {bays: [[0.35, w8 - 0.4]], top: 3.55, c: C.pale, y: [0.12, 3.2]}, turn: V2 = [0, 1], tall = (n: number) => GREY(n, 1, {edge: 0.09, bar: 0.09});
  add(8, shop, C.brown, [{s: [2.15], w: 2.6, y: [3.65, 5.75], o: tall(3)}, {s: [2.15], w: 1.75, y: [6.3, 8.35], o: tall(2)}], (t, F) => { for (const [s, w, y] of [[2.15, 2.7, 3.65], [2.15, 1.85, 6.3]]) ironRail(t, F, s, w, y, 0.65, C.black, 0.14); steppedEaves(t, F, [[9.2, 9.45, 0.24], [9.45, 9.8, 0.5]], C.white, turn); dormer(t, F, 1.9, 9.85, 1.15, 1.15, dorm, {flat: true, out: -0.35, deep: 1.7}); });
  const sideShop: ShopFloor = {bays: [[0.4, 4.4]], top: 3.55, c: C.pale, y: [0.12, 3.2], t: [0, 4.7]}, sRows: Row[] = [{s: [1.5, 4.4, 7.1, 9.8], w: 0.98, y: [6.95, 8.35], o: tall(2)}, {s: [2.0, 5.95], w: 1.85, y: [4.5, 5.85], o: tall(3)}, {s: [9.8], w: 0.95, y: [4.5, 5.85], o: tall(2)}];
  fronts.push(front('hd9', side, [[99, C.brown]], [...openRows(sRows), ...shopBays(sideShop), at(9.35, 0.95, [0.95, 3.1], SHOP(1, [1.5])), at(10.35, 0.95, [0.12, 3.1], DOOR(2.2))], (t, F) => {
    shopWood(t, F, sideShop); trimRows(t, F, sRows.map(r => ({...r, trim: 'case' as const})), C.steel, 0.05); slab(t, F.f, 5.95, 1.7, 1.95, 1.7, 0.09, C.cream, 0); longBand(t, F, 4.85, 7.1, 3.5, 3.72, 0.4, C.dark); for (const x of [8.8, 9.86, 10.9]) slab(t, F.f, x, 0.12, 0.09, 3.1, 0.07, C.cream, 0); slab(t, F.f, 9.85, 3.12, 2.2, 0.12, 0.08, C.cream, 0);
    longBand(t, F, 0, F.len, 8.72, 8.84, 0.05, C.grey); steppedEaves(t, F, [[9.2, 9.45, 0.24], [9.45, 9.8, 0.5]], C.white, [1, 0]); for (const s of [4.4, 7.1, 9.6]) dormer(t, F, s, 9.95, 1.25, 1.15, {trim: C.pale, frame: C.steel, dark: C.black}, {flat: true, out: -0.35, deep: 1.7});
  }));
  raiseBoxes(b, raw, hipBoxes(P, boxes), fronts, {wall: C.brown, roof: C.roof, ledge: C.pale, frame: C.frame, walls: [C.grey, C.brown, C.brown, C.red, C.steel, C.black, C.black, C.brown, C.brown, ...boxes.slice(9).map(() => C.brown)]}, w => Math.abs(w.n[0] * L[0].N[0] + w.n[1] * L[0].N[1]) < 0.7);
}
