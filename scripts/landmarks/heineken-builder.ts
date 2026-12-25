/**
 * Heineken Experience, the old brewery on the Stadhouderskade (BAG pand 0363100012166152): four buildings in one wall of 97 m.
 * From the viewer's left: the malt silo of buff brick with its five ribs, the brew house with two towers, the glass entrance, and the long
 * windowless hall with HEINEKEN BROUWERIJ on it, whose gable stands on the Ferdinand Bolstraat.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto the pand's own front: recording_2025-07-14_05-25-22_00048, _00053, _00056,
 * _00059, _00061 and _00064; the gable from recording_2025-09-29_09-14-27_01482 and TMX7316010203-001532_pano_0000_000172. Roofs and the
 * low buildings behind follow 3DBAG LoD2.2 (CC BY 4.0), squared up. The back is not visible from any street and stays plain.
 *
 * Native frame: x east, z south, y up from the pavement; heights in the code count from 0.52 m NAP. `t` runs along the front from its east end, `w` is metres behind it.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import {letters, solid} from './shell-front-kit';

type P3 = [number, number, number];
const SALMON: Col = 'brick', BUFF: Col = 'ochre', HALL: Col = 'greyBrick', PLINTH: Col = 'copper', ARCH: Col = 'concrete', STONE: Col = 'stone', WHITE: Col = 'white';
const FRAME: Col = 'frame', TILE: Col = 'slate', BRONZE: Col = 'bronze', LETTER: Col = 'pink', GREEN: Col = 'green', DARK: Col = 'dark';
/** The pavement lies 0.35 m over the frame's zero, so everything is measured from there and set down by that much. */
const PAVEMENT = 0.35, FOOT = 0.05, WEST: P2 = [-47.11, -24.78], EAST: P2 = [49.27, -15.33];
const flat = (t: number, w: number, y0: number, y1: number, rise = 0): Hole => ({t, w, y0, y1, rise});

export function buildHeinekenExperience(tools: BuildingTools) {
  const b = {add: (g: T.BufferGeometry, c: Col) => tools.add(g.translate(0, -PAVEMENT, 0), c)} as BuildingTools;
  const f = new Front(b, EAST, WEST);
  silo(f); brewHouse(f); entrance(f); hall(f); gable(b, f); roofSign(f); behind(b);
}

/** Faces of a block from depth w0 to w1; the front is left out where a detailed wall stands. */
function block(f: Front, t0: number, t1: number, w0: number, w1: number, y0: number, y1: number, c: Col, top: Col | null = TILE, front = false) {
  if (front) f.quad([t0, y0, -w0], [t1, y0, -w0], [t1, y1, -w0], [t0, y1, -w0], c);
  f.quad([t1, y0, -w1], [t0, y0, -w1], [t0, y1, -w1], [t1, y1, -w1], c);
  f.quad([t0, y0, -w1], [t0, y0, -w0], [t0, y1, -w0], [t0, y1, -w1], c);
  f.quad([t1, y0, -w0], [t1, y0, -w1], [t1, y1, -w1], [t1, y1, -w0], c);
  if (top) f.quad([t0, y1, -w0], [t1, y1, -w0], [t1, y1, -w1], [t0, y1, -w1], top);
}
/** Sloping roof from one level rectangle [t0, t1, w0, w1] up to a smaller one, with a flat cap. */
function hip(f: Front, lo: number[], y0: number, hi: number[], y1: number, c: Col, cap: Col = c) {
  const ring = ([a, z, p, q]: number[], y: number): P3[] => [[a, y, -p], [z, y, -p], [z, y, -q], [a, y, -q]], l = ring(lo, y0), h = ring(hi, y1);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; f.quad(l[i], l[j], h[j], h[i], c); }
  f.quad(h[0], h[1], h[2], h[3], cap);
}
const pane = (f: Front, h: Hole, lights = 2, transoms: number[] = [], o = 0, depth = 0.22) => f.glaze(h, {frame: FRAME, depth, bar: 0.07, lights, transoms, rail: true}, o);

