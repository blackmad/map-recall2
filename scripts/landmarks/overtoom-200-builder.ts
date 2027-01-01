/**
 * Overtoom 200 to 298, the even side along the Vondelpark (1879 to 1939): one line per house in the words of amsterdam-1910-row.ts.
 * Nos. 200-206, 208-210, 216-222, 246-248, 252-256, 284-286 and 290-292 each repeat one front, partly mirrored; nos. 238-244 are one brick design with
 * a small tower that stands over another bay every time.
 *
 * Sizes were read off rectified panoramas of 2019-01 to 2023-01 (Gemeente Amsterdam, CC BY 4.0).
 */
import type {BuildingTools} from './cultural-builders';
import {archedLight, archRing, type Pen, rect, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BRICK, doors, GREY, PAINT, shop, STONE, TERRA, TILE, TRIM, win, WOOD, type Bay, type Head, type Top} from './amsterdam-1910-row';
import {all, at, balustrade, basement, cornice, course, loose, quoins, storeys, stripes, type Line, type Piece} from './amsterdam-1870-row';
import {awnings, bay, canted, cornerBody, doorArch} from './amsterdam-1930-row';
import {flatDormer} from './clercq-even-builder';

const STREET = 'Overtoom', BROWN: Look = {...BRICK, arch: 'brick'}, RED: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, OCHRE: Look = {...BRICK, wall: 'sandstone', arch: 'sandstone'}, WHITE: Look = {...BRICK, wall: TRIM, arch: TRIM, trim: TRIM, sill: TRIM};
const FLAT: Head[] = ['flat', 'flat', 'flat', 'flat'], ARCH: Head[] = ['arch', 'arch', 'arch', 'arch'], BLOCKS: Head[] = ['blocks', 'blocks', 'blocks', 'blocks'];
const roof = (e: number, up = 1.6, lean = 1.2): Slope => ({eaves: e, roof: e + up, lean});
const on = (i: number[], bays: Bay[]): Bay[] => bays.map(c => ({...c, floors: i}));
const dk = (t0: number, n = 1, w = 0.85) => doors(t0, n, 'dark', w);
/** A white hoist dormer under a low pediment. */
export const hoist = (t: number, e: number, h = 2.1, w = 1.35): Piece => p => { flatDormer(p, BRICK, t, w, 2, e + 0.12, e + h); p.slab([[t - w / 2 - 0.3, e + h], [t + w / 2 + 0.3, e + h], [t, e + h + 0.5]], -0.1, 0.45, TRIM); };
/** The same with a round top. */
export const roundHoist = (t: number, e: number, h = 1.7, w = 1.35): Piece => p => { const r = w / 2 + 0.2, y = e + h, arc = Array.from({length: 11}, (_, i): Pt => { const u = Math.PI * i / 10; return [t + Math.cos(u) * r, y + Math.sin(u) * r * 0.75]; }); flatDormer(p, BRICK, t, w, 2, e + 0.12, y); p.slab(arc, -0.1, 0.4, TRIM); };
/** A front door up a stone stair: a dark leaf with a light over it in a white frame, and four steps before it. */
export const stoop = (t: number, w: number, y0: number, top: number, leaf: typeof WOOD = 'dark'): Piece => p => {
  p.face(rect(t - w / 2 - 0.12, t + w / 2 + 0.12, y0, top + 0.1), [], 0.02, TRIM); p.face(rect(t - w / 2, t + w / 2, y0, top - 0.55), [], 0.035, leaf); p.face(rect(t - w / 2, t + w / 2, top - 0.45, top), [], 0.035, 'green');
  if (w > 1.2) p.face(rect(t - 0.05, t + 0.05, y0, top), [], 0.045, TRIM);
  const n = Math.max(2, Math.round(y0 / 0.3)); for (let i = 0; i < n; i++) p.box(t - w / 2 - 0.2, t + w / 2 + 0.2, 0, y0 * (n - i) / n, 0.26 * i, 0.26 * (i + 1), STONE);
};
/** A glazed arch over a shop front, from its foot to its top. */
export const fan = (t: number, w: number, y0: number, spring: number, crown: number): Piece => {
  const h = {t, w, sill: y0, spring, crown};
  return Object.assign((p: Pen) => {
    archedLight(p, [], {...BRICK, frame: TRIM, sill: TRIM, arch: TRIM}, h, {posts: [t - w * 0.29, t + w * 0.29], ring: {th: 0.16}}); p.box(t - w / 2, t + w / 2, y0 - 0.1, y0 + 0.12, -0.1, 0.1, TRIM);
  }, {opens: [h]});
};

