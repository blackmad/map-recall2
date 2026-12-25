/**
 * The Nieuwendammerdijk east of the church, 180 m in four models:
 *  - nieuwendammerdijk-dorp-1: a wide brick house with a scrolled dormer (167256), a black timber gable with a square top piece (159401), two
 *    low plastered houses (248854, 157304) and a brick house of 2005 under a wide eave (120166).
 *  - nieuwendammerdijk-dorp-2: the black steep gable (101486), a low house with three dormers (242472), a white gable with a shop beside it
 *    (161565) and the terrace of four with bay windows (109727, 133288, 118007, 142453).
 *  - nieuwendammerdijk-dorp-3: a white mansard gable (066485), a pair of cream steep gables (099285, 097327), a low house with a raised dormer
 *    (152858) and a pair of brick mansard gables of 2011 (240373, 240899).
 *  - nieuwendammerdijk-dorp-4: three low plastered houses with wide dormers (163075 with 159312, 080673, 160564 with 157034).
 *
 * The dyke road climbs from 1.7 to 2.5 m above NAP here, so every house has its own road height (`up`). Fronts: metre grid over panoramas of
 * 24 September 2025 (CC BY 4.0), one photo a front, scaled to the BAG's width. Eaves, ridges: 3DBAG.
 */
import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type P2} from './modern-front-kit';
import {archHead, box as rect, each, extrude, type frontFrame, gableMiddle, lidDormer, paint, pitched, sunk, tier, type Light} from './plain-front-kit';
import {boards, body, casing, chimney, from, steep, v0} from './nieuwendammerdijk-builder';
import {B, cornice, FLOOR, pediment, S, scale, steps} from './nieuwendammerdijk-oost-builder';

type G = ReturnType<typeof frontFrame>['G'];
type Face = Parameters<typeof paint>[1];
/** The tools for a house whose road lies at `road`, on a model whose ground lies at `base` (metres in the game). */
export const up = (tools: BuildingTools, base: number, road: number) => sunk(tools, base - road, FLOOR);
export const side = (vs: number[], y = 1.2): Light[] => each(vs, [y], {w: 1.0, h: 1.4, ...S});

/** A mansard gable over a body: foot, shoulder and top on each side; an upright side (foot over shoulder) meets a neighbour. */
export function mansard(b: BuildingTools, g: G, F: Face, o: {foot: [number, number]; knee: [number, number]; apex: number; y0: number; yk: number; ya: number; d: number; wall: Col; roof: Col; lights: Light[]; board?: Col; attic?: Light}) {
  const [e0, e1] = o.foot, [k0, k1] = o.knee, {y0, yk, ya, d} = o, W = o.board ?? 'stone';
  tier(b, g, [[k0, 0], [k1, 0], [k1, d], [k0, d]], y0 + 0.01, yk, o.wall, {0: o.lights.map(l => ({...l, t: l.t - k0})), 2: each([(k1 - k0) * 0.3, (k1 - k0) * 0.7], [y0 + 0.6], {w: 0.9, h: 1.3, ...S})});
  for (const [e, k] of [[e0, k0], [e1, k1]]) if (Math.abs(e - k) > 0.05) { const s = Math.sign(k - e) * 0.005; extrude(b, g, [[e, y0 + 0.01], [k - s, y0 + 0.01], [k - s, yk]], 'v', 0, d, o.wall); }
  if (o.attic) {
    const l = o.attic, k = l.w / 2 + 0.14, yt = l.y + l.h + 0.12, m = o.apex, s = (t: number) => yk + (ya - yk) * (t < m ? (t - k0) / (m - k0) : (k1 - t) / (k1 - m)); gableMiddle(b, g, {m, k, y0: yk + 0.01, y1: yt, wall: o.wall, lights: [{...l, t: m}]});
    extrude(b, g, [[k0, yk + 0.01], [m - k - 0.005, yk + 0.01], [m - k - 0.005, s(m - k)]], 'v', 0, 0.35, o.wall); extrude(b, g, [[m + k + 0.005, yk + 0.01], [k1, yk + 0.01], [m + k + 0.005, s(m + k)]], 'v', 0, 0.35, o.wall); extrude(b, g, [[m - k, yt + 0.01], [m + k, yt + 0.01], [m + k, s(m + k)], [m, ya], [m - k, s(m - k)]], 'v', 0, 0.35, o.wall); extrude(b, g, [[k0, yk + 0.01], [k1, yk + 0.01], [m, ya]], 'v', 0.36, d, o.wall);
  } else extrude(b, g, [[k0, yk + 0.01], [k1, yk + 0.01], [o.apex, ya]], 'v', 0, d, o.wall);
  const E: [P2, P2][] = [[[k0, yk + 0.02], [o.apex, ya + 0.03]], [[o.apex, ya + 0.03], [k1, yk + 0.02]]]; if (k0 - e0 > 0.05) E.unshift([[e0, y0 - 0.12], [k0, yk + 0.02]]); if (e1 - k1 > 0.05) E.push([[k1, yk + 0.02], [e1, y0 - 0.12]]);
  for (const [c, v0_, v1, t0, t1] of [[o.roof, 0.12, d + 0.1, 0.02, 0.14], [W, -0.28, 0.11, -0.1, 0.17]] as [Col, number, number, number, number][]) for (const [q, r] of E) { const n = Math.hypot(r[0] - q[0], r[1] - q[1]), nx = -(r[1] - q[1]) / n, ny = (r[0] - q[0]) / n; extrude(b, g, [[q[0] + nx * t0, q[1] + ny * t0], [q[0] + nx * t1, q[1] + ny * t1], [r[0] + nx * t1, r[1] + ny * t1], [r[0] + nx * t0, r[1] + ny * t0]], 'v', v0_, v1, c); }
  void F; return (t: number) => t < k0 ? y0 + (yk - y0) * (t - e0) / Math.max(0.01, k0 - e0) : t > k1 ? y0 + (yk - y0) * (e1 - t) / Math.max(0.01, e1 - k1) : t < o.apex ? yk + (ya - yk) * (t - k0) / (o.apex - k0) : yk + (ya - yk) * (k1 - t) / (k1 - o.apex);
}
/** A wide flat dormer with a taller middle under its own small gable. */
function crown(b: BuildingTools, g: G, o: {t0: number; t1: number; m0: number; m1: number; y0: number; y1: number; ym: number; peak: number; c: Col; lights: Light[]; mid: Light[]; tip?: Col; v?: number}) {
  const v = o.v ?? 0.25, L = (p: number, q: number, ls: Light[]) => ls.filter(l => l.t > p && l.t < q).map(l => ({...l, t: l.t - p}));
  for (const [p, q] of [[o.t0, o.m0 - 0.01], [o.m1 + 0.01, o.t1]]) { const f = tier(b, g, [[p, v], [q, v], [q, v + 2.6], [p, v + 2.6]], o.y0, o.y1, o.c, {0: L(p, q, o.lights)})[0]; slab(b, f.f, (q - p) / 2, o.y1 - 0.12, q - p + 0.1, 0.18, 0.16, o.c, -0.04); }
  tier(b, g, [[o.m0, v - 0.12], [o.m1, v - 0.12], [o.m1, v + 2.6], [o.m0, v + 2.6]], o.y0, o.ym, o.c, {0: L(o.m0, o.m1, o.mid)}); const m = (o.m0 + o.m1) / 2, w = (o.m1 - o.m0) / 2 + 0.1;
  extrude(b, g, [[m - w, o.ym + 0.01], [m + w, o.ym + 0.01], [m, o.peak - 0.1]], 'v', v - 0.14, v + 2.4, o.tip ?? o.c); for (const s of [-1, 1]) extrude(b, g, [[m, o.peak - 0.08], [m, o.peak + 0.04], [m + s * (w + 0.12), o.ym + 0.02], [m + s * (w + 0.12), o.ym - 0.1]], 'v', v - 0.3, v + 2.4, 'slate');
}

