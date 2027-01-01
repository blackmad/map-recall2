/**
 * Overtoom 306 to 356, the even side beyond the Vondelstraat houses (1899 to 1905): one line per house in the words of amsterdam-1910-row.ts.
 * Four fronts come back again and again: a chalet gable over a white bay (nos. 310, 314, 328, 330), a brick tower beside wide windows (312, 326, 332),
 * a white bay high up beside a low one (318, 324), and a brick gable over a white bay (320, 322). Nos. 334-340 and 346-348 are each one front repeated.
 *
 * Sizes were read off rectified panoramas of 2019-01 to 2023-01 (Gemeente Amsterdam, CC BY 4.0). A tram hides the lower floors of nos. 342, 344 and
 * 352 and a shelter those of nos. 346 and 348; those follow the houses beside them.
 */
import type {BuildingTools} from './cultural-builders';
import {archRing, rect, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BRICK, doors, GREY, PAINT, shop, STONE, TERRA, TILE, TRIM, win, WOOD, type Bay, type Front, type Head, type Top} from './amsterdam-1910-row';
import {all, at, cornice, course, loose, storeys, stripes, type Line, type Piece} from './amsterdam-1870-row';
import {slats} from './overtoom-builder';
import {flatDormer} from './clercq-even-builder';
import {bay, cornerBody, doorArch} from './amsterdam-1930-row';

const STREET = 'Overtoom', BROWN: Look = {...BRICK, arch: 'brick'}, RED: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, OCHRE: Look = {...BRICK, wall: 'sandstone', arch: 'sandstone'}, WHITE: Look = {...BRICK, wall: TRIM, arch: TRIM, trim: TRIM, sill: TRIM};
const FLAT: Head[] = ['flat', 'flat', 'flat', 'flat'], ARCH: Head[] = ['arch', 'arch', 'arch', 'arch'], BLOCKS: Head[] = ['blocks', 'blocks', 'blocks', 'blocks'];
const roof = (e: number, up = 1.6, lean = 1.2): Slope => ({eaves: e, roof: e + up, lean});
const on = (i: number[], bays: Bay[]): Bay[] => bays.map(c => ({...c, floors: i}));
const dk = (t0: number, n = 1, w = 0.85) => doors(t0, n, 'dark', w);
type Light = [number, number];
/** A white wooden bay with square corners. */
const box = (b: BuildingTools, t: number, w: number, lights: Light[], y0: number, y1: number, d = 0.44): Piece => bay(b, {...WHITE, wall: 'blue'}, [[t - w / 2 - 0.05, 0], [t - w / 2 - 0.05, d], [t + w / 2 + 0.05, d], [t + w / 2 + 0.05, 0]], lights, y0, y1, {lid: 0.14, side: 0.12});
/** Two round-headed windows of a ground-floor home. */
const homes = (ts: number[], y = 2.7): {g: Front['g']['windows']; arch: Piece} => ({g: ts.map(t => ({t, w: 1.1, sill: 1.05, head: y + 0.45})), arch: all(...ts.map(t => (p: Parameters<Piece>[0]) => { for (const s of [-1, 1]) p.box(t + s * 0.72 - 0.12, t + s * 0.72 + 0.12, y - 0.1, y + 0.1, 0, 0.06, STONE); }))});

