/**
 * The warehouse row of 1975-1978 on the Archangelkade: eight blocks of about 30 by 50 metres, each stepped ten metres past the one before, with a strip of
 * windows high on the quay side and roller gates at the back; and the three joined halls with projecting window boxes at number 43 to 49. Read from
 * straightened Gemeente Amsterdam panoramas of 2021-2025 (CC BY 4.0) with 3DBAG heights and BAG outlines. Tenants' names and signs are left out.
 */
import type {BuildingTools} from './cultural-builders';
import {beginParts, buildMass, endParts, placer, plot, slab, type Item} from './newbuild-kit';
import {sheet, spread, strip} from './glass-office-parts';
import {along, bay, door, roller, rooflight, shed, windows, type ShedWall} from './shed-parts';
import type {Col, P2} from './modern-front-kit';
import north from './archangelkade-23-31-footprints.json';
import south from './archangelkade-9-21-footprints.json';
import trio from './archangelkade-43-49-footprints.json';

type At = (p: P2) => P2;
type Block = {/** corners: quay side south, street side south, street side north, quay side north */ at: [P2, P2, P2, P2]; c: Col; ribC: Col; /** the short piece of side wall that steps out on the street side (read towards the street) and on the quay side */ street?: Item[]; stub?: Item[];
  east: ShedWall; quay: ShedWall; tower?: boolean};
const TOP = 7.4, STEP = 40.2;
function block(b: BuildingTools, at: At, o: Block) {
  const [sw, se, ne, nw] = o.at, whole = Math.hypot(se[0] - sw[0], se[1] - sw[1]);
  shed(b, at, {ring: [sw, along(sw, se, Math.min(STEP, whole - 5)), se, ne, along(ne, nw, 39.8), nw], top: TOP, c: o.c, rib: 0.75, ribC: o.ribC, all: {coping: [0.22, 0.08, 'slate'], base: [0.4, 'brick']}, walls: {0: 'plain', 1: {items: o.street ?? []}, 2: o.east, 3: 'plain', 4: {items: o.stub ?? []}, 5: o.quay}});
  if (o.tower) { const Q = plot(nw, sw); buildMass(b, at, {ring: slab(Q, 0.02, 4.7, 0.02, 4.2), y0: TOP - 0.02, top: 9.45, c: 'greyBrick', walls: ['plain', 'plain', 'plain', 'plain'].map(() => sheet('greyBrick', [], {copingBack: true, coping: [0.2, 0.06, 'slate']}))}); }
}
/** The quay side: a strip of windows at four metres and a half between dark level sheets, ribbed sheet or brick below. */
const quay = (t0: number, t1: number, low: Col, lowRib: Col, items: Item[], more: Partial<ShedWall> = {}): ShedWall => ({wall: 'greyBrick', zones: [[0.4, 4.1, low]], ribC: lowRib, ribY: [0.42, 4.05], items: [...strip(t0, t1, 4.5, 6, 1.25), ...items], ...more,
  boxes: [[0.05, 29.5, 4.12, 4.3, 0.1, 'slate'], [0.05, 29.5, 6.2, 6.3, 0.08, 'slate'], [0.05, 29.5, 6.65, 6.75, 0.08, 'slate'], ...(more.boxes ?? [])]});

