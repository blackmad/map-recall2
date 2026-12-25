import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import type {GothicWindow} from './gothic-wall';
import type {Col, FR} from './modern-front-kit';
import {BRICK, IRON, PALE, PLINTH, SKIN, SLATE, archBand, arched, bands, column, cutWall, disc, hole, poly, put, ringSlab, skin, slab, type Pt} from './monument-front-kit';

/**
 * Walloon Church (Waalse Kerk), Walenpleintje: a two-aisled chapel of the Paulusbroeders of about 1500, its front and porch of the 1640s. Plan: the
 * registered outline (historic-civic-footprints.json). Roofs: the national height survey: nave ridge 19.5 m and eaves 13.3, aisle ridges 13.4,
 * valleys 10.2, side arm 3.9. Front read on 23 December 2026 off panoramas laid on the wall: TMX7316010203-001174_pano_0000_001308 to _001310
 * (10 May 2019), TMX7316010203-000709_pano_0000_001359 (7 May 2018), recording_2025-06-30_05-16-46_01459.
 * Coordinates: +z to the Walenpleintje, +x to the viewer's right. Guessed: the garden side, the courtyard side and the choir, which no street
 * camera sees; their windows follow the buttresses of the outline.
 */
const SASH: Col = 'ochre', CREAM: Col = 'sandstone', LEAD: Col = 'bronze', DARK: Col = 'dark';
const W0 = -5.35, W1 = 4.7, FRONT = 19.5, AX = -0.5, RIDGE = 19.5, EAVES = 13.3;

const pointed = (t: number, y: number, w: number, h: number, o: Partial<GothicWindow> = {}): GothicWindow => ({...hole(t, y, w, h, o), arch: 0.8, stone: PALE, ...o});
/** A solid with an upright polygon (x, y) as its section, run from z0 to z1. */
function along(b: BuildingTools, section: Pt[], z0: number, z1: number, c: Col) {
  b.add(new T.ExtrudeGeometry(new T.Shape(section.map(p => new T.Vector2(p[0], p[1]))), {depth: z1 - z0, bevelEnabled: false}), c, 0, 0, z0);
}
/** Round-headed window of small panes, its stone frame running in and out of the brick. */
function paned(b: BuildingTools, F: FR, w: GothicWindow, lights: number, blocks = true) {
  const r = w.w / 2, spring = w.top - r, bar = (t: number, y: number, ww: number, h: number, d: number) => slab(b, F.f, t, y, ww, h, d, SASH, -0.25, true);
  const n = lights * 2, pane = w.w / n;
  for (let i = 1; i < n; i++) { const x = -r + i * pane; slab(b, F.f, w.t + x, w.y, i % 2 ? 0.05 : 0.12, spring - w.y + Math.sqrt(r * r - x * x) * (i % 2 ? 0.45 : 0.75), i % 2 ? 0.07 : 0.12, SASH, -0.25, 'post'); }
  for (let y = w.y + 0.55; y < w.top - 0.25; y += 0.55) { const half = y > spring ? Math.sqrt(Math.max(0, r * r - (y - spring) ** 2)) : r; bar(w.t, y, 2 * half, 0.05, 0.08); }
  archBand(b, F.f, w.t, spring, r, r + 0.26, 0.1, PALE, 0, 10);
  for (const s of [-1, 1]) {
    slab(b, F.f, w.t + s * (r + 0.13), w.y, 0.26, spring - w.y, 0.1, PALE, 0, s > 0 ? 'right' : 'left');
    if (blocks) for (let y = w.y + 0.1; y < spring; y += 1.35) slab(b, F.f, w.t + s * (r + 0.42), y, 0.34, 0.45, 0.09, PALE, 0, true);
  }
  slab(b, F.f, w.t, w.y - 0.2, w.w + 0.7, 0.2, 0.18, PALE, 0, true);
}

