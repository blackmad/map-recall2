import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {archBand, archSlab, getSink, letters, poly, ringFrame, setSink, slab, type Frame} from './nearbar-kit';
import source from './rokin-102-leesmuseum-footprints.json';

/**
 * ROKIN 102, HET LEESMUSEUM (BAG pand 0363100012168349, which also holds Watersteeg 3): the society building of the
 * Sociëteit "Het Leesmuseum", C.B. Posthumus Meyjes sr., 1902-1904 (rijksmonument 518450; the register snapshot links no
 * pand, the BAG address and the GEBOUW LEESMUSEUM plaque on the front tie it to this one). A rose-brown brick front with
 * light stone in three parts: a point-gabled bay with the arched porch on the left, a middle of two great round arches over
 * triple windows, a stone balcony on consoles across the whole front and a six-light round-headed arcade under a bracketed
 * cornice and a tiled roof with dormers, and a narrow tower bay with a tiled pyramid on the right.
 *
 * Massing: the 3DBAG LoD2.2 shell (footprints.json, bag-shell-prepare.ts) already carries the gable (ridge 22.3 m), the
 * middle roof (eaves 16.9 m, ridge 22.1 m) and the tower pyramid (20.2-22.2 m); its sloped planes are drawn in the measured
 * tile red, the flat rear roofs as bitumen.
 *
 * Read from the rectified Gemeente Amsterdam panorama recording_2025-06-16_06-42-40_01738 (2025-06-16, frontal, 22 m,
 * 60 px/m over the whole 13.63 m front from ring vertex 12 to vertex 0; scripts/landmarks/_r22b-crop.ts in the lane) with
 * TMX7316010203-002357_pano_0000_000027 (2021, the roof and dormers) and TMX7316010203-002542_pano_0003_000123 (2022, the
 * ground floor). Crop px -> metres: t = x / 60 along the chord from the south end, h = (1445 - y) / 60 above the pavement.
 * The south 2.16 m of the BAG front (ring edge 12) stands 0.46 m behind the rest (edge 14): the arched porch door is drawn
 * in that recess and a brick skin brings the wall above it flush, as the photo shows one plane from the porch up.
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const F: Frame = ringFrame(src.facadeRing, 14).f; // the Rokin front, t from its south end (vertex 14)
const F12: Frame = ringFrame(src.facadeRing, 12).f; // the recessed porch (edge 12), t from vertex 12
const FN: Frame = ringFrame(src.facadeRing, 2).f; // the Watersteeg return, t from the Rokin corner
const RECESS = 0.46;
/** Crop x (px) -> t on F; crop y (px) -> height. */
const X = (x: number) => +(x / 60 - 2.2).toFixed(3);
const Y = (y: number) => +((1445 - y) / 60).toFixed(3);

const BAY = [X(130), X(398), X(665)]; // first-floor arch bays: gable bay, middle, tower side
const H = {
  plinth: Y(1405), // 0.67
  shop: [Y(1405), Y(1275)] as [number, number], // 0.67-2.83
  mezz: [Y(1240), Y(1180)] as [number, number], // 3.42-4.42 barred windows
  mezzHead: Y(1168),
  balc: [Y(1105), Y(1090)] as [number, number], // 5.67-5.92 balcony slab
  rail: Y(1030), // 6.92
  low: [Y(1090), Y(945)] as [number, number], // 5.92-8.33 lower lights (doors to the balcony)
  impost: [Y(945), Y(915)] as [number, number], // 8.33-8.83
  arch: Y(915), // springing 8.83, inner radius 1.6
  sill2: [Y(712), Y(700)] as [number, number], // 12.22-12.42
  arc2: [Y(700), Y(610)] as [number, number], // 12.42-13.92 arcade lights to their springing
  cornice: [Y(460), Y(440)] as [number, number], // 16.42-16.75
  gableFoot: Y(250), // 19.92
  apex: Y(80), // 22.75
  towerTop: Y(260), // 19.75
};

