import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {archBand, archSlab, disc, getSink, poly, put, ringFrame, ringSlab, setSink, slab, type Frame} from './nearbar-kit';
import {reshapeShell} from './shell-gable-fit';
import {archWin, gableRoof, pointedGable, win} from './r22c-bits';
import {starRose} from '../../src/canalRecall/landmarks/starRose';
import source from './vondelstraat-39-footprints.json';

/**
 * FREEMASONS' LODGE, Vondelstraat 39-41 (BAG pand 0363100012235904, register 492004): the lodge building on the corner of the
 * Vondelstraat and the Constantijn Huygensstraat, a temple front between two square towers with octagonal lanterns, the big
 * round stained-glass window with the yellow pentagon and pentagram, an arched portal, buff stone bands through red brick;
 * a low entrance wing and the corner house to the west, the long blank hall wall on the Constantijn Huygensstraat.
 *
 * Massing: the 3DBAG LoD2.2 shell (footprints.json, bag-shell-prepare.ts). The 3DBAG draws the temple front as one flat
 * wall to 17.2-17.9 m; its front band is brought down to the gable foot (14.0 m) and the pointed gable, the two towers with
 * their lanterns and the roof behind the gable are drawn.
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0), rectified 50 px/m, h = (930 - y) / 50 and t = x / 50 - 0.75 (the
 * crop runs 0.75 m past the pand's east corner; checked against the 3DBAG wall breaks at t 11.26 and 13.45):
 *  - Vondelstraat front (ring edge 1, 16.8 m, t from the east end): b_20241211_0838_Track04_Sphere_00007 (2024-12-11,
 *    leaf-off, artifacts/r22c/panos/vondelstraat-39/x01-336-0.jpg) and TMX7316010203-001156_pano_0000_001901 (2019).
 *  - Constantijn Huygensstraat side (ring edge 8, 21.6 m, t from the Vondelstraat end): TMX7316010203-002059_pano_0000_003078
 *    (2021-03-24, x02-246-3.jpg, h = (905 - y) / 50): blank brick with two buff dash courses, a white coping at 14.3 m.
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const EV = ringFrame(src.facadeRing, 1), ES = ringFrame(src.facadeRing, 8);
const tx = (x: number) => +(x / 50 - 0.75).toFixed(2);
const hy = (y: number) => +((930 - y) / 50).toFixed(2);

const depthOf = (F: Frame, x: number, z: number) => (x - F.origin[0]) * F.n[0] + (z - F.origin[1]) * F.n[1];
const along = (F: Frame, x: number, z: number) => (x - F.origin[0]) * F.tangent[0] + (z - F.origin[1]) * F.tangent[1];

const GABLE_FOOT = 14.0, APEX = 16.3, TOWER_TOP = 15.1;
const TOWERS = [tx(95), tx(542)], TW = 1.8;

export function buildVondelstraat39(_w: number, _d: number, b: BuildingTools) {
  const temple = (x: number, z: number) => depthOf(EV.f, x, z) > -19.3 && along(EV.f, x, z) < 11.35;
  const surfaces = reshapeShell(src.surfaces, {compress: [{inside: temple, y0: GABLE_FOOT, s: 0}]});
  const flat = (s: Surface) => s.type === 'WallSurface' && Math.max(...s.rings[0].map(p => p[1])) - Math.min(...s.rings[0].map(p => p[1])) < 0.02;
  addShell(b, {...src, surfaces} as never, {wall: 'brick', roof: 'slate', skip: s => flat(s)});
  const sink0 = getSink();
  setSink(0.06, true);
  templeFront(b);
  westWing(b);
  sideWall(b);
  setSink(sink0);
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

/** The low entrance wing (t 11.26-13.45, 7.9 m) and the corner house (t 13.45-16.8, 14.7 m) on the Vondelstraat. */
function westWing(b: BuildingTools) {
  const F = EV.f;
  slab(b, F, 14.0, 0, 5.6, 1.4, 0.14, 'greyBrick');
  for (const y of [hy(800), hy(705), hy(620), hy(545)]) band(b, F, 11.26, 13.45, y, 0.18, 0.07);
  // the raised entrance: double wooden door with a lettered transom panel, on steps
  slab(b, F, tx(652), hy(860), 2.0, hy(735) - hy(860), 0.12, 'bronze', 0.02);
  slab(b, F, tx(652), hy(860), 0.05, hy(735) - hy(860), 0.18, 'dark', 0.02);
  slab(b, F, tx(652), hy(735), 2.3, 0.3, 0.16, 'stone', 0.02);
  for (let k = 0; k < 6; k++) slab(b, F, tx(652), k * 0.23, 2.2, 0.23, 0.3 * (6 - k), 'greyBrick', 0.02);
  lights(b, F, tx(655), 3, 0.42, hy(700), hy(640));
  slab(b, F, 12.35, hy(545), 2.3, 0.3, 0.3, 'stone');
  // the corner house: a tall ground-floor window, two storeys of paired windows under stone lintels
  win(b, F, tx(805), 1.1, hy(830), hy(715), {sill: 'stone'});
  for (const [y0, y1] of [[hy(700), hy(640)], [hy(560), hy(480)], [hy(420), hy(350)]] as const) for (const x of [770, 815]) { win(b, F, tx(x), 0.75, y0, y1); slab(b, F, tx(x), y1 + 0.03, 1.0, 0.18, 0.12, 'stone'); }
  for (const y of [hy(800), hy(620), hy(470)]) band(b, F, 13.45, EV.len, y, 0.16, 0.07);
}

/** The blank Constantijn Huygensstraat hall wall: two buff dash courses and the white coping (x02-246-3, h = (905 - y) / 50). */
function sideWall(b: BuildingTools) {
  const F = ES.f, h = (y: number) => +((905 - y) / 50).toFixed(2);
  for (const y of [h(395), h(760)]) for (let t = 0.3; t < 13.9; t += 0.55) slab(b, F, t, y, 0.3, 0.1, 0.05, 'stone');
  slab(b, F, (7.2 + 14.0) / 2, 14.2, 14.0 - 7.2, 0.2, 0.25, 'concrete');
  // the lower storey in a duller brick up to the lower dash course, along the hall wall (the low garden wall beyond
  // t 14.5 is plain); the set-back rear annex behind that wall keeps its 3DBAG shell
  slab(b, F, 7.22, 0, 14.56, h(760) - 0.05, 0.04, 'greyBrick');
}
