/**
 * The east end of the Nieuwendammerdijk, up to where it becomes the Schellingwouderdijk, in six models:
 *  - nieuwendammerdijk-dijkeind-1: two low pairs of 1931 under a gabled dormer (160496 with 162734, 156216 with 160271) and a pair of two
 *    storeys under a wide eave (090537 with 087674).
 *  - nieuwendammerdijk-dijkeind-2: a brick mansard gable (101964), two dark gables with shoulders and a chimney on top (061461, 129177), a
 *    pair of black gables under deep white boards (153752, 161944) and a pair of 1956 (104232, 100347).
 *  - nieuwendammerdijk-dijkeind-3: the second pair of 1956 (068868, 095239) and two low pairs in two colours (156715 with 164001, 152285 with
 *    155432).
 *  - nieuwendammerdijk-erkers-1, -2, -3: the terrace of 1933 and 1934, sixteen houses of one design with a bay, one `erker()` call a group.
 *
 * Fronts: metre grid over panoramas of 24 September 2025 (CC BY 4.0), one photo a front, scaled to the BAG's width. Ridges: 3DBAG.
 */
import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type P2} from './modern-front-kit';
import {archHead, box as rect, each, extrude, gableMiddle, paint, pitched, tier, wallGable, type Light} from './plain-front-kit';
import {body, chimney, from, v0} from './nieuwendammerdijk-builder';
import {cornice, S, scale, steps} from './nieuwendammerdijk-oost-builder';
import {mansard, side, span2, up} from './nieuwendammerdijk-dorp-builder';

type Body = ReturnType<typeof body>;
/** A closed roof of two slopes over a gable that faces the street, `m` its middle. */
function slopes(b: BuildingTools, g: Body['G'], L: number, eave: number, m: number, ridge: number, v: [number, number], c: Col) {
  for (const s of [-1, 1]) { const e = s < 0 ? -0.18 : L + 0.18, w = s < 0 ? m : L - m, k = (ridge - eave) / w, y = eave - 0.18 * k; extrude(b, g, [[e, y + 0.02], [m, ridge + 0.02], [m, ridge + 0.17], [e, y + 0.17]], 'v', v[0], v[1], c); }
}

/** A low pair of 1931: windows, two doors and windows again under a dark gutter, one tall dormer with a gable and a finial in the middle. */
function pair1931(b: BuildingTools, a: P2, c: P2, d: number, o: {wall: Col; s0: number; win: [number, number][]; doors: [number, number][]; y: [number, number]; door: Col; dormer: [number, number]; head?: Col; sash?: Col}) {
  const L = v0(a, c), p = scale(o.s0, 0.98), W = o.win.map(([q, r]) => p.l(q, r, o.y[0], o.y[1], {...S, frame: o.sash ?? 'stone', bars: [1.55]})), D = o.doors.map(([q, r]) => p.l(q, r, 0.75, 3.45, {frame: 'stone', back: o.door, bars: [2.1], sill: false})), v = body(b, a, c, d, 4.2, o.wall, [...W, ...D], {left: side([2.5, 5.5]), right: side([2.5, 5.5])});
  if (o.head) for (const l of [...W, ...D]) archHead(b, v.F, l.t, l.w, l.y + l.h, 0.12, o.head, 0.012);
  slab(b, v.F.f, L / 2, 4.12, L + 0.24, 0.2, 0.32, 'bronze', -0.04); pitched(b, v.G, [0, L, 0, d], 4.21, {kind: 'pitched', ridge: 6.7, c: 'slate', over: 0.04, hipL: 3, hipR: 3, run: 3}, o.wall); steps(b, v.G, p.t(o.doors[0][0] - 0.1), p.t(o.doors[1][1] + 0.1), 0.72, 2);
  const [q, r] = o.dormer.map(p.t), m = (q + r) / 2, w = r - q; tier(b, v.G, [[q, -0.12], [r, -0.12], [r, 3], [q, 3]], 4.36, 6.15, 'stone', {0: [{t: w / 2, y: 4.5, w: w - 0.22, h: 1.55, ...S, cols: 2, bars: [1.05], sill: false, edge: 0.07}]});
  extrude(b, v.G, [[q, 6.16], [r, 6.16], [m, 6.95]], 'v', -0.12, 2.8, 'stone'); for (const s of [-1, 1]) { extrude(b, v.G, [[m, 7.0], [m, 7.12], [m + s * (w / 2 + 0.32), 6.08], [m + s * (w / 2 + 0.32), 5.96]], 'v', -0.3, 2.8, 'slate'); extrude(b, v.G, [[m, 6.86], [m, 7.08], [m + s * (w / 2 + 0.32), 6.04], [m + s * (w / 2 + 0.32), 5.82]], 'v', -0.42, -0.31, 'stone'); }
  extrude(b, v.G, [[m - 0.05, 7.0], [m + 0.05, 7.0], [m + 0.02, 7.6], [m - 0.02, 7.6]], 'v', -0.42, -0.32, 'stone');
}

