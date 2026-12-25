/**
 * Memeleiland along the park (BAG pand 0363100012253898, 2023, 66 homes): one pand built as nine houses in red brick with cream courses.
 * From the bridge: a corner house on a blue-grey stone foot with white loggia frames on both bridge corners, a house with a tiled
 * mansard and white dormers, a house with two white framed bays, a tall one with a stepped cream top, a flat one with a slate foot,
 * a zigzag gable, a dark one, a striped one, and at the point a house with a waving parapet and round corner balconies.
 * Read off straightened Gemeente Amsterdam panoramas of 2022-12-14 (park front, point) and 2024-2025 (bridge), CC BY 4.0. The
 * water side is seen only at its west end (white balconies on posts); further along it follows the balconies on the aerial photo.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, face, planFrame, sub, type Col, type FR, type P2} from './modern-front-kit';
import {balconyFrame, beginParts, box, buildMass, buildRow, crest, endParts, grid, pane, placer, quoins, rail, storeys, stripes, type Design, type House, type Item} from './newbuild-kit';
import source from './memel-153-footprints.json';

type Boxes = NonNullable<Design['boxes']>;
const A: P2 = [-178.63, -117.35], U: P2 = [0.7626, 0.6469], V: P2 = [-U[1], U[0]];
/** t along the park front from the bridge, v behind it */
const T = (t: number, v: number): P2 => [A[0] + U[0] * t + V[0] * v, A[1] + U[1] * t + V[1] * v];
const BASE = {floors: [0, 3.4], cols: [], thin: true, frame: 'white', railC: 'stone', slab: 'stone'} satisfies Partial<Design>;
const SILL = 3.45, HEAD = 5.85;
const up = (n: number, a = SILL, z = HEAD) => storeys(a, z, 3, n);
const TR = {bars: [0.34]};
const course = (n: number, ...d: number[]) => Array.from({length: n}, (_, k) => d.map(x => SILL + 3 * k + x)).flat();
/** a window whose lowest part is a grey panel */
const sat = (cols: [number, number][], n: number, c: Col = 'concrete'): Item[] => [...grid(cols, up(n, SILL + 0.82)), ...grid(cols, up(n, SILL, SILL + 0.78), {kind: 'panel', c})];
const shop = (cols: [number, number][], foot = 0.6, more: Partial<Item> = {}) => grid(cols, [[foot, 2.82]], {frame: 'bronze', bars: [0.8], ...more});
const D = 14.65;

