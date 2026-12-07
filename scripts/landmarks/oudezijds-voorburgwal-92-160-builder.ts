import type {BuildingTools} from './cultural-builders';
import {poly, slab, type Frame} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './oudezijds-voorburgwal-92-160-footprints.json';

/**
 * Oudezijds Voorburgwal 92-160 block opposite Oude Kerk (De Wallen / Oude Kerk e.o.; 6 contiguous panden
 * anchored at Rijksmonument 6127 / BAG 0363100012179013).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of scripts/landmarks/oudezijds-voorburgwal-92-160-brief.md:
 *  - Canal front w01-129 (27.7 m facing SE 129°):
 *     * Left corner (s 0..9.5): warm brown brick 4-storey warehouse;
 *     * Bell-gable canal house (s 9.5..15.1): deep charcoal painted brick, white sandstone bell-gable volutes & crest;
 *     * Middle cafe front (s 15.1..20.5): low charcoal shopfront with cream 6-pane sashes above;
 *     * North-east canal pair (s 20.5..27.7): warm red-brown brick over crisp white timber shopfront pilasters & fascias.
 *  - SW alley w02-207 (green paneled carriage double doors + 4-light fanlight over white beam, brown brick upper).
 *  - NE alley w03-26 (brown brick over white shopfront mullions & dark Grof- & Kunstsmederij fascia signboard).
 */
const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  greenDoor: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const R1: [number, number] = [3.65, 6.00];
const R2: [number, number] = [6.65, 8.75];
const R3: [number, number] = [9.50, 11.40];
const RG: [number, number] = [0.65, 2.95];
const DG: [number, number] = [0.10, 2.80];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [0.95]});
const DOOR = (back: Col = C.dark, h = 2.70): OpenOpts => ({depth: 0.22, edge: 0.08, bar: 0.06, frame: C.frame, bars: [Math.min(2.1, h * 0.72)], back});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

function addBellGable(b: BuildingTools, f: Frame, sCenter: number, yBase: number, halfW: number, height: number) {
  const neckW = halfW * 0.46;
  // Projecting sandstone bell-gable coping scrolls & crest standing proud of the 3DBAG charcoal shell
  poly(b, f, sCenter, yBase, [[-halfW - 0.08, 0], [-neckW, 0], [-neckW, height * 0.44], [-halfW - 0.08, 0.24]], 0.16, C.stone, 0.02);
  poly(b, f, sCenter, yBase, [[neckW, 0], [halfW + 0.08, 0], [halfW + 0.08, 0.24], [neckW, height * 0.44]], 0.16, C.stone, 0.02);
  poly(b, f, sCenter, yBase + height * 0.72, [[-neckW - 0.08, 0], [neckW + 0.08, 0], [neckW, height * 0.22], [0, height * 0.32], [-neckW, height * 0.22]], 0.16, C.stone, 0.02);
  slab(b, f, sCenter, yBase + height * 0.44, Math.min(1.00, neckW * 1.15), Math.min(1.05, height * 0.35), 0.12, C.frame, 0.04);
}

