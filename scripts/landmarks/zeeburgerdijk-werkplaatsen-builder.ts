/**
 * Zeeburgerdijk 213 and the workshops beside it, one closed front of 108 m: the Salvation Army building (pand 0363100012163232, BAG
 * 1962) in brown brick with white window bands, and the workshops (0363100012120182, BAG 1963), nine bays in a pale concrete frame
 * with murals over the lower windows.
 *
 * Plan and roof heights: BAG and 3DBAG, moved to the pavement (about NAP 1.6 m). Fronts laid flat with front-photo.ts on city
 * panoramas (CC BY 4.0): TMX7316010203-002017_pano_0000_000525 and TMX7316010203-001008_pano_0012_000102 (bare trees),
 * recording_2025-06-16_08-26-12_00875, _00878 and _00889 (what is there now, the murals); water side
 * TMX7316010203-001984_pano_0000_000062 and _000067. The murals are simplified to flat shapes in their own colours.
 */
import type {BuildingTools} from './cultural-builders';
import {addPolys, band, face, flushFaces, opening, pipe, planFrame, resetFaces, slab, type Col, type Face, type P2} from './modern-front-kit';
import type {Frame3} from './gallery-block-kit';

/** Window with a pale frame; `at` = mullions from the left. */
const win = (b: BuildingTools, F: Face, t: number, y: number, w: number, h: number, at: number[] = [], bars: number[] = [], sill: Col | false = 'stone') =>
  opening(b, F, t, y, w, h, {depth: 0.14, frame: 'frame', edge: 0.08, bar: 0.08, colsAt: at, bars, sill});
