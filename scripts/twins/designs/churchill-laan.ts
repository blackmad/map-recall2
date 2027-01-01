/**
 * The Churchill-laan: long rows of 1923 to 1935, drawn from straight photos of September 2024 and July 2025 (Gemeente Amsterdam, CC BY 4.0).
 * The photos run on past the front, because the register gives these houses without their bays: `left` is then the far edge of the bay.
 */
import {archPoints, FRAME, IRON, PLINTH, rect, SILL, WALL, type Col, type Design, type House, type Pt} from '../house.ts';
import {doors, dormer, foot, stack} from './rows-1920-1939.ts';

/** A house whose porch runs on into the one next door, and the same house at the end of its row (`end`), where the porch stops at the party wall. */
const ends = (g: (half: boolean) => (h: House) => void): Design['grounds'] => ({home: g(true), end: g(false)});
const TILE = {slate: 'roofTile'} as const, DARK: Col = 'greyBrick', F = 0.085;
type Mir = (a: number, z: number) => Pt;
/** A gutter board with its sloping white underside, from `a` to `z`. */
const eaves = (h: House, a: number, z: number, y0: number, y1: number, out: number, c: Col = FRAME) => h.p.run([[0, y0], [out, y1 - 0.24], [out, y1], [0, y1]], a, z, c);
const beam = (h: House, t: number, y: number, out = 0.8) => h.p.box(t - 0.05, t + 0.05, y, y + 0.16, -0.3, out, IRON);
/** Sashes side by side in one white frame, with a broad white post between every two. */
const group = (h: House, at: Pt[], floors: [number, number, number][], small = 0) => { const a = at[0][0], z = at[at.length - 1][1]; for (const [y0, y1, bar] of floors) {
  h.casement(a, z, y0, y1, {posts: at.slice(1).map(([q], i) => (q + at[i][1]) / 2), bar, f: F, small, sill: FRAME});
  for (let i = 1; i < at.length; i++) h.box(at[i - 1][1], at[i][0], y0, y1, 0.02, FRAME, -0.15); } };
/** A light with one upright in the middle, or `n` lights. */
const lights = (h: House, a: number, z: number, floors: Pt[], n = 2, f = 0.1) => stack(h, a, z, floors, () => ({posts: Array.from({length: n - 1}, (_, i) => a + (z - a) * (i + 1) / n), f, sill: FRAME}));

/* ---- 1928, the south side: red-brown brick, towers with a canted window between the houses, one long brick balcony over the ground storey ---- */
const RED = {brick: '#63493f', greyBrick: '#503a33', blue: '#58534f', red: '#6a4b40', gold: '#a08a62', slate: '#5d6350', concrete: '#7d858c', bronze: '#5d2c23', frame: '#e6e5df', stone: '#8b857a', dark: '#26282a'};
const UP: [number, number, number][] = [[9.95, 11.75, 11.12], [7.05, 8.85, 8.2], [4.2, 5.85, 5.3]];
/** The tower at the left end; `m` turns it to the other end. */
const towerEnd = (h: House, m: Mir, flip: boolean, edge = 0) => { const p = h.p, turn = (q: Pt[]): Pt[] => flip ? q.map(([t, o]): Pt => [m(t, t)[0], o]).reverse() : q, D = 0.72;
  const up = turn([[1.1 - edge, D], [4.05, D], [4.75, 0]]), low = turn([[1.8, 0], [2.1, D], [4.05, D], [4.75, 0]]), wall = {wall: WALL, between: WALL, apron: WALL, boards: FRAME, posts: 1};
  const L = 1.1 - edge, box = (a: number, z: number, y0: number, y1: number, b: number, f: number, c: Col) => p.box(...m(a === 1.1 ? L : a, z), y0, y1, b, f, c);
  // brick all round, the windows set on it: the tower runs on past them to the neighbour's half
  for (const [ring, y0, y1] of [[up, 6.15, 14.1], [low, 4.1, 6.15]] as [Pt[], number, number][]) h.bay(ring, [], {foot: y0, top: y1, ...wall});
  for (const [y0, y1, bar] of [[10.5, 12.4, 11.8], [7.4, 9.3, 8.65], [4.25, 6.15, 5.6]]) {
    const [a, z] = m(2.12, 4.07); p.face(rect(a, z, y0, y1), [], D + 0.012, 'glass');
    for (const [q, r] of [[a, a + 0.11], [z - 0.11, z]]) p.box(q, r, y0, y1, D - 0.02, D + 0.06, FRAME); for (const y of [y0, bar, y1 - 0.1]) p.box(a, z, y, y + 0.1, D - 0.02, D + 0.06, FRAME);
    const s: Pt[] = turn([[4.05, D], [4.75, 0]]), n = [(s[1][1] - s[0][1]), -(s[1][0] - s[0][0])].map(v => -v / Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1])), at = (u: number, o: number, y: number): [number, number, number] => [s[0][0] + (s[1][0] - s[0][0]) * u + n[0] * o, y, s[0][1] + (s[1][1] - s[0][1]) * u + n[1] * o];
    const side = (u0: number, u1: number, v0: number, v1: number, o: number, c: Col) => p.quad(at(u0, o, v0), at(u1, o, v0), at(u1, o, v1), at(u0, o, v1), c);
    side(0.04, 0.9, y0, y1, 0.02, FRAME); side(0.14, 0.8, y0 + 0.1, bar, 0.035, 'glass'); side(0.14, 0.8, bar + 0.1, y1 - 0.1, 0.035, 'glass'); }
  // the white attic with its ribbon of lights, and the chimney the two halves share
  h.bay(turn([[1.1 - edge, D - 0.12], [4.0, D - 0.12], [4.68, -0.1]]), [{sill: 14.25, head: 14.95}], {foot: 14.1, top: 15.2, boards: FRAME, wall: FRAME, posts: 2}); box(1.1, 4.75, 15.2, 15.32, -3.4, D + 0.02, FRAME);
  box(1.1, 4.6, 12.6, 15.2, -3.4, 0, FRAME); box(1.1, 2.3, 15.3, 16.05, -2.0, -1.0, WALL); box(1.1, 2.35, 16.05, 16.13, -2.05, -0.95, DARK);
  for (const y of [9.05, 12.1]) for (const t of [1.25, 1.62]) box(t, t + 0.16, y, y + 0.28, D, D + 0.02, SILL);
  box(1.1, 1.95, 2.9, 6.1, 0, 0.02, 'blue'); for (const [t, u] of [[1.1, 1.35], [1.45, 1.93]]) box(t, u, 5.4, 6.14, 0, 0.42, SILL); for (const s of [1.1]) box(s, 4.05, 14.02, 14.12, 0, D + 0.03, DARK);
};
const half = (h: House, m: Mir, o: {trio?: boolean; attic?: number}) => {
  if (o.trio !== false) { const at = [m(6.2, 7.28), m(7.45, 8.43), m(8.6, 9.65)].sort((a, b) => a[0] - b[0]); group(h, at, UP, 3); }
  else for (const t of [7.15, 9.35]) { const [a, z] = m(t - 0.75, t + 0.75); stack(h, a, z, [[9.98, 11.72], [7.08, 8.82], [4.2, 5.85]], (_y, q) => ({bar: q - 0.62, f: F, small: 3, sill: FRAME})); }
  for (const y of [11.42, 11.7]) h.box(...m(4.9, 6.1), y, y + 0.1, 0.025, 'gold');
  const [a] = m(5.4, 5.5); h.box(a, a + 0.1, 3.0, 12.3, 0.1, SILL);
};
const balcony = (h: House, a: number, z: number) => { h.p.box(a, z, 2.98, 4.12, 0, 0.74, 'red'); h.p.box(a, z, 2.9, 3.0, 0, 0.78, IRON); h.p.box(a, z, 4.12, 4.18, 0, 0.76, SILL); h.p.box(a, z, 4.3, 4.34, 0.66, 0.7, IRON); };
const bayLight = (h: House, m: Mir) => { const [a, z] = m(2.35, 4.85); h.casement(a, z, 1.1, 2.82, {posts: [a + 0.42, z - 0.42], bar: 2.28, small: 4, f: F, sill: FRAME}); };
const redZones = (h: House) => { h.zones = [[1.0, PLINTH], [2.95, 'blue']]; };
const double: Design = { id: 'churchill-two-towers', from: '0363100012085610', W: 19.17, left: 1.1, base: 0.4, e: 12.85, deep: 10.5, roof: [1.6, 2.0], slots: TILE, tints: RED,
  draw: h => { const M = 21.37, keep: Mir = (a, z) => [a, z], flip: Mir = (a, z) => [M - z, M - a]; for (const [m, f] of [[keep, false], [flip, true]] as [Mir, boolean][]) { towerEnd(h, m, f); half(h, m, {}); }
    eaves(h, 4.45, M - 4.45, 12.0, 12.82, 0.95); balcony(h, 2.1, M - 2.1); for (const y of [11.42, 11.7]) h.box(9.8, M - 9.8, y, y + 0.1, 0.025, 'gold');
    dormer(h, 9.6, 11.77, 13.3, 14.35, 5, 0.45); h.p.box(9.1, 12.27, 14.5, 14.66, -2.6, 0.2, FRAME);
    // the brick lattice before the stairs
    h.p.face(rect(10.1, 11.27, 4.35, 5.85), [], 0.012, IRON); for (let i = 0; i < 5; i++) h.box(10.12 + i * 0.26, 10.22 + i * 0.26, 4.35, 5.85, 0.06, 'red'); for (let i = 0; i < 5; i++) h.box(10.1, 11.27, 4.4 + i * 0.33, 4.46 + i * 0.33, 0.045, 'red'); },
  grounds: {home: h => { const M = 21.37; redZones(h); for (const m of [(a: number, z: number): Pt => [a, z], (a: number, z: number): Pt => [M - z, M - a]]) { bayLight(h, m); const [a, z] = m(6.1, 8.15); h.casement(a, z, 1.1, 2.82, {bar: 2.28, small: 7, f: F, sill: FRAME}); doors(h, [m(8.6, 9.5)], 0.45, 2.85, 0.35); const [q, r] = m(9.58, 9.85); h.casement(q, r, 1.3, 2.82, {f: 0.06, sill: FRAME}); }
    h.porch(9.98, 11.39, 0.45, 2.88, 2.1, {col: 'blue', leaf: IRON, step: 'concrete'}); }},
};
/** Half such a house; on the ground a window and two doors, or one door beside the stairs. Single sashes instead of the threes at the ends of the row. */
const single = (id: string, from: string, trio: boolean): Design => ({ id, from, W: 9.45, left: 0.95, base: 0.4, e: 12.85, deep: 10.5, roof: [1.6, 2.0], slots: TILE, tints: RED,
  draw: h => { const m: Mir = (a, z) => [a, z]; towerEnd(h, m, false, 0.15); half(h, m, {trio}); eaves(h, 4.45, h.r, 12.0, 12.82, 0.95); balcony(h, 2.1, h.r); if (trio) { dormer(h, 9.0, 10.3, 13.3, 14.35, 3, 0.45); h.p.box(8.5, 10.4, 14.5, 14.66, -2.6, 0.2, FRAME); } else h.course(9.86, 0.1, 0.08, FRAME); },
  grounds: {home: h => { redZones(h); bayLight(h, (a, z) => [a, z]); h.casement(6.3, 7.4, 1.1, 2.82, {bar: 2.45, f: F, sill: FRAME}); doors(h, [[7.6, 8.4], [8.6, 9.4]], 0.45, 2.85, 0.3); h.casement(9.65, 10.25, 1.1, 2.82, {bar: 2.45, f: F, sill: FRAME}); },
    stairs: h => { redZones(h); bayLight(h, (a, z) => [a, z]); h.casement(6.1, 8.15, 1.1, 2.82, {bar: 2.28, small: 7, f: F, sill: FRAME}); doors(h, [[8.4, 9.3]], 0.45, 2.85, 0.35); h.porch(9.42, h.r, 0.45, 2.88, 2.1, {col: 'blue', leaf: IRON, step: 'concrete'}); }},
});