/* A chalet: three windows, a white bay over two floors in the middle with a balcony on top, a timbered gable from side to side. */
function chalet(b: BuildingTools, W: number, k: Look): Line {
  const T = [0.19, 0.5, 0.82].map(u => u * W), m = W / 2, h = homes([T[1], T[2]]);
  return {k, S: storeys([4.25, 7.4, 10.65], [6.55, 9.7, 12.85]), e: 13.7, slope: roof(13.7, 1.3, 1.2), foot: 3.8, heads: BLOCKS, gutter: 'blocks', arches: [T[0]], doorTop: 2.85,
    bays: [...at([T[0], T[2]], 1.08), {t: T[1], w: 1.05, door: 2, wide: 1.7, floors: [2]}], tops: [{m, half: [[m - 0.12, 14.0], [0.05, 17.8]], w: 1.05, y: [13.75, 15.2], barge: true, hoist: false, coping: TRIM}],
    more: all(box(b, T[1], 1.5, [[4.4, 6.5], [7.6, 9.7]], 3.75, 10.35), h.arch, p => { archRing(p, {t: m, w: 3.3, sill: 14, spring: 14.55, crown: 16.35}, TERRA, {th: 0.14}); p.box(m - 0.06, m + 0.06, 16.45, 17.5, 0, 0.12, TERRA); for (const s of [-1, 1]) p.box(m + s * 2.3 - 0.06, m + s * 2.3 + 0.06, 12.9, 14.2, 0, 0.3, TERRA); }),
    g: {windows: h.g, doors: dk(T[0] - 0.7, 2, 0.64)}};
}
/* A brick tower with notched top over the stairs, and wide windows under a white lintel beside it, with a brick dormer. */
function tower(W: number, o: Partial<Line> = {}): Line {
  const a = 1.12, c = 4.1, notch: Piece = p => { for (let i = 0; i < 5; i++) p.box(0.14 + i * 0.47, 0.32 + i * 0.47, 17.05, 17.75, 0, 0.14, 'brick'); p.box(0, 2.24, 17.75, 18.3, 0, 0.16, 'brick'); p.box(-0.02, 2.26, 18.28, 18.42, -0.3, 0.2, STONE); p.box(0, 2.24, 16.75, 16.9, 0, 0.08, TRIM); };
  const ys = [4.35, 7.5, 10.7, 13.45], band: Piece = p => { for (const y of ys) { p.box(0, 0.5, y, y + 0.16, 0, 0.05, TRIM); p.box(1.74, 2.9, y, y + 0.16, 0, 0.05, TRIM); p.box(5.3, W, y, y + 0.16, 0, 0.05, TRIM); } };
  return {k: BROWN, S: storeys([4.55, 7.75, 10.95], [6.75, 9.95, 13.2]), e: 14.4, slope: roof(14.4, 1.4, 1.2), foot: 4.0, heads: ['blocks', 'blocks', 'round'], gutter: 'blocks', arches: [a], doorTop: 3.0, bays: [{t: a, w: 1.05}, {t: c, w: 2.1, head: 'white'}],
    tops: [{m: a, half: [], line: [[0, 18.3], [2.24, 18.3]], w: 1.05, at: a, y: [14.45, 16.55], hoist: false, coping: STONE}], more: all(notch, band, p => { flatDormer(p, {...BROWN, trim: 'brick'}, c, 1.55, 2, 14.55, 16.4); p.box(c - 1.0, c + 1.0, 16.4, 16.95, -0.3, 0.4, 'brick'); }),
    g: {paint: [], windows: [-0.72, 0, 0.72].map(d => win(c + d, 0.68, 1.1, 3.25)), doors: dk(a - 0.7, 2, 0.64)}, ...o};
}
/* A white bay on the top floor over the stairs, a broad one over the two floors below it on the other side with a balcony on top. */
function bays2(b: BuildingTools, W: number, o: Partial<Line>): Line {
  const a = 1.6, c = 4.45;
  return {k: BROWN, S: storeys([4.7, 7.6, 10.8], [6.7, 9.7, 13.0]), e: 14.2, slope: roof(14.2, 1.5, 1.2), foot: 3.75, heads: ['lintel', 'round', 'white'], gutter: 'blocks', bays: [{t: a, w: 1.15, floors: [0, 1]}, {t: c, w: 2.1, door: 2, wide: 2.6, floors: [2]}], arches: [a], doorTop: 2.9,
    ...o, more: all(box(b, a, 1.8, [[11.5, 13.3]], 10.4, 13.75), box(b, c, 2.5, [[4.8, 6.9], [7.7, 9.9]], 3.9, 10.55), p => { for (const y of [4.3, 7.0, 7.35]) { p.box(0, 0.9, y, y + 0.15, 0, 0.05, TRIM); p.box(2.3, 3.1, y, y + 0.15, 0, 0.05, TRIM); } }, ...(o.more ? [o.more] : [])),
    g: {windows: [-0.72, 0, 0.72].map(d => win(c + d, 0.68, 1.0, 3.3)), doors: dk(a - 0.7, 2, 0.64)}};
}
/* A brick gable over the same white bay as the chalets. */
function stepped(b: BuildingTools, k: Look, top: Partial<Top>): Line {
  const T = [1.12, 2.93, 4.72], m = 2.93, h = homes([T[1], T[2]]), S = storeys([4.35, 7.55, 10.6], [6.65, 9.75, 12.95]);
  return {k, S, e: 14.0, slope: roof(14, 1.4, 1.2), foot: 3.85, heads: BLOCKS, gutter: 'blocks', arches: [T[0]], doorTop: 2.9, bays: [...at([T[0], T[2]], 1.08), {t: m, w: 1.05, door: 2, wide: 1.7, floors: [2]}], tops: [{m, half: [], w: 1.05, y: [13.9, 15.6], coping: STONE, ...top}],
    more: all(box(b, m, 1.5, [[4.5, 6.6], [7.7, 9.7]], 3.9, 10.3), h.arch), lucarnes: [], g: {windows: h.g, doors: dk(T[0] - 0.7, 2, 0.64)}};
}

