import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import {type Col, type FR, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, longBand, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import {houseShells, isParty} from './canal-ensemble-kit';
import {gableSeat, scrollNeckGable} from './canal-gables';
import {stoop, stoopFront} from './canal-front-kit';
import source from './kloveniersburgwal-47-55-footprints.json';
import {slimSash} from './canal-monument-row-kit';

/**
 * Kloveniersburgwal 47-55 (monument ensembles pilot, lane mon-kloveniersburgwal-41-20261209): the canal row between the
 * Onkelboerensteeg and the Zandstraat, five BAG panden, four rijksmonuments (387862 K47, 2983 K49, 2985 K53, 2986 K55) and
 * K51 (no monument, the gap between them). BAG addresses per pand: 0 = K49, 1 = K47 (with Onkelboerensteeg 2), 2 = K51,
 * 3 = K53, 4 = K55.
 *
 * Laid out from rectified Gemeente Amsterdam panoramas (CC BY 4.0) read on a metre grid: the frontal winter view across the
 * canal TMX7316010203-002987_pano_0001_000108 (2023-03-06, leaf-off), K55's gable on recording_2025-07-03_03-29-47_03025 (the
 * 2023 view has the canal tree in front of it). t runs along the canal from K47's Onkelboerensteeg corner (south). Register
 * (RCE): K47 "huis (XVIIa) met vierraamsgevel onder rechte lijst met trigliefen (XVIIId)"; K53 "19de-eeuwse witgepleisterde
 * gevel, bekroond door een verhoogd, driehoekig doorbroken fronton met tandlijst en obelisk; de verdiepte vensters op de
 * beneden en tweede verdieping halfrond afgesloten, ... links dubbele ingang met stoep ...; in de top drie oculi".
 *  - K47 (0..11.55): a pale stone ground storey to 6.3 with five tall windows between piers and a brown door under a
 *    mullioned light, two storeys of four windows in brown brick, a white entablature 12.5..14.6 with four attic grilles;
 *  - K49 (11.55..16.9): dark brown brick, a grey ground storey with two doors, three bays on four storeys, a white frieze
 *    with three attic lights (the middle one round-headed) under a raised crest to 17.8;
 *  - K51 (16.9..23.75): red-brown brick over a shopfront and door, three bays on three storeys, three small lights at the
 *    gable foot, a neck gable with white claws and a light in the neck, crown 17.7;
 *  - K53 (23.75..32.84): white stucco, four bays: round-arched ground openings (two doors on the left over the stoop) and
 *    second-floor windows, straight-headed first and third floors, dentil sill courses, a cornice at 15.0 and the raised
 *    pediment to 18.0 with three oculi and an obelisk;
 *  - K55 (32.84..39.15): grey-brown brick, a straight point gable to 17.25 (one roof running back, `across`), the door with a
 *    transom light over its stoop, three bays on three storeys, white plaques between the second-floor windows, two gable
 *    windows with red shutters.
 * Roofs: one per house (`houseShells`). The Onkelboerensteeg side of K47 and the Zandstraat side of K55 have no usable
 * panorama: an inferred sash grid. Not drawn: lamps, the crest carving and the oculus reliefs.
 */
const C = {
  k47: 'brick',
  k49: 'greyBrick',
  k51: 'red',
  k53: 'white',
  k55: 'blue',
  stone: 'stone',
  base: 'concrete',
  frame: 'frame',
  dark: 'dark',
  door: 'ochre',
  shutter: 'bronze',
  slate: 'slate',
  tile: 'copper',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (cols = 2, rows = 2): OpenOpts => ({depth: 0.17, edge: 0.08, bar: 0.05, frame: C.frame, cols, rows, ...slimSash(cols, rows)});
const DOOR = (back: Col = C.dark, transom?: number, cols = 1): OpenOpts =>
  ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: transom === undefined ? [] : [transom], back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const cells = (cols: number[], w: number, ys: [number, number][], o: OpenOpts): Win[] => ys.flatMap(y => cols.map(s => ({s, w, y, o})));
/** a round-arched opening: the head a half circle from y1 - w/2 */
const arched = (s: number, w: number, y: [number, number], o: OpenOpts): Win => ({s, w, y, o, head: {spring: y[1] - w / 2, seg: 6, segmental: true}});

function gableLight(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, out: number, mull = 0) {
  const e = 0.08;
  slab(b, F.f, s, y0 + e, w - 2 * e, y1 - y0 - 2 * e, 0.06, C.dark, out);
  for (const t of [s - w / 2 + e / 2, s + w / 2 - e / 2]) slab(b, F.f, t, y0, e, y1 - y0, 0.1, C.frame, out);
  for (const y of [y0, y1 - e]) slab(b, F.f, s, y, w - 2 * e, e, 0.1, C.frame, out);
  for (let k = 1; k <= mull; k++) slab(b, F.f, s - w / 2 + (w * k) / (mull + 1), y0 + e, 0.06, y1 - y0 - 2 * e, 0.1, C.frame, out);
}

function cutStoops(ring: number[][], a: P2, n: P2, tol = 0.4): number[][] {
  const off = (p: number[]) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1];
  const snapped = ring.filter(p => off(p) < tol).map(p => { const o = off(p); return Math.abs(o) < tol ? [p[0] - n[0] * o, p[1] - n[1] * o] : p; });
  const on = (p: number[]) => Math.abs(off(p)) < 1e-6;
  return snapped.filter((p, i) => !(on(p) && on(snapped[(i + snapped.length - 1) % snapped.length]) && on(snapped[(i + 1) % snapped.length])));
}

export function buildKloveniersburgwal4755(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const feet = raw0.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const A: P2 = [3.98, -14.55];
  const U = norm2(-19.86, 33.74);
  const N: P2 = [-U[1], U[0]];
  const street = {a: A, n: N};
  const rings = raw0.nativeRings.map(r => cutStoops(r, A, N));
  // a gable stands on its house's cut-down front, 0.3 m past the party lines; the roof runs back from it
  const seat = {across: true, acrossOnFront: true, steps: [gableSeat([A[0] + U[0] * 16.6, A[1] + U[1] * 16.6], [A[0] + U[0] * 24.05, A[1] + U[1] * 24.05], 14.3)]};
  const roofs = houseShells(feet, raw0.surfacePand, rings, street, {
    1: {depth: 14, eaves: 14.6, ridge: 15.8, run: 2, rear: 10},
    0: {depth: 12, eaves: 17.1, ridge: 18.4, run: 3, rear: 10},
    2: {depth: 10, eaves: 14.35, ridge: 16.9, rear: 10, ...seat},
    3: {depth: 12, eaves: 15.0, ridge: 18.1, rear: 12.5},
    4: {depth: 99, eaves: 13.15, ridge: 17.25, across: true},
  });
  const partyWall = isParty(roofs.party);
  const src: Src = {...raw0, surfacePand: roofs.pands, surfaces: roofs.surfaces};

  const k53Cols = [24.8, 27.1, 29.2, 31.3];
  const fCanal: Front = {
    tag: 'w03-301',
    a: A,
    b: [A[0] + U[0] * 39.2, A[1] + U[1] * 39.2],
    n: N,
    ownEdge: true, joinSplit: true,
    segs: [
      { // K47: the stone ground storey, four windows on two storeys
        s: [0, 11.55],
        bands: [[6.3, C.base], [99, C.k47]],
        wins: [
          {s: 3.1, w: 1.5, y: [0.2, 2.3], o: DOOR(C.door, undefined, 2)},
          {s: 3.15, w: 1.45, y: [2.9, 4.7], o: SASH(3, 1)},
          ...[1.4, 4.83, 6.6, 8.3, 10.1].map(s => ({s, w: s === 8.3 ? 1.4 : 0.8, y: [1.5, 4.7] as [number, number], o: SASH(1, 3)})),
          ...cells([1.7, 4.33, 6.98, 9.63], 1.65, [[6.6, 8.9], [9.9, 11.9]], SASH(2, 3)),
        ],
      },
      { // K49: grey ground storey with two doors, three bays on four storeys
        s: [11.55, 16.9],
        // the ground storey is cream stucco on a 0.3 m grey plinth: the front door left, a four-leaf glazed double door under the
        // two right bays (recording_2025-07-03_03-29-47_03183, July 2025)
        bands: [[0.3, C.base], [2.6, C.stone], [99, C.k49]],
        wins: [
          {s: 12.5, w: 1.0, y: [0.35, 2.4], o: DOOR(C.dark)},
          {s: 15.05, w: 1.9, y: [0.35, 2.35], o: {depth: 0.22, edge: 0.08, bar: 0.06, frame: C.dark, cols: 4, rows: 4}},
          ...cells([12.5, 14.35, 16.05], 1.05, [[2.9, 5.6], [6.8, 9.3], [10.2, 11.8], [12.8, 14.4]], SASH(2, 2)),
        ],
      },
      { // K51: shopfront and door, three bays on three storeys, the gable foot lights
        s: [16.9, 23.75],
        bands: [[99, C.k51]],
        wins: [
          {s: 19.4, w: 3.3, y: [0.15, 2.6], o: {...SASH(4, 1), depth: 0.2}},
          {s: 22.2, w: 1.15, y: [0.05, 2.6], o: DOOR(C.dark, 2.0)},
          ...cells([18.6, 20.4, 22.1], 1.35, [[3.7, 6.0], [7.1, 9.0], [10.2, 12.1]], SASH(2, 2)),
          ...cells([18.5, 22.3], 0.6, [[12.85, 13.7]], SASH(1, 1)),
          {s: 20.4, w: 1.15, y: [12.85, 14.2], o: SASH(2, 2)},
        ],
      },
      { // K53: white stucco, arched ground and second floors, square first and third
        s: [23.75, 32.84],
        // a dark grey plinth (1.05 m) under the stucco; the two doors stand on one landing (03186)
        bands: [[1.05, C.base], [99, C.k53]],
        wins: [
          ...k53Cols.slice(0, 2).map(s => arched(s, 1.25, [1.1, 3.7], DOOR(C.dark, 1.85))),
          ...k53Cols.slice(2).map(s => arched(s, 1.05, [1.3, 3.7], SASH(2, 2))),
          ...cells(k53Cols, 1.2, [[5.0, 7.1], [11.7, 14.0]], SASH(2, 2)),
          ...k53Cols.map(s => arched(s, 1.2, [8.2, 10.7], SASH(2, 2))),
        ],
      },
      { // K55: door with transom over the stoop, three bays, gable windows
        s: [32.84, 39.2],
        // a hardstone plinth (1.35 m): a cellar light under the landing, a barred souterrain window, the double cellar door with
        // its grilles under the south bay (recording_2025-07-03_03-29-47_03188, July 2025)
        bands: [[1.35, C.base], [99, C.k55]],
        wins: [
          {s: 33.55, w: 0.7, y: [0.2, 1.0], o: SASH(2, 2)},
          {s: 36.2, w: 0.9, y: [0.3, 1.2], o: {...SASH(4, 1), frame: C.dark}},
          {s: 37.95, w: 1.4, y: [0.05, 1.3], o: DOOR(C.dark, undefined, 2)},
          {s: 33.8, w: 1.0, y: [1.45, 3.55], o: DOOR(C.dark)},
          {s: 33.8, w: 1.0, y: [3.65, 5.35], o: SASH(2, 1)},
          ...cells([35.9, 37.85], 1.2, [[2.05, 5.35]], SASH(2, 3)),
          ...cells([33.95, 35.9, 37.85], 1.15, [[6.55, 8.55], [9.75, 11.45]], SASH(2, 2)),
          {s: 35.95, w: 1.2, y: [12.35, 14.05], o: SASH(2, 2)},
          {s: 35.95, w: 0.95, y: [14.75, 15.95], o: SASH(2, 2)},
        ],
      },
    ],
    extra: (tools, F) => {
      // K47: the stone band over the ground storey, the white entablature with four attic grilles and triglyphs
      longBand(tools, F, 0, 11.55, 5.6, 6.3, 0.12, C.base);
      longBand(tools, F, 0, 11.55, 12.5, 14.3, 0.12, C.stone);
      longBand(tools, F, 0, 11.55, 14.3, 14.6, 0.4, C.stone);
      for (const s of [1.7, 4.33, 6.98, 9.63]) gableLight(tools, F, s, 1.3, 12.9, 13.5, 0.12, 4);
      for (const s of [0.4, 3.0, 5.65, 8.3, 11.0]) slab(tools, F.f, s, 13.0, 0.3, 1.3, 0.2, C.stone, 0.12);
      // K49: the white frieze with its attic lights and the raised crest
      longBand(tools, F, 11.55, 16.9, 14.9, 17.1, 0.1, C.stone);
      longBand(tools, F, 11.55, 16.9, 16.95, 17.2, 0.35, C.stone);
      gableLight(tools, F, 12.5, 0.9, 15.4, 16.1, 0.1, 1);
      gableLight(tools, F, 16.05, 0.9, 15.4, 16.1, 0.1, 1);
      gableLight(tools, F, 14.35, 1.0, 15.4, 16.2, 0.1, 1);
      poly(tools, F.f, 14.35, 16.2, Array.from({length: 7}, (_, k) => { const a = Math.PI * k / 6; return [0.5 * Math.cos(a), 0.4 * Math.sin(a)] as [number, number]; }), 0.06, C.dark, 0.12);
      slab(tools, F.f, 14.35, 17.2, 2.2, 0.35, 0.3, C.stone, 0);
      poly(tools, F.f, 14.35, 17.55, [[-0.8, 0], [0.8, 0], [0, 0.3]], 0.3, C.stone, 0);
      // K51: the lintel over the shop, white claws, the neck gable and its light
      longBand(tools, F, 16.9, 23.75, 2.6, 3.0, 0.12, C.stone);
      scrollNeckGable(tools, F.f, {x0: 16.93, x1: 23.72, axis: 20.4, neckHalf: 1.0, shoulderY: 14.4, clawTopY: 16.4, corniceY: 17.0, corniceH: 0.24, corniceHalf: 1.22, apexY: 17.7, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.k51, stone: C.stone, frame: C.frame, footY: 14.3, scroll: 0.3, wingTop: 0.22, crownHalf: 0.72, ledge: true, tympanum: C.k51, crest: {kind: 'palmette', h: 0.4}, lights: [{s: 20.4, w: 1.15, y: [14.42, 15.65], cols: 2, rows: 2, sill: C.stone}]});
      drawHoistBeam(tools, F, 20.4, 16.3, {c: C.stone, hookC: C.dark, hook: {}});
      // K53: the stoop, dentil sill courses, the cornice, the raised pediment with three oculi and the obelisk
      // one landing before both doors with its rail, the flight straight out before the north door (03186)
      stoopFront(tools, F.f, {t: 24.75, w: 1.5, top: 1.05, depth: 1.3, n: 3, stone: C.base, rail: C.slate});
      stoop(tools, F.f, {t0: 25.5, t1: 28.1, top: 1.05, depth: 1.3, flights: [], stone: C.base, rail: C.slate});
      for (const y of [4.75, 8.0, 11.5]) {
        longBand(tools, F, 23.75, 32.84, y, y + 0.15, 0.1, C.stone);
        for (let t = 23.95; t < 32.7; t += 0.4) slab(tools, F.f, t, y - 0.15, 0.16, 0.15, 0.08, C.stone, 0);
      }
      longBand(tools, F, 23.75, 32.84, 14.6, 15.0, 0.4, C.stone);
      slab(tools, F.f, 28.3, 15.0, 9.0, 0.9, 0.2, C.stone, -0.2);
      poly(tools, F.f, 28.3, 15.9, [[-4.5, 0], [4.5, 0], [0, 2.1]], 0.45, C.stone, -0.25);
      for (const s of [25.8, 28.3, 30.8]) {
        const disc = Array.from({length: 12}, (_, k) => { const a = 2 * Math.PI * k / 12; return [0.38 * Math.cos(a), 0.38 + 0.38 * Math.sin(a)] as [number, number]; });
        poly(tools, F.f, s, 15.35, disc, 0.1, C.stone, 0.15);
        poly(tools, F.f, s, 15.45, disc.map(([x, y]) => [x * 0.7, y * 0.7] as [number, number]), 0.06, C.slate, 0.22);
      }
      slab(tools, F.f, 28.3, 18.0, 0.35, 0.7, 0.35, C.stone, -0.2);
      poly(tools, F.f, 28.3, 18.7, [[-0.12, 0], [0.12, 0], [0, 0.5]], 0.2, C.stone, -0.15);
      // K55: the stoop, the white sill and ground cornice, white plaques, the point gable's white edges and red shutters
      // the landing before the door, its flight down south along the front, black rails (03188)
      stoop(tools, F.f, {t0: 32.95, t1: 34.4, top: 1.4, depth: 1.25, flights: [{t: 34.4, dir: 1, n: 4}], stone: C.base, rail: C.slate});
      longBand(tools, F, 32.84, 39.2, 5.6, 5.85, 0.15, C.stone);
      for (const s of [34.9, 36.9]) slab(tools, F.f, s, 9.0, 0.7, 0.35, 0.06, C.stone, 0);
      for (const [s, w, y0, y1] of [[35.95, 1.2, 12.35, 14.05], [35.95, 0.95, 14.75, 15.95]] as [number, number, number, number][]) {
        for (const d of [-1, 1]) slab(tools, F.f, s + d * (w / 2 + 0.3), y0, 0.55, y1 - y0, 0.05, C.shutter, 0);
      }
      const ax = 36.0, half = 3.15, rise = 17.25 - 13.15;
      for (const d of [-1, 1]) {
        const q: [number, number][] = [[d * half, 0], [d * (half + 0.1), 0.2], [0, rise + 0.28], [0, rise]];
        poly(tools, F.f, ax, 13.15, d > 0 ? q : q.slice().reverse(), 0.15, C.stone, 0);
      }
    },
  };

  // the Onkelboerensteeg side of K47 (bearing 22) and the Zandstraat side of K55 (bearing 200): no panorama, an inferred grid
  const AN: P2 = [Math.sin(22 * Math.PI / 180), -Math.cos(22 * Math.PI / 180)], AL: P2 = [4.19, -14.6];
  const ZN: P2 = [Math.sin(200 * Math.PI / 180), -Math.cos(200 * Math.PI / 180)], ZL: P2 = [-15.87, 19.19];
  const onLine = (w: {n: P2; cx: number; cz: number}, n: P2, p: P2) => w.n[0] * n[0] + w.n[1] * n[1] > 0.95 && Math.abs((w.cx - p[0]) * n[0] + (w.cz - p[1]) * n[1]) < 0.5;
  const exposed = (w: {n: P2; cx: number; cz: number}) => onLine(w, AN, AL) || onLine(w, ZN, ZL);
  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (partyWall(w) || !exposed(w) || w.len < 2.5) return null;
    const ys = ([[1.5, 4.0], [5.4, 7.6], [8.8, 11.0], [12.0, 13.8]] as [number, number][]).filter(y => y[0] >= w.yb + 0.3 && y[1] < w.yt - 0.4);
    return {bands: [[99, onLine(w, ZN, ZL) ? C.k55 : C.k47]], rows: ys.map(y => ({y, pitch: 2.6, w: 1.05, o: {...SASH(2), depth: 0.15}}))};
  };

  buildHandBlock(b, {sidesFollowFront: true,
    src: src as never,
    fronts: [fCanal],
    wall: C.k47,
    roof: C.slate,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.k47,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 && Math.max(...s.rings[0].map(p => p[1])) > 15.5 ? C.tile : C.slate),
    zoned: zoneForWall,
    plain: w => partyWall(w) || !exposed(w) || w.len < 2.5,
  });
}