/** The malt silo of 1912: a blank buff wall between ribs, on a dark brick foot with low windows. */
function silo(f: Front) {
  const T1 = 18.15, TOP = 21.4, low = [5.0, 8.1, 11.2, 14.2].map(t => flat(t, 1.9, 2.25, 3.35)), slit = flat(16.7, 0.65, 2.55, 3.25), louvre = flat(16.85, 1.5, 5.7, 7.4), holes = [...low, slit, louvre];
  f.wall(rect(0, T1, FOOT, TOP), holes, BUFF, 0, 0.24);
  for (const h of low) { pane(f, h, 3); f.box(h.t - 1.0, h.t + 1.0, 2.02, 2.25, 0.08, 0.3, GREEN); }
  pane(f, slit); pane(f, louvre, 5);
  // the dark foot steps up at both ends
  const foot: P2[] = [[0, FOOT], [T1, FOOT], [T1, 4.75], [15.7, 4.75], [15.7, 3.65], [2.3, 3.65], [2.3, 5.6], [1.85, 5.6], [1.85, 7.35], [0, 7.35]];
  f.slab(foot, 0, 0.08, PLINTH, [...low, slit].map(h => outline(h)));
  f.box(-0.02, 1.95, 7.35, 7.5, 0, 0.16, STONE); f.box(1.95, 3.2, 6.75, 6.9, 0, 0.12, STONE); f.box(15.6, T1, 4.75, 4.92, 0, 0.16, STONE); f.box(16.0, 17.7, 5.45, 5.62, 0, 0.16, STONE);
  f.box(3.75, 15.4, 3.35, 3.6, 0.08, 0.2, STONE);
  // ribs with a stone foot and head; the blank panels between them lie back
  const ribs = [0.55, 3.75, 6.85, 9.85, 12.85, 15.85], head = [20.2, 19.5, 18.9, 18.9, 18.9, 19.5];
  ribs.forEach((t, i) => { if (i) { f.box(t - 0.26, t + 0.26, 7.5, head[i], 0, 0.28, BUFF); f.box(t - 0.27, t - 0.04, 7.5, head[i], 0.28, 0.33, HALL); f.box(t - 0.34, t + 0.34, head[i], head[i] + 0.18, 0, 0.36, STONE); f.box(t - 0.14, t + 0.14, 7.0, 7.32, 0, 0.3, STONE); } });
  f.box(3.3, 16.3, 7.32, 7.5, 0, 0.38, STONE);
  // stepped corners under the coping
  for (const [l, r, y] of [[0, 0.75, 19.4], [0.75, 1.9, 20.0], [T1 - 1.1, T1 - 0.05, 19.6]]) f.box(l, r, y, y + 0.16, 0, 0.18, STONE);
  f.box(0, T1, TOP - 0.55, TOP - 0.4, 0, 0.12, STONE); solid(f, 0, T1, TOP - 0.02, TOP + 0.16, -0.4, 0.2, STONE);
  block(f, 0, T1, 0, 17.3, FOOT, TOP, BUFF);
  hip(f, [2.2, 15.4, 3.0, 14.2], TOP, [6.8, 13.2, 7.6, 10.6], 28, TILE); block(f, 7.6, 13.3, 7.8, 10.4, 27, 31, PLINTH, TILE, true);
}