export function buildNieuwendammerdijkDijkeind1(tools: BuildingTools) {
  const base = -1.79, at = from(1029.399, 2330.199);
  pair1931(up(tools, base, 0.84), at(1011.8, 2338.6), at(1019.8, 2329.6), 7.9, {wall: 'stone', s0: 1, win: [[2.35, 3.4], [4.05, 5.1], [9.6, 10.6], [11.25, 12.3]], doors: [[6.1, 7.05], [7.5, 8.45]], y: [1.5, 3.5], door: 'greyBrick', dormer: [6.15, 8.5], sash: 'greyBrick'});
  pair1931(up(tools, base, 0.86), at(1021.3, 2327.9), at(1029.4, 2318.9), 8.4, {wall: 'sandstone', s0: 1, win: [[1.9, 3.0], [3.75, 4.85], [9.55, 10.7], [11.55, 12.7]], doors: [[6.15, 7.05], [7.4, 8.25]], y: [1.65, 3.5], door: 'bronze', dormer: [6.05, 8.2], head: 'sandstone'});
  { // two storeys under a wide eave
    const b = up(tools, base, 0.92), a = at(1030.1, 2318), c = at(1037.7, 2309.4), L = v0(a, c), p = scale(0.95, 0.965), hi = [[1.6, 2.75], [3.3, 4.5], [5.15, 6.45], [7.15, 8.45], [9.1, 10.35], [10.9, 12.15]].map(([q, r]) => p.l(q, r, 4.7, 6.1, {...S, cols: 2})), v = body(b, a, c, 8, 6.7, 'brick', [...hi, p.l(1.6, 3.55, 1.45, 3.3, {...S, cols: 3, bars: [1.35]}), p.l(9.5, 11.9, 1.45, 3.3, {...S, cols: 3, bars: [1.35]}), p.l(5.3, 6.3, 0.7, 3.25, {frame: 'stone', back: 'green', bars: [1.95], sill: false}), p.l(7.3, 8.3, 0.7, 3.25, {frame: 'stone', back: 'green', bars: [1.95], sill: false})], {left: each([2.5, 5.5], [1.2, 4.4], {w: 1, h: 1.4, ...S}), right: each([2.5, 5.5], [1.2, 4.4], {w: 1, h: 1.4, ...S})});
    v.G.prism(b, [[-0.55, -0.55], [L + 0.55, -0.55], [L + 0.55, 8.4], [-0.55, 8.4]], 6.71, 6.95, 'stone', 'copper'); tier(b, v.G, [[0, 0.02], [L, 0.02], [L, 8], [0, 8]], 6.71, 6.94, 'stone'); pitched(b, v.G, [-0.5, L + 0.5, -0.5, 8.35], 6.96, {kind: 'pitched', ridge: 9.5, c: 'copper', over: 0, hipL: 3.6, hipR: 3.6}, 'brick'); slab(b, v.F.f, p.t(6.8), 3.36, 3.6, 0.12, 0.5, 'stone'); steps(b, v.G, p.t(5.1), p.t(8.5), 0.7, 2);
    for (const [q, r] of [[3.35, 5.5], [8.45, 10.55]]) { const t0 = p.t(q), w = (r - q) * 0.965; tier(b, v.G, [[t0, 0.1], [t0 + w, 0.1], [t0 + w, 2.9], [t0, 2.9]], 7.2, 8.5, 'stone', {0: [{t: w / 2, y: 7.8, w: w - 0.2, h: 0.58, ...S, cols: 3, sill: false, edge: 0.06}]}); }
  }
}

