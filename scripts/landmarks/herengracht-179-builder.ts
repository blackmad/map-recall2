import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {archBand, getSink, poly, put, ringFrame, roofHeightAt, segBand, setSink, slab} from './nearbar-kit';
import source from './herengracht-179-footprints.json';

/**
 * HERENGRACHT 179-189 (BAG pand 0363100012176936): the Associatie Cassa bank, C.B. Posthumus Meyjes 1900-1902, a
 * Berlage-tinged Nieuwe Kunst front of hard stone and tuff over 38 m in seven bays of different widths (rijksmonument
 * 518339; register text in herengracht-179-brief.md), and, in the same pand south-west of it, a five-storey red-brick
 * office block of five axes.
 *
 * Massing: the 3DBAG LoD2.2 shell (footprints.json, bag-shell-prepare.ts), whose wall tops already carry the bank's
 * point gable (t 0.7-7.0, 23.9 m), top gable (28.7-33.4, 21.3 m) and corner tower (34.3-37.8, 22.9 m).
 *
 * Read from the rectified Gemeente Amsterdam panorama TMX7316010203-001975_pano_0000_000431 (2021, w01-299.jpg,
 * 37.84 px/m; CC BY 4.0) with TMX7316010203-000355_pano_0000_000975 (2017) and the aimed view for the gable tops the crop
 * cuts at 20 m. t = x / 37.84 from the north-east end of the front (ring edge 8); h = (765 - y) / 37.84 from the street,
 * where the parked cars stand (the crop base is the canal quay 1.5 m lower). The bank's cornice crown lands at 18.6 m
 * over the 3DBAG eaves at 17.24 m (its lower mansard face stands behind the cornice).
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const EF = ringFrame(src.facadeRing, 8);
const F = EF.f;
const tX = (x: number) => +(x / 37.84).toFixed(3);
const hY = (y: number) => +((765 - y) / 37.84).toFixed(3);

const H = {
  water: [hY(680), hY(665)] as [number, number], // 2.25-2.64 water table over the rustica
  bel: [hY(615), hY(455)] as [number, number], // 3.96-8.19 bel-etage glass
  belTransom: hY(520),
  belHood: [hY(455), hY(437)] as [number, number],
  string1: hY(395), // 9.78
  piano: [hY(390), hY(230)] as [number, number], // 9.91-14.14 first-floor glass to the arch crown
  pianoTransom: hY(285),
  mezz: [hY(182), hY(128)] as [number, number], // 15.41-16.83
  corbels: [hY(110), hY(85)] as [number, number], // 17.31-17.97
  crown: hY(62), // 18.58
};
/** The bank's bays: axes of the four middle bays (triple windows under segmental arches). */
const MID = [tX(385), tX(557), tX(730), tX(905)];
const BANK_END = 38.1;

export function buildHerengracht179(_w: number, _d: number, b: BuildingTools) {
  // shell: stone for the bank's walls (front block, behind its 38 m front), brick for the office block and the rest of the pand
  const onFront = (s: Surface) => {
    const r = s.rings[0], cx = r.reduce((a, p) => a + p[0], 0) / r.length, cz = r.reduce((a, p) => a + p[2], 0) / r.length;
    return {t: (cx - F.origin[0]) * F.tangent[0] + (cz - F.origin[1]) * F.tangent[1], d: (cx - F.origin[0]) * F.n[0] + (cz - F.origin[1]) * F.n[1]};
  };
  addShell(b, src as never, {
    wall: 'brick', roof: 'slate',
    wallFor: s => { const a = onFront(s); return a.t > -0.3 && a.t < BANK_END && a.d > -14 ? 'stone' : 'brick'; },
    roofFor: s => {
      const ys = s.rings[0].map(p => p[1]);
      return Math.max(...ys) - Math.min(...ys) < 0.15 ? 'concrete' : 'slate';
    },
  });
  const sink0 = getSink();
  setSink(0.05, true);
  rustica(b, 7.2, BANK_END - 0.1);
  gableBay(b);
  for (const t of MID) middleBay(b, t);
  piers(b);
  topGableBay(b);
  towerBay(b);
  cornice(b, 7.15, tX(1086) - 0.05);
  cornice(b, tX(1265) + 0.05, 34.2);
  mansardSkin(b, 7.25, 28.6);
  for (const t of MID) dormer(b, t);
  chimneys(b);
  fence(b);
  brickBlock(b);
  setSink(sink0);
}

