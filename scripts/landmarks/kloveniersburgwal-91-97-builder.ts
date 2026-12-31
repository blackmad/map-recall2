import type {BuildingTools} from './cultural-builders';
import {disc, poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Win} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import type {V2} from './canal-gables';
import {archBand, at, doorLeaf, dormer, entablature, fan, quayRow, ribbon, stoop, surround, wallAnchors, type RowSource} from './quay-row-kit';
import {chimney, dormerBars, hipBoxes, lump, raiseBoxes, saddle, type HipBox} from './hip-block-kit';
import {loose, storeys} from './amsterdam-1870-row';
import {win} from './amsterdam-1910-row';
import source from './kloveniersburgwal-91-97-footprints.json';

/**
 * Kloveniersburgwal 91-97 (monument row Kloveniersburgwal, 2026-12-23): 35 m of the east quay. Heights measured from across the canal
 * (b_20250108_1041_Track21, January 2025, 42 m off), details from the quay before it (Track19, 5 m off). From the left:
 *  - 91: white key stones over black sashes, a high stoop to a double door, a dormer with scrolls on a slate roof;
 *  - 93: three white windows a floor, bars like a fan in the light over the door;
 *  - 95: a classical stone front, six Corinthian pilasters under a pediment, garlands between the floors, two tall chimneys;
 *  - 97: dark brown brick, small panes in the window tops, a stone portal with columns, a white attic on brackets.
 * The carved name over the ground floor of 97 cannot be read whole on the photos and is left out. Rear walls and wings are inferred.
 */
const C = {h91: 'bronze', h93: 'red', h95: 'sandstone', h97: 'pink', cream: 'ochre', foot: 'blue', leaf: 'green', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), X = [0, 5.78, 11.51, 26.2, 34.56], TRIM = {trim: C.white, frame: C.frame, dark: C.dark};