/* 1: the corner house at the bridge */
const h1 = (mid: number, cs: [number, number][], low: Item[]): Design => {
  const it = grid(cs, up(4), TR);
  return {...BASE, wall: 'brick', base: [4 - 0.02, 'blue'], items: [...it, ...low], boxes: [...quoins(it, course(4, 0.1, 1.2), 0.32, 0.17, 0.035, 'stone'), ...cs.flatMap(([t, w]) => [1, 2, 3].map(k => [t - w / 2 - 0.35, t + w / 2 + 0.35, SILL + 3 * k - 0.52, SILL + 3 * k - 0.34, 0.035, 'stone'] as Boxes[number])),
    [mid - 0.9, mid + 0.9, 14.95, 15.35, 0.03, 'concrete']]};
};
const steps = (len: number, a: number, z: number, y: number): Design['extra'] => (b, F) => crest(b, F, y, [[0, y + 0.1], [a, y + 0.1], [a + 0.01, y + 0.5], [z, y + 0.5], [z + 0.01, y + 0.1], [len, y + 0.1]], 0.35, 'brick', [0.16, 0.08, 'stone']);
const W1 = 11.25;
const H1_PARK: Design = {...h1(5.6, [[2.35, 1.85], [5.55, 1.8], [8.7, 1.8]], shop([[2.35, 1.85], [5.55, 1.8], [8.7, 1.8]], 0.55, {bars: [0.32, 0.82]})), extra: steps(W1, 3.6, 7.5, 16.4)};
const H1_WATER: Design = {...h1(5.6, [[2.4, 1.5], [5.7, 1.6], [8.7, 1.6]], [...shop([[2.4, 1.6], [5.7, 1.6]], 0.8), {t: 8.9, w: 3, y: [0.85, 2.95], kind: 'hollow', deep: 1.4, c: 'dark'}]), extra: steps(W1, 3.6, 7.5, 16.4)};
/* the bridge side: two flights of loggias in white frames, a tall framed entrance between them */
const FL = [3.2, 6.3, 9.4, 12.4, 14.6];
const H1_BRIDGE: Design = {...BASE, wall: 'brick', base: [3.4, 'blue'], items: [
  ...grid([[2.1, 3.5], [18.2, 3.5]], [[3.35, 5.9], [6.45, 9], [9.55, 12], [12.55, 14.9]], {kind: 'loggia', deep: 1.2, rail: 'none', c: 'stone'}),
  ...grid([[6.95, 1.5], [13.35, 1.5]], up(4), TR), ...grid([[10.15, 1.85]], up(4, SILL + 0.05).slice(1), {cols: 2, bars: [0.3]}), {t: 10.15, w: 1.85, y: [2.9, 5.45], cols: 2, bars: [0.25]},
  {t: 10.15, w: 1.85, y: [0.05, 2.35], cols: 2, bars: [0.75], c: 'dark'}, {t: 2, w: 2.9, y: [0.35, 2.9], frame: 'bronze', cols: 3, bars: [0.82]}, {t: 18, w: 3.2, y: [0.35, 2.9], frame: 'bronze', cols: 3, bars: [0.82]}, ...shop([[6.95, 1.5], [13.35, 1.5]], 0.1)],
  boxes: [...quoins(grid([[6.95, 1.5], [10.15, 1.85], [13.35, 1.5]], up(4)).filter(i => i.t !== 10.15 || i.y[0] > 5), course(4, 0.1, 1.2, 2.2), 0.32, 0.17, 0.035, 'stone'), [8.85, 9.17, 0, 5.7, 0.16, 'stone'], [11.13, 11.45, 0, 5.7, 0.16, 'stone'], [9.17, 11.13, 5.45, 5.7, 0.16, 'stone'], [9.17, 11.13, 2.4, 2.85, 0.08, 'stone'],
    ...[1, 2, 3].map(k => [8.9, 11.4, SILL + 3 * k - 0.52, SILL + 3 * k - 0.34, 0.035, 'stone'] as Boxes[number])],
  extra: (b, F) => { balconyFrame(b, F, [0.05, 1.45, 2.75, 4.1], FL, 0.95, 'stone', 'glass', {post: 0.24, slabT: 0.34}); balconyFrame(b, F, [F.len - 4.1, F.len - 2.75, F.len - 1.45, F.len - 0.05], FL, 0.95, 'stone', 'glass', {post: 0.24, slabT: 0.34}); steps(F.len, F.len / 2 - 1.8, F.len / 2 + 1.8, 16.4)!(b, F); }};

/* 2: the house with the mansard, t from its left */
const C2: [number, number][] = [[1.65, 1.45], [4.5, 1.45], [10.25, 1.45], [13.1, 1.45]];
const i2: Item[] = [...grid(C2, up(3), TR), {t: 7.35, w: 1.4, y: [7.27, 8.85], cols: 2}, {t: 7.35, w: 1.4, y: [10.27, 11.85], cols: 2}, ...grid([[7.35, 1.4]], [[6.46, 7.22], [9.46, 10.22]], {kind: 'panel', c: 'stone'})];
const H2: Design = {...BASE, wall: 'brick', base: [2.7, 'greyBrick'], items: [...i2, ...shop([C2[0], C2[2], C2[3]]), {t: 4.5, w: 1.45, y: [0.05, 2.82], frame: 'bronze', cols: 2, bars: [0.82]},
  {t: 7.35, w: 1.9, y: [3.5, 5.85], cols: 2, frame: 'ochre'}, {t: 7.35, w: 1.9, y: [0.05, 2.9], cols: 2, bars: [0.82], frame: 'ochre', c: 'dark'}],
  boxes: [...stripes([...i2, {t: 7.35, w: 2.7, y: [0, 6.2]}], 0.02, 15.2, [2.76, ...course(3, 0.07, 1.77, 2.36)], 0.18, 0.035, 'stone'), ...stripes([...i2, {t: 7.35, w: 2.7, y: [0, 6.2]}], 5.25, 9.5, course(3, 0.65, 1.22), 0.18, 0.035, 'stone'),
    [6, 6.4, 0, 6.2, 0.14, 'stone'], [8.3, 8.7, 0, 6.2, 0.14, 'stone'], [6.4, 8.3, 5.88, 6.2, 0.14, 'stone'], [6.4, 8.3, 2.95, 3.4, 0.05, 'canopyGlass'], [0, 15.25, 12.48, 12.75, 0.1, 'stone']]};