/* Nos. 200-206 (1888): tall fronts banded in white stone, arched fields over the first floor, a panelled frieze. */
function grand(left: boolean, W: number, crest: boolean): Line {
  const e = 15.3, T = [1.38, W / 2, W - 1.38], d = left ? T[0] : T[2], g = left ? [T[1], T[2]] : [T[0], T[1]];
  const frieze: Piece = p => { for (let i = 0; i < 6; i++) { const a = 0.45 + i * (W - 0.9) / 6; p.face(rect(a + 0.12, a + (W - 0.9) / 6 - 0.12, e - 0.95, e - 0.45), [], 0.09, TILE); } };
  return {k: BROWN, S: storeys([4.95, 8.1, 11.3], [6.85, 10.2, 13.45]), e, slope: roof(e, 2.4, 1.1), foot: 4.1, heads: ['field', 'blocks', 'blocks'], bays: [{t: T[0], w: 1.25}, {t: T[1], w: 1.25, door: 0, wide: 2.3, floors: [0]}, {t: T[1], w: 1.25, floors: [1, 2]}, {t: T[2], w: 1.25}],
    lucarnes: [{t: 1.2, w: 0.7, flat: true, h: 0.75}, {t: W - 1.2, w: 0.7, flat: true, h: 0.75}], tops: crest ? [{m: W / 2, half: [[1.15, e + 0.5], [1.15, e + 1.0], [0.85, e + 1.1], [0.85, e + 2.6], [1.15, e + 2.7], [1.15, e + 3.0], [0.2, e + 3.6]], w: 0.95, y: [e + 0.3, e + 2.1], round: true, coping: STONE}] : [],
    more: all(cornice(e, 1.25, 0.9), frieze, course([4.35], TRIM, 0.45, 0.12), course([7.75, 10.95], STONE, 0.18, 0.12), stripes(T, [6.3, 7.35, 9.9, 13.1], 1.5), quoins([0.15, W - 0.15], 5, 13.8), stripes(T, [1.2, 2.0, 2.9], 1.5), ...(crest ? [] : [hoist(W / 2, e, 2.6, 1.3)])),
    g: {windows: g.map(t => win(t, 1.2, 1.4, 3.4)), doors: doors(d - 0.62, 2, WOOD, 0.58)}, doorTop: 3.35};
}
/* Nos. 208 and 210 (1888): red brick with yellow bands under a broad gable of dark boards. */
function barn(porchLeft: boolean, W: number): Line {
  const e = 13.7, m = W / 2, T = [1.05, m, W - 1.05], q = porchLeft ? 0 : 2, o = 2 - q, half: Pt[] = [[m - 0.1, 15.3], [0.05, 17.7]];
  const boards: Piece = p => { p.slab([[0.1, 15.05], [W - 0.1, 15.05], [W - 0.1, 15.3], [m, 17.65], [0.1, 15.3]].map(([t, y]): Pt => [t, y + 0.28]), 0, 0.2, 'green'); for (const s of [-1, 1]) { const z: Pt[] = [[m + s * (m + 0.05), 15.2], [m, 17.75], [m, 18.0], [m + s * (m + 0.05), 15.45]]; p.slab(s < 0 ? z : z.reverse(), -0.2, 0.4, 'slate'); } p.box(m - 0.05, m + 0.05, 16.0, 16.9, 0.2, 0.32, TRIM); };
  const net: Piece = p => { for (const y of [13.2, 13.55]) for (let i = 0; i < 13; i++) p.box(0.2 + i * (W - 0.4) / 13, 0.2 + (i + 0.55) * (W - 0.4) / 13, y, y + 0.16, 0, 0.03, TILE); };
  return {k: RED, S: storeys([3.95, 7.15, 10.55], [6.05, 9.4, 12.65]), e, slope: roof(e, 1.5, 0.6), foot: 3.4, heads: ARCH, gutter: 'coping', band: TILE, bandYs: [5.6, 6.7, 8.9, 10.1, 12.2], bays: [{t: T[q], w: 1.1, floors: [1, 2]}, {t: m, w: 1.1, door: 0, wide: 1.9}, {t: T[o], w: 1.1}],
    porch: [T[q], 1.4], tops: [{m, half, w: 1.05, at: m - 1.25, also: [[m + 1.25, 1.05]], y: [13.75, 15.05], hoist: false, coping: 'slate'}], more: all(boards, net), g: {windows: [win(m, 1.1, 0.85, 2.75), win(T[o], 1.1, 0.85, 2.75)]}};
}
/* Nos. 216-222 (1890): one narrow front four times, the door by turns left and right. */
function narrow(left: boolean, W: number): Line {
  const T = [0.98, 2.3, 3.55].map(t => t * W / 4.47), e = 13.75, d = left ? T[0] : T[2], g = left ? [T[1], T[2]] : [T[0], T[1]], pad = left ? [g[0] - 0.75, W] : [0, g[1] + 0.75];
  return {k: RED, S: storeys([5.0, 7.75, 10.55], [6.8, 9.65, 12.35]), e, slope: roof(e, 1.6, 0.9), foot: 4.4, heads: ARCH, bays: at(T, 1.0), more: all(cornice(e, 1.0, 1.2), hoist(W / 2, e, 2.0, 1.15), stoop(d, 0.95, 1.6, 4.0), basement(g, 0.9, 0.3, 0.9), p => p.box(pad[0], pad[1], 0.3, 2.5, 0, 0.03, TRIM)), g: {windows: g.map(t => win(t, 1.0, 2.0, 3.95))}};
}

export function buildOve212Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[-20.35, 19.96], [-16.20, 18.29]], [[-16.20, 18.29], [-12.05, 16.62]], [[-12.05, 16.62], [-7.90, 14.96]], [[-7.90, 14.96], [-3.75, 13.29]], [[-3.75, 13.29], [1.82, 11.03]], [[1.82, 11.03], [7.40, 8.78]]], [
    narrow(false, 4.48), narrow(true, 4.48), narrow(false, 4.47), narrow(true, 4.47),
    {k: BROWN, S: storeys([2.9, 6.3, 9.5], [4.95, 8.5, 11.6]), e: 13.7, slope: roof(13.7, 1.7, 0.9), foot: 2.6, heads: BLOCKS, bays: [{t: 1.45, w: 1.15, floors: [1, 2]}, {t: 3.2, w: 1.2, door: 1, wide: 1.8, floors: [0, 1]}, {t: 3.2, w: 1.2, floors: [2]}, {t: 4.95, w: 1.15}], more: all(cornice(13.7, 1.0, 1.0), stripes([1.45, 3.2, 4.95], [4.4, 6.2, 7.9, 9.3, 11.0], 1.6), roundHoist(3.0, 13.7, 1.3, 1.0), p => { for (const s of [-1, 1]) p.box(3.2 + s * 0.78 - 0.1, 3.2 + s * 0.78 + 0.1, 6.2, 12.3, 0, 0.1, TRIM); p.box(2.3, 4.1, 12.2, 12.45, 0, 0.16, TRIM); p.box(2.6, 3.8, 9.0, 9.45, 0, 0.06, TRIM); }, course([5.4], TRIM, 0.16, 0.1)),
      g: {piers: true, shops: [shop(1.24, 5.55, 'green', 0.45, 2.35, 0.4)], doors: dk(0.42, 1, 0.75)}},
    {k: BROWN, S: storeys([3.2, 6.35, 9.75], [5.25, 8.6, 11.8]), e: 13.7, slope: roof(13.7, 1.8, 0.9), foot: 2.85, heads: BLOCKS, bays: [{t: 1.1, w: 1.1, floors: [1, 2]}, {t: 2.95, w: 1.15, floors: [0, 2]}, {t: 2.95, w: 1.15, door: 1, wide: 1.9, floors: [1]}, {t: 4.8, w: 1.15}], more: all(cornice(13.7, 1.2, 1.0), hoist(2.95, 13.7, 2.0, 1.25), course([5.7], STONE, 0.18, 0.12), stoop(1.05, 1.0, 1.3, 4.1), p => { for (const t of [0.6, 1.05, 1.5]) p.face(rect(t - 0.17, t + 0.17, 4.6, 5.3), [], 0.015, 'green'); for (const t of [1.1, 2.95, 4.8]) p.face(rect(t - 0.6, t + 0.6, 12.75, 13.2), [], 0.09, TILE); }), g: {paint: [[1.9, 6.0]], col: TRIM, windows: [win(2.95, 1.0, 0.8, 1.9), win(4.8, 1.0, 0.8, 1.9)]}},
  ]);
}
export function buildOve200Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[-30.00, 21.74], [-24.45, 19.49]], [[-24.45, 19.49], [-18.90, 17.25]], [[-18.90, 17.25], [-12.42, 14.53]], [[-12.42, 14.53], [-6.26, 12.05]], [[-6.26, 12.05], [-0.10, 9.56]], [[-0.10, 9.56], [6.51, 6.92]]], [
    barn(false, 6.0), barn(true, 5.98), grand(true, 7.0, true), grand(false, 6.64, false), grand(true, 6.64, false), grand(false, 7.11, true),
  ]);
}