export function buildRokin102Leesmuseum(_w: number, _d: number, b: BuildingTools) {
  // The 3DBAG front of the middle is two coplanar wall polygons split at t 3.75 (surfaces 61 and 17), right through the
  // middle arch bay; they are replaced by one wall (same plane, same top profile) so the bay's window assembly has one host.
  addShell(b, src as never, {
    wall: 'brick', roof: 'red',
    skip: (_s, i) => i === 61 || i === 17,
    roofFor: s => {
      const ys = s.rings[0].map(p => p[1]);
      return Math.max(...ys) - Math.min(...ys) < 0.25 ? 'concrete' : 'red';
    },
  });
  const sink0 = getSink();
  setSink(0);
  // ... and above the cornice (16.83 m) that wall is the scan of the dormer row: drawn as the tiled roof foot it is
  poly(b, F, 0, 0, [[2.52, 0], [9.31, 0], [9.31, 16.83], [3.75, 16.83], [3.75, 16.9], [2.52, 16.9]], 0.3, 'brick', -0.3);
  poly(b, F, 0, 0, [[3.75, 16.83], [9.31, 16.83], [9.31, 18.0], [3.75, 18.0]], 0.3, 'red', -0.3);
  setSink(0.05, true);
  porch(b);
  groundFloor(b);
  balcony(b);
  firstFloor(b);
  secondFloor(b);
  gableBay(b);
  middleTop(b);
  towerBay(b);
  watersteegReturn(b);
  setSink(sink0);
}

/** A run of lights: dark frame and glass per light, stone mullions between, optional stone transom; returns the run width. */
function lights(b: BuildingTools, f: Frame, t: number, widths: number[], mull: number, y0: number, y1: number, out = 0, frame = 'frame') {
  const total = widths.reduce((a, w) => a + w, 0) + mull * (widths.length - 1);
  let u = t - total / 2;
  for (let i = 0; i < widths.length; i++) {
    const c = u + widths[i] / 2;
    slab(b, f, c, y0 - 0.05, widths[i] + 0.1, y1 - y0 + 0.1, 0.07, frame, out);
    slab(b, f, c, y0, widths[i] - 0.08, y1 - y0 - 0.04, 0.11, 'glass', out);
    if (widths[i] > 0.9) slab(b, f, c, y0, 0.06, y1 - y0, 0.16, frame, out); // the pair of casements in a wide light
    u += widths[i];
    if (i + 1 < widths.length) { slab(b, f, u + mull / 2, y0 - 0.05, mull, y1 - y0 + 0.1, 0.16, 'stone', out); u += mull; }
  }
  return total;
}

/** Round-headed light: frame and glass, springing at ys, radius w/2. */
function roundLight(b: BuildingTools, f: Frame, t: number, y0: number, ys: number, w: number, out = 0) {
  archSlab(b, f, t, y0 - 0.05, w + 0.1, ys - y0 + w / 2 + 0.1, 0.07, 'frame', out, 8);
  archSlab(b, f, t, y0, w - 0.08, ys - y0 + w / 2 - 0.06, 0.11, 'glass', out, 8);
}

/**
 * Stone archivolt with a toothed extrados (voussoirs alternately long and short, as on every arch of this front): inner
 * radius ri, outer ro, the long voussoirs `tooth` further; springing at ys. One extruded polygon.
 */
export function toothedArch(b: BuildingTools, f: Frame, t: number, ys: number, ri: number, ro: number, tooth: number, n: number, d: number, colour: string, out = 0) {
  const pts: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a0 = Math.PI * (1 - i / n), a1 = Math.PI * (1 - (i + 1) / n), R = ro + (i % 2 === 0 ? tooth : 0);
    pts.push([R * Math.cos(a0), R * Math.sin(a0)], [R * Math.cos(a1), R * Math.sin(a1)]);
  }
  for (let i = n; i >= 0; i--) { const a = Math.PI * (1 - i / n); pts.push([ri * Math.cos(a), ri * Math.sin(a)]); }
  poly(b, f, t, ys, pts, d, colour, out);
}

