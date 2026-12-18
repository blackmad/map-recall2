import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {archBand, archSlab, disc, getSink, poly, ringFrame, ringSlab, segBand, setSink, slab, type Frame} from './nearbar-kit';
import {frameRing, mosaicPanel, signText, timberWindow} from './wallen-more-kit';
import source from './soundgarden-footprints.json';
import cornerSource from './soundgarden-corner-footprints.json';

/**
 * SOUNDGARDEN, Marnixstraat 164-166: two panden in one model since 2026-12-18 (David: the first model "doesn't really capture
 * it"; his two photos, notes at THE CORNER HOUSE below). The bar's verblijfsobject 0363010000737359
 * (bijeenkomstfunctie, 144 m2, addresses 164-H and 166-H) is filed by BAG under pand 0363100012168436 only, so PR 415 modelled
 * that pand alone, but the café's face, signs and murals are on the whitewashed corner house 0363100012168432 (Marnixstraat
 * 166) south of it; see buildCorner. The 2025 panoramas do show the blade sign (on the corner house's south wall, which the
 * 00970 front view cannot see), so "no sign" below is true only of 164's own front.
 *
 * Marnixstraat 164 (BAG pand 0363100012168436, BAG 1885; feedback f3dabdd5 "soundgarden deserves some better
 * custom modeling"): a narrow four-storey house of brown brick between the corner house and Marnixstraat 162, probably the
 * back of the bar on its ground storey. The game drew a generic glazed bar front with an invented gold SOUNDGARDEN fascia; the
 * photographs show no sign on this house's street front: a black
 * double door under two arched transom lights with a steel post in front of it, a sticker-covered poster box, two tall
 * round-cornered windows hung with heavy curtains under brick arches, a dark dog-tooth band, three storeys of three white
 * windows with fall bars under segmental brick arches, cross-shaped iron wall anchors, a pale timber cornice and a pedimented
 * dormer. The canal side (w02-281, over the Lijnbaansgracht terrace) is dark brick with timber ledges per storey, white
 * windows, a roller shutter and a brown door.
 *
 * Read from the rectified Gemeente Amsterdam panoramas recording_2025-07-03_08-35-58_00970 (2025-07-03; 50 px/m full height,
 * 110 px/m ground storey via big-rectify.ts) with the 2022 view TMX7316010203-002552_pano_0002_001732 for colour, and
 * TMX7316010203-001968_pano_0000_000000 (2021-01-18) for the canal side. The crops sit on the fallback 0.4 m NAP datum: their
 * pavement line is 0.53-0.58 m above crop zero, so every height below is crop height minus 0.55 (over the pavement, which is the
 * 3DBAG ground). Horizontal stations from the aimed views (the rectified crops sit 0.25-0.57 m off the wall line); t from the
 * viewer's left. Per item in soundgarden-inventory.json.
 */
type Src = {facadeRing: number[][]; surfaces: Surface[]};
const src = source as unknown as Src;
const FRONT = 3;
const REAR = 1;
/** Window axes of the upper storeys (aimed view: building 325-665 px, windows at 365-430, 460-525, 555-620). */
const AXES = [1.22, 2.8, 4.37];
/** Anchors between and beside the windows. */
const ANCHORS = [0.42, 2.01, 3.59, 5.17];
const STOREYS: [number, number][] = [[3.85, 2.1], [6.7, 2.15], [9.55, 2.1]];

/**
 * The front frame on the 3DBAG wall rather than the BAG edge: the shell's front runs (5.554, 3.251) -> (6.4, -1.204), 6 cm proud
 * of the BAG line at the door end and flush at the far end, so trim laid on the BAG line was two-thirds behind the shell
 * (openings gate "poke"). Same orientation and t origin as ringFrame's, turned 0.7 deg onto the shell plane.
 */
function shellFront(): {f: Frame; len: number} {
  const {f, len} = ringFrame(src.facadeRing, FRONT);
  const P: [number, number] = [5.554, 3.251], Q: [number, number] = [6.4, -1.204];
  let tx = Q[0] - P[0], tz = Q[1] - P[1];
  const L = Math.hypot(tx, tz);
  tx /= L; tz /= L;
  if (tx * f.tangent[0] + tz * f.tangent[1] < 0) { tx = -tx; tz = -tz; }
  let n: [number, number] = [-tz, tx];
  if (n[0] * f.n[0] + n[1] * f.n[1] < 0) n = [tz, -tx];
  // origin: the ring corner moved onto the shell line along its normal
  const off = (f.origin[0] - P[0]) * n[0] + (f.origin[1] - P[1]) * n[1];
  return {f: {origin: [f.origin[0] - n[0] * off, f.origin[1] - n[1] * off], tangent: [tx, tz], n}, len};
}