/* 3: two white framed bays */
const c3: [number, number][] = [[0.95, 0.8], [2.3, 0.8]], c3b: [number, number][] = [[6.75, 0.8], [8.05, 0.8]], c3c: [number, number][] = [[12.6, 0.8], [13.9, 0.8]], bay3: [number, number][] = [[4.3, 1.7], [10.6, 1.7]];
const i3: Item[] = [...grid([...c3, ...c3c], up(3), {bars: [0.34], cols: 1}), ...sat(c3b, 3), ...grid(bay3, up(3), {cols: 3, bars: [0.34]})];
const f3 = (t: number): Boxes => [[t - 1.22, t - 0.88, 3.05, 9.3, 0.16, 'stone'], [t + 0.88, t + 1.22, 3.05, 9.3, 0.16, 'stone'], [t - 0.88, t + 0.88, 3.05, 3.42, 0.16, 'stone'], [t - 0.88, t + 0.88, 5.9, 6.42, 0.16, 'stone'], [t - 0.88, t + 0.88, 8.9, 9.3, 0.16, 'stone'], [t - 1.2, t + 1.2, 12.55, 13.38, 0.12, 'stone']];
const g3 = grid([[0.95, 0.8], [2.3, 0.8], [3.6, 0.8], [4.95, 0.8], [9.95, 0.8], [11.25, 0.8], [12.6, 0.8], [13.9, 0.8]], [[0.45, 2.8]], {bars: [0.84], cols: 1});
const H3: Design = {...BASE, wall: 'red', base: [0.4, 'concrete'], items: [...i3, ...g3, {t: 7.4, w: 2.1, y: [0.05, 2.8], cols: 3, bars: [0.84], frame: 'ochre', c: 'dark'}],
  boxes: [...stripes([...i3, ...grid(bay3, [[3, 9.4]]).map(i => ({...i, w: 2.5}))], 0.02, 14.7, course(3, 0.07, 1.77, 2.35), 0.18, 0.035, 'stone'), ...stripes([...g3, {t: 7.4, w: 2.2, y: [0, 3]}], 0.02, 14.7, [2.3, 2.76], 0.18, 0.035, 'stone'), ...bay3.flatMap(([t]) => f3(t)), ...[[0, 3.08], [5.52, 9.38], [11.82, 14.74]].map(([a, z]) => [a, z, 12.62, 13.02, 0.07, 'stone'] as Boxes[number])]};

/* 4: the tall house with the stepped top */
const c4: [number, number][] = [[2.55, 1.45], [5.3, 1.45], [10.75, 1.45], [13.5, 1.45]];
const i4: Item[] = [...grid(c4, up(4), TR), ...sat([[8, 1.45]], 4).filter(i => i.y[0] > 6)];
const diamonds = (t: number): Design['extra'] => (b, F) => addPolys(b, F.f, [[-0.45, 0.12], [0, 0.18], [0.45, 0.12]].map(([d, r]) => ({pts: [[t + d - r, 15.9, 0.04], [t + d, 15.9 - r, 0.04], [t + d + r, 15.9, 0.04], [t + d, 15.9 + r, 0.04]]})), 'stone');
const top4 = (W: number): [number, number][] => [[0, 16.2], [1.3, 16.2], [1.31, 16.7], [3.95, 16.7], [3.96, 16.2], [W / 2 - 1.33, 16.2], [W / 2 - 1.32, 16.7], [W / 2 + 1.32, 16.7], [W / 2 + 1.33, 16.2], [W - 3.96, 16.2], [W - 3.95, 16.7], [W - 1.31, 16.7], [W - 1.3, 16.2], [W, 16.2]];
const H4: Design = {...BASE, wall: 'brick', base: [3.3, 'greyBrick'], items: [...i4, ...shop([c4[0], c4[1], c4[3]]), {t: 10.75, w: 1.45, y: [0.1, 2.82], frame: 'bronze', cols: 2, bars: [0.82]}, {t: 8, w: 1.85, y: [3.8, 5.85], frame: 'ochre', cols: 2}, {t: 8, w: 1.85, y: [0.05, 2.9], frame: 'ochre', cols: 2, bars: [0.82], c: 'dark'}],
  boxes: [...stripes([...i4, {t: 8, w: 1.9, y: [3, 6]}], 0.02, 16.05, [...course(4, 0.07, 0.8, 2.36)], 0.18, 0.035, 'stone'), [7.05, 8.95, 2.95, 3.7, 0.05, 'canopyGlass']],
  extra: (b, F) => { crest(b, F, 15.95, top4(F.len), 0.35, 'brick', [0.24, 0.1, 'stone']); for (const t of [2.63, F.len / 2, F.len - 2.63]) diamonds(t)!(b, F); }};

