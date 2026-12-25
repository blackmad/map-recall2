import type {BuildingTools} from './cultural-builders';
import {slab, type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, door, retailBay, shop, type Front, type P2, type Src, type Win, type Zone} from './hand-block-kit';
import source from './kinkerstraat-49-63-footprints.json';

/**
 * Kinkerstraat 49A-63 / Bilderdijkstraat (9 BAG panden, 1886-1893): ornate neo-renaissance & brick-arched commercial row.
 *
 * Measured on rectified Gemeente Amsterdam panoramas (CC BY 4.0, scripts/landmarks/kinkerstraat-49-63-brief.md &
 * docs/images/kinkerstraat/kinker-49-63-sheet.jpg):
 *  - w01-335 (Kinkerstraat, 60.32 m):
 *    - 49A-53A (s 0..31.0 m): brown-red brick neo-renaissance fronts with white stone speklagen, white blocked/sunburst window
 *      heads, stepped/pointed gables at 49A (s 2.5), 51 Chez Rome (s 13.7 pointed, s 20.5 stepped), and 53A (s 28.8 pointed),
 *      plus oxblood-red shopfront pui on 51.
 *    - 55-63 (s 31.0..60.3 m): red-orange brick fronts (55 plain-brick, 57 De Kinker / 59 Hulp GSM / 63 Mensink brick-arched)
 *      with white sill/impost courses, white blocked voussoirs & keystones, bold white bracketed frieze cornice at y 12.7-13.9 m,
 *      and white pediment roof dormers.
 *  - w03-247 (Bilderdijkstraat side return of 63 Mensink, 12.33 m, 2025-07-31): dusty-rose shopfront pui, 4 glazed T-window axes
 *    on the right + 2 blind brick axes on the left, white speklagen, blocked voussoirs, white bracketed frieze cornice, dormer.
 */
const rawSrc = source as unknown as Src;
/** Extend 3DBAG wall feet (< 1.5 m above median datum) down to y = 0 so every shopfront stands on a full street wall. */
const src: Src = {
  ...rawSrc,
  surfaces: rawSrc.surfaces.map(s => {
    if (s.type !== 'WallSurface') return s;
    return {...s, rings: s.rings.map(r => r.map(p => (p[1] < 1.5 ? [p[0], 0, p[2]] : p)))};
  }),
};
const C = {
  brick: 'brick', redBrick: 'ochre', white: 'stone', frame: 'frame',
  oxblood: 'red', rose: 'pink', dark: 'dark', roof: 'slate', black: 'paintBlack',
} as const satisfies Record<string, Col>;

const TWIN: OpenOpts = {depth: 0.18, edge: 0.07, bar: 0.05, frame: C.frame, cols: 2, bars: [1.35]};
const UPPER_YS: [number, number][] = [[4.4, 6.45], [7.4, 9.35], [10.3, 12.15]];

/** Blocked white voussoirs (left springer, keystone, right springer) proud of a window head. */
function blockedHead(b: BuildingTools, F: FR, s: number, w: number, yHead: number) {
  slab(b, F.f, s, yHead + 0.06, 0.24, 0.36, 0.12, C.white, 0);
  slab(b, F.f, s - w / 2 + 0.12, yHead + 0.04, 0.22, 0.26, 0.11, C.white, 0);
  slab(b, F.f, s + w / 2 - 0.12, yHead + 0.04, 0.22, 0.26, 0.11, C.white, 0);
}

/** Stepped or pointed neo-renaissance gable crown standing over the cornice with white coping & attic window. */
function gableCrown(b: BuildingTools, F: FR, c: number, w: number, y0: number, h: number, col: Col, stepped: boolean) {
  const tiers = stepped ? 4 : 5;
  for (let i = 0; i < tiers; i++) {
    const f0 = i / tiers, f1 = (i + 1) / tiers;
    const tw = w * (1 - f0 * 0.78), ty = y0 + f0 * h, th = (f1 - f0) * h;
    slab(b, F.f, c, ty, tw, th, 0.36, col, -0.24);
    slab(b, F.f, c, ty + th - 0.08, tw + 0.14, 0.12, 0.42, C.white, -0.18);
  }
  // White finial block at peak
  slab(b, F.f, c, y0 + h, 0.42, 0.42, 0.4, C.white, -0.24);
  // Small attic window on the lower gable tier
  slab(b, F.f, c, y0 + 0.35, 1.0, 1.3, 0.08, C.white, 0.18);
  slab(b, F.f, c, y0 + 0.45, 0.78, 1.1, 0.06, C.roof, 0.26);
}

