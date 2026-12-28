/**
 * The shopping stretch of the Middenweg, from the Ringdijk to the tram stop: numbers 14 to 54 and 3 to 57. Houses of 1885 to 1916 with
 * white bands, hoisting dormers and ornamental gables, two corner turrets, the blocks of 1928 and 1939, and the new front of no. 20.
 * One line per house in the words of amsterdam-1890-row.ts and ceintuur-kit.ts.
 *
 * Sizes were read off rectified panoramas of June 2025, with January 2022 to 2023 beside them (Gemeente Amsterdam, CC BY 4.0).
 */
import type {P2} from './hand-block-kit';
import {balcony, rect, type Col, type Look, type Pt} from './amsterdam-1900/pieces';
import {BRICK, doors, GREY, PAINT, STONE, TERRA, TRIM, win, WOOD, type Bay} from './amsterdam-1910-row';
import {all, cornice, course, glassAttic, juliet, lids, piers, surrounds, whiteBalcony, type Line, type Piece} from './amsterdam-1870-row';
import {awnings, bay, cornerBody, panel} from './amsterdam-1930-row';
import {none, type House, type Roof} from './java-builder';
import {B, BARE, type Build, F, fl, flat, type Floors, footing, founded, type O, only, R, rows, S, same, sh, tall, tiled, top, white, CREAM} from './amsterdam-1890-row';
import {hips} from './willemspark-kit';
import {H, type Q, row, sg} from './ceintuur-kit';

const run = rows('Middenweg');
/** The yards here lie up to two metres under the street: the foundations go down that far. */
const dug = (list: Parameters<typeof founded>[0]): ReturnType<typeof founded> => founded(list).map(([q, l]) => [q, (W: number): Line => { const v = typeof l === 'function' ? l(W) as Line : l as Line, base: Piece = p => p.box(0, W, -2.1, -1.2, -(v.deep ?? (v.bare ? 0.35 : 11.5)) - 0.02, 0, 'brick'); return {...v, more: v.more ? all(v.more, base) : base}; }]);
const DARK = 'dark' as const, FLAT = same('flat');
const lidded = (e: number, h = 0.9): O => ({more: cornice(e, h), gutter: 'coping'});
const PLASTER: Look = {...B, wall: 'ochre', arch: 'ochre'}, PALE: Look = {...BRICK, wall: 'gold', arch: 'gold', frame: 'dark', sash: 'dark'};

/** White key stones and end stones in the brick arches over the windows. */
const keys = (ts: number[], floors: Floors, w = 1.12): Piece => p => { for (const t of ts) for (const f of floors) {
  p.box(t - 0.09, t + 0.09, f.head + 0.16, f.head + 0.52, 0, 0.07, TRIM); for (const s of [-1, 1]) p.box(t + s * (w / 2 + 0.15) - 0.1, t + s * (w / 2 + 0.15) + 0.1, f.head - 0.04, f.head + 0.16, 0, 0.055, TRIM);
} };
/** A slate roof on a cut-off corner: four slopes from a base as wide as the corner up to a small top, with a round light in it. */
const helm = (e: number, up: number, half: number, eye: number): Piece => (p, W) => {
  const a = 0.02, z = W - 0.02, m = W / 2, o = 0.12, d = -W + 0.1, c = (o + d) / 2, y = e + up, q: [number, number, number][] = [[a, e, o], [z, e, o], [z, e, d], [a, e, d]], r: [number, number, number][] = [[m - half, y, c + half], [m + half, y, c + half], [m + half, y, c - half], [m - half, y, c - half]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; p.quad(q[i], q[j], r[j], r[i], 'slate'); }
  p.quad(r[0], r[1], r[2], r[3], 'copper'); if (half > 0.2) p.box(m - half - 0.08, m + half + 0.08, y - 0.02, y + 0.14, c - half - 0.08, c + half + 0.08, TRIM);
  const f = o + (c + half - o) * (eye - e) / up; p.box(m - 0.3, m + 0.3, eye - 0.45, eye + 0.3, f - 0.4, f + 0.16, TRIM); p.face(rect(m - 0.17, m + 0.17, eye - 0.32, eye + 0.18), [], f + 0.17, 'glass'); p.slab([[m - 0.42, eye + 0.3], [m + 0.42, eye + 0.3], [m, eye + 0.62]], f - 0.4, f + 0.22, TRIM);
};
/** The hoisting dormer with white scrolls at its foot. */
const curled = (up: number, w = 1.15): Roof => (m, e) => { const d = tall(up, w)(m, e).more!; return {more: all(d, p => { for (const s of [-1, 1]) { const x = (t: number) => m + s * (w / 2 + t), q: Pt[] = [[x(0.02), e + 0.12], [x(0.62), e + 0.12], [x(0.62), e + 0.5], [x(0.35), e + 0.72], [x(0.2), e + 1.25], [x(0.02), e + 1.35]]; p.slab(s > 0 ? q : q.reverse(), 0, 0.14, TRIM); } })}; };
/** The flat overhanging roof edge of 1939, mitred where the front turns: how much further it runs at the viewer's left and right. */
const brim = (e: number, out: number, l = 0, r = 0): Piece => (p, W) => {
  const y0 = e - 0.32, y1 = e + 0.05; p.quad([-l, y0 + 0.08, out], [W + r, y0 + 0.08, out], [W + r, y1, out], [-l, y1, out], TRIM);
  p.quad([0, y0 - 0.12, 0], [W, y0 - 0.12, 0], [W + r, y0 + 0.08, out], [-l, y0 + 0.08, out], TRIM); p.quad([-l, y1, out], [W + r, y1, out], [W, y1, -0.3], [0, y1, -0.3], 'copper');
  if (!l) p.quad([0, y0 - 0.12, -0.3], [0, y0 + 0.08, out], [0, y1, out], [0, y1, -0.3], TRIM); if (!r) p.quad([W, y0 + 0.08, out], [W, y0 - 0.12, -0.3], [W, y1, -0.3], [W, y1, out], TRIM);
};
/** Round heads for windows with a square hole: brick in both upper corners behind a white ring, so that the pane stays one flat piece of glass (the game draws a pane with a curved edge in splinters). */
const rounded = (ts: number[], w: number, top: number, wall: Col = 'brick'): Piece => p => { const h = w / 2, c = top - h * 0.92, arc = (q: number, a: number, z: number): Pt[] => Array.from({length: 7}, (_, i): Pt => { const g = a + (z - a) * i / 6; return [Math.cos(g) * q, c + Math.sin(g) * q * 0.92]; });
  for (const t of ts) { for (const s of [-1, 1]) { const q = [[h, top] as Pt, ...arc(h, Math.PI / 2, 0)].map(([x, y]): Pt => [t + s * x, y]); p.slab(s > 0 ? q : q.reverse(), -0.07, 0, wall); }
    p.slab([...arc(h + 0.1, 0, Math.PI), ...arc(h - 0.07, Math.PI, 0)].map(([x, y]): Pt => [t + x, y]), -0.05, 0.05, TRIM); } };
