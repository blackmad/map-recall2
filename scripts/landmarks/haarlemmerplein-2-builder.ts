import type {BuildingTools} from './cultural-builders';
import {facetFrame, planPrism} from './canted-bay-kit';
import {poly, slab} from './nearbar-kit';
import {timberWindow} from './wallen-more-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type P2} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import type {V2} from './canal-gables';
import {at, quayRow, raiseRow, type RowSource} from './quay-row-kit';
import source from './haarlemmerplein-2-footprints.json';

/**
 * Haarlemmerplein 2 (building coverage block F, 2026-12-23): the 1970s office and bank on the corner of the Haarlemmerdijk, 17.9 m along
 * the dijk and 11.6 m along the square. Measured on rectified municipal panoramas (b_20241211_1256_Track12_Sphere_00571, 00572, 00585-00588,
 * December 2024). White panels and wide windows between columns of washed concrete, three pointed bay windows (one side glass, one side
 * brick, dark red underneath), a blind dark brick wall on the square that rises above the roof and curves down on both sides, and a corner
 * that stands open on the street floor. The street floor is an office and a cash machine wall, so it has no live shop.
 * The low wing behind and the rear walls are inferred.
 */
const C = {brick: 'pink', concrete: 'greyBrick', red: 'red', yellow: 'gold', bank: 'blue', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);
/** the two window floors, the open corner (along the dijk, along the square) and the roof */
const Y1: [number, number] = [5.46, 7.3], Y2: [number, number] = [8.66, 10.5], OPEN: [number, number] = [3.05, 2.6], HEAD = 3.74, TOP = 11.3;
/** a window spanning s0..s1 */
const win = (s0: number, s1: number, y: [number, number], o = SASH(1, 1)) => at((s0 + s1) / 2, s1 - s0, y, o);

