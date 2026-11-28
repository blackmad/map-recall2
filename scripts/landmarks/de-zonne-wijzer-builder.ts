import type {BuildingTools} from './cultural-builders';
import {addShell} from './worship-shell';
import {getSink, ringFrame, sashWindows, setSink, slab, type Frame} from './nearbar-kit';
import source from './de-zonne-wijzer-footprints.json';

/**
 * DE ZONNE-WIJZER, Valeriusplein 13 (BAG pand 0363100012134352, BAG year 1920; rijksmonument 504657, H.A.J. and J. Baanders,
 * 1919; the register carries no description text). A two-storey house in dark brown brick under flat roofs, its upper storey
 * ringed by a white overhanging eave slab at 6.5-6.9 m with the brick parapet rising behind it, a ribbon of narrow upright
 * white-framed windows between brick piers turning the north-west corner, projecting brick courses at 2.1, 3.3 and 5.3 m,
 * broad many-paned white ground windows, a brown timber door up a short flight of steps, and a low wing on the south-west.
 *
 * Massing: the 3DBAG LoD2.2 shell (footprints.json, bag-shell-prepare.ts): main roof 7.4-7.5 m, the north-east block 6.7 m,
 * the chimney stack 8.9 m, the south-west wing 3.9-4.0 m.
 *
 * Fronts (nearbar-kit ringFrame, t from the viewer's left), read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0):
 *  - West front, ring edge 3 (15.1 m), t from the north corner: recording_2025-07-30_07-40-42_01144 (2025, w01-248.jpg,
 *    50 px/m), t = x / 50, h = (450 - y) / 50.
 *  - North front, ring edges 0 + 2 (9.9 + 0.2 + 4.7 m), t from the east corner: b_20241106_1111_Track12_Sphere_00141 (2024,
 *    w02-337.jpg, 50 px/m), t = x / 50, h = (450 - y) / 50; edge 2 starts at t 10.11.
 *  - North-east front, ring edges 11 + 13, t from the south end: TMX7316010203-002463_pano_0003_001141 (2022, w04-67.jpg),
 *    upper storey only (a garden wall and a tree hide the ground storey): a six-paned window between louvred shutters and a
 *    shuttered second window.
 *  - South-east front, ring edge 8: TMX7316060226-000006... (2016, w03-157.alt.jpg) shows only the eave and one white
 *    six-paned window with a louvred shutter through the trees.
 */
type Src = {facadeRing: number[][]; surfaces: unknown[]};
const src = source as unknown as Src;
const ring = src.facadeRing;
const E = (i: number) => ringFrame(ring, i);
const W = E(3), N0 = E(0), N2 = E(2), NE11 = E(11), NE13 = E(13), SE8 = E(8), SE10 = E(10), SE6 = E(6);

/** Heights (m above the pavement) shared by the fronts. */
export const H = {
  eave: [6.5, 6.88] as [number, number], // white slab (w01 y 103-125)
  eaveOut: 0.6, // overhang (orthophoto: the white rim stands ~0.6 m past the BAG ring)
  ribbon: [5.46, 6.46] as [number, number], // upper window ribbon (w01 y 127-177)
  course: [3.26, 3.36, 5.26, 5.36, 2.04, 2.12],
  small: [2.1, 3.06] as [number, number], // ground slit windows (w01 y 297-345)
  big: [1.46, 3.04] as [number, number], // broad ground windows (w01 y 298-377)
};
/** Upper ribbon on the west front (w01 x 25-45, 70-90, 115-135, 160-180, 203-222). */
export const WEST_RIBBON = [0.7, 1.6, 2.5, 3.4, 4.25];
/** Upper ribbon on the north front, global t (w02 x 527-545 ... 699-717). */
export const NORTH_RIBBON = [10.72, 11.58, 12.44, 13.3, 14.16];
/** Ground slit windows on the north front, global t (w02 x 275-292, 463-482, 527-545 ... 699-717). */
export const NORTH_SMALL = [5.67, 9.45, 10.72, 11.58, 12.44, 13.3, 14.16];

