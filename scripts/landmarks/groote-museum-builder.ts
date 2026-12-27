import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Front, type P2, type Win} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import {archBand, at, ribbon} from './quay-row-kit';
import {eaves, hippedPrism, joinShells, lump, prisms, raiseBoxes} from './hip-block-kit';

/**
 * Groote Museum (1855, ARTIS, Plantage Middenlaan): grey-brown brick between cream plaster strips, a plaster centre bay with three tall dark
 * doors under a half-round window, and two lions on blocks beside them. Plan and roof come from the national register and height scan; the
 * street side and both ends are measured on straightened municipal panoramas of 2020 to 2023 (centre and lions also 2025). No panorama shows
 * the garden side: its flat walls repeat the street's rhythm, the round bay stands on its mapped outline.
 */
const C = {brick: 'brick', white: 'stone', foot: 'concrete', slate: 'slate', frame: 'frame', dark: 'dark', gold: 'gold'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
const A: V2 = [35.98, -7.14], B: V2 = [-34.97, -6.02], REAR_A: V2 = [36.11, 5.04], REAR_B: V2 = [-34.82, 6.0];
const BAY: V2 = [30.08, 40.87], OUT = 0.79, EAVES = 15.4, MID = 16.0, DECK = 19.8;
const LOW: V2 = [1.1, 4.5], VENT: V2 = [6.72, 7.45], HIGH: V2 = [8.6, 11.75], W = 1.35;
/** Window columns from the outer corner of a wing; `blind` ones are plaster panels upstairs, as on the street. */
const DOOR_S = 4.65, COLS = [12.1, 15.85, 19.65, 23.55, 27.4], BLIND = [15.85, 23.55], LEN = BAY[0];

const RING: V2[] = [[-4.78, 5.42], [-4.66, 7.51], [-3.76, 9.4], [-2.23, 10.82], [-0.28, 11.57], [1.81, 11.55], [3.75, 10.76], [5.26, 9.3], [6.13, 7.39], [6.23, 5.31]];
/** A plaster surround with ears and a sill. */
function surround(t: BuildingTools, F: FR, s: number, [y0, y1]: V2, w = W) {
  for (const g of [-1, 1]) slab(t, F.f, s + g * (w / 2 + 0.13), y0, 0.26, y1 - y0 + 0.24, 0.09, C.white, 0);
  slab(t, F.f, s, y1, w, 0.24, 0.09, C.white, 0); slab(t, F.f, s, y0 - 0.16, w + 0.66, 0.16, 0.16, C.white, 0);
}
/** The flat hood on two consoles over an upper window or a side door. */
function hood(t: BuildingTools, F: FR, s: number, y: number, w = W) {
  slab(t, F.f, s, y + 0.24, w + 0.62, 0.34, 0.07, C.white, 0); for (const g of [-1, 1]) slab(t, F.f, s + g * (w / 2 + 0.36), y + 0.05, 0.2, 0.62, 0.22, C.white, 0);
  slab(t, F.f, s, y + 0.58, w + 1.0, 0.14, 0.3, C.white, 0); slab(t, F.f, s, y + 0.72, w + 1.2, 0.12, 0.42, C.white, 0);
}
/** The two string courses, the plaster frieze and the cornice that run round the whole building. */
function courses(t: BuildingTools, F: FR, over = 0, top = EAVES) {
  longBand(t, F, 0, F.len, 0, 0.42, 0.08, C.foot); longBand(t, F, 0, F.len, 5.55, 5.85, 0.12, C.white); longBand(t, F, 0, F.len, 5.85, 6.0, 0.2, C.white); longBand(t, F, 0, F.len, 6.0, 6.18, 0.3, C.white);
  longBand(t, F, 0, F.len, 8.0, 8.14, 0.12, C.white); longBand(t, F, 0, F.len, 8.14, 8.34, 0.24, C.white);
  longBand(t, F, 0, F.len, top - 1.65, top - 0.85, 0.07, C.white); eaves(t, F, top - 0.85, top, 0.75, C.white, over);
}
/** A plaster corner strip from foot to frieze with a wider block at the lower string. */
function strip(t: BuildingTools, F: FR, s: number, w: number) {
  slab(t, F.f, s, 0, w, 6.2, 0.17, C.white, 0); slab(t, F.f, s, 5.75, w + 0.16, 0.45, 0.4, C.white, 0); slab(t, F.f, s, 6.2, w - 0.12, EAVES - 6.9, 0.14, C.white, 0); slab(t, F.f, s, 8.1, w + 0.06, 0.25, 0.32, C.white, 0);
}
const ground = (s: number): Win => at(s, W, LOW, SASH(2, 4)), vent = (s: number): Win => at(s, 1.55, VENT, {depth: 0.35, back: C.dark, frame: C.dark, cols: 1, rows: 1, edge: 0.03, sill: false}), upper = (s: number): Win => at(s, W, HIGH, SASH(2, 3));
/** One wing: `m` places a column measured from the outer corner. */
function wing(tag: string, G: ReturnType<typeof line>, m: (s: number) => number, street: boolean): Front {
  const blind = street ? BLIND : [], cols = [DOOR_S, ...COLS], wins = [...COLS.map(s => ground(m(s))), ...cols.map(s => vent(m(s))), ...cols.filter(s => !blind.includes(s)).map(s => upper(m(s))),
    at(m(DOOR_S), 1.4, [0.35, 4.6], {depth: 0.35, back: C.dark, frame: C.dark, cols: 2, rows: 4, edge: 0.08, sill: false})];
  return front(tag, G, [[99, C.brick]], wins, (t, F) => {
    courses(t, F, 0.35);
    for (const s of cols) {
      const x = m(s); if (s !== DOOR_S) surround(t, F, x, LOW); else { for (const g of [-1, 1]) slab(t, F.f, x + g * 0.87, 0, 0.32, 4.6, 0.12, C.white, 0); slab(t, F.f, x, 4.6, 2.06, 0.26, 0.12, C.white, 0); slab(t, F.f, x, 4.86, 2.1, 0.22, 0.08, C.white, 0); slab(t, F.f, x, 5.08, 2.5, 0.22, 0.36, C.white, 0); slab(t, F.f, x, 0, 2.3, 0.33, 0.7, C.foot, 0); }
      for (const g of [-1, 1]) slab(t, F.f, x + g * 0.9, 7.0, 0.22, 0.68, 0.06, C.white, 0); slab(t, F.f, x, VENT[1], 1.6, 0.23, 0.06, C.white, 0);
      surround(t, F, x, HIGH); hood(t, F, x, HIGH[1]); if (blind.includes(s)) slab(t, F.f, x, HIGH[0], W, HIGH[1] - HIGH[0], 0.03, C.white, 0);
    }
    strip(t, F, m(0.7), 1.4); strip(t, F, m(8.55), 1.05);
  });
}
/** A lion lying on a stone block, its head raised; `g` 1 looks to the viewer's right. */
function lion(t: BuildingTools, F: FR, s: number, g: number) {
  slab(t, F.f, s, 0, 2.0, 0.3, 1.25, C.foot, 0); slab(t, F.f, s, 0.3, 1.8, 0.62, 1.1, C.foot, 0);
  const side: V2[] = [[-0.82, 0], [0.86, 0], [0.86, 0.14], [0.5, 0.18], [0.5, 0.44], [0.1, 0.5], [-0.5, 0.46], [-0.78, 0.3]];
  poly(t, F.f, s, 0.92, g > 0 ? side : side.map(([x, y]): V2 => [-x, y]).reverse(), 0.42, C.white, 0.35);
  lump(t, F, s + g * 0.42, 1.52, 0.27, 0.3, 0.5, C.white, 0.31); lump(t, F, s + g * 0.6, 1.5, 0.17, 0.15, 0.3, C.white, 0.42);
}
/** Capital letters from straight strokes on a 4 by 6 grid: the motto needs only these. */
const STROKES: Record<string, V2[][]> = {N: [[[0, 0], [0, 6]], [[0, 6], [4, 0]], [[4, 0], [4, 6]]], A: [[[0, 0], [2, 6]], [[2, 6], [4, 0]], [[1, 2.2], [3, 2.2]]], T: [[[2, 0], [2, 6]], [[0, 6], [4, 6]]], U: [[[0, 6], [0, 0]], [[0, 0], [4, 0]], [[4, 0], [4, 6]]],
  R: [[[0, 0], [0, 6]], [[0, 6], [3.6, 6]], [[3.6, 6], [3.6, 3]], [[3.6, 3], [0, 3]], [[1.6, 3], [4, 0]]], I: [[[2, 0], [2, 6]]], S: [[[4, 6], [0, 6]], [[0, 6], [0, 3]], [[0, 3], [4, 3]], [[4, 3], [4, 0]], [[4, 0], [0, 0]]],
  M: [[[0, 0], [0, 6]], [[0, 6], [2, 2]], [[2, 2], [4, 6]], [[4, 6], [4, 0]]], G: [[[4, 6], [0, 6]], [[0, 6], [0, 0]], [[0, 0], [4, 0]], [[4, 0], [4, 3]], [[4, 3], [2, 3]]]};
function motto(t: BuildingTools, F: FR, text: string, s: number, y: number, h: number) {
  const k = h / 6, step = 5.5 / text.length, s0 = s - 2.72; [...text].forEach((c, n) => { for (const [p, q] of STROKES[c] ?? []) ribbon(t, F, [p, q].map(([x, v]): V2 => [s0 + n * step + x * k * 0.75, y + v * k]), 0.05, 0.02, C.gold, 0.05); });
}

export function buildGrooteMuseum(b: BuildingTools) {
  const L0 = line(A as P2, B as P2), P = (s: number, d: number): P2 => [L0.A[0] + L0.U[0] * s + L0.N[0] * d, L0.A[1] + L0.U[1] * s + L0.N[1] * d];
  const rear = (s: number): P2 => { const k = s / L0.L; return [REAR_A[0] + (REAR_B[0] - REAR_A[0]) * k, REAR_A[1] + (REAR_B[1] - REAR_A[1]) * k]; };
  const end = L0.L, left = [P(0, 0), P(BAY[0], 0), rear(BAY[0]), rear(0)], mid = [P(BAY[0], OUT), P(BAY[1], OUT), rear(BAY[1]), rear(BAY[0])], right = [P(BAY[1], 0), P(end, 0), rear(end), rear(BAY[1])];
  const right0 = end - BAY[1], fromLeft = (s: number) => s, fromRight = (s: number) => right0 - s * right0 / LEN;
  const bay = line(mid[0], mid[1]), c = bay.L / 2, R = 2.75;
  const fronts: Front[] = [wing('gml', line(left[0], left[1]), fromLeft, true), wing('gmr', line(right[0], right[1]), fromRight, true), wing('gmgr', line(left[2], left[3]), fromRight, false), wing('gmgl', line(right[2], right[3]), fromLeft, false)];
  const leaf = (s: number, w: number, cols: number): Win => at(s, w, [0.12, 5.45], {depth: 0.5, back: C.dark, frame: C.dark, cols, rows: 5, edge: 0.09, bar: 0.05, sill: false});
  fronts.push(front('gmc', bay, [[99, C.white]], [leaf(c - 2.3, 1.12, 1), leaf(c, 2.35, 2), leaf(c + 2.3, 1.12, 1), at(c, 2 * R, [8.36, 8.36 + R], {depth: 0.3, edge: 0.04, bar: 0.07, cols: 4, rows: 1, frame: C.frame, sill: false}, {head: {spring: 8.38, segmental: true, seg: 10, sash: {c: C.frame, w: 0.1, fan: 5}}} as Partial<Win>)], (t, F) => {
    courses(t, F, 0.45, MID); archBand(t, F, c, 8.36, 2 * R, R, C.white, 0.42, 0.16);
    for (const g of [-1, 1]) {
      slab(t, F.f, c + g * 4.35, 0, 1.95, 5.6, 0.16, C.white, 0); slab(t, F.f, c + g * 4.35, 5.6, 2.15, 0.6, 0.42, C.white, 0); slab(t, F.f, c + g * 4.85, 6.2, 0.9, 8.1, 0.14, C.white, 0);
      slab(t, F.f, c + g * 1.46, 0, 0.5, 0.45, 0.36, C.white, 0); slab(t, F.f, c + g * 1.46, 0.45, 0.4, 4.6, 0.28, C.white, 0); slab(t, F.f, c + g * 1.46, 5.05, 0.52, 0.42, 0.36, C.white, 0); lion(t, F, c + g * 4.3, -g);
      for (const y of [3.0, 4.6]) for (const x of [-0.55, 0.55]) lump(t, F, c + g * 4.35 + x, y, 0.05, 0.05, 0.03, C.dark, 0.16);
      slab(t, F.f, c + g * 3.6, 12.1, 0.09, 1.7, 0.05, C.white, 0);
    }
    for (const y of [12.1, 13.75]) slab(t, F.f, c, y, 7.2, 0.09, 0.05, C.white, 0);
    slab(t, F.f, c, 6.55, 6.0, 0.95, 0.05, C.white, 0); motto(t, F, 'NATURA ARTIS MAGISTRA', c, 6.86, 0.32);
    slab(t, F.f, c, 0, 6.6, 0.12, 0.6, C.foot, 0);
  }));
  // both ends: one upper window, on the Artisplein side also a doorway, between plaster corners
  const ends: [string, P2, P2, number, boolean][] = [['gme', left[3], left[0], 5.75, false], ['gmw', right[1], right[2], 5.6, true]];
  for (const [tag, p, q, s, door] of ends) fronts.push(front(tag, line(p, q), [[99, C.brick]], [at(s, 1.7, [8.9, 12.1], SASH(2, 3)), door ? at(s, 1.75, [1.3, 4.6], SASH(2, 3)) : at(s, 1.9, [0.45, 4.6], SASH(2, 2, {sill: false}))], (t, F) => {
    courses(t, F, 0.35); surround(t, F, s, [8.9, 12.1], 1.7); if (door) surround(t, F, s, [1.3, 4.6], 1.75); else surround(t, F, s, [0.45, 4.6], 1.9); strip(t, F, 0.7, 1.4); strip(t, F, F.len - 0.7, 1.4);
  }));
  // the round bay on the garden, one facet for each mapped edge
  RING.slice(0, -1).forEach((p, k) => { const G = line(p as P2, RING[k + 1] as P2), open = k % 2 === 0; fronts.unshift(front(`gmb${k}`, G, [[99, C.brick]], open ? [at(G.L / 2, 1.3, LOW, SASH(2, 4)), at(G.L / 2, 1.3, HIGH, SASH(2, 3))] : [], (t, F) => { courses(t, F, 0.15); if (open) for (const y of [LOW, HIGH]) surround(t, F, G.L / 2, y, 1.3); })); });
  const raw = {nativeRings: []};
  raiseBoxes(b, raw, joinShells(hippedPrism(left, EAVES, DECK, [5.3, 0, 5.3, 5.3]), hippedPrism(mid, MID, DECK, [5.3 + OUT, 0, 5.3, 0]), hippedPrism(right, EAVES, DECK, [5.3, 5.3, 5.3, 0]), prisms([{ring: [...RING] as P2[], y: EAVES}])), fronts,
    {wall: C.brick, roof: C.slate, ledge: C.white, frame: C.frame, walls: [C.brick, C.white, C.brick, C.brick]}, () => true);
  // the ventilation box on the ridge
  const f = line(P(BAY[0] + 5.6, -5), P(BAY[0] + 7.4, -5)); slab(b, {origin: f.A, tangent: f.U, n: f.N}, 0.9, DECK - 0.6, 1.7, 1.3, 1.2, C.foot, 0);
}
