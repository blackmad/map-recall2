import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {archBand, archSlab, disc, getSink, poly, put, ringFrame, ringSlab, setSink, slab, type Frame} from './nearbar-kit';
import {reshapeShell} from './shell-gable-fit';
import {archWin, gableRoof, pointedGable} from './r22c-bits';
import {Front, rect, roof, round, strokeLetters, type Col, type Hole, type P2} from './masonry-front-kit';
import {starRose} from '../../src/canalRecall/landmarks/starRose';
import source from './vondelstraat-39-footprints.json';

/**
 * FREEMASONS' LODGE, Vondelstraat 39-41 (BAG pand 0363100012235904, register 492004): the lodge building on the corner of the
 * Vondelstraat and the Constantijn Huygensstraat, a temple front between two square towers with octagonal lanterns, the big
 * round stained-glass window with the yellow pentagon and pentagram, an arched portal, buff stone bands through red brick;
 * a low entrance wing and the corner house to the west (no. 41): its own gabled front with the balcony under a round arch, the plain
 * side wall on the Constantijn Huygensstraat, and behind it the half-timbered rear gable, the brick annexes and the white rear.
 *
 * Massing: the 3DBAG LoD2.2 shell (footprints.json, bag-shell-prepare.ts). The 3DBAG draws the temple front as one flat
 * wall to 17.2-17.9 m; its front band is brought down to the gable foot (14.0 m) and the pointed gable, the two towers with
 * their lanterns and the roof behind the gable are drawn. The corner house and the annexes are not taken from the shell, which
 * reads the tree in front of them as a brick shaft: they are built on the measured corners, eaves and ridges (HOUSE below).
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0), rectified 50 px/m, h = (930 - y) / 50 and t = x / 50 - 0.75 (the
 * crop runs 0.75 m past the pand's east corner; checked against the 3DBAG wall breaks at t 11.26 and 13.45):
 *  - Vondelstraat front (ring edge 1, 16.8 m, t from the east end): b_20241211_0838_Track04_Sphere_00007 (2024-12-11,
 *    leaf-off, artifacts/r22c/panos/vondelstraat-39/x01-336-0.jpg) and TMX7316010203-001156_pano_0000_001901 (2019).
 *  - Constantijn Huygensstraat side (ring edge 8, 21.6 m, t from the Vondelstraat end): TMX7316010203-002059_pano_0000_003078
 *    (2021-03-24, x02-246-3.jpg, h = (905 - y) / 50): blank brick with two buff dash courses, a white coping at 14.3 m.
 *  - corner house front: b_20241211_0838_Track04_Sphere_00006/_00007; side: _Track01_Sphere_00411-_00416; rear and annexes:
 *    _Track03_Sphere_00226-_00230, _Track01_Sphere_00420 (all 2024-12-11, leaf-off).
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const EV = ringFrame(src.facadeRing, 1);
const tx = (x: number) => +(x / 50 - 0.75).toFixed(2);
const hy = (y: number) => +((930 - y) / 50).toFixed(2);

const depthOf = (F: Frame, x: number, z: number) => (x - F.origin[0]) * F.n[0] + (z - F.origin[1]) * F.n[1];
const along = (F: Frame, x: number, z: number) => (x - F.origin[0]) * F.tangent[0] + (z - F.origin[1]) * F.tangent[1];

const GABLE_FOOT = 14.0, APEX = 16.3, TOWER_TOP = 15.1;
/** Shell surfaces of the temple, its rear and the entrance wing's front; the rest is the corner house and the annexes. */
const TEMPLE = new Set([17, 21, 23, 24, 25, 26, 27, 28, 29, 31, 32, 59, 60, 61, 65, 66, 70, 74, 80, 81, 82, 84, 86, 95, 97]);
const TOWERS = [tx(95), tx(542)], TW = 1.8;

export function buildVondelstraat39(_w: number, _d: number, b: BuildingTools) {
  const temple = (x: number, z: number) => depthOf(EV.f, x, z) > -19.3 && along(EV.f, x, z) < 11.35;
  const kept = src.surfaces.filter((s, i) => s.type !== 'GroundSurface' && TEMPLE.has(i));
  const surfaces = reshapeShell(kept, {compress: [{inside: temple, y0: GABLE_FOOT, s: 0}]});
  const flat = (s: Surface) => s.type === 'WallSurface' && Math.max(...s.rings[0].map(p => p[1])) - Math.min(...s.rings[0].map(p => p[1])) < 0.02;
  addShell(b, {...src, surfaces} as never, {wall: 'brick', roof: 'slate', skip: s => flat(s)});
  const sink0 = getSink();
  setSink(0.06, true);
  templeFront(b);
  entranceWing(b);
  setSink(sink0);
  cornerHouse(b);
  rear(b);
}

/** Buff stone band from t0 to t1. */
function band(b: BuildingTools, F: Frame, t0: number, t1: number, y: number, h = 0.16, d = 0.07) { slab(b, F, (t0 + t1) / 2, y, t1 - t0, h, d, 'stone'); }

