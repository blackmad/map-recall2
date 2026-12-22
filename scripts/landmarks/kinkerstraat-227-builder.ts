import type {BuildingTools} from './cultural-builders';
import {band, flushFaces, ledgeStrip, opening, slab, sub, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, faceRetailBay, retailBay, type Front, type P2, type Src, type Win, type Zone} from './hand-block-kit';
import {ARCADE_Y, arcadeMouth, arcadeSlabs, drawArcade} from './arcade-kit';
import source from './kinkerstraat-227-footprints.json';

/**
 * Kinkerstraat 227-263 / Nicolaas Beetsstraat (BAG pand 0363100012078005, 1983): seven-bay sawtooth arcade block.
 *
 * Measured on rectified Gemeente Amsterdam panoramas (CC BY 4.0, scripts/landmarks/kinkerstraat-227-brief.md):
 *  - Kinkerstraat recessed bays (w10..w15, ~6.7 m wide, 2025-10-01): dark shopfront arcade behind a central concrete pier,
 *    3 storeys of warm red-brown brick framing wide pale mint-blue-framed ribbon windows (with cream lower spandrels on floor 1),
 *    projecting cream cornice slab at y 12.0 m, and a set-back pale mint-blue penthouse storey (y 12.4-14.8 m).
 *  - Kinkerstraat projecting prows (w20, w23..w28, ~4.35 m wide, 2025-10-01): central red-brown brick spine (0.85 m) flanked by
 *    pale mint-blue-framed corner window bays with cream lower spandrel panels and projecting cream floor ledges, standing over a
 *    central concrete arcade column.
 *  - Nicolaas Beetsstraat east wing (w02-69, 27.4 m, 2025-07-31): polychrome horizontal bands of ochre, pale cream, mauve-grey
 *    and brown brick, 5 bays of wide white-framed windows, large ground-floor daycare windows, and 5 projecting concrete roof beams.
 */
const rawSrc = source as unknown as Src;
/** A short wall between a prow and the recessed bay beside it, on the Kinkerstraat side (the prows' line runs from A to B). */
function isProwCheek(ring: number[][]): boolean {
  const A = [18.59, -25.2], B = [-46.1, -0.41], L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
  const so = ring.map(p => [(p[0] - A[0]) * u[0] + (p[2] - A[1]) * u[1], (p[2] - A[1]) * u[0] - (p[0] - A[0]) * u[1]]);
  const len = Math.max(...ring.map(p => Math.hypot(p[0] - ring[0][0], p[2] - ring[0][2])));
  return len < 0.95 && so.every(([s, o]) => s > 0.2 && s < 69.55 && Math.abs(o) < 1.35);
}
/** Level tiny (<0.25 m) 3DBAG top-edge tilts on 4-vertex vertical walls so buildHandBlock treats every prow as rectangular. */
const src: Src = {
  ...rawSrc,
  surfaces: rawSrc.surfaces.map(s => {
    if (s.type !== 'WallSurface' || s.rings.length !== 1) return s;
    const r = s.rings[0], ys = r.map(p => p[1]), yMin = Math.min(...ys), yMax = Math.max(...ys);
    // the prows' cheeks and jogs (under 1 m long) start over the open arcade, or each prow would stand on four thin walls
    if (isProwCheek(r) && yMin < 0.5 && yMax > 6) return {...s, rings: [r.map(p => (p[1] < 0.5 ? [p[0], 3.25, p[2]] : p))]};
    if (r.length !== 4) return s;
    const tops = ys.filter(y => y > yMin + 1);
    if (tops.length === 2 && Math.abs(tops[0] - tops[1]) > 1e-4 && Math.abs(tops[0] - tops[1]) < 0.25) {
      const yTop = Math.max(tops[0], tops[1]);
      return {...s, rings: [r.map(p => (p[1] > yMin + 1 ? [p[0], yTop, p[2]] : p))]};
    }
    return s;
  }),
};
const C = {
  brick: 'brick', mint: 'blue', cream: 'stone', conc: 'concrete', frame: 'frame',
  ochre: 'ochre', mauve: 'greyBrick', dark: 'dark', roof: 'slate',
  // palette name only (spec materialOverrides): the pavement running in under the block
  paving: 'copper',
} as const satisfies Record<string, Col>;

