/**
 * The north side of the Oostenburgergracht, four models from west to east:
 *  - oostenburgergracht-west: nine old houses round the parish school: a shop with a small bell dormer (0363100012170321), a black cornice
 *    house and a garage house (170327), two houses with high stoops (180536), a pointed gable of the 1600s (180533), a dark cornice house
 *    (180534), a white-fronted house with round arches (180535), a yellow brick block and a neck gable over a pizzeria (180537).
 *  - oostenburgergracht-1984: six homes under curved parapets (170525, 181505, 170532) and two older houses (170529, 170531).
 *  - oostenburgergracht-werkspoor: the office of the Koninklijke Fabriek van Stoom- en Andere Werktuigen with three stepped gables
 *    (253740) and the long house with red shutters (170533, 180772).
 *  - oostenburgergracht-1986: flats of 1986 with yellow balconies on the corner (169760).
 *
 * Fronts: metre grid over city panoramas (CC BY 4.0) of 2021 to 2025. Plan and roofs: BAG and 3DBAG. Backs are plain; the white house was
 * wrapped in scaffolding in June 2025 and is drawn from January 2023 and December 2024.
 */
import type {BuildingTools} from './cultural-builders';
import {wallLetters} from './houthavens-shell';
import {balcony, slab, type Col, type P2} from './modern-front-kit';
import {archHead, box as rect, disc, each, extrude, frontFrame, gableMiddle, lidDormer, paint, plain, span, sunk, tier, type Light, type Plain} from './plain-front-kit';
import type {Line} from './zeeburgerdijk-zuid-builder';

type Strip = NonNullable<Plain['slabs']>[number];
type Face = Parameters<typeof paint>[1];
const D = 10.4, W: Col = 'stone';

/** One old house from p to q: its front openings and strips are placed along the whole row. */
function house(b: BuildingTools, G: Line, o: {p: number; q: number; top: number; wall: Col; front: Light[]; strips?: Strip[]; roof?: number; depth?: number; back?: number[]}) {
  const w = o.q - o.p, d = o.depth ?? D, v = plain(b, {a: G.A(o.p + 0.01, 0), c: G.A(o.q - 0.01, 0), depth: d, top: o.top, wall: o.wall, roofing: 'slate', front: o.front.map(l => ({...l, t: l.t - o.p})), back: each(w > 5 ? [1.4, w - 1.4] : [w / 2], o.back ?? [1.2, 4.6, 7.6], {w: 1.2, h: 1.7, cols: 2}), slabs: (o.strips ?? []).map(([t, ...r]) => [t - o.p, ...r] as Strip)});
  if (o.roof) extrude(b, v.G, [[0.15, o.top + 0.01], [d * 0.42, o.roof], [d * 0.6, o.roof], [d - 0.1, o.top + 0.01]], 'u', 0.03, w - 0.05, 'copper');
  return v;
}
/** A deep white cornice with brackets. */
const cornice = (p: number, q: number, y0: number, y1: number, ks: number[] = []): Strip[] => { const t = (p + q) / 2, w = q - p; return [[t, y0, w, y1 - y0 - 0.28, 0.1, W], [t, y1 - 0.3, w, 0.3, 0.42, W], ...ks.map((k): Strip => [k, y0 + 0.12, 0.2, y1 - y0 - 0.42, 0.3, W])]; };
const surround = (b: BuildingTools, F: Face, p: number, ts: number[], w: number, ys: number[], h: number, c: Col = W) => { for (const t of ts) for (const y of ys) { slab(b, F.f, t - p, y + h + 0.02, w + 0.34, 0.2, 0.09, c); for (const s of [-1, 1]) slab(b, F.f, t - p + s * (w / 2 + 0.09), y - 0.05, 0.16, h + 0.06, 0.05, c); } };
const beam = (b: BuildingTools, F: Face, t: number, y: number) => slab(b, F.f, t, y, 0.16, 0.2, 0.95, 'bronze', -0.5);