/** Gable front of the nave: brick between pale bands, one great window, a small crown on the top. */
function gable(b: BuildingTools) {
  const F = skin([W0 + SKIN, FRONT - SKIN], [W1 - SKIN, FRONT - SKIN], true, true), f = F.f, L = F.len, m = F.at(-0.62), pk = F.at(AX);
  const great = pointed(m, 6, 4.2, 9.35, {tracery: {lights: 2, bars: 1.15}, surround: PALE}), low = [-4.05, 2.72].map(x => arched(F.at(x), 2.15, 0.62, 1.6));
  cutWall(b, F, [[0, 0], [L, 0], [L, 13.75], [pk + 0.65, 19.35], [pk - 0.65, 19.35], [0, 13.75]], [great, ...low].sort((p, q) => p.t - q.t), BRICK);
  for (const w of low) { paned(b, F, w, 1, false); slab(b, F.f, w.t, 4.02, 0.26, 0.32, 0.16, PALE); }
  const cuts = [{...great, w: great.w + 0.6, top: 15.6}, ...low.map(w => ({...w, w: w.w + 0.5, y: 2.1, top: 4.1}))], side = (y: number) => y < 13.75 ? 0 : (y + 0.24 - 13.75) * (pk - 0.65) / 5.6;
  for (const y of [7.35, 9.15, 10.95, 12.75, 14.7, 16.65, 18.65]) bands(b, F, [y], cuts, {t0: side(y), t1: L - side(y) * (L - pk - 0.65) / (pk - 0.65), h: 0.22, d: 0.07});
  bands(b, F, [1.85, 3.4, 4.35], [...cuts, {t: F.at(-0.33), w: 4.1, y: 0, top: 6}], {h: 0.22, d: 0.07});
  for (const [e, s] of [[0, 1], [L, -1]] as const) {
    for (const y of [6.45, 8.2, 10, 11.8]) slab(b, f, e + s * 0.17, y, 0.34, 0.28, 0.08, PALE, 0, true);
    slab(b, f, e + s * 0.25, 0.7, 0.5, 4.7, 0.09, PALE, 0, 'post'); for (const y of [1.3, 2.4, 3.4, 4.4]) slab(b, f, e + s * 0.37, y, 0.74, 0.45, 0.1, PALE, 0, true);
  }
  slab(b, f, L / 2, 5.4, L + 0.4, 0.3, 0.32, PALE); slab(b, f, L / 2, 5.7, L + 0.3, 0.08, 0.36, LEAD);
  slab(b, f, L / 2, 0, L + 0.1, 0.72, 0.12, PLINTH);
  slab(b, f, m, 15.75, 0.3, 0.5, 0.18, PALE);
  // small four-lobed light with a stone at each point
  ringSlab(b, f, pk, 17.75, 0.26, 0.42, 0.1, PALE, 0, 10); disc(b, f, pk, 17.75, 0.25, 0.08, 'glass', 0, 10);
  for (const [dx, dy] of [[0, 0.5], [0, -0.5], [0.5, 0], [-0.5, 0]]) slab(b, f, pk + dx, 17.65 + dy, 0.24, 0.2, 0.13, PALE);
  for (const s of [-1, 1]) { // coping, its level foot, and the shoulder stones
    const e = s < 0 ? 0 : L, x = Math.abs(e - pk) - 0.65; put(b, f, new T.BoxGeometry(Math.hypot(x, 5.6), 0.2, 0.62).rotateZ(-s * Math.atan2(5.6, x)), (e + pk + s * 0.65) / 2, 16.6, -0.16, PALE);
    put(b, f, new T.BoxGeometry(0.75, 0.2, 0.7), e - s * 0.2, 13.85, -0.14, PALE);
  }
  put(b, f, new T.BoxGeometry(1.24, 1.15, 0.62), pk, 19.85, -0.2, PALE); slab(b, f, pk, 19.5, 0.68, 0.6, 0.03, BRICK, 0.115);
  put(b, f, new T.BoxGeometry(1.72, 0.18, 0.9), pk, 20.45, -0.15, PALE); poly(b, f, pk, 20.54, [[-0.84, 0], [0.84, 0], [0, 0.5]], 0.4, PALE, -0.2);
  put(b, f, new T.CylinderGeometry(0.1, 0.16, 0.3, 8), pk, 21.1, -0.05, PALE); put(b, f, new T.SphereGeometry(0.2, 8, 6), pk, 21.38, -0.05, PALE);
}