const MINT_WIN: OpenOpts = {depth: 0.16, edge: 0.08, bar: 0.06, frame: C.mint, cols: 3};
const MINT_PROW: OpenOpts = {depth: 0.16, edge: 0.07, bar: 0.05, frame: C.mint, cols: 2};
const MINT_PANEL: OpenOpts = {depth: 0.12, edge: 0.06, bar: 0.05, frame: C.mint, cols: 2, back: C.cream};
const WHITE_WIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2};

/** One ~6.7 m recessed Kinkerstraat bay (w10..w15). */
function recessedBayFront(tag: string, a: P2, b: P2, n: P2, len: number): Front {
  const half = len / 2, w = Math.min(2.75, half - 0.55);
  const wins: Win[] = [
    // Ground floor: two dark shopfront bays flanking the central concrete arcade pier
    retailBay(half / 2, half - 0.5, [0.1, 3.25]),
    retailBay(len - half / 2, half - 0.5, [0.1, 3.25]),
    // Floor 1: cream spandrel panel + mint-blue-framed glass above
    {s: half / 2, w, y: [3.85, 4.75], o: MINT_PANEL},
    {s: len - half / 2, w, y: [3.85, 4.75], o: MINT_PANEL},
    {s: half / 2, w, y: [4.8, 6.2], o: MINT_WIN},
    {s: len - half / 2, w, y: [4.8, 6.2], o: MINT_WIN},
    // Floor 2 & 3: continuous mint-blue-framed ribbon windows across the bay
    {s: half / 2, w, y: [7.25, 8.95], o: MINT_WIN},
    {s: len - half / 2, w, y: [7.25, 8.95], o: MINT_WIN},
    {s: half / 2, w, y: [10.15, 11.8], o: MINT_WIN},
    {s: len - half / 2, w, y: [10.15, 11.8], o: MINT_WIN},
  ];
  return {
    tag, a, b, n,
    segs: [{s: [0, len], bands: [[3.5, C.conc], [12.35, C.brick], [99, C.mint]], wins}],
    extra: (bt, F) => {
      // Projecting cream roof cornice ledge at y 11.85..12.3 m
      band(bt, F, 0, len, 11.85, 12.3, 0.25, C.cream);
      // Thin mint sill strip under floor 1
      ledgeStrip(bt, F.f, half, 3.6, len - 0.2, 0.2, 0.08, C.mint, 0);
    },
  };
}

/** One ~4.35 m projecting Kinkerstraat prow (w20, w23..w28). */
function prowFront(tag: string, a: P2, b: P2, n: P2, len: number): Front {
  const half = len / 2, spine = 0.85, sideW = 1.15;
  const sL = half - spine / 2 - sideW / 2 - 0.08, sR = half + spine / 2 + sideW / 2 + 0.08;
  const wins: Win[] = [
    // Ground floor: dark arcade opening flanking the central concrete column
    retailBay(len * 0.25, 1.45, [0.1, 3.25]),
    retailBay(len * 0.75, 1.45, [0.1, 3.25]),
  ];
  for (const [y0, yMid, y1] of [[3.85, 4.75, 6.2], [6.8, 7.7, 9.1], [9.7, 10.6, 12.0]] as [number, number, number][]) {
    for (const s of [sL, sR]) {
      wins.push({s, w: sideW, y: [y0, yMid], o: MINT_PANEL, across: true});
      wins.push({s, w: sideW, y: [yMid + 0.05, y1], o: MINT_PROW, across: true});
    }
  }
  return {
    tag, a, b, n,
    segs: [{s: [0, len], bands: [[3.5, C.conc], [12.35, C.brick], [99, C.mint]], wins}],
    extra: (bt, F) => {
      // Projecting cream floor ledges at each storey of the prow
      for (const y of [3.55, 6.45, 9.35, 12.05]) band(bt, F, 0, len, y, y + 0.28, 0.16, C.cream);
    },
  };
}

