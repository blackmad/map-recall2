/**
 * Overtoom 429 to 467, the odd side round the Reyer Anslostraat and the Frederiksstraat (1878 to 1933): one line per house in the words of
 * amsterdam-1910-row.ts. Nos. 429 to 439 (1881) are one palace front in six houses: tall ends, a double house with arched porches in its middle.
 *
 * Sizes were read off rectified panoramas of 2019-01 to 2025-07 (Gemeente Amsterdam, CC BY 4.0).
 */
import type {BuildingTools} from './cultural-builders';
import {rect, type Look, type Pt, type Slope} from './amsterdam-1900/pieces';
import {BRICK, doors, shop, STONE, TERRA, TRIM, win, WOOD, type Bay, type Head} from './amsterdam-1910-row';
import {all, at, basement, cornice, course, loose, storeys, stripes, whiteBalcony, type Line, type Piece} from './amsterdam-1870-row';
import {bay, cornerBody, overhang} from './amsterdam-1930-row';
import {fan, hoist, roundHoist} from './overtoom-200-builder';
import {rails} from './overtoom-391-builder';
import {keys} from './overtoom-5-builder';
import {founded} from './plain-front-kit';

const STREET = 'Overtoom', BROWN: Look = {...BRICK, arch: 'brick'}, RED: Look = {...BRICK, wall: 'greyBrick', arch: 'greyBrick'}, WHITE: Look = {...BRICK, wall: TRIM, arch: TRIM, trim: TRIM, sill: TRIM}, BLACK: Look = {...BRICK, wall: 'blue', arch: 'blue'};
const FLAT: Head[] = ['flat', 'flat', 'flat', 'flat'], ARCH: Head[] = ['arch', 'arch', 'arch', 'arch'];
const roof = (e: number, up = 1.6, lean = 1.2): Slope => ({eaves: e, roof: e + up, lean});
const on = (i: number[], bays: Bay[]): Bay[] => bays.map(c => ({...c, floors: i}));
const dk = (t0: number, n = 1, w = 0.85) => doors(t0, n, 'dark', w);
const base = (W: number, col: typeof TRIM, g: Line['g']): Line['g'] => ({paint: [[0, W]], col, ...g});