export function buildOve306Row(_w: number, _d: number, b: BuildingTools) {
  const S = storeys([5.0, 8.0, 11.1], [7.1, 10.3, 13.3]), e = 14.4, slope = roof(e, 1.5, 1.2), base: Partial<Line> = {k: BROWN, slope, foot: 4.7, heads: ['white', 'white', 'round'], gutter: 'blocks', bare: true}, belt = course([4.7], STONE, 0.3, 0.12);
  cornerBody(b, [[0.05, 8.27], [4.82, 6.60], [5.54, 4.95], [3.61, 0.04]], 6, slope, BROWN);
  loose(b, STREET, [[[-32.57, 19.96], [-27.18, 17.94]], [[-27.18, 17.94], [-21.72, 16.04]], [[-21.72, 16.04], [-16.33, 14.07]], [[-16.33, 14.07], [-10.89, 12.08]], [[-10.89, 12.08], [-5.42, 10.21]], [[-5.42, 10.21], [0.05, 8.27]], [[0.05, 8.27], [4.82, 6.60]], [[4.82, 6.60], [5.54, 4.95]], [[5.60, 4.90], [-2.57, -14.58]]], [
    bays2(b, 5.76, {more: p => { flatDormer(p, BROWN, 3.1, 3.7, 4, 14.4, 15.9); }}),
    {k: BROWN, S: storeys([4.95, 8.15, 11.65], [7.0, 10.4, 13.6]), e: 14.8, slope: roof(14.8, 1.5, 1.2), foot: 4.3, heads: ['blocks', 'blocks', 'round'], gutter: 'blocks', bays: [{t: 1.3, w: 1.1}, {t: 4.1, w: 2.1, floors: [0], head: 'white'}], oriels: [{t: 4.1, w: 2.75, on: [1, 2], depth: 0.6, white: true, up: 14.5}], arches: [1.3], doorTop: 3.2,
      tops: [{m: 4.1, half: [[1.55, 17.6], [1.0, 17.7], [1.0, 18.1]], w: 1.35, n: 2, y: [14.9, 16.8]}], lucarnes: [{t: 1.4, w: 0.95, flat: true, h: 0.95}], more: stripes([1.3, 4.1], [4.75, 7.2, 10.6], 1.6), g: {windows: [-0.72, 0, 0.72].map(d => win(4.1 + d, 0.68, 1.2, 3.6)), doors: dk(0.6, 2, 0.64)}},
    chalet(b, 5.74, OCHRE), tower(5.79), chalet(b, 5.78, OCHRE),
    {k: BROWN, S: storeys([4.75, 7.5, 10.9], [6.7, 9.6, 13.1]), e: 14.2, slope: roof(14.2, 1.5, 1.2), foot: 4.1, heads: ['blocks', 'blocks', 'round'], gutter: 'blocks', bays: [{t: 1.65, w: 1.05}, {t: 4.15, w: 1.9, floors: [0]}], oriels: [{t: 4.1, w: 2.7, on: [1, 2], depth: 0.65, white: true}], tops: [{m: 4.1, half: [[1.7, 16.6], [1.75, 16.75], [0.05, 17.6]], w: 1.9, n: 3, y: [13.95, 15.55], coping: STONE, hoist: false}],
      lucarnes: [{t: 1.6, w: 0.95, flat: true, h: 1.1}], more: stripes([1.65, 4.1], [7.0, 7.3, 9.4], 1.7), g: {shops: [shop(1.7, 4.9, 'dark', 0.8, 3.0, 0.5)], doors: [...dk(0.7, 1, 0.8), ...dk(5.0, 1, 0.7)]}},
    {...base, S, e, ends: [0, 0.6], bays: at([1.15, 3.35], 1.25), lucarnes: [{t: 1.3, w: 1.0, flat: true, h: 1.0}], more: belt, g: {paint: [[0, 5.05]], col: STONE, shops: [shop(1.7, 4.3, STONE, 0.7, 3.5, 0.3)], doors: doors(0.5, 1, STONE, 0.9)}},
    {...base, S, e, k: WHITE, ends: [0.6, 0.6], bays: [], oriels: [{t: 0.9, w: 1.7, on: [0, 1, 2], depth: 0.75, white: true, up: 14.2}], tops: [{m: 0.9, half: [[0.9, 16.9], [0.25, 17.6], [0.25, 18.3]], w: 0.72, y: [14.5, 16.0], hoist: false, coping: TRIM}], more: belt, g: {paint: [[0, 1.8]], col: STONE, doors: dk(0.4, 1, 1.0)}},
    {...base, S, e, ends: [0.6, 0], heads: ['white', 'white', 'white'], bays: [...at([2.8, 8.55, 11.05, 12.7, 19.7], 1.1), {t: 5.65, w: 2.0}], oriels: [{t: 16.8, w: 3.1, on: [0, 1, 2], depth: 0.9, white: true, up: 14.3}], tops: [{m: 16.8, half: [[1.9, 16.3], [1.9, 16.6], [0.35, 18.2], [0.35, 18.7]], w: 1.6, n: 2, y: [14.6, 16.2], coping: STONE}], lucarnes: [{t: 5.9, w: 1.5}, {t: 12.0, w: 1.5}], more: belt, g: {street: 'Tweede Constantijn Huygensstraat', paint: [[0, 21.12]], col: STONE, piers: true, shops: [shop(0.7, 4.7, STONE, 0.7, 3.5, 0.3)], doors: dk(18.6, 2, 0.8), windows: [8.5, 11.0, 12.8, 16.7].map(t => win(t, 1.15, 1.1, 3.2))}},
  ]);
}

