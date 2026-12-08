import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './nieuwe-spiegelstraat-47-67-footprints.json';
import {C, DOOR, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

function corniceO(b: BuildingTools, F: Front, s0: number, s1: number, y0: number, y1: number, o: number, col: string, consoles = 0, hoistS?: number) {
  const cx = (s0 + s1) / 2;
  const w = s1 - s0 - 0.08;
  const h = y1 - y0;
  slab(b, F.f, cx, y0, w, h * 0.48, 0.24, col, o);
  slab(b, F.f, cx, y0 + h * 0.48, w + 0.04, h * 0.52, 0.36, col, o);
  for (let i = 0; i < consoles; i++) {
    const cs = s0 + (w * (i + 0.5)) / consoles;
    slab(b, F.f, cs, y0 - 0.22, 0.16, 0.20, 0.24, col, o);
  }
  if (hoistS !== undefined) slab(b, F.f, hoistS, y1 - 0.16, 0.14, 0.16, 0.55, C.walnut, o);
}

function gableO(b: BuildingTools, F: Front, sg: number, yb: number, wg: number, yp: number, o: number, col: string) {
  const h = yp - yb;
  slab(b, F.f, sg, yb - 0.12, wg + 0.24, 0.24, 0.32, col, o);
  slab(b, F.f, sg - wg * 0.48, yb + 0.12, 0.22, h * 0.62, 0.24, col, o);
  slab(b, F.f, sg + wg * 0.48, yb + 0.12, 0.22, h * 0.62, 0.24, col, o);
  slab(b, F.f, sg, yp - 0.34, wg * 0.72, 0.34, 0.30, col, o);
  slab(b, F.f, sg, yp - 0.45, 0.14, 0.16, 0.58, C.walnut, o);
}

/**
 * Nieuwe Spiegelstraat 47-67 corner shop & antiques row (12 contiguous panden anchored at
 * BAG 0363100012177263, including Kerkstraat 146 return).
 *
 * Read from rectified Gemeente Amsterdam panoramas (CC BY 4.0) of
 * scripts/landmarks/nieuwe-spiegelstraat-47-67-brief.md & span crops:
 *  - Nieuwe Spiegelstraat E front (61.15 m, N->S from K146 corner at s=0 to #67 at s=61.15):
 *     * K146 corner (pand 0, s 0..9.23): dark charcoal 3-bay with grey stone plinth, stoop & white cornice;
 *     * #47 (pand 1, s 9.23..13.79): ochre/brown brick 2-bay with dark timber shopfront, dentil cornice & hoist;
 *     * #49 (pand 2, s 13.79..18.13): dark charcoal 2-bay with deep red wooden shopfront & neck gable;
 *     * #51 (pand 3, s 18.13..22.51): brown brick 2-bay with stone shopframe & neck gable;
 *     * #53 (pand 4, s 22.51..28.08): Antiquair Bruens red-brown brick with cream stone bands, red fascia & 4-console cornice;
 *     * #55 (pand 5, s 28.08..34.39): wide brown brick 3-bay with white multi-pane shop transom & broad spout/neck gable;
 *     * #57 (pand 6, s 34.39..37.80): low 2-storey charcoal 2-bay with white 4-pane shopfront & cornice;
 *     * #59 (pand 7, s 37.80..41.23): brown brick 2-bay with dark shopfront & dentil cornice;
 *     * #61-#63 (pands 8-9, s 41.23..50.09): charcoal (#61) + brown (#63) 3-storey shopfronts with white cornices;
 *     * #65-#67 (pands 10-11, s 50.09..61.15): Royal Delft brown brick 4-storey ensemble with dark shop frieze, awning & deep cornice;
 *  - Kerkstraat S return (5.32 m): dark charcoal corner facade with white shopfront & sashes.
 */
export function buildNieuweSpiegelstraat4767(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fSpieg: Front = {
    tag: 'w01-299',
    a: [-0.57, -4.67],
    b: [-29.83, 49.02],
    n: norm2(-0.8781, -0.4786),
    ownEdge: true,
    segs: [
      {
        s: [0, 9.23],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 3.15, w: 0.90, y: [1.30, 3.85], o: DOOR(C.dark)},
          ...[1.35, 5.15, 7.65].map(s => ({s, w: 0.95, y: RG, o: SASH(2)})),
          ...[1.35, 3.25, 5.35, 7.65].flatMap(s => [R1, R2].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
      {
        s: [9.23, 13.79],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 11.50, w: 2.65, y: [0.35, 3.05], o: SHOP(3)},
          ...[10.45, 12.60].flatMap(s => [R1, [7.25, 9.05] as [number, number]].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      {
        s: [13.79, 18.13],
        bands: [[3.40, C.red], [99, C.charcoal]],
        wins: [
          {s: 15.95, w: 2.55, y: [0.35, 3.05], o: SHOP(3)},
          ...[14.85, 17.05].map(s => ({s, w: 0.90, y: R1, o: SASH(2)})),
        ],
      },
      {
        s: [18.13, 22.51],
        bands: [[3.40, C.stone], [99, C.brick]],
        wins: [
          {s: 20.30, w: 2.55, y: [0.35, 3.05], o: SHOP(3)},
          ...[19.25, 21.40].flatMap(s => [R1, R2].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      {
        s: [22.51, 28.08],
        bands: [[3.45, C.stone], [99, C.red]],
        wins: [
          {s: 25.30, w: 3.10, y: [0.35, 2.75], o: SHOP(3)},
          ...[23.60, 25.30, 27.00].flatMap(s => [R1, R2].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
      {
        s: [28.08, 34.39],
        bands: [[3.50, C.stone], [99, C.brick]],
        wins: [
          {s: 31.20, w: 3.60, y: [0.35, 3.15], o: SHOP(4)},
          ...[29.35, 31.25, 33.15].flatMap(s => [R1, [7.20, 8.65] as [number, number]].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
          {s: 31.25, w: 1.05, y: [9.35, 11.45], o: DOOR(C.dark)},
        ],
      },
      {
        s: [34.39, 37.80],
        bands: [[3.30, C.stone], [99, C.charcoal]],
        wins: [
          {s: 36.10, w: 2.25, y: [0.35, 3.00], o: SHOP(3)},
          ...[35.25, 36.95].map(s => ({s, w: 0.85, y: [4.25, 6.25] as [number, number], o: SASH(2)})),
        ],
      },
      {
        s: [37.80, 41.23],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 39.50, w: 2.25, y: [0.35, 3.05], o: SHOP(3)},
          ...[38.65, 40.35].flatMap(s => [R1, [7.05, 8.20] as [number, number]].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [41.23, 50.09],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: [
          {s: 43.95, w: 2.90, y: [0.35, 3.10], o: SHOP(3)},
          {s: 48.55, w: 2.15, y: [0.35, 3.10], o: SHOP(2)},
          ...[42.45, 44.00, 45.55].flatMap(s => [R1, R2, R3].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
          ...[47.75, 49.30].flatMap(s => [R1, [7.25, 8.95] as [number, number]].map(y => ({s, w: 0.85, y, o: SASH(2)}))),
        ],
      },
      {
        s: [50.09, 61.15],
        bands: [[3.80, C.charcoal], [99, C.brick]],
        wins: [
          {s: 51.65, w: 1.95, y: [0.35, 2.95], o: SHOP(2)},
          {s: 57.15, w: 4.50, y: [0.35, 2.95], o: SHOP(4)},
          ...[54.45, 56.25, 58.05, 59.85].flatMap(s => [R1, R2, R3, [12.15, 13.55] as [number, number]].map(y => ({s, w: 0.95, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      // K146 stoop & cornice (d=0.03)
      slab(tools, F.f, 3.15, 0, 1.75, 1.15, 1.15, C.plinth, -0.02);
      corniceO(tools, F, 0, 9.23, 9.65, 10.30, -0.04, C.stone, 4);
      // #47 cornice + hoist (d=-0.02)
      corniceO(tools, F, 9.60, 13.30, 9.20, 9.90, -0.09, C.stone, 2, 11.50);
      // #49 neck gable (d=-0.10)
      gableO(tools, F, 15.95, 7.80, 2.35, 12.15, -0.17, C.stone);
      // #51 neck gable (d=-0.13)
      gableO(tools, F, 20.30, 9.95, 2.30, 12.25, -0.20, C.stone);
      // #53 Antiquair Bruens red fascia, stone bands & 4-console cornice (d=-0.08)
      slab(tools, F.f, 25.30, 2.85, 4.90, 0.58, 0.24, C.red, -0.14);
      for (const y of [6.85, 9.75]) slab(tools, F.f, 25.30, y, 5.20, 0.22, 0.16, C.stone, -0.14);
      corniceO(tools, F, 22.51, 28.08, 10.30, 11.00, -0.15, C.stone, 4);
      // #55 broad spout/neck gable (d=-0.07)
      gableO(tools, F, 31.25, 8.95, 3.20, 14.35, -0.14, C.stone);
      // #57 & #59 cornices
      corniceO(tools, F, 34.39, 37.80, 6.45, 7.05, -0.02, C.stone, 2);
      corniceO(tools, F, 37.80, 41.23, 8.20, 8.80, -0.08, C.stone, 2, 39.50);
      // #61 & #63 cornices (d=0.07)
      corniceO(tools, F, 41.23, 46.70, 11.75, 12.45, -0.01, C.stone, 3);
      corniceO(tools, F, 46.99, 50.09, 8.95, 9.55, 0.00, C.stone, 2);
      // #65-#67 Royal Delft awning, frieze & deep cornice (d=0.17)
      slab(tools, F.f, 57.15, 2.75, 5.80, 0.42, 0.65, C.stone, 0.09);
      corniceO(tools, F, 53.20, 61.14, 13.75, 14.55, 0.09, C.stone, 5, 57.15);
    },
  };

  const fKerk: Front = {
    tag: 'w03-28',
    a: [4.37, -2.69],
    b: [-0.34, -5.18],
    n: norm2(0.4669, -0.8843),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.32],
        bands: [[3.40, C.stone], [99, C.charcoal]],
        wins: [
          {s: 2.65, w: 2.65, y: [0.35, 3.05], o: SHOP(3)},
          ...[1.75, 3.65].flatMap(s => [R1, R2].map(y => ({s, w: 0.90, y, o: SASH(2)}))),
        ],
      },
    ],
    extra: (tools, F) => {
      corniceO(tools, F, 0.25, 5.05, 9.50, 10.25, -0.10, C.stone, 2);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [
      {y: RG, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}},
      {y: R1, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}},
    ];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.6, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fSpieg, fKerk],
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
