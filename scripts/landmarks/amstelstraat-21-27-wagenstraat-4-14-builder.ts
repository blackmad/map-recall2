import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './amstelstraat-21-27-wagenstraat-4-14-footprints.json';
import {
  C,
  defaultCanalZone,
  drawCorniceAt,
  drawPilastersAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  RIBBON,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

/**
 * Amstelstraat 21-27 & Wagenstraat 4-14 (5 pands):
 * Modern grey-brick and concrete-banded Robin corner building along Amstelstraat 21-23
 * paired with dark ground retail and historic Wagenstraat 4-14 rear wings.
 */
export function buildAmstelstraat2127Wagenstraat414(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fAmstelstraat: Front = {
    tag: 'w01-184',
    a: [-28.07, 12.65],
    b: [-8.87, 13.89],
    n: norm2(-0.0644, 0.9979),
    ownEdge: true,
    segs: [
      // Amstelstraat 21 (177688, s=0..8.97, yt=17.30): warm brown brick + concrete spandrels
      {
        s: [0, 8.97],
        bands: [[3.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 4.48, w: 6.40, y: [0.25, 3.15], o: SHOP(5, C.dark)},
          ...([R1, R2, R3, R4] as [number, number][]).map(ry => ({
            s: 4.48,
            w: 6.80,
            y: ry,
            o: RIBBON(5, 1),
          })),
        ],
      },
      // Amstelstraat 23 (177689, s=8.97..19.24, yt=17.33): dark brick & stone spandrel hotel/office corner
      {
        s: [8.97, 19.24],
        bands: [[3.55, C.charcoal], [99, C.plinth]],
        wins: [
          {s: 14.10, w: 7.40, y: [0.25, 3.15], o: SHOP(6, C.dark)},
          ...([R1, R2, R3, R4] as [number, number][]).map(ry => ({
            s: 14.10,
            w: 7.80,
            y: ry,
            o: RIBBON(6, 1),
          })),
        ],
      },
    ],
    extra: (tools, F) => {
      const fa = frontOutFn(src, fAmstelstraat);
      for (const bandY of [3.55, 6.80, 9.80, 12.80, 15.80]) {
        slab(tools, F.f, 9.60, bandY, 18.80, 0.26, 0.14, C.stone, fa(9.60) + 0.04);
      }
      drawPilastersAt(tools, F, [0.30, 8.97, 18.85], 0.15, 17.10, 0.34, C.plinth, fa(9.60) + 0.06, 0.28);
      drawCorniceAt(tools, F, 0.20, 19.00, 16.65, 17.20, C.stone, 8, undefined, fa(9.60));
    },
  };

  const fWagenstraatSide: Front = {
    tag: 'w02-97',
    a: [-8.87, 13.89],
    b: [-7.29, 1.22],
    n: norm2(0.9923, 0.1237),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.76],
        bands: [[3.55, C.charcoal], [99, C.plinth]],
        wins: [
          {s: 2.88, w: 3.80, y: [0.25, 3.15], o: SHOP(3, C.dark)},
          ...([R1, R2, R3, R4] as [number, number][]).map(ry => ({
            s: 2.88,
            w: 4.10,
            y: ry,
            o: RIBBON(3, 1),
          })),
        ],
      },
      {
        s: [5.76, 12.77],
        bands: [[99, C.charcoal]],
        wins: [
          {s: 9.25, w: 4.80, y: [0.25, 3.15], o: SHOP(4, C.dark)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fw = frontOutFn(src, fWagenstraatSide);
      drawCorniceAt(tools, F, 0.15, 5.70, 16.65, 17.25, C.stone, 3, undefined, fw(2.88));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fAmstelstraat, fWagenstraatSide],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
