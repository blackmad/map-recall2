/**
 * Fourteen workshops and offices on the Zeeburgerpad, all facing south to the path, each one table in plain-front-kit.ts:
 *  - west: the tyre workshop with offices above (0363100012185408), the white workshops (0363100012253675), the hall under murals
 *    (0363100012170523) and the food hall (0363100012180704);
 *  - midden: the red office tower (0363100012137509), two homes over shops under one canopy (0363100012079539), the timber yard
 *    (0363100012145112) and the white hall (0363100012180827);
 *  - oost: the boarded workshops (0363100012145071), the second red tower (0363100012135252), the arched hall (0363100012223443), the
 *    low white-framed shop (0363100012145195), the dark painted workshop (0363100012100086) and the gabled hall (0363100012078338).
 *
 * Plan and roof heights: BAG and 3DBAG. Fronts laid flat with front-photo.ts on city panoramas (CC BY 4.0) of 2017 to 2025. Heights in
 * the tables are the photo grid's; `sunk` takes off the step from the survey's ground to the pavement. Back walls, which no street sees,
 * are plain with a few windows. The murals are simplified to flat shapes in their own colours.
 */
import type {BuildingTools} from './cultural-builders';
import {wallLetters} from './houthavens-shell';
import {addPolys, slab, type Col, type FR, type P2} from './modern-front-kit';
import {solid} from './timber-front-kit';
import {each, frontFrame, plain, row, sunk, type Light} from './plain-front-kit';

const at = (dx: number, dz: number) => ([x, z]: P2): P2 => [x + dx, z + dz];
type Size = Omit<Light, 't' | 'y'>;
type Uv = ReturnType<typeof frontFrame>['G'];
/** A body with the same outline all along `u` or `v`: `outline` in (across, height), from `from` to `to`. */
function extrude(b: BuildingTools, G: Uv, outline: P2[], along: 'u' | 'v', from: number, to: number, c: Col) {
  const ring = (s: number) => outline.map(([q, y]): [number, number, number] => { const p = along === 'u' ? G.A(s, q) : G.A(q, s); return [p[0], y, p[1]]; });
  solid(b, ring(from), ring(to), c);
}
/** A flat painted shape on a wall. */
const paint = (b: BuildingTools, F: FR, pts: P2[], c: Col, out: number) => addPolys(b, F.f, [{pts: pts.map(([t, y]) => [t, y, out])}], c);
const disc = (t: number, y: number, r: number, n = 18, ry = r): P2[] => Array.from({length: n}, (_, i) => [t + r * Math.cos(i * 2 * Math.PI / n), y + ry * Math.sin(i * 2 * Math.PI / n)]);
const box = (t0: number, t1: number, y0: number, y1: number): P2[] => [[t0, y0], [t1, y0], [t1, y1], [t0, y1]];
const span = (t0: number, t1: number, y: number, h: number, o: Partial<Light> = {}): Light => ({t: (t0 + t1) / 2, w: t1 - t0, y, h, ...o});

function kwikFit(tools: BuildingTools) {
  const b = sunk(tools, 0.7), xs = Array.from({length: 12}, (_, i) => 3.9 + i * 3.72), posts = Array.from({length: 10}, (_, i) => 2.3 + i * 3.7), two: Size = {w: 2.75, h: 1.45, at: [1.38], edge: 0.1};
  const v = plain(b, {a: [-36.4, 12.27], c: [12.46, 11.75], depth: 20.5, top: 12.9, wall: 'brick', roofing: 'slate', roof: {kind: 'flat', edge: 'concrete', edgeH: 0.14},
    front: [...each(xs, [6.45, 10.08], two), span(0.05, 0.75, 5.3, 7, {bars: [1.4, 2.8, 4.9]}), span(0.1, 1.95, 0.72, 3.35, {bars: [0.8, 1.35, 1.9, 2.45], cols: 2, frame: 'concrete'}),
      ...posts.slice(0, 6).map((p, i): Light => i === 1 || i > 3 ? span(p + 0.35, p + 3.35, 0.72, 3.35, {depth: 0.5, back: 'bronze', frame: 'concrete'}) : span(p + 0.35, p + 3.35, 0.72, 3.35, {bars: [0.75, 1.3, 1.85, 2.4], cols: 3, frame: 'concrete'})),
      span(24.85, 27.85, 0.72, 3.35, {at: [1], bars: [2.1]}), span(28.55, 31.55, 0.72, 4.2, {at: [1.8], bars: [2.1, 3.3], frame: 'bronze'}), span(32.25, 35.2, 1.6, 3.3, {bars: [0.9, 2.4], frame: 'bronze'}),
      span(35.85, 42.6, 0.72, 4.25, {depth: 0.5, back: 'bronze', frame: 'brick', edge: 0.06})],
    back: row(3, 3.9, 12, [1.6, 6.45, 10.08], two), left: each([5, 10, 15], [6.45, 10.08], two), right: each([5, 10, 15], [6.45, 10.08], two),
    slabs: [...xs.slice(0, 11).map(t => [t + 1.86, 10.08, 0.9, 1.45, 0.04, 'stone'] as [number, number, number, number, number, Col]), ...posts.map(t => [t, 0.6, 0.62, 4.42, 0.05, 'stone'] as [number, number, number, number, number, Col]),
      ...[1.02, ...posts.slice(0, 7).map(p => p + 1.85)].map(t => [t, 4.1, 3.0 - (t < 2 ? 1.1 : 0), 0.88, 0.06, 'blue'] as [number, number, number, number, number, Col])]});
  for (const i of [0, 2, 4, 6]) { wallLetters(b, v.F.f, 'KwikFit', posts[i] + 1.7, 4.34, 0.42, 2.2, 'stone', 0.07, 0.05); paint(b, v.F, [[posts[i] + 2.95, 4.32], [posts[i] + 3.2, 4.54], [posts[i] + 2.95, 4.78]], 'gold', 0.1); }
  paint(b, v.F, disc(45.35, 2.85, 0.92), 'concrete', 0.04); paint(b, v.F, disc(45.35, 2.85, 0.76), 'blue', 0.08);
  // the gate and its blue-grey fence in the passage
  for (let t = 36.2; t < 42.4; t += 0.42) slab(b, v.F.f, t, 0.75, 0.06, 1.75, 0.05, 'concrete', -0.2);
  v.G.prism(b, [[22.7, 2.2], [36.1, 2.2], [36.1, 19], [22.7, 19]], 12.85, 15.6, 'concrete', 'slate');
}

