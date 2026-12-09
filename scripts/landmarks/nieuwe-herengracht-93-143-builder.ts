import type {BuildingTools} from './cultural-builders';
import {slab, poly} from './nearbar-kit';
import {type Col, type OpenOpts, type FR} from './modern-front-kit';
import {buildHandBlock, mergeGableHalves, roofSlope, squareFrontTops, type Front, type FrontTop, type P2, type Win} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {cornice, weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import {houseShells} from './canal-ensemble-kit';
import source from './nieuwe-herengracht-93-143-footprints.json';

/**
 * Nieuwe Herengracht 93-143, seven canal houses on the quay (anchor Rijksmonument BAG 0363100012170554).
 *
 * Re-read on 2026-12-09 (lane rereview-ens-b) from rectified Gemeente Amsterdam panoramas (CC BY 4.0) cut per 11.6-13.2 m
 * chord (recording_2025-06-19_04-38-42_02030 / 02036 / 02040 / 02042, TMX7316010203-002541_pano_0000_000984), positions
 * anchored on the BAG pand lines along the quay (s from the south-west end):
 *  - 0-8.11: charcoal three-bay house, white souterrain, white cornice at 12.6 m under a red pantile roof with one dormer;
 *  - 8.11-23.1: broad five-bay brown brick house, white base with basement windows and the door, cornice at 14.4 m, a
 *    tiled roof slope with two pedimented dormers;
 *  - 28.44-41.16: brown brick house over a white stucco base, three bays, the white box bay (erker) on consoles over the
 *    middle bay, white attic with a crest; its low wing to the north-east;
 *  - 41.16-45.99: red brick with white bands (speklagen), three bays, two small lights in a white-topped gable;
 *  - 45.99-57.9: cream stucco house, three wide bays, the carved door case, cornice at 18.3 m, two chimneys;
 *  - 57.9-62.9 and 62.9-67.87: twin brick fronts, three bays each, white attics with Louis XV crests.
 *  - South-west side (Jonas Daniel Meijerplein): the corner's 1960s brick side, shop glass under a white fascia, white
 *    bands, a corner balcony.
 * Rear and party walls face courts and neighbours: plain. The previous build's erker at s 59 (none in the photo) and its
 * inferred window grid are gone.
 */
const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  rose: 'pink',
  cream: 'concrete',
  side: 'bronze',
  stone: 'stone',
  frame: 'frame',
  dark: 'dark',
  ornament: 'green',
  glass: 'glass',
  tile: 'ochre',
  greyTile: 'copper',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const SASH = (h: number, cols = 2): OpenOpts => ({depth: 0.16, edge: 0.07, bar: 0.05, frame: C.frame, cols, bars: [h * 0.58]});
const DOOR = (back: Col = C.dark): OpenOpts => ({depth: 0.24, edge: 0.07, bar: 0.05, frame: C.frame, back});
const GLASS = (cols = 2): OpenOpts => ({depth: 0.2, edge: 0.06, bar: 0.05, frame: C.frame, cols});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };
const sash = (s: number, w: number, y: [number, number], cols = 2): Win => ({s, w, y, o: SASH(y[1] - y[0], cols)});
const grid = (cols: number[], w: number, rows: [number, number][]) => cols.flatMap(s => rows.map(y => sash(s, w, y)));

/** A pedimented roof dormer standing `back` m behind the front, its window facing the canal. */
function dormer(b: BuildingTools, F: FR, s: number, w: number, y0: number, y1: number, back: number) {
  slab(b, F.f, s, y0, w, y1 - y0, 1.4, C.stone, -back - 1.4);
  slab(b, F.f, s, y0 + 0.2, w - 0.5, y1 - y0 - 0.45, 0.04, C.dark, -back);
  poly(b, F.f, s, y1, [[-w / 2 - 0.1, 0], [w / 2 + 0.1, 0], [0, 0.65]], 1.5, C.stone, -back - 1.4);
}
/** A Louis XV attic crest: the white attic band's scrolled top, `w` wide at the base, rising `h` over it. */
const crest = (w: number, h: number): [number, number][] => [[-w / 2, 0], [w / 2, 0], [w * 0.36, h * 0.3], [w * 0.2, h * 0.5], [w * 0.12, h * 0.78], [0, h],
  [-w * 0.12, h * 0.78], [-w * 0.2, h * 0.5], [-w * 0.36, h * 0.3]];

