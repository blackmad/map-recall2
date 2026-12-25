/**
 * NDSM Scheepsbouwloods, the shipbuilding hall of the Nederlandsche Dok en Scheepsbouw Maatschappij on the NDSM wharf, 1920-1927, BAG pand
 * 0363100012062886.
 *
 * Rebuilt 2026-12-23 from photographs; the model before had one grid of windows on every side, dark blue doors and no lettering. All four
 * sides are measured on straightened Gemeente Amsterdam panoramas (CC BY 4.0), x east and z south of the anchor in metres: the water side
 * TMX7316010203-001970_pano_0000_000099, 104, 110 and 113; the low east wing recording_2025-09-22_07-38-50_00020 to 00041; the north-west
 * side TMX7316010203-002570_pano_0002_003094, 003098, 003105 and 003113; the south-west side recording_2025-09-22_07-34-23_00052, 00165,
 * 00169 and 00174, recording_2024-10-23_07-33-22_01816 and TMX7316010203-002570_pano_0002_002409 and 002413. Roofs are the 3DBAG LoD2.2 shell.
 * The graffiti is invented, because the real walls are painted over all the time; the old company names and signs are the real ones.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {frameAt} from './gothic-kit';
import {Front, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import source from './ndsm-warehouse-complex-footprints.json';
import {hull, letters, setBackShell, slabWall, solid} from './shell-front-kit';
import {capCut, carveBox} from './shell-carve';
import {strip} from './street-course-kit';
import {addShell, type ShellSource, type Surface} from './worship-shell';

type P3 = [number, number, number];
const BRICK: Col = 'greyBrick', BAND: Col = 'brick', LINE: Col = 'pink', STEEL: Col = 'frame', BLUE: Col = 'blue', LEAF: Col = 'sandstone', GHOST: Col = 'stone', BRIGHT: Col = 'white', ZINC: Col = 'concrete', PALE: Col = 'ochre', ORANGE: Col = 'copper', INK: Col = 'voidLining';
/** The four long sides, from the viewer's left. The south-west side runs on behind the two buildings that stand against it. */
const WEST: [P2, P2] = [[-101.95, 0.76], [25.58, 98.99]], EAST: [P2, P2] = [[25.601, 98.971], [102.412, -0.705]], WATER: [P2, P2] = [[102.43, -0.73], [-24.99, -98.99]], NORTH: [P2, P2] = [[-24.99, -98.99], [-102, 0.55]];
const OFFICE: P2[] = [[-92.37, 8.17], [-94.932, 11.483], [-75.52, 26.272], [-73.05, 23.02]], STATION: P2[] = [[-37.5, 50.73], [-40.501, 54.615], [-31.894, 61.235], [-29, 56.76]];
const FOOT = 3.1, LINTEL = 10.75, LOW = 0.02;
type Top = readonly P2[];
/** Roof edge above each side: (metres along, height), a step where one hall ends. */
const TOPS = {
  west: [[0, 14.55], [12.1, 14.8], [36.6, 15.29], [51.3, 15.59], [59, 15.3], [109, 15.3], [118, 14.98], [140.7, 14.65], [140.71, 9.22], [160.96, 9.01]] as Top,
  north: [[0, 19.8], [3.1, 21.83], [22.8, 21.84], [26.4, 19.48], [26.41, 14.55], [125.8, 14.55]] as Top,
  water: [[0, 9.02], [20.25, 9.23], [20.26, 19.79], [160.9, 19.79]] as Top, east: [[0, 9.01], [125.84, 9.01]] as Top,
};
const heightAt = (top: Top, t: number): number => { for (let i = 0; i + 1 < top.length; i++) { const [a, e] = [top[i], top[i + 1]]; if (t <= e[0]) return a[1] + (e[1] - a[1]) * Math.max(0, t - a[0]) / (e[0] - a[0]); } return top[top.length - 1][1]; };
const hole = (t0: number, t1: number, y0: number, y1: number): Hole => ({t: (t0 + t1) / 2, w: t1 - t0, y0, y1});