function whiteWorkshops(tools: BuildingTools) {
  const b = sunk(tools, 0.5), P = at(23.812, -0.92), roof = {kind: 'flat', edge: 'stone', edgeH: 0.3} as const;
  const l = plain(b, {a: P([-11.35, 12.71]), c: P([0.2, 12.6]), depth: 19.4, top: 4.25, wall: 'stone', roofing: 'slate', roof,
    front: [span(2.0, 5.3, 0.55, 2.6, {back: 'sandstone', frame: 'concrete', bars: [0.6, 1.2, 1.8]}), span(6.05, 9.7, 0.55, 3.15, {back: 'sandstone', frame: 'concrete', cols: 2}), span(10.2, 11.3, 0.55, 2.35, {back: 'sandstone', frame: 'concrete'})], back: row(2.5, 3, 3, [1.8], {w: 1.6, h: 1.1})});
  slab(b, l.F.f, 9.95, 3.1, 0.22, 0.75, 0.16, 'red');
  plain(b, {a: P([0.24, 12.6]), c: P([10.58, 12.48]), depth: 22, top: 4.3, wall: 'stone', roofing: 'slate', roof,
    front: [span(0.45, 3.75, 0.55, 2.75, {depth: 0.5, back: 'bronze', frame: 'concrete'}), span(4.45, 5.4, 0.55, 2.1, {back: 'blue', frame: 'blue'}), span(5.85, 7.8, 1.65, 0.9, {cols: 2}), span(8.65, 9.8, 0.55, 2.0, {frame: 'bronze', depth: 0.3})], back: row(2, 3, 3, [1.8], {w: 1.6, h: 1.1}),
    slabs: [[5.15, 3.3, 10.3, 1.0, 0.18, 'stone'], [4.1, 0.5, 0.6, 0.6, 0.04, 'blue'], [7.0, 0.5, 3.1, 0.6, 0.04, 'blue'], [10.05, 0.5, 0.4, 0.6, 0.04, 'blue'], [8.2, 1.7, 0.5, 0.7, 0.04, 'blue']]});
  // the raised roof lights of both
  l.G.prism(b, [[2.4, 8.2], [18.8, 8.2], [18.8, 12.2], [2.4, 12.2]], 4.2, 5.75, 'concrete', 'slate');
}

