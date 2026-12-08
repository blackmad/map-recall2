import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './koningsplein-10-12-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  drawCorniceAt,
  drawOrielAt,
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
} from './ag01-east-kit';

/**
 * Koningsplein 10-12 (2 pands):
 * #12 Winkelhuis Hebermann 5-storey Jugendstil retail house with sandstone/timber shopfront,
 * vertical brick pilasters & sculpted cream stone cornice; #10 narrow house with 2-storey
 * projecting white bay window oriel over dark timber shopfront.
 */
export function buildKoningsplein1012(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fKonings: Front = {
    tag: 'w01-153',
    a: [-2.20, 12.13],
    b: [7.48, 7.14],
    n: norm2(0.4583, 0.8888),
    ownEdge: true,
    segs: [
      // #12 Winkelhuis Hebermann (p1, s 0..7.75, yt=19.48)
      {
        s: [0, 7.75],
        bands: [[3.85, C.stone], [17.35, C.tile], [99, C.stone]],
        wins: [
          {s: 3.87, w: 6.10, y: [0.25, 2.75], o: SHOP(5, C.tile)},
          ...bayRow(0, 7.75, 3, [[4.55, 7.35], [8.15, 10.65], [11.45, 13.75], [14.55, 16.55], [17.55, 18.75]], {
            margin: 0.55, winW: 1.55, sashO: RIBBON(3, 1),
          }),
        ],
      },
      // #10 stacked white oriel (p0, s 7.75..10.90, yt=11.68)
      {
        s: [7.75, 10.90],
        bands: [[3.55, C.walnut], [99, C.stone]],
        wins: [
          {s: 8.85, w: 1.55, y: [0.20, 2.95], o: SHOP(2, C.walnut)},
          ...bayRow(7.75, 9.95, 1, [[9.75, 10.65]], {margin: 0.30, winW: 1.25, sashO: RIBBON(2, 1)}),
        ],
      },
    ],
    extra: (tools, F) => {
      const fk = frontOutFn(src, fKonings);
      // #12 vertical stone/ochre pilaster strips & top sculpted stone cornice
      for (const px of [0.35, 2.70, 5.05, 7.40]) {
        slab(tools, F.f, px, 3.85, 0.36, 13.50, 0.24, C.stone, fk(px) - 0.06);
      }
      drawCorniceAt(tools, F, 0.10, 7.65, 18.85, 19.45, C.stone, 4, undefined, fk(3.87));
      // #10 projecting 2-storey white stacked bay window oriel & top cornice
      drawOrielAt(tools, F, 8.85, 3.75, 9.15, 1.60, 0.55, C.stone, C.frame, fk(8.85));
      drawCorniceAt(tools, F, 7.90, 9.80, 10.85, 11.35, C.frame, 2, undefined, fk(8.85));
    },
  };

  // #12 side wall (p1 West, brg=215, len=12.41)
  const fWest: Front = {
    tag: 'w02-215',
    a: [-12.34, 4.97],
    b: [-2.20, 12.13],
    n: norm2(-0.5768, 0.8169),
    ownEdge: true,
    segs: [
      {
        s: [0, 12.41],
        bands: [[3.85, C.stone], [99, C.brick]],
        wins: bayRow(0, 12.41, 4, [R1, R2, R3, R4], {margin: 0.85, winW: 1.15}),
      },
    ],
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fKonings, fWest],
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