/* Nos. 238-244 (1899): three bays with balconies up the middle, a gutter on brick arches and a small brick tower over one of the bays. */
function turret(T: number[], S = storeys([4.1, 7.15, 10.25], [6.1, 9.2, 12.3]), o: Partial<Line> & {tower: Top; g: Line['g']}): Line {
  const e = 13.8, {tower, ...rest} = o;
  return {k: BROWN, S, e, slope: roof(e, 1.5, 1.0), foot: 3.6, heads: ARCH, gutter: 'arcade', bays: [{t: T[0], w: 1.2}, {t: T[1], w: 1.2, door: 0, wide: 1.9}, {t: T[2], w: 1.2}], tops: [tower], ...rest};
}
const keep = (a: number, z: number, y: number, m = (a + z) / 2): Top => ({m, half: [], line: [[a, y], [z, y]], w: 1.15, at: m, y: [14.3, 16.0], round: true, hoist: false, coping: STONE});
const teeth = (a: number, z: number, y: number): Piece => p => { const n = 5, w = (z - a) / n; for (let i = 0; i < n; i++) p.box(a + (i + 0.2) * w, a + (i + 0.8) * w, y - 0.65, y - 0.1, 0, 0.1, 'green'); for (let i = 0; i < 4; i++) p.box(a + 0.25 + i * (z - a - 0.5) / 4, a + 0.4 + i * (z - a - 0.5) / 4 + 0.12, 13.6, 14.05, 0, 0.12, STONE); };
/* Nos. 246 and 248 (1905): five storeys, a round-arched main floor over a raised basement, stairs up to paired arches. */
function high(left: boolean, W: number): Line {
  const e = 15.5, T = left ? [0.85, 2.3, 3.7] : [1.15, 2.7, 4.2], d = left ? T[0] : T[2], g = left ? [T[1], T[2]] : [T[0], T[1]];
  return {k: BROWN, S: storeys([3.35, 6.05, 8.95, 11.85], [5.05, 8.05, 11.0, 13.6]), e, slope: roof(e, 1.5, 0.8), foot: 3.0, heads: ['round', 'white', 'white', 'white'], bays: [...on([0], at(g, 1.1)), ...on([1, 2, 3], [{t: T[0], w: 1.0}, {t: T[1], w: 1.0, door: 1, wide: 1.6}, {t: T[2], w: 1.0}])],
    more: all(cornice(e, 1.1, 1.0), hoist(W / 2, e, 2.3, 1.3), course([5.6], STONE, 0.18, 0.12), stripes(T, [7.4, 10.3, 13.0], 1.4), stripes(g, [4.4], 1.4), stoop(d, 1.25, 1.5, 3.9)), g: {windows: g.map(t => ({t, w: 1.1, sill: 0.8, head: 2.6}))}};
}
export function buildOve224Row(_w: number, _d: number, b: BuildingTools) {
  const D: Look = {...BROWN, wall: 'sandstone', arch: 'sandstone'};
  loose(b, STREET, [[[-56.31, 36.59], [-51.58, 34.48]], [[-51.58, 34.48], [-47.30, 32.68]], [[-47.30, 32.68], [-40.53, 29.96]], [[-40.53, 29.96], [-35.12, 27.73]], [[-35.12, 27.73], [-29.77, 25.56]], [[-29.77, 25.56], [-23.89, 23.17]], [[-23.89, 23.17], [-18.31, 20.92]], [[-18.31, 20.92], [-12.72, 18.65]], [[-12.72, 18.65], [-3.18, 14.74]], [[-3.18, 14.74], [1.24, 12.98]]], [
    high(false, 5.18), high(true, 4.64),
    turret([1.15, 2.65, 4.2], undefined, {bays: [{t: 1.15, w: 1.15}, {t: 2.65, w: 1.15, door: 0, wide: 1.9}, {t: 4.2, w: 1.05}, {t: 6.35, w: 1.05}], tower: {m: 6.35, half: [[0.92, 16.3], [0.92, 16.8], [0.55, 17.4], [0.55, 18.1]], w: 0.7, y: [14.2, 15.4], coping: STONE}, g: {windows: [win(1.15, 1.2, 0.9, 3.0), win(2.65, 1.2, 0.9, 3.0)], doors: [...doors(4.0, 2, TERRA, 0.62), ...dk(5.9, 1, 0.9)]}}),
    turret([1.1, 2.9, 4.7], undefined, {tower: keep(1.75, 4.05, 17.0), more: teeth(1.75, 4.05, 17.0), g: {windows: [win(2.55, 1.15, 1.0, 3.1), win(4.2, 1.15, 1.0, 3.1)], doors: dk(0.5, 1, 0.95)}}),
    turret([1.4, 3.2, 4.95], undefined, {tower: keep(3.75, 5.77, 16.9, 4.85), more: teeth(3.75, 5.77, 16.9), g: {windows: [win(1.4, 1.2, 0.95, 2.8), win(3.2, 1.2, 0.95, 2.8)], doors: dk(4.2, 2, 0.7)}}),
    turret([1.45, 3.25, 5.05], undefined, {tower: keep(0.3, 2.65, 17.4), more: teeth(0.3, 2.65, 17.4), g: {windows: [win(3.25, 1.2, 0.95, 2.8), win(5.05, 1.2, 0.95, 2.8)], doors: dk(0.95, 1, 0.95)}}),
    ...[0, 1].map((i): Line => ({k: D, S: storeys([5.2, 8.7], [7.3, 10.7]), e: 11.6, slope: roof(11.6, 2.4, 1.0), foot: 4.3, heads: ['round', 'white'], gutter: 'blocks', bays: i ? [{t: 1.75, w: 1.35, floors: [0]}, {t: 4.0, w: 1.35, floors: [0]}, ...on([1], at([1.75, 4.0], 1.4))] : [{t: 0.95, w: 0.65}, {t: 3.0, w: 1.35, floors: [0]}, {t: 4.95, w: 1.35, floors: [0]}, ...on([1], at([3.0, 4.95], 1.4))],
      more: all(balustrade(i ? 0.4 : 1.9, i ? 5.4 : 5.9, 5.05, 0.85, 'green', 0.5), stripes(i ? [1.75, 4.0] : [0.95, 3.0, 5.0], [5.6, 6.5, 7.6, 8.3, 9.3, 10.0], 1.7), p => { const m = i ? 2.9 : 4.0; flatDormer(p, {...BROWN, trim: TRIM}, m, 3.1, 3, 11.75, 14.0); for (const s of [-1, 1]) p.slab([[m + s * 1.05 - 0.6, 14.0], [m + s * 1.05 + 0.6, 14.0], [m + s * 1.05, 14.6]], -0.1, 0.4, TRIM); if (!i) { flatDormer(p, BROWN, 1.0, 0.8, 1, 11.75, 13.6); p.slab([[0.45, 13.6], [1.55, 13.6], [1.0, 14.9]], -0.1, 0.35, TRIM); } }),
      g: {paint: [[0, i ? 6.03 : 6.02]], col: 'dark', shops: [i ? shop(0.4, 4.4, 'dark', 0.6, 3.1, 0.6) : shop(2.0, 5.7, 'dark', 0.6, 3.1, 0.6)], doors: dk(i ? 4.7 : 0.7, 1, 0.9)}})),
    {k: BROWN, S: storeys([4.25, 6.95, 9.75], [6.1, 8.85, 11.5]), e: 13.0, slope: roof(13, 1.3, 1.0), foot: 3.6, heads: ['round', 'round', 'white'], bays: at([1.45, 2.95, 4.45, 6.35, 7.85, 9.35], 1.05), more: all(cornice(13, 1.05, 0.9), stripes([1.45, 2.95, 4.45, 6.35, 7.85, 9.35], [4.9, 5.7, 7.8, 8.5, 9.4, 10.9], 1.25), hoist(2.9, 13, 2.0, 1.2), hoist(8.1, 13, 2.0, 1.2)),
      g: {paint: [[0, 10.31]], col: 'dark', shops: [shop(1.9, 4.6, 'dark', 0.6, 2.7, 0.5), shop(6.9, 9.4, 'dark', 0.6, 2.7, 0.5)], doors: [...dk(0.5, 1, 0.9), ...dk(5.0, 1, 0.8), ...doors(5.95, 1, PAINT, 0.8)]}},
    {k: BROWN, S: storeys([4.1], [6.15]), e: 7.2, slope: roof(7.2, 1.7, 1.5), foot: 3.6, heads: ['arch'], gutter: 'coping', bays: at([1.25, 3.3], 1.2), tops: [{m: 2.3, half: [[1.95, 8.4], [1.45, 8.4], [1.45, 9.1], [0.95, 9.1], [0.95, 9.8], [0.38, 9.8], [0.38, 10.6]], w: 0.8, y: [6.95, 8.45], coping: STONE}], g: {windows: [win(1.25, 1.2, 0.75, 2.7), win(3.3, 1.2, 0.75, 2.7)]}},
  ]);
  // no. 248, the rest of the old farmhouse: its middle with the gate under a tiled roof between stepped gables, and the lower wing with the porch
  const tiles: Look = {...BROWN, roof: TERRA};
  loose(b, STREET, [[[1.30, 12.02], [5.37, 10.30]], [[4.45, 7.21], [8.22, 5.80]]], [
    {k: tiles, S: storeys([4.3], [6.35]), e: 7.4, slope: roof(7.4, 2.6, 2.6), foot: 3.6, heads: ['arch'], gutter: 'coping', deep: 5.5, bays: [{t: 1.0, w: 0.9}, {t: 2.85, w: 1.3}], lucarnes: [{t: 2.3, w: 0.8, h: 1.1}],
      more: all(cornice(7.4, 0.35, 0), p => { for (const [y0, y1, a, z] of [[0, 8.5, -5.4, 0.08], [8.5, 9.5, -4.4, -1.0], [9.5, 10.5, -3.6, -1.8], [10.5, 11.0, -3.0, -2.4]]) p.box(4.2, 4.52, y0, y1, a, z, 'brick'); p.box(4.15, 4.57, 11.0, 11.12, -3.05, -2.35, STONE); archRing(p, {t: 1.95, w: 2.0, sill: 0.1, spring: 2.5, crown: 3.1}, STONE, {th: 0.16}); }),
      g: {doors: doors(0.98, 2, 'green', 0.94)}, doorTop: 2.6},
    {k: tiles, S: storeys([3.95], [6.0]), e: 7.0, slope: roof(7.0, 2.4, 2.4), foot: 3.5, heads: ['arch'], gutter: 'coping', deep: 9, bays: at([1.35, 2.95], 1.15),
      more: all(cornice(7.0, 0.35, 0), p => { p.box(0.02, 1.0, 0, 2.6, 0, 1.5, 'brick'); p.quad([-0.05, 2.6, 1.65], [1.15, 2.6, 1.65], [1.0, 3.7, 0], [-0.05, 3.7, 0], TERRA); p.tris([[1.15, 2.6, 1.65], [1.15, 2.6, 0], [1.0, 3.7, 0]], TERRA); }),
      g: {windows: [win(2.95, 1.15, 0.8, 2.9), win(1.65, 1.1, 0.8, 2.9)]}},
  ]);
}