/** A dark brick front that stands up above the roof in two shoulders and a gable, with the chimney on its point. */
function shouldered(b: BuildingTools, a: P2, c: P2, d: number, o: {eave: number; ys: number; ridge: number; low: Light[]; high: Light[]; top?: Light}) {
  const v = body(b, a, c, d, 3.6, 'greyBrick', o.low, {left: side([3, 6]), right: side([3, 6]), back: each([v0(a, c) / 2], [0.9], {w: 2, h: 1.9, ...S, cols: 2})}), {G, L} = v, m = L / 2, T = 0.36, k = 0.46;
  tier(b, G, [[0, 0], [L, 0], [L, T], [0, T]], 3.61, o.ys, 'greyBrick', {0: o.high}); extrude(b, G, [[0, 3.61], [L, 3.61], [L, o.eave], [m, o.ridge], [0, o.eave]], 'v', T + 0.01, d, 'greyBrick'); slopes(b, G, L, o.eave, m, o.ridge, [T + 0.02, d + 0.1], 'copper');
  const y1 = o.ridge + 0.25, s = (y1 - o.ys) / (m - 0.42 - k); if (o.top) gableMiddle(b, G, {m, k, y0: o.ys + 0.01, y1, wall: 'greyBrick', lights: [o.top]}); else extrude(b, G, [[m - k, o.ys + 0.01], [m + k, o.ys + 0.01], [m + k, y1], [m - k, y1]], 'v', 0, T, 'greyBrick');
  for (const z of [-1, 1]) { extrude(b, G, [[m + z * (k + 0.005), o.ys + 0.01], [m + z * (m - 0.42), o.ys + 0.01], [m + z * (k + 0.005), y1]], 'v', 0, T, 'greyBrick'); const e = m + z * (m - 0.42), n = Math.hypot(1, s); extrude(b, G, [[e, o.ys + 0.02], [m + z * (k + 0.01), y1 + 0.01], [m + z * (k + 0.01), y1 + 0.1 * n], [e + z * 0.1, o.ys + 0.02]], 'v', -0.05, T + 0.04, 'bronze'); extrude(b, G, [[m + z * (m - 0.44), o.ys + 0.01], [m + z * (m + 0.05), o.ys + 0.01], [m + z * (m + 0.05), o.ys + 0.12], [m + z * (m - 0.44), o.ys + 0.12]], 'v', -0.05, T + 0.05, 'bronze'); }
  extrude(b, G, [[m - k, y1 + 0.01], [m + k, y1 + 0.01], [m + k, y1 + 0.7], [m - k, y1 + 0.7]], 'v', 0, 0.7, 'greyBrick'); extrude(b, G, [[m - k - 0.06, y1 + 0.71], [m + k + 0.06, y1 + 0.71], [m + k + 0.06, y1 + 0.82], [m - k - 0.06, y1 + 0.82]], 'v', -0.06, 0.76, 'bronze'); return v;
}
/** A pair of 1956: wide windows below, French windows or small ones above, a white eave and a hipped tile roof. */
function pair1956(b: BuildingTools, a: P2, c: P2, d: number, o: {eave: number; ridge: number; dy: number; doors: [Col, Col]; rails: boolean}) {
  const L = v0(a, c), M = (q: number, r: number, y0: number, y1: number, l: Partial<Light>, l2: Partial<Light> = l) => [span2(q, r, y0 + o.dy, y1 + o.dy, l), span2(L - r, L - q, y0 + o.dy, y1 + o.dy, l2)], hi = o.rails ? M(0.95, 2.6, 4.45, 6.25, {...S, cols: 2, sill: false}) : M(1.1, 2.6, 4.75, 6.05, {...S, cols: 2});
  const v = body(b, a, c, d, o.eave, 'brick', [...hi, ...M(3.8, 4.8, 5.0, 6.15, S), ...M(0.7, 2.75, 2.1, 3.6, {...S, at: [1.35]}), ...M(3.95, 4.85, 1.2, 3.45, {frame: 'stone', back: o.doors[0], bars: [1.95], sill: false}, {frame: 'stone', back: o.doors[1], bars: [1.95], sill: false})], {left: each([2.5], [1.6, 4.6], {w: 1, h: 1.2, ...S}), right: each([2.5], [1.6, 4.6], {w: 1, h: 1.2, ...S})});
  if (o.rails) for (const l of hi) { for (const y of [l.y + 0.06, l.y + 0.95]) slab(b, v.F.f, l.t, y, l.w + 0.1, 0.05, 0.05, 'bronze', 0.05); for (let i = 0; i <= 10; i++) slab(b, v.F.f, l.t - l.w / 2 + i * l.w / 10, l.y + 0.06, 0.03, 0.9, 0.03, 'bronze', 0.05); }
  for (const l of M(3.95, 4.85, 1.2, 3.45, {})) { for (const s of [-1, 1]) slab(b, v.F.f, l.t + s * 0.66, l.y - 0.4, 0.24, 2.85, 0.08, 'stone'); slab(b, v.F.f, l.t, l.y + l.h + 0.1, 1.7, 0.14, 0.45, 'stone'); steps(b, v.G, l.t - 0.7, l.t + 0.7, l.y, 3); }
  v.G.prism(b, [[-0.5, -0.5], [L + 0.5, -0.5], [L + 0.5, d + 0.4], [-0.5, d + 0.4]], o.eave + 0.01, o.eave + 0.2, 'stone', 'copper'); tier(b, v.G, [[0, 0.02], [L, 0.02], [L, d], [0, d]], o.eave + 0.01, o.eave + 0.19, 'stone'); pitched(b, v.G, [-0.45, L + 0.45, -0.45, d + 0.35], o.eave + 0.21, {kind: 'pitched', ridge: o.ridge, c: 'copper', over: 0, hipL: 3.4, hipR: 3.4}, 'brick'); chimney(b, v.G, 2.6, d / 2, o.ridge - 0.7, 1.4, 0.7); return v;
}

