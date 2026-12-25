import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {disc, poly, put, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type P2, type Win} from './hand-block-kit';
import {faceWindow, front, line, windowKinds, type Line} from './canal-monument-row-kit';
import {gableFace, type V2} from './canal-gables';
import {archBand, at, doorLeaf, quayRow, ribbon, shopBay, urn, type RowSource} from './quay-row-kit';
import {hipBoxes, lump, prisms, raiseBoxes} from './hip-block-kit';
import {stripedAwningOn} from './striped-awning-kit';
import source from './vijzelgracht-51-63-footprints.json';

/**
 * Vijzelgracht 51-63 (monument row Vijzelgracht, 2026-12-23): the south end of the east side, 30 m up to the Lijnbaansgracht, with live
 * shops on the street floor (David's yes of 23 December 2026). Measured on rectified panoramas from the middle of the street
 * (b_20241203_1333_Track15, December 2024, 8 to 13 m off), the side walls on Track11. From the left:
 *  - 51-55: a cream concrete office of 1990, four rows of deep windows in pairs over a glazed shop floor between grey piers;
 *  - 59: orange brick with red corner blocks, windows in threes, a red and white awning;
 *  - 61: brown brick under one big arch, a white three-sided oriel with a balcony on top;
 *  - 63: neo-renaissance in dark brick and sandstone, a scrolled gable, cafe arches under green hoods, its side wall drawn in full.
 * Rear walls are inferred.
 */
const C = {office: 'ochre', h59: 'red', block: 'pink', h61: 'brick', h63: 'bronze', sand: 'sandstone', stripe: 'gold', green: 'green', pier: 'greyBrick', wood: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), X = [0, 17.52, 21.83, 25.9, 30.42];
const ROWS: V2[] = [[6.8, 8.24], [9.86, 11.3], [12.92, 14.38], [15.98, 17.4]];