export function buildSoundgarden(_w: number, _d: number, b: BuildingTools) {
  const front = shellFront(), rear = ringFrame(src.facadeRing, REAR);
  const rf = rear.f;
  // the canal side is the dark brick of the 2021 view: the shell wall on that plane (and its gable) takes greyBrick
  const onRear = (s: Surface) => s.type === 'WallSurface' && s.rings[0].every(p => Math.abs((p[0] - rf.origin[0]) * rf.n[0] + (p[2] - rf.origin[1]) * rf.n[1]) < 0.4);
  // the two 3DBAG wall triangles above the cornice (13.7-16 m) close the roof slopes behind the dormer: the street sees roof there, not a brick gable
  const roofCheek = (s: Surface) => s.rings[0].every(p => p[1] > 13.5);
  // the party wall to the corner house (BAG ring edge 2) is dropped: the corner house's own north wall stands in its plane
  addShell(b, src as never, {wall: 'brick', roof: 'slate', skip: s => s.type === 'WallSurface' && onParty(s), wallFor: s => (roofCheek(s) ? 'slate' : onRear(s) ? 'greyBrick' : 'brick')});
  const sink0 = getSink();
  setSink(0);
  ground(b, front.f);
  upper(b, front.f, AXES, ANCHORS);
  cornice(b, front.f, front.len, 2.8, [0.35, 1.22, 2.01, 2.8, 3.59, 4.37, 5.29]);
  canalSide(b, rf, rear.len);
  setSink(sink0);
  if (!process.env.SG_NO_CORNER) buildCorner(b);
}

/** BAG ring edge 2 of pand ...436 (the south side), shared with the corner house. */
const onParty = (s: Surface) => s.rings[0].some(p => p[0] === -6.485 && p[2] === 1.685) && s.rings[0].some(p => p[0] === 5.434 && p[2] === 3.881);

/**
 * The ground storey 0-3.6 m. The double door (t 0.52-1.92) in a white frame: two black leaves 0.08-2.15 m, two arched transom
 * lights to 2.95 m over a white transom and mullion; the grey steel post (t 1.1, to 1.85 m) in front of the meeting stiles;
 * the black poster box (t 1.95-2.34, 0.77-1.67 m) covered in stickers and the small white house-number plate over it; the two
 * curtained windows (glass tinted the curtains' grey-green; axes 2.98 and 4.55, 1.09 m wide, 0.65-2.97 m) with a transom at 2.33 m and white sills; brick segmental
 * arches over door and windows (2.97-3.33 m) and the dark dog-tooth band 3.4-3.56 m.
 */
function ground(b: BuildingTools, f: Frame) {
  // door: white surround, black leaves, transom lights
  frameRing(b, f, 1.22, 0.08, 1.4, 2.89, 0.08, 0.08, 'frame');
  slab(b, f, 1.22, 0.0, 1.36, 0.08, 0.2, 'concrete');
  for (const t of [0.87, 1.57]) {
    slab(b, f, t, 0.08, 0.62, 2.07, 0.04, 'dark');
    // raised panels on each leaf
    for (const [y, h] of [[0.3, 0.75], [1.2, 0.8]] as const) slab(b, f, t, y, 0.42, h, 0.03, 'dark', 0.04);
    slab(b, f, t, 2.2, 0.6, 0.72, 0.03, 'glass', 0.04);
  }
  slab(b, f, 1.22, 2.15, 1.3, 0.06, 0.1, 'frame');
  slab(b, f, 1.22, 2.2, 0.06, 0.72, 0.1, 'frame');
  segBand(b, f, 1.22, 3.27, 1.56, 0.08, 0.3, 0.06, 'brick');
  // steel post in front of the door
  slab(b, f, 1.12, 0.0, 0.24, 1.85, 0.18, 'blue', 0.1);
  // poster box with stickers, house-number plate
  slab(b, f, 2.15, 0.77, 0.39, 0.9, 0.06, 'bronze');
  mosaicPanel(b, f, 2.15, 0.82, 0.31, 0.8, ['red', 'gold', 'green', 'pink', 'stone', 'blue'], {ground: 'stone', cell: 0.06, fill: 0.85, d: 0.04, out: 0.06, seed: 164});
  slab(b, f, 2.15, 1.93, 0.14, 0.1, 0.05, 'stone');
  // curtained windows
  for (const t of [2.98, 4.55]) {
    timberWindow(b, f, t, 0.65, 1.09, 2.32, {cols: 1, rows: 2, rowWeights: [1.68, 0.64], frame: 'frame', glass: 'glass', sill: 'stone', fw: 0.08});
    segBand(b, f, t, 3.27, 1.25, 0.08, 0.3, 0.06, 'brick');
  }
  // the dog-tooth band: a dark course with a row of projecting header teeth
  slab(b, f, 2.82, 3.4, 5.64, 0.16, 0.06, 'greyBrick');
  for (let t = 0.12; t < 5.6; t += 0.24) slab(b, f, t, 3.44, 0.1, 0.08, 0.05, 'greyBrick', 0.06);
}