/* 5: slate foot, light blocks spread over the wall */
const i5: Item[] = [...grid([[1.75, 1.8], [4.55, 1.8]], up(3), {cols: 3, bars: [0.34]}), ...grid([[7.25, 0.5]], up(3), {cols: 1, bars: [0.34]})];
const dots5: Boxes = Array.from({length: 3}, (_, k) => [[0.2, 1.75], [0.72, 1.2], [0.72, 0.1], [2.8, 1.2], [2.8, 0.1], [2.75, 2.35], [3.15, 1.77], [3.15, 0.62], [3.5, 2.35], [3.5, 0.1], [5.65, 0.1], [5.65, 1.2], [5.9, 1.75], [5.9, 0.6], [6.2, 1.2], [6.2, 2.3], [8.35, 0.1], [8.35, 2.3], [8.75, 1.75], [8.75, 0.6]].map(([t, y]) => [t - 0.11, t + 0.11, SILL + 3 * k + y - 0.09, SILL + 3 * k + y + 0.09, 0.035, 'stone'] as Boxes[number])).flat();
const H5: Design = {...BASE, wall: 'red', base: [2.9, 'blue'], items: [...i5, ...grid([[1.75, 1.8], [4.55, 1.8]], [[0.1, 2.85]], {cols: 3, bars: [0.84], frame: 'bronze'}), {t: 7.25, w: 1.8, y: [0.05, 2.85], cols: 3, bars: [0.84], frame: 'ochre', c: 'dark'}],
  boxes: [...dots5, [0, 9, 11.92, 13.2, 0.08, 'stone']]};

/* 6: the zigzag */
const c6: [number, number][] = [[1.1, 0.8], [2.4, 0.8], [3.75, 0.8], [5.05, 0.8]], i6 = grid(c6, up(3), {cols: 1, bars: [0.34], surround: [0.13, 0.05, 'stone']});
const wide = (l: Item[]) => l.map(i => ({...i, w: i.w + 0.28}));
const g6: Item[] = [{t: 1.1, w: 0.8, y: [0.1, 2.8], cols: 1, bars: [0.86], surround: [0.13, 0.05, 'stone']}, ...grid(c6.slice(1), [[0.75, 2.8]], {cols: 1, bars: [0.84], surround: [0.13, 0.05, 'stone']})];
const H6: Design = {...BASE, wall: 'brick', base: [0.62, 'blue'], items: [...i6, ...g6], boxes: [...stripes(wide([...i6, ...g6]), 0.02, 6.33, [1.15, 1.7, 2.25, 2.8, ...course(3, 0.07, 0.62, 1.2, 1.77, 2.32)], 0.18, 0.035, 'stone')],
  extra: (b, F) => { const L = F.len; crest(b, F, 12.65, [[0, 12.8], [0.9, 13.65], [1.85, 13.05], [L / 2, 13.65], [L - 1.85, 13.05], [L - 0.9, 13.65], [L, 12.8]], 0.3, 'brick', [0.22, 0.08, 'stone']); }};