/* The palace of nos. 429 to 439: red brick, white pilasters at the party walls, a white middle bay, a deep entablature. */
const pilaster = (ts: number[], y0: number, y1: number, w = 0.42): Piece => p => { for (const t of ts) { p.box(t - w / 2, t + w / 2, y0, y1, 0, 0.14, TRIM); p.box(t - w / 2 - 0.07, t + w / 2 + 0.07, y1 - 0.25, y1, 0, 0.22, TRIM); p.box(t - w / 2 - 0.05, t + w / 2 + 0.05, y0, y0 + 0.25, 0, 0.2, TRIM); } };
const whiteBay = (m: number, y0: number, y1: number, w = 1.05): Piece => p => { for (const s of [-1, 1]) p.box(m + s * (w / 2 + 0.16) - 0.14, m + s * (w / 2 + 0.16) + 0.14, y0, y1, 0, 0.1, TRIM); };
const blind = (ts: number[], ls: Pt[], w = 1.05): Piece => p => { for (const t of ts) for (const [y0, y1] of ls) p.box(t - w / 2, t + w / 2, y0, y1, 0, 0.025, TRIM); };
const eP = 12.3, sP = roof(eP, 1.6, 0.9), SP = storeys([5.35, 8.45], [7.3, 10.4]);
const trim = (T: number[], pil: number[], mid?: number): Piece => all(cornice(eP, 1.35, 0.8), pilaster(pil, 4.7, eP - 1.3), keys(T, [7.3, 10.4], 1.05), course([4.55], TRIM, 0.2, 0.16), ...(mid === undefined ? [] : [whiteBay(mid, 4.75, eP - 1.35)]));
/** Its scrolled white hoist dormer. */
const scroll = (t: number, e: number): Piece => all(roundHoist(t, e, 1.75, 1.05), p => { for (const s of [-1, 1]) p.slab([[t + s * 0.5, e + 0.05], [t + s * 1.05, e + 0.05], [t + s * 1.0, e + 0.5], [t + s * 0.6, e + 1.7]], -0.02, 0.12, TRIM); });
function palace(W: number, T: number[], pil: number[], top: Piece, g: Line['g'], extra: Partial<Line> = {}): Line {
  return {k: RED, S: SP, e: eP, slope: sP, foot: 4.5, heads: ARCH, bays: [{t: T[0], w: 1.05}, {t: T[1], w: 1.05, door: 0, wide: 1.5, floors: [0]}, {t: T[1], w: 1.05, floors: [1]}, {t: T[2], w: 1.05}], more: all(trim(T, pil, T[1]), top), g: base(W, TRIM, g), ...extra};
}
/* Nos. 433 and 435: a storey higher, white balconies on columns and one pair of arched porches where the two meet. */
function double(W: number, left: boolean): Line {
  const m = (t: number) => left ? t : W - t, T = [1.25, 3.0, 5.05].map(m), e = 16.4, x = (a: number, z: number): Pt => left ? [a, z] : [W - z, W - a], [p0, p1] = x(3.95, W - 0.05);
  return {k: RED, S: storeys([6.7, 10.0, 13.0], [8.7, 11.9, 14.9]), e, slope: roof(e, 2.1, 0.8), foot: 5.9, heads: FLAT, bays: at(T, 1.05),
    more: all(cornice(e, 1.4, 0.8), pilaster([m(0.25)], 0.3, e - 1.4, 0.5), keys(T, [8.7, 11.9, 14.9], 1.05), course([6.0, 9.35, 12.35], TRIM, 0.18, 0.1), p => {
      p.box(...x(5.55, W), 6.2, 15.0, 0, 0.12, TRIM); p.box(...x(3.95, 4.5), 6.2, 15.0, 0, 0.12, TRIM); p.box(p0, p1, 5.85, 6.1, 0, 0.95, TRIM); p.box(p0, p1, 9.55, 9.75, 0, 0.95, TRIM);
      for (const t of [4.1, 5.9]) p.box(m(t) - 0.11, m(t) + 0.11, 6.1, 9.55, 0.68, 0.9, TRIM); p.box(m(4.1) - 0.2, m(4.1) + 0.2, 0.3, 5.85, 0, 0.9, TRIM); },
      p => { for (const y of [6.1, 9.75]) { p.box(p0, p1, y + 0.62, y + 0.74, 0.78, 0.92, TRIM); for (let i = 0; i <= 8; i++) { const t = p0 + 0.06 + i * (p1 - p0 - 0.12) / 8; p.box(t - 0.05, t + 0.05, y, y + 0.62, 0.8, 0.9, TRIM); } } },
      fan(m(5.2), 1.65, 3.4, 4.3, 5.2), roundHoist(m(5.55), e + 0.05, 1.9, 1.05), p => { p.slab(left ? [[4.6, e + 2.65], [W, e + 2.65], [W, e + 3.75]] : [[0, e + 2.65], [W - 4.6, e + 2.65], [0, e + 3.75]], -0.1, 0.4, TRIM); }),
    g: base(W, TRIM, {shops: [shop(...x(1.1, 3.8), TRIM, 0.9, 4.0, 0.6)], doors: dk(m(5.2) - 0.76, 2, 0.72)}), doorTop: 3.3};
}