export function buildOostenburgergrachtWest(tools: BuildingTools) {
  const {G} = frontFrame([-9.39, 2.10], [60.61, 42.30]), at = (g: number, k = 0.38) => sunk(tools, k + 0.55 - g, -0.3), sash = (w: number, h: number, up = 0.45): Omit<Light, 't' | 'y'> => ({w, h, bars: [h * (1 - up)], edge: 0.1, sill: W}), door: Partial<Light> = {back: 'bronze', depth: 0.25};
  { // the cleaner's, with a round dormer in the cornice
    const b = at(0.55), ts = [0.98, 2.7, 4.45], v = house(b, G, {p: 0, q: 5.55, top: 10.75, roof: 13.7, wall: 'brick', front: [...each(ts, [4.4, 7.05], sash(1.12, 1.85)), span(0.3, 1.95, 1.15, 2.6, {cols: 2, bars: [1.75], shop: true}), span(2.1, 3.0, 0.45, 3.2, {bars: [2.4]}), span(3.15, 4.6, 1.15, 2.6, {cols: 2, bars: [1.75], shop: true}), span(4.75, 5.4, 0.45, 3.2, {...door, bars: [2.4]})], strips: [[2.78, 3.82, 5.4, 0.5, 0.12, 'blue'], ...cornice(0.02, 5.53, 9.35, 10.75)]});
    extrude(b, v.G, [...disc(2.7, 10.6, 1.0, 16).slice(0, 9), [1.7, 9.7], [3.7, 9.7]].map(([t, y]) => [t, y] as P2).sort((p, q) => Math.atan2(p[1] - 10.4, p[0] - 2.7) - Math.atan2(q[1] - 10.4, q[0] - 2.7)), 'v', -0.5, 1.2, W); paint(b, v.F, [[2.25, 9.85], [3.15, 9.85], ...disc(2.7, 10.5, 0.45, 16).slice(0, 9)], 'bronze', 0.55); beam(b, v.F, 2.7, 11.35);
  }
  { // three storeys of tall windows in white surrounds over a restaurant
    const b = at(0.55), ts = [6.75, 8.55, 10.35], ys = [4.25, 7.0, 9.7], v = house(b, G, {p: 5.57, q: 11.68, top: 13.3, roof: 15.6, wall: 'brick', front: [...each(ts, ys, {...sash(1.12, 1.95), cols: 1}), span(6.0, 8.3, 0.75, 2.45, {cols: 2, frame: 'bronze', shop: true}), span(8.45, 9.1, 0.42, 2.8, {frame: 'bronze', back: 'glass'}), span(9.25, 11.3, 0.75, 2.45, {cols: 2, frame: 'bronze', shop: true})], strips: [[8.62, 3.45, 6.0, 0.5, 0.22, W], ...cornice(5.59, 11.66, 12.0, 13.35, [5.75, 7.65, 9.55, 11.45])]});
    surround(b, v.F, 5.57, ts, 1.12, ys, 1.95); lidDormer(b, v.G, {t: 3.0, y: 13.4, w: 1.4, h: 1.2, v: 0.6, back: 1.6, beam: 'bronze'});
  }
  { // the black cornice house, and the low house with the garage
    const b = at(0.49), ts = [12.55, 14.35, 16.1]; const v = house(b, G, {p: 11.7, q: 17.15, top: 13.8, roof: 15.9, wall: 'greyBrick', front: [...each(ts, [3.65, 6.5, 9.4], sash(1.22, 1.85, 0.75)), span(11.95, 13.4, 0.42, 2.4, {cols: 2, back: 'bronze'}), span(13.7, 15.85, 0.95, 1.95, {}), span(16.05, 16.95, 0.42, 2.4, {...door, bars: [1.95]})], strips: [[14.42, 2.95, 5.3, 0.16, 0.08, W], ...cornice(11.72, 17.13, 11.95, 13.8, [11.9, 13.3, 15.05, 16.9])]}); beam(b, v.F, 2.6, 13.9);
    const g = house(b, G, {p: 17.17, q: 20.65, top: 11.05, roof: 13.3, wall: 'red', front: [...each([18.18, 19.66], [4.8, 8.0], sash(1.06, 1.85, 0.62)), span(17.5, 20.35, 0.42, 3.1, {back: 'bronze', cols: 2, edge: 0.14})], strips: cornice(17.19, 20.63, 10.4, 11.1)}); lidDormer(b, g.G, {t: 1.85, y: 11.1, w: 1.75, h: 1.0, v: 0.5, back: 1.6});
  }
  { // two houses with a stoop, one plain, one with carved window heads
    const b = at(0.44), v = house(b, G, {p: 20.67, q: 24.12, top: 13.0, roof: 14.3, wall: 'brick', front: [...each([21.55, 23.1], [5.25, 7.75, 9.85], {...sash(1.06, 1.5), cols: 2}), span(20.9, 22.1, 2.3, 2.05, {bars: [1.4]}), span(22.3, 23.9, 1.15, 3.2, {...door, cols: 2, bars: [2.3]})], strips: [[21.5, 1.0, 1.25, 1.2, 0.05, W], [22.4, 4.45, 3.4, 0.2, 0.12, W], ...cornice(20.69, 24.1, 11.6, 13.05)]}); beam(b, v.F, 1.6, 13.4);
    v.G.prism(b, [[0.95, 0.5], [2.35, 0.5], [1.65, 1.3]], 13.0, 14.0, 'slate', 'slate'); steps(b, G, 22.35, 23.85, 1.1, 4);
    const ts = [25.4, 27.25], ys = [4.95, 7.7, 10.5], u = house(b, G, {p: 24.14, q: 28.32, top: 14.1, roof: 15.6, wall: 'red', front: [...each(ts, ys, {...sash(1.2, 1.8), cols: 2}), span(24.5, 26.2, 1.25, 2.85, {...door, cols: 2, bars: [2.1]}), span(26.6, 28.0, 1.9, 2.2, {bars: [1.5]})], strips: [[26.2, 4.45, 4.0, 0.16, 0.1, W], ...cornice(24.16, 28.3, 12.75, 14.15, [24.4, 26.2, 28.0])]});
    surround(b, u.F, 24.14, ts, 1.2, ys, 1.8); for (const t of ts) for (const y of ys) slab(b, u.F.f, t - 24.14, y + 2.0, 0.5, 0.16, 0.11, W); lidDormer(b, u.G, {t: 2.3, y: 14.15, w: 1.6, h: 1.0, v: 0.12, back: 1.6, beam: 'bronze'}); steps(b, G, 24.5, 26.2, 1.2, 4);
  }
  { // the pointed gable: a wall that runs up in two hollow curves
    const b = at(1.2, 0.42), p = 49.78, v = house(b, G, {p, q: 55.72, top: 9.95, wall: 'brick', back: [1.2, 4.6], front: [...each([50.9, 52.72, 54.52], [5.55, 8.05], {w: 1.2, h: 1.5, cols: 2, bars: [0.8], sill: W, edge: 0.1}), span(50.2, 52.6, 2.4, 2.1, {cols: 4, bars: [1.2], sill: W, edge: 0.12}), span(53.75, 55.55, 1.65, 2.1, {cols: 2, back: 'ochre'}), span(50.15, 53.0, 0.45, 1.0, {cols: 4})], strips: [[54.55, 3.9, 2.5, 0.2, 0.55, W], [54.6, 4.15, 2.1, 0.4, 0.1, W]]});
    const L = 5.92, m = L / 2 + 0.02, k = 0.74, yt = 12.78, side: P2[] = [[0.02, 9.96], [0.75, 10.75], [1.45, 11.75], [2.05, 12.78]], cap: P2[] = [[2.12, 12.9], [2.5, 13.85], [2.75, 14.15]], mir = ([t, y]: P2): P2 => [L - t, y];
    for (const f of [(q: P2) => q, mir]) extrude(b, v.G, ([...side, [f === mir ? L - m - k : m - k, yt], [f === mir ? L - m - k : m - k, 9.96]] as P2[]).map(f), 'v', 0, 0.35, 'brick');
    extrude(b, v.G, [[2.05, yt], mir([2.05, yt]), ...cap.map(mir), ...[...cap].reverse()], 'v', 0, 0.35, 'brick');
    gableMiddle(b, v.G, {m, k, y0: 9.96, y1: yt, wall: 'brick', lights: [{t: m, y: 10.3, w: 1.2, h: 1.25, cols: 2, sill: W}, {t: m, y: 11.88, w: 0.74, h: 0.78, cols: 2}]});
    extrude(b, v.G, [[0.05, 9.97], [L - 0.05, 9.97], [m, 13.7]], 'v', 0.37, D - 0.1, 'copper'); beam(b, v.F, m, 13.5); steps(b, G, 53.75, 55.55, 1.62, 6);
  }
  { // the dark cornice house, and the white one with round arches
    const b = at(1.12, 0.42), v = house(b, G, {p: 55.75, q: 61.76, top: 14.2, roof: 16.4, wall: 'brick', front: [...each([56.95, 58.85, 60.75], [4.75, 7.6, 10.4], sash(1.32, 1.9, 0.65)), span(56.2, 57.1, 0.5, 2.2, {bars: [1.7]}), span(57.3, 60.5, 0.95, 2.6, {cols: 3, bars: [1.7]})], strips: [[58.75, 3.75, 5.9, 0.5, 0.06, 'greyBrick'], ...cornice(55.77, 61.74, 12.95, 14.25, [56.1, 57.9, 59.7, 61.4])]}); lidDormer(b, v.G, {t: 3.0, y: 14.3, w: 2.4, h: 0.95, v: 1.2, back: 1.8, cols: 3});
    const ts = [62.95, 64.7], ys = [5.45, 8.35, 11.3], u = house(b, G, {p: 61.79, q: 66.12, top: 14.5, wall: 'stone', front: [...each(ts, ys, {...sash(1.08, 1.75), cols: 1}), span(62.5, 65.8, 2.8, 1.1, {cols: 4, bars: [0.55]}), span(62.5, 64.2, 0.75, 1.75, {}), span(64.4, 65.7, 0.5, 2.05, {back: 'stone', cols: 2})], strips: [[63.95, 13.45, 4.3, 0.55, 0.06, 'red'], [63.95, 14.05, 4.3, 0.45, 0.35, 'red'], ...[5.2, 8.1, 11.05].map((y): Strip => [63.95, y, 4.3, 0.13, 0.08, 'bronze'])]});
    for (const y of [7.55, 10.45]) { slab(b, u.F.f, 2.16, y - 0.05, 4.28, 0.6, 0.045, 'red'); } for (const t of ts) for (const y of ys) { paint(b, u.F, [...disc(t - 61.79, y + 1.77, 0.62, 16, 0.5).slice(0, 9)], W, 0.09); for (const k of [-0.62, 0, 0.62]) paint(b, u.F, rect(t - 61.79 + k - 0.09, t - 61.79 + k + 0.09, y + (k ? 1.86 : 2.2), y + (k ? 2.06 : 2.42)), 'sandstone', 0.135); }
    extrude(b, u.G, [[0.05, 14.52], [4.28, 14.52], [3.75, 15.5], [2.16, 16.0], [0.58, 15.5]], 'v', 0.3, D - 0.2, 'copper'); lidDormer(b, u.G, {t: 2.16, y: 14.52, w: 0.95, h: 1.2, v: 0.1, back: 1.2, cols: 1});
  }
  { // the yellow brick block over blue panels, and the neck gable
    const b = at(1.18, 0.45), wide = (t: number, y: number): Light => ({t, y, w: 2.45, h: 1.85, at: [0.85, 1.6], frame: 'blue', edge: 0.1, sill: 'bronze'});
    house(b, G, {p: 66.15, q: 74.6, top: 15.25, wall: 'ochre', front: [...[68.4, 71.85].flatMap(t => [7.15, 9.9, 12.55].map(y => wide(t, y))), ...[67.35, 69.2, 70.85, 72.9].map((t): Light => ({t, y: 4.4, w: 1.15, h: 1.55, cols: 2, frame: 'blue'})), span(68.6, 70.25, 0.8, 2.1, {frame: 'bronze', shop: true}), span(70.5, 71.7, 0.5, 2.4, {frame: 'bronze', back: 'bronze'}), span(72.3, 73.5, 0.5, 2.4, {frame: 'blue', back: 'blue', cols: 2}), span(66.8, 68.4, 0.8, 2.1, {frame: 'bronze', shop: true})],
      strips: [[70.35, 15.08, 8.45, 0.2, 0.3, 'bronze'], [70.2, 3.2, 7.1, 1.05, 0.05, 'blue'], [69.35, 3.02, 5.2, 0.16, 0.5, 'bronze'], ...[7.0, 9.75, 12.4].map((y): Strip => [70.3, y - 0.42, 8.3, 0.1, 0.045, 'sandstone'])]});
    const p = 74.62, L = 6.08, v = house(b, G, {p, q: 80.7, top: 13.3, wall: 'brick', front: [...each([75.75, 77.7, 79.62], [4.1, 7.3, 10.6], {...sash(1.2, 1.95), cols: 2}), span(75.0, 76.2, 0.75, 2.1, {frame: 'bronze'}), span(76.4, 79.15, 0.5, 2.35, {cols: 4, shop: true}), span(79.35, 80.4, 0.75, 2.1, {frame: 'bronze'})], strips: [[77.66, 3.4, 5.9, 0.52, 0.14, 'ochre'], [77.66, 3.05, 5.9, 0.16, 0.5, W], ...[75.55, 79.8].map((t): Strip => [t, 13.1, 1.75, 0.5, 0.22, W])]}), m = 77.7 - p;
    for (const s of [-1, 1]) extrude(b, v.G, rect(m + (s < 0 ? -1.3 : 0.82), m + (s < 0 ? -0.82 : 1.3), 13.31, 16.2), 'v', 0, 0.4, 'brick'); extrude(b, v.G, rect(m - 0.82, m + 0.82, 15.1, 16.2), 'v', 0, 0.4, 'brick'); gableMiddle(b, v.G, {m, k: 0.82, y0: 13.31, y1: 15.1, wall: 'brick', lights: [{t: m, y: 13.65, w: 1.36, h: 1.3, cols: 2, sill: W}]}); for (const s of [-1, 1]) extrude(b, v.G, ([[1.32, 13.62], [2.5, 13.62], [2.1, 14.0], [1.85, 14.7], [1.75, 15.6], [1.95, 16.2], [1.32, 16.2]] as P2[]).map(([t, y]): P2 => [m + s * t, y]), 'v', -0.05, 0.3, W);
    slab(b, v.F.f, m, 16.2, 3.6, 0.22, 0.25, W, -0.35); extrude(b, v.G, [[m - 1.45, 16.43], [m + 1.45, 16.43], ...([[1.35, 16.75], [0.95, 17.3], [0.4, 17.55], [-0.4, 17.55], [-0.95, 17.3], [-1.35, 16.75]] as P2[]).map(([t, y]): P2 => [m + t, y])], 'v', -0.1, 0.35, W);
    beam(b, v.F, m, 15.6);
    extrude(b, v.G, [[0.05, 13.32], [L - 0.05, 13.32], [m, 16.1]], 'v', 0.42, D - 0.1, 'copper'); wallLetters(b, v.F.f, 'IL FORNO', m, 3.52, 0.28, 2.4, 'green', 0.15, 0.04);
  }
}
/** A stone stoop of n steps up to `h`, standing before the front. */
function steps(b: BuildingTools, G: Line, p: number, q: number, h: number, n: number) {
  for (let i = 0; i < n; i++) { const o = 0.02 + (n - i) * 0.24; G.prism(b, [[p, -o], [q, -o], [q, -o + 0.235], [p, -o + 0.235]], 0, 0.4 + (h - 0.4) * (i + 1) / n, 'sandstone', 'sandstone'); }
}