// ---- Nicolaas Beetsstraat polychrome banded east wing (w02-69, 27.4 m) ---------------------------------------------
const STRIPE_BANDS: [number, Col][] = [
  [0.9, C.mauve], [1.4, C.cream], [2.4, C.brick],
  [3.4, C.ochre], [4.0, C.cream], [4.9, C.mauve], [5.5, C.cream], [6.4, C.brick],
  [7.4, C.ochre], [8.0, C.cream], [8.9, C.mauve], [9.5, C.cream], [10.4, C.brick],
  [11.4, C.ochre], [12.0, C.cream], [12.9, C.mauve], [99, C.ochre],
];
const W02_BAYS = [3.1, 8.3, 13.7, 19.1, 24.3];
const W02_WINS: Win[] = [
  // Ground floor: large daycare windows (y 1.6..3.6) + low basement lights
  ...W02_BAYS.map(s => ({s, w: 3.4, y: [1.65, 3.65] as [number, number], o: {...WHITE_WIN, cols: 3}})),
  // Floor 1 & 3: wide 3-light white-framed windows
  ...W02_BAYS.map(s => ({s, w: 3.1, y: [5.1, 6.6] as [number, number], o: {...WHITE_WIN, cols: 3}})),
  ...W02_BAYS.map(s => ({s, w: 3.1, y: [10.9, 12.4] as [number, number], o: {...WHITE_WIN, cols: 3}})),
  // Floor 2: medium + small paired windows
  ...W02_BAYS.map(s => ({s: s - 0.55, w: 1.7, y: [8.0, 9.5] as [number, number], o: WHITE_WIN})),
  ...W02_BAYS.map(s => ({s: s + 1.1, w: 0.75, y: [8.4, 9.3] as [number, number], o: {...WHITE_WIN, cols: 1}})),
];
const W02: Front = {
  tag: 'w02-69', a: [40.19, 21.35], b: [30.29, -4.2], n: [0.9325, -0.3612],
  segs: [{s: [0, 27.4], bands: STRIPE_BANDS, wins: W02_WINS}],
  extra: (bt, F) => {
    // Five projecting concrete roof hoist beams
    for (const s of W02_BAYS) slab(bt, F.f, s, 13.0, 0.24, 0.32, 1.25, C.conc, 0);
  },
};

// ---- NE corner wing (w05-69, 12.9 m) -------------------------------------------------------------------------------
const W05_WINS: Win[] = [
  retailBay(6.45, 11.4, [0.15, 3.2]),
  ...[3.2, 6.45, 9.7].flatMap(s => [[4.6, 6.2], [7.5, 9.1], [10.4, 12.0]].map(y => ({s, w: 1.65, y: y as [number, number], o: WHITE_WIN}))),
];
const W05: Front = {
  tag: 'w05-69', a: [30.74, -10.1], b: [26.13, -22.15], n: [0.9339, -0.3575],
  segs: [{s: [0, 12.9], bands: [[3.5, C.conc], [12.4, C.brick], [99, C.mint]], wins: W05_WINS}],
};