/** Hard-stone souterrain zone to the water table, with coursed joints. */
function rustica(b: BuildingTools, t0: number, t1: number) {
  const tc = (t0 + t1) / 2, w = t1 - t0;
  slab(b, F, tc, 0, w, H.water[0], 0.1, 'greyBrick');
  for (let y = 0.05; y < H.water[0] - 0.2; y += 0.45) slab(b, F, tc, y, w - 0.06, 0.4, 0.15, 'greyBrick');
  slab(b, F, tc, H.water[0], w + 0.06, H.water[1] - H.water[0], 0.3, 'greyBrick'); // water table
  slab(b, F, tc, H.water[1], w, H.bel[0] - 0.25 - H.water[1], 0.08, 'stone');
}

/** Barred souterrain window pair. */
function cellarPair(b: BuildingTools, t: number, gap: number) {
  for (const s of [-1, 1]) {
    const c = t + s * gap / 2;
    slab(b, F, c, 0.92, 0.55, 1.18, 0.21, 'glass');
    for (const k of [-0.18, -0.06, 0.06, 0.18]) slab(b, F, c + k, 0.92, 0.03, 1.18, 0.26, 'bronze');
    slab(b, F, c, 0.82, 0.7, 0.1, 0.3, 'greyBrick');
  }
}

/**
 * A run of lights between stone mullions: each light its own dark frame and glass, a stone mullion in each gap (never over
 * the glass), a stone transom across and a sill; `seg` adds the segmental archivolt and hood mould.
 */
function lights(b: BuildingTools, t: number, widths: number[], mull: number, y0: number, y1: number, transom: number | null, head: 'flat' | 'seg' = 'flat', out = 0) {
  const total = widths.reduce((a, w) => a + w, 0) + mull * (widths.length - 1);
  let u = t - total / 2;
  for (let i = 0; i < widths.length; i++) {
    const c = u + widths[i] / 2;
    slab(b, F, c, y0 - 0.07, widths[i] + 0.12, y1 - y0 + 0.14, 0.08, 'frame', out);
    slab(b, F, c, y0, widths[i], y1 - y0, 0.13, 'glass', out);
    u += widths[i];
    if (i + 1 < widths.length) { slab(b, F, u + mull / 2, y0 - 0.07, Math.max(0.06, mull - 0.13), y1 - y0 + 0.14, 0.2, 'stone', out); u += mull; }
  }
  if (transom !== null) slab(b, F, t, transom, total, 0.14, 0.2, 'stone', out);
  slab(b, F, t, y0 - 0.22, total + 0.4, 0.15, 0.3, 'stone', out); // sill
  if (head === 'seg') {
    segBand(b, F, t, y1 - 0.05, total + 0.5, 0.5, 0.28, 0.28, 'stone', out); // archivolt
    segBand(b, F, t, y1 + 0.2, total + 0.9, 0.55, 0.12, 0.34, 'sandstone', out); // hood mould
  }
}

/** The bank piers between the bays: stone strips proud of the wall from the water table to the cornice. */
function piers(b: BuildingTools) {
  const edges = [7.15, tX(462), tX(642), tX(815), tX(1000), tX(1035), tX(1300), 34.25];
  for (const e of edges) slab(b, F, e, H.water[1], 0.55, H.corbels[0] - H.water[1], 0.12, 'stone');
  // string courses across the bank front
  for (const y of [H.string1 - 0.3, H.mezz[0] - 0.45]) slab(b, F, (7.2 + BANK_END) / 2, y, BANK_END - 7.3, 0.14, 0.2, 'sandstone');
}

