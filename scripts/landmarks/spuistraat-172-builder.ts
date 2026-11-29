import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {archBand, archSlab, disc, getSink, ledgeStrip, poly, ringFrame, segBand, setSink, slab, type Frame} from './nearbar-kit';
import {reshapeShell} from './shell-gable-fit';
import source from './spuistraat-172-footprints.json';

/**
 * SPUISTRAAT 172 (BAG pand 0363100012175847, rijksmonument 518453): the bank block between the Spuistraat and the Singel,
 * register 1906-1908, classicist, four storeys, with pilasters, consoles, a crown cornice, dormers and an attic (register
 * elements); BAG year 1912. Sandstone over a rusticated grey granite plinth.
 *
 * Massing: the 3DBAG LoD2.2 shell (footprints.json), its mansard eaves and ridge snapped to one line per section, the
 * three tower bays (Spuistraat junction, Singel north and south ends) kept as the shell draws them.
 *
 * Read from the rectified Gemeente Amsterdam panoramas of the brief (CC BY 4.0; t = x / px-per-m from the viewer's left,
 * h = (ground y - y) / px-per-m), checked on aimed 2021-2025 views:
 *  - Spuistraat, plain south block (facade ring edges 15-17, t from the Paleisstraat corner): TMX7316010203-001047_pano_0000_003663
 *    (2019, w01-97.jpg, 49.3 px/m, ground y 1195) and TMX7316010203-002033_pano_0000_000279 (2021, w01-97.alt.jpg).
 *  - Spuistraat, the ornate front (edge 20, t from the junction tower): TMX7316010203-000719_pano_0000_000125 (2018, w03-99.jpg,
 *    50 px/m, ground y 1210); the north entrance pavilion (edges 20 + 0): TMX7316010203-001047_pano_0000_003655 (2018,
 *    w04-99.alt.jpg, 49.9 px/m, ground y 1200).
 *  - Singel (edge 2, t from the north end): TMX7316010203-001975_pano_0000_001433 (2021, w02-283.alt.jpg, 49.7 px/m), with the
 *    two tower bays and the pale stone block on edges 5-6 from TMX7316010203-001975_pano_0000_001431 (2021, w07-281.alt.jpg)
 *    and the aimed views TMX7316010203-001975_pano_0000_001432 / _001435 (2021).
 *  - Paleisstraat (edge 13, t from the west end): TMX7316010203-002306_pano_0002_001692 (2021, w06-170.jpg, 50.2 px/m).
 * Edge 9 (w05) stands behind the Singel 235-237 houses and edge 7 (w08) over their roofs; both stay plain sandstone.
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
type Col = 'sandstone' | 'greyBrick' | 'blue' | 'glass' | 'bronze' | 'slate' | 'ochre' | 'copper' | 'white' | 'red' | 'gold';
const R = (i: number) => ringFrame(src.facadeRing, i);
const E15 = R(15), E16 = R(16), E17 = R(17), E20 = R(20), E2 = R(2), E5 = {...R(5), f: ringFrame(src.facadeRing, 5, 0.25).f}, E6 = R(6), E13 = R(13), E11 = R(11), E7 = R(7);

// --- storey levels (m above the pavement) ---
// ornate fronts (w03 crop, h = (1210 - y) / 50): granite plinth, R1 with hoods, R2 with hoods, string course, R3 under
// relieving arches, bracketed crown cornice, pedimented dormers in the slate mansard
const PL = 3.9, B0: [number, number] = [1.0, 2.9], O1: [number, number] = [4.3, 7.9], O2: [number, number] = [9.2, 12.4];
const COURSE = 13.4, O3: [number, number] = [14.0, 16.6], CORN = 18.2, EAVE = 19.0;
// plain south block (w01 crop, h = (1195 - y) / 49.3): three storeys of paired cross windows, deep eaves
const P1: [number, number] = [4.3, 7.7], P2: [number, number] = [9.2, 12.2], P3: [number, number] = [13.8, 16.3], PBASE: [number, number] = [1.1, 2.85];

/** A run of collinear-ish ring edges read as one front: global t -> the edge frame and its local t. */
function run(edges: {f: Frame; len: number}[]) {
  return (t: number): [Frame, number] => {
    let s = 0;
    for (let i = 0; i < edges.length; i++) {
      if (t < s + edges[i].len || i === edges.length - 1) return [edges[i].f, t - s];
      s += edges[i].len;
    }
    return [edges[0].f, t];
  };
}
const SPUI = run([E15, E16, E17]);