/** Three storeys of three white windows (1.12 m) with a top light, a sash and two fall bars, under brick arches; anchors at 6.25 and 9.4 m. */
function upper(b: BuildingTools, f: Frame, axes: number[], anchors: number[], bars = true) {
  for (const [y, h] of STOREYS) {
    for (const t of axes) {
      timberWindow(b, f, t, y, 1.12, h, {cols: 1, rows: 2, rowWeights: [h - 0.65, 0.65], frame: 'frame', sill: 'stone', fw: 0.08});
      // fall bars across the lower sash
      if (bars) for (const dy of [0.3, 0.43]) slab(b, f, t, y + dy, 1.0, 0.03, 0.04, 'frame', 0.12);
      segBand(b, f, t, y + h + 0.3, 1.3, 0.1, 0.3, 0.06, 'brick');
    }
  }
  for (const y of [6.25, 9.4]) for (const t of anchors) anchor(b, f, t, y);
}

/** A cross-shaped iron wall anchor: upright 0.36 m, cross bar 0.2 m, a small boss. */
function anchor(b: BuildingTools, f: Frame, t: number, y: number) {
  slab(b, f, t, y - 0.18, 0.05, 0.36, 0.06, 'bronze');
  slab(b, f, t, y + 0.02, 0.2, 0.05, 0.06, 'bronze');
  slab(b, f, t, y - 0.04, 0.09, 0.09, 0.05, 'bronze', 0.06);
}

/** The pale timber cornice 12.15-13.35 m (frieze board, body 0.35 m out, top moulding) and the pedimented dormer on the roof. */
function cornice(b: BuildingTools, f: Frame, len: number, t: number, brackets: number[]) {
  slab(b, f, len / 2, 12.15, len, 0.28, 0.08, 'stone');
  slab(b, f, len / 2, 12.43, len, 0.72, 0.3, 'concrete');
  slab(b, f, len / 2, 13.15, len + 0.06, 0.2, 0.42, 'concrete');
  for (const bt of brackets) slab(b, f, bt, 12.2, 0.12, 0.25, 0.26, 'concrete');
  // dormer: body 1.4 m wide set 0.5 m back, dark window, white pediment
  const back = -0.5;
  slab(b, f, t, 13.35, 1.4, 1.35, 0.4, 'stone', back);
  slab(b, f, t, 13.55, 0.9, 1.0, 0.04, 'glass', back + 0.4);
  slab(b, f, t, 14.7, 1.56, 0.1, 0.5, 'stone', back);
  const ped: [number, number][] = [[-0.8, 0], [0.8, 0], [0, 0.7]];
  const s0 = getSink();
  setSink(0);
  poly(b, f, t, 14.8, ped, 0.45, 'stone', back);
  slab(b, f, t, 15.5, 0.1, 0.18, 0.1, 'stone', back + 0.15);
  setSink(s0);
}

/**
 * The canal side (w02-281, 2021-01-18 from across the Lijnbaansgracht, simplified): dark brick, a dark timber ledge at each
 * floor (3.6, 6.5, 9.4, 12.3 m), white-framed windows on axes 0.95 / 2.44 / 4.65 (the first floor: 2.44 and French doors at
 * 4.65), a dark roller shutter (t 1.7-3.05) and a brown door panel (t 3.25-5.3) in the ground storey. Rear stations from the
 * aimed view (building 393-612 px).
 */
function canalSide(b: BuildingTools, f: Frame, len: number) {
  for (const y of [3.6, 6.5, 9.4, 12.3]) slab(b, f, len / 2, y - 0.12, len, 0.14, 0.12, 'bronze');
  for (const [y, axes] of [[3.75, [2.44]], [6.65, [0.95, 2.44, 4.65]], [9.55, [0.95, 2.44, 4.65]]] as [number, number[]][])
    for (const t of axes) timberWindow(b, f, t, y, 1.12, 2.15, {cols: 2, rows: 2, rowWeights: [1.5, 0.65], frame: 'frame', sill: null, fw: 0.08});
  timberWindow(b, f, 4.65, 3.6, 1.12, 2.3, {cols: 2, rows: 1, frame: 'frame', sill: null, fw: 0.08});
  slab(b, f, 2.38, 0.0, 1.35, 2.6, 0.06, 'white');
  for (let y = 0.2; y < 2.6; y += 0.2) slab(b, f, 2.38, y, 1.3, 0.03, 0.04, 'white', 0.06);
  slab(b, f, 4.28, 0.0, 2.05, 2.9, 0.06, 'copper');
  slab(b, f, 3.9, 0.0, 0.95, 2.2, 0.04, 'dark', 0.06);
}