/** ARCHANGELKADE 23 to 31 (panden 0363100012116434, 0363100012094094, 0363100012077383, 0363100012102122 and 0363100012112391). */
export function buildArchangelkade23(_w: number, _d: number, b: BuildingTools) {
  const at = placer(north.anchor); beginParts();
  // number 31, at the head of the row: dark level sheets behind a brick office three storeys high
  const N = plot([-1012.9, 549.7], [-1052.7, 518.8]), L = 50.38, ts = spread(1.7, 48.6, 22);
  buildMass(b, at, {ring: slab(N, 0, L, 0, 5.4), top: 9.5, c: 'brick', walls: [sheet('brick', [[1, 2.4], [3.9, 5.4], [6.6, 8.2]].flatMap(([a, z]) => windows(ts, 1.3, a, z, 1)), {frame: 'dark', edge: 0.1, copingBack: true, coping: [0.2, 0.08, 'slate']}), sheet('greyBrick', [], {copingBack: true, coping: [0.2, 0.08, 'slate']}), sheet('brick', [], {copingBack: true, coping: [0.2, 0.08, 'slate']}), sheet('greyBrick', [], {copingBack: true, coping: [0.2, 0.08, 'slate']})]});
  shed(b, at, {ring: [[-1034.1, 495.1], along([-1034.1, 495.1], [-994.3, 525.7], STEP), [-994.3, 525.7], N(0, 5.4), N(L, 5.4)], top: TOP, c: 'greyBrick', level: 0.6, ribC: 'slate', all: {coping: [0.22, 0.08, 'slate'], base: [0.4, 'brick']}, walls: {0: 'plain', 1: {items: [roller(4.8, 3, 3.4, 'brick')]},
    2: {items: [bay(10.6, 4.4, 0.05, 4.2, 3), door(14.8, 'dark'), door(4, 'concrete')]}, 3: 'plain', 4: {items: [door(12, 'dark')]}}});
  block(b, at, {at: [[-1023.7, 465.3], [-983.9, 495.8], [-1002.4, 519.8], [-1042.9, 490.1]], c: 'greyBrick', ribC: 'slate', tower: true, street: [roller(5, 3.4, 4, 'dark')], stub: [...strip(1.6, 6, 4.5, 5.9, 1.2), door(3.6, 'dark', 1.6, 2.5)],
    east: {items: [roller(3.4, 3.6, 4, 'dark'), roller(14, 4, 4.2, 'concrete'), door(20, 'dark'), roller(26.8, 4.2, 5.6, 'dark')], rib: 0, level: 0.6}, quay: quay(6, 24.5, 'brick', 'dark', [...strip(1, 18.4, 0.9, 2.8, 1.4), door(20, 'dark')], {rib: 0})});
  block(b, at, {at: [[-1013.2, 435.4], [-973.5, 466], [-992, 490], [-1032.6, 460.3]], c: 'greyBrick', ribC: 'slate', tower: true, street: [roller(4.6, 3.2, 3, 'concrete')], stub: [...strip(1.6, 6, 4.5, 5.9, 1.2), roller(4, 3.6, 3.4, 'dark')],
    east: {items: [roller(8.6, 4.6, 5, 'stone'), roller(15, 4, 4.2, 'stone'), roller(21.3, 3, 4, 'blue'), door(26, 'dark')], rib: 0, level: 0.6}, quay: quay(7, 24.6, 'brick', 'dark', [...strip(0.6, 9, 0.5, 2.3, 1.4)], {rib: 0, boxes: [[0.05, 9.3, 2.45, 4, 0.25, 'stone']]})});
  const pale = {c: 'concrete' as const, ribC: 'stone' as const, tower: true};
  block(b, at, {...pale, at: [[-1002.7, 405.5], [-963, 436.1], [-981.6, 460.1], [-1021.2, 429.2]], street: [bay(2.6, 3.6, 0.05, 3.9, 2.5)], stub: [...strip(1.2, 6, 4.5, 5.9, 1.2), roller(3.6, 3, 3.6, 'stone')],
    east: {items: [door(4.4, 'blue'), ...strip(6.2, 10.4, 5.2, 5.9, 1.4), door(22.4, 'stone'), roller(26.4, 4, 4.2, 'greyBrick')]}, quay: quay(6.4, 28.8, 'concrete', 'stone', [...strip(0.6, 5.6, 0.5, 3, 1.3), roller(20.5, 3.6, 3.6, 'stone')], {boxes: [[0.05, 5.9, 3.15, 4, 0.2, 'stone']]})});
  block(b, at, {...pale, at: [[-992.3, 375.7], [-952.6, 406.3], [-971.1, 430.2], [-1010.7, 399.4]], street: [bay(2.6, 3.6, 0.05, 3.9, 2.5)], stub: [...strip(1.2, 6, 4.5, 5.9, 1.2), ...strip(1, 7.4, 0.4, 2.8, 1.4)],
    east: {items: [door(4.4, 'dark'), ...strip(6.2, 10.4, 5.2, 5.9, 1.4), roller(18.4, 5, 4, 'greyBrick'), door(13.6, 'blue', 1.2, 3.6)]}, quay: quay(7.4, 28.6, 'concrete', 'stone', [...strip(1, 5.4, 0.5, 3, 1.3), door(14.4, 'blue'), roller(22.4, 3.4, 3.4, 'stone')])});
  for (const [x, y] of [[-985, 425], [-976, 405]] as P2[]) rooflight(b, at, slab(plot([x, y], [x + 24, y + 18.4]), 0, 5, 0, 2.4), TOP, 0.7);
  endParts(b);
}

