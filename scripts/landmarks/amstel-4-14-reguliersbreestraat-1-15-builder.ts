import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './amstel-4-14-reguliersbreestraat-1-15-footprints.json';
import {
  C,
  defaultCanalZone,
  DOOR,
  drawBalconyAt,
  drawCanopyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawOrielAt,
  drawSpeklagenAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  R4,
  RG,
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

/**
 * Amstel 4-14 & Reguliersbreestraat 1-15 (10 pands):
 * Tall Amstel canal houses (#14 dark brick, #12 red-brick ornate speklagen + balcony oriel,
 * #10 tall 5-storey dark brick, #8 brown brick canted bay, #4A-G corner gable & oriels)
 * paired with Reguliersbreestraat 1-15 commercial retail shopfronts.
 */
export function buildAmstel414Reguliersbreestraat115(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fReguliers: Front = {
    tag: 'w01-206',
    a: [-1.21, 0.84],
    b: [42.51, 21.84],
    n: norm2(-0.433, 0.9014),
    ownEdge: true,
    segs: [
      // #1 (p0, s=0..3.16): stone corner
      {
        s: [0, 3.16],
        bands: [[3.35, C.charcoal], [99, C.stone]],
        wins: [
          {s: 2.48, w: 0.95, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...safeBayRow(1.81, 3.16, 1, [R1, R2, R3, R4], 15.0, {margin: 0.25, winW: 0.78, sashCols: 2}),
        ],
      },
      // #3 (p1, s=3.16..11.35): warm ochre/brick shopfront
      {
        s: [3.16, 11.17],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 5.55, w: 3.40, y: [0.25, 2.95], o: SHOP(3)},
          {s: 9.25, w: 2.65, y: [0.25, 2.95], o: SHOP(2)},
          ...safeBayRow(3.16, 11.17, 4, [R1, R2, R3], 12.45, {margin: 0.50, winW: 1.15, sashCols: 2}),
        ],
      },
      // #5 (p2, s=11.35..17.30): pale stone/grey 4-storey
      {
        s: [11.35, 17.30],
        bands: [[3.35, C.walnut], [99, C.stone]],
        wins: [
          {s: 14.32, w: 4.20, y: [0.25, 2.95], o: SHOP(4, C.walnut)},
          ...safeBayRow(11.35, 17.30, 3, [R1, R2, R3, R4], 15.75, {margin: 0.55, winW: 1.05, sashCols: 2}),
        ],
      },
      // #7 (p3, s=17.30..23.43): red brick with stone bands & dark shopfront
      {
        s: [17.30, 23.43],
        bands: [[3.35, C.charcoal], [99, C.red]],
        wins: [
          {s: 20.36, w: 4.50, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(17.30, 23.43, 3, [R1, R2, R3], 12.25, {margin: 0.55, winW: 1.05, sashCols: 2}),
        ],
      },
      // #9 (p4, s=23.43..29.62): white/cream commercial house
      {
        s: [23.43, 29.62],
        bands: [[3.35, C.stone], [99, C.stone]],
        wins: [
          {s: 26.52, w: 4.50, y: [0.25, 2.95], o: SHOP(4)},
          ...safeBayRow(23.43, 29.62, 3, [R1, R2, R3], 12.60, {margin: 0.55, winW: 1.10, sashCols: 2}),
        ],
      },
      // #11-13 (p6, s=29.62..37.87): tall red/brown brick
      {
        s: [29.62, 33.82],
        bands: [[3.35, C.stone], [99, C.red]],
        wins: [
          {s: 31.72, w: 2.95, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(29.62, 33.82, 2, [R1, R2, R3, R4], 14.55, {margin: 0.50, winW: 1.05, sashCols: 2}),
        ],
      },
      {
        s: [34.14, 37.87],
        bands: [[3.35, C.stone], [99, C.red]],
        wins: [
          {s: 36.78, w: 1.65, y: [0.25, 2.95], o: SHOP(2)},
          ...safeBayRow(35.70, 37.87, 1, [R1, R2, R3, R4, [15.1, 16.9]], 17.70, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      // #15 (p8, s=37.87..48.39): cream stuccoed facade
      {
        s: [38.62, 48.39],
        bands: [[3.45, C.stone], [99, C.stone]],
        wins: [
          {s: 43.50, w: 7.40, y: [0.25, 3.15], o: SHOP(6)},
          ...safeBayRow(38.62, 48.39, 5, [R1, R2, R3, R4], 16.0, {margin: 0.70, winW: 1.10, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fr = frontOutFn(src, fReguliers);
      drawCorniceAt(tools, F, 3.25, 11.10, 11.90, 12.45, C.stone, 4, undefined, fr(7.2));
      drawCorniceAt(tools, F, 11.40, 17.25, 15.10, 15.70, C.stone, 3, undefined, fr(14.3));
      drawSpeklagenAt(tools, F, 17.35, 23.35, [4.0, 6.9, 9.8], C.stone, fr(20.3));
      drawGableTrimAt(tools, F, 20.36, 12.30, 4.20, 14.50, C.stone, true, fr(20.36));
      drawCanopyAt(tools, F, 26.52, 3.35, 5.40, 0.90, C.charcoal, C.stone, fr(26.52));
      drawCorniceAt(tools, F, 38.70, 48.30, 15.35, 16.00, C.stone, 6, undefined, fr(43.5));
    },
  };

  const fAmstel: Front = {
    tag: 'w02-7',
    a: [50.01, 0.19],
    b: [25.04, -3.09],
    n: norm2(0.1302, -0.9915),
    ownEdge: true,
    segs: [
      // Amstel 14 (p9, s=0.16..6.05, st=13.24): dark brick 4-bay canal house
      {
        s: [0.16, 6.05],
        bands: [[3.35, C.stone], [99, C.charcoal]],
        wins: [
          {s: 3.10, w: 4.30, y: [0.25, 3.05], o: SHOP(4)},
          ...safeBayRow(0.16, 6.05, 4, [R1, R2, R3], 13.15, {margin: 0.45, winW: 0.85, sashCols: 2}),
        ],
      },
      // Amstel 12 (p7, s=6.69..12.25, yt=15.47): red-brick ornate house with balcony oriel
      {
        s: [6.69, 12.25],
        bands: [[3.35, C.stone], [99, C.red]],
        wins: [
          {s: 9.47, w: 4.10, y: [0.25, 3.05], o: SHOP(4)},
          ...safeBayRow(6.69, 8.10, 1, [R1], 15.40, {margin: 0.25, winW: 0.85, sashCols: 2}),
          ...safeBayRow(10.85, 12.25, 1, [R1], 15.40, {margin: 0.25, winW: 0.85, sashCols: 2}),
          ...safeBayRow(6.69, 12.25, 3, [R2, R3], 15.40, {margin: 0.55, winW: 1.05, sashCols: 2}),
        ],
      },
      // Amstel 10 (p6, s=12.25..19.01): tall 5-storey dark brick mansion
      {
        s: [12.25, 15.85],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: [
          {s: 14.05, w: 2.35, y: [0.25, 3.05], o: SHOP(2)},
          ...safeBayRow(12.25, 15.85, 2, [R1, R2, R3, R4], 15.10, {margin: 0.45, winW: 1.00, sashCols: 2}),
        ],
      },
      {
        s: [15.85, 19.01],
        bands: [[3.45, C.stone], [99, C.charcoal]],
        wins: [
          {s: 17.43, w: 2.05, y: [0.25, 3.05], o: SHOP(2)},
          ...safeBayRow(15.85, 19.01, 2, [R1, R2, R3, R4], 15.10, {margin: 0.35, winW: 0.90, sashCols: 2}),
        ],
      },
      // Amstel 8 (p5, s=19.01..25.18, st=12.69): brown brick 3-bay house
      {
        s: [19.01, 25.18],
        bands: [[3.35, C.charcoal], [99, C.brick]],
        wins: [
          {s: 20.55, w: 1.65, y: [0.25, 2.95], o: SHOP(2)},
          {s: 23.60, w: 1.65, y: [0.25, 2.95], o: DOOR(C.dark)},
          ...safeBayRow(19.01, 25.18, 3, [R1, R2, R3], 12.60, {margin: 0.55, winW: 1.10, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fa = frontOutFn(src, fAmstel);
      drawGableTrimAt(tools, F, 3.10, 13.25, 4.40, 16.20, C.stone, true, fa(3.10));
      drawSpeklagenAt(tools, F, 6.75, 12.15, [4.0, 6.9, 9.9, 12.6], C.stone, fa(9.47));
      drawOrielAt(tools, F, 9.47, 3.65, 6.85, 2.85, 0.70, C.stone, C.flatRoof, fa(9.47));
      drawBalconyAt(tools, F, 9.47, 6.85, 2.95, 0.75, C.stone, C.charcoal, fa(9.47));
      drawGableTrimAt(tools, F, 9.47, 13.20, 4.40, 16.50, C.stone, true, fa(9.47));
      drawCorniceAt(tools, F, 12.30, 18.95, 15.80, 16.45, C.stone, 5, undefined, fa(15.6));
      drawOrielAt(tools, F, 22.10, 3.65, 9.55, 2.15, 0.65, C.brick, C.flatRoof, fa(22.10));
    },
  };

  const fCornerN: Front = {
    tag: 'w04-17',
    a: [24.08, -3.32],
    b: [14.16, -6.28],
    n: norm2(0.2859, -0.9583),
    ownEdge: true,
    segs: [
      // Amstel 4F-G (p3, s=0..4.45): cream stuccoed gable house
      {
        s: [0.11, 4.45],
        bands: [[3.25, C.charcoal], [99, C.stone]],
        wins: [
          {s: 2.28, w: 2.95, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(0.11, 4.45, 2, [R2, R3], 12.55, {margin: 0.45, winW: 1.00, sashCols: 2}),
        ],
      },
      // Amstel 4A-B (p2, s=4.45..10.35): brown brick with canted oriel
      {
        s: [4.45, 9.00],
        bands: [[3.25, C.charcoal], [99, C.brick]],
        wins: [
          {s: 6.72, w: 3.15, y: [0.25, 2.95], o: SHOP(3)},
          ...safeBayRow(4.45, 5.55, 1, [R1, R2], 13.85, {margin: 0.15, winW: 0.75, sashCols: 2}),
          ...safeBayRow(7.90, 9.00, 1, [R1, R2], 13.85, {margin: 0.15, winW: 0.75, sashCols: 2}),
          ...safeBayRow(4.45, 9.00, 3, [R3], 13.85, {margin: 0.45, winW: 0.90, sashCols: 2}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fn = frontOutFn(src, fCornerN);
      drawOrielAt(tools, F, 2.28, 3.65, 6.75, 2.40, 0.65, C.stone, C.flatRoof, fn(2.28));
      drawGableTrimAt(tools, F, 2.28, 12.60, 3.60, 15.20, C.stone, true, fn(2.28));
      drawOrielAt(tools, F, 6.72, 3.65, 9.55, 2.20, 0.70, C.brick, C.flatRoof, fn(6.72));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(
    src,
    w => w.cx > 20.5 && w.cx < 26.0 && w.cz > -3.5 && w.cz < 7.0 && Math.abs(w.n[0]) > 0.8,
    C.brick,
  );
  buildHandBlock(b, {
    src: src as never,
    fronts: [fReguliers, fAmstel, fCornerN],
    wall: C.brick,
    roof: C.tile,
    ledge: C.stone,
    setbackAbove: 17.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