/*
 * THE CORNER HOUSE, Marnixstraat 166 (BAG pand 0363100012168432, BAG 1881): the bar's face. The bar's verblijfsobject
 * 0363010000737359 (bijeenkomstfunctie, 144 m2) carries both 164-H and 166-H and BAG files it under ...436 only, but David's
 * photos (david-photo-1/2, an older Coffeeshop Directory and Cityseeker shot) and the 2025 panoramas put the café's front on
 * the corner house south of it: the whitewashed ground storey with the Budels and Weihenstephan signs, the porthole and the
 * green SOUND GARDEN blade sign on the blank south wall over the Lijnbaansgracht garden. Panorama
 * recording_2025-07-03_08-35-58_00362 (2025-07-03, looking NW over the fenced lot) still shows the blade sign, the anchors,
 * the two small windows and the murals; recording_2025-07-03_08-35-58_00970 shows the front with the Budels sign and porthole
 * but a graffiti poster panel where the photos have the brown door, and no Weihenstephan sign. The photos win (David asked
 * for this look): brown door and Weihenstephan sign drawn.
 *
 * The corner shell is its own 3DBAG LoD2.2 shell (soundgarden-corner-footprints.json, bag-shell-prepare.ts) moved into the
 * ...436 frame by the RD offset of the two anchors and dropped by the difference of the 3DBAG grounds (0.96 vs 1.47 m NAP, the
 * corner's taken off the low garden behind), so eaves and ridge meet at their NAP heights and the ground storeys line up on
 * the one Marnixstraat pavement. Heights below are over that pavement. Horizontal stations are distances from the street
 * corner, read off the photos against the 2025 panoramas (front 5.33 m, the south wall 1.52 m proud piece + 15.5 m).
 */
const CX = -4.123, CZ = 4.403, CY = -0.51;
type CSrc = {surfaces: Surface[]; nativeRing: number[][]};
const csrc = cornerSource as unknown as CSrc;
const moved: CSrc = {
  nativeRing: csrc.nativeRing.map(([x, z]) => [x + CX, z + CZ]),
  surfaces: csrc.surfaces.map(s => ({type: s.type, rings: s.rings.map(r => r.map(([x, y, z]) => [x + CX, y === 0 ? 0 : y + CY, z + CZ]))})),
};
/** A wall frame on the segment a-b facing `n` (unit, outward): t read left to right from outside, as ringFrame's. */
function segFrame(a: [number, number], c: [number, number], n: [number, number]): {f: Frame; len: number} {
  const tangent: [number, number] = [n[1], -n[0]];
  const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
  const pa = a[0] * tangent[0] + a[1] * tangent[1], pc = c[0] * tangent[0] + c[1] * tangent[1];
  return {f: {origin: pa < pc ? a : c, tangent, n}, len};
}
const unitN = (a: [number, number], c: [number, number], toward: [number, number]): [number, number] => {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]);
  let n: [number, number] = [-(c[1] - a[1]) / L, (c[0] - a[0]) / L];
  if (n[0] * toward[0] + n[1] * toward[1] < 0) n = [-n[0], -n[1]];
  return n;
};
const mv = (x: number, z: number): [number, number] => [x + CX, z + CZ];
// front (east): north end (9.56, -0.52) to the street corner (8.56, 4.71); t 0 at the corner
const F_A = mv(9.56, -0.52), F_C = mv(8.56, 4.71);
// the south wall: the 1.52 m piece by the corner (8.54, 4.81)-(7.05, 4.52), 0.21 m proud of the rest, then (6.89, 4.72) to the
// garden end of the one-storey back wing (-8.37, 1.91); on these frames t 0 is the garden (west) end
const SA_A = mv(8.54, 4.81), SA_B = mv(7.05, 4.52), SB_A = mv(6.89, 4.72), SB_B = mv(-8.37, 1.91);
// the canal-facing back wall above the wing, (-2.66, -2.77)-(-3.77, 2.76), 4-13.3 m
const R_A = mv(-2.66, -2.77), R_B = mv(-3.77, 2.76);
/** Whitewash and plinth stand 4.5 cm proud of the brick (closer same-facing faces read as z-fighting in the audit). */
const GROUND_TOP = 3.4, PLINTH = 0.45, PAINT = 0.045;

