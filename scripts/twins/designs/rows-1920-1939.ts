/** Blocks of 1921 to 1939 that repeat one front down a street: Zuid and the Rivierenbuurt, Bos en Lommer, and the dike houses and flats in Noord. */
import {FRAME, IRON, PLINTH, rect, SILL, SLATE, WALL, WHITE, archPoints, type Col, type Design, type House, type Pt} from '../house.ts';

type Look = Parameters<House['casement']>[4];
const thirds = (a: number, z: number): number[] => [a + (z - a) / 3, a + (z - a) * 2 / 3], DARK: Col = 'greyBrick', TILE = {slate: 'roofTile'} as const;
export const doors = (h: House, at: Pt[], foot: number, top: number, light = 0.5) => { for (const [a, z] of at) h.door(a, z, foot, top, {light, frame: FRAME}); };
export const foot = (h: House, y: number, gaps: Pt[], c: Col = PLINTH) => { let a = h.l; for (const [l, r] of [...gaps, [h.r, h.r] as Pt]) { if (l - a > 0.05) h.box(a, l, 0, y, 0.04, c); a = r; } };
/** The same window on several floors. */
export const stack = (h: House, a: number, z: number, floors: Pt[], o: (y0: number, y1: number) => Look = () => ({})) => { for (const [y0, y1] of floors) h.casement(a, z, y0, y1, o(y0, y1)); };
/** A flat-topped dormer on a tiled roof, `set` back from the wall. */
export const dormer = (h: House, a: number, z: number, y0: number, y1: number, n = 3, set = 0.35, c: Col = FRAME) => { const p = h.p, f = 0.07, w = (z - a - f * (n + 1)) / n;
  p.box(a, z, y0 - 0.5, y1, -3, -set, c); for (let i = 0; i < n; i++) p.face(rect(a + f + i * (w + f), a + (i + 1) * (w + f), y0 + 0.1, y1 - 0.08), [], -set + 0.012, 'glass');
  p.box(a - 0.18, z + 0.18, y1, y1 + 0.2, -3, -set + 0.28, FRAME); };
/** A gutter board that sticks out under the roof, with its boarded underside. */
export const eave = (h: House, y0: number, y1: number, out: number, c: Col = FRAME) => h.p.run([[0, y0], [out, y1 - 0.24], [out, y1], [0, y1]], h.l, h.r, c);
export const chimney = (h: House, t: number, y0: number, y1: number, back = 2.2) => h.p.box(t - 0.32, t + 0.32, y0, y1, -back - 0.5, -back, WALL);