/**
 * Stone cross window: dark frame and glass, stone mullions between `lights` and a stone transom at `tr` (fraction of the
 * height from the bottom, 0 = none), a sill. Stands proud of the shell wall by the sink depth.
 */
function win(b: BuildingTools, F: Frame, t: number, w: number, y0: number, y1: number, lights: number, tr: number, out = 0, sill = true) {
  const h = y1 - y0;
  slab(b, F, t, y0 - 0.05, w + 0.12, h + 0.1, 0.06, 'bronze', out);
  slab(b, F, t, y0, w, h, 0.1, 'glass', out);
  for (let k = 1; k < lights; k++) slab(b, F, t - w / 2 + (w * k) / lights, y0, 0.16, h, 0.16, 'sandstone', out);
  if (tr > 0) slab(b, F, t, y0 + h * tr, w, 0.14, 0.16, 'sandstone', out);
  if (sill) slab(b, F, t, y0 - 0.17, w + 0.3, 0.14, 0.22, 'sandstone', out);
}

/** Window hood of the ornate fronts: a moulded cornice slab with two consoles under its ends (the "ears"). */
function hood(b: BuildingTools, F: Frame, t: number, w: number, y: number) {
  slab(b, F, t, y, w + 0.5, 0.2, 0.24, 'sandstone');
  slab(b, F, t, y + 0.2, w + 0.36, 0.08, 0.16, 'sandstone');
  for (const s of [-1, 1]) slab(b, F, t + s * (w / 2 + 0.12), y - 0.38, 0.16, 0.38, 0.2, 'sandstone');
}

/** Rusticated granite plinth from t0 to t1: the plinth face, coursed joints, the moulded top band. */
function plinth(b: BuildingTools, F: Frame, t0: number, t1: number, top = PL, col: Col = 'greyBrick') {
  const tc = (t0 + t1) / 2, w = t1 - t0;
  slab(b, F, tc, 0, w, top, 0.1, col);
  for (let y = 0.55; y < top - 0.3; y += 0.55) ledgeStrip(b, F, tc, y, w, 0.05, 0.135, 'blue');
  slab(b, F, tc, top - 0.05, w + 0.04, 0.28, 0.2, col);
}

/** Barred ground-floor lights in a granite surround with colonnettes between them. */
function baseWin(b: BuildingTools, F: Frame, t: number, w: number, y0: number, y1: number, lights: number) {
  // fronts 3.5-4 cm apart (plinth 0.10, joints 0.135, surround 0.17, glass 0.21, bars 0.25, colonnettes 0.29): no coplanar ties
  slab(b, F, t, y0 - 0.12, w + 0.36, y1 - y0 + 0.34, 0.17, 'greyBrick');
  slab(b, F, t, y0, w, y1 - y0, 0.21, 'glass');
  for (let k = 1; k < lights; k++) slab(b, F, t - w / 2 + (w * k) / lights, y0, 0.2, y1 - y0, 0.29, 'greyBrick');
  for (let k = 1; k < lights * 3; k++) if (k % 3) slab(b, F, t - w / 2 + (w * k) / (lights * 3), y0 + 0.05, 0.03, y1 - y0 - 0.1, 0.25, 'red');
}

/** Pedimented dormer set back behind the cornice: cheeks, a pair of lights, a round tympanum and a triangular pediment. */
function dormer(b: BuildingTools, F: Frame, t: number, w = 2.2) {
  const back = 0.08, y0 = EAVE - 0.3, sh = 20.35;
  slab(b, F, t, y0, w, sh - y0, 2.6, 'sandstone', back - 2.6);
  // unsunk: the lights' back planes would otherwise reach through the mansard behind the dormer front
  const k0 = getSink();
  setSink(0);
  win(b, F, t, w - 0.8, 19.3, 20.25, 2, 0, back + 0.02, false);
  setSink(k0, true);
  // pediment with the round tympanum
  const half = w / 2 + 0.12;
  poly(b, F, t, sh, [[-half, 0], [half, 0], [0, 1.3]], 2.6, 'sandstone', back - 2.6);
  archBand(b, F, t, sh - 0.35, 1.2, 0.95, 0.12, 0.08, 'sandstone', back);
  slab(b, F, t, sh - 0.02, w + 0.3, 0.14, 0.12, 'sandstone', back);
}