function muralHall(tools: BuildingTools) {
  const b = sunk(tools, 0.8), P = at(-65.528, 7.16);
  const {F} = plain(b, {a: P([-11, 5.58]), c: P([9.12, 5.38]), depth: 20.9, top: 5.3, wall: 'stone', roofing: 'slate', front: [], back: row(2.5, 3.6, 5, [2.6], {w: 2.2, h: 1.1, cols: 3}), slabs: [[10.06, 4.98, 20.4, 0.5, 0.35, 'concrete']]});
  const p = (pts: P2[], c: Col, out = 0.04) => paint(b, F, pts, c, out), scrawl = (t: number, y: number, w: number, h: number, n: number, c: Col, out: number) => { for (let i = 0; i < n; i++) { const x = t + (i + 0.5) * w / n, d = i % 2 ? 0.12 : -0.12; p([[x - w / n * 0.46, y + h * (0.12 + d)], [x + w / n * 0.4, y + h * (0.02 - d)], [x + w / n * 0.5, y + h * (0.86 - d)], [x - w / n * 0.36, y + h * (0.98 + d)]], c, out); } };
  p([[0.05, 0.82], [1.5, 0.82], [0.9, 2.3], [0.05, 2.6]], 'green'); p([[3.9, 3.7], [5.4, 3.2], [5.6, 4.95], [4.0, 4.95]], 'green'); p(box(19.5, 20.05, 2.9, 4.95), 'green'); p(box(19.4, 20.05, 0.82, 2.8), 'blue');
  p([[0.05, 3.0], [3.6, 3.75], [3.8, 4.95], [0.35, 4.95]], 'red'); scrawl(0.5, 3.45, 2.9, 1.25, 5, 'stone', 0.085);
  p([[1.1, 1.75], [4.6, 2.7], [4.75, 3.5], [1.25, 2.55]], 'blue'); for (let i = 0; i < 6; i++) p([[1.5 + i * 0.52, 2.02 + i * 0.142], [1.8 + i * 0.52, 2.1 + i * 0.142], [1.85 + i * 0.52, 2.5 + i * 0.142], [1.55 + i * 0.52, 2.42 + i * 0.142]], 'stone', 0.085);
  p(box(4.1, 5.5, 3.25, 3.6), 'red', 0.085);
  p([[5.9, 3.35], [9.2, 3.35], [9.3, 4.35], [8.9, 4.8], [6.2, 4.8], [5.8, 4.35]], 'gold'); p(box(6.0, 9.1, 4.0, 4.5), 'blue', 0.085); for (let i = 0; i < 5; i++) p(box(6.15 + i * 0.6, 6.6 + i * 0.6, 4.06, 4.44), 'stone', 0.13);
  p([[11.3, 3.5], [14.0, 2.85], [14.4, 4.2], [11.6, 4.85]], 'pink'); for (let i = 0; i < 4; i++) p([[11.75 + i * 0.62, 3.55 - i * 0.15], [11.85 + i * 0.62, 3.53 - i * 0.15], [12.1 + i * 0.62, 4.6 - i * 0.15], [12.0 + i * 0.62, 4.62 - i * 0.15]], 'bronze', 0.085);
  p(box(15.1, 19.2, 3.1, 4.95), 'bronze'); scrawl(15.3, 3.4, 3.7, 1.35, 5, 'stone', 0.085);
  p(box(5.1, 9.2, 0.82, 2.95), 'bronze'); scrawl(5.3, 1.05, 3.7, 1.6, 6, 'blue', 0.085); scrawl(5.5, 1.3, 3.2, 0.95, 6, 'stone', 0.13);
  p([[9.6, 0.82], [14.1, 0.82], [14.4, 2.4], [10.0, 2.85]], 'gold'); ([[10.6, 1.4, 0.4, 'blue'], [11.7, 2.0, 0.45, 'ochre'], [12.7, 1.25, 0.35, 'stone'], [13.4, 1.9, 0.4, 'blue'], [11.5, 1.2, 0.26, 'red']] as [number, number, number, Col][]).forEach(([t, y, r, c]) => p(disc(t, y, r, 10), c, 0.085));
  for (const [t, y] of [[14.65, 2.1], [15.0, 1.25]]) { p(disc(t, y, 0.36, 12), 'bronze', 0.085); p(disc(t, y, 0.18, 10), 'stone', 0.13); }
  p(box(15.4, 19.2, 0.9, 2.85), 'bronze'); scrawl(15.6, 1.25, 3.4, 1.3, 5, 'ochre', 0.085); scrawl(15.75, 1.5, 3.1, 0.7, 5, 'gold', 0.13);
  // the round dish hung on the wall
  const dish = (r: number, out: number): [number, number, number][] => disc(10.05, 4.0, r).map(([t, y]) => [F.f.origin[0] + F.f.tangent[0] * t + F.f.n[0] * out, y, F.f.origin[1] + F.f.tangent[1] * t + F.f.n[1] * out]);
  solid(b, dish(0.98, 0.02), dish(0.98, 0.26), 'blue'); solid(b, dish(0.88, 0.265), dish(0.7, 0.32), 'stone'); solid(b, dish(0.2, 0.33), dish(0.1, 0.5), 'concrete');
}