export function buildNieuwendammerdijkDijkeind2(tools: BuildingTools) {
  const base = -1.54, at = from(1052.122, 2298.463);
  { // the brick mansard gable
    const b = up(tools, base, 0.89), a = at(1038.9, 2309.1), c = at(1043.1, 2304.5), L = v0(a, c), p = scale(1.0, 0.98), w = {...S, bars: [1.35]} as const, v = body(b, a, c, 7.5, 3.55, 'brick', [p.l(2.05, 3.15, 1.35, 3.2, w), p.l(3.85, 4.95, 1.35, 3.2, w), p.l(5.85, 6.7, 0.8, 3.25, {frame: 'stone', back: 'green', bars: [1.95], sill: false})], {left: side([2.5, 5.5]), right: side([2.5, 5.5]), strips: [[p.t(5.7) / 2, 0, p.t(5.7) - 0.02, 0.5, 0.05, 'greyBrick'], [(L + p.t(6.85)) / 2, 0, L - p.t(6.85) - 0.02, 0.5, 0.05, 'greyBrick']]}), hi = p.l(3.25, 5.6, 4.4, 5.6, {...S, cols: 3});
    mansard(b, v.G, v.F, {foot: [0, L], knee: [p.t(2.25), p.t(6.4)], apex: L / 2, y0: 3.6, yk: 6.0, ya: 7.0, d: 7.5, wall: 'brick', roof: 'copper', lights: [hi]}); slab(b, v.F.f, L / 2, 3.72, L - 0.3, 0.07, 0.045, 'sandstone'); slab(b, v.F.f, hi.t, 5.72, 2.6, 0.07, 0.045, 'sandstone');
    const m = p.t(6.3); extrude(b, v.G, Array.from({length: 9}, (_, i): P2 => [m - 0.85 + i * 0.2125, 3.36 + 0.42 * Math.sin(i * Math.PI / 8)]).concat(Array.from({length: 9}, (_, i): P2 => [m + 0.85 - i * 0.2125, 3.28 + 0.32 * Math.sin(i * Math.PI / 8)])), 'v', -0.75, -0.01, 'stone'); steps(b, v.G, p.t(5.7), p.t(6.85), 0.8, 2);
  }
  { // the shouldered gable with two windows
    const p = scale(7.75, 0.95), v = shouldered(up(tools, base, 0.86), at(1042.75, 2303.85), at(1046.6, 2299.4), 8, {eave: 5.6, ys: 6.8, ridge: 8.5, low: [p.l(8.5, 9.1, 0.9, 3.1, {frame: 'stone', back: 'ochre', sill: false}), p.l(10.9, 13.35, 0.95, 3.1, {...S, cols: 4, bars: [1.45]})], high: [p.l(9.25, 10.7, 4.95, 6.45, {...S, cols: 2}), p.l(11.15, 12.5, 4.95, 6.45, {...S, cols: 2})]}); void v;
  }
  { // the black pair under deep white boards
    const b = up(tools, base, 0.83), a = at(1047.2, 2298.55), c = at(1054.6, 2290.4), L = v0(a, c), g = 4.55, d = 8, u = (s: number) => s - 1.05, sash = {frame: 'stone', back: 'glass', bars: [1.5], edge: 0.08, sill: 'stone'} as const, dir: P2 = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], pt = (t: number): P2 => [a[0] + dir[0] * t, a[1] + dir[1] * t];
    for (const n of [0, 1]) { const X = (q: number, r: number, y0: number, y1: number, o: Partial<Light>) => n ? span2(g - u(r), g - u(q), y0, y1, o) : span2(u(q), u(r), y0, y1, o), low = [X(1.95, 2.9, 1.05, 2.95, sash), X(3.95, 4.95, 1.05, 2.95, sash)], v = body(b, pt(n ? L - g : 0), pt(n ? L : g), d, 3.3, 'bronze', low, {left: n ? [] : side([2.5, 5.5]), right: n ? side([2.5, 5.5]) : []}), m = g / 2;
      const top = [{t: m, y: 3.85, w: 0.84, h: 1.4, frame: 'green', sill: false, bars: [0.95], edge: 0.08}, ...[-1, 1].map(z => ({t: m + z * 0.8, y: 3.85, w: 0.46, h: 0.95, frame: 'green', sill: false, edge: 0.07}))] as Light[]; wallGable(b, v.G, {t0: 0, t1: g, y0: 3.31, eave: 3.35, apex: 6.95, back: d, wall: 'bronze', roof: 'slate', lights: top});
      const s = (6.95 - 3.35) / m; for (const z of [-1, 1]) { const E = m + z * (m + 0.35); extrude(b, v.G, [[E, 3.35 - 0.35 * s - 0.05], [m, 6.9], [m, 7.15], [E, 3.35 - 0.35 * s + 0.2]], 'v', -0.72, -0.6, 'stone'); extrude(b, v.G, [[E, 3.35 - 0.35 * s + 0.05], [m, 7.0], [m, 7.08], [E, 3.35 - 0.35 * s + 0.13]], 'v', -0.595, -0.205, 'stone'); extrude(b, v.G, [[m + z * 0.75, 5.75], [m, 5.75], [m, 5.9], [m + z * 0.72, 5.9]], 'v', -0.71, -0.61, 'stone'); }
      const [q1, q2, q3, q4] = [...low].sort((e, f) => e.t - f.t).flatMap(l => [l.t - l.w / 2 - 0.12, l.t + l.w / 2 + 0.12]); for (const [y, h] of [[2.72, 0.14], [2.1, 0.12], [0.62, 0.14]]) for (const [q, r] of y < 1 ? [[0.02, g - 0.02]] : [[0.02, q1], [q2, q3], [q4, g - 0.02]]) paint(b, v.F, rect(q, r, y, y + h), 'stone', 0.045);
      for (const l of low) { archHead(b, v.F, l.t, l.w, l.y + l.h, 0.12, 'bronze', 0.012); for (const z of [-0.42, 0, 0.42]) paint(b, v.F, [[l.t + z - 0.07, 3.0], [l.t + z + 0.07, 3.0], [l.t + z * 1.2 + 0.08, 3.24], [l.t + z * 1.2 - 0.08, 3.24]], 'stone', 0.045); } for (const z of [-1, 1]) paint(b, v.F, rect(Math.min(m + z * 1.05, m + z * 1.4), Math.max(m + z * 1.05, m + z * 1.4), 4.85, 4.95), 'stone', 0.045); }
    const w = L - 2 * g - 0.02, v = body(b, pt(g + 0.01), pt(L - g - 0.01), d - 0.2, 3.3, 'bronze', [span2(0.1, w / 2 - 0.08, 0.5, 2.95, {frame: 'stone', back: 'ochre', bars: [1.95], sill: false}), span2(w / 2 + 0.08, w - 0.1, 0.5, 2.95, {frame: 'stone', back: 'greyBrick', bars: [1.95], sill: false})], {back: []}); slab(b, v.F.f, w / 2, 3.12, w - 0.02, 0.16, 0.25, 'stone', -0.04);
    pitched(b, v.G, [0, w, 0, d - 0.2], 3.31, {kind: 'pitched', ridge: 5.6, c: 'slate', over: 0}, 'bronze'); tier(b, v.G, [[0.12, 0.3], [w - 0.12, 0.3], [w - 0.12, 3], [0.12, 3]], 3.7, 5.1, 'greyBrick', {0: [{t: w / 2 - 0.12, y: 4.05, w: w - 0.5, h: 0.95, frame: 'greyBrick', cols: 2, sill: false, edge: 0.06}]}); steps(b, v.G, 0.05, w - 0.05, 0.55, 2);
  }
  { // the shouldered gable with a band of four windows
    const p = scale(0.55, 0.93); shouldered(up(tools, base, 0.88), at(1055.3, 2289.7), at(1059.6, 2284.8), 8, {eave: 5.6, ys: 6.6, ridge: 8.6, low: [p.l(1.85, 2.9, 0.95, 3.2, {frame: 'stone', back: 'pink', sill: false}), p.l(3.85, 6.4, 1.45, 3.3, {...S, cols: 1})], high: [p.l(2.25, 6.15, 4.85, 6.3, {...S, cols: 4})], top: {t: 6.5 / 2, y: 7.05, w: 0.5, h: 0.62, ...S}});
  }
  { // the pair of 1956 with French windows
    const b = up(tools, base, 0.99), a = at(1062.2, 2285.7), c = at(1070.5, 2276.4), v = pair1956(b, a, c, 7.6, {eave: 6.35, ridge: 8.7, dy: 0, doors: ['red', 'greyBrick'], rails: true}); tier(b, v.G, [[7.4, 0], [10.2, 0], [10.2, 3], [7.4, 3]], 6.62, 8.2, 'stone', {0: [{t: 1.4, y: 7.1, w: 2.5, h: 0.95, ...S, cols: 3, sill: false, edge: 0.07}]}); slab(b, v.F.f, 8.8, 8.21, 3.0, 0.14, 3.1, 'stone', -2.95);
  }
}

