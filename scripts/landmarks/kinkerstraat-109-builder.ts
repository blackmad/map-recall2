import type {BuildingTools} from './cultural-builders';
import {addPolys, balcony, flushFaces, slab, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, door, faceRetailBay, retailBay, type Front, type P2, type Src, type Win, type Zone} from './hand-block-kit';
import {ARCADE_Y, arcadeMouth, beamLetters, drawArcade} from './arcade-kit';
import source from './kinkerstraat-109-footprints.json';

/**
 * Kinkerstraat 109-161 / Tollensstraat (13 BAG panden, 1989): 120.9 m dark-brick two-storey arcade housing block.
 *
 * Measured on rectified Gemeente Amsterdam panoramas (CC BY 4.0, scripts/landmarks/kinkerstraat-109-brief.md):
 *  - w01-337 (Kinkerstraat, 120.85 m, 2025-06-30): continuous two-storey dark concrete/stone arcade with recessed shopfronts
 *    below and a railed first-floor gallery above (y 0-6.3 m); three upper storeys of dark brown-grey brick with paired/wide
 *    white-framed windows, four deep recessed vertical stair slots, projecting concrete roof canopy fins along the roofline,
 *    and the signature curved cantilevered brick drum bay over 125 (s 53.5-67.3, y 12.1-16.2 m).
 *  - w03-67 (Tollensstraat east end, 20.5 m, 2025-07-31): massive stepped cantilevered concrete balcony decks at storeys 2 & 3
 *    (plus corner balcony at storey 1) with vertical steel bar railings, over powder-blue doors and the Simon Levelt shopfront.
 *  - w02-157 (south courtyard front, 94.8 m, 2025-07-31): brown brick with continuous white horizontal floor bands and wide
 *    white-framed windows.
 */
const src = source as unknown as Src;
const C = {
  brick: 'brick', conc: 'concrete', white: 'stone', frame: 'frame', blue: 'blue', dark: 'dark', roof: 'slate',
  // palette name only (spec materialOverrides): the pavement running in under the block
  paving: 'ochre',
  // palette name only: the dark blue-grey stone of the arcade's two-storey piers
  pier: 'copper',
} as const satisfies Record<string, Col>;

const WIN2: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2};
const WIN3: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 3};
const WIN1: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 1};
const SLOT: OpenOpts = {depth: 1.8, edge: 0.08, frame: C.dark, back: C.dark, cols: 1};
const GALLERY: OpenOpts = {depth: 1.6, edge: 0.08, frame: C.dark, back: C.dark, cols: 2};

/** Curved cantilevered brick drum bay over Kinkerstraat 125 (s0..s1, projecting `proj` m, y0..y1). */
function curvedDrum(b: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, proj: number) {
  const segs = 6, cx = (s0 + s1) / 2, rx = (s1 - s0) / 2;
  const pts: [number, number][] = Array.from({length: segs + 1}, (_, i) => {
    const ang = Math.PI * (1 - i / segs); // pi..0 so left->right along t
    return [cx + Math.cos(ang) * rx, Math.sin(ang) * proj];
  });
  // Curved concrete soffit slab (y0-0.35..y0)
  const slabQuads: {pts: [number, number, number][]}[] = [];
  const wallQuads: {pts: [number, number, number][]}[] = [];
  const roofQuads: {pts: [number, number, number][]}[] = [];
  const yBot = y0 - 0.35;
  for (let i = 0; i < segs; i++) {
    const [t0, o0] = pts[i], [t1, o1] = pts[i + 1];
    slabQuads.push({pts: [[t0, yBot, o0], [t1, yBot, o1], [t1, y0, o1], [t0, y0, o0]]});
    slabQuads.push({pts: [[cx, yBot, 0], [t1, yBot, o1], [t0, yBot, o0]]});
    wallQuads.push({pts: [[t0, y0, o0], [t1, y0, o1], [t1, y1, o1], [t0, y1, o0]]});
    roofQuads.push({pts: [[cx, y1, 0], [t0, y1, o0], [t1, y1, o1]]});
    // Closed frame + glass boxes anchored flush to each curved facet (zero floating, >= 6 cm depth)
    const dx = t1 - t0, dz = o1 - o0, L = Math.hypot(dx, dz) || 1;
    const ox = F.f.origin[0] + F.f.tangent[0] * t0 + F.f.n[0] * o0;
    const oz = F.f.origin[1] + F.f.tangent[1] * t0 + F.f.n[1] * o0;
    const tx = (F.f.tangent[0] * dx + F.f.n[0] * dz) / L;
    const tz = (F.f.tangent[1] * dx + F.f.n[1] * dz) / L;
    const segF = {origin: [ox, oz] as P2, tangent: [tx, tz] as P2, n: [-tz, tx] as P2};
    const wy0 = y0 + 0.55, wh = Math.min(2.3, y1 - y0 - 1.3), ww = L - 0.95;
    if (i >= 1 && i <= 3 && ww > 0.5) {
      slab(b, segF, L / 2, wy0, ww, wh, 0.08, C.frame, 0);
      slab(b, segF, L / 2, wy0 + 0.1, ww - 0.2, wh - 0.2, 0.06, 'glass', 0.08);
    }
  }
  addPolys(b, F.f, slabQuads, C.conc);
  addPolys(b, F.f, wallQuads, C.brick);
  addPolys(b, F.f, roofQuads, C.roof);
}

