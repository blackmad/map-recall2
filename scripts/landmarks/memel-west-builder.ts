/**
 * Memeleiland west of the bridge (BAG panden 0363100012247159 and ...247158 over the garage ...247250, 2018): two blocks of five storeys
 * joined by a white glazed bridge high over an open passage to the quay. Ten houses in a row, each its own brick with white courses:
 * red corner houses at both ends (white window frames, a glazed white bay, a cut corner with balconies, loggias on the water),
 * tan, brown, wine red, dark brown with white diamonds, tan again, cream. The top storey is white under a stepped cornice and
 * stands back on the water side behind roof terraces. Read off Gemeente Amsterdam panoramas of 2022-06-22 (park, west end) and
 * 2024-2025 (bridge, water), CC BY 4.0; heights 3DBAG.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, planFrame, type Col, type FR, type P2} from './modern-front-kit';
import {beginParts, box, buildMass, endParts, grid, mirror, placer, rail, stripes, type Design, type Item, type MassWall} from './newbuild-kit';
import source from './memel-west-footprints.json';

type Boxes = NonNullable<Design['boxes']>;
const A: P2 = [-283.89, -207.1], U: P2 = [0.7618, 0.6477], V: P2 = [-U[1], U[0]];
const T = (t: number, v: number): P2 => [A[0] + U[0] * t + V[0] * v, A[1] + U[1] * t + V[1] * v];
const TOP = 16.5, DECK = 13.2, SETB = 12.7, REAR = 16, WATER = 19.1, L = 123.2;
const S = [3.65, 6.6, 9.55], H = 2.4, st = (a = 0, z = H): [number, number][] => S.map(y => [y + a, y + z]);
const BASE = {floors: [0, 3.4], cols: [], thin: true, railStep: 0.42, frame: 'white', railC: 'bronze', slab: 'concrete', base: [0.8, 'blue'], sill: [0.1, 0.05, 'stone']} satisfies Partial<Design>;
const TR = {bars: [0.32]}, G0: [number, number] = [0.9, 3.15];
type C = [number, number];
const cornice = (y = TOP): Design['extra'] => (b, F) => { box(b, F, 0, F.len, y - 0.85, y - 0.6, 0, 0.07, 'stone'); box(b, F, 0, F.len, y - 0.35, y + 0.02, 0, 0.16, 'stone'); };
/** an entrance recess in a grey stone frame: blue tiles, a door and a side light at its back */
const porch = (t: number, w: number, tile: Col = 'blue'): {item: Item; boxes: Boxes; draw: NonNullable<Design['extra']>} => ({
  item: {t, w, y: [0.04, 3.3], kind: 'hollow', deep: 1.3, c: tile},
  boxes: [[t - w / 2 - 0.32, t - w / 2, 0, 3.62, 0.12, 'concrete'], [t + w / 2, t + w / 2 + 0.32, 0, 3.62, 0.12, 'concrete'], [t - w / 2, t + w / 2, 3.3, 3.62, 0.12, 'concrete']],
  draw: (b, F) => { const q = (a: number, z: number, y0: number, y1: number, o: number, c: Col) => addPolys(b, F.f, [{pts: [[a, y0, o], [z, y0, o], [z, y1, o], [a, y1, o]]}], c);
    q(t + 0.25, t + 1.2, 0.1, 2.9, -1.265, 'stone'); q(t + 0.33, t + 1.12, 0.1, 2.2, -1.23, 'bronze'); q(t + 0.33, t + 1.12, 2.3, 2.82, -1.23, 'canopyGlass'); q(t - 0.95, t - 0.05, 0.9, 3, -1.265, 'bronze');
    box(b, F, t - w / 2 + 0.1, t - w / 2 + 1.1, 0.04, 1.35, -0.75, -0.6, 'stone'); }});
type P = ReturnType<typeof porch>;
const design = (wallC: Col, items: Item[], more: Partial<Design> & {p?: P[]; crown?: boolean} = {}): Design => { const {p = [], crown = true, ...d} = more;
  return {...BASE, wall: wallC, ...d, items: [...p.map(x => x.item), ...items], boxes: [...(d.boxes ?? []), ...p.flatMap(x => x.boxes)], extra: (b, F) => { for (const x of p) x.draw(b, F); if (crown) cornice()!(b, F); d.extra?.(b, F); }}; };