export function buildHaarlemmerplein2(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, corner: P2 = [-11.706, 0.157], end: P2 = [1.244, 12.486], back: P2 = [-3.865, -8.433];
  const q = quayRow(raw, corner, end), {L0, P} = q, LW = line(back, corner), mm = (p: P2): P2 => [Math.round(p[0] * 1000) / 1000, Math.round(p[1] * 1000) / 1000];
  const west = mm([corner[0] - LW.U[0] * OPEN[1], corner[1] - LW.U[1] * OPEN[1]]), inner = mm([west[0] + L0.U[0] * OPEN[0], west[1] + L0.U[1] * OPEN[0]]), start = mm(P(OPEN[0], 0));
  const ring: P2[] = [start, end, [13.016, -0.166], [11.367, -1.877], [10.37, -2.912], [7.954, -0.332], [6.464, 1.158], [4.094, -1.032], back, west, inner];

  // ---- the Haarlemmerdijk; `s` counts from the corner, the wall starts where the open corner ends
  const F0 = line(start, end), x = (s: number) => s - OPEN[0];
  const upper = [[3.76, 4.6], [4.66, 5.6], [10.1, 10.56], [12.92, 13.82], [13.88, 14.84]], lower = [[3.76, 4.6], [4.66, 6.84], [6.9, 7.82], [7.88, 9.92], [10.68, 12.82], [12.88, 13.76], [13.82, 14.84]];
  const fd = front('n223', F0, [[HEAD, C.concrete], [4.46, C.brick], [99, C.white]], [
    ...upper.map(([a, z]) => win(x(a), x(z), Y2)), ...lower.map(([a, z]) => win(x(a), x(z), Y1)),
    win(x(3.76), x(6.8), [1.06, 3.6], SASHD(1, 1)), win(x(6.86), x(9.92), [1.06, 3.6], SASHD(1, 1)), win(x(16.88), x(17.14), [0.5, 3.3], SASHD(1, 1)), win(x(16.88), x(17.14), Y1, SASH(1, 1)), win(x(16.88), x(17.14), [7.9, 10.4], SASH(1, 1)),
  ], (t, F) => {
    longBand(t, F, x(3.72), x(14.9), HEAD - 0.06, HEAD + 0.06, 0.16, C.hard); for (const y of [4.5, 5.36, 7.36, 7.92, 8.56, 10.56]) longBand(t, F, x(3.72), x(5.62), y, y + 0.05, 0.05, C.hard); for (const y of [4.5, 5.36]) longBand(t, F, x(5.62), x(14.88), y, y + 0.05, 0.05, C.hard);
    for (const s of [6.87, 12.85]) slab(t, F.f, x(s), 4.6, 0.04, 0.74, 0.04, C.hard, 0);
    // columns of washed concrete
    slab(t, F.f, x(3.4), 0.03, 0.62, 11.34, 0.16, C.concrete, 0); slab(t, F.f, x(10.27), 0.03, 0.62, 7.86, 0.16, C.concrete, 0); longBand(t, F, x(3.74), x(9.94), 0.03, 0.96, 0.08, C.concrete);
    // the wall of the bank with two cash machines
    slab(t, F.f, x(12.76), 0.03, 4.24, 3.62, 0.08, C.bank, 0); for (const s of [12.4, 14.3]) { slab(t, F.f, x(s), 2.06, 0.66, 0.24, 0.17, C.yellow, 0); slab(t, F.f, x(s), 1.1, 0.7, 0.86, 0.13, C.hard, 0); slab(t, F.f, x(s), 1.24, 0.5, 0.56, 0.17, C.dark, 0); slab(t, F.f, x(s), 2.7, 0.62, 0.07, 0.24, C.iron, 0); }
    // the stair tower and the pier on the party wall
    slab(t, F.f, x(15.87), 0.03, 1.92, 12.32, 0.56, C.brick, -0.4); slab(t, F.f, x(17.48), 0.03, 0.66, 11.1, 0.12, C.brick, 0); slab(t, F.f, x(15.24), 3.4, 0.08, 0.56, 0.5, C.yellow, 0.16);
    // three pointed bays: the window looks up or down the dijk, the other side is brick
    for (const [s0, s1, glassLeft] of [[5.68, 7.82, true], [7.86, 10.0, true], [10.68, 12.82, false]] as [number, number, boolean][]) {
      const m = x((s0 + s1) / 2), h = (s1 - s0) / 2, tri = (e: number): V2[] => [[m - h - e * 0.4, 0], [m, 1.06 + e], [m + h + e * 0.4, 0]];
      planPrism(t, F.f, tri(0), 7.9, 2.76, C.brick); planPrism(t, F.f, tri(0.07), 10.66, 0.6, C.white); planPrism(t, F.f, tri(0.07), 7.46, 0.44, C.white); planPrism(t, F.f, tri(-0.06), 7.42, 0.04, C.red);
      const [a, z]: V2[] = glassLeft ? [[m - h, 0], [m, 1.06]] : [[m, 1.06], [m + h, 0]], w = Math.hypot(z[0] - a[0], z[1] - a[1]), n: V2 = [-(z[1] - a[1]) / w, (z[0] - a[0]) / w];
      timberWindow(t, facetFrame(F.f, {a, b: z, normal: n, width: w, index: 0} as never), w / 2, 7.98, w - 0.24, 2.6, {cols: 1, rows: 1, frame: C.frame, glass: 'glass', sill: null, out: 0.02} as never);
    }
    for (let k = 0; k < 3; k++) slab(t, F.f, x(8 + k * 3.2), TOP, 0.04, 0.6, 0.04, C.iron, -0.5); slab(t, F.f, x(10.9), TOP + 0.56, 8, 0.04, 0.04, C.iron, -0.5);
  });

  // ---- the open corner: the wall behind it, and the block over it
  const FI = line(west, inner), fi = front('n223', FI, [[99, C.concrete]], [at(0.85, 1.0, [0.1, 2.5], DOORD(2.1)), at(2.1, 1.1, [0.7, 2.5], SASHD(1, 1))], undefined);
  const FJ = line(inner, start), fj = front('n313', FJ, [[99, C.concrete]], [at(1.3, 1.7, [0.7, 3.0], SASHD(2, 1))], undefined);

  // ---- the square; `s` counts from the neighbour's side
  const LS = line(back, west), curve = (a: number, z: number): V2[] => Array.from({length: 9}, (_, k): V2 => [a + (z - a) * Math.sin(k * Math.PI / 16), 11.46 + 1.86 * (1 - Math.cos(k * Math.PI / 16))]);
  const fw = front('n313', LS, [[HEAD, C.concrete], [99, C.brick]], [
    ...[Y1, Y2].flatMap(y => [win(0.7, 2.02, y), win(2.78, 3.7, y), win(3.76, 6.02, y)]), at(1.38, 1.1, [0.1, 3.1], DOORD(2.3)), win(2.78, 5.9, [0.86, 3.5], SASHD(1, 1)), win(6.14, 8.3, [0.86, 3.5], SASHD(4, 1)),
  ], (t, F) => {
    for (const [s0, s1] of [[0.64, 2.08], [2.72, 6.08]]) for (const [y0, y1] of [[4.5, 5.4], [7.36, 8.6], [10.56, 11.24]]) { longBand(t, F, s0, s1, y0, y1, 0.07, C.white); if (y1 - y0 > 1) longBand(t, F, s0, s1, 7.9, 7.94, 0.11, C.hard); }
    slab(t, F.f, 2.4, 0.03, 0.62, 11.34, 0.16, C.concrete, 0); longBand(t, F, 2.74, F.len - 0.04, 0.03, 0.8, 0.08, C.concrete); longBand(t, F, 0.3, F.len, HEAD - 0.06, HEAD + 0.06, 0.16, C.hard); slab(t, F.f, 0.24, 0.03, 0.4, 12.2, 0.14, C.brick, 0);
  });

  raiseRow(b, raw, q, [ring], {0: {depth: 12.6, eaves: TOP, ridge: TOP + 0.08, run: 1, rear: 4.9}}, {walls: [C.brick], roof: C.slate, ledge: C.white, frame: C.frame}, [fd, fi, fj, fw], [F0, FI, FJ, LS]);

  // the block over the corner hangs from the two fronts: a brick wall on the square, windows and white panels on the dijk
  const frame = (L: ReturnType<typeof line>): FR => ({f: {origin: L.A, tangent: L.U, n: L.N}, len: L.L} as FR), D = frame(line(corner, start)), W = frame(line(west, corner));
  const on = (p: P2): V2 => [(p[0] - D.f.origin[0]) * D.f.tangent[0] + (p[1] - D.f.origin[1]) * D.f.tangent[1], (p[0] - D.f.origin[0]) * D.f.n[0] + (p[1] - D.f.origin[1]) * D.f.n[1]], w = on(west), i = on(inner);
  planPrism(b, D.f, [w, [0, 0], [OPEN[0], 0], i], HEAD, TOP - HEAD, C.brick, Math.max(-w[1], -i[1]) + 0.02); longBand(b, D, 0, OPEN[0], HEAD - 0.06, HEAD + 0.06, 0.16, C.hard);
  for (const [y0, y1] of [[4.5, 5.4], [7.36, 8.6], [10.56, 11.24]]) { longBand(b, D, 0.2, OPEN[0], y0, y1, 0.07, C.white); if (y1 - y0 > 1) longBand(b, D, 0.2, OPEN[0], 7.9, 7.94, 0.11, C.hard); }
  for (const y of [Y1, Y2]) for (const [a, z] of [[0.24, 1.2], [1.24, 3.02]]) timberWindow(b, D.f, (a + z) / 2, y[0], z - a, y[1] - y[0], {cols: 1, rows: 1, frame: C.frame, glass: 'glass', sill: null, out: 0.02} as never);
  slab(b, D.f, 0.66, 3.98, 0.62, 0.26, 0.04, C.bank, 0);
  // the wall above the roof, curving down along the dijk and along the square
  poly(b, D.f, 0, 0, [[0.04, TOP - 0.06], [5.62, TOP - 0.06], ...curve(5.62, 4.64), [0.04, 13.32]], 0.36, C.brick, -0.36);
  const w0 = 6.1 - LS.L; poly(b, W.f, 0, 0, [[w0, TOP - 0.06], [OPEN[1], TOP - 0.06], [OPEN[1], 13.32], ...curve(w0, 8.3 - LS.L).reverse()], 0.36, C.brick, -0.36);
}