function foodHall(tools: BuildingTools) {
  const b = sunk(tools, 0.75), P = at(-117.302, 2.469), a = P([-15.5, 10.7]), c = P([15.1, 10.48]);
  const v = plain(b, {a, c, depth: 1.5, top: 5.2, wall: 'bronze', roofing: 'slate', roof: {kind: 'flat', edge: 'bronze', edgeH: 0.25},
    front: [span(0.75, 2.75, 0.95, 3.65, {cols: 2, bars: [2.7]}), span(2.85, 4.85, 0.95, 3.65, {cols: 2, bars: [2.7]}), span(12.5, 15.4, 0.78, 3.5, {cols: 3, bars: [2.65], frame: 'concrete'}), span(15.5, 18.4, 0.78, 3.5, {cols: 3, bars: [2.65], frame: 'concrete'}), span(19.5, 22.75, 1.0, 3.6, {cols: 4, bars: [2.5]}), span(23.4, 26.4, 1.0, 3.6, {cols: 3, bars: [2.5]}), span(27.0, 30.0, 1.0, 3.6, {cols: 3, bars: [2.5]})],
    slabs: [[0.35, 0.6, 0.65, 4.3, 0.08, 'pink'], [5.75, 0.6, 1.6, 4.3, 0.08, 'pink'], ...[6.8, 11.15, 19.1, 23.1].map(t => [t, 0.6, 0.26, 4.4, 0.12, 'gold'] as [number, number, number, number, number, Col]), [9.3, 3.55, 0.65, 0.85, 0.05, 'sandstone'], [8.7, 2.65, 3.6, 0.12, 0.1, 'concrete']]});
  wallLetters(b, v.F.f, 'Foodhal', 9.2, 2.95, 0.36, 1.7, 'stone', 0.03, 0.05);
  // the hall behind: one long grey roof, its east end shorter
  extrude(b, v.G, [[1.53, 0], [1.53, 6.35], [10.1, 9.85], [19.9, 6.0], [19.9, 0]], 'u', 0.02, 26.1, 'concrete');
  extrude(b, v.G, [[1.53, 0], [1.53, 6.35], [10.1, 9.85], [15.0, 7.95], [15.0, 0]], 'u', 26.13, 30.55, 'concrete');
  for (const [t, h, w] of [[9.6, 1.1, 0.3], [12.2, 1, 0.22], [17.6, 1.1, 0.2]]) { const q = v.G.A(t, 0.8); b.box(q[0], 5.2, q[1], w, h, w, 'sandstone'); }
  const g: Size = {w: 2.6, h: 3.6, cols: 3, bars: [2.6], frame: 'concrete', edge: 0.12, bar: 0.1};
  plain(b, {a: P([-21.46, 10.86]), c: P([-15.55, 10.76]), depth: 15.9, top: 5.1, wall: 'concrete', roofing: 'slate', roof: {kind: 'flat', edge: 'concrete', edgeH: 0.2}, front: each([1.52, 4.36], [1.0], g), left: row(1.7, 3.1, 5, [1.0], g)});
}
export function buildZeeburgerpadWest(b: BuildingTools) { kwikFit(b); whiteWorkshops(b); muralHall(b); foodHall(b); }

/** The red-brown office towers of one design: `L` metres of wall in panels, glass bands with a fin every 0.65 m. */
const RED = {wall: 'red', roofing: 'slate', roof: {kind: 'flat', edge: 'pink', edgeH: 0.16}} as const;
const fins = (t0: number, t1: number, y: number, h: number): Light => span(t0, t1, y, h, {cols: Math.round((t1 - t0) / 0.65), frame: 'pink', edge: 0.08, bar: 0.09, depth: 0.16});
const slot = {w: 2.7, h: 1.38, bars: [0.45], frame: 'pink', edge: 0.12, depth: 0.2} as const;
const joints = (L: number, ys: number[]) => ys.map(y => [L / 2, y, L - 0.1, 0.05, 0.04, 'pink'] as [number, number, number, number, number, Col]);

function towerWest(tools: BuildingTools) {
  const b = sunk(tools, 0.35), f = (t: number): P2 => [-17.09 + t, 10.37], back = row(3, 4, 4, [2.2, 8, 11.4], slot);
  plain(b, {...RED, a: f(0), c: f(20.35), depth: 20.8, top: 14, front: [...[7.1, 10.35].flatMap(y => [fins(0.35, 10.25, y, 2.55), fins(10.35, 20.2, y, 2.55)]), ...each([7.75, 11.35, 15.15, 18.75], [2.2], {w: 2.4, h: 2.4, at: [0.6, 1.8], frame: 'pink', edge: 0.12}), span(0.15, 4.0, 0.38, 5.5, {depth: 0.5, back: 'bronze', frame: 'red'})], back, left: each([4, 9, 14], [8, 11.4], slot),
    slabs: [[10.2, 13.2, 20.2, 0.05, 0.04, 'pink'], [12.2, 6.1, 16, 0.05, 0.04, 'pink'], ...[7.75, 11.35, 15.15, 18.75].map(t => [t, 0.5, 2.5, 0.75, 0.04, 'pink'] as [number, number, number, number, number, Col])]});
  plain(b, {...RED, a: f(20.4), c: f(34.63), depth: 20.8, skew: [0, 1.85], top: 21, front: [fins(0.15, 5.5, 9.75, 3.2), fins(0.15, 5.5, 2.2, 7.4), fins(5.75, 14.1, 2.2, 3.7), {...slot, t: 9.6, y: 8}, {...slot, t: 9.6, y: 11.35}], back: row(3, 4, 3, [2.2, 8, 11.4, 15.5], slot), left: [span(1.2, 6.2, 14.6, 5.4, {cols: 8, bars: [2.6], frame: 'pink'}), span(6.4, 11.4, 14.6, 5.4, {cols: 8, bars: [2.6], frame: 'pink'})], right: each([4, 9, 14], [8, 11.4, 15.5], slot), slabs: joints(14.2, [13.7, 17.1])});
}
function towerEast(tools: BuildingTools) {
  const b = sunk(tools, 0.5), P = at(-36.283, -2.861), f = (t: number): P2 => P([-17.51 + t, 11.48]);
  plain(b, {...RED, a: f(0), c: f(16.15), depth: 20.8, skew: [-1.8, 0], top: 20.6, front: [fins(8.4, 15.9, 14.3, 1.75), fins(8.4, 15.9, 16.85, 1.75), fins(0.25, 4.0, 2.2, 3.7), fins(4.2, 16.0, 2.2, 3.7), {...slot, t: 6.2, y: 7.95}, {...slot, t: 6.2, y: 11.3}, {...slot, t: 13.6, y: 7.95}, {...slot, t: 13.6, y: 11.3}], back: row(3, 4, 3, [2.2, 8, 11.4, 15.5], slot), left: each([4, 9, 14], [8, 11.4, 15.5], slot), right: [span(9.4, 14.4, 14.6, 5.2, {cols: 8, bars: [2.6], frame: 'pink'}), span(14.6, 19.6, 14.6, 5.2, {cols: 8, bars: [2.6], frame: 'pink'})], slabs: joints(16.1, [6.9, 10.4, 13.7, 19.4])});
  plain(b, {...RED, a: f(16.2), c: f(35.78), depth: 20.8, top: 13.95, front: [...each([17.35, 21.0, 24.7, 28.3, 31.9].map(t => t - 16.2), [7.95, 11.3], slot), fins(0.15, 13.0, 2.2, 3.7), span(14.6, 18.1, 0.55, 5.4, {depth: 0.5, back: 'bronze', frame: 'red'})], back: row(3, 4, 4, [2.2, 8, 11.4], slot), right: each([4, 9, 14], [8, 11.4], slot), slabs: joints(19.5, [6.9, 10.4, 13.3])});
}