// ---- w01-337: Kinkerstraat front (120.85 m) ------------------------------------------------------------------------
const W01_LEN = 120.85;
const SLOTS = [44.5, 60.4, 77.5];
const W01_WINS: Win[] = [];
// A two-storey arcade: the walk below, a gallery above. The shops stand 3 m back behind the piers (every pand's BAG outline steps back
// there; 2025 panoramas), so the mouths are open and the live shop layer fills the set-back front, one bay per pand.
const SETBACK = 3.0;
const SHOP_ENDS = [0.35, 9.9, 22.4, 28.6, 36, 42.3, 48.5, 73.5, 78.7, 84, 89.2, 94.4, 99.6, 120.45];
/** Shops whose letters stand on the gallery's edge beam (2025 panoramas): SSE Telecom, Hoogstins (two panden), vanHaren, KPN, Dorita's and Best Styles;
 *  the others letter their own front. SSE Telecom's stand in its first stretch, left of the pier, not in its widest. */
const ON_BEAM = [9.9, 22.4, 28.6, 48.5, 78.7, 89.2, 99.6];
/** The beam's stretches between the stone piers, seen from the bay between s0 and s1 (metres from its start): the names keep off the piers. */
const clearOf = (s0: number, s1: number): Array<[number, number]> => Array.from({length: NPIERS}, (_, k): [number, number] =>
  [Math.max(s0, k * PIER_PITCH + PIER_HALF + 0.05), Math.min(s1, (k + 1) * PIER_PITCH - PIER_HALF - 0.05)]).filter(([p, q]) => q - p > 1).map(([p, q]) => [+(p - s0).toFixed(2), +(q - s0).toFixed(2)]);
const NBAYS = 24, BPITCH = W01_LEN / NBAYS;
// The stone piers stand 7.55 m apart (2025 panoramas), a thinner concrete post halfway between two on the gallery only.
const NPIERS = 16, PIER_PITCH = W01_LEN / NPIERS, PIER_HALF = 0.4, POST_HALF = 0.2;
for (let k = 0; k < NPIERS; k++) {
  const p = k * PIER_PITCH + PIER_HALF, q = (k + 1) * PIER_PITCH - PIER_HALF, m = (p + q) / 2;
  W01_WINS.push(arcadeMouth(p, q));
  for (const [g0, g1] of [[p, m - POST_HALF], [m + POST_HALF, q]]) W01_WINS.push({s: (g0 + g1) / 2, w: g1 - g0, y: [3.95, 5.9], o: GALLERY, across: true});
}
// Recessed vertical stair slots
for (const s of SLOTS) {
  W01_WINS.push({s, w: 1.85, y: [6.4, 14.3], o: SLOT, across: true});
}
// Three upper storeys of paired/wide white-framed windows
const UPPER_ROWS: [number, number][] = [[6.95, 8.65], [9.8, 11.5], [12.65, 14.35]];
for (let k = 0; k < NBAYS; k++) {
  const s = (k + 0.5) * BPITCH;
  if (SLOTS.some(sl => Math.abs(s - sl) < 2.1)) continue;
  const inDrum = s > 53.5 && s < 67.3;
  // Storeys 2 & 3 (skip top row inside the drum where the drum sits proud)
  W01_WINS.push({s, w: 2.9, y: UPPER_ROWS[0], o: WIN2, across: true});
  W01_WINS.push({s, w: k % 2 === 0 ? 3.2 : 1.75, y: UPPER_ROWS[1], o: k % 2 === 0 ? WIN3 : WIN1, across: true});
  if (!inDrum) {
    W01_WINS.push({s: s - 0.85, w: 1.25, y: UPPER_ROWS[2], o: WIN1, across: true});
    W01_WINS.push({s: s + 0.85, w: 1.25, y: UPPER_ROWS[2], o: WIN1, across: true});
  }
}