let tools: BuildingTools;
/** A straight bar between two points of a wall, closed on all sides. */
function beam(f: Front, p: P2, q: P2, h: number, o0: number, o1: number, c: Col) {
  const n = ([t, y]: P2, dy: number, o: number): P3 => { const [x, z] = f.at(t, o); return [x, y + dy, z]; }, ring = (o: number) => [n(p, 0, o), n(q, 0, o), n(q, h, o), n(p, h, o)], u = ring(o1), v = ring(o0);
  hull(tools, [[u, c], [v, c], ...[0, 1, 2, 3].map(i => [[u[i], u[(i + 1) % 4], v[(i + 1) % 4], v[i]], c] as [P3[], Col])]);
}
/** Brick slabs under the roof edge, cut at the given places, with the white eaves on top. */
function walls(f: Front, top: Top, cuts: readonly number[], holes: readonly Hole[], from: (t: number) => number = () => 0) {
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [a, e] = [cuts[i], cuts[i + 1]], y0 = from((a + e) / 2), mid = top.filter(([t]) => t > a + 0.02 && t < e - 0.02), up: P2[] = [[a, heightAt(top, a + 0.015) - 0.05], ...mid.map(([t, y]): P2 => [t, y - 0.05]), [e, heightAt(top, e - 0.015) - 0.05]];
    slabWall(f, [[a, y0], [e, y0], ...up.slice().reverse()], holes.filter(h => h.t > a && h.t < e), BRICK, 0.26);
    for (let k = 0; k + 1 < up.length; k++) if (up[k + 1][0] - up[k][0] > 0.1) beam(f, [up[k][0] + 0.003, up[k][1] - 0.27], [up[k + 1][0] - 0.003, up[k + 1][1] - 0.27], 0.42, -0.6, 0.34, LINE);
  }
}
const across = (f: Front, t0: number, t1: number, y: number, h = 0.12, out = 0.07) => strip(f, t0, t1, y - h / 2, y + h / 2, 0, out, LINE, true);
const upright = (f: Front, t: number, y0: number, y1: number, w = 0.12) => f.box(t - w / 2, t + w / 2, y0, y1, 0, 0.055, LINE);

/** Tall steel window: panes about 0.8 m wide, a heavy bar halfway. */
function tall(f: Front, h: Hole) { const n = Math.max(3, Math.round(h.w / 0.78)), m = (h.y0 + h.y1) / 2; f.glaze(h, {frame: STEEL, depth: 0.2, lights: n, transoms: [m - 0.06, m + 0.06, (h.y0 + m) / 2, (h.y1 + m) / 2], bar: 0.07, rail: true}); }
/** Blue sliding door of glass over a steel foot with small doors in it. */
function gate(f: Front, h: Hole) {
  const n = Math.round(h.w / 1.2), rows = Math.round((h.y1 - 2.65) / 2); f.glaze(h, {frame: BLUE, depth: 0.18, lights: n, transoms: Array.from({length: rows}, (_, k) => 2.65 + k * (h.y1 - 2.65) / rows), bar: 0.12, rail: true});
  f.box(h.t - h.w / 2 + 0.05, h.t + h.w / 2 - 0.05, h.y0, 2.55, -0.17, -0.06, BLUE); for (let k = 1; k < n; k++) f.box(h.t - h.w / 2 + k * h.w / n - 0.02, h.t - h.w / 2 + k * h.w / n + 0.02, 0.1, 2.45, -0.06, -0.02, LEAF);
}
/** Small doors under the windows, two leaves to a pair. */
function doors(f: Front, h: Hole, c: Col = BLUE) { const n = Math.max(1, Math.round(h.w / 1.25)); f.glaze(h, {frame: c, depth: 0.16, lights: n, transoms: [1.05], bar: 0.13, rail: true}); }
/** Roller shutter. */
function shutter(f: Front, h: Hole, c: Col = ZINC) { f.box(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1, -0.25, -0.14, c); for (let y = 0.5; y < h.y1 - 0.2; y += 0.5) f.box(h.t - h.w / 2 + 0.06, h.t + h.w / 2 - 0.06, y, y + 0.05, -0.14, -0.1, STEEL); }
/** Zinc hood of a fan in front of a window or wall. */
function hood(f: Front, t: number, y: number, o = 0) { solid(f, t - 0.75, t + 0.75, y - 0.35, y + 0.4, o + 0.01, o + 0.75, ZINC); }
const grille = (f: Front, t: number, y: number) => { f.box(t - 0.42, t + 0.42, y - 0.38, y + 0.38, 0, 0.06, ZINC); for (let k = 0; k < 3; k++) f.box(t - 0.34, t + 0.34, y - 0.27 + k * 0.22, y - 0.17 + k * 0.22, 0.06, 0.115, STEEL); };