// ---- the homes of 1984 and their two older neighbours ----
export function buildOostenburgergracht1984(tools: BuildingTools) {
  const b = sunk(tools, 0.6, -0.1), {G} = frontFrame([-5.83, 1.55], [36.87, 25.55]), Y = [2.6, 5.5, 8.25, 11.05];
  const unit = (p: number, q: number, m: number, d: number, bal: number[], gate = false) => {
    const side = {w: 0.98, h: 1.88, bars: [0.45], edge: 0.1}, on = (t: number) => t - p, L = q - p;
    const v = plain(b, {a: G.A(p + 0.01, 0), c: G.A(q - 0.01, 0), depth: 11.2, top: 13.45, wall: 'red', roofing: 'slate', left: p ? [] : [...each([10.0], Y, side), ...each([7.2, 8.9], [1.85], {w: 1.0, h: 0.6}), ...each([1.75, 3.6], Y, {w: 1.35, h: 1.8, cols: 2, edge: 0.1})], back: each([1.4, L - 1.4], [1.2, 4.2, 7.0, 9.8], {w: 1.5, h: 1.6, cols: 2}),
      front: [...each([on(m - d), on(m + d)], Y, side).filter(l => !(gate && l.t < 2 && l.y < 3)), ...Y.map((y): Light => ({t: on(m), y: y - 0.42, w: 1.25, h: 2.3, cols: 2, edge: 0.1})), ...(gate ? [span(0.25, 1.95, 0.65, 4.1, {back: 'bronze', frame: 'greyBrick', cols: 2, depth: 0.7})] : [{t: on(m - d), y: 1.15, w: 0.95, h: 0.55} as Light]), {t: on(m + d), y: 1.15, w: 0.95, h: 0.55}, {t: on(m), y: 0.7, w: 0.95, h: 0.95}],
      slabs: Y.map((y): Strip => [on(m), y + 1.92, 1.6, 0.09, 0.06, 'sandstone'])});
    extrude(b, v.G, [[on(m) - 2.6, 13.46], [on(m) + 2.6, 13.46], ...([[1.9, 13.55], [1.2, 13.82], [0.5, 14.0], [-0.5, 14.0], [-1.2, 13.82], [-1.9, 13.55]] as P2[]).map(([t, y]): P2 => [on(m) + t, y])], 'v', 0, 0.35, 'red'); beam(b, v.F, on(m), 13.5);
    slab(b, v.F.f, on(m), 13.0, 1.7, 0.18, 0.5, 'bronze'); if (!p) for (const y of Y) balcony(b, v.left, 0.6, 3.9, 0.9, y - 0.12, {slab: 'greyBrick', rail: 'stone', slabT: 0.16, railH: 1.0});
    for (const [i, y] of Y.entries()) { if (bal.includes(i)) balcony(b, v.F, on(m) - 0.85, 1.7, 0.7, y - 0.55, {slab: 'greyBrick', rail: 'bronze', slabT: 0.12, railH: 0.95}); else for (const k of [0.2, 0.45]) slab(b, v.F.f, on(m), y - 0.3 + k, 1.45, 0.05, 0.12, 'bronze'); }
  };
  unit(0, 5.9, 2.85, 1.9, [0, 1, 2, 3]); unit(8.02, 13.45, 10.75, 1.85, [0]); unit(13.47, 19.1, 16.25, 1.88, [0]); unit(21.42, 27.0, 24.4, 1.9, [1, 2, 3]); unit(27.02, 32.3, 29.55, 1.85, [1, 2, 3]); unit(32.32, 38.68, 35.0, 1.95, [1, 2, 3], true);
  // the set-back links with open balconies
  for (const [p, q] of [[5.92, 8.0], [19.12, 21.4]]) {
    const w = q - p, v = plain(b, {a: G.A(p, 0.6), c: G.A(q, 0.6), depth: 10.4, top: 12.75, wall: 'red', roofing: 'slate', front: [span(0.15, w - 0.15, 0.65, 2.15, {cols: 2, back: 'greyBrick', frame: 'greyBrick'}), span(0.4, w - 0.4, 3.35, 1.0, {}), ...[5.0, 7.75, 10.5].map((y): Light => span(0.2, w - 0.2, y, 1.95, {cols: 2}))], back: each([w / 2], [1.2, 4.2, 7.0, 9.8], {w: 1.2, h: 1.6})});
    for (const y of [4.75, 7.5, 10.25]) { slab(b, v.F.f, w / 2, y, w - 0.02, 0.14, 0.58, 'greyBrick'); for (let k = 0; k < 9; k++) slab(b, v.F.f, 0.12 + k * (w - 0.24) / 8, y + 0.14, 0.04, 0.9, 0.05, 'bronze', 0.5); slab(b, v.F.f, w / 2, y + 1.02, w - 0.04, 0.06, 0.06, 'bronze', 0.5); }
  }
  // a narrow house with a bay window, and one with a plain cornice and an old dormer
  const n = house(b, G, {p: 38.7, q: 42.76, top: 14.1, wall: 'brick', front: [span(39.4, 42.0, 10.5, 1.9, {cols: 4, bars: [1.2]}), span(39.4, 42.0, 7.5, 1.85, {cols: 4, bars: [1.2]}), span(39.0, 42.5, 2.75, 0.55, {cols: 7}), span(39.05, 39.95, 0.65, 2.0, {back: 'bronze'}), span(40.1, 42.45, 0.95, 1.7, {cols: 2})], strips: cornice(38.72, 42.74, 13.35, 14.15)}); beam(b, n.F, 2.3, 13.7);
  tier(b, {...n.G} as Line, [[0.7, -0.62], [3.3, -0.62], [3.75, 0], [0.25, 0]], 3.75, 7.0, 'stone', {0: [{t: 1.3, y: 4.75, w: 2.4, h: 1.75, cols: 3}], 1: [{t: 0.38, y: 4.75, w: 0.5, h: 1.75}], 3: [{t: 0.38, y: 4.75, w: 0.5, h: 1.75}]});
  const o = house(b, G, {p: 42.78, q: 49.0, top: 13.65, roof: 15.3, wall: 'brick', front: [...each([43.9, 45.82, 47.75], [4.7, 7.2, 10.25], {w: 1.3, h: 1.55, bars: [0.95], sill: W}), ...each([43.9, 45.82], [1.2], {w: 1.35, h: 2.4, bars: [1.6], sill: W}), span(46.95, 48.6, 0.65, 3.1, {cols: 2, bars: [2.2], back: 'bronze'})], strips: [[45.9, 12.35, 6.2, 1.0, 0.06, 'sandstone'], [45.9, 13.35, 6.2, 0.3, 0.4, 'bronze']]});
  extrude(b, o.G, [[1.8, 13.66], [4.45, 13.66], [3.12, 16.0]], 'v', 0.25, 4.5, 'stone'); paint(b, o.F, rect(2.65, 3.6, 13.75, 14.6), 'bronze', -0.2);
}