const W01: Front = {
  tag: 'w01-337', a: [51.15, -30.51], b: [-60.07, 16.78], n: [-0.3912, -0.9203],
  segs: [{s: [0, W01_LEN], bands: [[6.25, C.conc], [99, C.brick]], wins: W01_WINS}],
  extra: (b, F) => {
    // Concrete gallery slab edge & top arcade cornice beam (closed boxes so zero open boundary loops)
    slab(b, F.f, W01_LEN / 2, 3.5, W01_LEN, 0.4, 0.2, C.conc, 0);
    slab(b, F.f, W01_LEN / 2, 5.95, W01_LEN, 0.4, 0.25, C.conc, 0);
    // Gallery top rail bar along the entire 1st floor (closed box so no open boundary loop)
    slab(b, F.f, W01_LEN / 2, 4.85, W01_LEN - 0.4, 0.08, 0.08, C.dark, 0.02);
    // Signature curved projecting drum bay over Kinkerstraat 125
    curvedDrum(b, F, 53.5, 67.3, 12.15, 16.15, 2.35);
    // Projecting concrete roof canopy fins along the roofline outside the drum
    for (let k = 0; k < NBAYS; k++) {
      const s = (k + 0.5) * BPITCH;
      if (s > 52.0 && s < 68.8) continue;
      slab(b, F.f, s, 14.85, 2.2, 0.16, 1.35, C.conc, 0);
    }
    const front = drawArcade(b, F, {
      s: [0.3, 120.5], setbackM: SETBACK, pierDepthM: 0.7, closed: [true, true],
      piers: Array.from({length: NPIERS - 1}, (_, k): P2 => [(k + 1) * PIER_PITCH - PIER_HALF, (k + 1) * PIER_PITCH + PIER_HALF]),
      columns: [], columnR: 0, columnInM: 0, lampEveryM: PIER_PITCH / 2,
      colours: {back: C.brick, pier: C.pier, soffit: C.conc, floor: C.paving, column: C.conc, lamp: C.frame},
    });
    // the piers' stone facing runs through both storeys, past the gallery's edge beam
    for (let k = 1; k < NPIERS; k++) slab(b, F.f, k * PIER_PITCH, ARCADE_Y[0], PIER_HALF * 2 + 0.02, 5.95 - ARCADE_Y[0], 0.27, C.pier, 0);
    for (let k = 0; k + 1 < SHOP_ENDS.length; k++) {
      const s0 = SHOP_ENDS[k] + 0.12, s1 = SHOP_ENDS[k + 1] - 0.12, main = beamLetters(3.51, 3.89, 0.23, SETBACK, '#999b97').main!;
      faceRetailBay(b, front, s0 - 0.3, s1 - 0.3, [ARCADE_Y[0] + 0.05, 3.35],
        {front: 'w01-337', setbackM: SETBACK, ...(ON_BEAM.includes(SHOP_ENDS[k]) ? {signs: {main: {...main, clearM: SHOP_ENDS[k] === 9.9 ? clearOf(s0, s1).slice(0, 1) : clearOf(s0, s1)}}} : {})});
    }
    flushFaces(b);
  },
};