/** A gable with a white edge of this width all along its outline. */
const edged = (half: Pt[], y: [number, number], w: number, o: Parameters<typeof top>[2] = {}, also?: Piece): Roof => (m, e) => ({...top(half, y, {coping: TRIM, ...o})(m, e), more: all(p => {
  for (const s of [-1, 1]) for (let i = 0; i + 1 < half.length; i++) {
    const [a, b] = [half[i], half[i + 1]], flat = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]) * 1.2, f = (q: Pt): Pt => flat ? [Math.max(0, q[0]), q[1] - w] : [Math.max(0, q[0] - w), q[1]], q = [a, b, f(b), f(a)].map(([t, h]): Pt => [m + s * t, e + h]);
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.1) p.slab(s > 0 ? q : q.reverse(), 0, 0.09, TRIM);
  }
}, ...(also ? [also] : []))});
/** The shop front of a whole house, with a painted board running up to `h`. */
const board = (h: number, c: Col): Piece => (p, W) => p.box(0.05, W - 0.05, 3.95, h, 0, 0.05, c);
const banded = (ts: number[], floors: Floors, q: Q = {}, w = 1.12): Q => ({...q, ts, w, band: true, more: all(keys(ts, floors, w), ...(q.more ? [q.more] : []))});

/* ---- the even side ---- */
/* 1898: white bands, pointed lids over the first floor, a hoisting dormer with scrolls. */
const S26 = fl([[4.25, 6.4], [7.4, 9.6]]);
const lid26 = (ts: number[], g: Parameters<typeof H>[2]): House => H(S26, 11.4, g, {ts, w: 1.12, band: true, bal: [0, 1], wide: 1.6, top: curled(2.4), dd: true, up: 1.3, heads: ['flat', 'arch'], gutter: 'coping', deep: 17, more: all(cornice(11.4, 0.85), lids(ts.filter((_, i) => i !== 1), 6.45, 0.8, true), keys(ts, S26.slice(1)))});
const S22 = fl([[5.7, 8.2], [9.75, 11.9], [13.15, 14.8]]);
/** 1912: broad windows under dark arches, a pale top floor and a deep white roof edge. */
const h22 = (wide: [number, number][], ts: number[], door: number, side: 'L' | 'R'): House => W => F(S22, 15.85, [...wide.map(([t, w]): Bay => ({t, w, floors: [0]})), ...only(ts, 1.12, [1, 2])], sh(W, side, GREY), {
  k: {...R, arch: 'blue'}, foot: 5.0, heads: ['arch', 'arch', 'flat'], slope: flat(15.85), gutter: 'coping', deep: W > 6 ? 13 : 17, more: all(panel(0.02, W - 0.02, 13.0, 15.3, GREY, ts.map(t => [t, 1.12]), [13.15, 14.8]), p => p.run([[0.05, 15.3], [0.55, 15.55], [0.6, 15.87], [0, 15.87]], 0, W, TRIM), juliet([ts[door]], 9.75), board(5.55, GREY)),
});
const mid14: Build = (_w, _d, b) => {
  const s: P2 = [26.87, 39.03], c: P2 = [39.46, 27.46], z: P2 = [35.58, 23.22], S14 = fl([[5.0, 7.0], [8.2, 10.4], [11.5, 13.65]]), S20 = fl([[5.1, 7.3], [8.0, 10.2], [10.9, 13.1]], 0.05), S30 = fl([[4.85, 7.0], [7.8, 10.3]]), T20 = [1.2, 2.65, 4.15, 5.95, 7.45, 8.95], o: O = {...BARE, ...lidded(12.2), up: 1.2, foot: 4.4};
  const low: P2 = [22.42, 43.15];
  run(b, dug(hips([
    // the walled terrace behind no. 30
    [[low, s], F(fl([[1.6, 3.2]]), 4.45, [], {}, {k: B, heads: FLAT, gutter: 'coping', slope: flat(4.45), deep: 5.6, foot: 1.2})],
    [[s, c], F(S30, 12.2, only([2.25, 5.6, 8.2, 10.6], 1.12, [0, 1]), {shops: [S(8.6, 16.7, WOOD, 3.1)], paint: [[8.4, 16.95]], col: WOOD}, {...o, band: true, more: all(cornice(12.2, 0.9), keys([2.25, 5.6, 8.2, 10.6], S30)), r: [[tall(2.9), 10.6]]})],
    [[c, z], H(S30, 12.2, sg('R', WOOD, WOOD), {...o, ts: [1.2, 2.9, 4.6], band: true, bal: [0, 1], wide: 1.6, top: curled(2.5), more: all(cornice(12.2, 0.9), keys([1.2, 2.9, 4.6], S30))})],
    [[[35.58, 23.22], [32.03, 19.35]], lid26([0.95, 2.62, 4.3], sg('L', DARK))],
    [[[32.03, 19.35], [27.86, 14.79]], lid26([1.3, 3.1, 4.9], sg('L', GREY))],
    [[[27.86, 14.79], [24.12, 10.70]], h22([[1.35, 1.5], [4.0, 2.2]], [1.2, 2.9, 4.6], 2, 'L')],
    [[[24.12, 10.70], [19.94, 6.13]], h22([[1.6, 2.0], [4.75, 1.4]], [1.3, 3.05, 4.85], 0, 'R')],
    // no. 20, built in 2023 on a gap: tall windows in pale long bricks under a metal roof
    [[[19.94, 6.13], [13.0, -1.46]], W => F(S20, 14.3, T20.map(t => ({t, w: 0.95})), {paint: [[0.05, W - 0.05]], col: DARK, shops: [S(0.5, 8.0, DARK, 3.0)], doors: doors(8.6, 1, DARK, 1.0)}, {k: {...PALE, roof: 'concrete'}, heads: FLAT, gutter: 'coping', slope: {eaves: 14.3, roof: 15.4, lean: 0.7}, deep: 17.5, foot: 4.2, dormers: [], more: all(...S20.map(f => juliet([T20[0], T20[2], T20[3], T20[5]], f.sill, 0.95, {...BRICK, iron: 'concrete'})))})],
    ...row([13.0, -1.46], [4.72, -10.52], [
      [6.2, H(S14, 14.6, sg('R', DARK), {ts: [1.25, 3.05, 4.85], w: 1.12, bal: [1], heads: ['blocks', 'blocks', 'blocks'], foot: 4.5, deep: 16.5, slope: flat(14.6), more: all(cornice(14.75, 0.45), course([4.75], GREY, 0.2, 0.1), board(4.75, DARK), piers([0.3, 5.9], 13.7, 14.75, 0.5, 0.12, TRIM))})],
      [6.06, W => F(S14, 13.75, [...only([1.2, 4.55], 1.12, [0, 1]), {t: 2.85, w: 1.12, floors: [0]}, {t: 2.85, w: 1.12, floors: [1], door: 1, wide: 1.9}, {t: 1.2, w: 0.5, pair: 0.33, floors: [2], low: 0.9}, {t: 2.85, w: 1.1, floors: [2], low: 0.15}, {t: 4.55, w: 0.6, floors: [2], low: 0.9}], sh(W, 'N', DARK), {heads: ['blocks', 'blocks', 'flat'], foot: 4.5, up: 1.1, deep: 16.5, r: [[top([[0.85, 0.75], [0.05, 0.75]], [0.2, 0.55], {w: 0.6, hoist: false, coping: TRIM}), 2.85]], more: all(course([13.05], TRIM, 0.3, 0.1), board(4.75, DARK))})],
    ]),
  ], 1.2)));
  cornerBody(b, [s, c, z], 5, tiled(12.2, 1.2), B); footing(b, [s, c, z], 5);
};