const ribbon = (b: BuildingTools, f: Frame, ts: number[]) =>
  sashWindows(b, f, ts, {y: H.ribbon[0], w: 0.4, h: H.ribbon[1] - H.ribbon[0], cols: 1, rows: 1, frame: 'white', sill: 'brick'});
const slits = (b: BuildingTools, f: Frame, ts: number[]) =>
  sashWindows(b, f, ts, {y: H.small[0], w: 0.38, h: H.small[1] - H.small[0], cols: 1, rows: 1, frame: 'white'});

/** The white eave slab along a frame from t0 to t1, overhanging `out`, mitred past the corners by `ext0` / `ext1`. */
function eave(b: BuildingTools, f: Frame, t0: number, t1: number, ext0 = H.eaveOut, ext1 = H.eaveOut) {
  const a = t0 - ext0, c = t1 + ext1;
  slab(b, f, (a + c) / 2, H.eave[0], c - a, H.eave[1] - H.eave[0], H.eaveOut, 'white');
}
/** A projecting brick course (2 courses tall, 6 cm proud). */
function course(b: BuildingTools, f: Frame, t0: number, t1: number, y0: number, y1: number) {
  slab(b, f, (t0 + t1) / 2, y0, t1 - t0, y1 - y0, 0.06, 'brick');
}

export function buildDeZonneWijzer(_w: number, _d: number, b: BuildingTools) {
  addShell(b, src as never, {wall: 'brick', roof: 'concrete'});
  const sink0 = getSink();
  setSink(0.04, true);
  westFront(b);
  northFront(b);
  eastFronts(b);
  setSink(sink0);
}

function westFront(b: BuildingTools) {
  const f = W.f;
  eave(b, f, 0, 12.7, H.eaveOut, 0);
  ribbon(b, f, WEST_RIBBON);
  course(b, f, 0, 4.8, H.course[2], H.course[3]);
  course(b, f, 0, W.len, H.course[0], H.course[1]);
  course(b, f, 0, 3.15, H.course[4], H.course[5]);
  slits(b, f, [0.7, 1.6, 2.46]);
  // timber door (w01 x 168-222, y 300-412) up four steps (x 158-232, y 412-445)
  // the shell wall stands ~8 cm proud of the ring chord at the door (openings gate), so the door is set out by that much
  for (const dt of [-0.6, 0.6]) slab(b, f, 3.9 + dt, 0.76, 0.08, 2.32, 0.14, 'white', 0.08);
  slab(b, f, 3.9, 3.0, 1.28, 0.08, 0.14, 'white', 0.08);
  slab(b, f, 3.9, 0.8, 1.06, 2.2, 0.1, 'ochre', 0.1);
  slab(b, f, 3.9, 2.3, 0.2, 0.25, 0.03, 'dark', 0.2); // small dark grille high on the door (2022 crop: a 0.2 m peep grille, not a glazed light)
  for (let k = 0; k < 4; k++) slab(b, f, 3.9, k * 0.19, 1.48, 0.19, 0.84 - k * 0.2, 'stone');
  // broad ground windows, 4 x 4 panes (w01 x 315-385 and 487-557)
  // South of t 4.73 the shell wall leaves the ring chord (0.13 m proud there, 0.04 m at t 11.7): the big windows stand on
  // that wall's own plane, from the shell vertex (-7.19, 0.95) towards (-4.49, 7.44).
  const sx = 2.7, sz = 6.49, sl = Math.hypot(sx, sz);
  const fs: Frame = {origin: [-7.19, 0.95], tangent: [sx / sl, sz / sl], n: [-sz / sl, sx / sl]};
  sashWindows(b, fs, [7.0 - 4.73, 10.44 - 4.73], {y: H.big[0], w: 1.4, h: H.big[1] - H.big[0], cols: 4, rows: 4, frame: 'white', sill: 'brick'});
  // the wing's brick parapet over the 3DBAG 3.94 m roof up to the photographed 4.84 m coping
  slab(b, f, 13.9, 3.9, 2.4, 0.94, 0.28, 'brick', -0.28);
}

