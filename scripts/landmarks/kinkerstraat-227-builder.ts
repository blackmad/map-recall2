import type {BuildingTools} from './cultural-builders';
import {band, ledgeStrip, slab, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, shop, type Front, type P2, type Src, type Win, type Zone} from './hand-block-kit';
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
/** Level tiny (<0.25 m) 3DBAG top-edge tilts on 4-vertex vertical walls so buildHandBlock treats every prow as rectangular. */
const src: Src = {
  ...rawSrc,
  surfaces: rawSrc.surfaces.map(s => {
    if (s.type !== 'WallSurface' || s.rings.length !== 1 || s.rings[0].length !== 4) return s;
    const r = s.rings[0], ys = r.map(p => p[1]), yMin = Math.min(...ys), yMax = Math.max(...ys);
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
    shop(half / 2, half - 0.5, [0.1, 3.25], C.dark),
    shop(len - half / 2, half - 0.5, [0.1, 3.25], C.dark),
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
    {...shop(len * 0.25, 1.45, [0.1, 3.25], C.dark), across: true},
    {...shop(len * 0.75, 1.45, [0.1, 3.25], C.dark), across: true},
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
  shop(6.45, 11.4, [0.15, 3.2], C.dark),
  ...[3.2, 6.45, 9.7].flatMap(s => [[4.6, 6.2], [7.5, 9.1], [10.4, 12.0]].map(y => ({s, w: 1.65, y: y as [number, number], o: WHITE_WIN}))),
];
const W05: Front = {
  tag: 'w05-69', a: [30.74, -10.1], b: [26.13, -22.15], n: [0.9339, -0.3575],
  segs: [{s: [0, 12.9], bands: [[3.5, C.conc], [12.4, C.brick], [99, C.mint]], wins: W05_WINS}],
};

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
const REC_WINS: Win[] = REC_SPANS.flatMap(([s0, s1]) => {
  const len = s1 - s0, half = len / 2, w = Math.min(2.75, half - 0.55);
  return [
    {...shop(s0 + half / 2, half - 0.5, [0.1, 3.25], C.dark), across: true},
    {...shop(s0 + len - half / 2, half - 0.5, [0.1, 3.25], C.dark), across: true},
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
const PRW_WINS: Win[] = PRW_SPANS.flatMap(([s0, s1]) => {
  const len = s1 - s0, half = len / 2, spine = 0.85, sideW = 1.15;
  const sL = s0 + half - spine / 2 - sideW / 2 - 0.06, sR = s0 + half + spine / 2 + sideW / 2 + 0.06;
  const out: Win[] = [
    {...shop(s0 + len * 0.25, 1.4, [0.1, 3.25], C.dark), across: true},
    {...shop(s0 + len * 0.75, 1.4, [0.1, 3.25], C.dark), across: true},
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
      {...shop(g.len * 0.26, g.len * 0.36, [0.1, 3.25], C.dark), across: true},
      {...shop(g.len * 0.74, g.len * 0.36, [0.1, 3.25], C.dark), across: true},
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