export function buildOudezijdsVoorburgwal92160(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  // Main Oudezijds Voorburgwal canal front w01-129 (27.7 m SE 129°)
  const fW01: Front = {
    tag: 'w01-129',
    a: [3.53, 16.45],
    b: [21.08, -5.00],
    n: norm2(0.775, 0.632),
    ownEdge: true,
    segs: [
      {
        s: [0, 9.46],
        bands: [[99, C.brick]],
        wins: [
          {s: 2.2, w: 1.45, y: DG, o: DOOR(C.dark)},
          {s: 5.0, w: 1.85, y: RG, o: SASH(2)},
          {s: 7.7, w: 1.45, y: RG, o: SASH(2)},
          ...[2.0, 4.8, 7.6].flatMap(s => [R1, R2].map(y => ({s, w: 1.12, y, o: SASH(2)}))),
          ...[2.2, 4.4].map(s => ({s, w: 1.05, y: R3, o: SASH(2)})),
        ],
      },
      {
        s: [9.46, 15.09],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 10.9, w: 1.15, y: DG, o: DOOR(C.dark)},
          {s: 13.4, w: 1.55, y: RG, o: SASH(2)},
          ...[11.1, 13.4].flatMap(s => [R1, R2].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
        ],
      },
      {
        s: [15.09, 20.53],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 17.8, w: 3.60, y: RG, o: {depth: 0.22, edge: 0.08, frame: C.dark, cols: 3}},
          ...[16.4, 19.2].flatMap(s => [R1, R2].map(y => ({s, w: 1.08, y, o: SASH(2)}))),
        ],
      },
      {
        s: [20.53, 27.72],
        bands: [[3.45, C.stone], [99, C.red]],
        wins: [
          {s: 22.0, w: 1.15, y: DG, o: DOOR(C.greenDoor)},
          {s: 24.4, w: 1.85, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.frame, cols: 2}},
          {s: 26.6, w: 1.10, y: DG, o: DOOR(C.greenDoor)},
          ...[21.9, 24.2, 26.2].flatMap(s => [R1, R2].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 20.53, 27.72, 3.35, 3.60, 0.16, C.stone);
      addBellGable(tools, F.f, 12.25, 10.60, 2.15, 3.35);
    },
  };

  // SW alley w02-207 (green carriage doors + white lintel)
  const fW02: Front = {
    tag: 'w02-207',
    a: [-19.37, -5.43],
    b: [-3.53, 2.55],
    n: norm2(-0.450, 0.893),
    ownEdge: true,
    segs: [
      {
        s: [0, 9.0],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 2.5, w: 3.10, y: [0.10, 2.45], o: {depth: 0.22, edge: 0.08, frame: C.frame, cols: 2, back: C.greenDoor}},
          {s: 2.5, w: 3.10, y: [2.65, 3.30], o: {depth: 0.14, edge: 0.05, frame: C.frame, cols: 4}},
          {s: 6.4, w: 1.85, y: RG, o: SASH(2)},
          ...[1.8, 4.4, 6.8].flatMap(s => [R1, R2].map(y => ({s, w: 1.12, y, o: SASH(2)}))),
        ],
      },
      {
        s: [9.0, 17.74],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 11.2, w: 1.15, y: DG, o: DOOR(C.greenDoor)},
          {s: 14.5, w: 1.75, y: RG, o: SASH(2)},
          ...[10.6, 13.0, 15.6].flatMap(s => [R1, R2].map(y => ({s, w: 1.12, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => longBand(tools, F, 0, 17.74, 3.35, 3.60, 0.16, C.stone),
  };

  // NE alley w03-26 (smith shopfront & black signboard)
  const fW03: Front = {
    tag: 'w03-26',
    a: [13.08, 4.77],
    b: [-0.57, -2.30],
    n: norm2(0.460, -0.888),
    ownEdge: true,
    segs: [{
      s: [0, 15.37],
      bands: [[3.45, C.stone], [99, C.brick]],
      wins: [
        {s: 3.0, w: 2.80, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.frame, cols: 3}},
        {s: 7.5, w: 1.25, y: DG, o: DOOR(C.greenDoor)},
        {s: 11.5, w: 2.40, y: RG, o: {depth: 0.20, edge: 0.08, frame: C.frame, cols: 2}},
        ...[2.2, 5.2, 8.2, 11.2, 13.6].flatMap(s => [R1, R2].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => {
      longBand(tools, F, 0, 15.37, 3.35, 3.60, 0.16, C.stone);
      slab(tools, F.f, 3.0, 3.72, 4.4, 0.44, 0.08, C.dark, 0.06);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 3.6 || w.yt - w.yb < 3.4;

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows = [R1, ...(w.yt > 9.4 ? [R2] : []), ...(w.yt > 12.6 ? [R3] : [])];
    return {
      bands: w.yt < 8.5 ? [[2.2, C.stone], [99, C.brick]] : [[99, C.brick]],
      rows: rows.map(y => ({y, pitch: 2.7, w: 1.02, o: {...SASH(2), depth: 0.10}})),
    };
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fW01, fW02, fW03],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.15, edge: 0.07, frame: C.frame},
    roofFor: s => {
      const mY = Math.max(...s.rings[0].map(p => p[1]));
      return roofSlope(s) > 12 ? (mY < 17.5 ? C.tile : C.flatRoof) : C.flatRoof;
    },
    shellWallFor: s => {
      const xs = s.rings[0].map(p => p[0]), zs = s.rings[0].map(p => p[2]);
      const cx = xs.reduce((a, v) => a + v, 0) / xs.length, cz = zs.reduce((a, v) => a + v, 0) / zs.length;
      return cx > 8.5 && cz > 3.5 && cz < 10.5 ? C.charcoal : C.brick;
    },
    zoned: zoneForWall,
    plain: isPlain,
  });
}
