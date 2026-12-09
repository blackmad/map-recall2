import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './utrechtsestraat-127-133-utrechtsedwarsstraat-71-91-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawAwningAt,
  drawBalconyAt,
  drawCorniceAt,
  drawGableTrimAt,
  drawJulietRailAt,
  drawOrielAt,
  drawPortalAt,
  drawSpeklagenAt,
  drawStepGableAt,
  drawStoopAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RG,
  RIBBON,
  SASH,
  SHOP,
  shopBay,
  type MultiPandSrc,
} from './ag01-east-kit';

/**
 * Utrechtsestraat 127-133 & Utrechtsedwarsstraat 71-91 (12 pands):
 * - Utrechtsestraat #127 (p0): ornate red-brick facade with stone speklagen, arched 1st-floor sashes & pedimented gable
 * - #129 (p1, GM 201059): dark slate-charcoal 2-bay house with white cornice & dormer
 * - #131 (p2): cream-plastered 2-bay house with white cornice
 * - #133 (p3): warm brown brick 2-bay house with white shopfront & cornice
 * - Utrechtsedwarsstraat #71 (p4, RM 5832): brown brick corner house with white cornice & box dormer
 * - #75-#79 (p5-p6): 1993 red-brick/balcony infill + brown-brick 3-bay house
 * - #81 (p7, 1990): white-grey modern house with projecting canted glass bay window
 * - #85-#91 (p8-p11): brown brick #85 over dark shopfront, red-brick spout gable #87, pale RM 5804 bell gable #89, red-brick #91.
 */
