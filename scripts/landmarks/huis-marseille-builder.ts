/**
 * Huis Marseille, Keizersgracht 401 with 399 beside it: a brown brick house with a small neck gable, and the stone front of 1665 with its
 * colossal pilasters, garlands and tall neck gable (BAG pands 0363100012172341 and 0363100012172340).
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto the front: across the canal TMX7316010203-001543_pano_0000_001691 (2020)
 * and -002865_pano_0013_000102 (2022), which give the heights, and close by -002363_pano_0000_000014 (2021) and -001666_pano_0000_002970 (2020).
 * Roofs, party walls and backs are the 3DBAG LoD2.2 shell (CC BY 4.0).
 *
 * Native frame: x east, z south, y up from the pavement. `t` runs along the front from the viewer's left (north).
 */
import type {BuildingTools} from './cultural-builders';
import source from './huis-marseille-footprints.json' with {type: 'json'};
import {Front, outline, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {backFace, letters, setBackShell, slabWall, solid} from './shell-front-kit';
import {addShell, type Surface} from './worship-shell';

const BRICK: Col = 'brick', STONE: Col = 'stone', CARVED: Col = 'concrete', CREAM: Col = 'ochre', FRAME: Col = 'white', DOOR: Col = 'green', IRON: Col = 'dark', TILE: Col = 'slate', SIDE: Col = 'greyBrick', BANNER: Col = 'red';
const FOOT = -0.3, LINE: P2[] = [[-15.273, -7.752], [-15.595, -2.056], [-16.017, 5.366]];
const win = (t: number, w: number, y0: number, y1: number): Hole => ({t, w, y0, y1});

export function buildHuisMarseille(b: BuildingTools) {
  for (const p of [source.pands.brown, source.pands.stone]) addShell(b, {surfaces: setBackShell(p.surfaces as Surface[], [LINE]), nativeRing: p.ring}, {wall: SIDE, roof: TILE});
  brown(new Front(b, LINE[0], LINE[1])); stone(new Front(b, LINE[1], LINE[2]));
}

function sash(f: Front, h: Hole, lights: number, rows: number, frame: Col = FRAME) {
  f.glaze(h, {frame, depth: 0.15, bar: 0.1, lights: 1, rail: true});
  for (let i = 1; i < lights; i++) { const t = h.t - h.w / 2 + h.w * i / lights; f.face(rect(t - 0.02, t + 0.02, h.y0 + 0.1, h.y1 - 0.1), [], -0.085, FRAME); }
  for (let i = 1; i < rows; i++) { const y = h.y0 + (h.y1 - h.y0) * i / rows, m = i === rows - 2 || rows < 4 && i === 1 ? 0.045 : 0.02; f.face(rect(h.t - h.w / 2 + 0.1, h.t + h.w / 2 - 0.1, y - m, y + m), [], -0.08, FRAME); }
}
const sill = (f: Front, h: Hole, c: Col) => f.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.12, h.y0, 0, 0.09, c);
const arcTop = (t0: number, t1: number, y: number, rise: number, n = 8): P2[] => Array.from({length: n + 1}, (_, i) => { const u = i / n * 2 - 1; return [t1 + (t0 - t1) * i / n, y + rise * (1 - u * u)] as P2; });
/** Stoop along the front: steps climbing to the right to a landing before the door, the cellar door under it, iron rails. */
function stoop(f: Front, t0: number, t1: number, t2: number, door: number) {
  const O = 1.35, TOP = 2.35, n = 10, w = (t1 - t0) / n, low = win(door, 1.15, 0.05, 1.95);
  for (let i = 0; i < n; i++) solid(f, t0 + i * w, t0 + (i + 1) * w, FOOT, (i + 1) * TOP / (n + 1), 0.02, O, STONE);
  f.wall(rect(t1, t2, FOOT, TOP), [low], STONE, O, 0.5); f.face(outline(low), [], O - 0.5, DOOR); f.quad([t1, TOP, O], [t2, TOP, O], [t2, TOP, 0], [t1, TOP, 0], STONE); f.quad([t2, FOOT, O], [t2, FOOT, 0], [t2, TOP, 0], [t2, TOP, O], STONE);
  f.box(t1 - 0.05, t2 + 0.05, TOP - 0.02, TOP + 0.08, 0, O + 0.06, STONE);
  const rail = (a: P2, e: P2) => f.slab([a, e, [e[0], e[1] + 0.05], [a[0], a[1] + 0.05]], O - 0.08, O - 0.03, IRON);
  for (const d of [0.5, 0.95]) { rail([t0 + 0.1, 0.25 + d], [t1, TOP + d]); rail([t1, TOP + d], [t2, TOP + d]); }
  for (const [t, y] of [[t0 + 0.1, 0.15], [(t0 + t1) / 2, 1.25], [t1, TOP], [t2 - 0.03, TOP]]) solid(f, t - 0.035, t + 0.035, y, y + 1.05, O - 0.09, O - 0.02, IRON);
}
function doorway(f: Front, h: Hole, light: Hole, frame: Col) {
  f.face(outline(h), [], -0.22, DOOR); for (const s of [-1, 1]) for (const [y0, y1] of [[0.25, 1.0], [1.2, 2.25]]) f.box(h.t + s * h.w / 4 - h.w * 0.16, h.t + s * h.w / 4 + h.w * 0.16, h.y0 + y0, h.y0 + y1, -0.22, -0.18, DOOR);
  f.glaze(light, {frame, depth: 0.15, bar: 0.08, lights: 1, rail: true}); f.box(h.t - h.w / 2, h.t + h.w / 2, h.y1, light.y0, -0.15, 0.04, frame);
}
/** A pilaster with base and capital, on a wall that lies at depth 0. */
function pilaster(f: Front, t: number, w: number, y0: number, y1: number, out: number, c: Col, carved = c) {
  f.box(t - w / 2, t + w / 2, y0, y1, 0, out, c); f.box(t - w / 2 - 0.07, t + w / 2 + 0.07, y0, y0 + 0.3, 0, out + 0.07, c); f.box(t - w / 2 - 0.05, t + w / 2 + 0.05, y1 - 0.42, y1 - 0.1, 0, out + 0.06, carved); f.box(t - w / 2 - 0.1, t + w / 2 + 0.1, y1 - 0.1, y1, 0, out + 0.11, c);
}