export function buildOve429Row(_w: number, _d: number, tools: BuildingTools) {
  const b = founded(tools, 1.0); // the yards lie 0.9 m under the street
  const L29 = 'Saxenburgerstraat', L39 = 'Reyer Anslostraat', c = 0.45, cut = (street: string): Line => ({k: RED, S: SP, e: eP, slope: sP, ends: [c, c], bare: true, foot: 4.5, heads: ARCH, bays: at([0.82], 0.85), more: trim([0.82], [], 0.82), g: base(1.63, TRIM, {street, shops: [shop(0.2, 1.4, TRIM, 0.9, 3.4, 0.6)]})});
  const G29: Pt[] = [[1.3, 1.05], [4.6, 1.05], [7.9, 1.05]], G39 = [5.6, 7.05];
  cornerBody(b, [[4.50, 7.09], [-0.79, -6.44], [-2.29, -7.04], [-7.37, -4.88]], 6, sP, RED); cornerBody(b, [[-29.65, 4.58], [-34.67, 6.71], [-35.29, 8.24], [-31.33, 18.14]], 6, sP, RED);
  loose(b, STREET, [[[4.50, 7.09], [-0.79, -6.44]], [[-0.79, -6.44], [-2.29, -7.04]], [[-2.29, -7.04], [-7.37, -4.88]], [[-7.37, -4.88], [-13.04, -2.47]], [[-13.04, -2.47], [-18.82, -0.02]], [[-18.82, -0.02], [-24.52, 2.40]], [[-24.52, 2.40], [-29.65, 4.58]], [[-29.65, 4.58], [-34.67, 6.71]], [[-34.67, 6.71], [-35.29, 8.24]], [[-35.29, 8.24], [-31.33, 18.14]]], [
    // the long side of no. 429, half its windows bricked up in white
    {k: RED, S: SP, e: eP, slope: sP, ends: [0, c], bare: true, foot: 4.5, heads: ARCH, bays: [...at([1.3, 7.9, 10.2, 13.2], 1.05), {t: 4.6, w: 1.05, door: 0, wide: 2.2, floors: [0]}, {t: 4.6, w: 1.05, floors: [1]}],
      more: all(trim([1.3, 4.6, 7.9, 10.2, 13.2], [0.25, 9.05, 14.25], 4.6), blind([2.65, 6.4, 11.75], [[5.35, 7.3], [8.45, 10.4]]), blind([2.65, 6.4], [[2.2, 4.1]]), scroll(4.6, eP), hoist(11.75, eP, 1.1, 1.05), hoist(2.0, eP, 0.75, 0.7), hoist(7.1, eP, 0.75, 0.7), p => p.box(0, 8.5, 1.55, 1.71, 0, 0.08, STONE), basement([1.3, 4.6, 7.9], 1.0, 0.6, 1.2)), g: {street: L29, windows: G29.map(([t, w]) => win(t, w, 2.2, 4.1)), shops: [shop(9.5, 13.8, TRIM, 1.1, 3.6, 0.5)]}},
    cut(L29),
    palace(5.52, [1.0, 2.8, 4.65], [0.22, 5.4], scroll(2.8, eP), {shops: [shop(0.7, 4.1, TRIM, 0.7, 3.2, 0.5)], doors: dk(4.45, 1, 0.8)}, {ends: [c, 0], bare: true}),
    palace(6.16, [1.25, 3.0, 4.85], [0.1, 6.05], hoist(3.0, eP, 1.45, 1.15), {shops: [shop(1.45, 5.7, TRIM, 0.9, 2.7, 0.9)], doors: dk(0.35, 1, 0.85)}),
    double(6.28, true), double(6.19, false),
    palace(5.57, [1.1, 2.85, 4.7], [0.1, 5.47], hoist(2.85, eP, 1.4, 1.05), {shops: [shop(1.95, 3.7, TRIM, 1.0, 3.7, 0.3)], doors: [...dk(0.75, 1, 0.85), ...dk(4.3, 1, 0.85)]}, {doorTop: 3.6}),
    palace(5.45, [1.05, 2.95, 4.85], [0.22, 5.2], scroll(2.95, eP), {shops: [shop(2.35, 4.7, TRIM, 0.9, 3.4, 0.5)], doors: dk(0.75, 1, 1.0)}, {ends: [0, c], bare: true, doorTop: 3.6}),
    cut(L39),
    {k: RED, S: SP, e: eP, slope: sP, ends: [c, 0], bare: true, foot: 4.5, heads: ARCH, bays: [...at([1.25, 5.6, 8.5], 1.05), {t: 7.05, w: 1.05, door: 0, wide: 1.9, floors: [0]}, {t: 7.05, w: 1.05, floors: [1]}],
      more: all(trim([1.25, 5.6, 7.05, 8.5], [0.25, 4.85, 9.6], 7.05), blind([2.55, 3.95], [[5.35, 7.3], [8.45, 10.4]]), blind([3.95], [[1.9, 3.7]]), scroll(7.05, eP), hoist(2.6, eP, 1.05, 1.0), p => { p.box(3.35, 7.95, 1.4, 1.56, 0, 0.08, STONE); p.box(9.05, 10.68, 1.4, 1.56, 0, 0.08, STONE); }), g: {street: L39, windows: G39.map(t => win(t, 1.05, 1.9, 3.7)), shops: [shop(0.7, 3.0, TRIM, 0.7, 3.1, 0.5)], doors: dk(8.05, 1, 0.9)}, doorTop: 2.9},
  ]);
}

