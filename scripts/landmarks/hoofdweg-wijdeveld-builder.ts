import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {at, boxBand, buildHandBlock, longBand, type Front, type P2, type Seg, type Src, type Win, type WallGeom, type Zone} from './hand-block-kit';
import {frontOf, spans} from './hoofdweg-kramer-builder';
import westSource from './hoofdweg-wijdeveld-west-footprints.json';
import oostSource from './hoofdweg-wijdeveld-oost-footprints.json';

/**
 * H.Th. Wijdeveld's 1927 housing on the Hoofdweg, De Baarsjes / Bos en Lommer (gemeentelijk monument 200053, "Hoofdweg
 * 321 t/m 403, 308 t/m 386, Jan van Galenstraat 283-293"; ordekaart objects 14940 and 14941). Lane blocks-west-20261206.
 * Two models, one per side of the street, built from one design so the two rows stay the same:
 *  - hoofdweg-wijdeveld-west: Hoofdweg 321-403 and Jan van Galenstraat 293 (43 panden): the long row, a low link at each
 *    end, the five-storey Jan van Galenstraat corner block with its shops and the staircase tower on the Jan van Galenstraat;
 *  - hoofdweg-wijdeveld-oost: Hoofdweg 308-382 (38 panden): the facing row between two low links.
 * Shells: the 3DBAG LoD2.2 of every pand merged by block-pands-prepare.ts (party walls dropped, heights on one datum).
 *
 * The street fronts, read from rectified elevations of each whole face (block-face intake strips, Gemeente Amsterdam
 * panoramas of 2024-12-06 and 2025-01-14, CC BY 4.0), 40 px/m:
 *  - dark red-brown brick; per 6 m house three two-light windows on each of two storeys (4.0-5.6, 7.05-8.65 m);
 *  - the ground floor in pairs of houses: double teal doors either side of the party wall, wide three-light windows,
 *    grey concrete piers between them;
 *  - a concrete ledge (9.45 m), a tile-hung fascia and the projecting sill of the attic storey: one continuous glazed band
 *    (10.4-12.3 m) of narrow white-framed windows between white posts, running round the rounded row ends;
 *  - over it the steep tiled roof face (3DBAG wall to 15.6 m), with one small pointed zinc vent per house just above it;
 *  - the Jan van Galenstraat corner (Hoofdweg 399-403): shops, a glass band over them, a projecting white window band
 *    round the rounded end, two storeys of windows and a tall blank parapet (16.5 m) with three vents;
 *  - Jan van Galenstraat 293: the 21 m staircase tower, wide windows and a glazed lantern.
 * Garden fronts take the inferred window grid (no panorama).
 */
type Side = 'west' | 'oost';
type Shell = Src & {anchorRD: number[]; bagId: string; extraBagIds: string[]; nativeRings: number[][][]};

const BRICK: Col = 'brick', TILE: Col = 'bronze', WHITE: Col = 'sandstone', FRAME: Col = 'frame', GREY: Col = 'concrete';
const DOOR: Col = 'green', DARK: Col = 'dark', ZINC: Col = 'stone', GLASS: Col = 'glass';

/** The street wall in RD (EPSG:28992), from the viewer's left. */
const RD: Record<Side, [P2, P2]> = {
  west: [[118404.751, 487076.817], [118328.195, 487322.468]],
  oost: [[118368.355, 487311.09], [118437.283, 487089.981]],
};
/** Member indices (block-pands-prepare order = strip order from the viewer's left) of the long row. */
const ROW: Record<Side, [number, number]> = {west: [1, 37], oost: [1, 36]};
/** West: the first member of the Jan van Galenstraat corner block (Hoofdweg 399-403). */
const CORNER_W = [39];

/** The row's colour bands, ground first: brick, the concrete ledge, the tile-hung fascia, the attic sill, the glazed attic, the roof face. */
const ROW_BANDS: [number, Col][] = [[9.45, BRICK], [9.65, GREY], [10.15, TILE], [10.4, GREY], [12.3, WHITE], [99, TILE]];
const STOREYS: [number, number][] = [[4.0, 5.6], [7.05, 8.65]];
const ATTIC: [number, number] = [10.5, 12.2];

const WIN: OpenOpts = {depth: 0.16, frame: FRAME, edge: 0.06, cols: 2, bars: [1.12]};
const ATTIC_WIN: OpenOpts = {depth: 0.14, frame: FRAME, edge: 0.05, cols: 1, bars: [0.65]};
const GROUND_WIN: OpenOpts = {depth: 0.18, frame: FRAME, edge: 0.06, cols: 3, bars: [1.15]};
const DOORS: OpenOpts = {depth: 0.25, frame: FRAME, edge: 0.06, back: DOOR, cols: 2};

