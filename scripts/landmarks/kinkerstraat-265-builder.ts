import type {BuildingTools} from './cultural-builders';
import {balcony, band, flushFaces, ledgeStrip, opening, slab, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, faceRetailBay, grid, ribbon, retailBay, type Front, type P2, type RetailBayOpts, type Src, type Win, type Zone} from './hand-block-kit';
import {ARCADE_Y, arcadeMouth, beamLetters, curvedBeam, drawArcade} from './arcade-kit';
import source from './kinkerstraat-265-footprints.json';

/**
 * Kinkerstraat 265-313 / Jan Pieter Heijestraat / Borgerstraat: 1992 grey-brown brick housing-over-shops block (BAG panden
 * 0363100012215185, 0363100012126730, 0363100012093995; includes HEMA 313).
 *
 * Measured on rectified Gemeente Amsterdam panoramas (CC BY 4.0, scripts/landmarks/kinkerstraat-265-brief.md):
 *  - w01-339 (Kinkerstraat, 98.32 m, 2025-10-01): six 16.4 m bay units over an open shop arcade 3.5 m deep and a light concrete beam.
 *  - w02-249 (Jan Pieter Heijestraat, 41.21 m, 2025-06-30): two bay units flanked by punched white-framed window columns over the
 *    HEMA shopfront.
 *  - w03-159 (Borgerstraat, 40.76 m, 2025-07-31): two bay units + left punched column over a closed brick ground floor with
 *    service bays.
 *  - Rear / courtyard wings (w04-159, w06-159, w08-69, w09-159): pale cream-grey brick with white-framed ribbon windows.
 *
 * Each 16.4 m bay unit has:
 *  - flanking 3-storey white-framed glazed curtain-wall bays (y 4.6-12.6 m, 3 cols, alternating glass & blue-grey spandrels),
 *  - a deep central loggia (5.2 m wide, 1.5 m deep) with a curved grey-brick first-floor balustrade (y 3.9-4.8 m) and two curved
 *    cantilevered concrete balconies (y 7.45, 10.25 m) with dark vertical bar railings,
 *  - a wide white-framed top-storey ribbon window (y 13.2-14.7 m).
 */
const src = source as unknown as Src;
const C = {
  brick: 'greyBrick', rear: 'stone', conc: 'concrete', frame: 'frame', spandrel: 'blue', dark: 'dark', roof: 'slate',
  // palette names only (spec materialOverrides): the arcade's round columns and the pavement running in under the block
  column: 'copper', paving: 'ochre',
} as const satisfies Record<string, Col>;

const PUNCH: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2};
const RIBBON: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame};
const CURTAIN: OpenOpts = {depth: 0.16, edge: 0.07, bar: 0.06, frame: C.frame, cols: 3};
const LOGGIA_GLASS: OpenOpts = {depth: 1.5, edge: 0.08, bar: 0.06, frame: C.frame, cols: 3, rows: 3, reveal: C.conc};

const UPPER_YS: [number, number][] = [[4.7, 6.2], [7.5, 9.0], [10.3, 11.8], [13.2, 14.7]];
const CURTAIN_GLASS: [number, number][] = [[4.65, 6.25], [7.45, 9.05], [10.25, 12.55]];
const CURTAIN_SPANDREL: [number, number][] = [[6.3, 7.4], [9.1, 10.2]];

/** Openings for one 16.4 m bay unit centred at `c` (viewer's left-to-right s). */
function bayUnitWins(c: number): Win[] {
  const wins: Win[] = [];
  // Left & right 3-storey curtain-wall bays (each 3.9 m wide, centred at c +/- 4.55)
  for (const side of [-1, 1]) {
    const cx = c + side * 4.55;
    for (const y of CURTAIN_GLASS) wins.push({s: cx, w: 3.85, y, o: CURTAIN, across: true});
    for (const y of CURTAIN_SPANDREL) wins.push({s: cx, w: 3.85, y, o: {...CURTAIN, back: C.spandrel}, across: true});
  }
  // Deep central loggia opening (5.0 m wide, y 4.65..12.55)
  wins.push({s: c, w: 5.0, y: [4.65, 12.55], o: LOGGIA_GLASS, across: true});
  // Wide 4th-floor ribbon window (11.2 m wide)
  wins.push(...ribbon(c - 5.6, c + 5.6, [13.2, 14.7], 1.15, RIBBON).map(w => ({...w, across: true})));
  return wins;
}

