/**
 * Dyke houses of the Nieuwendammerdijk in Amsterdam-Noord, three models from west to east along the north side:
 *  - nieuwendammerdijk-1939: a terrace of four with round-headed doors (138726, 109514, 121928, 107327), the house with the French balcony
 *    (094972), its brick neighbour (072726) and the green timber house with a clock gable (163574).
 *  - nieuwendammerdijk-topgevels: garages (220040), a villa with a carved dormer (158659), two dark houses of 2007 (163346, 163347), a white and
 *    a brick front with steep gables (097331, 113596) and a small brick house with red awnings (166432).
 *  - nieuwendammerdijk-houtrij: a brick house with a gabled dormer (162494), three timber houses (153027, 152687, 161604), a shed (188430) and
 *    a brick pair of 1936 (087457, 114278).
 *
 * The road lies on the dyke, about 1.6 m above NAP; the gardens behind lie up to 2 m lower. Heights in the tables count from the road. Each
 * house stands on a cellar that goes down to the garden, and the whole model is lifted by the road's height over the ground at its anchor.
 * Fronts: metre grid over panoramas of 24 September 2025 and 29 August 2024 (CC BY 4.0), taken 4 to 5 m from the walls, so widths were set to
 * the BAG's and heights scaled with them. Ridges: 3DBAG. The backs are not seen from the road and are plain.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type Col, type P2} from './modern-front-kit';
import {archHead, box as rect, disc, each, extrude, frontFrame, gableMiddle, lidDormer, paint, pitched, plain, span, sunk, tier, wallGable, type Light, type Plain} from './plain-front-kit';

export type G = ReturnType<typeof frontFrame>['G'];
export type Face = Parameters<typeof paint>[1];
export type Strip = NonNullable<Plain['slabs']>[number];
const W: Col = 'stone', FLOOR = -0.46;
/** Model metres from metres in the Dutch grid, less 124,000 and 486,600. */
export const from = (ox: number, oy: number) => (x: number, y: number): P2 => [x - ox, oy - y];

/** A house body on its cellar: `top` of the straight walls, `d` deep; the roof comes on after. */
export function body(b: BuildingTools, a: P2, c: P2, d: number, top: number, wall: Col, front: Light[], o: {strips?: Strip[]; back?: Light[]; left?: Light[]; right?: Light[]; roofing?: Col; foot?: Plain['foot']} = {}) {
  const v = plain(b, {a, c, depth: d, top, wall, roofing: o.roofing ?? 'slate', front, back: o.back ?? each([v0(a, c) * 0.27, v0(a, c) * 0.73], top > 4.6 ? [0.8, 3.5] : [0.8], {w: 1.3, h: 1.5, cols: 2, sill: W}), left: o.left ?? [], right: o.right ?? [], slabs: o.strips ?? [], ...(o.foot ? {foot: o.foot} : {})});
  tier(b, v.G, [[0, 0], [v.L, 0], [v.L, d], [0, d]], -9, -0.01, wall === 'green' || wall === 'greyBrick' || wall === 'stone' ? 'brick' : wall, {}, wall); return v;
}
export const v0 = (a: P2, c: P2) => Math.hypot(c[0] - a[0], c[1] - a[1]);
export const sash = (w: number, h: number, up = 0.72, cols = 1): Omit<Light, 't' | 'y'> => ({w, h, cols, bars: [h * up], edge: 0.09, sill: W});

/** Upright boards: thin dark joints over a timber wall from y0 up to the outline `top(t)`, kept clear of the openings. */
export function boards(b: BuildingTools, F: Face, t0: number, t1: number, y0: number, top: (t: number) => number, ls: Light[], c: Col, step = 0.42) {
  for (let t = t0 + step; t < t1 - 0.1; t += step) {
    const cut = ls.filter(l => Math.abs(l.t - t) < l.w / 2 + 0.16).sort((p, q) => p.y - q.y); let y = y0;
    for (const [p, q] of [...cut.map(l => [l.y - 0.14, l.y + l.h + 0.16]), [top(t) - 0.12, 99]]) { if (p - y > 0.2) paint(b, F, rect(t - 0.012, t + 0.012, y, p), c, 0.045); y = Math.max(y, q); }
  }
}
/** Flat white casing round an opening. */
export const casing = (b: BuildingTools, F: Face, ls: Light[], c: Col = W) => { for (const l of ls) { slab(b, F.f, l.t, l.y + l.h, l.w + 0.26, 0.13, 0.07, c); for (const s of [-1, 1]) slab(b, F.f, l.t + s * (l.w / 2 + 0.065), l.y, 0.13, l.h - 0.005, 0.05, c); } };