/** The ground floor of house i of the row (0 = the first house from the viewer's left): a pair of houses shares its doors
 * across the party wall, so even houses have the window first and the doors at the far end, odd ones the reverse. */
function groundOf(i: number, s0: number, w: number): {wins: Win[]; piers: [number, number][]} {
  const k = w / 6;
  if (i % 2 === 0) return {wins: [{s: s0 + 1.8 * k, w: 2.2, y: [0.8, 2.4], o: GROUND_WIN}, {s: s0 + 4.8 * k, w: 1.7, y: [0.05, 2.25], o: DOORS}],
    piers: [[s0 + 3.45 * k, 0.8], [s0 + w, 0.6]]};
  return {wins: [{s: s0 + 1.2 * k, w: 1.7, y: [0.05, 2.25], o: DOORS}, {s: s0 + 4.2 * k, w: 2.2, y: [0.8, 2.4], o: GROUND_WIN}],
    piers: [[s0 + 2.6 * k, 0.9], [s0 + w, 1.0]]};
}

/** Three windows per storey and five attic lights per 6 m house; a wider link keeps the row's 2 m pitch. */
function upperOf(s0: number, w: number): Win[] {
  const n = Math.max(1, Math.floor((w + 0.8) / 2)), p = w <= 6.2 ? w / n : 2.0, na = Math.max(1, Math.round(w / 1.2)), out: Win[] = [];
  for (let j = 0; j < n; j++) for (const y of STOREYS) out.push({s: s0 + p * (j + 0.5), w: 1.3, y, o: WIN});
  for (let j = 0; j < na; j++) out.push({s: s0 + w * (j + 0.5) / na, w: 0.9, y: ATTIC, o: ATTIC_WIN});
  return out;
}

/** A zinc roof vent: a thin grey flue up the top of the roof face and a small pointed cap, about 1 m over the roof (the
 * 2024-12-06 strip: flue 0.12 m, cap 0.35 m wide and 0.55 m tall, grey zinc, lighter than the tiles). */
function vent(b: BuildingTools, R: FR, s: number, y0: number, y1: number) {
  slab(b, R.f, s, y0, 0.12, y1 - y0, 0.14, ZINC);
  const g = new T.ConeGeometry(0.18, 0.55, 4).rotateY(Math.PI / 4).scale(1, 1, 0.4);
  g.rotateY(Math.atan2(R.f.n[0], R.f.n[1]));
  const p = at(R, s, 0.07, y1 + 0.27);
  g.translate(p[0], p[1], p[2]);
  b.add(g, ZINC as never);
}

/** A small glazed bay (2024-12-06 strip, Hoofdweg 397-399): white sill and head boards, glass on the front and the sides,
 * white corner posts, four mullions and a transom on the front (lane gap-hoofdweg-20261208; before, a plain white box). */
function glazedBay(b: BuildingTools, R: FR, s: number, y: number, w: number, h: number, d: number) {
  const t = 0.17, g0 = y + t, gh = h - 2 * t;
  slab(b, R.f, s, y, w, t, d, WHITE);
  slab(b, R.f, s, y + h - t, w, t, d, WHITE);
  slab(b, R.f, s, g0, w - 0.1, gh, d - 0.06, GLASS);
  for (const e of [-1, 1]) slab(b, R.f, s + e * (w / 2 - 0.05), g0, 0.1, gh, d, WHITE);
  for (let k = 1; k < 5; k++) slab(b, R.f, s - w / 2 + (k * w) / 5, g0, 0.05, gh, 0.06, WHITE, d - 0.07);
  slab(b, R.f, s, g0 + 0.62 * gh, w - 0.1, 0.05, 0.06, WHITE, d - 0.07);
}