/** 1898: white bands, two balconies, a dormer under a pediment. */
const S34 = fl([[4.3, 6.4], [7.45, 9.6]]);
const h34 = (ts: number[], e: number, g: Parameters<typeof H>[2], bal = [0, 1]): House => H(S34, e, g, {...banded(ts, S34, {more: cornice(e, 0.8), bal, wide: 2.0, top: tall(2.2), dd: true, up: 1.3}), gutter: 'coping', foot: 3.65, deep: 13});
const PHARMACY: Pt[] = [[2.95, 0.05], [2.75, 0.75], [2.3, 1.0], [1.95, 1.7], [1.8, 2.3], [1.35, 2.6], [0.85, 3.3], [0.5, 3.9], [0.05, 4.15]];
/** The white gable of the old pharmacy, no. 36. */
const pharmacy: Roof = (m, e) => ({...top(PHARMACY, [0.05, 1.65], {w: 1.1, coping: TRIM, hoist: true})(m, e), more: p => { edged(PHARMACY, [0, 1], 0.36, {}, rounded([m], 1.1, e + 1.65))(m, e).more!(p, 0); for (const s of [-1, 1]) { p.box(m + s * 1.85 - 0.14, m + s * 1.85 + 0.14, e + 2.0, e + 2.75, -0.1, 0.18, TRIM); p.slab([[m + s * 1.85 - 0.16, e + 2.75], [m + s * 1.85 + 0.16, e + 2.75], [m + s * 1.85, e + 3.3]], -0.1, 0.18, TRIM); } }});
const mid32: Build = (_w, _d, b) => {
  const a: P2 = [7.25, -2.03], c: P2 = [3.72, -5.95], d: P2 = [1.65, -6.15], z: P2 = [-8.91, 3.74], S32 = fl([[5.1, 7.15], [8.3, 10.35]]), o: O = {...BARE, k: R, band: true, up: 1.0, foot: 4.5, gutter: 'coping'}, T32 = [5.0, 7.45, 9.35, 11.4, 13.35];
  const u: P2 = [20.11, 30.34], v: P2 = [27.56, 22.14], w: P2 = [23.64, 17.80], S42 = fl([[4.7, 6.4]]), tiles: Piece = (p, W) => p.quad([-0.1, 6.55, 0.55], [W + 0.1, 6.55, 0.55], [W + 0.1, 7.1, 0.02], [-0.1, 7.1, 0.02], TERRA);
  run(b, dug(hips([
    [[a, c], F(S32, 11.9, [{t: 1.35, w: 1.2}, {t: 3.65, w: 1.6}], {paint: [[0.05, 5.2]], col: GREY, shops: [S(0.4, 4.9, GREY)]}, {...o, more: all(cornice(11.9, 0.9), keys([1.35, 3.65], S32, 1.4), board(4.6, GREY)), r: [[tall(2.0), 2.55]]})],
    [[c, d], F(S32, 11.9, b3at([1.04], 0.95), {paint: [[0.05, 2.0]], col: GREY, doors: doors(0.5, 1, DARK, 1.05)}, {...o, more: all(cornice(11.9, 0.9), keys([1.04], S32, 0.95), helm(11.95, 3.3, 0.55, 13.2))})],
    [[d, z], F(S32, 11.9, only(T32, 1.1, [0, 1]), {paint: [[0.05, 6.2]], col: GREY, shops: [S(0.8, 5.9, GREY)], windows: T32.slice(1, 4).map(t => win(t, 1.1, 1.1, 3.75)), doors: doors(12.85, 1, DARK, 1.0)}, {...o, band: false, more: all(cornice(11.9, 0.9), keys(T32, S32), stripes32(T32), blindArch(2.2, 2.2, 5.1, 10.7), board6(4.6)), r: [[tall(2.0), 5.0]]})],
    [[[11.54, 2.66], a], h34([1.4, 3.2, 5.05], 11.1, sg('L', GREY))],
    [[[15.82, 7.35], [11.54, 2.66]], H(S34, 10.75, sg('R', STONE, WOOD), {...banded([1.15, 3.05, 4.95], S34, {bal: [1], wide: 2.1, top: pharmacy, up: 1.3, more: board(4.15, STONE)}), foot: 3.9, gutter: 'coping', deep: 13})],
    [[[20.09, 12.23], [15.75, 7.42]], h34([1.35, 3.2, 5.05], 10.9, sg('L', GREY))],
    [[[24.44, 17.04], [20.09, 12.23]], h34([1.35, 3.3, 5.2], 11.0, sg('R', DARK))],
    // no. 42, a low white house with its gable to the street
    [[u, v], F(S42, 7.0, [{t: 2.3, w: 1.15}, ...[7.6, 8.35, 9.1].map((t): Bay => ({t, w: 0.5}))], {paint: [[0.05, 11.0]], col: GREY, shops: [S(0.6, 3.3, GREY), S(3.7, 6.5, GREY), S(6.9, 10.4, GREY)]}, {...BARE, k: {...PLASTER, frame: DARK, sash: 'frame'}, heads: FLAT, gutter: 'coping', slope: tiled(7.0, 1.7, 2.0), foot: 4.3, more: all(board(4.3, GREY), course([6.85], TRIM, 0.2, 0.3))})],
    [[v, w], W => F(S42, 7.0, [{t: 2.0, w: 1.3}, {t: 4.6, w: 1.05}], {paint: [[0.05, W - 0.05]], col: GREY, shops: [S(0.4, W - 0.4, GREY)]}, {...BARE, k: {...PLASTER, frame: DARK, sash: 'frame', roof: 'red'}, heads: FLAT, gutter: 'coping', slope: tiled(7.0, 1.7, 2.0), foot: 4.3, r: [[(m, e) => ({top: {m, half: [[2.85, e + 0.15], [0.05, e + 3.5]], w: 1.6, n: 3, y: [e + 0.3, e + 1.6], coping: DARK, hoist: false}}), W / 2]], more: all(board(4.3, GREY), tiles)})],
  ], 1.0)));
  cornerBody(b, [a, c, d, z], 4.6, tiled(11.9, 1.0), R); footing(b, [a, c, d, z], 4.6);
  cornerBody(b, [u, v, w], 5, tiled(7.0, 1.7, 2.0), PLASTER); footing(b, [u, v, w], 5);
};
/** Balcony doors on every floor. */
function b3at(ts: number[], w: number): Bay[] { return ts.map(t => ({t, w, door: 0, wide: 1.6})); }
/** White courses beside the windows of the side wall of no. 32, clear of the blind arch. */
function stripes32(ts: number[]): Piece { return p => { for (const y of [5.6, 6.7, 8.8, 9.9]) { let a = 3.75; for (const t of [...ts, 15.1]) { const z = Math.min(14.35, t - 0.75); if (z - a > 0.1) p.box(a, z, y, y + 0.16, 0, 0.05, TRIM); a = t + 0.75; } } }; }
/** A tall white field under a brick arch. */
function blindArch(t: number, w: number, y0: number, y1: number): Piece { return p => { const r = w / 2, s = y1 - r, arc = (q: number): Pt[] => Array.from({length: 11}, (_, i): Pt => [t + Math.cos(Math.PI * i / 10) * q, s + Math.sin(Math.PI * i / 10) * q]); p.slab([[t - r - 0.3, y0], [t + r + 0.3, y0], ...arc(r + 0.3)], 0, 0.06, 'brick'); p.slab([[t - r, y0], [t + r, y0], ...arc(r)], 0.05, 0.08, PAINT); }; }
/** The painted board over the first six metres of a side wall. */
function board6(h: number): Piece { return p => p.box(0.05, 6.2, 3.95, h, 0, 0.05, GREY); }

