/**
 * The western stretch of the Nieuwendammerdijk in Amsterdam-Noord, three models:
 *  - nieuwendammerdijk-west: the black timber house with a clock gable (155394), the brick villa with an oriel of 1910 (159747), the yellow
 *    timber front with a pediment (160220), a white boarded house (160527), a low brick house with an arched porch (157627), the white clock
 *    gable (160023) and the boarded house with the wide window (158616).
 *  - nieuwendammerdijk-midden: the corner shop under a round canopy (129358), two brick houses of 1982 (158979, 163511) and the long low pair
 *    under one tiled roof (154258, 165874).
 *  - nieuwendammerdijk-zuid: the plastered terrace of four at the water (152822, 160505, 154157, 153207), its garage (205080) and the villa with
 *    the arched porch (167353). These stand 1.5 to 2 m under the dyke road.
 *
 * Heights count from the dyke road for the first model and from each front's own ground for the last; `sunk` puts them on the game's ground.
 * Fronts: metre grid over panoramas of 24 September 2025, 29 August 2024, 15 June 2021 and, for the south side behind its trees, 12 December
 * 2019 and 19 December 2018 (CC BY 4.0). Where a front came out wider than the BAG's, both directions were scaled back. Eaves, ridges: 3DBAG.
 */
import type {BuildingTools} from './cultural-builders';
import {balcony, slab, type P2} from './modern-front-kit';
import {archHead, box as rect, disc, each, extrude, frontFrame, lidDormer, paint, pitched, span, sunk, tier, wallGable, type Light} from './plain-front-kit';
import {boards, body, casing, chimney, clock, from, steep, v0} from './nieuwendammerdijk-builder';

const FLOOR = -0.46, K = {frame: 'bronze', edge: 0.08, sill: 'stone'} as const;
type G = ReturnType<typeof frontFrame>['G'];
/** Steps up to a door. */
const steps = (b: BuildingTools, g: G, t0: number, t1: number, h: number, n: number) => { for (let i = 0; i < n; i++) g.prism(b, [[t0, -0.31 * (n - i)], [t1, -0.31 * (n - i)], [t1, -0.31 * (n - i) + 0.3], [t0, -0.31 * (n - i) + 0.3]], 0, h * (i + 1) / n, 'greyBrick', 'greyBrick'); };
/** Boards lying flat: thin dark joints between y0 and y1, kept clear of the openings. */
export function laps(b: BuildingTools, F: Parameters<typeof paint>[1], t0: (y: number) => number, t1: (y: number) => number, y0: number, y1: number, ls: Light[], c: 'greyBrick' | 'sandstone' | 'stone' | 'ochre', step = 0.4) {
  for (let y = y0 + step; y < y1 - 0.1; y += step) {
    const cut = ls.filter(l => y > l.y - 0.16 && y < l.y + l.h + 0.18).sort((p, q) => p.t - q.t); let t = t0(y) + 0.06;
    for (const [p, q] of [...cut.map(l => [l.t - l.w / 2 - 0.16, l.t + l.w / 2 + 0.16]), [t1(y) - 0.06, 99]]) { if (p - t > 0.2) paint(b, F, rect(t, p, y - 0.012, y + 0.012), c, 0.045); t = Math.max(t, q); }
  }
}