// ---- the machine works' office and the house with red shutters ----
const YELLOW = [1.95, 2.85, 5.05, 6.25, 7.15, 8.55, 10.0, 11.0];
/** Yellow brick bands across a front, cut where a window stands. */
function bands(b: BuildingTools, F: Face, w: number, ys: number[], ls: Light[]) {
  for (const y of ys) { const cut = ls.filter(l => l.y - 0.2 < y + 0.18 && l.y + l.h + 0.15 > y).map(l => [l.t - l.w / 2 - 0.12, l.t + l.w / 2 + 0.12]).sort((p, q) => p[0] - q[0]); let x = 0.05; for (const [p, q] of [...cut, [w - 0.05, w]]) { if (p - x > 0.15) { const n = Math.ceil((p - x) / 6); for (let i = 0; i < n; i++) paint(b, F, rect(x + (p - x) * i / n + 0.01 * i, x + (p - x) * (i + 1) / n, y, y + 0.18), 'ochre', 0.045); } x = Math.max(x, q); } }
}
const anchor = (b: BuildingTools, F: Face, t: number, y: number) => { paint(b, F, rect(t - 0.05, t + 0.05, y, y + 0.95), 'bronze', 0.09); for (const s of [-1, 1]) paint(b, F, [[t + s * 0.05 - 0.03, y + 0.55], [t + s * 0.22 - 0.03, y + 0.75], [t + s * 0.22 + 0.03, y + 0.85], [t + s * 0.05 + 0.03, y + 0.65]], 'bronze', 0.09); };
export function buildOostenburgergrachtWerkspoor(tools: BuildingTools) {
  const b = sunk(tools, 0.55), {G} = frontFrame([-29.86, -9.76], [60.64, 41.14]), small = {w: 1.25, h: 0.72, edge: 0.09, sill: 'sandstone' as Col}, mid = {w: 1.38, h: 2.55, cols: 2, bars: [1.75], edge: 0.1, sill: 'sandstone' as Col}, low = {w: 1.45, h: 2.85, cols: 2, bars: [2.05], edge: 0.1, sill: 'sandstone' as Col}, deep = 12.2;
  const wing = (p: number, q: number, ts: number[], name: string) => {
    const w = q - p, on = ts.map(t => t - p), ls = [...each(on, [9.1], small), ...each(on, [5.55], mid), ...each(on, [1.2], low)], v = plain(b, {a: G.A(p + 0.01, 0), c: G.A(q - 0.01, 0), depth: deep, top: 11.4, wall: 'brick', roofing: 'slate', front: ls, back: each(Array.from({length: 5}, (_, i) => 1.8 + i * (w - 3.6) / 4), [1.4, 5.55], {w: 1.4, h: 2.4, cols: 2}), slabs: [w / 4, w * 0.75].flatMap((t): Strip[] => [[t, 10.35, w / 2, 0.85, 0.12, W], [t, 11.2, w / 2, 0.3, 0.5, W], [t, 0, w / 2, 1.0, 0.06, 'sandstone']])});
    bands(b, v.F, w, YELLOW.slice(0, 6), ls); wallLetters(b, v.F.f, name, w / 2, 10.55, 0.42, w * 0.78, 'bronze', 0.13, 0.04);
    for (const t of on) { archHead(b, v.F, t, 1.45, 4.05, 0.66, 'brick', 0.012); paint(b, v.F, rect(t - 0.17, t + 0.17, 4.05, 4.65), 'sandstone', 0.09); paint(b, v.F, rect(t - 0.15, t + 0.15, 8.12, 8.5), 'sandstone', 0.09); } on.slice(1).forEach((t, i) => { const x = (t + on[i]) / 2; anchor(b, v.F, x, 4.35); anchor(b, v.F, x, 8.7); });
    extrude(b, v.G, [[0.3, 11.41], [4.2, 13.7], [8.2, 13.7], [deep - 0.1, 11.41]], 'u', 0.02, w - 0.04, 'copper');
  };
  const gable = (p: number, q: number, st: P2[], ls: Light[], west: Light[] = []) => {
    const w = q - p, m = w / 2, v = plain(b, {a: G.A(p, -0.14), c: G.A(q, -0.14), depth: deep + 0.2, top: 12.0, wall: 'brick', roofing: 'slate', front: ls, left: west, back: each([1.5, w - 1.5], [1.4, 5.55, 9], {w: 1.4, h: 2.2, cols: 2}), slabs: [[m, 0, w, 1.0, 0.06, 'sandstone']]});
    bands(b, v.F, w, [...YELLOW, 11.75], ls);
    st.forEach(([h, y], i) => { const y0 = i ? st[i - 1][1] : 12.0; extrude(b, v.G, [[m - h, y0 + 0.01], [m + h, y0 + 0.01], [m + h, y], [m - h, y]], 'v', 0, 0.5, 'brick'); const n = st[i + 1]?.[0] ?? 0; for (const s of n ? [-1, 1] : [0]) slab(b, v.F.f, m + s * (h + n) / 2, y, (n ? h - n : 2 * h) + 0.14, 0.17, 0.1, 'sandstone', -0.55); if (i && i < 4) paint(b, v.F, rect(m - h + 0.05, m + h - 0.05, y0 + 0.3, y0 + 0.46), 'ochre', 0.045); });
    extrude(b, v.G, [[0.1, 12.01], [w - 0.1, 12.01], [m, st[st.length - 1][1] - 0.7]], 'v', 0.52, deep, 'copper'); return v;
  };
  const end = (m: number): Light[] => [span(m - 1.72, m + 1.72, 1.2, 2.9, {cols: 4, bars: [2.0], edge: 0.12}), span(m - 1.72, m + 1.72, 5.7, 2.45, {cols: 4, bars: [1.6], edge: 0.12}), {t: m, y: 9.5, w: 1.3, h: 2.0, cols: 2, bars: [1.4], sill: 'sandstone'}];
  const E: P2[] = [[2.35, 12.9], [1.75, 13.8], [1.2, 14.7], [0.68, 15.55]];
  for (const [p, q] of [[0.02, 5.7], [48.95, 54.75]]) { const m = (q - p) / 2, side: Light[] = p < 1 ? [...each([1.2, 5.9, 10.4], [9.1], small), ...each([1.2, 5.9, 10.4], [5.55], mid), ...each([1.2, 5.9, 10.4], [1.2], low)] : [], v = gable(p, q, E, end(m), side); archHead(b, v.F, m, 3.44, 8.15, 0.4, 'brick', 0.012); for (const s of [-1, 1]) anchor(b, v.F, m + s * 1.75, 9.3); }
  { // the wall on the side street goes on with the same windows and bands
    const F = G.fr([0.02, deep + 0.06], [0.02, -0.14]), f = F.f, at = [1.2, 5.9, 10.4];
    bands(b, F, deep + 0.2, YELLOW.slice(0, 6), [...each(at, [9.1], small), ...each(at, [5.55], mid), ...each(at, [1.2], low)]);
    for (const t of at) { archHead(b, F, t, 1.45, 4.05, 0.66, 'brick', 0.012); paint(b, F, rect(t - 0.17, t + 0.17, 4.05, 4.65), 'sandstone', 0.09); } for (const t of [3.5, 8.2]) for (const y of [4.35, 8.7]) anchor(b, F, t, y);
    slab(b, f, deep / 2 + 0.1, 10.9, deep + 0.2, 0.85, 0.12, W); slab(b, f, deep / 2 + 0.1, 11.75, deep + 0.2, 0.25, 0.35, W); slab(b, f, deep / 2 + 0.1, 0, deep + 0.2, 1.0, 0.06, 'sandstone');
  }
  const c = 27.2, w = 9.8, mids = [1.9, 4.9, 7.9], big = gable(c - w / 2, c + w / 2, [[4.2, 13.0], [3.45, 14.05], [2.7, 15.1], [1.95, 16.15], [1.2, 17.2], [0.7, 18.1]], [...each(mids, [9.75], {w: 1.3, h: 2.0, cols: 2, bars: [1.4], sill: 'sandstone'}), ...each(mids, [5.55], mid), ...each([mids[0], mids[2]], [1.2], low), {t: mids[1], y: 0.65, w: 1.6, h: 3.4, cols: 2, bars: [2.4], back: 'bronze'}]);
  for (const t of mids) { archHead(b, big.F, t, t === mids[1] ? 1.6 : 1.45, 4.05, 0.66, 'brick', 0.012); paint(b, big.F, rect(t - 0.17, t + 0.17, 4.05, 4.65), 'sandstone', 0.09); paint(b, big.F, rect(t - 0.15, t + 0.15, 11.8, 12.2), 'sandstone', 0.09); } for (const t of [3.4, 6.4]) for (const y of [4.35, 8.7, 13.2]) anchor(b, big.F, t, y);
  wing(5.72, 22.28, [7.15, 9.98, 12.75, 15.65, 18.35, 21.0], 'KONINKLIJKE FABRIEK VAN'); wing(32.12, 48.93, [33.45, 36.2, 39.0, 41.65, 44.5, 47.2], 'STOOM EN ANDERE WERKTUIGEN');
  tier(b, G, [[54.77, 0.05], [55.6, 0.05], [55.6, deep], [54.77, deep]], 0, 11.2, 'brick');
  // the set-back link
  plain(b, {a: G.A(55.62, 1.6), c: G.A(64.88, 1.6), depth: 9.4, top: 9.2, wall: 'greyBrick', roofing: 'slate', front: [...each([1.6, 4.6, 7.6], [3.6, 6.5], {w: 2.4, h: 2.0, cols: 3, frame: 'bronze'}), ...each([1.6, 4.6, 7.6], [0.7], {w: 2.4, h: 2.1, cols: 3, frame: 'bronze'})], back: each([1.6, 4.6, 7.6], [0.9, 3.6, 6.5], {w: 1.8, h: 1.6, cols: 2})});
  // the long house: two pavilions, a middle with a pediment, red shutters
  const win = {w: 1.42, cols: 2, edge: 0.13, bar: 0.09}, col = (t: number): Light[] => [{t, y: 1.7, ...win, h: 2.6, cols: 4, bars: [1.35]}, {t, y: 5.65, ...win, h: 2.15, cols: 4, bars: [1.1]}, {t, y: 9.3, ...win, h: 1.42, cols: 4, bars: [0.72]}], hoist = (t: number): Light[] => [{t, y: 0.62, w: 1.3, h: 2.55, back: 'bronze'}, {t, y: 3.3, ...win, h: 1.05, cols: 4}, {t, y: 5.0, w: 1.4, h: 0.62, back: 'stone'}, {t, y: 5.75, ...win, h: 2.05, cols: 4, bars: [1.0]}, {t, y: 8.25, w: 1.4, h: 0.95, back: 'stone'}, {t, y: 9.3, ...win, h: 1.42, cols: 4, bars: [0.72]}];
  const part = (p: number, q: number, out: number, top: number, cols: number[], hs: number[], extra: Light[] = []) => {
    const on = (l: Light) => ({...l, t: l.t - p}), L = q - p, side = each([2.5, 5.5, 8.5], [1.7, 5.65, 9.3], {...win, h: 1.42, cols: 4}), v = plain(b, {a: G.A(p + 0.01, -out), c: G.A(q - 0.01, -out), depth: 9.6 + out, top, wall: 'brick', roofing: 'slate', front: [...cols.flatMap(col), ...hs.flatMap(hoist), ...extra].map(on), right: q > 103 ? side : [], back: each(Array.from({length: Math.floor(L / 2.6)}, (_, i) => 1.3 + i * 2.6), [1.7, 5.65, 9.3], {w: 1.4, h: 1.4, cols: 2}), slabs: [[L / 2, top - 0.55, L, 0.3, 0.16, W], [L / 2, top - 0.27, L, 0.27, 0.45, W]]});
    for (const t of [...cols, ...hs]) for (const s of [-1, 1]) { const x = t - p + s * 1.0; if (x < 0.25 || x > L - 0.25) continue; slab(b, v.F.f, x, 5.7, 0.5, 0.98, 0.05, 'red'); if (s < 0) slab(b, v.F.f, x, 9.32, 0.5, 1.38, 0.05, 'red'); } return v;
  };
  part(64.92, 70.15, 0.12, 12.15, [66.65, 69.15 - 0.05], []); part(98.45, 103.75, 0.12, 12.15, [99.75, 102.25], []);
  const K = 11.35, l = part(70.17, 79.55, 0, K, [71.35, 76.2, 78.42], [73.75]), r = part(89.1, 98.43, 0, K, [90.15, 92.4, 97.1], [94.75]), door: Light[] = [{t: 84.3, y: 0.62, w: 1.75, h: 3.55, back: 'bronze', cols: 2, bars: [2.4]}, {t: 84.3, y: 5.65, ...win, w: 1.7, h: 2.2, cols: 4, bars: [1.1]}, {t: 84.3, y: 9.3, ...win, h: 1.42, cols: 4, bars: [0.72]}], m = part(79.57, 89.08, 0.14, K, [81.3, 87.2], [], door), x = 84.3 - 79.57;
  archHead(b, m.F, x, 1.75, 4.17, 0.8, W, 0.1); for (const s of [-1, 1]) slab(b, m.F.f, x + s * 1.1, 0.6, 0.42, 3.65, 0.12, W); slab(b, m.F.f, x, 4.2, 2.7, 0.42, 0.14, W); slab(b, m.F.f, x, 4.62, 3.0, 0.2, 0.3, W);
  extrude(b, m.G, [[0.02, K + 0.01], [9.47, K + 0.01], [4.74, 13.55]], 'v', 0.02, 5.4, 'brick'); for (const s of [-1, 1]) extrude(b, m.G, [[4.74 + s * 4.95, K + 0.02], [4.74 + s * 4.95, K + 0.3], [4.74, 13.88], [4.74, 13.58]], 'v', -0.45, 5.4, W); paint(b, m.F, [[3.2, K + 0.35], [6.3, K + 0.35], [5.4, K + 1.0], [4.74, K + 1.5], [4.1, K + 1.0]], W, 0.04);
  for (const v of [l, r]) { extrude(b, v.G, [[0.05, K + 0.01], [3.1, 13.6], [6.4, 13.6], [9.5, K + 0.01]], 'u', 0.02, 9.3, 'copper'); lidDormer(b, v.G, {t: v === l ? 3.58 : 5.65, y: K + 0.05, w: 1.5, h: 1.6, v: 0.15, back: 1.8, cols: 1}); }
  extrude(b, m.G, [[5.42, K + 0.01], [5.42, 13.5], [6.5, 13.5], [9.6, K + 0.01]], 'u', 0.02, 9.45, 'copper');
}