/** Nieuwendammerdijk 1936: low dark brick houses, a broad window over a broad window; some with a dormer. */
const dike = (id: string, from: string, top: boolean): Design => ({
  id, from, W: 5.7, left: 0.05, base: 0.8, e: 6.35, deep: 8, roof: [2.3, 3.2], slots: TILE, tints: {brick: '#544742', greyBrick: '#453a37', slate: '#5a4a45', bronze: '#6e3d25', concrete: '#4c423f'},
  draw: h => { h.casement(0.9, 3.4, 4.5, 5.95, {posts: thirds(0.9, 3.4), sill: DARK}); h.casement(3.98, 5.45, 4.5, 5.95, {posts: [4.72], sill: DARK}); eave(h, 6.02, 6.35, 0.55); chimney(h, 4.35, 7.4, 9.0); h.pipe(5.68); if (top) dormer(h, 1.4, 3.2, 6.4, 7.5, 3, 0.5); },
  grounds: {home: h => { h.casement(0.88, 3.55, 1.45, 3.02, {posts: thirds(0.88, 3.55), sill: DARK}); h.door(4.18, 5.2, 0.82, 3.02, {panes: true}); foot(h, 1.05, [[4.18, 5.2]]); }},
});
/** Nieuwendammerdijk 1939: red-brown brick, a round-headed door and a white shelf under the window above. */
const arched = (id: string, from: string, top: boolean): Design => ({
  id, from, W: 5.65, left: 0.92, base: 0.8, e: 6.15, deep: 8, roof: [2.3, 3.2], slots: TILE, tints: {brick: '#6f574d', greyBrick: '#584540', slate: '#6b4d42', bronze: '#7a4a27', concrete: '#5e4b44'},
  draw: h => { h.casement(1.25, 2.15, 4.45, 5.62, {bar: 5.2}); h.casement(3.2, 5.65, 4.22, 5.62, {posts: [3.92, 4.95]}); h.box(2.98, 5.95, 3.95, 4.15, 0.42, FRAME); for (const t of [3.2, 4.46, 5.72]) h.box(t - 0.05, t + 0.05, 3.82, 3.95, 0.34, FRAME);
    eave(h, 5.8, 6.15, 0.55); chimney(h, 5.0, 7.2, 8.8); h.pipe(0.95); if (top) dormer(h, 3.3, 5.45, 6.2, 7.25, 3, 0.5); },
  grounds: {home: h => { h.casement(2.92, 5.92, 1.33, 2.9, {posts: [3.6, 5.18]}); h.door(1.33, 2.08, 0.82, 2.85, {arch: true}); h.p.slab([[1.23, 0.82], [1.33, 0.82], ...archPoints(1.705, 0.75, 2.53, 2.85), [2.08, 0.82], [2.18, 0.82], ...archPoints(1.705, 0.95, 2.53, 2.95).reverse()], 0, 0.04, FRAME); }},
});
const gold = (h: House, ts: number[], w: number) => h.stripes(ts, w, [1.05, 3.08], 0.14, 'gold');
const OLD = {brick: '#75574b', greyBrick: '#5a433b', gold: '#94784f', slate: '#4b4a49', concrete: '#77736d', bronze: '#33302f', ochre: '#d8d2c4'};
/** Nieuwendammerdijk about 1900: one storey of striped brick under a tiled roof, with a pointed dormer and a spike on it. */
const spiked: Design = {
  id: 'dike-spiked-dormer', from: '0363100012163369', W: 6.05, left: 0.25, base: 0.5, e: 4.3, deep: 8, roof: [2.6, 3.4], slots: TILE, tints: OLD,
  draw: h => { const p = h.p, m = 3.1; eave(h, 4.02, 4.3, 0.4, WHITE); h.stripes([], 0, [3.95], 0.14, 'gold');
    // the dormer: boards, a window of four panes, and a wide roof of two slopes
    p.box(m - 1.0, m + 1.0, 4.35, 6.2, -2.6, -0.1, FRAME); for (const s of [-1, 1]) for (const [y0, y1] of [[4.55, 5.5], [5.6, 6.1]]) p.face(rect(m + s * 0.45 - 0.37, m + s * 0.45 + 0.37, y0, y1), [], -0.085, 'glass');
    p.slab([[m - 1.0, 6.2], [m + 1.0, 6.2], [m, 6.95]], -2.6, -0.1, WHITE); for (const s of [-1, 1]) { const q: Pt[] = [[m, 7.3], [m, 6.95], [m + s * 1.3, 6.15], [m + s * 1.3, 6.5]]; p.slab(s > 0 ? q.reverse() : q, -2.6, 0.35, FRAME); }
    p.box(m - 0.035, m + 0.035, 6.9, 7.85, 0.3, 0.37, FRAME); chimney(h, 1.3, 5.8, 7.4, 2.6); },
  grounds: {home: h => { h.win([1.4, 3.1], 0.95, 1.1, 3.2, {rise: 0.18}); h.door(4.55, 5.52, 0.5, 3.2, {light: 0.68}); h.arch(5.03, 1.0, 3.22, 3.4); gold(h, [1.4, 3.1, 5.03], 1.1); foot(h, 0.75, [[4.55, 5.52]]); }},
};
/** Nieuwendammerdijk about 1900: the end of a tiled roof with two bends, white boards along its edge. */
const bent: Design = {
  id: 'dike-bent-gable', from: '0363100012153080', W: 6.55, left: 0, base: 0.5, e: 4.05, deep: 8.5, roof: [0.02, 0.2], slots: TILE, tints: {...OLD, bronze: '#63361f'},
  draw: h => { const p = h.p, line: Pt[] = [[-0.12, 4.0], [0.9, 6.65], [3.27, 8.2], [5.65, 6.65], [6.67, 4.0]], win = [[1.95, 2.88], [3.36, 4.28]];
    p.slab([[0.02, 4.05], [6.53, 4.05], [5.6, 6.6], [3.27, 8.1], [0.95, 6.6]], -8.45, -0.2, SLATE); p.face([[0, 4.05], [6.55, 4.05], [5.62, 6.6], [3.27, 8.12], [0.92, 6.6]], win.map(([a, z]) => rect(a, z, 4.32, 6.2)), 0, WALL);
    for (const [a, z] of win) { p.slab(rect(a, z, 4.32, 6.2), -0.16, -0.06, FRAME, [rect(a + 0.1, z - 0.1, 4.42, 5.42), rect(a + 0.1, z - 0.1, 5.5, 6.1)]); p.face(rect(a, z, 4.32, 6.2), [], -0.17, 'glass'); h.box(a - 0.05, z + 0.05, 4.22, 4.32, 0.07, SILL); h.arch((a + z) / 2, z - a, 6.22, 6.42); }
    for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], q: Pt[] = i === 0 || i === 3 ? [[a[0] + (i ? -0.3 : 0.3), a[1]], a, b, [b[0] + (i ? -0.32 : 0.32), b[1] - (i ? 0 : 0.1)]] : [[a[0], a[1] - 0.36], [b[0], b[1] - 0.36], b, a]; p.slab(turned(q), -0.4, 0.4, FRAME); }
    p.box(3.235, 3.305, 7.8, 9.0, 0.33, 0.4, FRAME); for (const [y, a, z] of [[4.32, 0.25, 1.85], [4.32, 4.4, 6.3], [6.05, 0.85, 1.85], [6.05, 4.4, 5.7]]) h.box(a, z, y, y + 0.13, 0.02, 'gold'); },
  grounds: {home: h => { h.win([3.08, 4.87], 1.0, 1.1, 3.22, {rise: 0.2}); h.door(0.65, 1.65, 0.5, 3.22, {light: 0.65}); h.arch(1.15, 1.02, 3.24, 3.42); gold(h, [1.15, 3.08, 4.87], 1.15); }},
};
/** A polygon's points the other way round when they run clockwise. */
const turned = (q: Pt[]): Pt[] => q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? q : [...q].reverse();

