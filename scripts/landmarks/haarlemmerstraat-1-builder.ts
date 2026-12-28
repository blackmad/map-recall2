import type {BuildingTools} from './cultural-builders';
import {disc, slab} from './nearbar-kit';
import type {Col} from './modern-front-kit';
import {longBand, type P2} from './hand-block-kit';
import {faceWindow, front, line, windowKinds} from './canal-monument-row-kit';
import {at, dormer, wallAnchors} from './quay-row-kit';
import {hippedPrism, raiseBoxes} from './hip-block-kit';
import {halfGable, hoist, neckHalf, openRows, shopBays, shopWood, steppedEaves, trimRows, type Row, type ShopFloor} from './corner-house-kit';
import source from './haarlemmerstraat-1-footprints.json';

/**
 * Haarlemmerstraat 1, corner of the Singel: orange-brown brick, a neck gable under a white round head on the Haarlemmerstraat, a long low
 * side with white windows and two round lights under a dark tiled roof, and a white shop floor that turns the corner. Measured on
 * straightened municipal panoramas of 2020 and 2023, the roof from the national height scan. The outline's small step in the side is left
 * out: the photos show one straight wall.
 */
const C = {brick: 'brick', white: 'white', roof: 'slate', frame: 'frame', dark: 'dark', iron: 'iron', leaf: 'green'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark);
const EAVES = 9.75, RIDGE = 15.3;

export function buildHaarlemmerstraat1(b: BuildingTools) {
  const ring = source.outline as P2[], side = line(ring[0], ring[1]), street = line(ring[1], ring[2]), W = street.L, mid = W / 2;
  const cols = [mid - 1.8, mid, mid + 1.8], g: Row[] = [{s: cols, w: 1.15, y: [5.1, 6.65], o: SASH(4, 4), trim: 'case'}, {s: cols, w: 1.15, y: [7.55, 9.0], o: SASH(4, 4), trim: 'case'}];
  const shop: ShopFloor = {bays: [[0.4, mid - 0.25], [mid + 0.25, W - 0.4]], top: 4.6, c: C.white, y: [0.12, 3.5], proj: 0.14};
  const sRows: Row[] = [{s: [2.25, 4.05, 7.45], w: 1.08, y: [4.85, 6.3], o: SASH(4, 4), trim: 'case'}, {s: [2.25, 4.05, 7.45], w: 1.08, y: [7.1, 8.55], o: SASH(4, 4), trim: 'case'}, {s: [2.25, 4.05], w: 1.08, y: [2.1, 3.75], o: SASH(4, 4), trim: 'case'}];
  const pui: ShopFloor = {bays: [], top: 4.6, c: C.white, y: [0.12, 3.5], proj: 0.12, t: [7.2, side.L]};
  const fronts = [
    front('hsz', side, [[99, C.brick]], [...openRows(sRows), at(6.25, 0.95, [0.9, 3.7], DOOR(2.1)), at(8.6, 1.9, [0.75, 3.45], SASH(2, 1))], (t, F) => {
      trimRows(t, F, sRows, C.white, 0.1); shopWood(t, F, pui, [[7.62, 9.58]]); for (const y of [6.35, 8.25]) { disc(t, F.f, 5.6, y, 0.36, 0.07, C.white, 0); disc(t, F.f, 5.6, y, 0.25, 0.03, C.dark, 0.07); }
      for (const x of [-0.56, 0.56]) slab(t, F.f, 6.25 + x, 0.9, 0.14, 2.9, 0.07, C.white, 0); slab(t, F.f, 6.25, 3.72, 1.3, 0.2, 0.12, C.white, 0); slab(t, F.f, 6.25, 0, 1.5, 0.45, 0.8, C.iron, 0); slab(t, F.f, 6.25, 0.45, 1.5, 0.42, 0.42, C.iron, 0);
      for (const s of [2.25, 4.05]) slab(t, F.f, s, 0.35, 0.9, 0.7, 0.05, C.white, 0);
      wallAnchors(t, F, [[1.2, 8.7], [3.15, 8.7], [4.95, 8.7], [6.5, 8.7], [8.6, 8.7], [1.2, 6.1], [3.15, 6.1], [6.5, 6.1], [8.6, 6.1]], C.iron, 0.5);
      steppedEaves(t, F, [[9.2, 9.45, 0.12], [9.45, EAVES, 0.32]], C.white); dormer(t, F, 6.9, 10.1, 1.15, 1.05, {trim: C.white, frame: C.frame, dark: C.dark}, {flat: true, out: -0.35, deep: 1.6});
    }),
    front('hsg', street, [[4.6, C.white], [99, C.brick]], [...openRows(g), ...shopBays(shop)], (t, F) => {
      shopWood(t, F, shop); longBand(t, F, 0.2, F.len - 0.2, 4.05, 4.2, 0.13, C.white); trimRows(t, F, g, C.white, 0.1);
      halfGable(t, F, mid, EAVES, neckHalf(mid, 1.25, 1.45, 4.1, 5.35, 0.75), C.brick, {c: C.white, w: 0.14, from: 5}, 0.42); longBand(t, F, mid - 1.6, mid + 1.6, 15.0, 15.2, 0.26, C.white); longBand(t, F, 0, 0.42, 10.95, 11.12, 0.12, C.white); longBand(t, F, F.len - 0.42, F.len, 10.95, 11.12, 0.12, C.white);
      faceWindow(t, F, mid, 9.85, 1.1, 1.35, 0.05, {frame: C.frame, dark: C.dark}); faceWindow(t, F, mid, 12.4, 1.0, 1.0, 0.05, {frame: C.frame, dark: C.dark}); for (const y of [10.55, 11.0]) slab(t, F.f, mid, y - 0.1, 1.1, 0.05, 0.05, C.frame, 0.14);
      for (const g2 of [-1, 1]) { slab(t, F.f, mid + g2 * 1.95, 10.5, 0.5, 0.75, 0.08, C.white, 0.05); disc(t, F.f, mid + g2 * 1.95, 10.95, 0.16, 0.06, C.brick, 0.13); slab(t, F.f, mid + g2 * 1.8, 6.95, 1.1, 0.26, 0.05, C.white, 0); }
      wallAnchors(t, F, [[mid - 0.95, 9.1], [mid + 0.95, 9.1], [mid - 0.95, 6.8], [mid + 0.95, 6.8]], C.iron, 0.5); hoist(t, F, mid, 14.3, C.white, 1.3);
    }),
  ];
  raiseBoxes(b, source, hippedPrism(ring, EAVES, RIDGE, [mid - 0.12, 0.4, mid - 0.12, 0, 0].slice(0, ring.length)), fronts, {wall: C.brick, roof: C.roof, ledge: C.white, frame: C.frame}, () => true);
}