/* ---- 1935: grey-brown brick under a deep white eave, a canted bay from the pavement up, half a round porch with tall white posts over it ---- */
const GREY = {brick: '#62594e', greyBrick: '#4e453d', slate: '#5f6263', concrete: '#565049', bronze: '#4b2c20', frame: '#e8e7e1', stone: '#d9d6cc', dark: '#201f1e'};
const deepEave: Design = { id: 'churchill-deep-eave', from: '0363100012073411', W: 9.6, left: 4.5, base: 0.4, e: 17.15, deep: 11, roof: [0.5, 1.2], slots: TILE, tints: GREY,
  draw: h => { const p = h.p, l = h.l, r = h.r, ts = Array.from({length: Math.floor((r - 5.2) / 0.95) + 1}, (_, i) => +(5.2 + i * 0.95).toFixed(2)); eaves(h, l, r, 15.5, 17.15, 1.45);
    h.casement(l + 0.02, r - 0.02, 14.3, 15.48, {posts: ts.slice(1, -1), f: 0.1, sill: FRAME}); for (const t of ts) p.box(t - 0.15, t + 0.15, 14.25, 15.55, -0.1, 0.16, DARK); h.course(14.15, 0.1, 0.08, DARK);
    const bar = (k: number) => (y0: number, y1: number) => ({bar: y0 + (y1 - y0) * k, f: 0.1, sill: FRAME});
    for (const [a, z] of [[5.0, 6.15], [6.62, 7.78], [8.28, 9.45]]) stack(h, a, z, [[10.98, 12.95], [7.75, 9.7]], bar(0.6)); for (const [a, z] of [[6.62, 7.78], [8.28, 9.45]]) stack(h, a, z, [[4.48, 6.45]], bar(0.6));
    h.bay([[10.65, 0], [11.55, 0.72], [13.0, 0.72], [13.85, 0]], [[1.2, 3.15], [4.5, 6.75], [8.1, 10.2], [11.45, 13.7]].map(([sill, head]) => ({sill, head, bar: sill + (head - sill) * 0.62})), {foot: 0.3, top: 13.75, wall: WALL, between: WALL, apron: WALL, boards: FRAME, posts: 1});
    p.slab([[10.45, 13.75], [14.05, 13.75], [13.6, 14.2], [10.95, 14.2]], -0.05, 0.95, FRAME); h.box(14.0, 14.08, 0.5, 14.1, 0.1, IRON);
    // this house's half of the tall posts and their slits, on a white shelf over the porch
    p.face(rect(l, 4.92, 4.1, 6.5), [], 0.012, IRON); for (const [a, z] of [[4.57, 4.69]]) p.box(a, z, 4.1, 6.5, 0, 0.14, FRAME); p.box(l, 5.78, 3.9, 4.12, 0, 0.34, FRAME); p.box(5.55, 5.78, 3.78, 3.9, 0, 0.34, FRAME); },
  grounds: ends(half => h => { const p = h.p, arch = archPoints(4.5, 1.9, 2.1, 3.05).filter(q => q[0] >= 4.5).sort((a, b) => b[1] - a[1]); for (const [a, z] of [[6.62, 7.75], [8.28, 9.42]]) h.casement(a, z, 1.15, 3.0, {bar: 2.28, f: 0.1, sill: FRAME});
    const ring: Pt[] = [[4.5, 0.4], [5.45, 0.4], ...[...arch].reverse().filter(q => q[0] < 5.449), [4.5, 3.05]].filter((q, i, s) => !i || Math.hypot(q[0] - s[i - 1][0], q[1] - s[i - 1][1]) > 0.01) as Pt[]; h.recess(ring, 1.3, IRON, half); for (let i = 0; i < 6; i++) p.box(4.5, 5.45, 0.4, 0.55 + i * 0.17, -1.28, -0.1 - i * 0.2, 'concrete');
    const out = archPoints(4.5, 2.4, 2.1, 3.3).filter(q => q[0] >= 4.5).sort((a, b) => a[1] - b[1]); p.face([...[...arch].reverse(), ...[...out].reverse()], [], 0.02, DARK); p.box(5.5, 5.95, 0.3, 1.7, 0, 0.34, WALL); p.box(5.45, 6.0, 1.7, 2.1, 0, 0.3, SILL); foot(h, 0.75, [[4.5, 5.95], [10.65, 13.85]], DARK); }),
};
/** The row's last house: a strip of plain wall beyond the bay. */
const deepEnd: Design = {...deepEave, id: 'churchill-deep-eave-end', from: '0363100012146349', W: 11.12};

