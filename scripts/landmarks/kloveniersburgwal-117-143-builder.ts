import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, longBand, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './kloveniersburgwal-117-143-footprints.json';

/**
 * Kloveniersburgwal 117-143 + Staalstraat corner block (9 contiguous panden anchored at
 * Rijksmonument 3008 / BAG 0363100012171159).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/kloveniersburgwal-117-143-brief.md:
 *  - NW Kloveniersburgwal canal quay (w01-299 + w03-299, 24.5 m):
 *     * Three charcoal greyBrick canal houses s 0..16.4 with crisp white dentil/console cornices,
 *       white attic shutter frieze, souterrains and white portal surrounds;
 *     * SW corner cafe "Cafe de Doelen" s 17.1..24.2: red-brown brick upper bays with white stone
 *       keystones + bracketed white cornice over grey concrete stone pub shopfront and burgundy awning.
 *  - South Staalstraat street frontage:
 *     * w05-187 Cafe de Doelen Staalstraat return (blind lozenge brick bays + burgundy awning);
 *     * w04-186 3-bay charcoal townhouse with arched white door pediment, classical cornice & arched dormer;
 *     * w02-185 Twin charcoal 17c bell gables over Mario Smartshop red fascia & glazed neighbor shop.
 */
const C = {
  brick: 'brick',
  red: 'red',
  charcoal: 'greyBrick',
  stone: 'stone',
  plinth: 'concrete',
  frame: 'frame',
  dark: 'dark',
  walnut: 'bronze',
  tile: 'ochre',
  flatRoof: 'slate',
} as const satisfies Record<string, Col>;

type Surface = {type: string; rings: number[][][]};
type Src = {surfaces: Surface[]; nativeRing: number[][]; nativeRings: number[][][]; surfacePand: number[]; bagId: string; extraBagIds: string[]};

