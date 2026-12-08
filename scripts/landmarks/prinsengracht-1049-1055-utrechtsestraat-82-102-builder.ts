import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import source from './prinsengracht-1049-1055-utrechtsestraat-82-102-footprints.json';
import {C, DOOR, drawCornice, drawGableTrim, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, SHOP, type MultiPandSrc} from './ag06-em-kit';

function bayRow(s0: number, s1: number, pitch: number, rows: [number, number][], isShop = false): Win[] {
  const n = Math.max(1, Math.round((s1 - s0 - 0.8) / pitch));
  const dx = (s1 - s0 - 0.8) / n;
  const wins: Win[] = [];
  for (let i = 0; i < n; i++) {
    const s = s0 + 0.4 + (i + 0.5) * dx;
    const w = Math.min(1.05, dx - 0.45);
    if (w < 0.45) continue;
    for (const y of rows) {
      wins.push({s, w, y, o: y[0] < 2.0 ? (i === 0 ? DOOR(C.dark) : (isShop ? SHOP(1) : SASH(2))) : SASH(2)});
    }
  }
  return wins;
}

/** Prinsengracht 1049-1055 / Utrechtsestraat 82-102 / Kerkstraat 332-336 (14 panden): shopping street row, canal gables & corner houses. */
export function buildPrinsengracht10491055Utrechtsestraat82102(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fUtrecht: Front = {
    tag: 'w01-77',
    a: [35.33, 43.37],
    b: [22.06, -14.63],
    n: norm2(0.974, -0.224),
    ownEdge: true,
    segs: [
      {s: [0, 3.46], bands: [[3.25, C.charcoal], [99, C.red]], wins: bayRow(0, 3.46, 1.8, [RG, R1, R2, R3], true)},
      {s: [3.46, 7.30], bands: [[3.25, C.charcoal], [99, C.stone]], wins: bayRow(3.46, 7.30, 1.8, [RG, R1, R2, R3], true)},
      {s: [7.30, 11.00], bands: [[3.25, C.charcoal], [99, C.red]], wins: bayRow(7.30, 11.00, 1.8, [RG, R1, R2, R3], true)},
      {s: [11.00, 15.40], bands: [[3.25, C.charcoal], [99, C.charcoal]], wins: bayRow(11.00, 15.40, 1.8, [RG, R1], true)},
      {s: [15.40, 23.70], bands: [[3.25, C.charcoal], [99, C.brick]], wins: bayRow(15.40, 23.70, 2.0, [RG, R1], true)},
      {s: [23.70, 27.90], bands: [[3.25, C.charcoal], [99, C.red]], wins: bayRow(23.70, 27.90, 1.8, [RG, R1], true)},
      {s: [27.90, 30.60], bands: [[3.25, C.charcoal], [99, C.brick]], wins: bayRow(27.90, 30.60, 1.6, [RG, R1, R2], true)},
      {s: [30.60, 38.40], bands: [[3.25, C.charcoal], [99, C.stone]], wins: bayRow(30.60, 38.40, 1.9, [RG, R1], true)},
      {s: [38.40, 59.50], bands: [[3.25, C.charcoal], [99, C.red]], wins: bayRow(38.40, 59.50, 2.1, [RG, R1, R2], true)},
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.25, 10.90, 13.45, 13.95, C.stone, 6);
      drawGableTrim(tools, F, 13.20, 7.85, 3.80, 12.60, C.stone, true);
      slab(tools, F.f, 19.50, 2.75, 7.80, 0.55, 0.72, C.walnut, -0.04); // Cafe Bouwman burgundy awning
      drawGableTrim(tools, F, 25.80, 7.16, 3.60, 11.15, C.stone, true);
      drawGableTrim(tools, F, 34.40, 8.44, 4.40, 13.30, C.stone, true);
      drawCornice(tools, F, 38.60, 59.10, 12.35, 12.88, C.stone, 8);
    },
  };

  const fPrinsen: Front = {
    tag: 'w04-167',
    a: [7.00, 52.71],
    b: [34.58, 44.75],
    n: norm2(0.278, 0.961),
    ownEdge: true,
    segs: [
      {s: [0, 3.20], bands: [[99, C.red]], wins: bayRow(0, 3.20, 1.6, [RG, R1, R2, R3])},
      {s: [4.70, 9.60], bands: [[3.25, C.stone], [99, C.brick]], wins: bayRow(4.70, 9.60, 1.6, [RG, R1, R2])},
      {s: [9.60, 14.30], bands: [[99, C.red]], wins: bayRow(9.60, 14.30, 1.6, [RG, R1])},
      {s: [16.50, 28.71], bands: [[3.25, C.charcoal], [99, C.brick]], wins: bayRow(16.50, 28.71, 2.0, [RG, R1, R2, R3], true)},
    ],
    extra: (tools, F) => {
      drawGableTrim(tools, F, 7.15, 9.87, 3.80, 14.20, C.stone, true);
      drawGableTrim(tools, F, 11.95, 7.07, 3.60, 10.55, C.stone, true);
      drawStoop(tools, F, 7.15, 1.5, 0.35, 0.65, false);
      drawCornice(tools, F, 19.30, 28.60, 15.35, 15.90, C.stone, 6);
    },
  };

  const fKerk: Front = {
    tag: 'w02-343',
    a: [20.97, -15.04],
    b: [-5.40, -6.79],
    n: norm2(-0.298, -0.955),
    ownEdge: true,
    segs: [{
      s: [0, 27.63],
      bands: [[3.45, C.stone], [99, C.brick]],
      wins: bayRow(0, 27.63, 2.2, [RG, R1, R2], true),
    }],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.40, 27.10, 12.75, 13.25, C.stone, 8);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.yt < 5.0 || isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.7, w: 0.90, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 12.8) rows.push({y: R3, pitch: 2.7, w: 0.85, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fUtrecht, fPrinsen, fKerk],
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
