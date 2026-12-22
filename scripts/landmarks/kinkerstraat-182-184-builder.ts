import type {BuildingTools} from './cultural-builders';
import {flushFaces, strut, type Col, type OpenOpts} from './modern-front-kit';
import {ARCADE_Y, arcadeMouth, beamBoard, drawArcade} from './arcade-kit';
import {at, buildHandBlock, faceRetailBay, retailBay, shop, type Front, type P2, type Src} from './hand-block-kit';
import {defaultRowZone, groundSnapSrc} from './kinkerstraat-row-kit';
import {CANOPY, drawCanopy, drawUpper, FASCIA_Y, TALL_ROWS, upperWins, type CanopyUpper} from './kinkerstraat-canopy-kit';
import source from './kinkerstraat-182-184-footprints.json';

/**
 * Kinkerstraat 180-184 (3 BAG panden) on the corner of the Ten Katestraat: the west end of the 168-184 canopy block
 * (kinkerstraat-canopy-kit.ts). The canopy and its glass-block parapet turn the corner over a round column and run on, deeper,
 * along the Ten Katestraat over a row of market-side shops. Grey-olive brick, wide windows at the corner, balcony stacks.
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0): Kinkerstraat 2024-12-11 and 2025-06-30, Ten Katestraat 2018-07-29.
 */
const src = groundSnapSrc(source as unknown as Src);
const C = {
  darkBrick: 'greyBrick', white: 'stone', frame: 'frame', dark: 'dark', roof: 'slate', conc: 'concrete',
  // palette names only (spec materialOverrides): the parapet's glass blocks, the pavement running in under the canopy
  blocks: 'blue', paving: 'copper',
} as const satisfies Record<string, Col>;
const CANOPY_C = {conc: C.conc, blocks: C.blocks, rail: C.dark};
const SHOP_Y: [number, number] = [ARCADE_Y[0] + 0.05, 3.12];

const front = (a: P2, b: P2) => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  return {a, b, len, u, n: [-u[1], u[0]] as P2};
};
/** Kinkerstraat, from the corner to 178's party wall; Ten Katestraat, from the north party wall to the corner. */
const K = front([-4.538, 12.625], [11.958, 5.533]), T = front([-13.301, -7.725], [-4.538, 12.625]);
/** The canopy stands further out over the Ten Katestraat (sight lines from the 2025 Kinkerstraat panoramas). */
const T_OUT = 1.6;

const K_UPPER: CanopyUpper = {tall: [[1.6, 2.5], 5.15, 6.85, 9.85, 11.45, 13.4], stacks: [[14.6, 17.4]], top: [0.95, 2.3, 5.15, 6.85, 9.85, 11.45, 13.4, 15.3, 16.8]};
const K_PIERS: [number, number][] = [[5.95, 6.35], [11.85, 12.25]];
const W01: Front = {
  tag: 'w01-157', a: K.a, b: K.b, n: K.n,
  segs: [{s: [0, K.len], bands: [[99, C.darkBrick]], wins: [
    ...[[0.35, K_PIERS[0][0]], [K_PIERS[0][1], K_PIERS[1][0]], [K_PIERS[1][1], K.len - 0.02]].map(([p, q]) => arcadeMouth(p, q, [ARCADE_Y[0], CANOPY.soffitM])),
    ...upperWins(K_UPPER, C.frame),
  ]}],
  extra: (b, F) => {
    const {outM, soffitM, setbackM} = CANOPY;
    drawCanopy(b, F, [-T_OUT, K.len], CANOPY_C);
    drawUpper(b, F, [0, K.len], K_UPPER, {white: C.white, rail: C.roof});
    const back = drawArcade(b, F, {
      s: [0.3, K.len], y: [ARCADE_Y[0], soffitM], setbackM, piers: K_PIERS, pierDepthM: 0.45, columns: [], columnR: 0, columnInM: 0, closed: [false, false],
      colours: {back: C.darkBrick, pier: C.conc, soffit: C.conc, floor: C.paving, column: C.conc},
    });
    // live shops, one unit per pand: 184, 182, 180; their boards hang on the canopy's fascia
    for (const [p, q] of [[0.6, 5.95], [6.35, 11.85], [12.2, K.len - 0.15]]) {
      faceRetailBay(b, back, p - 0.3, q - 0.3, SHOP_Y, {front: 'w01-157', setbackM, canopySoffitM: soffitM, signs: beamBoard(...FASCIA_Y, outM + 0.01, setbackM)});
    }
    flushFaces(b);
    // the round column under the canopy's corner
    strut(b, at(F, -T_OUT + 0.45, 0.2, 0), at(F, -T_OUT + 0.45, 0.2, soffitM), 0.17, C.conc, 14);
  },
};

const T_UPPER: CanopyUpper = {tall: [1.2, 3.0, 11.2, 16.4, 17.85, [20.6, 2.4]], stacks: [[4.7, 8.4], [13.0, 15.4]], top: [1.2, 3.0, 5.4, 7.6, 11.2, 13.4, 15.0, 16.4, 17.85, 19.95, 21.2]};
const W02: Front = {
  tag: 'ten-katestraat', a: T.a, b: T.b, n: T.n,
  segs: [{s: [0, T.len], bands: [[99, C.darkBrick]], wins: [
    ...[[0.7, 3.95], [4.4, 7.9], [8.4, 11.7], [12.2, 16.2]].map(([p, q]) =>
      retailBay((p + q) / 2, q - p, SHOP_Y, {depth: 2.5, canopySoffitM: CANOPY.soffitM, signs: {}})),
    // the corner unit's side glass (its shop is the bay on the Kinkerstraat), then the walk's open end
    {...shop(18.55, 3.5, SHOP_Y, C.dark), across: true}, arcadeMouth(T.len - CANOPY.setbackM + 0.02, T.len - 0.35, [ARCADE_Y[0], CANOPY.soffitM]),
    ...upperWins(T_UPPER, C.frame),
  ]}],
  extra: (b, F) => {
    drawCanopy(b, F, [0.02, T.len], CANOPY_C, T_OUT, [0.02, T.len + CANOPY.outM]);
    drawUpper(b, F, [0, T.len], T_UPPER, {white: C.white, rail: C.roof});
  },
};

export function buildKinkerstraat182_184(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [W01, W02], wall: C.darkBrick, roof: C.roof, ledge: C.white, setbackAbove: 15.6,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    // the party wall with 178, beside the open walk
    plain: g => g.n[0] * K.u[0] + g.n[1] * K.u[1] > 0.8 && (g.cx - K.a[0]) * K.u[0] + (g.cz - K.a[1]) * K.u[1] > K.len - 1,
    zoned: defaultRowZone(C.darkBrick, C.white, TALL_ROWS.map(([y0, y1]): [number, number] => [y0 + 0.4, y1 - 0.1])),
  });
}