/* Nos. 252-256 (1904): a black shop front under one wide glazed arch, two floors of red brick over it. */
function arched(W: number, o: Partial<Line> = {}): Line {
  const T = [1.45, W / 2 + 0.05, W - 1.4], e = 12.8;
  return {k: RED, S: storeys([6.3, 9.65], [8.45, 11.75]), e, slope: roof(e, 1.9, 0.9), foot: 5.5, heads: BLOCKS, gutter: 'blocks', band: TILE, bandYs: [8.5, 11.8], bays: [{t: T[0], w: 1.3}, {t: T[1], w: 1.3, door: 0, wide: 1.9}, {t: T[2], w: 1.3}], lucarnes: [{t: 0.95, w: 0.65, flat: true, h: 0.8}, {t: W - 0.95, w: 0.65, flat: true, h: 0.8}], ...o,
    more: all(fan(W / 2, W - 1.4, 3.25, 4.2, 4.98), ...(o.more ? [o.more] : [p => flatDormer(p, BRICK, W / 2, 3.2, 4, e + 0.1, e + 1.85)] as Piece[])), g: {paint: [[0, W]], col: 'dark', shops: [shop(1.75, W - 1.75, STONE, 0.5, 2.6, 0.5)], doors: [...dk(0.7, 1, 0.85), ...dk(W - 1.55, 1, 0.85)], ...o.g}, doorTop: 2.6};
}
export function buildOve250Row(_w: number, _d: number, b: BuildingTools) {
  loose(b, STREET, [[[-35.58, 24.16], [-26.21, 20.16]], [[-26.21, 20.16], [-17.03, 16.40]], [[-17.03, 16.40], [-11.21, 13.82]], [[-11.21, 13.82], [-5.28, 11.23]], [[-5.28, 11.23], [0.63, 8.69]], [[0.63, 8.69], [5.18, 6.86]]], [
    {k: RED, S: storeys([5.85, 9.35, 12.45], [8.1, 11.45, 14.15]), e: 15.2, slope: roof(15.2, 0.2, 0.6), foot: 5.2, heads: ['white', 'white', 'white'], bays: at([1.35, 3.2, 5.1, 7.05, 8.9], 1.3), more: all(stripes([1.35, 3.2, 5.1, 7.05, 8.9], [6.5, 7.2, 7.9, 9.9, 10.6, 11.3, 12.7, 13.4, 14.0], 1.45), course([5.35, 9.0], TRIM, 0.18, 0.12), p => { p.run([[0, 14.75], [0.75, 15.05], [0.75, 15.3], [-0.3, 15.3], [-0.3, 14.75]], 0, 10.19, STONE); p.box(3.8, 6.8, 15.3, 15.45, -0.3, 0.8, STONE); }),
      g: {paint: [[0, 6.1]], col: 'dark', shops: [shop(0.5, 5.05, WOOD, 0.7, 3.2, 1.4)], doors: [...doors(8.75, 1, TERRA, 1.05)], windows: [win(7.1, 1.15, 1.9, 4.1)]}, doorTop: 3.4},
    {k: BROWN, S: storeys([2.75, 6.05, 9.4], [4.85, 8.25, 11.55]), e: 13.5, slope: roof(13.5, 1.6, 0.9), foot: 2.4, heads: BLOCKS, bays: [{t: 1.65, w: 1.2, floors: [1, 2]}, ...at([3.85, 6.4, 8.55], 1.2)], lucarnes: [{t: 2.1, w: 0.7, flat: true, h: 0.75}, {t: 8.1, w: 0.7, flat: true, h: 0.75}], more: all(cornice(13.5, 1.1, 1.2), hoist(3.8, 13.5, 2.0, 1.25), hoist(6.5, 13.5, 2.0, 1.25), stoop(1.65, 1.45, 1.7, 4.5)), g: {paint: [[2.9, 9.92]], col: GREY, windows: [win(6.4, 1.05, 0.6, 2.0), win(8.55, 1.05, 0.6, 2.0)], doors: dk(3.4, 1, 0.95)}, doorTop: 2.0},
    arched(6.37, {g: {piers: true, shops: [shop(1.67, 6.07, STONE, 0.5, 2.6, 0.5)], doors: dk(0.65, 1, 0.85)}}),
    arched(6.47, {S: storeys([6.3, 9.65, 13.35], [8.45, 11.75, 15.1]), e: 16.0, slope: roof(16, 1.0, 1.6), lucarnes: [], heads: ['blocks', 'blocks', 'round'], gutter: 'coping', bays: [{t: 1.45, w: 1.3, floors: [0, 1]}, {t: 3.3, w: 1.3, door: 0, wide: 1.9, floors: [0, 1]}, {t: 5.05, w: 1.3, floors: [0, 1]}, {t: 1.75, w: 1.7, floors: [2]}, {t: 4.85, w: 1.7, floors: [2]}], more: p => { p.box(0, 6.47, 12.3, 12.42, 0, 0.08, STONE); for (const c of [1.75, 4.85]) for (const s of [-1, 0, 1]) p.face(rect(c + s * 0.6 - 0.2, c + s * 0.6 + 0.2, 12.6, 13.0), [], 0.03, TILE); }}),
    arched(6.43, {g: {piers: true, shops: [shop(0.62, 4.9, STONE, 0.5, 2.6, 0.5)], doors: dk(5.05, 1, 0.85)}}),
    {k: OCHRE, S: storeys([4.05, 6.95, 10.0], [6.0, 8.95, 12.1]), e: 12.9, slope: roof(12.9, 1.2, 1.0), foot: 3.55, heads: ['arch', 'arch', 'arch'], gutter: 'coping', bays: [{t: 1.15, w: 1.05}, {t: 3.4, w: 1.95, door: 0, wide: 2.7}], tops: [{m: 2.45, half: [[2.4, 13.3], [2.15, 13.7], [0.35, 16.9], [0.2, 17.2]], w: 1.15, y: [13.1, 15.2], round: true, coping: STONE}], arches: [1.15], doorTop: 2.6, more: doorArch(3.4, 2.4, 2.55, TRIM), g: {piers: true, shops: [shop(1.28, 4.58, 'dark', 0.55, 2.45, 0.1)], doors: doors(0.36, 1, TERRA, 0.84)}},
  ]);
}