/* 1898 to 1905: yellow bands and fields, balconies on every floor, a parapet between two brick posts. */
const S46 = fl([[4.4, 6.7], [7.9, 10.25], [11.4, 13.5]]);
const h46 = (g: Parameters<typeof H>[2], k: Look, bal: number[], iron: Col, q: Q = {}): House => H(S46, 14.9, g, {ts: [1.25, 3.15, 5.2], w: 1.12, wide: 1.95, k: {...k, iron}, band: k === CREAM ? 'brick' : 'sandstone', heads: ['field', 'field', 'flat'], bal, slope: flat(14.9), gutter: 'blocks', foot: 3.95, deep: 13, more: all(piers([4.45, 6.2], 14.0, 15.25, 0.42, 0.14, k.wall), course([14.25], 'sandstone', 0.16, 0.05, [4.66, 6.0])), ...q});
const mid44: Build = (_w, _d, b) => {
  const a: P2 = [6.13, -0.02], c: P2 = [2.72, -3.85], d: P2 = [0.71, -3.9], z: P2 = [-8.77, 5.41], S44 = fl([[6.25, 8.25], [9.5, 11.6]]), T44 = [5.85, 8.3, 10.2, 12.05], o: O = {...BARE, k: {...B, iron: STONE}, band: 'sandstone', heads: ['field', 'blocks'], up: 1.5, foot: 5.6, gutter: 'blocks'};
  const s: P2 = [13.17, 43.14], t: P2 = [27.84, 29.34], n: P2 = [28.34, 24.49], q: P2 = [23.58, 19.21], S54 = fl([[4.7, 6.5], [7.7, 9.5], [10.75, 12.45]], 0.02), g54 = (W: number): Line['g'] => ({paint: [[0.05, W - 0.05]], col: DARK, shops: [S(0.4, W - 0.4, DARK, 3.1)]}), o54: O = {...BARE, k: PALE, heads: FLAT, gutter: 'coping', slope: flat(13.2), foot: 3.9};
  run(b, dug(hips([
    [[a, c], W => F(S44, 13.0, only([1.05, 2.5, 3.95], 1.0, [0, 1]), {paint: [[0.05, W - 0.05]], col: GREY, shops: [S(1.55, W - 0.4, GREY, 3.1)], doors: doors(0.35, 1, DARK, 0.85)}, {...o, dormers: [0.75, 4.25], r: [[top([[1.35, 0.15], [1.1, 0.55], [0.95, 1.2], [0.95, 2.35], [1.05, 2.35], [1.05, 2.65], [0.05, 2.65]], [0.2, 1.7], {w: 1.0}), 2.5]], more: board(5.6, GREY)})],
    [[c, d], W => F(S44, 13.0, b3at([W / 2], 0.95), {paint: [[0.05, W - 0.05]], col: GREY, doors: doors(0.45, 1, DARK, 1.05)}, {...o, more: all(board(5.6, GREY), helm(13.05, 4.1, 0.06, 14.2))})],
    [[d, z], W => F(S44, 13.0, only(T44, 1.1, [0, 1]), {paint: [[0.05, W - 0.05]], col: GREY, shops: [S(1.0, 4.1, GREY, 3.1)], windows: T44.map(x => win(x, 1.0, 1.9, 3.7))}, {...o, r: [[tall(1.6, 1.1), 5.85], [top([[1.9, 0.15], [0.05, 1.95]], [0.15, 1.1], {w: 0.9, hoist: false}), 11.1]], more: board(5.6, GREY)})],
    [[[10.48, 4.78], a], h46(sg('R', PAINT, WOOD), R, [0, 1, 2], DARK)],
    [[[14.8, 9.59], [10.48, 4.78]], h46(sg('R', PAINT, GREY), CREAM, [1, 2], STONE)],
    [[[19.22, 14.46], [14.8, 9.59]], h46(sg('R', PAINT), R, [1, 2], TRIM)],
    // no. 52: a white timbered gable over a broad window, one low roof beside it
    [[q, [19.22, 14.46]], W => F(fl([[5.15, 7.35]]), 8.95, [{t: 1.8, w: 2.4}, {t: 4.8, w: 1.15}], {paint: [[0.05, W - 0.05]], col: DARK, shops: [S(0.4, 4.0, 'gold')], doors: doors(4.7, 1, DARK, 0.95)}, {k: R, band: true, foot: 4.5, gutter: 'coping', up: 1.35, deep: 13, more: all(whiteBalcony(1.8, 3.3, 4.75), course([8.1], TRIM, 0.16, 0.08), glassAttic(5.0, 1.6, 2, 9.1, 10.1), keys([4.8], fl([[5.15, 7.35]]))), r: [[edged([[1.85, 0.1], [0.05, 3.2]], [0.1, 1.25], 0.3, {w: 0.9, hoist: false}, p => p.box(1.2, 2.5, 10.75, 10.92, 0, 0.09, TRIM)), 1.85]]})],
    // 1969: bands of glass in pale brick round the corner
    [[[-1.4, 41.73], [0.81, 39.73]], F(fl([[1.6, 3.2]]), 4.2, [], {}, {k: PALE, heads: FLAT, gutter: 'coping', slope: flat(4.2), foot: 1.2, deep: 1.8})],
    [[[10.65, 43.68], [12.24, 42.15]], F(S54, 13.2, [{t: 0.75, w: 0.95}], {}, {k: PALE, heads: FLAT, gutter: 'coping', slope: flat(13.2), foot: 3.9, deep: 7.5})],
    [[s, t], W => F(S54, 13.2, [{t: 1.6, w: 2.4}, {t: 6.75, w: 3.0}, {t: 10.7, w: 0.95}, {t: 13.0, w: 1.9}, {t: 17.0, w: 3.2}], g54(W), {...o54, more: p => { for (const y of [7.35, 10.4]) p.box(5.1, 8.4, y, y + 1.05, 0, 1.0, TRIM); }})],
    [[t, n], W => F(S54, 13.2, [{t: 3.6, w: 1.9}], g54(W), o54)],
    [[n, q], W => F(S54, 13.2, [{t: 3.9, w: 5.2}], g54(W), o54)],
  ], 1.5)));
  cornerBody(b, [a, c, d, z], 4.6, tiled(13.0, 1.5), B); footing(b, [a, c, d, z], 4.6);
  cornerBody(b, [s, t, n, q], 6.5, flat(13.2), PALE); footing(b, [s, t, n, q], 6.5);
};