/** Porch: quoined brick with a cream stone doorway, dentilled pediment, lantern on an iron bracket. */
function porch(b: BuildingTools) {
  const x0 = -2.35, x1 = 1.7, z1 = 22.6, y = 4.85, F = skin([x0 + SKIN, z1 - SKIN], [x1 - SKIN, z1 - SKIN], true, true), f = F.f, L = F.len, m = L / 2;
  b.box((x0 + x1) / 2, 0, (FRONT - 0.2 + z1 - SKIN) / 2, x1 - x0 - 2 * SKIN, y, z1 - SKIN - FRONT + 0.2, BRICK);
  const door = arched(m, 0.12, 1.5, 3.5, {back: DARK});
  cutWall(b, F, [[0, 0], [L, 0], [L, y], [0, y]], [door], BRICK);
  const E = skin([x1 - SKIN, z1 - SKIN], [x1 - SKIN, FRONT], true, false), W = skin([x0 + SKIN, FRONT], [x0 + SKIN, z1 - SKIN], false, true);
  for (const [S, end] of [[E, 1], [W, -1]] as const) {
    const t = S.len / 2, w = arched(t, 1.75, 0.6, 1.5);
    cutWall(b, S, [[0, 0], [S.len, 0], [S.len, y], [0, y]], [w], BRICK); paned(b, S, w, 1, false);
    slab(b, S.f, t, 0, S.len, 0.7, 0.12, PLINTH); slab(b, S.f, t, y - 0.05, S.len + 0.3, 0.25, 0.3, CREAM);
    for (let k = 0; k < 4; k++) slab(b, S.f, end > 0 ? 0.24 : S.len - 0.24, 0.8 + k * 1.05, 0.48, 0.55, 0.08, CREAM, 0, true);
  }
  for (const [e, s] of [[0, 1], [L, -1]] as const) { slab(b, f, e + s * 0.2, 0.7, 0.4, 4.1, 0.08, CREAM, 0, 'post'); for (let k = 0; k < 5; k++) slab(b, f, e + s * 0.3, 0.75 + k * 0.85, 0.6, 0.42, 0.1, CREAM, 0, true); }
  for (const s of [-1, 1]) {
    slab(b, f, m + s * 1.36, 0, 1.3, 0.7, 0.14, PLINTH);
    slab(b, f, m + s * 1, 0.7, 0.5, 3.75, 0.16, CREAM, 0, 'post'); slab(b, f, m + s * 1, 2.6, 0.6, 0.2, 0.26, CREAM);
    poly(b, f, m + s * 1, 0.95, [[-0.13, 0], [0.13, 0], [0.13, 1.4], [0, 1.52], [-0.13, 1.4]], 0.2, CREAM);
    // stone over the arch, cut to its curve
    const q = Array.from({length: 6}, (_, i): Pt => { const a = i * Math.PI / 10; return [s * 0.75 * Math.cos(a), 0.75 * Math.sin(a)]; });
    poly(b, f, m, 2.87, s > 0 ? [[0.75, 0], [0.76, 1.55], [0, 1.55], ...q.slice(1).reverse()] : [...q.slice(1), [0, 1.55], [-0.76, 1.55], [-0.75, 0]], 0.12, CREAM);
    // garland
    for (let k = 0; k < 4; k++) put(b, f, new T.SphereGeometry(0.075, 5, 4), m + s * (0.28 + k * 0.17), 4.12 - 0.12 * Math.sin((k + 0.5) * Math.PI / 4), 0.16, CREAM);
  }
  archBand(b, f, m, 2.87, 0.75, 0.92, 0.18, PALE, 0, 10); slab(b, f, m, 3.72, 0.24, 0.36, 0.26, PALE);
  // green-black door in panels, stone transom, fanlight with two crossing arches
  slab(b, f, m, 0.12, 1.5, 2.55, 0.1, IRON, -0.25); slab(b, f, m, 2.67, 1.5, 0.18, 0.2, CREAM, -0.25);
  for (const s of [-1, 1]) for (const [yy, h] of [[0.3, 0.6], [1.05, 0.6], [1.8, 0.7]]) slab(b, f, m + s * 0.36, yy, 0.46, h, 0.13, IRON, -0.25);
  poly(b, f, m, 2.88, Array.from({length: 9}, (_, i): Pt => [0.7 * Math.cos(Math.PI * i / 8), 0.7 * Math.sin(Math.PI * i / 8)]), 0.05, 'glass', -0.25);
  for (const s of [-1, 1]) archBand(b, f, m + s * 0.35, 2.88, 0.3, 0.37, 0.1, SASH, -0.25, 6);
  slab(b, f, m, 4.45, 2.5, 0.12, 0.24, CREAM); slab(b, f, m, 4.6, 0.8, 0.18, 0.13, DARK);
  // cornice with dentils, pediment, lead roof
  slab(b, f, m, y, L + 0.5, 0.22, 0.42, CREAM); for (let i = 0; i < 15; i++) slab(b, f, m + (i - 7) * 0.29, y - 0.16, 0.14, 0.15, 0.24, CREAM);
  along(b, [[x0 - 0.2, y + 0.2], [x1 + 0.2, y + 0.2], [(x0 + x1) / 2, y + 1.05]], FRONT - 0.1, z1 + 0.05, LEAD);
  poly(b, f, m, y + 0.22, [[-L / 2 - 0.2, 0], [L / 2 + 0.2, 0], [0, 0.86]], 0.2, CREAM);
  for (const s of [-1, 1]) { const l = L / 2 + 0.25; put(b, f, new T.BoxGeometry(Math.hypot(l, 0.9), 0.15, 0.46).rotateZ(-s * Math.atan2(0.9, l)), m + s * l / 2, y + 0.72, 0.2, CREAM); for (let i = 1; i < 7; i++) put(b, f, new T.BoxGeometry(0.13, 0.13, 0.16), m + s * i * 0.32, y + 1.02 - i * 0.127, 0.28, CREAM); }
  put(b, f, new T.BoxGeometry(0.05, 0.05, 0.7), m, 5.35, 0.5, IRON); put(b, f, new T.BoxGeometry(0.03, 0.5, 0.03), m, 5.1, 0.8, IRON);
  put(b, f, new T.CylinderGeometry(0.2, 0.13, 0.42, 6), m, 4.65, 0.8, 'glass'); put(b, f, new T.ConeGeometry(0.25, 0.22, 6), m, 4.97, 0.8, IRON); put(b, f, new T.CylinderGeometry(0.12, 0.08, 0.1, 6), m, 4.4, 0.8, IRON);
}