const near = (items: Item[], p: P[]): Item[] => [...items, ...p.map(x => ({...x.item, w: x.item.w + 0.66, y: [0, 3.65] as [number, number]}))];
const disc = (t: number, y: number, r = 0.27): Design['extra'] => (b, F) => addPolys(b, F.f, [{pts: Array.from({length: 10}, (_, k) => { const a = k / 10 * 2 * Math.PI; return [t + r * Math.cos(a), y + r * Math.sin(a), 0.045] as [number, number, number]; })}], 'stone');
const diamond = (t: number, y: number, w = 0.22, h = 0.3): Design['extra'] => (b, F) => addPolys(b, F.f, [{pts: [[t - w, y, 0.045], [t, y - h, 0.045], [t + w, y, 0.045], [t, y + h, 0.045]]}], 'stone');
const all = (...f: Design['extra'][]): Design['extra'] => (b, F) => f.forEach(x => x?.(b, F));
const lev = (...d: number[]) => S.flatMap(y => d.map(x => y + x));
/** projecting balconies with a rail of bars before tall windows */
const balc = (t: number, w: number, rows = st(-0.1)): Item[] => grid([[t, w]], rows, {kind: 'balcony', bw: w + 0.45, deep: 0.75, cols: 1, sill: undefined});
/** a rail of bars before full-height windows */
const rails = (cs: C[], ys: number[], y = 0.1): Design['extra'] => (b, F) => { for (const [t, w] of cs) for (const s of ys) rail(b, F, t - w / 2 - 0.03, t + w / 2 + 0.03, s + y, 0.07, 'bars', 'bronze', false, 0.9, 0.42); };

/* red corner house, t from the cut corner (1.1) to the neighbour */
const FRAME: Partial<Item> = {surround: [0.2, 0.09, 'stone'], sill: undefined, ...TR, cols: 1};
const WHITE: [number, number, Col][] = [[14.3, 20, 'stone']];
const hiW = (cs: C[]) => grid(cs, [[12.65, 14.75]], {...TR, cols: 1, sill: [0.12, 0.06, 'stone']});
const RED = (cs: C[], win: C, p: P, d: number): Design => design('brick', [...grid(cs, st(0.1), FRAME), ...hiW(cs), {t: win[0], w: win[1], y: G0, ...FRAME}], {zones: WHITE, p: [p], extra: disc(d, 2.3)});
const H1 = RED([[1.6, 0.95], [3.75, 0.95], [5.8, 0.95], [7.75, 0.95]], [7.75, 0.95], porch(4.4, 2.8, 'red'), 1.15);
const H10 = {...mirror(RED([[1.9, 0.95], [3.9, 0.95], [6, 0.95], [8, 0.95]], [1.9, 0.75], porch(4.7, 2.8, 'red'), 0.6), 10.3)};
/* the ends: t from the loggia corner on the water to the cut corner (west); the bridge end is its mirror image */
const END = (garage: boolean): Design => { const LEN = WATER - 1.1;
  const c: C[] = [[11.2, 1], [17.1 - 0.35, 1]], pan: C = [14.4, 1];
  const it: Item[] = [...grid(c, st(0.1), FRAME), ...grid([pan], st(1.4, H), {sill: undefined, cols: 1}), ...hiW([...c, pan]),
    ...(garage ? grid([[16.75, 1.1], [14.4, 1.1]], [[0.3, 3.2]], {surround: [0.16, 0.09, 'stone'], sill: undefined, bars: [0.75], cols: 1}) : [...grid(c, [[0.85, 3.1]], FRAME), {t: 14.4, w: 1, y: [2.1, 3.1] as C, surround: [0.2, 0.09, 'stone'], cols: 1} as Item]),
    ...(garage ? [{t: 1.9, w: 2.5, y: [3.65, 6.1] as C, cols: 3, bars: [0.4]}, {t: 0.9 + 0.4, w: 0.9, y: [0.7, 3.05] as C, surround: [0.12, 0.06, 'stone'], ...TR, cols: 1} as Item, ...grid([[1.9, 2.5]], [[6.75, 9], [9.7, 11.95]], {kind: 'loggia', deep: 1.8, c: 'brick'}), {t: 8.4, w: 4.4, y: [0.04, 2.5] as C, kind: 'gate'} as Item]
      : [...grid([[1.9, 2.5]], [[0.95, 3.2], [3.8, 6.1], [6.75, 9.1], [9.7, 12.05]], {kind: 'loggia', deep: 1.8, c: 'brick'}), {t: 6.5, w: 1.6, y: [0.7, 3.05] as C, cols: 2, sill: undefined} as Item, ...grid([[4.9, 0.6], [8.1, 0.6]], [[0.85, 3.1]], {cols: 1, ...TR})]),
    ...grid(garage ? [[5.4, 0.75], [7, 0.75]] : [[4.9, 0.6], [6.5, 1.6], [8.1, 0.6]], [[3.75, 6.05]])];
  return design('brick', it, {zones: WHITE, boxes: [...S.flatMap(y => [[13.7, 13.9, y - 0.1, y + H + 0.2, 0.09, 'stone'], [14.9, 15.1, y - 0.1, y + H + 0.2, 0.09, 'stone'], [13.9, 14.9, y - 0.1, y + 0.1, 0.09, 'stone'], [13.9, 14.9, y + H, y + H + 0.2, 0.09, 'stone'], [13.9, 14.9, y + 1.25, y + 1.4, 0.09, 'stone']] as Boxes), ...((garage ? [[5.8, 6.2, 0, 3.05, 0.1, 'blue'], [10.6, 11, 0, 3.05, 0.1, 'blue'], [6.2, 10.6, 2.5, 3.05, 0.1, 'blue']] : [[5.35, 5.65, 0.7, 3.4, 0.08, 'blue'], [7.35, 7.65, 0.7, 3.4, 0.08, 'blue'], [5.65, 7.35, 3.1, 3.4, 0.08, 'blue']]) as Boxes)],
    extra: all(disc(12.9, 4.95), disc(12.9, 7.9), disc(12.9, 10.85), disc(12.9, 13.7), rails(garage ? [[1.9, 2.5], [5.4, 0.75], [7, 0.75]] : [[4.9, 0.6], [6.5, 1.6], [8.1, 0.6]], [3.62])), base: [LEN > 0 ? 0.7 : 0, 'blue']}); };
