import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, longBand, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './vijzelstraat-81-103-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, RIBBON, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

/**
 * Vijzelstraat 81-103 & Keizersgracht 660 street frontage ensemble (12 contiguous panden,
 * anchored at BAG 0363100012180258).
 *
 * Read from rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/vijzelstraat-81-103-brief.md & span crops:
 *  - Vijzelstraat E front (55.8 m, N->S from #81 at s=0 to #103 at s=55.8):
 *     * #81 (pand 0, s 0..6.27): 1927 Amsterdam School corner tower with continuous horizontal white ribbon bands;
 *     * #83 (pand 1, s 6.27..10.92): brown brick with projecting canted bay & deep flat canopy;
 *     * #85 (pand 2, s 10.92..15.57): red-brown brick with projecting white rounded bay & arched dormer;
 *     * #87 (pand 3, s 15.57..19.58): dark charcoal 2-bay with stone keystones & white cornice;
 *     * #89 & #91 (pand 4..5, s 19.58..29.09): brown-brick neck and bell gables over shopfronts;
 *     * #93 & #95 (pand 6..7, s 29.09..37.31): dark charcoal facades with console cornices;
 *     * #97-#103 (pand 8..11, s 37.31..55.81): 1926 overhanging roof #97, #99 cornice, #101 console cornice & #103.
 *  - Keizersgracht 660 N return (10.9 m): 1927 Amsterdam School ribbon windows & corner tower.
 */
