import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './leidsegracht-1-15-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawPortalAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  RG,
  SASH,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Leidsegracht 1-15 (7 pands):
 * #1 charcoal 2-storey house and #3 warm brown brick 5-bay house with white eaves cornices and roof dormers,
 * #5-#7 tall brown brick neck gables with sandstone cheek scrolls, #9 5-bay classical portal mansion,
 * #11 neck-gable house, and #13-#15 brown brick canal houses with sandstone portico balcony.
 */
export function buildLeidsegracht115(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fCanal: Front = {
    tag: 'w01-330',
    a: [22.72, -20.84],
    b: [-31.74, 10.44],
    n: norm2(-0.4980, -0.8670),
    ownEdge: true,
    segs: [
      // #1 (p0, s 0..8.92, yt=10.63)
      {
        s: [0, 8.92],
        bands: [[1.15, C.plinth], [99, C.charcoal]],
        wins: bayRow(0, 8.92, 4, [[1.55, 4.35], [5.15, 7.55]], {doorIdx: 1, margin: 0.65, winW: 1.05, yGroundDoor: [1.35, 4.35]}),
      },
      // #3 (p1, s 8.92..18.85, yt=10.37)
      {
        s: [8.92, 18.85],
        bands: [[1.25, C.plinth], [99, C.brick]],
        wins: bayRow(8.92, 18.85, 5, [[1.55, 4.35], [5.15, 7.55]], {doorIdx: 2, margin: 0.65, winW: 1.00, yGroundDoor: [1.45, 4.35]}),
      },
      // #5 (p2, s 18.85..25.34, st=13.10, yt=18.38)
      {
        s: [18.85, 25.34],
        bands: [[1.40, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(18.85, 25.34, 2, [[1.65, 4.10], R1, R2, R3], {margin: 0.90, winW: 1.15}),
          {s: 22.10, w: 0.95, y: [13.55, 15.15], o: SASH(2)},
        ],
      },
      // #7 (p3, s 25.34..31.59, st=12.30, yt=15.09)
      {
        s: [25.34, 31.59],
        bands: [[1.50, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(25.34, 31.59, 3, [[1.65, 4.10], R1, R2], {doorIdx: 2, margin: 0.55, winW: 1.05}),
          ...bayRow(25.34, 31.59, 3, [[10.05, 11.45]], {margin: 0.55, winW: 0.95, sashCols: 1}),
        ],
      },
      // #9 (p4, s 31.96..43.95, yt=13.11)
      {
        s: [31.96, 43.95],
        bands: [[1.65, C.plinth], [99, C.brick]],
        wins: [
          {s: 37.95, w: 1.15, y: [1.75, 3.95], o: DOOR(C.dark)},
          ...[33.55, 35.75, 40.15, 42.35].map(sx => ({s: sx, w: 1.10, y: [1.85, 4.05] as [number, number], o: SASH(2)})),
          ...bayRow(31.96, 43.95, 5, [R1, R2, [10.05, 11.75]], {margin: 0.85, winW: 1.08}),
        ],
      },
      // #11 (p5, s 44.42..50.57, st=12.26, yt=17.42)
      {
        s: [44.42, 50.57],
        bands: [[1.50, C.plinth], [99, C.brick]],
        wins: bayRow(44.42, 50.57, 3, [[1.65, 4.05], R1, R2, [10.10, 11.65]], {doorIdx: 2, margin: 0.55, winW: 1.00}),
      },
      // #13-#15 (p6, s 51.22..62.81, yt=12.71)
      {
        s: [51.22, 62.81],
        bands: [[1.75, C.plinth], [99, C.brick]],
        wins: [
          ...bayRow(51.22, 56.90, 3, [[1.90, 4.10], R1, R2], {doorIdx: 1, margin: 0.55, winW: 1.00}),
          ...bayRow(57.10, 62.81, 3, [[1.90, 4.10], R1, R2], {doorIdx: 1, margin: 0.55, winW: 1.00}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fh = frontOutFn(src, fCanal);
      drawStoopAt(tools, F, 3.15, 1.50, 1.15, 1.25, true, fh(3.15));
      drawCorniceAt(tools, F, 0.10, 8.82, 9.40, 9.95, C.frame, 0, undefined, fh(4.4));

      drawStoopAt(tools, F, 13.88, 1.85, 1.25, 1.35, true, fh(13.88));
      drawCorniceAt(tools, F, 9.00, 18.75, 9.20, 9.75, C.frame, 0, undefined, fh(13.88));

      drawGableTrimAt(tools, F, 22.10, 13.10, 4.80, 18.15, C.stone, false, fh(22.10));
      drawStoopAt(tools, F, 29.85, 1.75, 1.35, 1.40, true, fh(29.85));
      drawGableTrimAt(tools, F, 28.46, 12.30, 4.60, 14.95, C.stone, true, fh(28.46));

      drawStoopAt(tools, F, 37.95, 2.30, 1.55, 1.65, true, fh(37.95));
      drawPortalAt(tools, F, 37.95, 1.65, 4.10, 1.85, C.stone, fh(37.95));
      drawCorniceAt(tools, F, 33.05, 43.80, 11.90, 12.48, C.frame, 6, undefined, fh(38.0));

      drawStoopAt(tools, F, 49.00, 1.65, 1.35, 1.35, true, fh(49.00));
      drawGableTrimAt(tools, F, 47.50, 12.26, 4.40, 17.15, C.stone, true, fh(47.50));

      drawStoopAt(tools, F, 54.06, 1.75, 1.55, 1.45, true, fh(54.06));
      drawPortalAt(tools, F, 54.06, 1.70, 4.20, 1.75, C.stone, fh(54.06));
      drawStoopAt(tools, F, 59.95, 2.20, 1.60, 1.70, true, fh(59.95));
      drawPortalAt(tools, F, 59.95, 1.70, 4.25, 2.25, C.stone, fh(59.95));
      drawBalconyAt(tools, F, 59.95, 4.30, 2.35, 0.85, C.stone, C.stone, fh(59.95));
      drawCorniceAt(tools, F, 51.30, 62.70, 11.45, 12.00, C.frame, 5, undefined, fh(57.0));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fCanal],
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