/* ---- 1931: yellow-grey brick, a square bay under a wider white box of lights, doors in a plastered foot, an open stair between two houses ---- */
const YELLOW = {brick: '#8f8473', greyBrick: '#75684f', slate: '#55585a', concrete: '#a29c88', bronze: '#7c4524', frame: '#e9e8e2', dark: '#2a2826'};
const yellow = (id: string, from: string, W: number, wins: number[], low: number[], end = false): Design => ({ id, from, W, left: 0.5, base: 0.5, e: 13.75, deep: 11, roof: [0.5, 1.2], slots: TILE, tints: YELLOW,
  draw: h => { const p = h.p, a = 1.38, z = 3.95, D = 0.5, sq: Pt[] = [[a, 0], [a + 0.001, D], [z - 0.001, D], [z, 0]], w = 0.9;
    for (const t of wins) { stack(h, t, t + w, [[10.35, 12.2], [7.25, 9.1], [4.25, 6.1]], y0 => ({bar: y0 + 1.15, f: 0.1, sill: FRAME})); }
    h.bay(sq, [...(end ? [{sill: 4.35, head: 6.25, bar: 5.55}] : [{sill: 5.6, head: 6.25}]), {sill: 7.45, head: 9.45, bar: 8.75}, {sill: 10.65, head: 12.65, bar: 11.95}], {foot: 3.15, top: 14.15, wall: WALL, between: WALL, apron: WALL, boards: FRAME, posts: 4}); p.box(a - 0.06, z + 0.06, 14.1, 14.22, -0.4, D + 0.06, DARK);
    if (!end) { h.bay([[a - 0.2, 0], [a - 0.199, D + 0.28], [z + 0.109, D + 0.28], [z + 0.11, 0]], [{sill: 4.3, head: 5.55}], {foot: 4.2, top: 5.68, boards: FRAME, wall: FRAME, posts: 4}); h.porch(h.l, 1.34, 0.5, 6.0, 3.0, {col: DARK, leaf: IRON, half: true}); }
    else { p.box(1.6, 3.3, 13.5, 21, -2.2, -0.8, WALL); h.door(0.55, 1.2, 0.6, 3.0, {light: 0.35}); }
    h.course(13.66, 0.1, 0.1, DARK); const q = wins[0] - 0.2; p.box(q, h.r, 13.8, 14.45, -1.6, -0.5, FRAME); for (let t = q + 0.15; t + 0.75 < h.r; t += 0.95) p.face(rect(t, t + 0.75, 13.95, 14.35), [], -0.488, 'glass'); beam(h, h.r - 1.0, 13.9, 1.0); for (const y of [12.1, 9.0, 6.05]) for (let i = 0; i < 4; i++) h.box(4.2 + i * 0.13, 4.25 + i * 0.13, y, y + 0.16, 0.012, DARK); },
  grounds: {home: h => { h.zones = [[2.62, PLINTH]]; if (!end) { h.casement(2.3, 2.68, 2.55, 3.02, {f: 0.07, sill: FRAME}); h.casement(3.05, 4.3, 1.5, 3.02, {posts: [3.68], bar: 2.5, f: F, sill: FRAME}); } else h.casement(1.6, 3.15, 1.1, 2.85, {posts: [2.1, 2.65], f: F, sill: FRAME});
    h.p.box(4.72, 4.86, 0.55, 2.78, 0, 0.05, FRAME); h.p.box(5.6, 5.74, 0.55, 2.78, 0, 0.05, FRAME); h.p.box(4.72, 5.74, 2.66, 2.8, 0, 0.06, FRAME); h.door(4.86, 5.6, 0.6, 2.66, {panes: true}); for (const t of low) h.casement(t, t + 0.9, 1.12, 3.02, {bar: 2.32, f: 0.1, sill: FRAME}); h.box(h.l, h.r, 0.3, 0.62, 0.03, DARK); }},
});

