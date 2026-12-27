import type {BuildingTools} from './cultural-builders';
import {opening, rect, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './van-beuningenstraat-48-footprints.json';

/**
 * Van Beuningenstraat 48: two housing blocks of 1978 round a garden. Tan-brown brick with a grey concrete band under every storey; dark red rain pipes with a window on either side, and
 * between them balconies with sloping brick ends set half into the wall, open to the sky at the top. The north block has green window frames, the south block blue ones over a
 * neighbourhood centre. Measured on panoramas laid flat (2019 to 2025), the national height scan and the air photo. The garden sides are seen from no street and are drawn as plain
 * rows of windows.
 *
 * Axes: `v` runs north-east along Van Beuningenstraat, `u` south-east. y = 0 is its pavement (NAP 0.6 m); the street on the south-east lies a metre higher.
 */
const C = {brick: 'brick', band: 'concrete', cap: 'stone', green: 'dark', navy: 'frame', glass: 'glass', pipe: 'red', roof: 'slate', door: 'bronze', leaf: 'green'} as const;
type Ink = typeof C[keyof typeof C];
const BAND = 0.43, OUT = 0.95, DEEP = 1.15, HALF = 2.7;

interface Side {
  /** Top of the roof band, and where the block is lower before `t` (a storey less). */
  top: number; step?: {t: number; top: number};
  /** Undersides of the bands over each storey but the last. */
  bands: number[]; frame: Ink; foot?: number;
  /** Windows on every storey over the ground floor, and what the ground floor has. */
  win: P2[]; ground: P2[]; shops?: P2[]; doors?: P2[];
  pipes: number[]; balconies: number[];
  /** Length of the corner balcony at the start and the end of the wall. */
  c0?: number; c1?: number;
}

export function buildVanBeuningen48(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, flat, plain, sheet} = hallKit(tools, source.anchorRD, [120294.607, 488609.543], 44.69, C.brick);
  const strip = (f: Front, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: Ink) => { f.patch(t0, t1, y0, y1, o1, c); f.quad([t0, y1, o1], [t1, y1, o1], [t1, y1, o0], [t0, y1, o0], c); f.quad([t0, y0, o0], [t1, y0, o0], [t1, y0, o1], [t0, y0, o1], c); };
  const glazed = (f: Front, h: Hole, frame: Ink, lights = 2) => { pane(f, h, {frame, glass: C.glass, depth: 0.12, lights, transoms: [], bar: 0.09, rail: false}); strip(f, h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.14, h.y0 - 0.005, 0, 0.07, C.cap); };
  /** Brick rail with a pale coping along a line on the ground, over a concrete slab. */
  const balcony = (plan: P2[], inner: P2[], y: number) => {
    sheet([...plan, ...inner], () => y, C.band, undefined, 0.36);
    for (let i = 0; i + 1 < plan.length; i++) { const f = wall(plan[i], plan[i + 1]); if (f.len < 0.05) continue; f.prism(rect(0.01, f.len - 0.01, y + 0.005, y + 1.02), -0.13, -0.01, C.brick); solidBox(f, -0.02, f.len + 0.02, y + 1.025, y + 1.12, -0.16, 0.03, C.cap); }
  };
  const on = (p: P2, q: P2) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), d: P2 = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return (t: number, o = 0): P2 => [p[0] + d[0] * t + d[1] * o, p[1] + d[1] * t - d[0] * o]; };
  const levels = (s: Side) => [...s.bands, s.top - 0.75];
  /** Glass doors and windows at the back of a balcony, one storey each. */
  const back = (f: Front, s: Side, y0: number, y1: number) => { const w = f.len, n = w > 2.2 ? 2 : 1, g = w > 4 ? 0.25 : 0.2, hs = s.bands.map(b => b + BAND).filter(y => y >= y0 - 0.1 && y + 2.3 < y1).flatMap(y => Array.from({length: n}, (_, i) => opening(w * i / n + g, w * (i + 1) / n - g, y + 0.05, y + 2.15))); cut(f, rect(0, w, y0, y1), hs); hs.forEach(h => pane(f, h, {frame: s.frame, glass: C.glass, depth: 0.12, lights: w > 4 ? 3 : 2, transoms: [], bar: 0.1, rail: false})); };

  /** One street side from p to q; gives the outline of its roof back, with the notches of the balconies. */
  const side = (p: P2, q: P2, s: Side): P2[] => {
    const f = wall(p, q), L = f.len, at = on(p, q), base = s.bands[0] + BAND, topAt = (t: number) => s.step && t < s.step.t ? s.step.top : s.top, foot = s.foot ?? 0, c0 = s.c0 ?? 0, c1 = s.c1 ?? 0;
    const rows = levels(s), wins = s.win.flatMap(([a, z]) => rows.slice(1).filter(b => b < topAt((a + z) / 2)).map(b => opening(a, z, b - 1.5, b - 0.12))), low = s.ground.map(([a, z]) => opening(a, z, s.bands[0] - 1.42, s.bands[0] - 0.12)), shops = (s.shops ?? []).map(([a, z]) => opening(a, z, foot + 0.6, s.bands[0] - 0.12)), doors = (s.doors ?? []).map(([a, z]) => opening(a, z, foot + 0.04, s.bands[0] - 0.2));
    // the wall, with gaps over the ground floor where the balconies are
    const edge: P2[] = [[0, 0], [L, 0], [L, base]], stops = [...s.balconies].sort((a, b) => b - a); if (c1) edge.push([L - c1, base]); edge.push([L - c1, topAt(L)]); for (const b of stops) edge.push([b + HALF, topAt(b + HALF)], [b + HALF, base], [b - HALF, base], [b - HALF, topAt(b - HALF)]); edge.push([c0, topAt(0)]); if (c0) edge.push([c0, base], [0, base]);
    cut(f, edge, [...wins, ...low, ...shops, ...doors], C.brick, 0.12); wins.forEach(h => glazed(f, h, s.frame, h.w < 1.2 ? 1 : 2)); low.forEach(h => glazed(f, h, s.frame, h.w < 1.2 ? 1 : 2)); shops.forEach(h => { glazed(f, h, s.frame, Math.max(2, Math.round(h.w / 0.95))); });
    doors.forEach(h => { f.face(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), [], -0.12, s.frame); const n = Math.round(h.w / 0.95), w = h.w / n; for (let i = 0; i < n; i++) { const a = h.t - h.w / 2 + i * w; solidBox(f, a + 0.05, a + w - 0.05, h.y0 + 0.01, h.y0 + 2.05, -0.115, -0.05, C.leaf); solidBox(f, a + 0.2, a + w - 0.2, h.y0 + 1.0, h.y0 + 1.85, -0.1, -0.02, C.glass); } });
    // bands and the roof edge between the gaps
    const cuts = [...s.balconies].sort((a, b) => a - b), spans: P2[] = []; let t = c0; for (const b of cuts) { spans.push([t, b - HALF]); t = b + HALF; } spans.push([t, L - c1]);
    strip(f, 0, L, s.bands[0], s.bands[0] + BAND - 0.005, 0, 0.05, C.band); for (const [a, z] of spans) { const top = topAt((a + z) / 2); for (const b of s.bands.slice(1)) if (b < top - 1) strip(f, a, z, b, b + BAND, 0, 0.05, C.band); solidBox(f, a - 0.02, z + 0.02, top - 0.75, top + 0.02, -0.25, 0.12, C.band); }
    for (const x of s.pipes) solidBox(f, x - 0.11, x + 0.11, 0.05, topAt(x) + 0.12, 0.004, 0.2, C.pipe);
    // balconies half in, half out of the wall
    const roof: P2[] = [at(c0)];
    for (const b of cuts) {
      const l = b - HALF, r = b + HALF, tl = topAt(l), tr = topAt(r), split = tl !== tr, inner = [at(l), at(l + 0.35, -DEEP), at(r - 0.35, -DEEP), at(r)];
      plain(inner[0], inner[1], base, tl); plain(inner[2], inner[3], base, tr); if (split) { const m = at(b, -DEEP); back(wall(inner[1], m), s, base, tl); back(wall(m, inner[2]), s, base, tr); plain(m, at(b), tl, tr); } else back(wall(inner[1], inner[2]), s, base, tl);
      for (const y of s.bands.map(v => v + BAND)) if (y < Math.max(tl, tr) - 1.5) { const half = split && y > tl - 1.5, plan = half ? [at(b), at(b, OUT), at(r - 0.6, OUT), at(r)] : [at(l), at(l + 0.6, OUT), at(r - 0.6, OUT), at(r)]; balcony(plan, half ? [inner[2], at(b, -DEEP)] : [inner[2], inner[1]], y); if (!half) solidBox(f, b - 0.09, b + 0.09, y + 0.01, y + 2.4, OUT - 0.4, OUT - 0.15, C.band); }
      roof.push(...inner);
    }
    roof.push(at(L - c1)); return roof;
  };
  /** The balcony round a corner between two sides: `a` metres of the first wall, `b` of the next. */
  const corner = (p: P2, q: P2, r: P2, s: Side, a: number, b: number): P2[] => {
    const one = on(p, q), two = on(q, r), L = Math.hypot(q[0] - p[0], q[1] - p[1]), A = one(L - a), B = two(b), I = one(L - a, -b), base = s.bands[0] + BAND, first = wall(A, I), second = wall(I, B);
    if (first.len > second.len) { back(first, s, base, s.top); second.patch(0, second.len, base, s.top, 0, C.brick); } else { back(second, s, base, s.top); first.patch(0, first.len, base, s.top, 0, C.brick); }
    const O = 0.8, sa = Math.min(0.55, a / 2), sb = Math.min(0.55, b / 2), out = one(L + O, O); for (const y of s.bands.map(v => v + BAND)) if (y < s.top - 1.5) balcony([A, one(L - a + sa, O), out, two(b - sb, O), B], [I], y);
    return [I];
  };
  /** Garden sides, seen from no street: rows of windows like those in front. */
  const garden = (p: P2, q: P2, s: Side, from = 0) => { const f = wall(p, q), n = Math.max(1, Math.floor((f.len - 0.6) / 3.8)), hs = f.len < 2.6 ? [] : levels(s).filter(b => b - 1.6 > from).flatMap(b => Array.from({length: n}, (_, i) => { const t = f.len * (i + 0.5) / n; return opening(t - 0.9, t + 0.9, b - 1.5, b - 0.12); })); cut(f, rect(0, f.len, 0, s.top), hs, C.brick, 0.12); hs.forEach(h => glazed(f, h, s.frame)); solidBox(f, -0.02, f.len + 0.02, s.top - 0.75, s.top + 0.02, -0.25, 0.12, C.band); return [p, q]; };
  const lid = (r: P2[], top: number) => flat(r, top, 0.1, C.band, C.roof, r.map((_, i) => i), 0);

  // ==== North block, four storeys, on Van Beuningenstraat and round the corner
  const module = (pipes: number[]) => pipes.flatMap((x): P2[] => [[x - 6.05, x - 4.3], [x - 1.9, x - 0.15], [x + 0.15, x + 1.9], [x + 4.3, x + 6.05]]);
  const N = {top: 11.55, bands: [2.45, 5.22, 7.98], frame: C.green} as const, n0: P2 = [0, 2.95], n1: P2 = [0, -51.6], n2: P2 = [14, -51.6], n3: P2 = [40.12, -9.95], n4: P2 = [40.12, 2.95];
  const west: Side = {...N, bands: [...N.bands], win: module([9.6, 27.55, 45.5]), ground: [...module([9.6, 27.55, 45.5]), [16.4, 18.3], [18.9, 20.8], [34.35, 36.2], [36.9, 38.75], [0.7, 2.5], [52.2, 54]], pipes: [9.6, 27.55, 45.5], balconies: [18.6, 36.55], c0: 2.7, c1: 2.75};
  const north: Side = {...N, bands: [...N.bands], win: [[3.1, 4.85], [7, 8.75], [14.65, 16.4], [18.55, 20.3], [26.3, 28.05], [31, 32.7], [33.05, 33.95]], ground: [[0.5, 2.3], [3.1, 4.85], [7, 8.75], [9.6, 11.5], [12.1, 14], [14.65, 16.4], [18.55, 20.3], [21.4, 23.3]], doors: [[23.9, 25.8], [31, 32.75]], pipes: [5.95, 17.5, 32.88], balconies: [11.75, 23.4], c0: 2.5, c1: 1.15};
  const plainN: Side = {...N, bands: [...N.bands], win: [], ground: [], pipes: [], balconies: []}, end: Side = {...plainN, c1: 1.25};
  const ringN = [...side(n0, n1, west), ...corner(n0, n1, n2, plainN, 2.75, 1.15)], south = side(n1, n2, {...plainN, c0: 1.15, win: [[3.2, 4.95], [8.2, 9.95]], ground: [[3.2, 4.95], [8.2, 9.95]]}); ringN.push(...south);
  for (const [p, q] of [[n2, [16.64, -50.4]], [[16.64, -50.4], [16.64, -9.95]], [[16.64, -9.95], [32.26, -9.95]], [[32.26, -9.95], [32.26, -16.7]], [[32.26, -16.7], [35.78, -16.7]], [[35.78, -16.7], [35.78, -9.95]], [[35.78, -9.95], n3]] as [P2, P2][]) ringN.push(garden(p, q, plainN)[1]);
  ringN.pop(); ringN.push(...side(n3, n4, end), ...corner(n3, n4, n0, plainN, 1.25, 2.5), ...side(n4, n0, north), ...corner(n4, n0, n1, plainN, 1.15, 2.7)); lid(ringN, N.top - 0.03);

  // ==== South block: five storeys, one less at its west end, a neighbourhood centre on the ground floor
  const S = {top: 15.75, bands: [3.9, 6.67, 9.44, 12.2], frame: C.navy, foot: 0.9} as const, LOW = 12.95, W = 23.4, s0: P2 = [0, -82.9], s1: P2 = [0, -95.8], s2: P2 = [40.1, -95.8], s3: P2 = [40.1, -41.2], s4: P2 = [18.81, -41.2];
  const plainS: Side = {...S, bands: [...S.bands], win: [], ground: [], pipes: [], balconies: []}, lowS: Side = {...plainS, top: LOW, bands: S.bands.slice(0, 3)};
  const quay: Side = {...plainS, step: {t: W, top: LOW}, win: [[3.1, 4.9], [7.4, 9.2], [14.9, 16.6], [18.8, 20.55], [26.3, 28.05], [30.15, 32], [32.45, 33.35]], ground: [[32.45, 33.35]], shops: [[3.2, 5.9], [6.6, 9.1], [9.6, 11.4], [12, 13.9], [14.4, 17.5], [18.3, 20.4], [26.3, 29.4], [29.8, 32]], doors: [[0.9, 2.7], [21.5, 23.2], [23.8, 25.5]], pipes: [6.2, 18, 32.2], balconies: [12.05, W], c0: 3, c1: 1.15};
  const east: Side = {...plainS, win: module([9.3, 27.2, 45.3]), ground: [...module([27.2, 45.3]).filter(([a]) => a > 24), [34, 35.8], [36.6, 38.4], [51.9, 53.7]], shops: [[0.5, 2.7], [3.2, 5.9], [6.6, 9.1], [9.6, 11.4], [12.4, 15.3], [15.8, 18]], doors: [[18.5, 20.4]], pipes: [9.3, 27.2, 45.3], balconies: [18.25, 36.35], c0: 3.1, c1: 3.1};
  const westEnd = side(s0, s1, {...lowS, win: [[0.4, 1.3]], ground: [[0.4, 1.3]], c1: 1.15}), quayRing = side(s1, s2, quay), cut1 = quayRing.findIndex(p => p[0] > W - 0.4 && p[1] > -95), lowRing = [...westEnd, ...corner(s0, s1, s2, lowS, 1.15, 3), ...quayRing.slice(0, cut1), [W, -94.65] as P2, [W, -82.9] as P2];
  lid(lowRing, LOW - 0.03); garden([W, -82.9], s0, lowS, 6.9);
  const ringS: P2[] = [[W, -94.65], ...quayRing.slice(cut1), ...corner(s1, s2, s3, plainS, 1.15, 3.1), ...side(s2, s3, east), ...corner(s2, s3, s4, plainS, 3.1, 1.15), ...side(s3, s4, {...plainS, c0: 1.15, win: [[3, 4.75], [7, 8.75], [11, 12.75], [15, 16.75], [18.6, 20.35]], ground: [[3, 4.75], [7, 8.75], [11, 12.75], [15, 16.75], [18.6, 20.35]]})];
  for (const [p, q] of [[s4, [18.81, -51.9]], [[18.81, -51.9], [W, -51.9]], [[W, -51.9], [W, -76.6]], [[W, -76.6], [W, -82.9]]] as [P2, P2][]) ringS.push(garden(p, q, plainS, p[1] < -76 ? 7.2 : 0)[1]);
  plain([W, -82.9], [W, -94.65], LOW - 0.2, S.top); lid(ringS, S.top - 0.03);
  // lower links on the garden, and the lift houses on the roofs
  for (const [r, y] of [[[[7.8, -82.95], [W - 0.02, -82.95], [W - 0.02, -76.6], [7.8, -76.6]], 7.1], [[[16.62, -50.4], [18.83, -50.4], [18.83, -42.2], [16.62, -42.2]], 8.6]] as [P2[], number][]) { r.forEach((p, i) => { if (y < 8 || i % 2 === 0) plain(p, r[(i + 1) % 4], 0, y - 0.1); }); flat(r, y, 0.3, C.band, C.roof, y < 8 ? [0] : [1, 3], 0.04); }
  for (const [u0, u1, v0, v1, a, b] of [[24.6, 29.4, -84, -80.4, S.top - 0.2, 18.6], [10.4, 13.8, -12.4, -9, N.top - 0.2, 14.4]]) { const r: P2[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; r.forEach((p, i) => plain(p, r[(i + 1) % 4], a, b - 0.05)); flat(r, b, 0.2, C.band, C.roof, [], 0.05); }
  // the stair tower beside the entrance on the west
  const t0: P2[] = [[4.33, -82.95], [7.82, -82.95], [7.82, -76.6], [4.33, -76.6]], stairs = wall(t0[3], t0[0]), entry = opening(4.85, 6.15, 0.04, 2.3), lights = [3.3, 6.1, 8.9].map(y => opening(4.9, 6.1, y, y + 1.6)); for (let i = 0; i < 3; i++) plain(t0[i], t0[i + 1], 0, 12.3);
  cut(stairs, rect(0, stairs.len, 0, 12.3), [entry, ...lights], C.brick, 0.12); lights.forEach(h => glazed(stairs, h, C.navy)); pane(stairs, entry, {frame: C.navy, glass: C.glass, depth: 0.12, lights: 2, transoms: [2.0], bar: 0.1, rail: false}); flat(t0, 12.4, 0.2, C.band, C.roof, [], 0.05);
  const sign = wall(s1, s2); solidBox(sign, 20.7, 21.3, 3.0, 3.7, 0.06, 0.3, C.cap);
}