export function buildNieuwendammerdijkDorp1(tools: BuildingTools) {
  const base = -1.26, at = from(900.139, 2474.312);
  { // the wide brick house with the scrolled dormer
    const b = up(tools, base, 0.35), a = at(881.7, 2494.2), c = at(887.7, 2486.2), L = v0(a, c), p = scale(0.6, 0.94), w = {...B, frame: 'green', bars: [1.3]} as const, W = [[2.05, 2.95], [3.75, 4.65], [7.4, 8.3], [9.1, 10.0]].map(([q, r]) => p.l(q, r, 1.35, 3.4, w)), door = p.l(5.6, 6.5, 0.7, 3.4, {frame: 'green', back: 'green', bars: [2.05]});
    const v = body(b, a, c, 8, 3.85, 'brick', [...W, door], {left: side([2.4, 5.6]), right: side([2.4, 5.6]), strips: [[door.t / 2 - 0.25, 0, door.t - 0.52, 0.5, 0.06, 'stone'], [(L + door.t) / 2 + 0.25, 0, L - door.t - 0.52, 0.5, 0.06, 'stone']]}); for (const l of [...W, door]) archHead(b, v.F, l.t, l.w, l.y + l.h, 0.14, 'brick', 0.012);
    cornice(b, v.G, L, 3.75, 4.5, 0.42); tier(b, v.G, [[0, 0.02], [L, 0.02], [L, 8], [0, 8]], 3.86, 4.42, 'brick'); pitched(b, v.G, [0, L, 0, 8], 4.43, {kind: 'pitched', ridge: 7.4, c: 'slate', over: 0.04, hipL: 2.9, hipR: 2.9}, 'brick'); steps(b, v.G, p.t(5.5), p.t(6.6), 0.7, 2);
    const m = p.t(6.05); pediment(b, v.G, m, 1.75, 4.5, 6.45, 7.0, [{t: 0.47, y: 4.72, w: 0.7, h: 1.42, ...S, sill: false}, {t: 1.28, y: 4.72, w: 0.7, h: 1.42, ...S, sill: false}], {v: -0.12, scroll: 0.38});
  }
  { // the black timber gable with the square top piece
    const b = up(tools, base, 0.38), a = at(887.7, 2483.2), c = at(891.2, 2478.6), p = scale(0.45, 0.85), w = {...S, bars: [1.05], frame: 'bronze'} as const, low = [p.l(1.85, 2.85, 1.2, 3.0, w), p.l(3.6, 4.6, 1.2, 3.0, w)], hi = p.l(3.3, 4.85, 4.4, 6.15, {...S, cols: 2, bars: [1.2]});
    const v = steep(b, a, c, 8.4, {split: 3.25, eave: 3.4, apex: 8.2, wall: 'green', roof: 'copper', boards: 'stone', low: [...low, p.l(5.2, 5.95, 0.45, 2.75, {...S, back: 'bronze', sill: false})], high: [hi], strips: [[v0(a, c) / 2, 0, v0(a, c), 0.85, 0.05, 'brick']], left: side([2.5, 5.5]), right: side([2.5, 5.5])}), L = v.L, e = (t: number) => 3.4 + 4.8 * (1 - Math.abs(t - L / 2) / (L / 2)); casing(b, v.F, low); casing(b, v.F, [hi]);
    boards(b, v.F, 0, L, 3.35, e, [hi], 'greyBrick', 0.3); extrude(b, v.G, [[L / 2 - 0.42, 7.2], [L / 2 + 0.42, 7.2], [L / 2 + 0.42, 8.55], [L / 2 + 0.5, 8.6], [L / 2 + 0.5, 8.78], [L / 2 - 0.5, 8.78], [L / 2 - 0.5, 8.6], [L / 2 - 0.42, 8.55]], 'v', -0.3, 0.25, 'stone'); paint(b, v.F, rect(L / 2 - 0.24, L / 2 + 0.24, 7.1, 8.4), 'green', 0.35);
    for (let y = 1.2; y < 3.1; y += 0.3) for (const [q, r] of [[0.05, p.t(1.7)], [p.t(3.0), p.t(3.45)], [p.t(6.1), L - 0.05]]) paint(b, v.F, rect(q, r, y, y + 0.02), 'greyBrick', 0.045); steps(b, v.G, p.t(5.05), p.t(6.1), 0.5, 2);
  }
  { // the long white house
    const b = up(tools, base, 0.42), a = at(892.7, 2477.3), c = at(901.9, 2466.6), L = v0(a, c), p = scale(0.3, 0.9), w = {...B, bars: [0.55]} as const, v = body(b, a, c, 10.8, 3.35, 'stone', [...[[1.8, 2.75], [3.55, 4.55], [7.5, 8.5], [9.6, 10.55], [11.5, 12.5], [13.5, 14.4]].map(([q, r]) => p.l(q, r, 1.2, 2.7, w)), p.l(5.6, 6.45, 0.65, 2.7, {frame: 'red', back: 'red', sill: false, edge: 0.08})], {left: side([3, 7]), right: side([3, 7]), strips: [[p.t(5.5) / 2, 0, p.t(5.5) - 0.02, 0.45, 0.05, 'greyBrick'], [(L + p.t(6.55)) / 2, 0, L - p.t(6.55) - 0.02, 0.45, 0.05, 'greyBrick']]});
    for (const [q, r] of [[-0.05, L / 2 - 0.01], [L / 2 + 0.01, L + 0.05]]) slab(b, v.F.f, (q + r) / 2, 3.28, r - q, 0.2, 0.28, 'stone', -0.04); pitched(b, v.G, [0, L, 0, 10.8], 3.36, {kind: 'pitched', ridge: 6.6, c: 'slate', over: 0.12, hipL: 3.6, hipR: 3.6}, 'stone'); pediment(b, v.G, p.t(5.95), 1.6, 3.55, 5.2, 6.0, [{t: 0.8, y: 3.7, w: 0.95, h: 1.4, ...B, frame: 'stone', bars: [0.95]}], {scroll: 0.2, back: 3}); chimney(b, v.G, 10.6, 4.6, 5.6, 1.2, 0.7);
  }
  { // the low white house
    const b = up(tools, base, 0.49), a = at(903, 2465.4), c = at(908.2, 2458.9), L = v0(a, c), p = scale(0.85, 0.93), w = {...B, bars: [0.5], cols: 2} as const, v = body(b, a, c, 5.1, 3.0, 'stone', [p.l(1.15, 1.95, 0.45, 2.6, {frame: 'greyBrick', back: 'greyBrick', sill: false}), p.l(2.7, 3.8, 1.2, 2.6, w), p.l(5.65, 6.55, 1.2, 2.6, w), p.l(6.95, 7.85, 1.2, 2.6, w)], {left: side([2.5]), right: side([2.5]), back: each([2, 5.5], [0.9], {w: 1.3, h: 1.4, ...S, cols: 2})});
    slab(b, v.F.f, L / 2, 2.92, L + 0.1, 0.18, 0.26, 'stone', -0.04); pitched(b, v.G, [0, L, 0, 5.1], 3.01, {kind: 'pitched', ridge: 5.1, c: 'slate', over: 0.1}, 'stone'); for (const u of [0, L]) extrude(b, v.G, [[-0.14, 2.98], [-0.14, 3.2], [2.55, 5.42], [5.24, 3.2], [5.24, 2.98], [2.55, 5.18]], 'u', u - 0.17, u + 0.17, 'stone'); chimney(b, v.G, L - 1.1, 2.4, 4.8, 1.0, 0.6);
  }
  { // the brick house of 2005 under its wide eave
    const b = up(tools, base, 0.54), a = at(908.6, 2458.8), c = at(913.4, 2452.7), L = v0(a, c), p = scale(0.95, 0.955), w = {...S, frame: 'bronze', cols: 2} as const, X = [[1.8, 3.4], [4.3, 5.75], [6.65, 8.25]], v = body(b, a, c, 11.6, 6.8, 'brick', [...X.map(([q, r]) => p.l(q, r, 4.4, 6.45, w)), ...X.slice(0, 2).map(([q, r]) => p.l(q, r, 1.45, 3.65, w)), p.l(6.55, 8.35, 0.4, 3.65, {frame: 'stone', back: 'bronze', cols: 2, bars: [2.4], sill: false})], {left: each([3, 7.5], [1.4, 4.4], {w: 1.1, h: 1.7, ...S}), right: each([3, 7.5], [1.4, 4.4], {w: 1.1, h: 1.7, ...S}), strips: [[p.t(6.35) / 2, 0, p.t(6.35) - 0.02, 0.75, 0.05, 'greyBrick'], [p.t(7.45), p.y(3.7), 2.3, 0.2, 0.22, 'stone']]});
    v.G.prism(b, [[-0.65, -0.75], [L + 0.5, -0.75], [L + 0.5, 11.9], [-0.65, 11.9]], 7.05, 7.45, 'stone', 'slate'); tier(b, v.G, [[0, 0.02], [L, 0.02], [L, 11.6], [0, 11.6]], 6.81, 7.44, 'stone'); for (let i = 0; i < 9; i++) slab(b, v.F.f, 0.3 + i * (L - 0.6) / 8, 6.9, 0.12, 0.16, 0.6, 'stone', -0.06); pitched(b, v.G, [-0.6, L + 0.45, -0.7, 11.8], 7.46, {kind: 'pitched', ridge: 8.3, c: 'slate', over: 0, hipL: 1.4, hipR: 1.4, run: 1.4}, 'brick');
    for (const [q, r] of X) { slab(b, v.F.f, p.t((q + r) / 2), p.y(4.95), (r - q) * 0.955 - 0.1, 0.05, 0.1, 'stone', 0.02); } steps(b, v.G, p.t(6.5), p.t(8.4), 0.45, 2);
  }
}