/* 7: grey panels and a framed entrance */
const c7: [number, number][] = [[1, 0.8], [2.3, 0.8], [3.7, 0.8], [5.05, 0.8], [10.05, 0.8], [11.4, 0.8], [12.8, 0.8], [14.1, 0.8]];
const i7: Item[] = [...sat(c7, 3), ...grid([[7.6, 1.45]], up(3).slice(1), TR)], g7 = grid(c7, [[0.8, 2.8]], {cols: 1, bars: [0.84]});
const s7: Item[] = [...i7, ...g7, {t: 7.6, w: 3.7, y: [0, 13]}];
const H7: Design = {...BASE, wall: 'red', base: [0.7, 'greyBrick'], items: [...i7, ...g7, {t: 7.6, w: 1.9, y: [3.5, 5.85], cols: 2, frame: 'ochre'}, {t: 7.6, w: 1.9, y: [0.05, 2.9], cols: 2, bars: [0.82], frame: 'ochre', c: 'dark'}],
  boxes: [...stripes(s7, 0.3, 14.6, [0.78, 2.24, 2.76, ...course(3, 0.07, 0.78, 1.75, 2.35)], 0.18, 0.035, 'stone').filter(q => q[0] < 5.7 || q[0] > 9.4),
    [6.2, 6.62, 0, 6.2, 0.14, 'stone'], [8.58, 9, 0, 6.2, 0.14, 'stone'], [6.62, 8.58, 5.9, 6.2, 0.14, 'stone'], [6.62, 8.58, 2.95, 3.4, 0.05, 'canopyGlass'], [0, 14.85, 12.6, 12.88, 0.1, 'stone'], ...[2.9, 7.6, 12.2].map(t => [t - 1.15, t + 1.15, 12.88, 13.25, 0.12, 'stone'] as Boxes[number])]};

/* 8: tall and striped */
const c8: [number, number][] = [[1.95, 1.35], [4.65, 1.35]], i8 = grid(c8, up(4), TR);
const H8: Design = {...BASE, wall: 'red', base: [2.7, 'greyBrick'], items: [...i8, ...shop([[1.95, 1.35]]), {t: 4.65, w: 1.6, y: [0.05, 2.82], frame: 'ochre', cols: 2, bars: [0.82], c: 'dark'}], boxes: [...stripes(i8, 0.02, 6.45, [2.78, ...course(4, 0.07, 0.65, 1.22, 1.77, 2.35), 15.7], 0.2, 0.035, 'stone')], coping: [0.3, 0.07, 'stone']};

/** The water side of a house: white balcony stacks on two posts (their middles in `st`), a door and a double window behind each, single windows between. */
const water = (wl: Col, foot: Col, W: number, n: number, st: number[], top: number, bw = 4, cop: Design['coping'] = [0.3, 0.07, 'stone']): Design => {
  const it: Item[] = [], low: Item[] = [], free: number[] = [];
  for (const s of st) { it.push(...grid([[s - 0.95, 1.5]], up(n, SILL + 0.4)), ...grid([[s + 0.95, 1.3]], up(n, SILL + 0.05), {cols: 2})); low.push({t: s, w: 3.1, y: [0.1, 2.75], cols: 4, bars: [0.84], frame: 'bronze'}); }
  for (let t = 1.1; t < W - 0.8; t += 0.1) if (![...st.map(s => [s, 2.05]), ...free.map(f => [f, 1.5])].some(([m, d]) => Math.abs(t - m) < d + 0.55)) free.push(Math.round(t * 10) / 10);
  it.push(...grid(free.map(t => [t, 0.9]), up(n), {cols: 1, ...TR})); low.push(...grid(free.map(t => [t, 1]), [[0.1, 2.75]], {cols: 1, bars: [0.84], frame: 'bronze'}));
  return {...BASE, wall: wl, base: [2.9, foot], items: [...it, ...low], boxes: stripes(it, 0.02, W - 0.02, course(n, 0.62, 1.2, 1.77, 2.35), 0.18, 0.035, 'stone'), coping: cop,
    extra: (b, F) => { for (const s of st) balconyFrame(b, F, [Math.max(0.05, s - bw / 2), Math.min(F.len - 0.05, s + bw / 2)], up(n + 1, SILL).map(([y]) => y).slice(0, n + 1), 1.6, 'stone', 'bars', {post: 0.13, slabT: 0.2, foot: 0, roof: false, step: 0.4}); }};
};

