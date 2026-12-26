import type {BuildingTools} from './cultural-builders';
import {disc, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import {archBand, at, doorLeaf, dormer, quayRow, ribbon, type RowSource} from './quay-row-kit';
import {doubleStoop, dormerBars, hipBoxes, hippedPrism, joinShells, prisms, raiseBoxes, type HipBox} from './hip-block-kit';
import source from './raamgracht-4-6-footprints.json';

/**
 * Raamgracht 4-6, corner of the Kloveniersburgwal (2026-12-26): the brown brick building of 1914 with a neck gable over each end of its canal
 * front and a third one on the Kloveniersburgwal, a tiled roof between them, and the black house of four windows that belongs to the same
 * building. Measured on straightened municipal panoramas of April 2020 (Raamgracht) and March 2023 (Kloveniersburgwal). The court sides
 * are on no photo and stay plain.
 */
const C = {brick: 'brick', black: 'bronze', stone: 'sandstone', white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate', leaf: 'red', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
const BASE: V2 = [1.05, 2.05], GROUND: V2 = [3.1, 5.5], FIRST: V2 = [6.55, 9.8], SECOND: V2 = [11.2, 13.75], EAVES = 15.45;

/** A neck gable on the wall's top: concave shoulders up to a straight neck under a round head, an oval light in its foot. */
function neckGable(t: BuildingTools, F: FR, c: number) {
  const half: V2[] = [[4.25, 0], [4.25, 0.75], [3.5, 0.95], [2.6, 1.45], [1.95, 2.35], [1.5, 3.4], [1.22, 4.5], [1.22, 5.2]];
  const head: V2[] = Array.from({length: 7}, (_, k) => { const a = (k * Math.PI) / 6; return [1.02 * Math.cos(a), 5.2 + 0.85 * Math.sin(a)]; });
  const left = half.map(([x, y]): V2 => [-x, y]).reverse(), all = [...half, ...head, ...left];
  poly(t, F.f, c, EAVES, all, 0.42, C.brick, -0.36);
  poly(t, F.f, c, EAVES, [[-3.9, 0], [3.9, 0], [0, 4.6]], 5.5, C.roof, -5.9);
  for (const side of [half.slice(1), left.slice(0, -1)]) ribbon(t, F, side.map(([x, y]): V2 => [c + x, EAVES + y]), 0.16, 0.5, C.stone, -0.38);
  ribbon(t, F, head.map(([x, y]): V2 => [c + x, EAVES + y]), 0.2, 0.56, C.stone, -0.4);
  for (const s of [-1, 1]) slab(t, F.f, c + s * 1.16, EAVES + 4.75, 0.34, 0.5, 0.2, C.stone, 0);
  disc(t, F.f, c, EAVES + 4.35, 0.2, 0.05, C.dark, 0.05);
  const oval = (r: number, q: number): V2[] => Array.from({length: 14}, (_, k) => { const a = (k * Math.PI) / 7; return [r * Math.cos(a), q * Math.sin(a)]; });
  poly(t, F.f, c, EAVES + 1.15, oval(0.72, 1.06), 0.1, C.white, 0.02); poly(t, F.f, c, EAVES + 1.15, oval(0.55, 0.88), 0.05, C.dark, 0.1);
  for (const x of [-0.18, 0.18]) slab(t, F.f, c + x, EAVES + 0.35, 0.05, 1.6, 0.04, C.white, 0.14);
  for (const y of [0.75, 1.15, 1.55]) slab(t, F.f, c, EAVES + y, 1.0, 0.05, 0.04, C.white, 0.14);
}
/** The heavy white cross of a window: one post and a transom over the lower lights. */
function crosses(t: BuildingTools, F: FR, wins: Win[]) {
  for (const w of wins) if (w.w > 1.3 && w.y[1] - w.y[0] > 1.9 && w.o?.back === undefined) {
    for (const x of w.w > 1.6 ? [-w.w / 6, w.w / 6] : [0]) slab(t, F.f, w.s + x, w.y[0], 0.12, w.y[1] - w.y[0], 0.06, C.frame, -0.13);
    slab(t, F.f, w.s, w.y[0] + (w.y[1] - w.y[0]) * 0.62, w.w, 0.12, 0.06, C.frame, -0.125);
  }
}
/** Stone sills and keystones, and the small brick pediments over the first floor's windows. */
function dress(t: BuildingTools, F: FR, cols: number[], ground = cols) {
  for (const [ys, cs] of [[GROUND, ground], [FIRST, cols], [SECOND, cols]] as [V2, number[]][]) for (const s of cs) {
    slab(t, F.f, s, ys[0] - 0.13, 1.72, 0.13, 0.12, C.stone, 0); slab(t, F.f, s, ys[1] + 0.05, 0.24, 0.5, 0.08, C.stone, 0);
  }
  for (const s of cols) { ribbon(t, F, [[s - 0.85, FIRST[1] + 0.35], [s, FIRST[1] + 0.8], [s + 0.85, FIRST[1] + 0.35]], 0.12, 0.16, C.stone, 0); slab(t, F.f, s, FIRST[1] + 0.27, 1.8, 0.1, 0.16, C.stone, 0); }
}
/** The bracketed cornice between two stretches, clear of the gables. */
function cornice(t: BuildingTools, F: FR, a: number, c: number) {
  longBand(t, F, a, c, 14.72, 14.95, 0.16, C.white); longBand(t, F, a, c, 15.12, 15.5, 0.62, C.white);
  for (let s = a + 0.2; s < c - 0.1; s += 0.42) slab(t, F.f, s, 14.95, 0.14, 0.2, 0.46, C.white, 0);
}
/** The arched entrance: a double leaf between stone blocks. */
function entrance(t: BuildingTools, F: FR, door: Win) {
  doorLeaf(t, F, door, C.leaf); const s = door.s, w = door.w / 2;
  archBand(t, F, s, 3.55, door.w + 0.1, 0.92, C.brick, 0.3, 0.1);
  for (const g of [-1, 1]) for (const y of [1.55, 2.35, 3.15]) slab(t, F.f, s + g * (w + 0.2), y, 0.4, 0.38, 0.14, C.stone, 0);
  slab(t, F.f, s, 4.42, 0.36, 0.55, 0.16, C.stone, 0); for (const g of [-1, 1]) poly(t, F.f, s + g * 0.95, 3.98, [[-0.22, -0.2], [0.2, -0.05], [0.05, 0.38], [-0.3, 0.15]].map(([x, y]): V2 => [g * x, y]) , 0.14, C.stone, 0);
  slab(t, F.f, s, 0.2, door.w + 0.5, 0.75, 0.7, C.stone, 0);
}

export function buildRaamgracht46(b: BuildingTools) {
  const raw = source as unknown as RowSource & {corners: Record<'a' | 'c' | 'e' | 'f', V2>; annex: V2[]}, {a, c, e, f: g} = raw.corners;
  const {P} = quayRow({...raw, nativeRings: []}, a, c), HOUSE = 12.42;
  const house: HipBox = {s: [0, HOUSE], d: [0, -15], levels: [{y: 14.3, in: [0, 0, 0, 0]}, {y: 15.7, in: [1.3, 0, 1.3, 0]}]};
  const shell = joinShells(hipBoxes(P, [house]), hippedPrism([P(HOUSE + 0.02, 0), c, e, g], EAVES, 19.9, [4.6, 4.6, 0, 0]), prisms([{ring: raw.annex, y: 12}]));

  const LH = line(a, P(HOUSE, 0)), L0 = line(P(HOUSE + 0.02, 0), c), L1 = line(c, e), pane = (s: number, y: V2, w = 1.48): Win => at(s, w, y, SASH(w > 1.6 ? 6 : w > 1 ? 4 : 2, y[1] - y[0] > 3 ? 6 : y[1] - y[0] > 2 ? 4 : 2, {edge: 0.12}));
  // ---- the Raamgracht: black house, gable, entrance bay, gable
  const old = [2.55, 5.2, 7.9, 10.6], left = [0.95, 2.93, 5.18, 7.68], right = [19.58, 22.03, 24.48, 26.98], mid = 13.18, slim = [mid - 2.2, mid + 2.2], ends = [...left, ...right];
  const H: Record<'g' | 'f' | 's' | 'a', V2> = {g: [3, 5.8], f: [7.1, 9.2], s: [10.2, 11.6], a: [12.85, 13.75]};
  const door = at(mid, 1.9, [0.95, 4.45], {...DOOR(2.75), depth: 0.3}, {head: {spring: 3.55, segmental: true}} as Partial<Win>);
  const doors = [5.2, 7.9].map(s => at(s, 1.2, [2.25, 5.8], DOOR(2.35)));
  const black = [
    ...[2.55, 10.6].map(s => pane(s, H.g)), ...old.flatMap(s => [pane(s, H.f), pane(s, H.s)]), ...[2.55, 10.6, 5.2, 7.9].map(s => pane(s, H.a, 1.2)), ...doors,
  ], wins: Win[] = [
    ...ends.flatMap(s => [GROUND, FIRST, SECOND].map(y => pane(s, y))), ...ends.map(s => at(s, 1.2, BASE, SASH(3, 2))),
    ...slim.flatMap(s => ([[3.2, 4.85], [5.6, 8.1], [9.4, 11.95]] as V2[]).map(y => pane(s, y, 0.66))), pane(mid, [5.6, 8.1], 2.05), pane(mid, [9.4, 11.95], 2.05), door,
  ];
  const house0 = front('raam4h', LH, [[99, C.black]], black, (t, F) => {
    for (const s of doors) { doorLeaf(t, F, s, C.iron); for (const x of [-1, 1]) slab(t, F.f, s.s + x * 0.72, 2.25, 0.2, 3.7, 0.1, C.white, 0); slab(t, F.f, s.s, 5.85, 1.75, 0.22, 0.2, C.white, 0); }
    crosses(t, F, black); doubleStoop(t, F, 6.55, 2.2, 4.2, {stone: C.stone, rail: C.iron, dark: C.dark}, {deep: 1.2});
    for (const s of old) for (const y of [H.f, H.s]) slab(t, F.f, s, y[0] - 0.12, 1.7, 0.12, 0.1, C.white, 0);
    for (const s of [2.55, 10.6]) { slab(t, F.f, s, H.g[0] - 0.14, 1.7, 0.14, 0.12, C.white, 0); for (const x of [-1, 1]) slab(t, F.f, s + x * 0.92, 12.7, 0.36, 1.4, 0.1, C.white, 0); }
    longBand(t, F, 0, F.len, 12.02, 12.22, 0.14, C.white); longBand(t, F, 0, F.len, 12.22, 12.56, 0.5, C.white); longBand(t, F, 0, F.len, 14.1, 14.35, 0.2, C.white);
    for (const s of [2.55, 10.6]) { dormer(t, F, s, 14.4, 0.95, 1.15, {trim: C.white, frame: C.frame, dark: C.dark}, {round: true, out: -0.3, deep: 1.4}); }
  });
  const canal = front('raam4', L0, [[99, C.brick]], wins, (t, F) => {
    longBand(t, F, 0.1, mid - 1.6, 2.42, 2.6, 0.09, C.stone); longBand(t, F, mid + 1.6, F.len, 2.42, 2.6, 0.09, C.stone); longBand(t, F, 0.1, 9.9, 10.72, 10.86, 0.07, C.stone); longBand(t, F, 17.2, F.len, 10.72, 10.86, 0.07, C.stone);
    crosses(t, F, wins); dress(t, F, ends);
    for (const s of slim) { slab(t, F.f, s, 12.02, 0.2, 0.42, 0.08, C.stone, 0); for (const y of [3.2, 5.6, 9.4]) slab(t, F.f, s, y - 0.12, 0.86, 0.12, 0.1, C.stone, 0); slab(t, F.f, s, 13.1, 0.95, 0.42, 0.08, C.stone, 0); }
    slab(t, F.f, mid, 8.45, 2, 0.62, 0.08, C.stone, 0); slab(t, F.f, mid, 9.27, 2.3, 0.13, 0.14, C.stone, 0); slab(t, F.f, mid, 12.05, 2.3, 0.14, 0.18, C.stone, 0); ribbon(t, F, [[mid - 1.15, 12.2], [mid, 12.85], [mid + 1.15, 12.2]], 0.14, 0.18, C.stone, 0);
    poly(t, F.f, mid, 13.75, Array.from({length: 12}, (_, k): V2 => [0.72 * Math.cos(k * Math.PI / 6), 0.5 * Math.sin(k * Math.PI / 6)]), 0.1, C.white, 0.02); poly(t, F.f, mid, 13.75, Array.from({length: 12}, (_, k): V2 => [0.54 * Math.cos(k * Math.PI / 6), 0.34 * Math.sin(k * Math.PI / 6)]), 0.05, C.dark, 0.1);
    entrance(t, F, door);
    neckGable(t, F, 5.18); neckGable(t, F, 22.03); cornice(t, F, 9.5, 17.7); cornice(t, F, 26.4, F.len);
    for (const [s, w] of [[mid, 1.75], [slim[0], 0.85], [slim[1], 0.85]]) { dormer(t, F, s, 15.55, w, 1.3, {trim: C.white, frame: C.white, dark: C.dark}, {out: 0.05, deep: 2.6, flat: w < 1}); dormerBars(t, F, s, 15.55, w, 1.3, 0.05, w > 1 ? 4 : 2, 3, C.white); }
  });
  // ---- the Kloveniersburgwal
  const cols = [1.85, 4.33, 6.8, 9.27, 11.75], low = cols.slice(0, 4), gate = at(11.75, 1.7, [0.95, 4.25], {...DOOR(2.75), depth: 0.3}, {head: {spring: 3.55, segmental: true}} as Partial<Win>);
  const sideWins: Win[] = [...low.map(s => pane(s, GROUND)), ...cols.flatMap(s => [pane(s, FIRST), pane(s, SECOND)]), ...low.map(s => at(s, 1.2, BASE, SASH(3, 2))), gate];
  const side = front('raam4z', L1, [[99, C.brick]], sideWins, (t, F) => {
    crosses(t, F, sideWins);
    longBand(t, F, 0, 10.4, 2.42, 2.6, 0.09, C.stone); longBand(t, F, 0, F.len, 10.72, 10.86, 0.07, C.stone); dress(t, F, cols, low); entrance(t, F, gate);
    poly(t, F.f, 11.75, 5.5, Array.from({length: 12}, (_, k): V2 => [0.52 * Math.cos(k * Math.PI / 6), 0.4 * Math.sin(k * Math.PI / 6)]), 0.09, C.stone, 0);
    neckGable(t, F, 6.8); cornice(t, F, 0, 2.45); cornice(t, F, 11.15, F.len);
  });
  raiseBoxes(b, raw, shell, [house0, canal, side], {wall: C.brick, walls: [C.black, C.brick, C.brick], roof: C.roof, ledge: C.white, frame: C.frame});
}
