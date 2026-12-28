import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, type P2} from './hand-block-kit';
import {faceWindow, front, windowKinds} from './canal-monument-row-kit';
import {archBand, dormer, quayRow, wallAnchors, type RowSource} from './quay-row-kit';
import {behindGable, hipBoxes, raiseBoxes, saddle, sides, type HipBox} from './hip-block-kit';
import {halfGable, hoist, openRows, shopBays, shopWood, stepHalf, steppedEaves, trimRows, type Row, type ShopFloor} from './corner-house-kit';
import source from './utrechtsestraat-54-60-footprints.json';

/**
 * Concerto, Utrechtsestraat 54-60: one record shop behind four old houses. From the left a brown house of the 1880s with stone bands and a pointed
 * gable, a pale brick stepped gable with blue-grey windows, a black house under a white cornice, and a brown one with a wide white
 * dormer, all over one wine-red shop floor. Measured on a straightened municipal panorama of December 2021, roofs from the national
 * height scan; the rear is on no photo.
 */
const C = {brown: 'brick', pale: 'ochre', black: 'bronze', plain: 'greyBrick', white: 'white', stone: 'sandstone', wine: 'pink', blue: 'blue', roof: 'slate', frame: 'frame', dark: 'dark', attic: 'concrete'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), BLUE = windowKinds(C.blue, C.dark).SASH;
type V2 = [number, number];
const X: number[] = [0, 5.05, 11.2, 16.6];