// ---- The arcade under both (2025 panoramas; BAG outline steps back to 4.6 m at the block's ends) ----------------------
// The prows and the recessed bays stand on one brick or concrete pier each, over a walk with the shops on one line behind it.
const MOUTH_Y: P2 = [ARCADE_Y[0], 3.25];
/** The mouths run on past the measured spans to the walls' own ends (3DBAG's lie up to 30 cm further), or slivers stand as thin posts. */
const JOG = 0.4;
/** The shop line behind the recessed bays' plane, and that plane behind the prows'. */
const SETBACK = 3.4, PROW_OUT = 1.1;
/** Shops along the prows' line (their units' ends) and, between them, the closed portals to the homes upstairs. */
const SHOPS: P2[] = [[15.1, 21.8], [26, 32.7], [36.9, 43.5], [47.6, 54.2], [58.4, 65]];
const CLOSED: P2[] = [[4.3, 10.9]];
const PORTALS = [12.9, 24, 34.8, 45.6, 56.4, 66.8];
function arcade(b: BuildingTools, F: FR) {
  const c = {back: C.brick, pier: C.brick, soffit: C.conc, floor: C.paving, column: C.conc, lamp: C.frame};
  const walk = sub(F, 0, F.len, -PROW_OUT);
  const front = drawArcade(b, walk, {
    s: [0.3, 69.4], y: MOUTH_Y, setbackM: SETBACK, pierDepthM: 0.8, closed: [true, true], columns: [], columnR: 0, columnInM: 0, lampEveryM: 5.4,
    piers: REC_SPANS.map(([p, q]): P2 => { const m = (p + q) / 2 + REC_IN_PRW; return [m - 0.4, m + 0.4]; }), colours: c,
  });
  for (const [p, q] of PRW_SPANS) {
    arcadeSlabs(b, F, [p, q], [-PROW_OUT, 0], MOUTH_Y, c);
    slab(b, F.f, (p + q) / 2, MOUTH_Y[0], 0.64, MOUTH_Y[1] - MOUTH_Y[0], 0.62, C.conc, -0.65);
  }
  const t = (s: number) => s - 0.3, y: P2 = [MOUTH_Y[0] + 0.05, 3.2];
  for (const [p, q] of SHOPS) faceRetailBay(b, front, t(p + 0.1), t(q - 0.1), y, {front: 'w20-338', setbackM: SETBACK + PROW_OUT});
  for (const [p, q] of CLOSED) opening(b, front, t((p + q) / 2), y[0], q - p - 0.3, 2.9, {depth: 0.2, cols: 4, frame: C.dark, edge: 0.08});
  for (const s of PORTALS) opening(b, front, t(s), y[0], 1.5, 2.7, {depth: 0.35, cols: 2, frame: C.cream, edge: 0.08});
  flushFaces(b);
}

// ---- Unified Kinkerstraat recessed-bay Front (all 6 recessed bays on one line) -------------------------------------
const REC_A: P2 = [15.03, -22.67], REC_B: P2 = [-41.73, -0.94];
const REC_LEN = Math.hypot(REC_B[0] - REC_A[0], REC_B[1] - REC_A[1]);
const REC_U: P2 = [(REC_B[0] - REC_A[0]) / REC_LEN, (REC_B[1] - REC_A[1]) / REC_LEN];
const REC_N: P2 = [-REC_U[1], REC_U[0]];
const recS = (p: P2) => (p[0] - REC_A[0]) * REC_U[0] + (p[1] - REC_A[1]) * REC_U[1];
const REC_SPANS: [number, number][] = [
  [recS([15.03, -22.67]), recS([8.81, -20.27])],
  [recS([4.99, -18.85]), recS([-1.23, -16.45])],
  [recS([-5.12, -14.92]), recS([-11.47, -12.51])],
  [recS([-15.37, -11.1]), recS([-21.58, -8.69])],
  [recS([-25.41, -7.16]), recS([-31.62, -4.87])],
  [recS([-35.52, -3.34]), recS([-41.73, -0.94])],
];
// the shop openings either side of each arcade pier (bays and prows) are open retail bays the live shop layer fills
// (plan 2026-12-17); the piers, prows and arcade stay
const REC_WINS: Win[] = REC_SPANS.flatMap(([s0, s1]) => {
  const len = s1 - s0, half = len / 2, w = Math.min(2.75, half - 0.55);
  return [
    arcadeMouth(s0 - JOG, s0 + half - 0.4, MOUTH_Y),
    arcadeMouth(s0 + half + 0.4, s1 + JOG, MOUTH_Y),
    {s: s0 + half / 2, w, y: [3.85, 4.75], o: MINT_PANEL, across: true},
    {s: s0 + len - half / 2, w, y: [3.85, 4.75], o: MINT_PANEL, across: true},
    {s: s0 + half / 2, w, y: [4.8, 6.2], o: MINT_WIN, across: true},
    {s: s0 + len - half / 2, w, y: [4.8, 6.2], o: MINT_WIN, across: true},
    {s: s0 + half / 2, w, y: [7.25, 8.95], o: MINT_WIN, across: true},
    {s: s0 + len - half / 2, w, y: [7.25, 8.95], o: MINT_WIN, across: true},
    {s: s0 + half / 2, w, y: [10.15, 11.8], o: MINT_WIN, across: true},
    {s: s0 + len - half / 2, w, y: [10.15, 11.8], o: MINT_WIN, across: true},
  ];
});
const REC_FRONT: Front = {
  tag: 'w10-339', a: REC_A, b: REC_B, n: REC_N,
  segs: [{s: [0, REC_LEN], bands: [[3.5, C.conc], [12.35, C.brick], [99, C.mint]], wins: REC_WINS}],
  extra: (bt, F) => {
    for (const [s0, s1] of REC_SPANS) {
      band(bt, F, s0, s1, 11.85, 12.3, 0.25, C.cream);
      ledgeStrip(bt, F.f, (s0 + s1) / 2, 3.6, s1 - s0 - 0.2, 0.2, 0.08, C.mint, 0);
    }
  },
};

