import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {getSink, poly, ringFrame, segBand, setSink, slab, type Frame} from './nearbar-kit';
import {frameRing, mosaicPanel, timberWindow} from './wallen-more-kit';
import source from './soundgarden-footprints.json';

/**
 * SOUNDGARDEN, Marnixstraat 164-H (BAG pand 0363100012168436, BAG 1885; feedback f3dabdd5 "soundgarden deserves some better
 * custom modeling"): the bar is the ground storey (verblijfsobject 0363200000198360, bijeenkomstfunctie, 144 m2) of a narrow
 * four-storey house of brown brick between the white-plastered corner house and Marnixstraat 166. The game drew a generic
 * glazed bar front with an invented gold SOUNDGARDEN fascia; the photographs show no sign on the street front at all: a black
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
  addShell(b, src as never, {wall: 'brick', roof: 'slate', wallFor: s => (roofCheek(s) ? 'slate' : onRear(s) ? 'greyBrick' : 'brick')});
  const sink0 = getSink();
  setSink(0);
  ground(b, front.f);
  upper(b, front.f);
  cornice(b, front.f, front.len);
  canalSide(b, rf, rear.len);
  setSink(sink0);
}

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
  mosaicPanel(b, f, 2.15, 0.82, 0.31, 0.8, ['red', 'gold', 'green', 'pink', 'stone', 'blue'], {ground: 'stone', cell: 0.06, fill: 0.85, d: 0.02, out: 0.06, seed: 164});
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
function upper(b: BuildingTools, f: Frame) {
  for (const [y, h] of STOREYS) {
    for (const t of AXES) {
      timberWindow(b, f, t, y, 1.12, h, {cols: 1, rows: 2, rowWeights: [h - 0.65, 0.65], frame: 'frame', sill: 'stone', fw: 0.08});
      // fall bars across the lower sash
      for (const dy of [0.3, 0.43]) slab(b, f, t, y + dy, 1.0, 0.03, 0.04, 'frame', 0.12);
      segBand(b, f, t, y + h + 0.3, 1.3, 0.1, 0.3, 0.06, 'brick');
    }
  }
  for (const y of [6.25, 9.4]) for (const t of ANCHORS) anchor(b, f, t, y);
}

/** A cross-shaped iron wall anchor: upright 0.36 m, cross bar 0.2 m, a small boss. */
function anchor(b: BuildingTools, f: Frame, t: number, y: number) {
  slab(b, f, t, y - 0.18, 0.05, 0.36, 0.06, 'bronze');
  slab(b, f, t, y + 0.02, 0.2, 0.05, 0.06, 'bronze');
  slab(b, f, t, y - 0.04, 0.09, 0.09, 0.05, 'bronze', 0.06);
}

/** The pale timber cornice 12.15-13.35 m (frieze board, body 0.35 m out, top moulding) and the pedimented dormer on the roof. */
function cornice(b: BuildingTools, f: Frame, len: number) {
  slab(b, f, len / 2, 12.15, len, 0.28, 0.08, 'stone');
  slab(b, f, len / 2, 12.43, len, 0.72, 0.3, 'concrete');
  slab(b, f, len / 2, 13.15, len + 0.06, 0.2, 0.42, 'concrete');
  for (const t of [0.35, 1.22, 2.01, 2.8, 3.59, 4.37, 5.29]) slab(b, f, t, 12.2, 0.12, 0.25, 0.26, 'concrete');
  // dormer: body 1.4 m wide set 0.5 m back, dark window, white pediment
  const t = 2.8, back = -0.5;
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
