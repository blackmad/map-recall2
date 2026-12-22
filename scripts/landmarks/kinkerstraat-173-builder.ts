import type {BuildingTools} from './cultural-builders';
import {band, flushFaces, ledgeStrip, opening, slab, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, faceRetailBay, retailBay, type Front, type P2, type Src, type Win, type Zone} from './hand-block-kit';
import {ARCADE_Y, arcadeMouth, beamBoard, drawArcade} from './arcade-kit';
import source from './kinkerstraat-173-footprints.json';

/**
 * Kinkerstraat 173-225 / Ten Katestraat / Nicolaas Beetsstraat (10 BAG panden, 1982): warm reddish-brown brick arcade block
 * crowned by a set-back cream top storey and six projecting cream penthouse pavilions with burgundy-red panels and roof beams.
 *
 * Measured on rectified Gemeente Amsterdam panoramas (CC BY 4.0, scripts/landmarks/kinkerstraat-173-brief.md):
 *  - w02-339 (43.9 m) & w03-339 (43.8 m, 2025-06-30): twin Kinkerstraat main wings flanking the recessed central bay w08-339
 *    (10.3 m), each with a continuous recessed shop arcade under a grey concrete lintel beam, 3 storeys of rhythmic triple
 *    (wide-narrow-wide) and paired white-framed windows under cream projecting lintel hoods, and 3 projecting cream penthouse
 *    pavilions (with burgundy-red central panels, white overhanging cornices, and paired concrete hoist beams).
 *  - w06-339 (11.4 m) & w07-339 (11.3 m): end corner bays with arcade ground, 3 brick storeys, and cream top cornice band.
 */
const src = source as unknown as Src;
const C = {
  brick: 'brick', cream: 'stone', conc: 'concrete', frame: 'frame', red: 'red', dark: 'dark', roof: 'slate',
  // palette name only (spec materialOverrides): the pavement running in under the block
  paving: 'ochre',
} as const satisfies Record<string, Col>;

const WIN2: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2};
const WIN1: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 1};
const ROWS: [number, number][] = [[4.65, 6.35], [7.55, 9.25], [10.45, 12.15]];

/** Projecting cream penthouse pavilion (y 12.5..15.3 m) with burgundy-red centre panel, white cornice, and twin hoist beams. */
function penthousePavilion(b: BuildingTools, F: FR, c: number) {
  const w = 6.2;
  // Bold projecting cream ledge under the pavilion (y 12.25..12.8 m)
  band(b, F, c - w / 2 - 0.15, c + w / 2 + 0.15, 12.25, 12.8, 0.55, C.cream);
  // Cream pavilion side piers & main box (y 12.8..15.1 m, standing 0.35 m proud)
  slab(b, F.f, c - w / 2 + 0.35, 12.8, 0.7, 2.3, 0.4, C.cream, 0);
  slab(b, F.f, c + w / 2 - 0.35, 12.8, 0.7, 2.3, 0.4, C.cream, 0);
  // Burgundy-red central vertical panel between the two tall balcony windows
  slab(b, F.f, c, 12.8, 1.35, 2.3, 0.38, C.red, 0);
  // Two tall white-framed glazed bays flanking the burgundy panel (glass 7 cm proud of frame, no shared back plane)
  for (const side of [-1, 1]) {
    const cx = c + side * 1.65;
    slab(b, F.f, cx, 12.85, 1.85, 2.15, 0.22, C.frame, 0);
    slab(b, F.f, cx, 12.95, 1.65, 1.95, 0.08, 'glass', 0.22);
  }
  // Overhanging white cornice slab & roof cap
  band(b, F, c - w / 2 - 0.2, c + w / 2 + 0.2, 15.05, 15.42, 0.65, C.frame);
  // Twin projecting concrete roof hoist beams sitting cleanly atop the cornice
  for (const side of [-1, 1]) slab(b, F.f, c + side * 1.35, 15.42, 0.2, 0.24, 1.5, C.conc, 0.0);
}

/**
 * The arcade behind a wing: the shops stand back on one line 3.5 m behind the wings (BAG outline at every party wall; 2025
 * panoramas), the tenants' boards hang on the concrete beam over the street. `shops`: the shops' ends along the front (one per
 * pand), a dwelling's a closed pane.
 */