export function buildOve441Row(_w: number, _d: number, b: BuildingTools) {
  const eT = 15.3, sT = roof(eT, 0.2, 0.4), ST = storeys([6.0, 9.2, 12.4], [8.2, 11.2, 13.8]), eL = 12.4, L = 'Reyer Anslostraat', T43 = [1.05, 2.6, 4.1], T45 = [1.25, 2.95, 4.65], white = (p: Parameters<Piece>[0], m: number) => { p.box(m - 1.0, m + 1.0, 3.95, 4.7, 0, 0.62, TRIM); };
  cornerBody(b, [[1.18, -0.78], [-1.96, -9.10], [-3.88, -9.90], [-7.78, -8.25]], 7, sT, RED); cornerBody(b, [[-17.98, -3.93], [-31.60, 1.84], [-25.90, 16.68]], 9, roof(10.2, 1.8, 0.9), {...BROWN, wall: 'sandstone'});
  const O: Look = {...BRICK, wall: 'sandstone', arch: 'sandstone'}, S47 = storeys([5.9], [8.25]), e47 = 10.2, s47 = roof(e47, 1.8, 0.9), t47 = [1.7, 3.6, 5.4, 8.3, 10.9, 13.4];
  const stone = (T: number[], q: number[]): Piece => all(cornice(e47, 1.15, 1.4), course([5.05], STONE, 0.18, 0.1), course([1.5], STONE, 0.18, 0.1), p => { for (const t of q) for (let y = 1.7; y < 9; y += 0.4) p.box(t - 0.36, t + 0.36, y, y + 0.17, 0, 0.09, TRIM); for (const t of T) p.box(t - 0.68, t + 0.68, 5.6, 5.8, 0, 0.14, STONE); });
  loose(b, STREET, [[[4.37, 7.53], [1.18, -0.78]], [[1.18, -0.78], [-1.96, -9.10]], [[-1.96, -9.10], [-3.88, -9.90]], [[-3.88, -9.90], [-7.78, -8.25]], [[-7.78, -8.25], [-12.52, -6.25]], [[-12.52, -6.25], [-17.98, -3.93]], [[-17.98, -3.93], [-31.60, 1.84]], [[-31.60, 1.84], [-25.90, 16.68]]], [
    // the lower houses behind no. 441
    {k: RED, S: storeys([6.1, 9.2], [8.2, 11.2]), e: eL, slope: roof(eL, 0.5, 1.0), foot: 5.4, heads: ARCH, deep: 7, bays: [...at([1.5, 2.55], 0.6), ...at([5.1, 6.75], 1.0)], more: all(cornice(eL, 0.3, 0), hoist(2.1, eL, 0.75, 1.7), hoist(6.0, eL, 0.8, 2.7)), g: {street: L, windows: [win(5.1, 1.0, 3.2, 5.1), win(6.75, 1.0, 3.2, 5.1), win(2.1, 0.8, 3.7, 4.7)], doors: [...doors(1.65, 1, WOOD, 0.9), ...dk(4.6, 2, 1.4)]}, doorTop: 2.5},
    // no. 441 (1930s): red brown brick under a wide flat roof, a grey shop round the corner
    {k: RED, S: [{sill: 3.4, head: 5.1, floor: 3.3}, ...ST], e: eT, slope: sT, ends: [0, 0.2], bare: true, foot: 3.3, heads: FLAT, bays: [{t: 3.15, w: 2.3}], more: all(overhang(eT, 0.9), p => { p.box(4.5, 8.89, 4.3, 5.4, 0, 0.12, STONE); }), g: {street: L, shops: [shop(4.8, 8.3, 'concrete', 1.0, 2.9, 0.4)]}},
    {k: RED, S: ST, e: eT, slope: sT, ends: [0.2, 0.2], bare: true, foot: 5.4, heads: FLAT, bays: at([1.04], 1.05), more: all(overhang(eT, 0.9), p => { p.box(0, 2.08, 4.3, 5.4, 0, 0.12, STONE); }), g: base(2.08, 'concrete', {street: L, doors: dk(0.55, 1, 0.95)}), doorTop: 2.9},
    {k: RED, S: ST, e: eT, slope: sT, ends: [0.2, 0], bare: true, foot: 5.4, heads: FLAT, bays: [...on([0, 1], at([1.25, 3.05], 1.1)), {t: 2.2, w: 2.3, floors: [2]}], more: all(overhang(eT, 0.9), p => { p.box(0, 4.23, 4.3, 5.4, 0, 0.12, STONE); }), g: base(4.23, 'concrete', {shops: [shop(0.6, 3.7, 'concrete', 0.8, 2.9, 0.4)]})},
    // nos. 443 and 445 (1878): a white wooden bay on the first floor; the black one carries a glazed white attic
    {k: BLACK, S: storeys([4.8, 8.1], [7.0, 10.0]), e: 11.8, slope: roof(11.8, 0.35, 1.2), foot: 4.0, heads: ARCH, bays: [...at([T43[0], T43[2]], 1.0), ...on([1], at([T43[1]], 1.0))], more: all(cornice(11.8, 1.2, 0.9), p => { p.box(0.05, 5.1, 11.85, 14.2, -2.5, -0.06, TRIM); for (const t of T43) p.box(t - 0.42, t + 0.42, 12.15, 13.7, -0.06, -0.03, 'glass'); white(p, T43[1]); }, bay(b, WHITE, [[1.75, 0], [1.75, 0.55], [3.45, 0.55], [3.45, 0]], [[5.0, 7.3]], 4.7, 7.9, {lid: 0.3})), g: base(5.14, TRIM, {shops: [shop(0.7, 4.2, TRIM, 0.5, 2.8, 0.9)], doors: dk(4.4, 1, 0.6)})},
    {k: BROWN, S: storeys([4.8, 8.1], [7.0, 10.0]), e: 11.8, slope: roof(11.8, 1.6, 0.6), foot: 4.0, heads: ARCH, bays: [...at([T45[0], T45[2]], 1.05), {t: T45[1], w: 1.05, door: 1, wide: 1.2, floors: [1]}], more: all(cornice(11.8, 1.2, 0.9), hoist(T45[1], 11.8, 2.1, 1.2), p => white(p, T45[1]), bay(b, WHITE, [[2.05, 0], [2.05, 0.42], [3.85, 0.42], [3.85, 0]], [[5.0, 7.3]], 4.7, 7.9, {lid: 0.3})), g: base(5.93, 'dark', {shops: [shop(0.7, 5.4, 'dark', 0.9, 3.0, 0.4)]})},
    // no. 447 (1905): a double villa in pale brown brick, stone bands at its corners, round hoist dormers
    {k: O, S: S47, e: e47, slope: s47, ends: [0, 0.9], bare: true, foot: 5.0, heads: FLAT, bays: [...at([1.7, 5.4, 8.3, 13.4], 1.25), {t: 3.6, w: 1.25}, {t: 10.9, w: 1.4}], more: all(stone(t47, [0.4, 6.9, 14.4]), whiteBalcony(3.6, 2.1, 5.75), whiteBalcony(10.9, 2.7, 5.55), roundHoist(3.6, e47, 1.9, 1.55), roundHoist(10.9, e47, 1.9, 1.55), hoist(1.7, e47, 0.5, 0.8), hoist(8.3, e47, 0.5, 0.8), basement([1.7, 3.6, 8.3, 13.4], 1.2, 0.5, 1.2)), g: {windows: [1.7, 3.6, 8.3, 13.4].map(t => win(t, 1.25, 2.1, 4.35)), doors: [...dk(4.95, 1, 0.95), ...dk(10.2, 1, 1.4)]}, doorTop: 4.3},
    {k: O, S: S47, e: e47, slope: s47, ends: [0.9, 0], bare: true, foot: 5.0, heads: FLAT, bays: at([2.1, 4.4, 7.2, 8.8, 13.75], 1.25), more: all(stone([2.1, 4.4, 11.8, 13.75], [0.4, 5.9, 10.2, 15.5]), blind([11.8], [[5.9, 8.25]], 1.25), whiteBalcony(8.0, 3.0, 5.65), p => { p.box(6.2, 9.8, e47, 13.0, -2.2, 0.02, TRIM); for (const t of [6.85, 8.0, 9.15]) p.box(t - 0.45, t + 0.45, 10.75, 12.0, 0.02, 0.05, 'glass'); p.slab([[5.9, 12.4], [10.1, 12.4], [9.5, 13.1], [8.0, 13.5], [6.5, 13.1]], -0.2, 0.35, TRIM); }), g: {street: 'Vondelkerkstraat', windows: [2.1, 4.4, 7.2, 8.8, 11.8, 13.75].map(t => win(t, 1.25, 2.1, 4.35))}},
  ]);
}