/* ---- 1925: brown brick with a canted bay, a white band over the doors, under red tiles or a high brick parapet ---- */
const BROWN = {brick: '#63554b', greyBrick: '#4b403a', red: '#7c463d', blue: '#46423f', slate: '#a06048', concrete: '#6c564b', bronze: '#573222', frame: '#e9e8e3', dark: '#2b2a29', pink: '#7f8a92'};
const attic2 = (h: House, a: number, z: number, y0 = 13.95, y1 = 14.75) => { const w = (z - a - 0.35) / 2; h.casement(a, z, y0, y1, {posts: [a + w + 0.175], f: 0.12, sill: FRAME}); h.box(a + w, z - w, y0, y1, 0.02, FRAME, -0.15); };
const whiteBand = (h: House, gaps: Pt[] = []) => { let a = h.l; for (const [l, r] of [...gaps, [h.r, h.r] as Pt]) { if (l - a > 0.05) h.box(a, l, 2.92, 3.05, 0.1, FRAME); a = r; } };
/** The doors side by side in a dark recess, and the white box with its slit beside them. */
const entry = (h: House, a: number, n: number, box: number, s: 1 | -1) => { const w = 0.74; doors(h, Array.from({length: n}, (_, i): Pt => [a + i * 0.82, a + i * 0.82 + w]), 0.5, 2.86, 0.28); h.p.box(box - 0.24, box + 0.24, 2.1, 2.88, 0, 0.3, FRAME); const t = box + s * 0.36; h.p.face(rect(t - 0.11, t + 0.11, 2.05, 2.88), [], 0.03, FRAME); h.p.face(rect(t - 0.05, t + 0.05, 2.12, 2.8), [], 0.04, 'glass'); };
type Top = 'tiles' | 'brick' | 'loggia';
const bayed = (id: string, from: string, top: Top): Design => ({ id, from, W: 7.3, left: 0.82, base: 0.45, e: top === 'tiles' ? 13.15 : 16.4, deep: 11, roof: top === 'tiles' ? [2.1, 2.6] : [0.03, 0.3], slots: TILE, tints: BROWN,
  draw: h => { const p = h.p, all: Pt[] = [[10.38, 11.88], [7.32, 8.85], [4.3, 5.8]]; lights(h, 6.35, 7.98, top === 'loggia' ? all.slice(1) : all);
    h.bay([[1.6, 0], [2.2, 0.52], [3.85, 0.52], [4.45, 0]], [{sill: 4.28, head: 5.85}, {sill: 7.35, head: 8.95}], {foot: 3.45, top: 9.05, wall: WALL, between: WALL, apron: WALL, boards: FRAME, posts: 3}); p.slab([[1.55, 3.3], [4.5, 3.3], [4.5, 3.45], [1.55, 3.45]], 0, 0.6, FRAME);
    lights(h, 1.75, 4.4, [[10.5, 11.88]], 4); p.box(1.6, 4.5, 10.22, 10.4, 0, 0.32, FRAME); p.box(1.6, 4.5, 10.1, 10.24, 0, 0.28, DARK);
    for (const y of [9.0, 5.98]) for (let i = 0; i < 4; i++) h.box(5.35 + i * 0.1, 5.4 + i * 0.1, y, y + 0.17, 0.012, DARK);
    if (top === 'tiles') { eaves(h, h.l, h.r, 12.05, 13.15, 0.95); dormer(h, 6.05, h.r, 13.95, 14.85, 2, 0.75); p.box(h.l, h.r, 13.1, 13.95, -0.75, 0.12, 'slate'); beam(h, 7.1, 15.0, 0.6); h.box(0.84, 0.93, 3.1, 12.2, 0.1, SILL); return; }
    for (const y of [11.75, 8.72, 5.7]) if (top === 'brick') h.box(5.72, 6.05, y - 0.12, y + 0.18, 0.28, 'pink');
    attic2(h, 2.1, 4.05); h.casement(7.22, 8.1, 13.95, 14.75, {f: 0.12, sill: FRAME}); h.course(15.9, 0.07, 0.03, DARK); h.course(16.32, 0.1, 0.08, DARK); beam(h, 3.0, 15.2);
    if (top === 'loggia') { h.recess(rect(5.75, 8.1, 10.25, 11.9), 1.0, WALL); p.box(5.9, 8.1, 10.3, 11.6, -1.0, -0.94, FRAME); for (let i = 0; i < 3; i++) p.face(rect(6.0 + i * 0.7, 6.6 + i * 0.7, 10.4, 11.5), [], -0.93, 'glass'); h.box(5.5, h.r, 11.9, 12.12, 0.14, FRAME); h.box(5.75, h.r, 10.5, 10.54, 0.02, IRON, -0.02); } },
  grounds: {home: h => { whiteBand(h); lights(h, 1.75, 4.2, [[1.12, 2.8]], 4); entry(h, 6.5, 2, 6.1, -1); h.box(h.l, 5.85, 0.3, 1.0, 0.03, 'blue'); }, red: h => { h.zones = [[2.92, 'red']]; whiteBand(h); lights(h, 1.75, 4.2, [[1.12, 2.8]], 4); entry(h, 6.5, 2, 6.1, -1); h.box(h.l, 5.85, 0.3, 1.0, 0.03, 'blue'); }},
});
/** The houses at the ends of the tiled row: half of it steps back under a brick parapet. */
const tiledEnd: Design = { id: 'churchill-tiled-end', from: '0363100012088738', W: 7.1, left: 0.5, base: 0.45, e: 12.75, deep: 11, roof: [0.03, 0.3], slots: TILE, tints: BROWN,
  draw: h => { const p = h.p, f = 0.25, a = 4.45, r = h.r; lights(h, 1.55, 3.95, [[9.62, 11.0], [6.85, 8.2], [4.1, 5.5]], 4);
    // the half under the tiles stands a little forward
    p.slab(rect(a, r, 3.05, 12.2), 0, f, WALL, [[10.3, 11.8], [7.28, 8.78], [4.2, 5.72]].map(([y0, y1]) => rect(5.8, 7.45, y0, y1))); for (const [y0, y1] of [[10.3, 11.8], [7.28, 8.78], [4.2, 5.72]]) { p.slab(rect(5.8, 7.45, y0, y1), f - 0.12, f - 0.03, FRAME, [rect(5.9, 6.57, y0 + 0.1, y1 - 0.1), rect(6.68, 7.35, y0 + 0.1, y1 - 0.1)]); p.face(rect(5.8, 7.45, y0, y1), [], f - 0.1, 'glass'); p.box(5.75, 7.5, y0 - 0.09, y0, f - 0.05, f + 0.06, FRAME); }
    p.run([[f, 12.1], [f + 0.85, 12.9], [f + 0.85, 13.15], [f, 13.15]], 3.9, r, FRAME); p.box(3.95, r, 13.15, 13.95, -3, 0.9, 'slate'); p.slab([[4.2, 13.95], [r, 13.95], [r, 15.2], [5.6, 15.2]], -3, 0.2, 'slate'); dormer(h, 5.6, r, 14.0, 14.85, 2, -0.35); beam(h, 6.3, 15.0, 0.6);
    p.box(h.l, 4.2, 12.7, 14.2, -3, -1.0, WALL); h.box(h.l, 4.3, 12.55, 12.8, 0.1, DARK); h.box(h.l, 4.4, 4.0, 4.1, 0.1, IRON); h.box(4.3, 4.4, 2.9, 4.1, 0.12, SILL); },
  grounds: {home: h => { whiteBand(h); lights(h, 1.15, 3.75, [[1.15, 2.8]], 4); entry(h, 5.95, 2, 5.55, -1); h.box(h.l, 5.3, 0.3, 1.0, 0.03, 'blue'); }},
};
const loggia = (id: string, from: string, open: boolean): Design => ({ id, from, W: 7.35, left: 0.5, base: 0.45, e: 16.4, deep: 11, roof: [0.03, 0.3], slots: TILE, tints: BROWN,
  draw: h => { const p = h.p; attic2(h, 4.45, 6.4); h.casement(0.52, 1.4, 13.95, 14.75, {f: 0.12, sill: FRAME}); h.course(15.9, 0.07, 0.03, DARK); h.course(16.32, 0.1, 0.08, DARK); beam(h, 5.5, 15.2);
    for (const [y0, y1] of [...(open ? [] : [[10.35, 11.9]]), [7.25, 8.82], [4.22, 5.78]]) { lights(h, 3.68, 5.28, [[y0, y1]]); lights(h, 5.68, 7.28, [[y0, y1]]); h.box(5.28, 5.68, y0, y1, 0.02, FRAME, -0.1); lights(h, 0.55, 2.25, [[y0, y1]]); }
    if (open) { for (const [a, z, n] of [[3.35, 7.35, 4], [0.52, 2.65, 2]] as [number, number, number][]) { h.recess(rect(a, z, 10.22, 11.95), 1.1, WALL); p.box(a + 0.15, z - 0.15, 10.25, 11.7, -1.1, -1.04, FRAME); const w = (z - a - 0.4) / n; for (let i = 0; i < n; i++) p.face(rect(a + 0.25 + i * w, a + 0.15 + (i + 1) * w, 10.4, 11.6), [], -1.03, 'glass'); h.box(a, z, 10.48, 10.52, 0.02, FRAME, -0.02); h.box(a, z, 10.14, 10.24, 0.06, DARK); } h.course(11.95, 0.2, 0.16, FRAME); for (const t of [3.0, 7.6]) p.box(t - 0.14, t + 0.14, 10.1, 10.45, 0, 0.3, FRAME); }
    for (const y of [9.0, 5.98]) for (let i = 0; i < 4; i++) h.box(2.85 + i * 0.1, 2.9 + i * 0.1, y, y + 0.17, 0.012, DARK); },
  grounds: {home: h => { whiteBand(h); lights(h, 4.3, 6.7, [[1.15, 2.8]], 3); entry(h, 0.52, 2, 2.28, 1); h.box(2.55, h.r, 0.3, 1.0, 0.03, 'blue'); }},
});

