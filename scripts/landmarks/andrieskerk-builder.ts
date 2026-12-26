import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {wordOutlines} from './letter-outlines';
import {opening, outline, rect, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './andrieskerk-footprints.json';

/**
 * Andrieskerk (1971), the church of De Christengemeenschap in Buitenveldert: a many-sided brick hall under a folded zinc roof, leaning windows,
 * a brick canopy between the hall and a many-sided tower house, and low wings with sloping roofs round a court. The sides along the two streets
 * are measured on panoramas of 2023 to 2025 laid flat, plan on the register, every roof plane on the national height scan. The court sides
 * stand behind trees and hedges; their windows are inferred from the seen ones.
 *
 * Axes: `u` eastwards, `v` northwards, y = 0 is the pavement (0.45 m below NAP). Outer rings run counter-clockwise.
 */
const C = {brick: 'brick', cope: 'stone', zinc: 'slate', seam: 'copper', glass: 'glass', dark: 'dark', door: 'bronze', wood: 'ochre', white: 'white', soffit: 'concrete', pipe: 'pink'} as const;
type P3 = [number, number, number];

export function buildAndrieskerk(_w: number, _d: number, tools: BuildingTools) {
  const {wall, sheet} = turned(deepFoot(tools), source.anchorRD, [119618, 482780], 0);
  /** The top line of a wall under a folded roof: its ends and the folds between them, as (t, y). */
  const crest = (p: P2, q: P2, z: (u: number, v: number) => number): P2[] => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), at = (t: number) => z(p[0] + (q[0] - p[0]) * t / L, p[1] + (q[1] - p[1]) * t / L), n = 80, d = L / n, out: P2[] = [[0, at(0)]];
    for (let i = 1; i < n; i++) { const a = (at(i * d) - at((i - 1) * d)) / d, c = (at((i + 1) * d) - at(i * d)) / d; if (Math.abs(a - c) > 0.02) { out.push([i * d, at(i * d)]); i++; } }
    return [...out, [L, at(L)]];
  };
  /** A leaning four-sided window: foot from t0 to t1, head from h0 to h1. */
  const lean = ([t0, t1, h0, h1, y0, y1]: number[]): P2[] => [[t0, y0], [t1, y0], [h1, y1], [h0, y1]];
  const glaze = (f: Front, r: P2[], bars = 0) => {
    f.rim(r, -0.22, 0, C.brick, true); f.face(r, [], -0.22, C.glass); const m: P2 = [r.reduce((s, p) => s + p[0], 0) / 4, r.reduce((s, p) => s + p[1], 0) / 4]; f.face(r, [r.map(([t, y]): P2 => [t + Math.sign(m[0] - t) * 0.08, y + Math.sign(m[1] - y) * 0.07])], -0.16, C.dark);
    for (let k = 1; k <= bars; k++) { const lo = r[0][0] + (r[1][0] - r[0][0]) * k / (bars + 1), hi = r[3][0] + (r[2][0] - r[3][0]) * k / (bars + 1); f.face([[lo - 0.03, r[0][1]], [lo + 0.03, r[0][1]], [hi + 0.03, r[2][1]], [hi - 0.03, r[2][1]]], [], -0.155, C.dark); }
    f.run([[-0.02, r[0][1] - 0.1], [0.08, r[0][1] - 0.1], [0.08, r[0][1] - 0.04], [-0.02, r[0][1] + 0.01]], r[0][0] - 0.06, r[1][0] + 0.06, C.cope);
  };
  /** Brick walls up to a roof surface, with a metal edge along the top. */
  const walls = (ring: P2[], z: (u: number, v: number) => number, open: Record<number, {lean?: number[][]; hole?: Hole[]}> = {}, skip: number[] = [], from = 0) => ring.map((p, i) => {
    const q = ring[(i + 1) % ring.length], f = wall(p, q); if (skip.includes(i)) return f; const top = crest(p, q, z), ls = (open[i]?.lean ?? []).map(lean), hs = open[i]?.hole ?? [];
    f.face([[0, from], [f.len, from], ...[...top].reverse()], [...ls, ...hs.map(h => outline(h))], 0, C.brick); ls.forEach(r => glaze(f, r)); hs.forEach(h => f.rim(outline(h), -0.22, 0, C.brick, true));
    top.slice(1).forEach((b, k) => { const a = top[k]; f.prism([[a[0], a[1] - 0.12], [b[0], b[1] - 0.12], [b[0], b[1] + 0.09], [a[0], a[1] + 0.09]], -0.2, 0.08, C.seam); }); return f;
  });
  const roof = (z: (u: number, v: number) => number, ...planes: P2[][]) => planes.forEach(r => sheet(r.map(([u, v]): P3 => [u, v, z(u, v)]), C.zinc));

  // ==== Hall under a roof that climbs eastwards along its ridge and folds down on three sides
  const RV = 3.15, north = (u: number, v: number) => 9.35 + 0.172 * (u + 2.9) - 0.6 * Math.abs(v - RV), east = (u: number) => 11.85 - 0.48 * (u - 11.7), Z = (u: number, v: number) => Math.min(north(u, v), east(u));
  const hall: P2[] = [[16.9, 6.1], [10, 10.6], [5.2, 10.7], [-0.2, 8], [-2.7, 4.8], [-2.7, 1], [0.3, -3.9], [4.5, -5.9], [10.3, -5.7], [16.9, -1.2]];
  {
    const f = walls(hall, Z, {0: {lean: [[6.05, 7.15, 6.35, 7.05, 4.3, 6.7]]}, 1: {lean: [[0.65, 2, 0.95, 1.85, 4.2, 5.85], [2.85, 4.3, 3.05, 4.15, 4.15, 5.8]]}, 2: {lean: [[0.7, 2.3, 0.95, 2.2, 4.15, 5.6], [3.5, 5.1, 3.65, 4.95, 4.4, 5.75]]}, 3: {lean: [[0.6, 2, 0.95, 1.95, 4.6, 6.3]]}, 7: {lean: [[1.3, 2, 1.35, 1.9, 4, 5.2], [3.6, 4.6, 3.75, 4.4, 3.9, 5.7]]}, 8: {lean: [[0.5, 2.1, 0.75, 1.75, 4.2, 6.2]]}});
    // corner pipes, set in the angles
    for (const [g, t] of [[f[1], f[1].len - 0.12], [f[9], 0.12], [f[9], f[9].len - 0.12], [f[8], 0.1]] as [Front, number][]) g.box(t - 0.07, t + 0.07, 0.3, crestAt(g, t) - 0.15, 0.03, 0.17, C.pipe);
    const s = 1.57, w = 0.75, K1: P2 = [16.9 - s, 6.1 + 0.652 * s], K2: P2 = [16.9 - w, -1.2 - 0.682 * w], P: P2 = [11.7, RV], Q: P2 = [-2.7, RV];
    roof(Z, [P, K1, hall[1], hall[2], hall[3], hall[4], Q], [P, Q, hall[5], hall[6], hall[7], hall[8], K2], [P, K2, hall[9], hall[0], K1]);
    // standing seams running down from the ridge
    const edge = (u: number, n: boolean) => { const r = n ? [K1, hall[1], hall[2], hall[3], hall[4]] : [K2, hall[8], hall[7], hall[6], hall[5]]; for (let i = 1; i < r.length; i++) if (u >= r[i][0] && u <= r[i - 1][0]) return r[i][1] + (r[i - 1][1] - r[i][1]) * (u - r[i][0]) / (r[i - 1][0] - r[i][0]); return RV; };
    for (let u = -2.3; u < 11.6; u += 0.62) for (const n of [true, false]) { const v = edge(u, n), d = n ? -0.12 : 0.12; sheet([[u - 0.025, RV, Z(u, RV) + 0.05], [u + 0.025, RV, Z(u, RV) + 0.05], [u + 0.025, v + d, Z(u, v + d) + 0.05], [u - 0.025, v + d, Z(u, v + d) + 0.05]], C.seam); }
    for (let v = -0.9; v < 6; v += 0.62) { const t = v > RV ? (v - RV) / (K1[1] - RV) : (v - RV) / (K2[1] - RV), k = v > RV ? K1 : K2, u = 11.7 + (k[0] - 11.7) * t; sheet([[u + 0.08, v - 0.025, east(u + 0.08) + 0.05], [16.78, v - 0.025, east(16.78) + 0.05], [16.78, v + 0.025, east(16.78) + 0.05], [u + 0.08, v + 0.025, east(u + 0.08) + 0.05]], C.seam); }
    const name = wordOutlines('Andrieskerk', 0.58, 3.5); for (const p of name.parts) { const [ring, ...holes] = p.rings.map(r => r.map(([x, y]): P2 => [3.45 + x, 7.4 + y])); f[9].slab(ring, 0, 0.06, C.dark, holes.map(h => [...h].reverse())); }
  }
  function crestAt(f: Front, t: number) { const [x, z] = f.at(t), u = x + source.anchorRD[0] - 119618, v = source.anchorRD[1] - z - 482780; return Z(u, v); }

  // ==== Tower house, eight uneven sides under one ridge
  const T = (_u: number, v: number) => 11.65 - 0.57 * Math.abs(v - 12);
  {
    const ring: P2[] = [[-4.9, 8.4], [-3.7, 11.8], [-5.5, 15.9], [-8.5, 15.9], [-10.2, 13.1], [-9.9, 10], [-8.7, 8.2]], pair = (a: number, y: number, h: number, w = 1.1, g = 0.45) => [[a, a + w, a + 0.12, a + w - 0.16, y, y + h], [a + w + g, a + 2 * w + g, a + w + g + 0.14, a + 2 * w + g - 0.1, y + 0.08, y + h + 0.06]];
    const f = walls(ring, T, {0: {lean: [...pair(1, 2.9, 1.45, 0.42, 0.3), ...pair(1, 5.8, 1.5, 0.42, 0.3)], hole: [opening(1.7, 3.25, 7.75, 9.25)]}, 1: {lean: [...pair(0.85, 2.7, 1.5), ...pair(0.85, 5.6, 1.6)], hole: [opening(0.35, 1.5, 7.9, 9.3), opening(1.1, 1.65, 0.5, 0.85), opening(2.6, 3.15, 0.5, 0.85)]}, 2: {lean: [[0.9, 2.1, 1, 1.95, 2.7, 4.2], [0.9, 2.1, 1, 1.95, 5.6, 7.1]]}, 3: {lean: [[0.9, 1.8, 1, 1.7, 2.7, 4.2], [0.9, 1.8, 1, 1.7, 5.6, 7.1]]}, 4: {lean: [[1, 2, 1.1, 1.9, 5.8, 7.2]]}, 5: {lean: [[0.6, 1.5, 0.7, 1.4, 6, 7.3]]}});
    for (const [k, h] of [[0, opening(1.7, 3.25, 7.75, 9.25)], [1, opening(0.35, 1.5, 7.9, 9.3)]] as [number, Hole][]) { f[k].face(outline(h), [], -0.9, C.soffit); f[k].rim(outline(h), -0.9, -0.22, C.brick, true); for (const y of [0.35, 0.7]) f[k].box(h.t - h.w / 2, h.t + h.w / 2, h.y0 + y, h.y0 + y + 0.05, -0.14, -0.09, C.white); }
    for (const h of [opening(1.1, 1.65, 0.5, 0.85), opening(2.6, 3.15, 0.5, 0.85)]) f[1].face(outline(h), [], -0.2, C.dark);
    const cut = (a: P2, b: P2): P2 => [a[0] + (b[0] - a[0]) * (12 - a[1]) / (b[1] - a[1]), 12], e = cut(ring[1], ring[2]), w = cut(ring[4], ring[5]); roof(T, [e, ring[2], ring[3], ring[4], w], [w, ring[5], ring[6], ring[0], ring[1], e]);
  }

  // ==== Brick canopy between the hall and the tower, with the wooden doors behind it
  {
    const a: P2 = [2.15, 9.75], z: P2 = [-4.1, 10.65], f = wall(a, z), L = f.len, y0 = 3.35, y1 = 4.35, B: P2[] = [[-0.2, 8.05], [-4.75, 8.8]], back = wall(B[0], B[1]), door = opening(2.3, 4.05, 0.12, 2.5);
    f.prism([[0, y0 - 0.75], [L, y1 - 0.8], [L, y1], [0, y0]], -0.35, 0, C.brick); f.prism([[-0.04, y0], [L, y1], [L, y1 + 0.1], [-0.04, y0 + 0.1]], -0.4, 0.07, C.seam); f.prism([[0, 0], [0.75, 0], [0.3, y0 - 0.7], [0, y0 - 0.75]], -0.9, -0.03, C.brick);
    back.wall(rect(0, back.len, 0, 4.3), [door], C.brick, 0, 0.2); back.blind(door, C.door, 0.14); back.box(door.t - 0.02, door.t + 0.02, 0.14, 2.48, -0.15, -0.1, C.dark); for (let k = 0; k < 7; k++) back.box(0.35, 2.1, 0.9 + k * 0.2, 1.05 + k * 0.2, -0.01, 0.06, C.wood);
    sheet([[2.13, 9.6, y0 - 0.02], [-4.12, 10.5, y1 - 0.02], [-4.77, 8.7, y1 - 0.02], [-0.22, 7.95, y0 - 0.02]], C.zinc, 0.16); solidBox(f, 0.2, L - 0.1, 0, 0.1, -1.7, 0.4, C.cope);
  }

  // ==== Low wings: the west one climbs towards the hall, the south one towards the court, a hipped skylight where they meet
  {
    const W = (u: number) => 3.35 + 0.172 * (u + 15.5), S = (_u: number, v: number) => 3.45 + 0.2 * (v + 10.5), flat = () => 3.3, west: P2[] = [[-10.2, 13.1], [-16.3, 15.9], [-17.8, 14.5], [-16.4, 12], [-16.4, -5.3], [-6.9, -5.3], [-6.9, 8.4], [-8.7, 8.2], [-9.9, 10]];
    const win = (a: number, y = 1, h = 1.5): number[] => [a, a + 1.3, a + 0.12, a + 1.18, y, y + h];
    walls(west, W, {0: {lean: [win(1.4), win(4)]}, 2: {lean: [win(0.8)]}, 3: {lean: [win(1.2), win(4), win(6.8), win(9.6), win(12.4)]}}, [4, 7, 8]); roof(W, west);
    roof(flat, [[-6.9, 8.7], [-6.9, -5.3], [3, -5.3], [0.3, -3.9], [-2.7, 1], [-2.7, 4.8], [-0.2, 8.05], [-4.75, 8.8]]);
    const south: P2[] = [[-16.4, -5.3], [-20.6, -8.1], [-16.4, -13.6], [-7.6, -11], [5.8, -11], [5.8, -5.5], [3, -5.3]], g = walls(south, S, {0: {}, 1: {lean: [win(1.2), win(4)]}, 2: {lean: [win(1.3), win(4), win(6.6)]}, 3: {lean: [win(1.2), win(3.8), win(8.6), win(11.2)], hole: [opening(6.2, 7.5, 0.12, 2.45)]}}, [4, 5]);
    g[3].face(outline(opening(6.2, 7.5, 0.12, 2.45)), [], -0.18, C.door); roof(S, south);
    const hip: P2[] = [[-11, -5.6], [-4.4, -5.6], [-4.4, -0.6], [-11, -0.6]], top: P2 = [-7.6, -3.4]; hip.forEach((p, i) => { const q = hip[(i + 1) % 4]; sheet([[...p, 3.35], [...q, 3.35], [...top, 6.35]], C.zinc); });
  }

  // ==== South-east room under its own ridge
  {
    const R = (u: number, v: number) => 5.95 + 0.12 * (u - 6) - 0.5 * Math.abs(v + 10.7), ring: P2[] = [[5.8, -7.8], [5.8, -11.1], [6.9, -13.3], [10, -13.9], [12.9, -12.2], [12.9, -9.3], [10.3, -7.8]];
    walls(ring, R, {2: {lean: [[1, 2.2, 1.15, 2.1, 1.7, 3.2]]}, 3: {lean: [[1.1, 2.3, 1.2, 2.1, 2, 3.7]]}}); roof(R, [[5.8, -10.7], [5.8, -11.1], [6.9, -13.3], [10, -13.9], [12.9, -12.2], [12.9, -10.7]], [[12.9, -10.7], [12.9, -9.3], [10.3, -7.8], [5.8, -7.8], [5.8, -10.7]]);
    const f = wall([10.3, -7.8], [10.3, -5.7]), door = opening(0.4, 1.5, 0.12, 2.4); f.wall(rect(0, f.len, 0, 3.3), [door], C.brick, 0, 0.2); f.blind(door, C.door, 0.16); roof(() => 3.3, [[5.8, -7.8], [10.3, -7.8], [10.3, -5.7], [5.8, -5.8]]);
  }
}