export function buildUtrechtsestraat5460(b: BuildingTools) {
  const raw = source as unknown as RowSource & {outline: P2[]}, {P} = quayRow({...raw, nativeRings: []}, raw.outline[0], raw.outline[1]), W = Math.hypot(raw.outline[1][0] - raw.outline[0][0], raw.outline[1][1] - raw.outline[0][1]);
  const e = [...X, W], g = 0.02, box = (k: number, levels: HipBox['levels']): HipBox => ({s: [e[k] + (k ? g : 0), e[k + 1]], d: [0, -11.6], levels}), wd = (k: number) => e[k + 1] - e[k] - (k ? g : 0);
  const boxes = [box(0, behindGable(11.5, 14.6, wd(0) - 0.1)), box(1, behindGable(11.7, 15.2, wd(1) - 0.1)), box(2, saddle(14.9, 15.7, 3)), box(3, saddle(11.9, 14.9, 3.4))], L = boxes.map(q => sides(P, q)[0]);
  const wins: Row[][] = [
    [{s: [1.45, 3.6], w: 1.85, y: [6.15, 7.9], o: SASH(2, 1, {bars: [1.2], edge: 0.1})}, {s: [1.45, 3.6], w: 1.85, y: [8.85, 10.55], o: SASH(2, 1, {bars: [1.15], edge: 0.1})}],
    [{s: [1.15, 3.08, 5.0], w: 1.25, y: [7.2, 9.55], o: BLUE(3, 3, {edge: 0.13}), trim: 'case'}, {s: [1.35, 4.8], w: 0.85, y: [10.55, 11.6], o: BLUE(1, 1, {edge: 0.12}), trim: 'case'}, {s: [3.08], w: 1.55, y: [10.45, 11.65], o: BLUE(2, 1, {edge: 0.12}), trim: 'case'}],
    ([[5.15, 7.05], [8.05, 10.0], [10.8, 12.2]] as V2[]).map(y => ({s: [1.05, 2.68, 4.3], w: 1.15, y, o: SASH(2, 2, {edge: 0.1}), trim: 'case'})),
    ([[5.15, 7.05], [8.3, 10.15]] as V2[]).map(y => ({s: [0.85, 2.27, 3.7], w: 1.12, y, o: SASH(2, 2, {edge: 0.09}), head: 0.1, trim: 'sill'})),
  ];
  const shops: ShopFloor[] = [{bays: [[0.3, 4.75]], top: 5.75, c: C.wine, y: [0.12, 3.7]}, {bays: [[0.3, 4.0]], top: 6.7, c: C.wine, y: [0.12, 3.7]}, {bays: [[0.3, 3.5]], top: 4.95, c: C.wine, y: [0.12, 3.7]}, {bays: [[0.3, wd(3) - 0.3]], top: 4.95, c: C.wine, y: [0.12, 3.7]}];
  const doors: V2[][] = [[], [[4.45, 5.7]], [[3.95, 5.0]], []];
  raiseBoxes(b, raw, hipBoxes(P, boxes), [
    front('uta', L[0], [[5.75, C.wine], [99, C.brown]], [...openRows(wins[0]), ...shopBays(shops[0])], (t, F) => {
      shopWood(t, F, shops[0]); const m = F.len / 2; longBand(t, F, 0, F.len, 5.75, 5.95, 0.14, C.white);
      for (const y of [6.3, 6.95, 7.6, 9.0, 9.65, 10.3]) for (const [a, z] of [[0, 0.44], [2.42, 2.63], [4.6, F.len]] as V2[]) longBand(t, F, a, z, y, y + 0.17, 0.05, C.stone);
      for (const y of [8.05, 8.45, 10.7]) longBand(t, F, 0, F.len, y, y + 0.12, 0.09, C.stone); longBand(t, F, 0, F.len, 11.2, 11.36, 0.2, C.white); longBand(t, F, 0, F.len, 11.36, 11.52, 0.32, C.white); for (let s = 0.2; s < F.len; s += 0.42) slab(t, F.f, s, 10.98, 0.16, 0.24, 0.16, C.stone, 0);
      halfGable(t, F, m, 11.5, [[m - 0.1, 0], [m - 0.1, 0.5], [m - 0.45, 0.55], [0.55, 3.45], [0.55, 4.0], [0.3, 4.0], [0.3, 4.35], [0, 4.35]], C.brown, {c: C.stone, w: 0.12, from: 2}); faceWindow(t, F, m, 11.65, 1.0, 1.35, 0.05, {frame: C.frame, dark: C.dark}); archBand(t, F, m, 13.2, 1.4, 0.45, C.stone, 0.15, 0.1, 0.05); hoist(t, F, m, 14.6, C.brown, 1.1);
    }),
    front('utb', L[1], [[6.5, C.wine], [99, C.pale]], [...openRows(wins[1]), ...shopBays(shops[1])], (t, F) => {
      shopWood(t, F, shops[1], doors[1]); slab(t, F.f, 5.08, 0.2, 1.2, 3.4, 0.04, C.dark, 0); trimRows(t, F, wins[1], C.blue, 0.07); const m = F.len / 2; for (const s of [1.15, 3.08, 5.0]) archBand(t, F, s, 9.7, 1.45, 0.16, C.plain, 0.2, 0.05);
      halfGable(t, F, m, 11.7, stepHalf(m - 0.12, 0.6, 4.7, 6), C.pale); for (let k = 0; k < 6; k++) { const x = m - 0.12 + (0.6 - m + 0.12) * k / 5, y = 11.7 + 4.7 * (k + 1) / 6; for (const q of k === 5 ? [0] : [-1, 1]) slab(t, F.f, m + q * (x - 0.22), y, k === 5 ? 1.36 : 0.56, 0.09, 0.5, C.white, -0.4); }
      slab(t, F.f, m, 12.95, 1.05, 1.55, 0.05, C.blue, 0.05); slab(t, F.f, m, 13.03, 0.85, 1.4, 0.04, C.dark, 0.1); for (const q of [-1, 1]) slab(t, F.f, m + q * 0.8, 12.95, 0.5, 1.55, 0.06, C.blue, 0.06); wallAnchors(t, F, [[0.35, 9.9], [2.1, 9.9], [4.05, 9.9], [5.8, 9.9], [2.0, 12.3], [4.2, 12.3]], C.black, 0.6);
    }),
    front('utc', L[2], [[4.95, C.wine], [99, C.black]], [...openRows(wins[2]), ...shopBays(shops[2])], (t, F) => {
      shopWood(t, F, shops[2], doors[2]); slab(t, F.f, 4.48, 0.2, 1.0, 3.4, 0.04, C.dark, 0); trimRows(t, F, wins[2], C.white, 0.12); longBand(t, F, 0, F.len, 12.75, 12.9, 0.12, C.white); longBand(t, F, 0, F.len, 12.9, 14.2, 0.06, C.white); steppedEaves(t, F, [[14.2, 14.45, 0.2], [14.45, 14.7, 0.38], [14.7, 14.95, 0.58]], C.white);
    }),
    front('utd', L[3], [[4.95, C.wine], [99, C.plain]], [...openRows(wins[3]), ...shopBays(shops[3])], (t, F) => {
      shopWood(t, F, shops[3]); trimRows(t, F, wins[3], C.stone, 0.06); for (const r of wins[3]) for (const s of r.s) archBand(t, F, s, r.y[1] - 0.04, 1.3, 0.16, C.brown, 0.2, 0.05); longBand(t, F, 0, F.len, 10.75, 11.3, 0.07, C.white); steppedEaves(t, F, [[11.3, 11.6, 0.22], [11.6, 11.95, 0.45]], C.white);
      const m = 2.3; slab(t, F.f, m, 11.95, 2.5, 1.35, 2.2, C.attic, -2.1); poly(t, F.f, m, 11.95, [[-1.75, 0], [-1.25, 0], [-1.25, 1.3], [-1.45, 0.9]], 0.35, C.attic, -0.25); poly(t, F.f, m, 11.95, [[1.25, 0], [1.75, 0], [1.45, 0.9], [1.25, 1.3]], 0.35, C.attic, -0.25); slab(t, F.f, m, 13.3, 2.9, 0.18, 2.4, C.attic, -2.1);
      poly(t, F.f, m, 13.48, Array.from({length: 9}, (_, k): V2 => [1.35 * Math.cos(k * Math.PI / 8), 0.72 * Math.sin(k * Math.PI / 8)]), 0.6, C.attic, -0.4); slab(t, F.f, m, 12.1, 1.3, 1.1, 0.04, C.frame, 0.1); slab(t, F.f, m, 12.18, 1.14, 0.94, 0.03, C.dark, 0.14); hoist(t, F, m, 13.95, C.white, 1.1);
    }),
  ], {wall: C.plain, roof: C.roof, ledge: C.white, frame: C.frame, walls: [C.brown, C.pale, C.black, C.plain]}, w => Math.abs(w.n[0] * L[0].N[0] + w.n[1] * L[0].N[1]) < 0.7);
}