/** Crown cornice with a row of console brackets under it, from t0 to t1. */
function cornice(b: BuildingTools, F: Frame, t0: number, t1: number, y = CORN, proj = 0.6, pitch = 0.62) {
  const tc = (t0 + t1) / 2, w = t1 - t0;
  slab(b, F, tc, y, w, 0.3, 0.2, 'sandstone');
  slab(b, F, tc, y + 0.3, w + 0.1, 0.5, proj, 'sandstone');
  slab(b, F, tc, y + 0.8, w + 0.2, 0.1, proj + 0.05, 'greyBrick');
  const n = Math.max(1, Math.round(w / pitch));
  for (let k = 0; k < n; k++) slab(b, F, t0 + (w * (k + 0.5)) / n, y - 0.05, 0.16, 0.35, proj - 0.08, 'sandstone', 0.2);
}

/**
 * One ornate bay (4.0 m pitch, centre t): pilaster to the left edge (`pilL`), granite base lights or the door, R1 and R2
 * three-light cross windows with hoods, R3 under a relieving arch.
 */
function ornateBay(b: BuildingTools, F: Frame, t: number, o: {door?: boolean; w1?: number; w3?: number} = {}) {
  const w1 = o.w1 ?? 2.3, w3 = o.w3 ?? 2.1;
  if (o.door) {
    slab(b, F, t, 0, 1.9, 3.3, 0.17, 'greyBrick');
    slab(b, F, t, 0, 1.5, 3.0, 0.21, 'red');
    slab(b, F, t, 2.25, 1.44, 0.7, 0.25, 'glass');
  } else baseWin(b, F, t, 2.2, B0[0], B0[1] + 0.3, 3);
  win(b, F, t, w1, O1[0], O1[1], 3, 0.66);
  hood(b, F, t, w1, O1[1] + 0.08);
  win(b, F, t, w1, O2[0], O2[1], 3, 0.66);
  hood(b, F, t, w1, O2[1] + 0.08);
  win(b, F, t, w3, O3[0], O3[1], 3, 0.72);
  segBand(b, F, t, O3[1] + 0.25, w3 + 0.9, 0.45, 0.28, 0.1, 'sandstone');
}

/** Pilaster between ornate bays: a flat stone strip from the plinth to the cornice with a console under the string course and a rusticated granite pier below. */
function pilaster(b: BuildingTools, F: Frame, t: number, top = CORN) {
  slab(b, F, t, PL, 0.8, top - PL, 0.12, 'sandstone');
  slab(b, F, t, COURSE - 0.5, 0.6, 0.5, 0.3, 'sandstone');
  slab(b, F, t, 0.2, 1.3, PL - 0.4, 0.22, 'greyBrick');
  for (let y = 0.5; y < PL - 0.4; y += 0.6) slab(b, F, t, y, 1.42, 0.3, 0.26, 'greyBrick');
}

/** String course of the ornate fronts. */
function course(b: BuildingTools, F: Frame, t0: number, t1: number) {
  slab(b, F, (t0 + t1) / 2, COURSE, t1 - t0, 0.5, 0.2, 'sandstone');
}

/** Tower bay (Spuistraat junction, Singel ends): cross windows of `lights` lights on each axis, five rows. */
function towerBay(b: BuildingTools, F: Frame, axes: number[], top: number, r4 = axes, w = 1.35, lights = 2) {
  for (const t of axes) {
    baseWin(b, F, t, w - 0.05, B0[0], B0[1] + 0.3, lights);
    for (const [r, tr] of [[O1, 0.66], [O2, 0.66], [O3, 0.7]] as const) win(b, F, t, w, r[0], r[1], lights, tr);
    hood(b, F, t, w, O1[1] + 0.08);
    if (r4.includes(t)) win(b, F, t, w - 0.15, 18.8, 20.3, lights, 0);
    if (top > 26) win(b, F, t, 0.9, 21.3, 22.4, 2, 0);
  }
}