/** Protruding geometry for one bay unit: curved brick parapet at floor 1, two curved cantilevered balconies at floors 2 & 3. */
function bayUnitExtra(b: BuildingTools, F: FR, c: number, firstSlabT = 0.22) {
  const w = 5.1, t0 = c - w / 2, slotD = 1.45, proj = 0.85;
  // Curved grey-brick first-floor balustrade projecting over the canopy
  balcony(b, F, t0, w, slotD + proj, 4.05, {o0: -slotD, rLeft: 1.5, rRight: 1.5, slabT: firstSlabT, railH: 0.9, slab: C.conc, parapet: C.brick});
  // Two curved cantilevered concrete balconies with dark bar railings
  for (const y of [7.35, 10.15]) {
    balcony(b, F, t0, w, slotD + proj, y, {o0: -slotD, rLeft: 1.5, rRight: 1.5, slabT: 0.22, railH: 0.98, slab: C.conc, rail: C.dark});
  }
  // White horizontal frame rails separating curtain-wall spandrel/glass bands slightly proud of reveal
  for (const side of [-1, 1]) {
    const cx = c + side * 4.55;
    for (const y of [4.62, 6.26, 7.42, 9.06, 10.22, 12.56]) ledgeStrip(b, F.f, cx, y, 3.9, 0.08, 0.08, C.frame, 0);
  }
}

/**
 * Ground storey of the two shop fronts, read off the 2025 panoramas and the BAG footprint (lane sign-bays-20261221):
 *  - Kinkerstraat is an open arcade: the BAG outline steps back 3.5 m at both ends and at each party wall, and in the photos
 *    the shopfronts stand that far behind brick piers and round blue-grey columns, the pavement running in under the block.
 *  - A concrete beam runs over it, bellying out under each curved first-floor balustrade; HEMA's red letters stand on that
 *    belly's concrete face at the corner unit. On the Jan Pieter Heijestraat the windows are flush with the wall, the belly is
 *    a thin slab at the beam's top, and the letters stand on the flat beam under it (panorama 30 June 2025).
 */
const SETBACK = 3.5, BEAM: [number, number] = [3.5, 4.06], KINKER_BEAM_TOP = 4.36, BELLY = {w: 5.5, out: 0.95}, THIN_BELLY_Y0 = 3.98;
/** Measured against the columns' height on the panorama of 30 June 2025: on the Kinkerstraat the beam is 0.86 m high and HEMA's
 *  capitals 0.4 m, low on it (the slot's height is the lettering's line, its capitals are 0.72 of that). */
const KINKER_LETTERS: [number, number] = [3.55, 4.11];
/** HEMA's letters, on the concrete `outM` off the wall: never on the brick over it (David 2026-12-22, "wrong place"). */
const hemaLetters = ([y0, y1]: [number, number], outM: number, setbackM = 0): RetailBayOpts['signs'] => ({main: {...beamLetters(y0, y1, outM, setbackM, '#a1a09f').main!, each: true}});
/** The concrete beam from s0 to s1 with a belly under each balustrade. */
function shopBeam(b: BuildingTools, F: FR, s0: number, s1: number, centres: number[], bellyY0 = BEAM[0] - 0.01, top = BEAM[1]) {
  band(b, F, s0, s1, BEAM[0], top, 0.12, C.conc);
  for (const c of centres) curvedBeam(b, F, c - BELLY.w / 2, BELLY.w, BELLY.out, bellyY0, top + 0.01, C.conc, {rLeft: 1.6, rRight: 1.6});
}