/** ARCHANGELKADE 9 to 21 (panden 0363100012068941 and 0363100012140981): the last two blocks and a half, pale, and black at the south-east corner. */
export function buildArchangelkade9(_w: number, _d: number, b: BuildingTools) {
  const at = placer(south.anchor); beginParts();
  const pale = {c: 'concrete' as const, ribC: 'stone' as const, tower: true}, entry = (t0: number): Item[] => [...strip(t0, t0 + 7.6, 0.3, 2.9, 1.3, {frame: 'blue'})];
  block(b, at, {...pale, at: [[-981.7, 345.7], [-942.1, 376.5], [-960.6, 400.4], [-1000.2, 369.6]], street: [bay(3, 4, 0.05, 4, 2.5)], stub: [...strip(1.2, 6, 4.5, 5.9, 1.2), roller(3.6, 3.4, 3.6, 'stone')],
    east: {items: [door(4.4, 'blue'), ...strip(5.6, 9.4, 5.2, 5.9, 1.3), roller(27, 4, 4.2, 'greyBrick'), door(12.6, 'dark')]}, quay: quay(5.4, 28.2, 'concrete', 'stone', [...entry(1), ...windows([18.4, 24.6], 1.8, 1.4, 2.7, 2), door(21.2, 'dark')], {boxes: [[0.05, 9.4, 3.1, 4.05, 0.3, 'stone']]})});
  block(b, at, {...pale, at: [[-974.5, 319.9], [-934.9, 350.7], [-950.2, 370.4], [-989.8, 339.7]], street: [], stub: [...strip(1.2, 6, 4.5, 5.9, 1.2), roller(3.6, 3.4, 3.6, 'stone')],
    east: {items: [...strip(0.6, 8.8, 5.2, 5.9, 1.3), door(3.8, 'dark'), door(6, 'dark'), ...strip(10.8, 21.4, 0.7, 2.6, 1.3), door(23, 'dark')], boxes: [[21.9, 24.4, 3.5, 4, 1, 'slate']]}, quay: {...quay(5.6, 24, 'concrete', 'stone', [...entry(1), ...windows([13], 1.8, 1.4, 2.7, 2), door(17, 'dark')]), boxes: [[0.05, 9.4, 3.1, 4.05, 0.3, 'stone'], [0.05, 24.4, 4.12, 4.3, 0.1, 'slate'], [0.05, 24.4, 6.2, 6.3, 0.08, 'slate'], [0.05, 24.4, 6.65, 6.75, 0.08, 'slate']]}});
  // number 9 to 11, the corner
  const lines = (L: number): NonNullable<ShedWall['boxes']> => [[0.05, L, 4.0, 4.2, 0.1, 'slate'], [0.05, L, 6.2, 6.3, 0.08, 'slate'], [0.05, L, 6.65, 6.75, 0.08, 'slate']];
  const q: P2 = [-974.5, 319.9], c: P2 = [-947.7, 286.9];
  shed(b, at, {ring: [q, along(q, c, 12), c, [-924.5, 304.8], [-929.1, 310.7], [-921.2, 316.8], [-939.6, 340.5], [-931.7, 346.6], [-934.9, 350.7]], top: TOP, c: 'greyBrick', rib: 0.75, ribC: 'slate', all: {coping: [0.22, 0.08, 'slate'], base: [0.4, 'brick']}, walls: {
    0: {items: [...strip(2.6, 11.8, 4.4, 5.9, 1.25), door(4.4, 'dark'), ...windows([8.6], 2, 1.2, 2.6, 2)], ribY: [0.42, 3.95], boxes: lines(12)}, 1: {...quay(0.4, 25, 'concrete', 'stone', [...strip(22.9, 30, 0.1, 2.95, 1.2), ...windows([4, 12], 2, 1.2, 2.6, 2)]), ribY: [0.42, 3.95], boxes: [...lines(22.5), [22.6, 30.38, 3.05, 4.35, 0.4, 'stone']]},
    2: {zones: [[0.4, 3.9, 'concrete']], ribC: 'stone', ribY: [0.42, 3.95], items: [...strip(9.8, 28.8, 4.4, 5.9, 1.25), ...strip(0.4, 3.9, 0.1, 2.95, 1.2), {t: 5.9, w: 2, y: [0.5, 2.8], cols: 2}, roller(12.6, 3.6, 3.6, 'stone'), ...windows([20.2, 25.4], 2, 1.2, 2.6, 2)], boxes: [...lines(29.2).slice(1), [7.4, 29.2, 4, 4.2, 0.1, 'slate'], [0.02, 4.2, 3.05, 4.35, 0.4, 'stone'], [4.2, 7.3, 3.05, 4.9, 0.4, 'stone'], [4.2, 4.75, 0.05, 3.05, 0.4, 'stone'], [7.05, 7.3, 0.05, 3.05, 0.4, 'stone']]}, 3: {items: [roller(4, 3, 3.4, 'dark')]}, 4: {items: [...strip(5, 9.4, 4.4, 5.9, 1.25), door(2.4, 'dark')]},
    5: {items: [door(3, 'dark'), ...strip(9, 15, 4.4, 5.9, 1.25), roller(19.6, 4, 4.2, 'dark'), roller(26.4, 4, 4.2, 'concrete')]}, 6: {items: [roller(5, 4, 4, 'stone')]}, 7: {items: []}, 8: 'plain'}});
  buildMass(b, at, {ring: slab(plot(c, [-924.5, 304.8]), 0.02, 4.4, 0.02, 4.6), y0: TOP - 0.02, top: 9.45, c: 'greyBrick', walls: [0, 1, 2, 3].map(() => sheet('greyBrick', [], {copingBack: true, coping: [0.2, 0.06, 'slate']}))});
  endParts(b);
}