const CUT = (shop: boolean): Design => ({...BASE, wall: 'brick', zones: WHITE, base: [shop ? 3.4 : 0.7, 'blue'], items: [...balc(0.78, 0.85), ...balc(0.78, 0.85, [[12.65, 14.75]]), {t: 0.78, w: 1, y: [shop ? 0.06 : 0.85, 3.1], cols: 1, bars: [0.75], kind: shop ? 'door' : 'window', ...(shop ? {c: 'glass'} : {})}], extra: cornice()});
/* the corner house on the water */
const RED_WATER = (n: number): Design => design('brick', [...grid([[1.9, 2.4]], [[6.75, 9], [9.7, 11.95]], {kind: 'loggia', deep: 1.8, c: 'brick'}), ...grid([[1.9, 2.4]], [[0.85, 3.1], [3.75, 6.05]], {cols: 3, surround: [0.16, 0.08, 'stone'], sill: undefined}), ...grid([[4.7, 1]], st(0.1).slice(1), FRAME), ...hiW([[1.9, 1], [4.7, 1]])], {zones: WHITE, extra: rails([[1.9, 2.4]], [0.75, 3.62]), base: [0.55 + n * 0, 'blue']});

/* 2 and 9: tan brick, white courses broken by many narrow windows, a white top storey with square windows */
const TOPW = (cs: C[]): Item[] => grid(cs, [[13.35, 15.1]], {cols: 1, surround: [0.12, 0.05, 'stone'], sill: undefined});
const H2 = (): Design => { const cs: C[] = [[2.35, 0.55], [4, 1.1], [6.15, 0.5], [7.9, 1], [9.5, 0.55], [10.9, 0.95]], p = [porch(4.9, 3, 'blue')];
  const it: Item[] = [...grid(cs, st(), {...TR, cols: 1}), ...balc(1.05, 0.95)], g: Item[] = [...grid(cs.slice(3), [G0], {...TR, cols: 1}), {t: 1.05, w: 1, y: G0, cols: 1}];
  return design('ochre', [...it, ...g, ...TOPW([[1.1, 1.05], [2.6, 1.05], [4.1, 1.05], [6.1, 1.05], [7.9, 1.05], [9.5, 1.05], [10.95, 1.05]])], {p, zones: [[12.75, 20, 'stone']], boxes: [[0, 12, 12.5, 12.8, 0.09, 'stone'], ...stripes(near([...it, ...g], p), 0.05, 11.95, [1.05, 2, 2.95, ...lev(0.2, 1.2, 2.2)], 0.3, 0.035, 'stone')]}); };
