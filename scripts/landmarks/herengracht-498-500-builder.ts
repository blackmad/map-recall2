import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type P2, type Win} from './hand-block-kit';
import {front, windowKinds} from './canal-monument-row-kit';
import {archBand, at, doorLeaf, quayRow, surround, urn, wallAnchors, type RowSource} from './quay-row-kit';
import {chimney, doubleStoop, eaves, hipBoxes, lump, raiseBoxes, rusticated, sides, type HipBox} from './hip-block-kit';
import source from './herengracht-498-500-footprints.json';

/**
 * Herengracht 498-500, two canal palaces in black-painted brick on the corner of the Vijzelstraat: number 498 with a white centre of three
 * storeys, urns and a balustrade, number 500 with a carved door bay, blocked corners and a high white parapet round the corner. Fronts are
 * measured on straightened municipal panoramas of 2021 to 2023 taken across the canal; the rear wings come from the national height scan
 * and have no photo.
 */
const C = {brick: 'brick', white: 'stone', block: 'greyBrick', step: 'sandstone', slate: 'slate', frame: 'frame', dark: 'dark', door: 'green'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
const SPLIT = 15.85, END = 29.4, TOP8 = 17.9, TOP5 = 15.5;

const bent = (s: number, w: number, y: V2, cols = 2, rows = 3): Win => at(s, w, y, SASH(cols, rows), {head: {spring: y[1] - 0.14, segmental: true}} as Partial<Win>);
/** White jambs, a bent head and a sill round one window of number 498. */
function trim(t: BuildingTools, F: FR, s: number, w: number, [y0, y1]: V2) {
  for (const g of [-1, 1]) slab(t, F.f, s + g * (w / 2 + 0.06), y0, 0.13, y1 - y0 - 0.1, 0.07, C.white, 0);
  archBand(t, F, s, y1 - 0.14, w + 0.24, 0.16, C.white, 0.13, 0.08); slab(t, F.f, s, y0 - 0.13, w + 0.42, 0.13, 0.16, C.white, 0);
}
function balustrade(t: BuildingTools, F: FR, s0: number, s1: number, y: number) {
  const w = s1 - s0, n = Math.round(w / 0.27); slab(t, F.f, (s0 + s1) / 2, y, w, 0.14, 0.24, C.white, -0.05); slab(t, F.f, (s0 + s1) / 2, y + 0.9, w, 0.15, 0.28, C.white, -0.07);
  for (let k = 0; k < n; k++) slab(t, F.f, s0 + (k + 0.5) * w / n, y + 0.14, 0.13, 0.76, 0.13, C.white, 0);
}
/** The parapet of number 500: a white wall with sunk panels and a carved shield that hides an oval light. */
function parapet(t: BuildingTools, F: FR, c: number, from = 0) {
  eaves(t, F, 13.75, 15.05, 0.62, C.white, from ? 0 : 0.3); slab(t, F.f, F.len / 2, 15.05, F.len, 1.5, 0.34, C.white, -0.34); longBand(t, F, 0, F.len, 16.42, 16.6, 0.14, C.white);
  const n = Math.max(2, Math.round((F.len / 2 - 1.6) / 1.9)); for (const g of [-1, 1]) for (let k = 0; k < n; k++) { const p = (F.len / 2 - 1.9) / n, s = c + g * (1.7 + (k + 0.5) * p); if (s < 0.6 || s > F.len - 0.6) continue; for (const [y, h] of [[15.3, 0.07], [16.18, 0.07]]) slab(t, F.f, s, y, p - 0.34, h, 0.05, C.white, 0); for (const e of [-1, 1]) slab(t, F.f, s + e * (p / 2 - 0.2), 15.3, 0.07, 0.95, 0.05, C.white, 0); }
  poly(t, F.f, c, 15.05, [[-1.3, 0], [1.3, 0], [1.25, 0.9], [1.0, 1.55], [0.72, 2.1], [0.42, 2.65], [0.2, 3.2], [-0.2, 3.2], [-0.42, 2.65], [-0.72, 2.1], [-1.0, 1.55], [-1.25, 0.9]], 0.36, C.white, -0.28);
  disc(t, F.f, c, 16.35, 0.5, 0.1, C.white, 0.08); disc(t, F.f, c, 16.35, 0.36, 0.05, C.dark, 0.16);
  for (const [x, y, r] of [[-0.85, 15.6, 0.26], [0.85, 15.6, 0.26], [-0.72, 16.6, 0.22], [0.72, 16.6, 0.22], [0, 17.4, 0.3], [-0.32, 17.1, 0.18], [0.32, 17.1, 0.18], [0, 18.1, 0.2]]) lump(t, F, c + x, y, r, r * 1.25, 0.16, C.white, 0.08);
}
/** One tall window of number 500 with a plain cream frame. */
const frame5 = (t: BuildingTools, F: FR, s: number, w: number, y: V2) => surround(t, F, s, w, y, C.white);
const G5: V2 = [1.55, 5.0], F5: V2 = [6.75, 10.05], A5: V2 = [11.45, 13.0];

export function buildHerengracht498500(b: BuildingTools) {
  const raw = source as unknown as RowSource & {corners: Record<'a' | 'c', P2>}, {P} = quayRow({...raw, nativeRings: []}, raw.corners.a, raw.corners.c);
  const flat = (y: number): HipBox['levels'] => [{y, in: [0, 0, 0, 0]}];
  const boxes: HipBox[] = [
    {s: [0.1, SPLIT], d: [0, -15.75], levels: [{y: TOP8, in: [0, 0, 0, 0]}, {y: TOP8 + 0.5, in: [1.2, 0.4, 1.2, 0.4]}]}, {s: [SPLIT + 0.02, END], d: [0, -16.85], levels: flat(TOP5)},
    {s: [0.0, 2.38], d: [-15.77, -24.5], levels: flat(6.6)}, {s: [8.1, 14.9], d: [-15.77, -22.6], levels: flat(3.8)}, {s: [20.5, 24.65], d: [-16.87, -24.45], levels: flat(10)},
  ];
  const canal8 = sides(P, boxes[0])[0], [canal5, vijzel] = sides(P, boxes[1]);
  // ---- number 498
  const cols8 = [2.1, 5.2, 8.3, 11.4, 14.5].map(s => s - 0.1), mid = cols8[2], LOWS: V2 = [1.35, 3.25], BEL: V2 = [4.7, 7.85], UP: V2 = [9.55, 12.15], ATT: V2 = [13.65, 15.35], W8 = 1.22;
  const wins8 = cols8.flatMap(s => [...(s === mid ? [] : [bent(s, W8, LOWS, 2, 2)]), bent(s, W8, BEL), bent(s, W8, UP), bent(s, W8, ATT, 2, 2)]);
  const door8 = at(mid, 1.35, [0.3, 3.65], DOOR(2.55), {head: {spring: 3.1}} as Partial<Win>);
  const north8 = front('h498', canal8, [[99, C.brick]], [...wins8, door8], (t, F) => {
    longBand(t, F, 0, F.len, 0, 0.85, 0.07, C.step); for (const w of wins8) if (w.s !== mid || w.y === ATT) trim(t, F, w.s, W8, w.y);
    for (const s of [0.42, F.len - 0.3]) rusticated(t, F, s, 0.55, [0.85, 16.4], 0.42, 0.1, C.white);
    eaves(t, F, 16.35, 17.9, 0.7, C.white, 0); const p = (s0: number, s1: number) => slab(t, F.f, (s0 + s1) / 2, 17.9, s1 - s0, 1.1, 0.3, C.white, -0.1);
    p(0, 0.9); balustrade(t, F, 0.9, 5.4, 17.95); p(5.4, 10.9); balustrade(t, F, 10.9, 15.0, 17.95); p(15.0, F.len); longBand(t, F, 0, F.len, 18.92, 19.06, 0.24, C.white);
    for (const g of [-1, 1]) disc(t, F.f, mid + g * 0.36, 18.45, 0.42, 0.12, C.white, 0.2); for (const x of [-0.45, -0.15, 0.15, 0.45]) poly(t, F.f, mid + x, 19.05, [[-0.13, 0], [0.13, 0], [0.05, 0.6], [-0.05, 0.6]], 0.14, C.white, 0);
    // the white centre: a doorcase, the piano nobile between pilasters under a bent hood, a second order and two urns
    for (const g of [-1, 1]) {
      slab(t, F.f, mid + g * 1.45, 0.05, 1.1, 4.1, 0.16, C.white, 0); slab(t, F.f, mid + g * 1.72, 0.05, 0.42, 4.1, 0.28, C.white, 0); slab(t, F.f, mid + g * 1.72, 3.7, 0.3, 0.55, 0.42, C.white, 0);
      slab(t, F.f, mid + g * 1.36, 4.45, 1.44, 3.85, 0.12, C.white, 0); slab(t, F.f, mid + g * 1.78, 4.45, 0.4, 3.85, 0.26, C.white, 0); slab(t, F.f, mid + g * 1.72, 7.6, 0.36, 0.7, 0.36, C.white, 0);
      slab(t, F.f, mid + g * 1.1, 9.1, 0.9, 3.5, 0.1, C.white, 0); slab(t, F.f, mid + g * 1.38, 9.1, 0.32, 3.5, 0.22, C.white, 0); urn(t, F, mid + g * 1.22, 12.85, 1.15, 0.27, C.white, 0.18);
      disc(t, F.f, mid + g * 1.45, 2.7, 0.12, 0.3, C.dark, 0.28);
    }
    archBand(t, F, mid, 3.1, 1.5, 0.7, C.white, 0.34, 0.2); slab(t, F.f, mid, 4.0, 3.9, 0.42, 0.2, C.white, 0); slab(t, F.f, mid, 4.18, 4.3, 0.26, 0.42, C.white, 0); slab(t, F.f, mid, 7.98, 3.9, 0.4, 0.18, C.white, 0);
    archBand(t, F, mid, 8.36, 4.7, 0.3, C.white, 0.24, 0.46); slab(t, F.f, mid, 8.28, 4.7, 0.16, 0.4, C.white, 0); slab(t, F.f, mid, 8.6, 2.9, 0.6, 0.2, C.white, 0); slab(t, F.f, mid, 12.3, 3.0, 0.34, 0.18, C.white, 0); slab(t, F.f, mid, 12.62, 3.6, 0.22, 0.4, C.white, 0);
    doorLeaf(t, F, {...door8, y: [0.3, 2.55]}, C.door); slab(t, F.f, mid, 0, 2.4, 0.3, 0.7, C.step, 0); slab(t, F.f, 1.6, 17.9, 1.5, 1.9, 1.2, C.brick, -4); slab(t, F.f, 1.6, 19.8, 1.65, 0.16, 1.35, C.step, -4.08);
  });
  // ---- number 500, the canal side
  const c5 = canal5.L / 2, side5 = [c5 - 4.05, c5 + 4.05], W5 = 1.72, high = [...side5.flatMap(s => [at(s, W5, G5, SASH(2, 3)), at(s, W5, F5, SASH(2, 3)), at(s, W5, A5, SASH(2, 2))]), at(c5, 1.62, [7.1, 10.3], SASH(2, 3)), at(c5, 1.62, [11.7, 13.1], SASH(2, 2))];
  const door5 = at(c5, 1.45, [1.2, 5.1], DOOR(3.75));
  const north5 = front('h500n', canal5, [[99, C.brick]], [...high, door5], (t, F) => {
    longBand(t, F, 0, F.len, 0, 1.15, 0.08, C.step); for (const s of side5) for (const y of [G5, F5, A5]) frame5(t, F, s, W5, y);
    for (const s of [0.5, F.len - 0.4]) rusticated(t, F, s, 0.8, [1.15, 13.7], 0.4, 0.1, C.brick, C.block); parapet(t, F, c5, 1);
    for (const g of [-1, 1]) {
      slab(t, F.f, c5 + g * 1.3, 1.15, 1.08, 4.2, 0.2, C.white, 0); slab(t, F.f, c5 + g * 1.55, 1.15, 0.42, 4.2, 0.38, C.white, 0); slab(t, F.f, c5 + g * 1.24, 6.7, 0.8, 4.3, 0.14, C.white, 0); slab(t, F.f, c5 + g * 1.28, 6.7, 0.34, 4.0, 0.26, C.white, 0);
      slab(t, F.f, c5 + g * 1.08, 11.35, 0.4, 2.0, 0.16, C.white, 0); for (const [x, y, r] of [[1.42, 11.75, 0.28], [1.3, 12.4, 0.2], [1.2, 13.0, 0.24], [0.5, 13.45, 0.24]]) lump(t, F, c5 + g * x, y, r, r * 1.4, 0.2, C.white, 0.04);
    }
    slab(t, F.f, c5, 5.35, 3.9, 0.36, 0.34, C.white, 0); archBand(t, F, c5, 5.7, 3.7, 0.55, C.white, 0.3, 0.5); poly(t, F.f, c5, 5.7, Array.from({length: 9}, (_, k): V2 => [1.8 * Math.cos(k * Math.PI / 8), 0.55 * Math.sin(k * Math.PI / 8)]), 0.24, C.white, 0); lump(t, F, c5, 6.0, 0.7, 0.28, 0.12, C.white, 0.24);
    slab(t, F.f, c5, 6.45, 3.2, 0.3, 0.3, C.white, 0); slab(t, F.f, c5, 10.5, 2.9, 0.5, 0.16, C.white, 0); slab(t, F.f, c5, 11.0, 3.4, 0.24, 0.42, C.white, 0); archBand(t, F, c5, 11.22, 2.4, 0.3, C.white, 0.16, 0.36); lump(t, F, c5, 13.55, 0.42, 0.62, 0.26, C.white, 0.06);
    doorLeaf(t, F, {...door5, y: [1.2, 3.75]}, C.door); doubleStoop(t, F, c5, 1.18, 2.2, {stone: C.step, rail: C.dark, dark: C.dark}, {deep: 1.3});
  });
  // ---- number 500 along the Vijzelstraat
  const v = [0.125, 0.32, 0.515, 0.71, 0.905].map(k => k * vijzel.L), vm = v[2], W6 = 1.5, winsV = v.flatMap(s => [...(s === vm ? [] : [at(s, W6, G5, SASH(2, 3))]), at(s, W6, F5, SASH(2, 3)), at(s, W6, A5, SASH(2, 2))]), doorV = at(vm, 1.35, [1.0, 4.9], DOOR(3.6));
  const west5 = front('h500w', vijzel, [[99, C.brick]], [...winsV, doorV], (t, F) => {
    longBand(t, F, 0, F.len, 0, 1.0, 0.08, C.step); for (const w of [...winsV, doorV]) frame5(t, F, w.s, w.w, w.y); rusticated(t, F, 0.4, 0.75, [1.0, 13.7], 0.4, 0.1, C.brick, C.block);
    parapet(t, F, vm); doorLeaf(t, F, {...doorV, y: [1.0, 3.6]}, C.door); slab(t, F.f, vm, 0, 1.9, 0.5, 1.1, C.step, 0); slab(t, F.f, vm, 0.5, 1.7, 0.5, 0.6, C.step, 0);
    wallAnchors(t, F, [[0.4, 13.1], ...v.slice(1).map((s): V2 => [s - F.len * 0.0975, 13.1])], C.block, 0.62);
    for (const s of [F.len * 0.3, F.len * 0.72]) chimney(t, F, s, 7.4, [TOP5, TOP5 + 2.2], 1.6, 0.8, {brick: C.brick, cap: C.step});
  });
  raiseBoxes(b, raw, hipBoxes(P, boxes), [north8, north5, west5], {wall: C.brick, roof: C.slate, ledge: C.white, frame: C.frame});
}