/** Alternating stone quoin blocks up a bay edge. */
function quoins(b: BuildingTools, f: Frame, t: number, y0: number, y1: number, out = 0) {
  let k = 0;
  for (let y = y0; y < y1 - 0.2; y += 0.62, k++) slab(b, f, t + (k % 2 ? 0.07 : -0.07), y, k % 2 ? 0.3 : 0.44, Math.min(0.3, y1 - y), 0.06, 'stone', out);
}

/** The recessed porch (edge 12): the arched double door of panelled wood in a stone archivolt, the brick skin above it. */
function porch(b: BuildingTools) {
  // brick skin over the recess, flush with edge 14, from over the porch arch to the gable rake
  const xL = X(0), x0 = 0;
  poly(b, F, 0, 0, [[xL, 3.45], [x0, 3.45], [x0, H.apex - 0.1], [xL, H.gableFoot]], RECESS, 'brick', -RECESS);
  // the porch reveal: the gap between the skin and the shell under it is closed by the skin's soffit (poly bottom face)
  const tc = 1.02;
  archSlab(b, F12, tc, 0.12, 1.86, 3.05, 0.1, 'ochre', 0, 8);
  slab(b, F12, tc, 0.12, 0.05, 2.1, 0.13, 'dark'); // meeting stiles
  for (const s of [-1, 1]) for (const y of [0.5, 1.4]) slab(b, F12, tc + s * 0.47, y, 0.62, 0.72, 0.13, 'ochre');
  toothedArch(b, F12, tc, 2.17, 0.95, 1.2, 0.14, 7, 0.14, 'stone');
  slab(b, F12, tc - 1.1, 0, 0.22, 2.17, 0.12, 'stone');
  slab(b, F12, tc + 1.1, 0, 0.22, 2.17, 0.12, 'stone');
  slab(b, F12, tc, 0, 1.96, 0.12, 0.25, 'greyBrick'); // threshold step
}