export function buildOve320Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[-31.92, 22.55], [-26.49, 20.52]], [[-26.49, 20.52], [-21.53, 18.81]], [[-21.53, 18.81], [-15.57, 16.70]], [[-15.57, 16.70], [-10.10, 14.84]], [[-10.10, 14.84], [-4.68, 12.79]], [[-4.68, 12.79], [0.79, 10.88]], [[0.79, 10.88], [6.25, 8.93]]], [
    tower(5.8), chalet(b, 5.27, OCHRE), chalet(b, 6.32, OCHRE), tower(5.78), bays2(b, 5.79, {lucarnes: [{t: 2.35, w: 0.95, flat: true, h: 0.95}, {t: 4.6, w: 1.75}]}),
    stepped(b, BROWN, {half: [[2.2, 14.3], [2.2, 14.6], [0.45, 16.6], [0.45, 17.2]]}), stepped(b, BROWN, {half: [[2.0, 14.4], [1.4, 15.6], [1.25, 15.9], [0.45, 16.9], [0.45, 17.6]]}),
  ]);
}

/* Nos. 334-340: one front four times, a white hoist dormer between two small ones, balconies on every floor. Nos. 342 and 344 (1899): one front and its mirror image. */
export function buildOve334Row(_w: number, _d: number, b: BuildingTools) {
  const T = [1.05, 2.72, 4.4], W = 5.41, e = 13.4, four = (g: Line['g'], more?: Piece): Line => ({k: RED, S: storeys([4.2, 7.15, 10.1], [6.35, 9.4, 12.2]), e, slope: roof(e, 1.5, 1.1), foot: 3.6, heads: ['arch', 'arch', 'flat'], gutter: 'arcade', bays: [{t: T[0]}, {t: T[1], w: 1.15, door: 0, wide: 1.95}, {t: T[2]}],
    lucarnes: [{t: T[0] + 0.15, w: 0.8}, {t: T[1], w: 1.3, flat: true, h: 1.9}, {t: T[2] - 0.15, w: 0.8}], more: all(p => p.slab([[T[1] - 0.9, e + 2.0], [T[1] + 0.9, e + 2.0], [T[1] + 0.9, e + 2.15], [T[1], e + 2.65], [T[1] - 0.9, e + 2.15]], 0, 0.45, TRIM), ...(more ? [more] : [])), g});
  const store = four({paint: [[0, W]], col: PAINT, shops: [shop(1.35, 4.15, PAINT, 0.6, 2.5, 0.55)], doors: [...dk(0.35, 1, 0.8), ...dk(4.3, 1, 0.8)]}), tiles: Piece = p => { for (let i = 0; i < 8; i++) p.face(rect(1.05 + i * 0.42, 1.38 + i * 0.42, 2.98, 3.38), [], 0.05, 'green'); }, h = homes([1.1, 2.75], 2.6);
  const tall = (left: boolean): Line => { const ts = left ? [1.5, 3.75] : [1.6, 3.9], d = left ? 1.5 : 3.9, f = left ? 1.95 : 3.55; return {k: RED, S: storeys([4.3, 7.3, 10.5, 13.6], [6.5, 9.6, 12.7, 15.7]), e: 17.0, slope: roof(17, 1.5, 1.2), foot: 3.8, heads: ARCH, gutter: 'arcade', band: TILE, bandYs: [5.9, 6.3, 9.0, 9.4, 12.1, 12.5, 15.1, 15.5], bays: [...on([1, 2, 3], at(ts, 1.3)), {t: f, w: 2.1, floors: [0]}], lucarnes: [{t: d, w: 1.3, flat: true, h: 1.75}],
    more: all(slats(left ? 4.5 : 0.95, 1.4, 3.95, 6.4), p => p.box(d - 0.85, d + 0.85, 18.85, 19.1, -0.3, 0.4, TRIM)), g: left ? {shops: [shop(1.6, 5.0, 'dark', 0.6, 2.9, 0.5)], doors: dk(0.5)} : {piers: true, shops: [shop(1.75, 5.1, 'dark', 0.6, 2.9, 0.5)]}}; };
  loose(b, STREET, [[[-24.75, 20.29], [-19.68, 18.51]], [[-19.68, 18.51], [-14.49, 16.66]], [[-14.49, 16.66], [-9.35, 14.82]], [[-9.35, 14.82], [-4.27, 13.01]], [[-4.27, 13.01], [0.81, 11.19]], [[0.81, 11.19], [5.98, 9.36]]], [
    tall(false), tall(true), {...store, more: all(store.more!, tiles)}, {...store, more: all(store.more!, tiles), g: {...store.g, piers: true, shops: [shop(0.5, 4.22, PAINT, 0.6, 2.5, 0.55)], doors: dk(4.3, 1, 0.8)}}, {...store, g: {...store.g, piers: true, shops: [shop(1.33, 5.12, PAINT, 0.6, 2.5, 0.55)], doors: dk(0.4, 1, 0.8)}}, four({windows: h.g, doors: dk(3.95, 1, 0.95)}, all(h.arch, doorArch(4.42, 0.95, 3.05))),
  ]);
}