export function buildNieuwendammerdijkDijkeind3(tools: BuildingTools) {
  const base = -1.59, at = from(1095.869, 2256.459);
  pair1956(up(tools, base, 0.95), at(1080.4, 2265.5), at(1088.7, 2256.2), 7.6, {eave: 5.9, ridge: 7.9, dy: -0.4, doors: ['green', 'greyBrick'], rails: false});
  { // pink brick and slate-grey under one roof
    const b = up(tools, base, 0.9), a = at(1090.1, 2252.4), c = at(1099.4, 2246.3), L = v0(a, c), p = scale(0.9, 0.98), w = {...S, back: 'glass'} as const, G2 = {...S, cols: 3, bars: [0.6, 1.2]} as const, x = p.t(6.6), dir: P2 = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], mid: P2 = [a[0] + dir[0] * x, a[1] + dir[1] * x], m2: P2 = [a[0] + dir[0] * (x + 0.01), a[1] + dir[1] * (x + 0.01)];
    const v = body(b, a, mid, 7.5, 3.8, 'pink', [p.l(1.7, 2.85, 1.05, 2.95, {...w, bars: [1.25]}), p.l(3.3, 4.45, 1.05, 2.95, {...w, bars: [1.25]}), p.l(5.3, 6.2, 0.5, 2.95, {frame: 'stone', back: 'stone', bars: [2.1], sill: false})], {left: side([2.5, 5.5])}); for (const s of [2.28, 3.88]) paint(b, v.F, rect(p.t(s) - 0.44, p.t(s) + 0.44, 1.12, 2.0), 'stone', -0.06);
    body(b, m2, c, 7.5, 3.8, 'greyBrick', [[7.1, 7.95, 0.5, 2.95, {frame: 'stone', back: 'red', bars: [2.05], sill: false}], [9.05, 9.95, 1.3, 2.95, G2], [10.55, 11.5, 1.15, 2.95, G2]].map(q => { const [s0, s1, y0, y1, o] = q as [number, number, number, number, Partial<Light>], l = p.l(s0, s1, y0, y1, o); return {...l, t: l.t - x - 0.01}; }), {right: side([2.5, 5.5])});
    cornice(b, v.G, L, 3.7, 4.0, 0.3); tier(b, v.G, [[0, 0.02], [L, 0.02], [L, 7.5], [0, 7.5]], 3.81, 3.93, 'stone'); pitched(b, v.G, [0, L, 0, 7.5], 3.95, {kind: 'pitched', ridge: 6.75, c: 'slate', over: 0.04, hipL: 2.9, hipR: 2.9}, 'stone');
    const t0 = p.t(5.55), t1 = p.t(7.65), f = tier(b, v.G, [[t0, 0], [t1, 0], [t1, 3], [t0, 3]], 4.02, 5.75, 'stone', {0: [{t: p.t(7.1) - t0, y: 4.2, w: 0.86, h: 1.45, frame: 'green', cols: 2, bars: [1.08], sill: false}]})[0]; slab(b, f.f, (t1 - t0) / 2, 5.6, t1 - t0 + 0.12, 0.22, 0.14, 'stone', -0.04); for (const [q, r] of [[0.25, 1.9], [L - 1.9, L - 0.25]]) tier(b, v.G, [[q, 2.6], [r, 2.6], [r, 5], [q, 5]], 4.2, 5.4, 'stone', {[q < 1 ? 3 : 1]: [{t: 1.2, y: 4.5, w: 1.5, h: 0.75, ...S, cols: 2}]});
  }
  { // brown brick with white bands, half white and half green
    const b = up(tools, base, 0.94), a = at(1101.5, 2245.4), c = at(1112.4, 2241.3), L = v0(a, c), p = scale(0.65, 0.975), low = [p.l(1.75, 2.75, 0.85, 2.75, {...S, frame: 'stone', cols: 1, bars: [1.25]}), p.l(3.6, 4.6, 0.85, 2.75, {...S, frame: 'stone', bars: [1.25]}), p.l(8.95, 9.95, 0.85, 2.75, {frame: 'green', bars: [1.45], sill: 'stone'}), p.l(10.8, 11.85, 0.85, 2.75, {frame: 'green', bars: [1.45], sill: 'stone'})], doors = [p.l(5.55, 6.4, 0.3, 2.75, {frame: 'stone', back: 'stone', bars: [1.95], sill: false}), p.l(7.2, 8.05, 0.3, 2.75, {frame: 'stone', back: 'green', bars: [1.95], sill: false})], v = body(b, a, c, 7.2, 3.45, 'brick', [...low, ...doors], {left: side([2.4, 5]), right: side([2.4, 5])});
    for (const l of [...low, ...doors]) { archHead(b, v.F, l.t, l.w, l.y + l.h, 0.13, 'brick', 0.012); for (const z of [-0.5, 0, 0.5]) paint(b, v.F, [[l.t + z * l.w - 0.07, 2.92], [l.t + z * l.w + 0.07, 2.92], [l.t + z * l.w * 1.15 + 0.09, 3.2], [l.t + z * l.w * 1.15 - 0.09, 3.2]], 'stone', 0.045); }
    const O = [...low, ...doors].sort((q, r) => q.t - r.t).flatMap(l => [l.t - l.w / 2 - 0.14, l.t + l.w / 2 + 0.14]), E = [0.02, ...O, L - 0.02]; for (const y of [0.5, 2.1]) for (let i = 0; i < E.length; i += 2) paint(b, v.F, rect(E[i], E[i + 1], y, y + 0.11), 'stone', 0.045);
    const x = p.t(8.3); for (const [q, r, k] of [[-0.2, x - 0.01, 'stone'], [x + 0.01, L + 0.2, 'green']] as [number, number, Col][]) slab(b, v.F.f, (q + r) / 2, 3.36, r - q, 0.26, 0.3, k, -0.04); pitched(b, v.G, [0, L, 0, 7.2], 3.46, {kind: 'pitched', ridge: 6.35, c: 'slate', over: 0.08, hipL: 3, hipR: 3}, 'brick');
    const t0 = p.t(5.25), t1 = p.t(8.35), tm = (t0 + t1) / 2; for (const [q, r, k, l] of [[t0, tm - 0.005, 'stone', p.l(5.5, 6.45, 3.9, 5.35, {frame: 'stone', cols: 2, sill: false})], [tm + 0.005, t1, 'green', p.l(7.2, 8.2, 3.9, 5.35, {frame: 'green', cols: 2, sill: false})]] as [number, number, Col, Light][]) { const f = tier(b, v.G, [[q, -0.1], [r, -0.1], [r, 2.6], [q, 2.6]], 3.66, 5.45, k, {0: [{...l, t: l.t - q}]})[0]; slab(b, f.f, (r - q) / 2, 5.46, r - q, 0.24, 0.2, k, -0.1); }
    paint(b, {...v.F}, rect(tm - 0.28, tm + 0.28, 3.75, 5.4), 'brick', 0.15);
  }
}