// ---- Unified Kinkerstraat projecting-prow Front (all 7 prows on one line ~1.05 m proud of REC_FRONT) ---------------
const PRW_A: P2 = [18.59, -25.2], PRW_B: P2 = [-46.1, -0.41];
const PRW_LEN = Math.hypot(PRW_B[0] - PRW_A[0], PRW_B[1] - PRW_A[1]);
const PRW_U: P2 = [(PRW_B[0] - PRW_A[0]) / PRW_LEN, (PRW_B[1] - PRW_A[1]) / PRW_LEN];
const PRW_N: P2 = [-PRW_U[1], PRW_U[0]];
const prwS = (p: P2) => (p[0] - PRW_A[0]) * PRW_U[0] + (p[1] - PRW_A[1]) * PRW_U[1];
const PRW_SPANS: [number, number][] = [
  [prwS([18.59, -25.2]), prwS([14.56, -23.68])],
  [prwS([8.48, -21.38]), prwS([4.45, -19.74])],
  [prwS([-1.56, -17.45]), prwS([-5.59, -15.92])],
  [prwS([-11.74, -13.63]), prwS([-15.84, -11.99])],
  [prwS([-21.85, -9.7]), prwS([-25.88, -8.17])],
  [prwS([-31.89, -5.87]), prwS([-35.99, -4.35])],
  [prwS([-42.0, -1.94]), prwS([-46.1, -0.41])],
];
/** The recessed bays' line starts this far along the prows'. */
const REC_IN_PRW = prwS(REC_A);
const PRW_WINS: Win[] = PRW_SPANS.flatMap(([s0, s1]) => {
  const len = s1 - s0, half = len / 2, spine = 0.85, sideW = 1.15;
  const sL = s0 + half - spine / 2 - sideW / 2 - 0.06, sR = s0 + half + spine / 2 + sideW / 2 + 0.06;
  const out: Win[] = [
    arcadeMouth(s0 - JOG, s0 + half - 0.32, MOUTH_Y),
    arcadeMouth(s0 + half + 0.32, s1 + JOG, MOUTH_Y),
  ];
  for (const [y0, yMid, y1] of [[3.85, 4.75, 6.2], [6.8, 7.7, 9.1], [9.7, 10.6, 12.0]] as [number, number, number][]) {
    for (const s of [sL, sR]) {
      out.push({s, w: sideW, y: [y0, yMid], o: MINT_PANEL, across: true});
      out.push({s, w: sideW, y: [yMid + 0.05, y1], o: MINT_PROW, across: true});
    }
  }
  return out;
});
const PRW_FRONT: Front = {
  tag: 'w20-338', a: PRW_A, b: PRW_B, n: PRW_N,
  segs: [{s: [0, PRW_LEN], bands: [[3.5, C.conc], [12.35, C.brick], [99, C.mint]], wins: PRW_WINS}],
  extra: (bt, F) => {
    for (const [s0, s1] of PRW_SPANS) {
      for (const y of [3.55, 6.45, 9.35, 12.05]) band(bt, F, s0, s1, y, y + 0.28, 0.16, C.cream);
    }
    arcade(bt, F);
  },
};