const SPRAY: Col[] = ['green', ORANGE, LEAF, 'red', 'gold'], WORDS = ['HAVEN', 'ZEIL', 'KLINK', 'WAL', 'TEKEN', 'VET', 'HALT', 'MAZE', 'ZINK', 'KIEM', 'LIEF', 'WAKKER'];
/** Graffiti along the foot of a wall: a painted ground with an invented word over the full height, in fat leaning letters of two colours that overlap. */
function mural(f: Front, t0: number, t1: number, seed: number, high = 2.75) {
  const W = t1 - t0, ground = [BRIGHT, INK, BLUE, SPRAY[seed % 5], GHOST][(seed * 2) % 5], one = SPRAY[(seed * 3 + 1) % 5] === ground ? 'gold' : SPRAY[(seed * 3 + 1) % 5], two = SPRAY[(seed + 3) % 5] === ground || SPRAY[(seed + 3) % 5] === one ? (ground === BRIGHT ? BLUE : BRIGHT) : SPRAY[(seed + 3) % 5], n = Math.max(1, Math.round(W / 1.3)), w = W / n;
  f.box(t0, t1, 0.08, high, 0, 0.045, ground); const text = [...Array.from({length: 4}, (_, k) => WORDS[(seed * 5 + k * 7) % WORDS.length]).join(' ')];
  for (let k = 0; k < n; k++) { const ch = text[k % text.length]; if (ch === ' ') continue; const h = high * (0.72 + 0.08 * ((seed + k * 3) % 3)), wide = Math.min(w * (ch === 'I' ? 0.6 : 1.3), W - 0.2), m = Math.max(t0 + wide / 2 + 0.08, Math.min(t1 - wide / 2 - 0.08, t0 + (k + 0.5) * w)), y = 0.16 + (high - h - 0.24) * ((seed + k * 2) % 3) / 2; letters(f, ch, m, y, h, wide, 0.04, 0.09 + (k % 2) * 0.05, k % 2 ? one : two); }
}
/** Old company name in fat letters, painted on the dark band; the letters in `bright` are fresh white. */
function name(f: Front, text: string, at: readonly number[], y: number, bright: readonly number[] = []) { [...text].forEach((ch, i) => { if (ch !== ' ' && at[i] !== undefined) letters(f, ch, at[i], y, 2.35, ch === 'I' ? 0.7 : 2.1, 0.04, bright.includes(i) ? 0.13 : 0.085, bright.includes(i) ? LINE : GHOST); }); }
/** Dark painted band between two white lines, with the short white dashes of the steel frame behind it. */
function band(f: Front, t0: number, t1: number, y0: number, y1: number, step: number) { f.box(t0, t1, y0 + 0.13, y1, 0, 0.045, BAND); across(f, t0, t1, y0, 0.26, 0.13); for (let t = t0 + step / 2; t < t1; t += step) for (const k of [0.18, 0.78]) { const y = y0 + (y1 - y0) * k; f.box(t - 0.035, t + 0.035, y, y + 0.36, 0.045, 0.115, LINE); } }
/** Brick bay between two windows: white uprights and two cross lines. */
function bay(f: Front, t0: number, t1: number, middle = true) { upright(f, t0, FOOT, LINTEL); upright(f, t1, FOOT, LINTEL); if (middle) upright(f, (t0 + t1) / 2, FOOT, LINTEL); for (const y of [5.6, 8.1]) across(f, t0 + 0.07, t1 - 0.07, y, 0.1, 0.045); }