export function buildNieuwendammerdijkDorp2(tools: BuildingTools) {
  const base = -0.81, at = from(938.531, 2429.605);
  { // the black steep gable
    const b = up(tools, base, 0.65), a = at(917.2, 2454.4), c = at(923.5, 2446.6), L = v0(a, c), p = scale(0.8, 0.95), w = {...S, cols: 2} as const, hi = p.l(4.85, 7.3, 7.35, 8.9, {...S, cols: 2}), split = 6.45, e0 = 4.0, apex = 11.1, eave = e0, m = L / 2, u = (y: number) => (y - e0) / (apex - e0) * m;
    // the wall narrows with the roof, so the first floor stands as a box between the slopes
    const v = body(b, a, c, 14, e0, 'bronze', [p.l(1.6, 3.65, 1.6, 3.2, {...S, cols: 1}), p.l(4.7, 5.5, 0.7, 3.4, {frame: 'stone', back: 'stone', sill: false}), p.l(5.6, 6.65, 0.7, 3.4, {frame: 'stone', back: 'bronze', bars: [2.5], sill: false}), p.l(6.75, 7.5, 0.7, 3.4, {frame: 'stone', sill: false}), p.l(8.5, 10.3, 1.5, 3.2, w)], {left: side([3, 7, 11]), right: side([3, 7, 11])});
    const q0 = u(split) + 0.02, up1 = [p.l(3.55, 5.8, 4.65, 6.2, w), p.l(6.3, 8.4, 4.65, 6.2, w)]; tier(b, v.G, [[q0, 0], [L - q0, 0], [L - q0, 14], [q0, 14]], e0 + 0.01, split, 'bronze', {0: up1.map(l => ({...l, t: l.t - q0})), 2: each([2, 4.5], [4.8], {w: 1.2, h: 1.3, ...S})}); for (const s of [0, 1]) { const E = s ? L : 0, k = s ? L - q0 + 0.005 : q0 - 0.005; extrude(b, v.G, [[E, e0 + 0.01], [k, e0 + 0.01], [k, split]], 'v', 0, 14, 'bronze'); }
    const h0 = split + 0.01, h1 = 9.0, r0 = u(h1) + 0.03; tier(b, v.G, [[r0, 0], [L - r0, 0], [L - r0, 14], [r0, 14]], h0, h1, 'bronze', {0: [{...hi, t: hi.t - r0}]}); for (const s of [0, 1]) { const E = s ? L - q0 : q0, k = s ? L - r0 + 0.005 : r0 - 0.005; extrude(b, v.G, [[E, h0], [k, h0], [k, h1]], 'v', 0, 14, 'bronze'); } extrude(b, v.G, [[r0, h1 + 0.01], [L - r0, h1 + 0.01], [m, apex]], 'v', 0, 14, 'bronze');
    for (const s of [-1, 1]) { const n = Math.hypot(m, apex - eave), nx = s * (apex - eave) / n, ny = m / n, q: P2 = [m + s * (m + 0.22), eave - 0.33], r: P2 = [m, apex + 0.03]; for (const [k, z0, z1, d0, d1] of [['copper', 0.12, 14.1, 0.02, 0.15], ['stone', -0.4, 0.11, -0.16, 0.18]] as [Col, number, number, number, number][]) extrude(b, v.G, [[q[0] + nx * d0, q[1] + ny * d0], [q[0] + nx * d1, q[1] + ny * d1], [r[0] + nx * d1, r[1] + ny * d1], [r[0] + nx * d0, r[1] + ny * d0]], 'v', z0, z1, k); tier(b, v.G, [[s < 0 ? 0.1 : L - 2.2, 2.4], [s < 0 ? 2.2 : L - 0.1, 2.4], [s < 0 ? 2.2 : L - 0.1, 7], [s < 0 ? 0.1 : L - 2.2, 7]], 4.4, 6.9, 'stone', {[s < 0 ? 3 : 1]: [{t: 2.3, y: 4.9, w: 2.4, h: 1.4, ...S, cols: 3}]}); }
    v.G.prism(b, [[p.t(3.5), -1.5], [p.t(8.8), -1.5], [p.t(8.8), -0.01], [p.t(3.5), -0.01]], p.y(4.15), p.y(4.6), 'stone', 'slate'); steps(b, v.G, p.t(4.5), p.t(7.6), 0.6, 2);
  }
  { // the low house with three dormers
    const b = up(tools, base, 0.7), a = at(922.5, 2443.8), c = at(928.9, 2435.8), L = v0(a, c), p = scale(0.45, 0.89), w = {...S, bars: [1.2], frame: 'stone', back: 'glass'} as const, v = body(b, a, c, 13.5, 4.05, 'sandstone', [p.l(2.75, 3.85, 0.85, 3.4, {frame: 'greyBrick', back: 'greyBrick', sill: false}), ...[[4.8, 5.75], [6.75, 7.75], [8.85, 9.85]].map(([q, r]) => p.l(q, r, 1.4, 3.4, w))], {left: side([3, 8]), right: side([3, 8])});
    cornice(b, v.G, L, 3.95, 4.45, 0.4); tier(b, v.G, [[0, 0.02], [L, 0.02], [L, 13.5], [0, 13.5]], 4.06, 4.38, 'sandstone'); pitched(b, v.G, [0, L, 0, 9], 4.4, {kind: 'pitched', ridge: 6.95, c: 'slate', over: 0.03, hipL: 1.5, hipR: 1.5, run: 1.5}, 'sandstone'); for (const s of [4.3, 6.3, 8.35]) { const f = tier(b, v.G, [[p.t(s) - 0.72, 0.02], [p.t(s) + 0.72, 0.02], [p.t(s) + 0.72, 2.6], [p.t(s) - 0.72, 2.6]], 4.45, 6.15, 'greyBrick', {0: [{t: 0.72, y: 4.95, w: 1.02, h: 1.05, ...S}]}); void f; }
    tier(b, v.G, [[0.1, 9.02], [L - 0.1, 9.02], [L - 0.1, 13.4], [0.1, 13.4]], 4.39, 4.5, 'greyBrick'); steps(b, v.G, p.t(2.5), p.t(4.0), 0.85, 3);
  }
  { // the shop and the white gable beside it
    const b = up(tools, base, 0.76); { const a = at(932.7, 2432.2), c = at(935.85, 2428.35), p = scale(0.3, 1.02), v = body(b, a, c, 11, 2.95, 'stone', [p.l(0.75, 2.55, 0.6, 2.7, {...S, shop: true}), p.l(2.8, 3.75, 0.35, 2.5, {...B, back: 'bronze', sill: false}), p.l(3.95, 5.0, 0.8, 2.4, S)], {left: side([3, 7])}); slab(b, v.F.f, p.t(2.7), 2.72, 5.0, 0.13, 0.2, 'stone'); slab(b, v.F.f, p.t(1.95), 2.86, 1.9, 0.85, 0.12, 'stone'); slab(b, v.F.f, p.t(3.85), 2.96, 1.9, 0.5, 0.08, 'stone'); pitched(b, v.G, [0, v.L, 0.6, 7], 2.97, {kind: 'pitched', ridge: 4.6, c: 'slate', over: 0, hipL: 1.4}, 'stone'); }
    const a = at(935.15, 2427.75), c = at(938.75, 2423.1), p = scale(5.15, 0.82), hi = p.l(8.7, 9.15, 5.1, 5.8, {...S}), v = steep(b, a, c, 11.9, {split: 3.05, eave: 3.3, apex: 6.75, wall: 'stone', roof: 'slate', boards: 'stone', low: [p.l(6.65, 8.45, 0.6, 2.75, {...S, cols: 1}), p.l(9.4, 11.1, 0.7, 1.95, {...S, cols: 2})], high: [hi], right: side([3, 7, 10]), strips: [[v0(a, c) / 2, 2.93, v0(a, c), 0.1, 0.06, 'greyBrick'], [v0(a, c) / 2, 0, v0(a, c), 0.3, 0.05, 'greyBrick']]}), m = v.L / 2; extrude(b, v.G, [[m - 0.45, 6.1], [m + 0.45, 6.1], [m + 0.45, 7.0], [m + 0.56, 7.06], [m + 0.56, 7.3], [m - 0.56, 7.3], [m - 0.56, 7.06], [m - 0.45, 7.0]], 'v', -0.32, 0.25, 'stone'); boards(b, v.F, 0, v.L, 3.15, t => 3.3 + 3.45 * (1 - Math.abs(t - m) / m), [hi], 'greyBrick', 0.5);
  }
  { // the terrace of four with bay windows
    const b = up(tools, base, 0.93), a = at(942.75, 2423.1), c = at(957.3, 2406.25), L = v0(a, c), p = scale(0.85, 0.985), D = [[1.25, 1.95, 'ochre'], [10.3, 11.0, 'brick'], [12.8, 13.55, 'ochre'], [21.9, 22.6, 'ochre']] as [number, number, Col][], v = body(b, a, c, 8.5, 3.85, 'sandstone', D.map(([q, r, k]) => p.l(q, r, 0.8, 3.0, {frame: 'stone', back: k, sill: false, edge: 0.1})), {left: side([2.5, 6]), right: side([2.5, 6]), back: each([1.6, 4.2, 7, 9.7, 12.5, 15.2, 18, 20.6], [0.8], {w: 1.4, h: 1.7, ...S, cols: 2})});
    for (const [q, r] of [[2.3, 4.9], [6.7, 9.35], [14.35, 17.1], [18.4, 21.2]]) { const u0 = p.t(q), u1 = p.t(r), bay: P2[] = [[u0, 0.02], [u0 + 0.45, -0.42], [u1 - 0.45, -0.42], [u1, 0.02]], e = v0(bay[0], bay[1]), n = u1 - u0 - 0.9; tier(b, v.G, bay, 0.2, 1.35, 'brick', {}, 'stone'); tier(b, v.G, bay, 1.36, 3.2, 'stone', {0: [{t: e / 2, y: 1.5, w: e - 0.14, h: 1.5, ...S, sill: false, edge: 0.05}], 1: [{t: n / 2, y: 1.5, w: n - 0.14, h: 1.5, ...S, sill: false, cols: 2, edge: 0.05}], 2: [{t: e / 2, y: 1.5, w: e - 0.14, h: 1.5, ...S, sill: false, edge: 0.05}]}); v.G.prism(b, [[u0 - 0.14, -0.01], [u0 + 0.38, -0.58], [u1 - 0.38, -0.58], [u1 + 0.14, -0.01]], 3.21, 3.36, 'stone', 'slate'); }
    for (const [q, r] of [[-0.05, L / 2 - 0.01], [L / 2 + 0.01, L + 0.05]]) slab(b, v.F.f, (q + r) / 2, 3.7, r - q, 0.2, 0.36, 'stone', -0.04); pitched(b, v.G, [0, L, 0, 8.5], 3.86, {kind: 'pitched', ridge: 8.35, c: 'copper', over: 0.2, hipL: 2.0, hipR: 2.0}, 'sandstone'); for (const [q, r] of [[2.1, 5.1], [7.85, 10.6], [13.45, 16.2], [18.95, 21.75]]) lidDormer(b, v.G, {t: p.t((q + r) / 2), y: 4.75, w: (r - q) * 0.985, h: 1.35, v: 0.75, back: 2.2, cols: 3}); for (const t of [p.t(5.7), p.t(11.9), p.t(17.7)]) chimney(b, v.G, t, 4.2, 7.9, 1.3);
  }
}

