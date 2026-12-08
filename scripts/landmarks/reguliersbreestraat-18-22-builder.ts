import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Zone} from './hand-block-kit';
import source from './reguliersbreestraat-18-22-footprints.json';
import {
  C,
  drawCanopyAt,
  drawCorniceAt,
  frontOutFn,
  isBlockedAlongWall,
  norm2,
  prepareEnsembleShell,
  R1,
  R2,
  R3,
  RIBBON,
  safeBayRow,
  SASH,
  SHOP,
  type MultiPandSrc,
} from './ag03-north-kit';

/**
 * Reguliersbreestraat 18-22 (1 pand):
 * Sleek curved white-clad 2001 retail building (Albert Heijn to go / Wok to Walk) with continuous
 * dark-framed ground storefront glazing, overhanging fascia canopy, and horizontal upper ribbon bands,
 * flanked on the east end by the narrow historic red-brick #22 cheese shopfront.
 */
export function buildReguliersbreestraat1822(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fNorth: Front = {
    tag: 'w01-26',
    a: [40.55, -8.57],
    b: [-5.48, -30.81],
    n: norm2(0.435, -0.9004),
    ownEdge: true,
    segs: [
      // #22 historic red-brick shopfront at left (east) end s=0..7.43
      {
        s: [0, 7.43],
        bands: [[3.55, C.charcoal], [99, C.red]],
        wins: [
          {s: 2.60, w: 3.60, y: [0.25, 3.25], o: SHOP(3)},
          ...safeBayRow(0.05, 5.14, 3, [R1, R2, R3], 15.0, {margin: 0.45, winW: 0.95, sashCols: 2}),
        ],
      },
      // Curved modern white-clad retail facade s=7.43..51.12
      {
        s: [7.43, 24.40],
        bands: [[3.55, C.charcoal], [99, C.stone]],
        wins: [
          {s: 15.90, w: 13.50, y: [0.25, 3.25], o: SHOP(6)},
          {s: 15.90, w: 13.50, y: [4.85, 6.85], o: RIBBON(6, 1)},
          {s: 15.90, w: 13.50, y: [8.05, 10.05], o: RIBBON(6, 1)},
          {s: 15.90, w: 13.50, y: [11.25, 13.25], o: RIBBON(6, 1)},
        ],
      },
      {
        s: [24.40, 51.12],
        bands: [[3.55, C.charcoal], [99, C.stone]],
        wins: [
          {s: 32.30, w: 12.50, y: [0.25, 3.25], o: SHOP(6)},
          {s: 32.30, w: 12.50, y: [4.85, 6.85], o: RIBBON(6, 1)},
          {s: 32.30, w: 12.50, y: [8.05, 10.05], o: RIBBON(6, 1)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fn = frontOutFn(src, fNorth);
      drawCorniceAt(tools, F, 0.10, 5.10, 14.40, 15.05, C.stone, 3, undefined, fn(2.6));
      drawCanopyAt(tools, F, 24.0, 3.60, 32.0, 0.95, C.charcoal, C.stone, fn(24.0));
      slab(tools, F.f, 15.9, 16.95, 16.5, 0.35, 0.24, C.stone, fn(15.9) - 0.08);
    },
  };

  const fWest: Front = {
    tag: 'w05-297',
    a: [33.52, -6.62],
    b: [27.93, 4.14],
    n: norm2(-0.8874, -0.461),
    ownEdge: true,
    segs: [
      {
        s: [0, 5.85],
        bands: [[3.55, C.charcoal], [99, C.stone]],
        wins: [
          {s: 3.07, w: 4.10, y: [0.25, 3.25], o: SHOP(3)},
          {s: 3.07, w: 4.10, y: [4.85, 6.85], o: RIBBON(3, 1)},
          {s: 3.07, w: 4.10, y: [8.05, 10.05], o: RIBBON(3, 1)},
          {s: 3.07, w: 4.10, y: [11.25, 13.25], o: RIBBON(3, 1)},
        ],
      },
      {
        s: [5.85, 12.13],
        bands: [[3.55, C.charcoal], [99, C.stone]],
        wins: [
          {s: 8.99, w: 4.60, y: [0.25, 3.25], o: SHOP(3)},
          {s: 8.99, w: 4.60, y: [4.85, 6.85], o: RIBBON(3, 1)},
          {s: 8.99, w: 4.60, y: [8.05, 10.05], o: RIBBON(3, 1)},
          {s: 8.99, w: 4.60, y: [11.25, 13.25], o: RIBBON(3, 1)},
        ],
      },
    ],
    extra: (tools, F) => {
      const fw = frontOutFn(src, fWest);
      drawCanopyAt(tools, F, 6.20, 3.60, 11.40, 0.90, C.charcoal, C.stone, fw(6.20));
    },
  };

  const fSouth: Front = {
    tag: 'w04-193',
    a: [-11.89, 30.13],
    b: [9.74, 35.06],
    n: norm2(-0.2222, 0.975),
    segs: [
      {
        s: [0, 14.57],
        bands: [[99, C.stone]],
        wins: [],
      },
      {
        s: [14.57, 22.18],
        bands: [[4.55, C.charcoal], [99, C.brick]],
        wins: [
          {s: 16.00, w: 1.50, y: [0.25, 3.35], o: SHOP(2)},
          {s: 19.60, w: 3.20, y: [0.25, 3.35], o: SHOP(3)},
          ...safeBayRow(17.24, 22.05, 2, [R1, R2, R3], 13.0, {margin: 0.45, winW: 1.05, sashCols: 2}),
        ],
      },
    ],
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    isBlockedAlongWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: [4.85, 6.85], pitch: 3.0, w: 2.1, o: RIBBON(2, 1)}];
    if (w.yb < 2.0 && w.yt > 4.2) rows.unshift({y: [0.25, 3.25], pitch: 3.2, w: 2.4, o: SHOP(2)});
    if (w.yt > 10.2) rows.push({y: [8.05, 10.05], pitch: 3.0, w: 2.1, o: RIBBON(2, 1)});
    if (w.yt > 13.2) rows.push({y: [11.25, 13.25], pitch: 3.0, w: 2.0, o: RIBBON(2, 1)});
    return {bands: [[3.55, C.charcoal], [99, C.stone]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fNorth, fWest, fSouth],
    wall: C.stone,
    roof: C.flatRoof,
    ledge: C.stone,
    setbackAbove: 13.5,
    setbackColour: C.stone,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.flatRoof : C.plinth),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
