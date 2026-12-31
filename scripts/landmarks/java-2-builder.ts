/**
 * The corners and the later part of the Javastraat: the café and shop corners, the homes, club house and school of 1910 to 1914 round the
 * Molukkenstraat, and the brick flats of 1924. Sizes were read off rectified panoramas of 2018-12 to 2025 (Gemeente Amsterdam, CC BY 4.0).
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './hand-block-kit';
import {railing, rect, type Col, type Look, type Slope} from './amsterdam-1900/pieces';
import {BRICK, doors, GREY, PAINT, shop, STONE, TRIM, win, WOOD, type Bay} from './amsterdam-1910-row';
import {all, loose, type Line, type Piece} from './amsterdam-1870-row';
import {cornerBody, overhang} from './amsterdam-1930-row';
import {hoist} from './overtoom-200-builder';
import {box, BROWN, homes, lid, OCHRE, pairs, point, RED, STREET, three, withHomes, type House, type Roof} from './java-builder';

const PLAIN: Look = {...BRICK, arch: 'brick'}, FLATS: Look = {...BRICK, wall: 'pink', arch: 'greyBrick'}, DARK: Look = {...BRICK, wall: 'blue', arch: 'greyBrick'};
/** Storeys: the window's sill and head, the floor behind its balcony. */
const at = (...l: [number, number, number][]) => l.map(([sill, head, floor]) => ({sill, head, floor}));
const flat = (e: number): Slope => ({eaves: e, roof: e + 0.12, lean: 0.35});
const tiled = (e: number, up = 1.1): Slope => ({eaves: e, roof: e + up, lean: 1.1});
const b1 = (ts: number[], w: number, o: Partial<Bay> = {}): Bay[] => ts.map(t => ({t, w, ...o}));
/** A roof piece as the fields of a front. */
const on = (r: Roof, m: number, e: number): Partial<Line> => { const {top, more} = r(m, e); return {tops: top ? [top] : [], ...(more ? {more} : {})}; };
/** Dark open balconies cut into the wall, with their railings. */
const loggias = (t: number, w: number, ys: [number, number][], iron: Col): Piece => p => { for (const [y, z] of ys) { p.face(rect(t - w / 2, t + w / 2, y, z), [], 0.015, 'green'); p.box(t - w / 2 - 0.05, t + w / 2 + 0.05, y - 0.22, y, 0, 0.75, STONE); railing(p, {...BRICK, iron}, t - w / 2, t + w / 2, y, 0.95, 0.72, 0.16); } };
/** Dark brick between the windows of one storey. */
const between = (ys: [number, number][], spans: [number, number][]): Piece => p => { for (const [y, z] of ys) for (const [a, c] of spans) p.box(a, c, y - 0.04, z + 0.04, 0, 0.03, 'blue'); };
/** The white lintel over a row of front doors. */
const porch = (a: number, z: number, y = 2.75): Piece => p => { p.box(a, z, y, y + 0.42, 0, 0.22, TRIM); };

/* The flats of 1924: two mirrored houses share the stair doors in the middle. */
const S24 = at([4.2, 5.85, 3.7], [7.15, 8.9, 6.6], [10.1, 11.75, 9.5]);
/** The dark brick of their ground storey. */
const foot = (W: number) => ({paint: [[0.002, W - 0.002]] as [number, number][], col: 'blue' as Col});
const S24S: Line = {S: S24, slope: flat(13.3), k: FLATS, gutter: 'coping', heads: ['flat', 'flat', 'flat'], bays: [], g: {}};
const leaves = (t: number, n: number, c: Col = WOOD) => doors(t, n, c, 0.8);
const twin: House = W => { const m = W / 2; return {...S24S, bays: [...b1([2.05, W - 2.05], 2.65, {floors: [0, 1]}), ...b1([m - 0.62, m + 0.62], 0.78, {floors: [0, 1], raise: 0.5, low: 0.25}), ...b1([1.45, 3.95, m, W - 3.95, W - 1.45], 1.5, {floors: [2]})],
  more: porch(m - 1.85, m + 1.85), g: {foot: 3.5, ...foot(W), windows: [win(2.05, 2.65, 1.05, 2.8), win(W - 2.05, 2.65, 1.05, 2.8)], doors: leaves(m - 1.72, 4)}}; };