/* ---- the odd side ---- */
const mid3: Build = (_w, _d, b) => {
  const s: P2 = [-3.25, -7.13], c: P2 = [-15.38, 1.25], m: P2 = [-12.52, 4.32], S3 = fl([[4.75, 6.7], [7.75, 9.75]]), S3f = fl([[5.4, 7.2], [8.5, 10.3]]), S3r = fl([[5.85, 8.05], [9.3, 11.55]]), S9 = fl([[4.95, 6.65], [8.05, 9.9], [11.2, 13.1]]), S11 = fl([[5.3, 7.6], [8.7, 10.9]]), S3S = {eaves: 11.3, roof: 14.6, lean: 1.95}, T3 = [4.0, 6.25, 8.45, 10.55, 12.6], T9 = [1.35, 3.4, 5.45], T11 = [1.35, 3.15, 4.95];
  run(b, dug([
    [[s, c], F(S3, 11.3, [...only(T3, 1.0, [0, 1]), {t: 1.15, w: 0.55, floors: [0, 1], raise: 0.6, low: 0.35}], {paint: [[2.5, 14.1]], col: WOOD, shops: [S(2.7, 13.9, WOOD)], doors: doors(0.6, 1, DARK, 1.2)}, {...BARE, k: B, heads: FLAT, gutter: 'coping', slope: S3S, more: all(cornice(11.3, 0.5, 0), glassAttic(5.2, 1.6, 2, 11.45, 12.4), glassAttic(11.6, 1.6, 2, 11.45, 12.4), ...S3.map(f => surrounds(T3, f, 1.0)))})],
    [[c, m], W => F(S3f, 11.3, [{t: 2.05, w: 1.15}], sh(W, 'N', WOOD), {...BARE, k: B, heads: FLAT, gutter: 'coping', slope: S3S, foot: 4.4, r: [[top([[2.05, 0.55], [0.36, 4.0], [0.36, 4.5], [0.05, 4.5]], [0.45, 1.45], {w: 0.7, hoist: true}), 2.08]], more: all(...S3f.map(f => surrounds([2.05], f, 1.15)))})],
    [[m, [-8.9, 8.18]], W => F(S3r, 13.8, [{t: 1.15, w: 1.1}, {t: 3.6, w: 2.4, door: 0, wide: 2.9}], sh(W, 'L', GREY), {foot: 5.1, gutter: 'coping', up: 0.8, more: all(cornice(13.8, 1.0, 1.3), course([12.35], STONE, 0.4, 0.03), board(5.05, GREY)), r: [[tall(1.7), 3.65]]})],
    [[[-8.9, 8.18], [-4.91, 12.44]], H(S3r, 13.8, sg('R', GREY), {ts: [1.3, 2.95, 4.65], w: 1.15, bal: [0, 1], wide: 1.6, foot: 5.1, gutter: 'coping', up: 0.8, top: tall(1.7), more: all(cornice(13.8, 1.0, 1.3), course([12.35], STONE, 0.4, 0.03), board(5.05, GREY))})],
    [[[-4.70, 12.28], [-0.09, 17.28]], W => F(S9, 14.95, T9.map(t => ({t, w: 1.35})), sh(W, 'R', GREY, WOOD), {k: PLASTER, heads: FLAT, gutter: 'coping', slope: flat(14.95), foot: 4.3, deep: 14, more: glassCanopy})],
    [[[-0.09, 17.28], [4.26, 22.02]], W => F(S11, 12.2, T11.map(t => ({t, w: 1.15})), sh(W, 'L', GREY, WOOD), {k: {...PLASTER, arch: 'red', roof: 'red'}, heads: same('arch'), gutter: 'coping', foot: 4.3, up: 1.2, deep: 14, dormers: [1.4], more: all(glassCanopy, course([11.35], TERRA, 0.3, 0.04, [0.1, 3.6]), course([8.05], TERRA, 0.12, 0.04)), r: [[top([[1.45, 0.05], [1.2, 0.5], [0.85, 0.95], [0.6, 1.6], [0.45, 2.7], [0.55, 2.7], [0.55, 2.95], [0.05, 2.95]], [0.0, 1.25], {w: 0.85, coping: TRIM}), 4.85]]})],
    // nos. 13 to 17: a low house, a gabled one with a white bay, and a tall one
    ...row([4.26, 22.02], [11.65, 29.73], [
      [2.0, W => F(fl([[4.7, 6.7]]), 8.15, [{t: 1.15, w: 1.15}], {paint: [[0.05, W - 0.05]], col: PAINT, doors: doors(0.5, 1, PAINT, 0.9)}, {band: true, heads: same('field'), foot: 4.2, gutter: 'coping', dormers: [1.1], up: 1.2, more: all(cornice(8.15, 0.35, 0), board(4.2, DARK))})],
      [3.2, W => F(fl([[4.9, 6.9], [7.75, 9.35]]), 9.75, only([1.6], 1.05, [1]), {paint: [[0.05, W - 0.05]], col: PAINT, shops: [S(0.3, W - 0.3, PAINT)]}, {oriels: [{...white(1.6, 2.7, [0], 0.62), cant: 0.58}], heads: same('arch'), foot: 4.2, gutter: 'coping', up: 0.9, r: [[top([[1.55, 0.2], [0.35, 1.7], [0.35, 2.35], [0.05, 2.35]], [0.35, 1.0], {w: 0.4}), 1.6]], more: board(4.2, DARK)})],
      [5.47, W => F(fl([[5.2, 7.3], [8.35, 10.4]]), 14.1, [{t: 1.1, w: 1.1}, {t: 2.8, w: 1.15, floors: [0]}, {t: 2.8, w: 1.15, floors: [1], door: 1, wide: 1.9}, {t: 4.5, w: 1.1}], {paint: [[0.05, W - 0.05]], col: PAINT, shops: [S(0.4, W - 0.4, PAINT)]}, {band: true, oriels: [{t: 2.8, w: 2.2, on: [0], depth: 0.65}], foot: 4.2, gutter: 'coping', slope: flat(14.1), deep: 14, more: all(keys([1.1, 2.8, 4.5], fl([[8.35, 10.4]])), board(4.2, DARK), strip(0.25, W - 0.25, 11.7, 13.4, 4), course([13.95], TRIM, 0.18, 0.3))})],
    ]),
  ]));
  cornerBody(b, [s, c, m], 4.0, S3S, B); footing(b, [s, c, m], 4.0);
};
/** The glass canopy on iron arms over the shops of nos. 9 and 11. */
function glassCanopy(p: Parameters<Piece>[0], W: number) { p.quad([0.05, 4.2, 0.9], [W - 0.05, 4.2, 0.9], [W - 0.05, 4.7, 0.02], [0.05, 4.7, 0.02], STONE); p.quad([W - 0.05, 4.18, 0.9], [0.05, 4.18, 0.9], [0.05, 4.68, 0.02], [W - 0.05, 4.68, 0.02], STONE); p.box(0.05, W - 0.05, 4.13, 4.21, 0.86, 0.92, GREY); }
/** A row of white-framed lights along a top floor. */
function strip(a: number, z: number, y0: number, y1: number, n: number): Piece { return p => { const g = (z - a - 0.1) / n; p.slab(rect(a, z, y0, y1), 0.02, 0.12, TRIM, Array.from({length: n}, (_, i) => rect(a + 0.1 + g * i, a + g * (i + 1), y0 + 0.12, y1 - 0.12))); p.face(rect(a + 0.05, z - 0.05, y0 + 0.08, y1 - 0.08), [], 0.04, 'glass'); }; }