/** Willem de Zwijgerlaan 1935: orange-brown flats round a flat middle with two strips of stair glass, four doors under one lid. */
const stairGlass: Design = {
  id: 'zwijger-stair-glass', from: '0363100012077824', W: 12.85, left: 0.33, base: 0.6, e: 13.55, deep: 10, roof: [1.9, 2.6], slots: TILE, tints: {brick: '#7b5141', greyBrick: '#5a3a33', frame: '#cfcab8', slate: '#4d4a49', concrete: '#6a4a40', bronze: '#26352f', dark: '#3d3a38'},
  draw: h => { for (const [a, z] of [[1.0, 2.1], [2.52, 3.62], [9.88, 10.98], [11.42, 12.5]]) stack(h, a, z, [[4.4, 6.08], [7.4, 9.08], [10.38, 12.02]], y => ({bar: y + 0.5, sill: DARK, f: 0.07}));
    for (const a of [5.75, 7.1]) { h.casement(a, a + 0.6, 4.35, 12.25, {f: 0.05, frame: DARK, sill: DARK}); for (let i = 1; i < 10; i++) h.box(a, a + 0.6, 4.35 + i * 0.79 - 0.035, 4.35 + i * 0.79 + 0.035, -0.06, DARK, -0.15); h.box(a + 0.275, a + 0.325, 4.4, 12.2, -0.07, DARK, -0.15); for (const y of [6.0, 9.15]) h.box(a + 0.05, a + 0.55, y, y + 0.68, -0.09, FRAME, -0.15); }
    for (const t of [4.45, 8.98]) h.box(t - 0.07, t + 0.07, 3.0, 12.3, 0.06, DARK); h.box(4.3, 9.13, 12.27, 12.45, 0.16, DARK); eave(h, 12.95, 13.55, 0.7, IRON); dormer(h, 1.55, 3.75, 13.6, 15.35, 2, 0.4); dormer(h, 9.85, 12.05, 13.6, 15.35, 2, 0.4); },
  grounds: {home: h => { for (const [a, z] of [[1.0, 2.1], [2.52, 3.62], [9.88, 10.98], [11.42, 12.5]]) h.casement(a, z, 1.38, 3.05, {bar: 1.88, sill: DARK, f: 0.07}); h.box(4.35, 9.1, 2.83, 3.03, 0.35, SILL); const at: Pt[] = [[4.65, 5.5], [5.75, 6.6], [6.95, 7.8], [8.05, 8.9]]; for (const [a, z] of at) h.door(a, z, 0.65, 2.8, {panes: true}); for (const t of [4.0, 9.42]) for (const y of [1.35, 1.88]) h.box(t - 0.28, t + 0.28, y, y + 0.45, 0.16, IRON); }},
};
/** Willem de Zwijgerlaan 1939: brown brick, broad sash windows, a row of attic lights under a white eave. */
const atticLights: Design = {
  id: 'zwijger-attic-lights', from: '0363100012153896', W: 6.2, left: 0, base: 0.75, e: 15.3, deep: 10, roof: [0.05, 0.4], tints: {brick: '#6f5046', greyBrick: '#553a34', concrete: '#6d6660', bronze: '#4b221f'},
  draw: h => { const S: Pt[] = [[4.2, 6.05], [7.18, 9.02], [10.1, 11.95]]; stack(h, 3.35, 5.7, S, y => ({posts: [4.52], bar: y + 0.95})); stack(h, 0.02, 1.62, S, y => ({posts: [0.5], bar: y + 0.95})); for (const [a, z] of S) h.box(0.02, 0.5, a, z, -0.04, FRAME, -0.12);
    h.casement(0.85, 5.72, 13.4, 14.12, {posts: [2.03, 3.27, 4.52], f: 0.12, sill: FRAME}); h.course(13.2, 0.12, 0.05, DARK); h.box(0, 2.75, 12.48, 12.56, 0.08, DARK); eave(h, 14.65, 15.3, 0.7); },
  grounds: {home: h => { h.casement(3.35, 5.7, 1.35, 2.98, {posts: [4.52], bar: 2.2}); h.door(0.74, 1.4, 0.95, 2.9, {light: 0.25, panes: true}); h.box(0, 0.42, 0.9, 2.95, 0.03, FRAME); h.box(0, 1.95, 2.95, 3.15, 0.35, SILL); h.box(1.62, 2.75, 1.55, 2.0, 0.18, IRON); foot(h, 1.15, [[0, 1.45]]); }},
};
/** Willem de Zwijgerlaan 1933: dark brick with a canted bay over three floors, tiles above a white gutter. */
const canted = (id: string, from: string, bay: boolean): Design => ({
  id, from, W: 6.8, left: 0.48, base: 0.7, e: 13.8, deep: 10, roof: [1.35, 1.5], slots: TILE, tints: {brick: '#50393a', greyBrick: '#432f30', concrete: '#8a847c', slate: '#61524c', bronze: '#33201f'},
  draw: h => { const S: Pt[] = [[4.5, 6.35], [7.4, 9.25], [10.4, 12.25]];
    if (bay) { h.bay([[0.75, 0], [1.75, 0.75], [3.4, 0.75], [4.42, 0]], S.map(([a, z]) => ({sill: a, head: z, bar: z - 0.65})), {foot: 3.5, top: 12.75, wall: WALL, between: WALL, apron: WALL, boards: FRAME, posts: 1}); h.p.slab([[0.55, 12.7], [4.62, 12.7], [4.62, 12.92], [0.55, 12.92]], -0.1, 0.95, FRAME); h.p.box(0.75, 4.42, 3.5, 4.4, 0, 0.1, WALL); stack(h, 4.9, 6.28, S, (_y, z) => ({bar: z - 0.68})); h.pipe(4.68); }
    else { for (const a of [1.4, 4.85]) stack(h, a, a + 1.38, S, (_y, z) => ({bar: z - 0.65})); stack(h, 3.1, 4.5, S.slice(1), (_y, z) => ({bar: z - 0.65})); h.casement(3.1, 4.5, 3.65, 6.35, {posts: [3.8], bar: 5.7}); for (let t = 3.2; t < 4.5; t += 0.15) h.box(t, t + 0.025, 3.7, 4.5, 0.06, FRAME, 0.03); h.box(3.1, 4.5, 4.48, 4.54, 0.07, FRAME); h.course(3.18, 0.14, 0.4, IRON); }
    eave(h, 13.1, 13.8, 0.7); for (const t of bay ? [0.98, 5.1] : [3.8]) dormer(h, t - 0.42, t + 0.42, 14.0, 14.95, 1, 0.3); },
  grounds: {home: h => { if (bay) { h.casement(1.35, 3.85, 1.35, 3.0, {posts: [2.6], bar: 2.4}); doors(h, [[5.05, 5.85], [6.0, 6.8]], 0.85, 2.72, 0); h.box(4.75, 7.28, 2.76, 2.98, 0.4, FRAME); foot(h, 1.25, [[5.05, 6.8]]); } else { h.casement(2.5, 3.7, 1.3, 2.95, {bar: 2.35}); h.casement(3.9, 5.08, 1.3, 2.95, {bar: 2.35}); doors(h, [[0.62, 1.42], [6.1, 6.92]], 0.75, 2.92, 0.2); foot(h, 1.2, [[0.62, 1.42], [6.1, 6.92]]); } }},
});
/** Adelaarsweg 1927: two storeys of grey-brown brick, two green doors, a broad window over a broad window. */
const green: Design = {
  id: 'adelaars-green-doors', from: '0363100012067838', W: 6.45, left: 0.5, base: 1.15, e: 8.05, deep: 8.5, roof: [1.9, 2.6], slots: TILE, tints: {brick: '#6c5d55', greyBrick: '#4f3a35', slate: '#634a42', bronze: '#23474a', concrete: '#5d514b'},
  draw: h => { h.casement(1.66, 2.52, 4.88, 6.92, {bar: 6.12}); h.casement(3.96, 6.6, 4.88, 6.92, {posts: [4.85, 5.72], bar: 6.12}); for (const [y, o] of [[7.25, 0.04], [7.45, 0.08], [7.65, 0.12]]) h.course(y, 0.2, o, DARK); h.course(7.85, 0.2, 0.25, FRAME); dormer(h, 3.95, 6.2, 8.05, 9.0, 3, 0.4); chimney(h, 2.4, 8.8, 10.2); },
  grounds: {home: h => { h.casement(3.96, 6.6, 1.75, 3.82, {posts: [4.85, 5.72], bar: 3.02}); doors(h, [[1.18, 2.02], [2.16, 3.0]], 1.2, 3.82, 0.45); h.box(1.1, 3.08, 3.82, 3.9, 0.04, FRAME); }},
};