/** White pediment roof dormer standing on the roof edge over the cornice. */
function dormer(b: BuildingTools, F: FR, c: number, y0: number) {
  slab(b, F.f, c, y0, 1.6, 1.85, 0.9, C.white, -0.65);
  slab(b, F.f, c, y0 + 1.85, 1.9, 0.22, 1.05, C.white, -0.65);
  slab(b, F.f, c, y0 + 2.07, 1.1, 0.32, 0.95, C.white, -0.65);
  slab(b, F.f, c, y0 + 0.2, 1.05, 1.4, 0.08, C.roof, 0.25);
}

// ---- w01-335: Kinkerstraat 49A-63 (60.32 m) ------------------------------------------------------------------------
// Pand spans: 49A [0.3..9.2], 51 [9.1..22.5], 53 [22.2..26.9], 53A [26.4..31.3],
//             55 [30.7..37.0], 57 [36.5..43.1], 59 [42.7..49.1], 61 [48.7..55.2], 63 [54.8..60.3]
const W01_AXES_LEFT = [
  1.6, 3.6, 5.7, 7.8,               // 49A (4 axes)
  10.3, 12.1, 13.9, 15.7, 17.6, 19.6, 21.4, // 51 Chez Rome (7 axes)
  23.6, 25.5,                       // 53 (2 axes)
  27.8, 29.8,                       // 53A (2 axes)
];
const W01_AXES_RIGHT = [
  32.1, 33.9, 35.7,                 // 55 (3 axes)
  38.0, 39.8, 41.6,                 // 57 De Kinker (3 axes)
  44.1, 45.9, 47.7,                 // 59 Hulp GSM (3 axes)
  50.1, 51.9, 53.7,                 // 61 (3 axes)
  56.1, 57.9, 59.5,                 // 63 Mensink (3 axes)
];

const W01_WINS: Win[] = [
  // Ground shopfronts (per pand, kept inside each pand's own wall piece): open retail bays the live shop layer fills (plan
  // 2026-12-17); 51's three openings keep their measured piers (one business, three bays), the pui bands stay as surrounds
  retailBay(4.7, 7.2, [0.1, 3.35]),
  // bays and the two stair doors read off the 2025 panoramas
  door(10.3, 0.62, C.dark, 2.55),
  retailBay(12.28, 3.36, [0.1, 3.2]),
  retailBay(15.8, 2.12, [0.1, 3.2]),
  retailBay(19.28, 3.36, [0.1, 3.2]),
  door(21.3, 0.62, C.dark, 2.55),
  shop(24.5, 3.6, [0.1, 3.35], C.dark), // 53: dwellings only (BAG woonfunctie, no live shop) keeps its glass
  retailBay(28.8, 3.6, [0.1, 3.35]),
  retailBay(33.9, 5.0, [0.1, 3.35]),
  retailBay(39.8, 5.2, [0.1, 3.35]),
  retailBay(45.9, 5.0, [0.1, 3.35]),
  retailBay(51.9, 5.0, [0.1, 3.35]),
  retailBay(57.6, 4.4, [0.1, 3.35]),
  // Upper T-windows across all 9 pands
  ...W01_AXES_LEFT.flatMap(s => UPPER_YS.map(y => ({s, w: 1.05, y, o: TWIN, across: true}))),
  ...W01_AXES_RIGHT.flatMap(s => UPPER_YS.map(y => ({s, w: 1.05, y, o: TWIN, across: true}))),
];