function groundFloor(b: BuildingTools) {
  const t0 = X(0), t1 = X(818);
  slab(b, F, (X(140) + t1) / 2, 0, t1 - X(140), H.plinth, 0.16, 'greyBrick'); // hard-stone plinth
  slab(b, F, (X(140) + t1) / 2, H.plinth, t1 - X(140), 0.1, 0.21, 'stone');
  // the four small lights over the porch, under a stone lintel
  for (const x of [22, 50, 79, 108]) slab(b, F, X(x), Y(1225), 0.34, 0.8, 0.1, 'glass', 0.06);
  slab(b, F, X(60), Y(1232), 2.0, 0.1, 0.12, 'stone');
  slab(b, F, X(60), Y(1168), 2.1, 0.16, 0.14, 'stone');
  quoins(b, F, X(150), 0, H.balc[0]);
  // the second door (Rokin 102) with its stone frame, and the GEBOUW LEESMUSEUM plaque over it
  const dt = X(205);
  slab(b, F, dt, 0.15, 1.12, 2.86, 0.05, 'stone');
  slab(b, F, dt, 0.2, 0.92, 2.7, 0.11, 'ochre');
  slab(b, F, dt, 0.2 + 2.0, 0.92, 0.06, 0.12, 'stone'); // transom
  slab(b, F, X(211), Y(1222) - 0.06, 1.24, 0.92, 0.09, 'stone');
  letters(b, F, 'GEBOUW', X(211), Y(1192), 0.09, 0.034, 0.02, 'green');
  letters(b, F, 'LEESMUSEUM', X(211), Y(1220), 0.09, 0.02, 0.02, 'green', 0.032);
  // two shop windows in stone frames, each under four barred cellar-height lights centred on the arch bays above
  for (const c of [BAY[1], BAY[2]]) {
    // stone surround as four bars (a full backing slab would be the nearest wall plane for the lights above it)
    for (const s of [-1, 1]) slab(b, F, c + s * 1.55, H.shop[0] - 0.12, 0.15, H.shop[1] - H.shop[0] + 0.3, 0.07, 'stone');
    slab(b, F, c, H.shop[1], 3.25, 0.18, 0.07, 'stone');
    // black frame bars round the glass (no backing slab: a frame behind the glass z-fights with it)
    const sh = H.shop[1] - H.shop[0];
    slab(b, F, c, H.shop[0] + 0.06, 2.83, sh - 0.12, 0.12, 'glass');
    for (const s of [-1, 1]) slab(b, F, c + s * 1.445, H.shop[0], 0.06, sh, 0.17, 'dark');
    for (const y of [H.shop[0] + 0.1, H.shop[1] - 0.06]) slab(b, F, c, y, 2.95, 0.06, 0.17, 'dark');
    slab(b, F, c, H.mezz[0] - 0.22, 3.5, 0.22, 0.2, 'stone'); // sill band
    for (const k of [-1.245, -0.415, 0.415, 1.245]) {
      slab(b, F, c + k, H.mezz[0], 0.55, H.mezz[1] - H.mezz[0], 0.12, 'glass');
      for (const u of [-0.17, 0, 0.17]) slab(b, F, c + k + u, H.mezz[0], 0.035, H.mezz[1] - H.mezz[0], 0.17, 'bronze');
      slab(b, F, c + k, H.mezz[0], 0.55, 0.05, 0.14, 'frame');
    }
    slab(b, F, c, H.mezzHead, 3.5, 0.18, 0.15, 'stone'); // lintel band
  }
  quoins(b, F, X(795), 0, H.balc[0]);
  slab(b, F, (t0 + t1) / 2 + 1.1, Y(1250), t1 - X(130), 0.08, 0.1, 'stone'); // band over the shop windows
}

/** The stone balcony across the whole front: slab on nine consoles, stone posts and a wrought-iron railing. */
function balcony(b: BuildingTools) {
  const t0 = X(0), t1 = X(818), D = 0.82;
  for (const x of [45, 155, 262, 350, 445, 535, 625, 718, 805]) {
    const t = X(x);
    slab(b, F, t, H.balc[0] - 0.55, 0.24, 0.55, D - 0.05, 'stone');
    slab(b, F, t, H.balc[0] - 1.3, 0.2, 0.75, 0.42, 'stone');
    slab(b, F, t, H.balc[0] - 1.9, 0.16, 0.6, 0.2, 'stone');
  }
  // the slab spans both planes: over the porch it reaches back to the recessed wall
  slab(b, F, (t0 + t1) / 2, H.balc[0], t1 - t0, H.balc[1] - H.balc[0], D, 'stone');
  slab(b, F, (t0 + t1) / 2, H.balc[0] - 0.08, t1 - t0 + 0.1, 0.08, D + 0.05, 'stone');
  for (const x of [8, 140, 248, 345, 450, 540, 630, 722, 812]) slab(b, F, X(x), H.balc[1], 0.2, H.rail - H.balc[1], 0.2, 'stone', D - 0.22);
  slab(b, F, (t0 + t1) / 2, H.rail - 0.06, t1 - t0, 0.07, 0.07, 'bronze', D - 0.15);
  slab(b, F, (t0 + t1) / 2, H.balc[1] + 0.12, t1 - t0, 0.05, 0.05, 'bronze', D - 0.14);
  slab(b, F, (t0 + t1) / 2, H.rail - 0.32, t1 - t0, 0.035, 0.04, 'bronze', D - 0.13);
  const posts = [8, 140, 248, 345, 450, 540, 630, 722, 812].map(X);
  for (let t = t0 + 0.12; t < t1 - 0.05; t += 0.16) if (posts.every(p => Math.abs(p - t) > 0.15)) slab(b, F, t, H.balc[1] + 0.12, 0.025, H.rail - H.balc[1] - 0.18, 0.025, 'bronze', D - 0.13);
  // the top rail returns to the wall at both ends (no bars there: they would stand on the end posts' faces)
  for (const t of [t0 + 0.06, t1 - 0.06]) slab(b, F, t, H.rail - 0.06, 0.05, 0.07, D - 0.15, 'bronze');
}