export function buildKloveniersburgwal9197(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, {P} = quayRow({...raw, nativeRings: []}, [-3.864, -5.468], [-21.083, 24.496]), all = (v: number): [number, number, number, number] => [v, v, v, v];
  const boxes: HipBox[] = [
    {s: [X[0], X[1]], d: [0, -13], levels: [{y: 14.2, in: all(0)}, {y: 15.4, in: all(0.8)}, {y: 16.3, in: all(2.4)}]}, {s: [X[1], X[2]], d: [0, -14], levels: saddle(13.55, 15.2, 4)},
    {s: [X[2], X[3]], d: [0, -16], levels: [{y: 12.95, in: all(0)}, {y: 17.7, in: all(4.4)}]}, {s: [X[3], X[4]], d: [0, -14.4], levels: [{y: 16.2, in: all(0)}, {y: 16.5, in: all(1.2)}]},
    {s: [X[0] + 0.03, X[1] - 0.03], d: [-13.03, -18.9], levels: [{y: 9, in: all(0)}]}, {s: [X[1] + 0.03, X[2] - 0.35], d: [-14.03, -21.6], levels: [{y: 10, in: all(0)}]}, {s: [X[2] + 0.03, 25.8], d: [-16.03, -31.3], levels: [{y: 11, in: all(0)}]},
  ];
  const L = (i: number) => line(P(X[i], 0), P(X[i + 1], 0)), grid = (cols: number[], w: number, ys: V2[], o: (y: V2) => Win['o']): Win[] => cols.flatMap(s => ys.map(y => at(s, w, y, o(y))));
  const S = (t: BuildingTools, F: FR) => (s: number, y: number, w: number, h: number, d: number, c: Col, out = 0) => slab(t, F.f, s, y, w, h, d, c, out);

  // ---- 91
  const c1 = [1.3, 3.12, 4.86], r1: V2[] = [[5.08, 6.9], [7.96, 9.84], [10.74, 12.56]], d1: Win = at(4.86, 1.5, [1.26, 4.18], DOORD(2.22));
  const f1 = front('s300a', L(0), [[1.62, C.hard], [99, C.h91]], [...grid(c1, 1.28, r1, () => SASHD(2, 1)), ...grid(c1.slice(0, 2), 1.28, [[1.96, 4.24]], () => SASHD(2, 1)), d1, at(1.36, 1.44, [0.08, 1.24], DOORD()), at(3.12, 1.2, [0.24, 1.06], SASHD(5, 1))], (t, F) => {
    const s = S(t, F); for (const c of c1) for (const y of [...(c === c1[2] ? [] : [[1.96, 4.24] as V2]), ...r1]) { surround(t, F, c, 1.28, y, C.white); s(c, y[0] + (y[1] - y[0]) * 0.72, 1.16, 0.1, 0.07, C.dark, -0.1); }
    for (const c of c1) for (const y of [4.24, 6.9, 9.84, 12.56]) { fan(t, F, c, y + 0.12, 1.36, C.h91, 0.3); poly(t, F.f, c, y + 0.12, [[-0.11, 0], [0.11, 0], [0.17, 0.42], [-0.17, 0.42]], 0.13, C.white, 0); }
    longBand(t, F, 0, F.len, 1.62, 1.76, 0.1, C.hard); doorLeaf(t, F, at(4.86, 1.5, [1.26, 4.18], DOORD(2.22)), C.leaf); s(4.86, 1.26, 0.13, 2.92, 0.1, C.cream, -0.11); s(4.86, 3.42, 1.4, 0.13, 0.12, C.cream, -0.11); for (const g of [-1, 1]) s(4.86 + g * 0.8, 1.2, 0.1, 3.04, 0.05, C.cream);
    doorLeaf(t, F, at(1.36, 1.44, [0.08, 1.24], DOORD()), C.leaf); stoop(t, F, 4.82, 1.18, 1.88, -1, {stone: C.hard, rail: C.iron}, 1.25);
    longBand(t, F, 0, F.len, 13.06, 13.2, 0.14, C.cream); longBand(t, F, 0, F.len, 13.2, 13.84, 0.08, C.cream); longBand(t, F, 0, F.len, 13.84, 14.0, 0.26, C.cream); longBand(t, F, 0, F.len, 14.0, 14.24, 0.46, C.cream); for (const c of [0.3, 2.05, 3.8, 5.5]) disc(t, F.f, c, 13.5, 0.06, 0.05, C.iron, 0.08);
    dormer(t, F, 2.98, 14.25, 1.1, 1.5, TRIM, {out: 0, deep: 1.8, round: true}); dormerBars(t, F, 2.98, 14.25, 1.1, 1.5, 0, 2, 2, C.white); for (const g of [-1, 1]) { lump(t, F, 2.98 + g * 0.72, 14.5, 0.24, 0.24, 0.18, C.white, -0.2); lump(t, F, 2.98 + g * 0.62, 15.0, 0.11, 0.42, 0.18, C.white, -0.2); } s(2.98, 15.72, 1.5, 0.1, 0.4, C.white, -0.2);
  });

  // ---- 93
  const c3 = [1.32, 3.1, 4.86], r3: V2[] = [[4.98, 6.98], [8.1, 9.46], [10.3, 11.72]], d3: Win = at(1.32, 1.2, [0.56, 4.08], DOOR(2.38));
  const f3 = front('s300b', L(1), [[1.12, C.foot], [99, C.h93]], [...grid(c3, 1.18, [r3[0], r3[2]], () => SASH(1, 1)), ...grid(c3, 1.18, [r3[1]], () => SASH(1, 1)), ...grid(c3.slice(1), 1.18, [[1.34, 4.04]], () => SASH(1, 1)), d3], (t, F) => {
    const s = S(t, F); for (const c of c3) for (const y of [...(c === c3[0] ? [] : [[1.34, 4.04] as V2]), ...r3]) { surround(t, F, c, 1.18, y, C.cream); fan(t, F, c, y[1] + 0.12, 1.26, C.h93, 0.28); const m = y[0] + (y[1] - y[0]) * 0.66; s(c, m, 1.08, 0.12, 0.09, C.cream, -0.12); s(c, y[0], 0.13, m - y[0], 0.09, C.cream, -0.12); if (y === r3[1]) for (const x of [-0.27, 0, 0.27]) s(c + x, m + 0.12, 0.05, y[1] - m - 0.12, 0.07, C.cream, -0.12); }
    doorLeaf(t, F, d3, C.leaf); fan(t, F, 1.32, 4.18, 1.3, C.h93, 0.28); for (const g of [-1, 1]) s(1.32 + g * 0.65, 0.5, 0.1, 3.58, 0.05, C.cream); s(1.32, 4.08, 1.4, 0.1, 0.05, C.cream);
    ribbon(t, F, Array.from({length: 9}, (_, k): V2 => [1.32 - 0.42 * Math.cos(k * Math.PI / 8), 3.12 + 0.42 * Math.sin(k * Math.PI / 8)]), 0.06, 0.05, C.iron, -0.1); for (const q of [35, 62, 90, 118, 145]) { const g = q * Math.PI / 180, u: V2 = [Math.cos(g), Math.sin(g)]; poly(t, F.f, 1.32, 3.12, [[-u[1] * 0.02, u[0] * 0.02], [u[1] * 0.02, -u[0] * 0.02], [u[0] * 0.78 + u[1] * 0.045, u[1] * 0.78 - u[0] * 0.045], [u[0] * 0.78 - u[1] * 0.045, u[1] * 0.78 + u[0] * 0.045]], 0.05, C.white, -0.06); }
    stoop(t, F, 1.32, 0.5, 1.9, 0, {stone: C.hard, rail: C.iron}, 0.6); longBand(t, F, 0, F.len, 1.12, 1.24, 0.06, C.hard); s(2.24, 3.6, 0.24, 0.42, 0.26, C.cream, 0.2); s(2.24, 3.5, 0.05, 0.05, 0.3, C.iron); s(2.24, 4.02, 0.32, 0.1, 0.34, C.iron, 0.16);
    wallAnchors(t, F, [7.35, 9.75].flatMap(y => [0.3, 2.2, 3.98, 5.5].map((q): V2 => [q, y])), C.iron, 0.45); entablature(t, F, [12.26, 12.9, 13.58], C.cream, {proj: 0.46, dentils: 0.28});
  });

  // ---- 95
  const l5 = X[3] - X[2], a5 = l5 / 2 - 0.04, bays = [-5.44, -2.56, 0, 2.58, 5.45].map(v => a5 + v), wide = (k: number) => (k === 2 ? 1.62 : 1.3), pil = [-6.72, -4.02, -1.38, 1.36, 4.02, 6.72].map(v => a5 + v);
  const cellar = [1, 2, 3].map(k => at(bays[k], wide(k), [0.62, 1.84], SASHD(6, 1), {head: {spring: 1.72, segmental: true}} as Partial<Win>)), d5 = [0, 4].map(k => at(bays[k], 1.2, [0.14, 2.42], DOORD()));
  const f5 = front('s300c', L(2), [[99, C.h95]], [...bays.flatMap((s, k) => [at(s, wide(k), [3.06, 6.2], SASHD(k === 2 ? 4 : 3, 6)), at(s, wide(k), [7.86, 10.62], SASHD(k === 2 ? 4 : 3, 5))]), ...cellar, ...d5], (t, F) => {
    const s = S(t, F); d5.forEach(d => doorLeaf(t, F, d, C.leaf)); longBand(t, F, 0, l5, 2.72, 2.96, 0.14, C.h95); longBand(t, F, 0, l5, 0, 0.5, 0.06, C.h95); for (const y of [1.0, 1.5, 2.0, 2.45]) for (const p of pil) s(p, y, 1.0, 0.035, 0.05, C.hard);
    bays.forEach((c, k) => { const w = wide(k); for (const y of [[3.06, 6.2], [7.86, 10.62]]) { for (const g of [-1, 1]) s(c + g * (w / 2 + 0.07), y[0] - 0.06, 0.14, y[1] - y[0] + 0.2, 0.07, C.white); s(c, y[1], w, 0.14, 0.07, C.white); s(c, y[0] - 0.14, w + 0.34, 0.12, 0.14, C.h95); }
      // a garland hung between two ribbons in a sunk panel
      s(c, 6.52, w + 0.3, 0.06, 0.08, C.h95); s(c, 7.56, w + 0.3, 0.06, 0.08, C.h95); for (let q = 0; q < 9; q++) { const u = (q - 4) / 4; lump(t, F, c + u * (w / 2 - 0.1), 7.28 - 0.32 * (1 - u * u), 0.13, 0.1 + 0.05 * (1 - u * u), 0.12, C.hard, 0); } for (const g of [-1, 1]) for (const [y, r] of [[7.34, 0.1], [7.12, 0.08], [6.92, 0.07], [6.76, 0.05]]) lump(t, F, c + g * (w / 2 + 0.02), y, r, 0.1, 0.09, C.hard, 0); });
    for (const p of pil) { s(p, 2.96, 1.08, 0.14, 0.26, C.h95); s(p, 3.1, 0.98, 0.14, 0.21, C.h95); s(p, 3.24, 0.84, 6.7, 0.15, C.h95); s(p, 9.86, 0.92, 0.08, 0.19, C.h95); s(p, 9.94, 0.8, 0.98, 0.15, C.h95);
      for (const [y, n, r] of [[10.02, 5, 0.13], [10.3, 4, 0.15]] as V3[]) for (let q = 0; q < n; q++) lump(t, F, p + (q - (n - 1) / 2) * 0.2, y + 0.14, 0.1, r, 0.1, C.h95, 0.15); for (const g of [-1, 1]) { ringSlab(t, F.f, p + g * 0.4, 10.68, 0.05, 0.14, 0.16, C.h95, 0.15, 10); lump(t, F, p + g * 0.24, 10.6, 0.08, 0.2, 0.12, C.h95, 0.15, -g * 0.4); } s(p, 10.86, 1.1, 0.12, 0.32, C.h95); }
    longBand(t, F, 0, l5, 10.98, 11.3, 0.17, C.h95); longBand(t, F, 0, l5, 11.3, 11.62, 0.22, C.h95); longBand(t, F, 0, l5, 11.62, 11.74, 0.32, C.h95); longBand(t, F, 0, l5, 11.74, 12.38, 0.18, C.h95); longBand(t, F, 0, l5, 12.38, 12.52, 0.26, C.h95); for (let k = 0; k < 28; k++) s(0.26 + k * (l5 - 0.52) / 27, 12.52, 0.2, 0.16, 0.52, C.h95); longBand(t, F, 0, l5, 12.68, 12.98, 0.66, C.h95);
    poly(t, F.f, a5, 12.98, [[-4.6, 0], [4.6, 0], [0, 2.02]], 2.1, C.slate, -2.14); poly(t, F.f, a5, 12.98, [[-4.62, 0], [4.62, 0], [0, 2.06]], 0.24, C.h95, -0.04); for (const g of [-1, 1]) { const e: V2[] = [[a5 - g * 4.86, 13.0], [a5, 15.1]]; ribbon(t, F, g > 0 ? e : e.reverse(), 0.22, 0.66, C.h95, 0); for (let k = 1; k < 9; k++) s(a5 - g * (4.86 - k * 0.53), 12.9 + k * 0.229, 0.18, 0.14, 0.44, C.h95, 0.1); }
    for (const g of [-1, 1]) chimney(t, F, a5 + g * 4.7, 4.6, [15.4, 19.6], 1.08, 1.1, {brick: C.h93, cap: C.hard});
  });

  // ---- 97
  const c7 = [1.62, 4.18, 6.64], r7: V2[] = [[6.24, 8.74], [9.78, 12.18], [13.24, 15.24]], d7: Win = at(1.5, 1.2, [1.36, 3.96], DOORD()), low: V2 = [2.02, 5.02];
  const f7 = front('s300d', L(3), [[1.72, C.hard], [99, C.h97]], [...grid(c7, 1.4, r7, () => SASHD(1, 2)), ...grid(c7.slice(1), 1.4, [low], () => SASHD(1, 2)), d7, at(6.64, 1.3, [0.1, 1.0], SASHD(3, 1)), at(4.18, 1.3, [0.14, 1.0], SASHD(2, 1))], (t, F) => {
    const s = S(t, F); for (const c of c7) for (const y of [...(c === c7[0] ? [] : [low]), ...r7]) { const h = y[1] - y[0], m = y[0] + h * 0.6; surround(t, F, c, 1.4, y, C.cream); for (const x of [-0.42, -0.21, 0, 0.21, 0.42]) s(c + x, m, 0.035, y[1] - m - 0.06, 0.05, C.dark, -0.11); for (const z of [0.33, 0.66]) s(c, m + (y[1] - m) * z, 1.26, 0.035, 0.05, C.dark, -0.11); if (y !== low) s(c, y[0] - 0.2, 1.7, 0.1, 0.16, C.hard); fan(t, F, c, y[1] + 0.12, 1.5, C.h97, 0.28); for (const x of [-0.72, 0, 0.72]) if (y !== r7[2]) s(c + x, y[1] + 0.16, 0.18, 0.28, 0.08, C.hard); }
    longBand(t, F, 0, F.len, 1.72, 1.9, 0.1, C.hard); s(5.3, 5.52, 5.6, 0.44, 0.12, C.hard); for (const y of [0.6, 1.16]) longBand(t, F, 0, F.len, y, y + 0.04, 0.04, C.foot);
    // the portal: two columns, an arched light, a pediment
    const p = 1.5; doorLeaf(t, F, d7, C.leaf); poly(t, F.f, p, 4.06, Array.from({length: 13}, (_, k): V2 => [0.58 * Math.cos(k * Math.PI / 12), 0.58 * Math.sin(k * Math.PI / 12)]), 0.05, C.dark, 0.03); s(p, 3.96, 1.3, 0.1, 0.1, C.cream); archBand(t, F, p, 4.06, 1.2, 0.6, C.cream, 0.1, 0.14); archBand(t, F, p, 4.06, 1.42, 0.71, C.hard, 0.2, 0.18); disc(t, F.f, p, 4.3, 0.18, 0.05, C.cream, 0.08);
    for (const g of [-1, 1]) { s(p + g * 0.92, 1.3, 0.38, 0.5, 0.4, C.hard); s(p + g * 0.92, 1.8, 0.26, 2.9, 0.3, C.hard); s(p + g * 0.92, 4.7, 0.38, 0.2, 0.4, C.hard); s(p + g * 0.68, 1.3, 0.14, 2.8, 0.12, C.hard); } s(p, 4.9, 2.4, 0.18, 0.44, C.hard); s(p, 5.08, 1.5, 0.66, 0.24, C.hard); s(p, 5.74, 1.9, 0.1, 0.42, C.hard); poly(t, F.f, p, 5.84, [[-0.95, 0], [0.95, 0], [0, 0.34]], 0.36, C.hard, 0); for (const g of [-1, 1]) lump(t, F, p + g * 0.96, 5.3, 0.17, 0.24, 0.22, C.hard, 0);
    stoop(t, F, p, 1.3, 2.3, 1, {stone: C.hard, rail: C.iron}, 1.2);
    for (const y of [9.1, 12.4]) for (const q of [0.4, 2.9, 5.42, 7.96]) { s(q, y, 0.06, 0.6, 0.06, C.iron); lump(t, F, q, y + 0.48, 0.13, 0.08, 0.06, C.iron, 0); lump(t, F, q, y + 0.12, 0.1, 0.07, 0.06, C.iron, 0); }
    // the attic: white panels between the top windows, brackets, a crown
    for (const [x0, x1] of [[0, 0.8], [2.44, 3.36], [5.0, 5.82], [7.46, F.len]] as V2[]) { const m = (x0 + x1) / 2, w = x1 - x0; s(m, 14.5, w, 1.4, 0.1, C.cream); s(m, 14.4, w + 0.02, 0.12, 0.16, C.cream); for (const g of [-1, 1]) { s(m + g * (w / 2 - 0.14), 14.26, 0.2, 1.64, 0.24, C.cream); lump(t, F, m + g * (w / 2 - 0.14), 15.5, 0.14, 0.24, 0.36, C.cream); } }
    longBand(t, F, 0, F.len, 15.5, 15.9, 0.1, C.cream); longBand(t, F, 0, F.len, 15.9, 16.06, 0.34, C.cream); longBand(t, F, 0, F.len, 16.06, 16.32, 0.56, C.cream);
  });
  const N0 = L(0).N;
  raiseBoxes(b, raw, hipBoxes(P, boxes), [f1, f3, f5, f7], {wall: C.h91, roof: C.slate, ledge: C.white, frame: C.frame, walls: [C.h91, C.h93, C.h93, C.h97, C.h91, C.h93, C.h93]}, w => w.n[0] * N0[0] + w.n[1] * N0[1] > -0.9);
  // the wing of no. 97 on the Groenburgwal: a glass front in a white frame, a red band under each floor's windows
  loose(b, 'Groenburgwal', [[[26.84, 51.12], [31.05, 43.96]]], [
    {k: {wall: C.white, arch: C.white, frame: C.frame, sash: C.frame, sill: C.white, iron: C.iron, trim: C.white, roof: C.slate, glass: 'glass'}, S: storeys([4.5, 7.6, 10.7], [6.9, 10.0, 13.1]), e: 14.1, slope: {eaves: 14.1, roof: 14.3, lean: 0.5}, foot: 3.9, heads: ['flat', 'flat', 'flat'], gutter: 'coping', deep: 12,
      bays: [{t: 1.45, w: 2.1}, {t: 4.15, w: 2.9}, {t: 6.85, w: 2.1}], more: (p, W) => { for (const y of [3.95, 7.05, 10.15]) p.box(0.4, W - 0.4, y, y + 0.35, 0, 0.03, C.h93); p.box(0.4, W - 0.4, 0.25, 0.7, 0, 0.03, C.h93); p.box(0, W, 3.35, 3.8, 0, 0.35, C.white); for (const t of [0.17, W - 0.17]) p.box(t - 0.17, t + 0.17, 0.1, 14.1, 0, 0.35, C.white); },
      g: {windows: [win(1.45, 1.9, 0.85, 3.1), win(4.15, 2.8, 0.85, 3.1), win(6.85, 1.9, 0.85, 3.1)]}},
  ]);
}
type V3 = [number, number, number];
