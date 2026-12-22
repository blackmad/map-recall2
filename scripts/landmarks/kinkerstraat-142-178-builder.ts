import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, retailBay, shop, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {blockedHead, boxDormer, defaultRowZone, gableCrown, groundSnapSrc, pedimentDormer} from './kinkerstraat-row-kit';
import source from './kinkerstraat-142-178-footprints.json';

/**
 * Kinkerstraat 142-178 (even side, 11 BAG panden, 92.02 m): 1980s dark-brick arcade block (168-178), ornate historic row
 * (160-166), SNS Bank infill with recessed central loggias & raised crown (156-158), historic red-brick row (144-154), and
 * neo-renaissance 142 corner with speklagen and stepped gable.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-12-11, 2025-06-30; docs/images/kinkerstraat/kinker-142-178-sheet.jpg).
 */
const src = groundSnapSrc(source as unknown as Src);
const C = {
  brick: 'brick', infill: 'greyBrick', sns: 'ochre', white: 'stone',
  conc: 'concrete', frame: 'frame', dark: 'dark', roof: 'slate',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.3]};
const MOD: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2};
const LOGGIA: OpenOpts = {depth: 1.4, edge: 0.08, frame: C.dark, back: C.dark, cols: 1};
const UPPER_HIST: [number, number][] = [[4.3, 6.35], [7.3, 9.25], [10.2, 12.05]];
const UPPER_INF: [number, number][] = [[6.3, 8.0], [9.1, 10.8], [11.9, 13.6]];

const A: P2 = [-35.24, 24.16], B: P2 = [49.4, -11.94];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

// every ground-storey shopfront is an open retail bay the live shop layer fills (plan 2026-12-17); the arcade, gallery
// loggias and piers stay
const W01_WINS: Win[] = [];

// 168-178 (s 0..23.6): 1980s dark-brick arcade + gallery + 3 upper window storeys
// 168-174 (pand 0363100012237004, the arcade bays at s 16.8 and 21.2) holds dwellings only (BAG woonfunctie, no live shop):
// those two keep their glazed panes
for (const s of [3.1, 8.2, 12.6, 16.8, 21.2]) {
  W01_WINS.push(s > 15 ? shop(s, 3.6, [0.1, 3.35], C.dark) : retailBay(s, 3.6, [0.1, 3.35]));
  W01_WINS.push({s, w: 3.6, y: [3.85, 5.5], o: LOGGIA, across: true});
}
for (let s = 1.6; s < 22.8; s += 2.65) {
  for (const y of UPPER_INF) W01_WINS.push({s, w: 1.55, y, o: MOD, across: true});
}

// 160-166 (s 23.6..40.5): historic brick-arched (FEBO 166, 162-164, 160)
const ARCH_AXES: number[] = [];
for (const [s0, s1] of [[23.6, 27.8], [27.8, 36.25], [36.25, 40.5]] as [number, number][]) {
  W01_WINS.push(retailBay((s0 + s1) / 2, Math.max(2.6, s1 - s0 - 1.0), [0.1, 3.25]));
  const n = s1 - s0 > 6 ? 4 : 2, p = (s1 - s0 - 0.8) / n;
  for (let k = 0; k < n; k++) {
    const s = s0 + 0.4 + (k + 0.5) * p;
    ARCH_AXES.push(s);
    for (const y of UPPER_HIST) W01_WINS.push({s, w: 1.05, y, o: TWIN, across: true});
  }
}

// 156-158 SNS Bank (s 40.5..51.9): central recessed loggia stack flanked by wide windows
W01_WINS.push(retailBay(46.2, 9.6, [0.1, 3.3]));
for (const y of [[4.4, 6.2], [7.3, 9.1], [10.2, 12.0]] as [number, number][]) {
  W01_WINS.push({s: 42.8, w: 2.3, y, o: MOD, across: true});
  W01_WINS.push({s: 46.2, w: 2.5, y, o: LOGGIA, across: true});
  W01_WINS.push({s: 49.6, w: 2.3, y, o: MOD, across: true});
}

// 144-154 (s 51.9..87.5): historic red-brick row
for (const [s0, s1] of [[51.9, 57.8], [57.8, 63.6], [63.6, 75.5], [75.5, 87.5]] as [number, number][]) {
  W01_WINS.push(retailBay((s0 + s1) / 2, Math.min(8.5, s1 - s0 - 1.2), [0.1, 3.25]));
  const n = Math.max(3, Math.round((s1 - s0) / 2.0)), p = (s1 - s0 - 0.8) / n;
  for (let k = 0; k < n; k++) {
    const s = s0 + 0.4 + (k + 0.5) * p;
    for (const y of UPPER_HIST) W01_WINS.push({s, w: Math.min(1.05, p - 0.5), y, o: TWIN, across: true});
  }
}

// 142 (s 87.5..92.0): neo-renaissance corner with speklagen & stepped gable
W01_WINS.push(retailBay(89.7, 3.2, [0.1, 3.25]));
for (const s of [88.7, 90.8]) {
  ARCH_AXES.push(s);
  for (const y of UPPER_HIST) W01_WINS.push({s, w: 1.0, y, o: TWIN, across: true});
}

const W01: Front = {
  tag: 'w01-157', a: A, b: B, n: N,
  segs: [
    {s: [0, 23.6], bands: [[5.8, C.conc], [99, C.infill]], wins: W01_WINS},
    {s: [23.6, 40.5], bands: [[3.6, C.roof], [12.8, C.brick], [99, C.white]], wins: W01_WINS},
    {s: [40.5, 51.9], bands: [[3.6, C.roof], [99, C.sns]], wins: W01_WINS},
    {s: [51.9, 87.5], bands: [[3.6, C.roof], [12.8, C.brick], [99, C.white]], wins: W01_WINS},
    {s: [87.5, LEN], bands: [[3.6, C.roof], [99, C.brick]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    // 168-178 arcade lintel & flat roof boxes
    slab(b, F.f, 11.8, 5.65, 23.4, 0.32, 0.24, C.conc, 0);
    for (const c of [3.2, 10.4, 18.8]) boxDormer(b, F, c, 14.3, 2.6, C.infill, C.roof);
    // Historic cornices, blocked heads, and dormers
    slab(b, F.f, 32.0, 13.5, 16.8, 0.26, 0.32, C.white, 0);
    slab(b, F.f, 69.7, 13.5, 35.4, 0.26, 0.32, C.white, 0);
    for (const s of ARCH_AXES) for (const y of UPPER_HIST) blockedHead(b, F, s, 1.0, y[1], C.white);
    for (const y of [4.22, 7.22, 10.12]) slab(b, F.f, 89.7, y, 4.3, 0.12, 0.1, C.white, 0);
    // SNS Bank raised centre parapet crown
    slab(b, F.f, 46.2, 13.5, 5.2, 1.8, 0.35, C.sns, -0.22);
    // Dormers & 142 stepped gable
    for (const c of [25.7, 30.2, 34.0, 38.4, 54.8, 60.7, 68.0, 74.0, 81.5]) pedimentDormer(b, F, c, 13.8, C.white, C.roof);
    gableCrown(b, F, 89.7, 4.2, 13.5, 3.1, C.brick, C.white, C.roof, true);
  },
};

export function buildKinkerstraat142_178(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {sidesFollowFront: true,
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 15.2,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: defaultRowZone(C.brick, C.frame, UPPER_HIST),
  });
}