function middleBay(b: BuildingTools, t: number) {
  cellarPair(b, t, 1.2);
  // bel-etage: triple light with transom under a stone lintel and hood
  lights(b, t, [0.53, 1.06, 0.53], 0.4, H.bel[0], H.bel[1], H.belTransom);
  slab(b, F, t, H.belHood[0], 3.4, 0.35, 0.22, 'stone');
  slab(b, F, t, H.belHood[0] + 0.35, 3.6, 0.12, 0.32, 'sandstone');
  slab(b, F, t, 8.8, 0.7, 0.38, 0.12, 'sandstone'); // the small vent panel over it (y 400-415)
  // piano nobile: triple light with transom under a segmental arch and archivolt
  lights(b, t, [0.5, 1.03, 0.5], 0.42, H.piano[0], H.piano[1] - 0.25, H.pianoTransom, 'seg');
  // mezzanine: four lights between stone piers
  lights(b, t, [0.45, 0.45, 0.45, 0.45], 0.33, H.mezz[0], H.mezz[1], null);
  slab(b, F, t, H.mezz[1] + 0.05, 3.2, 0.18, 0.2, 'stone');
}

/** Corbel table, bed mould and cornice with dies on its crown. */
function cornice(b: BuildingTools, t0: number, t1: number) {
  const tc = (t0 + t1) / 2, w = t1 - t0, [c0, c1] = H.corbels;
  slab(b, F, tc, c0 - 0.15, w, 0.15, 0.18, 'stone');
  for (let x = t0 + 0.3; x < t1 - 0.15; x += 0.8) slab(b, F, x, c0, 0.22, c1 - c0, 0.36, 'stone');
  slab(b, F, tc, c1, w, 0.16, 0.44, 'sandstone');
  slab(b, F, tc, c1 + 0.16, w + 0.05, H.crown - c1 - 0.16, 0.6, 'stone');
  for (let x = t0 + 0.6; x < t1 - 0.3; x += 1.6) slab(b, F, x, H.crown, 0.3, 0.3, 0.32, 'stone', 0.2);
}

/** Slate skin on the lower mansard face behind the cornice: from the crown (0.3 out) to the roof at 1 m back. */
function mansardSkin(b: BuildingTools, t0: number, t1: number) {
  const y0 = H.crown - 0.05, y1 = 20.3;
  const s = new T.Shape([new T.Vector2(0, 0), new T.Vector2(0.3, 0), new T.Vector2(-0.8, y1 - y0), new T.Vector2(-1.2, y1 - y0), new T.Vector2(-1.2, 0)]);
  const g = new T.ExtrudeGeometry(s, {depth: t1 - t0, bevelEnabled: false});
  g.rotateY(-Math.PI / 2).translate(t1, 0, 0);
  put(b, F, g, 0, y0, 0, 'slate');
}

/** Dormer on the mansard over a middle axis: a box with two lights, white trim and a lean-to roof. */
function dormer(b: BuildingTools, t: number) {
  // unsunk: a sunk pane would reach back through the slate skin behind the dormer front
  const sink = getSink();
  setSink(0);
  const y0 = 18.95, w = 1.7, h = 1.25, out = -0.05; // the front stands proud of the slate skin (at 19 m it is 0.05 behind the wall plane)
  slab(b, F, t, y0, w, h, 1.5, 'concrete', out - 1.45); // painted cheeks and front; the slate lean-to covers it
  for (const s of [-1, 1]) slab(b, F, t + s * 0.35, y0 + 0.15, 0.55, h - 0.35, 0.1, 'glass', out + 0.03);
  slab(b, F, t, y0 + 0.08, w - 0.1, 0.08, 0.1, 'white', out + 0.08);
  slab(b, F, t, y0 + h - 0.2, w - 0.1, 0.08, 0.1, 'white', out + 0.08);
  for (const s of [-1, 0, 1]) slab(b, F, t + s * 0.72, y0 + 0.1, 0.08, h - 0.28, 0.1, 'white', out + 0.08);
  // lean-to roof falling forward from the slope
  const r = new T.Shape([new T.Vector2(0, 0), new T.Vector2(0.45, 0), new T.Vector2(-1.4, 0.55), new T.Vector2(-1.4, 0)]);
  const g = new T.ExtrudeGeometry(r, {depth: w + 0.2, bevelEnabled: false});
  g.rotateY(-Math.PI / 2).translate((w + 0.2) / 2, 0, 0);
  put(b, F, g, t, y0 + h, out, 'slate');
  setSink(sink, true);
}

