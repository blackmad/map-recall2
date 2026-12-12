import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './tweede-weteringplantsoen-21-den-texstraat-8-16-footprints.json';
import {
  bayRow,
  C,
  defaultDenTexZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawDormerAt,
  drawSpeklagenAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareDenTexShell,
  R1,
  R2,
  R3,
  RG_ST,
  RG_STOOP,
  RIBBON,
  SASH,
  SHOP,
  slab,
  type MultiPandSrc,
} from './ah07-west-kit';

/**
 * Tweede Weteringplantsoen 21 & Den Texstraat 8-16 (6 pands):
 * - Den Texstraat 14-16 (1884): Hotel Asterisk charcoal brick with stone speklagen, olive awnings & hanging sign
 * - Den Texstraat 8-12 (1851-1868): eclectic brick row with white/stone speklagen, balconies & mansard dormers
 * - Tweede Weteringplantsoen 21 (1970): curved dark-brick office complex with continuous concrete lintel bands
 *   and cantilevered rooftop canopy with green Heineken fascia.
 */
export function buildTweedeWeteringplantsoen21DenTexstraat816(_w: number, _d: number, b: BuildingTools) {
  const src = prepareDenTexShell(source as unknown as MultiPandSrc, true);

  const fAsterisk: Front = {
    tag: 'w08-6',
    a: [54.41, -26.83],
    b: [42.29, -28.13],
    n: norm2(0.1066, -0.9943),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 12.19],
        bands: [[0.45, C.plinth], [3.55, C.stone], [99, C.charcoal]],
        wins: [
          {s: 1.05, w: 0.95, y: [0.20, 2.90], o: DOOR(C.dark)},
          ...bayRow(1.85, 7.65, 3, [[0.85, 2.85]], {margin: 0.30, winW: 1.15, sashO: SASH(2)}),
          {s: 8.65, w: 1.35, y: [0.20, 2.95], o: DOOR(C.walnut)},
          ...bayRow(9.55, 11.90, 2, [[0.85, 2.85]], {margin: 0.20, winW: 0.95, sashO: SASH(2)}),
          ...bayRow(0.35, 11.85, 6, [R1, R2, R3], {margin: 0.35, winW: 1.15, sashO: SASH(2)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fAsterisk);
      drawSpeklagenAt(tools, F, 0.15, 12.05, [4.85, 6.45, 7.75, 9.25, 10.65], C.stone, fl(6.0));
      for (const sx of [1.10, 3.05, 5.05, 7.05, 9.65]) {
        drawAwningAt(tools, F, sx, 3.00, 1.65, 0.65, 0.85, C.gold, fl(sx));
      }
      // Vertical Hotel Asterisk projecting blade sign
      slab(tools, F.f, 2.15, 5.15, 0.22, 2.40, 0.85, C.dark, fl(2.15) - 0.05);
      drawCorniceAt(tools, F, 0.00, 12.19, 12.50, 13.05, C.frame, 6, undefined, fl(6.0));
    },
  };

  const fNorth: Front = {
    tag: 'w01-6',
    a: [42.22, -28.13],
    b: [-13.60, -33.86],
    n: norm2(0.1021, -0.9948),
    ownEdge: true,
    segs: [
      // #12 (s=0..6.2)
      houseSeg(0.00, 6.20, [[0.55, C.plinth], [99, C.walnut]], [R1, R2], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.25, 2.95], winW: 1.05,
      }),
      // #10 (s=6.2..12.6)
      houseSeg(6.20, 12.60, [[0.55, C.plinth], [99, C.red]], [R1, R2, R3], {
        nBays: 3, doorIdx: 2, groundY: RG_ST, doorY: [0.25, 2.95], winW: 1.05,
      }),
      // #8B-C (s=12.6..19.8)
      houseSeg(12.60, 19.80, [[0.65, C.plinth], [99, C.brick]], [R1, R2], {
        nBays: 6, doorIdx: [1, 3], groundY: RG_STOOP, doorY: [0.35, 2.95], winW: 0.82, margin: 0.30,
      }),
      // Stairwell link #8A (s=19.8..22.8)
      {
        s: [19.80, 22.80],
        bands: [[99, C.plinth]],
        wins: [
          {s: 21.30, w: 1.35, y: [0.25, 2.95], o: DOOR(C.dark)},
          {s: 21.30, w: 1.15, y: [3.65, 11.20], o: RIBBON(1, 4)},
        ],
      },
      // Tweede Weteringplantsoen 21 north wing (s=22.8..56.11)
      {
        s: [22.80, 56.11],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          {s: 26.80, w: 1.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...bayRow(30.50, 54.80, 7, [[0.85, 2.65]], {margin: 0.45, winW: 1.25, sashO: SASH(1)}),
          ...bayRow(23.50, 55.40, 14, [[4.15, 6.55], [7.75, 10.15]], {margin: 0.40, winW: 1.25, sashO: SASH(1)}),
          ...bayRow(29.50, 55.40, 11, [[11.35, 13.75]], {margin: 0.40, winW: 1.25, sashO: SASH(1)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNorth);
      drawSpeklagenAt(tools, F, 0.15, 6.05, [4.65, 6.15, 7.65, 9.05], C.stone, fl(3.0));
      drawSpeklagenAt(tools, F, 6.35, 12.45, [3.65, 6.65, 9.55], C.plinth, fl(9.4));
      drawSpeklagenAt(tools, F, 12.75, 19.65, [4.65, 6.15, 7.65, 9.05], C.stone, fl(16.2));
      drawBalconyAt(tools, F, 14.20, 4.00, 1.85, 0.70, C.dark, fl(14.20));
      drawBalconyAt(tools, F, 18.20, 4.00, 1.85, 0.70, C.dark, fl(18.20));
      drawCorniceAt(tools, F, 0.00, 6.20, 9.65, 10.10, C.frame, 2, undefined, fl(3.1));
      drawCorniceAt(tools, F, 6.20, 12.60, 12.45, 12.90, C.brick, 4, undefined, fl(9.4));
      drawCorniceAt(tools, F, 12.60, 19.80, 9.65, 10.10, C.frame, 4, undefined, fl(16.2));
      drawDormerAt(tools, F, 1.80, 10.35, 1.45, 1.45, 0.90, C.frame, C.flatRoof, fl(1.80) - 0.40);
      drawDormerAt(tools, F, 4.60, 10.35, 1.45, 1.45, 0.90, C.frame, C.flatRoof, fl(4.60) - 0.40);
      drawDormerAt(tools, F, 14.30, 10.35, 1.45, 1.45, 0.90, C.frame, C.flatRoof, fl(14.30) - 0.40);
      drawDormerAt(tools, F, 18.10, 10.35, 1.45, 1.45, 0.90, C.frame, C.flatRoof, fl(18.10) - 0.40);
      drawSpeklagenAt(tools, F, 22.80, 56.11, [3.45, 7.05, 10.65, 14.25], C.stone, fl(40.0));
    },
  };

  const fWest21: Front = {
    tag: 'w03-277',
    a: [-13.60, -33.86],
    b: [-18.02, 4.17],
    n: norm2(-0.9933, -0.1154),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 38.29],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(1.20, 17.50, 5, [[0.85, 2.75]], {margin: 0.45, winW: 1.35, sashO: SASH(1)}),
          {s: 21.50, w: 2.20, y: [0.25, 2.85], o: DOOR(C.dark)},
          {s: 29.80, w: 3.40, y: [0.25, 2.85], o: SHOP(3, C.dark)},
          ...bayRow(0.80, 37.50, 15, [[4.15, 6.55], [7.75, 10.15], [11.35, 13.75]], {
            margin: 0.45, winW: 1.35, sashO: SASH(1),
          }),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fWest21);
      drawSpeklagenAt(tools, F, 0.00, 38.29, [3.45, 7.05, 10.65, 14.25], C.stone, fl(19.0));
    },
  };

  const fSouth21: Front = {
    tag: 'w02-186',
    a: [-1.59, 13.07],
    b: [46.74, 18.07],
    n: norm2(-0.1029, 0.9947),
    ownEdge: true,
    segs: [
      {
        s: [0.00, 12.60],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(0.60, 12.00, 4, [[0.55, 2.85]], {margin: 0.35, winW: 1.75, sashO: SASH(2, C.walnut)}),
          ...bayRow(0.55, 12.05, 6, [[4.15, 6.55], [7.75, 10.15], [11.35, 13.75]], {
            margin: 0.30, winW: 1.45, sashO: RIBBON(2, 1),
          }),
        ],
      },
      {
        s: [12.60, 48.59],
        bands: [[3.45, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(13.20, 47.90, 12, [[0.55, 2.85]], {margin: 0.35, winW: 1.95, sashO: RIBBON(2, 1)}),
          ...bayRow(13.20, 47.90, 16, [[4.15, 6.55], [7.75, 10.15], [11.35, 13.75]], {
            margin: 0.35, winW: 1.35, sashO: SASH(1),
          }),
        ],
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fSouth21);
      drawSpeklagenAt(tools, F, 0.00, 48.59, [3.45, 7.05, 10.65, 14.25], C.stone, fl(24.0));
      // Iconic cantilevered Heineken rooftop canopy & green lettering fascia
      slab(tools, F.f, 25.50, 15.60, 26.50, 0.85, 2.30, C.stone, fl(25.50) - 0.15);
      slab(tools, F.f, 22.80, 15.10, 10.50, 0.85, 0.35, C.copper, fl(22.80) + 1.05);
      slab(tools, F.f, 16.50, 15.15, 0.90, 0.90, 0.38, C.frame, fl(16.50) + 1.06);
    },
  };

  const {isPlain, zoneForWall} = defaultDenTexZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fAsterisk, fNorth, fWest21, fSouth21]),
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 15.2,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