/** The brew house: four bays under round relief arches between two corbelled towers. */
function brewHouse(f: Front) {
  const L = 18.2, R = 40.25, bays = [21.52, 26.53, 31.54, 36.51], EAVE = 19.75, TOWER = 23.05, groups: {h: Hole[]; kind: string}[] = [];
  for (const [i, c] of bays.entries()) {
    const duo = (d: number, w: number, y0: number, y1: number, rise = 0) => [flat(c - d, w, y0, y1, rise), flat(c + d, w, y0, y1, rise)];
    groups.push({kind: 'ground', h: duo(0.87, 1.2, 2.4, 4.75)}, {kind: 'arch', h: duo(0.87, 1.16, 6.25, 9.15, 0.58)}, {kind: 'eye', h: [flat(c, 0.86, 9.32, 10.18, 0.43)]},
      {kind: 'pair', h: duo(0.62, 0.88, 11.3, 12.95, 0.14)}, {kind: 'pair', h: duo(0.62, 0.88, 13.85, 15.5, 0.14)});
    if (i % 3 === 0) groups.push({kind: 'tower', h: duo(0.62, 0.84, 17.3, 19.55, 0.42)});
    else groups.push({kind: 'triple', h: [-0.83, 0, 0.83].map(d => flat(c + d, 0.54, 17.25, 18.45, 0.27))});
  }
  const eyes = groups.filter(g => g.kind === 'eye').map(g => ringOf(g.h[0])), holes = groups.filter(g => g.kind !== 'eye').flatMap(g => g.h);
  const [l, r] = [24.65, 33.75], ring: P2[] = [[L, FOOT], [R, FOOT], [R, TOWER], [r, TOWER], [r, EAVE], [l, EAVE], [l, TOWER], [L, TOWER]];
  f.face(ring, [...holes.map(h => outline(h)), ...eyes], 0, SALMON);
  for (const h of holes) f.rim(outline(h), -0.24, 0, SALMON, true);
  for (const e of eyes) { f.rim(e, -0.24, 0, SALMON, true); f.face(e, [], -0.24, 'glass'); const c = centre(e); f.face(e, [e.map(([t, y]) => [c[0] + (t - c[0]) * 0.82, c[1] + (y - c[1]) * 0.82] as P2)], -0.18, FRAME); }
  for (const g of groups) if (g.kind !== 'eye') for (const h of g.h) pane(f, h, g.kind === 'triple' ? 1 : 2, g.kind === 'ground' ? [3.95] : g.kind === 'arch' ? [7.1, 8.55] : g.kind === 'tower' ? [18.4, 19.1] : g.kind === 'pair' ? [(h.y0 + h.y1) / 2 + 0.25] : []);
  for (const [i, c] of bays.entries()) {
    // orange relief arch over each pair, on stone springers, with a keystone
    f.hood(round(c, 3.35, 6, 10.35), ARCH, 0.5, 0.05); f.box(c - 0.2, c + 0.2, 10.25, 11.0, 0, 0.1, STONE);
    for (const s of [-1, 1]) { f.box(c + s * 1.95 - 0.32, c + s * 1.95 + 0.32, 8.4, 8.68, 0, 0.09, STONE); f.hood(round(c + s * 0.87, 1.16, 6.25, 9.15), ARCH, 0.2, 0.04); }
    f.box(c - 1.95, c + 1.95, 6.0, 6.25, 0, 0.14, STONE); f.box(c - 1.95, c + 1.95, 4.8, 5.08, 0, 0.08, STONE); f.box(c - 1.95, c + 1.95, 2.14, 2.4, 0, 0.14, STONE);
    for (const y of [11.3, 13.85]) f.box(c - 1.2, c + 1.2, y - 0.2, y, 0, 0.12, STONE);
    if (i % 3) f.box(c - 1.25, c + 1.25, 17.16, 17.25, 0, 0.1, STONE);
    else { f.hood(round(c, 2.0, 17, 19.75), ARCH, 0.34, 0.05); }
  }
  // tower crowns: five round corbel arches and a dark coping
  for (const [p, q] of [[L, l], [r, R]]) {
    f.corbelArches(p + 0.7, q - 0.7, 21.0, 22.45, (q - p - 1.4) / 5, SALMON, STONE, 0.16); f.box(p, p + 0.7, 20.6, 22.45, 0, 0.16, SALMON); f.box(q - 0.7, q, 20.6, 22.45, 0, 0.16, SALMON);
    f.box(p - 0.04, q + 0.04, 22.45, 22.7, 0, 0.22, STONE); solid(f, p - 0.08, q + 0.08, TOWER - 0.35, TOWER + 0.02, -0.5, 0.34, TILE);
    block(f, p, q, 0, 2.6, 19, TOWER, SALMON);
  }
  for (const [p, q] of [[L - 0.12, L + 0.55], [R - 0.55, R + 0.05]]) { f.box(p, q, 15.45, 16.0, 0, 0.42, STONE); f.box(p + 0.12, q - 0.1, 14.9, 15.45, 0, 0.26, STONE); f.box(p + 0.12, q - 0.1, 16.0, 20.6, 0, 0.16, SALMON); }
  for (const t of [l - 0.3, r + 0.3]) f.box(t - 0.3, t + 0.3, 18.0, 18.35, 0, 0.2, STONE);
  // the painted band with the firm's old name
  f.box(18.85, 39.1, 16.02, 16.98, 0, 0.05, STONE); letters(f, "HEINEKEN'S · BIERBROUWERIJ · MAATSCHAPPIJ", 29.0, 16.2, 0.6, 17.8, 0.05, 0.085, LETTER);
  // green gutter on corbels, tiled slope, two dormers
  f.dentils(l + 0.1, r - 0.1, 19.0, 19.4, 0.62, 0.36, 0.2, STONE); solid(f, l, r, 19.4, 19.8, -0.1, 0.42, FRAME);
  f.quad([l, 19.8, 0.1], [r, 19.8, 0.1], [r, 22.9, -2.6], [l, 22.9, -2.6], TILE);
  for (const t of [26.75, 31.75]) {
    const q = flat(t, 0.72, 20.05, 20.95); f.face(outline(q), [], 0.16, 'glass'); f.face(rect(t - 0.5, t + 0.5, 19.8, 21.05), [outline(q)], 0.22, TILE);
    f.quad([t - 0.5, 19.8, -1.2], [t - 0.5, 19.8, 0.22], [t - 0.5, 21.05, 0.22], [t - 0.5, 21.05, -1.2], TILE); f.quad([t + 0.5, 19.8, 0.22], [t + 0.5, 19.8, -1.2], [t + 0.5, 21.05, -1.2], [t + 0.5, 21.05, 0.22], TILE);
    const a: P3 = [t, 21.95, -0.35]; f.tris([[t - 0.65, 21.0, 0.36], [t + 0.65, 21.0, 0.36], a, [t + 0.65, 21.0, 0.36], [t + 0.65, 21.0, -1.6], a, [t - 0.65, 21.0, -1.6], [t - 0.65, 21.0, 0.36], a, [t + 0.65, 21.0, -1.6], [t - 0.65, 21.0, -1.6], a], TILE);
  }
  f.box(L, R, FOOT, 1.2, 0, 0.1, STONE);
  for (const t of [L + 0.12, R - 0.1]) f.box(t - 0.06, t + 0.06, 1.2, 14.9, 0, 0.13, STONE);
  block(f, L, R, 0, 16.1, FOOT, 19.4, SALMON, null); block(f, L, R, 2.6, 16.1, 19.4, 22.9, SALMON);
  // the glass lantern over the brew hall
  const [p, q, m, n] = [25.7, 30.5, 6.0, 11.2];
  block(f, p, q, m, n, 22.6, 23.1, FRAME, null, true); block(f, p + 0.05, q - 0.05, m + 0.05, n - 0.05, 23.1, 27.9, 'canopyGlass', null, true);
  for (let i = 0; i <= 4; i++) { const t = p + (q - p) * i / 4; for (const w of [m, n]) f.put(bar(t, 25.5, -w, 0.12, 4.8, 0.12), FRAME); }
  for (let i = 1; i < 4; i++) { const w = m + (n - m) * i / 4; for (const t of [p, q]) f.put(bar(t, 25.5, -w, 0.12, 4.8, 0.12), FRAME); }
  hip(f, [p - 0.5, q + 0.5, m - 0.5, n + 0.5], 27.9, [27.95, 28.25, 8.4, 8.8], 30.8, TILE);
  f.quad([p - 0.5, 27.9, -n - 0.5], [q + 0.5, 27.9, -n - 0.5], [q + 0.5, 27.9, -m + 0.5], [p - 0.5, 27.9, -m + 0.5], TILE);
}
const centre = (r: P2[]): P2 => [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length];
const ringOf = (h: Hole): P2[] => Array.from({length: 16}, (_, k) => { const a = k * Math.PI / 8; return [h.t + h.w / 2 * Math.cos(a), (h.y0 + h.y1) / 2 + h.w / 2 * Math.sin(a)] as P2; });
const bar = (x: number, y: number, z: number, w: number, h: number, d: number) => new T.BoxGeometry(w, h, d).translate(x, y, z);

