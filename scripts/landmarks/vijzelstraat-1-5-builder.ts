import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front} from './hand-block-kit';
import source from './vijzelstraat-1-5-footprints.json';
import {
  bayRow,
  C,
  defaultCanalZone,
  DOOR,
  drawCorniceAt,
  drawDormerAt,
  drawOrielAt,
  frontOutFn,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  RIBBON,
  safeBayRow,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

/**
 * Vijzelstraat 1-5 (3 pands): #1 brown-brick shop house with white cornice & attic strip;
 * #3 dark-brick facade with projecting 2-storey walnut oriel bay (`erker`) & roof dormer;
 * #5 Pathé de Munt modern concrete flank along south alley.
 */
export function buildVijzelstraat15(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fVijzel: Front = {
    tag: 'w02-279',
    a: [-2.62, -13.83],
    b: [-4.18, -4.16],
    n: norm2(-0.9872, -0.1593),
    ownEdge: true,
    segs: [
      // #1 (p2, s=0.29..5.03, yt=13.78): brown brick, white stone shopfront, 2 upper sash rows + attic band
      {
        s: [0.29, 5.03],
        bands: [[3.25, C.stone], [99, C.brick]],
        wins: [
          {s: 2.15, w: 2.65, y: [0.25, 2.85], o: SHOP(3)},
          {s: 4.30, w: 0.90, y: [0.25, 2.85], o: DOOR(C.dark)},
          ...safeBayRow(0.29, 5.03, 2, [R1, R2], 13.70, {margin: 0.45, winW: 1.35, sashCols: 2}),
          {s: 2.66, w: 3.45, y: [10.35, 11.45], o: RIBBON(3, 1)},
        ],
      },
      // #3 (p1, s=5.03..6.06 yt=13.68, s=6.06..9.80 st=9.57)
      {
        s: [5.03, 6.06],
        bands: [[3.35, C.brick], [99, C.charcoal]],
        wins: [{s: 5.54, w: 0.72, y: [0.25, 2.85], o: DOOR(C.walnut)}],
      },
      {
        s: [6.06, 9.80],
        bands: [[3.35, C.brick], [99, C.charcoal]],
        wins: [
          {s: 7.45, w: 2.05, y: [0.35, 2.95], o: SHOP(2, C.walnut)},
          {s: 9.05, w: 0.85, y: [0.25, 2.95], o: DOOR(C.walnut)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fv = frontOutFn(src, fVijzel);
      drawCorniceAt(tools, F, 0.35, 5.00, 12.15, 12.75, C.stone, 4, undefined, fv(2.66));
      // #3 projecting 2-storey walnut oriel bay (erker) + mansard dormer
      drawOrielAt(tools, F, 7.60, 3.55, 9.50, 2.55, 0.72, C.stone, C.flatRoof, fv(7.60));
      drawDormerAt(tools, F, 7.60, 11.40, 1.85, 1.35, 0.85, C.stone, C.flatRoof, fv(7.60) - 0.10);
    },
  };

  const fSouth: Front = {
    tag: 'w01-188',
    a: [-4.18, -4.16],
    b: [12.22, -1.93],
    n: norm2(-0.1347, 0.9909),
    segs: [
      {
        s: [0, 16.55],
        bands: [[99, C.plinth]],
        wins: [...bayRow(15.40, 16.55, 1, [R1], {margin: 0.25, winW: 0.55, sashCols: 1})],
      },
    ],
    extra: (tools, F) => {
      slab(tools, F.f, 8.0, 0, 14.0, 12.0, 0.14, C.plinth, -0.06);
    },
  };

  const {isPlain, zoneForWall} = defaultCanalZone(src, undefined, C.brick);
  buildHandBlock(b, {
    src: src as never,
    fronts: [fVijzel, fSouth],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 14.0,
    setbackColour: C.plinth,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.flatRoof : C.plinth),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
