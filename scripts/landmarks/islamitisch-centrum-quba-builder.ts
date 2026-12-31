import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {wordOutlines} from './letter-outlines';
import {deck, opening, outline, rect, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './islamitisch-centrum-quba-footprints.json';

/**
 * Schaafstraat 27-29, Noord (1990): a steel-clad hall with the mosque and centre Quba in its shop corner. The three free sides are measured on panoramas
 * of 2024 and 2025 laid flat, the roof on the national height scan; the west side stands against the lower hall next door. The Arabic name on
 * the board is left out: the letter font of the models has no Arabic.
 *
 * Axes: `u` east, `v` north; y = 0 is the pavement, 0.9 m above Amsterdam level.
 */
const C = {steel: 'concrete', brick: 'brick', white: 'white', grey: 'dark', glass: 'glass', roof: 'slate', light: 'ochre', roller: 'green', panel: 'stone', blue: 'blue', red: 'red'} as const;
type P3 = [number, number, number];
const TOP = 7.3, FOOT = 0.88, BOARD: P2 = [3, 4.04];
const NE: P2 = [7.7, 21.9], SE: P2 = [15, -17.5], SW: P2 = [-9.7, -21.5], NW: P2 = [-18.5, 29.5];

export function buildQuba(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall} = turned(deepFoot(tools), source.anchorRD, source.anchorRD as P2, 0);
  const holes = (f: Front, edge: P2[], hs: Hole[], c: typeof C.steel | typeof C.brick) => { f.face(edge, hs.map(h => outline(h)), 0, c); hs.forEach(h => f.rim(outline(h), -0.2, 0, c, true)); };
  const pane = (f: Front, h: Hole, lights = 1, frame: typeof C.white | typeof C.grey = C.white) => f.glaze(h, {frame, glass: C.glass, depth: 0.1, lights, bar: 0.09, rail: true});
  /** Ribs of the cladding every 45 cm, broken off at openings. */
  const ribs = (f: Front, y0: number, gaps: [number, number, number, number][], a = 0.06, z = f.len - 0.06) => { for (let y = y0; y < TOP - 0.3; y += 0.45) { let t = a; for (const [p, q] of [...gaps.filter(g => y + 0.08 > g[2] && y - 0.02 < g[3]).sort((m, n) => m[0] - n[0]), [z, z]]) { if (p - t > 0.1) f.box(t, p, y, y + 0.06, -0.01, 0.05, C.steel); t = Math.max(t, q); } } };
  const edge = (f: Front) => solidBox(f, 0.02, f.len - 0.02, TOP - 0.12, TOP + 0.08, -0.25, 0.09, C.white);
  /** Shop window: brick sill, wide panes in grey frames. */
  const shop = (f: Front, h: Hole, n: number) => { pane(f, h, n, C.grey); f.box(h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, h.y0 - 0.12, h.y0 - 0.03, -0.04, 0.08, C.grey); };
  const name = (f: Front, t: number, w: number) => f.tris(wordOutlines('Islamitisch Centrum Quba', 0.44, w).parts.flatMap(p => p.tris.flatMap(k => k.map(([x, z]): P3 => [t + x, 3.3 + z, 0.8]))), C.blue);
  const board = (f: Front, a: number, z: number) => { f.prism(rect(a, z, ...BOARD), 0, 0.75, C.white); f.box(a, z, BOARD[1], BOARD[1] + 0.06, -0.02, 0.79, C.white); };
  /** Glass double door in a white frame. */
  const doors = (f: Front, h: Hole) => { f.glaze({...h, y1: 2.3}, {frame: C.white, glass: C.glass, depth: 0.1, lights: 2, bar: 0.14, rail: true}); f.glaze({...h, y0: 2.36}, {frame: C.white, glass: C.glass, depth: 0.1, lights: 1, bar: 0.1, rail: true}); f.box(h.t - h.w / 2, h.t + h.w / 2, 2.28, 2.38, -0.12, -0.02, C.white); };

  // ==== East side on Schaafstraat: hall with roller door and entrance, then the shop corner
  {
    const f = wall(SE, NE), L = f.len, K = 25.1, up = [13.5, 15.55, 17.45, 20.35, 22.05].map(t => opening(t - 0.5, t + 0.5, 4.4, 5.6)), small = opening(2.75, 3.5, 1.05, 1.9), roll = opening(15.1, 18.5, 0.02, 2.9), door = opening(20.35, 22.45, 0.04, 2.9), win = opening(K + 0.15, 37.3, 0.5, 2.88);
    f.face([[0, 0], [K, 0], [K, BOARD[1]], [L, BOARD[1]], [L, TOP], [0, TOP]], [...up, small, roll, door].map(h => outline(h)), 0, C.steel); [...up, small].forEach(h => { f.rim(outline(h), -0.2, 0, C.white, true); f.surround(h, C.white, 0.09, 0.06); pane(f, h); });
    for (const [a, z] of [[0, 14.98], [18.62, 20.23], [22.57, K]]) f.box(a, z, 0, FOOT, -0.02, 0.05, C.brick); f.rim(outline(roll), -0.3, 0, C.steel, true); f.blind(roll, C.roller, 0.26); for (let y = 0.3; y < 2.8; y += 0.3) f.box(15.14, 18.46, y, y + 0.05, -0.27, -0.21, C.roller); for (const t of [14.98, 18.52]) f.box(t, t + 0.1, 0, 1, -0.05, 0.08, C.white);
    f.rim(outline(door), -0.2, 0, C.white, true); doors(f, door); f.surround(door, C.white, 0.12, 0.06); holes(f, rect(K, L, 0, BOARD[1]), [win], C.brick); shop(f, win, 5); board(f, K, L + 0.6); name(f, K + 6.8, 7); ribs(f, 1.2, [[15, 18.6, 0, 3], [20.2, 22.6, 0, 3.1], [2.6, 3.65, 0.9, 2.05], [K - 0.02, L, 0, 4.2], ...up.map((h): [number, number, number, number] => [h.t - 0.62, h.t + 0.62, 4.25, 5.75])]); edge(f);
  }

  // ==== North side: name board over shop windows, grey panels and the mosque door
  {
    const f = wall(NE, NW), L = f.len, w1 = opening(2.4, 9.5, 0.5, 2.88), w2 = opening(17, 21.75, 0.5, 2.88), w3 = opening(24.4, 26.6, 0.5, 2.88), p1 = opening(9.9, 11.65, 0.06, 2.88), p2 = opening(21.95, 23.75, 0.06, 2.88), door = opening(12.9, 14.75, 0.04, 2.88);
    holes(f, rect(0, L, 0, BOARD[1]), [w1, w2, w3, p1, p2, door], C.brick); shop(f, w1, 3); shop(f, w2, 2); shop(f, w3, 1); for (const h of [p1, p2]) { f.blind(h, C.panel, 0.08); f.box(h.t - 0.02, h.t + 0.02, 0.1, 2.85, -0.09, -0.03, C.grey); f.box(h.t - h.w / 2 + 0.05, h.t + h.w / 2 - 0.05, 2.25, 2.29, -0.09, -0.03, C.grey); } doors(f, door);
    f.wall(rect(0, L, BOARD[1], TOP), [], C.steel); ribs(f, 4.35, []); edge(f); f.box(0.02, 0.2, BOARD[1], TOP, -0.02, 0.08, C.white); f.box(L - 0.2, L - 0.02, BOARD[1], TOP, -0.02, 0.08, C.white); board(f, -0.6, L); name(f, 3.9, 6.8); name(f, 19.3, 6.8);
    // red plate with a mosque in outline over the door
    const c = 13.8, half: P2[] = [[1.02, 2.92], [1.02, 3.12], [0.9, 3.12], [0.87, 3.62], [0.84, 3.12], [0.66, 3.16], [0.63, 3.75], [0.6, 3.2], [0.42, 3.36], [0.2, 3.4], [0.12, 3.58]]; f.prism([...half.map(([x, y]): P2 => [c + x, y]), [c, 3.7], ...[...half].reverse().map(([x, y]): P2 => [c - x, y])], 0.74, 0.83, C.red);
  }

  // ==== South side on the yard, west side against the lower hall next door, roof
  {
    const f = wall(SW, SE), L = f.len, gate = opening(10.1, 14.5, 0.02, 4), h = opening(21.9, 22.9, 1.1, 2.1); f.face(rect(0, L, 0, TOP), [h, gate].map(q => outline(q)), 0, C.steel); f.box(0, 10.05, 0, FOOT, -0.02, 0.05, C.brick); f.box(14.55, L, 0, FOOT, -0.02, 0.05, C.brick); f.rim(outline(h), -0.2, 0, C.white, true); f.surround(h, C.white, 0.09, 0.06); pane(f, h);
    f.rim(outline(gate), -0.5, 0, C.steel, true); f.blind(gate, C.panel, 0.45); for (const y of [0.9, 1.7, 2.5, 3.2]) f.box(10.14, 14.46, y, y + 0.05, -0.46, -0.4, C.grey); f.box(10.02, 14.58, 4, 4.1, -0.02, 0.07, C.white); f.box(16.6, 16.85, 5, 7.9, 0.06, 0.31, C.panel); f.box(16.52, 16.93, 7.9, 7.98, 0, 0.38, C.grey); ribs(f, 1.2, [[10, 14.6, 0, 4.15], [21.75, 23.05, 0.95, 2.25]]); edge(f);
  }
  { const f = wall(NW, SW); f.wall(rect(0, f.len, 0, TOP), [], C.steel); ribs(f, 5.3, []); edge(f); }
  deck(b, [SW, SE, NE, NW].map(([u, v]) => at(u, v)), TOP, C.roof);
  { const f = wall([-0.6, -19], [3.6, -18.4]); f.sub([0, 0], [f.len, 0]).prism(rect(0, f.len, TOP + 0.02, TOP + 0.5), -17.6, 0, C.light); for (const [t, o, w] of [[-5, -28, 1.2], [9.4, -11, 1.4], [-5.5, -20, 1], [1, -31, 1.1]]) solidBox(f, t, t + w, TOP + 0.02, TOP + 0.75, o, o + w, C.panel); }
}