/** South-west side, 161 m, seen across the square. */
function west() {
  const f = new Front(tools, ...WEST), big = [[4.2, 7.4], [67.5, 73.7], [95.4, 101.5], [122, 128.1], [131, 137.1]].map(([a, e]) => hole(a, e, 3.5, 10.3)), half = [[14.4, 20.6], [27.9, 34.2]].map(([a, e]) => hole(a, e, 7.4, 10.3)), glass = [[49.1, 54.8], [75.2, 80.3], [103.9, 110], [112.5, 119.3]].map(([a, e]) => hole(a, e, LOW, 10.55)), open = hole(44.9, 48.9, LOW, 10.55), foot = [[2.4, 6.6], [134, 137.2]].map(([a, e]) => hole(a, e, LOW, 2.85));
  const small = [[143.2, 144.6], [144.8, 146.2], [147.9, 150.8], [151, 153.8], [155.6, 156.9], [157.1, 158.5]].map(([a, e]) => hole(a, e, 3.45, 6.55)), entry = hole(154.2, 156.9, LOW, 2.85);
  walls(f, TOPS.west, [0.01, 12.15, 26, 36.6, 64, 81.8, 92.15, 121, 140.7, 160.95], [...big, ...half, ...glass, open, ...foot, ...small, entry], t => (t > 12.2 && t < 36.5 ? 6.3 : t > 81.9 && t < 92 ? 9 : 0));
  big.forEach(h => tall(f, h)); half.forEach(h => f.glaze(h, {frame: STEEL, depth: 0.2, lights: 8, transoms: [8.6], bar: 0.07, rail: true})); glass.forEach(h => gate(f, h)); foot.forEach(h => doors(f, h)); small.forEach(h => f.glaze(h, {frame: STEEL, depth: 0.18, lights: Math.max(2, Math.round(h.w / 0.7)), transoms: [5], bar: 0.07, rail: true})); doors(f, entry);
  // open entrance between the two light blue leaves that slide in front of the wall
  f.glaze(open, {frame: BLUE, glass: INK, depth: 0.25, lights: 1, bar: 0.08, rail: true}); for (const y of [4.2, 7.9, 9.4]) f.box(open.t - 1.9, open.t + 1.9, y, y + 0.14, -0.19, -0.13, 'bronze'); for (const t of [45.9, 47.7]) f.box(t, t + 0.16, 0.1, 10.3, -0.25, -0.2, 'bronze'); solid(f, 46.7, 47.6, 0.05, 4.1, -0.19, -0.14, 'red');
  for (const [a, e, s] of [[38.7, 44.8, 4], [55, 61.2, 1]]) { solid(f, a, e, 0.1, 10.62, 0.03, 0.2, LEAF); for (let k = 1; k < 4; k++) f.box(a + k * (e - a) / 4 - 0.02, a + k * (e - a) / 4 + 0.02, 3, 10.5, 0.2, 0.225, BLUE); mural(f.sub([a, 0.2], [e, 0.2]), 0.02, e - a - 0.02, s, 3.4); } letters(f, 'NDSM', 52, 3.35, 0.85, 3.7, -0.13, 0.02, BRIGHT, {back: true});
  // painted band with the name of the yard, and the later sign of Vervako over it
  for (const [a, e] of [[0.02, 20.85], [34.55, 64], [64.01, 100], [100.01, 140.6]]) { band(f, a, e, LINTEL, 13.75, 2.12); } across(f, 20.86, 34.54, LINTEL, 0.26, 0.13); for (let k = 0; k < 10; k++) across(f, 0.02 + k * 14.06, 14.06 * (k + 1), 14.05, 0.1, 0.06); for (let t = 1.3; t < 140; t += 4.24) upright(f, t, 14.1, heightAt(TOPS.west, t) - 0.33, 0.09);
  name(f, 'NEDER     CHE DOK EN SCHEEPSBOUW MAATSCHAPPIJ', [5, 8.2, 11.4, 14.6, 17.7, 0, 0, 0, 0, 0, 36.1, 39.3, 42.4, 0, 46.8, 50.1, 53.4, 0, 59, 62.2, 0, 68.9, 72.1, 75.2, 78.4, 81.5, 84.7, 87.8, 91.6, 95, 98.5, 102.2, 0, 107.1, 110.3, 113.5, 116.7, 119.7, 122.7, 125.5, 128.5, 131.3, 134, 136, 137.7], 11.1, [0, 14, 21, 33]);
  f.box(20.9, 34.5, 10.95, 13.95, 0, 0.05, ZINC); ['VERVAKO', 'SHIPYARD', 'AMSTERDAM BV'].forEach((w, i) => letters(f, w, 27.2 + [2, 2.15, 3.4][i], 12.95 - i * 0.92, 0.72, [4, 4.3, 6.8][i], 0.05, 0.095, BLUE)); f.box(22.4, 26, 13.3, 13.6, 0.05, 0.1, BLUE); for (const t of [22.8, 25.3]) f.box(t, t + 0.35, 11.2, 13.3, 0.05, 0.1, BLUE); f.slab([[23.15, 12.6], [24.2, 11.3], [25.3, 12.6], [25.3, 13], [24.2, 11.8], [23.15, 13]], 0.05, 0.1, BLUE);
  // tie rods of the wide entrance
  for (const [p, q] of [[[39.6, 14.45], [48.4, 11.05]], [[57.6, 14.45], [48.8, 11.05]]] as [P2, P2][]) { const [a, e] = p[0] < q[0] ? [p, q] : [q, p]; beam(f, a, e, 0.16, 0.3, 0.46, LINE); } solid(f, 48.1, 49.1, 10.85, 11.3, 0, 0.5, LINE); for (const t of [39.4, 57.7]) solid(f, t - 0.45, t + 0.45, 14.2, 14.95, 0, 0.5, LINE);
  // foot line, bays, hoods
  for (const [a, e] of [[0.02, 12.1], [36.7, 38.6], [61.3, 75.1], [80.45, 81.7], [92.3, 103.8], [110.1, 112.4], [119.45, 140.6], [140.75, 160.9]]) across(f, a, e, FOOT); for (const t of [2.3, 7.6, 63.8, 66.9, 74.3, 93.5, 95, 102, 119.9, 121.5, 128.7, 130.6, 137.7, 139.2]) upright(f, t, FOOT, LINTEL); bay(f, 8.8, 12.05, false); bay(f, 62.4, 66, false); for (const [a, e] of [[13, 14.1], [20.9, 22.4], [25.9, 27.5], [34.7, 36]]) { upright(f, a, 6.9, LINTEL); upright(f, e, 6.9, LINTEL); }
  for (const [t, y] of [[8.3, 8.6], [62, 8.6], [139.4, 8.1]]) hood(f, t, y); for (const [t, y] of [[70.4, 8.2], [97.3, 7.6], [125.7, 7.7]]) hood(f, t, y, -0.13);
  for (const t of [140.85, 143.95 + 0.75, 147.8 - 0.1, 150.9, 154.05, 157, 160.85]) upright(f, t, FOOT, 8.9, 0.14); across(f, 140.92, 160.8, 6.85); across(f, 140.92, 160.8, 8.35, 0.1); grille(f, 146.4, 7.6); grille(f, 154.9, 7.6);
  for (const [a, e, s] of [[0.1, 2.3, 2], [36.7, 38.6, 5], [61.4, 67, 3], [67.05, 75, 13], [92.4, 97, 7], [97.05, 103.8, 3], [110.1, 112.4, 1], [119.5, 126, 4], [126.05, 133.9, 12], [142, 148.5, 6], [148.55, 154, 13], [157.2, 160.7, 9]]) mural(f, a, e, s);
}