/** One group of the terrace of 1933: `w` metres a house, bay at the left, door at the right; brick bay with windows all round, white eave, tile roof. */
function erker(b: BuildingTools, a: P2, c: P2, w: number, d: number, doors: Col[], hip: [boolean, boolean]) {
  const L = v0(a, c), W = {...S, frame: 'stone'} as const, front: Light[] = doors.flatMap((k, i) => { const o = i * w; return [span2(o + 1.05, o + 2.95, 4.68, 5.82, {...W, cols: 4}), span2(o + 4.1, o + 5.12, 4.6, 5.82, {...W, cols: 2}), span2(o + 4.12, o + 5.12, 0.9, 3.35, {frame: 'stone', back: k, bars: [2.05], sill: false})]; });
  const v = body(b, a, c, d, 6.0, 'brick', front, {left: hip[0] ? each([2.4], [4.4], {w: 0.9, h: 1.3, ...S}) : [], right: hip[1] ? each([2.4], [4.4], {w: 0.9, h: 1.3, ...S}) : [], back: doors.flatMap((_, i) => [span2(i * w + 0.5, i * w + 2.9, 0.7, 2.8, {...W, cols: 3}), span2(i * w + 3.7, i * w + 4.7, 0.7, 2.8, {...W}), ...each([i * w + 1.5, i * w + 4.1], [4.0], {w: 1.3, h: 1.4, ...W, cols: 2})])});
  doors.forEach((_, i) => { const u0 = i * w + 0.65, u1 = i * w + 3.3, bay: P2[] = [[u0, 0.02], [u0 + 0.5, -0.45], [u1 - 0.5, -0.45], [u1, 0.02]], e = v0(bay[0], bay[1]), n = u1 - u0 - 1; tier(b, v.G, bay, -0.6, 1.45, 'brick', {}, 'stone');
    const s = {...W, bars: [1.42], sill: false, edge: 0.06} as const; tier(b, v.G, bay, 1.46, 3.42, 'stone', {0: [{t: e / 2, y: 1.52, w: e - 0.12, h: 1.82, ...s}], 1: [{t: n / 2, y: 1.52, w: n - 0.1, h: 1.82, ...s, cols: 3}], 2: [{t: e / 2, y: 1.52, w: e - 0.12, h: 1.82, ...s}]});
    tier(b, v.G, bay, 3.43, 4.5, 'brick'); v.G.prism(b, [[u0 - 0.06, -0.01], [u0 + 0.46, -0.52], [u1 - 0.46, -0.52], [u1 + 0.06, -0.01]], 4.51, 4.59, 'stone', 'slate'); steps(b, v.G, i * w + 4.0, i * w + 5.25, 0.9, 2); });
  const l = hip[0] ? -0.45 : 0, r = hip[1] ? L + 0.45 : L; v.G.prism(b, [[l, -0.5], [r, -0.5], [r, d + 0.3], [l, d + 0.3]], 6.01, 6.2, 'stone', 'copper'); pitched(b, v.G, [l, r, -0.45, d + 0.25], 6.21, {kind: 'pitched', ridge: 8.85, c: 'copper', over: 0, hipL: hip[0] ? 3 : 0.02, hipR: hip[1] ? 3 : 0.02}, 'brick');
  doors.forEach((_, i) => { const t = i * w + (i === 0 && !hip[0] ? 0.55 : 0); if (t > 2) chimney(b, v.G, t, d / 2, 8.2, 1.1, 0.6); }); return v;
}
/** Points along a street line, in metres from its start. */
const along = (a: P2, c: P2) => { const L = v0(a, c); return (t: number): P2 => [a[0] + (c[0] - a[0]) * t / L, a[1] + (c[1] - a[1]) * t / L]; };