/** The three great arches of the first floor: triple doors and lights under a transom, a fanlight tympanum, toothed archivolts. */
function firstFloor(b: BuildingTools) {
  const t0 = X(0), t1 = X(818);
  slab(b, F, (t0 + t1) / 2, H.impost[0], t1 - t0, H.impost[1] - H.impost[0], 0.12, 'stone'); // impost band across the front
  for (const c of BAY) {
    const w = lights(b, F, c, [0.55, 1.3, 0.55], 0.27, H.low[0], H.low[1]);
    // tympanum: the whole half-round is glazed, a round-headed centre light between two curved side lights
    slab(b, F, c, H.arch, w + 0.3, 0.06, 0.16, 'frame');
    archSlab(b, F, c, H.arch, 3.2, 1.6, 0.05, 'stone', 0, 12);
    archSlab(b, F, c, H.arch + 0.04, 3.1, 1.52, 0.1, 'glass', 0, 12);
    for (const s of [-1, 1]) slab(b, F, c + s * 0.7, H.arch, 0.09, 1.3, 0.12, 'stone');
    archBand(b, F, c, H.arch, 1.5, 1.25, 0.08, 0.15, 'frame', 0, 8);
    toothedArch(b, F, c, H.arch, 1.6, 1.98, 0.2, 11, 0.14, 'stone');
  }
}

/** Second floor: the middle's six round-headed lights in pairs with colonnettes; the side bays' smaller arches and balconettes. */
function secondFloor(b: BuildingTools) {
  slab(b, F, (X(278) + X(660)) / 2, H.sill2[0], X(660) - X(278), H.sill2[1] - H.sill2[0], 0.16, 'stone');
  const xs = [305, 362, 439, 496, 572, 630];
  for (const x of xs) {
    const t = X(x);
    roundLight(b, F, t, H.arc2[0], H.arc2[1], 0.66);
    toothedArch(b, F, t, H.arc2[1], 0.36, 0.5, 0.1, 5, 0.12, 'stone');
  }
  for (const x of [334, 468, 601]) slab(b, F, X(x), H.arc2[0], 0.16, H.arc2[1] - H.arc2[0], 0.14, 'stone'); // colonnettes
  slab(b, F, (X(278) + X(660)) / 2, H.arc2[1] - 0.12, X(660) - X(278), 0.12, 0.17, 'stone'); // impost line of the arcade
  // the gable bay: a smaller arch over a triple light with a balconette
  const c1 = BAY[0] + 0.04;
  lights(b, F, c1, [0.45, 1.0, 0.45], 0.2, Y(695), Y(605));
  archSlab(b, F, c1, Y(605), 2.9, 1.45, 0.04, 'stone', 0, 10);
  roundLight(b, F, c1, Y(605) + 0.05, Y(605) + 0.4, 1.0, 0.04);
  toothedArch(b, F, c1, Y(605), 1.45, 1.78, 0.18, 9, 0.14, 'stone');
  balconette(b, c1, Y(752), 1.55);
  // the tower bay: one tall round-headed light with its balconette
  const c3 = X(767);
  roundLight(b, F, c3, Y(735), Y(600), 0.9);
  toothedArch(b, F, c3, Y(600), 0.5, 0.72, 0.12, 7, 0.14, 'stone');
  balconette(b, c3, Y(752), 1.3);
  slab(b, F, c3, Y(735) - 0.15, 1.1, 0.15, 0.18, 'stone');
}