/** Front of the aisle on the right: a gable with a scrolled foot, a tall window, a round light and a vase on the top. */
function aisleFront(b: BuildingTools) {
  const F = skin([W1, 18.9 - SKIN], [11.38 - SKIN, 18.9 - SKIN], false, true), f = F.f, L = F.len, pk = F.at(7.75), w = arched(F.at(7.55), 2.5, 2.05, 7.8);
  cutWall(b, F, [[0, 0], [L, 0], [L, 9.9], [pk + 0.45, 13.6], [pk - 0.45, 13.6], [0, 10.1]], [w], BRICK);
  paned(b, F, w, 3);
  slab(b, f, L / 2, 2.05, L, 0.2, 0.16, PALE); slab(b, f, L / 2, 0, L, 0.6, 0.12, PLINTH);
  for (const s of [-1, 1]) {
    const e = s < 0 ? 0 : L, foot = s < 0 ? 10.1 : 9.9, x = Math.abs(e - pk) - 0.45, h = 13.6 - foot;
    put(b, f, new T.BoxGeometry(Math.hypot(x, h), 0.2, 0.6).rotateZ(-s * Math.atan2(h, x)), (e + pk + s * 0.45) / 2, foot + h / 2 + 0.05, -0.12, PALE);
    put(b, f, new T.CylinderGeometry(0.28, 0.28, 0.5, 10).rotateX(Math.PI / 2), e - s * 0.32, foot + 0.35, -0.1, PALE);
    slab(b, f, pk + s * 0.62, 11.9, 0.42, 1.5, 0.12, PALE);
  }
  slab(b, f, pk, 11.7, 1.1, 1.9, 0.1, PALE); ringSlab(b, f, pk, 12.5, 0.34, 0.5, 0.16, PALE, 0, 12); disc(b, f, pk, 12.5, 0.33, 0.14, DARK, 0, 12);
  put(b, f, new T.BoxGeometry(1.4, 0.2, 0.7), pk, 13.7, -0.1, PALE); put(b, f, new T.BoxGeometry(0.4, 0.4, 0.4), pk, 14, -0.1, PALE); put(b, f, new T.SphereGeometry(0.3, 8, 6).scale(1, 1.2, 1), pk, 14.5, -0.1, PALE); put(b, f, new T.ConeGeometry(0.12, 0.35, 6), pk, 14.95, -0.1, PALE);
  slab(b, f, 0.15, 0.6, 0.14, 9.2, 0.16, IRON); put(b, f, new T.BoxGeometry(0.4, 0.4, 0.35), 0.18, 9.9, 0.18, IRON);
}