/** 1905: yellow brick, a white wooden bay under a brick tower at one side, two small dormers beside it. */
const h29 = (side: 'L' | 'R', c: Col): House => W => {
  const f = (t: number) => side === 'L' ? t : W - t, m = f(1.4), ts = [f(3.4), f(5.15)], S29 = fl([[5.2, 7.35], [8.4, 10.55]]);
  return F(S29, 12.45, [...only(ts, 1.15, [0, 1]), {t: m, w: 1.1}], sh(W, side === 'L' ? 'R' : 'L', c), {k: CREAM, heads: FLAT, foot: 4.5, gutter: 'blocks', up: 1.0, deep: 14, oriels: [{...white(m, 2.5, [0, 1], 0.6), cant: 0.56}], dormers: [], r: [[top([[1.35, 1.85], [0.05, 1.85]], [-0.3, 1.1], {w: 0.95, hoist: true, coping: 'stone'}), m]],
    more: all(...ts.map((t): Piece => p => { p.box(t - 0.5, t + 0.5, 12.55, 13.1, -0.5, 0.05, TRIM); p.face(rect(t - 0.38, t + 0.38, 12.62, 13.02), [], 0.06, 'glass'); p.slab([[t - 0.65, 13.1], [t + 0.65, 13.1], [t, 13.4]], -0.6, 0.15, 'slate'); }), board(4.45, c))});
};
const mid19: Build = (_w, _d, b) => {
  const S19 = fl([[5.1, 6.95], [8.2, 10.0]]), S21 = fl([[4.75, 6.6], [7.75, 9.7]]), S25 = fl([[4.75, 6.8], [7.85, 9.9]]), S27 = fl([[5.1, 7.2], [8.25, 10.35]]);
  run(b, dug([
    [[[-6.37, 2.81], [-3.1, 6.28]], W => F(S19, 13.3, [], sh(W, 'L', GREY), {k: B, foot: 4.2, gutter: 'coping', slope: flat(13.3), deep: 14, more: all(...S19.map(f => strip(0.65, 4.05, f.sill, f.head, 3)), p => p.box(0.6, 4.1, 7.75, 8.2, 0, 0.12, TRIM), strip(0.35, W - 0.3, 10.6, 12.45, 4), course([13.15], TRIM, 0.18, 0.35), board(4.15, GREY))})],
    [[[-3.12, 6.33], [0.28, 9.89]], H(S21, 11.1, sg('R', PAINT), {ts: [0.9, 2.4, 3.95], w: 0.98, k: R, bal: [0, 1], wide: 1.6, foot: 4.1, top: tall(1.9), up: 1.1, dd: true, gutter: 'arcade', deep: 14})],
    [[[0.28, 9.89], [3.68, 13.46]], H(S25, 11.35, sg('L', GREY), {...banded([1.5, 3.45], S25, {bal: [1], mid: 1, wide: 2.0, top: tall(1.6, 1.0), up: 0.75}), deep: 14, foot: 4.1, gutter: 'coping', more: all(keys([1.5, 3.45], S25), cornice(11.35, 0.5, 0))})],
    [[[3.68, 13.46], [7.13, 17.05]], H(S25, 14.35, sg('R', GREY), {ts: [0.98, 2.55, 4.05], w: 0.98, k: R, bal: [0, 1], wide: 1.6, band: 'sandstone', foot: 4.1, gutter: 'coping', slope: flat(14.35), deep: 14, more: all(strip(0.2, 4.75, 11.35, 12.9, 6), whiteBand(12.9, 14.0), p => p.run([[0.05, 13.95], [0.7, 14.1], [0.75, 14.37], [0, 14.37]], 0, 4.97, TRIM), p => balcony(p, B, {t: 2.5, w: 1.6, top: 11.15, corbel: 'bracket', gap: 0.2}))})],
    [[[7.13, 17.05], [10.87, 20.83]], W => F(S27, 11.9, only([1.5, 3.95], 1.4, [0, 1]), sh(W, 'L', GREY), {k: {...CREAM, arch: 'blue'}, foot: 4.5, gutter: 'coping', deep: 14, up: 0.6, more: all(cornice(11.9, 0.7), juliet([1.5, 3.95], 5.05, 1.75), juliet([1.5, 3.95], 8.2, 1.75)), r: [[(m, e) => ({more: glassAttic(m, 1.4, 1, e + 0.1, e + 1.75)}), 4.0]]})],
    [[[10.87, 20.83], [15.33, 25.32]], h29('L', TERRA)],
    [[[15.33, 25.32], [19.79, 29.82]], h29('R', GREY)],
  ]));
};
function whiteBand(y0: number, y1: number): Piece { return (p, W) => p.box(0.02, W - 0.02, y0, y1, 0, 0.05, TRIM); }

/* 1885: white bands round the windows, and a gable or a dormer on each house. */
const S41 = fl([[4.35, 6.45], [7.45, 9.7]]);
const gabled = (ts: number[], half: Pt[], c: Col, side: 'L' | 'R', red = false): House => W => F(S41, 10.95, ts.map(t => ({t, w: 1.15})), sh(W, side, c), {
  band: true, heads: ['white', 'flat'], gutter: 'coping', foot: 4.0, up: 1.7, deep: 13.5, r: [[edged(half, [0.05, 1.85], 0.24, {w: 1.1}, rounded([ts[1]], 1.1, 12.8)), ts[1]]],
  more: all(rounded(ts, 1.15, S41[1].head), cornice(10.95, 0.45, 0), keys(ts, S41.slice(1)), course([6.95], TRIM, 0.14, 0.08), course([ 7.25], TRIM, 0.12, 0.1), (p, w) => { for (const y of [11.75, 12.55]) for (const s of [-1, 1]) { const o = y < 12 ? 1.95 : 1.55; p.box(ts[1] + s * (o + 0.65) / 2 - (o - 0.65) / 2, ts[1] + s * (o + 0.65) / 2 + (o - 0.65) / 2, y, y + 0.16, 0, 0.06, TRIM); } void w; }, ...(red ? [awnings([W / 2], W - 0.4, 3.6, 'red', 0.65, 0.95)] : []))});
