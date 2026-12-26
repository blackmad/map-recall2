import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Front, type P2, type Win} from './hand-block-kit';
import {front, windowKinds} from './canal-monument-row-kit';
import {archBand, at, doorLeaf, quayRow, ribbon, type RowSource} from './quay-row-kit';
import {hipBoxes, lump, raiseBoxes, rusticated, saddle, sides, type HipBox} from './hip-block-kit';
import source from './sarphatistraat-370-footprints.json';

/**
 * Sarphatistraat 370, the officers' building of the Oranje-Nassau barracks: brown brick under a deep white entablature, three pavilions with
 * pediments and rusticated white corners, five windows between them, and behind the east pavilion a modern wing of white concrete frames with
 * brick panels down to the Singelgracht. Fronts are measured on straightened municipal panoramas; plan, eaves and ridges come from the
 * national height scan. The court side is not in any photo: it repeats the street side's windows. The two open floors at the end of the
 * modern wing are drawn as deep glass.
 */
const C = {brick: 'brick', panel: 'pink', white: 'stone', base: 'sandstone', roof: 'slate', frame: 'frame', dark: 'dark', door: 'green', arms: 'ochre', grid: 'concrete'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
type Line = ReturnType<typeof sides>[number];
const EAVES = 15.2, RIDGE = 18.4, REAR = -21.45, BACK = 1.72;
const GROUND: V2 = [0.8, 3.85], FIRST: V2 = [5, 7.75], SECOND: V2 = [9, 11.5];

const round = (s: number, w: number, y: V2, o: Win['o']): Win => at(s, w, y, o, {head: {spring: y[1] - w / 2}} as Partial<Win>);
const column = (s: number): Win[] => [round(s, 1.6, GROUND, SASH(4, 4)), ...[FIRST, SECOND].map(y => at(s, 1.55, y, SASH(4, 4), {head: {spring: y[1] - 0.14, segmental: true}} as Partial<Win>))];
/** The barracks' wall: stone foot, two string courses, the white entablature with a vent over every window. */
function wall(t: BuildingTools, F: FR, cols: number[], gate?: Win, wrap = 0) {
  const c = F.len / 2, w = F.len + (wrap ? 0.14 : 0), deep = (d: number): [number, number] => wrap ? [wrap + d, -wrap] : [d, 0], bar = (y0: number, y1: number, d: number, col: Col, over = 0) => { const [thick, out] = deep(d); slab(t, F.f, c, y0, w + over, y1 - y0, thick, col, out); };
  if (gate) { const g = gate.w / 2 + 0.2; longBand(t, F, 0, gate.s - g, 0, 0.6, 0.1, C.base); longBand(t, F, gate.s + g, F.len, 0, 0.6, 0.1, C.base); } else longBand(t, F, 0, F.len, 0, 0.6, 0.1, C.base);
  longBand(t, F, 0, F.len, 4.78, 4.9, 0.08, C.base); longBand(t, F, 0, F.len, 8.78, 8.9, 0.08, C.base);
  bar(12.75, 13, 0.12, C.white); bar(13, 14.4, 0.07, C.white); bar(14.4, 14.75, 0.3, C.white, wrap ? 0.4 : 0); bar(14.75, EAVES + 0.04, 0.6, C.white, wrap ? 1 : 0);
  for (const s of cols) {
    if (!wrap) slab(t, F.f, s, 13.45, 1.1, 0.32, 0.03, C.dark, 0.07);
    for (const [y0] of [FIRST, SECOND]) slab(t, F.f, s, y0 - 0.12, 1.75, 0.1, 0.12, C.base, 0);
    if (gate?.s !== s) { archBand(t, F, s, GROUND[1] - 0.8, 1.72, 0.86, C.white, 0.12, 0.05); slab(t, F.f, s, GROUND[0] - 0.14, 1.8, 0.14, 0.14, C.base, 0); }
  }
}
/** A pavilion's front: rusticated corners and the pediment before its own roof. */
function pavilion(tag: string, L: Line, mid: 'arms' | 'light', turned = false): Front {
  const c = L.L / 2, step = L.L > 15 ? 3.3 : 3.05, cols = [c - step, c, c + step], gate = round(c, mid === 'arms' ? 1.95 : 1.6, [0.15, mid === 'arms' ? 3.95 : 3.85], DOOR(2.6));
  const wins = turned ? cols.flatMap(column) : [...column(cols[0]), ...column(cols[2]), ...column(c).slice(1), gate];
  return front(tag, L, [[99, C.brick]], wins, (t, F) => {
    wall(t, F, cols, turned ? undefined : gate, BACK); if (!turned) { doorLeaf(t, F, gate, C.door); archBand(t, F, c, gate.y[1] - gate.w / 2, gate.w + 0.2, gate.w / 2 + 0.08, C.base, 0.3, 0.1); }
    if (mid === 'arms' && !turned) { for (const g of [-1, 1]) slab(t, F.f, c + g * 1.5, 0, 0.5, 4.3, 0.3, C.base, 0); slab(t, F.f, c, 4.35, 3.7, 0.24, 0.5, C.base, 0); }
    for (const s of [0.6, F.len - 0.6]) rusticated(t, F, s, 1.2, [0.6, 12.75], 0.62, 0.14, C.white);
    for (const g of [0, 1]) rusticated(t, {...F, f: {...F.f, origin: [F.f.origin[0] - F.f.n[0] * BACK, F.f.origin[1] - F.f.n[1] * BACK]}}, g ? F.len + 0.02 : -0.02, 0.16, [0.6, 12.75], 0.62, BACK, C.white);
    poly(t, F.f, 0, EAVES, [[0, 0], [F.len, 0], [c, RIDGE - EAVES]], 0.03, C.brick, 0);
    const rake = (d: number, h: number, out: number, y: number) => { for (const g of [-1, 1]) ribbon(t, F, (g < 0 ? [[-0.45, y], [c, RIDGE + y - EAVES + 0.12]] : [[c, RIDGE + y - EAVES + 0.12], [F.len + 0.45, y]]) as V2[], h, d, C.white, out); };
    rake(0.7, 0.3, -0.1, EAVES + 0.06); rake(0.35, 0.28, -0.05, EAVES - 0.2);
    if (mid === 'light') { poly(t, F.f, c, 16.55, Array.from({length: 12}, (_, k): V2 => [0.52 * Math.cos(k * Math.PI / 6), 0.52 * Math.sin(k * Math.PI / 6)]), 0.08, C.white, 0); poly(t, F.f, c, 16.55, Array.from({length: 12}, (_, k): V2 => [0.38 * Math.cos(k * Math.PI / 6), 0.38 * Math.sin(k * Math.PI / 6)]), 0.06, C.door, 0.08); }
    else if (!turned) { lump(t, F, c, 16.3, 0.55, 0.75, 0.16, C.arms); lump(t, F, c, 17.1, 0.4, 0.24, 0.2, C.arms); for (const g of [-1, 1]) { lump(t, F, c + g * 1.15, 16.2, 0.62, 0.3, 0.16, C.arms, 0, g * 0.5); lump(t, F, c + g * 0.85, 16.75, 0.24, 0.24, 0.2, C.arms); lump(t, F, c + g * 1.75, 15.95, 0.4, 0.14, 0.12, C.arms); } }
  });
}
const range = (tag: string, L: Line, cols: number[]): Front => front(tag, L, [[99, C.brick]], cols.flatMap(column), (t, F) => wall(t, F, cols));
/** The modern wing: white frames with a brick panel and its windows in every bay, glass in the two lower floors. */
function frames(tag: string, L: Line, piers: number[], glass: number[] = []): Front {
  const beams: V2[] = [[4.75, 5.1], [8.75, 9.1], [12.85, 13.25], [15.65, 16.34]], bays = piers.slice(1).map((s, k) => ({c: (piers[k] + s) / 2, w: s - piers[k] - 0.5, k}));
  const wins = bays.flatMap(({c, w, k}): Win[] => {
    const lower = ([[0.7, 4.7], [5.15, 8.7]] as V2[]).map(y => at(c, w, y, SASH(w > 3 ? 4 : 2, 1, {depth: 0.3})));
    if (glass.includes(k)) return [...lower, ...([[9.15, 12.8], [13.3, 15.6]] as V2[]).map(y => at(c, w, y, SASH(1, 1, {depth: 0.2})))];
    return [...lower, at(c, 1.6, [9.8, 12.35], SASH(3, 2)), ...[-0.52, 0.52].map(x => at(c + x, 0.55, [13.55, 15.4], SASH(1, 2)))];
  });
  return front(tag, L, [[99, C.panel]], wins, (t, F) => {
    longBand(t, F, 0, F.len, 0, 0.5, 0.12, C.base); for (const [a, z] of beams) longBand(t, F, 0, F.len, a, z, 0.2, C.grid);
    for (const s of piers) slab(t, F.f, s, 0, 0.42, 16.3, 0.24, C.grid, 0);
    for (const {c, k} of bays) if (!glass.includes(k)) { slab(t, F.f, c, 9.68, 1.75, 0.1, 0.1, C.white, 0); for (const x of [-0.52, 0.52]) slab(t, F.f, c + x, 13.43, 0.7, 0.1, 0.1, C.white, 0); }
  });
}

export function buildSarphatistraat370(b: BuildingTools) {
  const raw = source as unknown as RowSource & {corners: Record<'a' | 'c', P2>}, {P} = quayRow({...raw, nativeRings: []}, raw.corners.a, raw.corners.c);
  // seen from the street, from the east pavilion (s 0) to the west one; the roofs of the two ranges run on into the pavilions
  const gable = (w: number): HipBox['levels'] => [{y: EAVES, in: [0, 0, 0, 0]}, {y: RIDGE, in: [0, w / 2, 0, w / 2]}], mid = (REAR + 0) / 2;
  const pav = ([a, z]: V2, rear = REAR): HipBox => ({s: [a, z], d: [0, rear], levels: gable(z - a)}), run = (a: number, z: number): HipBox => ({s: [a, z], d: [-BACK, 2 * mid + BACK], levels: saddle(EAVES, 18.3, -BACK - mid)});
  const east = pav([0, 14.2], -22.25), centre = pav([34.74, 51.52]), west = pav([72.07, 86.25]), wing: HipBox = {s: [0.03, 14.1], d: [-22.27, -51.45], levels: [{y: 16.3, in: [0, 0, 0, 0]}]};
  const boxes = [east, centre, west, run(7.1, 43.13), run(43.13, 79.16), wing], [E, M, W, , , G] = boxes.map(v => sides(P, v));
  // a range's front, from pavilion to pavilion
  const part = (d: number, a: number, z: number): Line => sides(P, {s: [a, z], d: d < -9 ? [0, d] : [d, -30], levels: []})[d < -9 ? 2 : 0];
  const five = (n: number, step: number) => (L: Line) => Array.from({length: n}, (_, k) => L.L / 2 + (k - (n - 1) / 2) * step), cols = five(5, 3.65), D = 2 * mid + BACK;
  const ranges = [part(-BACK, 14.2, 34.74), part(-BACK, 51.52, 72.07), part(D, 14.2, 34.74), part(D, 51.52, 72.07)];
  const grid = (L: Line) => { const n = Math.round(L.L / 2.75); return Array.from({length: n + 1}, (_, k) => 0.21 + k * (L.L - 0.42) / n); };
  const fronts: Front[] = [
    pavilion('sar3e', E[0], 'light'), pavilion('sar3c', M[0], 'arms'), pavilion('sar3w', W[0], 'light'), pavilion('sar3cr', M[2], 'arms', true), pavilion('sar3wr', W[2], 'light', true),
    ...ranges.map((L, k) => range(`sar3r${k}`, L, cols(L))), range('sar3es', E[3], five(5, 3.8)(E[3])), range('sar3ws', W[1], five(5, 3.5)(W[1])),
    frames('sar3g1', G[1], grid(G[1])), frames('sar3g3', G[3], grid(G[3])), frames('sar3g2', G[2], [0.21, 5.95, 8.1, G[2].L - 0.21], [1]),
  ];
  raiseBoxes(b, raw, hipBoxes(P, boxes), fronts, {wall: C.brick, walls: [C.brick, C.brick, C.brick, C.brick, C.brick, C.panel], roof: C.roof, ledge: C.white, frame: C.frame}, () => true);
}