function buildCorner(b: BuildingTools) {
  const lowWing = (s: Surface) => s.rings[0].every(p => p[1] < 4.2 + CY);
  const cheek = (s: Surface) => s.rings[0].every(p => p[1] > 13.5 + CY);
  addShell(b, moved as never, {wall: 'brick', roof: 'slate', wallFor: s => (cheek(s) ? 'slate' : lowWing(s) ? 'stone' : 'brick'), roofFor: s => (lowWing(s) ? 'greyBrick' : 'slate')});
  const front = segFrame(F_A, F_C, unitN(F_A, F_C, [1, 0]));
  const south: [number, number] = [0, 1];
  const sa = segFrame(SA_A, SA_B, unitN(SA_A, SA_B, south)), sb = segFrame(SB_A, SB_B, unitN(SB_A, SB_B, south));
  const rear = segFrame(R_A, R_B, unitN(R_A, R_B, [-1, 0]));
  const sink0 = getSink();
  setSink(0);
  cornerFront(b, front.f, front.len);
  // corner distance d on the south frames: sa from the street corner, sb continuing 1.52 m on
  const saT = (d: number) => sa.len - d, sbT = (d: number) => sb.len - (d - 1.52 - 0.16);
  cornerSouth(b, sa.f, sb.f, saT, sbT, sb.len);
  // the 0.2 m step between the proud corner piece and the rest of the south wall (it faces the street): whitewash, plinth, course
  const jog = segFrame(SA_B, SB_A, unitN(SA_B, SB_A, [1, 0]));
  slab(b, jog.f, jog.len / 2, PLINTH, jog.len, GROUND_TOP - PLINTH, PAINT, 'stone');
  slab(b, jog.f, jog.len / 2, 0, jog.len, PLINTH, PAINT, 'dark');
  slab(b, jog.f, jog.len / 2, GROUND_TOP, jog.len, 0.16, 0.06, 'greyBrick');
  bladeSign(b, sa.f, saT(0.72));
  weihenstephan(b, sa.f, saT(0.45), front.f);
  cornerRear(b, rear.f, rear.len);
  // the back wing's garden end (2022 panorama TMX7316010203-002619_pano_0032_000003: painted over like the south wall)
  const wingA = mv(-7.32, -3.63), wingB = mv(-8.37, 1.91), wing = segFrame(wingA, wingB, unitN(wingA, wingB, [-1, 0]));
  mosaicPanel(b, wing.f, wing.len / 2, 0.3, wing.len - 0.3, 2.9, ['red', 'gold', 'green', 'pink', 'sandstone', 'ochre', 'dark'], {ground: 'green', cell: 0.5, fill: 0.85, d: 0.04, out: 0.0, seed: 1884});
  setSink(sink0);
}

/** Painted wall over y0..y1 along [t0, t1] around rectangular openings {t, w, y, h} (gaps get piers, openings spandrels). */
function paintAround(b: BuildingTools, f: Frame, t0: number, t1: number, y0: number, y1: number, holes: {t: number; w: number; y: number; h: number}[], colour: string, d = PAINT) {
  const hs = [...holes].sort((p, q) => p.t - q.t);
  let at = t0;
  for (const o of hs) {
    const l = o.t - o.w / 2, r = o.t + o.w / 2;
    if (l > at + 0.005) slab(b, f, (at + l) / 2, y0, l - at, y1 - y0, d, colour as never);
    const top = Math.max(y0, o.y + o.h), bot = Math.min(y1, o.y);
    if (top < y1 - 0.005) slab(b, f, o.t, top, o.w, y1 - top, d, colour as never);
    if (bot > y0 + 0.005) slab(b, f, o.t, y0, o.w, bot - y0, d, colour as never);
    at = Math.max(at, r);
  }
  if (t1 > at + 0.005) slab(b, f, (at + t1) / 2, y0, t1 - at, y1 - y0, d, colour as never);
}

/** The dog-tooth course over the white storey: a dark band with projecting header teeth. */
function dogTooth(b: BuildingTools, f: Frame, t0: number, t1: number) {
  slab(b, f, (t0 + t1) / 2, GROUND_TOP, t1 - t0, 0.16, 0.06, 'greyBrick');
  for (let t = t0 + 0.12; t < t1 - 0.05; t += 0.24) slab(b, f, t, GROUND_TOP + 0.04, 0.1, 0.08, 0.05, 'greyBrick', 0.06);
}

/**
 * The front, from the corner (photo 2 with the 2025 panorama for spacing): corner pier with the Budels box sign on its
 * bracket at 2.9-3.5 m; the dark brown door t 0.55-1.35 (to 2.2 m) with a small four-pane light, and the round porthole over
 * it (centre 2.75 m, r 0.22); the wide pair of white windows t 1.75-3.85 (0.55-2.9 m, a top row of three small panes over
 * one curtained pane each); the narrow black door with its round fanlight t 4.2-4.82; whitewashed brick on a black plinth,
 * tags and stickers on the pier between door and windows. Upper storeys: three white sash windows a storey under brick
 * arches, iron anchors, the cornice and dormer of the row.
 */