/** Long wall with tall pointed windows between buttresses. */
function longWall(b: BuildingTools, F: FR & {at: (v: number) => number}, windows: number[], posts: number[], top: number) {
  const wins = windows.map(z => pointed(F.at(z), 3.1, 1.8, 5, {tracery: {lights: 1, bars: 1.1}})).sort((p, q) => p.t - q.t), L = F.len;
  cutWall(b, F, [[0, 0], [L, 0], [L, top], [0, top]], wins, BRICK);
  bands(b, F, [2.7], [], {h: 0.18, d: 0.1}); slab(b, F.f, L / 2, 0, L, 0.6, 0.1, PLINTH); slab(b, F.f, L / 2, top - 0.24, L, 0.28, 0.28, PALE, -0.1);
  for (const z of posts) {
    const t = F.at(z); slab(b, F.f, t, 0, 1.05, 3.2, 1.4, BRICK); slab(b, F.f, t, 3.2, 1.15, 0.18, 1.46, PALE); slab(b, F.f, t, 3.38, 0.92, 4, 1, BRICK, 0, 'post');
    const cap = new T.BoxGeometry(1.05, 0.14, 1.45).rotateX(0.75); put(b, F.f, cap, t, 7.6, 0.45, PALE);
  }
}

export function buildWalloonChurch(_w: number, _d: number, b: BuildingTools) {
  const i = SKIN, solid = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: Col = BRICK) => b.box((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c);
  solid(W0 + i, W1 - i, 0, 13.25, -20, FRONT - i); solid(-12 + i, W0 + i, 0, 8.7, -14.9, FRONT - i); solid(W1 - i, 11.25 - i, 0, 9.2, -14.9, 18.9 - i);
  // slated roofs: the nave between its two aisles, which have a ridge of their own
  along(b, [[-6.05, 12.9], [5.05, 12.9], [5.05, 13.2], [AX, RIDGE - 0.1], [-6.05, 13.2]], -20, FRONT - 0.34, SLATE);
  solid(W0 - 0.5, W1 + 0.2, 8, 12.92, -19.9, FRONT - i);
  along(b, [[-12.34, 8.4], [W0, 8.4], [W0, 10.1], [-6, 10.1], [-8.65, 13.45], [-12.34, 8.66]], -14.9, FRONT - 0.34, SLATE);
  along(b, [[W1, 8.9], [11.6, 8.9], [11.6, 9.12], [7.75, 13.25], [5.05, 10], [W1, 10]], -15, 18.56, SLATE);
  solid(AX - 0.16, AX + 0.16, RIDGE - 0.25, RIDGE + 0.03, -20, FRONT - 0.4, LEAD);
  gable(b); porch(b); aisleFront(b);
  // front of the left aisle, close behind the neighbour's wall, and the two aisle ends
  const N = skin([-12 + i, FRONT - i], [W0 + 0.02, FRONT - i], true, false), pk = N.at(-8.65);
  cutWall(b, N, [[0, 0], [N.len, 0], [N.len, 10], [pk, 13.75], [0, 8.9]], [], BRICK);
  for (const [a, c, e0, e1, x, y] of [[W0, -12 + i, 10.2, 8.9, -8.65, 13.7], [11.25 - i, W1, 9.2, 10.2, 7.75, 13.5]] as const) {
    const B = skin([a, -15.3 + i], [c, -15.3 + i], a > 0, a < 0), t = B.at(x), w = pointed(t, 3.4, 1.9, 6, {tracery: {lights: 1, bars: 1.1}});
    cutWall(b, B, [[0, 0], [B.len, 0], [B.len, e1], [t, y], [0, e0]], [w], BRICK);
  }
  longWall(b, skin([11.25 - i, 18.9 - i], [11.25 - i, -15.3 + i], true, true), [3.2, -1, -5.3, -9.5, -13.6], [5.3, 1.1, -3.2, -7.4, -11.6], 9.25);
  // low annex between the buttresses on the garden side (registered outline 0363100012178656, 2.7 m in the height survey)
  solid(11.25 - i, 13.85, 0, 2.56, -7.15, 0.55); solid(11.25 - i, 13.95, 2.56, 2.66, -7.25, 0.65, LEAD);
  longWall(b, skin([-12 + i, -7.5], [-12 + i, FRONT - i], false, true), [-0.85, 3.4, 8, 12.5], [-3, 1.25, 5.5], 8.75);
  // many-sided choir with a hipped roof
  const choir: Pt[] = [[4.65, -19.9], [4.65, -21.7], [1.9, -24.05], [-3, -24.05], [-5.75, -21.7], [-5.75, -19.9]];
  column(b, choir.map(([x, z]): Pt => [AX + (x - AX) * 0.935, -19.9 + (z + 19.9) * 0.92]), 0, 13.2, BRICK);
  for (let k = 0; k + 1 < choir.length; k++) {
    const [a, c] = [choir[k], choir[k + 1]], l = Math.hypot(c[0] - a[0], c[1] - a[1]), t: Pt = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], F: FR = {f: {origin: a, tangent: t, n: [-t[1], t[0]]}, len: l};
    cutWall(b, F, [[0, 0], [l, 0], [l, 13.2], [0, 13.2]], l > 3 ? [pointed(l / 2, 4.2, 1.7, 7, {tracery: {lights: 1, bars: 1.2}})] : [], BRICK); slab(b, F.f, l / 2, 13, l + 0.2, 0.28, 0.24, PALE); slab(b, F.f, l / 2, 0, l + 0.1, 0.6, 0.1, PLINTH);
  }
  const g = new T.BufferGeometry(), v: number[] = [], top = [AX, RIDGE - 0.12, -19.95];
  for (let k = 0; k + 1 < choir.length; k++) v.push(choir[k][0], 13.25, choir[k][1], choir[k + 1][0], 13.25, choir[k + 1][1], ...top);
  v.push(...[0, 5, 1, 1, 5, 4, 1, 4, 2, 2, 4, 3].flatMap(k => [choir[k][0], 13.25, choir[k][1]]));
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); b.add(g, SLATE);
  // low arm along the courtyard
  solid(-30.2, -12 + i, 0, 3.75, -14.9, -12.2); solid(-25.1, -12 + i, 0, 3.72, -12.25, -10.1); solid(-30.3, -12 + i, 3.7, 3.92, -15, -12.1, LEAD); solid(-25.2, -12 + i, 3.7, 3.9, -12.15, -10, LEAD);
  solid(-16.1, -12 + i, 0, 3.7, -10.2, -7.5); solid(-16.2, -12 + i, 3.68, 3.88, -10.1, -7.4, LEAD);
  const C = skin([-25.1 + i, -10.1 - i + 0.02], [-16.1, -10.1 - i + 0.02]);
  for (const t of [1.6, 4.3, 7]) { slab(b, C.f, t, 0.9, 1.35, 1.9, 0.06, PALE); slab(b, C.f, t, 1.02, 1.1, 1.66, 0.1, 'glass'); slab(b, C.f, t, 1.02, 0.07, 1.66, 0.14, SASH); slab(b, C.f, t, 1.8, 1.1, 0.07, 0.14, SASH); }
}
