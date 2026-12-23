/**
 * Grand Café De Jaren, Nieuwe Doelenstraat 20-22 (former bank, BAG 0363100012180413).
 *
 * Street: a brick front with an entrance bay (stone arch over steps, O&B mosaic under a gable), window columns under low brick arches, two
 * groups of three shop windows between stone posts, a slotted parapet and the hanging café sign. Amstel: a narrow house under a red hipped
 * roof, the glass café hall with its roof terrace, a round glass stair, the brown back front and a white plastered gable. Outline: BAG;
 * heights: 3DBAG LoD2.2 (ground +0.567 m NAP; its 24 m sliver along the east side belongs to the hotel next door and is left out).
 * Fronts measured on rectified Gemeente Amsterdam panoramas (CC BY 4.0): b_20250108_1349_Track17_Sphere_00015, _00017 and _00018 and
 * TMX7316010203-002546_pano_0000_000129 (street), TMX7316010203-001975_pano_0000_001174, _001175 and _001280 and
 * b_20250108_1041_Track19_Sphere_00025 (Amstel).
 *
 * Native metres from the anchor, x east, z south.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, roof, type Col, type Hole, type P2} from './masonry-front-kit';
import source from './de-jaren-footprints.json';

type P3 = [number, number, number];
const GF = 14.7, PARAPET = 15.4, DECK = 6.6;

/** The letters of the two signs as strokes on a unit cell; a small letter is 1 high, tails and stems go past it. */
const GLYPHS: Record<string, P2[][]> = {
  c: [[[0.75, 0.8], [0.5, 1], [0.2, 0.9], [0, 0.5], [0.2, 0.1], [0.5, 0], [0.75, 0.2]]], a: [[[0.05, 0.85], [0.35, 1], [0.65, 0.85], [0.68, 0]], [[0.68, 0.55], [0.25, 0.55], [0, 0.28], [0.25, 0], [0.68, 0.25]]],
  f: [[[0.65, 1.45], [0.42, 1.5], [0.28, 1.25], [0.28, 0]], [[0, 1], [0.6, 1]]], e: [[[0, 0.52], [0.72, 0.52], [0.6, 0.88], [0.35, 1], [0.1, 0.85], [0, 0.5], [0.1, 0.12], [0.4, 0], [0.7, 0.18]]],
  d: [[[0.7, 1.5], [0.7, 0]], [[0.7, 0.8], [0.4, 1], [0.1, 0.85], [0, 0.5], [0.1, 0.15], [0.4, 0], [0.7, 0.2]]], j: [[[0.4, 1], [0.4, -0.25], [0.2, -0.45], [0, -0.35]], [[0.4, 1.35], [0.4, 1.5]]],
  r: [[[0.1, 1], [0.1, 0]], [[0.1, 0.65], [0.35, 1], [0.6, 0.95]]], n: [[[0.05, 1], [0.05, 0]], [[0.05, 0.7], [0.35, 1], [0.65, 0.85], [0.7, 0]]],
  O: [[[0.4, 0], [0.1, 0.25], [0, 0.75], [0.1, 1.25], [0.4, 1.5], [0.7, 1.25], [0.8, 0.75], [0.7, 0.25], [0.4, 0]]], B: [[[0, 0], [0, 1.5], [0.6, 1.45], [0.72, 1.15], [0.55, 0.82], [0, 0.8]], [[0.55, 0.82], [0.8, 0.4], [0.6, 0], [0, 0]]],
  '&': [[[0.75, 0], [0.1, 1.05], [0.3, 1.4], [0.5, 1.1], [0, 0.35], [0.25, 0], [0.75, 0.55]]],
};
GLYPHS['é'] = [...GLYPHS.e, [[0.3, 1.2], [0.55, 1.45]]];