function cornerFront(b: BuildingTools, f: Frame, len: number) {
  const door = {t: 0.95, w: 0.8, y: 0, h: 2.2};
  const pair = [{t: 2.27, w: 1.0, y: 0.55, h: 2.35}, {t: 3.33, w: 1.0, y: 0.55, h: 2.35}];
  const back = {t: 4.51, w: 0.62, y: 0, h: 2.06};
  const holes = [door, ...pair, back];
  // from 0.12 m past the corner: the 3DBAG ring has a 10 cm return there that showed as a brick sliver
  paintAround(b, f, -0.12, len, PLINTH, GROUND_TOP, holes, 'stone');
  paintAround(b, f, -0.12, len, 0, PLINTH, [door, back], 'dark');
  // brown door: white surround, leaf, raised panels, a four-pane light
  frameRing(b, f, door.t, 0.0, door.w - 0.12, 2.14, 0.06, 0.07, 'frame');
  slab(b, f, door.t, 0, door.w - 0.12, 2.14, 0.04, 'copper');
  for (const [y, h] of [[0.2, 0.55], [0.9, 0.45]] as const) slab(b, f, door.t, y, 0.48, h, 0.05, 'copper', 0.04);
  slab(b, f, door.t, 1.5, 0.48, 0.5, 0.05, 'dark', 0.04);
  slab(b, f, door.t, 1.73, 0.48, 0.04, 0.03, 'frame', 0.09);
  slab(b, f, door.t, 1.5, 0.04, 0.5, 0.03, 'frame', 0.09);
  // porthole over the door: a white ring round a dark round light
  disc(b, f, door.t, 2.75, 0.2, 0.05, 'dark', PAINT);
  ringSlab(b, f, door.t, 2.75, 0.19, 0.27, 0.08, 'frame', PAINT);
  // the window pair: top row of three small panes over a curtained pane
  for (const w of pair) {
    timberWindow(b, f, w.t, w.y, w.w, w.h, {cols: 1, rows: 2, rowWeights: [1.75, 0.45], frame: 'frame', sill: 'dark', fw: 0.08});
    const topH = (w.h - 0.16) * 0.45 / 2.2;
    for (const dx of [-0.14, 0.14]) slab(b, f, w.t + dx, w.y + w.h - 0.08 - topH, 0.04, topH, 0.04, 'frame', 0.08);
  }
  // the narrow black door with its round fanlight
  frameRing(b, f, back.t, 0.0, 0.5, 2.0, 0.06, 0.07, 'frame');
  slab(b, f, back.t, 0, 0.5, 2.0, 0.04, 'dark');
  slab(b, f, back.t, 2.0, 0.62, 0.06, 0.07, 'frame');
  archSlab(b, f, back.t, 2.06, 0.5, 0.25, 0.04, 'dark', PAINT);
  archBand(b, f, back.t, 2.06, 0.62, 0.31, 0.06, 0.08, 'frame', PAINT);
  // tags and stickers on the pier between door and windows, and under the Budels sign
  mosaicPanel(b, f, 1.55, 0.6, 0.32, 1.6, ['dark', 'red', 'sandstone', 'pink', 'dark'], {ground: 'stone', cell: 0.1, fill: 0.45, d: 0.04, out: PAINT, seed: 166});
  mosaicPanel(b, f, 0.27, 0.6, 0.4, 1.8, ['dark', 'sandstone', 'red', 'gold'], {ground: 'stone', cell: 0.1, fill: 0.35, d: 0.04, out: PAINT, seed: 167});
  dogTooth(b, f, 0, len);
  budels(b, f, 0.28);
  // upper storeys, cornice and dormer, as the row (2025 panorama: axes 1.18 / 2.69 / 4.14 m from the corner)
  upper(b, f, [1.18, 2.69, 4.14], [0.42, 1.93, 3.42, 4.9], false);
  cornice(b, f, len, 2.69, [0.3, 1.18, 1.93, 2.69, 3.42, 4.14, 5.05]);
}

/** A frame turned square to `f` through its point t: n along f's tangent (+1) or against it (-1). */
function across(f: Frame, t: number, sign: 1 | -1): Frame {
  const o: [number, number] = [f.origin[0] + f.tangent[0] * t, f.origin[1] + f.tangent[1] * t];
  const n: [number, number] = [f.tangent[0] * sign, f.tangent[1] * sign];
  return {origin: o, tangent: [n[1], -n[0]], n};
}