/* Nos. 264-276: small houses of 1880 to 1939 by the Vondelpark gate, three of them painted white. */
export function buildOve264Row(_w: number, _d: number, b: BuildingTools) {
  const W: Look = WHITE, Y: Look = OCHRE;
  loose(b, STREET, [[[-29.08, 19.16], [-22.98, 16.52]], [[-22.98, 16.52], [-18.77, 14.85]], [[-18.77, 14.85], [-14.53, 13.04]], [[-14.53, 13.04], [-5.10, 9.29]], [[-5.10, 9.29], [-0.12, 7.29]], [[-0.12, 7.29], [4.56, 5.28]]], [
    {k: W, S: storeys([3.8, 6.55], [5.5, 8.25]), e: 9.9, slope: roof(9.9, 0.9, 1.4), foot: 3.4, heads: ['flat', 'flat'], bays: [{t: 1.05, w: 1.15}, {t: 2.85, w: 1.15, door: 0, wide: 1.5, floors: [0]}, {t: 2.85, w: 1.15, floors: [1]}, {t: 4.7, w: 1.15}], more: all(cornice(9.9, 0.8, 1.3), course([6.05], STONE, 0.12, 0.08), roundHoist(2.8, 9.9, 1.3, 1.1)), g: {paint: [[0, 6.66]], col: 'dark', shops: [shop(0.5, 4.4, 'dark', 0.6, 2.6, 0.5)], doors: doors(4.8, 1, PAINT, 0.95)}},
    {k: W, S: storeys([3.7], [5.65]), e: 7.1, slope: roof(7.1, 1.5, 0.8), foot: 3.2, heads: ['flat'], bays: at([1.1, 3.05], 1.2), more: all(cornice(7.1, 0.6, 1.3), hoist(2.15, 7.1, 1.6, 1.1)), g: {paint: [[0, 4.53]], col: TRIM, piers: true, shops: [shop(0.38, 4.3, PAINT, 0.5, 2.4, 0.5)]}},
    {k: W, S: storeys([3.6], [5.35]), e: 6.8, slope: roof(6.8, 1.4, 1.0), foot: 3.1, heads: ['flat'], bays: at([0.85, 2.2, 3.55], 0.95), more: all(cornice(6.8, 0.6, 1.0), hoist(2.2, 6.8, 1.6, 0.95), doorArch(2.2, 1.5, 1.9)), g: {paint: [[0, 4.6]], col: TRIM, piers: true, shops: [shop(1.7, 4.35, STONE, 0.35, 2.25, 0.1)], doors: dk(0.55, 1, 0.95)}},
    {k: Y, S: storeys([5.0, 8.1, 11.3], [7.2, 10.0, 12.75]), e: 14.0, slope: roof(14, 1.5, 1.4), foot: 4.6, heads: ['flat', 'arch', 'flat'], gutter: 'blocks', bays: [...[2.5, 4.25, 6.1, 7.85].map((t): Bay => ({t, w: 1.65, floors: [0]})), ...on([1], [{t: 1.6, w: 0.8}, {t: 3.1, w: 1.45, door: 1, wide: 1.95}, {t: 4.55, w: 0.8}, {t: 6.3, w: 0.8}, {t: 7.75, w: 1.45, door: 1, wide: 1.95}, {t: 9.2, w: 0.8}]), ...on([2], at([1.65, 3.05, 4.4, 6.35, 7.75, 9.1], 1.05))], lucarnes: [{t: 3.0, w: 1.5, flat: true, h: 1.45}, {t: 7.7, w: 1.5, flat: true, h: 1.45}], chimneys: [[5.4, 17.0]],
      more: p => { p.box(1.4, 8.95, 4.65, 4.85, 0, 0.16, STONE); p.box(1.4, 8.95, 7.3, 7.5, 0, 0.16, STONE); for (const t of [1.5, 3.4, 5.17, 6.97, 8.85]) p.box(t - 0.1, t + 0.1, 4.7, 7.4, 0, 0.14, STONE); }, g: {paint: [[0, 10.15]], col: 'dark', shops: [shop(1.6, 4.9, STONE, 0.4, 3.2, 0.5), shop(5.4, 8.7, STONE, 0.4, 3.2, 0.5)], doors: [...doors(0.4, 1, PAINT, 0.85), ...doors(9.0, 1, PAINT, 0.85)]}},
    {k: BROWN, S: storeys([4.25, 7.25, 10.45], [5.95, 9.05, 11.75]), e: 12.5, slope: roof(12.5, 2.6, 1.9), foot: 3.5, heads: FLAT, gutter: 'coping', bays: [{t: 2.4, w: 3.3, floors: [2]}], lucarnes: [{t: 2.3, w: 0.8, flat: true, h: 0.85}], more: all(bay(b, BROWN, canted(2.4, 3.1, 0.7, 0.65), [[4.25, 5.95], [7.25, 9.05]], 3.4, 9.7, {lid: 0.16}), p => p.box(-0.02, 5.37, 12.2, 12.5, 0, 0.5, TRIM)), g: {paint: [[0, 5.35]], col: 'dark', shops: [shop(0.35, 2.85, PAINT, 0.6, 2.5, 0.3)], doors: dk(3.2, 2, 0.9)}},
    {k: RED, S: storeys([5.75, 8.85], [7.75, 11.0]), e: 12.5, slope: roof(12.5, 1.3, 0.9), foot: 4.9, heads: ['white', 'white'], bays: [{t: 0.85, w: 1.0}, {t: 2.35, w: 1.05, door: 0, wide: 1.7, floors: [0]}, {t: 2.35, w: 1.05, floors: [1]}, {t: 3.85, w: 1.0}], more: all(cornice(12.5, 0.85, 1.2), hoist(2.4, 12.5, 2.0, 1.3)), g: {paint: [[0, 5.1]], col: WOOD, shops: [shop(1.6, 4.7, WOOD, 0.9, 2.9, 1.5)], doors: doors(0.45, 1, WOOD, 0.95)}, doorTop: 2.9},
  ]);
}