function canopyHomes(tools: BuildingTools) {
  const b = sunk(tools, 0.8), P = at(-38.28, 3.117), a = P([-7.15, 9.14]), c = P([7.32, 9.02]);
  const v = plain(b, {a, c, depth: 11.6, top: 10.35, wall: 'brick', roofing: 'slate',
    front: [span(0.5, 3.6, 5.75, 2.05, {at: [2.1], edge: 0.12}), span(5.5, 6.75, 5.75, 1.6, {edge: 0.14}), span(7.25, 8.5, 5.75, 1.6, {edge: 0.14}), span(10.35, 13.25, 5.75, 2.05, {at: [0.85], edge: 0.12}),
      span(2.0, 3.6, 8.45, 1.1, {cols: 2}), span(5.3, 6.25, 8.45, 1.05), span(7.5, 8.75, 8.45, 1.35), span(10.2, 12.2, 8.45, 1.35, {cols: 2}),
      span(0.8, 3.65, 0.83, 3.25, {depth: 0.5, back: 'bronze', bars: [2.55], frame: 'concrete'}), span(5.7, 6.75, 0.83, 3.1, {bars: [2.25], frame: 'bronze', depth: 0.3}), span(7.35, 8.4, 0.83, 3.1, {bars: [2.25], frame: 'bronze', depth: 0.3}), span(10.4, 11.2, 1.25, 2.1), span(11.3, 12.2, 0.83, 2.55), span(12.3, 13.2, 1.25, 2.1)],
    back: row(2, 3.4, 4, [5.75, 8.45], {w: 1.5, h: 1.35, cols: 2}), left: each([4, 8], [5.75], {w: 1.2, h: 1.4}), right: each([4, 8], [5.75], {w: 1.2, h: 1.4}),
    slabs: [[3.55, 4.32, 7.0, 0.72, 0.14, 'stone'], [10.85, 4.32, 7.1, 0.72, 0.14, 'blue'], [5.35, 0.6, 0.55, 3.7, 0.1, 'stone'], [7.05, 0.6, 0.5, 3.7, 0.1, 'stone'], [8.75, 0.6, 0.55, 3.7, 0.1, 'stone']],
    pipes: [[7.05, 'stone']], balconies: [{t0: 0.02, w: 14.4, d: 1.05, y: 8.25, slab: 'sandstone', rail: 'bronze'}]});
  wallLetters(b, v.F.f, 'AMBIANCE ZONWERING', 10.85, 4.62, 0.27, 5.2, 'stone', 0.15, 0.04);
  // the wall rises to the canopy, which leans out over the balcony; the orange awning
  extrude(b, v.G, [[0, 10.37], [0, 11.1], [11.5, 10.4], [11.5, 10.37]], 'u', 0, 14.47, 'brick');
  extrude(b, v.G, [[-1.5, 11.25], [-1.5, 11.5], [11.6, 10.65], [11.6, 10.45]], 'u', -0.35, 14.82, 'sandstone');
  extrude(b, v.G, [[-1.2, 3.35], [-1.2, 3.6], [-0.03, 4.25], [-0.03, 4.05]], 'u', 9.6, 14.4, 'ochre');
  v.G.prism(b, [[6.4, 11.65], [14.3, 11.65], [14.3, 21.9], [6.4, 21.9]], 0, 7.7, 'brick', 'slate'); v.G.prism(b, [[-0.2, 11.65], [6.35, 11.65], [6.35, 21.7], [-0.2, 21.7]], 0, 4.8, 'brick', 'slate');
}

