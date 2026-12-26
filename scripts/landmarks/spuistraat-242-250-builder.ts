import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, solidBox, strokeLetters, type Front, type Hole, type P2, type P3} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './spuistraat-242-250-footprints.json';

/**
 * Spuistraat 242-250: flats over shops, two wings of pinkish brick on either side of a set-back middle in grey-brown brick, where a glass bay with red frames bulges out over the
 * entrance under the top floor. The register counts the old gabled house at its north end to the same building. Measured on panoramas laid flat (January 2019, 2020 and 2025), the
 * national height scan and the air photo. The yard side is seen from no street and is drawn plain.
 *
 * Axes: `v` runs north along the front, `u` to the east (the street). y = 0 is the pavement.
 */
const C = {brick: 'brick', base: 'greyBrick', lintel: 'stone', stone: 'concrete', dark: 'dark', glass: 'glass', white: 'white', rose: 'pink', red: 'red', cream: 'ochre', edge: 'sandstone', roof: 'slate', door: 'bronze', iron: 'blue'} as const;
const TOP = 14.4, S = 14.77, N = 22.51, H = 37.45, END = 43.97, BASE = 2.45;

export function buildSpuistraat242(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, flat, plain, sheet, tri} = hallKit(tools, source.anchorRD, [121071.05, 487096.06], 9.57, C.brick);
  const rows: [number, number][] = [[3.97, 5.77], [6.63, 8.45], [9.28, 11.1], [12, 13.46]];
  const flatPane = (f: Front, h: Hole) => { pane(f, h, {frame: C.dark, glass: C.glass, depth: 0.14, lights: 2, transoms: [h.y1 - 0.26], bar: 0.07}); solidBox(f, h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, h.y1 + 0.005, h.y1 + 0.11, -0.05, 0.03, C.lintel); solidBox(f, h.t - h.w / 2 - 0.03, h.t + h.w / 2 + 0.03, h.y0 - 0.06, h.y0 - 0.005, -0.1, 0.04, C.dark); };
  /** A strip of glass doors over the storeys, each behind a panel of rose glass. */
  const bay = (f: Front, h: Hole, floors: number[], out = 0.22) => {
    pane(f, h, {frame: C.dark, glass: C.glass, depth: 0.16, lights: 2, transoms: [], bar: 0.08});
    for (const y of floors) { if (y > h.y0 + 0.5) solidBox(f, h.t - h.w / 2 + 0.02, h.t + h.w / 2 - 0.02, y - 0.42, y - 0.02, -0.17, -0.03, C.dark); solidBox(f, h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, y - 0.02, y + 0.08, -0.17, out, C.dark); solidBox(f, h.t - h.w / 2 - 0.02, h.t + h.w / 2 + 0.02, y + 0.08, y + 0.92, out - 0.06, out - 0.02, C.rose); solidBox(f, h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, y + 0.92, y + 0.98, out - 0.08, out, C.dark); }
  };
  const shopWindow = (f: Front, h: Hole, n: number) => pane(f, h, {frame: C.dark, glass: C.glass, depth: 0.2, lights: n, transoms: [], bar: 0.07});

  // ==== The two wings
  const wing = (f: Front, L: number, cols: number[], strip: number, shops: [number, number, number][]) => {
    const wins = rows.flatMap(([a, b]) => cols.map(t => opening(t, t + 1.18, a, b))), tall = opening(strip, strip + 1.9, 3.36, 14.02), low = shops.map(([a, z]) => opening(a, z, 0.1, 2.33)), way = opening(strip + 0.08, strip + 1.78, 0.03, 2.33);
    cut(f, rect(0, L, BASE, TOP), [...wins, tall]); wins.forEach(h => flatPane(f, h)); bay(f, tall, [3.38, 6.06, 8.7, 11.36]); cut(f, rect(0, L, 0, BASE), [...low, way], C.base); low.forEach((h, i) => shopWindow(f, h, shops[i][2])); pane(f, way, {frame: C.dark, glass: C.glass, depth: 0.3, lights: 2, transoms: [2], bar: 0.09});
    for (const [a, z] of shops) solidBox(f, a - 0.1, z + 0.1, 2.36, 2.48, -0.05, 0.03, C.lintel); solidBox(f, strip + 0.9, strip + 1.05, 13.9, 14.05, -0.3, 1.5, C.dark);
    // under the roof two windows share one band
    for (let i = 0; i + 1 < cols.length; i++) if (cols[i + 1] - cols[i] < 2.3 && PAIRS.has(cols[i])) f.slab(rect(cols[i] + 1.22, cols[i + 1] - 0.04, 12, 13.46), 0, 0.02, C.edge);
  };
  const PAIRS = new Set([0.42, 4.32, 10.84, 1.0, 7.27, 11.3]);
  const south = wall([0, 0], [0, S]), north = wall([0, N], [0, H]);
  wing(south, S, [0.42, 2.38, 4.32, 6.25, 10.84, 12.78], 8.1, [[0.45, 7.35, 5], [10.75, 13.95, 3]]);
  wing(north, H - N, [1.0, 2.94, 7.27, 9.26, 11.3, 13.12], 4.75, [[1.0, 4.45, 3], [7, 14.3, 6]]);
  solidBox(south, 0.4, 7.4, 3.12, 3.2, 0, 0.03, C.lintel); solidBox(north, 0.9, 14.4, 3.02, 3.2, 0, 0.22, C.lintel);
  solidBox(south, 8.15, 9.95, 2.55, 3.2, 0.005, 0.08, C.white); solidBox(north, 4.15, 7.4, 2.42, 3.3, 0.005, 0.24, C.dark); strokeLetters(north, 'RENTAL', 5.05, 2.86, 0.265, 0.28, C.red, 1.4, 0.09, 0.02); strokeLetters(north, 'REPAIR', 6.6, 2.86, 0.265, 0.28, C.red, 1.4, 0.09, 0.02);

  // ==== The middle, 0.3 m back, with its glass bay
  const D = -0.32, mid = wall([D, S], [D, N]), M = mid.len, tall = [opening(0.5, 2.5, 3.36, 10.9), opening(5.24, 7.24, 3.36, 10.9)], low = [opening(0.6, 2.4, 0.1, 2.33), opening(5.3, 7.2, 0.1, 2.33)], entry = opening(2.72, 5.05, 0.03, 2.4);
  cut(mid, rect(0, M, 0, TOP), [...tall, ...low, entry], C.base); tall.forEach(h => bay(mid, h, [3.38, 6.06, 8.7], 0.3)); low.forEach(h => { shopWindow(mid, h, 1); solidBox(mid, h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, 2.36, 2.48, -0.05, 0.03, C.lintel); });
  pane(mid, entry, {frame: C.dark, glass: C.glass, depth: 0.2, lights: 3, transoms: [1.95], bar: 0.09}); solidBox(mid, 3.55, 4.22, 0.04, 1.9, -0.2, -0.09, C.door);
  for (const [a, z] of [[2.8, 3.42], [4.35, 4.97]]) solidBox(mid, a, z, 0.75, 1.5, -0.2, -0.08, C.edge);
  for (const y of [4.5, 7.1]) mid.slab(rect(3.3, 4.44, y, y + 1.15), 0, 0.03, C.base);
  mid.prism([[2.55, 2.62], [3.88, 3.1], [5.2, 2.62], [5.2, 2.76], [3.88, 3.26], [2.55, 2.76]], 0, 0.75, C.red);
  plain([0, S], [D, S], 0, TOP, C.brick); plain([D, N], [0, N], 0, TOP, C.brick);
  const ts = [0, 0.75, 1.75, 2.75, 3.42, 4.32, 4.99, 5.99, 6.99, M], arc = ts.map((t): P2 => [t, 0.34 + 1.15 * Math.sqrt(Math.max(0, 1 - Math.pow(2 * t / M - 1, 2)))]), y0 = 11.65, G = (t: number, o: number, y: number): P3 => [D + o, S + t, y];
  for (let i = 0; i + 1 < arc.length; i++) {
    const f = mid.sub(arc[i], arc[i + 1]), l = f.len, hole = opening(0.07, l - 0.07, y0 + 0.32, TOP - 0.18);
    if (i === 4) f.face(rect(0, l, y0, TOP), [], 0, C.cream); else {
      cut(f, rect(0, l, y0, TOP), [hole], C.red, 0.1); pane(f, hole, {frame: C.red, glass: C.glass, depth: 0.08, lights: i === 2 || i === 6 ? 2 : 1, transoms: [12.95], bar: 0.06});
      if (i === 2 || i === 6) solidBox(f, 0.04, l - 0.04, y0 + 0.36, 12.9, -0.02, 0.12, C.rose);
    }
    f.slab(rect(0, l, y0 - 0.01, y0 + 0.24), 0, 0.05, C.edge); f.slab(rect(0, l, TOP - 0.1, TOP + 0.04), 0, 0.08, C.edge);
    const [p, q] = [arc[i], arc[i + 1]], [s, r] = [p, q].map(([t]) => 0.55 + t * (M - 1.1) / M);
    tri([G(p[0], p[1], y0), G(s, 0, 10.75), G(q[0], q[1], y0)], C.edge); tri([G(s, 0, 10.75), G(r, 0, 10.75), G(q[0], q[1], y0)], C.edge);
    tri([G(p[0], 0, TOP), G(p[0], p[1], TOP), G(q[0], q[1], TOP)], C.edge); tri([G(p[0], 0, TOP), G(q[0], q[1], TOP), G(q[0], 0, TOP)], C.edge);
  }
  for (const t of [1.8, 5.95]) solidBox(mid, t - 0.07, t + 0.07, 14.42, 14.58, -0.8, 2.2, C.dark);
  for (const [f, t] of [[south, S - 0.12], [north, 0.12], [north, H - N - 0.1]] as [Front, number][]) solidBox(f, t - 0.05, t + 0.05, 0.3, 14.1, 0, 0.1, C.stone);

  // ==== The rest of the block
  const W = -9.9, ring: P2[] = [[0, 0], [0, S], [D, S], [D, N], [0, N], [0, H], [-9.3, H], [W, 37], [W, 3.82], [-6.68, 4.14], [-6.28, 0]];
  /** Yard walls: no photo shows them, so they repeat the windows of the street side over the storeys that stand clear. */
  const yardWall = (p: P2, q: P2, y0: number, y1: number) => { const f = wall(p, q), n = Math.floor((f.len - 0.6) / 2.4), hs = rows.filter(([a, b]) => a > y0 && b < y1 - 0.4).flatMap(([a, b]) => Array.from({length: n}, (_, i) => { const t = f.len / 2 + (i - (n - 1) / 2) * 2.4; return opening(t - 0.59, t + 0.59, a, b); })); cut(f, rect(0, f.len, 0, y1), hs); hs.forEach(h => pane(f, h, {frame: C.dark, glass: C.glass, depth: 0.14, lights: 2, transoms: [], bar: 0.07})); };
  yardWall([W, 24.6], [W, 12.5], 11.9, TOP - 0.1); yardWall([W, 37], [W, 24.6], 3.7, TOP - 0.1); yardWall([W, 12.5], [W, 3.82], 0, TOP - 0.1);
  for (let i = 6; i < ring.length; i++) if (i !== 7) plain(ring[i], ring[(i + 1) % ring.length], 0, TOP - 0.1);
  flat(ring, TOP + 0.02, 0.14, C.edge, C.roof, [1, 2, 3], 0.03);
  const wingRing: P2[] = [[W, 12.5], [W, 24.6], [-19.3, 24.6], [-18.84, 23.51], [-17.93, 12.5]], yard: P2[] = [[W, 24.6], [W, 37], [-21.3, 28.66], [-19.3, 24.6]];
  for (const [r, y] of [[wingRing, 11.85], [yard, 3.65]] as [P2[], number][]) { r.forEach((p, i) => { if (i) (y > 5 ? yardWall : (a: P2, b: P2, _y: number, h: number) => plain(a, b, 0, h))(p, r[(i + 1) % r.length], i === 1 ? 3.7 : 0, y - 0.1); }); flat(r, y + 0.02, 0.14, C.edge, C.roof, [0], 0.03); }

  // ==== The old house at the north end
  const old = wall([0, H], [0, END]), L = old.len, sash = (h: Hole, up: number, rail: boolean) => {
    pane(old, h, {frame: C.white, glass: C.glass, depth: 0.12, lights: 2, transoms: [up], bar: 0.08}); old.surround(h, C.white, 0.1, 0.03); solidBox(old, h.t - h.w / 2 - 0.13, h.t + h.w / 2 + 0.13, h.y0 - 0.1, h.y0 - 0.005, -0.1, 0.07, C.lintel);
    if (rail) { for (const y of [h.y0 + 0.08, h.y0 + 0.62]) solidBox(old, h.t - h.w / 2 + 0.02, h.t + h.w / 2 - 0.02, y, y + 0.03, 0.02, 0.05, C.iron); for (const t of [-0.45, -0.15, 0.15, 0.45]) solidBox(old, h.t + t - 0.012, h.t + t + 0.012, h.y0 + 0.1, h.y0 + 0.64, 0.02, 0.05, C.iron); }
  };
  const half: P2[] = [[0, 13.3], [0.35, 13.35], [0.75, 13.7], [1.2, 14.4], [1.65, 15.25], [2.05, 15.7], [2.35, 16.3], [2.7, 16.6]], line: P2[] = [...half, ...half.map(([t, y]): P2 => [L - t, y]).reverse()], cols: [number, number][] = [[1.3, 1.15], [3.3, 1.2], [5.28, 1.2]];
  const oldRows: [number, number][] = [[3.8, 5.4], [6.35, 8.35], [8.95, 10.75], [11.65, 12.75]], old4 = oldRows.flatMap(([a, b]) => cols.map(([t, w], c) => ({h: opening(t - w / 2, t + w / 2, a, b), c, a, b}))), attic = opening(2.7, 3.85, 13.35, 14.5);
  cut(old, [[0, 3.55], [L, 3.55], ...line.slice().reverse()], [...old4.map(o => o.h), attic], C.base); old4.forEach(({h, c, a, b}) => sash(h, a + (b - a) * 0.66, c === 1)); old.surround(attic, C.white, 0.1, 0.03); old.face(outline(attic), [], -0.14, C.dark); old.rim(outline(attic), -0.14, 0, C.white, true);
  const back = old.sub([L, -0.3], [0, -0.3]); back.face([[0, 11.5], [L, 11.5], ...line.slice().reverse()].map(([t, y]): P2 => [L - t, y]).reverse(), [], 0, C.base);
  for (let i = 0; i + 1 < line.length; i++) { const [p, q] = [line[i], line[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n: P2 = [(q[1] - p[1]) / l * 0.12, -(q[0] - p[0]) / l * 0.12]; old.prism([[p[0] + n[0], p[1] + n[1]], [q[0] + n[0], q[1] + n[1]], q, p], -0.32, 0.06, C.lintel); }
  const sides = [opening(0.45, 2.05, 0.5, 2.75), opening(4.05, 5.85, 0.5, 2.75)], house = opening(2.55, 3.55, 0.04, 2.8);
  cut(old, rect(0, L, 0, 3.55), [...sides, house], C.stone); sides.forEach(h => { pane(old, h, {frame: C.dark, glass: C.glass, depth: 0.16, lights: 2, transoms: [], bar: 0.08}); }); old.face(outline(house), [], -0.2, C.door); solidBox(old, 2.65, 3.45, 2.2, 2.7, -0.21, -0.14, C.glass);
  solidBox(old, 0, L, 3.45, 3.62, -0.05, 0.1, C.stone); for (const t of [0.2, 2.3, 4.3, 6.3]) for (const y of [5.75, 8.35, 10.95]) solidBox(old, t - 0.02, t + 0.02, y, y + 0.45, 0.005, 0.04, C.iron);
  plain([0, END], [-9.3, H], 0, 12.05, C.base);
  sheet([[-0.28, H], [-0.28, 40.7], [-5, H]], (_u, v) => v > H + 1 || _u < -4 ? 15.4 : 11.95, C.roof, [2]); sheet([[-0.28, 40.7], [-0.28, END - 0.2], [-9.3, H], [-5, H]], (u, v) => (u > -1 && v < 42) || (u < -4 && u > -6) ? 15.4 : 12.05, C.roof, [1, 2]);
  const seam = wall([-9.3, H], [0, H]); seam.face([[0, 12.05], [9.2, 11.9], [4.3, 15.37]], [], 0, C.base);
}