/* ---- 1925: purple brick over a yellow foot that climbs beside the porch ---- */
const PURPLE = {brick: '#605658', greyBrick: '#4d4446', gold: '#8f866c', bronze: '#4a2420', frame: '#e8e7e1', concrete: '#6a5a5a', dark: '#2b2a2c'};
const U3: Pt[] = [[10.45, 12.2], [7.35, 9.1], [4.3, 6.1]], sash = (_y: number, z: number) => ({bar: z - 0.72, f: F, sill: FRAME});
const purpleTop = (h: House, t: number) => { h.course(13.62, 0.14, 0.1, SILL); h.course(13.0, 0.05, 0.02, DARK); beam(h, t, 13.1, 0.9); h.course(3.58, 0.07, 0.03, DARK); };
const porched = (id: string, from: string, balconied: boolean): Design => ({ id, from, W: 7.9, left: 0.5, base: 0.4, e: 13.75, deep: 11, roof: [0.03, 0.3], tints: PURPLE,
  draw: h => { const p = h.p; group(h, [[3.4, 4.55], [4.92, 6.05]], balconied ? U3.slice(0, 2).map(([a, z]) => [a, z, z - 0.72]) : U3.map(([a, z]) => [a, z, z - 0.72])); stack(h, 6.95, 8.25, U3, sash); stack(h, 0.65, 1.35, [[11.3, 12.2], [8.25, 9.1], [5.2, 6.05]], () => ({f: F, sill: FRAME})); purpleTop(h, 5.5);
    p.box(h.l, 2.9, 3.6, 5.1, 0, 0.012, 'gold'); p.box(1.42, 2.9, 5.1, 5.45, 0, 0.012, 'gold'); p.box(1.4, 2.92, 5.42, 5.48, 0, 0.03, DARK); p.box(2.88, 2.94, 3.6, 5.45, 0, 0.03, DARK); 
    if (balconied) { h.casement(3.6, 5.85, 3.7, 6.1, {posts: [4.72], bar: 5.35, f: 0.12}); p.box(3.1, 6.3, 3.5, 3.68, 0, 0.85, FRAME); for (const y of [4.2, 4.62]) p.box(3.1, 6.3, y, y + 0.05, 0.78, 0.84, FRAME); for (let i = 0; i <= 15; i++) p.face(rect(3.12 + i * 0.21, 3.16 + i * 0.21, 3.68, 4.65), [], 0.83, FRAME); } },
  grounds: ends(half => h => { h.zones = [[3.6, 'gold']]; for (const [a, z] of [[3.02, 4.28], [4.95, 6.2], [6.95, 8.2]]) h.casement(a, z, 1.2, 2.95, {bar: 2.25, f: F, sill: FRAME}); h.casement(1.85, 2.3, 2.4, 2.98, {f: 0.07, sill: FRAME});
    const arch = archPoints(0.5, 1.8, 2.1, 2.95).filter(q => q[0] > 0.55).sort((a, b) => a[1] - b[1]); h.recess([[0.5, 0.45], [1.4, 0.45], ...arch.filter(q => q[0] < 1.395), [0.5, 2.95]], 0.9, DARK, half); h.p.face(rect(0.5, 1.25, 0.5, 2.5), [], -0.88, 'bronze'); }),
});
const fourSash: Design = { id: 'churchill-purple-four', from: '0363100012144927', W: 8.05, left: 0.5, base: 0.4, e: 13.75, deep: 11, roof: [0.03, 0.3], tints: PURPLE,
  draw: h => { for (const t of [0.95, 2.88, 4.8, 6.95]) stack(h, t, t + 1.3, U3, sash); purpleTop(h, 3.75); },
  grounds: {home: h => { h.zones = [[3.6, 'gold']]; for (const t of [0.95, 2.88, 4.78]) h.casement(t, t + 1.28, 1.2, 2.95, {bar: 2.25, f: F, sill: FRAME}); for (const [a, z] of [[6.48, 6.62], [7.38, 7.68], [8.44, h.r]]) h.p.box(a, z, 0.45, 3.0, 0, 0.04, FRAME); doors(h, [[6.62, 7.38], [7.68, 8.44]], 0.48, 2.95, 0.32); }},
};

/* ---- 1923: dark brown brick, broad windows with round-shouldered white shutters, yellow brick between the windows below ---- */
const SHUT = {brick: '#5d4e49', greyBrick: '#493c38', gold: '#988d74', blue: '#4b474c', concrete: '#4c4e54', bronze: '#22322c', frame: '#ebeae4', dark: '#2a2827', pink: '#433a37', stone: '#8c857b'};
const shutter = (h: House, a: number, z: number, y0: number, y1: number) => h.p.slab([[a, y0 + 0.12], [a + 0.1, y0], [z - 0.1, y0], [z, y0 + 0.12], [z, y1 - 0.12], [z - 0.1, y1], [a + 0.1, y1], [a, y1 - 0.12]], 0, 0.07, FRAME);
const S3: Pt[] = [[10.3, 11.98], [7.28, 8.95], [4.2, 5.95]];
const shutTop = (h: House, ts: number[]) => { for (const y of [13.45]) h.course(y, 0.12, 0.05, DARK); for (const [y] of S3) for (const t of ts) h.box(t - 0.17, t + 0.17, y + 1.45, y + 1.78, 0.3, 'pink'); };
const low = (h: House, wins: Pt[], door: number) => { h.zones = [[1.05, 'blue'], [2.85, 'gold']]; for (const [a, z] of wins) { lights(h, a, z, [[1.18, 2.72]], z - a > 1.3 ? 3 : 2); } h.door(door - 0.38, door + 0.38, 0.45, 2.72, {panes: true}); h.course(2.85, 0.07, 0.04, DARK); };
const rails = (h: House, at: Pt[]) => { for (const [a, z] of at) for (const [y] of S3) for (const q of [0.2, 0.36]) h.p.face(rect(a + 0.5, z - 0.5, y + q, y + q + 0.03), [], -0.02, IRON); };
const shutters: Design = { id: 'churchill-shutters', from: '0363100012139406', W: 7.0, left: 0.55, base: 0.4, e: 13.55, deep: 10.5, roof: [0.03, 0.3], tints: SHUT,
  draw: h => { lights(h, 0.8, 3.3, S3, 4); lights(h, 4.65, 6.9, S3.slice(0, 2), 4); lights(h, 4.65, 6.05, S3.slice(2), 2); for (const [y0, y1] of S3.slice(0, 2)) shutter(h, 6.95, 7.5, y0, y1); shutter(h, 6.1, 7.0, 4.2, 5.95); h.p.box(7.02, h.r, 4.2, 5.95, 0, 0.05, FRAME); h.p.face(rect(7.12, h.r - 0.04, 4.3, 5.85), [], 0.055, IRON); shutTop(h, [3.7, 4.28]); rails(h, [[0.8, 3.3]]); beam(h, 7.35, 12.9, 0.9); },
  grounds: ends(half => h => { low(h, [[0.85, 1.85], [2.4, 3.55], [5.2, 6.35]], 4.52); h.porch(6.75, h.r, 0.45, 2.75, 2.0, {col: DARK, leaf: IRON, half}); h.p.box(4.95, 5.18, 1.05, 2.82, 0, 0.012, 'blue'); h.p.box(6.38, 6.74, 1.05, 2.82, 0, 0.012, 'blue'); h.p.box(6.45, 6.72, 2.3, 2.95, 0, 0.3, SILL); }),
};
const shutEnd: Design = { id: 'churchill-shutters-end', from: '0363100012104194', W: 6.0, left: 0.5, base: 0.4, e: 13.55, deep: 10.5, roof: [0.03, 0.3], tints: SHUT,
  draw: h => { lights(h, 1.0, 3.1, S3, 4); for (const [y0, y1] of S3) shutter(h, 0.52, 0.95, y0, y1); lights(h, 4.1, 5.3, S3, 2); for (const [y0, y1] of S3) h.casement(5.85, h.r - 0.02, y0, y1, {f: 0.1, sill: FRAME}); shutTop(h, [3.5]); rails(h, [[1.0, 3.1]]); beam(h, 3.0, 12.9, 0.9); },
  grounds: {home: h => low(h, [[0.6, 1.7], [2.4, 3.4], [5.05, 6.2]], 4.55)},
};