/** A group of tall narrow lights separated by stone mullions, under a stone lintel, on a stone sill. */
function lights(b: BuildingTools, F: Frame, t: number, n: number, w: number, y0: number, y1: number) {
  const W = n * w + (n + 1) * 0.12;
  slab(b, F, t, y0 - 0.12, W + 0.1, y1 - y0 + 0.36, 0.05, 'stone');
  for (let k = 0; k < n; k++) slab(b, F, t - W / 2 + 0.12 + w / 2 + k * (w + 0.12), y0, w, y1 - y0, 0.1, 'glass', 0.03);
  slab(b, F, t, y1 + 0.02, W + 0.2, 0.2, 0.14, 'stone');
  slab(b, F, t, y0 - 0.18, W + 0.2, 0.12, 0.16, 'stone');
}

function templeFront(b: BuildingTools) {
  const F = EV.f;
  const T0 = 0, T1 = 11.26;
  // plinth and the buff bands (y 860-930 plinth; bands at 785-800, 660-680, 540-555, the gable foot)
  slab(b, F, (T0 + T1) / 2, 0, T1 - T0, 1.4, 0.1, 'greyBrick');
  for (const [y, h] of [[hy(800), 0.3], [hy(680), 0.4], [hy(555), 0.3], [hy(310), 0.35]] as const) band(b, F, T0 + 0.05, T1 - 0.05, y, h, 0.08);
  // the small square tiles in the frieze over the storey windows (y 545-560)
  for (let x = 190; x < 470; x += 32) slab(b, F, tx(x), hy(555) + 0.07, 0.18, 0.18, 0.04, 'ochre', 0.08);
  // --- the two square towers: proud shafts with slit windows and stone capitals, octagonal lanterns with domed caps ---
  for (const t of TOWERS) {
    slab(b, F, t, 0, TW, TOWER_TOP, TW, 'brick', -TW + 0.22);
    for (const [y, h] of [[hy(800), 0.3], [hy(680), 0.4], [hy(555), 0.3], [hy(520), 0.6], [hy(310), 0.35]] as const) slab(b, F, t, y, TW + 0.1, h, TW + 0.1, 'stone', -TW + 0.27);
    slab(b, F, t, hy(480), 0.3, hy(285) - hy(480), 0.08, 'glass', 0.22);
    slab(b, F, t, hy(660), 0.25, hy(585) - hy(660), 0.08, 'glass', 0.22);
    archWin(b, F, t, 0.38, hy(845), hy(790), {out: 0.22, sill: false, frame: 'stone'});
    lantern(b, F, t);
  }
  // --- the gable over the temple front: pointed with stone copings, three small lights, a chimney at the apex ---
  const gc = tx(318), gw = tx(480) - tx(150);
  pointedGable(b, F, gc, gw, GABLE_FOOT - 0.1, GABLE_FOOT + 0.25, APEX, 0.35, 'brick', 'stone', -0.33);
  gableRoof(b, F, gc, gw + 0.4, GABLE_FOOT + 0.2, APEX + 0.1, 0.3, 12.0, 'slate');
  lights(b, F, gc, 3, 0.36, hy(225), hy(168));
  slab(b, F, gc, APEX - 0.4, 0.6, 1.1, 0.6, 'brick', -0.75);
  // --- the rose: star window under a stone arch on two jambs ---
  rose(b, F, tx(320), hy(395));
  archBand(b, F, tx(320), hy(400), 4.2, 2.2, 0.32, 0.16, 'stone', 0, 12);
  for (const x of [230, 410]) slab(b, F, tx(x), hy(520), 0.6, hy(400) - hy(520), 0.16, 'stone');
  for (const x of [230, 410]) slab(b, F, tx(x), hy(405), 0.75, 0.2, 0.22, 'stone');
  // --- the storey windows (y 585-660): two, three and two lights; the lettered plaque under them ---
  lights(b, F, tx(210), 2, 0.42, hy(660), hy(585));
  lights(b, F, tx(315), 3, 0.42, hy(660), hy(585));
  lights(b, F, tx(425), 2, 0.42, hy(660), hy(585));
  slab(b, F, tx(318), hy(682), 2.5, 0.42, 0.12, 'stone', 0.02);
  // the plaque's inscription is not legible in the panoramas: a plain stone plaque, no invented text
  // --- the portal: round arch with voussoirs, dark fanlight, the double wooden door ---
  const pc = tx(320);
  archBand(b, F, pc, 0, 3.6, hy(700), 0.42, 0.25, 'stone', 0, 12);
  archSlab(b, F, pc, hy(805), 2.6, hy(712) - hy(805), 0.1, 'glass', 0.02);
  slab(b, F, pc, 0, 2.1, hy(805), 0.12, 'bronze', 0.02);
  slab(b, F, pc, 0, 0.06, hy(805), 0.19, 'dark', 0.02);
  slab(b, F, pc, hy(805), 2.7, 0.14, 0.16, 'stone', 0.02);
  // the small arched ground-floor lights between the towers and the portal
  for (const x of [190, 450]) archWin(b, F, tx(x), 0.38, hy(845), hy(790), {sill: false, frame: 'stone'});
}

