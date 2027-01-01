import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {balcony, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {boxBand, buildHandBlock, longBand, retailBay, type Front, type Src, type Win} from './hand-block-kit';
import {archRingOutline} from './street-front-kit';
import source from './stadhouderskade-105-114-footprints.json';

/**
 * Stadhouderskade 105-114, De Pijp (BAG pand 0363100012137448, BAG year 1872): not one design but a block of buildings
 * that BAG registers as one pand because the Albert Heijn behind them runs through from the Stadhouderskade to the
 * Gerard Doustraat. Fronts drawn, each from Gemeente Amsterdam panoramas (CC BY 4.0) rectified by landmark-brief.ts:
 *
 *  - w01 (Stadhouderskade, 77.6 m, recording_2025-07-14_05-10-02_00513 and the leaf-off b_20241121_0951_Track23_Sphere_00097):
 *    a row of late-19th-century fronts. From the east (viewer's left): a red-brown brick block of three storeys with white
 *    stucco string courses, segmental white window heads and cast-iron balconies, its ground floor a pale stucco office
 *    front (UNStudio, "uns" in the glass); a glazed link; then six narrow fronts over one continuous shop base (a dark
 *    fascia with white console triangles at the piers, the Albert Heijn entrance and its white canopy): dark grey painted
 *    brick with white corner pilasters, dark, cream stucco, dark, cream stucco with balconies and dark again, white frames round every
 *    window, deep bracketed cornices and white hoist dormers (straightened panoramas of 2020 to 2022).
 *  - w04 (Stadhouderskade 103, 24.5 m, recording_2025-07-14_06-43-08_00962): the pand holds only the 3.9 m shop storey
 *    here (3DBAG wall 359); two glazed shop units either side of a dark pier. The fascia and flats above are another pand.
 *  - w02 (Tweede Jacob van Campenstraat, 54.9 m, recording_2025-09-29_09-14-27_01860): a school building of about 1900,
 *    red brick between white stucco pilasters, white string courses and cornice, paired windows, four storeys; at its
 *    north end a low brown-brick hall.
 *  - w03 (Gerard Doustraat, 29.5 m, recording_2025-09-29_09-14-27_02179): a post-war pale brick block of five storeys
 *    with a stack of small balconies, the low Albert Heijn / Blokker entrance with its canopy, and an ivy-covered hall.
 *
 * Heights from the crops (w01 38.07 px/m, the others 45-50 px/m, crop foot at the pavement); colours by judgement from the
 * crops (the 2024 leaf-off crop is dim and yellow; the white stucco is the reference). Roofs and the walls without a
 * panorama keep the 3DBAG LoD2.2 shell (CC BY 4.0) with an inferred window grid.
 */
const src = source as unknown as Src;

/** Palette names: white stucco and the dark shop base are wall materials, so they use 'sandstone' and 'blue' ('white' and
 * 'dark' are opening materials to the openings gate); window frames are 'frame'. */
const RED: Col = 'brick', WHITE: Col = 'sandstone', WFRAME: Col = 'frame', BASE: Col = 'blue', DARKP: Col = 'greyBrick', CREAM: Col = 'stone', PALE: Col = 'concrete';
const FASCIA: Col = 'dark', IRON: Col = 'bronze', FRAME: Col = 'frame', BUFF: Col = 'ochre', HALL: Col = 'red';

const SASH: OpenOpts = {depth: 0.18, frame: WFRAME, edge: 0.07, cols: 2, bars: [1.45]};
const SHOP: OpenOpts = {depth: 0.3, frame: FASCIA, edge: 0.08};
const sash = (s: number, w: number, y: [number, number], o: OpenOpts = SASH): Win => ({s, w, y, o});

/** A deep cornice from `y0` to `y1`: a moulding, a plain frieze with brackets and a crown. */
function cornice(b: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, c: Col) {
  longBand(b, F, s0, s1, y0, y0 + 0.16, 0.1, c); longBand(b, F, s0, s1, y0 + 0.16, y1 - 0.34, 0.09, c); longBand(b, F, s0, s1, y1 - 0.34, y1, 0.42, c);
  const n = Math.max(1, Math.round((s1 - s0) / 1.6)); for (let k = 0; k <= n; k++) slab(b, F.f, s0 + 0.14 + k * (s1 - s0 - 0.28) / n, y0 + 0.3, 0.2, y1 - y0 - 0.64, 0.3, c);
}

/** A white hoist dormer behind the cornice: a sash window, a small pediment and the beam over it. */
function hoistDormer(b: BuildingTools, F: FR, s: number, y: number) {
  slab(b, F.f, s, y - 0.1, 1.25, 1.6, 1.85, WHITE, -1.6); slab(b, F.f, s, y + 0.2, 0.8, 1.05, 0.09, 'slate', 0.2); slab(b, F.f, s, y + 0.75, 0.8, 0.07, 0.13, WHITE, 0.2); slab(b, F.f, s, y + 0.2, 0.06, 1.05, 0.155, WHITE, 0.2);
  slab(b, F.f, s, y + 1.5, 1.5, 0.12, 2.05, WHITE, -1.6); poly(b, F.f, s, y + 1.62, [[-0.72, 0], [0.72, 0], [0, 0.34]], 1.9, WHITE, -1.6); slab(b, F.f, s, y + 1.7, 0.13, 0.16, 0.9, 'slate', 0.1);
}

// ---- w01: the Stadhouderskade row ----
/** Red-brick block upper windows (crop centres), first and second floors. */
const A_WINS = [1.81, 4.08, 6.34, 9.21, 11.48, 13.74, 16.01, 18.27, 20.39, 23.86, 25.97, 28.09];
const A_F1: [number, number] = [5.9, 8.4], A_F2: [number, number] = [10.2, 12.8];
/** The narrow fronts over the shop base: [s0, s1, colour, window centres]. */
const ROW: Array<[number, number, Col, number[]]> = [
  [31.4, 43.2, DARKP, [33.2, 34.9, 36.5, 38.2, 39.9, 41.5]],
  [43.2, 46.8, DARKP, [44.1, 45.7]],
  [46.8, 51.0, CREAM, [47.9, 49.5]],
  [51.0, 54.4, DARKP, [51.8, 53.3]],
  [54.4, 62.4, CREAM, [55.3, 56.9, 59.2, 61.2]],
  [62.4, 65.8, DARKP, [63.0, 64.5]],
  [65.8, 77.6, DARKP, [67.3, 68.8, 70.4, 72.0, 73.7, 75.4, 76.9]],
];
const R_F1: [number, number] = [5.1, 7.2], R_F2: [number, number] = [8.4, 10.5], SHOP_TOP = 3.7, FASCIA_TOP = 4.5;

function stadhouderskade(): Front {
  const wins: Win[] = [];
  // red-brick block: pale stucco office ground floor, big windows and doors
  for (const [s0, s1] of [[3.3, 6.3], [8.5, 11.3], [18.4, 21.7], [23.6, 26.9]]) wins.push({s: (s0 + s1) / 2, w: s1 - s0, y: [0.5, 4.2], o: {depth: 0.3, frame: FASCIA, edge: 0.08, cols: 2}});
  for (const [s0, s1] of [[11.9, 13.3], [16.8, 18.1], [27.2, 28.5]]) wins.push({s: (s0 + s1) / 2, w: s1 - s0, y: [0.1, 3.6], o: {depth: 0.3, frame: FRAME, edge: 0.08, bars: [2.7]}});
  wins.push({s: 14.8, w: 2.2, y: [0.1, 4.0], o: {depth: 0.5, frame: FRAME, edge: 0.1, back: 'dark', bars: [3.0]}});   // carriage door
  for (const s of A_WINS) wins.push(sash(s, 1.3, A_F1), sash(s, 1.3, A_F2));
  // the glazed link
  wins.push({s: 30.35, w: 1.7, y: [0.1, 7.2], o: {depth: 0.6, frame: FASCIA, edge: 0.06, bars: [3.7]}});
  // the shop base under the narrow fronts
  for (const [s0, s1, door] of [[32.0, 36.1, true], [36.4, 38.4, true], [47.9, 49.8, true], [62.6, 65.6, true], [66.1, 77.3, false]] as Array<[number, number, boolean]>) {
    if (s1 - s0 > 6) for (let k = 0; k < 2; k++) { const a = s0 + (s1 - s0) * k / 2 + 0.1, b = s0 + (s1 - s0) * (k + 1) / 2 - 0.1; wins.push({s: (a + b) / 2, w: b - a, y: [0.15, SHOP_TOP - 0.1], o: {...SHOP, cols: 2}}); }
    else wins.push({s: (s0 + s1) / 2, w: s1 - s0, y: [door ? 0.1 : 0.15, SHOP_TOP - 0.1], o: {...SHOP, cols: door ? 2 : 2, back: door ? 'dark' : 'glass'}});
  }
  // the Albert Heijn: shop glass either side of the deep entrance passage, open retail bays (live retail, 2D sweep 2026-12-18)
  for (const [s0, s1] of [[38.8, 42.6], [43.3, 47.5]]) wins.push(retailBay((s0 + s1) / 2, s1 - s0, [0.15, SHOP_TOP - 0.1]));
  wins.push(retailBay(52.1, 3.9, [0.15, SHOP_TOP - 0.1]));
  wins.push({s: 56.8, w: 4.6, y: [0.1, SHOP_TOP - 0.1], o: {depth: 4.0, frame: FASCIA, edge: 0.08, back: 'dark'}});
  wins.push(retailBay(60.7, 2.6, [0.15, SHOP_TOP - 0.1]));
  for (const [s0, s1, , ws] of ROW) for (const s of ws) if (s - 0.55 > s0 + 0.05 && s + 0.55 < s1 - 0.05) wins.push(sash(s, 1.05, R_F1, {...SASH, bars: [1.4]}), sash(s, 1.05, R_F2, {...SASH, bars: [1.4]}));
  const segs = [
    // first: the colour of the shell walls on this front that are not rebuilt (gable ends and dormer cheeks over the
    // cornices), which buildHandBlock takes from the first segment; it covers no wall
    {s: [-2, -1] as [number, number], bands: [[99, 'slate']] as [number, Col][], wins: [] as Win[]},
    {s: [0, 29.4] as [number, number], bands: [[5.1, WHITE], [13.95, RED], [99, 'slate']] as [number, Col][], wins: wins.filter(w => w.s < 29.4)},
    {s: [29.4, 31.4] as [number, number], bands: [[99, BASE]] as [number, Col][], wins: wins.filter(w => w.s >= 29.4 && w.s < 31.4)},
    ...ROW.map(([s0, s1, c]) => ({s: [s0, s1] as [number, number], bands: [[FASCIA_TOP, BASE], [12.0, c], [99, 'slate']] as [number, Col][], wins: wins.filter(w => w.s >= s0 && w.s < s1)})),
  ];
  return {
    tag: 'w01-6', a: [69.38, -22.21], b: [-7.8, -30.19], n: [0.1028, -0.9947], segs,
    extra: (b: BuildingTools, F: FR) => {
      const f = F.f;
      // red-brick block: stucco sill band over the office, string course, cornice, segmental white heads, balconies
      longBand(b, F, 0.02, 29.4, 5.1, 5.55, 0.12, WHITE);
      longBand(b, F, 0.02, 29.4, 9.75, 10.0, 0.08, WHITE);
      cornice(b, F, 0.02, 29.4, 13.0, 14.45, WHITE);
      for (const s of A_WINS.slice(0, 9)) for (const [y0, y1] of [A_F1, A_F2]) { if (s < 8) for (const sd of [-1, 1]) slab(b, f, s + sd * 0.83, y0 - 0.1, 0.14, y1 - y0 + 0.12, 0.07, WHITE); slab(b, f, s, y0 - 0.66, 1.5, 0.44, 0.07, WHITE); }
      for (const s of A_WINS) for (const [, y1] of [A_F1, A_F2]) poly(b, f, s, y1, archRingOutline(1.3, 0.22, 0.14, 6), 0.06, WHITE);
      for (const s of A_WINS.slice(9)) for (const [y0, y1] of [A_F1, A_F2]) for (const sd of [-1, 1]) slab(b, f, s + sd * 0.78, y0 - 0.1, 0.16, y1 - y0 + 0.1, 0.07, WHITE);   // the east bay's stucco surrounds
      for (const [t0, w] of [[0.3, 4.6], [23.2, 3.6]] as Array<[number, number]>) {
        slab(b, f, t0 + w / 2, A_F1[0] - 0.22, w, 0.2, 0.75, WHITE);
        for (let t = t0 + 0.1; t < t0 + w; t += 0.14) slab(b, f, t, A_F1[0] - 0.02, 0.025, 0.9, 0.025, IRON, 0.68);
        slab(b, f, t0 + w / 2, A_F1[0] + 0.86, w, 0.05, 0.05, IRON, 0.68);
      }
      // narrow fronts: dark fascia with white console triangles at the piers, cornices, pilasters, balconies
      longBand(b, F, 31.4, 77.58, SHOP_TOP, FASCIA_TOP, 0.18, BASE);
      for (const t of [37.3, 43.0, 47.7, 54.4, 62.4, 65.8]) poly(b, f, t, SHOP_TOP - 0.55, [[-0.22, 0.55], [0.22, 0.55], [0, 0]], 0.2, WHITE);
      for (const [s0, s1, c, ws] of ROW) {
        cornice(b, F, s0 + 0.02, s1 - 0.02, 11.25, 12.5, c === DARKP ? WHITE : c);
        // the dark fronts' white frames: rounded heads and upright strips round every window
        for (const s of ws) if (s - 0.55 > s0 + 0.05 && s + 0.55 < s1 - 0.05) for (const [y0, y1] of [R_F1, R_F2]) {
          poly(b, f, s, y1, archRingOutline(1.05, 0.14, 0.12, 6), 0.06, WHITE); for (const sd of [-1, 1]) slab(b, f, s + sd * 0.59, y0 - 0.08, 0.12, y1 - y0 + 0.1, 0.06, WHITE);
        }
      }
      // the low mansards behind the cornices level the scan's row of tent roofs, with the hoist dormers in them
      for (const [s0, s1, y0, y1] of [[1.6, 7.9, 14.46, 15.7], [10.1, 28.6, 14.46, 15.7], [30.4, 42.7, 12.51, 14.0], [43.3, 54.1, 12.51, 13.9], [54.5, 65.6, 12.51, 14.3], [66.0, 77.2, 12.51, 14.3]]) slab(b, f, (s0 + s1) / 2, y0, s1 - s0, y1 - y0, s0 < 30 ? 1.6 : 1.67, 'slate', -1.55);
      for (const [s, y] of [...[3.4, 10.6, 17.4, 24.1].map(v => [v, 14.45]), ...[34.0, 40.9, 57.3, 62.9, 70.1, 74.6].map(v => [v, 12.5])]) { hoistDormer(b, F, s, y); }
      for (const t of [31.6, 43.0]) slab(b, f, t, FASCIA_TOP, 0.4, 11.4 - FASCIA_TOP, 0.12, WHITE);
      for (const [s, w, y] of [[48.7, 2.6, R_F1[0]], [56.9, 3.6, R_F2[0]], [61.6, 2.4, R_F1[0]], [72.0, 2.0, R_F1[0]]] as Array<[number, number, number]>)
        balcony(b, F, s - w / 2, w, 0.6, y, {slab: CREAM, rail: IRON, slabT: 0.15, railH: 0.9, sides: true, barSpacing: 0.15});
      // the Albert Heijn canopy
      slab(b, f, 56.2, 3.35, 12.0, 0.3, 1.6, WHITE);
    },
  };
}

// ---- w04: Stadhouderskade 103, the shop storey only ----
function shop103(): Front {
  const wins: Win[] = [
    {s: 5.85, w: 10.9, y: [0.15, 3.5], o: {...SHOP, frame: 'frame', cols: 4, bars: [2.5]}},
    {s: 18.5, w: 10.6, y: [0.15, 3.5], o: {...SHOP, frame: 'frame', cols: 2, bars: [2.5]}},
  ];
  return {tag: 'w04-6', a: [-9.6, -13.87], b: [-33.93, -16.55], n: [0.1095, -0.994], segs: [{s: [0, 24.48], bands: [[99, BASE]], wins}]};
}

// ---- w02: the school on the Tweede Jacob van Campenstraat ----
const PILASTERS = [13.3, 16.8, 20.4, 24.0, 31.8, 35.6, 39.4, 43.2, 47.0, 50.8, 54.6];
const SCHOOL_FLOORS: [number, number][] = [[1.5, 3.5], [5.1, 7.0], [8.5, 10.6], [12.3, 14.1]];
/** Red brick on the ground and first floors only: above the thin course at 7.4-7.65 m the school is white render, the brick
 * left in red soldier-course lintels over the windows (recording_2025-09-29_09-14-27_01860, the shaded southern bays). */
const SCHOOL_BRICK_TOP = 7.6;
function school(): Front {
  const wins: Win[] = [];
  for (let k = 0; k + 1 < PILASTERS.length; k++) {
    const p0 = PILASTERS[k] + 0.2, p1 = PILASTERS[k + 1] - 0.2, n = p1 - p0 > 5 ? 3 : 2;
    for (let j = 0; j < n; j++) { const s = p0 + (p1 - p0) * (j + 0.5) / n; for (const y of SCHOOL_FLOORS) wins.push(sash(s, 0.95, y, {depth: 0.2, frame: WFRAME, edge: 0.07, cols: 2, rows: 2})); }
  }
  // the low hall at the north end: two glazed double doors between rows of slit windows, a plain door by the school
  // (TMX7316010203-001532_pano_0000_001619, January 2020)
  for (const s of [0.4, 1.1, 2.4, 3.15, 3.9, 8.35, 9.05, 9.75, 11.05, 11.75]) wins.push(sash(s, 0.4, [2.2, 4.0], {depth: 0.18, frame: FRAME, edge: 0.05, cols: 1}));
  for (const s of [5.35, 7.05]) wins.push({s, w: 1.35, y: [0.1, 3.95], o: {depth: 0.2, frame: FRAME, edge: 0.1, cols: 2, bars: [0.9, 1.7, 2.8]}});
  wins.push({s: 12.55, w: 0.95, y: [0.1, 2.4], o: {depth: 0.12, frame: FRAME, edge: 0.06, back: FRAME}});
  wins.push(sash(11.2, 0.9, [5.4, 7.0], {depth: 0.3, frame: FRAME, edge: 0.06, cols: 2}));
  return {
    tag: 'w02-155', a: [16.76, 27.37], b: [66.39, 3.91], n: [0.4272, 0.9042],
    segs: [{s: [0, 13.5], bands: [[99, HALL]], wins: wins.filter(w => w.s < 13.5)}, {s: [13.5, 54.9], bands: [[SCHOOL_BRICK_TOP, RED], [99, WHITE]], wins: wins.filter(w => w.s >= 13.5)}],
    extra: (b: BuildingTools, F: FR) => {
      for (const t of PILASTERS) if (t < 54.7) slab(b, F.f, Math.min(t, 54.7), 0.05, 0.4, 14.5, 0.15, WHITE);
      longBand(b, F, 13.5, 54.88, 3.8, 4.5, 0.12, WHITE);
      longBand(b, F, 13.5, 54.88, 7.4, 7.65, 0.06, WHITE);
      boxBand(b, F, 13.5, 54.88, 11.5, 12.1, 0.3, WHITE);
      for (const [, y1] of SCHOOL_FLOORS.slice(1)) for (let k = 0; k + 1 < PILASTERS.length; k++) {
        const p0 = PILASTERS[k] + 0.2, p1 = PILASTERS[k + 1] - 0.2;
        slab(b, F.f, (p0 + p1) / 2, y1 + 0.05, p1 - p0 - 0.3, 0.16, 0.08, RED);     // the red soldier-course lintels
      }
    },
  };
}

// ---- w03: Gerard Doustraat ----
function gerardDou(): Front {
  const wins: Win[] = [];
  // a dark concrete ground storey with a garage door and two plain doors, a small window over it, then the flats
  // (recording_2024-09-04_05-35-54_04992, 12 m off)
  for (const y0 of [6.4, 9.45, 12.45]) for (const [s, w] of [[2.7, 1.0], [5.2, 1.1], [11.2, 1.8]] as Array<[number, number]>) wins.push(sash(s, w, [y0, y0 + 1.4], {depth: 0.15, frame: FRAME, edge: 0.05, cols: w > 1.5 ? 2 : 1}));
  wins.push({s: 3.95, w: 3.8, y: [0.05, 4.2], o: {depth: 0.35, frame: FASCIA, edge: 0.08, cols: 2, bars: [3.3], back: DARKP}});
  for (const [s, w] of [[8.15, 1.8], [12.2, 0.95]]) wins.push({s, w, y: [0.05, 2.5], o: {depth: 0.12, frame: FRAME, edge: 0.06, back: FRAME}});
  // the stairwell's windows stand half a storey off the others
  for (const y0 of [5.1, 8.15, 11.2]) wins.push(sash(8.1, 0.95, [y0, y0 + 1.2], {depth: 0.15, frame: FRAME, edge: 0.05}));
  wins.push({s: 17.0, w: 3.6, y: [0.1, 3.3], o: {depth: 0.6, frame: FASCIA, edge: 0.08, cols: 2, back: 'glass'}});
  wins.push({s: 14.4, w: 1.0, y: [0.4, 3.3], o: {...SHOP}}, {s: 19.6, w: 1.0, y: [0.4, 3.3], o: {...SHOP}});
  for (const s of [24.5, 25.9]) wins.push({s, w: 1.1, y: [2.6, 3.4], o: {depth: 0.15, frame: WFRAME, edge: 0.05}});
  for (const s of [27.45, 28.65]) wins.push({s, w: 1.05, y: [0.1, 3.3], o: {depth: 0.2, frame: WFRAME, edge: 0.1, cols: 2, bars: [0.9, 1.7, 2.5]}});
  return {
    tag: 'w03-186', a: [-13.6, 24.66], b: [15.8, 27.54], n: [-0.0975, 0.9952],
    segs: [{s: [0, 12.8], bands: [[4.6, PALE], [99, BUFF]], wins: wins.filter(w => w.s < 12.8)}, {s: [12.8, 23.1], bands: [[99, WHITE]], wins: wins.filter(w => w.s >= 12.8 && w.s < 23.1)},
      {s: [23.1, 29.54], bands: [[99, HALL]], wins: wins.filter(w => w.s >= 23.1)}],
    extra: (b: BuildingTools, F: FR) => {
      for (const y of [6.3, 9.35, 12.35]) balcony(b, F, 10.9, 1.85, 0.8, y, {slab: WHITE, rail: IRON, slabT: 0.18, railH: 1.0, sides: true, barSpacing: 0.15});
      slab(b, F.f, 17.0, 3.6, 8.2, 0.35, 1.4, WHITE);                       // the supermarket canopy
      boxBand(b, F, 0.02, 12.78, 14.8, 15.0, 0.5, WHITE);                  // the flat eaves
    },
  };
}

export function buildStadhouderskade105(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [stadhouderskade(), shop103(), school(), gerardDou()], wall: RED, roof: 'slate', ledge: WHITE, setbackAbove: 12.2,
    setbackColour: 'slate', storey: 3.0, firstSill: 5.4, gridWin: 1.0, gridDefaults: {depth: 0.18, edge: 0.05, frame: WFRAME},
  });
}