export function buildUtrechtsestraat127133Utrechtsedwarsstraat7191(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const RG_ST: [number, number] = [0.40, 2.85];

  const fUtrecht: Front = {
    tag: 'w03-257',
    a: [-11.26, 1.33],
    b: [-6.58, 21.82],
    n: norm2(-0.9750, 0.2224),
    ownEdge: true,
    segs: [
      // #127 (p0, s 0..4.07, step=12.00, yt=14.79)
      {
        s: [0, 4.07],
        bands: [[3.55, C.charcoal], [99, C.red]],
        wins: shopBay(0, 4.07, [R1, R2, [10.45, 12.15]], {nUpper: 2, shopY: [0.25, 3.05], shopCols: 2, winW: 1.00}),
      },
      // #129 (p1, s 4.07..7.98, step=10.43, yt=12.30)
      {
        s: [4.07, 7.98],
        bands: [[3.45, C.charcoal], [99, C.charcoal]],
        wins: shopBay(4.07, 7.98, [R1, R2], {nUpper: 2, shopY: [0.25, 2.95], shopCols: 2, winW: 1.05}),
      },
      // #131 (p2, s 8.30..11.84, yt=12.09)
      {
        s: [8.30, 11.84],
        bands: [[3.45, C.charcoal], [99, C.stone]],
        wins: shopBay(8.30, 11.84, [R1, R2], {nUpper: 2, shopY: [0.25, 2.95], shopCols: 2, winW: 0.98}),
      },
      // #133 (p3, s 11.84..15.65, step=11.31, yt=12.60)
      {
        s: [11.84, 15.65],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: shopBay(11.84, 15.65, [R1, R2], {nUpper: 2, shopY: [0.25, 2.95], shopCols: 2, winW: 1.02}),
      },
      // #71 corner west front (p4, s 15.65..21.02, step=15.00, yt=15.98)
      {
        s: [15.65, 21.02],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: shopBay(15.65, 21.02, [R1, R2, R3], {nUpper: 3, shopY: [0.25, 3.05], shopCols: 3, winW: 1.00}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fUtrecht);
      drawSpeklagenAt(tools, F, 0.08, 4.00, [4.05, 6.95, 9.95], C.stone, fl(2.03));
      drawStepGableAt(tools, F, 2.03, 11.85, 3.80, 14.65, C.stone, 3, fl(2.03));
      drawCorniceAt(tools, F, 4.15, 7.90, 9.95, 10.65, C.stone, 2, undefined, fl(6.02));
      drawCorniceAt(tools, F, 8.35, 11.78, 10.05, 10.65, C.stone, 2, undefined, fl(10.07));
      drawCorniceAt(tools, F, 11.90, 15.58, 10.85, 11.45, C.stone, 2, undefined, fl(13.75));
      drawCorniceAt(tools, F, 15.72, 20.95, 14.35, 15.10, C.stone, 4, 18.33, fl(18.33));
    },
  };

  const fDwars: Front = {
    tag: 'w01-164',
    a: [-5.74, 21.61],
    b: [45.01, 5.69],
    n: norm2(0.2993, 0.9541),
    ownEdge: true,
    segs: [
      // #71 south flank (p4, s 0..9.28, yt=15.28)
      {
        s: [0, 9.28],
        bands: [[3.55, C.stone], [99, C.brick]],
        wins: shopBay(0, 9.28, [R1, R2, R3], {nUpper: 4, shopY: [0.25, 3.05], shopCols: 4, winW: 1.05}),
      },
      // #75 (p5, s 15.61..24.09, yt=11.68): 1993 brick + charcoal projecting balcony stack
      {
        s: [15.61, 24.09],
        bands: [[3.35, C.charcoal], [99, C.red]],
        wins: [
          {s: 17.50, w: 2.35, y: [0.20, 2.95], o: SHOP(2)},
          {s: 21.80, w: 2.60, y: [0.20, 2.95], o: SHOP(2)},
          ...[17.50, 21.80].flatMap(s => [
            {s, w: 2.25, y: [3.95, 6.45] as [number, number], o: RIBBON(2, 1)},
            {s, w: 2.25, y: [7.25, 9.65] as [number, number], o: RIBBON(2, 1)},
          ]),
        ],
      },
      // #79 (p6, s 24.09..27.98, yt=11.81)
      {
        s: [24.09, 27.98],
        bands: [[99, C.brick]],
        wins: bayRow(24.09, 27.98, 3, [RG_ST, R1, R2], {doorIdx: 2, yGroundDoor: [0.20, 2.85], winW: 0.78}),
      },
      // #81 (p7, s 27.98..34.29, yt=14.86): 1990 pale concrete/stone with projecting glass bay
      {
        s: [27.98, 34.29],
        bands: [[3.45, C.plinth], [99, C.stone]],
        wins: [
          {s: 29.85, w: 2.20, y: [0.25, 2.95], o: SHOP(2)},
          {s: 32.85, w: 1.20, y: [0.15, 2.95], o: DOOR(C.dark)},
          ...[29.30, 32.20].flatMap(s => [
            {s, w: 1.45, y: [4.05, 6.55] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.45, y: [7.25, 9.65] as [number, number], o: RIBBON(2, 1)},
            {s, w: 1.45, y: [10.35, 12.25] as [number, number], o: RIBBON(2, 1)},
          ]),
        ],
      },
      // #85 (p8, s 34.29..39.58, yt=13.18)
      {
        s: [34.29, 39.58],
        bands: [[3.45, C.charcoal], [99, C.brick]],
        wins: shopBay(34.29, 39.58, [R1, R2], {nUpper: 3, shopY: [0.25, 2.95], shopCols: 3, winW: 0.95}),
      },
      // #87 (p9, s 39.58..44.87, step=7.49, yt=13.31): red-brick spout gable
      {
        s: [39.58, 44.87],
        bands: [[3.35, C.charcoal], [99, C.red]],
        wins: [
          {s: 42.20, w: 3.40, y: [0.20, 2.85], o: SHOP(3)},
          ...[40.65, 42.22, 43.80].flatMap(s => [
            {s, w: 0.95, y: R1, o: SASH(2)},
            {s, w: 0.95, y: [7.25, 9.15] as [number, number], o: SASH(2)},
          ]),
        ],
      },
      // #89 (p10, s 44.87..48.98, step=7.21, yt=10.87): RM 5804 pale stone-brick bell gable
      {
        s: [44.87, 48.98],
        bands: [[99, C.plinth]],
        wins: [
          {s: 45.85, w: 1.35, y: [0.45, 2.85], o: SASH(2)},
          {s: 47.95, w: 1.00, y: [0.20, 2.85], o: DOOR(C.dark)},
          ...[45.85, 47.95].map(s => ({s, w: 1.05, y: R1, o: SASH(2)})),
          {s: 46.92, w: 0.95, y: [7.55, 9.25], o: SASH(1)},
        ],
      },
      // #91 (p11, s 48.98..53.19, step=10.61, yt=13.15)
      {
        s: [48.98, 53.19],
        bands: [[3.35, C.charcoal], [99, C.red]],
        wins: bayRow(48.98, 53.19, 3, [RG_ST, R1, R2], {doorIdx: 0, yGroundDoor: [0.20, 2.85], winW: 0.85}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fDwars);
      drawCorniceAt(tools, F, 0.10, 9.20, 14.35, 15.10, C.stone, 5, undefined, fl(4.64));
      // #75 projecting balconies
      drawBalconyAt(tools, F, 21.80, 3.80, 3.60, 0.85, C.charcoal, C.charcoal, fl(21.80));
      drawBalconyAt(tools, F, 21.80, 7.05, 3.60, 0.85, C.charcoal, C.charcoal, fl(21.80));
      // #79 cornice
      drawCorniceAt(tools, F, 24.15, 27.90, 11.15, 11.75, C.stone, 2, undefined, fl(26.03));
      // #81 projecting glazed bay oriel & balconies
      drawOrielAt(tools, F, 32.00, 3.85, 10.15, 2.65, 0.85, C.plinth, C.frame, fl(32.00));
      drawBalconyAt(tools, F, 32.80, 10.30, 1.85, 0.70, C.stone, C.charcoal, fl(32.80));
      // #85 awning & wide eaves
      drawAwningAt(tools, F, 36.93, 3.15, 4.90, 0.70, C.charcoal, fl(36.93));
      drawCorniceAt(tools, F, 34.35, 39.50, 12.25, 13.05, C.stone, 3, undefined, fl(36.93));
      // #87 Juliet rails & spout gable
      drawJulietRailAt(tools, F, 42.22, 4.40, 1.15, C.charcoal, fl(42.22));
      drawJulietRailAt(tools, F, 42.22, 7.30, 1.15, C.charcoal, fl(42.22));
      drawGableTrimAt(tools, F, 42.22, 9.25, 3.80, 13.10, C.stone, true, fl(42.22));
      // #89 white door surround, stoop & bell gable
      drawStoopAt(tools, F, 47.95, 1.5, 0.35, 0.70, false, fl(47.95));
      drawPortalAt(tools, F, 47.95, 0.20, 2.95, 1.35, C.stone, fl(47.95));
      drawGableTrimAt(tools, F, 46.92, 7.20, 3.40, 10.75, C.stone, false, fl(46.92));
      // #91 cornice
      drawCorniceAt(tools, F, 49.05, 53.10, 10.35, 10.95, C.stone, 2, undefined, fl(51.08));
    },
  };

  // Recessed Utrechtsedwarsstraat 71B-75 infill (Cluster 9: s 0..20.08)
  const fRecessed: Front = {
    tag: 'w05-344',
    a: [11.53, 11.16],
    b: [-7.80, 16.59],
    n: norm2(-0.2702, -0.9628),
    ownEdge: true,
    segs: [
      {
        s: [0, 3.86],
        bands: [[99, C.brick]],
        wins: bayRow(0, 3.86, 2, [RG_ST, R1, R2], {winW: 0.90}),
      },
      {
        s: [10.18, 20.08],
        bands: [[3.45, C.stone], [99, C.brick]],
        wins: bayRow(10.18, 20.08, 4, [RG_ST, R1, R2, R3], {doorIdx: 0, yGroundDoor: [0.20, 2.85], winW: 1.05}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fUtrecht, fDwars, fRecessed],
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