function northFront(b: BuildingTools) {
  const f0 = N0.f, f2 = N2.f, T2 = 10.11; // edge 2 starts at global t 10.11
  eave(b, f0, 0, N0.len, H.eaveOut, 0.2);
  eave(b, f2, 0, N2.len, 0, H.eaveOut);
  ribbon(b, f2, NORTH_RIBBON.map(t => t - T2));
  for (const [f, t0, t1] of [[f0, 0, N0.len], [f2, 0, N2.len]] as [Frame, number, number][]) course(b, f, t0, t1, H.course[0], H.course[1]);
  course(b, f0, 9.0, N0.len, H.course[2], H.course[3]);
  course(b, f2, 0, N2.len, H.course[2], H.course[3]);
  course(b, f0, 9.0, N0.len, H.course[4] + 0.1, H.course[5] + 0.1);
  course(b, f2, 0, N2.len, H.course[4] + 0.1, H.course[5] + 0.1);
  // edge 0 merges a 0.1 m kink near t 5.7: the west slit and the basement lights stand on the proud part
  const f0p: Frame = {...f0, origin: [f0.origin[0] + f0.n[0] * 0.08, f0.origin[1] + f0.n[1] * 0.08]};
  slits(b, f0p, NORTH_SMALL.filter(t => t < 10));
  slits(b, f2, NORTH_SMALL.filter(t => t > 10).map(t => t - T2));
  // broad window, 4 x 3 panes (w02 x 85-185, y 297-370) and the stair window, 2 x 3 (x 350-408, y 190-275)
  sashWindows(b, f0, [2.7], {y: 1.6, w: 2.0, h: 1.46, cols: 4, rows: 3, frame: 'white', sill: 'brick'});
  sashWindows(b, f0p, [7.6], {y: 3.5, w: 1.16, h: 1.7, cols: 2, rows: 3, frame: 'white', sill: 'brick'});
  // basement lights under a white frame (x 348-410 and 445-490, y 405-420)
  for (const [t, w] of [[7.58, 1.24], [9.35, 0.9]] as [number, number][]) {
    slab(b, f0, t, 0.28, w + 0.1, 0.4, 0.04, 'white', 0.08);
    slab(b, f0, t, 0.32, w, 0.32, 0.06, 'dark', 0.1);
  }
}

/** North-east (upper storey, w04) and south-east (w03 alt) fronts: eave, shuttered windows. */
function eastFronts(b: BuildingTools) {
  eave(b, NE11.f, 0, NE11.len, H.eaveOut, 0.2);
  eave(b, NE13.f, 0, NE13.len, 0, H.eaveOut);
  for (const f of [NE11.f]) course(b, f, 0, NE11.len, H.course[0], H.course[1]);
  course(b, NE13.f, 0, NE13.len, H.course[0], H.course[1]);
  const up = {y: 5.3, h: 1.16};
  sashWindows(b, NE13.f, [1.45], {y: up.y, w: 1.05, h: up.h, cols: 2, rows: 3, frame: 'white', sill: 'brick'});
  for (const t of [0.68, 2.22, 3.37, 3.83]) shutter(b, NE13.f, t, up.y, up.h);
  for (const [e, t0, t1] of [[SE10, 0, SE10.len], [SE8, 0, SE8.len], [SE6, 0, SE6.len]] as const) eave(b, e.f, t0, t1, e === SE10 ? 0 : 0.2, e === SE10 ? H.eaveOut : 0.2);
  sashWindows(b, SE8.f, [2.0], {y: 5.3, w: 1.05, h: 1.16, cols: 2, rows: 3, frame: 'white', sill: 'brick'});
  shutter(b, SE8.f, 2.75, 5.3, 1.16);
}

/** A louvred timber shutter standing open against the wall: a panel with five slats. */
function shutter(b: BuildingTools, f: Frame, t: number, y: number, h: number) {
  slab(b, f, t, y, 0.45, h, 0.05, 'green');
  for (let k = 1; k <= 5; k++) slab(b, f, t, y + h * k / 6 - 0.02, 0.38, 0.03, 0.04, 'dark', 0.05);
}
