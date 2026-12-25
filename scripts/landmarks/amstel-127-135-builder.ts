import type {BuildingTools} from './cultural-builders';
import {slab, poly} from './nearbar-kit';
import {type Col, type OpenOpts, type FR} from './modern-front-kit';
import {buildHandBlock, drawHoistBeam, mergeGableHalves, flushFront, retailBay, ribbon, roofSlope, squareFrontTops, type Front, type FrontTop, type P2, type Win} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {cornice, weldTJunctions} from './canal-front-kit';
import {scrollNeckGable} from './canal-gables';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {houseShells} from './canal-ensemble-kit';
import source from './amstel-127-135-footprints.json';

/**
 * Amstel 127-135, the riverfront block between Carré and the side-street corner (six BAG pands, anchor 0363100012182166).
 *
 * Re-read on 2026-12-09 (lane rereview-ens-b) from rectified Gemeente Amsterdam panoramas (CC BY 4.0) cut per 13.6 m chord
 * from the least oblique panorama (recording_2025-06-19_04-38-42_00282 / 00285 / 00288 / 00290 on the Amstel,
 * TMX7316010203-002544_pano_0000_002288 / 002291 and recording_2025-06-19_04-38-42_00307 on the rear lane,
 * TMX7316010203-002544_pano_0000_002269 / 002271 and b_20250130_1255_Track03_Sphere_00001 on the side street), every position
 * anchored on the BAG pand lines along the front:
 *  - Amstel front (s from the Carré end): 127 (0-4.18) a neck gable, two bays, raised ground floor over a stoop; 129
 *    (4.18-8.29) a cornice front with a white crest; 131 and 133 (8.29-13.97, 13.98-19.68) five-storey cornice houses, three
 *    bays each, arched front doors, one heavy white cornice; the Intercodam (19.68-30.94) black brick with white string
 *    courses, relieving arches, a dentil frieze and the turret over its own door; the 1950s white flats (30.94-53.58),
 *    four storeys over shop glass, three stacks of balconies with solid fronts and bar railings at the sides.
 *  - Rear lane: the flats' back (balcony stack, wide and narrow windows) and the Intercodam warehouse, nine bays of
 *    segment-headed windows over carriage arches, a stair window over its door.
 *  - Side street: the flats' long side, glass ground floor, a balcony stack, two wide bays and four two-light windows.
 * Shops (live retail, 2D sweep 2026-12-17): the flats' two Amstel shop fronts are open retail bays; 133's basement shop
 * windows (1.6 m, under the retail contract's 1.8 m bay) and the Intercodam's arched ground-floor lights stay glazed.
 * The north walls stand against Carré and are seen from no street: plain. The previous build's red doors there, the rule
 * grid and 3DBAG's triangle gables over the cornice houses are gone.
 */
const C = {
  brick: 'brick',
  charcoal: 'greyBrick',
  render: 'pink',
  stone: 'stone',
  plinth: 'blue',
  balc: 'concrete',
  loggia: 'green',
  frame: 'frame',
  dark: 'dark',
  beam: 'bronze',
  tile: 'red',
  greyTile: 'white',
  flatRoof: 'slate',
  rail: 'copper',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (h: number, cols = 2): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.05, frame: C.frame, cols, bars: [h * 0.58]});
const DOOR = (back: Col = C.dark): OpenOpts => ({depth: 0.24, edge: 0.07, bar: 0.05, frame: C.frame, back});
const GLASS = (cols = 2): OpenOpts => ({depth: 0.2, edge: 0.06, bar: 0.05, frame: C.frame, cols});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const sash = (s: number, w: number, y: [number, number], cols = 2): Win => ({s, w, y, o: SASH(y[1] - y[0], cols)});
const RIB = {frame: C.frame, depth: 0.2, edge: 0.06};

/** Storey floors of the 1950s flats (3DBAG eaves 15.4 m; the photo's slab lines scaled to it). */
const FL = [3.53, 6.49, 9.45, 12.4];