/** Four rendered chimneys with projecting caps on the ridge of the bank's roof. */
function chimneys(b: BuildingTools) {
  for (const t of [9.2, 16.9, 21.7, 26.6]) {
    const d = 3.6, x = F.origin[0] + F.tangent[0] * t - F.n[0] * d, z = F.origin[1] + F.tangent[1] * t - F.n[1] * d;
    const base = (roofHeightAt(src.surfaces, x, z) ?? 23.4) - 0.6;
    slab(b, F, t, base, 0.8, 25.0 - base, 0.6, 'stone', -d - 0.3);
    slab(b, F, t, 25.0, 1.05, 0.14, 0.85, 'sandstone', -d - 0.42);
  }
}

/** Natural-stone posts and a wrought-iron fence before the souterrain, 1.55 m out. */
function fence(b: BuildingTools) {
  const out = 1.55, posts = [7.4, tX(462), tX(642), tX(815), tX(1000), tX(1300), tX(1340)];
  for (const p of posts) slab(b, F, p, 0, 0.32, 1.25, 0.32, 'stone', out);
  for (let i = 0; i + 1 < posts.length; i++) {
    const a = posts[i] + 0.2, c = posts[i + 1] - 0.2, m = (a + c) / 2;
    if (c - a < 0.4) continue;
    slab(b, F, m, 0.15, c - a, 0.05, 0.05, 'bronze', out + 0.13);
    slab(b, F, m, 0.95, c - a, 0.06, 0.05, 'bronze', out + 0.13);
    for (let x = a + 0.2; x < c - 0.1; x += 0.45) slab(b, F, x, 0.15, 0.03, 0.85, 0.03, 'bronze', out + 0.14);
  }
}