export function buildNieuwendammerdijkDorp3(tools: BuildingTools) {
  const base = -0.8, at = from(979.22, 2383.148);
  { // the white mansard gable
    const b = up(tools, base, 1.0), a = at(958.8, 2404), c = at(962.6, 2399.2), p = scale(0.4, 0.88), w = {...S, bars: [1.0]} as const, v = body(b, a, c, 11.4, 3.85, 'stone', [p.l(1.55, 2.6, 0.95, 3.75, {frame: 'greyBrick', back: 'greyBrick', bars: [1.9], sill: false}), p.l(3.25, 4.4, 1.75, 3.75, w), p.l(5.05, 6.15, 1.75, 3.75, w)], {left: side([3, 8]), right: side([3, 8])}), L = v.L, hi = p.l(2.75, 5.1, 5.1, 7.1, {frame: 'greyBrick', cols: 2, sill: 'stone', edge: 0.08}); slab(b, v.F.f, L / 2, 3.8, L + 0.04, 0.1, 0.08, 'stone');
    const top = mansard(b, v.G, v.F, {foot: [0, L], knee: [p.t(1.45), p.t(6.35)], apex: L / 2, y0: 3.9, yk: p.y(7.75), ya: 8.2, d: 11.4, wall: 'stone', roof: 'copper', lights: [hi]}); casing(b, v.F, [hi]); boards(b, v.F, 0.25, L - 0.25, 4.05, top, [hi], 'greyBrick', 0.3); steps(b, v.G, p.t(1.4), p.t(2.8), 0.95, 3);
  }
  { // the pair of cream steep gables
    const b = up(tools, base, 1.06), a = at(963.8, 2397.6), c = at(971, 2388.6), L = v0(a, c), k = L / 2, w = {...S, cols: 3} as const, P = (s: number) => k + (s - 6.6) * 0.93, U = (q: number, r: number, y0: number, y1: number, o: Partial<Light>): Light[] => [span2(P(q), P(r), y0, y1, o), span2(L - P(r), L - P(q), y0, y1, o)];
    const v = body(b, a, c, 8.8, 4.3, 'sandstone', [...U(8.2, 9.6, 1.55, 3.05, {...S, cols: 2}), ...U(10.8, 11.75, 0.85, 2.85, {frame: 'stone', back: 'red', sill: false})], {left: side([2.5, 6]), right: side([2.5, 6])}), ya = 9.3, yv = 6.75; for (const n of [0, 1]) {
      const X = (u: number) => n ? u : L - u, m = P(9.45), e = L, i = k, y0 = 4.31, yt = 6.1, se = (e - m) / (ya - y0), si = (m - i) / (ya - yv), hi = span2(P(8.3), P(10.35), 4.65, 5.85, w), l0 = i, l1 = e - se * (yt - y0) - 0.02, order = (q: P2[]): P2[] => (n ? q : q.map(([u, y]): P2 => [X(u), y]).reverse());
      tier(b, v.G, n ? [[l0 + 0.005, 0], [l1, 0], [l1, 8.8], [l0 + 0.005, 8.8]] : [[X(l1), 0], [X(l0) - 0.005, 0], [X(l0) - 0.005, 8.8], [X(l1), 8.8]], y0, yt, 'sandstone', {0: [{...hi, t: n ? hi.t - l0 : X(hi.t) - X(l1)}], 2: [{t: 2.2, y: 4.6, w: 1.3, h: 1.2, ...S, cols: 2}]}); extrude(b, v.G, order([[l1 + 0.005, y0], [e, y0], [l1 + 0.005, yt]]), 'v', 0, 8.8, 'sandstone'); extrude(b, v.G, order([[i + 0.005, yt + 0.01], [l1, yt + 0.01], [m, ya], [i + 0.005, yv]]), 'v', 0, 8.8, 'sandstone');
      const E: [P2, P2][] = [[[i, yv], [m, ya]], [[m, ya], [e + 0.35 * se, y0 - 0.35]]]; void si; for (const [q0, r0] of E) for (const [kc, z0, z1, d0, d1] of [['copper', 0.1, 8.95, 0.02, 0.15], ['stone', -0.4, 0.09, -0.12, 0.05], ['copper', -0.42, 0.09, 0.06, 0.17]] as [Col, number, number, number, number][]) { const h = Math.hypot(r0[0] - q0[0], r0[1] - q0[1]), nx = -(r0[1] - q0[1]) / h, ny = (r0[0] - q0[0]) / h; extrude(b, v.G, order([[q0[0] + nx * d0, q0[1] + ny * d0], [r0[0] + nx * d0, r0[1] + ny * d0], [r0[0] + nx * d1, r0[1] + ny * d1], [q0[0] + nx * d1, q0[1] + ny * d1]]), 'v', z0, z1, kc); }
      paint(b, v.F, order(rect(P(9.15), P(9.32), 7.4, 8.0)), 'bronze', 0.045); }
  }
  { // the low house with the raised dormer
    const b = up(tools, base, 0.98), a = at(972.3, 2387), c = at(978.4, 2379.4), L = v0(a, c), p = scale(0.4, 0.9), w = {...S, bars: [1.0]} as const, W = [[1.65, 2.75], [3.3, 4.4], [7.3, 8.35], [9.05, 10.15]].map(([q, r]) => p.l(q, r, 1.2, 3.0, w)), v = body(b, a, c, 5.9, 3.6, 'brick', [...W, p.l(5.3, 6.25, 0.55, 3.0, {frame: 'stone', back: 'stone', sill: false})], {left: side([2.8]), right: side([2.8]), strips: [2.55].flatMap(y => [[0.02, p.t(1.5)], [p.t(4.55), p.t(5.15)], [p.t(6.4), p.t(7.15)], [p.t(10.3), L - 0.02]].map(([q, r]): [number, number, number, number, number, 'stone'] => [(q + r) / 2, y - 0.2, r - q, 0.12, 0.045, 'stone']))}); for (const l of W) archHead(b, v.F, l.t, l.w, l.y + l.h, 0.12, 'brick', 0.012);
    cornice(b, v.G, L, 3.55, 4.05, 0.36); tier(b, v.G, [[0, 0.02], [L, 0.02], [L, 5.9], [0, 5.9]], 3.61, 3.98, 'brick'); pitched(b, v.G, [0, L, 0, 5.9], 4.0, {kind: 'pitched', ridge: 5.9, c: 'slate', over: 0.03, hipL: 2.3, hipR: 2.3}, 'brick'); const g = {...S, sill: false} as const; crown(b, v.G, {t0: p.t(4.1), t1: p.t(8.15), m0: p.t(4.95), m1: p.t(6.75), y0: 4.06, y1: 5.3, ym: 5.75, peak: 6.4, c: 'stone', lights: [p.l(4.35, 4.8, 4.35, 5.3, g), p.l(6.95, 7.85, 4.35, 5.3, g)], mid: [p.l(5.2, 6.5, 4.3, 5.5, {...g, cols: 2})], v: -0.05});
  }
  { // the pair of brick mansard gables
    const b = up(tools, base, 0.93), a = at(980.5, 2377), c = at(987.9, 2368.2), L = v0(a, c), p = scale(0.3, 0.89), w = {...B, bars: [1.0]} as const, v = body(b, a, c, 12, 3.95, 'greyBrick', [...[[1.3, 2.4], [3.1, 4.2], [9.2, 10.3], [11.0, 12.1]].map(([q, r]) => p.l(q, r, 1.3, 3.05, w)), ...[[5.1, 6.05], [7.35, 8.3]].map(([q, r]) => p.l(q, r, 0.5, 3.05, {frame: 'green', back: 'green', bars: [1.85], sill: false}))], {left: side([3, 8]), right: side([3, 8])}), k = L / 2, up2 = [[2.45, 3.45], [4.65, 5.65], [7.8, 8.8], [9.95, 11.0]].map(([q, r]) => p.l(q, r, 4.4, 5.9, w)); for (const l of up2) slab(b, v.F.f, l.t, l.y + l.h + 0.02, l.w + 0.2, 0.08, 0.05, 'sandstone');
    for (const n of [0, 1]) mansard(b, v.G, v.F, {foot: n ? [k + 0.005, L] : [0, k - 0.005], knee: n ? [k + 0.005, L - p.t(1.1)] : [p.t(1.1), k - 0.005], apex: n ? L - p.t(3.95) : p.t(3.95), y0: 3.96, yk: p.y(7.0), ya: 8.7, d: 12, wall: 'greyBrick', roof: 'slate', board: 'stone', lights: up2.slice(n * 2, n * 2 + 2)}); for (const u of [p.t(3.95), L - p.t(3.95)]) extrude(b, v.G, [[u - 0.05, 8.7], [u + 0.05, 8.7], [u + 0.03, 9.5], [u - 0.03, 9.5]], 'v', -0.26, -0.14, 'green');
  }
}
export const span2 = (p: number, q: number, y0: number, y1: number, o: Partial<Light> = {}): Light => ({t: (p + q) / 2, w: q - p, y: y0, h: y1 - y0, ...o});