/* 9: the point */
const c9: [number, number][] = [[2.65, 1.6], [5.4, 1.6], [8.1, 1.6]];
const i9: Item[] = [...sat(c9, 4, 'blue').filter(i => i.t !== c9[0][0] || i.y[0] > 6), {t: 2.65, w: 1.6, y: [3.5, 5.7], cols: 2, bars: [0.6], frame: 'ochre'}];
const rows9 = course(4, 0.07, 0.85, 2.35);
const H9: Design = {...BASE, wall: 'red', items: i9, boxes: stripes(i9, 0.02, 12.7, rows9, 0.18, 0.035, 'stone')};
const H9_LOW: Design = {...BASE, wall: 'greyBrick', items: [{t: 2.65, w: 1.7, y: [0.05, 2.7], cols: 2, bars: [0.8], frame: 'ochre', c: 'dark'}, ...shop([[5.4, 1.6], [8.1, 1.6]], 0.6), {t: 13.7, w: 1.9, y: [0.2, 2.8], cols: 2, bars: [0.82], frame: 'bronze'}]};
const c9e: [number, number][] = [[1.8, 1.5], [4.9, 1.5], [8, 1.5], [11.1, 1.5]], i9e = sat(c9e, 4, 'blue');
const H9_END = (L: number): Design => ({...BASE, wall: 'red', items: i9e, boxes: stripes(i9e, 0.02, L - 0.02, rows9, 0.18, 0.035, 'stone')});
const END_LOW: Design = {...BASE, wall: 'greyBrick', items: [{t: 1.5, w: 1.9, y: [0.2, 2.8], cols: 2, bars: [0.82], frame: 'bronze'}, {t: 5, w: 2.4, y: [0.05, 2.75], kind: 'gate'}, ...shop([[8.2, 1.5], [11.2, 1.5], [14.4, 1.5]], 0.6)]};
/** glazed backs of the round balconies */
const HOLLOW = (L: number): Design => ({...BASE, wall: 'red', items: grid([[L / 2, L - 0.7]], up(4, SILL + 0.1, 5.75), {cols: 2})});
const WAVE = (L: number, hiL: boolean, hiR: boolean): [number, number][] => {
  const p: [number, number][] = [], n = Math.max(2, Math.round(L / 2.75)), m = 6;
  for (let i = 0; i <= n * m; i++) { const u = i / (n * m), t = u * L, k = Math.cos(u * n * 2 * Math.PI), end = Math.max(hiL ? 1 - t / 1.4 : 0, hiR ? 1 - (L - t) / 1.4 : 0); p.push([t, 16.18 - 0.3 * k * (end > 0 ? 0 : 1) + (end > 0 ? 0.8 * Math.min(1, end * 1.6) : 0)]); }
  return p;
};
/** a ring with its corner k rounded: radius r */
const round = (r: P2[], k: number, R: number, n = 5): P2[] => r.flatMap((p, i) => {
  if (i !== k) return [p];
  const a = r[(i + r.length - 1) % r.length], z = r[(i + 1) % r.length], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lz = Math.hypot(z[0] - p[0], z[1] - p[1]);
  const ua: P2 = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], uz: P2 = [(z[0] - p[0]) / lz, (z[1] - p[1]) / lz], c: P2 = [p[0] + (ua[0] + uz[0]) * R, p[1] + (ua[1] + uz[1]) * R];
  return Array.from({length: n + 1}, (_, j) => { const w = j / n * Math.PI / 2; return [c[0] - uz[0] * R * Math.cos(w) - ua[0] * R * Math.sin(w), c[1] - uz[1] * R * Math.cos(w) - ua[1] * R * Math.sin(w)] as P2; });
});

