import type {BuildingTools} from './cultural-builders';
import {flushFaces, opening, slab, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {ARCADE_Y, arcadeMouth, beamBoard, drawArcade} from './arcade-kit';
import {buildHandBlock, door, faceRetailBay, retailBay, type Front, type P2, type Src, type Win} from './hand-block-kit';
import {blockedHead, defaultRowZone, gableCrown, groundSnapSrc, pedimentDormer} from './kinkerstraat-row-kit';
import {CANOPY, drawCanopy, drawUpper, FASCIA_Y, upperWins, type CanopyUpper} from './kinkerstraat-canopy-kit';
import source from './kinkerstraat-142-178-footprints.json';

/**
 * Kinkerstraat 142-178 (even side, 11 BAG panden, 92.02 m): 1980s dark-brick block over a deep glass-block canopy (168-178), ornate historic row
 * (160-166), SNS Bank infill with recessed central loggias & raised crown (156-158), historic red-brick row (144-154), and
 * neo-renaissance 142 corner with speklagen and stepped gable.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0, 2024-12-11, 2025-06-30; docs/images/kinkerstraat/kinker-142-178-sheet.jpg).
 */
const src = groundSnapSrc(source as unknown as Src);
const C = {
  brick: 'brick', infill: 'greyBrick', sns: 'ochre', white: 'stone',
  conc: 'concrete', frame: 'frame', dark: 'dark', roof: 'slate',
  // palette names only (spec materialOverrides): the terrace parapet's glass blocks and the pavement running in under the canopy
  blocks: 'blue', paving: 'copper',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.3]};
const MOD: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2};
const LOGGIA: OpenOpts = {depth: 1.4, edge: 0.08, frame: C.dark, back: C.dark, cols: 1};
const UPPER_HIST: [number, number][] = [[4.3, 6.35], [7.3, 9.25], [10.2, 12.05]];
/** 168-178 under the long canopy (kinkerstraat-canopy-kit.ts); the row of the same design runs on in kinkerstraat-182-184. */
const RUN: [number, number] = [0, 23.56];
const PIERS: [number, number][] = [[5.68, 6.12], [10.08, 10.42], [14.42, 14.86], [18.95, 19.3]];
const UPPER: CanopyUpper = {tall: [1.1, 3.1, 4.8, 7.1, 8.8, 10.5, 18.65, 20.35, 22.05], stacks: [[11.75, 14.55], [14.75, 17.6]],
  top: [1.1, 3.1, 4.8, 7.1, 8.8, 10.5, 12.5, 14.0, 15.4, 16.9, 18.65, 20.35, 22.05]};

const A: P2 = [-35.24, 24.16], B: P2 = [49.4, -11.94];
const LEN = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P2 = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN];
const N: P2 = [-U[1], U[0]];

// every ground-storey shopfront is an open retail bay the live shop layer fills (plan 2026-12-17); 168-178's stand
// under its canopy (canopyBlock)
const W01_WINS: Win[] = [];

// 168-178 (s 0..23.6): the open walk under the canopy, then the terrace storey, two storeys with balconies and a low top storey
{
  const ends = [0.02, ...PIERS.flat(), 23.3]; // open to the shops of 180 on the left
  for (let k = 0; k < ends.length; k += 2) W01_WINS.push(arcadeMouth(ends[k], ends[k + 1], [ARCADE_Y[0], CANOPY.soffitM]));
  W01_WINS.push(...upperWins(UPPER, C.frame));
}

/** The canopy, the balconies and the shopfronts under it. */
function canopyBlock(b: BuildingTools, F: FR) {
  const {outM, soffitM, setbackM} = CANOPY;
  drawCanopy(b, F, RUN, {conc: C.conc, blocks: C.blocks, rail: C.dark});
  drawUpper(b, F, RUN, UPPER, {white: C.white, rail: C.roof});
  const front = drawArcade(b, F, {
    s: [0, 23.5], y: [ARCADE_Y[0], soffitM], setbackM, piers: PIERS, pierDepthM: 0.45, columns: [], columnR: 0, columnInM: 0, closed: [false, true],
    colours: {back: C.infill, pier: C.conc, soffit: C.conc, floor: C.paving, column: C.conc},
  });
  // live shops: 178 and 176, one unit each (BAG)
  const y: [number, number] = [ARCADE_Y[0] + 0.05, 3.12];
  for (const [p, q] of [[0.15, 5.75], [6.05, 14.5]] as [number, number][]) {
    faceRetailBay(b, front, p, q, y, {front: 'w01-157', setbackM, canopySoffitM: soffitM, signs: beamBoard(...FASCIA_Y, outM + 0.01, setbackM)});
  }
  // 168-174 are dwellings (BAG woonfunctie, no live shop): two dark-framed glazed entrances between brick
  for (const [p, q] of [[15.2, 18.7], [19.5, 22.7]] as [number, number][]) opening(b, front, (p + q) / 2, y[0], q - p, y[1] - y[0], {depth: 0.2, edge: 0.09, bar: 0.07, frame: C.dark, cols: 4, bars: [1.15, 2.2]});
  flushFaces(b);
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
  // 148-154: bays and stair doors read off the 2025 panoramas; the other two keep one centred bay
  const photo = s0 === 63.6 ? {bays: [[63.75, 68.4], [71.2, 74.4]], doors: [69.04, 70.57]} : s0 === 75.5 ? {bays: [[75.6, 80.35], [83.15, 87.4]], doors: [80.98, 82.51]} : undefined;
  if (photo) W01_WINS.push(...photo.bays.map(([a, z]) => retailBay((a + z) / 2, z - a, [0.1, 3.25])), ...photo.doors.map(d => door(d, 0.8, C.dark, 2.55)));
  else W01_WINS.push(retailBay((s0 + s1) / 2, Math.min(8.5, s1 - s0 - 1.2), [0.1, 3.25]));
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
    {s: [0, 23.6], bands: [[99, C.infill]], wins: W01_WINS},
    {s: [23.6, 40.5], bands: [[3.6, C.roof], [12.8, C.brick], [99, C.white]], wins: W01_WINS},
    {s: [40.5, 51.9], bands: [[3.6, C.roof], [99, C.sns]], wins: W01_WINS},
    {s: [51.9, 87.5], bands: [[3.6, C.roof], [12.8, C.brick], [99, C.white]], wins: W01_WINS},
    {s: [87.5, LEN], bands: [[3.6, C.roof], [99, C.brick]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    canopyBlock(b, F);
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

const partyWith180 = (g: {n: P2; cx: number; cz: number}) => g.n[0] * U[0] + g.n[1] * U[1] < -0.8 && (g.cx - A[0]) * U[0] + (g.cz - A[1]) * U[1] < 1;

export function buildKinkerstraat142_178(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {sidesFollowFront: true,
    src, fronts: [W01], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 15.2,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    // the party wall with 180 shows in the open walk: 178's brick, no windows
    plain: partyWith180, wallFor: g => (partyWith180(g) ? C.infill : C.brick),
    zoned: defaultRowZone(C.brick, C.frame, UPPER_HIST),
  });
}