export function buildNieuwendammerdijkWest(tools: BuildingTools) {
  const b = sunk(tools, -1.22, FLOOR), at = from(535.230, 2755.492);
  { // the black timber house with the clock gable
    const a = at(501.5, 2751.75), c = at(507.9, 2750.6), L = v0(a, c), low = [span(0.45, 0.85, 1.9, 1.7, {}), span(1.55, 2.6, 1.9, 1.65, {cols: 3, bars: [0.55, 1.1], bar: 0.045}), span(3.2, 4.3, 1.9, 1.65, {cols: 3, bars: [0.55, 1.1], bar: 0.045})], door = span(5.25, 5.95, 1.25, 2.4, {back: 'bronze', bars: [1.95]}), g: Light = {t: 3.25, y: 4.9, w: 1.25, h: 1.65, cols: 3, bars: [0.5, 1.05], bar: 0.045};
    const v = body(b, a, c, 10.6, 4.05, 'green', [...low, door], {strips: [[L / 2, 3.75, L + 0.1, 0.24, 0.2, 'stone'], [5.05, 1.1, 0.22, 2.64, 0.16, 'stone'], [6.18, 1.1, 0.22, 2.64, 0.16, 'stone'], [L / 2, 0, L, 1.05, 0.05, 'brick']], right: each([1.6, 3.6], [1.9], {w: 0.9, h: 1.5, cols: 2}), left: each([3, 7], [1.9], {w: 0.9, h: 1.5, cols: 2})}); casing(b, v.F, low);
    const top = clock(b, v.G, v.F, L, {y0: 4.06, eave: 5.95, neck: 1.02, yn: 8.6, top: 9.95, wall: 'green', light: g, round: true, back: 10.6, ridge: 8.1, roof: 'slate'}); casing(b, v.F, [g]); boards(b, v.F, 0, L, 4.12, top, [g], 'greyBrick'); laps(b, v.F, () => 0, () => 5.0, 1.05, 3.7, low, 'greyBrick'); steps(b, v.G, 5.0, 6.25, 1.1, 5);
    tier(b, v.G, [[7.35, 4.6], [10.0, 4.6], [10.0, 10], [7.35, 10]], -9, 3.7, 'green', {0: [span(0.9, 1.7, 1.6, 1.2, {cols: 2})]}, 'slate');
  }
  { // the brick villa of 1910
    const a = at(515, 2750), c = at(519.5, 2749.3), {G: g, L} = frontFrame(a, c), sh = {frame: 'stone', edge: 0.1, sill: 'stone'} as const, ring: P2[] = [[0, 0], [L, 0], [L, 14], [-2.0, 14], [-2.0, 6.6], [-1.0, 3.7], [-1.0, 1.0]];
    tier(b, g, ring, -9, -0.01, 'brick'); const f = tier(b, g, ring, 0, 8.45, 'brick', {0: [span(1.75, 4.05, 1.7, 2.75, {...sh, cols: 2, bars: [1.8]}), ...each([1.95, 3.35], [0.15], {w: 0.75, h: 0.5, cols: 1, ...sh, sill: false})], 1: each([2.5, 6, 9.5], [1.7, 5.6], {w: 1.1, h: 2.1, ...sh, cols: 2}), 6: [span(0.25, 1.1, 1.8, 2.5, {...sh, bars: [1.75]}), span(0.25, 1.15, 5.7, 1.95, {...sh, bars: [1.2]}), span(0.35, 0.95, 0.15, 0.5, {...sh, sill: false})], 5: [span(0.6, 1.6, 1.0, 2.3, {back: 'ochre', ...sh, sill: false})], 4: each([1.6], [1.8, 5.6], {w: 1.0, h: 1.9, ...sh})});
    for (const [p, w] of [[1.18, 0.8], [4.29, 0.4]]) { slab(b, f[0].f, p, 1.75, w, 2.65, 0.06, 'bronze'); for (const y of [1.85, 3.2]) slab(b, f[0].f, p, y, w - 0.16, 1.05, 0.11, 'green'); } slab(b, f[0].f, 2.9, 4.52, 3.2, 0.14, 0.08, 'sandstone');
    // the oriel: brick corbels, then the three-sided bay
    const bay = (s: number): P2[] => [[2.85 - 1.4 * s, 0.05], [2.85 - 0.85 * s, -0.72 * s], [2.85 + 0.85 * s, -0.72 * s], [2.85 + 1.4 * s, 0.05]]; [0.5, 0.66, 0.8, 0.92].forEach((s, i) => { g.prism(b, bay(s), 5.05 + i * 0.22, 5.265 + i * 0.22, 'brick', 'brick'); });
    tier(b, g, bay(1), 5.95, 8.4, 'stone', {0: [span(0.12, 0.8, 6.15, 1.9, {frame: 'stone', bars: [1.25]})], 1: [span(0.12, 1.58, 6.15, 1.9, {frame: 'stone', cols: 2, bars: [1.25]})], 2: [span(0.12, 0.8, 6.15, 1.9, {frame: 'stone', bars: [1.25]})]}, 'stone');
    pitched(b, g, [-1.0, L, 0, 14], 8.5, {kind: 'pitched', ridge: 11.8, c: 'copper', over: 0.8, hipL: 2.7, hipR: 2.7}, 'brick'); g.prism(b, [[-1.72, -0.72], [L + 0.1, -0.72], [L + 0.1, 13], [-1.72, 13]], 8.44, 8.49, 'stone', 'stone'); for (const t of [0.05, 0.95]) extrude(b, g, [[-0.68, 8.4], [0, 8.4], [0, 7.75]], 'u', t, t + 0.12, 'stone');
    g.prism(b, [[-2.35, 1.4], [-1.05, 1.4], [-1.05, 3.3], [-2.35, 3.3]], 0, 1.0, 'brick', 'greyBrick'); chimney(b, g, 3.6, 7.5, 9.6, 2.5, 1.0);
  }
  { // the yellow timber front with the pediment
    const a = at(519.7, 2749.4), c = at(529.4, 2748.4), L = v0(a, c), w = (p: number, q: number): Light => span(p, q, 1.6, 2.95, {frame: 'bronze', edge: 0.1, bars: [2.0]}), low = [w(1.4, 2.85), w(6.35, 7.6), w(8.4, 9.05)], door = span(4.15, 5.3, 0.85, 3.65, {frame: 'bronze', back: 'bronze', bars: [2.85]}), up = [span(2.85, 4.15, 5.55, 1.95, {frame: 'bronze', edge: 0.1}), span(5.35, 6.5, 5.55, 1.95, {frame: 'bronze', edge: 0.1})];
    const v = body(b, a, c, 12.4, 5.3, 'sandstone', [...low, door], {strips: [[1.0, 4.92, 1.95, 0.4, 0.28, 'stone'], [8.55, 4.92, 2.35, 0.4, 0.28, 'stone'], [4.7, 0, L, 0.62, 0.05, 'brick'], [0.12, 0.62, 0.24, 4.28, 0.1, 'stone'], [L - 0.12, 0.62, 0.24, 4.28, 0.1, 'stone'], ...[4.0, 5.45].map((t): [number, number, number, number, number, 'stone'] => [t, 0.62, 0.24, 4.2, 0.1, 'stone'])]}); casing(b, v.F, low); slab(b, v.F.f, 4.72, 4.62, 1.9, 0.22, 0.16, 'stone'); laps(b, v.F, () => 0.24, () => L - 0.24, 0.65, 4.8, [...low, {...door, w: 1.75}], 'ochre', 0.36);
    const f = tier(b, v.G, [[2.05, 0], [7.35, 0], [7.35, 4], [2.05, 4]], 5.31, 8.0, 'sandstone', {0: up.map(l => ({...l, t: l.t - 2.05}))})[0]; casing(b, v.F, up); laps(b, v.F, () => 2.3, () => 7.1, 5.3, 7.6, up, 'ochre', 0.36); for (const t of [0.13, 2.62, 5.17]) slab(b, f.f, t, 5.4, 0.24, 2.3, 0.1, 'stone');
    slab(b, f.f, 2.65, 7.72, 5.5, 0.4, 0.14, 'stone'); slab(b, f.f, 2.65, 8.13, 5.8, 0.24, 0.36, 'stone', -0.1); for (let i = 0; i < 14; i++) slab(b, f.f, 0.2 + i * 0.377, 7.98, 0.17, 0.14, 0.24, 'stone'); extrude(b, v.G, [[1.9, 8.38], [7.5, 8.38], [4.7, 9.4]], 'v', 0.06, 0.4, 'stone');
    for (const s of [-1, 1]) extrude(b, v.G, [[4.7, 9.42], [4.7, 9.6], [4.7 + s * 2.95, 8.56], [4.7 + s * 2.95, 8.38]], 'v', -0.28, 0.4, 'stone'); for (const [t, y] of [[2.1, 8.5], [4.7, 9.5], [7.3, 8.5]]) { slab(b, v.F.f, t, y, 0.4, 0.55, 0.12, 'stone', 0.0); slab(b, v.F.f, t, y + 0.56, 0.54, 0.1, 0.2, 'stone', -0.02); }
    for (const [p, q] of [[0.1, 1.95], [7.45, L - 0.1]]) { slab(b, v.F.f, (p + q) / 2, 6.28, q - p, 0.14, 0.2, 'stone', -0.12); slab(b, v.F.f, (p + q) / 2, 5.34, q - p, 0.12, 0.2, 'stone', -0.12); for (let t = p + 0.12; t < q; t += 0.24) slab(b, v.F.f, t, 5.47, 0.1, 0.8, 0.1, 'stone', -0.08); }
    pitched(b, v.G, [0.9, 8.8, 4.05, 12.3], 5.32, {kind: 'pitched', ridge: 9.0, c: 'slate', over: 0.02, across: true}, 'sandstone'); chimney(b, v.G, 1.7, 5.2, 6.0, 2.4, 0.9);
  }
  { // the white boarded house
    const a = at(530.5, 2748.55), c = at(537.7, 2747.7), L = v0(a, c), win = {w: 0.86, h: 1.55, bars: [0.9], ...K}, low = each([2.17, 3.95, 5.65], [1.75], win), up = each([1.72, 3.9, 5.65], [4.2], win), door = span(0.55, 1.2, 1.1, 2.25, {frame: 'bronze', back: 'bronze', bars: [1.8]}), hi: Light = {t: 3.45, y: 6.65, w: 0.88, h: 1.5, bars: [0.9], ...K};
    const v = body(b, a, c, 17, 5.95, 'stone', [...low, ...up, door], {strips: [[L / 2, 3.5, L + 0.12, 0.2, 0.2, 'stone'], [L / 2, 0, L, 0.85, 0.05, 'stone']], right: each([4, 9, 14], [1.4, 4.2], {w: 0.9, h: 1.5, ...K, bars: [0.9]}), left: each([5, 11], [1.4, 4.2], {w: 0.9, h: 1.5, ...K, bars: [0.9]})});
    slab(b, v.F.f, L / 2, 5.72, L + 0.24, 0.24, 0.26, 'stone'); wallGable(b, v.G, {t0: 0, t1: L, y0: 5.97, eave: 5.99, apex: 10.1, back: 17, wall: 'stone', roof: 'slate', boards: 'stone', lights: [hi]}); boards(b, v.F, 0, L, 6.05, t => 6 + 4.1 * (1 - Math.abs(t - L / 2) / (L / 2)), [hi], 'greyBrick', 0.5); boards(b, v.F, 0, L, 3.75, () => 5.7, up, 'greyBrick', 0.5);
    for (const t of [0.28, L - 0.28]) { slab(b, v.F.f, t, 5.98, 0.82, 0.62, 0.16, 'stone', -0.02); slab(b, v.F.f, t, 6.61, 1.06, 0.18, 0.3, 'stone', -0.04); } extrude(b, v.G, [[2.95, 9.3], [4.25, 9.3], [4.25, 10.5], [4.4, 10.58], [4.4, 11.0], [2.8, 11.0], [2.8, 10.58], [2.95, 10.5]], 'v', -0.3, 0.35, 'stone'); steps(b, v.G, 0.4, 1.4, 1.0, 3);
    tier(b, v.G, [[7.35, 5.5], [12.4, 5.5], [12.4, 13], [7.35, 13]], -9, 2.6, 'greyBrick', {0: [span(1.6, 2.6, 1.0, 1.2, {cols: 2})]}, 'slate');
  }
  { // the low brick house with the arched porch
    const a = at(543.6, 2747.15), c = at(552.0, 2745.5), L = v0(a, c), v = body(b, a, c, 17.6, 4.95, 'brick', [...each([1.8, 4.3], [1.85], {w: 1.05, h: 2.1, bars: [1.4], ...K, edge: 0.12, frame: 'stone'}), span(6.95, 7.85, 0.6, 3.1, {depth: 0.7, back: 'bronze', frame: 'bronze', bars: [2.3]})], {strips: [[6.35, 0, 0.16, 4.9, 0.16, 'brick'], [L / 2, 0, L, 0.4, 0.05, 'greyBrick'], [7.4, 0.42, 1.2, 0.18, 0.4, 'greyBrick']], back: each([2, 5.5], [1.4], {w: 1.6, h: 2, frame: 'stone', cols: 2}), left: each([4, 9, 13], [1.6], {w: 1.0, h: 1.9, frame: 'stone', cols: 2}), right: each([9, 13], [1.6], {w: 1.0, h: 1.9, frame: 'stone', cols: 2})});
    { const q = disc(7.4, 3.72, 0.55, 20, 0.62).slice(0, 11); paint(b, v.F, [...disc(7.4, 3.72, 0.7, 20, 0.78).slice(0, 11), [6.7, 3.71], [8.1, 3.71]].slice(0, 11) as P2[], 'greyBrick', 0.045); paint(b, v.F, q, 'stone', 0.09); } for (const t of [1.8, 4.3]) archHead(b, v.F, t, 1.05, 4.05, 0.22, 'brick', 0.02); slab(b, v.F.f, L / 2, 4.7, L + 0.1, 0.26, 0.14, 'stone'); slab(b, v.F.f, L / 2, 4.97, L + 0.3, 0.42, 0.36, 'stone', -0.1);
    pitched(b, v.G, [0, L, 0, 10.6], 5.4, {kind: 'pitched', ridge: 7.2, c: 'slate', over: 0.02, hipL: 1, hipR: 1, run: 1.0}, 'brick'); tier(b, v.G, [[0, 0.3], [L, 0.3], [L, 10.6], [0, 10.6]], 4.96, 5.39, 'stone');
    tier(b, v.G, [[2.3, -0.12], [3.85, -0.12], [3.85, 2.6], [2.3, 2.6]], 5.41, 7.0, 'stone', {0: [span(0.4, 1.15, 5.8, 1.0, {frame: 'bronze', cols: 2})]}); for (const s of [-1, 1]) extrude(b, v.G, [[3.075 + s * 0.12, 7.42], [3.075 + s * 0.12, 7.62], [3.075 + s * 1.05, 7.2], [3.075 + s * 1.05, 7.01]], 'v', -0.34, 0.5, 'stone'); extrude(b, v.G, [[2.2, 7.01], [3.95, 7.01], [3.3, 7.35], [2.85, 7.35]], 'v', -0.24, 0.45, 'stone'); chimney(b, v.G, 6.9, 5, 6.9, 1.2, 0.8);
  }
  { // the white clock gable and its low link
    const a = at(553.3, 2745.2), c = at(559.7, 2744.1), L = v0(a, c), low = each([1.1, 3.25], [1.35], {w: 1.15, h: 1.8, bars: [1.2], ...K}), door = span(5.1, 5.85, 0.5, 2.65, {frame: 'bronze', back: 'bronze', bars: [2.0]}), g: Light = {t: 2.95, y: 4.4, w: 1.2, h: 1.75, bars: [1.1], ...K};
    const v = body(b, a, c, 7.4, 3.7, 'stone', [...low, door], {strips: [[L / 2, 3.5, L + 0.08, 0.18, 0.16, 'stone'], [L / 2, 0, L, 0.4, 0.05, 'stone']], left: each([3], [1.4], {w: 0.9, h: 1.5, ...K})}); clock(b, v.G, v.F, L, {y0: 3.71, eave: 5.55, neck: 1.12, yn: 8.6, top: 9.75, wall: 'stone', light: g, m: 2.95, round: true, back: 7.4, ridge: 8.3, roof: 'slate'});
    paint(b, v.F, disc(2.95, 7.4, 0.34, 16), 'greyBrick', 0.045); paint(b, v.F, disc(2.95, 7.4, 0.26, 16), 'bronze', 0.09); steps(b, v.G, 4.95, 6.0, 0.5, 2); laps(b, v.F, () => 0, () => L, 0.45, 3.5, [...low, door], 'greyBrick', 0.5);
    tier(b, v.G, [[L + 0.01, 0.12], [7.75, 0.12], [7.75, 7.4], [L + 0.01, 7.4]], -9, 3.85, 'stone', {0: [span(0.3, 1.0, 0.45, 2.1, {frame: 'bronze', back: 'bronze'}), span(0.35, 0.95, 2.85, 0.4, {cols: 3, frame: 'stone'})]}, 'slate');
    tier(b, v.G, [[0, 7.42], [7.6, 7.42], [7.6, 13.2], [0, 13.2]], -9, 6.9, 'stone', {1: each([1.8, 4.2], [4.2], {w: 1, h: 1.4, ...K}), 3: each([1.8, 4.2], [1.3, 4.2], {w: 1, h: 1.4, ...K})}, 'slate'); pitched(b, v.G, [0, 7.6, 7.42, 13.2], 6.91, {kind: 'pitched', ridge: 9.7, c: 'slate', over: 0.1, hipL: 1.6, hipR: 1.6}, 'stone');
  }
  { // the boarded house with the wide window
    const a = at(561.15, 2744.0), c = at(568.1, 2742.8), low = [span(0.2, 0.95, 0.4, 2.35, {frame: 'bronze', back: 'bronze'}), span(1.5, 4.05, 0.95, 1.85, {...K, at: [0.05], bars: [1.4]}), span(5.0, 6.1, 1.15, 1.65, {...K, cols: 2, bars: [1.2]})], hi: Light = {t: 3.52, y: 3.75, w: 1.25, h: 1.3, cols: 2, ...K};
    const v = steep(b, a, c, 15.6, {split: 3.2, eave: 3.8, apex: 7.9, wall: 'stone', roof: 'copper', boards: 'stone', low, high: [hi], strips: [[3.5, 3.05, 7.0, 0.12, 0.12, 'stone'], [3.5, 0, 7.0, 0.3, 0.05, 'greyBrick']], right: each([3, 7, 11], [1.2], {w: 0.9, h: 1.5, ...K}), left: each([10], [1.2], {w: 0.9, h: 1.5, ...K})}), e = (y: number) => y < 3.8 ? 0 : (y - 3.8) / 4.1 * v.L / 2;
    laps(b, v.F, e, y => v.L - e(y), 0.3, 6.9, [...low, hi], 'greyBrick', 0.3); extrude(b, v.G, [[2.9, 7.3], [4.1, 7.3], [4.1, 8.0], [4.25, 8.06], [4.25, 8.25], [2.75, 8.25], [2.75, 8.06], [2.9, 8.0]], 'v', -0.32, 0.25, 'stone');
  }
}

