import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {at, boxBand, buildHandBlock, flushFront, type Front, type P2, type Src, type Win, type Zone} from './hand-block-kit';
import type {Col, FR, OpenOpts} from './modern-front-kit';
import {put, slab} from './nearbar-kit';
import source from './reade-overtoom-283-footprints.json';

/**
 * Reade, rehabilitation and rheumatology centre, Overtoom 283 (BAG pand 0363100012084999, 1992; OSM way 152508198
 * building=hospital; feedback 4c7e50dc 2026-12-11 "what's happening with the texture/windows on this building?"). It
 * replaces the large recipe recipe-large-overtoom-283-084999, whose three wall groups each kept their own storey count and
 * bay grid (windows at different heights on adjacent faces of one mass) and whose unphotographed walls were flat stucco. No
 * monument record. Massing is the 3DBAG LoD2.2 shell (native east/south metres from the BAG ring's vertex average).
 *
 * Ground: 3DBAG's maaiveld for this pand is -2.46 m NAP (the sunken court and basement), 2.3 m under the Overtoom pavement:
 * every street-front parapet in the photographs stands 2.3 m lower than the shell's wall top (w09 12.3 m against 14.6 m,
 * w03's low wing 8.9 against 11.1). The model keeps the shell's heights and the catalogue entry sinks it by OFF, so the
 * heights read off the photographs (above the pavement) are drawn at y + OFF here.
 *
 * One storey grid for the whole mass (the recipe's fault): window rows at 1.95-3.9, 5.55-7.55, 9.15-11.15, 12.7-14.65 and
 * 16.25-18.2 m above the pavement, the same on every front and on the inferred walls.
 * Read from rectified municipal panoramas (CC BY 4.0, 47-50 px/m; artifacts/landmark-briefs/reade-overtoom-283):
 *  - w09-340 (recording_2025-07-31_06-59-14_01581), w02-340 (recording_2025-07-31_07-49-05_00132) and w03-340
 *    (recording_2025-07-31_06-59-14_01564), the Overtoom front: cream render over a mauve tiled plinth, white-framed windows
 *    with a top light, paired on the ground storey between narrow mauve tile strips, a mauve strip between each pair of upper
 *    windows; two glazed stair towers in dark blue frames; READE and "revalidatie | reumatologie" in blue letters; the
 *    low west wing carries a glass roof pavilion behind a railing.
 *  - w21-340 (recording_2025-07-31_06-59-14_01569), the entrance between them: a dark-blue framed curtain wall over a canopy
 *    of three white pyramids on a blue fascia, the doors set back under it.
 * INFERRED: the side and court walls (no panorama, or trees) take the render and the same storey grid.
 * Not modelled: the LED temperature display, the poster over the glazed east block of w02 and the flagpoles.
 */
const src = source as unknown as Src;
const C = {
  render: 'stone', mauve: 'pink', plinth: 'ochre', frame: 'frame', curtain: 'canopyGlass', blue: 'blue', pavilion: 'greyBrick',
  letters: 'red', canopy: 'concrete', roof: 'slate',
} as const satisfies Record<string, Col>;

/** Pavement over the shell's ground (m). */
const OFF = 2.3;
const up = (y: [number, number]): [number, number] => [y[0] + OFF, y[1] + OFF];
const G = up([1.95, 3.9]), R2 = up([5.55, 7.55]), R3 = up([9.15, 11.15]), R4 = up([12.7, 14.65]), R5 = up([16.25, 18.2]);
const ROWS = [G, R2, R3, R4, R5];
const WIN: OpenOpts = {depth: 0.15, edge: 0.06, frame: C.frame, cols: 3, bars: [1.45]};
const GWIN: OpenOpts = {depth: 0.15, edge: 0.06, frame: C.frame, cols: 4, bars: [1.45]};
const RENDER: [number, Col][] = [[OFF + 0.6, C.render], [OFF + 1.9, C.plinth], [99, C.render]];