function streetFront(side: Side, src: Shell): Front {
  const F = frontOf(RD[side][0], RD[side][1], src);
  const sp = spans(src, F);
  const [r0, r1] = ROW[side];
  const wins: Win[] = [], piers: [number, number][] = [];
  // (Hoofdweg 403's ring runs on round the rounded end past the street front's end: the corner block ends at L)
  const corner = side === 'west' ? [sp[CORNER_W[0]]![0], F.L] as [number, number] : null;
  sp.forEach((s, k) => {
    if (!s) return;
    const [s0, s1] = s, w = s1 - s0;
    if (corner && s0 >= corner[0] - 0.01) return;
    if (side === 'oost' && k === 0) {
      // Hoofdweg 382: a shop with its door at the north end, five first-floor windows
      wins.push({s: 0.8, w: 0.95, y: [0.05, 2.25], o: {...DOORS, cols: 1}}, {s: 5.65, w: 7.3, y: [0.45, 2.55], o: {depth: 0.3, frame: FRAME, edge: 0.08, cols: 4}});
      for (const t of [0.9, 2.8, 4.7, 6.7, 8.6]) wins.push({s: t, w: 1.27, y: STOREYS[0], o: WIN});
      return;
    }
    const g = groundOf(k - r0, s0, Math.min(w, 6.2));
    if (side === 'west' && k === 0) {
      // Hoofdweg 321: the door, then a window kept on the rounded end's wall piece (the lower piece stops at 3.92 m)
      wins.push(g.wins[0], {s: s0 + 4.95, w: 1.9, y: [0.8, 2.4], o: GROUND_WIN});
    } else wins.push(...g.wins);
    if (k >= r0 && k <= r1) piers.push(...g.piers.filter(([t]) => t < (sp[r1]![1] - 0.3)));
    wins.push(...upperOf(s0, w));
  });
  const segs: Seg[] = [{s: [-2, 0], bands: ROW_BANDS, wins: []}];
  const rowEnd = corner ? corner[0] : F.L;
  segs.push({s: [0, rowEnd], bands: ROW_BANDS, wins: wins.filter(w => w.s < rowEnd)});
  if (corner) {
    // the corner block: shops, the glass band over them, the white window band, two storeys of windows, the parapet
    const cw: Win[] = [];
    const shops: [number, number][] = [[238.7, 2.6], [241.6, 2.6], [244.7, 2.6], [247.6, 2.6], [250.8, 2.8], [253.8, 2.8]];
    for (const [t, w] of shops) cw.push({s: t, w, y: [0.15, 2.1], o: {depth: 0.3, frame: DARK, edge: 0.08, cols: 2}});
    cw.push({s: 256.2, w: 1.2, y: [0.05, 2.1], o: {...DOORS, cols: 1}});
    for (const [a, c] of [[237.14, 243.14], [243.14, 249.14], [249.14, 257.1]] as [number, number][]) {
      const top = a >= 249 ? 3.15 : 3.5;
      for (let j = 0; j < 3; j++) cw.push({s: a + (c - a) * (j + 0.5) / 3, w: (c - a) / 3 - 0.3, y: [2.3, top], o: {depth: 0.12, frame: WHITE, edge: 0.06, cols: 4}});
    }
    for (let t = 240.2; t < 256.5; t += 2.0) cw.push({s: t, w: 1.65, y: [4.95, 6.65], o: {...WIN, bars: [1.2]}});
    for (let t = 240.2; t < 253; t += 2.0) cw.push({s: t, w: 1.3, y: [10.95, 12.55], o: WIN});
    for (let t = 242.2; t < 253; t += 2.0) cw.push({s: t, w: 1.3, y: [8.05, 9.6], o: WIN});
    // (the white window band starts past the small bay at the link)
    const band0 = corner[0] + 2.05;
    segs.push({s: [corner[0], band0], bands: [[2.25, BRICK], [3.55, WHITE], [99, BRICK]], wins: cw.filter(w => w.s < band0)});
    segs.push({s: [band0, F.L + 3], bands: [[2.25, BRICK], [3.55, WHITE], [4.85, BRICK], [6.75, WHITE], [99, BRICK]], wins: cw.filter(w => w.s >= band0)});
  }
  const rowS: [number, number] = [sp[r0]![0], sp[r1]![1]];
  return {
    tag: side === 'west' ? 'hoofdweg-73' : 'hoofdweg-253', a: F.a, b: F.b, n: F.n, segs,
    extra: (b: BuildingTools, R: FR) => {
      // the concrete ledge and the attic storey's projecting sill along the long row
      longBand(b, R, rowS[0], rowS[1], 9.45, 9.65, 0.12, GREY);
      longBand(b, R, rowS[0], rowS[1], 10.15, 10.4, 0.22, GREY);
      for (const [t, w] of piers) slab(b, R.f, t, 0, w, 2.9, 0.12, GREY);
      for (let k = r0; k <= r1; k++) { const s = sp[k]; if (s) vent(b, R, s[0] + 0.48 * (s[1] - s[0]), 14.6, 16.0); }
      if (corner) {
        // the projecting window band's head and sill, the parapet's vents
        for (const [y0, y1] of [[4.7, 4.85], [6.75, 6.9]] as [number, number][]) longBand(b, R, corner[0] + 2.05, F.L, y0, y1, 0.55, WHITE);
        for (const t of [240.1, 246.2, 252.4]) vent(b, R, t, 15.6, 16.9);
        // the small glazed bay over Hoofdweg 397-399, the half on the corner block's wall
        glazedBay(b, R, corner[0] + 1.05, 8.0, 1.9, 1.55, 0.8);
      }
    },
  };
}