function timberYard(tools: BuildingTools) {
  const b = sunk(tools, 0.3), P = at(-113.283, 8.672), blue: Partial<Light> = {frame: 'blue', edge: 0.14};
  const v = plain(b, {a: P([-32, 4.65]), c: P([3.9, 4.22]), depth: 19.9, top: 7.6, wall: 'concrete', roofing: 'slate', roof: {kind: 'pitched', ridge: 9.5, c: 'slate', over: 0.12, gutter: 'bronze'}, foot: {h: 1.12, c: 'sandstone'},
    front: [span(11.9, 17.2, 0.33, 4.4, {depth: 0.5, frame: 'blue', back: 'bronze', edge: 0.12}), span(19.1, 20.9, 1.3, 1.2, {...blue, at: [1.0]}), span(25.4, 26.9, 1.75, 0.8, blue), span(28.1, 30.1, 1.3, 1.2, {...blue, cols: 2}), span(26.0, 27.4, 4.65, 1.55, {frame: 'sandstone', edge: 0.12, back: 'stone'})],
    back: row(4, 7, 5, [2], {w: 3, h: 2}), slabs: [[14.4, 5.1, 6.1, 2.3, 0.14, 'stone'], [7.55, 2.85, 3.5, 3.65, 0.12, 'stone'], [1.75, 3.8, 3.1, 2.5, 0.12, 'green'], [34.0, 2.85, 3.7, 3.75, 0.12, 'stone'], [18.35, 1.25, 0.85, 1.35, 0.08, 'blue']]});
  wallLetters(b, v.F.f, 'PontMeyer', 13.6, 5.95, 0.72, 4.0, 'bronze', 0.15, 0.05); paint(b, v.F, [[16.2, 6.1], [16.65, 5.85], [17.1, 6.1], [17.1, 6.65], [16.65, 6.9], [16.2, 6.65]], 'blue', 0.18);
  wallLetters(b, v.F.f, 'BESTEL', 7.2, 5.6, 0.42, 1.9, 'bronze', 0.13, 0.04); wallLetters(b, v.F.f, '24', 6.65, 4.15, 1.05, 1.4, 'green', 0.13, 0.04); wallLetters(b, v.F.f, '7', 8.7, 4.15, 1.05, 0.8, 'green', 0.13, 0.04); paint(b, v.F, [[7.62, 4.1], [7.78, 4.1], [8.16, 5.25], [8.0, 5.25]], 'green', 0.17); paint(b, v.F, box(6.2, 8.9, 3.4, 3.8), 'bronze', 0.17);
  paint(b, v.F, box(32.35, 34.4, 3.4, 4.6), 'green', 0.17); paint(b, v.F, disc(34.7, 5.4, 0.62, 14), 'ochre', 0.17); paint(b, v.F, [[33.9, 2.95], [35.7, 2.95], [35.4, 4.8], [34.1, 4.8]], 'bronze', 0.21);
  for (let t = 0.45; t < 35.8; t += 0.9) if (!((t > 5.6 && t < 9.5) || (t > 11 && t < 17.7) || (t > 18.8 && t < 21.1) || (t > 25.2 && t < 30.3) || t > 31.9 || t < 3.5)) slab(b, v.F.f, t, 1.14, 0.09, 6.35, 0.045, 'concrete');
  v.G.prism(b, [[35.95, 0.05], [40.4, 0.1], [44, 10], [47.7, 19.8], [35.95, 19.9]], 0, 6.2, 'ochre', 'slate');
}

function whiteHall(tools: BuildingTools) {
  const b = sunk(tools, 0.7), P = at(-167.206, -0.234), vents = [7, 10, 15.8, 18.8];
  const v = plain(b, {a: P([-12.25, 13.96]), c: P([11.75, 13.68]), depth: 20.3, top: 5.3, wall: 'stone', roofing: 'slate', foot: {h: 1.2, c: 'bronze'},
    front: [span(0.75, 4.45, 0.73, 3.85, {back: 'sandstone', frame: 'bronze', bars: [0.75, 1.5, 2.25, 3.0], edge: 0.14}), span(12.45, 13.35, 0.73, 2.2, {back: 'sandstone', frame: 'stone'})], back: row(3, 4.5, 5, [2.4], {w: 2, h: 1.1, cols: 2}),
    slabs: [[12, 5.2, 24.3, 0.42, 0.3, 'bronze'], ...vents.flatMap(t => [[t, 3.6, 2.0, 0.3, 0.07, 'sandstone'], [t, 1.4, 2.0, 0.1, 0.09, 'sandstone']] as [number, number, number, number, number, Col][]), [21.9, 3.1, 1.2, 0.5, 0.06, 'sandstone'], [4.95, 3.5, 0.12, 1.1, 0.2, 'bronze']]});
  v.G.prism(b, [[22.95, 16.3], [28.7, 16.35], [28.7, 20.75], [22.95, 20.7]], 0, 7.3, 'concrete', 'slate');
}
export function buildZeeburgerpadMidden(b: BuildingTools) { towerWest(b); canopyHomes(b); timberYard(b); whiteHall(b); }