const plain = (S0: Floors, e: number, ts: number[], g: Parameters<typeof H>[2], q: Q = {}): House => H(S0, e, g, {ts, w: 1.15, bal: [], top: tall(2.1), up: 1.0, gutter: 'coping', foot: S0[0].sill - 0.35, deep: 13.5, more: all(cornice(e, 0.95, 1.6), keys(ts, S0, 1.15), ...(q.top === undefined ? [] : [])), ...q});
const mid33: Build = (_w, _d, b) => {
  const S33 = fl([[5.0, 7.25], [8.25, 10.35]]), S37 = fl([[4.25, 6.1], [7.2, 9.2]]), S39 = fl([[4.25, 6.4], [7.4, 9.55]]), S45 = fl([[4.55, 6.65], [7.7, 9.9]]), S47 = fl([[4.75, 6.85], [7.85, 9.95]]), S49 = fl([[4.5, 6.0], [7.45, 9.0], [10.7, 12.1]], 0.35);
  const g35 = (W: number): Line['g'] => ({paint: [[0.03, W - 0.03]], col: 'green', shops: [S(0.35, W - 0.35, 'green', 3.0)]});
  // 1928: stair towers at both ends, long balconies between them
  const tower = (t: number, g: Line['g']): House => W => F(fl([[4.5, 6.35], [7.5, 9.5], [10.75, 12.65], [14.2, 15.0]]), 18.1, only([t], 1.0, [0, 1, 2, 3]), g, {k: B, heads: FLAT, gutter: 'coping', slope: flat(18.1), foot: 4.1, deep: W > 0 ? 13.5 : 0, more: course([17.75], STONE, 0.35, 0.08)});
  const long = (t: number, l: boolean, g: (W: number) => Line['g']): House => W => F(S49, 16.0, [], g(W), {k: B, heads: FLAT, gutter: 'coping', slope: flat(16.0), foot: 4.1, deep: 13.5, more: all(...S49.map(f => strip(t - 1.6, t + 1.6, f.sill, f.head, 4)), strip(t - 1.6, t + 1.6, 13.85, 14.35, 4), (p, w) => { const a = l ? 0 : -0.35, z = l ? w + 0.35 : w; for (const y of [7.0, 10.2]) { p.box(a, z, y - 0.25, y, 0, 0.95, STONE); for (const x of [0.35, 0.65, 0.95]) p.box(a, z, y + x, y + x + 0.05, 0.88, 0.93, 'green'); } p.box(a, z, 13.1, 13.7, 0, 1.0, STONE); })});
  run(b, dug([
    ...row([-10.96, -1.15], [-3.72, 6.03], [
      [4.4, H(S33, 12.2, g35, {ts: [1.3, 3.35], w: 1.15, bal: [1], mid: 1, wide: 2.2, foot: 4.6, gutter: 'coping', top: tall(2.1), at: 2.25, up: 1.5, deep: 14, more: all(cornice(12.2, 1.2), board(4.55, 'green'))})],
      [5.8, H(S33, 12.2, g35, {...banded([1.4, 3.1, 4.85], S33, {bal: [1], wide: 2.1, top: tall(2.1), dd: true, up: 1.5, more: all(cornice(12.2, 1.2), board(4.55, 'green'))}), foot: 4.6, gutter: 'coping', deep: 14})],
    ]),
    [[[-3.72, 6.03], [-0.15, 9.91]], W => F(S37, 11.1, [0.95, 2.6, 4.25].map(t => ({t, w: 1.12})), g35(W), {band: true, gutter: 'coping', deep: 14, foot: 3.95, up: 1.7, more: all(cornice(11.1, 0.95, 1.7), keys([0.95, 2.6, 4.25], S37)), r: [[top([[2.05, 0.3], [2.05, 2.15], [1.4, 2.15], [1.4, 2.95], [0.85, 2.95], [0.6, 3.4], [0.6, 4.1], [0.05, 4.1]], [0.3, 1.4], {w: 0.75, coping: 'brick', hoist: false}), 2.65]]})],
    [[[-0.15, 9.91], [3.55, 13.86]], plain(S39, 11.6, [1.15, 2.85, 4.55], sg('L', WOOD, WOOD), {k: R, more: all(cornice(11.6, 0.95, 1.6), keys([1.15, 2.85, 4.55], S39), awnings([2.7], 5.0, 3.6, 'red', 0.65, 0.95))})],
    [[[3.55, 13.86], [7.06, 17.62]], gabled([1.0, 2.65, 4.3], [[2.5, 0.15], [2.45, 0.8], [2.1, 1.05], [1.15, 3.1], [1.15, 3.55], [0.85, 3.6], [0.6, 3.95], [0.05, 4.05]], WOOD, 'R', true)],
    [[[7.06, 17.62], [10.68, 21.52]], gabled([1.2, 2.8, 4.45], [[2.45, 0.15], [2.45, 0.8], [2.05, 1.05], [1.0, 3.2], [1.1, 3.6], [0.7, 3.7], [0.05, 4.2]], DARK, 'R')],
    [[[10.68, 21.52], [14.35, 25.42]], plain(S45, 11.9, [1.0, 2.7, 4.45], sg('R', DARK, WOOD), {k: R})],
    [[[14.35, 25.42], [18.02, 29.32]], W => F(S47, 11.95, [1.1, 2.75, 4.45].map(t => ({t, w: 1.12})), sh(W, 'L', DARK), {band: true, gutter: 'coping', foot: 4.4, deep: 13.5, up: 1.3, more: all(cornice(11.95, 0.95, 1.7), keys([1.1, 2.75, 4.45], S47), p => { p.box(0.7, 4.8, 13.75, 13.95, 0, 0.1, TRIM); p.box(1.6, 3.9, 14.85, 15.02, 0, 0.1, TRIM); }), r: [[edged([[2.6, 0.2], [2.6, 1.3], [1.85, 1.35], [1.7, 1.9], [1.7, 2.0], [0.8, 2.95], [0.8, 4.2], [0.05, 4.65]], [0.15, 1.45], 0.28, {w: 0.8}, rounded([2.75], 0.8, 13.4)), 2.75]]})],
    ...row([18.02, 29.32], [27.69, 39.42], [
      [2.9, tower(1.6, {paint: [[0.03, 2.87]], col: GREY, shops: [S(0.25, 2.8, GREY)]})],
      [4.05, long(2.15, true, W => ({paint: [[0.03, W - 0.03]], col: GREY, shops: [S(0.35, W - 0.35, GREY)]}))],
      [4.15, long(2.1, false, W => ({paint: [[0.03, W - 0.03]], col: PAINT, doors: [{t0: 1.4, t1: 3.9, leaf: DARK}]}))],
      [2.85, tower(1.4, {paint: [[0.03, 2.82]], col: PAINT, doors: doors(0.8, 1, GREY, 0.95)})],
    ]),
  ]));
};

/* 1912: twin lights at the top, a white balcony on heavy brackets, a brick gable in the middle. */
const S53 = fl([[5.15, 7.25], [8.65, 10.85], [12.15, 13.75]]);
const h53 = (k: Look, bal: number[], g: Parameters<typeof H>[2], gable: Roof): House => W => { const m = W / 2 + 0.15, ts = [1.3, m, W - 1.0], rest = [0, 1, 2].filter(i => !bal.includes(i));
  return F(S53, 14.9, [...only([ts[0], ts[2]], 1.12, [0, 1]), ...[ts[0], ts[2]].map((t): Bay => ({t, w: 0.45, pair: 0.36, floors: [2], raise: -0.35, low: -0.1})), ...only([m], 1.0, rest), {t: m, w: 1.05, door: Math.min(...bal), wide: 2.0, floors: bal}], g(W), {k: {...k, iron: TRIM}, heads: FLAT, foot: 4.7, gutter: 'coping', slope: flat(14.9), deep: 14.5, r: [[gable, m]], more: all(board(4.65, DARK), course([12.0], TRIM, 0.14, 0.05, [0, 1.95]), course([12.0], TRIM, 0.14, 0.05, [W - 1.65, W]))}); };
/* 1916: a bay on a white stone foot, narrow or shared by two houses. */
const S55 = fl([[6.3, 8.5], [9.5, 11.65]]);
const h55 = (b: Parameters<Build>[2], side: 'L' | 'R', g: Parameters<typeof H>[2]): House => W => { const f = (t: number) => side === 'L' ? t : W - t, m = f(1.95);
  return F(S55, 13.0, [{t: f(4.6), w: 1.15}, ...only([m - 0.75, m + 0.75], 1.15, [1])], g(W), {k: B, heads: FLAT, foot: 4.7, gutter: 'coping', slope: flat(13.0), deep: 14, more: all(footStone(m - 1.5, m + 1.5), p => balcony(p, B, {t: m, w: 2.9, top: 9.3, corbel: 'bracket', gap: 0.2}), p => { p.box(m - 1.6, m + 1.6, 12.3, 13.7, -0.3, 0.12, 'brick'); p.box(m - 1.65, m + 1.65, 13.7, 13.82, -0.35, 0.18, STONE); }, board(4.65, GREY), bay(b, B, [[m - 1.5, 0], [m - 1.4, 0.3], [m, 0.6], [m + 1.4, 0.3], [m + 1.5, 0]], [[6.3, 8.5]], 5.4, 9.05, {side: 0.12}))}); };
