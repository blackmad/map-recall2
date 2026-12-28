import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type P2, type Win} from './hand-block-kit';
import {faceWindow, front, line, windowKinds} from './canal-monument-row-kit';
import {at, dormer, ironRail} from './quay-row-kit';
import {hippedPrism, raiseBoxes} from './hip-block-kit';
import {halfGable, hoist, neckHalf, openRows, shopBays, shopWood, steppedEaves, trimRows, type Row, type ShopFloor} from './corner-house-kit';
import source from './nieuwendijk-1-footprints.json';

/**
 * Nieuwendijk 1, the corner house at the Singel lock: a narrow brown brick front with a neck gable on the Nieuwendijk and a long side painted
 * near black, with white windows, two small oval lights, a raised door and a low cellar shop. Measured on straightened municipal panoramas
 * of 2021 and 2023, the roof from the national height scan.
 */
const C = {brick: 'brick', black: 'bronze', cream: 'sandstone', roof: 'slate', frame: 'frame', dark: 'dark', iron: 'iron', leaf: 'green'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
const EAVES = 12.55;
/** A small oval light in a white ring. */
function oval(t: BuildingTools, F: FR, s: number, y: number) {
  const ring = (r: number, q: number): V2[] => Array.from({length: 14}, (_, k) => [r * Math.cos(k * Math.PI / 7), q * Math.sin(k * Math.PI / 7)]);
  poly(t, F.f, s, y, ring(0.27, 0.36), 0.07, C.frame, 0); poly(t, F.f, s, y, ring(0.16, 0.25), 0.03, C.dark, 0.07);
}

export function buildNieuwendijk1(b: BuildingTools) {
  const ring = source.outline as P2[], side = line(ring[0], ring[1]), street = line(ring[1], ring[2]), W = street.L;
  // ---- the long side on the lock
  const sash = SASH(4, 4), sRows: Row[] = [{s: [0.95, 3.0, 9.15], w: 1.42, y: [8.85, 10.65], o: sash, trim: 'case'}, {s: [0.95, 3.0], w: 1.42, y: [6.0, 7.95], o: sash, trim: 'case'}, {s: [9.15], w: 1.36, y: [5.75, 8.15], o: SASH(4, 6), trim: 'case'}, {s: [0.95, 3.0], w: 1.42, y: [3.25, 4.95], o: sash, trim: 'case'}];
  const cellar: ShopFloor = {bays: [], top: 1.95, c: C.cream, y: [0.12, 1.7], proj: 0.1, t: [1.6, 5.3]}, door = at(5.95, 0.86, [1.35, 3.35], DOOR(1.55));
  const low: Win[] = [at(0.75, 1.5, [0.75, 2.2], SASH(3, 2)), at(2.45, 1.4, [0.35, 1.68], SASH(2, 1)), at(3.75, 0.95, [0.35, 1.68], SASH(1, 1)), at(4.75, 0.85, [0.05, 1.68], DOOR())];
  const pui: Win[] = [at(9.2, 1.1, [3.55, 5.05], SASH(3, 3)), at(9.2, 1.1, [0.75, 3.3], SASH(1, 1))];
  // ---- the gable front
  const cols = [0.85, W / 2, W - 0.85], g: Row[] = [{s: cols, w: 1.15, y: [5.6, 7.15], o: SASH(4, 4), trim: 'case'}, {s: cols, w: 1.12, y: [7.95, 9.35], o: SASH(4, 4), trim: 'case'}, {s: [W / 2], w: 1.2, y: [10.15, 11.4], o: SASH(4, 4), trim: 'case'}];
  const shop: ShopFloor = {bays: [[0.35, W - 0.35]], top: 5.35, c: C.cream, y: [0.12, 3.45], deep: 1.6};
  const fronts = [
    front('ndz', side, [[99, C.black]], [...openRows(sRows), door, ...low, ...pui], (t, F) => {
      trimRows(t, F, sRows, C.frame, 0.11); shopWood(t, F, cellar, [[1.74, 3.16], [3.27, 4.23], [4.32, 5.18]]); oval(t, F, 5.1, 9.65); oval(t, F, 5.1, 6.55); slab(t, F.f, 5.1, 3.6, 0.42, 0.42, 0.05, C.frame, 0); slab(t, F.f, 5.1, 3.68, 0.26, 0.26, 0.03, C.dark, 0.05);
      for (const x of [-0.5, 0.5]) slab(t, F.f, 5.95 + x, 1.35, 0.12, 2.12, 0.06, C.frame, 0); slab(t, F.f, 5.95, 3.35, 1.12, 0.14, 0.07, C.frame, 0);
      for (let k = 0; k < 5; k++) slab(t, F.f, 5.95 + (k ? 0.55 + (k - 0.5) * 0.28 : 0), 0, k ? 0.28 : 1.1, 1.3 - k * 0.24, 0.9, C.iron, 0); ironRail(t, F, 5.95, 1.1, 1.3, 0.85, C.iron, 0.85);
      // the shop floor's cream end, one bay round the corner
      for (const x of [8.5, 9.88]) slab(t, F.f, x, 0, 0.24, 5.2, 0.12, C.cream, 0); longBand(t, F, 8.38, F.len, 5.18, 5.36, 0.2, C.cream); longBand(t, F, 8.38, F.len, 5.36, 5.5, 0.34, C.cream); slab(t, F.f, 9.2, 3.3, 1.14, 0.25, 0.1, C.cream, 0);
      steppedEaves(t, F, [[11.75, 12.05, 0.1], [12.05, 12.3, 0.24], [12.3, EAVES, 0.42]], C.cream, [0, 0]);
      dormer(t, F, 5.1, 12.7, 1.9, 1.25, {trim: C.cream, frame: C.frame, dark: C.dark}, {out: -0.25, lights: 2, deep: 2});
    }),
    front('ndg', street, [[5.35, C.cream], [99, C.brick]], [...openRows(g), ...shopBays(shop), ...[0.98, W / 2, W - 0.98].map(s => at(s, 1.25, [3.75, 4.85], SASH(3, 2)))], (t, F) => {
      shopWood(t, F, {...shop, top: 3.72, proj: 0.1}); longBand(t, F, 0, F.len, 4.95, 5.15, 0.14, C.cream); longBand(t, F, 0, F.len, 5.15, 5.35, 0.3, C.cream); for (const s of [0.14, 1.78, W - 1.78, W - 0.14]) slab(t, F.f, s, 3.72, 0.24, 1.23, 0.1, C.cream, 0);
      trimRows(t, F, g, C.frame, 0.1); halfGable(t, F, W / 2, EAVES, neckHalf(W / 2, 0.15, 1.3, 1.5, 2.9, 0.75), C.brick, {c: C.cream, w: 0.15, from: 1}); longBand(t, F, W / 2 - 1.42, W / 2 + 1.42, 15.2, 15.4, 0.22, C.cream);
      faceWindow(t, F, W / 2, 12.95, 0.85, 1.05, 0.05, {frame: C.frame, dark: C.dark}); hoist(t, F, W / 2, 14.65, C.iron);
    }),
  ];
  raiseBoxes(b, source, hippedPrism(ring, EAVES, 15.7, [2.55, 0.38, 2.55, 0]), fronts, {wall: C.brick, roof: C.roof, ledge: C.cream, frame: C.frame}, () => true);
}
