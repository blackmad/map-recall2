import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import {buildHandBlock, roofSlope, type Front, type P2, type Win, type Zone} from './hand-block-kit';
import source from './herengracht-540-keizersgracht-689-footprints.json';
import {C, DOOR, drawCornice, drawStoop, isBlockedOrNarrowWall, norm2, prepareEnsembleShell, R1, R2, R3, RG, SASH, type MultiPandSrc} from './ag06-em-kit';

const R4: [number, number] = [12.50, 14.40];
const R5: [number, number] = [15.40, 17.20];

function canalRow(s0: number, s1: number, pitch: number, rows: [number, number][], doorIdx = 1): Win[] {
  const n = Math.max(1, Math.round((s1 - s0 - 0.8) / pitch));
  const dx = (s1 - s0 - 0.8) / n;
  const wins: Win[] = [];
  for (let i = 0; i < n; i++) {
    const s = s0 + 0.4 + (i + 0.5) * dx;
    const w = Math.min(1.10, dx - 0.45);
    if (w < 0.48) continue;
    for (const y of rows) {
      wins.push({s, w, y, o: y[0] < 2.0 && i === doorIdx ? DOOR(C.dark) : SASH(2)});
    }
  }
  return wins;
}

/** Herengracht 540 / Reguliersgracht / Keizersgracht 689 (2 panden): grand canal corner block with souterrain stone plinth, stoops & bank sandstone front. */
export function buildHerengracht540Keizersgracht689(_w: number, _d: number, b: BuildingTools) {
  const src = prepareEnsembleShell(source as unknown as MultiPandSrc, true);

  const fReg: Front = {
    tag: 'w01-253',
    a: [-10.30, -18.89],
    b: [19.74, 79.90],
    n: norm2(-0.957, 0.289),
    ownEdge: true,
    segs: [
      {s: [0, 14.81], bands: [[7.50, C.stone], [99, C.brick]], wins: canalRow(0, 14.81, 2.3, [RG, R1, R2, R3, R4])},
      {s: [14.81, 26.18], bands: [[2.50, C.plinth], [99, C.brick]], wins: canalRow(14.81, 26.18, 2.2, [RG, R1, R2, R3])},
      {s: [26.18, 87.50], bands: [[2.50, C.plinth], [99, C.brick]], wins: []},
      {s: [87.50, 100.30], bands: [[2.50, C.plinth], [99, C.brick]], wins: canalRow(87.50, 100.30, 2.2, [RG, R1, R2])},
      {s: [100.30, 103.26], bands: [[2.50, C.plinth], [99, C.brick]], wins: canalRow(100.30, 103.26, 2.1, [RG, R1, R2, R3, R4])},
    ],
    extra: (tools, F) => {
      drawCornice(tools, F, 0.15, 14.65, 15.10, 15.65, C.stone, 6);
      drawStoop(tools, F, 20.5, 1.9, 1.35, 1.35, true);
      drawStoop(tools, F, 94.5, 1.9, 1.35, 1.35, true);
      drawCornice(tools, F, 87.60, 100.10, 11.35, 11.80, C.stone, 5);
    },
  };

  const fKeiz: Front = {
    tag: 'w02-163',
    a: [19.74, 79.90],
    b: [55.27, 69.02],
    n: norm2(0.292, 0.956),
    ownEdge: true,
    segs: [
      {s: [0, 7.90], bands: [[2.50, C.plinth], [99, C.brick]], wins: canalRow(0, 7.90, 2.3, [RG, R1, R2, R3, R4, R5])},
      {s: [7.90, 22.40], bands: [[2.50, C.plinth], [99, C.brick]], wins: canalRow(7.90, 22.40, 2.3, [RG, R1, R2, R3, R4, R5], 2)},
      {s: [22.40, 37.16], bands: [[2.50, C.plinth], [99, C.brick]], wins: canalRow(22.40, 37.16, 2.3, [RG, R1, R2, R3, R4, R5], 2)},
    ],
    extra: (tools, F) => {
      drawStoop(tools, F, 5.20, 2.1, 1.35, 1.40, true);
      drawStoop(tools, F, 24.50, 2.1, 1.35, 1.40, true);
      drawCornice(tools, F, 0.25, 7.55, 16.95, 17.45, C.stone, 4);
      drawCornice(tools, F, 7.85, 22.10, 19.50, 20.05, C.stone, 6);
      drawCornice(tools, F, 22.30, 36.85, 17.45, 18.00, C.stone, 6);
    },
  };

  const fHer: Front = {
    tag: 'w07-343',
    a: [-3.09, -21.06],
    b: [-10.30, -18.89],
    n: norm2(-0.288, -0.958),
    ownEdge: true,
    segs: [{
      s: [0, 7.52],
      bands: [[7.50, C.stone], [99, C.brick]],
      wins: canalRow(0, 7.52, 2.2, [RG, R1, R2, R3, R4], 1),
    }],
    extra: (tools, F) => {
      slab(tools, F.f, 3.76, 7.40, 7.20, 0.24, 0.24, C.plinth, -0.10);
      slab(tools, F.f, 1.15, 2.20, 0.70, 0.50, 0.16, C.walnut, -0.10);
      drawCornice(tools, F, 0.10, 7.40, 15.10, 15.65, C.stone, 4);
    },
  };

  const isPlain = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}) =>
    w.yt < 5.0 || isBlockedOrNarrowWall(src.surfaces, w);

  const zoneForWall = (w: {n: P2; cx: number; cz: number; len: number; yb: number; yt: number}): Zone | null => {
    if (isPlain(w)) return null;
    const rows: Zone['rows'] = [{y: R1, pitch: 2.8, w: 0.95, o: {...SASH(2), depth: 0.16}}];
    if (w.yt > 10.2) rows.push({y: R2, pitch: 2.8, w: 0.95, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 12.8) rows.push({y: R3, pitch: 2.8, w: 0.90, o: {...SASH(2), depth: 0.16}});
    if (w.yt > 15.4) rows.push({y: R4, pitch: 2.8, w: 0.90, o: {...SASH(2), depth: 0.16}});
    return {bands: [[99, C.brick]], rows};
  };

  buildHandBlock(b, {
    src: src as never,
    fronts: [fReg, fKeiz, fHer],
    wall: C.brick,
    roof: C.flatRoof,
    ledge: C.frame,
    setbackAbove: 99,
    setbackColour: C.brick,
    gridDefaults: {depth: 0.16, edge: 0.07, frame: C.frame},
    roofFor: s => (roofSlope(s) > 12 ? C.flatRoof : C.plinth),
    zoned: zoneForWall,
    plain: isPlain,
  });
}
