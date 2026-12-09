import type {BuildingTools} from './cultural-builders';
import {buildHandBlock, roofSlope, type Front, type Seg} from './hand-block-kit';
import source from './noorderstraat-6-42-footprints.json';
import {
  bayRow,
  C,
  defaultWeteringZone,
  drawCorniceAt,
  drawDormerRowAt,
  drawStoopAt,
  frontOutFn,
  houseSeg,
  norm2,
  orientFronts,
  prepareWeteringShell,
  RG_STOOP,
  RIBBON,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ah03-sw-kit';

/**
 * Noorderstraat 6-42 (1 unified BAG pand spanning 97.6m of 1670 Noordsche Bos weaver cottages):
 * - 16 distinct 6.1m historic houses in charcoal-painted & dark red/brown brick
 * - Triple-leaf dark workshop doors with diamond fanlights alternating with iron-railed raised stoops
 * - Continuous white wooden eaves cornice & pitched roof box dormers.
 */
export function buildNoorderstraat642(_w: number, _d: number, b: BuildingTools) {
  const src = prepareWeteringShell(source as unknown as MultiPandSrc, true);

  const nHouses = 16;
  const span = 97.60 / nHouses;
  const northSegs: Seg[] = [];
  const stoopPositions: number[] = [];

  for (let i = 0; i < nHouses; i++) {
    const s0 = Number((i * span).toFixed(2));
    const s1 = Number(((i + 1) * span).toFixed(2));
    const wallMat = i < 6 || i % 3 === 0 ? C.charcoal : i % 3 === 1 ? C.brick : C.red;

    if (i % 3 === 1) {
      northSegs.push({
        s: [s0, s1],
        bands: [[0.80, C.plinth], [99, wallMat]],
        wins: [
          {s: s0 + 2.05, w: 2.75, y: [0.20, 2.95], o: SHOP(3, C.dark)},
          {s: s0 + 4.85, w: 1.05, y: [0.35, 2.95], o: SASH(2)},
          ...bayRow(s0 + 0.35, s1 - 0.35, 2, [[4.25, 6.55]], {margin: 0.40, winW: 1.15, sashO: SASH(2)}),
        ],
      });
    } else {
      const doorIdx = i % 2 === 0 ? 2 : 0;
      const bw = (s1 - s0) / 3;
      const doorS = Number((s0 + (doorIdx + 0.5) * bw).toFixed(2));
      const baseS = Number((s0 + ((doorIdx === 0 ? 1.5 : 0.5) * bw)).toFixed(2));
      stoopPositions.push(doorS);
      northSegs.push(
        houseSeg(s0, s1, [[0.80, C.plinth], [99, wallMat]], [[4.25, 6.55]], {
          nBays: 3,
          doorIdx,
          groundY: RG_STOOP,
          doorY: [0.75, 2.95],
          winW: 1.05,
          extraWins: [{s: baseS, w: 1.55, y: [0.16, 0.72], o: RIBBON(3, 1)}],
        }),
      );
    }
  }

  const fNorth: Front = {
    tag: 'w01-13',
    a: [48.84, 5.31],
    b: [-46.26, -16.66],
    n: norm2(0.2251, -0.9743),
    ownEdge: true,
    segs: northSegs,
    extra: (tools, F) => {
      const fl = frontOutFn(src, fNorth);
      drawCorniceAt(tools, F, 0.00, 97.60, 7.95, 8.30, C.frame, 0, undefined, fl(48.0));
      for (const sx of stoopPositions) {
        drawStoopAt(tools, F, sx, 1.25, 0.68, 0.72, true, fl(sx));
      }
    },
  };

  const {isPlain, zoneForWall} = defaultWeteringZone(src);
  buildHandBlock(b, {
    src: src as never,
    fronts: orientFronts([fNorth]),
    wall: C.charcoal,
    roof: C.flatRoof,
    ledge: C.frame,
    setbackAbove: 11.5,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.tile : C.flatRoof),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