function balconette(b: BuildingTools, t: number, y: number, w: number) {
  slab(b, F, t, y - 0.12, w, 0.12, 0.45, 'stone');
  for (const s of [-1, 1]) slab(b, F, t + s * (w / 2 - 0.12), y - 0.5, 0.14, 0.38, 0.32, 'stone');
  slab(b, F, t, y + 0.95, w, 0.05, 0.05, 'bronze', 0.38);
  for (let u = -w / 2 + 0.05; u <= w / 2 - 0.04; u += 0.13) slab(b, F, t + u, y, 0.025, 0.95, 0.025, 'bronze', 0.38);
  for (const s of [-1, 1]) for (let o = 0.05; o < 0.4; o += 0.13) slab(b, F, t + s * (w / 2 - 0.02), y, 0.025, 0.95, 0.025, 'bronze', o);
}

/** The point gable: stone copings with kneelers and a finial, stone bands, the triple, pair and top lights, quoins. */
function gableBay(b: BuildingTools) {
  const tl = X(0), tr = X(268), ta = X(135), foot = H.gableFoot, apex = H.apex;
  const rake = (t0: number, t1: number, y0: number, y1: number) => {
    const dx = t1 - t0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L * 0.32, ny = dx / L * 0.32;
    poly(b, F, 0, 0, [[t0, y0], [t1, y1], [t1 + nx, y1 + ny], [t0 + nx, y0 + ny]], 0.22, 'stone');
  };
  rake(tl, ta, foot, apex);
  rake(ta, tr, apex, foot);
  for (const t of [tl + 0.2, tr - 0.2]) slab(b, F, t, foot - 0.25, 0.5, 0.5, 0.26, 'stone');
  slab(b, F, ta, apex, 0.28, 0.45, 0.22, 'stone');
  slab(b, F, ta, apex + 0.45, 0.16, 0.5, 0.18, 'stone');
  slab(b, F, ta, apex - 0.6, 0.32, 0.4, 0.24, 'stone');
  // bands and lights
  slab(b, F, (tl + tr) / 2, Y(440), tr - tl, 0.2, 0.14, 'stone');
  lights(b, F, X(130), [0.55, 0.55, 0.55], 0.2, Y(430), Y(360));
  slab(b, F, X(130), Y(360), 2.4, 0.22, 0.15, 'stone');
  slab(b, F, X(130), Y(345), 2.6, 0.1, 0.2, 'stone');
  lights(b, F, X(130), [0.42, 0.42], 0.16, Y(340), Y(300));
  slab(b, F, X(130), Y(340) - 0.22, 1.4, 0.16, 0.15, 'stone');
  slab(b, F, X(130), Y(300), 1.3, 0.18, 0.15, 'stone');
  lights(b, F, X(131), [0.42], 0, Y(232), Y(190));
  slab(b, F, X(131), Y(190), 0.8, 0.14, 0.15, 'stone');
  slab(b, F, X(131), Y(232) - 0.14, 0.75, 0.14, 0.15, 'stone');
  quoins(b, F, X(260), H.balc[1], foot);
}