function wingArcade(b: BuildingTools, F: FR, tag: string, len: number, setbackM: number, n: number, shops: [number, number, 'shop' | 'home'][], closed: [boolean, boolean]) {
  const p = len / n;
  const front = drawArcade(b, F, {
    s: [0, len], setbackM, pierDepthM: 0.6, closed, columns: [], columnR: 0, columnInM: 0, lampEveryM: 2.75,
    piers: [[0, 0.375], ...Array.from({length: n - 1}, (_, k): P2 => [(k + 1) * p - 0.375, (k + 1) * p + 0.375]), [len - 0.375, len]],
    colours: {back: C.brick, pier: C.conc, soffit: C.conc, floor: C.paving, column: C.conc, lamp: C.frame},
  });
  for (const [s0, s1, kind] of shops) {
    if (kind === 'shop') faceRetailBay(b, front, s0 + 0.12, s1 - 0.12, [ARCADE_Y[0] + 0.05, 3.35], {front: tag, setbackM, signs: beamBoard(3.48, 4.16, 0.24, setbackM)});
    else opening(b, front, (s0 + s1) / 2, 0.15, s1 - s0 - 0.6, 3.0, {depth: 0.2, cols: 3, frame: C.dark, edge: 0.08});
  }
  flushFaces(b);
}

/** One ~43.9 m Kinkerstraat main wing (w02-339 or w03-339) with 3 penthouse pavilions and rhythmic hooded window groups. */
function mainWingFront(tag: string, a: P2, b: P2, n: P2, len: number, pavCentres: number[], shops: [number, number, 'shop' | 'home'][], closed: [boolean, boolean]): Front {
  const wins: Win[] = [];
  const hoods: {s: number; w: number; y: number}[] = [];
  // Ground-floor arcade: 8 open mouths under the lintel beam, the shops set back behind them (wingArcade)
  const gN = 8, gP = len / gN;
  for (let k = 0; k < gN; k++) wins.push(arcadeMouth(k * gP + 0.375, (k + 1) * gP - 0.375));
  // Upper storeys: paired windows under each pavilion, triple (wide-narrow-wide) groups between them
  for (const c of pavCentres) {
    for (const y of ROWS) {
      for (const side of [-1, 1]) {
        const s = c + side * 1.45;
        wins.push({s, w: 1.55, y, o: WIN2, across: true});
        hoods.push({s, w: 1.7, y: y[1] + 0.04});
      }
    }
  }
  // Triple window groups filling the spans between / outside pavilions
  const tripleCentres: number[] = [];
  if (pavCentres[0] > 5.5) tripleCentres.push(pavCentres[0] / 2 - 0.8);
  for (let i = 0; i + 1 < pavCentres.length; i++) tripleCentres.push((pavCentres[i] + pavCentres[i + 1]) / 2);
  if (len - pavCentres[pavCentres.length - 1] > 5.5) tripleCentres.push((pavCentres[pavCentres.length - 1] + len) / 2 + 0.6);
  for (const tc of tripleCentres) {
    if (tc < 1.8 || tc > len - 1.8) continue;
    if (pavCentres.some(c => Math.abs(tc - c) < 4.5)) continue;
    for (const y of ROWS) {
      wins.push({s: tc - 1.4, w: 1.25, y, o: WIN2, across: true});
      wins.push({s: tc, w: 0.6, y, o: WIN1, across: true});
      wins.push({s: tc + 1.4, w: 1.25, y, o: WIN2, across: true});
      hoods.push({s: tc - 1.4, w: 1.38, y: y[1] + 0.04});
      hoods.push({s: tc + 1.4, w: 1.38, y: y[1] + 0.04});
    }
  }
  return {
    tag, a, b, n,
    segs: [{s: [0, len], bands: [[3.55, C.conc], [12.6, C.brick], [99, C.cream]], wins}],
    extra: (bt, F) => {
      band(bt, F, 0, len, 3.55, 3.95, 0.22, C.conc);
      for (const h of hoods) ledgeStrip(bt, F.f, h.s, h.y, h.w, 0.14, 0.12, C.cream, 0);
      for (const c of pavCentres) penthousePavilion(bt, F, c);
      wingArcade(bt, F, tag, len, 3.5, gN, shops, closed);
    },
  };
}