export function buildMemel153(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), g = planFrame([0, 0], [1, 0], [0, 1]), fr = (p: P2, q: P2): FR => g.fr(at(p), at(q));
  const E = [12.1, 27.35, 42.1, 58.2, 67.2, 73.5, 88.4, 94.95], w = (i: number) => E[i + 1] - E[i];
  // the balconies on the water, measured along the park front, turned to each house's own left
  const st = (i: number, ...t: number[]) => t.map(x => E[i + 1] - x);
  const houses: House[] = [
    {w: w(0), top: 12.7, front: H2, rear: water('red', 'greyBrick', w(0), 3, st(0, 16.2, 23.6), 12.7)},
    {w: w(1), top: 13, front: H3, rear: water('red', 'concrete', w(1), 3, st(1, 35.3), 13)},
    {w: w(2), top: 15.95, front: {...H4}, rear: {...water('brick', 'greyBrick', w(2), 4, st(2, 47.5, 53), 16, 4.6, undefined), coping: undefined}},
    {w: w(3), top: 13.2, front: H5, rear: water('red', 'blue', w(3), 3, st(3, 62), 13.2)},
    {w: w(4), top: 12.65, front: H6, rear: water('brick', 'blue', w(4), 3, [2.6], 12.65, 3.8)},
    {w: w(5), top: 12.95, front: H7, rear: water('red', 'greyBrick', w(5), 3, st(5, 76.7, 83.8), 12.95)},
    {w: w(6), top: 16, front: H8, rear: water('red', 'greyBrick', w(6), 4, [2.5], 16)},
  ];
  buildRow(b, at, {front: [T(E[0], 0), T(E[7], 0)], rear: [T(E[0], D), T(E[7], D)], houses, left: 'none', right: 'none'});
  beginParts();
  // 1
  const L0 = 0.95, R0 = 12.1, DW = 20.2;
  buildMass(b, at, {ring: [T(L0, 0), T(R0, 0), T(R0, D), T(R0, DW), T(L0, DW)], top: 16.4, c: 'brick', walls: [H1_PARK, {d: 'plain', from: 12.7},
    {...BASE, wall: 'brick', base: [3.4, 'blue'], items: [...grid([[2.6, 1.5]], up(4), TR), ...shop([[2.6, 1.5]])]}, H1_WATER, H1_BRIDGE]});
  // the mansard of 2: tiles leaning back on both sides, white dormers standing on the wall
  const a = E[0], z = E[1], y0 = 12.72, y1 = 15.1, back = 0.75;
  for (const [F, s] of [[fr(T(a, 0), T(z, 0)), 1], [fr(T(z, D), T(a, D)), -1]] as [FR, number][]) {
    const L = F.len, at2 = (t: number, y: number, o = 0): [number, number, number] => [t, y, -back * (y - y0) / (y1 - y0) + o];
    addPolys(b, F.f, [{pts: [at2(0, y0), at2(L, y0), at2(L, y1), at2(0, y1)]}], 'slate');
    const dorm = s > 0 ? [1.65, 7.35, 13.05] : [3.75 - 0.9, 7.35, 11.15 + 0.9];
    for (const t of dorm) {
      const S = face(sub(F, t - 1.05, 2.1, 0.1), y0, 15.35, 'stone'), low = s > 0 && t === 7.35;
      addPolys(b, F.f, [{pts: [[t - 1.05, y0, -1], [t - 1.05, y0, 0.1], [t - 1.05, 15.35, 0.1], [t - 1.05, 15.35, -1]]}, {pts: [[t + 1.05, y0, 0.1], [t + 1.05, y0, -1], [t + 1.05, 15.35, -1], [t + 1.05, 15.35, 0.1]]}, {pts: [[t - 1.05, 15.35, 0.1], [t + 1.05, 15.35, 0.1], [t + 1.05, 15.35, -1], [t - 1.05, 15.35, -1]]}], 'stone');
      pane(b, S, 0.27, 1.83, low ? 13.25 : y0 + 0.1, 14.88, {frame: 'white', cols: 2, depth: 0.1, ...(low ? {} : {bars: [0.32]})});
    }
    if (s > 0) for (const t of [4.08, 4.98, 9.72, 10.62]) { addPolys(b, F.f, [{pts: [at2(t - 0.42, 13.05, 0.04), at2(t + 0.42, 13.05, 0.04), at2(t + 0.42, 14.25, 0.04), at2(t - 0.42, 14.25, 0.04)]}], 'frame'); addPolys(b, F.f, [{pts: [at2(t - 0.34, 13.14, 0.08), at2(t + 0.34, 13.14, 0.08), at2(t + 0.34, 14.16, 0.08), at2(t - 0.34, 14.16, 0.08)]}], 'glass'); }
  }
  const Q = fr(T(z, 0), T(z, D)); addPolys(b, Q.f, [{pts: [[0, 12.7, 0], [D, 12.7, 0], [D - back, y1, 0], [back, y1, 0]]}], 'slate');
  g.capUp(b, [T(a, back), T(z, back), T(z, D - back), T(a, D - back)].map(at) as P2[], y1, 'slate');
  // 9: foot, the body with two corners cut out, the round balconies and the waving parapet over all
  const s0 = E[7], s1 = 110.2, DE = 17.4, D2 = 19.9, n0 = 98.4, n1 = 107.8, k = 2.45, ft = 3.05;
  const low: P2[] = [T(s0, 0), T(s1, 0), T(s1, DE), T(n1, DE), T(n1, D2), T(n0, D2), T(n0, D), T(s0, D)];
  const LOWW: Design = {...BASE, wall: 'greyBrick', items: shop([[1.9, 1.5], [4.7, 1.5], [7.5, 1.5]], 0.3)};
  buildMass(b, at, {ring: low, top: ft, c: 'greyBrick', walls: [H9_LOW, END_LOW, 'plain', {...LOWW, items: shop([[1.25, 1.4]])}, LOWW, {...LOWW, items: shop([[2.6, 1.5]])}, {...LOWW, items: shop([[1.7, 1.5]])}, 'none']});
  const Lend = DE - k - 1.6;
  const body: P2[] = [T(s0, 0), T(s1 - k, 0), T(s1 - k, k), T(s1, k), T(s1, k + Lend), T(n1, k + Lend), T(n1, D2), T(n0, D2), T(n0, D), T(s0, D)];
  const inw = grid([[2.4, 1.5], [6.6, 1.5]], up(4), TR), side = grid([[2.6, 1.5]], up(4), TR);
  buildMass(b, at, {ring: body, y0: ft - 0.01, top: 15.95, c: 'red', walls: [H9, HOLLOW(k), HOLLOW(k), H9_END(Lend), HOLLOW(s1 - n1), HOLLOW(D2 - k - Lend), {...BASE, wall: 'red', items: inw, boxes: stripes(inw, 0.02, n1 - n0 - 0.02, rows9, 0.18, 0.035, 'stone')},
    {...BASE, wall: 'red', items: side, boxes: stripes(side, 0.02, D2 - D - 0.02, rows9, 0.18, 0.035, 'stone')}, water('red', 'greyBrick', n0 - s0, 4, [1.75], 16, 3.2), {d: 'plain', from: 15.9}]});
  const bowl = (r: P2[], k0: number, R: number, skip: number[]) => {
    const p = round(r, k0, R), n = p.length;
    for (let f = 0; f < 5; f++) {
      const Y = f < 4 ? SILL + 3 * f : 0, lo = f < 4 ? Y - 0.42 : 14.95, hi = f < 4 ? Y + 0.18 : 15.95;
      buildMass(b, at, {ring: p, y0: lo, top: hi, c: 'red', roof: f < 4 ? 'concrete' : 'slate', soffit: 'concrete', walls: p.map((_, i) => skip.includes(i) ? 'none' : 'plain')});
      for (let i = 0; i < n; i++) if (!skip.includes(i)) {
        const F = fr(p[i], p[(i + 1) % n]);
        if (f < 4) { box(b, F, 0, F.len, lo + 0.02, lo + 0.2, 0, 0.035, 'stone'); rail(b, F, 0, F.len, hi, -0.08, 'bars', 'stone', false, 0.95); }
        else { crest(b, F, 15.95, [[0, 16.95], [F.len, 16.95]], 0.3, 'red', [0.24, 0.08, 'stone']); }
      }
    }
  };
  bowl([T(s1 - k, 0), T(s1, 0), T(s1, k), T(s1 - k, k)], 1, 1.7, [7, 8]);
  const e0 = k + Lend; bowl([T(n1, e0), T(s1, e0), T(s1, DE), T(n1, DE)], 2, 1.6, [0, 8]);
  const F1 = fr(T(s0, 0), T(s1 - k, 0)), F2 = fr(T(s1, k), T(s1, e0)), F3 = fr(T(n1, D2), T(n0, D2));
  crest(b, F1, 15.95, WAVE(F1.len, false, true), 0.3, 'red', [0.24, 0.08, 'stone']);
  crest(b, F2, 15.95, WAVE(F2.len, true, true), 0.3, 'red', [0.24, 0.08, 'stone']);
  crest(b, F3, 15.95, WAVE(F3.len, false, false), 0.3, 'red', [0.24, 0.08, 'stone']);
  endParts(b);
}