export function buildNieuwendammerdijkMidden(tools: BuildingTools) {
  const b = sunk(tools, -1.41, FLOOR), at = from(650.217, 2679.235), low0 = sunk(tools, 0.0, FLOOR);
  { // the corner shop under its canopy
    const a = at(600.9, 2740.1), c = at(606.9, 2737.6), L = v0(a, c), sh = {edge: 0.09, frame: 'stone', sill: 'stone'} as const, shop = [span(0.6, 1.65, 0.95, 2.05, {...sh, bars: [1.5]}), span(2.85, 3.7, 0.95, 2.05, {...sh, bars: [1.5], cols: 1}), span(4.9, 5.85, 0.95, 2.05, {...sh, bars: [1.5]})], up = [span(1.25, 2.05, 4.1, 1.35, sh), span(2.6, 4.05, 4.1, 1.35, {...sh, cols: 2}), span(4.6, 5.4, 4.1, 1.35, sh)];
    const v = body(b, a, c, 7.0, 5.7, 'ochre', [...shop, ...up], {left: each([2, 5], [1.0, 4.1], {w: 1.1, h: 1.4, ...sh, cols: 2}), right: each([5], [4.1], {w: 1.1, h: 1.4, ...sh, cols: 2})}); for (const u of up) slab(b, v.F.f, u.t, 5.47, u.w + 0.2, 0.2, 0.05, 'brick'); slab(b, v.F.f, L / 2, 0, L, 0.85, 0.08, 'brick'); for (const t of [2.25, 4.3]) slab(b, v.F.f, t, 0.9, 0.95, 2.2, 0.05, 'sandstone');
    wallGable(b, v.G, {t0: 0, t1: L, y0: 5.71, eave: 5.75, apex: 8.5, back: 7.0, wall: 'ochre', roof: 'copper', boards: 'greyBrick', lights: [{t: L / 2, y: 6.75, w: 0.5, h: 0.45, ...sh}]}); for (const [t, s] of [[-0.1, 1], [L + 0.1, 1]]) slab(b, v.F.f, t, 5.45, 0.6 * s, 0.3, 0.3, 'stone', -0.25);
    // the glazed round corner and the low side
    const o = v.G, arc = (r: number): P2[] => Array.from({length: 7}, (_, i) => { const q = -Math.PI / 2 + i * Math.PI / 12 * 1.0; return [L + 0.02 + r * 1.45 * Math.cos(q) * 1.0, 2.2 + r * 2.15 * Math.sin(q)]; }), A = arc(1), ring: P2[] = [...A, [A[6][0] + 0.9, 6.9], [L + 0.02, 6.9]];
    const f = tier(b, o, ring, -9, 3.32, 'brick', Object.fromEntries(Array.from({length: 6}, (_, i) => [i, [{t: v0(A[i], A[i + 1]) / 2, y: 0.95, w: v0(A[i], A[i + 1]) - (i ? 0.08 : 0.24), h: 2.05, bars: [1.5], ...sh, edge: 0.05}]])), 'slate'); void f;
    const B: P2[] = Array.from({length: 7}, (_, i) => { const q = -Math.PI / 2 + i * Math.PI / 12; return [L + 0.02 + 2.35 * Math.cos(q), 2.2 + 3.15 * Math.sin(q)]; }); o.prism(b, [[-0.1, -0.95], ...B, [L + 1.0, 3.0], [L + 0.03, 3.0], [L + 0.03, -0.02], [-0.1, -0.02]], 3.33, 3.55, 'bronze', 'slate');
    tier(b, o, [[L + 0.02, 2.4], [L + 2.1, 2.4], [L + 2.1, 6.9], [L + 0.02, 6.9]], 3.34, 5.0, 'ochre', {0: [span(0.7, 1.4, 3.75, 0.95, sh)], 1: [span(1.2, 2.6, 3.75, 0.95, {...sh, cols: 2})]}, 'copper'); o.prism(b, [[L + 0.02, 2.1], [L + 2.4, 2.1], [L + 2.4, 7], [L + 0.02, 7]], 5.01, 5.2, 'stone', 'slate');
  }
  { // the tall brick house of 1982 with yellow bands
    const a = at(607.6, 2722.2), c = at(598.6, 2725.0), L = v0(a, c), w = (p: number, q: number, y: number, h: number): Light => span(p, q, y, h, {frame: 'green', cols: 2, bars: [h * 0.68], edge: 0.1, sill: 'greyBrick'});
    const v = body(b, a, c, 7.4, 7.2, 'brick', [w(1.05, 2.6, 4.75, 1.8), w(5.5, 7.3, 4.75, 1.8), span(1.1, 2.6, 1.0, 2.75, {frame: 'green', back: 'green', bars: [1.9], cols: 2}), w(5.5, 7.3, 1.45, 1.9)], {strips: [1.35, 2.55, 3.9, 5.95].flatMap(y => (y > 4.7 || y < 3.7 ? [[0.02, 0.92], [2.75, 5.35], [7.45, L - 0.02]] : [[0.02, 4.5], [4.51, L - 0.02]]).map(([p, q]): [number, number, number, number, number, 'sandstone'] => [(p + q) / 2, y, q - p, 0.13, 0.045, 'sandstone'])), back: each([1.8, 4.7, 7.6], [1.4, 4.7], {w: 1.3, h: 1.6, cols: 2, frame: 'green'}), left: each([3.7], [1.4, 4.7], {w: 1.1, h: 1.6, cols: 2, frame: 'green'})});
    slab(b, v.F.f, L / 2, 6.95, L + 0.2, 0.26, 0.2, 'stone'); slab(b, v.F.f, L / 2, 7.22, L + 0.4, 0.34, 0.45, 'stone', -0.1); tier(b, v.G, [[0, 0.35], [L, 0.35], [L, 7.4], [0, 7.4]], 7.21, 7.55, 'stone'); pitched(b, v.G, [0, L, 0, 7.4], 7.56, {kind: 'pitched', ridge: 9.9, c: 'slate', over: 0.02, hipL: 1.0, hipR: 1.0, run: 1.0}, 'brick'); for (const t of [1.95, 6.5]) lidDormer(b, v.G, {t, y: 8.0, w: 1.3, h: 1.35, v: 0.12, back: 1.6, cols: 1}); steps(b, v.G, 1.0, 2.7, 0.95, 4);
    tier(b, v.G, [[L + 0.01, 0.2], [L + 2.3, 0.2], [L + 2.3, 3], [L + 0.01, 3]], -9, 2.4, 'brick', {0: [span(0.6, 1.6, 0.3, 1.9, {back: 'green'})]}, 'slate');
  }
  { // the low brick house of 1982 with the gabled middle
    const a = at(624.8, 2718.1), c = at(615.8, 2722.0), L = v0(a, c), sh = {frame: 'stone', edge: 0.09, sill: 'stone'} as const, v = body(b, a, c, 8.8, 3.6, 'brick', [...each([1.7, 3.35], [0.95], {w: 0.95, h: 1.95, bars: [1.3], ...sh}), span(4.65, 5.6, 0.5, 2.45, {frame: 'stone', back: 'greyBrick'}), span(6.5, 9.2, 0.95, 1.95, {...sh, at: [0.7, 2.0]})], {strips: [[2.2, 3.3, 4.3, 0.36, 0.2, 'stone'], [7.8, 3.3, 3.9, 0.36, 0.2, 'stone']], left: each([2.5, 6], [1.0], {w: 1.1, h: 1.6, ...sh, cols: 2}), right: each([2.5, 6], [1.0], {w: 1.1, h: 1.6, ...sh, cols: 2})});
    pitched(b, v.G, [0, L, 0, 8.8], 3.68, {kind: 'pitched', ridge: 6.6, c: 'slate', over: 0.15, hipL: 1.9, hipR: 1.9, run: 2.2}, 'brick'); tier(b, v.G, [[0, 0.25], [L, 0.25], [L, 8.8], [0, 8.8]], 3.61, 3.67, 'brick');
    tier(b, v.G, [[4.4, -0.05], [5.85, -0.05], [5.85, 3], [4.4, 3]], 3.62, 6.0, 'brick', {0: [span(0.28, 1.18, 3.95, 1.6, {...sh, bars: [1.05]})]}, 'slate'); slab(b, v.F.f, 5.12, 5.85, 1.75, 0.2, 0.2, 'stone', -0.05); slab(b, v.F.f, 5.12, 3.35, 1.45, 0.22, 0.08, 'sandstone'); steps(b, v.G, 4.6, 5.7, 0.45, 2);
    tier(b, v.G, [[5.1, 8.82], [L, 8.82], [L, 16.4], [5.1, 16.4]], -9, 1.7, 'brick', {1: each([2, 5], [0.0], {w: 1.2, h: 1.2, ...sh, cols: 2})}, 'slate');
  }
  { // the long low pair
    const a = at(664.1, 2675.6), c = at(650.7, 2684.9), L = v0(a, c), sh = {w: 0.88, h: 1.85, bars: [1.3], frame: 'stone', edge: 0.09, sill: 'stone'} as const, d = {frame: 'stone', back: 'greyBrick', bars: [2.0], edge: 0.1} as const;
    const v = body(low0, a, c, 7.3, 2.95, 'brick', [...each([1.45, 5.3, 6.8, 8.85, 10.3, 14.15], [0.75], sh), span(3.35, 4.25, 0.15, 2.5, d), span(11.45, 12.35, 0.15, 2.5, d)], {right: each([2.2, 5], [0.8], {...sh, w: 1.1, cols: 2}), left: each([2.2, 5], [0.8], {...sh, w: 1.1, cols: 2}), back: each([2, 5.5, 9, 12, 14.8], [0.8], {...sh, w: 1.3, cols: 2})});
    for (const [p, q] of [[-0.05, 8.17], [8.18, L + 0.05]]) slab(low0, v.F.f, (p + q) / 2, 2.72, q - p, 0.22, 0.3, 'stone'); pitched(low0, v.G, [0, L, 0, 7.3], 2.96, {kind: 'pitched', ridge: 6.4, c: 'slate', over: 0.35, hipL: 2.7, hipR: 2.7}, 'brick'); lidDormer(low0, v.G, {t: 8.65, y: 3.65, w: 1.95, h: 1.55, v: 0.62, back: 2.2, cols: 2}); chimney(low0, v.G, 7.6, 3.6, 6.0, 1.2, 0.9);
  }
}