/** ARCHANGELKADE 43 to 49 (panden 0363100012064886, 0363100012125106 and 0363100012107488, 1978): three joined halls in pale ribbed sheet with orange gates; dark window boxes stand out of the front of the middle one. */
export function buildArchangelkade43(_w: number, _d: number, b: BuildingTools) {
  const at = placer(trio.anchor), top = 8.5; beginParts();
  const o = {top, c: 'concrete' as const, rib: 0.75, ribC: 'stone' as const, all: {coping: [0.22, 0.08, 'slate'] as [number, number, Col], base: [0.35, 'greyBrick'] as [number, Col]}};
  const a: P2 = [-911.5, 225.9], m: P2 = [-926.2, 244.8], w: P2 = [-949.8, 226.5], j: P2 = [-937.9, 235.7], k: P2 = [-951, 252.6];
  shed(b, at, {...o, ring: [a, [-898.8, 236.2], [-926.7, 271.4], k, j, m], walls: {
    0: {items: [...windows([2.4], 2.6, 5.6, 7.2, 2), roller(8.6, 4, 4.2, 'copper'), ...windows([8.6], 2.6, 5.6, 7.2, 2), ...strip(11.6, 16, 0.6, 2.9, 1.4), ...strip(11.6, 16, 3.5, 6, 1.4)]},
    1: {items: [...strip(0.4, 6, 0.6, 2.9, 1.4), ...strip(0.4, 6, 3.5, 6, 1.4), door(11.6, 'dark'), door(24, 'dark'), ...windows([39.6], 3, 1.1, 2.8, 2)], boxes: [[0.05, 6.3, 6.3, 8.2, 0.12, 'greyBrick'], [0.05, 6.3, 3, 3.4, 0.12, 'greyBrick']]},
    2: {items: [roller(3.6, 4, 4.2, 'copper'), roller(14.6, 4, 4.2, 'copper'), roller(23, 4, 4.2, 'copper')]}, 3: 'plain', 4: 'plain', 5: 'plain'}});
  const boxesAt = [7.5, 12.6, 17.7, 22.7, 27.6];
  shed(b, at, {...o, ring: [[-935.2, 207.5], a, m, j, w], walls: {
    0: {items: [...boxesAt.map((t): Item => ({t, w: 3.8, y: [4.9, 7.9], kind: 'bay', deep: 0.9, c: 'greyBrick', cols: 3, bars: [0.4]})), roller(7.5, 3.6, 4.4, 'copper'), ...boxesAt.slice(1).flatMap((t): Item[] => [...windows([t - 0.6], 2, 1.6, 2.7, 2), door(t + 1.3, 'greyBrick')]), door(3.4, 'greyBrick')]},
    1: 'plain', 2: 'plain', 3: 'plain', 4: {items: [door(12, 'dark'), roller(18, 3.8, 4.2, 'copper')]}}});
  shed(b, at, {...o, ring: [w, j, k, [-962.9, 243.4]], walls: {0: 'plain', 1: 'plain', 2: {items: [bay(7, 4, 0.05, 4.2, 3), door(13, 'stone', 1.2, 2.4)]}, 3: {items: [door(2.6, 'stone', 1.4, 2.8), ...windows([8.6], 2.2, 1.2, 2.6, 2)]}}});
  for (const [x, y] of [[-930, 256], [-922, 246], [-914, 236], [-937, 224], [-926, 232], [-948, 240]] as P2[]) rooflight(b, at, [[x, y], [x + 2.4, y + 1.8], [x + 1.2, y + 3.4], [x - 1.2, y + 1.6]], top, 0.6);
  endParts(b);
}