export function buildNieuwendammerdijkDorp4(tools: BuildingTools) {
  const base = -1.06, at = from(1002.558, 2355.01), g = {sill: false, edge: 0.06} as const;
  { // the white pair with black doors and a black dormer
    const b = up(tools, base, 0.88), a = at(989, 2366.7), c = at(995.3, 2358.8), L = v0(a, c), p = scale(0.65, 0.94), w = {...B, cols: 2} as const, v = body(b, a, c, 9.9, 3.2, 'stone', [...[[1.55, 2.6], [3.3, 4.3], [7.8, 8.75], [9.35, 10.4]].map(([q, r]) => p.l(q, r, 0.8, 2.7, w)), p.l(5.05, 5.98, 0.35, 2.7, {...B, back: 'greyBrick', sill: false}), p.l(6.05, 7.0, 0.35, 2.7, {...B, back: 'greyBrick', sill: false})], {left: side([3, 7]), right: side([3, 7])});
    cornice(b, v.G, L, 3.15, 3.65, 0.4, 'bronze'); tier(b, v.G, [[0, 0.02], [L, 0.02], [L, 9.9], [0, 9.9]], 3.21, 3.58, 'stone'); pitched(b, v.G, [0, L, 0, 9.9], 3.6, {kind: 'pitched', ridge: 6.2, c: 'slate', over: 0.03, hipL: 2.6, hipR: 2.6}, 'stone'); crown(b, v.G, {t0: p.t(3.7), t1: p.t(8.55), m0: p.t(5.15), m1: p.t(6.85), y0: 3.66, y1: 5.0, ym: 5.15, peak: 6.3, c: 'bronze', tip: 'sandstone', lights: [p.l(3.9, 5.0, 4.05, 5.0, {...g, frame: 'greyBrick', cols: 2}), p.l(7.1, 8.35, 4.05, 5.0, {...g, frame: 'greyBrick', cols: 2})], mid: [p.l(5.3, 6.7, 3.95, 5.2, {...g, frame: 'greyBrick', cols: 2})], v: 0.12});
  }
  { // the white house with the white crowned dormer
    const b = up(tools, base, 0.86), a = at(996.6, 2357.4), c = at(1002.8, 2349.6), L = v0(a, c), p = scale(0.3, 0.88), v = body(b, a, c, 7.6, 3.45, 'stone', [p.l(1.1, 2.0, 1.45, 2.8, B), p.l(2.8, 4.95, 1.1, 2.8, {...B, at: [0.62, 1.27], bars: [0.95]}), p.l(6.8, 7.75, 1.5, 2.75, B), p.l(8.45, 9.5, 1.5, 2.75, B), p.l(10.25, 11.1, 0.3, 2.7, {...B, frame: 'stone', back: 'bronze', sill: false})], {left: side([2.5, 5.5]), right: side([2.5, 5.5])});
    cornice(b, v.G, L, 3.3, 3.85, 0.4); tier(b, v.G, [[0, 0.02], [L, 0.02], [L, 7.6], [0, 7.6]], 3.46, 3.78, 'stone'); pitched(b, v.G, [0, L, 0, 7.6], 3.8, {kind: 'pitched', ridge: 6.3, c: 'slate', over: 0.03, hipL: 2.6, hipR: 2.6}, 'stone'); crown(b, v.G, {t0: p.t(3.7), t1: p.t(8.45), m0: p.t(5.05), m1: p.t(7.3), y0: 3.86, y1: 4.95, ym: 5.1, peak: 6.1, c: 'stone', lights: [p.l(3.9, 4.9, 4.2, 5.0, {...g, frame: 'stone', cols: 2}), p.l(7.5, 8.25, 4.2, 5.0, {...g, frame: 'stone'})], mid: [p.l(5.35, 7.0, 4.2, 5.1, {...g, frame: 'stone', cols: 3})], v: 0.1});
  }
  { // the white pair with the wide white dormer
    const b = up(tools, base, 0.87), a = at(1004, 2348.2), c = at(1010.3, 2340.2), L = v0(a, c), p = scale(0.5, 0.93), v = body(b, a, c, 7.6, 3.5, 'stone', [...[[1.7, 2.6], [3.35, 4.3]].map(([q, r]) => p.l(q, r, 1.2, 2.65, S)), ...[[7.9, 8.9], [9.5, 10.45]].map(([q, r]) => p.l(q, r, 1.0, 2.65, {...B, bars: [1.0]})), ...[[5.25, 5.95], [6.25, 7.0]].map(([q, r]) => p.l(q, r, 0.35, 2.6, {...B, back: 'bronze', bars: [1.8], sill: false}))], {left: side([2.5, 5.5]), right: side([2.5, 5.5])}); slab(b, v.F.f, L / 2, 3.45, L + 0.2, 0.15, 0.3, 'bronze', -0.04);
    pitched(b, v.G, [0, L, 0, 7.6], 3.51, {kind: 'pitched', ridge: 6.4, c: 'slate', over: 0.04, hipL: 2.6, hipR: 2.6}, 'stone'); const t0 = p.t(3.15), t1 = p.t(9.05), f = tier(b, v.G, [[t0, 0.15], [t1, 0.15], [t1, 3.4], [t0, 3.4]], 3.62, 5.25, 'stone', {0: [[3.55, 4.55], [4.95, 5.85], [6.25, 7.2], [7.65, 8.6]].map(([q, r]) => { const l = p.l(q, r, 3.95, 5.2, {...g, frame: 'stone', cols: 2}); return {...l, t: l.t - t0}; })})[0]; slab(b, f.f, (t1 - t0) / 2, 5.18, t1 - t0 + 0.2, 0.16, 0.2, 'stone', -0.05);
  }
}
