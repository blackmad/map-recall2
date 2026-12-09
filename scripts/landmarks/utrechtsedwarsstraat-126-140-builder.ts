import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './utrechtsedwarsstraat-126-140-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawBalconyAt,
  drawCorniceAt,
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
 * Utrechtsedwarsstraat 126-140 (6 pands):
 * - #140 (p5, 1839): brown-brick 3-bay house over dark garage doors with cornice & central gabled dormer
 * - #138 (p4, 1811): dark charcoal 4-bay facade with alternating red doors & tall windows + deep white attic frieze cornice
 * - #134 (p3, 1911): 4-bay brown brick house with white cornice & hoist
 * - #130 (p2, 1998): red terracotta-brick apartment block with vertical brick pilasters & cream central balcony stack
 * - #128 (p1, 1998): dark charcoal infill with central glass bay stack & flared white upper crown
 * - #126 (p0, 1809): brown brick over cream shopfront & deep white cornice.
 */
export function buildUtrechtsedwarsstraat126140(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);
  const RG_ST: [number, number] = [0.40, 2.85];

  const fDwars: Front = {
    tag: 'w03-344',
    a: [29.89, -16.32],
    b: [-3.42, -6.12],
    n: norm2(-0.2928, -0.9562),
    ownEdge: true,
    segs: [
      // #140 (p5, s 0..5.50, yt=14.16)
      {
        s: [0, 5.50],
        bands: [[3.15, C.brick], [99, C.brick]],
        wins: [
          {s: 2.30, w: 2.35, y: [0.15, 2.75], o: DOOR(C.charcoal)},
          {s: 4.45, w: 0.90, y: [0.15, 2.75], o: DOOR(C.charcoal)},
          ...bayRow(0, 5.20, 2, [R1, R2, [9.75, 11.05]], {winW: 1.25}),
        ],
      },
      // #138 (p4, s 5.50..11.76, yt=12.63): dark charcoal with triple red doors & white frieze cornice
      {
        s: [5.50, 11.76],
        bands: [[11.00, C.charcoal], [99, C.stone]],
        wins: [
          {s: 6.15, w: 0.85, y: [0.15, 2.70], o: DOOR(C.red)},
          {s: 7.30, w: 1.00, y: [0.25, 2.70], o: SASH(2)},
          {s: 8.65, w: 0.85, y: [0.15, 2.70], o: DOOR(C.red)},
          {s: 9.85, w: 1.00, y: [0.25, 2.70], o: SASH(2)},
          {s: 11.05, w: 0.85, y: [0.15, 2.70], o: DOOR(C.red)},
          ...bayRow(5.50, 11.76, 4, [R1, R2, [9.35, 10.75]], {winW: 1.05}),
        ],
      },
      // #134 (p3, s 11.76..18.10, yt=11.62)
      {
        s: [11.76, 18.10],
        bands: [[99, C.brick]],
        wins: bayRow(11.76, 18.10, 4, [RG_ST, R1, [7.25, 9.25]], {doorIdx: 0, yGroundDoor: [0.20, 2.75], winW: 1.05}),
      },
      // #130 (p2, s 18.10..26.10, yt=14.03): 1998 terracotta-red brick with central cream balcony bay
      {
        s: [18.10, 26.10],
        bands: [[2.95, C.stone], [99, C.red]],
        wins: [
          {s: 22.10, w: 6.20, y: [0.20, 2.75], o: SHOP(4, C.charcoal)},
          ...[19.55, 24.65].flatMap(s => [
            {s, w: 1.15, y: [3.85, 6.05] as [number, number], o: SASH(1)},
            {s, w: 1.15, y: [6.85, 8.95] as [number, number], o: SASH(1)},
            {s, w: 1.15, y: [9.75, 11.75] as [number, number], o: SASH(1)},
          ]),
          ...[3.85, 6.85, 9.75].map(y0 => ({
            s: 22.10,
            w: 1.75,
            y: [y0, y0 + 2.10] as [number, number],
            o: DOOR(C.stone),
          })),
        ],
      },
      // #128 (p1, s 26.10..30.60, yt=12.00): 1998 dark charcoal with flared white top crown
      {
        s: [26.10, 30.60],
        bands: [[2.95, C.plinth], [99, C.charcoal]],
        wins: [
          {s: 28.35, w: 2.80, y: [0.15, 2.65], o: DOOR(C.charcoal)},
          {s: 28.35, w: 1.75, y: [3.75, 6.15], o: RIBBON(2, 1)},
          {s: 28.35, w: 1.75, y: [6.75, 9.05], o: RIBBON(2, 1)},
          {s: 28.35, w: 2.35, y: [9.55, 11.45], o: RIBBON(2, 1)},
        ],
      },
      // #126 (p0, s 30.60..34.84, yt=12.15/9.68)
      {
        s: [30.60, 34.84],
        bands: [[3.15, C.stone], [99, C.brick]],
        wins: shopBay(30.60, 33.85, [[4.10, 6.20], [7.05, 9.05]], {nUpper: 2, shopY: [0.20, 2.85], shopCols: 2, winW: 0.95}),
      },
    ],
    extra: (tools, F) => {
      const fl = frontOutFn(src, fDwars);
      drawCorniceAt(tools, F, 0.15, 5.40, 11.20, 11.80, C.stone, 4, 2.50, fl(2.75));
      drawCorniceAt(tools, F, 5.55, 11.68, 11.75, 12.50, C.stone, 0, undefined, fl(8.63));
      drawCorniceAt(tools, F, 11.85, 18.00, 10.65, 11.30, C.stone, 4, 14.93, fl(14.93));
      // #130 giant brick pilasters + central cream balconies
      for (const sp of [18.55, 20.65, 23.55, 25.65]) {
        slab(tools, F.f, sp, 3.00, 0.34, 9.65, 0.24, C.red, fl(sp) - 0.06);
      }
      for (const yB of [3.75, 6.75, 9.65]) {
        drawBalconyAt(tools, F, 22.10, yB, 1.95, 0.65, C.stone, C.plinth, fl(22.10));
      }
      drawCorniceAt(tools, F, 18.20, 26.00, 12.55, 13.00, C.stone, 0, undefined, fl(22.10));
      // #128 white upper crown wing + canopy
      slab(tools, F.f, 28.35, 9.35, 3.50, 2.25, 0.16, C.stone, fl(28.35) - 0.06);
      drawCorniceAt(tools, F, 26.20, 30.50, 11.55, 11.95, C.stone, 0, 28.35, fl(28.35));
      // #126 cornice
      drawCorniceAt(tools, F, 30.65, 33.80, 9.25, 9.95, C.stone, 0, 32.25, fl(32.25));
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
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