/* Nos. 278-298 (1880-1906): small painted and brick houses; 284-286 with a scrolled white parapet, 290-292 with a stepped hoist gable between dormers. */
export function buildOve278Row(_w: number, _d: number, b: BuildingTools) {
  const scroll = (more: Piece, g: Line['g'], doorTop?: number): Line => ({k: RED, S: storeys([5.35], [7.55]), e: 9.7, slope: roof(9.7, 0.25, 0.8), foot: 4.3, heads: ['blocks'], bays: [{t: 1.2, w: 1.15}, {t: 2.98, w: 1.15, door: 0, wide: 1.5}, {t: 4.75, w: 1.15}], tops: [{m: 2.98, half: [[1.05, 11.3], [1.15, 11.4], [0.6, 11.75], [0.1, 11.85]], w: 1.0, y: [9.0, 10.85], hoist: false, coping: TRIM}], g, doorTop,
    more: all(p => { p.box(0, 5.97, 8.75, 8.95, 0, 0.12, TRIM); for (const s of [-1, 1]) { const a = 2.98 + s * 1.05, z = 2.98 + s * 1.95; p.slab(s < 0 ? [[z, 8.95], [a, 8.95], [a, 10.3], [a - 0.35, 9.6]] : [[a, 8.95], [z, 8.95], [a + 0.35, 9.6], [a, 10.3]], 0, 0.1, TRIM); p.box(Math.min(z, s < 0 ? 0 : 5.97), Math.max(z, s < 0 ? 0 : 5.97), 9.55, 9.75, -0.2, 0.25, TRIM); p.box(2.98 + s * 1.05 - 0.12, 2.98 + s * 1.05 + 0.12, 8.95, 11.3, 0, 0.14, TRIM); } p.box(1.8, 4.16, 11.25, 11.42, 0, 0.25, TRIM); }, course([4.75], TILE, 0.2, 0.05), more)});
  const lampPost = (g: Line['g'], more?: Piece): Line => ({k: RED, S: storeys([3.95], [6.15]), e: 7.55, slope: roof(7.55, 1.2, 0.8), foot: 3.4, heads: BLOCKS, gutter: 'coping', bays: at([1.15, 2.9, 4.65], 1.1), tops: [{m: 2.8, half: [[0.8, 9.3], [0.55, 9.3], [0.55, 9.75], [0.25, 9.75], [0.25, 10.2]], w: 0.95, y: [7.35, 8.75], round: true}], g,
    more: all(p => { for (const t of [1.0, 4.6]) flatDormer(p, BRICK, t, 1.65, 2, 7.65, 8.8); for (const t of [0.35, 1.95, 3.7]) p.face(rect(t + 0.1, t + 1.5, 6.75, 7.25), [], 0.03, 'sandstone'); }, quoins([0.15, 5.65], 3.6, 7.3, 'greyBrick'), ...(more ? [more] : []))});
  const TS = storeys([4.65, 7.75, 10.75], [6.6, 9.75, 12.95]), tslope = roof(14, 1.1, 1.0), tw: Partial<Line> = {k: OCHRE, slope: tslope, foot: 3.7, heads: ARCH, gutter: 'blocks', band: TILE, bandYs: [5.9, 9.0, 12.1], bare: true};
  const chim: Piece = p => { for (const t of [6.6, 13.2]) p.box(t - 0.55, t + 0.55, 14.9, 17.0, -1.6, -0.9, 'sandstone'); };
  cornerBody(b, [[-58.27, 26.75], [-52.69, 40.42], [-50.71, 41.27], [-45.59, 39.20]], 7, tslope, OCHRE);
  loose(b, STREET, [[[-58.27, 26.75], [-52.69, 40.42]], [[-52.69, 40.42], [-50.71, 41.27]], [[-50.71, 41.27], [-45.59, 39.20]], [[-45.59, 39.20], [-39.97, 36.95]], [[-39.97, 36.95], [-34.38, 34.75]], [[-34.38, 34.75], [-28.76, 32.45]], [[-28.76, 32.45], [-23.26, 30.11]], [[-23.26, 30.11], [-17.67, 27.92]], [[-17.67, 27.92], [-12.06, 25.82]], [[-12.06, 25.82], [-6.48, 23.56]], [[-6.48, 23.56], [0.49, 20.74]], [[0.49, 20.74], [5.67, 18.65]], [[5.67, 18.65], [10.61, 16.68]]], [
{...tw, S: TS, e: 14.0, ends: [0, 0.8], bays: at([1.55, 4.7, 8.05, 9.8], 1.15), more: chim, g: {street: 'Tweede Constantijn Huygensstraat', piers: true, shops: [shop(11.9, 14.3, 'dark', 0.6, 2.6, 0.5)], windows: [1.55, 4.7, 8.05, 9.8].map(t => ({t, w: 1.1, sill: 0.9, head: 3.0}))}},
    {...tw, S: TS, e: 14.0, ends: [0.8, 0.8], bays: [{t: 1.2, w: 1.1, door: 0, wide: 1.75}], tops: [{...keep(0, 2.12, 17.3, 1.15), y: [14.2, 15.9]}], more: teeth(0.05, 2.07, 17.3), g: {shops: [shop(0.4, 1.8, 'dark', 0.5, 2.4, 0.4)]}},
    {...tw, S: TS, e: 14.0, ends: [0.8, 0], bays: [{t: 1.42, w: 2.1, door: 0, wide: 2.75}, {t: 4.05, w: 1.15}], tops: [{...keep(2.95, 5.2, 17.3, 4.05), y: [14.2, 15.9]}], more: all(teeth(2.95, 5.2, 17.3), doorArch(4.0, 1.3, 2.6)), g: {shops: [shop(0.2, 2.6, 'dark', 0.6, 2.8, 0.4)], doors: dk(3.4, 2, 0.58)}, doorTop: 2.55},
    {k: BROWN, S: storeys([5.25], [7.35]), e: 9.1, slope: roof(9.1, 1.5, 1.4), foot: 4.4, heads: ['white'], bays: at([1.1, 2.98, 4.8], 1.25), lucarnes: [{t: 1.4, w: 0.8, flat: true, h: 0.85}, {t: 4.6, w: 0.8, flat: true, h: 0.85}], more: all(cornice(9.1, 1.0, 1.0), course([4.55], TRIM, 0.35, 0.12), roundHoist(3.0, 9.1, 1.6, 1.5), stoop(1.1, 1.1, 0.7, 3.9), p => p.box(0, 6.05, 0.3, 1.5, 0, 0.05, TRIM)), g: {windows: [win(2.98, 1.15, 2.0, 4.0), win(4.8, 1.15, 2.0, 4.0)]}},
    {k: BROWN, S: storeys([3.75], [6.0]), e: 7.5, slope: roof(7.5, 1.5, 0.9), foot: 3.3, heads: ['arch'], gutter: 'coping', band: TILE, bandYs: [5.2, 6.7], bays: [{t: 2.15, w: 1.5}, {t: 5.0, w: 1.1, door: 0, wide: 1.6}], lucarnes: [{t: 2.2, w: 1.1, flat: true, h: 0.95}], tops: [{m: 5.0, half: [[0.92, 8.0], [0.3, 9.9], [0.3, 10.1]], w: 0.65, y: [7.3, 8.3], hoist: false, coping: 'slate'}], more: all(awnings([5.0], 1.6, 2.3, 'copper', 0.6, 0.7)), g: {windows: [win(2.15, 1.5, 0.75, 2.9)], doors: dk(4.5, 1, 1.0)}},
    lampPost({shops: [shop(0.35, 4.3, 'dark', 0.5, 2.6, 0.5)], doors: doors(4.5, 1, PAINT, 0.9)}, awnings([2.3], 4.2, 2.7, STONE, 0.25, 0.8)), lampPost({windows: [win(2.9, 1.1, 0.8, 2.75), win(4.65, 1.1, 0.8, 2.75)], doors: dk(0.7, 1, 0.95)}),
    {k: RED, S: storeys([1.75, 5.0, 8.2], [3.8, 7.1, 10.25]), e: 12.2, slope: roof(12.2, 0.5, 0.9), foot: 1.4, heads: BLOCKS, bays: [{t: 1.1, w: 1.25}, {t: 2.95, w: 1.25}, {t: 4.85, w: 1.25, floors: [1, 2]}], more: all(cornice(12.2, 1.1, 1.2), course([1.4, 4.35], STONE, 0.14, 0.08), roundHoist(3.0, 12.2, 1.2, 1.1), basement([1.1, 2.95], 1.1, 0.35, 0.95), stoop(4.85, 1.35, 0.8, 3.8, WOOD)), g: {}},
    scroll(stoop(4.85, 0.95, 1.2, 4.2), {windows: [win(1.2, 1.05, 2.05, 4.1), win(2.95, 1.05, 2.05, 4.1)]}),
    scroll(p => { for (const [a, z] of [[0.4, 1.9], [2.25, 5.2]]) for (let t = a; t < z - 0.1; t += 0.32) p.box(t, t + 0.06, 3.0, 3.75, 0, 0.12, TRIM); p.box(0.3, 5.3, 3.75, 3.87, 0, 0.14, TRIM); }, {paint: [[0, 5.97]], col: 'dark', shops: [shop(2.25, 5.2, STONE, 1.0, 2.9, 0.2)], doors: dk(0.55, 2, 0.65)}, 2.8),
    {k: RED, S: storeys([3.9, 7.05], [6.05, 9.2]), e: 11.0, slope: roof(11, 1.3, 0.9), foot: 3.4, heads: BLOCKS, bays: at([0.9, 2.65, 4.4, 6.1], 1.15), more: all(cornice(11, 1.1, 1.3), hoist(3.6, 11, 2.1, 1.25), course([3.4], TRIM, 0.16, 0.08)), g: {windows: [win(0.95, 1.1, 0.6, 2.7), win(2.55, 1.1, 0.6, 2.7), win(5.3, 1.1, 0.6, 2.7)], doors: [...dk(3.5, 1, 0.85), ...dk(6.4, 1, 0.8)]}},
    {k: BROWN, S: storeys([3.95, 7.15], [5.65, 9.3]), e: 11.0, slope: roof(11, 1.6, 1.8), foot: 3.4, heads: ['arch', 'arch'], bays: at([1.25, 3.0, 4.65], 1.15), more: all(cornice(11, 1.0, 1.0), hoist(3.1, 11, 1.8, 1.05)), g: {paint: [[0, 5.59]], col: TRIM, windows: [win(2.95, 1.7, 0.7, 2.7)], doors: [...dk(0.7, 1, 0.85), ...dk(4.4, 1, 0.85)]}},
    {k: OCHRE, S: storeys([5.15, 8.25], [7.35, 10.35]), e: 11.1, slope: roof(11.1, 2.0, 0.9), foot: 4.6, heads: ['flat', 'arch'], gutter: 'coping', bays: [{t: 1.15, w: 1.1}, {t: 2.75, w: 1.1, door: 0, wide: 1.8}, {t: 4.35, w: 1.1}], more: all(hoist(2.75, 11.1, 2.1, 1.35), p => p.box(0, 5.32, 10.95, 11.15, 0, 0.25, TRIM)), g: {paint: [[0.1, 5.2]], col: 'dark', shops: [shop(1.5, 5.0, 'dark', 0.6, 3.9, 0.3)], doors: dk(0.4, 1, 0.9)}},
  ]);
}

export const OVERTOOM_200: Record<string, (w: number, d: number, b: BuildingTools) => void> = {'ove-212-222': buildOve212Row, 'ove-200-210': buildOve200Row, 'ove-224-248': buildOve224Row, 'ove-250-262': buildOve250Row, 'ove-264-276': buildOve264Row, 'ove-278-298': buildOve278Row};