/** West: the corner block's Jan van Galenstraat end and the staircase tower, in the street front's (s, o) frame. */
function jvgFronts(src: Shell): Front[] {
  const F = frontOf(RD.west[0], RD.west[1], src), u: P2 = [(F.b[0] - F.a[0]) / F.L, (F.b[1] - F.a[1]) / F.L];
  const P = (s: number, o: number): P2 => [F.a[0] + u[0] * s + F.n[0] * o, F.a[1] + u[1] * s + F.n[1] * o];
  // the outward normal is +u (north): the viewer's left is the street side (o = 0), the tangent runs to -o
  const front = (tag: string, s: number, o0: number, o1: number, segs: Seg[]): Front => ({tag, a: P(s, o0), b: P(s, o1), n: u, segs});
  const corner: Win[] = [];
  for (const t of [2.4, 4.4, 6.4, 8.4]) for (const y of [[8.1, 9.65], [11.0, 12.6]] as [number, number][]) corner.push({s: t, w: 1.25, y, o: WIN});
  for (const t of [5.9, 7.9]) corner.push({s: t, w: 1.25, y: [5.0, 6.6], o: WIN}, {s: t, w: 1.6, y: [0.2, 2.1], o: {depth: 0.3, frame: DARK, edge: 0.08, cols: 2}});
  const tower: Win[] = [];
  for (const y of [[2.4, 3.7], [5.25, 6.85], [8.2, 9.7], [11.2, 12.7], [14.2, 15.7]] as [number, number][]) tower.push({s: 3.07, w: 2.9, y, o: {...WIN, cols: 3, bars: [(y[1] - y[0]) * 0.68]}});
  tower.push({s: 3.07, w: 2.5, y: [0.25, 2.1], o: {depth: 0.3, frame: DARK, edge: 0.08, cols: 2}});
  tower.push({s: 3.07, w: 3.3, y: [17.0, 20.3], o: {depth: 0.2, frame: WHITE, edge: 0.08, cols: 6, rows: 5}});
  return [
    front('jvg-343-corner', 255.2, -0.5, -10.4, [{s: [-1, 12], bands: [[99, BRICK]], wins: corner}]),
    front('jvg-343-tower', 261.82, -11.28, -17.42, [{s: [-1, 8], bands: [[99, BRICK]], wins: tower}]),
  ];
}

function build(b: BuildingTools, side: Side, src: Shell) {
  const F = frontOf(RD[side][0], RD[side][1], src), u: P2 = [(F.b[0] - F.a[0]) / F.L, (F.b[1] - F.a[1]) / F.L];
  const fronts = [streetFront(side, src), ...(side === 'west' ? jvgFronts(src) : [])];
  const roofLevel = (w: WallGeom) => w.yb > 12 && w.yt < 16.2;
  // the rounded row ends above the low links: the attic band and the roof face run round, brick below; the band's narrow
  // lights run round too, on a 0.75 m pitch that fits the 1.3-5.4 m 3DBAG facets of the curve (lane gap-hoofdweg-20261208;
  // before, the band's colour only)
  const o = (w: WallGeom) => (w.cx - F.a[0]) * F.n[0] + (w.cz - F.a[1]) * F.n[1];
  const rowEnd = (w: WallGeom): Zone | null => (Math.abs(w.n[0] * u[0] + w.n[1] * u[1]) > 0.9 && w.yt > 13 && w.yt < 16.2 && w.yb < 12 && o(w) > -7
    ? {bands: ROW_BANDS, rows: [{y: ATTIC, pitch: 0.75, w: 0.55, o: {...ATTIC_WIN, edge: 0.04}}]} : null);
  buildHandBlock(b, {
    src, fronts, wall: BRICK, roof: 'slate', ledge: BRICK, setbackAbove: 99,
    storey: 3.05, firstSill: 4.0, gridWin: 1.2, gridDefaults: {depth: 0.15, edge: 0, frame: FRAME},
    // the steps in the roof (the flat top over the steep face, the back slope) are tile, not brick, and take no windows
    wallFor: w => (roofLevel(w) ? TILE : BRICK),
    // and the short side returns of the deeper back annexes (2-3 m, between houses of different depth) stay blank
    plain: w => roofLevel(w) || (w.len < 3 && Math.abs(w.n[0] * u[0] + w.n[1] * u[1]) > 0.9 && o(w) < -10),
    zoned: rowEnd,
  });
}

export function buildHoofdwegWijdeveldWest(b: BuildingTools) { build(b, 'west', westSource as unknown as Shell); }
export function buildHoofdwegWijdeveldOost(b: BuildingTools) { build(b, 'oost', oostSource as unknown as Shell); }