/** North-west side: the end of the high hall with its wide door, then the brick bays under NETHERLAND SHIPBUILDING COMPANY. */
function north() {
  const f = new Front(tools, ...NORTH), win = [[27, 30.1], [34.4, 40.5], [45.7, 51.9], [68, 74.2], [79.4, 85.6], [90.7, 96.9], [114.5, 119.1], [121.1, 124.1]].map(([a, e]) => hole(a, e, 3.5, 10.3)), glass = [[1.7, 7.65], [7.75, 13.7], [13.8, 19.75], [19.85, 25.8], [57, 63], [101.2, 107.25], [107.35, 113.4]].map(([a, e]) => hole(a, e, LOW, 10.55)), foot = [[30.7, 33.3], [45.7, 48.4], [71.5, 74.1], [80.1, 85.6], [115, 121]].map(([a, e]) => hole(a, e, LOW, 2.85)), high = Array.from({length: 8}, (_, k) => hole(1.75 + k * 3.02, 3.7 + k * 3.02, 17.3, 18.75));
  walls(f, TOPS.north, [0.01, 26.4, 55, 88, 125.75], [...win, ...glass, ...foot, ...high]); win.forEach(h => tall(f, h)); glass.forEach(h => gate(f, h)); foot.forEach(h => doors(f, h)); high.forEach(h => { f.glaze(h, {frame: BRIGHT, depth: 0.16, lights: 4, transoms: [17.8, 18.27], bar: 0.06, rail: true}); for (const s of [-1, 1]) upright(f, h.t + s * 1.05, 14.9, heightAt(TOPS.north, h.t + s) - 0.35, 0.09); across(f, h.t - 1, h.t + 1, 17.2, 0.14, 0.09); });
  for (const [a, e] of [[0.02, 26.35], [26.42, 60], [60.01, 93], [93.01, 125.7]]) band(f, a, e, LINTEL + 0.1, 14.12, 4.24); across(f, 0.02, 26.35, 14.6, 0.16, 0.09); for (const t of [6.9, 18.8]) f.box(t - 0.07, t + 0.07, 11, 14.5, 0, 0.12, LINE); name(f, 'NETHERLAND SHIPBUILDING COMPANY', Array.from({length: 31}, (_, i) => 6 + i * 3.9), 11.3);
  for (const [a, e] of [[25.95, 30.6], [33.4, 45.6], [48.5, 56.9], [63.1, 71.4], [74.2, 80], [85.7, 101.1], [113.5, 114.9], [121.1, 125.7]]) across(f, a, e, FOOT); for (const [a, e] of [[30.7, 33.4], [41.6, 44.6], [53, 55.8], [64.1, 67], [75.2, 78], [86.6, 89.5], [98, 100.2]]) bay(f, a, e); for (const t of [26.3, 120.1, 125.2]) upright(f, t, FOOT, LINTEL);
  for (const [a, e, s] of [[26, 30.5, 1], [33.5, 39.8, 9], [39.85, 45.6, 4], [48.5, 56.8, 6], [63.1, 71.4, 2], [74.3, 80, 12], [85.7, 92.6, 10], [92.65, 101, 5]]) mural(f, a, e, s);
}