/** The entrance of today: a buff wall hung over a front of glass, with the bronze pier between the doors. */
function entrance(f: Front) {
  const L = 40.35, R = 53.9, TOP = 22.6, HEAD = 9.55, glass = flat(46.95, 12.4, 0.36, HEAD), z = -0.35;
  f.wall(rect(L, R, FOOT, TOP), [glass], BUFF, 0, 0.35);
  f.face(outline(glass), [], z, 'glassShop'); const [g0, g1] = [glass.t - glass.w / 2, glass.t + glass.w / 2];
  const rib = (t0: number, t1: number, y0: number, y1: number, o = 0.12) => f.box(t0, t1, y0, y1, z, z + o, BRONZE);
  for (const [l, r] of [[g0, 46.1], [47.25, g1]]) {
    for (let i = 0; i <= 4; i++) { const t = Math.min(r - 0.05, Math.max(l + 0.05, l + (r - l) * i / 4)); rib(t - 0.045, t + 0.045, 0.36, HEAD - 0.1); }
    rib(l, r, 3.85, 4.1, 0.2); rib(l, r, 6.5, 6.58, 0.1); rib(l, r, 0.36, 0.5, 0.14); rib(l, r, HEAD - 0.16, HEAD, 0.14);
    f.face(rect(l + 0.1, r - 0.1, 4.95, 5.35), [], z + 0.05, STONE); // the floor edge behind the glass
    for (const t of [l + (r - l) / 2 - 0.16, l + (r - l) / 2 + 0.16]) f.box(t - 0.035, t + 0.035, 1.2, 2.6, z + 0.12, z + 0.2, WHITE);
  }
  f.box(46.1, 47.25, 0.36, HEAD, z, 0.12, BRONZE); letters(f, 'HEINEKEN EXPERIENCE', 46.68, 6.65, 0.42, 4.9, 0.12, 0.2, 'gold', {up: true});
  f.box(L + 0.3, R - 0.65, HEAD, HEAD + 0.14, 0, 0.08, BRONZE); solid(f, L + 0.35, R - 0.65, TOP - 0.3, TOP + 0.05, -0.4, 0.14, STONE);
  solid(f, L - 0.04, L + 0.34, FOOT, 22.75, -0.3, 0.2, STONE); solid(f, R - 0.65, R + 0.04, FOOT, 23.15, -0.3, 0.24, STONE);
  block(f, L, R, 0, 16.6, FOOT, TOP, BUFF);
}

