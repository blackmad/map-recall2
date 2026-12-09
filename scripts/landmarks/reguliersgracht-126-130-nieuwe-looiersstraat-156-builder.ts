import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './reguliersgracht-126-130-nieuwe-looiersstraat-156-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerRowAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareWeteringShell,
  R1,
  R2,
  RG_ST,
  RG_STOOP,
  RIBBON,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah03-sw-kit';

/**
 * Reguliersgracht 126-130 & Nieuwe Looiersstraat 156 (2 pands):
 * - Reguliersgracht 130 (1816): white neoclassical plastered canal mansion with central portal, balcony & attic dormers
 * - Nieuwe Looiersstraat 156 (1820): deep charcoal-brick corner house with twin raised stoops & white sash bays.
 */
export function buildReguliersgracht126130NieuweLooiersstraat156(_w: number, _d: number, b: BuildingTools) {
  const src = prepareWeteringShell(source as unknown as MultiPandSrc, true);

  const fCanal: Front = {
    tag: 'w01-89',
    a: [5.91, 10.57],
    b: [5.52, -7.83],
    n: norm2(0.9998, -0.0217),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 10.67],
        bands: [[0.90, C.plinth], [99, C.stone]],
        wins: [
          {s: 2.00, w: 1.25, y: [0.45, 3.35], o: SASH(2)},
          {s: 5.33, w: 1.95, y: [0.25, 3.85], o: DOOR(C.walnut)},
          {s: 8.65, w: 1.25, y: [0.45, 3.35], o: SASH(2)},
          ...bayRow(0.90, 9.75, 3, [R1, R2], {margin: 0.50, winW: 1.25, sashO: SASH(2)}),
        ],
      },
      {
        s: [10.67, 18.40],
        bands: [[0.85, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 12.10, w: 1.10, y: [0.45, 2.95], o: SASH(2)},
          {s: 13.80, w: 1.10, y: [0.45, 2.95], o: SASH(2)},
          {s: 15.50, w: 1.10, y: [0.45, 2.95], o: SASH(2)},
          {s: 17.20, w: 1.00, y: [0.20, 2.95], o: DOOR(C.dark)},
          ...bayRow(11.15, 17.90, 4, [R1, R2], {margin: 0.40, winW: 1.05, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fCanal);
      drawPortalAt(tools, F, 5.33, 0.25, 3.85, 2.40, C.stone, fl(5.33));
      drawBalconyAt(tools, F, 5.33, 4.10, 2.55, 0.85, C.stone, C.charcoal, fl(5.33));
      drawCorniceAt(tools, F, 0.00, 10.67, 11.15, 11.55, C.stone, 5, undefined, fl(5.33));
      drawCorniceAt(tools, F, 10.67, 18.40, 10.75, 11.10, C.frame, 0, undefined, fl(14.5));
    },
  };

  const fLooiers156: Front = {
    tag: 'w03-11',
    a: [5.52, -7.83],
    b: [-5.66, -9.96],
    n: norm2(0.1865, -0.9825),
    ownEdge: true,
    segs: [
      houseSeg(0.00, 8.99, [[0.85, C.plinth], [99, C.charcoal]], [R1, R2], {
        nBays: 3, doorIdx: 1, groundY: RG_STOOP, doorY: [0.75, 3.05], winW: 1.15,
        extraWins: [{s: 7.45, w: 1.25, y: [0.16, 0.76], o: RIBBON(2, 1)}],
      }),
      houseSeg(8.99, 11.39, [[0.85, C.plinth], [99, C.charcoal]], [[4.05, 6.25]], {
        nBays: 1, doorIdx: 0, groundY: RG_STOOP, doorY: [0.75, 2.95], winW: 1.00,
      }),
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fLooiers156);
      drawStoopAt(tools, F, 4.50, 1.45, 0.72, 0.75, true, fl(4.50));
      drawCorniceAt(tools, F, 0.00, 8.99, 10.55, 10.90, C.frame, 0, undefined, fl(4.50));
    },
  };

  const fSouth130: Front = {
    tag: 'w02-189',
    a: [-8.57, 8.30],
    b: [5.92, 10.59],
    n: norm2(-0.1562, 0.9877),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 3.47],
        bands: [[0.85, C.plinth], [99, C.brick]],
        wins: bayRow(0.55, 2.95, 1, [RG_ST, R1, R2], {margin: 0.45, winW: 1.05, sashO: SASH(2)}),
      },
      {
        s: [3.78, 14.67],
        bands: [[0.85, C.plinth], [99, C.stone]],
        wins: [
          {s: 6.40, w: 3.40, y: [0.15, 2.75], o: SHOP(2, C.dark)},
          {s: 11.80, w: 1.15, y: [0.45, 2.95], o: SASH(2)},
          ...bayRow(4.45, 14.00, 3, [R1, R2], {margin: 0.50, winW: 1.15, sashO: SASH(2)}),
        ],
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fCanal, fLooiers156, fSouth130]),
    wall: C.stone,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 12.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