/** A timber clock gable: hollow sides from the shoulders (eave height) up to a neck, a carved top piece. */
export function clock(b: BuildingTools, g: G, F: Face, L: number, o: {y0: number; eave: number; neck: number; yn: number; top: number; wall: Col; light: Light; m?: number; round: boolean; /** a square cap that flares outwards instead of a round or pointed top */ flat?: boolean; back: number; ridge: number; roof?: Col}) {
  const m = o.m ?? L / 2, k = o.light.w / 2 + 0.16, yt = o.light.y + o.light.h + 0.14, h = o.yn - o.eave;
  // one side, from the shoulder to the neck: a hollow quarter
  const side = (dir: number): P2[] => { const w = (dir < 0 ? m : L - m) - o.neck, r: P2[] = [[m + dir * (o.neck + w), o.eave - 0.35]]; for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 12; r.push([m + dir * (o.neck + w * (1 - Math.sin(a))), o.eave + h * (1 - Math.cos(a))]); } return r; };
  gableMiddle(b, g, {m, k, y0: o.y0, y1: yt, wall: o.wall, lights: [o.light]});
  const S = [-1, 1].map(dir => side(dir)), at = (r: P2[], y: number) => { for (let i = 1; i < r.length; i++) if (r[i][1] >= y) { const [p, q] = [r[i - 1], r[i]], f = (y - p[1]) / Math.max(1e-6, q[1] - p[1]); return p[0] + (q[0] - p[0]) * f; } return r[r.length - 1][0]; };
  S.forEach((r, i) => {
    // slices between the window's strip and the curve, each four-cornered
    const ys = [o.y0, ...r.map(p => p[1]).filter(y => y > o.y0 + 0.02 && y < yt - 0.02), yt], e = m + (i ? k : -k);
    for (let j = 1; j < ys.length; j++) { const p: P2[] = [[e, ys[j - 1]], [at(r, ys[j - 1]), ys[j - 1]], [at(r, ys[j]), ys[j]], [e, ys[j]]]; extrude(b, g, i ? p : p.reverse(), 'v', 0, 0.3, o.wall); }
  });
  const up = [yt, ...S[0].map(p => p[1]).filter(y => y > yt + 0.02), ...(o.yn > yt ? [] : [yt + 0.3])];
  for (let j = 1; j < up.length; j++) extrude(b, g, [[at(S[0], up[j - 1]), up[j - 1]], [at(S[1], up[j - 1]), up[j - 1]], [at(S[1], up[j]), up[j]], [at(S[0], up[j]), up[j]]], 'v', 0, 0.3, o.wall);
  // white edge boards down both curves
  S.forEach((r, i) => { for (let j = 2; j < r.length; j++) { const [p, q] = [r[j - 1], r[j]], s = i ? 1 : -1; extrude(b, g, [[p[0] - s * 0.02, p[1]], [p[0] + s * 0.13, p[1] + 0.04], [q[0] + s * 0.13, q[1] + 0.04], [q[0] - s * 0.02, q[1]]], 'v', -0.1, 0.32, W); } });
  const n = o.neck, y = o.yn;
  slab(b, F.f, m, y, 2 * n + 0.5, 0.2, 0.22, W, -0.3);
  if (o.flat) extrude(b, g, [[m - n - 0.1, y + 0.21], [m + n + 0.1, y + 0.21], [m + n + 0.14, y + (o.top - y) * 0.6], [m + n + 0.34, o.top - 0.14], [m + n + 0.34, o.top], [m - n - 0.34, o.top], [m - n - 0.34, o.top - 0.14], [m - n - 0.14, y + (o.top - y) * 0.6]], 'v', -0.22, 0.3, W);
  else extrude(b, g, o.round ? [[m - n - 0.2, y + 0.21], [m + n + 0.2, y + 0.21], ...disc(m, y + 0.21, n + 0.1, 16, o.top - y - 0.21).slice(1, 8)] : [[m - n - 0.15, y + 0.21], [m + n + 0.15, y + 0.21], [m + n * 0.55, y + 0.34], [m, o.top], [m - n * 0.55, y + 0.34]], 'v', -0.16, 0.3, W);
  const e = o.eave - 0.35; tier(b, g, [[0, 0.31], [L, 0.31], [L, o.back], [0, o.back]], o.y0, e, o.wall); extrude(b, g, [[0.06, e + 0.01], [L - 0.06, e + 0.01], [m, Math.min(o.ridge, o.yn - 0.1)]], 'v', 0.32, o.back, o.roof ?? 'copper'); for (const s of [0, 1]) slab(b, g.fr(s ? [L, 0.32] : [0, o.back], s ? [L, o.back] : [0, 0.32]).f, (o.back - 0.32) / 2, e - 0.12, o.back - 0.34, 0.14, 0.12, W);
  return (t: number) => { const r = t < m ? S[0] : S[1]; if (Math.abs(t - m) <= n) return o.yn; for (let i = 1; i < r.length; i++) { const [p, q] = [r[i - 1], r[i]]; if ((p[0] - t) * (q[0] - t) <= 0) return p[1] + (q[1] - p[1]) * (t - p[0]) / (q[0] - p[0] || 1); } return o.eave; };
}