/** The hall of 1933: a windowless brick slab over a pale plinth, the clock pier, and the higher wall behind. */
function hall(f: Front) {
  const S = 54.95, E = 92.1, END = 96.84, B = END - 0.6, Z = -1.1, TOP = 19.75, HIGH = 22.5, P0 = 87.75, P1 = 91.3;
  // the higher wall behind, with its frieze and two louvres
  f.wall(rect(53.95, B, FOOT, HIGH), [], HALL, Z); f.dentils(54.2, END - 0.1, 21.35, 21.75, 0.52, 0.55, 0.12, HALL, Z); f.box(53.95, END, 21.75, 21.95, Z, Z + 0.14, HALL); solid(f, 53.95, END + 0.1, HIGH - 0.2, HIGH + 0.05, Z - 0.5, Z + 0.2, STONE);
  f.box(57.9, 59.95, 20.0, 21.25, Z, Z + 0.06, STONE); for (let i = 0; i < 5; i++) f.box(58.0, 59.85, 20.1 + i * 0.23, 20.23 + i * 0.23, Z + 0.06, Z + 0.13, DARK);
  // the slab: brick above, pale panels and a strip of low windows below
  f.wall(rect(S, E, FOOT, TOP), [], HALL); block(f, S, E, 0, 1.12, FOOT, TOP, HALL);
  f.box(S - 0.05, 86.7, TOP - 0.45, TOP - 0.3, 0, 0.1, STONE); solid(f, S - 0.05, P0, TOP - 0.02, TOP + 0.18, -0.4, 0.16, STONE); solid(f, P1, E + 0.05, TOP - 0.02, TOP + 0.18, -0.4, 0.16, STONE);
  f.box(S - 0.15, E + 0.1, 5.05, 5.5, 0, 0.5, WHITE); f.box(S, P0, 3.05, 5.05, 0, 0.2, WHITE); f.box(S - 0.1, E, 2.85, 3.05, 0, 0.36, STONE); f.box(S, P0, 2.03, 2.85, 0, 0.12, WHITE); f.box(S - 0.1, E, 1.85, 2.03, 0, 0.36, STONE);
  f.box(S - 0.05, E, FOOT, 1.85, 0, 0.1, PLINTH);
  const joints = Math.round((P0 - S) / 1.64); for (let i = 1; i < joints; i++) { const t = S + (P0 - S) * i / joints; f.box(t - 0.025, t + 0.025, 3.05, 5.05, 0.2, 0.24, 'canopyGlass'); }
  for (let i = 0; i < 6; i++) { const t = S + i * 6.2; f.box(t, Math.min(P0, t + 1.25), 2.03, 2.85, 0.12, 0.32, WHITE); if (i < 5) for (let k = 0; k < 3; k++) f.box(t + 1.4 + k * 1.58, t + 2.9 + k * 1.58, 2.12, 2.77, 0.12, 0.17, 'canopyGlass'); }
  for (const [t, y, s] of [[56.9, 9.1, 0.36], [60.2, 16.15, 0.24], [58.6, 4.45, 0.2]]) { const o = y < 5 ? 0.2 : 0; f.box(t - s, t + s, y - s * 0.8, y + s * 0.8, o, o + 0.05, STONE); f.box(t - s * 0.75, t + s * 0.75, y - s * 0.55, y + s * 0.55, o + 0.05, o + 0.09, DARK); }
  letters(f, 'HEINEKEN', 68.0, 15.45, 1.3, 9.4, 0, 0.16, WHITE); letters(f, 'BROUWERIJ', 80.15, 15.45, 1.3, 9.9, 0, 0.16, WHITE);
  // the clock pier
  const O = 0.55, M = (P0 + P1) / 2;
  f.slab(rect(P0, P1, 4.05, 20.75), 0, O, HALL); f.box(P0 - 1.0, P0, 5.5, TOP - 0.05, 0, 0.18, HALL); f.box(P1, P1 + 0.78, 5.5, TOP - 0.05, 0, 0.18, HALL);
  block(f, P0, P1, 0, 1.12, TOP, 20.75, HALL, null);
  f.slab([[P0 - 0.95, 19.95], [P0, 20.6], [P1, 20.6], [P1 + 0.35, 20.6], [P1 + 0.35, 20.95], [P0 - 0.2, 20.95], [P0 - 0.95, 20.3]], -0.6, O + 0.2, STONE);
  f.box(P0 - 0.1, P1 + 0.1, 3.85, 4.05, 0, O + 0.2, STONE); f.box(P0, P1, 2.03, 3.85, 0, 0.3, WHITE); f.box(P0 + 0.45, P1 - 0.45, 2.15, 3.6, 0.3, 0.36, 'canopyGlass');
  f.box(M - 0.06, M + 0.06, 5.6, 14.5, O, O + 0.05, DARK); for (const y of [5.3, 14.5]) f.box(M - 0.2, M + 0.2, y, y + 0.32, O, O + 0.16, STONE);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; f.box(M + 1.2 * Math.sin(a) - 0.1, M + 1.2 * Math.sin(a) + 0.1, 16.9 + 1.2 * Math.cos(a) - 0.1, 16.9 + 1.2 * Math.cos(a) + 0.1, O, O + 0.07, WHITE); }
  for (const [a, r, h] of [[1.05, 0.62, 0.09], [4.2, 0.95, 0.06]]) { const [s, c] = [Math.sin(a), Math.cos(a)]; f.slab([[M - c * h, 16.9 + s * h], [M + s * r - c * h * 0.4, 16.9 + c * r + s * h * 0.4], [M + s * r + c * h * 0.4, 16.9 + c * r - s * h * 0.4], [M + c * h, 16.9 - s * h]].reverse() as P2[], O, O + 0.1, 'gold'); }
  f.box(M - 0.13, M + 0.13, 19.25, 21.1, O, O + 0.5, STONE); f.box(M - 0.38, M + 0.38, 19.0, 19.25, O, O + 0.42, STONE);
  f.column(M, O + 0.3, 21.1, 27.2, 0.06, WHITE, 6); f.box(M + 0.07, M + 0.75, 25.4, 26.6, O + 0.28, O + 0.31, 'red');
  // the low corner shop at the Ferdinand Bolstraat
  const door = flat(93.6, 1.5, 0.38, 2.95);
  f.wall(rect(E, B, FOOT, 7.0), [door], HALL, -0.05, 0.2); f.glaze(door, {frame: DARK, depth: 0.2, lights: 2, rail: true}, -0.05); block(f, E, B, 0.05, 1.12, FOOT, 7.0, HALL);
  f.dentils(E + 0.1, END, 6.45, 6.75, 0.5, 0.55, 0.1, HALL, -0.05); solid(f, E, END + 0.05, 6.75, 7.05, -0.3, 0.12, STONE);
  // front range, then the steep-roofed main hall with its glazed ridge
  block(f, 53.95, B, 1.1, 5.0, FOOT, HIGH, HALL);
  const q0 = 45.9, q1 = B, prof: P2[] = [[4.8, FOOT], [18.15, FOOT], [18.15, 24.6], [13.0, 24.6], [9.0, 28.5], [4.8, 24.5]];
  for (let i = 1; i < prof.length; i++) { const [p, q] = [prof[i], prof[(i + 1) % prof.length]]; f.quad([q0, p[1], -p[0]], [q0, q[1], -q[0]], [q1, q[1], -q[0]], [q1, p[1], -p[0]], i > 1 && i < 5 ? TILE : HALL); }
  for (const [t, s] of [[q0, 1], [q1, -1]]) { const v = [[0, 1, 2], [0, 2, 3], [0, 3, 5], [3, 4, 5]].flatMap(k => (s > 0 ? k : [...k].reverse()).map(i => [t, prof[i][1], -prof[i][0]] as P3)); f.tris(v, HALL); }
  const [m0, m1] = [55.2, 95.4]; block(f, m0, m1, 7.9, 10.1, 27.0, 30.2, 'canopyGlass', TILE, true);
  for (let i = 0; i <= 20; i++) { const t = m0 + (m1 - m0) * i / 20; f.put(bar(t, 28.75, -7.88, 0.1, 2.9, 0.12), FRAME); } f.put(bar((m0 + m1) / 2, 30.25, -9.0, m1 - m0 + 0.4, 0.22, 2.7), TILE);
}