export function buildSpuistraat172(_w: number, _d: number, b: BuildingTools) {
  // The mansard reads as one slate slope only if its eaves and ridge are each one line: the scan drew the eaves 17.3-18.4 m
  // and the ridge 22.3-23.7 m section by section. Snap them (vertex edits; the shell stays closed). The tower bays keep
  // their peaks (above 23.8 m, outside the bands).
  const nTower = (x: number, z: number) => x < -10 && z < -21.5;
  const towers = (x: number, z: number) => (x > 3 && z > -5.5 && z < 1.5) || (x < -10 && z > 0.5 && z < 7.5) || nTower(x, z);
  const pav = (x: number, z: number) => x > 9 && z < -21.6;
  const all = (x: number, z: number) => !towers(x, z) && !pav(x, z);
  const surfaces = reshapeShell(src.surfaces, {
    snap: [
      {inside: all, lo: 17.2, hi: 18.6, to: 18.2},
      {inside: all, lo: 22.2, hi: 23.75, to: 22.9},
      // the scan's dormer notch in the Spuistraat mansard (vertices 8.33/-7.13 and 7.92/-8.62) sinks under the first dormer's box
      {inside: (x, z) => x > 7.8 && x < 8.5 && z < -7 && z > -8.7, lo: 19.9, hi: 21.4, to: 18.25},
      // the Singel north tower bay stands a storey over the cornice (2021 aimed view _001435): its walls rise to 21.3 m
      {inside: nTower, lo: 17.2, hi: 21.4, to: 21.3},
      // the entrance pavilion's walls rise to its attic cornice (20.35 m) under the gable; the scan sloped them from 18.9 m
      {inside: pav, lo: 17.2, hi: 20.5, to: 20.4},
    ],
  });
  const scannedDormer = (s: Surface) => s.type === 'RoofSurface' && s.rings[0].length === 4 && s.rings[0].every(p => p[0] > 7.8 && p[0] < 9.8 && p[2] > -8.7 && p[2] < -5.5);
  const flatWall = (s: Surface) => s.type === 'WallSurface' && Math.max(...s.rings[0].map(p => p[1])) - Math.min(...s.rings[0].map(p => p[1])) < 0.02;
  addShell(b, {...src, surfaces} as never, {
    // the scan of the first Spuistraat dormer (a steep roof plane at the facade, x 7.9-9.7, 18.9-22.0 m; raw surface 346) is
    // replaced by dormer(); found by position, since reshapeShell drops flattened walls and shifts the indices
    wall: 'sandstone', roof: 'slate', skip: s => flatWall(s) || scannedDormer(s),
    wallFor: s => (s.rings[0].every(p => p[0] < -19.9 && p[2] > 6.9 && p[2] < 12.5) ? 'white' : 'sandstone'),
    roofFor: s => {
      const ys = s.rings[0].map(p => p[1]);
      return Math.max(...ys) - Math.min(...ys) > 0.6 ? 'slate' : 'ochre';
    },
  });
  const sink0 = getSink();
  setSink(0.05, true);
  spuistraatPlain(b);
  paleisstraat(b);
  spuistraatOrnate(b);
  pavilion(b);
  singel(b);
  paleBlock(b);
  setSink(sink0);
}

/**
 * Plain south block on the Spuistraat (w01: 14 paired cross windows per storey at 1.89 m pitch from t 0.55, granite plinth
 * with barred pairs every two axes, deep eaves on consoles) and the junction tower bay at its north end (t 27.2-32.9).
 */