export const chimney = (b: BuildingTools, g: G, u: number, v: number, y: number, h: number, w = 0.8, c: Col = 'brick') => { tier(b, g, [[u - w / 2, v], [u + w / 2, v], [u + w / 2, v + 0.55], [u - w / 2, v + 0.55]], y, y + h, c); };

// ---- the terrace of 1939 and its neighbours ----
export function buildNieuwendammerdijk1939(tools: BuildingTools) {
  const b = sunk(tools, -1.45, FLOOR), at = from(682.379, 2704.834);
  { // four houses in one roof
    const a = at(650.3, 2717.7), c = at(668.9, 2706.9), L = v0(a, c), k = L / 22, T = (s: number) => s * k, win = {h: 1.2, cols: 2, edge: 0.1, sill: W};
    const doors: [number, Col][] = [[5.1, 'ochre'], [10.5, 'ochre'], [15.65, 'green'], [20.5, 'ochre']], big: [number, number][] = [[2.3, 2.9], [8.0, 2.1], [13.2, 2.8], [18.6, 2.6]];
    const v = body(b, a, c, 9.2, 6.0, 'brick', [...[2.2, 5.1, 7.85, 10.3, 13.3, 15.7, 18.2, 20.4].map((s, i): Light => ({t: T(s), y: 4.6, w: [1.6, 1.4][i % 2], ...win})), ...doors.map(([s, back]): Light => ({t: T(s), y: 0.3, w: 0.95, h: 2.2, back, frame: back, edge: 0.08})), ...big.map(([s, w]): Light => ({t: T(s), y: 1.1, w: w * k, h: 1.6, cols: 1, edge: 0.12, sill: W}))], {strips: big.map(([s, w]): Strip => [T(s), 2.74, w * k + 0.35, 0.2, 0.3, W]), back: each(Array.from({length: 8}, (_, i) => 1.4 + i * 2.65), [0.9, 3.9], {w: 1.3, h: 1.5, cols: 2, sill: W}), left: each([3, 6], [4.3], {w: 0.9, h: 1.3})});
    for (const [s] of doors) archHead(b, v.F, T(s), 0.95, 2.5, 0.45, 'brick', 0.012);
    pitched(b, v.G, [0, L, 0, 9.2], 6.0, {kind: 'pitched', ridge: 9.1, c: 'copper', over: 0.5}, 'brick'); for (const n of [0, 1]) slab(b, v.F.f, L * (0.25 + n / 2), 5.72, L / 2, 0.24, 0.62, W);
    for (const s of [2.8, 7.2, 17.9]) lidDormer(b, v.G, {t: T(s), y: 6.55, w: 2.1, h: 1.35, v: 0.5, back: 2.2, cols: 3}); for (const s of [5, 12.1, 15.3]) chimney(b, v.G, T(s), 3.9, 8.2, 1.5);
  }
  { // the house with the French balcony, under a wide eave
    const a = at(669.2, 2706.3), c = at(674.9, 2703.2), v = body(b, a, c, 12, 6.3, 'brick', [span(1.15, 1.6, 4.4, 1.6, {}), span(1.75, 3.45, 3.95, 2.1, {cols: 4, frame: 'bronze'}), span(3.6, 4.05, 4.4, 1.6, {}), span(4.95, 5.85, 4.5, 1.4, {}), span(1.3, 4.1, 1.05, 1.85, {cols: 3, sill: W, edge: 0.12}), span(4.75, 5.65, 0.4, 2.4, {back: 'bronze', cols: 2})], {strips: [[2.7, 2.95, 3.3, 0.2, 0.4, W]]});
    balcony(b, v.F, 1.65, 1.9, 0.3, 3.95, {rail: 'bronze', slab: 'bronze', slabT: 0.12, railH: 0.95}); pitched(b, v.G, [0, v.L, 0, 12], 6.3, {kind: 'pitched', ridge: 10.6, c: 'copper', over: 0.75}, 'brick'); slab(b, v.F.f, v.L / 2, 5.98, v.L + 0.05, 0.22, 0.85, W);
    lidDormer(b, v.G, {t: 2.95, y: 7.0, w: 3.2, h: 1.15, v: 0.75, back: 2.2, cols: 2}); chimney(b, v.G, 0.6, 5.4, 9.8, 1.4);
  }
  { // the brick neighbour
    const a = at(677.7, 2701), c = at(684.25, 2697.4), v = body(b, a, c, 8.5, 6.2, 'brick', [span(1.45, 3.1, 4.4, 1.35, {cols: 3, sill: W}), span(4.4, 6.5, 4.4, 1.35, {cols: 3, sill: W}), span(1.35, 2.85, 2.0, 1.2, {sill: W, edge: 0.14}), span(4.1, 6.8, 1.55, 1.95, {sill: W, edge: 0.14})], {right: [span(3.4, 4.4, 0.3, 2.3, {back: 'green'}), span(5.4, 6.8, 1.2, 1.4, {cols: 2})]});
    pitched(b, v.G, [0, v.L, 0, 8.5], 6.2, {kind: 'pitched', ridge: 9.6, c: 'copper', over: 0.5}, 'brick'); slab(b, v.F.f, v.L / 2, 5.9, v.L + 0.05, 0.22, 0.6, W); chimney(b, v.G, 1.9, 3.6, 8.8, 1.5, 1.4); chimney(b, v.G, 6.2, 3.6, 8.8, 1.5, 1.0);
  }
  { // the green timber house
    const a = at(684.75, 2696.45), c = at(690.2, 2693.4), L = v0(a, c), low = [span(2.55, 3.65, 1.45, 1.95, {cols: 3, bars: [0.65, 1.3], bar: 0.045, sill: W}), span(4.45, 5.6, 1.45, 1.95, {cols: 3, bars: [0.65, 1.3], bar: 0.045, sill: W})], door = span(0.75, 1.6, 0.5, 2.1, {back: 'stone', frame: 'green'}), g: Light = {t: 3.15, y: 4.35, w: 1.2, h: 1.5, cols: 3, bars: [0.5, 1.0], bar: 0.045, sill: W};
    const v = body(b, a, c, 11.5, 3.7, 'green', [door, span(0.75, 1.6, 2.72, 0.6, {}), ...low], {strips: [[L / 2, 3.55, L, 0.16, 0.16, W], [0.38, 0.35, 0.3, 3.15, 0.14, W], [1.95, 0.35, 0.3, 3.15, 0.14, W], [1.17, 0.0, 1.9, 0.34, 0.5, 'sandstone']], right: each([3, 7], [1.3], {w: 1.0, h: 1.6, cols: 2})});
    paint(b, v.F, disc(1.17, 2.05, 0.22, 12, 0.32), 'green', 0.0); paint(b, v.F, disc(1.17, 1.15, 0.22, 12, 0.32), 'green', 0.0);
    casing(b, v.F, low); const top = clock(b, v.G, v.F, L, {y0: 3.71, eave: 5.0, neck: 1.0, yn: 7.7, top: 8.75, wall: 'green', light: g, m: 3.0, round: false, back: 11.5, ridge: 7.7});
    boards(b, v.F, 0, L, 3.75, top, [g], 'bronze'); boards(b, v.F, 2.1, L, 0.1, () => 3.55, low, 'bronze');
  }
}