export function buildDeJaren(_w: number, _d: number, b: BuildingTools) {
  const [P0, P1, P2_, P3_, P4, P5, P6] = source.facadeRing as P2[];
  const p3 = (p: P2, y: number): P3 => [p[0], y, p[1]];
  const plain = (a: P2, e: P2, y0: number, y1: number, c: Col) => { const f = new Front(b, a, e); f.patch(0, f.len, y0, y1, 0, c); };
  const level = (pts: P2[], y: number, c: Col) => { for (const t of T.ShapeUtils.triangulateShape(pts.map(p => new T.Vector2(...p)), [])) roof(b, t.map(i => p3(pts[i], y)), c); };
  /** One letter standing on a front: lower left corner, height of a small letter, stroke half-width. */
  const glyph = (f: Front, ch: string, t: number, y: number, k: number, w: number, o: number, out: number, c: Col) => {
    for (const line of GLYPHS[ch] ?? []) for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]].map(([u, v]) => [t + u * k, y + v * k]), l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l * w, dy = (q[1] - p[1]) / l * w;
      f.slab([[p[0] - dx + dy, p[1] - dy - dx], [q[0] + dx + dy, q[1] + dy - dx], [q[0] + dx - dy, q[1] + dy + dx], [p[0] - dx - dy, p[1] - dy + dx]], o, o + out, c);
    }
  };
  const word = (f: Front, text: string, t0: number, t1: number, y: number, k: number, w: number, o: number, out: number, c: Col) => [...text].forEach((ch, i) => glyph(f, ch, t0 + (i + 0.5) * (t1 - t0) / text.length - 0.36 * k, y, k, w, o, out, c));
  const beam = (f: Front, a: P3, e: P3, w: number, c: Col) => { const c4 = [[w, 0], [0, w], [-w, 0], [0, -w]]; c4.forEach((u, i) => { const v = c4[(i + 1) % 4]; f.quad([a[0] + u[0], a[1], a[2] + u[1]], [a[0] + v[0], a[1], a[2] + v[1]], [e[0] + v[0], e[1], e[2] + v[1]], [e[0] + u[0], e[1], e[2] + u[1]], c); }); };

  // --- Nieuwe Doelenstraat ------------------------------------------------------------------------------------------------------------------
  const S = new Front(b, P1, P2_), len = S.len, cols = [6.15, 9.1, 12.1, 15.1], BAY = 2.75;
  const first: Hole[] = cols.map(t => ({t, w: 1.52, y0: 6.4, y1: 8.8})), second: Hole[] = cols.map(t => ({t, w: 1.52, y0: 10.1, y1: 12.35}));
  const bay1: Hole = {t: BAY, w: 2.7, y0: 6.4, y1: 8.8}, bay2: Hole = {t: BAY, w: 2.7, y0: 10.15, y1: 12.4};
  const porch: Hole = {t: BAY, w: 3.1, y0: 0.75, y1: 5.2, rise: 0.75}, mosaic: Hole = {t: BAY, w: 2.9, y0: 13.7, y1: 16, rise: 1.45};
  const lights: Hole[] = [5.4, 11.3].flatMap(t0 => [0, 1, 2].flatMap(i => [[1.55, 3.25], [3.45, 5.05]].map(([y0, y1]) => ({t: t0 + 0.78 + i * 1.53, w: 1.25, y0, y1}))));
  const slots: Hole[] = cols.flatMap(t => [-2, -1, 0, 1, 2].map(k => ({t: t + k * 0.34, w: 0.15, y0: 13.95, y1: 15.05, rise: 0.07})));
  const crest: P2[] = [[5, PARAPET], [5, 15.95], [4.6, 15.95], [4.6, 16.15], [BAY + 0.45, 17.6], [BAY + 0.45, 18.1], [BAY - 0.45, 18.1], [BAY - 0.45, 17.6], [0.9, 16.15], [0.9, 15.95], [0.4, 15.95], [0.4, PARAPET], [0, PARAPET]];
  {
    const holes = [...first, ...second, bay1, bay2, ...lights, ...slots, porch], rings = holes.map(h => outline(h, 0, h === porch ? 14 : 6)), field = outline(mosaic, 0, 14);
    S.face([[0, 0], [len, 0], [len, PARAPET], ...crest], [...rings, field], 0, 'brick');
    rings.forEach((r, i) => { if (holes[i] !== porch) S.rim(r, -0.24, 0, holes[i].y1 < 5.2 ? 'stone' : 'brick', true); }); S.rim(field, -0.2, 0, 'brick', true);
  }
  /** Low brick arch over a window with cream blocks where it springs. */
  const arched = (h: Hole, rise: number) => {
    const a: Hole = {t: h.t, w: h.w + 0.1, y0: h.y1, y1: h.y1 + rise + 0.04, rise};
    S.hood(a, 'red', 0.3, 0.06); for (const s of [-1, 1]) { const t = h.t + s * (h.w / 2 + 0.24); S.box(t - 0.16, t + 0.16, h.y1 - 0.1, h.y1 + 0.34, 0, 0.09, 'ochre'); }
    S.box(h.t - h.w / 2 - 0.18, h.t + h.w / 2 + 0.18, h.y0 - 0.16, h.y0, 0, 0.14, 'concrete');
  };
  const sash = (f: Front, h: Hole, n: number, split: boolean, tr = 0.6) => {
    const y = h.y0 + (h.y1 - h.y0) * tr, w = h.w / n;
    f.glaze(h, {lights: n, transoms: [y], frame: 'white', bar: 0.1});
    for (let i = 0; i < n; i++) { const m = h.t - h.w / 2 + (i + 0.5) * w; if (split) f.patch(m - 0.05, m + 0.05, h.y0 + 0.1, y - 0.05, -0.17, 'white'); }
  };
  for (const h of first) { sash(S, h, 1, false); arched(h, 0.3); }
  for (const h of second) { sash(S, h, 1, true); arched(h, 0.26); }
  sash(S, bay1, 2, false); arched(bay1, 0.42); sash(S, bay2, 2, true); arched(bay2, 0.42);
  // ground floor windows in their stone cross-frames, with blind arches above
  for (const h of lights) S.glaze(h, {lights: 1, frame: 'dark', bar: 0.06});
  for (const t0 of [5.4, 11.3]) {
    const t1 = t0 + 4.62;
    for (let i = 0; i <= 3; i++) { const t = t0 + 0.015 + i * 1.53; S.box(t - 0.11, t + 0.11, 1.5, 5.3, 0, 0.13, 'stone'); S.box(t - 0.15, t + 0.15, 1.5, 1.75, 0, 0.17, 'stone'); S.box(t - 0.15, t + 0.15, 3.0, 3.2, 0, 0.17, 'stone'); S.slab([[t - 0.12, 5.3], [t + 0.12, 5.3], [t + 0.22, 5.62], [t, 5.86], [t - 0.22, 5.62]], 0, 0.17, 'stone'); }
    S.band(t0 - 0.1, t1 + 0.1, 3.27, 3.43, 0.1, 'stone'); S.band(t0 - 0.1, t1 + 0.1, 5.08, 5.3, 0.11, 'stone');
    for (let i = 0; i < 3; i++) S.hood({t: t0 + 0.78 + i * 1.53, w: 1.15, y0: 5.3, y1: 5.62, rise: 0.28}, 'red', 0.2, 0.06);
  }
  // stone plinth with its ledge, a light course through the piers
  for (const [a, e] of [[0, 0.95], [4.55, len]]) { S.band(a, e, 0, 1.3, 0.08, 'stone'); S.run([[0, 1.3], [0.08, 1.3], [0.2, 1.38], [0.2, 1.48], [0, 1.53]], a, e, 'stone'); }
  for (const [a, e] of [[0, 1], [4.5, 5.2], [10.15, 11.1], [16.05, len]]) { S.box(a, e, 3.2, 3.45, 0, 0.05, 'stone'); S.box(a, e, 5.05, 5.28, 0, 0.05, 'stone'); }
  for (const t of [6.1, 9.4, 12.6, 15.4]) S.box(t - 0.35, t + 0.35, 0.35, 0.7, 0.08, 0.13, 'dark');
  // parapet: slots over a corbelled sill, string course, coping
  for (const h of slots) S.face(outline(h, 0, 6), [], -0.24, 'dark');
  for (const t of cols) { S.box(t - 0.92, t + 0.92, 13.72, 13.9, 0, 0.16, 'concrete'); S.dentils(t - 0.85, t + 0.85, 13.48, 13.72, 0.34, 0.55, 0.12, 'red'); }
  S.band(5, len, 13.12, 13.3, 0.08, 'stone'); for (const t of [4.98, 7.62, 10.6, 13.6, 16.6]) S.box(t - 0.32, t + 0.32, 12.78, 13.02, 0, 0.05, 'ochre');
  S.box(5, len, PARAPET - 0.02, PARAPET + 0.14, -0.35, 0.1, 'stone');
  // corbelled corner shafts of the bay and the end of the front
  for (const t of [0.62, 4.82, len - 0.3]) { S.box(t - 0.24, t + 0.24, 12.9, 15.95, 0, 0.26, 'brick'); S.box(t - 0.19, t + 0.19, 12.4, 12.9, 0, 0.18, 'stone'); S.box(t - 0.12, t + 0.12, 12.05, 12.4, 0, 0.1, 'stone'); S.box(t - 0.3, t + 0.3, 13.5, 13.7, 0, 0.32, 'stone'); S.box(t - 0.3, t + 0.3, 15.95, 16.15, -0.3, 0.32, 'stone'); }
  // mosaic field with its letters, the stepped sill below, brick arches round it
  S.face(outline(mosaic, 0, 14), [], -0.2, 'green'); { const i: Hole = {t: BAY, w: 2.5, y0: 13.9, y1: 15.8, rise: 1.25}; S.slab(outline(i, 0, 14), -0.2, -0.13, 'gold'); }
  glyph(S, 'O', BAY - 0.98, 14.35, 0.62, 0.06, -0.13, 0.05, 'pink'); glyph(S, 'B', BAY + 0.42, 14.35, 0.62, 0.06, -0.13, 0.05, 'pink'); glyph(S, '&', BAY - 0.16, 14.42, 0.32, 0.035, -0.13, 0.05, 'pink');
  S.hood(mosaic, 'red', 0.2, 0.08); S.hood(mosaic, 'red', 0.14, 0.13, 0.2);
  for (const [w, y] of [[1.75, 13.56], [1.25, 13.72], [0.7, 13.88], [0.3, 14.02]]) S.box(BAY - w, BAY + w, y - 0.16, y, -0.2, 0.12, 'stone');
  // copings of the gable
  for (const s of [-1, 1]) { const r: P2[] = [[BAY + s * 0.45, 17.6], [BAY + s * 1.85, 16.15], [BAY + s * 2.05, 16.15], [BAY + s * 0.45, 17.86]]; S.slab(s < 0 ? [...r].reverse() : r, -0.35, 0.12, 'stone'); }
  S.box(BAY - 0.55, BAY + 0.55, 18.08, 18.28, -0.35, 0.14, 'stone');
  // porch: deep stone arch, panelled jambs, dark doors under a barred fanlight, steps
  {
    const D = 1.25, h = outline(porch, 0, 14), big: Hole = {...porch, w: porch.w + 0.9, y1: porch.y1 + 0.5, rise: 0.85};
    S.rim(h, -D, 0, 'stone', true, (p, q) => p[1] < 0.8 && q[1] < 0.8); S.slab([...outline({...big, y0: 0.75}, 0, 14)], 0, 0.1, 'stone', [h]);
    S.keystone(porch, 'stone', 0.75, 0.02, 0.78, 0.16); for (const s of [-1, 1]) S.slab([[BAY + s * 0.95 - 0.3, 5.4], [BAY + s * 0.95 + 0.3, 5.4], [BAY + s * 1.02 + 0.32, 5.82], [BAY + s * 1.02 - 0.32, 5.82]], 0, 0.14, 'stone');
    const door: Hole = {t: BAY, w: 1.8, y0: 0.75, y1: 3.1}, fan: Hole = {t: BAY, w: 1.8, y0: 3.45, y1: 4.75, rise: 0.3}, eyes: Hole[] = [-1.24, 1.24].map(s => ({t: BAY + s, w: 0.42, y0: 2, y1: 3.1}));
    S.face(h, [door, fan, ...eyes].map(q => outline(q)), -D, 'stone'); for (const q of [door, fan, ...eyes]) S.rim(outline(q), -D - 0.2, -D, 'stone', true, (u, v) => u[1] < 0.8 && v[1] < 0.8);
    S.glaze(door, {lights: 2, transoms: [1.3], frame: 'bronze', bar: 0.13, depth: 0.2}, -D); S.glaze(fan, {lights: 3, frame: 'bronze', bar: 0.08, depth: 0.2}, -D); for (const q of eyes) S.glaze(q, {lights: 3, transoms: [2.4, 2.75], frame: 'dark', bar: 0.04, depth: 0.2}, -D);
    for (const s of [-1, 1]) for (const k of [1.08, 1.36]) S.box(BAY + s * k - 0.09, BAY + s * k + 0.09, 3.35, 4.55, -D, -D + 0.12, 'stone');
    S.box(0.95, 4.55, 0, 0.74, 0, 0.06, 'stone');
    for (let i = 0; i < 4; i++) S.box(BAY - 1.5 - i * 0.1, BAY + 1.5 + i * 0.1, 0.54 - i * 0.18, 0.71 - i * 0.18, i ? 0 : -D, 0.3 + i * 0.3, 'concrete');
    for (const s of [-1, 1]) { S.box(BAY + s * 2.0 - 0.18, BAY + s * 2.0 + 0.18, 0, 1.1, 0.1, 1.25, 'stone'); }
  }
  // the hanging sign on three brackets, lettered on both sides
  {
    const t = 10.68, o0 = 0.28, o1 = 1.18, y0 = 3.75, y1 = 9.15;
    S.box(t - 0.06, t + 0.06, y0, y1, o0, o1, 'blue'); for (const y of [y0 - 0.03, 6.4, y1 - 0.02]) S.box(t - 0.035, t + 0.035, y, y + 0.07, 0, o1 + 0.12, 'concrete');
    for (const f of [new Front(b, S.at(t + 0.06, o1), S.at(t + 0.06, o0)), new Front(b, S.at(t - 0.06, o0), S.at(t - 0.06, o1))]) {
      const m = f.len / 2; [...'dejaren'].forEach((c, i) => glyph(f, c, m - 0.13, 8.02 - i * 0.55 - (i > 1 ? 0.16 : 0), 0.36, 0.028, 0, 0.03, 'white'));
      word(f, 'café', 0.1, f.len - 0.1, 8.62, 0.19, 0.016, 0, 0.03, 'white'); word(f, 'café', 0.1, f.len - 0.1, 3.95, 0.19, 0.016, 0, 0.03, 'white');
    }
  }
  // flagpole
  beam(S, [7.65, 6.55, 0.12], [7.95, 16.6, 2.5], 0.055, 'stone'); S.box(7.5, 7.8, 6.4, 6.75, 0, 0.24, 'dark'); for (const s of [-0.8, 0.8]) beam(S, [7.7 + s, 9.5, 0.02], [7.77, 10.3, 1.0], 0.02, 'dark');
  // back of the parapet over the flat roof
  new Front(b, S.at(len, -0.35), S.at(0, -0.35)).face([[0, GF - 0.1], [len, GF - 0.1], ...crest.map(([t, y]) => [len - t, y] as P2).reverse(), [0, PARAPET]], [], 0, 'brick');
  S.rim([[0, PARAPET], [0.4, PARAPET], [0.4, 15.95], [0.9, 15.95], [0.9, 16.15]].reverse() as P2[], -0.35, 0, 'brick', false, (p, q) => p[0] === 0.9 && q[0] === 0 || p[0] === 0 && q[0] === 0.9);

  // --- narrow house on the Amstel ------------------------------------------------------------------------------------------------------------
  const WB: P2 = [-1.93, 9.27], KC: P2 = [1.57, 6.63], KE = 14.1;
  const K = new Front(b, P3_, P4), KS = new Front(b, P4, KC), rows: [number, number][] = [[3.35, 5.95], [7, 9.45]];
  /** Tall window with a flat brick arch, white frame; the top storey has small panes, the lowest one bars. */
  const kw = (f: Front, h: Hole, kind: 'tall' | 'small' | 'bars') => {
    if (kind === 'tall') sash(f, h, 1, true, 0.66); else f.glaze(h, kind === 'small' ? {lights: 4, transoms: [0.25, 0.5, 0.75].map(k => h.y0 + (h.y1 - h.y0) * k), frame: 'white', bar: 0.065} : {lights: 2, transoms: [h.y1 - 0.5], frame: 'white', bar: 0.09});
    f.box(h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, h.y0 - 0.12, h.y0, 0, 0.1, 'ochre');
    for (let i = 0; i < 7; i++) { const u = h.t + (i - 3) * h.w / 6.6, k = (i - 3) * 0.035; f.slab([[u - 0.07, h.y1 + 0.04], [u + 0.07, h.y1 + 0.04], [u + 0.07 + k, h.y1 + 0.34], [u - 0.07 + k, h.y1 + 0.34]], 0, 0.05, 'red'); }
    if (kind === 'bars') for (let i = 0; i < 7; i++) { const t = h.t + (i - 3) * h.w / 7.4; f.box(t - 0.018, t + 0.018, h.y0 + 0.05, h.y1 - 0.05, -0.05, -0.01, 'dark'); }
  };
  {
    const ts = [1.36, 3.18], tall = ts.flatMap(t => rows.map(([y0, y1]) => ({t, w: 1.3, y0, y1}))), small = ts.map(t => ({t, w: 1.25, y0: 10.45, y1: 12.4})), low = ts.map(t => ({t, w: 1.25, y0: 1.05, y1: 2.6}));
    K.wall(rect(0, K.len, 0, KE), [...tall, ...small, ...low], 'greyBrick'); tall.forEach(h => kw(K, h, 'tall')); small.forEach(h => kw(K, h, 'small')); low.forEach(h => kw(K, h, 'bars'));
    const us = [2.35, 5.2], tallS = us.flatMap(t => rows.map(([y0, y1]) => ({t, w: 1.25, y0, y1}))), smallS = [...us, 8.2, 10.6].map(t => ({t, w: 1.2, y0: 10.45, y1: 12.4})), doors: Hole[] = [{t: 2.35, w: 1.15, y0: 0.12, y1: 2.5}, {t: 5, w: 1.9, y0: 0.12, y1: 2.5}];
    KS.wall(rect(0, KS.len, 0, KE), [...tallS, ...smallS, ...doors], 'greyBrick'); tallS.forEach(h => kw(KS, h, 'tall')); smallS.forEach(h => kw(KS, h, 'small'));
    KS.glaze(doors[0], {lights: 1, transoms: [1.9], frame: 'bronze', bar: 0.14}); KS.glaze(doors[1], {lights: 3, transoms: [0.95], frame: 'white', bar: 0.12});
    for (const f of [K, KS]) { f.band(0, f.len, 0, 0.45, 0.06, 'stone'); f.band(0, f.len, 12.82, 13, 0.07, 'ochre'); f.run([[0, 13], [0.05, 13], [0.05, 13.5], [0.2, 13.55], [0.45, 13.85], [0.45, 14.05], [0, 14.12]], f === K ? -0.3 : -0.45, f.len, 'ochre'); }
    K.column(0.12, 0.14, 0.3, 13, 0.06, 'copper', 6);
    // red hipped roof, open side against the white gable
    const e = (f: Front, t: number, o: number): P3 => p3(f.at(t, o), KE), a = e(K, -0.3, 0.42), c = p3(KS.at(-0.42, 0.42), KE), d = p3(KS.at(KS.len, 0.42), KE), w = p3([WB[0] - 0.1, WB[1] + 0.05], KE), r0: P3 = [6.5, 17, 17.35], r1: P3 = [(WB[0] + KC[0]) / 2, 17, (WB[1] + KC[1]) / 2];
    roof(b, [a, c, r0], 'slate'); roof(b, [c, d, r1, r0], 'slate'); roof(b, [w, a, r0, r1], 'slate');
    { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...a, ...w, ...d, ...a, ...d, ...c], 3)); g.computeVertexNormals(); b.add(g, 'ochre'); }
    // white dormer on the terrace side
    const D: Hole = {t: 8.6, w: 0.9, y0: 15.02, y1: 15.8}; KS.box(7.95, 9.25, 14.1, 16.05, -2.0, -0.34, 'copper'); KS.wall(rect(7.95, 9.25, 14.1, 16.05), [D], 'copper', -0.15, 0.12); KS.rim(rect(7.95, 9.25, 14.1, 16.05), -0.34, -0.15, 'copper'); KS.glaze(D, {lights: 2, frame: 'white', depth: 0.12, bar: 0.07}, -0.15); KS.box(7.85, 9.35, 16.05, 16.2, -2.1, -0.02, 'copper');
    const ch = K.at(1.1, -5.5); { const f = new Front(b, [ch[0] - 0.4, ch[1] + 0.4], [ch[0] + 0.4, ch[1] + 0.4]); for (const [y0, y1, m, c0] of [[14.5, 17.4, 0, 'greyBrick'], [17.4, 17.6, 0.08, 'stone']] as [number, number, number, Col][]) { f.box(-m, 0.8 + m, y0, y1, -0.8 - m, m, c0); new Front(b, [ch[0] + 0.4 + m, ch[1] - 0.4 - m], [ch[0] - 0.4 - m, ch[1] - 0.4 - m]).patch(0, 0.8 + 2 * m, y0, y1, 0, c0); } }
  }
  // party wall on the west side, under its two roofs
  { const f = new Front(b, P2_, P3_), k = Math.hypot(WB[0] - P2_[0], WB[1] - P2_[1]); f.face([[0, 0], [f.len, 0], [f.len, KE], [k, KE], [k, GF + 0.1], [0, GF + 0.1]], [], 0, 'greyBrick'); }

  // --- main building over the terrace ---------------------------------------------------------------------------------------------------------
  const GE: P2 = [3.7, 5], BA: P2 = [3.9, 5.9], BE: P2 = [13.8, 0.5];
  { // white plastered gable
    const f = new Front(b, WB, GE), L = f.len, m = L / 2, hs: Hole[] = [{t: 5.75, w: 1.2, y0: 11.05, y1: 13.3}, {t: 4.55, w: 0.62, y0: 15.75, y1: 16.4}, {t: 5.4, w: 0.62, y0: 15.75, y1: 16.4}];
    f.wall([[0, 0], [L, 0], [L, 14.9], [m, 19.9], [0, 14.9]], hs, 'ochre'); sash(f, hs[0], 1, true); hs.slice(1).forEach(h => f.glaze(h, {lights: 1, frame: 'white', bar: 0.07}));
    f.band(4.5, L - 0.05, 14.6, 14.78, 0.08, 'copper'); f.box(4.4, 6.0, 15.55, 15.7, 0, 0.09, 'copper'); f.box(m - 0.24, m + 0.24, 17.4, 20.35, 0, 0.18, 'ochre'); f.box(m - 0.36, m + 0.36, 20.35, 20.5, -0.4, 0.28, 'stone');
    for (const s of [-1, 1]) { const r: P2[] = [[m, 19.9], [m + s * (m + 0.12), 14.82], [m + s * (m + 0.12), 15.04], [m, 20.12]]; f.slab(s < 0 ? [...r].reverse() : r, -0.3, 0.1, 'stone'); }
    // its red saddle roof, hipped behind the street parapet
    const A0: P2 = [-10.95, -4.2], A1: P2 = [-5.05, -7.85], r0: P3 = p3(f.at(m, 0), 19.9), r1: P3 = [-6.3, 19.9, -3.4], y = 14.9;
    roof(b, [p3(WB, y), p3(A0, y), r1, r0], 'slate'); roof(b, [p3(GE, y), p3(A1, y), r1, r0], 'slate'); roof(b, [p3(A0, y), p3(A1, y), r1], 'slate');
    plain(GE, A1, GF, y, 'greyBrick'); plain(A1, A0, GF, y, 'greyBrick');
  }
  {
    const f = new Front(b, BA, BE), L = f.len, ts = [1.95, 4.4, 6.95, 9.4], up: Hole[] = ts.map(t => ({t, w: 1.6, y0: 11, y1: 13.8})), low: Hole[] = ts.slice(1).map(t => ({t, w: 1.6, y0: DECK + 0.1, y1: 9.6}));
    const sl: Hole[] = [1.35, 1.75, 2.15, L - 2.15, L - 1.75, L - 1.35].map(t => ({t, w: 0.2, y0: 14.95, y1: 15.5}));
    f.wall(rect(0, L, 0, 15.8), [...up, ...low, ...sl], 'greyBrick'); for (const h of [...up, ...low]) { sash(f, h, 1, true, 0.64); f.box(h.t - 0.95, h.t + 0.95, h.y1, h.y1 + 0.16, 0, 0.12, 'ochre'); if (h.y0 > 10) f.box(h.t - 0.95, h.t + 0.95, h.y0 - 0.14, h.y0, 0, 0.12, 'ochre'); }
    sl.forEach(h => f.face(outline(h), [], -0.24, 'dark')); for (const t of [3.6, L / 2, L - 3.6]) { f.disc(t, 15.2, 0.24, 0.06, 'stone', 8); f.disc(t, 15.2, 0.12, 0.1, 'red', 8); }
    f.box(0.9, L - 0.9, 15.8, 15.94, -0.35, 0.1, 'stone'); f.band(0.9, L - 0.9, 14.5, 14.64, 0.07, 'red');
    for (const t of [0.45, L - 0.45]) { f.box(t - 0.45, t + 0.45, 13, 16.3, -0.35, 0.16, 'greyBrick'); f.box(t - 0.32, t + 0.32, 12.5, 13, 0, 0.1, 'greyBrick'); f.box(t - 0.52, t + 0.52, 16.3, 16.46, -0.42, 0.24, 'stone'); f.disc(t, 15.4, 0.2, 0.2, 'stone', 8); }
    const k = new Front(b, f.at(L, -0.35), f.at(0, -0.35)); k.patch(0, L, GF, 15.8, 0, 'greyBrick'); for (const t of [0.45, L - 0.45]) k.patch(t - 0.45, t + 0.45, 15.8, 16.3, 0, 'greyBrick');
    plain(GE, BA, 0, GF, 'greyBrick'); plain(BE, P1, 0, GF, 'greyBrick');
    level([P1, P2_, WB, GE, BA, BE], GF, 'concrete');
    // grey plant room on the flat roof
    const pr: P2[] = [[4.9, -4.4], [7.9, -6.7], [6.7, -8.8], [3.6, -7]]; pr.forEach((p, i) => { const g = new Front(b, p, pr[(i + 1) % 4]); g.patch(0, g.len, GF, 17, 0, 'copper'); g.band(0, g.len, 16.8, 17.06, 0.08, 'concrete'); }); level(pr, 17, 'concrete');
  }

  // --- glass café hall, its terrace and the round glass stair -----------------------------------------------------------------------------
  const rail = (f: Front, t0: number, t1: number) => { const n = Math.round((t1 - t0) / 0.3); for (const y of [DECK + 0.42, DECK + 1.3]) f.box(t0, t1, y, y + 0.07, 0.04, 0.12, 'copper'); for (let i = 0; i <= n; i++) { const t = t0 + 0.03 + i * (t1 - t0 - 0.06) / n, w = i % 5 ? 0.018 : 0.035; f.box(t - w, t + w, DECK + 0.3, DECK + 1.32, 0.05, 0.11, 'copper'); } };
  const hall = (f: Front, door: number | null) => {
    const n = Math.round(f.len / 1.02), w = f.len / n, holes: Hole[] = [], d: Hole | null = door === null ? null : {t: (door + 0.5) * w + w / 2, w: 2 * w - 0.12, y0: 1.2, y1: 4.35};
    for (let i = 0; i < n; i++) { const t = (i + 0.5) * w; if (door === null || i < door || i > door + 1) holes.push({t, w: w - 0.1, y0: 2.3, y1: 4.35}); holes.push({t, w: w - 0.1, y0: 4.47, y1: 5.95}); }
    f.wall(rect(0, f.len, 0, 6.05), [...holes, ...(d ? [d] : [])], 'copper', 0, 0.16); holes.forEach(h => f.face(outline(h), [], -0.16, 'glass'));
    if (d) { f.glaze(d, {lights: 2, transoms: [2, 3.6], frame: 'white', bar: 0.1, depth: 0.16}); for (let i = 0; i < 5; i++) f.box(d.t - 1.05, d.t + 1.05, 0.96 - i * 0.24, 1.2 - i * 0.24, 0.1, 0.4 + i * 0.28, 'concrete'); }
    for (const [a, e] of d ? [[0, d.t - d.w / 2 - 0.05], [d.t + d.w / 2 + 0.05, f.len]] : [[0, f.len]]) { f.band(a, e, 0, 2.1, 0.1, 'greyBrick'); f.band(a, e, 2.1, 2.26, 0.16, 'stone'); }
    f.box(0, f.len, 6.05, 6.9, -0.3, 0.16, 'ochre'); f.box(0, f.len, 5.95, 6.08, 0, 0.1, 'dark'); rail(f, 0.05, f.len - 0.05);
  };
  const H = new Front(b, P5, P6), HS = new Front(b, P6, P0); hall(H, 4); hall(HS, null);
  word(H, 'café', 4.2, 6.2, 6.32, 0.26, 0.024, 0.16, 0.04, 'dark'); word(H, 'de', 7, 8, 6.32, 0.26, 0.024, 0.16, 0.04, 'dark'); word(H, 'jaren', 8.6, 11.1, 6.32, 0.26, 0.024, 0.16, 0.04, 'dark');
  level([P5, P6, P0, BE, BA, GE, KC], DECK, 'concrete');
  {
    const ring: P2[] = [KS.at(8.95), [5.85, 10.3], [6.35, 9], [6, 7.6], [5.25, 6.45], [4.6, 5.52]], Y = 9.65;
    ring.slice(1).forEach((q, i) => {
      const f = new Front(b, ring[i], q), n = 2, w = f.len / n, hs: Hole[] = []; for (let k = 0; k < n; k++) for (const [y0, y1] of [[DECK + 0.25, 8.15], [8.25, Y - 0.1]]) hs.push({t: (k + 0.5) * w, w: w - 0.1, y0, y1});
      f.wall(rect(0, f.len, DECK - 0.05, Y), hs, 'copper', 0, 0.1); hs.forEach(h => f.face(outline(h), [], -0.1, 'glass')); f.box(-0.03, f.len + 0.03, Y, 10.1, -0.2, 0.14, 'concrete');
    });
    level([...ring, BA, GE, KC], 10.08, 'concrete');
  }
}