/** Side on the water: a low brick end, then the high hall with a row of small windows on top and the round sign of the yard. */
function water() {
  const f = new Front(tools, ...WATER), at = (k: number) => 36.6 + 13.35 * k, win = [0, 1, 3, 5, 7, 8].map(k => hole(at(k) - 3.1, at(k) + 3.1, 3.3, 10.25)), first = hole(23.2, 26.4, 3.3, 10.25), last = hole(153.6, 157.2, 3.3, 10.25), glass = [2, 4, 6].map(k => hole(at(k) - 3.05, at(k) + 3.05, LOW, 10.55)), foot = [hole(23.9, 28, LOW, 2.8), hole(129.5, 131.8, LOW, 2.8)], high = Array.from({length: 46}, (_, k) => hole(23.15 + k * 2.97, 25.1 + k * 2.97, 17.35, 18.75)), sign = at(4), blank = [5, 38].map(k => high[k]), real = high.filter(h => !blank.includes(h));
  walls(f, TOPS.water, [0.01, 20.25, 43, 70, 97, 123.5, 160.85], [...win, first, last, ...glass, ...foot, ...real]); [...win, first, last].forEach(h => tall(f, h)); glass.forEach(h => gate(f, h)); foot.forEach(h => doors(f, h));
  for (const h of high) { const seen = Math.abs(h.t - sign) > 4.7; if (real.includes(h)) f.glaze(h, {frame: BRIGHT, depth: 0.16, lights: 4, transoms: [17.82, 18.29], bar: 0.06, rail: true}); if (seen) { for (const s of [-1, 1]) upright(f, h.t + s * 1.05, 16.02, 19.35, 0.09); across(f, h.t - 1, h.t + 1, 17.24, 0.14, 0.09); } }
  for (const [a, e] of [[20.3, 60], [60.01, 100], [100.01, 130], [130.01, 160.8]]) { band(f, a, e, LINTEL, 15.8, 4.2); across(f, a, e, 15.94, 0.14, 0.09); }
  for (let k = -1; k < 10; k++) { const c = at(k); if (k < 9) bay(f, c + 5, c + 8.4, false); for (const t of k < 0 ? [28.7] : k > 8 ? [152.6] : [c - 4, c + 4]) upright(f, t, FOOT, LINTEL); } for (const [a, e] of [[20.4, 23.8], [28.1, 60.1], [66.4, 86.8], [93.1, 113.5], [119.9, 129.4], [131.9, 160.8]]) for (let t = a; t < e - 0.1; t += 24) across(f, t, Math.min(e, t + 23.99), FOOT);
  for (const t of [27.7, 45.8, 67.4, 73, 94.3, 99.8, 121, 126.6, 134.6]) hood(f, t, 7.7); for (const t of [1.2, 4.55, 7.9, 11.25, 14.6, 17.95]) upright(f, t, 0.05, 8.7); across(f, 0.02, 20.2, 6.75);
  // round sign: white with a dark rim, letters, a red hull on a slipway
  const disc = (r: number, a0 = 0, a1 = 2 * Math.PI, n = 28) => Array.from({length: n}, (_, i) => { const q = a0 + (a1 - a0) * i / (a1 - a0 > 6 ? n : n - 1); return [sign + r * Math.cos(q), 14.95 + r * Math.sin(q)] as P2; }); f.slab(disc(3.95), -0.04, 0.2, INK); f.slab(disc(3.75), 0.2, 0.25, BRIGHT); letters(f, 'NSM', sign, 15.75, 1.1, 4.6, 0.25, 0.3, INK); f.slab(disc(2.2, Math.PI, 2 * Math.PI, 12).map(([t, y]) => [t, 15.35 + (y - 14.95) * 0.85] as P2), 0.25, 0.3, 'red'); f.box(sign - 2.7, sign + 2.7, 12.95, 13.25, 0.25, 0.3, INK); for (const s of [-1, 1]) f.box(sign + s * 2.55 - 0.15, sign + s * 2.55 + 0.15, 12.5, 12.95, 0.25, 0.3, INK);
  // railing along the roof
  for (let t = 20.6; t < 160.8; t += 3.02) solid(f, t - 0.04, t + 0.04, 19.8, 20.85, 0.1, 0.18, LINE); for (let k = 0; k < 6; k++) solid(f, 20.56 + k * 23.35, 20.56 + (k + 1) * 23.35 - 0.01, 20.79, 20.85, 0.1, 0.18, LINE);
}

