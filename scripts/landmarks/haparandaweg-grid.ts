/**
 * The street houses by one hand along the Haparandaweg (788 to 1002): a metal or concrete grid of bays, two storeys to a cell,
 * thin ledges between the cells, a glazed top storey set back at the garden. Heights read off straightened street photos.
 */
import type {BuildingTools} from './cultural-builders';
import type {Col, P2} from './modern-front-kit';
import {box, buildMass, frontOf, rail, slab, type Design, type Item, type RailKind} from './newbuild-kit';

export type GridHouse = {
  /** from, to along the street, and the bays inside */ t0: number; t1: number; bays: [number, number][];
  c: Col; frame: Col; ledge: Col; /** how far ledges and piers stand out */ out: number; pier: number;
  /** panes across a bay, or the split with a vent in the middle */ cols: number | 'vent';
  /** ground floor openings, t from t0 */ ground: Item[]; base?: Col;
  rail: RailKind; railC: Col; /** no rear balconies on these floors */ solidTop?: Col;
};
export const CELLS = [3.25, 8.65, 14.05, 19.45];
const cell = (a: number, z: number, y0: number, y1: number, h: GridHouse, k: number): Item[] => {
  if (h.cols !== 'vent') return [{t: (a + z) / 2, w: z - a, y: [y0, y1], cols: h.cols}];
  // two big panes with a narrow vent between them, now and then a third pane
  const m = k % 2 ? 0.46 : 0.5, v = 0.14;
  return [{t: (a + z) / 2, w: z - a, y: [y0, y1], mull: k % 3 === 0 ? [m, m + v, 0.8] : [m, m + v], ticks: [[m, m + v, 0.34]], edge: 0.1}];
};
const frontItems = (h: GridHouse, top: boolean): Item[] => h.bays.flatMap(([p, q], i) => {
  const a = p - h.t0, z = q - h.t0;
  return [...CELLS.flatMap((y, n) => [...cell(a, z, y + 0.12, y + 2.3, h, i + n), ...cell(a, z, y + 2.55, y + 4.75, h, i + n + 1)]), ...(top ? cell(a, z, 25.05, h.solidTop ? 26.6 : 27.8, h, i) : [])];
});
const members = (h: GridHouse, top: number): NonNullable<Design['boxes']> => {
  const L = h.t1 - h.t0, ends = [0, ...h.bays.slice(1).map((c, i) => (h.bays[i][1] + c[0]) / 2 - h.t0), L];
  return [...ends.map((t, i): [number, number, number, number, number, Col] => { const a = i === 0 ? 0 : i === ends.length - 1 ? L - h.pier : t - h.pier / 2; return [a, a + h.pier, 3, top, h.out * 0.55, h.c]; }),
    ...[...CELLS.slice(1), 24.85].map((y): [number, number, number, number, number, Col] => [0, L, y - 0.16, y + 0.04, h.out, h.ledge])];
};
/** One street house: `p` is the plot from the street line, `deep` its depth; the top storey stands back 2.6 m at the garden. */
export function gridHouse(b: BuildingTools, at: (p: P2) => P2, p: (t: number, v: number) => P2, deep: number, h: GridHouse, o: {top?: number; terrace?: number; foot?: number; left?: Design; right?: Design} = {}) {
  const top = o.top ?? 28.8, ter = o.terrace ?? 25.2, foot = o.foot ?? 3.9, L = h.t1 - h.t0, k = deep - 2.6;
  const flip = (i: Item): Item => ({...i, t: L - i.t});
  const front: Design = {wall: h.c, floors: [0, 3], cols: [], frame: h.frame, items: [...frontItems(h, true), ...h.ground], boxes: members(h, top), panel: h.base ?? h.c, gate: 'dark', door: h.base ?? h.c, ...(h.base ? {base: [3, h.base] as [number, Col]} : {})};
  if (h.solidTop) front.items!.push(...h.bays.map(([a, z]): Item => ({t: (a + z) / 2 - h.t0, w: z - a, y: [26.8, 28.3], kind: 'panel', c: h.solidTop})));
  const rear: Design = {wall: h.c, floors: [0, 3], cols: [], frame: h.frame, items: frontItems({...h, cols: h.cols === 'vent' ? 'vent' : h.cols}, false).map(flip).filter(i => i.y[0] > foot && i.y[1] < ter)};
  const attic: Design = {wall: h.c, floors: [0], cols: [], frame: h.frame, items: h.bays.map(([a, z]): Item => flip({t: (a + z) / 2 - h.t0, w: z - a, y: [ter + 0.12, ter + 2.75], cols: 4}))};
  buildMass(b, at, {ring: slab(p, h.t0, h.t1, 0, k), top, c: h.c, walls: [front, o.right ?? 'plain', {d: attic, from: ter}, o.left ?? 'plain']});
  buildMass(b, at, {ring: slab(p, h.t0, h.t1, k, deep), top: ter, c: h.c, walls: ['none', 'plain', rear, 'plain']});
  // garden side: a balcony at the foot of every cell, a rail round the roof terrace
  const R = frontOf(at, p(h.t1, deep), p(h.t0, deep));
  for (const [q, z] of h.bays) for (const y of CELLS.slice(1)) {
    const a = h.t1 - z, e = h.t1 - q;
    box(b, R, a - 0.05, e + 0.05, y - 0.16, y + 0.04, 0, 1.45, h.ledge); rail(b, R, a, e, y + 0.04, 1.4, h.rail, h.railC);
  }
  for (const [i, t] of [0, ...h.bays.slice(1).map((c, j) => h.t1 - (h.bays[j][1] + c[0]) / 2).reverse(), L].entries()) { const a = i === 0 ? 0 : t === L ? L - h.pier : t - h.pier / 2; box(b, R, a, a + h.pier, foot, ter, 0, 0.2, h.c); }
  rail(b, R, 0.1, L - 0.1, ter, -0.15, h.rail, h.railC, false);
}

/** A window group of a quay house: `n` pairs of panes in one deep frame, two rows with a heavy transom. */
export const group = (t0: number, t1: number, y0: number, y1: number, n: number, split = 0.5): Item[] => [{t: (t0 + t1) / 2, w: t1 - t0, y: [y0, y1], cols: 2 * n, bars: [split - 0.012, split + 0.012], edge: 0.13}];
/** The dark sheet a window group sits in, just behind the wall face line of its frame. */
export const surround = (t0: number, t1: number, y0: number, y1: number, c: Col): NonNullable<Design['boxes']> => {
  const e = 0.12; return [[t0 - e, t0, y0 - e, y1 + e, 0.07, c], [t1, t1 + e, y0 - e, y1 + e, 0.07, c], [t0, t1, y1, y1 + e, 0.07, c], [t0, t1, y0 - e, y0, 0.07, c]];
};
