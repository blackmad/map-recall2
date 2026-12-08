import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {type Col, type OpenOpts} from './modern-front-kit';
import {buildHandBlock, mergeGableHalves, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import {dropDoubledWalls} from './leliman-tugela-builder';
import {weldTJunctions} from './canal-front-kit';
import {snapAcrossPands, splitSteppedWalls} from './multi-pand-shell-prepare';
import source from './geldersekade-2-16-footprints.json';

/**
 * Geldersekade 2-16 & Prins Hendrikkade canal corner ensemble (7 contiguous panden, all 7
 * Rijksmonumenten anchored at BAG 0363100012170907).
 *
 * Read from the rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/geldersekade-2-16-brief.md:
 *  - Prins Hendrikkade NW waterfront (w02-322 + w01-321, 46.7 m):
 *     * East trio with central oculus bell gable (twin round white bullseye frames) over 3-bay brick;
 *     * Twin tall 4-storey brick townhouses + steep brown triangular spout gable;
 *     * 4-bay flat-cornice brown house with wide white roof dormer;
 *     * Historic west brown-brick pakhuis (warehouse) with central stacked loft doors flanked by 3 tiers
 *       of bold red shutters, white street lintel and projecting hoist beam.
 *  - Geldersekade quay turn (w05-108 + w04-109 + w03-108, 57.3 m):
 *     * South pair: charcoal 3-bay townhouse with white doorway surround paired with warm brick house;
 *     * Ship Chandlers Warehouse (#8): white sandstone shop pilasters and fascia frieze under tall sashes;
 *     * North corner houses: brown brick with white balustrade + crisp white plastered Pancakes corner.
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

const R1: [number, number] = [4.05, 6.75];
const R2: [number, number] = [7.45, 9.75];
const R3: [number, number] = [10.40, 12.10];
const RG: [number, number] = [0.75, 3.15];
const DG: [number, number] = [0.40, 3.20];

const SASH = (cols = 2): OpenOpts => ({depth: 0.16, edge: 0.08, bar: 0.05, frame: C.frame, cols, bars: [1.05]});
const DOOR = (back: Col = C.walnut): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, bars: [2.15], back});
const SHOP = (cols = 3): OpenOpts => ({depth: 0.24, edge: 0.08, bar: 0.06, frame: C.frame, cols, bars: [2.15]});
const norm2 = (x: number, z: number): P2 => { const L = Math.hypot(x, z) || 1; return [x / L, z / L]; };

export function buildGeldersekade216(_w: number, _d: number, b: BuildingTools) {
  const raw0 = source as unknown as Src;
  const dd = dropDoubledWalls(raw0.surfaces, raw0.surfacePand);
  const feet = dd.surfaces.map(f => ({...f, rings: f.rings.map(r => r.map(p => (p[1] < 0.55 ? [p[0], 0, p[2]] : p)))}));
  const mg = mergeGableHalves(feet as never, dd.pands);
  const split = mg.surfaces.map(f => splitSteppedWalls([f as never]));
  const pandOf = split.flatMap((l, i) => l.map(() => mg.pands![i]));
  const src: Src = {...raw0, surfacePand: pandOf, surfaces: weldTJunctions(snapAcrossPands(split.flat() as never, pandOf) as never) as never};

  // NW Prins Hendrikkade canal frontage split cleanly across east (f=13.06) and west (f=13.26)
  const fPrinsE: Front = {
    tag: 'w02-322',
    a: [9.08, -23.94],
    b: [-9.11, -9.58],
    n: norm2(-0.62, -0.78),
    ownEdge: true,
    segs: [
      {
        s: [0, 4.55],
        bands: [[3.6, C.plinth], [99, C.brick]],
        wins: [
          {s: 0.85, w: 0.90, y: RG, o: SASH(2)},
          {s: 2.50, w: 0.95, y: RG, o: DOOR(C.dark)},
          ...[0.85, 2.50].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [4.55, 9.01],
        bands: [[3.6, C.stone], [99, C.brick]],
        wins: [
          {s: 5.5, w: 1.05, y: RG, o: SASH(2)},
          {s: 7.4, w: 1.85, y: DG, o: SHOP(3)},
          ...[5.5, 7.0, 8.3].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.92, y, o: SASH(2)}))),
        ],
      },
      {
        s: [9.01, 14.83],
        bands: [[1.05, C.plinth], [99, C.brick]],
        wins: [
          {s: 10.2, w: 1.10, y: [1.15, 3.45], o: SASH(2)},
          {s: 11.9, w: 1.15, y: [1.15, 3.55], o: DOOR(C.dark)},
          {s: 13.7, w: 1.10, y: [1.15, 3.45], o: SASH(2)},
          ...[10.2, 11.9, 13.7].flatMap(s => [R1, R2].map(y => ({s, w: 1.08, y, o: SASH(2)}))),
          ...[10.2, 11.9, 13.7].map(s => ({s, w: 0.98, y: [10.30, 11.90] as [number, number], o: SASH(2)})),
        ],
      },
      {
        s: [15.38, 23.16],
        bands: [[99, C.brick]],
        wins: [
          ...[16.25, 17.55, 18.60, 20.0, 21.55].map(s => ({s, w: 0.85, y: RG, o: SASH(2)})),
          ...[16.25, 17.55, 18.60, 20.0, 21.55].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.82, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // Oculus bell gable crown: twin white circular oculus trims + central loft window & sandstone scrolls (recessed back 18cm into brick)
      for (const sO of [10.15, 13.65]) {
        slab(tools, F.f, sO, 13.35, 0.95, 0.95, 0.34, C.stone, -0.18);
        slab(tools, F.f, sO, 13.52, 0.56, 0.56, 0.12, C.charcoal, 0.15);
      }
      slab(tools, F.f, 11.90, 12.85, 1.35, 1.85, 0.34, C.stone, -0.18);
      slab(tools, F.f, 11.90, 13.05, 0.95, 1.45, 0.12, C.charcoal, 0.15);
      slab(tools, F.f, 11.90, 16.35, 2.50, 0.65, 0.40, C.stone, -0.18);
      slab(tools, F.f, 11.90, 16.75, 0.16, 0.16, 1.05, C.walnut, -0.15);
    },
  };

  const fPrinsW: Front = {
    tag: 'w01-321',
    a: [-9.27, -9.46],
    b: [-27.53, 5.14],
    n: norm2(-0.62, -0.78),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.75],
        bands: [[99, C.brick]],
        wins: [
          ...[1.2, 3.3, 5.4].map(s => ({s, w: 1.15, y: RG, o: SASH(2)})),
          ...[1.2, 3.3, 5.4].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
      {
        s: [7.49, 13.99],
        bands: [[99, C.brick]],
        wins: [
          {s: 8.3, w: 0.95, y: DG, o: DOOR(C.dark)},
          ...[9.9, 11.5, 13.1].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[8.3, 9.9, 11.5, 13.1].flatMap(s =>
            [[3.90, 6.45], [7.20, 9.25]].map(y => ({s, w: 0.95, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
      {
        s: [15.70, 23.33],
        bands: [[3.50, C.stone], [99, C.brick]],
        wins: [
          {s: 17.2, w: 2.20, y: DG, o: SHOP(3)},
          {s: 21.0, w: 2.80, y: DG, o: SHOP(3)},
          ...[17.2, 21.0].flatMap(s =>
            [[4.10, 6.20], [6.90, 8.75]].map(y => ({s, w: 1.30, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
    ],
    extra: (tools, F) => {
      // Center flat cornice & wide white roof dormer (s 7.5..14.0)
      slab(tools, F.f, 10.74, 10.65, 6.50, 0.80, 0.46, C.stone, -0.18);
      slab(tools, F.f, 10.74, 11.55, 3.60, 1.75, 0.65, C.stone, -0.20);
      slab(tools, F.f, 10.74, 11.80, 2.85, 1.20, 0.12, C.charcoal, 0.44);
      // Pakhuis warehouse (s 15.7..23.3): white street beam, bold red shutters flanking central loft shutters
      slab(tools, F.f, 19.50, 3.25, 7.60, 0.45, 0.40, C.stone, -0.18);
      for (const ySh of [4.15, 6.85, 9.45]) {
        slab(tools, F.f, 18.00, ySh, 0.72, 1.90, 0.34, C.red, -0.18);
        slab(tools, F.f, 20.60, ySh, 0.72, 1.90, 0.34, C.red, -0.18);
        slab(tools, F.f, 19.30, ySh, 1.25, 1.95, 0.34, C.stone, -0.18);
        slab(tools, F.f, 19.30, ySh + 0.15, 0.85, 1.65, 0.12, C.charcoal, 0.15);
      }
      slab(tools, F.f, 19.30, 14.20, 0.18, 0.18, 1.25, C.walnut, -0.20);
    },
  };

  // Geldersekade East quay split across south pair (f=6.84) and Chandlers/corner (f=7.30)
  const fGelderS: Front = {
    tag: 'w05-108',
    a: [-3.66, 34.31],
    b: [1.31, 19.04],
    n: norm2(0.95, 0.31),
    ownEdge: true,
    segs: [
      {
        s: [0, 8.35],
        bands: [[3.55, C.stone], [99, C.charcoal]],
        wins: [
          {s: 1.5, w: 1.35, y: RG, o: SASH(2)},
          {s: 4.1, w: 1.35, y: DG, o: DOOR(C.dark)},
          {s: 6.7, w: 1.35, y: RG, o: SASH(2)},
          ...[1.5, 4.1, 6.7].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.25, y, o: SASH(2)}))),
        ],
      },
      {
        s: [9.5, 16.05],
        bands: [[99, C.brick]],
        wins: [
          {s: 10.7, w: 1.15, y: RG, o: SASH(2)},
          {s: 12.8, w: 1.15, y: RG, o: SASH(2)},
          {s: 14.9, w: 1.15, y: DG, o: DOOR(C.dark)},
          ...[10.7, 12.8, 14.9].flatMap(s =>
            [[3.90, 6.50], [7.20, 9.45]].map(y => ({s, w: 1.10, y: y as [number, number], o: SASH(2)})),
          ),
        ],
      },
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 4.10, 3.55, 1.95, 0.45, 0.44, C.stone, -0.20);
      slab(tools, F.f, 4.15, 14.35, 8.30, 0.85, 0.48, C.stone, -0.20);
      slab(tools, F.f, 12.75, 10.65, 6.50, 0.80, 0.46, C.stone, -0.20);
    },
  };

  const fGelderN: Front = {
    tag: 'w04-109',
    a: [3.16, 13.36],
    b: [14.12, -20.23],
    n: norm2(0.95, 0.31),
    ownEdge: true,
    segs: [
      {
        s: [0, 7.7],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 1.3, w: 1.20, y: RG, o: SASH(2)},
          {s: 3.6, w: 1.20, y: RG, o: SASH(2)},
          {s: 6.0, w: 1.25, y: DG, o: DOOR(C.dark)},
          ...[1.3, 3.6, 6.0].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.15, y, o: SASH(2)}))),
        ],
      },
      {
        s: [9.4, 16.2],
        bands: [[3.70, C.stone], [99, C.brick]],
        wins: [
          {s: 10.7, w: 1.45, y: [0.60, 3.35], o: SASH(2)},
          {s: 12.8, w: 1.35, y: [0.55, 3.45], o: DOOR(C.dark)},
          {s: 14.9, w: 1.45, y: [0.60, 3.35], o: SASH(2)},
          ...[10.7, 12.8, 14.9].flatMap(s =>
            [R1, R2, R3, [12.85, 14.65] as [number, number]].map(y => ({s, w: 1.28, y, o: SASH(2)})),
          ),
        ],
      },
      {
        s: [16.7, 28.7],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          ...[18.3, 20.5, 22.7, 24.8, 27.0].map(s => ({s, w: 1.20, y: RG, o: SASH(2)})),
          ...[18.3, 20.5, 22.7, 24.8, 27.0].flatMap(s => [R1, R2, R3].map(y => ({s, w: 1.10, y, o: SASH(2)}))),
        ],
      },
      {
        s: [30.3, 31.8],
        bands: [[99, C.stone]],
        wins: [
          {s: 31.0, w: 0.78, y: [0.90, 3.20] as [number, number], o: SASH(2)},
          ...[R1, R2, R3].map(y => ({s: 31.0, w: 0.78, y, o: SASH(2)})),
        ],
      },
      {
        s: [32.8, 35.35],
        bands: [[3.40, C.stone], [99, C.brick]],
        wins: [
          {s: 34.1, w: 1.45, y: [0.60, 2.95], o: SHOP(2)},
          ...[R1, R2, R3].map(y => ({s: 34.1, w: 1.25, y, o: SASH(2)})),
        ],
      },
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 12.8, 3.45, 6.80, 0.60, 0.44, C.stone, -0.20);
      slab(tools, F.f, 3.85, 15.60, 7.60, 0.90, 0.48, C.stone, -0.20);
      slab(tools, F.f, 12.8, 15.80, 6.80, 0.90, 0.48, C.stone, -0.20);
      slab(tools, F.f, 26.2, 13.90, 5.00, 0.85, 0.42, C.stone, -0.18);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.len < 3.4 || w.yt - w.yb < 3.4 || (Math.abs(w.cx) < 8 && Math.abs(w.cz) < 12);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 1.20, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 1.12, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fPrinsE, fPrinsW, fGelderS, fGelderN],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