/** The gable on the Ferdinand Bolstraat: five tall slits, a stepped arcade in the point, and the pale shop front. */
function gable(b: BuildingTools, f: Front) {
  const END = 96.84, W = 18.15, g = new Front(b, f.at(END), f.at(END, -W)), EAVE = 25.6, RIDGE = 30.9, l = 3.6, r = 14.4, m = 9.0, slits = [5.6, 7.3, 9.0, 10.7, 12.4];
  const ring: P2[] = [[0.05, FOOT], [W, FOOT], [W, 22.3], [r, 22.3], [r, EAVE], [m, RIDGE], [l, EAVE], [l, 22.5], [1.1, 22.5], [1.1, 7.0], [0.05, 7.0]];
  const cuts = slits.map(t => flat(t, 0.4, 6.6, 20.2));
  g.wall(ring, cuts, HALL, 0, 0.25); g.rim(ring, -0.6, 0, HALL); g.face(ring.map(([t, y]) => [t, y] as P2), [], -0.6, HALL);
  for (const h of cuts) { g.face(outline(h), [], -0.25, DARK); g.box(h.t - 0.32, h.t + 0.32, 20.2, 20.75, 0, 0.2, STONE); g.box(h.t - 0.32, h.t + 0.32, 6.25, 6.6, 0, 0.2, STONE); for (const s of [-1, 1]) g.box(h.t + s * 0.29 - 0.09, h.t + s * 0.29 + 0.09, 6.6, 20.2, 0, 0.1, HALL); }
  // coping up both rakes, on stepped shoulders
  for (const s of [-1, 1]) {
    const e = s < 0 ? l : r, a: P2[] = [[e + s * 0.25, EAVE - 0.35], [e + s * 0.25, EAVE + 0.05], [m, RIDGE + 0.3], [m, RIDGE - 0.15]]; g.slab(s < 0 ? [...a].reverse() : a, -0.62, 0.2, STONE);
    for (let i = 0; i < 3; i++) { const p = e + s * 0.02, q = e + s * (0.3 - i * 0.08); solid(g, Math.min(p, q), Math.max(p, q), 24.6 - i * 0.55, 25.0 - i * 0.55, -0.6, 0.12, STONE); }
  }
  solid(g, m - 0.12, m + 0.12, RIDGE + 0.2, RIDGE + 1.7, -0.35, -0.1, STONE);
  // the arcade
  const tops = [25.7, 26.8, 27.9, 28.9, 27.9, 26.8, 25.7], w = 1.02, s0 = m - 3.5 * w;
  g.box(s0 - 0.15, s0 + 7 * w + 0.15, 23.55, 23.8, 0, 0.2, STONE);
  for (let i = 0; i <= 7; i++) { const t = s0 + i * w, y = Math.max(tops[i - 1] ?? 0, tops[i] ?? 0); g.box(t - 0.12, t + 0.12, 23.8, y, 0, 0.16, STONE); }
  tops.forEach((y, i) => g.box(s0 + i * w + 0.12, s0 + (i + 1) * w - 0.12, y - 0.28, y, 0, 0.16, STONE));
  for (const [p, q, y] of [[1.1, l - 0.3, 22.5], [r + 0.3, W, 22.3]]) { solid(g, p, q, y - 0.15, y + 0.06, -0.5, 0.15, STONE); g.dentils(p, q, y - 0.75, y - 0.35, 0.5, 0.55, 0.1, HALL); }
  // the pale shop front
  g.box(2.1, 14.2, 4.35, 4.6, 0, 0.5, WHITE); g.box(3.6, 13.9, 1.5, 4.35, 0, 0.22, WHITE); g.box(3.5, 14.0, 1.35, 1.5, 0, 0.34, STONE); g.box(3.6, 13.9, 2.35, 2.5, 0.22, 0.34, STONE);
  for (let i = 0; i < 6; i++) g.box(3.85 + i * 1.68, 5.25 + i * 1.68, 1.6, 2.3, 0.22, 0.27, 'canopyGlass');
}