const W01: Front = {
  tag: 'w01-335', a: [27.73, -20.62], b: [-26.87, 5.03], n: [-0.4252, -0.9051],
  segs: [
    {s: [0, 9.15], bands: [[3.7, C.roof], [99, C.brick]], wins: W01_WINS},
    {s: [9.15, 22.4], bands: [[3.7, C.oxblood], [99, C.brick]], wins: W01_WINS},
    {s: [22.4, 31.0], bands: [[3.7, C.roof], [99, C.brick]], wins: W01_WINS},
    {s: [31.0, 54.9], bands: [[3.7, C.roof], [12.75, C.redBrick], [99, C.white]], wins: W01_WINS},
    {s: [54.9, 60.32], bands: [[3.7, C.black], [12.75, C.redBrick], [99, C.white]], wins: W01_WINS},
  ],
  extra: (b, F) => {
    // White stone speklagen across the neo-renaissance half (49A-53A; 10 cm proud so clear of pand steps)
    for (const y of [4.22, 7.22, 10.12]) slab(b, F.f, 15.5, y, 30.8, 0.12, 0.1, C.white, 0);
    // White sill bands across the brick-arched half (55-63)
    for (const y of [4.22, 7.22, 10.12]) slab(b, F.f, 45.6, y, 29.0, 0.12, 0.1, C.white, 0);
    // Blocked white voussoirs & keystones over every upper window
    for (const s of [...W01_AXES_LEFT, ...W01_AXES_RIGHT]) {
      for (const y of UPPER_YS) blockedHead(b, F, s, 1.05, y[1]);
    }
    // Bold projecting white cornice ledge + brackets across 55-63 (and cornice band across 49A-53A)
    slab(b, F.f, 30.15, 13.7, 60.2, 0.28, 0.35, C.white, 0);
    for (let s = 32.0; s < 60.0; s += 2.2) slab(b, F.f, s, 13.1, 0.18, 0.6, 0.22, C.white, 0);
    // Neo-renaissance gables at 49A, 51 (Chez Rome x2), and 53A
    gableCrown(b, F, 2.6, 4.2, 13.8, 3.1, C.brick, true);
    gableCrown(b, F, 13.9, 4.6, 13.8, 3.4, C.brick, false);
    gableCrown(b, F, 20.4, 4.0, 13.8, 3.0, C.brick, true);
    gableCrown(b, F, 28.8, 4.4, 13.8, 3.2, C.brick, false);
    // White pediment dormers along the roofline
    for (const c of [6.8, 24.5, 33.9, 39.8, 45.9, 51.9, 57.8]) dormer(b, F, c, 14.2);
  },
};

// ---- w03-247: Bilderdijkstraat side return of 63 Bakery Cafe Mensink (12.33 m) -------------------------------------
const W03_GLAZED = [5.1, 7.4, 9.3, 11.1];
const W03_WINS: Win[] = [
  retailBay(3.4, 4.6, [0.1, 3.2]),
  retailBay(8.6, 3.8, [0.1, 3.2]),
  ...W03_GLAZED.flatMap(s => UPPER_YS.map(y => ({s, w: 1.15, y, o: TWIN, across: true}))),
];
const W03: Front = {
  tag: 'w03-247', a: [-26.87, 5.03], b: [-22.12, 16.41], n: [-0.9228, 0.3852],
  segs: [{s: [0, 12.33], bands: [[3.7, C.black], [12.75, C.redBrick], [99, C.white]], wins: W03_WINS}],
  extra: (b, F) => {
    for (const y of [4.35, 7.35, 10.25, 12.2]) slab(b, F.f, 6.16, y, 12.2, 0.12, 0.06, C.white, 0);
    for (const s of [1.2, 3.2, ...W03_GLAZED]) for (const y of UPPER_YS) blockedHead(b, F, s, 1.15, y[1]);
    slab(b, F.f, 6.16, 13.7, 12.2, 0.28, 0.35, C.white, 0);
    for (let s = 1.0; s < 12.0; s += 2.2) slab(b, F.f, s, 13.1, 0.18, 0.6, 0.22, C.white, 0);
    dormer(b, F, 9.3, 13.95);
  },
};

function zone(g: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null {
  if (g.yb > 13.5) return {bands: [[99, C.brick]], rows: []};
  const ys: [number, number][] = [[1.1, 2.7], ...UPPER_YS].filter(y => y[1] < g.yt - 0.35);
  const wins: Win[] = [];
  if (g.len >= 2.2) {
    const n = Math.max(1, Math.floor((g.len - 0.6) / 2.6));
    const p = (g.len - 0.6) / n;
    for (let k = 0; k < n; k++) {
      const s = 0.3 + (k + 0.5) * p, w = Math.min(1.1, p - 0.7);
      for (const y of ys) wins.push({s, w, y, o: TWIN});
    }
  }
  return {bands: [[99, C.brick]], rows: [], wins};
}

export function buildKinkerstraat49_63(_w: number, _d: number, b: BuildingTools) {
  buildHandBlock(b, {
    src, fronts: [W01, W03], wall: C.brick, roof: C.roof, ledge: C.white, setbackAbove: 14.5,
    defaults: {edge: 0.06}, gridDefaults: {edge: 0.06},
    zoned: g => zone(g),
  });
}