/** Octagonal lantern on a tower: a stone ring, eight posts with openings between, a cornice and a domed copper cap with a knob. */
function lantern(b: BuildingTools, F: Frame, t: number) {
  const o = -TW / 2 + 0.22, cx = F.origin[0] + F.tangent[0] * t + F.n[0] * o, cz = F.origin[1] + F.tangent[1] * t + F.n[1] * o;
  const turn = Math.atan2(F.n[0], F.n[1]) + Math.PI / 8;
  const add = (g: T.BufferGeometry, y: number, col: string) => { g.rotateY(turn).translate(cx, y, cz); b.add(g, col as never); };
  const r = TW / 2 / Math.cos(Math.PI / 8) - 0.05;
  add(new T.CylinderGeometry(r + 0.08, r + 0.08, 0.25, 8).translate(0, 0.125, 0), TOWER_TOP, 'stone');
  add(new T.CylinderGeometry(r * 0.82, r * 0.82, 1.1, 8).translate(0, 0.55, 0), TOWER_TOP + 0.25, 'slate');
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    add(new T.BoxGeometry(0.16, 1.1, 0.16).translate(Math.sin(a) * r * 0.92, 0.55, Math.cos(a) * r * 0.92), TOWER_TOP + 0.25, 'stone');
  }
  add(new T.CylinderGeometry(r + 0.1, r + 0.1, 0.2, 8).translate(0, 0.1, 0), TOWER_TOP + 1.35, 'stone');
  const dome = new T.SphereGeometry(r, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1);
  add(dome, TOWER_TOP + 1.55, 'copper');
  add(new T.SphereGeometry(0.12, 6, 4), TOWER_TOP + 1.55 + r * 0.75 + 0.08, 'copper');
}

/** The round stained-glass window: stone ring, blue/turquoise panes, the yellow pentagon and the dark pentagram (starRose.ts). */
function rose(b: BuildingTools, F: Frame, t: number, y: number) {
  const R = 1.34, L = starRose({centre: [0, 0], radius: R, points: 5, starFrac: 0.66, segments: 10});
  ringSlab(b, F, t, y, R, R + 0.28, 0.16, 'stone', 0, 24);
  disc(b, F, t, y, R + 0.02, 0.08, 'blue');
  // turquoise panes alternating with the blue ground in the outer ring
  for (const p of L.panes) if (p.tone === 1) {
    const pts: [number, number][] = [];
    const rIn = R * 0.66;
    for (let k = 0; k <= 4; k++) { const a = p.a0 + ((p.a1 - p.a0) * k) / 4; pts.push([Math.sin(a) * R * 0.97, Math.cos(a) * R * 0.97]); }
    for (let k = 4; k >= 0; k--) { const a = p.a0 + ((p.a1 - p.a0) * k) / 4; pts.push([Math.sin(a) * rIn, Math.cos(a) * rIn]); }
    poly(b, F, t, y, pts, 0.04, 'green', 0.08);
  }
  // the yellow pentagon (the star's tips joined) and the pentagram lines over it
  poly(b, F, t, y, L.tips.map(p => [p[0], p[1]] as [number, number]).reverse(), 0.08, 'gold', 0.08);
  for (const [p, q] of L.lines) {
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
    const g = new T.BoxGeometry(len, 0.07, 0.04).rotateZ(Math.atan2(dy, dx)).translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.02);
    put(b, F, g, t, y, 0.16, 'dark');
  }
  for (const [p, q] of L.spokes) {
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
    const g = new T.BoxGeometry(len, 0.05, 0.05).rotateZ(Math.atan2(dy, dx)).translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.025);
    put(b, F, g, t, y, 0.13, 'dark');
  }
}

/** The low entrance wing (t 11.26-13.45, 7.9 m) on the Vondelstraat. */
function entranceWing(b: BuildingTools) {
  const F = EV.f;
  slab(b, F, 12.355, 0, 2.19, 1.4, 0.14, 'greyBrick');
  for (const y of [hy(800), hy(705), hy(620), hy(545)]) band(b, F, 11.26, 13.45, y, 0.18, 0.07);
  // the raised entrance: double wooden door with a lettered transom panel, on steps
  slab(b, F, tx(652), hy(860), 2.0, hy(735) - hy(860), 0.12, 'bronze', 0.02);
  slab(b, F, tx(652), hy(860), 0.05, hy(735) - hy(860), 0.18, 'dark', 0.02);
  slab(b, F, tx(652), hy(735), 2.15, 0.3, 0.16, 'stone', 0.02);
  for (let k = 0; k < 6; k++) slab(b, F, tx(652), k * 0.23, 2.0, 0.23, 0.3 * (6 - k), 'greyBrick', 0.02);
  lights(b, F, tx(655), 3, 0.42, hy(700), hy(640));
  slab(b, F, 12.35, hy(545), 2.15, 0.3, 0.3, 'stone');
}

/** Plan of the corner house: t along the Vondelstraat from the pand's east corner, d into the block (native metres). */
const A: P2 = [9.145, -14.976], U: P2 = [-0.9125, 0.409], V: P2 = [0.409, 0.9125];
const P = (t: number, d: number): P2 => [A[0] + t * U[0] + d * V[0], A[1] + t * U[1] + d * V[1]];
const Q = (t: number, y: number, d: number): [number, number, number] => { const [x, z] = P(t, d); return [x, y, z]; };
/** Measured from the shell: party line and street corner, front ridge and rear edge of the front block, rear wall, eaves, ridges. */
const HOUSE = {t0: 13.45, t1: 22.77, ridgeD: 3.46, backD: 6.95, rearD: 14.5, eave: 14.7, side: 14.25, ridge: 20, wing: 18.5, wingT: 18.6, wing0: 14.43};