/** The part of a plan ring with lo <= f(p) <= hi (f linear in plan), by Sutherland-Hodgman against each bound. */
function cutRing(ring: number[][], f: (p: number[]) => number, lo: number, hi: number): number[][] {
  const cut = (r: number[][], g: (p: number[]) => number) => r.flatMap((a, k) => {
    const b = r[(k + 1) % r.length], ga = g(a), gb = g(b), out: number[][] = ga >= 0 ? [a] : [];
    if ((ga >= 0) !== (gb >= 0)) { const t = ga / (ga - gb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    return out;
  });
  return cut(cut(ring, p => f(p) - lo), p => hi - f(p));
}

export function buildNieuweHerengracht93143(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const CANAL = {a: [-17.83, 38.24] as P2, b: [28.60, -11.26] as P2};
  // cornice, attic and gable-shoulder lines read off the photo in place of 3DBAG's front tops; the roofs start there
  const TOPS: FrontTop[] = [
    {s0: 0, s1: 8.11, top: 12.6, lift: true}, {s0: 8.11, s1: 23.1, top: 14.4, lift: true},
    {s0: 28.44, s1: 38.2, top: 19.0, lift: true}, {s0: 38.2, s1: 41.16, top: 11.7, lift: true},
    {s0: 45.99, s1: 57.9, top: 18.4, lift: true},
    {s0: 57.9, s1: 67.87, top: 18.1, lift: true},
  ];
  const sq = feet.map(f => squareFrontTops([f], CANAL, TOPS, 0.6));
  const pands0 = dd.pands ?? raw0.surfacePand;
  const mg = mergeGableHalves(sq.flat() as never, sq.flatMap((l, i) => l.map(() => pands0[i])));
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  // the gallery card read 3DBAG's roof shards as a heap with dark wells between them: each house is redrawn whole from its BAG
  // footprint (houseShells), its main body under one roof with the ridge parallel to the canal from its front top (cornice,
  // attic or gable line), the top heights and back eaves from 3DBAG, a flat deck where 3DBAG and the orthophoto (PDOK
  // Actueel_orthoHR) show a flat-topped mansard; the rear of each lot flat. 133-135's low wing (s 38.2-41.16) gets its own
  // footprint (the pand's ring cut at the wing line) so it keeps its own 11.7 m eaves.
  const u = norm2(CANAL.b[0] - CANAL.a[0], CANAL.b[1] - CANAL.a[1]);
  const sOf = (p: number[]) => (p[0] - CANAL.a[0]) * u[0] + (p[1] - CANAL.a[1]) * u[1];
  const rings = [...raw0.nativeRings.map((r, i) => (i === 4 ? cutRing(r, sOf, -1e9, 38.2) : r)), cutRing(raw0.nativeRings[4], sOf, 38.2, 1e9)];
  const houses = houseShells(snapAcrossPands(split.flat() as never, pandOf) as unknown as Surface[], pandOf, rings, {a: CANAL.a, n: norm2(0.729, 0.685)}, {
    6: {depth: 12.5, eaves: 12.6, ridge: 16.3, run: 2.5, backEaves: 12.1, rear: 12.1},
    5: {depth: 14.0, eaves: 14.4, ridge: 17.6, run: 3.0, backEaves: 13.7, rear: 10.6},
    4: {depth: 12.0, eaves: 19.0, ridge: 19.0, run: 3.0, backEaves: 15.8, rear: 11.0},
    7: {depth: 8.5, eaves: 11.7, ridge: 13.0, backEaves: 11.7, rear: 8.3},
    3: {depth: 22.0, eaves: 13.3, ridge: 14.2, run: 3.0, backEaves: 13.0, rear: 8.3},
    2: {depth: 14.5, eaves: 18.4, ridge: 21.8, run: 3.5, backEaves: 15.6, rear: 11.0},
    1: {depth: 13.0, eaves: 18.1, ridge: 18.7, run: 2.0, backEaves: 14.2, rear: 11.5},
    0: {depth: 13.2, eaves: 18.1, ridge: 18.7, run: 2.0, backEaves: 14.0, rear: 14.0},
  });
  const src: Src = {...raw0, surfacePand: houses.pands, surfaces: weldTJunctions(houses.surfaces as never) as never};

  const P5 = [9.7, 12.7, 15.5, 18.5, 21.3], P4 = [29.9, 33.1, 36.3], P3 = [41.85, 43.4, 45.0], P2c = [48.55, 52.15, 55.75];
  const P1 = [58.85, 60.45, 62.05], P0 = [63.85, 65.45, 67.05];
  const TW: [number, number][] = [[6.0, 8.2], [9.0, 11.1], [11.8, 13.7], [14.4, 15.9]];
  const fCanal: Front = {
    tag: 'w01-133',
    a: CANAL.a,
    b: CANAL.b,
    n: norm2(0.729, 0.685),
    ownEdge: true,
    segs: [
      {s: [0, 8.11], bands: [[2.2, C.stone], [99, C.charcoal]], wins: [
        ...grid([1.45, 3.95, 6.4], 1.6, [[6.4, 8.6], [9.3, 10.9]]),
        {s: 1.45, w: 1.1, y: [2.5, 4.9], o: DOOR()}, {s: 1.45, w: 1.1, y: [5.0, 5.4], o: GLASS(1)},
        sash(3.95, 1.6, [2.5, 5.3]), sash(6.4, 1.6, [2.5, 5.3]),
        {s: 0.85, w: 0.9, y: [0.1, 1.7], o: DOOR()}, ...[3.95, 6.4].map(s => ({s, w: 1.4, y: [0.4, 1.7] as [number, number], o: GLASS(2)})),
      ]},
      {s: [8.11, 23.1], bands: [[2.9, C.stone], [99, C.brick]], wins: [
        ...grid(P5, 1.5, [[3.3, 6.6], [7.7, 10.4], [11.2, 13.0]]),
        {s: 15.5, w: 1.2, y: [0.2, 2.6], o: DOOR()},
        ...[9.7, 12.7, 18.5, 21.3].map(s => ({s, w: 1.4, y: [0.5, 2.4] as [number, number], o: GLASS(2)})),
      ]},
      {s: [28.44, 38.2], bands: [[5.9, C.stone], [17.2, C.brick], [99, C.stone]], wins: [
        ...grid(P4, 1.6, [[10.9, 13.2], [14.5, 16.1]]),
        sash(29.9, 1.5, [6.0, 9.5], 3), sash(36.3, 1.6, [6.0, 9.4], 3),
        sash(29.9, 1.5, [2.0, 4.3]), sash(33.1, 1.5, [2.0, 4.2]),
        {s: 36.25, w: 1.6, y: [1.3, 4.1], o: DOOR()},
        ...[29.9, 33.1].map(s => ({s, w: 1.3, y: [0.3, 1.0] as [number, number], o: GLASS(2)})),
      ]},
      {s: [38.2, 41.16], bands: [[5.9, C.stone], [99, C.brick]], wins: [
        sash(39.2, 1.5, [6.05, 9.4], 3), sash(39.2, 1.4, [2.0, 4.1]), {s: 39.2, w: 1.2, y: [0.1, 1.3], o: DOOR()},
      ]},
      {s: [41.16, 45.99], bands: [[4.1, C.stone], [7.3, C.red], [7.6, C.stone], [10.4, C.red], [10.6, C.stone], [11.0, C.red], [11.2, C.stone], [99, C.red]], wins: [
        ...grid(P3, 1.15, [[1.2, 3.3], [4.2, 7.1], [8.3, 10.3]]),
        sash(43.45, 0.7, [11.6, 12.9], 1), sash(45.0, 0.6, [11.6, 12.9], 1),
      ]},
      {s: [45.99, 57.9], bands: [[99, C.cream]], wins: [
        ...grid(P2c, 1.75, [[6.3, 9.6], [10.9, 13.1], [14.2, 15.9]]),
        sash(48.55, 1.75, [2.1, 5.0]), sash(55.75, 1.75, [2.1, 5.0]),
        {s: 52.15, w: 1.4, y: [1.5, 4.1], o: DOOR()}, {s: 52.15, w: 1.4, y: [4.2, 5.0], o: GLASS(3)},
      ]},
      {s: [57.9, 62.9], bands: [[1.9, C.stone], [16.4, C.rose], [99, C.stone]], wins: [
        ...grid(P1, 1.1, TW), ...grid([60.45, 62.05], 1.1, [[2.5, 5.1]]),
        {s: 58.85, w: 1.1, y: [2.3, 4.6], o: DOOR()}, {s: 58.85, w: 1.1, y: [4.7, 5.1], o: GLASS(1)},
        ...P1.map(s => ({s, w: 1.1, y: [0.4, 1.8] as [number, number], o: GLASS(2)})),
      ]},
      {s: [62.9, 67.87], bands: [[1.9, C.stone], [16.4, C.rose], [99, C.stone]], wins: [
        ...grid(P0, 1.1, TW), ...grid([63.85, 65.45], 1.1, [[2.5, 5.1]]),
        {s: 67.05, w: 1.1, y: [2.1, 4.6], o: DOOR()}, {s: 67.05, w: 1.1, y: [4.7, 5.1], o: GLASS(1)},
        ...[63.85, 65.45].map(s => ({s, w: 1.1, y: [0.4, 1.8] as [number, number], o: GLASS(2)})), {s: 67.05, w: 0.9, y: [0.05, 1.8], o: DOOR()},
      ]},
    ],
    extra: (t, F) => {
      // 93: cornice, dormer in the red roof
      cornice(t, F.f, 0, 8.11, 11.7, {h: 0.9, proj: 0.45, col: C.stone});
      dormer(t, F, 3.9, 1.6, 12.7, 14.3, 0.9);
      // the five-bay house: cornice, two pedimented dormers on the slope behind it
      cornice(t, F.f, 8.11, 23.1, 13.6, {h: 0.8, proj: 0.5, col: C.stone});
      for (const s of [12.7, 18.5]) dormer(t, F, s, 1.6, 14.75, 17.1, 0.3);
      // the erker on consoles over the middle bay, the attic's crest
      const e = 33.1;
      for (const side of [-1, 1]) slab(t, F.f, e + side * 1.35, 4.3, 0.3, 0.6, 0.55, C.stone, 0);
      slab(t, F.f, e, 4.9, 3.2, 1.25, 0.7, C.stone, 0);
      slab(t, F.f, e, 5.05, 2.2, 0.9, 0.04, C.ornament, 0.7);
      slab(t, F.f, e, 6.15, 3.0, 3.45, 0.5, C.glass, 0.05);
      for (const k of [-1.5, -0.5, 0.5, 1.5]) slab(t, F.f, e + k, 6.15, 0.12, 3.45, 0.62, C.stone, 0);
      slab(t, F.f, e, 7.95, 3.1, 0.08, 0.62, C.stone, 0);
      slab(t, F.f, e, 9.6, 3.35, 0.5, 0.72, C.stone, 0);
      slab(t, F.f, 33.3, 17.1, 9.76, 0.25, 0.3, C.stone, 0);
      poly(t, F.f, 33.3, 19.0, crest(3.2, 0.8), 0.3, C.stone, -0.3);
      slab(t, F.f, 39.68, 11.0, 2.96, 0.7, 0.35, C.stone, 0);
      // the stoop of the door case on the erker house
      slab(t, F.f, 36.25, 0, 2.4, 1.25, 1.5, C.stone, -0.1);
      // the white gable top over the speklagen front
      poly(t, F.f, 43.58, 13.3, [[-2.41, 0], [2.41, 0], [2.41, 0.3], [1.6, 0.5], [1.0, 0.75], [0.5, 1.0], [0, 1.1], [-0.5, 1.0], [-1.0, 0.75], [-1.6, 0.5], [-2.41, 0.3]], 0.35, C.stone, -0.25);
      // the cream house: carved door case, cornice, chimneys
      for (const side of [-1, 1]) slab(t, F.f, 52.15 + side * 0.95, 1.4, 0.35, 3.7, 0.12, C.cream, 0);
      poly(t, F.f, 52.15, 5.0, [[-1.2, 0], [1.2, 0], [1.0, 0.45], [0.5, 0.75], [0, 0.85], [-0.5, 0.75], [-1.0, 0.45]], 0.18, C.cream, 0);
      slab(t, F.f, 52.15, 0, 2.6, 1.45, 1.4, C.stone, -0.1);
      cornice(t, F.f, 45.99, 57.9, 17.6, {h: 0.75, proj: 0.45, col: C.cream});
      for (const s of [49.4, 53.3]) slab(t, F.f, s, 17.0, 1.2, 4.6, 0.8, C.cream, -1.6);
      // the twin fronts: cornices, white attics with Louis XV crests, the stoop of the left door (the right door's basement door stays clear)
      cornice(t, F.f, 57.9, 67.87, 16.2, {h: 0.45, proj: 0.35, col: C.stone});
      for (const ax of [60.4, 65.39]) poly(t, F.f, ax, 18.1, crest(4.2, 2.1), 0.35, C.stone, -0.35);
      slab(t, F.f, 58.85, 0, 1.5, 2.25, 1.2, C.stone, -0.1);
    },
  };

  // the south-west side on the Jonas Daniel Meijerplein (s from its north-west end)
  const fSW: Front = {
    tag: 'w03-224',
    a: [-38.2, 18.84],
    b: [-17.83, 38.24],
    n: norm2(-0.69, 0.724),
    ownEdge: true,
    segs: [{s: [0, 28.1], bands: [[99, C.side]], wins: [
      // the block runs on to the canal corner in the same storeys (panorama 2025, wall 224/225): shop glass, ribbon lights
      // in the white first-floor band, wide brick-wall windows above
      {s: 19.6, w: 5.6, y: [0.3, 2.95], o: GLASS(3)}, {s: 25.4, w: 4.2, y: [0.3, 2.95], o: GLASS(2)},
      ...[17.8, 21.4, 25.0].map(s => ({s, w: 2.6, y: [4.5, 5.7] as [number, number], o: GLASS(2)})),
      ...[17.8, 21.4, 25.0].flatMap(s => [[6.6, 8.9], [9.6, 11.6]].map(y => ({s, w: 2.8, y: y as [number, number], o: GLASS(2)}))),
      {s: 4.0, w: 6.6, y: [0.3, 2.95], o: GLASS(3)}, {s: 12.2, w: 7.2, y: [0.3, 2.95], o: GLASS(3)},
      ...[10.6, 14.0].map(s => ({s, w: 2.6, y: [4.5, 5.7] as [number, number], o: GLASS(2)})),
      {s: 4.6, w: 5.0, y: [6.5, 8.9], o: GLASS(3)}, ...[10.6, 14.0].map(s => ({s, w: 2.8, y: [6.6, 8.9] as [number, number], o: GLASS(2)})),
      ...[4.6, 10.6, 14.0].map(s => ({s, w: 2.8, y: [9.6, 11.6] as [number, number], o: GLASS(2)})),
    ]}],
    extra: (t, F) => {
      slab(t, F.f, 14.05, 3.0, 28.1, 0.9, 0.5, C.stone, 0);
      for (const s of [8.2, 23.0]) slab(t, F.f, s, 0, 0.6, 3.0, 0.1, C.stone, 0);
      for (const y of [6.0, 9.25]) slab(t, F.f, 14.05, y, 28.1, 0.3, 0.15, C.stone, 0);
      slab(t, F.f, 3.9, 3.9, 7.2, 1.7, 0.9, C.stone, 0);
      for (let k = 0; k <= 24; k++) slab(t, F.f, 0.45 + k * 0.29, 5.6, 0.03, 0.95, 0.03, C.dark, 0.85);
      slab(t, F.f, 3.9, 6.5, 7.2, 0.05, 0.05, C.dark, 0.85);
    },
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fSW],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => {
      if (roofSlope(s) <= 12) return C.flatRoof;
      const r = s.rings[0], cx = r.reduce((a, p) => a + p[0], 0) / r.length, cz = r.reduce((a, p) => a + p[2], 0) / r.length;
      const u = [0.684, -0.729], sAlong = (cx + 17.83) * u[0] + (cz - 38.24) * u[1];
      return sAlong < 8.2 ? C.tile : C.greyTile;
    },
    plain: () => true,
  });
}