/** Number 399: brown brick, three bays, a white door case on the right and a cream-sided neck gable. */
function brown(f: Front) {
  const W = f.len, x = [1.3, 3.0, 4.72], hs = [...x.flatMap(t => [win(t, 1.22, 7.9, 10.2), win(t, 1.22, 11.05, 12.9)]), win(x[0], 1.22, 14.0, 15.1), win(x[1], 1.22, 13.55, 15.2), win(x[2], 1.22, 14.0, 15.1)], tall = [x[0], x[1]].map(t => win(t, 1.24, 3.05, 6.9));
  const N = 3.0, HALF = 1.3, NECK = 18.35, top = win(N, 1.0, 16.0, 16.95), low = [x[0], x[1]].map(t => win(t, 1.2, 1.0, 1.95)), door = win(4.78, 1.08, 2.4, 5.0), light = win(4.78, 1.08, 5.2, 6.9);
  slabWall(f, [[0, FOOT], [W, FOOT], [W, 15.75], [N + HALF, 15.75], [N + HALF, NECK], [N - HALF, NECK], [N - HALF, 15.75], [0, 15.75]], [...hs, ...tall, top, ...low, door, light], BRICK, 0.24);
  for (const h of hs) { sash(f, h, 4, h.y1 - h.y0 > 2 ? 5 : h.y1 - h.y0 > 1.5 ? 4 : 2); sill(f, h, CREAM); } for (const h of tall) { sash(f, h, 4, 6); sill(f, h, CREAM); } for (const h of low) sash(f, h, 3, 2); sash(f, top, 4, 2);
  // pale cellar storey round its openings
  f.slab(rect(0, W, FOOT, 2.4), 0, 0.06, STONE, [...low.map(h => outline(h).reverse())]); f.box(0, W, 2.32, 2.46, 0, 0.12, STONE);
  // white door case
  doorway(f, door, light, FRAME); for (const s of [-1, 1]) pilaster(f, door.t + s * 0.77, 0.34, 2.46, 6.95, 0.22, CREAM); f.run([[0, 6.95], [0.26, 6.95], [0.26, 7.3], [0.5, 7.42], [0.5, 7.56], [0, 7.56]], door.t - 1.05, Math.min(W, door.t + 1.05), CREAM);
  // neck gable: cream scrolls either side, shutters, hoist, bowed crown
  for (const s of [-1, 1]) {
    const q = (d: number, y: number): P2 => [N + s * d, y], scroll = [q(HALF, 15.75), q(2.5, 15.75), q(2.6, 16.1), q(2.35, 16.45), q(2.05, 16.35), q(1.8, 16.5), q(1.6, 16.9), q(1.5, 17.5), q(HALF, 17.7)]; if (s < 0) scroll.reverse(); f.slab(scroll, -0.3, 0.05, CREAM); backFace(f, scroll, -0.3, CREAM);
    solid(f, N + s * 1.07 - 0.02, N + s * 1.07 + 0.02, 15.95, 17.0, 0, 0.55, DOOR);
  }
  crown(f, N, HALF + 0.12, NECK, 0.55, CREAM, CREAM); solid(f, N - 0.09, N + 0.09, 17.55, 17.75, -0.2, 1.1, CREAM); f.box(N - 0.2, N + 0.2, 17.25, 17.95, 0, 0.12, CREAM);
  f.box(0, W, 15.62, 15.78, 0, 0.1, CREAM);
  stoop(f, 2.0, 3.95, W, 4.85);
  // the museum's red banner
  solid(f, 2.16, 2.2, 6.0, 10.0, 0.25, 0.85, BANNER); solid(f, 2.15, 2.21, 9.98, 10.04, 0, 0.95, DOOR); solid(f, 2.15, 2.21, 5.94, 6.0, 0, 0.95, DOOR);
}
/** The bowed top of a neck gable. */
function crown(f: Front, t: number, half: number, y: number, rise: number, c: Col, inner: Col) {
  solid(f, t - half, t + half, y, y + 0.2, -0.36, 0.2, c); const bow = [[t - half - 0.1, y + 0.2], [t + half + 0.1, y + 0.2], ...arcTop(t - half - 0.1, t + half + 0.1, y + 0.32, rise)] as P2[], lid = [...arcTop(t - half - 0.22, t + half + 0.22, y + 0.34, rise + 0.1), ...arcTop(t - half - 0.22, t + half + 0.22, y + 0.2, rise + 0.08).reverse()];
  f.slab(bow, -0.3, 0.12, inner); backFace(f, bow, -0.3, inner); f.slab(lid, -0.36, 0.3, c); backFace(f, lid, -0.36, c);
}