const frameOn = (a: P2, c: P2) => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]), U: P2 = [(c[0] - a[0]) / L, (c[1] - a[1]) / L]; return {G: planFrame(a, U, [U[1], -U[0]]), L}; };
/** Closed box: the four faces (viewer's left to right: path, east, water, west), roof and floor. */
function box(b: BuildingTools, G: Frame3, u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, c: Col): Face[] {
  const R: P2[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  G.capUp(b, R, y1, 'slate'); G.capDown(b, R, y0, c);
  return R.map((p, i) => face(G.fr(p, R[(i + 1) % 4]), y0, y1, c));
}
/** Pale roof edge round a box. */
const edge = (b: BuildingTools, F: Face[], y: number, h: number) => F.forEach(f => slab(b, f.f, f.len / 2, y - h + 0.06, f.len + 0.1, h, 0.12, 'stone', -0.06));

function army(b: BuildingTools) {
  const {G, L} = frameOn([-29.574, 9.569], [25.126, 9.466]);
  resetFaces();
  const front = box(b, G, 0, L, 0, 5.7, 0, 7.4, 'brick'), back = box(b, G, 0, L, 12.95, 20.25, 0, 10.5, 'brick');
  const west = box(b, G, 0.02, 2.9, 5.7, 12.95, 0, 6.9, 'brick'), low = box(b, G, 2.9, 42.9, 5.7, 12.95, 0, 4.45, 'brick'), east = box(b, G, 42.9, L - 0.02, 5.7, 12.95, 0, 7.36, 'brick');
  void low; void west; void east;
  const F = front[0];
  // twelve narrow bays: white hoods over the lower windows, white sills with a half-width vent box under the upper ones
  [2, 4.9, 7.95, 11, 14.05, 17, 19.95, 22.95, 25.95, 29, 32, 35.05].forEach((s, i) => {
    const flip = i % 2 ? 0.62 : 1.25;
    win(b, F, s, 5.22, 1.85, 0.95, [flip], [], false);
    slab(b, F.f, s, 5.04, 2.2, 0.14, 0.14, 'stone');
    opening(b, F, s + (i % 2 ? -0.4 : 0.4), 4.5, 1.15, 0.5, {depth: 0.1, frame: 'frame', edge: 0.08});
    if (i) win(b, F, s, 1.95, 1.9, 1.25, [flip]);
    else { win(b, F, 1.5, 1.95, 0.95, 1.25); opening(b, F, 2.6, 0.55, 0.95, 2.65, {depth: 0.15, frame: 'frame', back: 'green', edge: 0.07, bars: [2.05]}); }
    slab(b, F.f, s, 3.4, 2.2, 0.14, 0.2, 'stone');
  });
  // the wide windows at the east end, white panels under the lower ones
  [38.6, 41.5, 44.45, 47.45, 50.4, 53.35].forEach((s, i) => {
    win(b, F, s, 4.6, 1.95, 1.4, [i % 2 ? 0.55 : 1.4]); slab(b, F.f, s, 6.05, 2.05, 0.12, 0.08, 'stone');
    if (i > 1) { win(b, F, s, 1.7, 1.95, 1.35, [i % 2 ? 0.55 : 1.4], [], false); slab(b, F.f, s, 0.75, 1.95, 0.9, 0.06, 'white'); }
  });
  // entrance: dark box with a deep porch, the Salvation Army shield on it
  opening(b, F, 40.55, 0.06, 4.1, 3.0, {depth: 0.9, frame: 'bronze', edge: 0.08, cols: 4, bar: 0.08, bars: [2.3], reveal: 'bronze'});
  for (const [s, w] of [[37.7, 1.55], [42.95, 0.7]]) slab(b, F.f, s, 0, w, 4.1, 0.14, 'bronze');
  slab(b, F.f, 40.55, 3.08, 4.12, 1.02, 0.14, 'bronze');
  slab(b, F.f, 38.75, 0.1, 0.4, 2.5, 0.05, 'gold', -0.4);
  addPolys(b, F.f, [{pts: [[38.15, 3.5, 0.2], [38.4, 3.3, 0.2], [38.65, 3.5, 0.2], [38.65, 3.95, 0.2], [38.15, 3.95, 0.2]]}], 'red');
  slab(b, F.f, 40.1, 3.4, 0.5, 0.42, 0.05, 'stone', 0.14);
  for (const s of [18.45, 36.75]) pipe(b, F, s, 0, 7.2, 'stone');
  // water side
  const W = back[2];
  for (const [s, w] of [[5.2, 2.2], [8.05, 2.2], [10.95, 2.2], [13.75, 2.1], [1.8, 1.7]]) for (const y of [2.5, 5.35, 8.6]) win(b, W, s, y, w, y > 8 ? 1.15 : 1.4, [w * 0.5], [], y < 8 ? 'stone' : false);
  band(b, W, 0.1, 15.1, 7.35, 8.5, 0.16, 'stone');
  opening(b, W, 16.3, 2.4, 1.9, 7.6, {depth: 0.14, frame: 'frame', edge: 0.08, bar: 0.08, cols: 2, bars: [0.95, 1.9, 2.85, 3.8, 4.75, 5.7, 6.65]});
  [21.4, 24.2, 27.1, 30, 32.85, 35.8, 38.7, 41.65, 44.6, 47.4, 50.3].forEach((s, i) => { for (const y of [5.4, 8.6]) win(b, W, s, y, 1.85, 1.1, [i % 2 ? 0.7 : 1.15], [], false); });
  for (const s of [19, 52.95]) for (const y of [5.4, 8.6]) win(b, W, s, y, 0.7, 1.1, [], [], false);
  for (let i = 0; i < 12; i++) win(b, W, 19.9 + i * 2.9, 2.4, 1.7, 1.15, [0.85]);
  flushFaces(b);
  edge(b, front, 7.4, 0.16); edge(b, back, 10.5, 0.3);
}

function works(b: BuildingTools) {
  const {G, L} = frameOn([-83.316, 9.624], [-29.6, 9.522]);
  resetFaces();
  const front = box(b, G, 0, L, 0, 7.1, 0, 8.2, 'greyBrick'), back = box(b, G, 0, 48.3, 7.1, 19.9, 0, 5.05, 'greyBrick'), east = box(b, G, 48.3, L, 7.1, 19.9, 0, 8.18, 'greyBrick');
  const F = front[0], posts = [0.25, 5.85, 11.8, 17.75, 23.7, 29.65, 35.7, 41.75, 47.75, L - 0.25];
  for (let i = 0; i < 9; i++) {
    const a = posts[i] + 0.27, z = posts[i + 1] - 0.27, w = z - a, m = (a + z) / 2;
    if (i !== 6) win(b, F, m, 5.55, w, 1.98, [w * 0.27, w * 0.5, w * 0.64, w * 0.83], [0.55]);
    if (i > 1 && i < 6) {
      // workshop windows: steel lights over boarded, painted panes on a brick foot
      opening(b, F, m, 3.32, w, 0.8, {depth: 0.12, frame: 'frame', edge: 0.07, bar: 0.07, cols: 6});
      slab(b, F.f, m, 1.55, w, 1.72, 0.05, i < 4 ? 'sandstone' : i === 4 ? 'blue' : 'pink'); slab(b, F.f, m, 1.45, w, 0.1, 0.1, 'stone');
    }
  }
  // the bays that differ: shop door, gates, the tall stair window
  opening(b, F, 2.95, 0.9, 4.6, 3.25, {depth: 0.15, frame: 'frame', edge: 0.09, bar: 0.08, cols: 3, bars: [2.3]});
  slab(b, F.f, 1.3, 1.0, 1.3, 2.1, 0.05, 'blue', -0.1);
  opening(b, F, 9.2, 0.05, 2.8, 4.15, {depth: 0.35, frame: 'concrete', back: 'concrete', edge: 0.1, cols: 4});
  opening(b, F, 36.95, 0.1, 0.9, 2.3, {depth: 0.15, frame: 'frame', back: 'blue', edge: 0.07});
  opening(b, F, 39.75, 0.9, 3.4, 6.65, {depth: 0.15, frame: 'frame', edge: 0.09, bar: 0.09, cols: 2, bars: [2.6, 4.4]});
  opening(b, F, 44.75, 0.05, 3.1, 4.3, {depth: 0.35, frame: 'concrete', back: 'concrete', edge: 0.1, cols: 3});
  for (const s of [48.95, 50.85]) opening(b, F, s, 0.1, 0.85, 2.15, {depth: 0.15, frame: 'frame', back: s < 50 ? 'bronze' : 'red', edge: 0.06});
  // water side: glazed bays
  const W = back[2], n = 7, step = (W.len - 1) / n;
  for (let i = 0; i < n; i++) win(b, W, 0.5 + (i + 0.5) * step, 2.35, step - 0.7, 2.2, [1, 2, 3, 4].map(k => k * (step - 0.7) / 5), [1.1]);
  win(b, east[2], 2.7, 2.35, 4.4, 2.2, [1.1, 2.2, 3.3], [1.1]); win(b, east[2], 2.7, 6.2, 3.6, 1.3, [1.2, 2.4]);
  flushFaces(b);
  // the concrete frame
  for (const s of posts) slab(b, F.f, s, 0, 0.46, 7.8, 0.12, 'stone');
  slab(b, F.f, L / 2, 7.7, L, 0.58, 0.16, 'stone', -0.02);
  edge(b, [front[1], front[2], front[3]], 8.2, 0.3); edge(b, [back[2], back[3]], 5.05, 0.25); edge(b, [east[1], east[2]], 8.18, 0.3);
  murals(b, F);
}
/** Round or egg-shaped patch of paint. */
const blob = (b: BuildingTools, F: Face, t: number, y: number, r: number, k: number, c: Col, o: number) =>
  addPolys(b, F.f, [{pts: Array.from({length: 14}, (_, i) => { const a = 2 * Math.PI * i / 14; return [t + r * Math.cos(a), y + r * k * Math.sin(a), o] as [number, number, number]; })}], c);
/** The row of figures and the big face over bays five and six, the duck on the east gate: a few flat shapes each. */
function murals(b: BuildingTools, F: Face) {
  const eyes = (t: number, y: number, r: number, o: number) => { for (const s of [-1, 1]) { blob(b, F, t + s * r * 0.45, y, r * 0.3, 1.2, 'stone', o); blob(b, F, t + s * r * 0.45, y - r * 0.05, r * 0.13, 1.2, 'bronze', o + 0.03); } };
  ([[24.9, 2.25, 0.55, 'stone'], [26.2, 2.1, 0.5, 'pink'], [27.35, 2.7, 0.52, 'ochre'], [27.6, 1.95, 0.36, 'green'], [28.75, 2.45, 0.58, 'gold']] as [number, number, number, Col][]).forEach(([t, y, r, c]) => { blob(b, F, t, y, r, 1.05, c, 0.09); eyes(t, y + r * 0.2, r, 0.13); });
  blob(b, F, 31.7, 2.42, 1.25, 0.66, 'stone', 0.09);
  for (const s of [-1, 1]) { blob(b, F, 31.7 + s * 0.55, 2.6, 0.3, 0.7, 'sandstone', 0.13); blob(b, F, 31.7 + s * 0.55, 2.6, 0.14, 1, 'bronze', 0.17); }
  ([[33.6, 2.7, 0.42, 'gold'], [34.55, 2.15, 0.5, 'ochre'], [34.9, 2.95, 0.28, 'green'], [30.35, 1.95, 0.3, 'blue']] as [number, number, number, Col][]).forEach(([t, y, r, c]) => { blob(b, F, t, y, r, 1.1, c, 0.09); eyes(t, y + r * 0.2, r, 0.13); });
  blob(b, F, 40.35, 2.0, 0.42, 1.2, 'gold', 0.09); eyes(40.35, 2.15, 0.42, 0.13);
  blob(b, F, 44.5, 2.4, 0.55, 1, 'stone', -0.25); blob(b, F, 44.75, 2.05, 0.42, 0.45, 'gold', -0.2); eyes(44.55, 2.6, 0.5, -0.21);
}

export function buildZeeburgerdijkWerkplaatsen(b: BuildingTools) { army(b); works(b); }