/* Nos. 346 and 348: one front twice under a deep white cornice; four fronts of 1903-1904 with a brick or white gable each. */
export function buildOve346Row(_w: number, _d: number, b: BuildingTools) {
  const T = [1.0, 2.68, 4.35], e = 13.6, twin: Line = {k: RED, S: storeys([4.3, 7.0, 10.0], [6.3, 9.2, 12.0]), e, slope: roof(e, 1.7, 0.9), foot: 3.6, heads: ARCH, bays: [{t: T[0]}, {t: T[1], w: 1.12, door: 0, wide: 1.85}, {t: T[2]}], more: all(cornice(e, 1.0, 1.7), p => { flatDormer(p, BRICK, T[1], 1.35, 2, e + 0.12, e + 2.1); for (const t of [0.95, 4.4]) flatDormer(p, BRICK, t, 1.1, 1, e + 0.12, e + 1.25); }), g: {shops: [shop(1.3, 4.1, PAINT, 0.6, 2.8, 0.5)], doors: [...dk(0.35, 1, 0.8), ...dk(4.25, 1, 0.8)]}};
  loose(b, STREET, [[[-25.01, 19.64], [-19.41, 17.66]], [[-19.41, 17.66], [-14.76, 16.01]], [[-14.76, 16.01], [-9.65, 14.20]], [[-9.65, 14.20], [-4.51, 12.40]], [[-4.51, 12.40], [0.63, 10.57]], [[0.63, 10.57], [5.77, 8.76]]], [
    {k: BROWN, S: storeys([5.3, 8.2, 11.4], [7.8, 10.5, 13.6]), e: 14.4, slope: roof(14.4, 1.4, 1.2), foot: 4.6, heads: ARCH, gutter: 'arcade', band: TILE, bandYs: [7.3, 10.0, 11.3, 13.0], bays: [{t: 1.15, w: 1.1}, {t: 3.1, w: 1.1, door: 1, wide: 1.8, floors: [1, 2]}, {t: 4.9, w: 1.1}], tops: [{m: 3.1, half: [[0.95, 15.1], [1.1, 15.3], [1.1, 16.5], [0.35, 17.1], [0.35, 17.4]], w: 1.1, round: true, y: [14.5, 16.1]}],
      lucarnes: [{t: 1.4, w: 0.8}, {t: 4.8, w: 0.8}], arches: [1.15], doorTop: 3.6, more: box(b, 3.1, 1.55, [[5.6, 7.9]], 4.9, 8.15), g: {shops: [shop(2.6, 5.7, STONE, 0.9, 3.4, 0.8)], doors: doors(0.45, 2, WOOD, 0.64)}},
    {k: BROWN, S: storeys([5.5, 8.35, 11.5], [7.7, 10.6, 13.6]), e: 14.5, slope: roof(14.5, 1.4, 1.2), foot: 4.9, heads: ARCH, gutter: 'arcade', band: TILE, bandYs: [7.3, 10.0, 11.3, 13.0], bays: [{t: 1.4, w: 1.15, door: 0, wide: 1.95}, {t: 3.45, w: 1.05}], lucarnes: [{t: 1.45, w: 1.5}, {t: 3.7, w: 0.8}], g: {shops: [shop(0.4, 3.2, STONE, 0.7, 3.4, 0.9)], doors: dk(3.6, 1, 0.9)}},
    {k: BROWN, S: storeys([3.9, 6.2, 8.9, 11.7], [5.4, 8.0, 10.8, 13.5]), e: 14.4, slope: roof(14.4, 1.2, 1.2), foot: 3.5, heads: FLAT, gutter: 'coping', bays: [{t: 1.1}, {t: 2.75, w: 1.15, floors: [0, 3]}, {t: 2.75, w: 1.15, door: 2, wide: 1.8, floors: [2]}, {t: 4.4}], more: box(b, 2.75, 1.6, [[6.3, 8.0]], 5.6, 8.5), tops: [{m: 2.75, half: [[2.6, 16.2], [1.15, 16.3], [1.15, 17.7]], w: 1.05, round: true, y: [14.5, 16.4], coping: STONE}],
      g: {shops: [shop(1.4, 5.0, 'dark', 0.6, 2.8, 0.4)], doors: dk(0.4)}},
    {k: RED, S: storeys([4.0, 6.4, 9.3, 12.3], [5.5, 8.6, 11.5, 14.1]), e: 14.9, slope: roof(14.9, 1.2, 1.2), foot: 3.4, heads: ['arch', 'arch', 'arch', 'flat'], gutter: 'coping', bays: [{t: 1.6, w: 2.2, floors: [0]}, {t: 1.6, w: 2.0, door: 1, wide: 2.9, floors: [1]}, {t: 4.35, w: 1.15, floors: [1]}, ...on([2, 3], at([1.1, 2.75, 4.4], 1.2))], tops: [{m: 2.75, half: [[2.6, 16.1], [1.2, 16.2], [1.2, 17.0], [0.65, 17.4], [0.65, 18.3]], w: 1.2, round: true, y: [15.2, 16.8], coping: STONE}],
      porch: [4.35, 1.5], g: {shops: [shop(0.5, 3.0, 'dark', 0.4, 2.3, 0.4)]}},
    twin, {...twin, g: {piers: true, shops: [shop(1.48, 5.22, PAINT, 0.6, 2.8, 0.5)], doors: dk(0.48, 1, 0.85)}},
  ]);
}

export const OVERTOOM_306: Record<string, (w: number, d: number, b: BuildingTools) => void> = {'ove-306-318': buildOve306Row, 'ove-320-332': buildOve320Row, 'ove-334-344': buildOve334Row, 'ove-346-356': buildOve346Row};