const FRONTS: Front[] = [PRW_FRONT, REC_FRONT, W02, W05];

function zone(g: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null {
  // Set-back 4th storey penthouse: pale mint-blue cladding with continuous ribbon windows
  if (g.yb > 11.5) {
    const wins: Win[] = [];
    if (g.len >= 2.2 && g.yt - g.yb > 1.8) {
      const n = Math.max(1, Math.floor((g.len - 0.6) / 2.8));
      const p = (g.len - 0.6) / n;
      for (let k = 0; k < n; k++) wins.push({s: 0.3 + (k + 0.5) * p, w: Math.min(2.1, p - 0.5), y: [g.yb + 0.35, g.yt - 0.45], o: {...MINT_PROW, cols: 2}});
    }
    return {bands: [[99, C.mint]], rows: [], wins};
  }
  // Any north-facing Kinkerstraat prow (3.5..4.7 m wide) not matched by the exact Front chord
  if (g.n[1] < -0.85 && g.len >= 3.5 && g.len <= 4.7 && g.yb < 1.0) {
    const half = g.len / 2, spine = 0.8, sideW = Math.min(1.15, (g.len - spine) / 2 - 0.15);
    const sL = half - spine / 2 - sideW / 2 - 0.06, sR = half + spine / 2 + sideW / 2 + 0.06;
    const wins: Win[] = [
      retailBay(g.len * 0.26, g.len * 0.36, [0.1, 3.25]),
      retailBay(g.len * 0.74, g.len * 0.36, [0.1, 3.25]),
    ];
    for (const [y0, yMid, y1] of [[3.85, 4.75, 6.2], [6.8, 7.7, 9.1], [9.7, 10.6, 12.0]] as [number, number, number][]) {
      if (y1 < g.yt - 0.3) {
        for (const s of [sL, sR]) {
          wins.push({s, w: sideW, y: [y0, yMid], o: MINT_PANEL, across: true});
          wins.push({s, w: sideW, y: [yMid + 0.05, y1], o: MINT_PROW, across: true});
        }
      }
    }
    return {
      bands: [[3.5, C.conc], [12.35, C.brick], [99, C.mint]], rows: [], wins,
      extra: (bt, F) => { for (const y of [3.55, 6.45, 9.35, 12.05]) if (y < g.yt - 0.2) band(bt, F, 0, g.len, y, y + 0.28, 0.16, C.cream); },
    };
  }
  const ys: [number, number][] = [[4.6, 6.2], [7.5, 9.1], [10.4, 12.0]].filter(y => y[1] < g.yt - 0.35);
  const wins: Win[] = [];
  if (g.len >= 2.4) {
    const n = Math.max(1, Math.floor((g.len - 0.8) / 3.2));
    const p = (g.len - 0.8) / n;
    for (let k = 0; k < n; k++) {
      const s = 0.4 + (k + 0.5) * p, w = Math.min(1.9, p - 0.7);
      for (const y of ys) wins.push({s, w, y, o: WHITE_WIN});
    }
  }
  return {bands: [[99, C.brick]], rows: [], wins};
}

export function buildKinkerstraat227(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: FRONTS, wall: C.brick, roof: C.roof, ledge: C.cream, setbackAbove: 12.3, setbackColour: C.mint,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: g => zone(g),
  });
}