function spuistraatPlain(b: BuildingTools) {
  const at = (t: number) => SPUI(t);
  for (const e of [E15, E16]) plinth(b, e.f, 0.02, e.len - 0.02, 3.85);
  plinth(b, E17.f, 0.02, E17.len, PL);
  for (let k = 0; k < 14; k++) {
    const [F, t] = at(0.75 + k * 1.875);
    for (const [r, tr] of [[P1, 0.65], [P2, 0.6], [P3, 0.7]] as const) win(b, F, t, 1.3, r[0], r[1], 2, tr);
  }
  for (const tg of [1.6, 5.35, 9.1, 12.85, 16.6, 20.4, 24.2]) { const [F, t] = at(tg); baseWin(b, F, t, 1.3, PBASE[0], PBASE[1], 2); }
  // continuous sill courses and the deep eaves: a frieze band, a console under every second axis, the overhang
  for (const e of [E15, E16]) {
    for (const y of [P1[0] - 0.2, P2[0] - 0.2, P3[0] - 0.2]) ledgeStrip(b, e.f, e.len / 2, y, e.len - 0.04, 0.14, 0.2, 'sandstone');
    slab(b, e.f, e.len / 2, 17.2, e.len, 0.9, 0.16, 'sandstone');
    slab(b, e.f, e.len / 2, 18.15, e.len + 0.02, 0.32, 1.05, 'sandstone');
    slab(b, e.f, e.len / 2, 18.47, e.len + 0.02, 0.1, 1.12, 'slate');
  }
  for (let k = 0; k < 15; k++) { const [F, t] = at(0.0 + k * 1.89); slab(b, F, t, 17.55, 0.28, 0.6, 0.9, 'sandstone'); }
  // junction tower bay: global t 27.2-30.6 on edge 17 and t 0-2.3 on edge 20 (collinear)
  // one axis of paired lights in the middle of the bay (2025 aimed views from the south and east)
  towerBay(b, E17.f, [2.9], 27.9);
  for (const [F, t0, t1] of [[E17.f, 0.0, E17.len], [E20.f, 0, 2.3]] as const) {
    ledgeStrip(b, F, (t0 + t1) / 2, COURSE, t1 - t0, 0.4, 0.2, 'sandstone');
    slab(b, F, (t0 + t1) / 2, CORN, t1 - t0, 0.4, 0.3, 'sandstone');
    slab(b, F, (t0 + t1) / 2, 20.6, t1 - t0, 0.25, 0.25, 'sandstone');
  }
}

/** Paleisstraat (edge 13, t from the west end; w06: five pairs at 1.9-10.4 m, two barred ground pairs) and the short west stub (edge 11). */
function paleisstraat(b: BuildingTools) {
  const F = E13.f, L = E13.len;
  plinth(b, F, 0.02, L - 0.02, 3.85);
  for (const t of [1.9, 4.0, 6.15, 8.3, 10.4]) for (const [r, tr] of [[P1, 0.65], [P2, 0.6], [P3, 0.7]] as const) win(b, F, t, 1.3, r[0], r[1], 2, tr);
  for (const t of [2.9, 9.3]) baseWin(b, F, t, 1.4, PBASE[0], PBASE[1], 2);
  for (const y of [P1[0] - 0.2, P2[0] - 0.2, P3[0] - 0.2]) ledgeStrip(b, F, L / 2, y, L - 0.04, 0.14, 0.2, 'sandstone');
  slab(b, F, L / 2, 17.2, L, 0.9, 0.16, 'sandstone');
  slab(b, F, L / 2, 18.15, L + 0.02, 0.32, 1.05, 'sandstone');
  slab(b, F, L / 2, 18.47, L + 0.02, 0.1, 1.12, 'slate');
  for (let k = 0; k < 6; k++) slab(b, F, 0.85 + k * 2.13, 17.55, 0.28, 0.6, 0.9, 'sandstone');
  // the three small figures on the eaves over the middle of the front (w06 x 250-350, ~1.2 m tall)
  for (const t of [5.2, 6.0, 6.8]) {
    slab(b, F, t, 18.57, 0.24, 0.75, 0.22, 'blue', 0.35);
    slab(b, F, t, 19.32, 0.16, 0.2, 0.16, 'blue', 0.38);
  }
  plinth(b, E11.f, 0.02, E11.len - 0.02, 3.85);
}

/** The ornate Spuistraat front (edge 20, t from the junction tower): four bays at 4.8-16.8 m (w03), the door in the second. */
function spuistraatOrnate(b: BuildingTools) {
  const F = E20.f;
  plinth(b, F, 2.3, 19.9);
  const bays = [4.8, 8.8, 12.8, 16.8];
  bays.forEach((t, i) => ornateBay(b, F, t, {door: i === 1}));
  for (const t of [2.8, 6.8, 10.8, 14.8, 18.8]) pilaster(b, F, t);
  course(b, F, 2.3, 19.9);
  cornice(b, F, 2.3, 19.9);
  for (const t of bays) dormer(b, F, t);
}