/* 3 and 8: brown brick, tall windows with rails, wide ones in the white top */
const H3 = (w: Col, cs: C[], low: C[], p: P[], top: C[], W: number): Design => { const it = grid(cs, st(0.02), {}), g = grid(low, [G0], TR);
  return design(w, [...it, ...g, ...grid(top, [[13.45, 14.95]], {cols: 2, surround: [0.12, 0.05, 'stone'], sill: undefined})], {p, zones: [[12.75, 20, 'stone']], extra: rails(cs, S), boxes: [[0, W, 12.5, 12.8, 0.09, 'stone'], ...stripes(near([...it, ...g], p), 0.05, W - 0.05, [1.1, 2.9, ...lev(0.2, 1.75, 2.35)], 0.2, 0.035, 'stone')]}); };
/* 4: wine red beside the passage, a glass box on the first floor */
const H4 = (): Design => { const cs: C[] = [[1.85, 0.6], [3.05, 1.1], [4.95, 1], [7.4, 1], [9.6, 1]], p = [porch(5.75, 2.9)], ys = [...S, 12.5].map(y => [y, y + 2.35] as C);
  const it = grid(cs, ys, TR).filter(i => !(i.t === 9.6 && i.y[0] === S[0])), g = grid([cs[0], cs[1], [9.4, 1]], [G0], TR);
  return design('red', [...it, ...g, {t: 9.5, w: 1.75, y: [3.5, 6.3], kind: 'bay', deep: 0.7, c: 'stone', cols: 2}], {p, extra: all(disc(0.7, 2.3), disc(10.75, 2.3)), boxes: [...stripes([...near(it, p), {t: 9.5, w: 1.8, y: [3.4, 6.3]}], 0.05, 11.25, [...lev(0.15, 1.15, 2.2), 12.7, 13.7, 14.7, 15.4], 0.3, 0.035, 'stone')]}); };
/* 5: dark brown, courses only above the second floor, diamonds, a white box */
const H5 = (): Design => { const cs: C[] = [[1.9, 0.9], [3.3, 0.5], [4.5, 1], [6.75, 0.95], [8.4, 0.95], [10, 0.8]], p = [porch(5.9, 2.7)], ys = [...S, 12.5].map(y => [y, y + 2.35] as C);
  const it = grid(cs, ys, TR).filter(i => i.t !== 1.9 || i.y[0] !== S[0]), g: Item[] = [{t: 2.2, w: 1.5, y: [0.05, 2.6], kind: 'gate'}, {t: 3.75, w: 0.6, y: G0, ...TR}, {t: 8.6, w: 1.1, y: G0, ...TR}];
  return design('pink', [...it, ...g, {t: 1.95, w: 1.35, y: [3.5, 6.35], kind: 'bay', deep: 0.75, c: 'stone', cols: 1}], {p, extra: all(...[0.8, 5.6, 9.2].map(t => diamond(t, 4.9, 0.24, 0.27)), diamond(0.8, 2.2, 0.24, 0.27), diamond(9.6, 2.2, 0.24, 0.27)), boxes: stripes(it, 0.05, 10.85, [6.45, ...lev(0.2, 1.2, 2.2).filter(y => y > 6.5), 12.7, 13.7, 14.7], 0.3, 0.035, 'stone')}); };
/* 6: tan brick again */
const H6 = (): Design => { const cs: C[] = [[2.1, 0.45], [3.4, 0.85], [4.7, 0.6], [6.3, 0.45], [7.6, 0.85], [8.8, 0.45], [9.95, 0.85], [11, 0.4]], p = [porch(4.4, 3)];
  const it: Item[] = [...grid(cs, st(), {...TR, cols: 1}), ...balc(0.95, 0.9)], g: Item[] = [...grid(cs.slice(4), [G0], {...TR, cols: 1}), {t: 0.95, w: 0.95, y: G0, ...TR, cols: 1}];
  return design('ochre', [...it, ...g, ...TOPW([[0.95, 0.9], [2.2, 0.9], [3.5, 0.9], [4.8, 0.9], [6.4, 0.9], [7.7, 0.9], [8.95, 0.9], [10.3, 0.9]])], {p, zones: [[12.75, 20, 'stone']], boxes: [[0, 11.6, 12.5, 12.8, 0.09, 'stone'], ...stripes(near([...it, ...g], p), 0.05, 11.55, [1.6, 2.7, ...lev(0.75, 1.9)], 0.22, 0.035, 'stone')]}); };