/** A brick or boarded front that runs up into a steep gable, with its roof behind. */
export function steep(b: BuildingTools, a: P2, c: P2, d: number, o: {split: number; eave: number; apex: number; wall: Col; roof: Col; low: Light[]; high: Light[]; boards?: Col; strips?: Strip[]; back?: Light[]; left?: Light[]; right?: Light[]}) {
  const v = body(b, a, c, d, o.split, o.wall, o.low, {strips: o.strips, back: o.back, left: o.left, right: o.right}); wallGable(b, v.G, {t0: 0, t1: v.L, y0: o.split + 0.01, eave: o.eave, apex: o.apex, back: d, wall: o.wall, roof: o.roof, lights: o.high, ...(o.boards ? {boards: o.boards} : {})}); return v;
}
export function buildNieuwendammerdijkTopgevels(tools: BuildingTools) {
  const b = sunk(tools, -2.0, FLOOR), at = from(714.883, 2678.346);
  { // two garages
    const v = body(b, at(696.3, 2689.3), at(700, 2684.7), 14, 3.1, 'brick', [span(0.2, 2.65, 0.05, 2.25, {back: 'stone', cols: 1, edge: 0.05, depth: 0.12}), span(3.05, 5.5, 0.05, 2.25, {back: 'stone', cols: 1, edge: 0.05, depth: 0.12})], {back: []}); slab(b, v.F.f, v.L / 2, 2.35, v.L, 0.8, 0.1, 'bronze'); for (const m of [1.42, 4.28]) for (let k = 0; k < 7; k++) paint(b, v.F, rect(m - 0.9 + k * 0.3 - 0.01, m - 0.9 + k * 0.3 + 0.01, 0.2, 2.2), 'greyBrick', -0.07);
  }
  { // the villa with the carved dormer
    const a = at(699.3, 2683.5), c = at(703, 2678.5), L = v0(a, c), P = [1.1, 2.4, 5.05], v = body(b, a, c, 11.8, 4.24, 'brick', [...each(P, [1.15], {...sash(0.8, 2.0, 0.76), frame: 'bronze'}), span(3.28, 4.08, 0.45, 2.7, {frame: 'bronze', back: 'green', bars: [2.0]})], {strips: [[L / 2, 0, L, 0.4, 0.06, W], [L / 2, 3.72, L + 0.1, 0.52, 0.12, W], [L / 2, 4.24, L + 0.3, 0.16, 0.4, W]], left: each([3, 7.5], [1.2], {w: 0.9, h: 1.7}), right: each([4, 8.5], [1.2], {w: 0.9, h: 1.7})});
    for (const t of [...P, 3.68]) { archHead(b, v.F, t, 0.8, 3.15, 0.18, 'brick', 0.012); for (const s of [-0.36, 0, 0.36]) paint(b, v.F, [[t + s - 0.08, 3.2], [t + s + 0.08, 3.2], [t + s * 1.25 + 0.11, 3.6], [t + s * 1.25 - 0.11, 3.6]], W, 0.045); }
    for (const y of [1.0, 2.62]) for (const [p, q] of [[0.05, 0.6], [1.62, 1.88], [2.92, 3.14], [4.24, 4.52], [5.58, L - 0.05]]) paint(b, v.F, rect(p, q, y, y + 0.16), W, 0.045);
    pitched(b, v.G, [0, L, 0, 11.8], 4.25, {kind: 'pitched', ridge: 6.9, c: 'slate', over: 0.1, hipL: 2.2, hipR: 2.2, run: 2.6}, 'brick');
    const f = tier(b, v.G, [[2.75, 0.05], [4.15, 0.05], [4.15, 3], [2.75, 3]], 4.42, 6.0, W, {0: [span(0.28, 1.12, 4.55, 1.3, {frame: 'bronze', cols: 2})]})[0]; for (const s of [-1, 1]) extrude(b, v.G, ([[0.71, 4.42], [1.15, 4.42], [1.02, 4.8], [0.8, 5.1], [0.71, 5.5]] as P2[]).map(([t, y]): P2 => [3.45 + s * t, y]), 'v', 0.06, 0.2, W);
    extrude(b, v.G, [[2.75, 6.01], [4.15, 6.01], [3.45, 6.55]], 'v', 0.05, 3, W); for (const s of [-1, 1]) extrude(b, v.G, [[3.45, 6.62], [3.45, 6.78], [3.45 + s * 1.15, 5.98], [3.45 + s * 1.15, 5.8]], 'v', -0.35, 3, W); slab(b, f.f, 0.7, 6.5, 0.12, 0.75, 0.3, W);
  }
  { // two houses of 2007: grey shingles, black boards
    const g = steep(b, at(703.75, 2678), at(706.85, 2674.05), 14, {split: 3.9, eave: 4.75, apex: 8.4, wall: 'greyBrick', roof: 'slate', low: [span(0.85, 1.85, 0.55, 2.55, {back: 'bronze'}), span(2.55, 3.5, 1.35, 1.8, {}), span(4.0, 4.85, 1.35, 1.8, {})], high: [span(2.03, 2.98, 4.75, 1.75, {bars: [0.35]})], left: each([4, 9], [1.2], {w: 1.1, h: 1.6})}); casing(b, g.F, [span(2.55, 3.5, 1.35, 1.8), span(4.0, 4.85, 1.35, 1.8), span(0.85, 1.85, 0.55, 2.55)]);
    for (let y = 0.7; y < 3.8; y += 0.32) for (const [p, q] of [[0.05, 0.68], [2.02, 2.38], [3.67, 3.83]]) paint(b, g.F, rect(p, q, y, y + 0.025), 'bronze', 0.045);
    const low = [span(1.05, 2.0, 1.35, 1.75, {}), span(3.0, 3.95, 1.35, 1.75, {})], high = span(2.0, 2.95, 4.5, 1.75, {bars: [0.35]}), k = steep(b, at(707.0, 2674.0), at(710.35, 2670.45), 14, {split: 3.8, eave: 4.6, apex: 8.2, wall: 'bronze', roof: 'slate', low, high: [high], right: each([4, 9], [1.2], {w: 1.1, h: 1.6})}); casing(b, k.F, low); boards(b, k.F, 0, k.L, 0.1, t => 4.6 + 3.6 * (1 - Math.abs(t - k.L / 2) / (k.L / 2)), [...low, high], 'greyBrick', 0.36);
  }
  { // the white front and the brick front
    const front = [...[0.98, 6.46].map((t): Light => ({t, y: 0.3, w: 0.8, h: 3.3, bars: [2.45], edge: 0.09})), ...Array.from({length: 4}, (_, i): Light => ({t: 2.09 + i * 1.09, y: 0.85, w: 1.0, h: 2.75, bars: [1.35], edge: 0.06, bar: 0.09}))], w = steep(b, at(712.3, 2668.3), at(717.35, 2662.85), 7.3, {split: 6.6, eave: 7.3, apex: 11.6, wall: 'stone', roof: 'slate', low: [...front, span(2.2, 5.6, 4.85, 1.45, {at: [1.0, 1.75, 2.65]})], high: [span(3.2, 4.3, 7.75, 1.2, {at: [0.42]})], back: each([1.6, 5.4], [0.8, 3.8], {w: 1.5, h: 1.6, cols: 2})}); slab(b, w.F.f, 3.8, 3.75, 6.6, 0.12, 0.08, 'frame'); slab(b, w.F.f, 3.72, 0.3, 4.3, 0.5, 0.05, 'frame');
    const T = (s: number) => s - 7.1, r = steep(b, at(717.45, 2662.75), at(721.95, 2657.45), 20, {split: 7.0, eave: 7.6, apex: 11.9, wall: 'sandstone', roof: 'slate', low: [...[8.9, 10.55, 12.2].map((s): Light => ({t: T(s), y: 4.75, w: 1.2, h: 2.05, bars: [1.45], edge: 0.1, sill: W})), span(2.2, 4.55, 0.55, 2.95, {depth: 0.9, cols: 3, bars: [2.25], edge: 0.14}), span(5.35, 6.3, 0.5, 2.3, {depth: 0.12, back: 'glass', edge: 0.2})], high: [span(2.4, 4.4, 7.75, 1.3, {cols: 2, edge: 0.12})], left: each([10.5, 15], [1.2, 4.6], {w: 1.2, h: 1.5, cols: 2}), right: each([12, 16], [1.2, 4.6], {w: 1.2, h: 1.5, cols: 2})});
    const m = r.L / 2, y1 = 9.35, half = m * (11.9 - y1) / 4.3 - 0.06; extrude(b, r.G, [[m - half, y1], [m + half, y1], [m, 11.78]], 'v', -0.07, 0, W); slab(b, r.F.f, 3.4, 3.55, 2.6, 0.2, 0.1, W); for (const [p, q] of [[0.05, 2.12], [4.62, 5.2], [6.45, r.L - 0.05]]) paint(b, r.F, rect(p, q, 0, 3.4), 'greyBrick', 0.04); slab(b, r.F.f, 3.4, 9.6, 0.12, 0.14, 0.9, 'bronze', -0.05);
  }
  { // the small brick house with red awnings
    const T = (s: number) => s - 14.6, v = steep(b, at(722.1, 2657.2), at(726.3, 2653), 9.3, {split: 3.8, eave: 4.05, apex: 7.4, wall: 'brick', roof: 'copper', low: [span(0.7, 1.95, 1.3, 1.85, {bars: [1.2], sill: W}), span(2.7, 3.6, 1.3, 1.85, {bars: [1.2], sill: W}), span(4.35, 5.25, 0.45, 2.65, {back: 'bronze', bars: [2.1]})], high: [span(2.55, 3.4, 4.2, 1.55, {cols: 2, bars: [1.05], sill: W})]});
    for (const [p, q] of [[0.65, 2.0], [2.65, 3.65]]) extrude(b, v.G, [[-0.02, 3.2], [-0.55, 2.35], [-0.55, 2.15], [-0.02, 3.0]], 'u', p, q, 'red'); for (const t of [0.35, 2.3, 4.0, T(20.1)]) slab(b, v.F.f, t, 3.3, 0.06, 0.55, 0.05, 'bronze');
  }
}