/** Parnassusweg 1931: red brick, two brick bays over a long brick balcony, a striped foot and a deep white eave. */
const parnassus = (id: string, from: string, north: boolean): Design => { const u = north ? 0 : 0.6, e = north ? 17.1 : 18.2; return {
  id, from, W: 9.66, left: 0.5, base: 0.75, e, deep: 11, roof: north ? [1.3, 1.8] : [0.05, 0.4], slots: TILE, tints: {brick: north ? '#784c3c' : '#5f443e', greyBrick: north ? '#633c31' : '#4d3632', concrete: '#aaa292', slate: '#55514f', stone: '#a39c8f', bronze: '#33251f'},
  draw: h => { const p = h.p, S: Pt[] = [[8.6 + u, 10.75 + u], [11.9 + u, 14.05 + u]];
    for (const a of [1.08, 4.92]) { h.bay([[a - 0.42, 0], [a, 0.55], [a + 2.2, 0.55], [a + 2.62, 0]], S.map(([sill, head]) => ({sill, head, bar: head - 0.95})), {foot: 7.1 + u * 0.7, top: 15.5 + u, wall: WALL, between: WALL, apron: WALL, boards: FRAME, posts: 1});
      for (const [y0, y1] of S) { for (const t of [a, a + 1.88]) p.box(t, t + 0.32, y0 - 0.02, y1 + 0.02, 0.4, 0.6, WALL); for (let i = 1; i < 6; i++) p.box(a + 0.32 + i * 0.26 - 0.02, a + 0.32 + i * 0.26 + 0.02, y1 - 0.9, y1 - 0.1, 0.5, 0.57, FRAME); p.box(a - 0.02, a + 2.22, y0 - 0.12, y0, 0.4, 0.66, SILL); }
      p.box(a, a + 2.2, 7.1 + u * 0.7, 8.6 + u, 0.3, 0.56, WALL); p.box(a - 0.04, a + 2.24, 7.0 + u * 0.7, 7.12 + u * 0.7, 0, 0.62, SILL); p.box(a - 0.05, a + 2.25, 15.5 + u, 15.62 + u, 0, 0.62, DARK); h.casement(a - 0.05, a + 2.4, 5.0, 6.85, {posts: [a + 0.35, a + 1.18, a + 2.0]}); }
    if (north) stack(h, 7.72, 8.36, [[8.3, 9.62], [11.4, 12.7]]); else stack(h, 8.62, 9.92, [[9.4, 11.0], [12.7, 14.3]], (_y, z) => ({posts: [9.05, 9.5], bar: z - 0.4}));
    // the long balcony, its slab and the striped cage over the porch
    p.box(h.l, 9.15, 4.2, 5.25, 0, 0.9, WALL); p.box(h.l, 9.2, 4.05, 4.2, 0, 0.96, SILL); p.box(h.l, 9.2, 5.25, 5.34, 0, 0.96, SILL); p.box(9.15, h.r, 4.3, 5.0, 0, 0.75, WALL); p.box(9.15, h.r, 5.0, 6.95, 0, 0.8, SILL); for (let i = 0; i < 4; i++) p.box(9.22 + i * 0.24, 9.32 + i * 0.24, 5.15, 6.7, 0.7, 0.815, IRON); for (const y of [5.4, 6.1]) p.box(9.15, h.r, y, y + 0.22, 0.7, 0.83, WALL);
    for (const t of [4.3, 8.05]) p.box(t - 0.2, t + 0.2, 6.75, 7.35, 0, 0.22, SILL); p.run([[0, e - 1.65], [0.95, e - 0.24], [0.95, e], [0, e]], h.l, h.r, FRAME); if (north) chimney(h, 8.7, 17.6, 19.2, 1.6); },
  grounds: {home: h => { h.zones = [[4.0, PLINTH]]; for (const a of [1.1, 4.9]) h.casement(a, a + 2.65, 1.85, 3.58, {posts: [a + 0.5, a + 2.12], bar: 2.92, small: 3}); h.stripes([2.42, 6.22], 2.85, [2.1, 2.62, 3.14], 0.24, WALL); h.porch(8.75, 10.0, 0.8, 3.1, 1.9, {col: DARK}); h.box(8.15, h.r, 3.12, 3.34, 0.5, SILL); }},
}; };
/** Vrijheidslaan 1922: yellow-brown brick under a scalloped tile edge, broad white windows, a grey foot. */
const scalloped: Design = {
  id: 'vrijheid-scalloped', from: '0363100012065507', W: 8.65, left: 0.6, base: 0.95, e: 17.2, deep: 10.5, roof: [0.03, 0.3], tints: {brick: '#7f6d5e', greyBrick: '#66564b', concrete: '#7f868f', bronze: '#62381f', dark: '#3f4644'},
  draw: h => { for (const t of [1.92, 4.05, 6.2, 8.35]) h.casement(t - 0.73, t + 0.73, 14.55, 15.5, {posts: [t], f: 0.11, sill: DARK}); stack(h, 1.48, 4.52, [[4.98, 6.42], [8.08, 9.55], [11.28, 12.75]], (y, z) => ({posts: thirds(1.48, 4.52), bar: (y + z) / 2, f: 0.12}));
    for (const [y0, y1] of [[4.75, 6.75], [7.95, 9.9], [11.15, 13.1]] as Pt[]) { h.casement(6.82, 9.22, y0, y1, {posts: [7.3], low: [8.25], bar: (y0 + y1) / 2 + 0.05, f: 0.11}); for (let i = 1; i < 6; i++) h.box(6.9, 7.28, y0 + (y1 - y0) * i / 6 - 0.02, y0 + (y1 - y0) * i / 6 + 0.02, -0.07, FRAME, -0.15); h.box(6.55, 9.25, y1 + 0.03, y1 + 0.14, 0.12, DARK); }
    for (let t = h.l + 0.18; t < h.r; t += 0.36) h.p.box(t - 0.1, t + 0.1, 17.12, 17.4, -0.25, 0.06, IRON); h.course(14.42, 0.08, 0.05, DARK); h.course(17.05, 0.12, 0.05, DARK); },
  grounds: {home: h => { h.zones = [[3.35, PLINTH]]; h.casement(1.0, 2.46, 1.72, 3.22, {posts: [1.73], bar: 2.7, f: 0.1}); h.box(1.05, 2.4, 2.18, 2.26, -0.06, FRAME, -0.15); h.casement(6.82, 9.22, 1.6, 3.55, {posts: [7.3], low: [8.25], bar: 2.6, f: 0.11}); doors(h, [[3.55, 4.42], [4.46, 5.33]], 0.98, 3.3, 0.35); h.box(3.4, 5.85, 3.36, 3.54, 0.3, DARK); }},
};
/** Vrijheidslaan 1922: a grey strip of stair glass with a mast on top, shared with the mirrored house next door; red doors. */
const mast: Design = {
  id: 'vrijheid-mast', from: '0363100012137696', W: 8.5, left: 0.55, base: 0.95, e: 15.4, deep: 10.5, roof: [0.03, 0.3], tints: {brick: '#71594d', greyBrick: '#59453d', concrete: '#7b828c', bronze: '#6b2027'},
  draw: h => { const p = h.p, S: Pt[] = [[5.0, 6.9], [8.4, 10.3], [11.78, 13.7]]; stack(h, 1.15, 3.7, S, () => ({posts: [1.68, 2.42, 3.15]})); stack(h, 4.75, 6.1, S, () => ({posts: [5.42]}));
    p.slab(rect(7.28, h.r, 4.45, 10.6), 0, 0.16, PLINTH, [rect(7.62, 8.5, 4.55, 10.28)]); p.face(rect(7.6, 8.52, 4.5, 10.3), [], 0.02, 'glass'); p.box(8.03, 8.09, 4.55, 10.28, 0.02, 0.08, FRAME); for (let i = 0; i <= 19; i++) p.box(7.62, 8.5, 4.55 + i * 0.3, 4.6 + i * 0.3, 0.02, 0.08, FRAME);
    h.box(4.6, h.r, 3.45, 4.5, 0.12, PLINTH); for (const y of [3.55, 3.85, 4.15]) h.box(4.4, 4.68, y, y + 0.2, 0.24, PLINTH); p.box(8.78, h.r, 10.0, 12.85, 0, 0.42, PLINTH); p.slab([[7.72, 12.15], [8.8, 11.55], [8.8, 12.78]], 0.1, 0.26, PLINTH, [[[8.12, 12.15], [8.68, 11.84], [8.68, 12.48]]]); h.course(15.28, 0.14, 0.14, IRON); },
  grounds: {home: h => { h.zones = [[3.45, PLINTH]]; h.casement(1.18, 3.7, 1.28, 3.12, {posts: [1.68, 3.15]}); h.casement(4.75, 6.08, 1.28, 3.12, {posts: [5.42]}); doors(h, [[6.86, 7.62], [7.86, 8.62]], 1.2, 3.05, 0.2); }},
};
const oval = (t: number, y: number, a: number, b: number): Pt[] => Array.from({length: 16}, (_, i): Pt => [t + a * Math.cos(i * Math.PI / 8), y + b * Math.sin(i * Math.PI / 8)]);
/** Churchill-laan 1928: red-brown brick, six windows under a heavy brick edge, a stair up to a round porch and an oval light in stone. */
const ovalLight: Design = {
  id: 'churchill-oval', from: '0363100012118513', W: 10.7, left: 0.3, base: 0.35, e: 14.1, deep: 10.5, roof: [1.2, 1.9], slots: TILE, tints: {brick: '#6c483d', greyBrick: '#573930', slate: '#5f4c44', bronze: '#673317', stone: '#a5a29b', concrete: '#6a4d43'},
  draw: h => { const p = h.p, m = 5.65; for (const t of [1.45, 3.15, 4.85, 6.55, 8.25, 9.95].map(q => q - 0.05)) { h.casement(t - 0.62, t + 0.62, 10.92, 12.45, {posts: [t], bar: 12.05, small: 2}); }
    for (const t of [2.25, 3.95, 5.65, 7.35, 9.05]) h.p.box(t - 0.13, t + 0.13, 10.75, 12.8, 0, 0.16, DARK); h.course(12.75, 1.3, 0.28, WALL); h.course(10.68, 0.14, 0.1, DARK); h.course(9.55, 0.14, 0.05, DARK); h.course(14.02, 0.1, 0.42, IRON);
    for (const a of [1.08, 7.8]) stack(h, a, a + 2.42, [[4.5, 6.42], [7.68, 9.58]], (_y, z) => ({posts: [a + 1.21], low: [a + 0.6, a + 1.82], bar: z - 0.65, small: 3})); dormer(h, 4.2, 7.1, 14.2, 14.95, 6, 0.5);
    h.recess(oval(m, 5.6, 0.52, 0.92), 0.4, IRON); p.slab(oval(m, 5.6, 0.82, 1.24), 0, 0.1, SILL, [oval(m, 5.6, 0.52, 0.92)]); for (const s of [-1, 1]) p.box(m + s * 0.2 - 0.03, m + s * 0.2 + 0.03, 4.78, 6.42, -0.1, 0, FRAME); p.box(m - 0.5, m + 0.5, 5.55, 5.62, -0.1, 0, FRAME); p.box(m - 0.14, m + 0.14, 6.8, 7.1, 0, 0.12, SILL); },
  grounds: {home: h => { const p = h.p, m = 5.65; for (const a of [1.95, 7.8]) h.casement(a, a + 1.6, 1.2, 3.12, {bar: 2.52, small: 5, posts: [a + 0.8]}); for (const t of [0.88, 10.42]) { h.door(t - 0.4, t + 0.4, 0.55, 2.75, {arch: true}); h.box(t - 0.52, t + 0.52, 2.85, 3.12, 0.05, FRAME); } for (const t of [1.62, 9.7]) h.box(t - 0.26, t + 0.26, 0.35, 3.3, 0.16, SILL);
    h.porch(m - 0.68, m + 0.68, 2.3, 4.15, 2.95, {arch: true}); h.box(m - 0.68, m + 0.68, 2.95, 4.15, -1.3, IRON, -1.4); p.slab([[m - 0.93, 2.3], [m - 0.68, 2.3], ...archPoints(m, 1.36, 3.49, 4.15), [m + 0.68, 2.3], [m + 0.93, 2.3], ...archPoints(m, 1.86, 3.49, 4.4).reverse()], 0, 0.14, SILL);
    // the landing with a flight down to either side behind a brick wall
    p.slab([[3.0, 0.2], [8.3, 0.2], [6.75, 2.3], [4.55, 2.3]], 0, 1.15, WALL); p.slab([[2.9, 0.35], [3.15, 0.35], [4.7, 2.32], [6.6, 2.32], [8.15, 0.35], [8.4, 0.35], [6.78, 2.5], [4.52, 2.5]], 0.95, 1.25, SILL); }},
};
/** Olympiaweg 1931: brown brick, a stair hall of glass between two halves with their own roof edge, white frames wider at the top. */
const hall: Design = {
  id: 'olympia-stair-hall', from: '0363100012154665', W: 15.06, left: 0.92, base: 0.55, e: 14.3, deep: 10.5, roof: [0.03, 0.3], tints: {brick: '#5f4239', greyBrick: '#4d342e', concrete: '#5f4239', bronze: '#5a1c20', slate: '#5f443b', dark: '#3b3533'},
  draw: h => { const p = h.p, S: Pt[] = [[4.32, 6.02], [7.35, 9.02], [10.35, 12.05]]; for (const [a, z] of [[1.8, 3.98], [12.92, 15.1]]) { stack(h, a, z, S, (_y, q) => ({posts: [a + 0.58, z - 0.58], bar: q - 0.62, f: 0.1})); for (const [, q] of S) for (const x of [a, z]) h.box(x - 0.09, x + 0.09, q - 0.62, q + 0.04, 0.05, FRAME); }
    for (const a of [5.32, 10.55]) { stack(h, a, a + 1.08, S, (_y, q) => ({bar: q - 0.45, f: 0.1})); for (const [, q] of S) for (const x of [a, a + 1.08]) h.box(x - 0.08, x + 0.08, q - 0.62, q + 0.04, 0.05, FRAME); }
    for (const t of [2.4, 3.52, 5.86, 11.09, 13.5, 14.62]) h.casement(t - 0.38, t + 0.38, 13.5, 14.22, {f: 0.11, sill: DARK}); for (const [a, z] of [[h.l, 7.45], [9.45, h.r]]) { p.box(a, z, 14.25, 15.5, -10.4, 0, WALL); p.box(a, z, 15.44, 15.56, -0.4, 0.06, IRON); h.box(a, z, 3.15, 3.46, 0.3, FRAME); }
    for (const [y0, y1] of [[5.88, 8.22], [8.6, 10.9], [11.1, 12.62]]) { h.casement(7.65, 9.25, y0, y1, {posts: [8.08, 8.82], bar: y0 + 0.85, f: 0.07}); } h.box(6.95, 9.95, 13.12, 13.4, 0.55, IRON); h.box(7.45, 9.45, 13.4, 14.2, 0.12, SLATE); for (const t of [7.5, 9.4]) h.box(t - 0.15, t + 0.15, 12.65, 13.12, 0.3, FRAME); h.box(7.15, 9.75, 5.66, 5.8, 0.32, FRAME); h.casement(8.2, 8.72, 4.25, 5.25, {f: 0.1}); h.box(8.3, 8.62, 3.95, 4.2, 0.06, FRAME); },
  grounds: {home: h => { for (const a of [1.5, 3.45, 5.4, 10.45, 12.45, 14.4]) h.casement(a, a + 1.05, 1.35, 2.98, {bar: 2.55}); h.door(7.95, 8.95, 0.68, 2.5, {panes: true}); h.box(6.95, 9.95, 2.62, 2.92, 0.5, FRAME); for (const t of [7.55, 9.35]) for (const y of [1.3, 1.65, 2.0]) h.box(t - 0.16, t + 0.16, y, y + 0.16, 0.05, SILL); }},
};

export const rows1920to1939: Design[] = [
  dike('dike-dark', '0363100012063420', false), dike('dike-dark-dormer', '0363100012062170', true), arched('dike-arched-door', '0363100012111388', false), arched('dike-arched-door-dormer', '0363100012134959', true), spiked, bent,
  stairGlass, atticLights, canted('zwijger-canted-bay', '0363100012099392', true), canted('zwijger-three-windows', '0363100012067779', false), green,
  parnassus('parnassus-red', '0363100012067957', true), parnassus('parnassus-brown', '0363100012135800', false), scalloped, mast, ovalLight, hall,
];