export function buildNieuwendammerdijkErkers1(tools: BuildingTools) {
  const b = up(tools, -1.29, 1.01), at = from(1131.381, 2244.525), a = at(1114, 2242.95), c = at(1151.1, 2239.65), L = v0(a, c), P = along(a, c), w = (L - 3.3) / 6 - 0.002;
  const v = body(b, P(0.02), P(3.28), 5.2, 3.1, 'brick', [span2(1.0, 2.4, 1.3, 2.6, {...S, cols: 2})], {left: side([2.5])}); slab(b, v.F.f, 1.63, 3.02, 3.24, 0.14, 0.12, 'stone', -0.04);
  erker(b, P(3.3), P(3.3 + 3 * w), w, 8.5, ['red', 'stone', 'ochre'], [true, false]); erker(b, P(3.31 + 3 * w), P(3.31 + 6 * w), w, 8.5, ['ochre', 'green', 'green'], [false, false]);
}
export function buildNieuwendammerdijkErkers2(tools: BuildingTools) {
  const b = up(tools, -0.89, 1.09), at = from(1164.265, 2241.729), a = at(1151.12, 2239.65), c = at(1177.9, 2237.4), P = along(a, c), w = v0(a, c) / 5 - 0.003;
  erker(b, P(0), P(2 * w), w, 8.5, ['greyBrick', 'ochre'], [false, false]); erker(b, P(2 * w + 0.01), P(5 * w + 0.01), w, 8.5, ['stone', 'ochre', 'ochre'], [false, true]);
}
export function buildNieuwendammerdijkErkers3(tools: BuildingTools) {
  const b = up(tools, -1.32, 1.13), at = from(1194.654, 2236.59), a = at(1180.4, 2237.2), c = at(1206.9, 2228.85), P = along(a, c), w = v0(a, c) / 5 - 0.003;
  erker(b, P(0), P(2 * w), w, 8.5, ['stone', 'ochre'], [true, false]); erker(b, P(2 * w + 0.01), P(5 * w + 0.01), w, 8.5, ['blue', 'red', 'ochre'], [false, true]);
}