// ---- w01-339: Kinkerstraat front (98.32 m, 6 bay units) ------------------------------------------------------------
const W01_CENTRES = [8.2, 24.6, 41.0, 57.4, 73.8, 90.2];
const PIER_HALF = 0.7;
/** The mouths between the piers, one per unit. */
const W01_MOUTHS = W01_CENTRES.map((c): P2 => [c - 8.2 + PIER_HALF, c + 8.2 - PIER_HALF]);
const W01: Front = {
  tag: 'w01-339', a: [42.07, -33.95], b: [-49.66, 1.44], n: [-0.3599, -0.933],
  segs: [{s: [0, 98.32], bands: [[99, C.brick]], wins: [...W01_CENTRES.flatMap(bayUnitWins), ...W01_MOUTHS.map(([p, q]) => arcadeMouth(p, q))]}],
  extra: (b, F) => {
    shopBeam(b, F, 0.2, 98.3, W01_CENTRES, undefined, KINKER_BEAM_TOP);
    for (const c of W01_CENTRES) bayUnitExtra(b, F, c);
    const front = drawArcade(b, F, {
      s: [0.25, 98.3], setbackM: SETBACK, pierDepthM: 0.9,
      piers: [[0.25, W01_MOUTHS[0][0]], ...W01_MOUTHS.slice(1).map(([p], k): P2 => [W01_MOUTHS[k][1], p]), [W01_MOUTHS[5][1], 98.3]],
      columns: W01_CENTRES.flatMap(c => [c - 2.85, c + 2.85]), columnR: 0.21, columnInM: 0.35, lampEveryM: 2.75,
      colours: {back: C.brick, pier: C.brick, soffit: C.conc, floor: C.paving, column: C.column, lamp: C.frame},
    });
    // Live shops behind the arcade, one bay per pand and business: Hans Anders and its neighbours (0363100012215185) to the party
    // wall at 57.3 m; 285-291 (0363100012126730) is no shop (BAG woonfunctie): closed dark-barred panes; HEMA (0363100012093995)
    // from 65.8 m on, its letters on the corner unit's beam (`signs: {}`: this bay has no sign of its own, and no fascia).
    const t = (s: number) => s - 0.25, y: P2 = [ARCADE_Y[0] + 0.05, 3.3];
    faceRetailBay(b, front, t(0.6), t(57.0), y, {front: 'w01-339', setbackM: SETBACK});
    for (const s of [58.75, 61.55, 64.35]) opening(b, front, t(s), 0.7, 2.5, 2.6, {depth: 0.15, cols: 2, rows: 4, frame: C.dark, edge: 0.08});
    faceRetailBay(b, front, t(66.2), t(81.6), y, {front: 'w01-339', setbackM: SETBACK, signs: {}});
    faceRetailBay(b, front, t(82.3), t(97.9), y, {front: 'w01-339', setbackM: SETBACK, signs: hemaLetters(KINKER_LETTERS, BELLY.out + 0.02, SETBACK)});
    flushFaces(b);
  },
};
/** The arcade's two open ends: the 3.5 m walls between the front and the set-back line, facing along the street. */
function arcadeEnd(g: {n: P2; cx: number; cz: number; len: number; yb: number}): Win | null {
  const u: P2 = [(W01.b[0] - W01.a[0]) / 98.32, (W01.b[1] - W01.a[1]) / 98.32], along = g.n[0] * u[0] + g.n[1] * u[1];
  const o = (g.cx - W01.a[0]) * W01.n[0] + (g.cz - W01.a[1]) * W01.n[1];
  if (Math.abs(along) < 0.97 || g.len > 4 || g.len < 3 || g.yb > 1 || o > 0.3 || o < -SETBACK) return null;
  // a wall's t runs to the viewer's right: into the block at the Heijestraat end, out to the street at the other; the corner
  // pier (0.9 m) stands at the street side of both
  return along > 0 ? arcadeMouth(0.9, g.len - 0.12) : arcadeMouth(0.12, g.len - 0.9);
}

// ---- w02-249: Jan Pieter Heijestraat side (41.21 m, 2 bay units + end punched columns) -----------------------------
// HEMA's windows here are flush with the wall, 5 m wide between dark piers, and stop before the punched brick end.
const W02_CENTRES = [10.3, 27.2];
const W02_BAYS = [4.75, 10.3, 15.9, 21.55, 27.2, 32.85];
const W02_WINS: Win[] = [
  ...grid([1.4, 36.8, 39.6], 1.55, UPPER_YS, PUNCH),
  ...W02_CENTRES.flatMap(bayUnitWins),
  ...W02_BAYS.map(s => retailBay(s, 5.0, [0.1, 3.45], W02_CENTRES.includes(s) ? {signs: hemaLetters([BEAM[0], THIN_BELLY_Y0 - 0.02], 0.14)} : {signs: {}})),
];
const W02: Front = {
  tag: 'w02-249', a: [-51.67, 5.88], b: [-36.96, 44.37], n: [-0.9341, 0.357],
  segs: [{s: [0, 41.21], bands: [[99, C.brick]], wins: W02_WINS}],
  extra: (b, F) => {
    shopBeam(b, F, 2.2, 35.5, W02_CENTRES, THIN_BELLY_Y0);
    // the balustrade's own slab stays inside the thin belly, clear of the letters under it
    for (const c of W02_CENTRES) bayUnitExtra(b, F, c, 0.06);
  },
};