function boardedWorkshops(tools: BuildingTools) {
  const b = sunk(tools, 0.65), f = (t: number): P2 => [-17.43 + t, 8.88 - t * 0.0115], base = {depth: 19.9, top: 6.6, roofing: 'slate', roof: {kind: 'flat', edge: 'bronze', edgeH: 0.14}} as const, dark: Partial<Light> = {frame: 'bronze'};
  plain(b, {...base, a: f(0), c: f(15.1), wall: 'stone', foot: {h: 1.55, c: 'bronze'}, back: row(2.5, 3.4, 4, [2], {w: 1.8, h: 1.2}), left: each([4, 9, 14], [4.4], {w: 2, h: 1.1}),
    front: [span(0.3, 7.45, 4.8, 1.05, {...dark, at: [2, 3.1, 4.15, 5.5]}), span(0.3, 7.45, 1.6, 1.65, {...dark, at: [1.4, 2.8, 4.3, 5.8]}), span(8.5, 10.0, 0.68, 5.1, {...dark, bars: [2.1, 3.5], at: [0.9]}), span(11.0, 14.95, 0.68, 4.3, {...dark, depth: 0.5, back: 'bronze'})]});
  const w = plain(b, {...base, a: f(15.14), c: f(32.05), wall: 'ochre', foot: {h: 1.5, c: 'bronze'}, back: row(2.5, 3.4, 4, [2], {w: 1.8, h: 1.2}), right: each([4, 9, 14], [4.4], {w: 2, h: 1.1}),
    front: [span(1.05, 2.6, 0.68, 5.15, {frame: 'gold', cols: 3, bars: [0.9, 2.1, 3.1, 4.1], edge: 0.1, bar: 0.1}), span(3.6, 10.6, 4.8, 1.05, {...dark, cols: 7}), span(3.6, 10.6, 1.8, 1.45, {...dark, at: [2.2, 3.2, 4.3, 5.4]}), span(11.8, 15.1, 0.68, 4.25, {...dark, depth: 0.5, back: 'bronze'})],
    slabs: [[13.45, 3.5, 3.4, 1.45, 0.05, 'sandstone']]});
  slab(b, w.F.f, 1.83, 2.85, 1.3, 0.85, 0.05, 'brick', -0.1); slab(b, w.F.f, 1.83, 0.78, 1.3, 0.72, 0.05, 'brick', -0.1);
  for (let t = 0.4; t < 16.8; t += 0.8) if (!(t > 0.9 && t < 2.8)) slab(b, w.F.f, t, 5.95, 0.05, 0.5, 0.04, 'bronze');
}

function archHall(tools: BuildingTools) {
  const b = sunk(tools, 0.6), P = at(28.528, -1.938), {G} = frontFrame(P([-5.45, 10.01]), P([5.59, 9.84]));
  const arch: P2[] = [[0, 0], [0, 1.6], ...Array.from({length: 15}, (_, i): P2 => { const g = Math.PI * (1 - (i + 1) / 16); return [5.5 + 5.5 * Math.cos(g), 1.6 + 4.4 * Math.sin(g)]; }), [11, 1.6], [11, 0]];
  extrude(b, G, arch, 'v', 0, 19.9, 'greyBrick');
  const F = G.fr([0, 0], [11, 0]), top = (t: number) => { for (let i = 1; i + 1 < arch.length; i++) if (t <= arch[i + 1][0]) { const [p, q] = [arch[i], arch[i + 1]]; return p[1] + (q[1] - p[1]) * (t - p[0]) / Math.max(q[0] - p[0], 0.01); } return 1.6; };
  // the front's upright ribs and the tall sliding doors
  for (let t = 0.6; t < 10.9; t += 0.7) slab(b, F.f, t, 0.62, 0.08, top(t) - 0.85, 0.04, 'bronze');
  slab(b, F.f, 5.5, 4.2, 4.6, 0.16, 0.12, 'bronze');
}