export function buildNieuwendammerdijkZuid(tools: BuildingTools) {
  const b = sunk(tools, -0.22, FLOOR), at = from(723.933, 2623.433);
  { // the terrace of four
    const a = at(745.2, 2608.6), c = at(714.3, 2634.5), sh = {bars: [1.45], cols: 2, frame: 'stone', edge: 0.11, sill: 'stone', depth: 0.12} as const, d = {frame: 'stone', back: 'bronze', bars: [2.15], edge: 0.1} as const, W2: [number, number][] = [[1.2, 2.2], [2.95, 4.0], [6.75, 7.8], [8.5, 9.5], [11.85, 12.85], [13.4, 14.4], [17.65, 18.65], [19.2, 20.2], [22.3, 23.3], [24.0, 24.95], [27.6, 28.55], [29.2, 30.1], [32.2, 33.2], [33.7, 34.7]];
    const v = body(b, a, c, 6.5, 7.3, 'brick', [...W2.flatMap(([p, q]) => [span(p, q, 1.05, 2.1, sh), span(p, q, 4.5, 2.15, sh)]), span(4.95, 5.85, 4.5, 2.15, sh), span(25.85, 26.65, 4.5, 2.15, {...sh, cols: 1}), span(15.5, 16.55, 4.25, 2.4, {...sh, sill: false}), ...[[36.45, 37.55], [38.45, 39.5]].map(([p, q]) => span(p, q, 4.5, 2.15, sh)), span(4.98, 5.86, 0.15, 3.0, d), span(15.45, 16.6, 0.15, 3.0, d), span(25.85, 26.7, 0.15, 3.0, d), span(35.85, 37.3, 1.0, 2.4, {...sh, bars: [1.65]}), span(37.5, 38.45, 0.2, 3.2, {frame: 'stone', back: 'greyBrick', bars: [2.45], edge: 0.1}), span(38.65, 39.85, 1.0, 2.4, {...sh, bars: [1.65]})], {back: each([2, 4.6, 7.4, 10, 12.6, 15.2, 18, 20.6, 23.2, 26, 28.6, 31.2, 34, 37], [1.1, 4.4], {w: 1.2, h: 1.7, cols: 2, frame: 'stone', sill: 'stone'}), left: each([3.2], [1.1, 4.5], {w: 1, h: 2, ...sh})}), L = v.L, cut = [0, 10.55, 20.75, 30.95, L];
    for (let i = 0; i < 4; i++) { const p = cut[i] + 0.01, q = cut[i + 1] - 0.01, m = (p + q) / 2; slab(b, v.F.f, m, 4.0, q - p, 0.15, 0.09, 'stone'); slab(b, v.F.f, m, 7.25, q - p, 0.82, 0.12, 'stone', 0); slab(b, v.F.f, m, 8.08, q - p, 0.2, 0.42, 'stone', -0.1); }
    tier(b, v.G, [[0, 0.02], [L, 0.02], [L, 6.5], [0, 6.5]], 7.31, 8.1, 'brick'); pitched(b, v.G, [0, L, 0, 6.5], 8.12, {kind: 'pitched', ridge: 9.95, c: 'slate', over: 0.12, hipR: 2.6}, 'brick');
    for (const t of [10.83, 21.05, 31.22]) { slab(b, v.F.f, t, 0, 0.56, 3.98, 0.16, 'stone'); slab(b, v.F.f, t, 4.17, 0.56, 3.05, 0.16, 'stone'); for (const y of [2.05, 5.65]) paint(b, v.F, disc(t, y, 0.21, 14), 'sandstone', 0.2); slab(b, v.F.f, t, 7.25, 0.62, 0.8, 0.2, 'stone'); } slab(b, v.F.f, 35.55, 0, 0.26, 7.2, 0.12, 'stone');
    // the plastered middle bay and the three door hoods
    for (const t of [15.1, 16.95]) { slab(b, v.F.f, t, 0, 0.5, 7.2, 0.13, 'stone'); for (let y = 0.5; y < 7; y += 0.5) slab(b, v.F.f, t, y, 0.5, 0.03, 0.15, 'sandstone'); } slab(b, v.F.f, 16.02, 6.75, 1.33, 0.46, 0.13, 'stone'); slab(b, v.F.f, 16.02, 3.25, 1.33, 0.7, 0.13, 'stone'); balcony(b, v.F, 15.2, 1.65, 0.45, 4.12, {rail: 'stone', slab: 'stone', slabT: 0.14, railH: 0.62}); balcony(b, v.F, 4.7, 1.45, 0.4, 4.12, {rail: 'stone', slab: 'stone', slabT: 0.14, railH: 0.6});
    for (const t of [5.42, 26.27]) for (const s of [-0.62, 0.62]) slab(b, v.F.f, t + s, 3.45, 0.14, 0.52, 0.3, 'stone'); slab(b, v.F.f, 26.27, 3.86, 1.6, 0.13, 0.42, 'stone'); slab(b, v.F.f, 37.9, 3.5, 4.5, 0.42, 0.14, 'stone'); for (const t of [35.78, 37.4, 38.55, 39.95]) slab(b, v.F.f, t, 0.2, 0.14, 3.28, 0.12, 'stone');
    for (const t of [5.42, 16.0, 26.2]) { const f = tier(b, v.G, [[t - 0.75, 0.3], [t + 0.75, 0.3], [t + 0.75, 2.6], [t - 0.75, 2.6]], 8.15, 9.7, 'stone', {0: [span(0.25, 1.25, 8.52, 0.98, {cols: 2, frame: 'stone', edge: 0.07})]}); slab(b, f[0].f, 0.75, 9.55, 1.9, 0.16, 0.2, 'stone', -0.05); extrude(b, v.G, [[t - 0.98, 9.72], [t + 0.98, 9.72], [t, 10.15]], 'v', 0.08, 2.6, 'stone'); }
    for (const t of [0.65, 9.4, 12.0, 21.9, 32.0]) chimney(b, v.G, t, 2.9, 9.4, 1.6, 1.15);
  }
  { // the black timber garage
    const g = sunk(tools, -0.12, FLOOR), v = steep(g, at(699.6, 2634.9), at(694.6, 2636.9), 12.6, {split: 2.55, eave: 2.7, apex: 4.15, wall: 'green', roof: 'copper', boards: 'stone', low: [span(1.0, 4.35, 0.1, 2.3, {back: 'stone', frame: 'stone', cols: 1, edge: 0.08, depth: 0.1})], high: [span(2.55, 2.85, 2.95, 0.35, {})], left: each([3, 6.5, 10], [1.1], {w: 1.1, h: 0.9, cols: 2, frame: 'stone'}), right: each([3, 6.5, 10], [1.1], {w: 1.1, h: 0.9, cols: 2, frame: 'stone'}), back: []});
    for (let y = 0.5; y < 2.3; y += 0.45) paint(g, v.F, rect(1.15, 4.2, y, y + 0.02), 'greyBrick', -0.05);
  }
  { // the villa with the arched porch, behind its trees
    const g = sunk(tools, -0.87, FLOOR), a = at(681.1, 2641.4), c = at(670.9, 2645.4), L = v0(a, c), sh = {frame: 'stone', edge: 0.1, sill: 'stone', cols: 2} as const;
    const v = body(g, a, c, 11.6, 6.6, 'ochre', [span(0.75, 2.45, 5.0, 1.3, sh), span(7.2, 8.9, 5.0, 1.3, sh), span(0.75, 2.45, 1.0, 2.6, {...sh, bars: [1.75]}), span(3.9, 4.95, 0.7, 2.25, {back: 'copper', frame: 'stone'}), span(6.0, 7.2, 1.0, 2.6, {...sh, bars: [1.75]}), span(8.3, 9.4, 1.0, 2.6, {...sh, bars: [1.75]})], {left: each([6, 9], [1.2, 4.9], {w: 1.2, h: 1.4, ...sh}), right: each([2.5, 6, 9], [1.2, 4.9], {w: 1.2, h: 1.4, ...sh}), back: each([2, 5.5, 8.8], [1.2, 4.9], {w: 1.5, h: 1.4, ...sh})});
    pitched(g, v.G, [0, L, 0, 11.6], 6.62, {kind: 'pitched', ridge: 11.8, c: 'copper', over: 0.55, hipL: 5.2, hipR: 5.2}, 'ochre'); for (const [p, q] of [[-0.4, L / 2 - 0.01], [L / 2 + 0.01, L + 0.4]]) slab(g, v.F.f, (p + q) / 2, 6.38, q - p, 0.2, 0.5, 'stone');
for (const t of [3.7, 5.15]) slab(g, v.F.f, t, 0.6, 0.28, 2.6, 0.55, 'stone'); { const m = 4.425, P = (R: number, i: number): P2 => [m + R * Math.cos(i * Math.PI / 8), 3.2 + R * Math.sin(i * Math.PI / 8)]; for (let i = 0; i < 8; i++) extrude(g, v.G, [P(0.6, i), P(0.87, i), P(0.87, i + 1), P(0.6, i + 1)], 'v', -0.55, -0.01, 'stone'); paint(g, v.F, disc(m, 3.21, 0.58, 16).slice(0, 9), 'sandstone', 0.05); } steps(g, v.G, 3.5, 5.35, 0.6, 3); chimney(g, v.G, 7.4, 6, 9.6, 2.2, 1.0);
    const w = tier(g, v.G, [[-3.0, 0.15], [-0.02, 0.15], [-0.02, 4.2], [-3.0, 4.2]], -9, 2.7, 'ochre', {0: [span(0.7, 2.2, 0.9, 1.4, sh)], 3: [span(1.0, 2.8, 0.2, 2.2, {back: 'stone', cols: 2})]}); slab(g, w[0].f, 1.48, 2.48, 3.1, 0.22, 0.25, 'stone'); pitched(g, v.G, [-3.0, -0.03, 0.15, 4.2], 2.71, {kind: 'pitched', ridge: 4.3, c: 'copper', over: 0.02, hipL: 1.5}, 'ochre');
    tier(g, v.G, [[0.5, 11.62], [L - 0.2, 11.62], [L - 0.2, 15.4], [0.5, 15.4]], -9, 3.0, 'ochre', {2: each([2.5, 6], [0.9], {w: 1.8, h: 1.6, ...sh})}, 'slate');
  }
}
