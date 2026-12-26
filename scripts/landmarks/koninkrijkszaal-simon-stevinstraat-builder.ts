import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {wordOutlines} from './letter-outlines';
import {deck, opening, outline, rect, round, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './koninkrijkszaal-simon-stevinstraat-footprints.json';

/**
 * Simon Stevinstraat 1 (1899), a brick chapel on a cross plan that is now a Kingdom Hall of Jehovah's Witnesses, with a low wing of four homes
 * under a roof terrace. Both street gables are measured on panoramas laid flat (north-east front 2025, south-east gable January 2022), the
 * plan on the register, the roofs on the national height scan. The south-west side is seen past the neighbour only (January 2020: cream paint, pairs
 * of arched windows); the north-west gable stands inside the block and is on no street photo.
 *
 * Axes: `v` towards Simon Stevinstraat (north-east), `u` to the south-east; y = 0 is the pavement, 3.1 m below Amsterdam level.
 */
const C = {brick: 'brick', stone: 'concrete', cream: 'stone', white: 'white', dark: 'dark', glass: 'glass', tile: 'slate', wood: 'copper', flat: 'ochre', letter: 'greyBrick'} as const;
type P3 = [number, number, number];
const RU = -2.9, RV = 0.35, RIDGE = 10.65, K = 0.83, over = (u: number, _v: number) => RIDGE - K * Math.abs(u - RU), along = (_u: number, v: number) => RIDGE - K * Math.abs(v - RV);

export function buildSimonStevinstraat1(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall} = turned(deepFoot(tools), source.anchorRD, source.anchorRD as P2, 44.1);
  const tri = (p: P3[], c: Col) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p.flatMap(([u, v, y]) => { const a = at(u, v); return [a[0], y, a[1]]; }), 3)); g.computeVertexNormals(); b.add(g, c); };
  /** Roof plane 6 cm thick over a ground outline; its first corner is the crossing of the ridges, where it meets the other planes. */
  const sheet = (r: P2[], y: (u: number, v: number) => number, c: Col = C.tile) => {
    const turn = T.ShapeUtils.area(r.map(p => new T.Vector2(...p))) > 0, q = turn ? r : [r[0], ...r.slice(1).reverse()], up = ([u, v]: P2): P3 => [u, v, y(u, v)], low = ([u, v]: P2): P3 => [u, v, y(u, v) - 0.06];
    for (const k of T.ShapeUtils.triangulateShape(q.map(p => new T.Vector2(...p)), [])) { const [i, j, l] = k.map(n => q[n]); tri([i, j, l].map(up), c); tri([i, l, j].map(low), c); }
    for (let k = 1; k < q.length - 1; k++) { const [i, j] = [q[k], q[k + 1]]; tri([low(i), low(j), up(j)], c); tri([low(i), up(j), up(i)], c); }
  };
  const cut = (f: Front, edge: P2[], holes: Hole[], c: Col = C.brick) => { f.face(edge, holes.map(h => outline(h)), 0, c); holes.forEach(h => f.rim(outline(h), -0.22, 0, c, true)); };
  const pane = (f: Front, h: Hole, transoms: number[] = [], frame: Col = C.dark) => f.glaze(h, {frame, glass: C.glass, depth: 0.16, lights: 1, transoms, bar: 0.07, rail: true});
  /** A gable that stands up above the roof behind it: a wall 0.35 m thick with its openings. */
  const gable = (f: Front, edge: P2[], holes: Hole[]) => f.slab(edge, -0.35, 0, C.brick, holes.map(h => outline(h)));
  /** Cream stone in steps round an arch: half widths with the height each step reaches. */
  const steps = (f: Front, h: Hole, foot: number, list: P2[]) => {
    const right: P2[] = [], o = outline({...h, y0: foot}); let y = foot; for (const [w, top] of list) { right.push([h.t + w, y], [h.t + w, top]); y = top; } f.slab([...right, ...[...right].reverse().map(([t, v]): P2 => [2 * h.t - t, v]), o[0], ...o.slice(2).reverse(), o[1]], -0.02, 0.05, C.stone);
  };
  /** Recess with its arch, and in its back wall a door with panes in the upper half. */
  const porch = (f: Front, h: Hole, d: Hole, panes: number, from: number, to: number, small: Hole[] = []) => {
    f.face(outline(h), [d, ...small].map(q => outline(q)), -0.35, C.brick); small.forEach(q => { f.rim(outline(q), -0.45, -0.35, C.white, true); f.glaze(q, {frame: C.white, glass: C.glass, depth: 0.44, lights: 1, bar: 0.05, rail: true}); }); f.rim(outline(d), -0.5, -0.35, C.white, true); f.face(outline(d), [], -0.48, C.wood); f.surround(d, C.white, 0.08, 0.05, -0.35);
    const w = (d.w - 0.3) / panes; for (let k = 0; k < panes; k++) { const t = d.t - d.w / 2 + 0.15 + w * (k + 0.5); f.box(t - w * 0.28, t + w * 0.28, from, to, -0.5, -0.43, C.glass); } if (panes > 3) f.box(d.t - 0.02, d.t + 0.02, d.y0 + 0.05, from, -0.5, -0.43, C.dark);
  };
  const buttress = (f: Front, t: number, w: number, tops: number[]) => { let y = 0; tops.forEach((top, k) => { const o = 0.14 + 0.13 * (tops.length - 1 - k); solidBox(f, t - w / 2, t + w / 2, y, top, -0.03, o, C.brick); solidBox(f, t - w / 2 - 0.04, t + w / 2 + 0.04, top, top + 0.1, -0.03, o + 0.05, C.brick); y = top + 0.1; }); };
  const eaves = (f: Front, y: number) => solidBox(f, 0.05, f.len - 0.05, y - 0.42, y - 0.25, -0.06, 0.18, C.stone);

  // ==== Simon Stevinstraat: gable, and the wing with its open brick balustrade
  {
    const f = wall([2.7, 10.85], [-17.55, 11.5]), L = f.len, G = 8.9, wins = [round(4.78, 0.56, 4.5, 7.5), round(5.7, 0.56, 4.5, 7.83), round(6.64, 0.56, 4.5, 7.55)], attic = opening(5.44, 5.96, 8.85, 9.55), slits = [opening(1.66, 1.94, 3.4, 4.15), opening(1.17, 1.43, 2.5, 3.2)], low = [opening(3.31, 3.65, 1, 2.05), opening(7.86, 8.26, 1, 2.05)];
    const arch = round(5.8, 2.98, 0.35, 3.2), door: Hole = {t: 5.8, w: 1.8, y0: 0.4, y1: 2.95, rise: 0.72};
    gable(f, [[0, 0], [G, 0], [G, 8.7], [8.26, 8.7], [6.36, 10.2], [6.36, 10.8], [5.02, 10.8], [5.02, 10.2], [2.95, 8.7], [2.31, 8.7], [2.31, 8.2], [0.6, 6.85], [0, 6.85]], [...wins, attic, ...slits, ...low, arch]);
    wins.forEach(h => pane(f, h, [5.35, 6.15, 6.95])); pane(f, attic); slits.forEach(h => pane(f, h)); pane(f, low[0], [1.4, 1.75], C.white); f.blind(low[1], C.letter, 0.14);
    f.slab([[4.23, 7.35], [4.5, 7.35], ...outline(wins[0]).slice(2).reverse(), [5.06, 7.35], [5.42, 7.35], ...outline(wins[1]).slice(2).reverse(), [5.98, 7.35], [6.36, 7.35], ...outline(wins[2]).slice(2).reverse(), [6.92, 7.35], [7.15, 7.35], [7.15, 7.98], [6.34, 7.98], [6.34, 8.27], [5.08, 8.27], [5.08, 7.98], [4.23, 7.98]], -0.02, 0.05, C.stone);
    for (const h of wins) f.box(h.t - 0.34, h.t + 0.34, 4.38, 4.5, -0.05, 0.09, C.brick); for (const x of [5.06, 6.13]) f.box(x, x + 0.2, 8.45, 10.8, -0.02, 0.1, C.brick); f.box(5.26, 6.13, 10.42, 10.8, -0.02, 0.1, C.brick); f.box(5.26, 6.13, 9.62, 9.8, -0.02, 0.1, C.brick); f.box(5.62, 5.77, 9.8, 10.42, -0.02, 0.1, C.brick); f.box(4.97, 6.41, 10.8, 10.9, -0.4, 0.13, C.brick);
    steps(f, arch, 1.78, [[1.95, 2.55], [1.78, 2.95], [1.52, 3.2], [1.27, 3.45], [0.95, 3.65], [0.6, 3.85]]); porch(f, arch, door, 8, 1.85, 2.4);
    for (const [a, z, y0, y1] of [[1.52, 2.05, 4.15, 4.32], [1.02, 2.07, 3.21, 3.38], [1.02, 1.52, 2.3, 2.48], [3.3, 3.66, 0.86, 1], [7.85, 8.27, 0.86, 1], [0, 3.31, 1.78, 2.07], [3.65, 3.85, 1.78, 2.07], [7.75, 7.86, 1.78, 2.07], [8.26, 8.67, 1.78, 2.07]] as const) f.box(a, z, y0, y1, -0.02, 0.05, C.stone);
    [['Koninkrijkszaal van', 4.86, 3.1], ["Jehovah's Getuigen", 4.4, 2.9]].forEach(([s, y, w]) => f.tris(wordOutlines(s as string, 0.27, w as number).parts.flatMap(p => p.tris.flatMap(k => k.map(([u, v]): P3 => [2.25 + u, (y as number) + v, 0.05]))), C.letter));
    // wing: four homes behind it
    const side: Hole = {t: 10.02, w: 2.05, y0: 0.35, y1: 2.72, rise: 0.4}, sd = opening(9.98, 10.9, 0.4, 2.36), last: Hole = {t: 18.95, w: 1.66, y0: 0.3, y1: 2.88, rise: 0.4}, ws = [12.55, 14.38, 16.2].map((t): Hole => ({t, w: 0.8, y0: 1.05, y1: 3.4, rise: 0.09}));
    cut(f, rect(G, L, 0, 3.8), [side, last, ...ws]); f.rim(outline(side), -0.35, -0.2, C.brick, true); f.rim(outline(last), -0.35, -0.2, C.brick, true); ws.forEach(h => { pane(f, h, [2.65], C.white); f.box(h.t - 0.48, h.t + 0.48, 0.92, 1.05, -0.04, 0.09, C.stone); });
    porch(f, side, sd, 3, 1.75, 2.3, [opening(9.14, 9.44, 1.8, 2.24)]); steps(f, side, 1.78, [[1.36, 2.7], [1.16, 2.95], [0.8, 3.12], [0.4, 3.25]]); porch(f, last, {t: 18.95, w: 1.5, y0: 0.35, y1: 2.8, rise: 0.33}, 6, 1.75, 2.35); steps(f, last, 1.78, [[1.28, 2.75], [1.1, 2.98], [0.75, 3.12], [0.4, 3.25]]);
    for (const [a, z] of [[11.38, 12.15], [12.95, 13.98], [14.78, 15.8], [16.6, 17.67]]) f.box(a, z, 1.78, 2.07, -0.02, 0.05, C.stone);
    solidBox(f, G, L, 3.8, 3.94, -0.35, 0.09, C.brick); solidBox(f, G, L, 4.36, 4.62, -0.33, 0.05, C.brick); for (let k = 0; k < 24; k++) { const t = G + 0.1 + (L - G - 0.2) * k / 23; f.box(t - 0.1, t + 0.1, 3.94, 4.36, -0.3, 0.02, C.brick); f.box(t - 0.16, t + 0.16, 4.24, 4.36, -0.32, 0.036, C.brick); }
    f.box(0, 4.3, 0, 0.7, -0.02, 0.06, C.brick); f.box(7.3, 8.99, 0, 0.7, -0.02, 0.06, C.brick); f.box(11.06, 18.1, 0, 0.7, -0.02, 0.06, C.brick);
  }

  // ==== South-east gable: five tall windows between two buttresses, door in a stepped arch
  {
    const f = wall([7.4, -5.15], [7.4, 5.95]), c = 5.37, mid = [-1.64, -0.82, 0, 0.82, 1.64], tops = [6.98, 7.5, 7.94, 7.5, 6.98], wins = mid.map((d, k) => round(c + d, 0.52, 4.15, tops[k])), attic = round(c, 0.5, 9.15, 10.35), arch = round(c, 2.1, 0.35, 3.2), vents = [2.1, 8.95].map(t => opening(t - 0.17, t + 0.17, 4.35, 4.5));
    gable(f, [[0, 0], [11.1, 0], [11.1, 7.35], [10.1, 7.35], [6, 10.5], [6, 10.95], [4.74, 10.95], [4.74, 10.5], [0.85, 7.15], [0, 7.15]], [...wins, attic, arch, ...vents]); wins.forEach((h, k) => { pane(f, h, [4.8, 6.4 + [0, 0.35, 0.6, 0.35, 0][k]]); f.box(h.t - 0.31, h.t + 0.31, 4.02, 4.15, -0.05, 0.09, C.brick); }); pane(f, attic); vents.forEach(h => f.blind(h, C.dark, 0.1));
    const foot = 6.75, band: P2[] = [[c - 2.26, foot]]; wins.forEach(h => band.push([h.t - h.w / 2, foot], ...outline(h).slice(2).reverse(), [h.t + h.w / 2, foot])); band.push([c + 2.26, foot], [c + 2.26, 7.22], [c + 1.3, 7.22], [c + 1.3, 7.85], [c + 0.5, 7.85], [c + 0.5, 8.42], [c - 0.5, 8.42], [c - 0.5, 7.85], [c - 1.3, 7.85], [c - 1.3, 7.22], [c - 2.26, 7.22]); f.slab(band, -0.02, 0.05, C.stone);
    steps(f, arch, 2.13, [[2.12, 2.4], [1.5, 2.65], [1.35, 2.9], [1.15, 3.15], [0.85, 3.4], [0.5, 3.6]]); porch(f, arch, round(c, 1.36, 0.45, 3), 4, 1.7, 2.5); solidBox(f, c - 0.95, c + 0.95, 0, 0.42, -0.35, 0.3, C.stone);
    for (const t of [2.72, 7.95]) buttress(f, t, 0.68, [2.85, 5, 8]); for (const t of [0.05, 11.05]) buttress(f, t, 0.5, [2.85, 6]); f.box(4.66, 6.08, 10.95, 11.04, -0.4, 0.05, C.brick); f.box(0.35, 2.3, 0, 0.95, -0.02, 0.06, C.brick); f.box(8.35, 10.75, 0, 0.95, -0.02, 0.06, C.brick);
  }

  // ==== Side walls. Pairs of arched windows
  const side = (p: P2, q: P2, y0: number, top: number, ts: number[], c: Col = C.brick, [a, z]: P2 = [3.1, 5.35]) => { const f = wall(p, q), hs = ts.map(t => round(t * f.len, 0.52, a, z)); cut(f, rect(0, f.len, y0, top), hs, c); hs.forEach(h => { pane(f, h, [a + 0.6]); f.box(h.t - 0.32, h.t + 0.32, a - 0.12, a, -0.05, 0.08, c); }); eaves(f, top); return f; };
  side([2.7, 5.95], [2.7, 10.5], 0, over(2.7, 0), [0.4, 0.58]); side([7.05, 5.95], [2.7, 5.95], 0, along(0, 5.95), [0.4, 0.6]); side([-6.2, 10.8], [-6.2, 9.4], 3.8, over(-6.2, 0), [0.5], C.brick, [3.95, 5.7]); side([-9, 9.4], [-9, 5.95], 3.7, over(-9, 0), []); side([-9, 5.95], [-14, 5.95], 3.7, along(0, 5.95), [0.35, 0.65], C.brick, [3.95, 5.4]);
  { const f = wall([-6.2, 9.4], [-9.1, 9.4]); f.slab([[0, 3.7], [2.9, 3.7], [2.9, 5.75], [2.4, 5.75], [0, 7.75]], -0.3, 0, C.brick); }
  { const f = wall([-17.55, -5.15], [7.05, -5.15]), u = (x: number) => x + 17.55, eave = along(0, -5.15), w = (RIDGE - eave) / K, hs = [-12.6, -11.6, -4.6, -3.7, -2.1, -1.2, 4.3, 5.2].map(x => round(u(x), 0.52, 3.1, 5.35)); cut(f, [[0, 0], [f.len, 0], [f.len, eave], [u(RU + w), eave], [u(RU), RIDGE], [u(RU - w), eave], [u(-14), eave], [0, 5.95]], hs, C.cream); hs.forEach(h => pane(f, h, [3.7])); solidBox(f, u(-14), u(RU - w) - 0.1, eave - 0.42, eave - 0.25, -0.06, 0.18, C.stone); solidBox(f, u(RU + w) + 0.1, f.len - 0.05, eave - 0.42, eave - 0.25, -0.06, 0.18, C.stone); }

  // ==== Roofs: two ridges that cross, the low block and the terrace
  const X: P2 = [RU, RV], e = 6.2, s = -5.35, d = e - RV, g = RV - s;
  sheet([X, [RU, 10.55], [2.9, 10.55], [2.9, 6.15]], over); sheet([X, [RU, 10.55], [-6.4, 10.55], [-6.4, 9.35], [-9.2, 9.35], [-9.2, e], [RU - d, e]], over); sheet([X, [7.1, RV], [7.1, e], [2.9, e], [2.9, 6.15]], along); sheet([X, [7.1, RV], [7.1, s], [RU + g, s]], along);
  sheet([X, [RU, s], [RU + g, s]], over); sheet([X, [RU, s], [RU - g, s]], over); sheet([X, [-14, RV], [-14, s], [RU - g, s]], along); sheet([X, [-14, RV], [-14, e], [RU - d, e]], along);
  { const f = wall([-14, 6.1], [-14, -5.25]), m = 6.1 - RV; f.wall([[0, 5.8], [f.len, 5.8], [f.len, along(0, -5.25) - 0.02], [m, RIDGE - 0.02], [0, along(0, 6.1) - 0.02]], [], C.brick); const h = wall([-9.2, e], [RU - d, e]); h.wall([[0, over(-9.2, 0)], [h.len, along(0, e)], [0, along(0, e)]], [], C.tile); }
  deck(b, [at(-17.55, -5.15), at(-14, -5.15), at(-14, 5.95), at(-17.55, 5.95)], 5.95, C.flat); deck(b, [at(-17.55, 5.95), at(-9, 5.95), at(-9, 9.4), at(-6.2, 9.4), at(-6.2, 11.13), at(-17.55, 11.45)], 3.72, C.flat);
  wall([-14, 5.95], [-17.55, 5.95]).wall(rect(0, 3.55, 3.7, 5.95), [], C.brick); { const f = wall([-17.55, 11.5], [-17.55, -5.15]); f.wall([[0, 0], [f.len, 0], [f.len, 5.95], [5.55, 5.95], [5.55, 4.6], [0, 4.6]], [], C.brick); }
}