/** Budels box sign hung square off the front at t (2.9-3.5 m): white box, green foot band, plain red lettering each face. */
function budels(b: BuildingTools, f: Frame, t: number) {
  const L = across(f, t, -1);
  // in L (n toward the corner side), t runs off the wall: positive is out in front of the wall
  slab(b, L, 0.42, 2.9, 0.5, 0.6, 0.12, 'stone', -0.06);
  slab(b, L, 0.42, 2.9, 0.52, 0.14, 0.2, 'green', -0.1);
  slab(b, L, 0.4, 3.52, 0.62, 0.04, 0.04, 'bronze', -0.02);
  for (const side of [1, -1] as const) {
    const S = across(f, t, side);
    signText(b, S, 'Budels', 0.42 * -side, 3.18, 0.06, {width: 0.38, height: 0.16, d: 0.02, colour: 'red'});
  }
}

/** The Weihenstephan sign: a square blue-bordered panel on a bracket, square off the south wall at t (2.1-2.95 m); no logo. */
function weihenstephan(b: BuildingTools, f: Frame, t: number, _front: Frame) {
  const E = across(f, t, -1);
  slab(b, E, 0.62, 2.1, 0.85, 0.85, 0.06, 'sandstone', -0.03);
  slab(b, E, 0.5, 2.98, 0.95, 0.04, 0.04, 'bronze', -0.02);
  for (const side of [1, -1] as const) {
    const S = across(f, t, side);
    const c = -0.62 * side;
    slab(b, S, c, 2.18, 0.69, 0.69, 0.04, 'stone', 0.03);
    disc(b, S, c, 2.62, 0.14, 0.04, 'sandstone', 0.07);
    slab(b, S, c, 2.28, 0.5, 0.08, 0.04, 'sandstone', 0.07);
    slab(b, S, c, 2.42, 0.4, 0.04, 0.04, 'gold', 0.07);
  }
}

/** Text drawn left to right, then turned a quarter left about the wall normal through its centre: it reads bottom to top. */
function upText(b: BuildingTools, f: Frame, text: string, t: number, yc: number, out: number, len: number, ht: number, d: number, colour: string) {
  const probe = {add: () => {}} as unknown as BuildingTools;
  const [, h] = signText(probe, f, text, 0, 0, 0, {width: len, height: ht, d, colour});
  const pivot = new T.Vector3(f.origin[0] + f.tangent[0] * t + f.n[0] * out, yc, f.origin[1] + f.tangent[1] * t + f.n[1] * out);
  const M = new T.Matrix4().makeTranslation(pivot.x, pivot.y, pivot.z)
    .multiply(new T.Matrix4().makeRotationAxis(new T.Vector3(f.n[0], 0, f.n[1]), Math.PI / 2))
    .multiply(new T.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z));
  const rb = {...b, add: (g: T.BufferGeometry, c: never, ...r: never[]) => { g.applyMatrix4(M); b.add(g, c, ...r); }} as BuildingTools;
  signText(rb, f, text, t, yc - h / 2, out, {width: len, height: ht, d, colour});
}

/**
 * The SOUND GARDEN blade sign on the proud corner piece of the south wall (photo 1; still there in the 2025 panorama
 * recording_2025-07-03_08-35-58_00362): a dark green board 0.8 x 7 m (4.2-11.2 m) held 0.25 m off the brick, a white edge,
 * SOUND, a small Café and GARDEN in white capitals reading upwards, small Budels panels at foot and head. Archivo Black
 * stands in for the condensed serif of the photo.
 */
function bladeSign(b: BuildingTools, f: Frame, t: number) {
  const y0 = 4.2, H = 7.0, W = 0.8, out = 0.25;
  for (const y of [y0 + 0.6, y0 + H - 0.8]) slab(b, f, t, y, 0.06, 0.12, out, 'bronze');
  slab(b, f, t, y0, W, H, 0.1, 'green', out);
  frameRing(b, f, t, y0 + 0.05, W - 0.1, H - 0.1, 0.04, 0.04, 'stone', out + 0.1);
  for (const yb of [y0 + 0.12, y0 + H - 0.72]) {
    slab(b, f, t, yb, W - 0.2, 0.6, 0.04, 'stone', out + 0.1);
    upText(b, f, 'Budels', t, yb + 0.3, out + 0.14, 0.5, 0.26, 0.02, 'red');
  }
  upText(b, f, 'SOUND', t, y0 + 2.15, out + 0.1, 2.2, 0.52, 0.045, 'frame');
  upText(b, f, 'Café', t, y0 + 3.6, out + 0.1, 0.55, 0.3, 0.045, 'frame');
  upText(b, f, 'GARDEN', t, y0 + 5.15, out + 0.1, 2.4, 0.52, 0.045, 'frame');
}