/* ---- 1928, the plain houses of the same red row, and two at its west end ---- */
const SASH: Pt[] = [[9.98, 11.75], [7.08, 8.85], [4.25, 5.95]], topLight = (_y: number, z: number) => ({bar: z - 0.6, f: F, small: 3, sill: FRAME});
const sashRow = (id: string, from: string, o: {W: number; left: number; up: Pt[]; wide?: Pt; low: Pt[]; doors: Pt[]; long?: boolean; top?: number; pipes: number[]; dy?: number}): Design => ({ id, from, W: o.W, left: o.left, base: 0.4, e: 12.85, deep: 10.5, roof: [1.7, 2.1], slots: TILE, tints: RED,
  draw: h => { const d = o.dy ?? 0, S = SASH.map(([a, z]): Pt => [a + d, z + d * 1.2]); for (const [a, z] of o.up) stack(h, a, z, S, topLight); if (o.wide) { const [a, z] = o.wide; stack(h, a, z, S, (_y, q) => ({posts: [a + 0.45, z - 0.45], bar: q - 0.6, small: 3, f: F, sill: FRAME})); }
    eaves(h, h.l, h.r, 12.0, 12.82, 0.95); h.course(9.86 + d, 0.1, 0.09, FRAME); for (const t of o.pipes) h.box(t, t + 0.1, 3.0, 12.3, 0.1, SILL); for (const y of [11.5, 11.72]) { let a = h.l; for (const [q, v] of [...o.up, ...(o.wide ? [o.wide] : []), [h.r, h.r] as Pt].sort((m, n) => m[0] - n[0])) { if (q - a > 0.2) h.box(a + 0.08, q - 0.08, y, y + 0.08, 0.03, 'gold'); a = v; } }
    if (o.long) balcony(h, h.l, h.r); else h.p.box(h.l, h.r, 2.98, 3.14, 0, 0.5, FRAME); if (o.top) { dormer(h, o.top - 0.62, o.top + 0.62, 13.25, 14.3, 2, 0.45); h.p.box(o.top - 1.0, o.top + 1.0, 14.48, 14.62, -2.6, 0.25, FRAME); beam(h, o.top, 14.7, 0.5); } },
  grounds: {home: h => { redZones(h); for (const [a, z] of o.low) h.casement(a, z, 1.15, 2.85, {...(z - a > 1.9 ? {posts: [a + 0.45, z - 0.45]} : {}), bar: 2.3, small: 4, f: F, sill: FRAME}); doors(h, o.doors, 0.45, 2.85, 0.3); }},
});
const redRow: Design[] = [
  sashRow('churchill-red-four', '0363100012145265', {W: 9.5, left: 4.45, up: [[5.25, 6.65], [7.35, 8.75], [9.7, 11.25], [12.0, 13.5]], low: [[5.95, 8.2], [9.65, 10.8]], doors: [[11.0, 11.8], [12.0, 12.8], [13.05, 13.85]], long: true, top: 5.95, pipes: [9.15]}),
  sashRow('churchill-red-five', '0363100012127848', {W: 12.3, left: 4.5, up: [[5.35, 6.72], [7.35, 8.72], [9.38, 10.75], [11.42, 12.8]], wide: [13.5, 15.85], low: [[9.35, 10.72], [11.42, 12.8], [13.5, 15.85]], doors: [[5.2, 6.0], [6.2, 7.0], [7.25, 8.05]], long: true, pipes: [4.95, 13.1]}),
  sashRow('churchill-red-wide', '0363100012097126', {W: 10.18, left: 0.5, up: [[5.1, 6.45], [7.02, 8.38], [9.0, 10.35]], wide: [2.1, 4.42], low: [[2.1, 4.42], [5.1, 6.4], [7.0, 8.25]], doors: [[9.0, 9.85]], pipes: [1.7, 4.72], dy: 0.15}),
  sashRow('churchill-red-west', '0363100012133114', {W: 8.76, left: 0.5, up: [[1.1, 2.6], [3.22, 4.7], [5.32, 6.8], [7.42, 8.9]], low: [[1.45, 2.72], [3.32, 4.6], [5.2, 6.5]], doors: [[7.3, 8.1], [8.35, 9.15]], top: 6.05, pipes: [], dy: 0.15}),
  sashRow('churchill-red-end', '0363100012087663', {W: 9.85, left: 1.2, up: [[4.9, 6.2], [6.7, 7.98], [8.65, 10.0]], wide: [1.8, 4.2], low: [[2.1, 4.25], [5.4, 7.55]], doors: [[8.45, 9.25], [9.4, 10.2]], long: true, top: 3.0, pipes: [1.25]}),
];