function whiteFramedShop(tools: BuildingTools) {
  const b = sunk(tools, 0.6), P = at(77.82, -3.847), strip = {bars: [0.95], edge: 0.1, bar: 0.09};
  plain(b, {a: P([-17.39, 11.99]), c: P([17.57, 11.64]), depth: 22.2, top: 4.6, wall: 'concrete', roofing: 'slate',
    front: [...([[0.15, 4.2], [4.6, 9.2], [9.85, 14.5], [25.5, 30.5], [31.3, 34.8]] as P2[]).map(([p, q]) => span(p, q, 1.5, 1.85, {...strip, cols: Math.round((q - p) / 0.92)})), span(14.95, 16.9, 0.63, 2.75, {...strip, cols: 3}), span(17.05, 19.75, 0.63, 2.75, {cols: 3, bars: [2.1], depth: 0.4}), span(20.4, 22.0, 0.63, 2.75, {...strip, cols: 2}), span(22.15, 24.9, 0.63, 2.75, {...strip, cols: 3})],
    back: row(3, 4.8, 7, [1.6], {w: 2.4, h: 1.1, cols: 2}), left: each([4, 9, 14], [1.6], {w: 2, h: 1.1}), right: each([4, 9, 14], [1.6], {w: 2, h: 1.1}),
    slabs: [[17.5, 3.55, 35.2, 1.32, 0.28, 'sandstone'], [20.05, 0.63, 0.28, 2.9, 0.1, 'stone'], ...[4.4, 9.5, 14.72, 25.2, 30.9].map(t => [t, 0.6, 0.18, 2.95, 0.08, 'stone'] as [number, number, number, number, number, Col])]});
}

function paintedWorkshop(tools: BuildingTools) {
  const b = sunk(tools, 0.65), P = at(124.206, -0.476);
  const v = plain(b, {a: P([-14.39, 8.09]), c: P([-2.42, 7.92]), depth: 10.8, top: 8.25, wall: 'greyBrick', roofing: 'slate', roof: {kind: 'flat', edge: 'bronze', edgeH: 0.18},
    front: [...each([1.55, 3.05], [6.05], {w: 0.95, h: 1.35, sill: 'bronze'}), span(4.1, 7.2, 6.1, 1.35, {cols: 3, sill: 'bronze'}), span(8.5, 11.1, 6.05, 1.35, {cols: 2, sill: 'bronze'}), span(4.05, 7.65, 0.68, 3.55, {depth: 0.5, back: 'bronze', frame: 'bronze'})], back: row(2, 3.6, 3, [6.05], {w: 1.6, h: 1.3, cols: 2}), left: each([3, 7], [6.05], {w: 1.2, h: 1.3}),
    slabs: [[9.85, 1.15, 2.7, 1.95, 0.05, 'concrete'], [5.65, 5.85, 3.3, 0.22, 0.3, 'bronze']]});
  v.G.prism(b, [[0, 10.85], [11.95, 10.85], [11.95, 21.95], [0, 21.95]], 0, 5, 'greyBrick', 'slate');
  const w = plain(b, {a: P([-2.36, 7.92]), c: P([6.85, 7.77]), depth: 22, top: 5.2, wall: 'blue', roofing: 'slate', front: [span(4.05, 7.05, 0.68, 3.55, {depth: 0.5, back: 'bronze', frame: 'blue'})], back: each([2.5, 6.5], [1.8], {w: 1.8, h: 1.1}), slabs: [[4.6, 4.3, 9.2, 0.95, 0.12, 'blue'], ...[0.5, 2.7, 7.5].map(t => [t, 0.66, 0.07, 3.6, 0.05, 'blue'] as [number, number, number, number, number, Col])]});
  w.G.prism(b, [[9.25, 8.05], [17.8, 8.1], [17.7, 22.1], [9.25, 22.1]], 0, 4.3, 'blue', 'slate');
}

function gabledHall(tools: BuildingTools) {
  const b = sunk(tools, 0.4), P = at(140.808, -0.793), low: P2 = P([-1.18, 8.12]);
  plain(b, {a: P([-5.36, 8.17]), c: [low[0] - 0.04, low[1]], depth: 8, top: 3.15, wall: 'stone', roofing: 'slate', roof: {kind: 'flat', edge: 'bronze', edgeH: 0.2}, front: [span(0.6, 3.5, 1.1, 1.75, {frame: 'concrete', edge: 0.12, cols: 2})], left: each([4], [1.1], {w: 2, h: 1.5})});
  const v = plain(b, {a: low, c: P([9.23, 7.97]), depth: 20.2, top: 4.4, wall: 'brick', roofing: 'slate', foot: {h: 3.2, c: 'green'}, roof: {kind: 'pitched', ridge: 6.25, c: 'slate', over: 0.25, across: true},
    front: [span(0.75, 2.6, 0.43, 2.3, {cols: 2, bars: [0.85]}), span(3.85, 6.9, 1.05, 1.8, {cols: 2, bars: [0.5], edge: 0.12}), span(8.25, 9.7, 1.05, 1.75, {bars: [0.5], edge: 0.12})], back: each([3, 7], [1.4], {w: 1.8, h: 1.4, cols: 2}), right: each([4, 9, 14], [1.4], {w: 1.8, h: 1.4, cols: 2})});
  slab(b, v.F.f, 5.38, 1.15, 2.75, 0.4, 0.05, 'gold', -0.1);
  for (let t = 0.6; t < 10.2; t += 0.75) slab(b, v.F.f, t, 3.24, 0.06, 1.1 + (1 - Math.abs(t - 5.2) / 5.2) * 1.6, 0.04, 'brick');
}
export function buildZeeburgerpadOost(b: BuildingTools) { boardedWorkshops(b); towerEast(b); archHall(b); whiteFramedShop(b); paintedWorkshop(b); gabledHall(b); }