const R1: [number, number] = [3.95, 6.65];
const R2: [number, number] = [7.30, 9.35];
const R3: [number, number] = [10.05, 11.70];
const RG: [number, number] = [1.05, 3.25];
const DG: [number, number] = [1.10, 3.45];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildKloveniersburgwal117143(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.35 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  // Main NW Kloveniersburgwal quay (w01-299 + w03-299)
  const fCanal: Front = {
    tag: 'w01-299',
    a: [-6.65, -15.70],
    b: [-18.53, 5.74],
    n: norm2(-0.875, -0.485),
    ownEdge: true,
    segs: [
      // House A (s 0.1..5.2): high charcoal townhouse with white shutter loft frieze
      {
        s: [0, 5.25],
        bands: [[1.00, C.stone], [99, C.charcoal]],
        wins: [
          {s: 0.90, w: 0.85, y: RG, o: SASH(1)},
          ...[2.45, 3.95].map(s => ({s, w: 0.95, y: RG, o: s < 3 ? DOOR(C.dark) : SASH(2)})),
          ...[0.90, 2.45, 3.95].flatMap(s => [R1, R2, R3].map(y => ({s, w: s < 1.5 ? 0.80 : 0.95, y, o: SASH(2)}))),
        ],
      },
      // House B (s 5.25..9.25): narrow charcoal parlor townhouse (splits 5.64..7.27, 7.27..9.23)
      {
        s: [5.25, 9.25],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 6.45, w: 0.92, y: [0.90, 3.30], o: DOOR(C.dark)},
          {s: 8.25, w: 1.45, y: [0.90, 3.25], o: SASH(2)},
          ...[6.45, 8.25].flatMap(s => [R1, R2, R3].map(y => ({s, w: s > 7 ? 1.25 : 0.90, y, o: SASH(2)}))),
        ],
      },
      // House C (s 9.25..16.41): double charcoal cornice house (splits 9.23..10.69, 10.69..13.01, 13.23..14.65, 14.65..16.41)
      {
        s: [9.25, 16.50],
        bands: [[1.05, C.stone], [99, C.charcoal]],
        wins: [
          {s: 9.95, w: 0.90, y: RG, o: SASH(2)},
          {s: 11.85, w: 1.25, y: RG, o: SASH(2)},
          {s: 13.95, w: 0.95, y: [1.05, 3.40], o: DOOR(C.dark)},
          {s: 15.52, w: 1.00, y: RG, o: SASH(2)},
          ...[9.95, 11.40, 12.40, 13.95, 15.52].flatMap(s => [R1, R2].map(y => ({s, w: 0.78, y, o: SASH(2)}))),
          ...[11.85, 13.95, 15.52].map(s => ({s, w: 0.80, y: R3, o: SASH(2)})),
        ],
      },
      // Cafe de Doelen (s 17.10..24.23): grey stone pub base + rich red brick upper + awning
      {
        s: [17.0, 24.5],
        bands: [[3.65, C.plinth], [99, C.red]],
        wins: [
          {s: 20.00, w: 2.05, y: [0.40, 3.35], o: SHOP(3)},
          {s: 22.90, w: 2.05, y: [0.40, 3.35], o: SHOP(3)},
          ...[17.72, 19.35, 20.65, 22.25, 23.60].flatMap(s =>
            [[4.25, 6.90], [7.55, 9.95], [10.65, 12.65]].map(y => ({s, w: 0.85, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
    ],
    extra: (tools, F) => {
      // Crisp white dentil / console cornices across black-brick houses
      longBand(tools, F, 0.1, 5.20, 12.60, 14.20, 0.24, C.stone);
      slab(tools, F.f, 2.75, 12.80, 0.85, 1.05, 0.28, C.charcoal, 0);
      longBand(tools, F, 5.25, 9.25, 11.95, 13.20, 0.28, C.stone);
      longBand(tools, F, 9.25, 16.45, 12.00, 13.25, 0.28, C.stone);
      // Black iron juliet window guards on R1/R2 of House C
      for (const s of [9.95, 11.40, 12.40, 13.95, 15.52]) {
        for (const y of [4.15, 7.50]) slab(tools, F.f, s, y, 0.80, 0.22, 0.08, C.charcoal, 0);
      }
      // Raised white-edged stoep steps at House A & C entries
      slab(tools, F.f, 2.50, 0, 1.50, 0.95, 1.05, C.plinth, 0);
      slab(tools, F.f, 13.95, 0, 1.45, 1.00, 1.05, C.plinth, 0);
      // Cafe de Doelen burgundy awning canopy, white cornice + central loft dormer + hoist beam
      longBand(tools, F, 17.10, 24.23, 3.55, 3.92, 0.82, C.red);
      longBand(tools, F, 17.10, 24.23, 13.35, 14.30, 0.34, C.stone);
      slab(tools, F.f, 20.65, 14.35, 2.10, 1.85, 0.36, C.stone, 0);
      slab(tools, F.f, 20.65, 14.55, 1.25, 1.25, 0.11, C.charcoal, 0.35);
      slab(tools, F.f, 20.65, 16.35, 0.16, 0.16, 1.05, C.walnut, 0);
    },
  };

  // Cafe de Doelen SW Staalstraat corner return (w05-187)
  const fDoelenS: Front = {
    tag: 'w05-187',
    a: [-18.10, 7.20],
    b: [-10.50, 8.10],
    n: norm2(-0.12, 0.993),
    ownEdge: true,
    segs: [{
      s: [1.8, 7.2],
      bands: [[3.65, C.plinth], [99, C.red]],
      wins: [
        {s: 2.90, w: 1.50, y: [0.40, 3.35], o: SHOP(2)},
        {s: 6.15, w: 1.35, y: [0.40, 3.35], o: SHOP(2)},
        ...[2.90, 6.15].flatMap(s =>
          [[4.25, 6.90], [7.55, 9.95], [10.65, 12.65]].map(y => ({s, w: 1.05, y: y as [number, number], o: SASH(2)})),
        ),
      ],
    }],
    extra: (tools, F) => {
      longBand(tools, F, 1.80, 7.20, 3.55, 3.92, 0.80, C.red);
      longBand(tools, F, 1.80, 7.20, 13.35, 14.30, 0.34, C.stone);
      // Diamond stone lozenge blind bay accent between upper windows (matching w05-187)
      for (const y of [5.4, 8.6, 11.4]) slab(tools, F.f, 4.65, y, 0.36, 0.42, 0.10, C.stone, 0);
    },
  };

  // Staalstraat charcoal classical townhouse (w04-186, single 7.51 m wall)
  const fMidS: Front = {
    tag: 'w04-186',
    a: [-7.68, 8.56],
    b: [-0.21, 9.33],
    n: norm2(-0.103, 0.995),
    ownEdge: true,
    segs: [{
      s: [0, 7.51],
      bands: [[1.05, C.stone], [99, C.charcoal]],
      wins: [
        ...[1.35, 3.55].map(s => ({s, w: 1.25, y: [0.15, 0.85] as [number, number], o: SASH(2)})),
        ...[1.35, 3.55].map(s => ({s, w: 1.35, y: [1.20, 3.50] as [number, number], o: SASH(2)})),
        {s: 5.85, w: 1.20, y: [1.15, 3.65], o: DOOR(C.dark)},
        ...[1.35, 3.55, 5.85].flatMap(s => [[4.25, 6.75], [7.45, 9.55]].map(y => ({s, w: 1.25, y: y as [number, number], o: SASH(2)}))),
      ],
    }],
    extra: (tools, F) => {
      // Deep classical white console cornice + 2 sculpted scroll brackets
      longBand(tools, F, 0, 7.51, 10.45, 11.75, 0.34, C.stone);
      for (const s of [2.50, 4.85]) slab(tools, F.f, s, 9.95, 0.28, 0.65, 0.28, C.stone, 0);
      // Curved doorway pediment + stoep steps + top central arched dormer & hoist beam
      slab(tools, F.f, 5.85, 3.70, 1.55, 0.40, 0.24, C.stone, 0);
      slab(tools, F.f, 5.85, 0, 1.60, 0.95, 0.95, C.plinth, 0);
      slab(tools, F.f, 3.75, 11.78, 1.75, 1.65, 0.35, C.stone, 0);
      slab(tools, F.f, 3.75, 11.95, 1.05, 1.05, 0.11, C.charcoal, 0.34);
      slab(tools, F.f, 3.75, 13.35, 0.16, 0.16, 0.95, C.walnut, 0);
    },
  };

  // Staalstraat Mario Smartshop + twin charcoal bell gables (w02-185, 9.7 m)
  const fEastS: Front = {
    tag: 'w02-185',
    a: [2.30, 9.70],
    b: [12.00, 10.60],
    n: norm2(-0.09, 0.996),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.12],
        bands: [[3.20, C.stone], [99, C.charcoal]],
        wins: [
          {s: 0.92, w: 1.15, y: [0.35, 2.85], o: SHOP(2)},
          {s: 3.15, w: 1.75, y: [0.35, 2.85], o: SHOP(2)},
          {s: 5.25, w: 1.10, y: [0.35, 2.85], o: DOOR(C.dark)},
          ...[0.92, 2.65, 3.80, 5.25].map(s => ({s, w: 0.92, y: [3.65, 5.65] as [number, number], o: SASH(2)})),
        ],
      },
      {
        s: [6.12, 9.61],
        bands: [[3.20, C.stone], [99, C.charcoal]],
        wins: [
          {s: 6.95, w: 0.95, y: [0.35, 2.85], o: DOOR(C.dark)},
          {s: 8.55, w: 1.55, y: [0.35, 2.85], o: SASH(3)},
          ...[7.05, 8.70].map(s => ({s, w: 1.05, y: [3.65, 5.65] as [number, number], o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      // Bright red Mario Smartshop fascia sign strip + white glazed neighbor shop lintel
      longBand(tools, F, 1.90, 4.40, 2.95, 3.45, 0.22, C.red);
      longBand(tools, F, 6.12, 9.55, 2.95, 3.35, 0.22, C.stone);
      // Twin crisp white sandstone bell-gable volutes + curved crest caps & hoist beams above y=6.2..9.8
      for (const sG of [3.50, 7.90]) {
        slab(tools, F.f, sG - 1.15, 6.45, 0.45, 1.85, 0.16, C.stone, 0);
        slab(tools, F.f, sG + 1.15, 6.45, 0.45, 1.85, 0.16, C.stone, 0);
        slab(tools, F.f, sG, 9.25, 1.85, 0.55, 0.20, C.stone, 0);
        slab(tools, F.f, sG, 7.15, 1.15, 1.25, 0.14, C.stone, 0);
        slab(tools, F.f, sG, 7.25, 0.85, 0.95, 0.11, C.charcoal, 0.13);
        slab(tools, F.f, sG, 9.55, 0.14, 0.14, 0.85, C.walnut, 0);
      }
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 3.4 || w.yt - w.yb < 3.4
    || (w.cz < 5.0 && w.n[1] > 0.5)
    || (Math.abs(w.cx) < 8 && Math.abs(w.cz) < 8);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    // w06-118 smooth cream plaster court rear; w07-300/w08-26 charcoal plinth + brown brick low pavilion
    const isCourtPlaster = w.n[0] > 0.7 && w.n[1] > 0.3 && w.cx < 10;
    const isLowPavilion = w.yt < 7.0;
    const rows: Zone['rows'] = isLowPavilion
      ? [{y: [1.10, 3.00], pitch: 2.5, w: 1.25, o: {...SASH(2), depth: 0.16}}]
      : [{y: R1, pitch: 2.6, w: 1.15, o: {...SASH(2), depth: 0.16}}, ...(w.yt > 10.0 ? [{y: R2, pitch: 2.6, w: 1.10, o: {...SASH(2), depth: 0.16}}] : [])];
    return {
      bands: isCourtPlaster
        ? [[1.15, C.charcoal], [99, C.stone]]
        : isLowPavilion
          ? [[1.75, C.charcoal], [2.10, C.stone], [99, C.brick]]
          : [[99, C.brick]],
      rows,
    };
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal, fDoelenS, fMidS, fEastS],
    wall: C.charcoal,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.charcoal,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => {
      const mY = Math.max(...s.rings[0].map(p => p[1]));
      return roofSlope(s) > 12 ? (mY > 15.0 ? C.flatRoof : C.tile) : C.flatRoof;
    },
    zoned: zoneForWall,
    plain: isPlain,
  });
}