/** The green name and the red star on the ridge, on a light rail. */
function roofSign(f: Front) {
  const o = -8.0, y = 31.0;
  letters(f, 'Heineken', 86.0, y, 2.4, 12.8, o - 0.15, o + 0.15, GREEN, {back: true});
  f.put(bar(84.3, 30.75, o, 17, 0.14, 0.14), FRAME); for (let t = 76.5; t < 93; t += 3.1) f.put(bar(t, 30.55, o, 0.12, 0.5, 0.12), FRAME);
  const star = Array.from({length: 10}, (_, k) => { const a = k * Math.PI / 5, r = k % 2 ? 0.5 : 1.25; return [77.2 - r * Math.sin(a), y + 1.15 + r * Math.cos(a)] as P2; });
  f.slab(star, o - 0.12, o + 0.12, 'red'); f.face(star.map(([t, q]) => [t, q] as P2), [], o - 0.12, 'red'); f.put(bar(77.2, 30.9, o, 0.12, 0.6, 0.12), FRAME);
}

/** The buildings behind the front range, plain: no street sees them. */
function behind(b: BuildingTools) {
  const prism = (ring: P2[], y: number, c: Col, top: Col = TILE) => {
    ring.forEach((p, i) => { const e = new Front(b, p, ring[(i + 1) % ring.length]); e.face(rect(0, e.len, FOOT, y), [], 0, c); });
    const v = T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), []).flatMap(k => k.map(i => [ring[i][0], y, ring[i][1]] as P3));
    const g = new T.BufferGeometry(); for (let i = 0; i < v.length; i += 3) { const [p, q, r] = [v[i], v[i + 1], v[i + 2]]; if ((q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]) < 0) { v[i + 1] = r; v[i + 2] = q; } }
    g.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); b.add(g, top);
  };
  prism([[-27.18, 22.25], [-6.62, 24.31], [-5.94, 17.36], [-3.93, 17.56], [-3.17, 9.82], [-25.92, 7.6]], 3.95, HALL);
  prism([[-25.2, 8.6], [-17.0, 9.4], [-16.0, -3.5], [-24.0, -4.3]], 7.3, HALL);
  prism([[-17.6, 9.3], [-5.0, 10.0], [-4.2, 1.5], [-3.6, -5.0], [-16.9, -6.3]], 27.6, PLINTH);
  prism([[-5.06, 8.46], [28.38, 11.79], [28.85, 16.44], [39.77, 16.02], [40.8, 5.5], [-4.7, 1.0]], 7.3, HALL);
  prism([[-4.7, 2.3], [40.75, 6.6], [41.3, 0.5], [-4.2, -4.2]], 10.4, BUFF);
}