/**
 * North entrance pavilion (edge 20 t 19.9-34.1, w04 x / 49.9 + 19.9): four axes at 21.8, 25.3, 28.7, 32.2; the round-arched
 * granite entrance (surround t 24.6-29.4 to 6.4 m, arch 4.0-5.7 m) with five small lights over it; R2, R3 on all four
 * axes; an attic row of small lights (18.3-20.0 m, 3 + 4 + 3); the stepped-corbel gable t 23.1-30.8 to 23.9 m with two
 * lights and pinnacles at its feet.
 */
function pavilion(b: BuildingTools) {
  const F = E20.f, t0 = 19.9, t1 = 34.1;
  plinth(b, F, t0, t1, 3.6);
  for (const t of [21.8, 32.2]) {
    baseWin(b, F, t, 2.0, 1.2, 3.0, 3);
    win(b, F, t, 2.3, 4.0, 7.8, 3, 0.66);
    hood(b, F, t, 2.3, 7.88);
  }
  // the arch: granite surround with the voussoir ring, the fanlight, the door and two round medallions in the spandrels
  const ac = 26.9;
  slab(b, F, ac, 0, 4.8, 6.4, 0.18, 'greyBrick');
  archSlab(b, F, ac, 0, 3.4, 5.7, 0.06, 'blue', 0.18);
  archBand(b, F, ac, 0, 3.8, 5.9, 0.4, 0.1, 'greyBrick', 0.18);
  slab(b, F, ac, 0, 2.3, 2.75, 0.1, 'red', 0.2);
  archSlab(b, F, ac, 2.95, 2.6, 2.6, 0.1, 'glass', 0.2);
  for (const s of [-1, 1]) disc(b, F, ac + s * 1.95, 5.75, 0.22, 0.08, 'sandstone', 0.18);
  for (const s of [-1, 1]) for (const dt of [0, 0.45]) slab(b, F, ac + s * (1.55 + dt), 0.4, 0.22, 2.6, 0.12, 'greyBrick', 0.18);
  for (let k = 0; k < 5; k++) win(b, F, ac - 1.9 + k * 0.95, 0.6, 6.6, 7.6, 1, 0, 0, k === 0);
  slab(b, F, ac, 7.62, 4.9, 0.2, 0.22, 'sandstone');
  for (const t of [21.8, 25.3, 28.7, 32.2]) {
    win(b, F, t, 2.3, 9.1, 12.8, 3, 0.66);
    hood(b, F, t, 2.3, 12.88);
    win(b, F, t, 2.3, 13.9, 16.7, 3, 0.66);
  }
  course(b, F, t0, t1);
  slab(b, F, (t0 + t1) / 2, 17.6, t1 - t0, 0.35, 0.3, 'sandstone');
  for (const t of [20.6, 21.8, 23.0, 24.5, 26.1, 27.7, 29.3, 30.8, 32.0, 33.2]) win(b, F, t, 0.65, 18.4, 19.9, 1, 0, 0, false);
  slab(b, F, (t0 + t1) / 2, 20.05, t1 - t0, 0.3, 0.32, 'sandstone');
  // the gable: a stone wall 23.1-30.8 from 20.35 to 23.9 m with corbelled rakes, two lights, pinnacles at the feet
  const gc = 26.95, gw = 7.7, gy = 20.35, rise = 3.55;
  poly(b, F, gc, gy, [[-gw / 2, 0], [gw / 2, 0], [0, rise]], 0.5, 'sandstone', -0.35);
  const steps = 6;
  for (let k = 0; k < steps; k++) for (const s of [-1, 1]) {
    const u = (k + 0.5) / steps;
    slab(b, F, gc + s * (gw / 2) * (1 - u), gy + rise * u - 0.1, 0.42, 0.22, 0.22, 'sandstone', 0.15);
  }
  for (const s of [-1, 1]) {
    poly(b, F, gc, gy, [[s * gw / 2, 0], [s * (gw / 2 + 0.1), 0.18], [0, rise + 0.22], [0, rise]], 0.14, 'sandstone', 0.15);
    slab(b, F, gc + s * gw / 2, 20.05, 0.6, 1.9, 0.5, 'sandstone', -0.1);
    slab(b, F, gc + s * gw / 2, 21.95, 0.4, 0.35, 0.4, 'sandstone', -0.05);
  }
  for (const dt of [-0.45, 0.45]) win(b, F, gc + dt, 0.55, 20.75, 22.2, 1, 0, 0.15, false);
  slab(b, F, gc, 23.85, 0.25, 0.5, 0.25, 'sandstone', -0.05);
}