export function buildVijzelgracht5163(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [-5.18, -7.592], [-11.78, 22.108]), z: [number, number, number, number] = [0, 0, 0, 0], m = (x: number, y: number): P2 => [Math.round((x + 12.82) * 1000) / 1000, Math.round((y - 67.892) * 1000) / 1000];
  const north = m(-8.7, 61.32), south = m(-13.42, 91.3), solid = prisms([{ring: [P(X[0], 0), P(X[1], 0), P(X[1], -13.4), P(9.0, -13.4), north], y: 18.1}, {ring: [P(X[3], 0), P(X[4], 0), south, P(X[3], -11.0)], y: 11.95}]), boxes = hipBoxes(P, [{s: [X[1], X[2]], d: [0, -11.7], levels: [{y: 12.45, in: z}]}, {s: [X[2], X[3]], d: [0, -11.2], levels: [{y: 13.75, in: z}]}]);
  const shell = {surfaces: [...solid.surfaces, ...boxes.surfaces], pands: [...solid.pands, ...boxes.pands.map(v => v + 2)], rings: [...solid.rings, ...boxes.rings]};
  const L = (i: number) => line(P(X[i], 0), P(X[i + 1], 0)), S = (t: BuildingTools, F: FR) => (s: number, y: number, w: number, h: number, d: number, c: Col, out = 0) => slab(t, F.f, s, y, w, h, d, c, out);

  // ---- 51-55: one front and the same on the north side
  const office = (tag: string, l: Line, cols: number[], piers: number[], ground: Win[], signs: V2[]) => { const w = cols.flatMap(c => ROWS.map(y => at(c, 0.82, y, {...SASHD(1, 1), depth: 0.34} as Win['o']))); return front(tag, l, [[5.3, C.dark], [99, C.office]], [...w, ...ground], (t, F) => {
    const s = S(t, F); for (const y of [6.7, 8.3, 9.76, 11.36, 12.84, 14.44, 15.9, 17.46]) longBand(t, F, 0, F.len, y, y + 0.035, 0.09, C.hard); for (const c of cols) for (const g of [-1, 1]) s(c + g * 0.47, 5.34, 0.03, 12.9, 0.045, C.hard);
    longBand(t, F, 0, F.len, 5.14, 5.4, 0.1, C.office); longBand(t, F, 0, F.len, 17.95, 18.4, 0.08, C.office); longBand(t, F, 0, F.len, 0, 0.36, 0.05, C.hard);
    for (const p of piers) s(p, 0.02, 0.32, 5.12, 0.16, C.pier); for (let k = 0; k + 1 < piers.length; k++) { const a = piers[k] + 0.16, e = piers[k + 1] - 0.16, c = (a + e) / 2; s(c, 3.24, e - a, 0.1, 0.09, C.iron); s(c, 2.66, e - a, 0.09, 0.12, C.iron); for (const q of [1, 2]) s(a + (e - a) * q / 3, 3.3, 0.07, 1.84, 0.09, C.iron); for (const q of [0, 1, 2]) s(a + (e - a) * (q + 0.5) / 3, 3.4, (e - a) / 3 - 0.12, 1.68, 0.05, C.slate); }
    for (const [q, wd] of signs) s(q, 2.78, wd, 0.42, 0.13, C.green);
  }); };
  const cols = [0.98, 2.33, 3.44, 4.74, 5.84, 7.18, 8.28, 9.4, 10.5, 11.84, 12.94, 14.24, 15.34, 16.64], piers = [0.24, 2.62, 5.02, 7.42, 9.82, 12.24, 14.62, 17.3];
  const f51 = office('s300a', L(0), cols, piers, piers.slice(0, -1).flatMap((p, k): Win[] => (k === 2 || k === 5 ? [at(p + 1.2, 1.5, [0.12, 2.56], DOORD(2.2))] : [shopBay(p + 0.26, piers[k + 1] - 0.26, [0.42, 2.6], [2.8, 3.18], 0.14)])), [[2.62, 4.4]]);
  const LN = line(north, P(X[0], 0)), n51 = office('n20a', LN, [2.1, 3.36, 4.42, 5.76, 6.84, 8.18].map(v => v * LN.L / 8.8), [0.22, 3.95, 6.2, LN.L - 0.2], [at(1.6, 1.3, [0.12, 2.56], DOORD(2.2)), shopBay(4.2, 5.95, [0.42, 2.6]), shopBay(6.45, LN.L - 0.45, [0.42, 2.6])], [[5.1, 1.9]]);

  // ---- 59
  const w59 = [at(2.0, 2.34, [6.72, 8.18], SASH(3, 1)), at(2.0, 2.34, [9.44, 10.94], SASH(3, 1)), at(2.0, 1.52, [4.0, 5.5], SASH(2, 1))];
  // the awning hangs high (its valance ends near 2.6 m), the name is on the glass under it
  const f59 = front('s300b', L(1), [[3.5, C.white], [99, C.h59]], [...w59, shopBay(0.55, 1.5, [0.5, 2.32]), at(2.02, 0.76, [0.12, 2.3], SASH(1, 1)), shopBay(2.55, 3.5, [0.5, 2.32])], (t, F) => {
    const s = S(t, F); for (const w of w59) { s(w.s, w.y[0] - 0.1, w.w + 0.24, 0.1, 0.12, C.iron); s(w.s, w.y[1], w.w + 0.12, 0.07, 0.07, C.white); const n = w.w > 2 ? 3 : 2; for (let k = 0; k < n; k++) if (n === 2 || k === 1) s(w.s + (k - (n - 1) / 2) * w.w / n, w.y[1] - 0.3, w.w / n - 0.18, 0.24, 0.05, C.block, -0.12); }
    for (const [q, w] of [[0.26, 0.46], [F.len - 0.42, 0.46]] as V2[]) for (let k = 0; k < 14; k++) s(q, 3.96 + k * 0.62, w, 0.3, 0.035, C.block); longBand(t, F, 0.4, F.len - 0.4, 11.72, 11.84, 0.12, C.block); for (const q of [0.62, 2.04, 3.46]) s(q, 11.9, 0.3, 0.36, 0.05, C.dark); longBand(t, F, 0, F.len, 12.42, 12.62, 0.16, C.h61); drawHoistBeam(t, F, 2.0, 12.72, {c: C.block, reach: 1.4, out: 0.06});
    s(2.12, 3.2, 3.68, 0.14, 0.15, C.white);
    stripedAwningOn(t, F.f, {head: [[0.3, 0.12], [3.95, 0.12]], yHead: 3.26, drop: 0.5, proj: 1.5, stripe: 0.24, valance: 0.24, scallop: 0.12, cheeks: true, colours: [C.stripe, C.white]}); for (const q of [0.3, F.len - 0.46]) { s(q, 0.5, 0.34, 1.6, 0.06, C.stripe); for (let k = 0; k < 4; k++) lump(t, F, q, 0.75 + k * 0.38, 0.12, 0.09, 0.05, C.white, 0.06); } for (const q of [1.58, 2.48]) s(q, 0.04, 0.1, 2.4, 0.08, C.white); longBand(t, F, 0, F.len, 3.4, 3.54, 0.18, C.white);
  });

  // ---- 61
  const a1 = 2.06, f61 = front('s300c', L(2), [[4.34, C.iron], [99, C.h61]], [at(a1, 2.7, [11.2, 13.1], SASH(3, 2), {head: {spring: 12.44, segmental: true}} as Partial<Win>), shopBay(0.4, 2.8, [0.8, 2.86], [3.96, 4.22]), at(3.36, 0.86, [0.12, 3.7], DOORD(2.4))], (t, F) => {
    const s = S(t, F); for (const g of [-1, 1]) s(a1 + g * 1.82, 4.6, 0.4, 9.2, 0.1, C.h61); for (let k = 0; k < 3; k++) archBand(t, F, a1, 12.5 + k * 0.2, 3.0 + k * 0.1, 0.72, k % 2 ? C.h61 : C.h63, 0.18, 0.1 + 0.03 * k); s(a1, 13.46, F.len - 0.05, 0.44, 0.12, C.h61); ribbon(t, F, [[0, 13.74], [a1, 13.98], [F.len, 13.74]], 0.14, 0.34, C.h63, -0.12);
    // the oriel: a white box with canted cheeks, windows on three sides
    const plan: V2[] = [[-1.4, 0], [-0.76, 0.62], [0.76, 0.62], [1.4, 0]], box = (y0: number, y1: number, k: number, c: Col) => { const sh = new T.Shape(plan.map(([x, d]) => new T.Vector2(x * k, -d * k))); const g = new T.ExtrudeGeometry(sh, {depth: y1 - y0, bevelEnabled: false}); g.rotateX(-Math.PI / 2); put(t, F.f, g, a1, y0, 0, c); };
    box(4.78, 11.0, 1, C.white); box(4.46, 4.78, 0.9, C.hard); box(10.96, 11.16, 1.08, C.white); box(7.5, 7.6, 1.05, C.white); box(5.1, 5.2, 1.04, C.white);
    for (const [y0, y1] of [[5.36, 7.36], [8.8, 10.6]] as V2[]) { faceWindow(t, F, a1, y0, 1.24, y1 - y0 - 0.16, 0.62, {frame: C.frame, dark: C.dark}); s(a1, y0 + (y1 - y0) * 0.68, 1.3, 0.1, 0.16, C.white, 0.62); s(a1, y0, 0.12, (y1 - y0) * 0.7, 0.16, C.white, 0.62);
      for (const g of [-1, 1]) { const ang = Math.atan2(0.62, 0.64), mid: P2 = [F.f.origin[0] + F.f.tangent[0] * (a1 + g * 1.08) + F.f.n[0] * 0.31, F.f.origin[1] + F.f.tangent[1] * (a1 + g * 1.08) + F.f.n[1] * 0.31], ca = Math.cos(ang), sa = Math.sin(ang), n: P2 = [F.f.n[0] * ca + F.f.tangent[0] * g * sa, F.f.n[1] * ca + F.f.tangent[1] * g * sa], u: P2 = [F.f.tangent[0] * ca - F.f.n[0] * g * sa, F.f.tangent[1] * ca - F.f.n[1] * g * sa], f = {...F.f, origin: mid, n, tangent: u}; slab(t, f, 0, y0, 0.66, y1 - y0, 0.05, C.frame, 0); slab(t, f, 0, y0 + 0.08, 0.52, y1 - y0 - 0.16, 0.1, C.dark, 0); slab(t, f, 0, y0 + (y1 - y0) * 0.68, 0.6, 0.08, 0.15, C.white, 0); } }
    // the balcony on it
    s(a1, 12.1, 2.5, 0.06, 0.06, C.white, 0.66); s(a1, 11.24, 2.5, 0.05, 0.05, C.white, 0.66); for (let k = 0; k < 17; k++) s(a1 - 1.2 + k * 0.15, 11.2, 0.04, 0.92, 0.04, C.white, 0.67); for (const g of [-1, 1]) { s(a1 + g * 1.24, 12.1, 0.06, 0.06, 0.7, C.white, 0); for (let k = 1; k < 5; k++) s(a1 + g * 1.24, 11.16, 0.04, 0.94, 0.04, C.white, k * 0.14); } drawHoistBeam(t, F, a1, 13.9, {c: C.iron, reach: 1.1, out: 0.06});
    // the shop
    longBand(t, F, 0, F.len, 4.3, 4.44, 0.24, C.iron); for (const q of [0.34, 2.86]) s(q, 0.7, 0.1, 3.16, 0.1, C.white); for (const y of [0.68, 2.9, 3.82]) s(1.6, y, 2.6, 0.09, 0.11, C.white); s(1.6, 2.99, 2.42, 0.83, 0.05, C.dark); s(1.6, 3.18, 1.9, 0.34, 0.06, C.green, 0.05); s(1.6, 0.1, 2.5, 0.56, 0.08, C.hard); doorLeaf(t, F, at(3.36, 0.86, [0.12, 3.7], DOORD(2.4)), C.white);
  });

  // ---- 63: parts both fronts share
  const Y3: V2[] = [[5.02, 7.0], [8.62, 10.52]], tri = (c: number): Win[] => Y3.flatMap(y => [at(c - 0.98, 0.44, y, SASHD(1, 2)), at(c, 1.02, y, SASHD(2, 2)), at(c + 0.98, 0.44, y, SASHD(1, 2))]), one = (c: number, w: number): Win[] => Y3.map(y => at(c, w, y, SASHD(2, 2)));
  const storeys = (t: BuildingTools, F: FR, gaps: V2[]) => { const s = S(t, F); for (const [a, e] of gaps) for (const y of [5.5, 6.55, 7.6, 9.1, 10.2]) s((a + e) / 2, y, e - a, 0.2, 0.05, C.sand); for (const [y, h, d] of [[4.02, 0.1, 0.14], [4.62, 0.14, 0.18], [4.88, 0.1, 0.12], [7.3, 0.12, 0.14], [8.36, 0.16, 0.18], [10.86, 0.14, 0.14], [11.4, 0.14, 0.26], [11.54, 0.16, 0.44], [11.7, 0.26, 0.6]] as V3[]) longBand(t, F, 0, F.len, y, y + h, d, C.sand); longBand(t, F, 0, F.len, 4.12, 4.62, 0.05, C.wood); const n = Math.round(F.len / 0.34); for (let k = 0; k < n; k++) for (const g of [-1, 1]) lump(t, F, (k + 0.5) * F.len / n, 4.37, 0.2, 0.03, 0.05, C.sand, 0.05, g * 0.8); };
  /** stone round one window bay from the first sill to the cornice, a panel with little arches between the floors */
  const bay = (t: BuildingTools, F: FR, c: number, posts: number[], w: number) => { const s = S(t, F); for (const p of posts) { s(c + p, 5.0, 0.17, 2.2, 0.14, C.sand); s(c + p, 8.6, 0.17, 2.1, 0.14, C.sand); for (const y of [6.86, 10.4, 11.0]) s(c + p, y, 0.23, 0.22, 0.24, C.sand); } for (const y of [7.04, 10.56]) s(c, y, w, 0.22, 0.12, C.sand); s(c, 7.46, w, 0.9, 0.06, C.sand); const n = Math.max(3, Math.round(w / 0.36)); for (let k = 0; k < n; k++) { const q = c - w / 2 + (k + 0.5) * w / n; s(q, 7.52, w / n - 0.14, 0.5, 0.05, C.wood, 0.06); lump(t, F, q, 8.02, w / n / 2 - 0.07, 0.14, 0.05, C.wood, 0.06); s(q + w / n / 2, 7.9, 0.09, 0.42, 0.2, C.sand); } for (let k = 0; k < n; k++) s(c - w / 2 + (k + 0.5) * w / n, 11.06, 0.12, 0.32, 0.18, C.sand); };
  /** a cafe arch, `r` half as wide, with its green hood */
  const arch = (t: BuildingTools, F: FR, c: number, r: number, spring: number) => { const s = S(t, F); poly(t, F.f, c, spring, Array.from({length: 15}, (_, k): V2 => [(r - 0.05) * Math.cos(k * Math.PI / 14), (r - 0.05) * Math.sin(k * Math.PI / 14)]), 0.05, C.dark, 0); archBand(t, F, c, spring, 2 * r + 0.16, r + 0.08, C.sand, 0.28, 0.16); lump(t, F, c, spring + r + 0.12, 0.16, 0.24, 0.26, C.sand); for (const g of [-1, 1]) { s(c + g * (r + 0.13), 0.05, 0.3, spring - 0.05, 0.16, C.sand); s(c + g * (r + 0.13), 0.05, 0.36, 0.7, 0.2, C.hard); }
    const dome = new T.SphereGeometry(1, 14, 6, 0, Math.PI, 0, Math.PI / 2).scale(r + 0.02, r + 0.04, 1.15); put(t, F.f, dome, c, spring - 0.02, 0.06, C.green); const under = new T.CircleGeometry(1, 14, 0, Math.PI).rotateX(Math.PI / 2).scale(r, 1, 1.13); put(t, F.f, under, c, spring - 0.01, 0.07, C.green); };
  const c3 = 2.2, w3 = tri(c3), f63 = front('s300d', L(3), [[4.02, C.h63], [99, C.h63]], [...w3, at(c3, 2.72, [0.75, 2.16], SASHD(2, 1))], (t, F) => {
    const s = S(t, F); storeys(t, F, [[0, 0.68], [3.74, F.len]]); bay(t, F, c3, [-1.32, -0.63, 0.63, 1.32], 2.8); arch(t, F, c3, 1.44, 2.24); s(c3, 0.05, 2.76, 0.68, 0.12, C.hard); for (const q of [-0.5, 0.5]) s(c3 + q, 0.75, 0.09, 1.45, 0.07, C.wood); s(c3, 0.86, 3.0, 0.07, 0.6, C.wood, 0.2);
    // the gable: scrolls, a cross window, a small temple on top
    const e: V2[] = [[1.6, 11.98], [1.6, 12.5], [1.52, 12.95], [1.28, 13.35], [0.96, 13.6], [0.84, 13.9], [0.8, 14.5]];
    gableFace(t, F.f, [...e.map(([x, y]): V2 => [c3 + x, y]), ...e.slice().reverse().map(([x, y]): V2 => [c3 - x, y])], 0.45, C.h63, 0.06, [{s: c3, w: 0.96, y: [12.36, 13.92], cols: 2, rows: 2, frame: C.frame, depth: 0.08, ring: {w: 0.16, c: C.sand}}]);
    for (const g of [-1, 1]) { const r = e.slice(1).map(([x, y]): V2 => [c3 + g * x, y]); ribbon(t, F, g > 0 ? r.reverse() : r, 0.13, 0.56, C.sand, -0.46); disc(t, F.f, c3 + g * 1.18, 12.72, 0.24, 0.12, C.sand, 0.04); disc(t, F.f, c3 + g * 1.18, 12.72, 0.13, 0.05, C.h63, 0.16); s(c3 + g * 0.72, 12.0, 0.2, 2.46, 0.14, C.sand, 0.06); urn(t, F, c3 + g * 1.98, 12.0, 1.0, 0.16, C.sand, 0.1); s(c3 + g * 0.6, 15.9, 0.12, 0.46, 0.12, C.sand, -0.1); }
    s(c3, 14.42, 2.0, 0.14, 0.66, C.sand, -0.46); s(c3, 14.56, 2.24, 0.14, 0.78, C.sand, -0.5); s(c3, 14.7, 0.96, 1.02, 0.4, C.sand, -0.36); disc(t, F.f, c3, 15.16, 0.24, 0.05, C.h63, 0.04); s(c3, 15.7, 1.3, 0.16, 0.62, C.sand, -0.44); poly(t, F.f, c3, 15.86, [[-0.4, 0], [0.4, 0], [0.12, 0.34], [0, 0.62], [-0.12, 0.34]], 0.2, C.sand, -0.2); drawHoistBeam(t, F, c3 + 0.1, 14.2, {c: C.iron, reach: 1.1, out: 0.1});
    // the slate turret at the left end, a lamp and a hanging sign at the right
    for (let k = 0; k < 6; k++) s(0.5, 11.96 + k * 0.42, 0.92 - k * 0.15, 0.44, 0.92 - k * 0.15, C.slate, -1.0 + k * 0.075); s(0.5, 14.4, 0.05, 0.9, 0.05, C.iron, -0.56); lump(t, F, 0.5, 14.9, 0.09, 0.09, 0.09, C.iron, -0.58); s(3.96, 5.4, 0.1, 0.05, 0.5, C.iron); poly(t, F.f, 3.96, 5.1, Array.from({length: 12}, (_, k): V2 => [0.17 * Math.cos(k * Math.PI / 6), 0.5 * Math.sin(k * Math.PI / 6)]), 0.12, C.green, 0.4);
  });
  const LS = line(P(X[4], 0), south), k3 = LS.L / 11.25, wS = [...one(1.2 * k3, 1.4), ...one(6.7 * k3, 1.24), ...one(10.2 * k3, 0.76)], doors = [at(4.95 * k3, 1.0, [0.5, 3.1], SASHD(1, 2)), at(8.55 * k3, 0.94, [0.12, 3.1], DOORD(2.3)), at(10.45 * k3, 0.86, [0.12, 3.1], DOORD(2.3))];
  const side = front('s30a', LS, [[99, C.h63]], [...wS, ...doors, at(1.85, 2.72, [0.75, 2.16], SASHD(2, 1))], (t, F) => {
    const s = S(t, F), [p1, p2, p3] = [1.2, 6.7, 10.2].map(v => v * k3); storeys(t, F, [[3.2, p2 - 0.8], [p2 + 0.8, p3 - 0.6], [p3 + 0.6, F.len]]); bay(t, F, p1, [-0.82, 0.82], 1.8); bay(t, F, p2, [-0.74, 0.74], 1.64); bay(t, F, p3, [-0.5, 0.5], 1.16); arch(t, F, 1.85, 1.44, 2.24); s(1.85, 0.05, 2.76, 0.68, 0.12, C.hard); for (const q of [-0.5, 0.5]) s(1.85 + q, 0.75, 0.09, 1.45, 0.07, C.wood);
    for (const y of [5.5, 9.1]) disc(t, F.f, 2.56, y + 1.2, 0.34, 0.09, C.sand, 0.02); s(3.0, 4.9, 0.28, 6.8, 0.16, C.sand); longBand(t, F, 3.5, F.len, 0.03, 0.44, 0.09, C.hard); for (const d of doors.slice(1)) doorLeaf(t, F, d, C.wood); for (const d of doors) { for (const g of [-1, 1]) s(d.s + g * (d.w / 2 + 0.07), d.y[0], 0.13, d.y[1] - d.y[0], 0.08, C.sand); s(d.s, d.y[1], d.w + 0.4, 0.2, 0.12, C.sand); } for (const y of [1.0, 1.7, 2.4]) s(6.75 * k3, y, 1.7, 0.14, 0.05, C.sand); for (const q of [-0.3, 0.3]) for (const y of [2.62, 3.2]) s(6.75 * k3 + q, y, 0.44, 0.5, 0.06, C.white);
    stripedAwningOn(t, F.f, {head: [[4.2, 0.12], [9.6, 0.12]], yHead: 3.96, drop: 0.7, proj: 1.3, stripe: 0.6, valance: 0.24, scallop: 0, cheeks: true, colours: [C.green, C.green]});
    // dormers and pinnacles on the edge
    for (const [q, w] of [[p2, 1.5], [p3, 1.1]] as V2[]) { s(q, 11.96, w, 0.9, 0.7, C.sand, -0.7); s(q, 12.06, w - 0.5, 0.66, 0.05, C.dark, 0); poly(t, F.f, q, 12.86, [[-w * 0.6, 0], [w * 0.6, 0], [0, 0.6]], 0.8, C.sand, -0.74); for (const g of [-1, 1]) urn(t, F, q + g * (w / 2 + 0.14), 11.98, 0.9, 0.12, C.sand, 0.1); } urn(t, F, 3.0, 11.98, 1.2, 0.16, C.sand, 0.12);
  });
  const N0 = L(0).N;
  raiseBoxes(b, raw, shell, [f51, n51, f59, f61, f63, side], {wall: C.office, roof: C.slate, ledge: C.hard, frame: C.frame, walls: [C.office, C.h63, C.h59, C.h61]}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
}
type V3 = [number, number, number];