/** The middle's bracketed cornice, its dormers on the tiled roof. */
function middleTop(b: BuildingTools) {
  const t0 = X(265), t1 = X(675), tc = (t0 + t1) / 2;
  slab(b, F, tc, H.cornice[0], t1 - t0, H.cornice[1] - H.cornice[0], 0.55, 'sandstone');
  slab(b, F, tc, H.cornice[1], t1 - t0 + 0.06, 0.08, 0.6, 'sandstone');
  slab(b, F, tc, H.cornice[0] - 0.12, t1 - t0, 0.12, 0.2, 'stone');
  for (let x = 278; x <= 662; x += 48) {
    slab(b, F, X(x), H.cornice[0] - 0.7, 0.12, 0.7, 0.18, 'sandstone');
    slab(b, F, X(x), H.cornice[0] - 0.25, 0.12, 0.25, 0.42, 'sandstone');
  }
  // The 3DBAG front wall stands to 18.0 m over t 3.7-9.2 (its scan of the dormer row, drawn tile red in the builder's
  // replacement wall): the lower dormers stand on that plane; the upper tier and the gable-side dormer stand back on the slope.
  const dormer = (t: number, w: number, y0: number, h: number, back: number, front: number, cols: number) => {
    slab(b, F, t, y0, w, h, back + front, 'slate', -back);
    slab(b, F, t, y0 + h, w + 0.24, 0.14, back + front + 0.15, 'slate', -back);
    const lw = (w - 0.24) / cols;
    for (let i = 0; i < cols; i++) {
      const c = t - (w - 0.24) / 2 + lw * (i + 0.5);
      slab(b, F, c, y0 + 0.1, lw, h - 0.2, 0.05, 'white', front);
      slab(b, F, c, y0 + 0.16, lw - 0.1, h - 0.32, 0.11, 'glass', front);
    }
  };
  dormer(X(468), 2.55, 16.95, 1.1, 2.6, 0.16, 4); // lower tier of the middle dormer (y 430-370)
  dormer(X(458), 1.75, 18.55, 0.62, 3.2, -1.1, 3); // its upper tier (y 365-305), on the slope
  dormer(3.15, 1.0, 17.22, 1.0, 2.2, -0.24, 1); // the dormer next to the gable (y 430-365; 0.87 m wide on the photo, 1.0 m so its front hosts its light)
  dormer(X(593), 1.05, 16.95, 1.1, 2.4, 0.16, 1); // the dormer next to the tower
  quoins(b, F, X(660), H.balc[1], H.towerTop);
}

/** The tower bay: the paired light, the bracketed cornice on two faces, the finial on the tiled pyramid. */
function towerBay(b: BuildingTools) {
  const t0 = X(655), t1 = X(818), tc = (t0 + t1) / 2;
  lights(b, F, X(767), [0.42, 0.42], 0.16, Y(445), Y(355));
  slab(b, F, X(767), Y(445) - 0.16, 1.4, 0.16, 0.16, 'stone');
  slab(b, F, X(767), Y(355), 1.4, 0.24, 0.16, 'stone');
  const top = H.towerTop;
  slab(b, F, tc, top, t1 - t0 + 0.4, 0.35, 0.5, 'sandstone');
  slab(b, F, tc, top - 0.2, t1 - t0, 0.2, 0.18, 'stone');
  for (let t = t0 + 0.15; t < t1; t += 0.62) slab(b, F, t, top - 0.6, 0.12, 0.6, 0.3, 'sandstone');
  slab(b, FN, 1.65, top, 3.6, 0.35, 0.5, 'sandstone');
  for (let t = 0.3; t < 3.4; t += 0.62) slab(b, FN, t, top - 0.6, 0.12, 0.6, 0.3, 'sandstone');
  // finial on the pyramid apex (3DBAG apex 22.2 m over x 4.0, z -2.3)
  const g = new T.CylinderGeometry(0.06, 0.1, 0.9, 6).translate(4.0, 22.2 + 0.4, -2.3);
  b.add(g, 'bronze' as never);
  b.add(new T.SphereGeometry(0.13, 8, 6).translate(4.0, 22.95, -2.3), 'bronze' as never);
}

/** The Watersteeg return (inferred: no panorama sees it): the plinth, impost band and quoins wrap the corner. */
function watersteegReturn(b: BuildingTools) {
  slab(b, FN, 2.1, 0, 4.2, H.plinth, 0.12, 'greyBrick');
  slab(b, FN, 2.1, H.impost[0], 4.2, H.impost[1] - H.impost[0], 0.12, 'stone');
  quoins(b, FN, 0.2, 0, H.towerTop);
}