const span = ([s0, s1]: [number, number], y: [number, number], o: OpenOpts): Win => ({s: (s0 + s1) / 2, w: s1 - s0, y, o});
const wins = (cols: [number, number][], rows: [number, number][], o = WIN): Win[] => rows.flatMap(y => cols.map(c => span(c, y, o)));
/** Mauve tile strips 8 cm proud (the wall pieces turn a few cm off the mean plane): one per s range, over each of `rows`. */
function strips(b: BuildingTools, F: FR, at: [number, number][], rows: [number, number][]) {
  for (const y of rows) for (const [s0, s1] of at) boxBand(b, F, s0, s1, y[0], y[1], 0.08, C.mauve);
}
/** The ground storey's strips: either side of each pair of windows, 0.4-0.75 m out from it. */
const pairStrips = (pairs: [number, number][]): [number, number][] => pairs.flatMap(([s0, s1]) => [[s0 - 0.75, s0 - 0.4], [s1 + 0.4, s1 + 0.75]] as [number, number][]);
/** A glazed face's dark-blue mullions and floor edges. */
function curtainGrid(b: BuildingTools, F: FR, t0: number, t1: number, y0: number, y1: number, n: number, floors: number[]) {
  for (let k = 0; k <= n; k++) { const t = t0 + 0.06 + (t1 - t0 - 0.12) * k / n; boxBand(b, F, t - 0.06, t + 0.06, y0, y1, 0.07, C.blue); }
  for (const y of floors) boxBand(b, F, t0 + 0.06, t1 - 0.06, y - 0.1, y + 0.1, 0.12, C.blue);
}
const lettering = (b: BuildingTools, F: FR, text: string, s0: number, s1: number, y: number, pixel: number) => {
  // sign() centres the text on its point
  const p = at(F, (s0 + s1) / 2, 0.06, y);
  b.sign(text, p[0], p[1], p[2], pixel, C.letters, s1 - s0, Math.atan2(F.f.n[0], F.f.n[1]));
};
const STAIR_FLOORS = [G[0] - 0.5, R2[0] - 0.5, R3[0] - 0.5, R4[0] - 0.5, R5[0] - 0.5];

// ---- w09-340, the east block on the Overtoom (14.9 m): a = east end, the viewer's left ------------------------------------
const W09_UP: [number, number][] = [[1.6, 3.65], [4.6, 6.65], [8.75, 10.8], [11.75, 13.8]];
const W09_PAIRS: [number, number][] = [[1.6, 4.05], [4.17, 6.6], [8.75, 11.25], [11.37, 13.8]];
const W09: Front = {
  tag: 'w09-340', a: [27.01, -87.47], b: [13.01, -82.34], n: [-0.344, -0.939], ownEdge: true,
  segs: [{s: [0, 14.91], bands: RENDER, wins: [...wins(W09_PAIRS, [G], GWIN), ...wins(W09_UP, [R2, R3])]}],
  extra: (b, F) => {
    strips(b, F, [[3.95, 4.3], [11.05, 11.4]], [R2, R3]);
    strips(b, F, [[0.65, 1.0], [6.75, 7.1], [8.0, 8.35], [13.95, 14.25]], [[G[0] - 0.05, G[1] + 0.05]]);
  },
};