/* 7: cream brick below, white above, tall windows with glass rails */
const H7 = (): Design => { const cs: C[] = [[1.1, 1.05], [3.1, 1.05], [4.6, 1.05], [5.95, 1.05], [7.4, 1.05], [8.95, 1.05], [10.9, 0.95], [12.5, 0.95]], p = [porch(8.3, 2.6)];
  return design('gold', [...grid(cs, st(0), {frame: 'bronze', cols: 2}), ...grid([cs[0], cs[1], cs[3], cs[6], cs[7]], [G0], {frame: 'bronze', cols: 2}), ...grid(cs.map(([t, w], i) => [t, i % 4 ? w : 0.7]), [[12.5, 14.7]], {frame: 'bronze', cols: 1})], {p, base: [0.7, 'concrete'], zones: [[6.45, 20, 'stone']],
    extra: all((b, F) => { for (const [t, w] of cs) for (const y of S) rail(b, F, t - w / 2 - 0.03, t + w / 2 + 0.03, y + 0.05, 0.07, 'glass', 'bronze', false, 0.85); box(b, F, 0, F.len, TOP - 0.5, TOP + 0.05, 0, 0.55, 'stone'); }, ...[2.1, 9.9, 11.7].flatMap(t => [diamond(t, 4.85, 0.2, 0.42), diamond(t, 2.1, 0.2, 0.42)]))}); };

/** the water side: dark balconies with glass before wide glazing, changing places storey by storey */
const WATERSIDE = (w: Col, W: number, k0: number): Design => { const n = Math.max(2, Math.round(W / 4.5)), s = W / n, it: Item[] = [], bal: Item[] = [];
  for (let k = 0; k < n; k++) for (const [i, y] of S.entries()) { const t = s * (k + 0.5), on = (k + i + k0) % 2 === 0;
    if (on) bal.push({t: t - 0.5, w: 2, y: [y - 0.1, y + H], kind: 'balcony', bw: 3.3, deep: 1.7, cols: 2, rail: 'glass', slab: 'bronze', railC: 'bronze', sill: undefined}, {t: t + 1.25, w: 0.75, y: [y, y + H], cols: 1});
    else it.push({t: t - 0.9, w: 1.5, y: [y, y + H], cols: 2}, {t: t + 0.9, w: 1.3, y: [y, y + H], cols: 1, ...TR}); }
  const g = Array.from({length: n}, (_, k) => ({t: s * (k + 0.5), w: s - 1.2, y: [1.12, 3.2] as C, cols: 3}));
  return {...BASE, sill: undefined, wall: w, base: [1.05, 'blue'], items: [...bal, ...it, ...g], boxes: stripes([...bal, ...it], 0.05, W - 0.05, lev(1.9), 0.25, 0.035, 'stone'), extra: (b, F) => rail(b, F, 0.1, F.len - 0.1, DECK, -0.12, 'glass', 'bronze', false)}; };
const ROOFROOM = (W: number): Design => ({...BASE, base: undefined, wall: 'stone', items: Array.from({length: Math.max(2, Math.round(W / 3.9))}, (_, k, n = Math.max(2, Math.round(W / 3.9))) => ({t: W * (k + 0.5) / n, w: 2.7, y: [DECK + 0.15, 15.5] as C, cols: 3, sill: undefined}))});
const GAP = (w: Col, len: number, hidden: [number, number]): Design => { const cs = Array.from({length: Math.floor(len / 3)}, (_, k) => [1.6 + 3 * k, 1] as C).filter(([t]) => t < hidden[0] - 0.6 || t > hidden[1] + 0.6), it = grid(cs, st(), TR);
  return {...BASE, sill: undefined, wall: w, base: [1, w], items: it, boxes: stripes(it, 0.05, len - 0.05, [6.45, ...lev(0.2, 1.2, 2.2).filter(y => y > 6.5)], 0.3, 0.035, 'stone')}; };