/** The north-east bay: entrance arch, pedimented triple window, the piano-nobile triple, upper triple and the point gable. */
function gableBay(b: BuildingTools) {
  const t0 = 0.85, t1 = 6.9, tc = tX(122), w = t1 - t0; // inside the 3DBAG gable wall's 0.71-7.0 steps
  // ground: hard-stone base, the low entrance arch over a dark porch
  for (const [a, c] of [[t0, tc - 1.7], [tc + 1.7, t1]]) slab(b, F, (a + c) / 2, 0, c - a, H.water[1], 0.16, 'greyBrick');
  slab(b, F, tc, 0, 3.1, 4.5, 0.1, 'dark'); // the porch, dark between the piers
  for (const s of [-1, 1]) slab(b, F, tc + s * 1.85, 0, 0.5, 4.6, 0.36, 'stone');
  segBand(b, F, tc, 4.55, 4.2, 1.25, 0.45, 0.36, 'stone');
  slab(b, F, tc, 0.6, 1.4, 2.4, 0.08, 'dark', 0.16); // door leaves in the porch
  slab(b, F, tc, 6.15, w - 0.3, 0.3, 0.24, 'sandstone');
  // pedimented triple over the arch, single lights on the narrow axis beside it
  lights(b, tc, [0.45, 0.6, 0.45], 0.22, hY(500), hY(450), null);
  slab(b, F, tc, hY(445), 3.6, 0.18, 0.3, 'stone');
  poly(b, F, tc, hY(440), [[-2.05, 0], [2.05, 0], [0, 1.0]], 0.3, 'stone');
  const ts = tX(225);
  for (const [y0, y1] of [[4.4, 5.7], [7.0, 8.2], [10.3, 13.5], [15.6, 16.8]]) lights(b, ts, [0.6], 0, y0, y1, null);
  // piano nobile and the upper triple with transoms under stone hoods
  lights(b, tc, [0.75, 0.95, 0.75], 0.25, H.piano[0] + 0.1, hY(225), hY(280));
  slab(b, F, tc, hY(225) + 0.1, 3.9, 0.3, 0.28, 'stone');
  lights(b, tc, [0.6, 0.75, 0.6], 0.22, hY(155), hY(45), hY(90));
  slab(b, F, tc, hY(45) + 0.12, 3.4, 0.25, 0.28, 'stone');
  // the point gable over the cornice line: stone skin, raking copings, foot pinnacles and the finial
  const g0 = hY(45) + 0.37, peak = 23.9, half = w / 2, gc = (t0 + t1) / 2; // skin from the upper triple's hood (19.4 m)
  poly(b, F, gc, g0, [[-half, 0], [half, 0], [half, 0.6], [0, peak - g0], [-half, 0.6]], 0.16, 'stone');
  for (const s of [-1, 1]) {
    const len = Math.hypot(half, peak - g0 - 0.6), ang = Math.atan2(peak - g0 - 0.6, half);
    const c = new T.BoxGeometry(len + 0.3, 0.32, 0.4).translate(0, 0.16, 0.2).rotateZ(s < 0 ? ang : -ang);
    put(b, F, c, gc + s * half / 2, g0 + 0.6 + (peak - g0 - 0.6) / 2 - 0.1, 0, 'sandstone');
    slab(b, F, gc + s * (half - 0.15), g0 - 0.6, 0.5, 2.0, 0.5, 'stone');
    put(b, F, new T.ConeGeometry(0.22, 1.1, 4).rotateY(Math.PI / 4).translate(0, 0.55, 0.25), gc + s * (half - 0.15), g0 + 1.4, 0, 'stone');
  }
  slab(b, F, gc, peak - 0.3, 0.5, 0.9, 0.45, 'stone');
  put(b, F, new T.ConeGeometry(0.2, 1.0, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0.22), gc, peak + 0.6, 0, 'stone');
  // two window storeys in the gable: a triple, then a pair
  // unsunk: on the gable skin, a sunk pane would reach back through the 3DBAG gable roof
  const sink = getSink();
  setSink(0);
  lights(b, gc, [0.5, 0.6, 0.5], 0.22, 19.85, 20.95, null, 'flat', 0.16);
  lights(b, gc, [0.45, 0.45], 0.22, 21.55, 22.4, null, 'flat', 0.16);
  slab(b, F, gc, 21.1, 3.0, 0.14, 0.24, 'sandstone', 0.16);
  setSink(sink, true);
}