/** White or dark sash in a cut opening. */
const sash = (f: Front, h: Hole, lights: number, transoms: number[], frame: Col = 'frame', bar = 0.08) => f.glaze(h, {frame, lights, transoms, depth: 0.2, bar});

function cornerHouse(b: BuildingTools) {
  const H = HOUSE, W = H.t1 - H.t0, c = 4.97, f = new Front(b, P(H.t0, 0), P(H.t1, 0)), foot = 14.55, apex = 17.75, half = 2.75;
  const L = 2.09, R = 7.74;
  const shop: Hole[] = [L, R].map(t => ({t, w: 1.4, y0: 1.85, y1: 4.2, rise: 0.22})), over: Hole[] = [L, R].map(t => ({t, w: 1.4, y0: 4.62, y1: 5.86})), first: Hole[] = [L, R].map(t => ({t, w: 1.34, y0: 7.5, y1: 10.6}));
  const door: Hole = {t: c, w: 1.95, y0: 2.15, y1: 4.2}, doorTop: Hole = {t: c, w: 1.95, y0: 4.62, y1: 5.86}, french: Hole = {t: c, w: 2.2, y0: 7.25, y1: 9.15}, lunette = round(c, 2.3, 9.42, 10.57);
  const arched = [1.7, 2.48, 4.06, 4.97, 5.88, 7.35, 8.13].map(t => round(t, 0.52, 11.75, 13.65)), attic: Hole[] = [{t: c, w: 0.85, y0: 14.5, y1: 15.5}, round(c, 0.85, 15.65, 16.08), {t: c - 0.86, w: 0.3, y0: 14.5, y1: 15.2}, {t: c + 0.86, w: 0.3, y0: 14.5, y1: 15.2}];
  const holes = [...shop, ...over, ...first, door, doorTop, french, lunette, ...arched, ...attic];
  f.wall([[0, 0], [W, 0], [W, H.eave], [c + half, H.eave], [c, apex], [c - half, H.eave], [0, H.eave]], holes, 'brick', 0, 0.22);
  // buff stone: bands, piers between the ground-floor lights, window heads
  const bands = (y: number, h: number, out: number, gaps: Hole[]) => { let t = 0.02; for (const g of [...gaps].sort((p, q) => p.t - q.t)) { if (g.t - g.w / 2 - t > 0.05) f.band(t, g.t - g.w / 2, y, y + h, out, 'stone'); t = g.t + g.w / 2; } if (W - 0.02 - t > 0.05) f.band(t, W - 0.02, y, y + h, out, 'stone'); };
  f.band(0, W, 0, 1.35, 0.1, 'greyBrick'); f.band(0, W, 1.35, 1.52, 0.14, 'stone');
  bands(2.6, 0.24, 0.06, [...shop, door]); bands(3.72, 0.5, 0.06, [...shop, door]); f.band(0.02, W - 0.02, 4.2, 4.62, 0.08, 'stone'); bands(5.3, 0.36, 0.06, [...over, doorTop]);
  bands(7.02, 0.3, 0.1, []); bands(9.15, 0.26, 0.06, [...first, {...lunette, w: 2.3}]); bands(11.5, 0.2, 0.08, []); bands(13.0, 0.2, 0.05, arched); bands(14.2, 0.2, 0.08, []);
  const heads = (hs: Hole[], y: number, h: number) => { for (const q of hs) f.box(q.t - q.w / 2 - 0.22, q.t + q.w / 2 + 0.22, y, y + h, 0, 0.1, 'stone'); };
  heads([...over, doorTop], 5.86, 0.24); heads(first, 10.6, 0.36);
  for (const q of [...shop, ...first]) f.box(q.t - q.w / 2 - 0.12, q.t + q.w / 2 + 0.12, q.y0 - 0.16, q.y0, 0, 0.16, 'stone');
  for (const q of shop) { sash(f, q, 1, [], 'dark'); strokeLetters(f, 'OSK', q.t, 2.62, -0.13, 0.3, 'concrete', 0.8); }
  for (const q of over) sash(f, q, 2, []);
  for (const q of first) { sash(f, q, 2, [8.95, 9.25]); f.box(q.t - q.w / 2, q.t + q.w / 2, 9.02, 9.18, -0.12, 0.05, 'stone'); }
  sash(f, door, 3, [], 'dark'); sash(f, doorTop, 3, []); sash(f, french, 4, [7.75], 'frame', 0.09); sash(f, lunette, 3, []); f.hood(lunette, 'stone', 0.36, 0.12); f.keystone(lunette, 'stone', 0.36, 0.02, 0.5, 0.18);
  for (const s of [-1, 1]) f.box(c + s * 1.33 - 0.18, c + s * 1.33 + 0.18, 7.3, 9.42, 0, 0.12, 'stone');
  for (const q of arched) { sash(f, q, 1, [12.75], 'frame', 0.06); f.hood(q, 'stone', 0.15, 0.07); f.box(q.t - 0.34, q.t + 0.34, 11.6, 11.75, 0, 0.13, 'stone'); }
  attic.forEach((q, i) => sash(f, q, i ? 1 : 2, [], 'frame', 0.05)); f.hood(attic[1], 'stone', 0.2, 0.08); f.box(c - 1.12, c + 1.12, 15.5, 15.65, 0, 0.09, 'stone'); f.box(c - 1.12, c + 1.12, 14.36, 14.5, 0, 0.13, 'stone');
  // gable copings with kneelers and the block on top
  for (const s of [-1, 1]) { const e = c + s * (half + 0.14), y = H.eave - 0.16, r: P2[] = [[c, apex], [e, y], [e, y + 0.3], [c, apex + 0.3]]; f.prism(s < 0 ? [...r].reverse() : r, -0.34, 0.16, 'stone'); f.box(c + s * (half + 0.05) - 0.24, c + s * (half + 0.05) + 0.24, 14.2, 14.62, 0, 0.18, 'stone'); }
  f.prism(rect(c - 0.3, c + 0.3, apex - 0.1, apex + 0.62), -0.3, 0.24, 'stone'); f.prism(rect(c - 0.38, c + 0.38, apex + 0.62, apex + 0.78), -0.38, 0.32, 'stone');
  // white gutters either side of the gable
  for (const [p, q] of [[-0.05, c - half - 0.1], [c + half + 0.1, W + 0.05]]) f.run([[0, H.eave - 0.24], [0.3, H.eave - 0.24], [0.42, H.eave - 0.06], [0.42, H.eave + 0.02], [0, H.eave + 0.02]], p, q, 'concrete');
  for (const t of [0.22, W - 0.22]) f.column(t, 0.12, 0, H.eave - 0.2, 0.055, 'slate', 6);
  // balcony on two long corbels under the arch
  const B0 = c - 1.72, B1 = c + 1.72, BO = 1.05;
  f.prism(rect(B0, B1, 6.92, 7.12), 0.02, BO, 'stone'); f.prism(rect(B0 + 0.1, B1 - 0.1, 6.74, 6.92), 0.02, BO - 0.14, 'stone');
  for (const s of [-1, 1]) for (const [y0, y1, o] of [[6.3, 6.74, 0.8], [5.85, 6.3, 0.55], [5.0, 5.85, 0.3]]) f.box(c + s * 1.45 - 0.17, c + s * 1.45 + 0.17, y0, y1, 0, o, 'stone');
  railing(f, B0 + 0.06, B1 - 0.06, 7.12, 0.95, BO - 0.08, 14);
  for (const s of [-1, 1]) { const t = c + s * 1.66; f.prism(rect(t - 0.03, t + 0.03, 8.02, 8.08), 0, BO - 0.08, 'red'); for (let i = 1; i < 5; i++) f.prism(rect(t - 0.02, t + 0.02, 7.12, 8.02), i * 0.2 - 0.02, i * 0.2 + 0.02, 'red'); }
  // brick terrace in front of the ground floor with its stone parapet and basement light
  f.box(c - 1.75, c + 1.75, 0, 1.25, 0, 1.3, 'brick'); f.box(c - 1.8, c + 1.8, 1.25, 1.4, 0, 1.36, 'stone'); f.box(c - 1.75, c + 1.75, 1.4, 2.0, 0, 1.3, 'stone'); f.box(c - 1.84, c + 1.84, 2.0, 2.14, 0, 1.4, 'stone');
  f.patch(c + 0.2, c + 1.0, 0.35, 1.05, 1.36, 'dark'); for (const [p, q, y, z] of [[0.2, 1.0, 1.05, 1.12], [0.2, 1.0, 0.28, 0.35], [0.13, 0.2, 0.28, 1.12], [1.0, 1.07, 0.28, 1.12]]) f.box(c + p, c + q, y, z, 1.3, 1.38, 'concrete');

  // --- side wall on the Constantijn Huygensstraat: gable, rear wing, dash courses, white coping, name board ---
  const s = new Front(b, P(H.t1, 0), P(H.t1, H.rearD)), rake: P2[] = [[0, H.eave], [H.ridgeD - 0.4, H.ridge], [H.ridgeD + 0.4, H.ridge], [H.backD, H.side]];
  s.face([[0, 0], [H.rearD, 0], [H.rearD, H.side], ...[...rake].reverse()], [], 0, 'brick');
  s.box(0.02, H.rearD - 0.02, 0, 2.62, 0, 0.05, 'greyBrick');
  for (const y of [2.64, 10.2]) s.dentils(0.05, H.rearD - 0.05, y, y + 0.14, 0.55, 0.55, 0.06, 'stone');
  s.run([[0, H.side - 0.1], [0.12, H.side - 0.1], [0.3, H.side + 0.06], [0.3, H.side + 0.3], [0, H.side + 0.3]], H.backD + 0.05, H.rearD + 0.3, 'concrete');
  s.prism(rect(H.ridgeD - 0.38, H.ridgeD + 0.38, H.ridge - 0.5, H.ridge + 0.75), -0.7, 0.06, 'brick'); s.prism(rect(H.ridgeD - 0.44, H.ridgeD + 0.44, H.ridge + 0.75, H.ridge + 0.88), -0.76, 0.12, 'stone');
  for (const [p, q] of [[rake[0], rake[1]], [rake[2], rake[3]]]) s.prism([[p[0], p[1] - 0.02], [q[0], q[1] - 0.02], [q[0], q[1] + 0.2], [p[0], p[1] + 0.2]], -0.32, 0.08, 'stone');
  s.box(10.5, 11.2, 5.2, 8.9, 0.04, 0.12, 'pink'); ['O', 'S', 'K'].forEach((g, i) => strokeLetters(s, g, 10.85, 7.75 - i * 0.62, 0.16, 0.44, 'concrete', 0.42));
  s.box(0.6, 1.5, 3.3, 3.65, 0, 0.06, 'blue');

  // --- roofs: front block with its ridge along the Vondelstraat, the gable's saddle, the wing behind ---
  const e = H.t1 - 0.3, w = H.t0 + 0.05;
  const m = H.t0 + c, cut = (apex - H.eave) / (H.ridge - H.eave) * H.ridgeD; // where the gable's saddle runs into the slope
  for (const [x, k] of [[w, -1], [e, 1]]) roof(b, [Q(m, H.ridge, H.ridgeD), Q(x, H.ridge, H.ridgeD), Q(x, H.eave, 0), Q(m + k * half, H.eave, 0), Q(m, apex, cut)], 'slate');
  roof(b, [Q(w, H.ridge, H.ridgeD), Q(e, H.ridge, H.ridgeD), Q(e, H.side, H.backD), Q(w, H.side, H.backD)], 'slate');
  for (const k of [-1, 1]) roof(b, [Q(m, apex, -0.2), Q(m, apex, cut), Q(m + k * half, H.eave, 0), Q(m + k * half, H.eave, -0.2)], 'slate');
  roof(b, [Q(w, H.eave - 0.02, 0.01), Q(e, H.eave - 0.02, 0.01), Q(e, H.side - 0.02, H.backD), Q(w, H.side - 0.02, H.backD)], 'brick');
  const back = H.rearD + 0.12, up = 5.2;
  roof(b, [Q(H.t1 + 0.12, H.side + 0.2, H.backD - 0.1), Q(H.t1 + 0.12, H.side + 0.2, back), Q(H.wingT, H.wing, back), Q(H.wingT, H.wing, up - 0.8)], 'slate'); roof(b, [Q(H.wing0, H.side + 0.2, H.backD - 0.1), Q(H.wing0, H.side + 0.2, back), Q(H.wingT, H.wing, back), Q(H.wingT, H.wing, up - 0.8)], 'slate');
  // east gable above the entrance wing, and a chimney on it
  const g = new Front(b, P(H.t0, H.backD), P(H.t0, 0)), D = H.backD; g.face([[0, 0], [D, 0], [D, H.eave], [D - H.ridgeD, H.ridge], [0, H.side]], [], 0, 'brick');
  g.prism(rect(D - 1.9, D - 1.1, 15.2, 18.1), -0.75, 0.04, 'brick'); g.prism(rect(D - 1.96, D - 1.04, 18.1, 18.24), -0.81, 0.1, 'stone');
}