export function buildVijzelstraat81103(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fVijz: Front = {
    tag: 'w01-283',
    a: [-6.84, -3.04],
    b: [-18.85, 51.46],
    n: norm2(-0.9766, -0.2151),
    ownEdge: true,
    segs: [
      {
        s: [0, 6.27],
        bands: [[3.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 2.25, w: 2.45, y: [0.35, 2.85], o: SHOP(3)},
          {s: 4.85, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 3.15, w: 5.45, y: [3.85, 5.15], o: RIBBON(5, 1)},
          ...[2.20, 4.45].flatMap(s => [[6.65, 8.65] as [number, number], [9.55, 11.45] as [number, number]].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
          {s: 2.65, w: 3.85, y: [12.75, 14.05], o: RIBBON(4, 1)},
        ],
      },
      {
        s: [6.27, 10.92],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: [
          {s: 8.60, w: 3.45, y: [0.25, 2.95], o: SHOP(3)},
          {s: 8.60, w: 2.65, y: [4.25, 5.95], o: RIBBON(3, 1)},
          {s: 8.60, w: 2.65, y: [7.25, 8.95], o: RIBBON(3, 1)},
        ],
      },
      {
        s: [10.92, 15.57],
        bands: [[3.55, C.charcoal], [99, C.red]],
        wins: [
          {s: 13.25, w: 3.35, y: [0.25, 2.95], o: SHOP(3)},
          {s: 13.25, w: 2.15, y: [4.35, 6.75], o: SASH(3)},
          {s: 13.25, w: 2.15, y: [7.55, 9.95], o: SASH(3)},
        ],
      },
      {
        s: [15.57, 19.58],
        bands: [[3.55, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 17.55, w: 2.95, y: [0.25, 2.85], o: SHOP(3)},
          ...[16.65, 18.50].flatMap(s => [R1, R2].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      {
        s: [19.58, 24.83],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 22.20, w: 3.45, y: [0.25, 2.85], o: SHOP(3)},
          ...[21.25, 23.15].map(s => ({s, w: 0.95, y: [4.15, 6.25] as [number, number], o: SASH(2)})),
        ],
      },
      {
        s: [24.83, 29.09],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: [
          {s: 26.95, w: 3.15, y: [0.25, 2.85], o: SHOP(3)},
          ...[26.05, 27.85].map(s => ({s, w: 0.95, y: [4.25, 6.45] as [number, number], o: SASH(2)})),
        ],
      },
      {
        s: [29.09, 33.19],
        bands: [[3.55, C.stone], [99, C.charcoal]],
        wins: [
          {s: 31.15, w: 3.05, y: [0.25, 2.85], o: SHOP(3)},
          ...[30.25, 32.05].flatMap(s => [R1, R2].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
          {s: 31.15, w: 2.25, y: [10.15, 11.45], o: RIBBON(3, 1)},
        ],
      },
      {
        s: [33.19, 37.31],
        bands: [[3.55, C.charcoal], [99, C.charcoal]],
        wins: [
          {s: 35.25, w: 3.05, y: [0.25, 2.85], o: SHOP(3)},
          ...[34.35, 36.15].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      {
        s: [37.31, 41.42],
        bands: [[3.55, C.stone], [99, C.red]],
        wins: [
          {s: 39.35, w: 2.95, y: [0.25, 2.85], o: SHOP(3)},
          {s: 39.35, w: 1.85, y: R1, o: SASH(3)},
          {s: 39.35, w: 1.85, y: R2, o: SASH(3)},
          {s: 39.35, w: 2.35, y: [10.15, 11.25], o: RIBBON(3, 1)},
        ],
      },
      {
        s: [41.42, 45.50],
        bands: [[3.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 43.45, w: 2.95, y: [0.25, 2.85], o: SHOP(3)},
          ...[42.55, 44.35].flatMap(s => [R1, R2].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      {
        s: [45.50, 49.64],
        bands: [[3.55, C.stone], [99, C.red]],
        wins: [
          {s: 47.55, w: 2.95, y: [0.25, 2.85], o: SHOP(3)},
          ...[46.30, 47.55, 48.80].flatMap(s => [R1, R2].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [49.64, 55.81],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: [
          {s: 52.70, w: 4.15, y: [0.25, 2.85], o: SHOP(3)},
          ...[50.85, 52.70, 54.55].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // #81 rounded corner bay & ribbon bands (d=-0.05)
      slab(tools, F.f, 0.45, 3.60, 0.70, 10.60, 0.65, C.brick, -0.05);
      longBand(tools, F, 0.25, 6.20, 3.50, 3.80, 0.22, C.stone);
      // #83 canopy & #85 white rounded bay + arched dormer
      slab(tools, F.f, 8.60, 9.25, 4.35, 0.35, 0.75, C.stone, -0.08);
      slab(tools, F.f, 12.10, 3.85, 0.26, 6.30, 0.58, C.stone, -0.08);
      slab(tools, F.f, 14.40, 3.85, 0.26, 6.30, 0.58, C.stone, -0.08);
      slab(tools, F.f, 13.25, 10.25, 2.55, 0.55, 0.55, C.stone, -0.08);
      drawCornice(tools, F, 10.92, 15.57, 12.60, 13.30, C.stone, 3, 13.25);
      // #87 cornice
      drawCornice(tools, F, 15.57, 19.58, 12.15, 12.85, C.stone, 4);
      // #89 & #91 neck/bell gables
      drawGableTrim(tools, F, 22.20, 6.80, 2.40, 11.05, C.stone, false);
      drawGableTrim(tools, F, 26.95, 7.55, 2.35, 11.55, C.stone, false);
      // #93 & #95 cornices + #97 overhanging eaves & balcony
      drawCornice(tools, F, 29.09, 33.19, 12.15, 12.85, C.stone, 3, 31.15);
      drawCornice(tools, F, 33.19, 37.31, 13.45, 14.05, C.stone, 4);
      slab(tools, F.f, 39.35, 9.35, 2.25, 0.28, 0.58, C.stone, 0.02);
      slab(tools, F.f, 39.35, 11.35, 4.05, 0.42, 0.75, C.stone, 0.02);
      // #99, #101, #103 cornices
      drawCornice(tools, F, 41.42, 45.50, 11.75, 12.35, C.stone, 3, 43.45);
      drawCornice(tools, F, 45.50, 49.64, 9.45, 10.05, C.stone, 4);
      drawCornice(tools, F, 49.64, 55.81, 12.25, 12.90, C.stone, 5);
    },
  };

  const fKeiz: Front = {
    tag: 'w03-13',
    a: [3.83, -0.57],
    b: [-6.81, -2.98],
    n: norm2(0.2205, -0.9754),
    ownEdge: true,
    segs: [
      {
        s: [0, 10.91],
        bands: [[3.55, C.plinth], [99, C.brick]],
        wins: [
          {s: 1.35, w: 1.15, y: [0.30, 2.85], o: DOOR(C.dark)},
          {s: 6.25, w: 5.25, y: [0.35, 2.85], o: SHOP(3)},
          {s: 6.05, w: 8.65, y: [3.85, 5.15], o: RIBBON(6, 1)},
          ...[2.25, 5.45, 8.65].flatMap(s => [[6.65, 8.65] as [number, number], [9.55, 11.45] as [number, number]].map(y => ({s, w: 1.05, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      longBand(tools, F, 0.20, 10.70, 3.50, 3.80, 0.22, C.stone);
      slab(tools, F.f, 10.45, 3.60, 0.75, 10.60, 0.65, C.brick, -0.05);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.6, w: 0.95, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fVijz, fKeiz],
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