// ---- w03-159: Borgerstraat south front (40.76 m, 2 bay units + left punched column, closed service ground) ---------
const W03_CENTRES = [11.6, 28.0];
const W03_WINS: Win[] = [
  ...grid([1.6], 1.55, UPPER_YS, PUNCH),
  ...W03_CENTRES.flatMap(bayUnitWins),
  // Service/garage bays under the curved balconies
  {s: 11.6, w: 4.4, y: [0.1, 3.3], o: {depth: 0.25, edge: 0.08, frame: C.dark, back: C.conc}, across: true},
  {s: 28.0, w: 4.4, y: [0.1, 3.3], o: {depth: 0.25, edge: 0.08, frame: C.dark, back: C.dark}, across: true},
];
const W03: Front = {
  tag: 'w03-159', a: [-36.96, 44.37], b: [1.08, 29.74], n: [0.359, 0.9334],
  segs: [{s: [0, 40.76], bands: [[99, C.brick]], wins: W03_WINS}],
  extra: (b, F) => {
    for (const c of W03_CENTRES) bayUnitExtra(b, F, c);
  },
};

// ---- rear / courtyard pale-brick walls (w04-159, w06-159, w08-69, w09-159) -----------------------------------------
const isMainStreet = (g: {n: P2; cx: number; cz: number}) => {
  // w01-339 (Kinkerstraat), w02-249 (JP Heijestraat), w03-159 (Borgerstraat south of z 28)
  const dN = g.n[0] * -0.36 + g.n[1] * -0.933;
  const dW = g.n[0] * -0.934 + g.n[1] * 0.357;
  const dS = g.n[0] * 0.359 + g.n[1] * 0.933;
  return dN > 0.95 || dW > 0.95 || (dS > 0.95 && g.cz > 26);
};

function zone(g: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null {
  if (g.yb > 13.5) return {bands: [[99, C.conc]], rows: []};
  const col: Col = isMainStreet(g) ? C.brick : C.rear;
  const ys: [number, number][] = [[1.1, 2.5], ...UPPER_YS].filter(y => y[1] < g.yt - 0.35);
  // the corner stair tower: the two sides of the notch are one dark-barred glass wall over the arcade (2025 panoramas)
  const end = arcadeEnd(g), sees = (m: P2) => g.n[0] * m[0] + g.n[1] * m[1];
  const inNotch = g.yb < 1 && g.yt > 12 && g.len > 3 && g.len < 4 && Math.hypot(g.cx + 50, g.cz - 3) < 5;
  if (inNotch) return {bands: [[99, col]], rows: [], wins: [
    ...(sees(W01.n) > 0.95 ? [{s: g.len / 2, w: g.len - 0.7, y: [0.12, 3.3], o: {...RIBBON, frame: C.dark, cols: 2, rows: 2}} satisfies Win] : end ? [end] : []),
    {s: g.len / 2, w: g.len - 0.5, y: [4.1, 13.4], o: {depth: 0.12, edge: 0.09, bar: 0.07, frame: C.dark, cols: 3, rows: 8}}]};
  const wins: Win[] = end ? [end] : [];
  if (g.len >= 3.2) {
    const n = Math.max(1, Math.floor((g.len - 1.0) / 3.8));
    const p = (g.len - 1.0) / n;
    for (let k = 0; k < n; k++) {
      const s = 0.5 + (k + 0.5) * p;
      const w = Math.min(2.6, p - 0.8);
      for (const y of ys) wins.push({s, w, y, o: {...RIBBON, cols: w > 1.8 ? 3 : 2}});
    }
  }
  return {bands: [[99, col]], rows: [], wins};
}

export function buildKinkerstraat265(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [W01, W02, W03], wall: C.brick, roof: C.roof, ledge: C.conc, setbackAbove: 15.8,
    defaults: {edge: 0.07}, gridDefaults: {edge: 0.06},
    wallFor: g => (isMainStreet(g) ? C.brick : C.rear),
    zoned: g => zone(g),
  });
  // Slight coping cap along the main roof edges is handled by buildHandBlock's ledge
  void slab;
}