/** A cantilevered balcony: floor slab, solid front, bar railings on the sides (the photo's balconies). */
function balcony(b: BuildingTools, F: FR, t: number, w: number, y: number, depth: number) {
  slab(b, F.f, t, y - 0.24, w, 0.24, depth + 0.2, C.balc, -0.2);
  slab(b, F.f, t, y, w, 1.05, 0.12, C.balc, depth - 0.12);
  for (const side of [-1, 1]) {
    const ts = t + side * (w / 2 - 0.03);
    slab(b, F.f, ts, y + 1.0, 0.05, 0.05, depth - 0.12, C.rail, 0);
    for (let k = 1; k * 0.3 < depth - 0.15; k++) slab(b, F.f, ts, y, 0.03, 1.0, 0.03, C.rail, k * 0.3 - 0.015);
  }
}

/** A white door case: two jambs and a head round an opening s +- w/2, y0..y1 (a frame, never a panel over the door). */
function doorCase(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, jamb = 0.2) {
  for (const side of [-1, 1]) slab(b, F.f, s + side * (w / 2 + jamb / 2), y0, jamb, y1 - y0, 0.08, C.stone, -0.02);
  slab(b, F.f, s, y1, w + 2 * jamb, 0.25, 0.1, C.stone, -0.02);
}

/** An inverted-V coping band over a gable W wide and H high, `c` thick (outline in the wall frame, foot at y = 0). */
const rakeBand = (W: number, H: number, c: number): [number, number][] =>
  [[-W / 2, 0], [0, H], [W / 2, 0], [W / 2 - c * 1.4, 0], [0, H - c * 1.4], [-W / 2 + c * 1.4, 0]];