// ---- w02-340, the middle of the Overtoom front (50.4 m) -------------------------------------------------------------------
const W02_UP: [number, number][] = [[8.3, 10.3], [11.3, 13.2], [15.4, 17.4], [18.4, 20.4], [22.6, 24.6], [25.6, 27.5], [29.7, 31.7], [32.7, 34.7], [36.9, 38.9], [39.9, 41.8]];
const W02_PAIRS: [number, number][] = [[8.3, 10.55], [10.75, 13.2], [15.4, 17.65], [17.85, 20.4], [22.6, 24.85], [25.05, 27.5], [29.7, 31.95], [32.15, 34.7], [36.9, 39.15], [39.35, 41.8]];
const W02: Front = {
  tag: 'w02-340', a: [14.61, -77.88], b: [-32.72, -60.64], n: [-0.3423, -0.9396], ownEdge: true,
  segs: [
    {s: [0, 4.2], bands: [[99, C.curtain]], wins: []},
    {s: [4.2, 43.35], bands: RENDER, wins: [
      ...wins(W02_PAIRS, [G], {...GWIN, cols: 3}), ...wins(W02_UP, [R2, R3]),
      // the taller east part (3DBAG 18.2 m to s 21.4) carries the fourth storey
      ...wins(W02_UP.filter(([, s1]) => s1 < 21), [R4]),
    ]},
    {s: [43.35, 50.37], bands: [[99, C.curtain]], wins: []},
  ],
  extra: (b, F) => {
    curtainGrid(b, F, 0.05, 4.2, OFF, 17.9, 3, STAIR_FLOORS);
    curtainGrid(b, F, 43.4, 50.3, OFF + 0.6, 14.5, 5, [OFF + 3.9, OFF + 7.6, OFF + 11.2]);
    const between: [number, number][] = [[10.6, 11.0], [17.7, 18.1], [24.9, 25.25], [32.05, 32.4], [39.2, 39.55]];
    strips(b, F, between, [R2, R3]);
    strips(b, F, between.filter(([s]) => s < 19), [R4]);
    strips(b, F, pairStrips([[8.3, 13.2], [15.4, 20.4], [22.6, 27.5], [29.7, 34.7], [36.9, 41.8]]), [[G[0] - 0.05, G[1] + 0.05]]);
    boxBand(b, F, 4.9, 6.85, OFF + 1.0, OFF + 4.0, 0.08, C.mauve);
    lettering(b, F, 'READE', 25.95, 28.1, OFF + 7.95, 0.1);
    lettering(b, F, 'REVALIDATIE REUMATOLOGIE', 31.1, 41.4, OFF + 7.95, 0.095);
  },
};

// ---- w21-340, the entrance (6.75 m), 3.5 m behind w02 ---------------------------------------------------------------------
const W21: Front = {
  tag: 'w21-340', a: [-31.45, -57.29], b: [-37.8, -55], n: [-0.3393, -0.9407], ownEdge: true,
  segs: [{s: [0, 6.75], bands: [[99, C.curtain]], wins: [
    {s: 3.4, w: 5.4, y: [OFF + 0.05, OFF + 3.4], o: {depth: 1.2, edge: 0.08, frame: C.blue, cols: 4, bars: [2.5]}},
  ]}],
  extra: (b, F) => {
    curtainGrid(b, F, 0.1, 6.65, OFF + 5.5, 14.5, 5, [OFF + 8.3, OFF + 12.1]);
    boxBand(b, F, 0.1, 6.65, OFF + 7.95, OFF + 8.55, 0.14, C.blue);
    // the canopy: a blue fascia slab 3.2 m deep on two posts, three white pyramids on it
    slab(b, F.f, 3.375, OFF + 4.4, 7.0, 0.45, 3.2, C.blue);
    for (const t of [0.5, 6.25]) slab(b, F.f, t, OFF, 0.15, 4.4, 0.15, C.blue, 2.95);
    for (const t of [1.2, 3.375, 5.55]) {
      const g = new T.ConeGeometry(1.5, 1.0, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0);
      put(b, F.f, g, t, OFF + 4.85, 1.6, C.canopy);
    }
  },
};