/** The wide south-west bay under the top gable: four-light ranges, the entablature with pilaster capitals, the gable. */
function topGableBay(b: BuildingTools) {
  const tc = (tX(1055) + tX(1280)) / 2; // 30.89
  cellarPair(b, tc - 1.0, 1.2);
  cellarPair(b, tc + 1.2, 1.3);
  const four = [1.05, 1.05, 1.15, 1.15];
  lights(b, tc, four, 0.5, H.bel[0], hY(465), hY(525));
  // entablature over the bel-etage with pilaster capitals on the mullions (y 425-465)
  slab(b, F, tc, hY(465) + 0.05, 6.4, hY(425) - hY(465) - 0.05, 0.22, 'stone');
  slab(b, F, tc, hY(425), 6.6, 0.14, 0.34, 'sandstone');
  for (const k of [-1.5, 0, 1.5]) slab(b, F, tc + k * 1.08, hY(465), 0.5, 0.75, 0.34, 'stone');
  lights(b, tc, four, 0.5, H.piano[0], hY(240), hY(290));
  slab(b, F, tc, hY(240) + 0.08, 6.3, 0.3, 0.28, 'stone');
  // mezzanine and the lights under the gable
  for (const x of [1070, 1148, 1188, 1267]) lights(b, tX(x), [0.62], 0, H.mezz[0] + 0.05, H.mezz[1] - 0.25, null);
  for (const x of [1149, 1189]) lights(b, tX(x), [0.62], 0, hY(125), hY(100), null);
  // balustraded parapets either side of the gable over the cornice (x 1035-1100, 1240-1300)
  for (const [a, c] of [[tX(1035), tX(1086)], [tX(1265), tX(1300)]]) {
    slab(b, F, (a + c) / 2, H.crown, c - a, 0.12, 0.5, 'stone');
    for (let x = a + 0.15; x < c - 0.1; x += 0.3) slab(b, F, x, H.crown + 0.12, 0.12, 0.55, 0.3, 'stone', 0.1);
    slab(b, F, (a + c) / 2, H.crown + 0.67, c - a, 0.12, 0.5, 'stone');
  }
  // the top gable (3DBAG 28.7-33.4 to 21.3 m): stepped shoulders, pier pinnacles, a half-round tympanum
  const g0 = tX(1086), g1 = tX(1265), gc = (g0 + g1) / 2, half = (g1 - g0) / 2, base = 17.75; // over the lights at 16.9-17.6
  poly(b, F, gc, base, [[-half, 0], [half, 0], [half, 3.1], [half - 0.6, 3.1], [half - 0.6, 3.5], [0.4, 4.0], [-0.4, 4.0], [-half + 0.6, 3.5], [-half + 0.6, 3.1], [-half, 3.1]], 0.14, 'stone');
  for (const s of [-1, 1]) {
    slab(b, F, gc + s * (half - 0.25), base, 0.5, 3.6, 0.42, 'stone');
    put(b, F, new T.ConeGeometry(0.22, 0.9, 4).rotateY(Math.PI / 4).translate(0, 0.45, 0.25), gc + s * (half - 0.25), base + 3.6, 0, 'stone');
  }
  slab(b, F, gc, base + 3.95, 1.0, 0.18, 0.36, 'sandstone');
  archBand(b, F, gc, hY(80), 2.0, 1.0, 0.2, 0.32, 'stone', 0, 10);
  poly(b, F, gc, hY(80), Array.from({length: 11}, (_, i) => { const a = Math.PI * i / 10; return [-0.8 * Math.cos(a), 0.8 * Math.sin(a)] as [number, number]; }), 0.18, 'sandstone');
}

/** The narrow corner bay: single windows, the door under its five-sided pediment, the tower top with its slate hip roof. */
function towerBay(b: BuildingTools) {
  const tc = tX(1384), t0 = 34.3, t1 = 37.8;
  // door with the five-sided pediment (x 1350-1412, y 640-740)
  slab(b, F, tc, 0, 1.6, H.water[1] + 0.1, 0.12, 'greyBrick');
  slab(b, F, tc, 0.66, 1.15, 1.9, 0.18, 'dark');
  for (const s of [-1, 1]) for (const [y0, y1] of [[0.85, 1.6], [1.75, 2.4]]) slab(b, F, tc + s * 0.27, y0, 0.4, y1 - y0, 0.22, 'dark');
  for (const s of [-1, 1]) slab(b, F, tc + s * 0.75, 0.6, 0.22, 2.0, 0.26, 'stone');
  poly(b, F, tc, 2.6, [[-0.86, 0], [0.86, 0], [0.86, 0.35], [0, 0.72], [-0.86, 0.35]], 0.3, 'stone');
  // single lights up the bay
  for (const [y0, y1] of [[4.36, 6.08], [6.26, 7.8], [10.6, 12.5], [15.1, 17.2]]) lights(b, tc, [0.85], 0, y0, y1, null);
  // the tower top over the cornice line (3DBAG wall to 22.9 m): a stone block with a slate hip roof and a finial
  const tw = t1 - t0, tm = (t0 + t1) / 2;
  slab(b, F, tm, 17.3, tw + 0.1, 0.3, 0.5, 'sandstone');
  slab(b, F, tm, 17.6, tw, 3.0, 0.2, 'stone');
  lights(b, tm, [0.5, 0.5], 0.2, 18.4, 19.9, null, 'flat', 0.2);
  slab(b, F, tm, 20.6, tw + 0.3, 0.35, 0.55, 'stone');
  const back = -tw / 2 + 0.6;
  put(b, F, new T.ConeGeometry(tw * 0.72, 2.4, 4, 1).rotateY(Math.PI / 4).translate(0, 1.2, back), tm, 20.95, 0, 'slate');
  put(b, F, new T.SphereGeometry(0.2, 8, 6).translate(0, 0.2, back), tm, 23.25, 0, 'stone');
  put(b, F, new T.ConeGeometry(0.12, 0.6, 6).translate(0, 0.3, back), tm, 23.6, 0, 'stone');
}