/**
 * Singel (edge 2, t from the north end; w02 alt): the north tower bay (t 0-5.4, two axes at 1.9 and 3.8), six ornate bays at
 * 7.0-27.1 m with dormers; the south tower bay on edge 5 (axes 1.5 and 3.5, w07 alt x 75 / 175).
 */
function singel(b: BuildingTools) {
  const F = E2.f, L = E2.len;
  plinth(b, F, 0.02, L - 0.02);
  const bays = [7.0, 11.05, 15.05, 19.05, 23.05, 27.1];
  bays.forEach(t => ornateBay(b, F, t));
  for (const t of [5.0, 9.05, 13.05, 17.05, 21.05, 25.1, 29.1]) pilaster(b, F, Math.min(t, L - 0.45));
  course(b, F, 5.0, L);
  cornice(b, F, 5.0, L - 0.02);
  for (const t of bays) dormer(b, F, t);
  // the north tower bay: one three-light window per storey (2021 aimed view _001435)
  towerBay(b, F, [2.6], 21.3, [2.6], 2.6, 3);
  slab(b, F, 2.5, 20.75, 5.2, 0.3, 0.3, 'sandstone');
  ledgeStrip(b, F, 2.5, COURSE, 5.0, 0.4, 0.2, 'sandstone');
  slab(b, F, 2.5, CORN, 5.0, 0.4, 0.3, 'sandstone');
  // south tower bay (edge 5)
  const G = E5.f, M = E5.len;
  plinth(b, G, 0.02, M - 0.02);
  towerBay(b, G, [1.5, 3.6], 25, [3.6]);
  ledgeStrip(b, G, M / 2, COURSE, M, 0.4, 0.2, 'sandstone');
  slab(b, G, M / 2, CORN, M, 0.4, 0.3, 'sandstone');
  slab(b, G, M / 2, 20.6, M, 0.25, 0.25, 'sandstone');
}

/**
 * The pale stone block on the Singel (edge 6, t from the north): a dark granite base with the gateway, a row of four
 * small lights, a wide window, a wide window in a deep reveal, a thin cornice, 17 m flat roof (w07 crop proportions over
 * the 3DBAG 17.0 m roof).
 */
function paleBlock(b: BuildingTools) {
  const F = E6.f, L = E6.len, c = L / 2;
  slab(b, F, c, 0, L, 3.6, 0.12, 'blue');
  slab(b, F, c, 3.45, L + 0.02, 0.2, 0.2, 'blue');
  slab(b, F, c, 0, 2.6, 3.0, 0.16, 'red');
  for (const dt of [-1.2, 0, 1.2]) disc(b, F, c + dt, 3.15, 0.16, 0.04, 'white', 0.12);
  for (let k = 0; k < 4; k++) win(b, F, c - 1.05 + k * 0.7, 0.42, 5.8, 7.1, 1, 0, 0, k === 0);
  slab(b, F, c, 5.58, 3.0, 0.14, 0.18, 'white');
  win(b, F, c, 3.3, 8.4, 11.3, 4, 0.5);
  // the deep reveal: a white surround standing 0.2 m proud of the window (jambs, head, sill), no panel behind the frame
  win(b, F, c, 3.3, 12.7, 14.5, 4, 0.5, 0, false);
  for (const s of [-1, 1]) slab(b, F, c + s * 1.725, 12.55, 0.15, 2.1, 0.2, 'white');
  slab(b, F, c, 14.5, 3.6, 0.15, 0.2, 'white');
  slab(b, F, c, 12.55, 3.6, 0.15, 0.2, 'white');
  slab(b, F, c - 0.2, 15.0, L - 0.5, 0.4, 0.14, 'white');
  slab(b, F, c - 0.2, 16.55, L - 0.5, 0.2, 0.18, 'white');
  // edge 7 (over the Singel neighbours' roofs): plain sandstone, only its coping drawn
  slab(b, E7.f, E7.len / 2, 16.8, E7.len, 0.2, 0.15, 'sandstone');
}
