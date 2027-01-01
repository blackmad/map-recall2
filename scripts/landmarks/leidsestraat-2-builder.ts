import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type P2} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import {at, dormer} from './quay-row-kit';
import {hippedPrism, raiseBoxes} from './hip-block-kit';
import {openRows, shopBays, shopWood, steppedEaves, trimRows, type Row, type ShopFloor} from './corner-house-kit';
import source from './leidsestraat-2-footprints.json';

/**
 * Leidsestraat 2, corner of the Herengracht (1917): grey-brown plaster between ribbed strips, wide white windows, a chamfered corner, a deep
 * hollow eaves and a steep dark roof with one long dormer; the shop floor is painted blue-grey. Measured on straightened municipal
 * panoramas of 2018 to 2023, the roof from the national height scan.
 */
const C = {wall: 'stone', shop: 'greyBrick', white: 'white', roof: 'slate', frame: 'frame', dark: 'dark'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
const YS: V2[] = [[5.6, 7.0], [8.65, 10.2], [11.75, 13.4]], ATTIC: V2 = [15.3, 16.1], EAVES = 17.95, SHOP = 5.2;
const wide = (n: number) => SASH(n, 1, {edge: 0.13, bar: 0.09, bars: [1.0], depth: 0.14, sill: false}), small = (n: number) => SASH(n, 1, {edge: 0.09, bar: 0.08, depth: 0.14, sill: false});
const column = (s: number, w: number, n: number, attic = w * 0.8): Row[] => [...YS.map((y): Row => ({s: [s], w, y, o: wide(n), trim: 'sill'})), {s: [s], w: attic, y: ATTIC, o: small(n)}];

/** The ribbed strips between the windows, the moulding on top of them and the eaves. */
function dress(t: BuildingTools, F: FR, strips: [number, number][], turn: V2, dy = 0) {
  for (const [s, w] of strips) { slab(t, F.f, s, SHOP, w, 13.75 - SHOP, 0.07, C.wall, 0); const n = Math.max(2, Math.round(w / 0.26)); for (let k = 0; k < n; k++) slab(t, F.f, s - w / 2 + (k + 0.5) * w / n, SHOP, w / n * 0.6, 13.75 - SHOP, 0.13, C.wall, 0); }
  longBand(t, F, 0, F.len, 13.75 + dy, 13.95 + dy, 0.16, C.wall); longBand(t, F, 0, F.len, 13.95 + dy, 14.15 + dy, 0.24, C.wall);
  steppedEaves(t, F, [[16.5 + dy, 16.85 + dy, 0.22], [16.85 + dy, 17.2 + dy, 0.45], [17.2 + dy, 17.6 + dy, 0.75], [17.6 + dy, EAVES + dy, 0.95]], [C.wall, C.wall, C.wall, C.white], turn);
}

export function buildLeidsestraat2(b: BuildingTools) {
  const ring = source.outline as P2[], [street, corner, canal] = [0, 1, 2].map(k => line(ring[k], ring[k + 1]));
  const sRows = [...column(1.42, 1.15, 2, 0.7), ...column(4.4, 2.5, 4)], kRows = column(corner.L / 2, 0.72, 1, 0.6), cRows = [...column(2.62, 2.95, 4), ...column(6.95, 2.95, 4), ...column(10.1, 1.2, 2)];
  const sShop: ShopFloor = {bays: [[0.35, 2.45], [2.8, 6.2]], top: SHOP, c: C.shop, y: [0.12, 3.75]}, cShop: ShopFloor = {bays: [[0.45, 4.6], [5.0, 8.7]], top: SHOP, c: C.shop, y: [0.12, 3.75]}, kShop: ShopFloor = {bays: [], top: SHOP, c: C.shop, y: [0.12, 3.75]};
  raiseBoxes(b, source, hippedPrism(ring, EAVES, 22.9, [2.3, 2.1, 2.4, 0, 0]), [
    front('ldl', street, [[SHOP, C.shop], [99, C.wall]], [...openRows(sRows), ...shopBays(sShop)], (t, F) => {
      shopWood(t, F, sShop); trimRows(t, F, sRows, C.white, 0.06); dress(t, F, [[0.3, 0.42], [2.62, 0.75], [6.1, 0.42]], [0, 0.47]); dormer(t, F, 3.0, 18.35, 2.8, 1.35, {trim: C.white, frame: C.frame, dark: C.dark}, {flat: true, lights: 5, out: -0.35, deep: 1.1});
    }),
    front('ldk', corner, [[SHOP, C.shop], [99, C.wall]], [...openRows(kRows), at(corner.L / 2, 1.05, [0.1, 3.3], DOOR(2.5))], (t, F) => {
      shopWood(t, F, kShop, [[corner.L / 2 - 0.53, corner.L / 2 + 0.53]]); trimRows(t, F, kRows, C.white, 0.05); dress(t, F, [], [0.47, 0.47], 0.004);
    }),
    front('ldh', canal, [[SHOP, C.shop], [99, C.wall]], [...openRows(cRows), ...shopBays(cShop), at(9.85, 1.05, [0.1, 3.0], DOOR(2.3))], (t, F) => {
      shopWood(t, F, cShop, [[9.32, 10.38]]); trimRows(t, F, cRows, C.white, 0.06); dress(t, F, [[0.5, 0.6], [4.78, 0.9], [8.95, 0.6], [11.1, 0.4]], [0.47, 0]);
      dormer(t, F, 6.0, 18.6, 6.6, 1.5, {trim: C.white, frame: C.frame, dark: C.dark}, {flat: true, lights: 7, out: -0.45, deep: 2.2});
    }),
  ], {wall: C.wall, roof: C.roof, ledge: C.white, frame: C.frame}, () => true);
}