const single: House = W => ({...S24S, bays: [...b1([W - 1.75], 2.2, {floors: [0, 1]}), ...b1([0.5, 1.6], 0.72, {floors: [0, 1], raise: 0.5, low: 0.25}), ...b1([1.0, 3.2, W - 1.0], 1.4, {floors: [2]})], more: porch(0.1, 1.5), g: {...foot(W), windows: [win(W - 1.75, 2.2, 1.05, 2.8)], doors: leaves(0.35, 1)}});
/** The dark house between them, with a row of small windows under its roof. */
const tall: House = W => ({...S24S, k: DARK, S: [...S24, ...at([13.3, 14.1, 12.5])], slope: flat(15.75), heads: ['flat', 'flat', 'flat', 'flat'], bays: [...b1([W - 2.6], 2.65, {floors: [0, 1, 2]}), ...b1([0.65], 0.78, {floors: [0, 1, 2], raise: 0.5, low: 0.25}), ...b1([0.9, 2.1, 3.3, 4.5], 0.8, {floors: [3]})], g: {...foot(W), windows: [win(W - 2.6, 2.65, 1.05, 2.8)], doors: leaves(0.1, 1)}});
const beside: House = W => ({...S24S, bays: [...b1([2.0], 2.65), ...b1([W - 0.8], 0.78, {raise: 0.5, low: 0.25})], g: {...foot(W), windows: [win(2.0, 2.65, 1.05, 2.8)], doors: leaves(W - 1.8, 2)}});
/** Bands of three-light windows with dark brick between them; the stair on the left or the right, its window on the floors `lit`. */
const S26 = at([3.95, 5.2, 3.5], [6.85, 8.05, 6.4], [9.75, 10.95, 9.3]), Y26 = S26.map((f): [number, number] => [f.sill, f.head]);
const band = (stair: 'L' | 'R', lit: number[], c: Col = 'green'): House => W => { const f = (t: number) => stair === 'R' ? t : W - t, rest = [0, 1, 2].filter(i => !lit.includes(i)), a = f(1.35), z = f(3.5), l = Math.min(a, z), r = Math.max(a, z);
  return {S: S26, slope: flat(12.75), k: FLATS, gutter: 'coping', heads: ['flat', 'flat', 'flat'], bays: [...b1([a, z], 1.78), ...b1([f(5.45)], 0.75, {floors: lit}), ...b1([f(5.4)], 1.2, {floors: rest})],
    more: between(Y26, [[l + 0.95, r - 0.95]]), g: {foot: 3.1, ...foot(W), windows: [win((a + z) / 2, 3.0, 1.0, 2.5)], doors: doors(f(5.4) - 0.45, 1, c, 0.9)}}; };

/* 1913: plain fronts of brown brick with a tile roof and a block of brick at one end. */
const S13 = at([3.85, 5.8, 3.6], [6.8, 8.75, 6.25], [9.8, 11.7, 9.25]);
const plain = (T: number[], w: number[], door: number, m: number, half: number, k: Look = PLAIN): House => W => ({S: S13, foot: 3.6, slope: tiled(13.0), k, gutter: 'blocks', heads: ['flat', 'flat', 'flat'], bays: T.map((t, i) => ({t, w: w[i], ...(i === door ? {door: 1, wide: 1.7} : {})})), tops: [{m: m < 0 ? W + m : m, half: [[half, 15.4]], w: 0.9, y: [13.25, 14.35]}],
  g: {paint: [[0.05, W - 0.05]], col: GREY, shops: [shop(0.35, W - 1.6, GREY, 0.55, 2.95, 0.6)], doors: doors(W - 1.25, 1, 'dark', 0.85)}});
const S39 = at([4.4, 6.25, 3.9], [7.5, 9.4, 6.9], [10.6, 12.6, 10.0], [13.7, 15.5, 13.1]), F4: Line['heads'] = ['flat', 'flat', 'flat', 'flat'];
const four = (T: number[], g: Line['g'], o: Partial<Line> = {}): Line => ({S: S39, slope: flat(16.3), k: PLAIN, gutter: 'coping', heads: F4, bays: b1(T, 1.0), g, ...o});
const S43 = at([4.5, 6.35, 4.0], [7.5, 9.4, 6.95], [10.6, 12.5, 10.05]);
const stairs143: House = W => ({S: S43, slope: tiled(13.5), k: PLAIN, gutter: 'blocks', heads: ['flat', 'flat', 'flat'], bays: [...b1([1.0, 2.35], 1.0), ...b1([W - 1.5], 1.75, {raise: 0.85})], ...on(lid(1.9), 2.35, 13.5), dormers: [W - 1.4], g: {paint: [[0.05, W - 0.05]], col: PAINT, shops: [shop(0.35, W - 1.6, PAINT, 0.55, 2.95, 0.6)], doors: doors(W - 1.25, 1, 'green', 0.85)}});
const stairs149: House = W => ({S: S43, slope: tiled(13.5), k: PLAIN, gutter: 'blocks', heads: ['flat', 'flat', 'flat'], bays: [...b1([0.95], 0.95, {raise: 0.8}), {t: 2.8, w: 1.05, door: 0, wide: 1.7}, {t: 4.5, w: 1.0}], ...on(lid(1.9), 2.8, 13.5), dormers: [4.5], g: {paint: [[0.05, W - 0.05]], col: 'dark', shops: [shop(0.35, W - 0.35, 'dark', 0.55, 2.95, 0.6)]}});