// ---- the corner flats of 1986 ----
export function buildOostenburgergracht1986(tools: BuildingTools) {
  const b = sunk(tools, 0.2), {G} = frontFrame([-19.45, 6.69], [14.85, 6.69]), H = 12.75, V = (x: number, y: number): P2 => [x + 473, y - 164.4];
  // front from the west corner to the east one, then round the back
  const ring = [V(-473, 167.3), V(-469.8, 164), V(-462.7, 164), V(-461.6, 165.1), V(-459.8, 165.1), V(-459.8, 166.3), V(-455.1, 166.3), V(-455.1, 165.1), V(-446.3, 165.1), V(-446.3, 166.3), V(-441.6, 166.3), V(-441.6, 165.1), V(-439.8, 165.1), V(-438.7, 164), V(-431.7, 170.9), V(-440.2, 179.5), V(-443.2, 176.6), V(-459.6, 176.6), V(-461, 175.2), V(-465.1, 175.2)];
  const Y = [5.0, 7.8], T = 10.7, n = (t: number, w = 0.85): Light[] => Y.map((y): Light => ({t, y, w, h: 1.75, bars: [0.45], edge: 0.1})), two = (t: number, w = 1.5): Light[] => Y.map((y): Light => ({t, y, w, h: 1.75, cols: 2, edge: 0.1})), top = (t: number, w: number, cols = 2): Light => ({t, y: T, w, h: 1.6, cols, edge: 0.1}), loggia: Light[] = [4.05, 6.85, 9.7].flatMap(y => [{t: 1.1, y, w: 1.0, h: 2.1, bars: [0.9]}, {t: 2.9, y: y + 0.6, w: 2.0, h: 1.5, cols: 2}] as Light[]);
  const back = [...two(1.8), top(1.8, 1.5)], up: Record<number, Light[]> = {0: [...two(1.4, 1.3), top(1.4, 1.3), ...two(3.4, 1.3), top(3.4, 1.3)], 1: [...n(0.65), top(0.65, 0.85, 1), ...[6.3, 9.25, 12.0].map((y): Light => ({t: 3.65, y, w: 0.7, h: 0.62})), ...n(6.2), top(5.9, 1.65)], 3: [...two(0.95, 1.4), top(0.95, 1.4)], 5: loggia, 7: [...n(0.6, 0.8), top(1.4, 2.2, 3), ...n(3.3, 0.95), ...two(5.2, 1.6), ...n(8.15), top(7.3, 2.3, 3)], 9: loggia, 11: [...two(0.95, 1.4), top(0.95, 1.4)], 13: [...two(2), top(2, 1.5), ...two(5), top(5, 1.5), ...two(8), top(8, 1.5)], 14: [...two(3), top(3, 1.5), ...two(8), top(8, 1.5)], 16: [2, 5.5, 9, 12.5, 15].flatMap(t => [...two(t), top(t, 1.5)]), 19: back};
  const shop: Partial<Light> = {frame: 'green', shop: true, edge: 0.09}, low: Record<number, Light[]> = {1: [span(0.9, 1.7, 0.25, 2.5, {back: 'stone'}), span(2.1, 4.9, 0.45, 2.82, {cols: 2, bars: [1.55, 2.2], shop: true})], 5: [span(0.2, 4.5, 0.3, 2.5, {...shop, cols: 4})], 7: [span(0.3, 4.0, 0.3, 2.5, {...shop, cols: 4}), span(4.6, 8.5, 0.3, 2.9, {frame: 'bronze', back: 'bronze', cols: 3})], 9: [span(0.8, 3.8, 0.3, 2.4, {frame: 'bronze', cols: 3})], 13: [span(0.6, 3.2, 0.4, 2.5, {cols: 2, frame: 'blue', shop: true}), span(4.2, 6.8, 0.4, 2.5, {cols: 2, frame: 'blue', shop: true})]};
  tier(b, G, ring, 0, 3.42, 'brick', low); const u = tier(b, G, ring, 3.42, H, 'brick', up), len = ring.map((p, i) => Math.hypot(ring[(i + 1) % 20][0] - p[0], ring[(i + 1) % 20][1] - p[1]));
  for (const i of [0, 1, 2, 3, 7, 11, 12, 13]) { slab(b, u[i].f, len[i] / 2, 3.44, len[i], 0.2, 0.12, 'stone'); slab(b, u[i].f, len[i] / 2, H - 0.12, len[i], 0.14, 0.07, 'bronze'); }
  for (const i of [3, 7, 11]) for (const l of up[i].filter(l => l.y === T)) slab(b, u[i].f, l.t, T + 1.62, l.w, 0.32, 0.06, 'stone'); for (const l of [...up[1], ...up[7]]) if (l.y < T && l.h > 1) slab(b, u[l.t > 0 && up[1].includes(l) ? 1 : 7].f, l.t, l.y + l.h + 0.01, l.w, 0.12, 0.08, 'stone');
  for (const i of [5, 9]) for (const y of [3.75, 6.55, 9.4]) { slab(b, u[i].f, len[i] / 2, y, len[i] - 0.02, 0.2, 1.75, 'concrete'); for (const k of [0, 1]) slab(b, u[i].f, len[i] * (0.26 + k * 0.48), y + 0.3, len[i] * 0.45, 0.85, 0.05, 'gold', 1.62); slab(b, u[i].f, len[i] / 2, y + 1.2, len[i] - 0.04, 0.07, 0.08, 'stone', 1.62); }
  extrude(b, {...G, A: (t: number, v: number) => G.A(t + 13.25, v + 1.9)} as Line, [[-0.02, 3.0], [-1.7, 2.35], [-1.7, 2.2], [-0.02, 2.85]], 'u', 0.05, 8.6, 'gold');
}