// ---- w03-340, the west part of the Overtoom front (43.7 m) ----------------------------------------------------------------
const W03_PAIRS_L: [number, number][] = [[1.75, 4.05], [4.25, 6.7], [8.9, 11.3], [11.5, 13.8], [16.0, 18.45], [18.65, 21.0]];
const W03_UP_L: [number, number][] = [[1.75, 3.2], [4.7, 6.7], [8.9, 10.8], [11.9, 13.8], [16.0, 18.0], [19.1, 21.0]];
const W03_UP_R: [number, number][] = [[30.2, 32.3], [33.3, 35.2], [37.4, 39.4], [40.45, 42.4]];
const W03_PAIRS_R: [number, number][] = [[30.2, 32.6], [32.8, 35.2], [37.4, 39.8], [40.0, 42.4]];
const W03: Front = {
  tag: 'w03-340', a: [-39, -58.34], b: [-80.05, -43.28], n: [-0.3444, -0.9388], ownEdge: true,
  segs: [
    {s: [0, 22.7], bands: RENDER, wins: [
      ...wins(W03_PAIRS_L, [G], {...GWIN, cols: 3}), ...wins(W03_UP_L, [R2]),
      // the part behind the low wing's west end rises to 3DBAG's 18.2 m
      ...wins(W03_UP_L.slice(4), [R3, R4]),
    ]},
    {s: [22.7, 26.4], bands: [[99, C.curtain]], wins: []},
    {s: [26.4, 43.72], bands: RENDER, wins: [...wins(W03_PAIRS_R, [G], {...GWIN, cols: 3}), ...wins(W03_UP_R, [R2, R3, R4, R5])]},
  ],
  extra: (b, F) => {
    curtainGrid(b, F, 22.75, 26.35, OFF, 21.6, 3, STAIR_FLOORS);
    strips(b, F, [[4.0, 4.4], [11.2, 11.55], [18.3, 18.65]], [R2]);
    strips(b, F, [[18.3, 18.65]], [R3, R4]);
    strips(b, F, [[32.7, 32.95], [39.75, 40.05]], [R2, R3, R4, R5]);
    strips(b, F, [[7.0, 7.4], [8.1, 8.45], [14.1, 14.45], [15.25, 15.6], [21.3, 21.65], [29.4, 29.75], [35.6, 35.95], [36.6, 36.95], [42.75, 43.1]], [[G[0] - 0.05, G[1] + 0.05]]);
    boxBand(b, F, 26.8, 28.9, OFF + 1.0, OFF + 4.0, 0.08, C.mauve);
    lettering(b, F, 'READE', 12.9, 15.2, OFF + 8.05, 0.1);
    // the glass railing round the roof pavilion, on the low wing's parapet
    slab(b, F.f, 9.2, 11.1, 9.6, 0.95, 0.05, C.curtain, -0.35);
    slab(b, F.f, 9.2, 12.05, 9.6, 0.07, 0.09, C.blue, -0.37);
  },
};

/** The glass roof pavilion over the low west wing (3DBAG walls set back above 10.9 m between x -53 and -36). */
const pavilionGlass = (g: {cx: number; cz: number; yb: number}) => g.yb > 10.5 && g.yb < 11.5 && g.cx > -54 && g.cx < -35 && g.cz > -57 && g.cz < -45;
/** The dark blue-grey plant room on the east part of the roof. */
const plantRoom = (g: {yb: number}) => g.yb > 14.2;

function zone(g: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null {
  if (pavilionGlass(g)) return {bands: [[99, C.curtain]], rows: []};
  if (plantRoom(g) && g.yt - g.yb < 4.5) return {bands: [[99, C.pavilion]], rows: []};
  return {bands: RENDER, rows: ROWS.map(y => ({y, pitch: 3.1, w: 2.0, o: WIN}))};
}

export function buildReadeOvertoom283(_w: number, _d: number, b: BuildingTools) {
  // the street fronts' wall pieces stand up to 0.16 m off each other; on one plane, the strips drawn on the mean plane clear them
  let surfaces = src.surfaces as never[];
  for (const F of [W09, W02, W03]) surfaces = flushFront(surfaces, {a: F.a, b: F.b}, 0, Math.hypot(F.b[0] - F.a[0], F.b[1] - F.a[1]), 0.2);
  buildHandBlock(b, {
    src: {...src, surfaces}, fronts: [W09, W02, W21, W03], wall: C.render, roof: C.roof, ledge: C.render, setbackAbove: 99,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06}, runGrid: {bay: 3.1},
    zoned: g => zone(g),
  });
}