/** White cross-window with six-pane upper sash bars. */
function crossWindow(b: BuildingTools, t: number, w: number, y0: number, y1: number) {
  slab(b, F, t, y0 - 0.06, w + 0.12, y1 - y0 + 0.12, 0.08, 'white');
  slab(b, F, t, y0, w, y1 - y0, 0.13, 'glass');
  const yt = y0 + (y1 - y0) * 0.62;
  slab(b, F, t, yt, w, 0.08, 0.18, 'white');
  slab(b, F, t, y0, 0.08, y1 - y0, 0.18, 'white');
  for (const k of [-1, 1]) slab(b, F, t + k * w / 4, yt, 0.04, y1 - yt, 0.16, 'white');
  slab(b, F, t, yt + (y1 - yt) / 2, w, 0.04, 0.16, 'white');
  slab(b, F, t, y0 - 0.16, w + 0.25, 0.1, 0.22, 'concrete');
}

/** The red-brick office block south-west of the bank: plinth, five axes of cross-windows, piers, bands and cornice. */
function brickBlock(b: BuildingTools) {
  const t0 = 38.3, t1 = EF.len - 0.15, tm = (t0 + t1) / 2, w = t1 - t0;
  const axes = [1535, 1672, 1808, 1945, 2080].map(tX);
  const rows: [number, number][] = [[hY(640), hY(517)], [hY(465), hY(357)], [hY(308), hY(202)], [hY(140), hY(47)]];
  slab(b, F, tm, 0, w, hY(650), 0.14, 'greyBrick');
  for (const t of axes) { slab(b, F, t, hY(700), 1.5, 0.8, 0.21, 'glass'); for (const k of [-0.5, -0.25, 0, 0.25, 0.5]) slab(b, F, t + k, hY(700), 0.03, 0.8, 0.26, 'bronze'); }
  slab(b, F, tm, hY(650), w + 0.04, 0.16, 0.24, 'concrete');
  for (const t of axes) for (const [y0, y1] of rows) crossWindow(b, t, 1.9, y0, y1);
  // brick piers between the axes, the stone band with its stepped panels and the cornice
  for (const p of [t0 + 0.4, ...axes.slice(1).map(a => a - 1.82), t1 - 0.3]) slab(b, F, p, hY(650) + 0.16, 0.6, hY(195) - hY(650) - 0.16, 0.12, 'brick');
  slab(b, F, tm, hY(195), w, hY(150) - hY(195), 0.2, 'concrete');
  for (const t of axes) slab(b, F, t, hY(150), 2.3, 0.22, 0.26, 'concrete'); // the stepped sill blocks on the band
  slab(b, F, tm, hY(25), w, hY(0) - hY(25) + 0.1, 0.35, 'concrete');
}
