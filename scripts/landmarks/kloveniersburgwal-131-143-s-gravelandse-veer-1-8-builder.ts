import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './kloveniersburgwal-131-143-s-gravelandse-veer-1-8-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCanopyAt,
  drawCorniceAt,
  drawOrielAt,
  drawPilastersAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  RG,
  safeBayRow,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './af08-south-kit';

/**
 * Kloveniersburgwal 131-143 & 's-Gravelandse Veer 1-8 (12 panden):
 * Charcoal Kloveniersburgwal 131 café corner with cream awnings, brown-brick #133-135,
 * ornate red-brick #137-139 with sandstone speklagen & pilasters, curved white-stuccoed
 * #141-143 corner mansion with stone stoop, and 's-Gravelandse Veer 5-8 with projecting
 * wooden oriel & balcony.
 */
export function buildKloveniersburgwal131143SGravelandseVeer18(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  // NW Kloveniersburgwal 131-143 quay (w02-298 + w04-301 + w05-298, 50.03 m)
  const fKlov: Front = {
    tag: 'w02-298',
    a: [-13.43, -12.32],
    b: [-37.89, 31.32],
    n: norm2(-0.8723, -0.4890),
    ownEdge: true,
    segs: [
      // #131 (p0, s=0..9.37): charcoal brick over white café base
      {
        s: [0, 9.37],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: [
          {s: 8.2, w: 1.15, y: [0.20, 2.95], o: DOOR(C.dark)},
          {s: 2.6, w: 2.30, y: [0.35, 2.85], o: SHOP(2)},
          {s: 5.5, w: 2.30, y: [0.35, 2.85], o: SHOP(2)},
          ...safeBayRow(0.4, 9.0, 4, [R1, R2, R3], 15.60, {margin: 0.45, winW: 1.05, sashCols: 2}),
        ],
      },
      // #133-135 (p1, p2, s=9.68..21.63): brown brick townhouses
      {
        s: [9.68, 21.63],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 11.4, w: 1.05, y: [0.20, 2.80], o: DOOR(C.frame)},
          {s: 14.5, w: 2.80, y: [0.25, 2.80], o: DOOR(C.dark)},
          {s: 18.8, w: 2.60, y: [0.25, 2.80], o: SHOP(3)},
          ...safeBayRow(9.9, 21.4, 5, [R1, R2, R3], 13.20, {margin: 0.45, winW: 1.00, sashCols: 2}),
        ],
      },
      // #137-139 (p4, s=21.63..33.89, stepTop=17.38): ornate red brick with sandstone speklagen & pilasters
      {
        s: [21.63, 33.89],
        bands: [[3.25, C.red], [99, C.red]],
        wins: [
          {s: 25.0, w: 1.15, y: [0.20, 2.90], o: DOOR(C.stone)},
          {s: 29.8, w: 1.25, y: [0.20, 2.95], o: DOOR(C.stone)},
          {s: 22.8, w: 1.15, y: RG, o: SASH(2)},
          {s: 27.4, w: 1.15, y: RG, o: SASH(2)},
          {s: 32.4, w: 1.15, y: RG, o: SASH(2)},
          ...safeBayRow(21.9, 33.6, 5, [R1, R2, R3, R4], 17.20, {margin: 0.55, winW: 1.10, sashCols: 2}),
        ],
      },
      // #141-143 corner (p7, p9, s=33.89..50.03): white stuccoed corner mansion
      {
        s: [33.89, 50.03],
        bands: [[0.85, C.plinth], [99, C.stone]],
        wins: [
          {s: 36.8, w: 1.10, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 44.8, w: 1.25, y: [0.75, 3.25], o: DOOR(C.dark)},
          ...safeBayRow(40.5, 43.3, 1, [RG], 3.40, {margin: 0.30, winW: 1.05, sashCols: 2}),
          ...safeBayRow(46.5, 49.4, 1, [RG], 3.40, {margin: 0.30, winW: 1.05, sashCols: 2}),
          ...safeBayRow(34.2, 50.0, 5, [R1, R2], 11.10, {margin: 0.55, winW: 1.10, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fk = frontOutFn(src, fKlov);
      drawAwningAt(tools, F, 2.6, 2.95, 2.40, 0.85, C.stone, fk(2.6));
      drawAwningAt(tools, F, 5.5, 2.95, 2.40, 0.85, C.stone, fk(5.5));
      drawCorniceAt(tools, F, 0.2, 9.25, 3.25, 3.65, C.stone, 0, undefined, fk(4.7));
      drawCorniceAt(tools, F, 9.8, 21.5, 12.90, 13.35, C.stone, 4, undefined, fk(15.6));
      drawSpeklagenAt(tools, F, 21.8, 33.7, [3.35, 6.85, 9.95, 13.20], C.stone, fk(27.7));
      drawPilastersAt(tools, F, [24.0, 27.8, 31.6], 3.4, 16.8, 0.32, C.stone, fk(27.7) + 0.05);
      drawCanopyAt(tools, F, 29.8, 3.05, 1.85, 0.90, C.charcoal, C.stone, fk(29.8));
      drawPortalAt(tools, F, 25.0, 0.15, 2.95, 1.45, C.stone, fk(25.0));
      drawCorniceAt(tools, F, 21.8, 33.7, 16.80, 17.35, C.stone, 5, undefined, fk(27.7));
      drawStoopAt(tools, F, 44.8, 1.85, 0.75, 1.25, true, fk(44.8));
      drawCorniceAt(tools, F, 40.0, 49.9, 10.80, 11.25, C.stone, 0, undefined, fk(44.8));
    },
  };

  // S 's-Gravelandse Veer 1-8 (w01-176 + w03-173, 38.79 m)
  const fGrav: Front = {
    tag: 'w01-176',
    a: [-22.55, 32.68],
    b: [15.86, 27.25],
    n: norm2(0.1398, 0.9902),
    ownEdge: true,
    segs: [
      {
        s: [0, 16.16],
        bands: [[0.85, C.plinth], [99, C.stone]],
        wins: [
          {s: 6.8, w: 1.15, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 13.5, w: 2.20, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(0.5, 15.8, 5, [R1, R2], 11.30, {margin: 0.50, winW: 1.10, sashCols: 2}),
        ],
      },
      {
        s: [16.64, 21.28],
        bands: [[99, C.stone]],
        wins: [
          {s: 19.0, w: 3.10, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(16.8, 21.1, 2, [R2, R3], 16.00, {margin: 0.40, winW: 1.05, sashCols: 2}),
        ],
      },
      {
        s: [22.59, 27.46],
        bands: [[3.25, C.charcoal], [99, C.plinth]],
        wins: [
          {s: 23.8, w: 1.00, y: [0.20, 2.85], o: DOOR(C.dark)},
          {s: 26.0, w: 1.95, y: [0.35, 2.85], o: SHOP(2)},
          ...safeBayRow(22.8, 27.2, 2, [R1, R2, R3], 14.90, {margin: 0.40, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [28.40, 38.79],
        bands: [[3.25, C.brick], [99, C.charcoal]],
        wins: [
          {s: 30.8, w: 1.15, y: [0.20, 2.85], o: DOOR(C.red)},
          {s: 34.8, w: 2.40, y: [0.25, 2.85], o: SHOP(2)},
          ...safeBayRow(28.6, 38.5, 4, [R1, R2, R3], 15.90, {margin: 0.50, winW: 1.10, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fg = frontOutFn(src, fGrav);
      drawOrielAt(tools, F, 19.0, 3.85, 6.75, 3.40, 0.80, C.stone, C.flatRoof, fg(19.0));
      drawCorniceAt(tools, F, 16.7, 21.2, 15.80, 16.25, C.stone, 0, undefined, fg(19.0));
      drawCorniceAt(tools, F, 28.5, 38.6, 15.60, 16.05, C.stone, 0, undefined, fg(33.5));
    },
  };

  // SW 's-Gravelandse Veer 1-2 south curve (w03-173, 51.89 m)
  const fGravWest: Front = {
    tag: 'w03-173',
    a: [-37.01, 32.57],
    b: [14.53, 26.51],
    n: norm2(0.1168, 0.9932),
    ownEdge: true,
    segs: [
      {
        s: [0, 14.32],
        bands: [[0.85, C.plinth], [99, C.stone]],
        wins: [
          {s: 7.2, w: 1.25, y: [0.75, 3.25], o: DOOR(C.dark)},
          ...safeBayRow(0.5, 14.0, 4, [R1, R2], 10.45, {margin: 0.50, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      drawStoopAt(tools, F, 7.2, 1.80, 0.75, 1.25, true, 0.45);
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fKlov, fGrav, fGravWest],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 99,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