/* The homes at the far end: the front of 1912 without its yellow brick, and one with wide balcony doors. */
const home = (side: 'L' | 'R', r: Roof, leaf: Col): House => withHomes(pairs(side, r, 'N', PAINT, {dy: 0.1, k: PLAIN, belt: undefined, gutter: 'blocks', lights: false}), W => side === 'R' ? homes(W - 2.0, [1.0, 2.6], leaf, 1.0) : homes(0.45, [W - 1.0, W - 2.6], leaf, 1.0));
const S55 = at([4.35, 5.9, 3.95], [7.4, 9.0, 6.9], [10.4, 12.0, 9.9]);
const broadHome = (side: 'L' | 'R'): House => W => { const f = (t: number) => side === 'R' ? t : W - t; return {S: S55, foot: 3.9, slope: tiled(12.95, 0.9), k: PLAIN, gutter: 'blocks', heads: ['flat', 'flat', 'flat'], bays: [{t: f(1.65), w: 1.8, door: 0, wide: 1.5}, ...b1([f(3.95), f(4.85)], 0.68)], ...on(point(2.5, 1.15), f(1.65), 12.95), g: homes(side === 'R' ? W - 2.1 : 0.55, [f(1.65)], 'dark', 1.75)}; };

type Seg = [P2, P2];
const run = (b: BuildingTools, list: [Seg, Line | House][]) => loose(b, STREET, list.map(q => q[0]), list.map(([[a, z], l]) => typeof l === 'function' ? l(Math.hypot(z[0] - a[0], z[1] - a[1])) : l));
type Build = (w: number, d: number, b: BuildingTools) => void;