export function buildAmstel127135(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  // Carré's flue behind no. 127 rises to 19.3 m in 3DBAG: capped at a chimney's height
  const capped = raw0.surfaces.map((f, i) => (raw0.surfacePand[i] === 0 ? {...f, rings: f.rings.map(r => r.map(p => (p[1] > 12.3 && p[2] < -14 ? [p[0], 12.3, p[2]] : p)))} : f));
  const dd = dropDoubledWalls(capped, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const AMSTEL = {a: [-17.01, -12.25] as P2, b: [-1.52, 39.04] as P2};
  // the gable shoulder and cornice lines read off the photo, in place of 3DBAG's triangle-topped fronts
  const TOPS: FrontTop[] = [{s0: 0, s1: 4.18, top: 10.5, lift: true}, {s0: 4.18, s1: 8.29, top: 11.8, lift: true}, {s0: 8.29, s1: 19.68, top: 16.9, lift: true}];
  // and 131-133's roofs, whose 3DBAG hips start up to 2 m behind the front, start at the cornice top
  const sq = feet.map(f => squareFrontTops(f.type === 'RoofSurface' ? squareFrontTops([f], AMSTEL, [TOPS[2]], 2.0) : [f], AMSTEL, TOPS, 0.6))
    // the Intercodam's 3DBAG pieces stand a few cm in and out of each other: one plane, so its courses never sit on a proud piece
    .map(l => flushFront(l, AMSTEL, 19.68, 30.94, 0.12));
  const pands0 = dd.pands ?? raw0.surfacePand;
  const mg = mergeGableHalves(sq.flat() as never, sq.flatMap((l, i) => l.map(() => pands0[i])));
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  // the gallery card read 3DBAG's roof shards over 127-133 and the Intercodam as a heap with dark wells: each house is redrawn
  // whole from its BAG footprint (houseShells), its main body under one saddle with the ridge parallel to the Amstel from its
  // front top (127's gable shoulder, the cornice lines), heights from 3DBAG's ridges; the rear of each lot flat at 3DBAG's
  // height of its back wing (Intercodam: its warehouse deck). The orthophoto (PDOK Actueel_orthoHR) shows grey tiles on 127-133
  // and red-brown tiles on the Intercodam front.
  // BAG's front corners lie up to 11 cm before and behind the Amstel line: on it, so the courses, arches and plinths laid on
  // the front line sit on the wall (2-3 cm off, they bled through)
  const nA = norm2(-0.96, 0.29);
  const flatFront = raw0.nativeRings.map((r, i) => (i > 4 ? r : r.map(p => {
    const e = (p[0] - AMSTEL.a[0]) * nA[0] + (p[1] - AMSTEL.a[1]) * nA[1];
    return Math.abs(e) < 0.2 ? [p[0] - nA[0] * e, p[1] - nA[1] * e] : p;
  })));
  const houses = houseShells(snapAcrossPands(split.flat() as never, pandOf) as unknown as Surface[], pandOf, flatFront, {a: AMSTEL.a, n: norm2(-0.96, 0.29)}, {
    0: {depth: 10.6, eaves: 10.5, ridge: 12.3, backEaves: 10.5, rear: 5.5},
    1: {depth: 11.0, eaves: 11.8, ridge: 12.4, backEaves: 10.4, rear: 5.4},
    2: {depth: 11.5, eaves: 16.9, ridge: 17.3, backEaves: 13.5, rear: 6.5},
    3: {depth: 11.5, eaves: 16.9, ridge: 17.3, backEaves: 13.5, rear: 11.3},
    4: {depth: 8.1, eaves: 12.2, ridge: 16.25, rear: 12.2},
  });
  const src: Src = {...raw0, surfacePand: houses.pands, surfaces: weldTJunctions(houses.surfaces as never) as never};

  // ---- Amstel front ---------------------------------------------------------------------------------------------------
  const R1: [number, number] = [5.8, 7.9], R2: [number, number] = [8.6, 10.1];
  const H1: [number, number] = [3.1, 5.7], H2: [number, number] = [6.6, 8.6], H3: [number, number] = [9.5, 11.5], H4: [number, number] = [12.1, 13.7];
  const ICOLS = [21.0, 23.0, 25.0, 27.05], TURRET = 29.6;
  const fAmstel: Front = {
    tag: 'w01-253',
    a: AMSTEL.a,
    b: AMSTEL.b,
    n: norm2(-0.96, 0.29),
    ownEdge: true,
    segs: [
      // 127: neck gable, raised ground floor
      {s: [0, 4.18], bands: [[1.9, C.plinth], [99, C.charcoal]], wins: [
        sash(1.3, 1.75, [2.9, 5.2], 2), {s: 3.35, w: 1.0, y: [2.2, 4.3], o: DOOR()}, {s: 3.35, w: 1.0, y: [4.4, 5.1], o: GLASS(1)},
        sash(1.1, 1.35, R1), sash(2.95, 1.45, R1),
        sash(0.65, 0.7, R2, 1), sash(1.95, 0.85, R2), sash(3.3, 0.8, R2, 1),
        {s: 2.85, w: 0.85, y: [0.05, 1.7], o: DOOR()},
      ]},
      // 129: cornice front
      {s: [4.18, 8.29], bands: [[1.9, C.plinth], [99, C.brick]], wins: [
        {s: 4.85, w: 0.9, y: [2.2, 4.3], o: DOOR()}, {s: 4.85, w: 0.9, y: [4.4, 5.1], o: GLASS(1)}, sash(6.85, 1.85, [2.9, 5.2], 3),
        sash(5.15, 1.45, R1), sash(7.05, 1.45, R1), sash(5.15, 1.4, R2), sash(7.05, 1.4, R2),
        {s: 4.3, w: 0.75, y: [0.05, 1.7], o: DOOR()}, {s: 6.85, w: 1.6, y: [0.95, 1.85], o: GLASS(2)},
      ]},
      // 131: three bays, arched door left, basement door under the stoop
      {s: [8.29, 13.97], bands: [[2.3, C.plinth], [99, C.brick]], wins: [
        {s: 9.25, w: 1.1, y: [2.5, 4.95], o: DOOR()}, {s: 9.25, w: 1.25, y: [5.05, 5.75], o: GLASS(3)},
        ...[11.05, 12.85].map(s => sash(s, 1.3, H1)),
        ...[9.25, 11.05, 12.85].flatMap(s => [H2, H3, H4].map(y => sash(s, 1.3, y))),
        {s: 9.85, w: 1.15, y: [0.05, 2.1], o: DOOR()},
      ]},
      // 133: three bays, arched door right, basement shop
      {s: [13.98, 19.68], bands: [[99, C.brick]], wins: [
        {s: 18.4, w: 1.1, y: [2.5, 4.95], o: DOOR()}, {s: 18.4, w: 1.25, y: [5.05, 5.75], o: GLASS(3)},
        ...[14.75, 16.6].map(s => sash(s, 1.3, H1)),
        ...[14.75, 16.6, 18.4].flatMap(s => [H2, H3, H4].map(y => sash(s, 1.3, y))),
        ...[14.75, 16.6].map(s => ({s, w: 1.3, y: [0.4, 2.0] as [number, number], o: GLASS(2)})),
      ]},
      // Intercodam: shop windows and two glass doors, five-bay first floor, four bays and the turret window above
      {s: [19.68, 30.94], bands: [[99, C.charcoal]], wins: [
        {s: 21.0, w: 1.1, y: [0.65, 3.15], o: GLASS(1)}, {s: 23.0, w: 1.15, y: [0.1, 3.15], o: GLASS(1)},
        {s: 25.0, w: 1.2, y: [0.1, 3.15], o: GLASS(1)}, {s: 27.05, w: 1.2, y: [0.65, 3.15], o: GLASS(1)},
        {s: TURRET, w: 0.95, y: [0.5, 2.5], o: DOOR()}, {s: TURRET, w: 0.75, y: [2.75, 3.2], o: GLASS(1)},
        ...[...ICOLS, TURRET].map(s => sash(s, 1.15, [4.6, 6.7])),
        ...ICOLS.map(s => sash(s, 1.15, [8.1, 10.2])), sash(TURRET, 0.9, [8.2, 9.3]),
      ]},
      // the flats: glass ground floor and entrances; per storey a door group behind each balcony stack and two window bays
      {s: [30.94, 53.58], bands: [[99, C.render]], wins: [
        {s: 32.75, w: 2.4, y: [0.15, 3.0], o: GLASS(3)},
        retailBay(37.4, 5.8, [0.6, 3.2]),
        {s: 42.15, w: 3.2, y: [0.1, 3.2], o: DOOR()},
        retailBay(48.6, 9.4, [0.6, 3.2]),
        ...FL.flatMap(f => [
          {s: 32.65, w: 2.4, y: [f + 0.3, f + 2.6] as [number, number], o: GLASS(3)},
          {s: 36.5, w: 4.1, y: [f + 0.5, f + 2.75] as [number, number], o: GLASS(3)},
          {s: 40.45, w: 2.4, y: [f + 0.3, f + 2.6] as [number, number], o: GLASS(3)},
          {s: 43.1, w: 1.9, y: [f + 0.5, f + 2.75] as [number, number], o: GLASS(2)},
          {s: 45.75, w: 2.4, y: [f + 0.3, f + 2.6] as [number, number], o: GLASS(3)},
          {s: 49.15, w: 3.7, y: [f + 0.5, f + 2.75] as [number, number], o: GLASS(3)},
        ]),
      ]},
    ],
    extra: (t, F) => {
      // 127: neck gable over the 10.5 m shoulder line, its window in the neck; the stoop shared with 129
      scrollNeckGable(t, F.f, {x0: 0.02, x1: 4.16, axis: 2.05, neckHalf: 0.9, shoulderY: 10.5, clawTopY: 12.3, corniceY: 12.8, corniceH: 0.22, corniceHalf: 1.08, apexY: 13.4, crown: 'segment', thick: 0.45},
        {flush: true, brick: C.charcoal, stone: C.stone, frame: C.frame, scroll: 0.3, wingTop: 0.2, crownHalf: 0.8, ledge: true, tympanum: C.charcoal, crest: {kind: 'palmette', h: 0.4}, lights: [{s: 2.05, w: 0.9, y: [10.62, 11.6], cols: 2, rows: 2, sill: C.stone}]});
      drawHoistBeam(t, F, 2.05, 12.2, {c: C.stone, hookC: C.dark, hook: {}});
      slab(t, F.f, 3.95, 0, 3.3, 2.2, 1.6, C.plinth, -0.1);
      for (let k = 1; k <= 6; k++) for (const side of [-1, 1]) slab(t, F.f, 3.95 + side * (1.65 + 0.15 + 0.3 * (k - 1)), 0, 0.3, 2.2 - k * 0.32, 1.6, C.plinth, -0.1);
      doorCase(t, F, 3.35, 1.0, 2.2, 5.15, 0.14); doorCase(t, F, 4.85, 0.9, 2.2, 5.15, 0.14);
      // 129: cornice and its crest with the hoist beam
      cornice(t, F.f, 4.18, 8.29, 11.0, {h: 0.8, proj: 0.45, col: C.stone});
      poly(t, F.f, 6.15, 11.8, [[-0.8, 0], [0.8, 0], [0.7, 0.8], [0.35, 1.45], [0, 1.65], [-0.35, 1.45], [-0.7, 0.8]], 0.3, C.stone, -0.3);
      slab(t, F.f, 6.15, 12.6, 0.16, 0.16, 1.0, C.beam, -0.3);
      // 131-133: arched door cases and the heavy white cornice over both
      for (const s of [9.25, 18.4]) {
        doorCase(t, F, s, 1.25, 2.5, 5.8, 0.18);
        poly(t, F.f, s, 5.9, [[-0.8, 0], [0.8, 0], [0.6, 0.35], [0, 0.55], [-0.6, 0.35]], 0.12, C.stone, 0);
      }
      slab(t, F.f, 9.6, 0, 2.2, 2.3, 1.3, C.plinth, -0.1);
      cornice(t, F.f, 8.29, 19.68, 15.65, {h: 1.25, proj: 0.8, col: C.stone, returns: 0.3});
      slab(t, F.f, 11.1, 16.5, 0.18, 0.18, 1.3, C.beam, -0.2);
      slab(t, F.f, 16.8, 16.5, 0.18, 0.18, 1.3, C.beam, -0.2);
      for (const [a0, a1] of [[19.7, 22.4], [25.65, 29.0], [30.2, 30.94]]) slab(t, F.f, (a0 + a1) / 2, 0, a1 - a0, 0.6, 0.2, C.plinth, -0.02);
      // Intercodam: sill course, white head blocks, relieving arches, dentil frieze and cornice
      slab(t, F.f, 25.3, 4.3, 11.2, 0.2, 0.12, C.stone, 0);
      for (const s of [...ICOLS, TURRET]) {
        slab(t, F.f, s, 6.75, 1.55, 0.22, 0.1, C.stone, 0);
        slab(t, F.f, s, 4.45, 1.45, 0.12, 0.14, C.stone, 0);
        poly(t, F.f, s, 6.97, [[-0.6, 0], [0.6, 0], [0.42, 0.42], [0, 0.6], [-0.42, 0.42]], 0.05, C.dark, 0);
      }
      for (const s of ICOLS) { slab(t, F.f, s, 10.3, 1.55, 0.22, 0.1, C.stone, 0); slab(t, F.f, s, 7.95, 1.45, 0.12, 0.14, C.stone, 0); }
      for (let k = 0; k < 14; k++) slab(t, F.f, 20.2 + k * 0.6, 11.15, 0.3, 0.45, 0.22, C.stone, 0);
      slab(t, F.f, 24.0, 11.6, 8.7, 0.65, 0.3, C.charcoal, -0.05);
      slab(t, F.f, 24.0, 12.25, 8.9, 0.25, 0.45, C.stone, 0);
      // the turret: door case, the tower over the cornice with its loggia arch, balcony, gable and finial
      doorCase(t, F, TURRET, 0.95, 0.4, 3.25, 0.25);
      poly(t, F.f, TURRET, 3.5, [[-0.8, 0], [0.8, 0], [0.8, 0.25], [0.4, 0.45], [-0.4, 0.45], [-0.8, 0.25]], 0.12, C.stone, 0);
      slab(t, F.f, TURRET, 12.4, 2.69, 2.8, 3.0, C.charcoal, -3.0);
      slab(t, F.f, TURRET, 12.1, 1.7, 0.18, 0.55, C.stone, 0);
      slab(t, F.f, TURRET, 12.28, 1.6, 0.6, 0.3, C.stone, 0.15);
      slab(t, F.f, TURRET, 12.95, 1.3, 1.6, 0.06, C.loggia, 0);
      poly(t, F.f, TURRET, 14.55, [[-0.65, 0], [0.65, 0], [0.46, 0.46], [0, 0.65], [-0.46, 0.46]], 0.06, C.loggia, 0);
      slab(t, F.f, TURRET, 13.3, 0.6, 0.9, 0.08, C.frame, 0.04);
      slab(t, F.f, TURRET, 15.2, 2.85, 0.2, 0.25, C.stone, 0);
      poly(t, F.f, TURRET, 15.4, [[-1.35, 0], [1.35, 0], [0, 1.9]], 3.0, C.charcoal, -3.0);
      poly(t, F.f, TURRET, 15.4, rakeBand(2.95, 2.05, 0.16), 0.2, C.stone, 0);
      slab(t, F.f, TURRET, 17.3, 0.22, 0.5, 0.22, C.stone, -0.11);
      for (const [a0, a1] of [[34.4, 40.4], [43.8, 53.4]]) slab(t, F.f, (a0 + a1) / 2, 0, a1 - a0, 0.55, 0.08, C.charcoal, -0.02);
      // the flats: balcony stacks, slab lines, roof edge
      for (const f of FL) for (const [s, w] of [[32.55, 3.2], [40.45, 3.2], [45.75, 2.9]]) balcony(t, F, s, w, f, 1.45);
      for (const f of FL) slab(t, F.f, 42.25, f - 0.02, 22.6, 0.1, 0.1, C.stone, 0);
      slab(t, F.f, 42.25, 15.2, 22.7, 0.25, 0.3, C.stone, 0);
    },
  };

  // ---- rear lane (s from the flats' end, south to north) ------------------------------------------------------------
  const RCOLS = Array.from({length: 9}, (_, k) => 18.4 + 2.51 * k);
  const fRear: Front = {
    tag: 'w02-74',
    a: [33.70, 28.60],
    b: [22.60, -9.60],
    n: norm2(0.96, -0.29),
    ownEdge: true,
    segs: [
      {s: [0, 12.1], bands: [[99, C.render]], wins: [
        ...ribbon(0.9, 7.8, [0.6, 3.2], 1.9, RIB),
        {s: 9.8, w: 3.0, y: [0.1, 3.2], o: GLASS(3)},
        ...FL.flatMap(f => [
          {s: 2.6, w: 3.4, y: [f + 0.5, f + 2.75] as [number, number], o: GLASS(3)},
          {s: 6.15, w: 2.4, y: [f + 0.3, f + 2.6] as [number, number], o: GLASS(3)},
          {s: 9.8, w: 1.5, y: [f + 0.95, f + 2.1] as [number, number], o: GLASS(2)},
        ]),
      ]},
      {s: [12.1, 39.8], bands: [[99, C.charcoal]], wins: [
        {s: 13.8, w: 1.2, y: [0.1, 3.0], o: DOOR(C.beam)}, {s: 13.8, w: 1.2, y: [3.15, 3.85], o: GLASS(2)},
        {s: 13.8, w: 1.4, y: [7.2, 11.1], o: {...GLASS(3), rows: 4}},
        ...[19.8, 25.2, 28.9, 33.8].map(s => ({s, w: 2.4, y: [0.1, 3.35] as [number, number], o: {...GLASS(4), rows: 3}})),
        ...RCOLS.flatMap(s => [sash(s, 1.3, [4.4, 6.2]), sash(s, 1.3, [7.5, 10.3])]),
      ]},
    ],
    extra: (t, F) => {
      for (const f of FL) balcony(t, F, 6.2, 3.2, f, 1.4);
      slab(t, F.f, 6.05, 15.2, 12.1, 0.25, 0.45, C.stone, -0.15);
      doorCase(t, F, 13.8, 1.2, 0, 3.9, 0.2);
      for (const s of [19.8, 25.2, 28.9, 33.8]) for (const side of [-1, 1]) slab(t, F.f, s + side * 1.4, 0, 0.4, 3.7, 0.1, C.stone, 0);
      for (const s of RCOLS) {
        slab(t, F.f, s, 6.25, 1.6, 0.15, 0.1, C.stone, 0);
        slab(t, F.f, s, 4.25, 1.6, 0.12, 0.12, C.stone, 0);
        for (const side of [-1, 1]) slab(t, F.f, s + side * 0.85, 10.35, 0.3, 0.3, 0.08, C.stone, 0);
      }
      slab(t, F.f, 26.0, 7.3, 27.4, 0.15, 0.25, C.stone, -0.15);
      slab(t, F.f, 26.0, 11.95, 27.6, 0.45, 0.5, C.stone, -0.2);
    },
  };

  // ---- side street (the flats' long side, west to east from the Amstel corner) ----------------------------------------
  const fSideS: Front = {
    tag: 'w03-163',
    a: [-1.44, 39.38],
    b: [33.76, 28.79],
    n: norm2(0.29, 0.96),
    ownEdge: true,
    segs: [{s: [0, 36.7], bands: [[0.6, C.charcoal], [99, C.render]], wins: [
      ...ribbon(0.45, 36.2, [0.7, 3.3], 2.7, RIB),
      ...FL.flatMap(f => [4.55, 7.8, 31.6, 34.8].map(s => ({s, w: 1.9, y: [f + 0.9, f + 2.5] as [number, number], o: GLASS(2)}))),
      ...FL.slice(0, 3).flatMap(f => [
        {s: 15.7, w: 4.4, y: [f + 0.3, f + 2.6] as [number, number], o: GLASS(3)},
        {s: 21.6, w: 5.3, y: [f + 0.5, f + 2.75] as [number, number], o: GLASS(4)},
        {s: 27.7, w: 5.3, y: [f + 0.5, f + 2.75] as [number, number], o: GLASS(4)},
      ]),
    ]}],
    extra: (t, F) => {
      for (const f of FL.slice(0, 3)) balcony(t, F, 15.7, 5.2, f, 1.6);
      slab(t, F.f, 18.35, 12.25, 36.8, 0.25, 0.3, C.stone, 0);
    },
  };
  // the top storey of the side's middle 21.5 m stands 1.83 m back (3DBAG): its windows on their own line
  const back = 1.83, nS = norm2(0.29, 0.96);
  const fSideTop: Front = {
    tag: 'w03-163-top',
    a: [-1.44 - nS[0] * back, 39.38 - nS[1] * back],
    b: [33.76 - nS[0] * back, 28.79 - nS[1] * back],
    n: nS,
    ownEdge: true,
    segs: [{s: [0, 36.7], bands: [[99, C.render]], wins: [
      {s: 15.7, w: 4.4, y: [12.7, 15.0], o: GLASS(3)}, {s: 21.6, w: 5.3, y: [12.9, 15.15], o: GLASS(4)}, {s: 27.7, w: 2.6, y: [12.9, 15.15], o: GLASS(2)},
    ]}],
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fAmstel, fRear, fSideS, fSideTop],
    wall: C.charcoal,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.charcoal,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    wallFor: w => (w.cz > 17.2 ? C.render : w.cz < 1 && w.cx < -2 ? C.brick : C.charcoal),
    roofFor: s => {
      // grey tiles on 127-133's main roofs, red-brown on the Intercodam's front saddle, bitumen on the decks (orthophoto)
      const r = s.rings[0], cx = r.reduce((a, p) => a + p[0], 0) / r.length, cz = r.reduce((a, p) => a + p[2], 0) / r.length;
      const u = norm2(AMSTEL.b[0] - AMSTEL.a[0], AMSTEL.b[1] - AMSTEL.a[1]), ds = [cx - AMSTEL.a[0], cz - AMSTEL.a[1]];
      const along = ds[0] * u[0] + ds[1] * u[1], depth = Math.abs(ds[0] * u[1] - ds[1] * u[0]);
      if (along < 19.68 && depth < 11.6) return C.greyTile;
      return roofSlope(s) > 12 ? C.tile : C.flatRoof;
    },
    plain: () => true,
  });
}
