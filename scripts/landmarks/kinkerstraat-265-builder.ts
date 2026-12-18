import type {BuildingTools} from './cultural-builders';
import {balcony, band, ledgeStrip, slab, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, grid, ribbon, retailBay, shop, type Front, type P2, type Src, type Win, type Zone} from './hand-block-kit';
import source from './kinkerstraat-265-footprints.json';

/**
 * Kinkerstraat 265-313 / Jan Pieter Heijestraat / Borgerstraat: 1992 grey-brown brick housing-over-shops block (BAG panden
 * 0363100012215185, 0363100012126730, 0363100012093995; includes HEMA 313).
 *
 * Measured on rectified Gemeente Amsterdam panoramas (CC BY 4.0, scripts/landmarks/kinkerstraat-265-brief.md):
 *  - w01-339 (Kinkerstraat, 98.32 m, 2025-10-01): six 16.4 m bay units over a glazed shop arcade and light concrete lintel beam.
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
function bayUnitExtra(b: BuildingTools, F: FR, c: number) {
  const w = 5.1, t0 = c - w / 2, slotD = 1.45, proj = 0.85;
  // Curved grey-brick first-floor balustrade projecting over the canopy
  balcony(b, F, t0, w, slotD + proj, 4.05, {o0: -slotD, rLeft: 1.5, rRight: 1.5, slabT: 0.22, railH: 0.85, slab: C.conc, parapet: C.brick});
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

// ---- w01-339: Kinkerstraat front (98.32 m, 6 bay units) ------------------------------------------------------------
const W01_CENTRES = [8.2, 24.6, 41.0, 57.4, 73.8, 90.2];
const W01_WINS: Win[] = [
  ...W01_CENTRES.flatMap(bayUnitWins),
  // Ground-floor shopfront arcade bays between dark piers: open retail bays the live shop layer fills (plan 2026-12-17)
  // bays 10-11 front Kinkerstraat 285-291 (0363100012126730), dwellings only (BAG woonfunctie, no live shop): their glazed panes
  // stay (bay 10 straddles the party wall about half and half)
  ...Array.from({length: 18}, (_, k) => k === 10 || k === 11 ? {...shop(2.7 + k * 5.45, 4.75, [0.1, 3.45], C.dark), across: true} : retailBay(2.7 + k * 5.45, 4.75, [0.1, 3.45])),
];
const W01: Front = {
  tag: 'w01-339', a: [42.07, -33.95], b: [-49.66, 1.44], n: [-0.3599, -0.933],
  segs: [{s: [0, 98.32], bands: [[99, C.brick]], wins: W01_WINS}],
  extra: (b, F) => {
    band(b, F, 0, 98.32, 3.55, 3.95, 0.22, C.conc);
    for (const c of W01_CENTRES) bayUnitExtra(b, F, c);
  },
};

// ---- w02-249: Jan Pieter Heijestraat side (41.21 m, 2 bay units + end punched columns) -----------------------------
const W02_CENTRES = [10.3, 27.2];
const W02_WINS: Win[] = [
  ...grid([1.4, 36.8, 39.6], 1.55, UPPER_YS, PUNCH),
  ...W02_CENTRES.flatMap(bayUnitWins),
  ...Array.from({length: 7}, (_, k) => retailBay(3.1 + k * 5.75, 5.1, [0.1, 3.45])),
];
const W02: Front = {
  tag: 'w02-249', a: [-51.67, 5.88], b: [-36.96, 44.37], n: [-0.9341, 0.357],
  segs: [{s: [0, 41.21], bands: [[99, C.brick]], wins: W02_WINS}],
  extra: (b, F) => {
    band(b, F, 0, 41.21, 3.55, 3.95, 0.22, C.conc);
    for (const c of W02_CENTRES) bayUnitExtra(b, F, c);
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
  const wins: Win[] = [];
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