export function buildOve451Row(_w: number, _d: number, b: BuildingTools) {
  const F = 'Frederiksstraat', e57 = 14.0, s57 = roof(e57, 0.4, 1.0), S57 = storeys([4.65, 7.55, 10.35], [6.5, 9.5, 12.3]), c = 0.4, e59 = 12.5, s59 = roof(e59, 0.8, 1.2), S59 = storeys([5.4, 8.45], [7.35, 10.4]), T53 = [1.25, 3.1, 4.85];
  cornerBody(b, [[-16.45, -2.53], [-23.20, 0.31], [-23.97, 1.94], [-20.62, 10.13]], 6, s57, BROWN); cornerBody(b, [[-29.17, 20.37], [-35.20, 5.41], [-41.07, 7.89]], 5, s59, BROWN);
  loose(b, STREET, [[[-0.27, -9.17], [-5.68, -6.95]], [[-5.68, -6.95], [-11.18, -4.70]], [[-11.18, -4.70], [-16.45, -2.53]], [[-16.45, -2.53], [-23.20, 0.31]], [[-23.20, 0.31], [-23.97, 1.94]], [[-23.97, 1.94], [-20.62, 10.13]], [[-29.17, 20.37], [-35.20, 5.41]], [[-35.20, 5.41], [-41.07, 7.89]], [[-41.07, 7.89], [-46.82, 10.42]], [[-46.82, 10.42], [-51.37, 12.38]], [[-51.37, 12.38], [-55.85, 14.23]], [[-55.85, 14.23], [-60.31, 16.13]]], [
    // no. 451 (1885): banded brick, a white canted bay with a balcony on it
    {k: RED, S: storeys([6.35, 9.2, 12.0], [8.1, 11.0, 14.0]), e: 15.5, slope: roof(15.5, 1.6, 0.7), foot: 5.2, heads: ARCH, bays: [{t: 4.75, w: 1.05}, {t: 0.95, w: 1.0, floors: [1, 2]}, {t: 2.75, w: 1.05, floors: [1, 2]}], more: all(cornice(15.5, 1.0, 1.0), hoist(2.8, 15.5, 1.8, 1.5), keys([0.95, 2.75, 4.75], [11.0, 14.0], 1.05), stripes([0.95, 2.75, 4.75], [9.6, 10.5, 12.5, 13.4], 1.3), course([11.55], TRIM, 0.2, 0.1),
      bay(b, WHITE, [[0.2, 0], [0.65, 0.75], [2.95, 0.75], [3.4, 0]], [[6.3, 8.6]], 5.4, 9.0, {lid: 0.3}), rails(0.65, 2.95, 9.0, 0.66), rails(4.0, 5.5, 6.0, 0.52), p => p.box(4.0, 5.5, 5.85, 6.0, 0, 0.6, STONE)), g: base(5.85, 'dark', {shops: [shop(0.7, 4.3, 'dark', 1.2, 4.0, 0.8)], doors: dk(4.7, 1, 0.8)}), doorTop: 3.4},
    // no. 453 (1885)
    {k: RED, S: storeys([5.35, 8.35, 11.35], [7.4, 10.4, 13.3]), e: 14.85, slope: roof(14.85, 1.7, 0.8), foot: 4.7, heads: ARCH, bays: [...at([T53[0], T53[2]], 1.05), {t: T53[1], w: 1.05, door: 0, wide: 1.4, floors: [0]}, {t: T53[1], w: 1.05, floors: [1, 2]}], more: all(cornice(14.85, 1.05, 0.9), roundHoist(T53[1], 14.85, 1.75, 1.1), keys(T53, [7.4, 10.4, 13.3], 1.05), stripes(T53, [5.7, 6.7, 8.8, 9.7, 11.8, 12.7], 1.3), course([7.95, 10.95], TRIM, 0.18, 0.1)), g: base(5.94, TRIM, {shops: [shop(1.0, 5.3, TRIM, 0.9, 3.6, 0.6)]})},
    // nos. 455 and 457 (1885)
    {k: BLACK, S: storeys([4.85, 7.65, 10.5], [6.8, 9.75, 12.6]), e: 14.0, slope: roof(14, 0.55, 0.9), foot: 4.3, heads: FLAT, bays: at([1.15, 2.9, 4.6], 1.15), more: all(cornice(14, 0.85, 0), hoist(2.95, 14, 1.65, 1.15)), g: base(5.7, 'copper', {shops: [shop(0.7, 4.4, 'copper', 0.8, 2.9, 0.8)], doors: doors(4.75, 1, 'red', 0.8)})},
    {k: BROWN, S: S57, e: e57, slope: s57, ends: [0, c], bare: true, foot: 4.0, heads: FLAT, bays: at([1.45, 3.15, 4.85, 6.5], 1.1), more: all(cornice(e57, 0.85, 0), hoist(4.0, e57, 1.4, 1.15), course([4.05], STONE, 0.12, 0.08)), g: base(7.32, STONE, {shops: [shop(2.4, 7.0, STONE, 0.8, 2.9, 0.6)], doors: [...dk(0.75, 1, 0.8), ...dk(1.65, 1, 0.6)]})},
    {k: BROWN, S: S57, e: e57, slope: s57, ends: [c, c], bare: true, foot: 4.0, heads: FLAT, bays: at([0.9], 1.0), more: cornice(e57, 0.85, 0), g: base(1.8, STONE, {street: F, doors: dk(0.42, 1, 0.95)})},
    {k: BROWN, S: S57, e: e57, slope: s57, ends: [c, 0], bare: true, foot: 4.0, heads: FLAT, bays: at([1.3, 2.85, 4.7, 6.35, 7.95], 1.15), more: all(cornice(e57, 0.85, 0), hoist(4.65, e57, 1.5, 1.0)), g: base(8.85, TRIM, {street: F, shops: [shop(0.6, 3.3, TRIM, 0.6, 2.6, 0.8)], windows: [win(4.7, 1.15, 1.1, 3.3), win(6.35, 1.15, 1.1, 3.3)], doors: dk(7.5, 1, 0.9)}), doorTop: 3.3},
    // no. 459 (1882): the long side with its raised cornice, the shop under a white front round the corner
    {k: BROWN, S: S59, e: e59, slope: s59, ends: [0, 1.2], bare: true, foot: 4.5, heads: ARCH, bays: at([1.3, 4.9, 6.65, 9.2, 14.6], 1.1), more: all(cornice(e59, 1.25, 0), p => { p.box(3.4, 7.9, e59 - 1.2, e59 + 0.15, 0, 0.7, TRIM); for (const y of [[5.4, 7.35], [8.45, 10.4]]) p.face(rect(10.3, 11.3, y[0], y[1]), [], 0.03, 'red'); p.box(8.2, 16.13, 3.45, 5.0, 0, 0.12, TRIM); }, hoist(5.8, e59, 2.1, 1.2), keys([1.3, 4.9, 6.65, 9.2, 14.6], [7.35, 10.4], 0.6)), g: {street: F, windows: [win(1.3, 1.1, 2.1, 4.2), win(4.9, 1.1, 2.1, 4.2), win(6.65, 1.1, 2.1, 4.2)], shops: [shop(9.0, 14.6, 'dark', 1.0, 2.9, 0.3)]}},
    {k: BROWN, S: S59, e: e59, slope: s59, ends: [1.2, 0], bare: true, foot: 4.5, heads: ARCH, bays: [...at([1.15, 5.1], 1.1), {t: 3.15, w: 1.6, floors: [1]}], more: all(cornice(e59, 1.25, 0), hoist(3.15, e59, 1.6, 1.15), keys([1.15, 5.1], [7.35, 10.4], 0.6), p => { p.box(0, 6.37, 3.1, 4.75, 0, 0.12, TRIM); p.box(2.05, 4.25, 4.75, 5.4, 0, 0.62, TRIM); }, bay(b, WHITE, [[2.05, 0], [2.05, 0.6], [4.25, 0.6], [4.25, 0]], [[5.7, 7.7]], 5.4, 8.3, {lid: 0.3}), rails(2.05, 4.25, 8.3, 0.53, 0.9)), g: {shops: [shop(0.6, 4.4, 'dark', 0.9, 2.8, 0.3)], doors: doors(4.75, 1, TERRA, 0.95)}, doorTop: 2.9},
    // no. 461 (1882): a white wooden balcony, the shop in a white frame
    {k: BROWN, S: storeys([5.65, 8.75], [7.65, 10.75]), e: 12.75, slope: roof(12.75, 1.2, 0.9), foot: 5.0, heads: ARCH, bays: [...at([1.3, 5.25], 1.1), {t: 3.25, w: 1.1}], more: all(cornice(12.75, 1.2, 1.3), hoist(3.25, 12.75, 1.9, 1.4), keys([1.3, 3.25, 5.25], [7.65, 10.75], 0.6), whiteBalcony(3.25, 2.1, 5.5), course([4.85], TRIM, 0.16, 0.12)), g: base(6.28, TRIM, {shops: [shop(1.7, 4.9, TRIM, 1.2, 3.9, 0.3)], doors: [...dk(0.45, 1, 0.8), ...dk(5.2, 1, 0.8)]}), doorTop: 3.0},
    // no. 463 (1882): low and black, one broad dormer
    {k: {...BLACK, roof: TERRA}, S: storeys([3.75], [5.6]), e: 6.75, slope: roof(6.75, 2.2, 1.8), foot: 3.6, heads: FLAT, bays: at([1.25, 3.7], 1.25), more: all(cornice(6.75, 0.7, 0), hoist(2.35, 6.75, 1.4, 1.75), course([3.65], TRIM, 0.12, 0.1)), g: base(4.95, 'dark', {shops: [shop(0.7, 4.5, 'dark', 0.8, 2.6, 0.5)]})},
    // nos. 465 and 467 (1933): a pair in brown and black under tiles
    {k: {...BROWN, roof: TERRA}, S: storeys([4.45], [6.1]), e: 7.55, slope: roof(7.55, 2.1, 1.9), foot: 4.2, heads: FLAT, bays: at([0.95, 3.05], 1.35), more: all(cornice(7.55, 0.7, 0), scroll2(2.0, 7.55), course([4.1], TRIM, 0.14, 0.1)), g: base(4.85, 'dark', {doors: doors(0.8, 2, 'red', 0.75), windows: [win(3.3, 1.6, 1.0, 3.2)]})},
    {k: {...BROWN, roof: TERRA}, S: storeys([4.45], [6.1]), e: 7.55, slope: roof(7.55, 2.1, 1.9), foot: 4.2, heads: FLAT, bays: at([1.0, 3.1], 1.35), more: all(cornice(7.55, 0.7, 0), scroll2(2.1, 7.55), course([4.1], TRIM, 0.14, 0.1)), g: base(4.85, 'dark', {windows: [win(1.35, 1.9, 0.9, 3.0)], doors: [...dk(2.55, 1, 0.65), ...dk(3.45, 1, 0.75)]})},
  ]);
}
/** The low scrolled dormer of nos. 465 and 467. */
function scroll2(t: number, e: number): Piece { return all(hoist(t, e, 1.15, 1.25), p => { for (const s of [-1, 1]) p.slab([[t + s * 0.62, e + 0.05], [t + s * 1.05, e + 0.05], [t + s * 0.95, e + 0.5], [t + s * 0.66, e + 1.05]], -0.02, 0.1, TRIM); }); }

export const OVERTOOM_429: Record<string, (w: number, d: number, b: BuildingTools) => void> = {'ove-429-439': buildOve429Row, 'ove-441-447': buildOve441Row, 'ove-451-467': buildOve451Row};