/* ---- 1928, the north side: brown brick, two canted towers under ribbed brick, a green lantern over a round stair porch ---- */
const NORTH = {brick: '#62544a', greyBrick: '#494039', slate: '#565a5c', concrete: '#55524d', bronze: '#754824', frame: '#dfddd0', green: '#5d7d6c', stone: '#85827a', dark: '#262422'};
const north = (id: string, from: string, whole: boolean, /** two small lights over the lantern and white shelves under the towers */ lit = false): Design => { const C = 10.07; return { id, from, W: whole ? 19.14 : 9.57, left: 0.5, base: 0.4, e: 13.2, deep: 11, roof: [0.95, 1.5], slots: TILE, tints: NORTH,
  draw: h => { const p = h.p, D = 0.75, keep: Mir = (a, z) => [a, z], flip: Mir = (a, z) => [2 * C - z, 2 * C - a]; for (const [m, f] of (whole ? [[keep, false], [flip, true]] : [[keep, false]]) as [Mir, boolean][]) {
      const turn = (q: Pt[]): Pt[] => f ? q.map(([t, o]): Pt => [2 * C - t, o]).reverse() : q, plan = turn([[1.75, 0], [1.751, D], [3.65, D], [4.7, 0]]), box = (a: number, z: number, y0: number, y1: number, b: number, o: number, c: Col) => p.box(...m(a, z), y0, y1, b, o, c);
      h.bay(plan, [], {foot: 0, top: 14.4, wall: WALL, boards: WALL}); box(1.75, 4.5, 12.9, 14.4, -2.5, 0, WALL);
      const light = (y0: number, y1: number, bar: number, slant: boolean) => { const [a, z] = m(2.05, 3.42); p.face(rect(a, z, y0, y1), [], D + 0.012, 'glass'); for (const [q, r] of [[a, a + 0.1], [z - 0.1, z]]) p.box(q, r, y0, y1, D - 0.02, D + 0.05, FRAME); for (const y of [y0, bar, y1 - 0.1]) p.box(a, z, y, y + 0.1, D - 0.02, D + 0.05, FRAME); for (const k of [1, 2]) p.box(a + (z - a) * k / 3 - 0.02, a + (z - a) * k / 3 + 0.02, bar, y1, D, D + 0.04, FRAME); p.box(a + (z - a) / 2 - 0.03, a + (z - a) / 2 + 0.03, y0, bar, D, D + 0.04, FRAME); if (!slant) return;
        const s = turn([[3.65, D], [4.7, 0]]), l = Math.hypot(1.05, D), n: Pt = [D / l * (f ? -1 : 1), 1.05 / l], at = (u: number, o: number, y: number): [number, number, number] => [s[0][0] + (s[1][0] - s[0][0]) * u + n[0] * o, y, s[0][1] + (s[1][1] - s[0][1]) * u + n[1] * o], side = (u0: number, u1: number, v0: number, v1: number, o: number, c: Col) => p.quad(at(u0, o, v0), at(u1, o, v0), at(u1, o, v1), at(u0, o, v1), c);
        const [u0, u1] = f ? [0.12, 0.8] : [0.2, 0.88]; side(u0, u1, y0, y1, 0.02, FRAME); side(u0 + 0.08, u1 - 0.08, y0 + 0.1, bar, 0.035, 'glass'); side(u0 + 0.08, u1 - 0.08, bar + 0.1, y1 - 0.1, 0.035, 'glass'); };
      light(1.3, 3.2, 2.55, false); light(4.55, 6.5, 5.85, true); light(7.75, 9.75, 9.1, true); light(10.95, 12.65, 12.1, true);
      // the ribbed brick under the tower's edge, and the chimney beside it that the neighbour shares
      for (let i = 0; i < 5; i++) h.bay(turn([[1.72, 0], [1.721, D + 0.07], [3.69, D + 0.07], [4.78, 0]]), [], {foot: 13.0 + i * 0.27, top: 13.14 + i * 0.27, wall: DARK, boards: DARK}); h.bay(turn([[1.66, -0.5], [1.661, D + 0.16], [3.74, D + 0.16], [4.9, -0.1]]), [], {foot: 14.4, top: 14.52, wall: SILL, boards: SILL});
      box(0.5, 1.6, 0, 16.6, -1.2, 0.32, WALL); box(0.5, 1.15, 16.6, 17.15, -1.2, 0.32, WALL);
      for (const [a, z] of [[5.65, 6.92], [7.18, 8.42]]) { const [q, r] = m(a, z); stack(h, q, r, [[7.32, 9.05]], () => ({bar: 8.45, small: 4, f: F, sill: DARK})); h.casement(q, r, 4.5, 6.02, {bar: 5.45, small: 4, posts: [(q + r) / 2], f: F, sill: DARK}); }
      // the window turns its corner into a deep entry, with one slanting light beside the door
      const B = 0.95, [q, r] = m(6.55, 8.05), mid = (q + r) / 2, turnIn = (u0: number, u1: number, y0: number, y1: number, o: number, c: Col) => { const k = (u: number): Pt => [f ? 2 * C - (6.55 - 0.45 * u) : 6.55 - 0.45 * u, 0.06 - u * (B + 0.06)], [a, b] = [k(u0), k(u1)], g = f ? 1 : -1, v = ([x, z]: Pt, y: number): [number, number, number] => [x + g * o * 0.9, y, z + o * 0.43]; if (f) p.quad(v(a, y0), v(b, y0), v(b, y1), v(a, y1), c); else p.quad(v(b, y0), v(a, y0), v(a, y1), v(b, y1), c); };
      h.recess(rect(...m(4.67, 6.54), 0.45, 2.9), B, WALL); h.p.box(...m(4.67, 6.54), 2.9, 3.08, -0.02, 0.03, DARK); h.p.box(...m(4.67, 6.54), 0.4, 0.5, -B, 0.12, SILL); h.p.box(...m(4.4, 4.64), 2.72, 2.98, 0, 0.05, SILL);
      h.casement(q, r, 1.2, 2.88, {posts: [mid], bar: 2.38, small: 2, f: F + 0.02, sill: FRAME}); p.box(q - 0.05, r + 0.05, 1.08, 1.2, 0, 0.14, FRAME); p.box(q - 0.02, r + 0.02, 2.84, 2.93, 0, 0.08, FRAME);
      turnIn(0, 0.95, 0.45, 1.2, 0, WALL); turnIn(0, 0.95, 1.2, 2.9, 0, FRAME); turnIn(0.14, 0.82, 1.3, 2.34, 0.012, 'glass'); turnIn(0.14, 0.82, 2.46, 2.8, 0.012, 'glass');
      const [e0, e1] = m(5.28, 6.12); p.box(e0, e1, 0.5, 2.82, -B, -B + 0.04, FRAME); p.box(e0 + 0.09, e1 - 0.09, 0.5, 2.74, -B, -B + 0.07, 'bronze'); for (let i = 0; i < 2; i++) p.face(rect(e0 + 0.22 + i * 0.22, e0 + 0.4 + i * 0.22, 1.2, 2.5), [], -B + 0.075, 'glass');
      box(9.02, 9.38, 2.05, 2.4, 0, 0.08, SILL); }
    // the ribbon of lights right under the brick edge
    const a = 5.05, z = whole ? 2 * C - 5.05 : h.r, n = whole ? 6 : 3, w = 1.54; p.box(a, z, 10.25, 11.95, 0, 0.05, FRAME); p.face(rect(a + 0.1, a + 0.34, 10.4, 11.8), [], 0.06, 'glass'); if (whole) p.face(rect(z - 0.34, z - 0.1, 10.4, 11.8), [], 0.06, 'glass'); for (let i = 0; i < n; i++) { const q = a + 0.48 + i * w, e = Math.min(q + 1.18, z); if (e - q < 0.3) continue; for (const [u, v] of [[q, Math.min(q + 0.56, e)], [q + 0.62, e]]) if (v - u > 0.1) p.face(rect(u, v, 10.4, 11.3), [], 0.06, 'glass'); p.face(rect(q, e, 11.42, 11.8), [], 0.06, 'glass'); if (q + 1.44 <= z) p.box(q + 1.27, q + 1.44, 10.2, 12.0, 0, 0.16, DARK); }
    h.box(4.7, whole ? 2 * C - 4.7 : h.r, 10.1, 10.25, 0.12, DARK); h.box(4.7, whole ? 2 * C - 4.7 : h.r, 13.05, 13.22, 0.2, SILL); h.box(1.75, whole ? 2 * C - 1.75 : h.r, 4.32, 4.44, 0.1, SILL);
    if (lit) { for (const a of [C - 0.66, C + 0.1]) h.casement(a, a + 0.56, 7.4, 8.5, {posts: [a + 0.28], bar: 8.1, f: 0.06, sill: DARK}); for (const [a, z] of [[1.5, 3.9], [2 * C - 3.9, 2 * C - 1.5]]) p.box(a, z, 4.22, 4.36, 0, 1.12, FRAME); }
    // the lantern: a white grid of panes on a stone foot, under a green hood
    const e = whole ? C + 0.05 : h.r, N = 8, ln: Pt[] = Array.from({length: N + 1}, (_, i): Pt => [C - 0.82 * Math.cos(Math.PI * i / N), 0.72 * Math.sin(Math.PI * i / N)]).filter(q => whole || q[0] <= C + 0.001), hood = (k: number, y0: number, y1: number) => h.bay(ln.map(([t, o]): Pt => [C + (t - C) * k, o * k + 0.02]), [], {foot: y0, top: y1, wall: 'green', boards: 'green'});
    h.bay(ln, [], {foot: 4.44, top: 5.62, wall: FRAME, boards: FRAME}); for (let i = 0; i + 1 < ln.length; i++) { const [a, b] = [ln[i], ln[i + 1]], at = (u: number, y: number): [number, number, number] => [C + (a[0] + (b[0] - a[0]) * u - C) * 1.012, y, (a[1] + (b[1] - a[1]) * u) * 1.012 + 0.002]; for (let k = 0; k < 4; k++) p.quad(at(0.1, 4.55 + k * 0.26), at(0.9, 4.55 + k * 0.26), at(0.9, 4.76 + k * 0.26), at(0.1, 4.76 + k * 0.26), 'glass'); }
    hood(1.28, 5.62, 5.7); hood(1.0, 5.7, 5.8); hood(0.62, 5.8, 5.88); p.box(C - 0.05, e, 5.88, 6.45, 0.08, 0.18, 'green'); p.slab([[C - 0.17, 3.3], [whole ? C + 0.17 : e, 3.3], [whole ? C + 0.12 : e, 4.42], [C - 0.12, 4.42]], 0, 0.22, SILL); p.box(C - 0.2, whole ? C + 0.2 : e, 4.2, 4.44, 0, 0.34, SILL); },
  grounds: {home: h => { if (whole) h.porch(C - 0.68, C + 0.68, 0.45, 3.1, 2.0, {arch: true, col: DARK, leaf: IRON, step: 'concrete'}); else { const q = archPoints(C, 1.36, 2.43, 3.1).filter(v => v[0] < C - 0.01).sort((a, b) => b[1] - a[1]); h.recess([[C - 0.68, 0.45], [h.r, 0.45], [h.r, 3.1], ...q.filter(v => v[0] > C - 0.675)], 1.3, DARK, true); for (let i = 0; i < 7; i++) h.p.box(C - 0.68, h.r, 0.45, 0.62 + i * 0.2, -1.28, -0.05 - i * 0.18, 'concrete'); } foot(h, 0.7, [[4.6, 6.6], [C - 0.7, whole ? C + 0.7 : h.r], ...(whole ? [[2 * C - 6.6, 2 * C - 4.6] as Pt] : [])], DARK); }},
}; };