/** Iron railing: two rails and slim bars, free of a wall at depth o. */
function railing(f: Front, t0: number, t1: number, y: number, h: number, o: number, n: number) {
  for (const v of [y + 0.08, y + h - 0.06]) f.prism(rect(t0, t1, v, v + 0.06), o - 0.03, o + 0.03, 'red');
  for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; f.prism(rect(t - 0.022, t + 0.022, y, y + h), o - 0.022, o + 0.022, 'red'); }
}

/** Behind the corner house: the half-timbered gable, brick and white annexes, the temple's white rear with its glazed top floor. */
function rear(b: BuildingTools) {
  const H = HOUSE, T = (t: number) => H.t1 - t, f = new Front(b, P(H.t1, H.rearD), P(H.wing0, H.rearD)), W = f.len, a = T(H.wingT), JET = 11.05;
  const seg = (t: number, w: number, y0: number, y1: number, rise = 0): Hole => ({t, w, y0, y1, rise});
  const slope = (t: number) => H.wing - (H.wing - H.side) * Math.abs(t - a) / (t < a ? a : W - a);
  // brick storeys with segment-headed windows
  const big = [seg(1.4, 1.4, 2.3, 5.45, 0.26), seg(3.4, 1.4, 2.3, 5.45, 0.26)], small = seg(4.95, 0.9, 4.45, 5.45, 0.2), first = [seg(1.85, 1.4, 7.05, 10.2, 0.22), seg(4.45, 1.15, 7.05, 10.2, 0.22)];
  f.wall(rect(0, W, 0, JET), [...big, small, ...first], 'brick', 0, 0.2);
  for (const h of [...big, ...first]) { sash(f, h, 2, [h.y0 + (h.y1 - h.y0) * 0.62]); f.hood(h, 'greyBrick', 0.24, 0.05); f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.12, h.y0, 0, 0.12, 'stone'); }
  sash(f, small, 2, []); f.hood(small, 'greyBrick', 0.24, 0.05);
  // half-timbering: a brick field a hand proud on a toothed ledge, white posts, rails and braces
  const J = 0.14, pair = [seg(1.95, 1.25, 11.7, 13.95), seg(4.7, 1.25, 11.7, 13.95)], top = seg(a, 0.95, 15.05, 16.75);
  f.wall([[0, JET], [W, JET], [W, slope(W)], [a, H.wing], [0, slope(0)]], [...pair, top], 'brick', J, 0.16);
  f.quad([0, JET, 0], [W, JET, 0], [W, JET, J], [0, JET, J], 'brick'); f.dentils(0, W, JET - 0.2, JET, 0.4, 0.5, 0.12, 'stone');
  for (const h of [...pair, top]) f.glaze(h, {frame: 'frame', lights: 2, transoms: [h.y0 + (h.y1 - h.y0) * 0.66], depth: 0.16, bar: 0.1}, J);
  const beam = (p: P2, q: P2, w = 0.13, out = 0.06) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = -(q[1] - p[1]) / l * w / 2, dy = (q[0] - p[0]) / l * w / 2; f.slab([[p[0] - dx, p[1] - dy], [q[0] - dx, q[1] - dy], [q[0] + dx, q[1] + dy], [p[0] + dx, p[1] + dy]], J, J + out, 'concrete'); };
  const clear = (y: number, hs: Hole[]) => { let t = 0.05; for (const h of hs) { beam([t, y], [h.t - h.w / 2 - 0.02, y]); t = h.t + h.w / 2 + 0.02; } beam([t, y], [W - 0.05, y]); };
  beam([0.02, JET + 0.1], [W - 0.02, JET + 0.1], 0.18, 0.09); beam([0.02, 14.22], [W - 0.02, 14.22], 0.2, 0.09); clear(11.62, []); clear(13.2, pair);
  for (const t of [0.12, 0.95, 1.25, 2.65, 3.35, 4.0, 5.4, 6.3, 7.3, W - 0.12]) beam([t, JET + 0.19], [t, 14.12], 0.13, 0.055);
  beam([0.2, 11.75], [0.9, 13.1], 0.12, 0.075); beam([5.5, 13.95], [6.2, 12.0], 0.12, 0.075);
  for (const t of [2.1, 6.3]) beam([t, 14.32], [t, slope(t) - 0.1], 0.13, 0.055); f.dentils(0.1, W - 0.1, 14.34, 14.46, 0.5, 0.4, J + 0.06, 'stone');
  beam([a - 1.45, 16.85], [a + 1.45, 16.85]); 
  // white barge boards
  for (const k of [0, W]) { const o = k ? W + 0.1 : -0.12, y = H.side + 0.02, r: P2[] = [[a, H.wing - 0.18], [o, y], [o, y + 0.2], [a, H.wing + 0.06]]; f.prism(k ? r : [...r].reverse(), J, 0.42, 'concrete'); }
  // white glazed porch between the house and the annex
  const porch = new Front(b, P(18.5, 15.7), P(17.2, 15.7)), light = seg(0.65, 1.1, 2.5, 3.85); porch.wall(rect(0, 1.3, 0, 4.3), [light], 'concrete', 0, 0.12); porch.glaze(light, {frame: 'frame', lights: 3, transoms: [3.4], depth: 0.12, bar: 0.07}); new Front(b, P(18.5, H.rearD), P(18.5, 15.7)).face(rect(0, 1.2, 0, 4.3), [], 0, 'concrete'); roof(b, [Q(18.5, 4.3, H.rearD), Q(17.2, 4.3, H.rearD), Q(17.2, 4.3, 15.7), Q(18.5, 4.3, 15.7)], 'concrete');

  // annexes: brick towards the street, white plaster towards the garden
  const box = (t0: number, t1: number, d0: number, d1: number, y: number, holes: Hole[]) => {
    const w = new Front(b, P(t1, d0), P(t1, d1)); w.wall(rect(0, w.len, 0, y), holes, 'brick', 0, 0.18);
    holes.forEach(h => { sash(w, h, h.w > 0.7 ? 2 : 1, [h.y0 + (h.y1 - h.y0) * 0.68]); w.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.1, h.y0, 0, 0.1, 'greyBrick'); });
    w.band(0, w.len + 0.1, y - 0.18, y + 0.06, 0.1, 'concrete');
    roof(b, [Q(t0, y, d0), Q(t1, y, d0), Q(t1, y, d1), Q(t0, y, d1)], 'slate');
  };
  box(14.65, 17.2, H.rearD, 19.85, 12.3, [seg(3.55, 1.05, 9.6, 11.4), seg(3.55, 1.05, 5.6, 7.5), seg(3.7, 0.5, 2.6, 4.0)]);
  box(11.0, 14.65, 19.85, 23.4, 13.1, [seg(1.75, 0.8, 10.3, 12.1), seg(1.75, 1.05, 5.6, 7.6)]);
  const white = (t1: number, t0: number, d: number, y: number, holes: Hole[]) => { const w = new Front(b, P(t1, d), P(t0, d)); w.wall(rect(0, w.len, 0, y), holes, 'concrete', 0, 0.18); holes.forEach(h => sash(w, h, 2, [h.y0 + (h.y1 - h.y0) * 0.66])); return w; };
  white(17.2, 14.65, 19.85, 12.3, [seg(1.9, 0.75, 2.4, 4.1, 0.2)]).band(-0.1, 2.55, 12.12, 12.36, 0.1, 'concrete');
  const garden = white(14.65, 0.93, 23.4, 13.1, [1.6, 4.4, 7.2, 10.0, 12.3].flatMap(t => [seg(t, 1.15, 2.4, 4.6), seg(t, 1.15, 6.0, 8.1), seg(t, 1.15, 9.5, 11.5)])); garden.band(-0.1, garden.len, 12.92, 13.16, 0.1, 'concrete');
  // roof storey of glass set on the annex, and the flat roof that ties the house to the temple
  const g0 = 11.4, g1 = 14.45, G = new Front(b, P(g1, 14.6), P(g1, 23.1)), S = new Front(b, P(g1, 23.1), P(g0, 23.1));
  for (const [w, n] of [[G, 5], [S, 3]] as const) { const L = w.len, p = (L - 0.2) / n, hs = Array.from({length: n}, (_, i) => seg(0.1 + (i + 0.5) * p, p - 0.12, 13.4, 15.35)); w.wall(rect(0, L, 12.2, 15.55), hs, 'concrete', 0, 0.1); hs.forEach(h => w.glaze(h, {frame: 'frame', lights: 1, transoms: [14.05, 14.7], depth: 0.1, bar: 0.06})); w.band(-0.08, L + 0.08, 15.4, 15.62, 0.1, 'concrete'); }
  new Front(b, P(g0, 23.1), P(g0, 14.6)).face(rect(0, 8.5, 13.0, 15.6), [], 0, 'concrete'); new Front(b, P(g0, 14.6), P(g1, 14.6)).face(rect(0, g1 - g0, 12.2, 15.6), [], 0, 'concrete');
  roof(b, [Q(g0, 15.55, 14.6), Q(g1, 15.55, 14.6), Q(g1, 15.55, 23.1), Q(g0, 15.55, 23.1)], 'slate');
  // entrance wing: a row of attic windows under a zinc slope, then up to the flat roof
  const m0 = 11.2, m1 = H.t0, z = new Front(b, P(m0, 0.35), P(m1, 0.35)), att = [seg(0.62, 0.8, 8.2, 9.05), seg(1.62, 0.8, 8.2, 9.05)]; z.wall(rect(0, m1 - m0, 7.7, 9.2), att, 'concrete', 0, 0.12); att.forEach(h => z.glaze(h, {frame: 'frame', lights: 2, transoms: [], depth: 0.12, bar: 0.07}));
  roof(b, [Q(m0, 7.88, 0), Q(m1, 7.88, 0), Q(m1, 7.88, 0.4), Q(m0, 7.88, 0.4)], 'slate'); z.band(0, m1 - m0, 9.12, 9.26, 0.12, 'concrete');
  roof(b, [Q(m0, 9.2, 0.25), Q(m1, 9.2, 0.25), Q(m1, 10.75, 2.4), Q(m0, 10.75, 2.4)], 'slate'); roof(b, [Q(m0, 10.75, 2.4), Q(m1, 10.75, 2.4), Q(m1, 14.75, 6.7), Q(m0, 14.75, 6.7)], 'slate');
  roof(b, [Q(m0, 14.75, 6.7), Q(H.wing0 + 0.4, 14.75, 6.7), Q(H.wing0 + 0.4, 14.75, 14.6), Q(m0, 14.75, 14.6)], 'slate');

  // yard behind a brick wall with piers and railings, a glass pyramid over the basement hall
  const YW = 2.0, yard = new Front(b, P(H.t1, H.rearD), P(H.t1, 21.6)), south = new Front(b, P(H.t1, 21.6), P(18.65, 21.6)), east = new Front(b, P(18.65, 21.6), P(18.65, 20.3)), nook = new Front(b, P(18.65, 20.3), P(17.2, 20.3));
  for (const [w, n] of [[yard, 3], [south, 2]] as const) { const L = w.len; w.face(rect(0, L, 0, YW), [], 0, 'brick'); w.prism(rect(0, L, YW, YW + 0.12), -0.3, 0.05, 'greyBrick'); for (let i = 0; i <= n; i++) { const t = Math.min(L - 0.2, Math.max(0.2, L * i / n)); w.prism(rect(t - 0.2, t + 0.2, 0, YW + 1.05), -0.36, 0.06, 'brick'); w.prism(rect(t - 0.25, t + 0.25, YW + 1.05, YW + 1.17), -0.41, 0.11, 'greyBrick'); if (i < n) railing(w, t + 0.22, Math.min(L - 0.2, L * (i + 1) / n) - 0.22, YW + 0.12, 0.85, -0.13, 10); } }
  east.face(rect(0, east.len, 0, YW), [], 0, 'brick'); nook.face(rect(0, nook.len, 0, YW), [], 0, 'brick');
  roof(b, [Q(17.2, YW, H.rearD), Q(H.t1, YW, H.rearD), Q(H.t1, YW, 20.3), Q(17.2, YW, 20.3)], 'slate'); roof(b, [Q(18.65, YW, 20.3), Q(H.t1, YW, 20.3), Q(H.t1, YW, 21.6), Q(18.65, YW, 21.6)], 'slate');
  const c = [[19.4, 16.6], [21.2, 16.6], [21.2, 18.4], [19.4, 18.4]] as const; c.forEach(([t, d], i) => { const [u, v] = c[(i + 1) % 4]; roof(b, [Q(t, YW + 0.05, d), Q(u, YW + 0.05, v), Q(20.3, YW + 1.0, 17.5)], 'glass'); });
}