/** Shorter Kinkerstraat end/courtyard bay (w06-339, w07-339, w08-339). */
function shortBayFront(tag: string, a: P2, b: P2, n: P2, len: number, arcade = false): Front {
  // the corner bays' shops stand in the wall; the middle bay is part of the arcade between the wings
  const wins: Win[] = arcade ? [arcadeMouth(0.375, len / 2 - 0.375), arcadeMouth(len / 2 + 0.375, len - 0.375)] : [
    retailBay(len * 0.27, len * 0.42, [0.1, 3.45]),
    retailBay(len * 0.73, len * 0.42, [0.1, 3.45]),
  ];
  const cols = [len * 0.2, len * 0.5, len * 0.8];
  for (const s of cols) for (const y of ROWS) wins.push({s, w: 1.65, y, o: WIN2, across: true});
  return {
    tag, a, b, n,
    segs: [{s: [0, len], bands: [[3.55, C.conc], [12.6, C.brick], [99, C.cream]], wins}],
    extra: (bt, F) => {
      band(bt, F, 0, len, 3.55, 3.95, 0.22, C.conc);
      for (const s of cols) for (const y of ROWS) ledgeStrip(bt, F.f, s, y[1] + 0.04, 1.8, 0.14, 0.12, C.cream, 0);
      if (arcade) wingArcade(bt, F, tag, len, 2.6, 2, [[0, len, 'shop']], [false, false]);
    },
  };
}

const FRONTS: Front[] = [
  mainWingFront('w02-339', [31.44, -20.98], [-9.54, -5.25], [-0.3584, -0.9336], 43.9, [8.6, 24.8, 40.2],
    // 0-5.4 m: Kinkerstraat 177B (0363100012115555), a dwelling
    [[0, 5.4, 'home'], [5.4, 16.3, 'shop'], [16.3, 21.7, 'shop'], [21.7, 27.2, 'shop'], [27.2, 32.6, 'shop'], [32.6, 43.8, 'shop']], [true, false]),
  mainWingFront('w03-339', [-19.1, -1.54], [-60.01, 14.19], [-0.3589, -0.9334], 43.83, [3.6, 19.2, 35.4],
    [[0.1, 9.7, 'shop'], [9.7, 15.1, 'shop'], [15.1, 25, 'shop'], [25, 43.7, 'shop']], [false, true]),
  shortBayFront('w06-339', [46.54, -26.88], [35.95, -22.73], [-0.3649, -0.9311], 11.37),
  shortBayFront('w07-339', [-64.59, 15.94], [-75.18, 19.98], [-0.3564, -0.9343], 11.33),
  shortBayFront('w08-339', [-9.2, -4.47], [-18.77, -0.75], [-0.3623, -0.9321], 10.27, true),
];

function zone(g: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null {
  // Set-back cream top storey (y > 12.2 m)
  if (g.yb > 11.8) {
    const wins: Win[] = [];
    if (g.len >= 2.2 && g.yt - g.yb > 1.6) {
      const n = Math.max(1, Math.floor((g.len - 0.6) / 2.8));
      const p = (g.len - 0.6) / n;
      for (let k = 0; k < n; k++) wins.push({s: 0.3 + (k + 0.5) * p, w: Math.min(2.0, p - 0.5), y: [g.yb + 0.35, g.yt - 0.4], o: WIN2});
    }
    return {bands: [[99, C.cream]], rows: [], wins};
  }
  const ys: [number, number][] = [[1.1, 2.7], ...ROWS].filter(y => y[1] < g.yt - 0.35);
  const wins: Win[] = [];
  if (g.len >= 2.6) {
    const n = Math.max(1, Math.floor((g.len - 0.8) / 3.4));
    const p = (g.len - 0.8) / n;
    for (let k = 0; k < n; k++) {
      const s = 0.4 + (k + 0.5) * p, w = Math.min(2.1, p - 0.7);
      for (const y of ys) wins.push({s, w, y, o: WIN2});
    }
  }
  return {bands: [[12.6, C.brick], [99, C.cream]], rows: [], wins};
}

export function buildKinkerstraat173(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: FRONTS, wall: C.brick, roof: C.roof, ledge: C.cream, setbackAbove: 12.6, setbackColour: C.cream,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: g => zone(g),
  });
}