export function buildMemelWest(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), g = planFrame([0, 0], [1, 0], [0, 1]), fr = (p: P2, q: P2): FR => g.fr(at(p), at(q));
  beginParts();
  const X = [11, 23, 35, 46.3, 52.1, 63, 74.6, 88, 99.6, 111.8];
  const d2 = H2(), house: [number, Design, Col, Design | null, Design | null][] = [
    [0, d2, 'ochre', null, null],
    [1, H3('pink', [[1.4, 1.2], [4.4, 2.3], [8, 1.25], [10.6, 1.2]], [[1.4, 1.3], [4.1, 1.3], [10.7, 1.2]], [porch(7.3, 2.7)], [[1.6, 1.8], [4.3, 1.8], [7, 0.9], [9.9, 1.8]], 12), 'pink', null, null],
    [2, H4(), 'red', GAP('red', SETB, [2, 9]), null],
    [4, H5(), 'pink', null, GAP('pink', SETB, [3.7, 10.7])],
    [5, H6(), 'ochre', null, null],
    [6, H7(), 'gold', null, null],
    [7, H3('red', [[1, 1], [2.75, 1], [4.55, 1], [6.55, 1.6], [8.6, 1.6], [10.6, 0.95]], [[2.6, 1.1], [7.4, 1.1], [9, 1.1], [10.5, 1]], [porch(5.2, 2.2)], [[1.2, 1.5], [3.1, 1.4], [5, 0.9], [6.9, 1.6], [8.7, 1.4], [10.5, 1.3]], 11.6), 'red', null, null],
    [8, mirror(d2, 12.2), 'ochre', null, null],
  ];
  // the entrances keep their own drawing when a design is turned round
  house[7][1] = (() => { const p = [porch(12.2 - 4.9, 3)], m = mirror(H2(), 12.2); return {...m, extra: (bb: BuildingTools, F: FR) => { p[0].draw(bb, F); cornice()!(bb, F); }} as Design; })();
  house.forEach(([i, d, c, right, left], n) => {
    const a = X[i], z = X[i + 1], W = z - a, back = REAR - SETB;
    buildMass(b, at, {ring: [T(a, 0), T(z, 0), T(z, SETB), T(a, SETB)], top: TOP, c, walls: [d, right ?? 'none', {d: ROOFROOM(W), from: DECK}, left ?? 'none']});
    const sideOf = (D: Design | null): MassWall => D ? {...D, items: grid([[back / 2, 1]], st(), TR), boxes: stripes(grid([[back / 2, 1]], st(), TR), 0.05, back - 0.05, lev(0.2, 1.2, 2.2), 0.3, 0.035, 'stone')} : 'none';
    buildMass(b, at, {ring: [T(a, SETB), T(z, SETB), T(z, REAR), T(a, REAR)], top: DECK, c, roof: 'concrete', walls: ['none', sideOf(right), WATERSIDE(c === 'gold' ? 'ochre' : c, W, n), sideOf(left)]});
  });
  // the corner houses
  const k = 1.1, flip = (d: Design, len: number): Design => { const m = mirror(d, len); return m; };
  const endW = END(false), endE0 = END(true), LEN = WATER - k;
  const endE = {...flip(endE0, LEN), extra: all(...[4.95, 7.9, 10.85, 13.7].map(y => disc(LEN - 12.9, y)), rails([[LEN - 1.9, 2.5], [LEN - 5.4, 0.75], [LEN - 7, 0.75]], [3.62]), cornice())};
  const red = {...H10, extra: all((bb, F) => porch(10.3 - 4.7, 2.8, 'red').draw(bb, F), cornice(), disc(9.7, 2.3))};
  const sideRed: MassWall = {d: {...BASE, base: undefined, wall: 'brick', items: grid([[WATER - REAR - 1.2, 0.8]], st(0.1), {...TR, cols: 1})}, from: 0};
  buildMass(b, at, {ring: [T(k, 0), T(X[0], 0), T(X[0], SETB), T(X[0], REAR), T(6.3, REAR), T(6.3, WATER), T(0, WATER), T(0, k)], top: TOP, c: 'brick', walls: [H1, 'none', {d: 'plain', from: DECK}, WATERSIDE('brick', X[0] - 6.3, 0), sideRed, RED_WATER(0), endW, CUT(false)]});
  buildMass(b, at, {ring: [T(X[9], 0), T(L - k, 0), T(L, k), T(L, WATER), T(L - 6.3, WATER), T(L - 6.3, REAR), T(X[9], REAR), T(X[9], SETB)], top: TOP, c: 'brick', walls: [red, CUT(true), endE, {...RED_WATER(1)}, sideRed, WATERSIDE('brick', L - 6.3 - X[9], 1), {d: 'plain', from: DECK}, 'none']});
  // the glazed bays: a prow on the park end, a box on the bridge end, both up through the cornice
  const pane2 = (len: number): Design => ({...BASE, base: undefined, wall: 'stone', items: grid([[len / 2, len - 0.5]], [[6.75, 9.1], [9.75, 12.1], [12.75, 16.1]], {...TR, cols: len > 1.7 ? 2 : 1, edge: 0.1, sill: undefined})});
  const bay = (r: P2[]) => { buildMass(b, at, {ring: r, y0: 6.25, top: 17.05, c: 'stone', soffit: 'stone', walls: r.map((p, i) => i === r.length - 1 ? {d: 'plain', from: TOP} as MassWall : pane2(Math.hypot(r[(i + 1) % r.length][0] - p[0], r[(i + 1) % r.length][1] - p[1])))}); };
  bay([T(0, WATER - 4.2), T(-0.9, WATER - 4.2), T(-1.85, WATER - 6.5), T(-0.9, WATER - 8.6), T(0, WATER - 8.6)]);
  bay([T(L, WATER - 7.9), T(L + 0.95, WATER - 7.9), T(L + 0.95, WATER - 4.7), T(L, WATER - 4.7)]);
  // the white bridge over the passage, open below
  const span = X[4] - X[3], glz = grid([[span / 2, span - 1.2]], [[6.95, 9.4], [9.55, 12.2]], {cols: 5, bars: [0.22], edge: 0.1, sill: undefined});
  const br: Design = {...BASE, base: undefined, wall: 'stone', items: glz};
  buildMass(b, at, {ring: [T(X[3], 2), T(X[4], 2), T(X[4], 9), T(X[3], 9)], y0: 6.4, top: DECK, c: 'stone', soffit: 'stone', walls: [br, 'none', br, 'none']});
  // the garage deck: five steps up into the passage, and the quay terrace on the water with its little cellar windows
  for (let i = 0; i < 5; i++) buildMass(b, at, {ring: [T(X[3] + 0.9, 0.2 + 0.35 * i), T(X[4] - 0.9, 0.2 + 0.35 * i), T(X[4] - 0.9, 0.55 + 0.35 * i), T(X[3] + 0.9, 0.55 + 0.35 * i)], top: 0.2 * (i + 1), c: 'brick', roof: 'brick', walls: ['plain', 'plain', 'none', 'plain']});
  buildMass(b, at, {ring: [T(X[3] - 0.05, 1.95), T(X[4] + 0.05, 1.95), T(X[4] + 0.05, REAR - 0.12), T(X[3] - 0.05, REAR - 0.12)], top: 1, c: 'brick', roof: 'brick', walls: ['plain', 'plain', 'plain', 'plain']});
  const q = L - 12.6, quay: Design = {...BASE, wall: 'blue', base: undefined, items: Array.from({length: 12}, (_, i) => ({t: 1 + q * (i + 0.5) / 12.3, w: 1, y: [0.3, 0.75] as C, cols: 1, sill: undefined, edge: 0.06}))};
  buildMass(b, at, {ring: [T(6.26, REAR - 0.1), T(L - 6.26, REAR - 0.1), T(L - 6.26, WATER - 0.02), T(6.26, WATER - 0.02)], top: 1.02, c: 'blue', roof: 'concrete', walls: ['plain', 'plain', quay, 'plain']});
  const Q = fr(T(L - 6.3, WATER), T(6.3, WATER)); for (const [s, e, n] of [[0.1, 64.7, 8], [70.7, Q.len - 0.1, 5]]) for (let i = 0; i < n; i++) rail(b, Q, s + (e - s) / n * i, s + (e - s) / n * (i + 1) - 0.06, 1.02, -0.1, 'glass', 'bronze', false);
  rail(b, Q, 64.7, 70.64, 1.02, -0.1, 'bars', 'bronze', false, 1.05, 0.3);
  endParts(b);
}