function footStone(a: number, z: number): Piece { return p => { p.box(a, z, 5.15, 5.4, 0, 0.35, TRIM); p.box((a + z) / 2 - 0.25, (a + z) / 2 + 0.25, 4.7, 5.15, 0, 0.3, TRIM); }; }
const mid53: Build = (_w, _d, b) => {
  const S57 = fl([[4.6, 6.45], [7.7, 9.55], [11.1, 12.45]]), k57: Look = {...CREAM}, chain: P2[] = [[22.8, 38.21], [26.17, 41.59], [28.51, 42.79], [31.08, 43.05], [32.91, 42.64], [34.57, 41.76], [38.49, 38.51]];
  const turn = (i: number) => { if (i <= 0 || i >= chain.length - 1) return 0; const v = (p: P2, q: P2) => Math.atan2(q[1] - p[1], q[0] - p[0]); return Math.abs(Math.tan((v(chain[i], chain[i + 1]) - v(chain[i - 1], chain[i])) / 2)) * 0.9; };
  const g57: ((W: number) => Line['g'])[] = [W => ({doors: doors(0.5, 1, WOOD, 1.0), paint: [[1.7, W]], col: WOOD, shops: [S(1.9, W - 0.15, WOOD)]}), W => ({paint: [[0, W]], col: WOOD, shops: [S(0.2, W - 0.2, WOOD)]}), W => ({paint: [[0, W]], col: WOOD, shops: [S(0.2, W - 0.2, WOOD)]}), W => ({paint: [[0, W]], col: WOOD, shops: [S(0.15, W - 0.15, WOOD)]}), W => ({paint: [[0, W]], col: WOOD, shops: [S(0.15, W - 0.15, WOOD)]}), () => ({paint: [[0.05, 4.7]], col: WOOD, shops: [S(0.3, 4.6, WOOD)]})];
  const T57 = [[1.05, 3.7], [1.3], [1.3], [0.94], [0.94], [2.1, 4.0]];
  const shared: Piece = all(footStone(2.4, 8.1), bay(b, B, [[2.3, 0], [3.45, 0.7], [5.24, 0.7], [6.99, 0.7], [8.2, 0]], [[6.35, 8.85], [10.05, 12.45]], 5.4, 13.75, {side: 0.32}));
  run(b, dug([
    [[[-8.98, 5.36], [-4.85, 9.63]], h53(B, [1], sg('L', DARK, WOOD), top([[1.05, 0.55], [0.05, 1.15]], [-0.45, -0.4], {w: 0.1, hoist: true}))],
    [[[-4.85, 9.63], [-0.71, 13.90]], h53(B, [0, 1, 2], sg('N', DARK), top([[2.9, 0.35], [0.05, 1.85]], [-0.45, -0.4], {w: 0.1, hoist: true}))],
    [[[-0.71, 13.90], [3.46, 18.21]], h53(R, [1], sg('L', DARK, PAINT), top([[1.05, 0.55], [0.05, 1.15]], [-0.45, -0.4], {w: 0.1, hoist: true}))],
    [[[3.46, 18.21], [7.1, 21.97]], h55(b, 'L', sg('R', GREY))],
    [[[7.1, 21.97], [10.74, 25.74]], W => F(S55, 13.0, [{t: 0.85, w: 1.15}], sh(W, 'L', PAINT, WOOD), {k: B, heads: FLAT, foot: 4.7, gutter: 'coping', slope: flat(13.0), deep: 14, more: all(board(4.65, PAINT), shared)})],
    [[[10.74, 25.74], [14.38, 29.51]], W => F(S55, 13.0, [{t: 4.65, w: 1.15}], sh(W, 'R', PAINT, WOOD), {k: B, heads: FLAT, foot: 4.7, gutter: 'coping', slope: flat(13.0), deep: 14, more: board(4.65, PAINT)})],
    [[[14.38, 29.51], [18.03, 33.27]], h55(b, 'R', sg('L', WOOD, WOOD))],
    // 1939: a square white-framed bay, then a rounded corner under a broad roof edge
    [[[18.03, 33.27], [22.8, 38.21]], W => F(S57, 14.2, [{t: 6.0, w: 1.35}], {paint: [[0.05, 5.6]], col: DARK, shops: [S(0.4, 5.5, DARK)], doors: doors(5.85, 1, WOOD, 0.8)}, {k: k57, heads: FLAT, foot: 4.0, gutter: 'coping', slope: flat(14.2), deep: 11, more: all(brim(14.2, 0.9), p => p.box(1.1, 4.15, 4.35, 13.5, 0, 0.42, CREAM.wall), box57)})],
    ...chain.slice(1).map((z, i): [[P2, P2], House] => [[chain[i], z], W => F(S57, 14.2, T57[i].map(t => ({t, w: i === 3 || i === 4 ? 1.2 : 1.35})), g57[i](W), {...BARE, k: k57, heads: FLAT, foot: 4.0, gutter: 'coping', slope: flat(14.2), more: brim(14.2, 0.9, turn(i), turn(i + 1))})]),
    // the low rooms in its inner corner, behind both fronts
    [[[35.0, 23.3], [32.3, 20.1]], F(fl([[1.6, 3.2]]), 4.0, [], {}, {k: k57, heads: FLAT, gutter: 'coping', slope: flat(4.0), deep: 8.2, foot: 1.2})],
    // the same house has a second front on the Hogeweg
    [[[38.49, 38.51], [43.72, 34.0]], W => F(S57, 14.2, [{t: 5.5, w: 1.6}], {paint: [[0.05, W - 0.05]], col: WOOD, windows: [win(1.15, 1.4, 0.7, 3.2), win(2.9, 1.4, 0.7, 3.2), win(4.5, 1.0, 0.7, 3.2)], doors: doors(5.55, 1, WOOD, 0.95)}, {k: k57, heads: FLAT, foot: 4.0, gutter: 'coping', slope: flat(14.2), deep: 13, more: all(brim(14.2, 0.9), p => p.box(1.1, 4.15, 4.35, 13.5, 0, 0.42, CREAM.wall), box57)})],
  ]));
  cornerBody(b, chain, 4.5, flat(14.2), k57); footing(b, chain, 4.5);
};
/** The broad windows in the square bay of no. 57. */
function box57(p: Parameters<Piece>[0]) { for (const [y0, y1] of [[4.7, 6.8], [8.05, 10.05], [11.65, 13.1]]) { p.slab(rect(1.18, 4.07, y0, y1), 0.42, 0.52, TRIM, [rect(1.3, 1.95, y0 + 0.12, y1 - 0.12), rect(2.05, 3.2, y0 + 0.12, y1 - 0.12), rect(3.3, 3.95, y0 + 0.12, y1 - 0.12)]); p.face(rect(1.25, 4.0, y0 + 0.08, y1 - 0.08), [], 0.44, 'glass'); } }

export const MIDDENWEG: Record<string, Build> = {'mid-14-30': mid14, 'mid-32-42': mid32, 'mid-44-54': mid44, 'mid-3-17': mid3, 'mid-19-31': mid19, 'mid-33-51': mid33, 'mid-53-57': mid53};
void none;
