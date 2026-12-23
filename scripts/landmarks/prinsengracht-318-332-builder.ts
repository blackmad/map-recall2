import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {houseShells, mansardPerPand} from './canal-ensemble-kit';
import {stoop, stoopFront} from './canal-front-kit';
import {Bow, Front, outline, rect, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';
import {bellCrestOutline} from './shell-gable-fit';
import source from './prinsengracht-318-332-footprints.json';

/**
 * Prinsengracht 318-332 and Looiersgracht 2-4 and 10: nine BAG panden round the Looiersgracht corner. 326 lies between them and is
 * not part of this model (the building tiles draw it). Outlines BAG, roof heights 3DBAG; fronts read from Gemeente Amsterdam
 * panoramas (CC BY 4.0): recording_2025-06-16_04-42-37_03412/_03413/_03415 (corner and row), _02342/_02339/_02336/_02333/_02331 (close by),
 * TMX7316010203-001974_pano_0000_000765/_000767/_000768 (January 2021 from the water, leaf-off),
 * b_20241121_1354_Track03_Sphere_00247 and TMX7316010203-001900_pano_0004_000784 (Looiersgracht).
 *
 *  - 332 (H.J. Zwaans 1912): light brown brick with yellow courses, a rounded corner over a wrap-round shop front, arched windows with
 *    small-paned cream top lights, two balconies, the blind panel under the 1912 stone, red-tiled mansard, brick gable dormer.
 *  - 330 (the hotel's middle house; recording_2025-06-16_04-42-37_03412/_02336/_02337): white painted brick under a bracketed cornice, three
 *    windows a floor with segment heads, slate front slope with a white scrolled dormer between two roof lights, dark green shop front.
 *  - 328 (B.H. and H. Koolhaas 1910): white painted brick, a two-storey bow with a balcony on it, the attic front with its curved top,
 *    the shop with its timber transom, the red awning of the hotel door.
 *  - 324 neck gable, 322 and 320 bell gables, 318 straight cornice: brown brick, white window frames with dark sashes, white ground fronts.
 *  - Looiersgracht 2-4 (raised half-round cornice, two doors on a low stoop) and 10 (white garage front, attic lights in the frieze).
 */
type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRings: number[][][]; surfacePand: number[]};
type Pt3 = [number, number, number];
const REVEAL = 0.2;

/** A profile of [out, height] points run along a chain of ground points with mitred corners, ends closed. */
function sweep(b: BuildingTools, line: P2[], profile: P2[], c: Col, open = false) {
  const n = line.slice(1).map((q, i) => { const p = line[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / L, (q[0] - p[0]) / L] as P2; });
  const off = line.map((_, i) => { const a = n[Math.max(0, i - 1)], e = n[Math.min(n.length - 1, i)], k = 1 + a[0] * e[0] + a[1] * e[1]; return [(a[0] + e[0]) / k, (a[1] + e[1]) / k] as P2; });
  const at = (i: number, [o, y]: P2): Pt3 => [line[i][0] + off[i][0] * o, y, line[i][1] + off[i][1] * o], f: number[] = [];
  const tri = (...v: Pt3[]) => v.forEach(p => f.push(...p));
  profile.forEach((p, k) => {
    if (open && k === profile.length - 1) return;
    const q = profile[(k + 1) % profile.length]; if (p[0] < 0 && q[0] < 0 && !open) return;
    for (let i = 1; i < line.length; i++) { const A = at(i - 1, p), B = at(i, p), C = at(i, q), D = at(i - 1, q); tri(A, B, C); tri(A, C, D); }
  });
  if (!open) for (const k of T.ShapeUtils.triangulateShape(profile.map(p => new T.Vector2(...p)), [])) {
    tri(...k.map(i => at(0, profile[i]))); tri(...[...k].reverse().map(i => at(line.length - 1, profile[i])));
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); b.add(g, c);
}
const block = (o0: number, o1: number, y0: number, y1: number): P2[] => [[o0, y0], [o1, y0], [o1, y1], [o0, y1]];
/** A cornice: bed mould, corona and fillet, running `back` over the wall's top. */
const corniceProfile = (y0: number, y1: number, out: number, back = 0.3): P2[] =>
  [[0, y0], [out * 0.35, y0], [out * 0.45, y0 + (y1 - y0) * 0.35], [out * 0.9, y0 + (y1 - y0) * 0.5], [out, y0 + (y1 - y0) * 0.7], [out, y1], [-back, y1]];

/** Seven-stroke digits for the 1912 stone. */
const DIGIT: Record<string, P2[][]> = {'1': [[[0.5, 0], [0.5, 1]], [[0.2, 0.75], [0.5, 1]]], '9': [[[1, 0.5], [0, 0.5], [0, 1], [1, 1], [1, 0.25], [0.7, 0], [0.1, 0]]], '2': [[[0, 0.8], [0.2, 1], [0.8, 1], [1, 0.75], [0, 0], [1, 0]]]};

