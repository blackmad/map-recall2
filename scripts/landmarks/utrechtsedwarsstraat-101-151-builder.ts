import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './utrechtsedwarsstraat-101-151-footprints.json';
import {
  bayRow,
  C,
  canalBays,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  drawPortalAt,
  drawStepGableAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RIBBON,
  SASH,
  SHOP,
  shopBay,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Utrechtsedwarsstraat 101-151 (14 pands):
 * - #101-#107 (p0-p1): long brown-brick apartment row over grey stone plinth & overhanging eaves
 * - #113 (p2, 1999): red-brown brick apartment house with central glazed stair bay & arched skylight
 * - #117-#123 (p3-p5): brown-brick houses with white cornices & ground shopfront
 * - #125 (p6): narrow brown-brick triangular spout gable
 * - #129 (p7, 1994): cream-white apartment facade with twin projecting curved glazed bay towers over garage doors
 * - #133-#135 (p8, 1962): twin red-brick gabled houses
 * - #139-#143 (p9, 1905): sand-grey brick sawtooth triple-gable terrace with ground canopy
 * - #145-#151 (p10-p13): cream bell gable #145 (RM 5805), dark plain gable #147 (RM 5806), brown garage #149, stepped gable #151.
 */
export function buildUtrechtsedwarsstraat101151(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const RG_ST: [number, number] = [0.40, 2.85];

  const fDwars: Front = {
    tag: 'w01-163',
    a: [-10.61, 9.95],
    b: [109.15, -25.92],
    n: norm2(0.2870, 0.9579),
    ownEdge: true,
    segs: [
      // #101 (p0, s 0..29.30, yt=13.71): wide 3-part brown-brick block over grey stone base
      {
        s: [0, 29.30],
        bands: [[3.35, C.plinth], [99, C.brick]],
        wins: [
          ...canalBays(0, 12.55, 2.9, [RG_ST, R1, R2, R3], {doorIdx: 0, yGroundDoor: [0.20, 2.85], winW: 1.55, sashO: RIBBON(2, 1)}),
          ...canalBays(12.55, 29.30, 2.8, [RG_ST, R1, R2, R3], {doorIdx: 2, yGroundDoor: [0.20, 2.85], winW: 1.50, sashO: RIBBON(2, 1)}),
        ],
      },
      // #107 (p1, s 29.30..37.76, yt=13.28)
      {
        s: [29.30, 37.76],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: shopBay(29.30, 37.76, [R1, R2, R3], {nUpper: 3, shopY: [0.25, 2.85], shopCols: 3, winW: 1.25}),
      },
      // #113 (p2, s 37.76..47.29, yt=14.99): 1999 red-brown brick with central stair tower
      {
        s: [37.76, 47.29],
        bands: [[3.15, C.stone], [99, C.red]],
        wins: [
          {s: 39.85, w: 2.35, y: [0.15, 2.75], o: SHOP(2, C.dark)},
          {s: 42.52, w: 1.45, y: [0.15, 2.95], o: DOOR(C.tile)},
          {s: 45.20, w: 2.35, y: [0.15, 2.75], o: SHOP(2, C.dark)},
          ...[39.10, 40.65, 44.40, 45.95].flatMap(s => [
            {s, w: 0.95, y: [4.25, 6.45] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [7.35, 9.45] as [number, number], o: SASH(2)},
            {s, w: 0.95, y: [10.20, 11.65] as [number, number], o: SASH(2)},
          ]),
          ...[4.25, 7.35, 10.35, 13.10].map(y0 => ({
            s: 42.52,
            w: 1.65,
            y: [y0, y0 + 1.95] as [number, number],
            o: RIBBON(2, 1),
          })),
        ],
      },
      // #117-#119 (p3-p4, s 48.25..56.72, yt=12.83)
      {
        s: [48.25, 56.72],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: bayRow(48.25, 56.72, 4, [RG_ST, R1, R2, R3], {doorIdx: 0, yGroundDoor: [0.20, 2.85], winW: 1.05}),
      },
      // #121-#123 (p5, s 57.07..65.04, yt=12.81): brown brick over white shop pui
      {
        s: [57.07, 65.04],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: shopBay(57.07, 65.04, [R1, R2, R3], {nUpper: 4, shopY: [0.25, 2.95], shopCols: 4, winW: 1.05}),
      },
      // #125 (p6, s 65.04..69.40, step=11.98, yt=14.62): narrow spout gable
      {
        s: [65.04, 69.40],
        bands: [[3.35, C.stone], [99, C.brick]],
        wins: bayRow(65.04, 69.40, 3, [RG_ST, R1, R2, [10.25, 11.75]], {doorIdx: 0, yGroundDoor: [0.20, 2.85], winW: 0.85}),
      },
      // #129 (p7, s 69.40..81.23, yt=14.47): 1994 cream-white apartment facade with curved bays
      {
        s: [69.40, 81.23],
        bands: [[3.25, C.plinth], [99, C.stone]],
        wins: [
          {s: 71.50, w: 2.35, y: [0.15, 2.75], o: SHOP(2, C.dark)},
          {s: 75.30, w: 1.35, y: [0.15, 2.95], o: DOOR(C.dark)},
          {s: 79.10, w: 2.35, y: [0.15, 2.75], o: SHOP(2, C.dark)},
          ...[71.50, 75.30, 79.10].flatMap(s => [
            {s, w: s === 75.30 ? 1.30 : 2.35, y: [4.05, 6.45] as [number, number], o: RIBBON(2, 1)},
            {s, w: s === 75.30 ? 1.30 : 2.35, y: [7.25, 9.55] as [number, number], o: RIBBON(2, 1)},
            {s, w: s === 75.30 ? 1.30 : 2.35, y: [10.35, 12.35] as [number, number], o: RIBBON(2, 1)},
          ]),
        ],
      },
      // #133-#135 (p8, s 81.80..94.44, step=10.30, yt=14.75): twin 1962 red-brick gables
      {
        s: [81.80, 94.44],
        bands: [[99, C.red]],
        wins: [
          ...shopBay(81.80, 88.12, [R1, R2], {nUpper: 3, shopY: [0.20, 2.75], shopCols: 3, winW: 1.05}),
          ...shopBay(88.12, 94.44, [R1, R2], {nUpper: 3, shopY: [0.20, 2.75], shopCols: 3, winW: 1.05}),
          {s: 84.96, w: 1.15, y: [10.45, 12.15], o: SASH(2)},
          {s: 91.28, w: 1.15, y: [10.45, 12.15], o: SASH(2)},
        ],
      },
      // #139-#143 (p9, s 94.44..103.89, yt=9.08): 1905 sand-grey sawtooth triple gable
      {
        s: [94.44, 103.89],
        bands: [[99, C.plinth]],
        wins: [
          ...[95.55, 97.60, 99.65, 101.70, 103.05].map((s, idx) => ({
            s,
            w: 0.90,
            y: [0.15, 2.65] as [number, number],
            o: idx % 2 === 0 ? DOOR(C.dark) : SASH(1),
          })),
          ...[96.00, 99.15, 102.30].flatMap(sc => [
            {s: sc - 0.65, w: 0.85, y: R1, o: SASH(2)},
            {s: sc + 0.65, w: 0.85, y: R1, o: SASH(2)},
            {s: sc, w: 1.05, y: [7.15, 8.35] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #145 (p10, s 103.89..107.05, yt=8.86): RM 5805 cream bell gable
      {
        s: [103.89, 107.05],
        bands: [[99, C.stone]],
        wins: bayRow(103.89, 107.05, 2, [RG_ST, R1], {doorIdx: 0, yGroundDoor: [0.20, 2.75], winW: 0.82}),
      },
      // #147 (p11, s 107.05..113.14, step=6.97, yt=11.11): RM 5806 dark brick plain gable
      {
        s: [107.05, 113.14],
        bands: [[99, C.brick]],
        wins: bayRow(107.05, 113.14, 2, [RG_ST, R1], {doorIdx: 1, yGroundDoor: [0.20, 2.75], winW: 1.15}),
      },
      // #149 (p12, s 113.27..118.77, yt=10.95): brown-brick garage with deep white cornice
      {
        s: [113.27, 118.77],
        bands: [[3.15, C.charcoal], [99, C.brick]],
        wins: shopBay(113.27, 118.77, [R1, R2], {nUpper: 3, shopY: [0.20, 2.85], shopCols: 3, winW: 1.00}),
      },
      // #151 (p13, s 119.55..125.01, step=11.20, yt=14.53): brown-brick stepped gable
      {
        s: [119.55, 125.01],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: bayRow(119.55, 125.01, 3, [RG_ST, R1, R2, [10.15, 11.75]], {doorIdx: 0, yGroundDoor: [0.20, 2.85], winW: 0.95}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fDwars);
      // #101-#107 deep eaves
      drawCorniceAt(tools, F, 0.20, 29.20, 12.95, 13.70, C.stone, 10, undefined, fl(14.65));
      // #113 projecting stair canopy & top cornice wings
      drawAwningAt(tools, F, 42.52, 3.15, 4.50, 0.85, C.charcoal, fl(42.52));
      drawCorniceAt(tools, F, 37.85, 41.30, 12.85, 13.45, C.stone, 0, undefined, fl(39.50));
      drawCorniceAt(tools, F, 43.75, 47.20, 12.85, 13.45, C.stone, 0, undefined, fl(45.45));
      // #117-#123 cornices
      drawCorniceAt(tools, F, 48.35, 56.65, 12.15, 12.75, C.stone, 4, undefined, fl(52.48));
      drawCorniceAt(tools, F, 57.15, 64.95, 12.15, 12.75, C.stone, 4, undefined, fl(61.05));
      // #125 spout gable
      drawGableTrimAt(tools, F, 67.22, 11.95, 3.60, 14.50, C.stone, true, fl(67.22));
      // #129 twin projecting box/curved bay towers
      drawOrielAt(tools, F, 71.50, 3.85, 13.25, 2.55, 0.85, C.stone, C.frame, fl(71.50));
      drawOrielAt(tools, F, 79.10, 3.85, 13.25, 2.55, 0.85, C.stone, C.frame, fl(79.10));
      // #133-#135 twin gable copings
      drawGableTrimAt(tools, F, 84.96, 10.30, 5.20, 14.50, C.stone, false, fl(84.96));
      drawGableTrimAt(tools, F, 91.28, 10.30, 5.20, 14.50, C.stone, false, fl(91.28));
      // #139-#143 triple sawtooth gable canopy & 3 crest caps
      drawAwningAt(tools, F, 99.15, 2.85, 8.80, 0.80, C.charcoal, fl(99.15));
      for (const sc of [96.00, 99.15, 102.30]) {
        slab(tools, F.f, sc, 8.55, 1.40, 0.45, 0.24, C.stone, fl(sc) - 0.06);
      }
      // #145 bell gable, #147 plain gable, #149 deep white cornice, #151 stepped gable
      drawGableTrimAt(tools, F, 105.47, 6.85, 2.80, 8.75, C.stone, false, fl(105.47));
      drawGableTrimAt(tools, F, 110.10, 7.05, 4.40, 10.95, C.stone, true, fl(110.10));
      drawCorniceAt(tools, F, 113.35, 118.70, 9.95, 10.85, C.stone, 4, undefined, fl(116.02));
      drawStepGableAt(tools, F, 122.28, 11.20, 4.40, 14.35, C.stone, 4, fl(122.28));
    },
  };

  // Mark narrow enclosed courtyard slot (p9 rear notch 310 opposite 309) and split rear courtyard wall 256 as plain
  const {isPlain, zoneForWall} = defaultCanalZone(src, w =>
    Math.hypot(w.cx - 83.34, w.cz + 32.97) < 2.0 ||
    Math.hypot(w.cx - 57.83, w.cz + 25.71) < 2.0,
  );
  buildHandBlock(b, {
    src: src as never,
    fronts: [fDwars],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