/**
 * The south wall over the garden (photo 1, 2025 panorama 00362): whitewashed ground storey on the black plinth with the
 * gridded pair (1.85-3.75 m from the corner), two round-headed windows (centres 5.75 and 7.35 m) and murals over the rest,
 * running on along the back wing to its end (17.2 m); the dog-tooth course; above it the tall blank brick wall to 13.3 m
 * with three rows of iron anchors, two small windows (5.6 m from the corner) and the downpipe at the back corner.
 */
function cornerSouth(b: BuildingTools, fa: Frame, fb: Frame, saT: (d: number) => number, sbT: (d: number) => number, sbLen: number) {
  // the proud corner piece: white on the plinth, the dog-tooth course
  slab(b, fa, saT(0.76), PLINTH, 1.52, GROUND_TOP - PLINTH, PAINT, 'stone');
  slab(b, fa, saT(0.76), 0, 1.52, PLINTH, PAINT, 'dark');
  dogTooth(b, fa, 0, 1.52);
  const pair = [{t: sbT(2.3), w: 0.9, y: 0.6, h: 2.35}, {t: sbT(3.3), w: 0.9, y: 0.6, h: 2.35}];
  const arched = [{t: sbT(5.75), w: 0.8, y: 0.75, h: 2.2}, {t: sbT(7.35), w: 0.8, y: 0.75, h: 2.2}];
  paintAround(b, fb, 0, sbLen, PLINTH, GROUND_TOP, [...pair, ...arched], 'stone');
  slab(b, fb, sbLen / 2, 0, sbLen, PLINTH, PAINT, 'dark');
  for (const w of pair) timberWindow(b, fb, w.t, w.y, w.w, w.h, {cols: 3, rows: 5, frame: 'frame', sill: 'stone', fw: 0.07, bar: 0.04});
  for (const w of arched) {
    timberWindow(b, fb, w.t, w.y, w.w, w.h, {cols: 3, rows: 4, frame: 'frame', sill: 'stone', fw: 0.07, bar: 0.04, arch: true});
  }
  // murals: the long run behind the arched windows and along the wing, a patch between pair and arches
  const inks = ['red', 'gold', 'green', 'pink', 'sandstone', 'ochre', 'dark'];
  const m0 = sbT(17.2), m1 = sbT(7.9);
  mosaicPanel(b, fb, (m0 + m1) / 2, PLINTH + 0.05, m1 - m0, GROUND_TOP - PLINTH - 0.12, inks, {ground: 'sandstone', cell: 0.42, fill: 0.85, d: 0.04, out: PAINT, seed: 1881});
  mosaicPanel(b, fb, sbT(4.55), PLINTH + 0.3, 1.2, 2.3, inks, {ground: 'stone', cell: 0.2, fill: 0.6, d: 0.04, out: PAINT, seed: 1882});
  mosaicPanel(b, fb, sbT(6.55), PLINTH + 0.4, 0.6, 2.2, ['dark', 'green', 'gold', 'sandstone'], {ground: 'stone', cell: 0.2, fill: 0.5, d: 0.04, out: PAINT, seed: 1883});
  // the big dark mask of photo 1 (a black head with blue goggles), over the mural ground
  const mt = sbT(10.0);
  poly(b, fb, mt, PLINTH + 0.3, [[-0.9, 0], [0.9, 0], [0.75, 1.6], [0.35, 2.55], [-0.35, 2.55], [-0.75, 1.6]], 0.05, 'dark', 0.125);
  for (const dx of [-0.38, 0.38]) disc(b, fb, mt + dx, PLINTH + 1.9, 0.27, 0.04, 'sandstone', 0.175);
  slab(b, fb, mt, PLINTH + 1.05, 1.1, 0.22, 0.04, 'sandstone', 0.175);
  dogTooth(b, fb, sbT(12.6), sbLen);
  // blank brick above: anchors, two small windows, the downpipe at the back corner
  for (const y of [6.3, 9.2, 12.1]) for (let d = 2.0; d < 12.4; d += 1.15) anchor(b, fb, sbT(d), y);
  for (const y of [5.3, 8.2]) timberWindow(b, fb, sbT(5.6), y, 0.5, 0.65, {cols: 1, rows: 1, frame: 'frame', sill: 'stone', fw: 0.06});
  const pt = sbT(12.45);
  slab(b, fb, pt, 3.6, 0.1, 9.7, 0.1, 'blue', 0.06);
}

/** The canal-facing back wall above the back wing (2022 panorama TMX7316010203-002619_pano_0032_000003, simplified): two white windows a storey. */
function cornerRear(b: BuildingTools, f: Frame, len: number) {
  for (const [y, h] of STOREYS) for (const t of [len * 0.3, len * 0.7]) timberWindow(b, f, t, y, 1.0, h, {cols: 1, rows: 2, rowWeights: [h - 0.6, 0.6], frame: 'frame', sill: 'stone', fw: 0.08});
}