/** Number 401: stone from pavement to crown. */
function stone(f: Front) {
  const W = f.len, x = [1.95, 4.0, 6.15], hs = x.flatMap(t => [win(t, 1.3, 8.6, 10.8), win(t, 1.3, 11.75, 13.2)]), tall = [x[0], x[1]].map(t => win(t, 1.32, 3.05, 6.9)), low = [x[0], x[1]].map(t => win(t, 1.25, 0.9, 1.95));
  const N = 4.0, HALF = 1.45, NECK = 20.35, attic = win(N, 1.15, 14.65, 16.05), small = win(N, 0.72, 17.1, 18.05), door = win(6.2, 1.1, 2.4, 4.95), light = win(6.2, 1.1, 5.15, 6.9), BASE = 14.6;
  const side = (s: number): P2[] => [[HALF + 1.95, BASE], [HALF + 1.8, 15.5], [HALF + 1.35, 15.75], [HALF + 1.2, 16.4], [HALF + 0.85, 16.7], [HALF + 0.7, 17.4], [HALF + 0.4, 17.75], [HALF + 0.3, 18.5], [HALF, 18.9]].map(([d, y]) => [N + s * Math.min(d, s > 0 ? W - N : N), y] as P2);
  slabWall(f, [[0, FOOT], [W, FOOT], [W, BASE], ...side(1), [N + HALF, NECK], [N - HALF, NECK], ...side(-1).reverse(), [0, BASE]], [...hs, ...tall, ...low, attic, small, door, light], STONE, 0.26);
  for (const h of hs) { sash(f, h, 4, h.y0 < 9 ? 5 : 3); f.surround(h, STONE, 0.1, 0.05); } for (const h of tall) { sash(f, h, 4, 6); f.surround(h, STONE, 0.12, 0.05); sill(f, h, STONE); } for (const h of low) sash(f, h, 3, 2); sash(f, attic, 4, 3); sash(f, small, 2, 2); f.surround(small, CARVED, 0.14, 0.07); f.surround(attic, STONE, 0.12, 0.06);
  f.box(0, W, 2.32, 2.5, 0, 0.14, STONE); doorway(f, door, light, FRAME); f.surround({...door, y1: 6.9}, STONE, 0.14, 0.08);
  // ground floor piers and the cornice with the name
  for (const t of [0.32, 2.98, 5.05, W - 0.2]) { const w = t > 6.5 ? 0.36 : 0.5; f.box(t - w / 2, t + w / 2, 2.5, 7.15, 0, 0.08, STONE); }
  letters(f, 'MARSEILLE', N, 7.22, 0.22, 1.7, 0.02, 0.06, 'gold'); f.run([[0, 7.55], [0.12, 7.55], [0.18, 7.85], [0.5, 8.0], [0.5, 8.16], [0, 8.16]], 0, W, STONE);
  // four pilasters through two storeys, garlands between the storeys
  for (const t of [0.42, 3.0, 5.08, W - 0.3]) pilaster(f, t, 0.5, 8.2, 13.6, 0.16, STONE, CARVED);
  for (const t of x) { f.box(t - 0.62, t + 0.62, 11.0, 11.6, 0, 0.05, STONE); f.slab([[t - 0.55, 11.52], [t - 0.4, 11.28], [t - 0.15, 11.12], [t + 0.15, 11.12], [t + 0.4, 11.28], [t + 0.55, 11.52], [t + 0.3, 11.42], [t, 11.36], [t - 0.3, 11.42]], 0.05, 0.15, CARVED); }
  f.run([[0, 13.6], [0.2, 13.6], [0.2, 13.95], [0.3, 14.0], [0.55, 14.2], [0.55, 14.4], [0, 14.4]], 0, W, STONE); f.dentils(0.1, W - 0.1, 13.78, 13.96, 0.32, 0.5, 0.36, STONE);
  // the neck: carved flanks, twin pilasters, relief, crown
  for (const s of [-1, 1]) {
    for (const [d, y, r] of [[HALF + 1.35, 15.2, 0.42], [HALF + 0.8, 16.15, 0.36], [HALF + 0.42, 17.1, 0.3], [HALF + 0.18, 18.05, 0.24]]) f.slab(curl(N + s * d, y, r, s), 0, 0.14, CARVED);
    pilaster(f, N + s * (HALF - 0.24), 0.4, 16.35, 20.1, 0.14, STONE, CARVED);
    const eye = Array.from({length: 12}, (_, k) => [N + s * 2.25 + 0.2 * Math.cos(k * Math.PI / 6), 15.05 + 0.27 * Math.sin(k * Math.PI / 6)] as P2); f.slab(eye, 0, 0.16, IRON);
  }
  f.box(N - 1.2, N + 1.2, 16.22, 16.4, 0, 0.2, STONE); f.slab([[N - 0.32, 18.75], [N + 0.32, 18.75], [N + 0.4, 19.2], [N + 0.2, 19.65], [N - 0.2, 19.65], [N - 0.4, 19.2]], 0, 0.14, CREAM); solid(f, N - 0.09, N + 0.09, 18.35, 18.55, -0.2, 1.1, CARVED);
  crown(f, N, HALF + 0.12, NECK, 0.75, STONE, CARVED);
  stoop(f, 3.3, 5.35, W, 6.25);
}
/** A rough scroll: a leaf-shaped lump of carving that leans on the neck. */
const curl = (t: number, y: number, r: number, s: number): P2[] => { const p = Array.from({length: 9}, (_, k) => { const a = k * 2 * Math.PI / 9, q = r * (k % 2 ? 0.78 : 1.05); return [t + s * q * Math.cos(a) * 0.9, y + q * Math.sin(a) * 1.25] as P2; }); return s < 0 ? p.reverse() : p; };
