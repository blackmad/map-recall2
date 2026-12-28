import type {BuildingTools} from './cultural-builders';
import {poly, ringSlab, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand, type Win} from './hand-block-kit';
import {cells, line} from './canal-monument-row-kit';
import {lumps, stoop} from './canal-front-kit';
import {crest, leaf, volute} from './canal-gables';
import {canalRow, lidDormer, paneKinds, photoGrid, windowRail, type CanalHouse, type RowSource} from './canal-house';
import source from './herengracht-211-footprints.json';

/**
 * Herengracht 211: a dark brick neck gable on two long carved feet with vases, its white head stepping up in scrolls to a shell. Places and heights off the
 * car of 17 March 2021 across the water (TMX7316010203-002045_pano_0001_003161), lowered 0.15 m to the pavement.
 * The long side on the Raadhuisstraat: three small lights in carved frames up its middle (the lowest bricked up), two blind bays beside the front, the low
 * street door of number 26 and one clawed dormer, off the car of November 2016, the last year without a bus or ivy before it.
 */
const C = {brick: 'brick', door: 'green', hard: 'concrete', stone: 'stone', frame: 'frame', dark: 'dark', tile: 'slate', iron: 'gold', glass: 'glass', side: 'ochre'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = paneKinds(C.frame, C.dark), E = {edge: 0.1};
type P2 = [number, number];
const at = (s: number, w: number, y: P2, o: Win['o'], more: Partial<Win> = {}): Win => ({s, w, y, o, ...more});
const g = photoGrid(0, -0.15);
const sills = (t: BuildingTools, f: FR, c: number[], w: number, ys: number[], col: Col) => { for (const y of ys) for (const s of c) slab(t, f.f, s, g.y(y) - 0.13, w + 0.14, 0.12, 0.12, col, 0); };

/** A small light's white carved frame: ears at its corners, a crest over it and an apron under it. */
function carvedFrame(t: BuildingTools, f: FR, s: number, v: number, w: number, h: number, col: Col) {
  const a = w / 2, b = h / 2, ear = 0.12;
  for (const e of [-1, 1]) {
    const p: P2[] = [[a, -b], [a + 0.16, -b], [a + 0.13, -b / 3], [a + 0.18, 0], [a + 0.13, b / 3], [a + 0.16, b], [a, b]];
    poly(t, f.f, s, v, e > 0 ? p : p.map(([x, y]): P2 => [-x, y]).reverse(), 0.09, col, 0);
  }
  const top: P2[] = [[a + 0.16, 0], [a + 0.16 + ear, 0.08], [a + 0.14 + ear, 0.2], [a + 0.05, 0.22], [a - 0.02, 0.15], [0.16, 0.2], [0.1, 0.33]], full = [...top, ...top.slice().reverse().map(([x, y]): P2 => [-x, y])];
  poly(t, f.f, s, v + b, full, 0.09, col, 0); poly(t, f.f, s, v - b, full.map(([x, y]): P2 => [x, -y * 0.85]).reverse(), 0.09, col, 0);
  crest(t, f.f, s, v + b + 0.1, 0.24, 'palmette', col, 0.08); for (const e of [-1, 1]) volute(t, f.f, s + e * (a + 0.13), v + b + 0.1, 0.09, e as -1 | 1, col, {out: 0.07, d: 0.05, back: 0.02});
}

export function buildHerengracht211(_w: number, _d: number, b: BuildingTools) {
  const c = [1.02, 2.85, 4.68], m = 2.82, w = 1.32, A = line([-2.856, -3.867], [-3.386, 1.928]), L = A.L, D = 4.7, foot = g.y(13.05), Y = g.y(13.45), H = g.y(16.75);
  const house: CanalHouse = {k: 0, tag: 'w01-00', at: A, wall: C.brick, pui: [g.y(1.75), C.stone],
    wins: [...cells(c, w, [g.p(5.85, 7.95)], SASH(2, 3, E)), ...cells([c[0], c[2]], w, [g.p(9.0, 10.6)], SASH(2, 2, E)), at(c[1], w, g.p(8.75, 10.55), SASH(2, 2, E)), ...cells([c[0], c[2]], w, [g.p(11.6, 12.85)], SASH(2, 2, E)), at(c[1], w, g.p(11.3, 12.85), SASH(2, 2, E)), ...cells(c.slice(0, 2), w, [g.p(2.05, 4.65)], SASH(2, 3, E)), at(D, 0.9, [1.15, 3.25], {...DOOR(), back: C.door}), at(D, 0.9, [3.45, 4.45], SASH(1, 1, E)), ...cells([0.95, 2.45], 1.0, [[0.12, 0.85]], SASH(2, 1, E))],
    shell: {ridge: 16.2, eaves: 12.0, depth: 9.6}, gable: {axis: m, neckHalf: 1.12, shoulderY: Y, footY: foot, clawTopY: H, corniceY: H, corniceH: 0.05, corniceHalf: 1.36, apexY: H + 0.1, crown: 'segment', neck: {wings: 'garland', wingTop: 0.2, ledge: false, lights: [{s: m, w: 0.88, y: g.p(13.5, 14.75), cols: 1, rows: 2, depth: 0.06, sill: C.stone}]}},
    extra: (t, f) => {
      // the head: a shaped stone that steps up in scrolls to a shell
      const up: P2[] = [[1.42, 0], [1.42, 0.12], [1.12, 0.2], [0.98, 0.36], [0.94, 0.6], [0.7, 0.62], [0.56, 0.74], [0.5, 0.98], [0.3, 1.02], [0.24, 1.2]]; poly(t, f.f, m, H + 0.02, [...up, ...up.slice().reverse().map(([x, y]): P2 => [-x, y])], 0.62, C.stone, -0.4);
      crest(t, f.f, m, H + 1.15, 0.45, 'palmette', C.stone, 0.1); for (const e of [-1, 1]) { volute(t, f.f, m + e * 0.82, H + 0.3, 0.17, e as -1 | 1, C.stone, {out: 0.22, d: 0.08, back: 0.1}); leaf(t, f.f, m + e * 0.2, H + 0.3, 0.6, 0.2, e > 0 ? 0.5 : Math.PI - 0.5, 0.08, C.stone, 0.23, 0.05); } lumps(t, f.f, m, H + 0.6, 0.22, [[0, 0, 0.2, 1, 1.1, 0.5]], C.stone);
      // the carved feet, from the house's edge to the neck
      for (const e of [-1, 1]) { const x0 = e < 0 ? 0.02 : L - 0.02, n = m + e * 1.12, W = Math.abs(n - x0), P = (u: number, y: number): P2 => [e < 0 ? x0 + u * W : x0 - u * W, y], pts = [P(0, Y - 0.12), P(1, Y - 0.12), P(1, Y + 1.45), P(0.93, Y + 1.05), P(0.8, Y + 0.72), P(0.62, Y + 0.55), P(0.42, Y + 0.62), P(0.2, Y + 0.58), P(0.06, Y + 0.45)];
        poly(t, f.f, 0, 0, e < 0 ? pts : pts.reverse(), 0.5, C.stone, -0.4); slab(t, f.f, (x0 + n) / 2, Y - 0.2, W + 0.06, 0.15, 0.62, C.stone, -0.4); crest(t, f.f, P(0.45, 0)[0], Y + 0.6, 0.55, 'vase', C.stone, 0.0);
        for (const [u, y, l, a] of [[0.12, 0.12, 0.5, 0.5], [0.4, 0.14, 0.5, 0.75], [0.66, 0.15, 0.6, 1.1], [0.35, 0.1, 0.5, 0.15]]) leaf(t, f.f, P(u, 0)[0], Y + y, l, 0.2, e < 0 ? a : Math.PI - a, 0.07, C.stone, 0.11, 0.05); }
      drawHoistBeam(t, f, m, g.y(16.2), {c: C.stone, hookC: C.dark, reach: 1.1, out: 0.05, hook: {}}); sills(t, f, c, w, [5.85], C.stone); sills(t, f, [c[0], c[2]], w, [9.0, 11.6], C.stone); sills(t, f, [c[1]], w, [8.75, 11.3], C.stone); sills(t, f, c.slice(0, 2), w, [2.05], C.stone);
      for (const e of [-1, 1]) { slab(t, f.f, D + e * 0.62, 1.1, 0.26, 3.6, 0.16, C.stone, 0); slab(t, f.f, D + e * 0.62, 4.35, 0.3, 0.36, 0.28, C.stone, 0); } slab(t, f.f, D, 4.68, 1.62, 0.14, 0.24, C.stone, 0); slab(t, f.f, D, 4.81, 1.9, 0.12, 0.42, C.stone, 0); ringSlab(t, f.f, D, 3.95, 0.27, 0.32, 0.05, C.stone, -0.12, 8); for (const [q, v, a, h] of [[0, 0.38, 0.05, 0.14], [0, -0.38, 0.05, 0.14]]) slab(t, f.f, D + q, 3.95 + v - h / 2, a, h, 0.04, C.stone, -0.12); for (const e of [-1, 1]) slab(t, f.f, D + e * 0.36, 3.93, 0.12, 0.05, 0.04, C.stone, -0.12);
      stoop(t, f.f, {t0: 3.55, t1: L - 0.04, top: 1.0, depth: 1.0, flights: [{t: 3.55, dir: -1, n: 5}], stone: C.hard, rail: C.iron}); longBand(t, f, 0, 3.5, g.y(1.62), g.y(1.73), 0.08, C.stone);
    }};
  const S = line([-3.386, 1.928], [6.094, 3.668]), sc = [1.3, 6.3, 8.2], sw = 1.2, q = 4.0;
  const niche: Win['o'] = {depth: 0.1, edge: 0, back: C.side}, small: P2 = [0.6, 0.86];
  const side: CanalHouse = {k: 0, tag: 'w02-00', at: S, wall: C.side, shell: null, cornice: {y: [11.15, 11.72, 12.05], proj: 0.45},
    wins: [...cells(sc.slice(1), sw, [[8.7, 10.3]], SASH(2, 2, E)), ...cells(sc, sw, [[5.8, 7.85]], SASH(2, 3, E)), ...cells(sc.slice(1), sw, [[2.2, 4.95]], SASH(2, 4, E)), ...cells(sc.slice(1), sw, [[0.12, 1.4]], SASH(2, 2, E)),
      ...[9.6, 6.9].map(v => at(q, small[0], [v - small[1] / 2, v + small[1] / 2], SASH(1, 1, {edge: 0.05}))), at(q, small[0], [3.7 - small[1] / 2, 3.7 + small[1] / 2], niche), ...cells([sc[0]], sw + 0.05, [[2.2, 4.95], [8.7, 10.3]], niche), at(4.62, 0.86, [0.04, 1.42], {...DOOR(), back: C.door})],
    extra: (t, f) => {
      sills(t, f, sc, sw, [8.85, 2.35], C.stone); sills(t, f, sc, sw, [5.95], C.stone);
      for (const v of [9.6, 6.9, 3.7]) carvedFrame(t, f, q, v, small[0], small[1], C.stone);
      slab(t, f.f, 1.15, 3.5, 0.7, 0.16, 0.03, C.dark, -0.1); ringSlab(t, f.f, 5.2, 10.6, 0.12, 0.2, 0.05, C.dark, 0, 10);
      for (const e of [-1, 1]) slab(t, f.f, 4.62 + e * 0.48, 0, 0.1, 1.5, 0.05, C.stone, 0); slab(t, f.f, 4.62, 1.42, 1.06, 0.1, 0.06, C.stone, 0);
      windowRail(t, f, 7.3, 4.4, 0.06, 0.95, C.iron, {out: 0.7, bars: 30});
      lidDormer(t, f, 4.45, 12.05, 1.05, 1.25, {stone: C.stone, fill: C.dark, dark: C.dark}, {out: 0.02, back: 1.5, rise: 0.12, foot: 0.32, bars: [2, 2]});
    }};
  canalRow(b, source as unknown as RowSource, [house, side], {stone: C.stone, frame: C.frame, dark: C.dark, roof: C.tile});
}