/* ---- the east end: flat brick houses of 1925, and a low school-like house of 1931 ---- */
const flat = (id: string, from: string, W: number, x: number, floors: Pt[], e: number): Design => ({ id, from, W, left: 0.5, base: 0.5, e, deep: 11, roof: [0.03, 0.3], tints: {brick: '#604a43', greyBrick: '#4a3a35', blue: '#5b5458', bronze: '#5a2f20', frame: '#e8e7e1', concrete: '#5b5458'},
  draw: h => { for (const a of [x, x + 2.35]) lights(h, a, a + 1.85, floors, 2, 0.11); h.course(e - 0.12, 0.14, 0.1, SILL); beam(h, x + 2.7, e - 0.5, 1.0); for (const [y] of floors) for (const a of [x, x + 2.35]) h.box(a - 0.03, a + 1.88, y - 0.14, y - 0.05, 0.09, DARK); },
  grounds: {home: h => { h.zones = [[3.38, 'blue']]; for (const a of [x + 0.3, x + 2.6]) lights(h, a, a + 1.55, [[1.2, 2.95]], 2, 0.1); h.door(x - 1.15, x - 0.3, 0.5, 2.95, {light: 0.38, panes: true}); h.box(x - 0.1, x + 0.15, 1.6, 2.5, 0.08, FRAME); }},
});
const LATE = {brick: '#6b594d', greyBrick: '#54453c', blue: '#5d5654', slate: '#565a5c', bronze: '#6a3321', frame: '#e7e6df', concrete: '#77787a', stone: '#8b8c8c', dark: '#2a2826'};
const ribbonAttic: Design = { id: 'churchill-ribbon', from: '0363100012107127', W: 7.05, left: 0.5, base: 0.5, e: 16.85, deep: 11, roof: [0.03, 0.3], tints: LATE,
  draw: h => { const S: Pt[] = [[11.1, 12.85], [7.8, 9.58], [4.52, 6.25]]; for (const [y0, y1] of S) { h.casement(1.38, 4.2, y0, y1, {posts: [1.8, 2.8, 3.78], f: 0.1, sill: FRAME}); lights(h, 5.35, 7.15, [[y0, y1]]); h.box(7.15, h.r, y0, y1, 0.03, SILL); h.box(7.2, h.r, y0 - 0.3, y0, 0.16, DARK); }
    h.p.box(0.95, h.r, 14.72, 15.85, 0, 0.1, FRAME); for (const a of [1.08, 2.78, 4.42, 6.02]) for (const q of [0, 0.58]) h.p.face(rect(a + q, a + q + 0.5, 14.85, 15.65), [], 0.112, 'glass'); for (const a of [2.35, 4.02, 5.66, 7.2]) h.p.box(a, a + 0.26, 14.75, 15.85, 0, 0.26, FRAME); h.course(15.9, 0.24, 0.4, FRAME); h.course(16.76, 0.1, 0.08, DARK); beam(h, 3.1, 16.6, 0.9); },
  grounds: {home: h => { h.casement(1.4, 3.68, 1.02, 2.75, {posts: [1.75, 2.52, 3.3], f: 0.1, sill: FRAME}); h.box(4.2, 5.05, 0.4, 2.85, 0.02, 'blue'); doors(h, [[5.15, 6.05], [6.3, 7.15]], 0.5, 2.72, 0.28); h.box(5.05, h.r, 2.74, 2.88, 0.2, FRAME); h.box(h.l, 5.05, 0.3, 0.95, 0.03, 'blue'); }},
};
const lateBay: Design = { id: 'churchill-late-bay', from: '0363100012120996', W: 6.9, left: 0.5, base: 0.5, e: 16.6, deep: 11, roof: [0.03, 0.3], tints: LATE,
  draw: h => { const S: Pt[] = [[11.05, 12.85], [7.72, 9.55], [4.45, 6.25]]; lights(h, 0.55, 2.3, S); h.casement(0.55, 2.3, 14.7, 15.75, {posts: [1.42], f: 0.1, sill: FRAME}); h.bay([[3.5, 0], [4.05, 0.62], [5.65, 0.62], [6.2, 0]], [[4.6, 6.4], [7.85, 9.8], [11.15, 13.1]].map(([sill, head]) => ({sill, head})), {foot: 4.2, top: 14.9, wall: WALL, between: WALL, apron: WALL, boards: FRAME, posts: 1});
    h.casement(4.05, 5.6, 15.1, 15.65, {posts: [4.4, 5.25], f: 0.09}); h.course(15.95, 0.24, 0.45, FRAME); h.p.slab([[3.3, 16.15], [6.4, 16.15], [5.9, 16.6], [3.8, 16.6]], 0, 0.95, FRAME); h.course(16.5, 0.1, 0.1, DARK); h.p.box(h.l, 6.9, 3.0, 4.28, 0, 0.5, WALL); h.p.box(h.l, 6.9, 4.28, 4.34, 0, 0.54, SILL); h.p.box(h.l, 7.0, 2.84, 3.0, 0, 0.6, FRAME); },
  grounds: {home: h => { doors(h, [[0.62, 1.4], [1.62, 2.45]], 0.5, 2.78, 0.3); h.casement(3.9, 6.2, 1.02, 2.75, {posts: [4.15, 5.6], f: 0.09, sill: FRAME}); h.box(2.6, h.r, 0.3, 0.9, 0.03, 'blue'); }},
};
const school: Design = { id: 'churchill-low-yellow', from: '0363100012065939', W: 11.76, left: 0.5, base: 0.45, e: 10.3, deep: 9, roof: [0.03, 0.3], tints: {...YELLOW, stone: '#8f9290'},
  draw: h => { for (const a of [2.4, 4.88, 7.35, 9.82]) stack(h, a, a + 1.6, [[7.4, 9.35], [4.4, 6.25]], (_y, z) => ({posts: [a + 0.38, a + 1.22], bar: z - 0.68, small: 1, f: 0.1, sill: FRAME})); h.course(10.1, 0.22, 0.12, SILL); beam(h, 3.1, 9.7, 0.7); h.box(1.65, 1.95, 9.25, 9.7, 0.3, IRON); h.box(11.7, 12.0, 9.25, 9.75, 0.3, IRON); },
  grounds: {home: h => { for (const a of [2.4, 4.88]) h.casement(a, a + 1.6, 1.4, 3.2, {posts: [a + 0.38, a + 1.22], bar: 2.6, f: 0.1, sill: FRAME}); h.door(7.65, 8.55, 0.75, 3.15, {light: 0.45, panes: true}); h.box(7.4, 8.8, 0.3, 0.72, 0.5, SILL); h.box(h.l, h.r, 0.3, 0.7, 0.02, DARK); }},
};

export const churchillLaan: Design[] = [...redRow, north('churchill-lantern', '0363100012069539', true), north('churchill-lantern-lights', '0363100012073989', true, true), north('churchill-half-lantern', '0363100012094266', false), flat('churchill-flat-three', '0363100012090529', 6.35, 1.7, [[10.6, 12.35], [7.45, 9.25], [4.3, 6.1]], 13.5), flat('churchill-flat-four', '0363100012075769', 7.53, 2.12, [[13.78, 15.5], [10.6, 12.35], [7.45, 9.25], [4.3, 6.1]], 16.6), ribbonAttic, lateBay, school, double, single('churchill-one-tower', '0363100012130364', true), single('churchill-tower-sashes', '0363100012116195', false), deepEave, deepEnd,
  yellow('churchill-yellow-four', '0363100012111160', 9.84, [5.85, 7.05, 8.2, 9.38], [5.9, 7.08, 8.22, 9.38]), yellow('churchill-yellow-three', '0363100012116354', 9.35, [5.88, 7.3, 8.72], [5.95, 7.3, 8.72]), yellow('churchill-yellow-end', '0363100012129561', 8.7, [5.0, 6.35, 7.7], [5.9, 7.1, 8.2], true),
  bayed('churchill-tiled-bay', '0363100012109339', 'tiles'), bayed('churchill-brick-bay', '0363100012110395', 'brick'), bayed('churchill-loggia-bay', '0363100012152224', 'loggia'), tiledEnd,
  loggia('churchill-loggias', '0363100012139753', true), loggia('churchill-parapet', '0363100012120776', false), porched('churchill-purple-porch', '0363100012069607', false), porched('churchill-purple-balcony', '0363100012137897', true), fourSash, shutters, shutEnd];
