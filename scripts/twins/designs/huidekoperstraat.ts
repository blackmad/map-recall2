/** Huidekoperstraat 4 to 18 (1870): one wide brown house, a white bay of piers up its middle, with a pointed or a round hoist gable. */
import {archPoints, FRAME, IRON, PLINTH, PUI, rect, SLATE, WALL, WHITE, type Design, type House, type Pt} from '../house.ts';

const M = 4.15, SIDE = [M - 2.9, M + 2.9], S: Pt[] = [[4.72, 6.55], [7.52, 9.3], [10.35, 12.05]], P: Pt[] = [[2.8, 3.3], [4.98, 5.46]];
/** The bay: two white piers with ledges, a window between them on every floor, a double door below. */
const bay = (h: House, square: boolean) => {
  for (const [a, z] of P) { h.box(a, z, 0.6, 14.1, 0.1, WHITE); for (const y of [4.55, 7.4, 10.35, 13.35]) h.box(a - 0.05, z + 0.05, y, y + 0.14, 0.17, WHITE); }
  for (const [sill, head] of S) {
    h.win([M], 0.8, sill + 0.05, head, square ? {bare: true} : {rise: 0.1, gap: 0, th: 0.05});
    for (const s of [-1, 1]) { const x = M + s * 0.49; h.box(x - 0.09, x + 0.09, sill - 0.1, head + 0.1, 0.06, WHITE); }
    if (square) h.box(M - 0.6, M + 0.6, head + 0.08, head + 0.28, 0.09, WHITE); else h.arch(M, 0.98, head + 0.08, head + 0.26, WHITE, 0.14);
    h.box(3.3, 4.98, sill - 0.2, sill - 0.04, 0.12, WHITE);
  }
};
/** The gable that carries the hoist: brick between white cheeks under a projecting white roof. */
const hoist = (h: House, round: boolean) => {
  const a = M - 0.95, z = M + 0.95, w = rect(M - 0.29, M + 0.29, 13.95, 15.05), cut = rect(M - 0.29, M + 0.29, 13.95, 14.449), y1 = round ? 15.5 : 15.55;
  h.p.slab([[a, 13.1], [z, 13.1], [z, y1], ...(round ? archPoints(M, 1.9, y1, y1 + 0.9).reverse() : [[M, y1 + 0.5] as Pt]), [a, y1]], -0.3, 0.06, WALL, [w]);
  h.hole(cut); h.p.face(w, [], -0.1, 'glass'); h.p.slab(rect(M - 0.29, M + 0.29, 13.95, 15.05), -0.06, 0.09, FRAME, [rect(M - 0.2, M - 0.025, 14.05, 14.95), rect(M + 0.025, M + 0.2, 14.05, 14.95)]);
  for (const s of [-1, 1]) { const x = M + s * 0.95, v: [number, number, number][] = [[x, 13.8, -2.6], [x, 13.8, 0.06], [x, y1, 0.06], [x, y1, -2.6]]; h.p.quad(...((s < 0 ? v : v.reverse()) as [typeof v[0], typeof v[0], typeof v[0], typeof v[0]]), WHITE); h.box(Math.min(x, x + s * 0.4), Math.max(x, x + s * 0.4), y1 - 0.12, y1 + 0.08, 0.55, WHITE, -0.3); }
  const o: Pt[] = round ? archPoints(M, 2.3, y1 + 0.05, y1 + 1.12) : [[M - 1.35, y1 + 0.08], [M, y1 + 0.72], [M + 1.35, y1 + 0.08]], i: Pt[] = round ? archPoints(M, 1.75, y1 + 0.05, y1 + 0.82) : [[M - 1.35, y1 - 0.14], [M, y1 + 0.46], [M + 1.35, y1 - 0.14]];
  for (let k = 0; k + 1 < o.length; k++) { h.p.slab([i[k], i[k + 1], o[k + 1], o[k]], -0.3, 0.6, WHITE); h.p.quad([...o[k], 0.6], [...o[k + 1], 0.6], [...o[k + 1], -2.6], [...o[k], -2.6], SLATE); }
  h.p.box(M - 0.07, M + 0.07, y1 + 0.12, y1 + 0.28, 0, 1.0, IRON);
};
const make = (id: string, from: string, round: boolean): Design => ({
  id, from, W: 9.55, left: M - 4.78, base: 0.75, e: 14.45, deep: 14, roof: [1.0, 2.6], tints: {brick: '#57494a', greyBrick: '#463a3b', white: '#d5d1c2', ochre: '#dad6c8'},
  draw: h => {
    for (const [sill, head] of S) h.win(SIDE, 1.14, sill, head, {rise: 0.13, gap: 0, th: 0.12, key: true, post: true});
    bay(h, !round); hoist(h, round);
    for (const [l, r] of [[h.l, 2.55], [5.72, h.r]] as Pt[]) h.cornice(13.1, {l, r, out: 0.5});
    for (const [l, r] of [[2.5, 3.25], [5.05, 5.8]] as Pt[]) h.cornice(13.95, {l, r, out: 0.68, e: 14.75});
  },
  grounds: {door: h => {
    h.win(SIDE, 1.14, 1.8, 3.6, {rise: 0.13, gap: 0, th: 0.12, key: true, post: true});
    h.door(M - 0.82, M + 0.82, 0.85, 3.78, {light: 0.7}); h.box(M - 0.02, M + 0.02, 0.9, 3.05, -0.13, IRON, -0.2);
    h.p.slab(rect(3.3, 4.98, 0.6, 4.6), 0, 0.05, PUI, [rect(M - 0.82, M + 0.82, 0.61, 3.78)]); h.box(2.75, 5.5, 4.6, 4.72, 0.2, WHITE);
    for (const [a, z] of P) h.box(a - 0.04, z + 0.04, 3.7, 4.5, 0.24, WHITE);
    h.box(h.l, M - 0.82, 0, 0.95, 0.04, PLINTH); h.box(M + 0.82, h.r, 0, 0.95, 0.04, PLINTH);
  }},
});
export const huidekoperstraat: Design[] = [make('white-bay-pointed', 'Huidekoperstraat 6', false), make('white-bay-round', 'Huidekoperstraat 10', true)];
