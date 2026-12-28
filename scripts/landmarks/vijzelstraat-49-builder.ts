import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type P2, type Win} from './hand-block-kit';
import {front, windowKinds} from './canal-monument-row-kit';
import {at, dormer, quayRow, ribbon, type RowSource} from './quay-row-kit';
import {hipBoxes, raiseBoxes, sides, type HipBox} from './hip-block-kit';
import {openRows, shopBays, steppedEaves, trimRows, type Row, type ShopFloor} from './corner-house-kit';
import source from './vijzelstraat-49-footprints.json';

/**
 * Hotel Albus, Vijzelstraat 49: brown brick, paired white windows on four storeys, a middle part that runs up through the round metal roof to a
 * bent cream pediment, and a dark glazed entrance two storeys high. Front measured on a straightened municipal panorama of March 2021,
 * roof heights from the national height scan; the rear is on no photo.
 */
const C = {brick: 'brick', cream: 'sandstone', roof: 'slate', frame: 'frame', dark: 'dark', iron: 'bronze'} as const satisfies Record<string, Col>;
const {SASH, SHOP} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
const EAVES = 18.6, MID: V2 = [3.7, 9.65], TOP = 21.1;

export function buildVijzelstraat49(b: BuildingTools) {
  const raw = source as unknown as RowSource & {outline: P2[]}, {P} = quayRow({...raw, nativeRings: []}, raw.outline[0], raw.outline[1]), W = Math.hypot(raw.outline[1][0] - raw.outline[0][0], raw.outline[1][1] - raw.outline[0][1]);
  const box: HipBox = {s: [0, W], d: [0, -20], levels: [{y: EAVES, in: [0, 0, 0, 0]}, {y: 20.0, in: [0.35, 0.45, 0.35, 0.45]}, {y: 21.2, in: [1.2, 1.4, 1.2, 1.4]}, {y: 21.7, in: [2.4, 2.6, 2.4, 2.6]}, {y: 21.7, in: [4, 2.7, 4, 2.7]}, {y: 24.6, in: [4.6, 2.9, 4.4, 2.9]}]};
  const mids = [4.8, 5.95, 7.4, 8.55], wings = [1.6, 2.78, 10.62, 11.8], pane = SASH(2, 2, {edge: 0.09, bar: 0.06});
  const rows: Row[] = [...([[7.3, 9.1], [10.0, 11.85], [12.7, 14.45]] as V2[]).flatMap((y): Row[] => [{s: mids, w: 1.02, y, o: pane, trim: 'sill'}, {s: wings, w: 0.95, y, o: pane, trim: 'sill'}]), {s: mids, w: 1.02, y: [15.4, 17.25], o: pane, trim: 'sill'}, {s: [2.15, 11.2], w: 1.7, y: [15.85, 17.05], o: SASH(4, 2), trim: 'sill'}, {s: [2.15, 11.2], w: 1.75, y: [4.35, 6.35], o: SASH(4, 2), trim: 'sill'}];
  const shop: ShopFloor = {bays: [[0.65, 3.35], [9.95, 12.65]], top: 3.6, c: C.iron, y: [0.12, 3.35]};
  const hall: Win = at(6.68, 4.9, [0.1, 3.55], SHOP(7, [2.6], C.iron)), over: Win = at(6.68, 4.5, [4.35, 6.25], SHOP(6, [0.95], C.iron));
  raiseBoxes(b, raw, hipBoxes(P, [box]), [front('alb', sides(P, box)[0], [[99, C.brick]], [...openRows(rows), ...shopBays(shop), hall, over], (t: BuildingTools, F: FR) => {
    trimRows(t, F, rows, C.brick, 0.04); longBand(t, F, 0, F.len, 6.72, 6.9, 0.07, C.brick);
    // the wings' cornices, their round dormers and the cream strips over the fourth storey
    for (const [a, z] of [[0, MID[0]], [MID[1], F.len]] as V2[]) { steppedEaves(t, F, [[18.05, 18.3, 0.12], [18.3, 18.5, 0.26], [18.5, EAVES + 0.05, 0.42]], C.cream, [0, 0], a, z); longBand(t, F, a + 0.1, z - 0.1, 15.05, 15.18, 0.08, C.brick); }
    for (const s of [2.25, 11.1]) dormer(t, F, s, 18.75, 1.3, 1.25, {trim: C.cream, frame: C.frame, dark: C.dark}, {round: true, out: -0.15, deep: 1.4});
    // the middle part: a pier of brick through the roof, two wide windows and the bent pediment
    const m = (MID[0] + MID[1]) / 2, w = MID[1] - MID[0];
    slab(t, F.f, m, EAVES, w, TOP - EAVES, 3.6, C.brick, -3.55); for (const s of [m - 1.32, m + 1.32]) { slab(t, F.f, s, 18.72, 1.85, 1.32, 0.06, C.frame, 0.05); for (const x of [-0.56, 0, 0.56]) slab(t, F.f, s + x, 18.82, 0.46, 1.12, 0.03, C.dark, 0.11); slab(t, F.f, s, 18.6, 2.0, 0.12, 0.14, C.brick, 0.05); }
    const arc = (r: number): V2[] => Array.from({length: 11}, (_, k) => [-(w / 2 + 0.1) + (w + 0.2) * k / 10, r * Math.sin(k * Math.PI / 10)]);
    poly(t, F.f, m, TOP, [[-w / 2 - 0.1, 0], [w / 2 + 0.1, 0], ...arc(1.15).slice(1, -1).reverse()], 1.2, C.cream, -1.0); longBand(t, F, MID[0] - 0.12, MID[1] + 0.12, TOP - 0.16, TOP + 0.1, 0.34, C.cream);
    ribbon(t, F, arc(1.0).map(([x, y]): V2 => [m + x, TOP + 0.1 + y]), 0.2, 1.36, C.cream, -1.0); poly(t, F.f, m, TOP + 0.35, [[-0.5, 0], [0.5, 0], [0.62, 1.35], [0.3, 1.6], [-0.3, 1.6], [-0.62, 1.35]], 0.45, C.cream, -0.05); disc(t, F.f, m, TOP + 1.15, 0.38, 0.06, C.iron, 0.4);
    // the entrance: a dark frame two storeys high, a glass canopy, the shield and two arms with lamps
    for (const s of [4.1, 9.26]) slab(t, F.f, s, 0, 0.22, 6.45, 0.12, C.iron, 0); longBand(t, F, 4.0, 9.36, 6.3, 6.5, 0.14, C.iron); longBand(t, F, 4.0, 9.36, 3.6, 4.3, 0.1, C.iron); for (const y of [3.7, 3.95, 4.2]) longBand(t, F, 3.75, 9.6, y, y + 0.05, 0.9, C.iron);
    poly(t, F.f, m, 6.35, [[-0.45, 0.9], [-0.3, 0.1], [0, 0], [0.3, 0.1], [0.45, 0.9]], 0.16, C.cream, 0.05); for (const g of [-1, 1]) { slab(t, F.f, m + g * 3.35, 7.0, 0.09, 0.09, 0.9, C.iron, 0); slab(t, F.f, m + g * 3.35, 6.75, 0.26, 0.3, 0.26, C.iron, 0.78); }
    for (const [a, z] of shop.bays) { longBand(t, F, a - 0.1, z + 0.1, 3.6, 3.95, 0.16, C.cream); for (const x of [a - 0.06, z + 0.06]) slab(t, F.f, x, 0, 0.12, 3.6, 0.1, C.iron, 0); }
  })], {wall: C.brick, roof: C.roof, ledge: C.cream, frame: C.frame}, w => Math.abs(w.n[0] * (P(0, 1)[0] - P(0, 0)[0]) + w.n[1] * (P(0, 1)[1] - P(0, 0)[1])) < 0.7);
}