// ---- brick and timber houses further east ----
export function buildNieuwendammerdijkHoutrij(tools: BuildingTools) {
  const b = sunk(tools, -1.57, FLOOR), at = from(766.912, 2624.207);
  { // the brick house with a gabled dormer
    const a = at(727.25, 2651.4), c = at(731.7, 2645.55), L = v0(a, c), v = body(b, a, c, 8.6, 3.65, 'brick', [span(1.25, 2.15, 0.5, 2.35, {back: 'stone', bars: [1.6], cols: 1}), ...each([3.65, 5.55], [1.25], {...sash(0.95, 1.65, 0.62, 2)})], {strips: [[L / 2, 3.4, L, 0.3, 0.1, W], [L / 2, 3.7, L + 0.1, 0.16, 0.32, W]]}); for (const t of [1.7, 3.65, 5.55]) archHead(b, v.F, t, t < 2 ? 0.9 : 0.95, t < 2 ? 2.85 : 2.9, 0.2, 'brick', 0.012);
    pitched(b, v.G, [0, L, 0, 8.6], 3.66, {kind: 'pitched', ridge: 7.6, c: 'copper', over: 0.2}, 'brick'); for (const u of [0.0, L]) extrude(b, v.G, [[-0.2, 3.52], [-0.2, 3.94], [4.3, 8.02], [8.8, 3.94], [8.8, 3.52], [4.3, 7.6]], 'u', u - 0.13, u + 0.13, W);
    tier(b, v.G, [[2.35, 0], [4.85, 0], [4.85, 3.2], [2.35, 3.2]], 3.87, 6.1, 'brick', {0: each([0.75, 1.75], [4.35], {w: 0.68, h: 1.25, bars: [0.85], sill: W})}, 'copper'); extrude(b, v.G, [[2.2, 6.11], [5.0, 6.11], [5.0, 6.25], [4.6, 6.3], [4.2, 6.55], [3.6, 6.65], [3.0, 6.55], [2.6, 6.3], [2.2, 6.25]], 'v', -0.18, 3.2, W); chimney(b, v.G, 0.9, 3.9, 7.2, 1.2);
  }
  { // the grey timber house with the round-topped clock gable
    const a = at(732.35, 2644.65), c = at(736.85, 2640.55), L = v0(a, c), low = each([0.95, 2.95], [1.6], {w: 1.25, h: 2.05, cols: 3, bars: [0.7, 1.4], bar: 0.045, frame: 'bronze', edge: 0.06}), door = span(4.75, 5.55, 0.85, 2.75, {back: 'bronze', bars: [2.1]}), g: Light = {t: 2.95, y: 4.85, w: 1.5, h: 1.75, cols: 3, bars: [0.6, 1.2], bar: 0.045, frame: 'bronze', edge: 0.06};
    const v = body(b, a, c, 11.4, 4.05, 'greyBrick', [...low, door], {strips: [[L / 2, 3.86, L, 0.2, 0.18, W], [4.55, 0.85, 0.2, 2.95, 0.16, W], [5.75, 0.85, 0.2, 2.95, 0.16, W], [L / 2, 0, L, 0.35, 0.05, 'sandstone']]}); casing(b, v.F, low);
    const top = clock(b, v.G, v.F, L, {y0: 4.06, eave: 5.3, neck: 1.25, yn: 8.6, top: 9.4, wall: 'greyBrick', light: g, m: 2.95, round: true, back: 11.4, ridge: 8.5}); boards(b, v.F, 0, L, 4.1, top, [g], 'slate'); for (let i = 0; i < 3; i++) v.G.prism(b, [[4.6, -0.95 + i * 0.3], [5.7, -0.95 + i * 0.3], [5.7, -0.66 + i * 0.3], [4.6, -0.66 + i * 0.3]], 0, 0.27 * (i + 1), 'sandstone', 'sandstone');
  }
  { // the low white timber house
    const low = [span(1.65, 2.7, 1.35, 1.75, {bars: [1.15], frame: 'bronze'}), span(3.3, 4.35, 1.35, 1.75, {bars: [1.15], frame: 'bronze'})], hi = span(2.05, 3.0, 4.05, 1.2, {cols: 3, bars: [0.6], bar: 0.045, frame: 'bronze'}), v = steep(b, at(745.05, 2636.8), at(749.1, 2633.45), 10.6, {split: 3.4, eave: 3.8, apex: 6.0, wall: 'stone', roof: 'copper', boards: 'stone', low, high: [hi], right: each([2.2, 6], [1.3], {w: 0.9, h: 1.5, frame: 'bronze'}), strips: [[2.62, 3.32, 5.2, 0.14, 0.12, 'frame'], [2.62, 0, 5.2, 0.3, 0.05, 'sandstone']]});
    casing(b, v.F, low, 'frame'); extrude(b, v.G, [[2.12, 5.6], [3.14, 5.6], [3.14, 6.3], [3.3, 6.36], [3.3, 6.5], [1.96, 6.5], [1.96, 6.36], [2.12, 6.3]], 'v', -0.32, 0.2, 'stone'); boards(b, v.F, 0, v.L, 3.5, t => 3.8 + 2.2 * (1 - Math.abs(t - v.L / 2) / (v.L / 2)), [hi], 'sandstone'); boards(b, v.F, 0, v.L, 0.35, () => 3.3, low, 'sandstone');
    steep(b, at(752.4, 2636.4), at(754.85, 2634.45), 9.6, {split: 2.4, eave: 2.42, apex: 3.4, wall: 'blue', roof: 'slate', boards: 'stone', low: [span(0.5, 2.6, 0.1, 2.05, {cols: 2, frame: 'frame', back: 'blue'})], high: [span(1.3, 1.8, 2.5, 0.3, {})], back: []});
  }
  { // the white timber house with the chimney piece, and its low wing
    const low = [span(0.55, 1.45, 0.45, 2.6, {bars: [2.05], back: 'bronze', frame: 'bronze'}), span(2.7, 3.75, 1.45, 1.65, {bars: [1.1], frame: 'bronze'}), span(4.55, 5.6, 1.45, 1.65, {bars: [1.1], frame: 'bronze'})], hi = span(3.35, 4.25, 3.95, 1.6, {cols: 2, bars: [1.1], frame: 'bronze'}), v = steep(b, at(754.85, 2629.95), at(760.55, 2624.9), 12, {split: 3.2, eave: 3.45, apex: 7.2, wall: 'stone', roof: 'copper', boards: 'stone', low, high: [hi], left: each([4, 8], [1.3], {w: 0.9, h: 1.5, frame: 'bronze'}), strips: [[3.8, 3.1, 7.5, 0.14, 0.12, 'frame'], [3.8, 0, 7.5, 0.3, 0.05, 'sandstone']]});
    casing(b, v.F, low, 'frame'); extrude(b, v.G, [[3.32, 6.7], [4.3, 6.7], [4.3, 7.6], [4.42, 7.66], [4.42, 7.85], [3.2, 7.85], [3.2, 7.66], [3.32, 7.6]], 'v', -0.32, 0.25, 'stone'); boards(b, v.F, 0, v.L, 3.3, t => 3.45 + 3.75 * (1 - Math.abs(t - v.L / 2) / (v.L / 2)), [hi], 'sandstone'); boards(b, v.F, 0, v.L, 0.35, () => 3.08, low, 'sandstone');
    body(b, at(760.6, 2624.85), at(762.7, 2622.95), 6, 2.7, 'stone', [span(0.7, 2.0, 1.2, 1.2, {cols: 2, frame: 'bronze'})], {back: []});
  }
  { // the brick pair of 1936
    const a = at(762.75, 2622), c = at(772.4, 2614.85), L = v0(a, c), three = {cols: 3, edge: 0.12, sill: W}, h = (o: number): Light[] => [span(o + 0.95, o + 4.0, 4.95, 1.6, three), span(o + 4.85, o + 5.65, 5.15, 0.95, {edge: 0.12}), span(o + 0.95, o + 4.0, 1.1, 2.15, {...three, bars: [1.5]}), span(o + 4.8, o + 5.65, 0.5, 2.55, {back: 'ochre', bars: [2.1]})];
    const v = body(b, a, c, 8.7, 7.0, 'brick', [...h(0), ...h(6.0)], {strips: each([2.5, 8.5], [6.58], {w: 3.4, h: 0.2}).map((l): Strip => [l.t, l.y, l.w, l.h, 0.05, 'greyBrick']), back: each([1.6, 4.4, 7.6, 10.4], [0.9, 4.2], {w: 1.4, h: 1.5, cols: 2, sill: W})}); pitched(b, v.G, [0, L, 0, 8.7], 7.0, {kind: 'pitched', ridge: 8.8, c: 'copper', over: 0.45}, 'brick'); slab(b, v.F.f, L / 2, 6.72, L + 0.05, 0.22, 0.6, W);
    for (const o of [2.4, 8.4]) { lidDormer(b, v.G, {t: o, y: 7.2, w: 2.6, h: 1.05, v: 0.5, back: 2.4, cols: 3}); slab(b, v.F.f, o + 0.07, 3.3, 3.3, 0.16, 0.06, 'sandstone'); }
    for (const o of [0, 6]) for (let i = 0; i < 6; i++) slab(b, v.F.f, o + 1.1 + i * 0.55, 3.85, 0.05, 0.65, 0.05, 'sandstone');
  }
}