/** No. 1: a café under three brick floors, and a tower of white bays on the corner. */
const java1: Build = (_w, _d, b) => {
  const S = at([5.6, 7.7, 5.0], [8.75, 10.75, 8.15], [11.75, 13.7, 11.15]), slope = tiled(14.9, 0.7), high = flat(18.3), up = [...S, ...at([14.9, 16.5, 14.3])], heads: Line['heads'] = ['arch', 'arch', 'arch', 'flat'], cafe: Line['g'] = {paint: [], shops: []}, c: P2 = [-3.58, 4.2], d: P2 = [1.3, 8.23];
  run(b, [
    [[[-3.9, -9.61], c], {S, slope, k: RED, gutter: 'blocks', heads, bays: [{t: 1.2, w: 1.05}, {t: 4.1, w: 2.35, door: 0, floors: [0, 1]}, {t: 4.1, w: 2.35, floors: [2]}, ...b1([7.4, 9.7, 12.1], 1.2)], more: hoist(3.5, 14.9, 1.7, 1.5), g: {doors: doors(0.4, 2, 'dark', 0.85), windows: [win(4.0, 1.6, 1.1, 3.2)], paint: [[5.3, 13.75]], col: PAINT, shops: [shop(5.6, 13.5, PAINT, 0.55, 3.1, 0.6)]}}],
    [[c, [-3.49, 8.09]], {S: up, slope: high, k: RED, gutter: 'coping', heads, more: overhang(18.7, 0.7), bays: b1([1.95], 1.05, {floors: [2, 3]}), oriels: [{t: 1.95, w: 3.5, on: [0, 1], white: true}], bare: true, g: {...cafe, paint: [[0.05, 3.85]], col: PAINT, shops: [shop(0.3, 3.6, PAINT, 0.55, 3.1, 0.6)]}}],
    [[[-3.49, 8.09], [-2.08, 9.18]], {S: up, slope: high, k: RED, gutter: 'coping', heads, more: overhang(18.7, 0.7), bays: b1([0.89], 1.0), bare: true, g: {paint: [[0.05, 1.7]], col: PAINT, doors: doors(0.45, 1, 'dark', 0.9)}}],
    [[[-2.08, 9.18], d], {S: up, slope: high, k: RED, gutter: 'coping', heads, more: overhang(18.7, 0.7), bays: [{t: 0.8, w: 1.05}, {t: 2.45, w: 1.05, door: 0, floors: [0, 1]}, {t: 2.45, w: 1.05, floors: [2, 3]}], bare: true, g: {paint: [[0.05, 3.4]], col: PAINT, shops: [shop(0.3, 3.2, PAINT, 0.55, 3.1, 0.6)]}}],
    [[d, [3.39, 7.64]], {S, slope, k: RED, gutter: 'blocks', heads, bays: b1([0.85], 1.0), deep: 6, g: {paint: [[0.05, 2.1]], col: PAINT, shops: [shop(0.2, 1.95, PAINT, 0.55, 3.1, 0.6)]}}],
  ]);
  cornerBody(b, [c, [-3.49, 8.09], [-2.08, 9.18], d], 4.5, high, RED);
};
/** Nos. 88 to 92: two houses, a wider one and the café on the corner. */
const java88: Build = (_w, _d, b) => {
  const S = at([4.1, 5.95, 3.65], [7.05, 9.05, 6.5], [10.0, 12.0, 9.5]), slope = tiled(13.1), o: Line = {S, slope, foot: 3.6, k: BROWN, gutter: 'blocks', heads: ['arch', 'arch', 'arch'], bays: [], g: {}}, sh = (a: number, z: number, W: number, d: number[] = []): Line['g'] => ({paint: [[0.05, W - 0.05]], col: PAINT, shops: [shop(a, z, PAINT, 0.55, 2.95, 0.6)], doors: d.flatMap(t => doors(t, 1, 'dark', 0.85))});
  const c: P2 = [-3.4, -4.93], q: P2 = [-15.06, -4.84], r: P2 = [-16.1, -3.31];
  run(b, [
    [[[15.87, -5.08], [10.5, -5.03]], three(box(2.1), 'R', PAINT, {dy: -0.55, belt: 'gold'})], [[[10.5, -5.03], [5.11, -4.99]], three(lid(1.9), 'L', PAINT, {dy: -0.55, belt: 'gold'})],
    [[[5.11, -4.99], c], {...o, bays: [...b1([1.25, 2.85], 1.05), {t: 4.5, w: 1.05, door: 0, wide: 1.7}, ...b1([7.0], 1.05)], ...on(box(2.1), 4.5, 13.1), dormers: [2.7, 7.0], g: sh(1.6, 8.1, 8.51, [0.35])}],
    [[c, q], {...o, bays: [...b1([2.1, 3.7, 5.3, 7.2], 1.0), {t: 9.9, w: 1.75}], dormers: [2.3, 5.8, 9.0], bare: true, g: sh(0.4, 11.3, 11.66)}],
    [[q, r], {...o, bays: [{t: 0.92, w: 1.05, door: 0, wide: 1.4}], tops: [{m: 0.92, half: [[0.9, 15.3]], w: 0.95, y: [13.25, 14.55]}], bare: true, g: {paint: [[0.05, 1.8]], col: PAINT, doors: doors(0.45, 1, 'red', 0.95)}}],
    [[r, [-14.95, 1.58]], {...o, bays: b1([1.45, 3.7], 1.05), dormers: [2.4], bare: true, g: sh(0.4, 3.3, 5.02, [3.75])}],
  ]);
  cornerBody(b, [c, q, r, [-14.95, 1.58]], 6, slope, BROWN);
};
/** No. 91: a shop round the corner under a block of brick. */
const java91: Build = (_w, _d, b) => {
  const S = at([4.5, 6.45, 4.05], [7.45, 9.4, 6.95], [10.45, 12.4, 9.95]), slope = tiled(13.6), o: Line = {S, slope, k: BROWN, gutter: 'blocks', heads: ['arch', 'arch', 'arch'], bays: [], bare: true, g: {}}, a: P2 = [-7.86, 3.39], q: P2 = [3.3, 3.3], r: P2 = [4.96, 1.13], z: P2 = [3.78, -4.18];
  run(b, [
    [[a, q], {...o, bays: [...b1([1.6], 1.05), {t: 3.1, w: 1.05, door: 0, wide: 1.7}, ...b1([4.6], 1.05), {t: 7.1, w: 1.2}, {t: 9.5, w: 1.9}], dormers: [1.6, 7.1, 9.4], ...on(box(2.4), 3.1, 13.6), g: {paint: [[0.05, 11.1]], col: 'dark', shops: [shop(0.4, 10.75, 'dark', 0.55, 3.1, 0.6)]}}],
    [[q, r], {...o, bays: [{t: 1.36, w: 1.1, door: 0, wide: 1.7}], tops: [{m: 1.36, half: [[1.33, 16.2]], w: 1.1, y: [13.6, 15.1]}], g: {paint: [[0.05, 2.65]], col: 'dark', doors: doors(0.85, 1, 'dark', 1.0)}}],
    [[r, z], {...o, bays: b1([3.8], 1.05), dormers: [3.0], g: {paint: [[0.05, 5.35]], col: 'dark', shops: [shop(0.4, 4.9, 'dark', 0.55, 3.1, 0.6)]}}],
  ]);
  cornerBody(b, [a, q, r, z], 5, slope, BROWN);
};
/** No. 93 (1988): flats over a chemist's, with red balconies and a taller corner. */
const java93: Build = (_w, _d, b) => {
  const S = at([5.2, 6.65, 4.5], [7.85, 9.35, 7.2], [10.6, 12.1, 9.9]), slope = flat(13.8), high = flat(15.55), o: Line = {S, slope, k: FLATS, gutter: 'coping', heads: ['flat', 'flat', 'flat', 'flat'], bays: [], g: {}}, up = [...S, ...at([13.35, 14.75, 12.7])], shops = (W: number, list: [number, number][], d: number[] = []): Line['g'] => ({paint: [[0.05, W - 0.05]], col: GREY, shops: list.map(([a, z]) => shop(a, z, GREY, 0.55, 3.0, 0.6)), doors: d.flatMap(t => doors(t, 1, PAINT, 0.9))});
  const s: P2 = [-10.15, -12.03], c: P2 = [-7.06, 2.21], q: P2 = [-5.6, 8.5], r: P2 = [-3.62, 10.1], m: P2 = [-0.02, 10.07], z: P2 = [9.32, 9.99], ys: [number, number][] = [[4.5, 6.65], [7.2, 9.35], [9.9, 12.1]];
  run(b, [
    [[s, c], {...o, bays: b1([1.6, 3.7, 11.4, 13.4], 1.35), deep: 9, more: loggias(7.4, 4.6, ys, 'red'), g: shops(14.57, [[10.6, 14.2]], [1.0, 3.3, 5.6, 8.2])}],
    [[c, q], {...o, S: up, slope: high, bays: [...b1([1.9], 1.5), ...b1([5.0], 2.0, {floors: [2, 3]}), ...b1([4.6], 0.8, {floors: [0, 1]})], bare: true, g: shops(6.45, [[0.4, 2.9], [3.5, 6.1]])}],
    [[q, r], {...o, S: up, slope: high, bays: [], oriels: [{t: 1.27, w: 1.9, on: [0, 1], white: true, depth: 0.45}], bare: true, g: {paint: [[0.05, 2.5]], col: PAINT, doors: doors(0.45, 2, PAINT, 0.8)}}],
    [[r, m], {...o, S: up, slope: high, bays: [...b1([2.0], 2.1, {floors: [2, 3]}), ...b1([2.6], 0.8, {floors: [0, 1]})], bare: true, g: shops(3.6, [[0.4, 3.2]])}],
    [[m, z], {...o, bays: [...b1([1.2, 3.4], 1.6, {floors: [0]}), ...b1([6.0], 1.3), ...b1([7.9], 1.05)], deep: 9, more: loggias(2.5, 4.0, [[7.2, 9.35], [9.9, 12.1]], 'red'), g: shops(9.34, [[0.3, 5.0]], [6.4, 7.6])}],
  ]);
  cornerBody(b, [c, q, r, m], 5, high, FLATS);
};
/** Nos. 116 to 130: the club house Eltheto between two brick towers, homes, a school and more homes. */
const java116: Build = (_w, _d, b) => {
  const YEL: Look = {...OCHRE, arch: 'sandstone'}, gold: Look = {...BRICK, arch: 'brick', frame: 'gold', sash: 'gold'}, tower = (m: number) => ({m, half: [[1.05, 17.8], [0.72, 17.8], [0.72, 17.4], [0.05, 17.4]] as [number, number][], w: 1.35, y: [14.3, 16.0] as [number, number], n: 2});
  const S126 = at([6.7, 9.7, 6.2], [11.4, 14.0, 10.8]), three3 = [1.8, 3.65, 5.5, 9.3, 11.15, 13.0, 16.85, 18.7, 20.55];
  run(b, [
    [[[9.47, -14.45], [-6.98, -14.26]], {S: at([5.3, 7.1, 4.65], [8.35, 10.2, 7.7], [11.3, 13.2, 10.65]), slope: tiled(14.75, 0.95), k: YEL, gutter: 'blocks', heads: ['flat', 'flat', 'flat'], bays: [...b1([1.05, 9.45, 15.4], 1.4), ...b1([2.85, 4.45, 6.1, 7.7, 11.35, 13.0], 1.15, {door: 0, wide: 1.62})], tops: [tower(1.06), tower(15.39)], dormers: [4.4, 11.3], more: hoist(7.8, 14.75, 1.8, 1.6),
      g: {windows: [win(2.7, 1.9, 0.9, 3.3), win(8.1, 1.9, 0.9, 3.3), win(12.2, 1.9, 0.9, 3.3)], doors: [...doors(0.4, 1, WOOD, 0.95), ...doors(4.5, 2, WOOD, 0.95), ...doors(9.6, 1, WOOD, 0.95), ...doors(14.0, 2, WOOD, 0.9)]}}],
    [[[19.2, -14.56], [9.47, -14.45]], {S: at([4.45, 6.1, 3.9], [7.45, 9.2, 6.9], [10.4, 12.1, 9.85]), slope: tiled(13.45, 0.8), foot: 3.85, k: YEL, gutter: 'blocks', heads: ['flat', 'flat', 'flat'], bays: [{t: 1.4, w: 1.15}, {t: 3.1, w: 0.95, door: 0, wide: 1.55}, {t: 4.45, w: 0.95}, {t: 5.85, w: 0.95}, {t: 7.2, w: 0.95, door: 0, wide: 1.55}, {t: 8.75, w: 1.15}], more: all(lid(1.9)(3.1, 13.45).more!, lid(1.9)(7.2, 13.45).more!), g: {windows: [3.1, 4.45, 5.85, 7.2].map(t => win(t, 1.0, 0.95, 2.75)), doors: [...doors(0.6, 2, 'green', 0.72), ...doors(7.95, 2, 'green', 0.72)]}}],
    [[[42.26, -14.82], [19.19, -14.56]], {S: S126, slope: flat(14.9), k: PLAIN, gutter: 'coping', heads: ['lintel', 'flat'], foot: 5.2, doorTop: 4.0, bays: b1(three3, 1.5), more: all(overhang(15.4, 1.0), p => { p.box(9.4, 9.75, 0, 4.75, 0, 0.12, STONE); p.box(12.55, 12.9, 0, 4.75, 0, 0.12, STONE); p.box(9.4, 12.9, 4.4, 4.75, 0, 0.14, STONE); }), g: {windows: three3.filter(t => t < 7 || t > 15).map(t => win(t, 1.5, 1.95, 4.8)), doors: doors(9.95, 2, 'red', 1.15)}}],
    [[[54.94, -15.0], [42.26, -14.82]], {S: at([3.95, 5.75, 3.5], [6.9, 8.65, 6.4], [9.7, 11.5, 9.2]), slope: flat(12.55), k: gold, gutter: 'blocks', heads: ['flat', 'flat', 'flat'], bays: [...b1([1.45, 3.25, 9.45, 11.25], 1.05), ...b1([4.5, 8.2], 0.5), ...b1([6.35], 1.3, {raise: -0.7, low: 0.7})], g: {foot: 3.0, windows: [win(1.45, 1.0, 0.8, 2.4), win(3.25, 1.0, 0.8, 2.4), win(9.45, 1.0, 0.8, 2.4), win(11.25, 1.0, 0.8, 2.4)], doors: doors(5.6, 2, 'gold', 0.72)}}],
  ]);
};
const java134: Build = (_w, _d, b) => {
  const side: P2 = [-3.25, 0.59], c: P2 = [-1.65, -6.55], z: P2 = [5.11, -5.03], slope = tiled(13.0), first = plain([0.85, 3.1, 4.7, 6.2], [1.15, 1.1, 1.1, 1.1], 2, 1.05, 1.03);
  run(b, [
    [[z, c], W => ({...first(W), bare: true})], [[c, side], {S: S13, foot: 3.6, slope, k: PLAIN, gutter: 'blocks', heads: ['flat', 'flat', 'flat'], bays: b1([1.2, 3.6, 6.1], 1.1), bare: true, g: {paint: [[0.05, 7.2]], col: GREY, shops: [shop(0.35, 5.6, GREY, 0.55, 2.95, 0.6)], doors: doors(6.0, 1, 'dark', 0.85)}}],
    [[[10.34, -3.86], z], plain([0.95, 2.75, 4.5], [1.1, 1.1, 1.1], 1, -0.98, 0.95)], [[[15.57, -2.69], [10.34, -3.86]], W => ({...plain([1.15, 3.1, 4.65], [1.1, 1.1, 0.6], 1, 1.3, 1.25)(W), g: {paint: [[0.05, W - 0.05]], col: GREY, windows: [win(2.65, 2.0, 0.95, 2.9)], doors: [...doors(0.45, 1, PAINT, 0.85), ...doors(W - 1.25, 1, 'dark', 0.85)]}})],
    [[[21.71, -1.31], [15.57, -2.69]], tall], [[[27.85, 0.06], [21.71, -1.31]], beside], [[[40.12, 2.81], [27.85, 0.06]], twin], [[[52.4, 5.56], [40.12, 2.81]], twin], [[[64.67, 8.31], [52.4, 5.56]], twin], [[[70.81, 9.69], [64.67, 8.31]], single],
  ]);
  cornerBody(b, [z, c, side], 6, slope, PLAIN);
};
const java139: Build = (_w, _d, b) => {
  const T = [2.7, 4.1, 6.6, 8.0], c: P2 = [34.48, 3.58], q: P2 = [46.72, 3.4], r: P2 = [47.5, 2.6], z: P2 = [47.55, -1.66], sh = (W: number, a: number, e: number, d: number[] = []): Line['g'] => ({paint: [[0.05, W - 0.05]], col: GREY, shops: [shop(a, e, GREY, 0.55, 2.95, 0.6)], doors: d.flatMap(t => doors(t, 1, 'dark', 0.85))});
  const late = {dy: 0.3, k: PLAIN, belt: undefined, gutter: 'blocks' as const};
  run(b, [
    [[[-3.93, 3.98], [4.01, 3.89]], four([1.0, 2.4, 4.6, 6.0], sh(7.94, 0.4, 6.3, [6.7]))], [[[4.01, 3.89], [11.95, 3.81]], four([1.9, 3.3, 5.7, 7.1], sh(7.94, 1.6, 7.5, [0.4]))],
    [[[11.95, 3.81], [18.1, 3.74]], stairs143], [[[18.1, 3.74], [23.56, 3.69]], pairs('R', point(2.6, 0.95), 'R', PAINT, late)], [[[23.56, 3.69], [29.02, 3.64]], pairs('L', point(2.6, 0.95), 'L', PAINT, late)], [[[29.02, 3.64], c], stairs149],
    [[c, q], four(T, {doors: doors(0.4, 1, 'dark', 0.85), windows: [win(2.7, 1.0, 0.9, 2.8), win(4.1, 1.0, 0.9, 2.8)], paint: [[5.5, 12.15]], col: PAINT, shops: [shop(5.8, 11.9, PAINT, 0.55, 2.95, 0.6)]}, {bare: true})],
    // their backs over the low shops on the Borneostraat, which runs askew behind them
    [[[34.45, -8.2], [18.12, -8.05]], {S: S43, slope: flat(13.6), k: {...PLAIN, iron: 'ochre'}, gutter: 'coping', heads: ['flat', 'flat', 'flat'], deep: 2, bays: [0, 1, 2].flatMap((i): Bay[] => [{t: 5.44 * i + 0.95, w: 1.0}, {t: 5.44 * i + 2.72, w: 1.7, door: 0, wide: 5.0}, {t: 5.44 * i + 4.5, w: 1.0}]), g: {}}],
    [[[36.6, -9.9], [22.0, -17.05]], {S: [], slope: flat(3.85), k: PLAIN, gutter: 'coping', deep: 6, bays: [], g: {paint: [[0.05, 16.2]], col: GREY, windows: [win(1.5, 1.7, 0.6, 2.9), win(3.6, 1.7, 0.6, 2.9)], shops: [shop(6.2, 10.0, GREY, 0.55, 2.95, 0.6), shop(11.6, 15.8, GREY, 0.55, 2.95, 0.6)], doors: [4.95, 10.35].flatMap(t => doors(t, 1, 'dark', 0.9))}}],
    [[q, r], four([], {paint: [[0.03, 1.08]], col: PAINT}, {bare: true})], [[r, z], four([1.2, 2.65], {paint: [[0.05, 4.2]], col: PAINT, shops: [shop(0.3, 3.9, PAINT, 0.55, 2.95, 0.6)]}, {bare: true})],
  ]);
  cornerBody(b, [c, q, r, z], 5, flat(16.3), PLAIN);
};
const java155: Build = (_w, _d, b) => {
  const P: P2[] = [[-4.57, 6.16], [0.96, 7.41], [6.49, 8.65], [11.91, 9.87], [17.32, 11.09], [22.74, 12.31], [28.15, 13.53], [33.56, 14.75], [38.98, 15.97], [44.39, 17.19], [49.75, 18.39]], s: P2 = [-1.81, -6.07], slope = tiled(12.95, 0.9);
  const list = [broadHome('R'), broadHome('L'), home('L', point(2.6, 0.95), 'dark'), home('R', point(2.6, 0.95), 'dark'), home('L', point(2.6, 0.95), WOOD), home('R', point(2.6, 0.95), WOOD), home('L', box(2.2, 1.0), WOOD), home('R', box(2.2, 1.0), WOOD), home('L', box(2.2, 1.0), WOOD), home('R', box(2.2, 1.0), WOOD)];
  run(b, [...list.map((h, i): [Seg, House] => [[P[i], P[i + 1]], W => ({...h(W), ...(i ? {} : {bare: true})})]),
    [[s, P[0]], {S: S55, foot: 3.9, slope, k: PLAIN, gutter: 'blocks', heads: ['flat', 'flat', 'flat'], bays: [...b1([2.2, 4.4, 8.4], 1.1), {t: 11.0, w: 1.1, door: 0, wide: 1.6}], bare: true, g: {doors: [...doors(2.9, 1, 'dark', 0.95), ...doors(6.9, 2, 'dark', 0.95)], windows: [win(1.4, 1.1, 1.0, 2.9), win(5.3, 1.1, 1.0, 2.9), win(11.0, 1.7, 0.9, 2.9)]}}]]);
  cornerBody(b, [s, P[0], P[1]], 5.4, slope, PLAIN);
};
const java158: Build = (_w, _d, b) => run(b, [
  [[[9.59, -4.37], [-8.72, -8.51]], W => ({...S24S, bays: [...b1([1.9, 10.9, 14.4], 2.55, {floors: [0, 1]}), ...b1([6.2, 7.3, 18.2], 0.75, {floors: [0, 1], raise: 0.5, low: 0.25}), ...b1([1.4, 3.9, 6.4, 8.9, 11.4, 14.0, 16.4], 1.5, {floors: [2]})], more: porch(6.3, 7.6),
    g: {windows: [1.45, 2.85, 4.25, 12.3, 14.25, 16.2].map((t, i) => win(t, i < 3 ? 1.3 : 1.8, 0.75, 2.9)), doors: [...doors(6.55, 1, WOOD, 0.85), ...doors(8.6, 2, 'dark', 1.0), ...doors(W - 1.0, 1, WOOD, 0.8)]}})],
  [[[21.98, -1.59], [9.59, -4.37]], twin],
  [[[28.17, -0.2], [21.98, -1.59]], W => ({...S24S, bays: [...b1([W - 1.95], 2.55), ...b1([0.5, 1.5], 0.72, {raise: 0.5, low: 0.25})], more: p => { p.slab(rect(0, 2.25, 3.2, 13.8), 0, 0.03, 'blue', S24.flatMap(f => [0.5, 1.5].map(t => rect(t - 0.37, t + 0.37, f.sill + 0.34, f.head - 0.24)))); }, g: {...foot(W), windows: [win(W - 1.95, 2.55, 1.05, 2.8)], doors: leaves(0.2, 2)}, bare: false})],
  [[[34.37, 1.19], [28.17, -0.2]], W => ({...S24S, k: {...DARK, wall: 'bronze', arch: 'bronze'}, slope: flat(13.8), bays: [...b1([2.9], 2.6), ...b1([0.45], 0.6, {low: 0.35})], more: p => { for (const f of S24) p.box(1.5, 4.3, f.sill - 0.22, f.sill - 0.08, 0, 0.3, TRIM); }, g: {windows: [win(2.9, 2.6, 1.05, 2.8), win(0.45, 0.6, 1.2, 2.4)], doors: leaves(W - 1.3, 1)}})],
]);
const java174: Build = (_w, _d, b) => {
  const P: P2[] = [[6.33, -5.25], [12.34, -3.91], [18.35, -2.56], [24.36, -1.21], [30.37, 0.14], [36.38, 1.49], [42.39, 2.83], [48.4, 4.18], [54.41, 5.53], [60.42, 6.88], [66.43, 8.23]], list = [band('L', [0]), band('R', [0]), band('L', [0, 1]), band('R', [0, 1]), band('L', [0, 1, 2], PAINT), band('R', [0, 1, 2], PAINT), band('L', [1, 2], PAINT), band('R', [1, 2], PAINT), band('L', [2], PAINT)];
  const slope = flat(12.75), z: P2 = [64.58, 16.49], end = band('R', [0], PAINT);
  run(b, [
    [[P[0], [-5.88, -7.99]], {S: S26, slope, k: FLATS, gutter: 'coping', heads: ['flat', 'flat', 'flat'], bays: [...b1([1.0, 3.6, 6.2, 8.6], 1.9), ...b1([11.7], 0.6)], more: between(Y26, [[2.0, 2.6], [4.6, 5.2], [7.2, 7.6]]), g: {foot: 3.1, ...foot(12.51), windows: [win(1.7, 1.9, 1.0, 2.5), win(3.7, 1.9, 1.0, 2.5), win(8.6, 2.0, 1.0, 2.5), win(11.7, 0.6, 1.0, 2.5)], doors: doors(5.3, 2, 'green', 0.8)}}],
    ...list.map((h, i): [Seg, House] => [[P[i + 1], P[i]], h]), [[P[10], P[9]], W => ({...end(W), bare: true})],
    [[z, P[10]], {S: S26, slope, k: FLATS, gutter: 'coping', heads: ['flat', 'flat', 'flat'], bays: b1([7.2], 1.6), bare: true, more: loggias(1.6, 2.6, [[3.5, 5.3], [6.4, 8.2], [9.3, 11.05]], 'dark'), g: {foot: 3.1, ...foot(8.46), windows: [win(1.6, 2.4, 1.0, 2.5), win(7.2, 1.7, 1.0, 2.5)]}}],
  ]);
  cornerBody(b, [z, P[10], P[9]], 5.4, slope, FLATS);
};

export const JAVASTRAAT_2: Record<string, Build> = {'jav-1': java1, 'jav-88': java88, 'jav-91': java91, 'jav-93': java93, 'jav-116-128': java116, 'jav-134-156': java134, 'jav-139-151': java139, 'jav-155-173': java155, 'jav-158-172': java158, 'jav-174-196': java174};