// ---- w03-67: Tollensstraat east elevation (20.5 m) -----------------------------------------------------------------
const W03_COLS = [1.8, 4.6, 7.6, 10.6, 13.4, 16.4];
const W03_WINS: Win[] = [
  {s: 1.8, w: 2.2, y: [0.1, 2.7], o: {depth: 0.25, edge: 0.07, frame: C.dark, back: C.dark}},
  {s: 4.8, w: 2.4, y: [0.1, 2.7], o: {depth: 0.25, edge: 0.07, frame: C.dark, back: C.dark}},
  door(7.6, 1.0, C.blue, 2.55),
  door(9.3, 1.0, C.blue, 2.55),
  // the Simon Levelt shopfront: open retail bays
  retailBay(12.6, 3.4, [0.1, 2.7]),
  retailBay(17.0, 3.4, [0.1, 2.7]),
  ...W03_COLS.flatMap(s => [[3.9, 5.6], [6.8, 8.5], [9.7, 11.4], [12.6, 14.3]].map(y => ({s, w: 1.95, y: y as [number, number], o: WIN2}))),
];
const W03: Front = {
  tag: 'w03-67', a: [62.99, -10.05], b: [54.95, -28.91], n: [0.9199, -0.3922],
  segs: [{s: [0, 20.5], bands: [[99, C.brick]], wins: W03_WINS}],
  extra: (b, F) => {
    // Stepped cantilevered concrete balcony decks with bar railings
    balcony(b, F, 14.5, 4.8, 1.5, 3.7, {slabT: 0.22, railH: 0.98, slab: C.conc, rail: C.conc});
    for (const y of [6.6, 9.5]) {
      balcony(b, F, 4.0, 3.8, 1.5, y, {slabT: 0.22, railH: 0.98, slab: C.conc, rail: C.conc});
      balcony(b, F, 7.8, 7.2, 2.1, y, {slabT: 0.22, railH: 0.98, slab: C.conc, rail: C.conc});
      balcony(b, F, 15.0, 4.2, 1.5, y, {slabT: 0.22, railH: 0.98, slab: C.conc, rail: C.conc});
    }
  },
};

// ---- w02-157: Rear courtyard front (94.8 m) ------------------------------------------------------------------------
const W02_WINS: Win[] = [];
const W02_N = 18, W02_P = 94.8 / W02_N;
for (let k = 0; k < W02_N; k++) {
  const s = (k + 0.5) * W02_P;
  for (const y of [[1.1, 2.7], [4.1, 5.7], [7.0, 8.6], [9.9, 11.5], [12.8, 14.3]] as [number, number][]) {
    W02_WINS.push({s, w: 3.1, y, o: WIN3, across: true});
  }
}
const W02: Front = {
  tag: 'w02-157', a: [-43.76, 31.47], b: [43.48, -5.64], n: [0.3913, 0.9202],
  segs: [{
    s: [0, 94.8],
    bands: [[3.55, C.brick], [3.85, C.white], [6.45, C.brick], [6.75, C.white], [9.35, C.brick], [9.65, C.white], [12.25, C.brick], [12.55, C.white], [99, C.brick]],
    wins: W02_WINS,
  }],
};

function zone(g: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null {
  if (g.yb > 13.5) return {bands: [[99, C.brick]], rows: []};
  const ys: [number, number][] = [[1.1, 2.7], [4.1, 5.7], [7.0, 8.6], [9.9, 11.5], [12.8, 14.3]].filter(y => y[1] < g.yt - 0.35);
  const wins: Win[] = [];
  if (g.len >= 2.6) {
    const n = Math.max(1, Math.floor((g.len - 0.8) / 3.4));
    const p = (g.len - 0.8) / n;
    for (let k = 0; k < n; k++) {
      const s = 0.4 + (k + 0.5) * p, w = Math.min(2.2, p - 0.7);
      for (const y of ys) wins.push({s, w, y, o: WIN2});
    }
  }
  return {bands: [[99, C.brick]], rows: [], wins};
}

export function buildKinkerstraat109(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {sidesFollowFront: true,
    src, fronts: [W01, W03, W02], wall: C.brick, roof: C.roof, ledge: C.conc, setbackAbove: 15.5,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: g => zone(g),
  });
}