/** Low wing on the MS van Riemsdijkweg side: a window over every second pair of workshop doors. */
function east() {
  const f = new Front(tools, ...EAST), posts = [1.2, 7.6, 13.9, 20.1, 26.3, 33.7, 41.1, 48.5, 55.9, 63.3, 70.7, 78.1, 85.7, 93.1, 100.4, 107.4, 113.4, 119.5, 125.6], win = [[2.2, 6.9], [14.7, 19.4], [26.9, 33.2], [41.7, 48], [56.5, 62.8], [71.3, 77.6], [86.6, 92.7], [101, 106.8], [114.1, 118.6]].map(([a, e]) => hole(a, e, 3.35, 6.6));
  const zinc = [[21.1, 23.3], [33.9, 37.2], [42, 44.9], [49, 52.3], [63.5, 65.6], [78.4, 81.6], [86.4, 89.6], [94, 96.7], [101, 103.6], [113.7, 116.3]].map(([a, e]) => hole(a, e, LOW, 2.85)), dark = [[26.6, 30], [65.7, 68.5]].map(([a, e]) => hole(a, e, LOW, 2.85)), blue = [[11, 13.7], [108.6, 110.6]].map(([a, e]) => hole(a, e, LOW, 2.85));
  walls(f, TOPS.east, [0.01, 26.1, 52.5, 81.8, 107.6, 125.82], [...win, ...zinc, ...dark, ...blue]); win.forEach(h => f.glaze(h, {frame: STEEL, depth: 0.18, lights: Math.round(h.w / 0.78), transoms: [4.95], bar: 0.08, rail: true})); zinc.forEach(h => shutter(f, h)); dark.forEach(h => shutter(f, h, INK)); blue.forEach(h => doors(f, h));
  posts.forEach((t, i) => { upright(f, Math.min(t, 125.7), 0.05, 8.65, 0.2); if (i === posts.length - 1) return; const m = (t + posts[i + 1]) / 2; upright(f, m, 6.85, 8.6, 0.09); if (i % 2) upright(f, m, FOOT + 0.15, 6.7, 0.09); if (i % 4 === 3 || i === 13) hood(f, m - 0.9, 8); else grille(f, m - 0.75, 7.75); }); for (let k = 0; k < 5; k++) { across(f, 0.02 + k * 25.15, 25.15 * (k + 1), 6.77, 0.14); across(f, 0.02 + k * 25.15, 25.15 * (k + 1), FOOT + 0.02); }
  for (const [a, e, s] of [[1.35, 7.4, 3], [7.75, 10.9, 6], [14.05, 20, 5], [89.8, 92.9, 8], [96.9, 100.2, 1], [119.7, 125.4, 2]]) mural(f, a, e, s);
}

/** White house window with one small and one large pane, under an orange awning box. */
function office(f: Front, h: Hole, awning: boolean) { f.glaze(h, {frame: BRIGHT, depth: 0.12, lights: 1, bar: 0.11, rail: true}); if (h.w > 1.8) { f.box(h.t - h.w / 2 + 0.72, h.t - h.w / 2 + 0.84, h.y0 + 0.11, h.y1 - 0.11, -0.12, -0.055, BRIGHT); } if (awning) { solid(f, h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y1 + 0.02, h.y1 + 0.24, 0, 0.32, ORANGE); for (const s of [-1, 1]) solid(f, h.t + s * (h.w / 2 + 0.05) - 0.03, h.t + s * (h.w / 2 + 0.05) + 0.03, h.y1 - 0.75, h.y1 + 0.01, 0, 0.12, BRIGHT); } }
/** The two-storey office of the yard in front of the hall. */
function yardOffice() {
  const f = new Front(tools, OFFICE[1], OFFICE[2]), W = f.len, cs = [[2.3, 2.5], [5.15, 2.4], [7.9, 2.4], [15.2, 2.4], [18, 2.4], [20.75, 1.6], [23.05, 1.7]], up = cs.map(([t, w]) => hole(t - w / 2, t + w / 2, 4.15, 5.95)), low = cs.filter((_, i) => i !== 5).map(([t, w]) => hole(t - w / 2, t + w / 2, 1, 2.8)), stair = hole(9.75, 13.3, 0.05, 6.2), door = hole(20.25, 21.25, 0.05, 2.75);
  slabWall(f, rect(0.01, W - 0.01, 0, 6.5), [...up, ...low, stair, door], BRICK, 0.2); [...up, ...low].forEach((h, i) => office(f, h, i !== 3)); f.glaze(stair, {frame: BRIGHT, depth: 0.14, lights: 3, transoms: [2.2, 3.75, 5], bar: 0.09, rail: true}); f.box(stair.t - 0.5, stair.t + 0.5, 0.08, 2.1, -0.14, -0.05, BLUE); f.glaze(door, {frame: BLUE, depth: 0.14, lights: 1, transoms: [2.15], bar: 0.12, rail: true}); f.box(door.t - 0.4, door.t + 0.4, 0.1, 1, -0.14, -0.05, BLUE);
  const [a, e] = [f.sub([0, -4.05], [0, 0]), f.sub([W, 0], [W, -4.05])]; for (const g of [a, e]) { const hs = [hole(1, 3.3, 4.15, 5.95), hole(1, 3.3, 1, 2.8)]; slabWall(g, rect(0.01, g.len - 0.36, 0, 6.5), hs, BRICK, 0.2); hs.forEach(h => office(g, h, true)); }
  solid(f, -0.35, 9.2, 6.4, 6.72, -4.05, 0.35, LINE); solid(f, 14.05, W + 0.35, 6.4, 6.72, -4.05, 0.35, LINE); solid(f, 9.21, 14.04, 6.4, 6.98, -4.05, 0.75, LINE);
}
/** Transformer house: dark brick between pale concrete bands, a square shaft on the corner and an outside stair. */
function station() {
  const f = new Front(tools, STATION[1], STATION[2]), g = f.sub([0, -4.85], [0, 0]), e = f.sub([f.len, 0], [f.len, -4.85]), W = f.len; for (const [q, l] of [[f, W - 0.01], [g, g.len - 0.36], [e, e.len - 0.36]] as [Front, number][]) { const start = q === e ? 0.01 : 0.01; slabWall(q, rect(start, l, 0, 9.2), [], BRICK, 0.2); for (const y of [4.05, 5.05]) strip(q, start, l, y, y + 0.3, 0, 0.07, PALE, true); f.box(2.5, 2.7, 4.4, 9, 0, 0.055, PALE); mural(q, q === f ? 2.45 : 0.1, l - 0.15, q === f ? 6 : q === g ? 9 : 4, 3.2); }
  f.box(W - 0.3, W - 0.02, 4.4, 9, 0, 0.055, PALE); grille(f, 4, 6.4); grille(e, 1.3, 7.9); solid(e, 2.5, 3.9, 5.2, 8.6, 0, 0.16, ZINC);
  solid(f, -0.3, W + 0.3, 9.1, 9.36, -4.85, 0.3, 'bronze'); solid(f, -0.2, 2.35, 3.3, 11.2, -2, 0.55, PALE); solid(f, -0.55, 2.7, 11.2, 11.5, -2.4, 0.95, 'bronze'); solid(f, 0.05, 2.1, 0.02, 3.29, 0.05, 0.4, BRICK);
  for (const s of [0.95, 1.5]) { beam(g, [0.5, 5.2], [4.4, 0.1], 0.22, s, s + 0.06, ZINC); beam(g, [0.5, 6.15], [4.4, 1.05], 0.06, s, s + 0.06, ZINC); } for (let k = 0; k < 14; k++) solid(g, 0.55 + k * 0.275, 0.8 + k * 0.275, 5.12 - k * 0.36, 5.17 - k * 0.36, 1.01, 1.5, ZINC); solid(g, -0.3, 0.55, 5.18, 5.3, 0, 1.56, ZINC);
  const [x, z] = f.at(5.2, -4.4); for (const [r, y0, y1, c] of [[0.32, 9.2, 17, ZINC]] as [number, number, number, Col][]) { const q = new Front(tools, [x - 1, z], [x + 1, z]); q.column(1, 0, y0, y1, r, c, 10); q.put(new T.CircleGeometry(r, 10).rotateX(-Math.PI / 2).translate(1, y1, 0), c); }
}