export function buildPrinsengracht318332(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as Src, rings = raw.nativeRings;
  const feet = raw.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  // Prinsengracht fronts from the south end north, Looiersgracht fronts from the west end east (left to right for the viewer)
  const F = {
    f318: new Front(b, [6.76, 4.3], [7.25, -1.48]), f320: new Front(b, [6.34, 9.9], [6.76, 4.3]), f322: new Front(b, [5.96, 15.58], [6.34, 9.9]),
    f324: new Front(b, [5.47, 21.51], [5.96, 15.58]), f328: new Front(b, [4.85, 33.21], [5.23, 27.02]), f330: new Front(b, [4.43, 38.91], [4.85, 33.21]), f332e: new Front(b, [4.1, 44.34], [4.43, 38.91]),
    f10: new Front(b, [-13.11, 54.26], [-8.08, 51.56]), f24: new Front(b, [-8.13, 51.48], [-4.3, 49.29]), f332s: new Front(b, [-4.26, 49.36], [3.44, 45.36]),
  };
  const {f318, f320, f322, f324, f328, f330, f332e, f332s, f10, f24} = F;
  const normal = (f: Front): P2 => { const o = f.at(0, 1); return [o[0] - f.a[0], o[1] - f.a[1]]; };
  const frame = (f: Front) => ({origin: f.a, tangent: [(f.e[0] - f.a[0]) / f.len, (f.e[1] - f.a[1]) / f.len] as P2, n: normal(f)});

  // --- shells: side and rear walls, roofs ---------------------------------------------------------------------------------------------
  const looier = {a: f24.a, n: normal(f24)};
  const turn = rings[5].reduce((m, p, i) => { const q = rings[5][(i + 1) % rings[5].length]; return m + p[0] * q[1] - q[0] * p[1]; }, 0), lot = (turn < 0 ? [...rings[5]] : [...rings[5]].reverse()).map(p => [p[0], p[1]] as P2), box5: Surface[] = [{type: 'RoofSurface', rings: [lot.map(p => [p[0], 12, p[1]])]}, ...lot.map((p, i) => { const q = lot[(i + 1) % lot.length]; return {type: 'WallSurface', rings: [[[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 12, q[1]], [p[0], 12, p[1]]]]}; })];
  const kept = feet.map((s, i) => ({s, p: raw.surfacePand[i]})).filter(k => k.p !== 5);
  const shells = houseShells([...kept.map(k => k.s), ...box5], [...kept.map(k => k.p), ...box5.map(() => 5)], rings, {a: f318.a, n: normal(f318)}, {
    0: {depth: 13, eaves: 14.4, ridge: 17.3, run: 3.2, rear: 12},
    1: {depth: 12, eaves: 9.6, ridge: 12.8, across: true, rear: 9},
    2: {depth: 13, eaves: 13.0, ridge: 15.0, across: true, rear: 12},
    3: {depth: 13, eaves: 13.4, ridge: 16.0, across: true, rear: 12},
    4: {depth: 14, eaves: 14.4, ridge: 16.25, run: 1.3, backEaves: 16.25, rear: 12},
    6: {street: looier, depth: 10, eaves: 12.2, ridge: 14.0, run: 2.5, rear: 9},
    7: {street: looier, depth: 10, eaves: 12.2, ridge: 14.4, run: 2.5, rear: 7.9},
    8: {depth: 11, eaves: 10.1, ridge: 13.2, run: 1.5, backEaves: 13.2, rear: 9},
  });
  const hips = mansardPerPand(shells.surfaces, shells.pands, {5: {eaves: 12, top: 14.4, depth: 1.5}});
  const walls: Col[] = ['greyBrick', 'brick', 'brick', 'greyBrick', 'stone', 'red', 'brick', 'brick', 'stone'], tops: Col[] = ['slate', 'ochre', 'ochre', 'slate', 'slate', 'ochre', 'slate', 'slate', 'slate'];
  const fronts = Object.values(F), corner = rings[5].filter(p => p[0] > 3.4 && p[1] > 44.3).map(p => [p[0], p[1]] as P2).sort((p, q) => q[1] - p[1]);
  const flat = (r: number[][], n: P2) => { const o = r.map(p => p[0] * n[0] + p[2] * n[1]); return Math.max(...o) - Math.min(...o) < 0.25 && Math.max(...r.flatMap(p => r.map(q => Math.hypot(p[0] - q[0], p[2] - q[2])))) > 0.4; };
  const onFront = (r: number[][]) => fronts.some(f => { const n = normal(f), g = frame(f); return r.every(p => { const x = p[0] - f.a[0], z = p[2] - f.a[1], s = x * g.tangent[0] + z * g.tangent[1]; return Math.abs(x * n[0] + z * n[1]) < 0.3 && s > -0.35 && s < f.len + 0.35; }) && flat(r, n); })
    || r.every(p => corner.some(c => Math.hypot(c[0] - p[0], c[1] - p[2]) < 0.06));
  const deck = (r: number[][]) => Math.max(...r.map(p => p[1])) - Math.min(...r.map(p => p[1])) < 0.1;
  hips.surfaces.forEach((s, i) => {
    if (s.type !== 'WallSurface' && s.type !== 'RoofSurface') return;
    // the saddles behind the three gables start at the gable's back
    const n0 = normal(f322), own = [null, f320, f322, f324][hips.pands[i]];
    const r = s.type === 'RoofSurface' && own ? s.rings[0].map(p => (Math.abs((p[0] - own.a[0]) * n0[0] + (p[2] - own.a[1]) * n0[1]) < 0.12 ? [p[0] - n0[0] * 0.34, p[1], p[2] - n0[1] * 0.34] : p)) : s.rings[0];
    if (s.type === 'WallSurface' && onFront(r)) return;
    const nv = new T.Vector3(); r.forEach((p, k) => { const q = r[(k + 1) % r.length]; nv.x += (p[1] - q[1]) * (p[2] + q[2]); nv.y += (p[2] - q[2]) * (p[0] + q[0]); nv.z += (p[0] - q[0]) * (p[1] + q[1]); }); nv.normalize(); if (s.type === 'RoofSurface' && nv.y < 0) nv.negate();
    const u = Math.abs(nv.y) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0).cross(nv).normalize(), v = nv.clone().cross(u), v3 = r.map(p => new T.Vector3(...(p as Pt3)));
    const f = T.ShapeUtils.triangulateShape(v3.map(p => new T.Vector2(p.dot(u), p.dot(v))), []).flatMap(k => k.flatMap(j => r[j]));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals();
    b.add(g, s.type === 'WallSurface' ? walls[hips.pands[i]] : deck(r) ? 'blue' : tops[hips.pands[i]]);
  });

  // returns from each straight-topped front to the side walls behind it
  for (const [f, y, c] of [[f318, 14.4, 'greyBrick'], [f328, 14.4, 'stone'], [f330, 10.1, 'stone'], [f24, 12.2, 'brick'], [f10, 12.2, 'brick']] as [Front, number, Col][]) f.rim(rect(0, f.len, 0, y), -0.45, 0, c, false, (p, q) => p[1] === q[1]);

  // --- shared pieces ---------------------------------------------------------------------------------------------------------------------
  const D = REVEAL;
  /** Sash in a white box frame: a top light over a divided lower sash, in dark or white. */
  const sash = (f: Front, h: Hole, sashCol: Col = 'dark', lower = 2, split = 0.68) => {
    f.glaze(h, {frame: 'white', lights: 1, bar: 0.11, depth: D});
    const [a, c, y0, y1] = [h.t - h.w / 2 + 0.11, h.t + h.w / 2 - 0.11, h.y0 + 0.11, h.y1 - 0.11], z = -D + 0.09, ym = y0 + (y1 - y0) * split;
    for (const [p, q, r, s] of [[a, a + 0.05, y0, y1], [c - 0.05, c, y0, y1], [a + 0.05, c - 0.05, y0, y0 + 0.06], [a + 0.05, c - 0.05, y1 - 0.05, y1], [a + 0.05, c - 0.05, ym - 0.04, ym + 0.04]]) f.patch(p, q, r, s, z, sashCol);
    for (let i = 1; i < lower; i++) { const t = a + (c - a) * i / lower; f.patch(t - 0.025, t + 0.025, y0 + 0.06, ym - 0.04, z, sashCol); }
    f.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.11, h.y0, 0, 0.07, 'white');
  };
  /** Rows of sashes under flat brick arches. */
  const grid = (f: Front, ts: number[], w: number, ys: P2[], arch: Col) => ys.flatMap(([y0, y1]) => ts.map(t => { const h: Hole = {t, w, y0, y1}; f.box(t - w / 2 - 0.1, t + w / 2 + 0.1, y1, y1 + 0.24, 0, 0.04, arch); return h; }));
  /** A panelled door leaf at the back of an opening, its top light above `ym`. */
  const door = (f: Front, h: Hole, ym: number, leaf: Col = 'dark') => {
    const a = h.t - h.w / 2, c = h.t + h.w / 2; f.patch(a, c, h.y0, ym, -D, leaf); f.patch(a, c, ym, h.y1, -D, 'glass'); f.box(a, c, ym - 0.05, ym + 0.06, -D, -D + 0.1, 'white');
    for (const [y0, y1] of [[0.1, 0.38], [0.46, 0.9]]) f.box(a + 0.14, c - 0.14, h.y0 + (ym - h.y0) * y0, h.y0 + (ym - h.y0) * y1, -D, -D + 0.05, 'dark');
    for (const s of [a, c - 0.05]) f.box(s, s + 0.05, h.y0, h.y1, -D, -D + 0.06, 'white');
    f.box(c - 0.16, c - 0.11, h.y0 + 1.0, h.y0 + 1.1, -D, -D + 0.1, 'gold');
  };
  /** The front wall with a shaped top: its outer edge and the back that shows over the roof. */
  const gable = (f: Front, top: P2[], base: number, holes: Hole[], c: Col, from: number) => {
    const ring = top.map(([t, y]) => [t, Math.max(y, base)] as P2);
    f.wall(ring, holes, c, 0, D); f.rim(ring, -0.35, 0, c, false, (p, q) => p[1] <= base && q[1] <= base);
    const up: P2[] = [[0, from], [f.len, from], ...ring.filter(p => p[1] > from)];
    f.tris(T.ShapeUtils.triangulateShape(up.map(p => new T.Vector2(...p)), []).flatMap(k => [...k].reverse().map(i => [up[i][0], up[i][1], -0.35] as Pt3)), c);
  };
  /** Iron wall ties beside the windows. */
  const ties = (f: Front, ts: number[], ys: number[]) => { for (const y of ys) for (const t of ts) f.box(t - 0.025, t + 0.025, y, y + 0.42, 0, 0.05, 'dark'); };
  /** The white ground front between two heights with its openings. */
  const pui = (f: Front, y0: number, y1: number, holes: Hole[], c: Col = 'stone') => {
    f.wall(rect(0.06, f.len - 0.06, y0, y1), holes, c, 0.07, D + 0.07); f.rim(rect(0.06, f.len - 0.06, y0, y1), 0, 0.07, c);
  };
  /** A light with one dark frame, for ground fronts. */
  const light = (f: Front, h: Hole, o: {transoms?: number[]; lights?: number} = {}) => f.glaze(h, {frame: 'dark', bar: 0.07, lights: o.lights ?? 1, transoms: o.transoms ?? [], depth: D});
  const crest = (len: number, foot: number, neckHalf: number, shoulderY: number, neckTopY: number, headRise: number): P2[] => {
    const o = bellCrestOutline({axis: len / 2, half: len / 2, neckHalf, footY: foot, shoulderY, neckTopY, headRise}, 7) as P2[];
    return [[0, 0], [len, 0], ...o.slice(1), [0, foot]];
  };
  const hoist = (f: Front, t: number, y: number) => { f.box(t - 0.09, t + 0.09, y, y + 0.2, 0, 1.0, 'white'); f.box(t - 0.13, t + 0.13, y + 0.2, y + 0.26, 0, 1.05, 'white'); };
  const stones = (f: Front, y: number, h: number) => { for (const s of [0, 1]) { const x = (t: number) => (s ? f.len - t : t), r: P2[] = [[x(0), y], [x(0.55), y], [x(0.5), y + h * 0.45], [x(0.3), y + h], [x(0.08), y + h * 0.9], [x(0), y + h * 0.5]]; f.prism(s ? r.reverse() : r, -0.36, 0.1, 'stone'); } };

  // --- 318: grey pilasters, white fascia, straight cornice ---------------------------------------------------------------------------------
  {
    const f = f318, w = grid(f, [1.08, 2.93, 4.75], 1.22, [[5.6, 8.0], [9.0, 10.8], [11.6, 13.2]], 'brick');
    const g: Hole = {t: 2.89, w: 2.5, y0: 0.75, y1: 4.0}, d = [0.98, 4.82].map(t => ({t, w: 0.86, y0: 0.05, y1: 4.0}));
    f.wall(rect(0, f.len, 4.7, 14.4), w, 'greyBrick', 0, D); w.forEach(h => sash(f, h)); ties(f, [0.2, 2.0, 3.84, 5.6], [8.15, 10.95]);
    f.wall(rect(0, f.len, 0, 4.7), [g, ...d], 'stone', 0, D);
    f.glaze(g, {frame: 'white', bar: 0.09, lights: 2, transoms: [2.75], depth: D});
    for (let i = 0; i < 6; i++) if (i % 3 !== 2) { const t = g.t - 1.16 + (i % 3 + 1) * 0.39 + (i > 2 ? 1.16 : 0); f.patch(t - 0.018, t + 0.018, 0.84, 3.91, -D + 0.09, 'dark'); }
    for (const y of [1.35, 1.9, 2.3, 3.3]) f.patch(1.73, 4.05, y - 0.018, y + 0.018, -D + 0.1, 'dark');
    d.forEach(h => door(f, h, 2.55));
    for (const t of [0.27, 5.53]) f.box(t - 0.24, t + 0.24, 0, 4.1, 0, 0.1, 'concrete');
    f.box(0, f.len, 4.1, 4.62, 0, 0.12, 'stone'); f.run(corniceProfile(4.55, 4.78, 0.24, 0), 0, f.len, 'stone');
    f.box(0, f.len, 13.6, 13.98, 0, 0.09, 'stone'); f.dentils(0.1, f.len - 0.1, 13.82, 13.98, 0.4, 0.45, 0.2, 'stone'); f.run(corniceProfile(13.98, 14.45, 0.45), 0, f.len, 'white');
  }
  // --- 320: two storeys under the wide bell, souterrain, two doors on the stoop ----------------------------------------------------------------
  {
    const f = f320, L = f.len, ts = [1.05, 2.75, 4.45], w = grid(f, ts, 1.2, [[5.4, 7.5], [8.4, 10.1]], 'greyBrick');
    const a: Hole = {t: L / 2, w: 1.1, y0: 11.0, y1: 12.3}, c: Hole = {t: L / 2, w: 0.75, y0: 13.0, y1: 13.8};
    gable(f, crest(L, 10.7, 0.8, 13.5, 14.35, 0.75), 4.9, [...w, a, c], 'brick', 9.6); [...w, a].forEach(h => sash(f, h)); sash(f, c, 'dark', 1, 0.5);
    ties(f, [0.18, 1.9, 3.6, L - 0.18], [7.65]); hoist(f, L / 2, 14.15); f.box(0, L, 7.98, 8.1, 0, 0.05, 'greyBrick');
    const g = [0.9, 2.3].map(t => ({t, w: 1.15, y0: 2.15, y1: 4.4})), d = [3.6, 4.7].map(t => ({t, w: 0.88, y0: 1.55, y1: 4.4})), u: Hole[] = [{t: 0.9, w: 1.15, y0: 0.25, y1: 1.2}];
    pui(f, 0, 5.0, [...g, ...d, ...u]); g.forEach(h => { light(f, h, {transoms: [3.55]}); f.patch(h.t - 0.03, h.t + 0.03, 2.22, 3.52, -D + 0.08, 'dark'); }); d.forEach(h => door(f, h, 3.85)); u.forEach(h => light(f, h, {lights: 2}));
    f.box(0.06, 2.95, 1.5, 1.66, 0.07, 0.13, 'dark'); f.run(corniceProfile(4.75, 5.05, 0.26, 0), 0, L, 'stone');
    stoop(b, frame(f), {t0: 3.0, t1: L - 0.1, top: 1.55, depth: 1.25, flights: [{t: 3.0, dir: -1, n: 6}], stone: 'concrete', rail: 'paintBlack'});
  }
  // --- 322: raised white ground front, three storeys, bell -----------------------------------------------------------------------------------------
  {
    const f = f322, L = f.len, ts = [1.0, 2.8, 4.6], w = grid(f, ts, 1.24, [[5.5, 7.3], [8.1, 10.0], [10.9, 12.3]], 'greyBrick');
    const a: Hole = {t: 2.8, w: 1.35, y0: 12.95, y1: 14.1}, s = [1.25, 4.35].map(t => ({t, w: 0.72, y0: 13.1, y1: 13.9})), c: Hole = {t: 2.8, w: 0.78, y0: 14.85, y1: 15.55};
    gable(f, crest(L, 14.0, 0.8, 16.0, 16.5, 0.65), 5.0, [...w, a, ...s, c], 'brick', 13.0); [...w, a].forEach(h => sash(f, h)); [...s, c].forEach(h => sash(f, h, 'dark', 1, 0.5));
    ties(f, [0.18, 1.9, 3.7, L - 0.18], [7.45, 10.15]); hoist(f, 2.8, 16.05); for (const t of [0.25, L - 0.25]) f.box(t - 0.25, t + 0.25, 13.98, 14.2, -0.36, 0.08, 'stone');
    const g = [1.0, 2.55].map(t => ({t, w: 1.3, y0: 1.95, y1: 4.75})), d = [3.85, 4.85].map(t => ({t, w: 0.82, y0: 1.55, y1: 4.75})), u = [0.75, 1.75, 2.75].map(t => ({t, w: 0.78, y0: 0.12, y1: 1.35}));
    pui(f, 0, 5.1, [...g, ...d, ...u]); g.forEach(h => { light(f, h, {transoms: [4.0]}); f.patch(h.t - 0.03, h.t + 0.03, 2.02, 3.96, -D + 0.08, 'dark'); }); d.forEach(h => door(f, h, 4.05)); u.forEach(h => light(f, h, {transoms: [0.95]}));
    f.box(0.06, 3.3, 1.5, 1.68, 0.07, 0.15, 'stone'); f.run(corniceProfile(4.9, 5.2, 0.28, 0), 0, L, 'stone');
    stoopFront(b, frame(f), {t: 4.35, w: 2.1, top: 1.55, depth: 0.8, n: 5, stone: 'concrete', rail: 'paintBlack'});
  }
  // --- 324: glazed white ground front, four storeys, neck gable ------------------------------------------------------------------------------------------
  {
    const f = f324, L = f.len, m = L / 2, ts = [1.02, m, L - 1.02], w = [...grid(f, ts, 1.28, [[5.15, 7.0], [7.7, 9.5], [10.15, 11.75]], 'brick'), ...grid(f, [1.02, L - 1.02], 1.28, [[12.65, 13.75]], 'brick'), ...grid(f, [m], 1.28, [[12.4, 13.75]], 'brick')];
    const a: Hole = {t: m, w: 1.3, y0: 14.5, y1: 15.6}, n = 1.0, sh: P2[] = Array.from({length: 8}, (_, k) => { const g = k / 7 * Math.PI / 2; return [m + n + (m - n - 0.55) * (1 - Math.sin(g)), 14.7 + 2.0 * (1 - Math.cos(g))] as P2; });
    const ring: P2[] = [[0, 0], [L, 0], [L, 14.2], [L - 0.55, 14.2], ...sh, [m + n, 17.2], [m - n, 17.2], ...sh.map(([t, y]) => [L - t, y] as P2).reverse(), [0.55, 14.2], [0, 14.2]];
    gable(f, ring, 4.65, [...w, a], 'greyBrick', 13.4); w.forEach(h => sash(f, h)); f.glaze(a, {frame: 'white', lights: 1, bar: 0.1, depth: D}); f.patch(a.t - 0.55, a.t + 0.55, 14.6, 15.5, -D + 0.07, 'concrete');
    stones(f, 14.2, 0.95); ties(f, [0.18, 2.0, L - 2.0, L - 0.18], [7.1, 9.6, 11.85]); hoist(f, m, 16.45);
    f.prism([[m - n - 0.1, 17.1], [m + n + 0.1, 17.1], [m + n + 0.18, 17.35], [m + n + 0.4, 17.65], [m + n + 0.4, 17.95], [m - n - 0.4, 17.95], [m - n - 0.4, 17.65], [m - n - 0.18, 17.35]], -0.4, 0.28, 'stone');
    const g = [[0.26, 1.28], [1.4, 2.46], [2.7, 3.75], [3.87, 4.72]].map(([p, q]) => ({t: (p + q) / 2, w: q - p, y0: 0.45, y1: 3.4})), d: Hole = {t: 5.32, w: 0.76, y0: 0.05, y1: 3.4};
    const top = [...g.map(h => ({...h, y0: 3.72, y1: 4.42})), {...d, y0: 3.72, y1: 4.42}];
    pui(f, 0, 4.75, [...g, d, ...top]); [...g, ...top].forEach(h => light(f, h)); f.patch(d.t - 0.38, d.t + 0.38, 0.05, 3.4, -D, 'dark'); for (const [y0, y1] of [[0.35, 1.2], [1.5, 3.05]]) f.box(d.t - 0.24, d.t + 0.24, y0, y1, -D, -D + 0.05, 'dark');
    f.run(corniceProfile(3.45, 3.65, 0.24, 0), 0, L, 'stone'); f.run(corniceProfile(4.55, 4.92, 0.34, 0), 0, L, 'stone');
  }
  // --- 328: Koolhaas' white front ---------------------------------------------------------------------------------------------------------------------------
  {
    const f = f328, L = f.len, c: Col = 'stone', bc = 2.15, right = ([[4.4, 6.75], [7.9, 10.1], [11.1, 13.2]] as P2[]).map(([y0, y1]) => ({t: 4.95, w: 1.15, y0, y1, rise: 0.14}));
    const big: Hole = {t: bc, w: 2.9, y0: 11.05, y1: 13.45, rise: 0.4}, attic = [[1.05, 0.5], [bc, 0.85], [3.25, 0.5]].map(([t, w]) => ({t, w, y0: 14.75, y1: 15.65}));
    const shop: Hole = {t: 2.05, w: 2.6, y0: 0.45, y1: 3.2}, porch: Hole = {t: 5.0, w: 1.9, y0: 0.05, y1: 3.0};
    f.wall(rect(0, L, 0, 14.4), [...right, big, shop, porch], c, 0, D);
    /** cream frame with a small-paned top light */
    const cream = (h: Hole, n: number) => { f.glaze(h, {frame: 'gold', lights: n, bar: 0.09, depth: D, transoms: [h.y1 - 0.8]}); for (let i = 0; i < n * 3; i++) if (i % 3) { const t = h.t - h.w / 2 + h.w * i / (n * 3); f.patch(t - 0.02, t + 0.02, h.y1 - 0.78, h.y1 - 0.2, -D + 0.09, 'gold'); } f.hood(h, 'stone', 0.18, 0.05); };
    right.forEach(h => { cream(h, 1); f.box(h.t - 0.68, h.t + 0.68, h.y0 - 0.13, h.y0, 0, 0.1, 'stone'); }); cream(big, 3);
    // the bow over two storeys, its skirt and brackets, the balcony on it
    const bow = new Bow(f, 0.65, 3.65, 0.7), arc = bow.len, lights = [0.17, 0.5, 0.83].flatMap((k, i) => ([[4.4, 6.75], [7.9, 10.1]] as P2[]).map(([y0, y1]) => ({t: arc * k, w: i === 1 ? 1.05 : 0.72, y0, y1, rise: 0.12})));
    bow.wall(3.75, 10.9, lights, c, 0.16);
    for (const h of lights) {
      const [p, q] = [h.t - h.w / 2, h.t + h.w / 2], z = -0.15, ym = h.y1 - 0.75; bow.sheet(p, q, h.y0, bow.head(h), z, 'glass', 0.09);
      for (const [u, v] of [[p, p + 0.07], [q - 0.07, q]]) bow.patch(u, v, h.y0, h.y1 - 0.1, z + 0.05, 'gold'); for (const y of [h.y0, ym]) bow.patch(p, q, y, y + 0.08, z + 0.06, 'gold');
      bow.sheet(p, q, s => bow.head(h)(s) - 0.09, bow.head(h), z + 0.06, 'gold', 0.09); for (const k of i3(h.w)) bow.patch(h.t + k - 0.02, h.t + k + 0.02, ym, h.y1 - 0.06, z + 0.07, 'gold'); bow.patch(p, q, ym + 0.33, ym + 0.37, z + 0.075, 'gold');
      bow.box(p - 0.06, q + 0.06, h.y0 - 0.13, h.y0, 0, 0.08, 'stone');
    }
    bow.box(0, arc, 3.75, 3.95, 0, 0.12, 'stone'); bow.box(0, arc, 3.5, 3.76, -0.12, 0.04, 'stone'); bow.plate(3.5, 0.04, false, 'stone');
    for (const t of [1.2, bc, 3.1]) f.slab([[t - 0.09, 3.2], [t + 0.09, 3.2], [t + 0.12, 3.52], [t - 0.12, 3.52]], 0, 0.45, 'stone');
    bow.box(0, arc, 10.88, 11.05, -0.02, 0.12, 'stone'); bow.plate(11.05, 0.12, true, 'stone'); bow.plate(10.88, 0.12, false, 'stone');
    for (const y of [11.2, 11.9]) bow.box(0.02, arc - 0.02, y, y + 0.06, 0.0, 0.06, 'dark'); for (let i = 0; i <= 16; i++) { const s = 0.04 + (arc - 0.08) * i / 16; bow.box(s - 0.015, s + 0.015, 11.05, 11.92, 0.01, 0.05, 'dark'); }
    // cornice over the right bay, the attic front with its curved top, the dormer beside it
    f.run(corniceProfile(14.0, 14.45, 0.4), 3.95, L, 'stone'); f.dentils(4.0, L - 0.05, 13.82, 14.02, 0.24, 0.55, 0.16, 'stone'); f.box(0, 3.95, 13.95, 14.15, 0, 0.14, 'stone');
    const cap: P2[] = Array.from({length: 11}, (_, k) => { const u = 1 - k / 5; return [bc - 0.17 + u * 1.7, 15.95 + 0.5 * Math.sqrt(Math.max(0, 1.02 - u * u))] as P2; });
    const top: P2[] = [[0, 14.4], [3.95, 14.4], [3.95, 15.75], [3.7, 15.95], ...cap, [0.27, 15.95], [0, 15.75]];
    f.face(top, attic.map(h => outline(h)), 0, c); attic.forEach(h => { f.rim(outline(h), -D, 0, c, true); f.glaze(h, {frame: 'gold', lights: 1, bar: 0.07, depth: D, transoms: [15.3]}); });
    f.rim(top, -1.35, 0, c, false, (p, q) => p[1] === 14.4 && q[1] === 14.4); f.tris(T.ShapeUtils.triangulateShape(top.map(p => new T.Vector2(...p)), []).flatMap(k => [...k].reverse().map(i => [top[i][0], top[i][1], -1.35] as Pt3)), c);
    const rim = [...cap].reverse(); f.slab([...rim.map(([t, y]) => [t, y + 0.02] as P2), ...cap.map(([t, y]) => [t, y + 0.16] as P2)], -0.3, 0.12, 'stone');
    dormer(f, 4.95, 1.05, 14.45, 15.75, 0.05, 'stone', 'flat');
    // shop with its timber transom between green tiled piers; the hotel door under the red awning
    f.glaze(shop, {frame: 'bronze', lights: 1, bar: 0.1, depth: D, transoms: [2.35]}); for (let i = 1; i < 9; i++) f.patch(0.75 + i * 2.6 / 9 - 0.025, 0.75 + i * 2.6 / 9 + 0.025, 2.4, 3.1, -D + 0.08, 'bronze'); f.patch(0.85, 3.25, 2.73, 2.78, -D + 0.09, 'bronze');
    for (const [p, q] of [[0.05, 0.75], [3.35, 4.0]]) f.box(p, q, 0, 3.1, 0, 0.06, 'green'); f.box(0.75, 3.35, 0, 0.45, 0, 0.06, 'green');
    // the door's light and the side light stand 6 cm back in their leaf and frame
    const lite = [rect(5.05, 5.7, 1.05, 2.15), rect(4.2, 4.75, 0.6, 2.2)]; f.face(rect(4.05, 5.95, 0.05, 3.0), lite, -D, 'stone'); f.face(rect(4.95, 5.8, 0.05, 2.3), [lite[0]], -D + 0.03, 'bronze'); f.rim(rect(4.95, 5.8, 0.05, 2.3), -D, -D + 0.03, 'bronze');
    lite.forEach((r, i) => { f.rim(r, -D - 0.06, i ? -D : -D + 0.03, i ? 'stone' : 'bronze', true); f.face(r, [], -D - 0.06, 'glass'); });
    f.run([[0, 3.62], [0, 3.55], [1.0, 2.5], [1.05, 2.5], [1.05, 2.95], [0.75, 3.35]], 3.98, 6.02, 'copper'); strokeLetters(f, 'WIECHMANN', 5.0, 2.72, 1.08, 0.24, 'white', 1.6);
  }
  // --- 330: the low white house between the two hotel fronts ------------------------------------------------------------------------------------
  {
    const f = f330, L = f.len, m = L / 2, ts = [1.08, m, L - 1.08], FL: P2[] = [[3.85, 5.85], [6.95, 8.9]];
    const w: Hole[] = FL.flatMap(([y0, y1]) => ts.map(t => ({t, w: 1.18, y0, y1, rise: 0.16})));
    const shop: Hole = {t: m, w: 2.55, y0: 0.72, y1: 3.02}, doors: Hole[] = [0.98, L - 0.98].map(t => ({t, w: 0.86, y0: 0.32, y1: 3.02}));
    f.wall(rect(0, L, 0, 10.1), [...w, shop, ...doors], 'stone', 0, D);
    w.forEach(h => { f.glaze(h, {frame: 'gold', lights: 1, bar: 0.1, depth: D, transoms: [h.y1 - 0.68]}); f.hood(h, 'stone', 0.17, 0.05); f.box(h.t - 0.7, h.t + 0.7, h.y0 - 0.13, h.y0, 0, 0.1, 'stone'); });
    ties(f, [0.2, 1.97, L - 1.97, L - 0.2], [6.2, 9.15]);
    // shop window over its green sill, the doors at its sides, black tiled piers, the white fascia
    f.glaze(shop, {frame: 'white', lights: 1, bar: 0.09, depth: D}); f.box(shop.t - 1.3, shop.t + 1.3, 0.3, 0.72, 0, 0.08, 'green'); f.box(shop.t - 1.34, shop.t + 1.34, 0.66, 0.74, 0, 0.14, 'green');
    doors.forEach(h => door(f, h, 2.4, 'green')); for (const t of [0.27, L - 0.27]) f.box(t - 0.24, t + 0.24, 0.3, 2.25, 0, 0.05, 'dark');
    f.box(0, L, 3.02, 3.3, 0, 0.09, 'stone'); f.run(corniceProfile(3.25, 3.55, 0.34, 0), 0, L, 'stone');
    // two stone steps along the whole front, the cellar hatch before the shop
    f.box(0, L, 0, 0.16, 0, 0.95, 'concrete'); f.box(0, L, 0.16, 0.32, 0, 0.5, 'concrete');
    // cornice on four scrolled brackets
    for (const t of [0.18, 1.97, L - 1.97, L - 0.18]) f.slab([[t - 0.1, 9.2], [t + 0.1, 9.2], [t + 0.13, 9.95], [t - 0.13, 9.95]], 0, 0.3, 'stone');
    f.box(0, L, 9.5, 9.62, 0, 0.08, 'stone'); f.run(corniceProfile(9.92, 10.32, 0.5), 0, L, 'white');
    // the scrolled dormer, and a roof light in the slates on either side
    const H: Hole = {t: m, w: 0.95, y0: 10.75, y1: 12.05, rise: 0.12}, half: P2[] = [[1.12, 10.32], [1.12, 10.55], [0.98, 10.85], [0.8, 11.1], [0.78, 12.0], [0.98, 12.08], [0.98, 12.28], [0.72, 12.36], [0.5, 12.62], [0.24, 12.8], [0.2, 13.05]];
    const top: P2[] = [...half.map(([t, y]) => [m + t, y] as P2), ...[...half].reverse().map(([t, y]) => [m - t, y] as P2)], o = 0.02;
    f.face(top, [outline(H)], o, 'stone'); f.rim(outline(H), o - 0.12, o, 'stone', true); f.glaze(H, {frame: 'gold', lights: 2, bar: 0.07, depth: 0.12, transoms: [11.65]}, o); f.rim(top, -1.3, o, 'stone', false, (p, q) => p[1] === 10.32 && q[1] === 10.32);
    f.box(m - 1.02, m + 1.02, 12.06, 12.2, o, 0.16, 'stone'); f.slab([[m - 0.12, 13.05], [m + 0.12, 13.05], [m + 0.17, 13.25], [m, 13.42], [m - 0.17, 13.25]], -0.2, 0.1, 'stone');
    const on = (t: number, y: number, k: number): Pt3 => [t, y, -(y - 10.1) * 1.5 / 3.1 + k], quad = (t0: number, t1: number, y0: number, y1: number, k: number, c: Col) => f.tris([on(t0, y0, k), on(t1, y0, k), on(t1, y1, k), on(t0, y0, k), on(t1, y1, k), on(t0, y1, k)], c);
    for (const t of [0.95, L - 0.95]) { quad(t - 0.4, t + 0.4, 11.2, 12.2, 0.06, 'dark'); quad(t - 0.32, t + 0.32, 11.29, 12.11, 0.1, 'blue'); }
  }
  function i3(w: number) { return [-w / 6 + 0.01, w / 6 - 0.01]; }
  /** A dormer standing on the wall top: front face `o`, running 1.6 m back into the roof. */
  function dormer(f: Front, t: number, w: number, y0: number, y1: number, o: number, c: Col, head: 'flat' | 'gable') {
    const h: Hole = {t, w: w - 0.36, y0: y0 + 0.25, y1: y1 - 0.18}, a = t - w / 2, e = t + w / 2, back = -1.6;
    f.face(rect(a, e, y0, y1), [outline(h)], o, c); f.rim(outline(h), o - 0.08, o, c, true); f.glaze(h, {frame: 'white', lights: w > 1.2 ? 2 : 1, bar: 0.07, depth: 0.08, transoms: w > 1.2 ? [h.y1 - 0.45] : []}, o);
    f.rim(rect(a, e, y0, y1), back, o, c, false, (p, q) => p[1] === q[1]);
    if (head === 'flat') f.box(a - 0.12, e + 0.12, y1, y1 + 0.14, back, o + 0.14, c);
    else f.prism([[a - 0.16, y1 - 0.04], [e + 0.16, y1 - 0.04], [e + 0.16, y1 + 0.08], [t, y1 + 0.12 + w * 0.36], [a - 0.16, y1 + 0.08]], back, o + 0.16, c);
  }

  // --- 332: Zwaans' corner house -------------------------------------------------------------------------------------------------------------------------------
  {
    const brick: Col = 'red', G0 = 4.2, TOP = 12, s0 = 6.2, e1 = 4.25;
    const chain: P2[] = [f332s.a, f332s.e, ...corner.slice(1, -1), f332e.a, f332e.e], shopChain: P2[] = [f332s.at(s0), f332s.e, ...corner.slice(1, -1), f332e.a, f332e.at(f332e.len - 0.08)];
    const rows: P2[] = [[4.95, 7.45], [8.3, 10.7]];
    /** arched window: cream frame, small-paned top light, brick arch, stone imposts and sill */
    const win = (f: Front, h: Hole, lights: number, french = false) => {
      const n = Math.max(3, Math.round(h.w / 0.27)), ym = h.y1 - 0.85;
      f.glaze(h, {frame: 'gold', lights, bar: 0.09, depth: D, transoms: [ym]}); f.patch(h.t - h.w / 2 + 0.09, h.t + h.w / 2 - 0.09, ym + 0.27, ym + 0.31, -D + 0.09, 'gold');
      for (let i = 1; i < n; i++) { const t = h.t - h.w / 2 + h.w * i / n; f.patch(t - 0.02, t + 0.02, ym, h.y1 - 0.24, -D + 0.1, 'gold'); }
      if (french) f.patch(h.t - 0.05, h.t + 0.05, h.y0, ym, -D + 0.1, 'gold');
      f.hood(h, 'brick', 0.24, 0.05); const sp = h.y1 - (h.rise ?? 0);
      for (const s of [-1, 1]) { const t = h.t + s * (h.w / 2 + 0.15); f.box(t - 0.15, t + 0.15, sp - 0.14, sp, 0, 0.08, 'white'); }
      if (!french) f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.14, h.y0, 0, 0.12, 'white');
    };
    const rail = (f: Front, t: number, w: number, y: number, o: number, h = 0.85) => {
      f.box(t - w / 2, t + w / 2, y + h - 0.04, y + h, o - 0.04, o, 'dark'); f.box(t - w / 2, t + w / 2, y + 0.08, y + 0.12, o - 0.04, o, 'dark');
      const n = Math.round(w / 0.14); for (let i = 0; i <= n; i++) { const s = t - w / 2 + 0.015 + (w - 0.03) * i / n; f.box(s - 0.013, s + 0.013, y, y + h, o - 0.035, o - 0.01, 'dark'); }
      if (o > 0.3) for (const s of [t - w / 2, t + w / 2 - 0.03]) { f.box(s, s + 0.03, y + h - 0.04, y + h, 0, o, 'dark'); for (const q of [0.12, 0.26, 0.4]) f.box(s, s + 0.025, y, y + h - 0.04, q, q + 0.025, 'dark'); }
    };
    const S = f332s, E = f332e, wS = rows.flatMap(([y0, y1]) => [[1.22, 1.08], [4.33, 1.08], [7.6, 0.78]].map(([t, w]) => ({t, w, y0, y1, rise: 0.2}))), bS = rows.map(([y0, y1]) => ({t: 2.77, w: 1.08, y0: y0 - 0.25, y1, rise: 0.2}));
    const gf = [1.22, 2.77, 4.33].map(t => ({t, w: 1.1, y0: 1.2, y1: 3.75})), cellar = [1.22, 2.77, 4.33].map(t => ({t, w: 1.0, y0: 0.12, y1: 0.6})), panel: Hole = {t: 6.06, w: 1.34, y0: 4.7, y1: 10.75};
    S.wall(rect(0, S.len, 0, TOP), [{t: (s0 + S.len) / 2, w: S.len - s0 - 0.04, y0: 0.02, y1: G0 - 0.4}, ...wS, ...bS, ...gf, ...cellar, panel], brick, 0, D);
    wS.forEach(h => win(S, h, 1)); bS.forEach(h => { win(S, h, 2, true); S.box(1.95, 3.59, h.y0 - 0.16, h.y0, 0, 0.72, 'stone'); for (const t of [2.2, 3.34]) S.slab([[t - 0.08, h.y0 - 0.5], [t + 0.08, h.y0 - 0.5], [t + 0.08, h.y0 - 0.16], [t - 0.08, h.y0 - 0.16]], 0, 0.4, 'stone'); rail(S, 2.77, 1.6, h.y0, 0.7, 0.95); });
    for (const h of wS) rail(S, h.t, h.w - 0.04, h.y0 + 0.02, 0.03, 0.55);
    gf.forEach(h => { S.glaze(h, {frame: 'gold', lights: 1, bar: 0.1, depth: D, transoms: [3.1]}); S.patch(h.t - 0.45, h.t + 0.45, 3.16, 3.64, -D + 0.08, 'bronze'); for (const k of [-0.22, 0, 0.22]) S.patch(h.t + k - 0.06, h.t + k + 0.06, 3.28, 3.52, -D + 0.11, 'gold'); S.box(h.t - 0.65, h.t + 0.65, 1.05, 1.2, 0, 0.13, 'white'); });
    cellar.forEach(h => S.glaze(h, {frame: 'white', lights: 2, bar: 0.06, depth: D})); S.box(0.45, 5.1, 3.88, 4.06, 0, 0.42, 'white');
    // the blind rendered panel in its yellow brick border, the 1912 stone over it
    S.blind(panel, 'concrete', 0.1); for (const [p, q] of [[5.17, 5.39], [6.73, 6.95]]) S.box(p, q, 4.7, 11.55, 0, 0.05, 'pink');
    S.box(5.1, 7.05, 4.56, 4.7, 0, 0.12, 'white'); S.box(5.39, 6.73, 10.75, 10.9, 0, 0.05, 'pink');
    // east front
    const tri = rows.map(([y0, y1]) => ({t: 1.72, w: 2.4, y0: y0 - 0.1, y1: y1 + 0.05, rise: 0.38})), one = rows.map(([y0, y1]) => ({t: 4.2, w: 1.24, y0, y1, rise: 0.22}));
    const DW = {t0: 0.68, t1: 2.76}, dw: Hole = {t: 1.72, w: 1.25, y0: 12.05, y1: 14.0, rise: 0.2}, dt = 1.72;
    E.wall(rect(0, E.len, 0, TOP), [...tri, ...one, {t: E.len / 2 - 0.05, w: E.len - 0.16, y0: 0.02, y1: G0 - 0.4}], brick, 0, D);
    tri.forEach(h => { win(E, h, 3); rail(E, h.t, 0.95, h.y0, 0.17); }); one.forEach(h => { win(E, h, 2); rail(E, h.t, 1.2, h.y0 + 0.02, 0.03, 0.55); });
    // rounded corner
    const bends = [f332s.e, ...corner.slice(1, -1), f332e.a]; sweep(b, bends, [[0, G0], [0, TOP]], brick, true);
    // yellow courses, cut by the openings
    const course = (f: Front, y: number, cuts: [number, number][]) => { let t = 0; for (const [p, q] of [...cuts, [f.len, f.len]]) { if (p - t > 0.12) f.box(t, p, y, y + 0.1, 0, 0.04, 'pink'); t = q; } };
    for (const y of [6.45, 6.68, 9.7, 9.93]) { course(S, y, [[0.66, 1.78], [2.21, 3.33], [3.77, 4.89], [5.15, 6.97], [7.19, 8.01]]); course(E, y, [[0.5, 2.94], [3.56, 4.84]]); sweep(b, bends, block(0, 0.04, y, y + 0.1), 'pink'); }
    // frieze brackets and the cornice, broken by the brick dormer
    for (const [f, ts] of [[S, [0.15, 0.62, 1.95, 3.55, 4.95, 7.0, 8.2]], [E, [0.3, 3.15, 3.5, 4.95, 5.3]]] as [Front, number[]][]) for (const t of ts) { f.box(t - 0.09, t + 0.09, 11.25, 11.62, 0, 0.16, 'pink'); f.box(t - 0.06, t + 0.06, 11.05, 11.25, 0, 0.09, 'pink'); }
    const crown = corniceProfile(11.6, 12.08, 0.5, 0.35);
    sweep(b, [f332s.a, f332s.e, ...corner.slice(1, -1), f332e.a, f332e.at(DW.t0)], crown, 'white'); sweep(b, [f332e.at(DW.t1), f332e.e], crown, 'white');
    for (const [p, q] of [[5.45, 6.67]]) { S.box(p, q, 10.98, 11.52, 0, 0.09, 'pink'); [...'1912'].forEach((ch, k) => { for (const l of DIGIT[ch]) for (let i = 1; i < l.length; i++) { const [u, v] = [l[i - 1], l[i]].map(([x, y]) => [p + 0.17 + k * 0.25 + x * 0.14, 11.08 + y * 0.34]), dx = v[0] - u[0], dy = v[1] - u[1], n = Math.hypot(dx, dy) / 0.022; S.face([[u[0] + dy / n, u[1] - dx / n], [v[0] + dy / n, v[1] - dx / n], [v[0] - dy / n, v[1] + dx / n], [u[0] - dy / n, u[1] + dx / n]], [], 0.12, 'dark'); } }); }
    // brick gable dormer over the triple windows
    const gd: P2[] = [[DW.t0, TOP], [DW.t1, TOP], [DW.t1, 14.35], [DW.t1 + 0.12, 14.4], [DW.t1 + 0.12, 14.6], [dt + 0.32, 15.35], [dt + 0.2, 15.7], [dt - 0.2, 15.7], [dt - 0.32, 15.35], [DW.t0 - 0.12, 14.6], [DW.t0 - 0.12, 14.4], [DW.t0, 14.35]];
    E.face(gd, [outline(dw)], 0, brick); E.rim(outline(dw), -D, 0, brick, true); E.rim(gd, -0.4, 0, brick, false, (p, q) => p[1] === TOP && q[1] === TOP);
    E.tris(T.ShapeUtils.triangulateShape(gd.map(p => new T.Vector2(...p)), []).flatMap(k => [...k].reverse().map(i => [gd[i][0], gd[i][1], -0.4] as Pt3)), brick);
    E.glaze(dw, {frame: 'gold', lights: 2, bar: 0.09, depth: D, transoms: [13.3]}); E.hood(dw, 'brick', 0.2, 0.05); rail(E, dt, 1.2, 12.08, 0.04, 0.6); E.box(dt - 0.08, dt + 0.08, 14.55, 14.75, 0, 0.8, 'dark');
    for (const s of [-1, 1]) { const r: P2[] = [[dt + s * 0.3, 15.33], [dt + s * 1.2, 14.58], [dt + s * 1.2, 14.72], [dt + s * 0.3, 15.47]]; E.slab(s < 0 ? r.reverse() : r, -0.42, 0.08, 'pink'); } E.box(dt - 0.26, dt + 0.26, 15.68, 15.82, -0.45, 0.08, 'pink');
    // its saddle running back into the mansard
    E.prism([[DW.t0, TOP], [DW.t1, TOP], [DW.t1, 14.35], [dt, 15.2], [DW.t0, 14.35]], -1.9, -0.39, brick);
    for (const s of [-1, 1]) { const x = dt + s * 1.12; const q: Pt3[] = [[dt, 15.27, -0.39], [x, 14.37, -0.39], [x, 14.37, -1.95], [dt, 15.27, -1.95]]; if (s < 0) q.reverse(); E.quad(q[0], q[1], q[2], q[3], 'ochre'); }
    dormer(E, 4.2, 0.85, 12.05, 13.25, -0.05, 'stone', 'gable'); dormer(S, 2.77, 1.6, 12.05, 13.95, -0.04, 'stone', 'gable'); for (const t of [1.05, 4.5]) dormer(S, t, 0.8, 12.05, 13.15, -0.05, 'stone', 'gable'); S.box(2.69, 2.85, 14.35, 14.55, 0, 0.8, 'dark');
    // the shop front round the corner: green base, tall panes, leaded dark timber top lights, white fascia with the awning box
    const o = -0.14, sheet = (y0: number, y1: number, d: number, c: Col) => sweep(b, shopChain, [[d, y0], [d, y1]], c, true);
    sweep(b, shopChain, block(o, 0.02, 0, 0.5), 'green'); sheet(0.5, 2.95, o, 'glass'); sheet(2.95, G0 - 0.55, o + 0.03, 'bronze'); sweep(b, shopChain, block(o, o + 0.1, 2.9, 3.0), 'stone');
    sweep(b, shopChain, block(o - 0.05, 0.32, G0 - 0.5, G0 - 0.12), 'white'); sweep(b, shopChain, block(o - 0.05, 0.42, G0 - 0.12, G0 + 0.04), 'stone'); sweep(b, shopChain, block(o - 0.05, 0.12, G0 - 0.62, G0 - 0.5), 'dark');
    const post = (f: Front, t: number, w = 0.12, c: Col = 'white') => f.box(t - w / 2, t + w / 2, 0.5, 3.6, o, 0.02, c);
    for (const t of [s0 + 0.06, 7.55, S.len - 0.06]) post(S, t); for (const t of [0.06, 1.2, 2.15, 4.2]) post(E, t);
    for (const [f, ts] of [[S, [6.55, 6.85, 7.15, 7.9, 8.25]], [E, [0.35, 0.65, 0.95, 2.45, 2.8, 3.15, 3.5, 3.85]]] as [Front, number[]][]) for (const t of ts) f.box(t - 0.09, t + 0.09, 3.18, 3.42, o + 0.03, o + 0.07, 'gold');
    S.quad([s0, 0, o], [s0, 0, 0], [s0, G0 - 0.5, 0], [s0, G0 - 0.5, o], brick);
    // shop door and house door
    for (const [t, w] of [[1.68, 0.83], [E.len - 0.6, 0.85]]) { E.box(t - w / 2, t + w / 2, 0.02, 2.9, o, 0.05, 'green'); E.box(t - w / 2 + 0.14, t + w / 2 - 0.14, 1.1, 2.5, 0.05, 0.11, w < 0.84 ? 'glass' : 'dark'); E.box(t + w / 2 - 0.1, t + w / 2 - 0.05, 1.0, 1.15, 0.05, 0.12, 'gold'); }
    E.box(E.len - 0.17, E.len, 0, G0, o, 0.02, brick); E.box(1.1, 2.25, 0, 0.14, 0.02, 0.5, 'concrete');
  }

  // --- Looiersgracht 2-4: raised half-round cornice ----------------------------------------------------------------------------------------------------------------
  {
    const f = f24, L = f.len, w = grid(f, [0.85, 2.25, 3.62], 1.08, [[4.35, 6.45], [6.95, 8.75], [9.3, 10.85]], 'greyBrick');
    f.wall(rect(0, L, 3.6, 12.2), w, 'brick', 0, D); w.forEach(h => sash(f, h, 'dark', 2, 0.5)); ties(f, [0.12, 1.55, 2.93, L - 0.12], [6.5, 8.85]);
    const g = [0.72, 1.75].map(t => ({t, w: 0.95, y0: 1.2, y1: 3.35})), d = [2.88, 3.8].map(t => ({t, w: 0.8, y0: 0.6, y1: 3.35})); f.wall(rect(0, L, 0, 3.6), [...g, ...d], 'stone', 0, D);
    g.forEach(h => { light(f, h, {transoms: [2.2]}); f.patch(h.t - 0.025, h.t + 0.025, 1.27, 3.28, -D + 0.08, 'dark'); }); d.forEach(h => door(f, h, 2.7)); f.box(0, L, 3.5, 3.72, 0, 0.12, 'stone');
    for (let i = 0; i < 3; i++) f.box(2.35, 4.32, i * 0.2, (i + 1) * 0.2, 0, 1.25 - i * 0.3, 'concrete'); for (const t of [2.4, 4.27]) { f.box(t - 0.02, t + 0.02, 0.6, 1.5, 0.55, 0.59, 'paintBlack'); f.box(t - 0.02, t + 0.02, 1.46, 1.5, 0, 0.59, 'paintBlack'); }
    const m = L / 2, R = 0.78, arc = (r: number): P2[] => Array.from({length: 13}, (_, k) => [m + r * Math.cos(k * Math.PI / 12), 11.95 + r * Math.sin(k * Math.PI / 12)] as P2);
    f.box(0, L, 11.25, 11.8, 0, 0.09, 'stone'); for (const t of [0.2, 1.18, 3.23, L - 0.2]) { f.box(t - 0.1, t + 0.1, 11.3, 11.85, 0, 0.3, 'stone'); f.box(t - 0.06, t + 0.06, 11.1, 11.3, 0, 0.18, 'stone'); }
    f.run(corniceProfile(11.8, 12.24, 0.45), 0, m - R - 0.1, 'white'); f.run(corniceProfile(11.8, 12.24, 0.45), m + R + 0.1, L, 'white');
    f.slab([...arc(R + 0.22), ...arc(R - 0.02).reverse()], -0.6, 0.42, 'white');
    const eye: P2[] = [[m - 0.4, 11.75], [m + 0.4, 11.75], [m + 0.4, 12.0], [m + 0.24, 12.35], [m, 12.45], [m - 0.24, 12.35], [m - 0.4, 12.0]]; f.slab([[m - R, 11.75], [m + R, 11.75], ...arc(R)], -0.6, 0.14, 'stone', [eye]); f.prism([[m - R, 11.75], [m + R, 11.75], ...arc(R)], -0.62, -0.6, 'stone'); f.face(eye, [], 0.04, 'glass');
  }
  // --- Looiersgracht 10: white garage front, attic lights in the frieze ------------------------------------------------------------------------------------------------
  {
    const f = f10, L = f.len, ts = [1.0, 2.86, 4.72], w = grid(f, ts, 1.2, [[4.1, 6.0], [6.75, 8.7], [9.2, 10.75]], 'greyBrick'), at = ts.map(t => ({t, w: 1.0, y0: 11.2, y1: 11.65}));
    f.wall(rect(0, L, 3.95, 11.0), w, 'brick', 0, D); w.forEach(h => sash(f, h)); ties(f, [0.12, 1.93, 3.79, L - 0.12], [6.05, 8.8]);
    f.wall(rect(0, L, 11.0, 12.2), at, 'stone', 0, D); f.box(0, L, 10.98, 11.1, 0, 0.08, 'stone'); at.forEach(h => f.glaze(h, {frame: 'dark', lights: 2, bar: 0.05, depth: D}));
    for (const t of [0.22, 1.93, 3.79, L - 0.22]) f.box(t - 0.14, t + 0.14, 11.12, 11.78, 0, 0.12, 'stone'); f.run(corniceProfile(11.78, 12.24, 0.48), 0, L, 'white');
    const gar: Hole = {t: 2.85, w: 2.7, y0: 0.05, y1: 2.85}, d = [0.8, 4.92].map(t => ({t, w: 0.82, y0: 0.05, y1: 2.85})); f.wall(rect(0, L, 0, 3.95), [gar, ...d], 'stone', 0, D); f.box(0, L, 2.98, 3.1, 0, 0.09, 'stone'); f.box(0, L, 3.85, 4.0, 0, 0.09, 'stone');
    f.glaze({...gar, y0: 2.2}, {frame: 'dark', lights: 4, bar: 0.06, depth: D}); f.patch(1.5, 4.2, 0.05, 2.2, -D, 'dark'); for (let i = 0; i < 4; i++) for (const y of [0.25, 0.9, 1.55]) f.box(1.6 + i * 0.66, 2.13 + i * 0.66, y, y + 0.5, -D, -D + 0.05, 'dark'); d.forEach(h => door(f, h, 2.2));
  }
}