/** Glass of the roof lights: the steep sides of the long lanterns. */
function slope(s: Surface): boolean { const r = s.rings[0]; let [nx, ny, nz] = [0, 0, 0]; r.forEach((a, i) => { const q = r[(i + 1) % r.length]; nx += (a[1] - q[1]) * (a[2] + q[2]); ny += (a[2] - q[2]) * (a[0] + q[0]); nz += (a[0] - q[0]) * (a[1] + q[1]); }); return Math.hypot(nx, nz) > 0.13 * Math.abs(ny) && Math.min(...r.map(p => p[1])) < 18.5; }
export function buildNdsmWarehouseComplex(_w: number, _d: number, b: BuildingTools & {mark?: (n: string) => void}) {
  tools = b; const whole = source as never as ShellSource, l = Math.hypot(WEST[1][0] - WEST[0][0], WEST[1][1] - WEST[0][1]), side = frameAt(WEST[0], [-(WEST[1][1] - WEST[0][1]) / l, (WEST[1][0] - WEST[0][0]) / l]);
  // the office and the transformer house in front of the hall are drawn below; 3DBAG has thin fins as high as the hall beside them
  let shell: ShellSource = {...whole, surfaces: whole.surfaces.map(s => ({...s, rings: s.rings.map(g => g.map(([x, y, z]) => [x, Math.max(0, y), z]))}))}; for (const box of [{t0: 11.5, t1: 37.2, d0: 0.05, d1: 7}, {t0: 81, t1: 93, d0: 0.05, d1: 8}]) { shell = carveBox(shell, side, box); shell = {...shell, surfaces: [...shell.surfaces, ...capCut(shell, side, box.d0)]}; }
  const low = (s: Surface) => { const y = s.rings[0].map(p => p[1]); return Math.max(...y) - Math.min(...y) < 2.6; };
  addShell(b, {...shell, surfaces: setBackShell(shell.surfaces, [WEST, EAST, WATER, NORTH], 0.45)}, {wall: BRICK, roof: 'slate', roofFor: s => (slope(s) ? 'canopyGlass' : 'slate'), wallFor: s => (low(s) ? ZINC : BRICK)});
  b.mark?.('shell'); west(); north(); water(); east(); yardOffice(); station();
}
