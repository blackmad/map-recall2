import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {put, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Front, type P2, type Win} from './hand-block-kit';
import {front, line, windowKinds, type Line} from './canal-monument-row-kit';
import {at} from './quay-row-kit';
import {joinShells, prisms, raiseBoxes} from './hip-block-kit';
import source from './tilanusstraat-23-footprints.json';

/**
 * Block at Tilanusstraat 23 (2013): a tower of six storeys wrapped in leaning grey metal louvres with one strip of windows a storey, over a tall
 * glass ground floor, and two dark brick wings of narrow windows whose top storey stands on the roof as separate brick and pale blocks.
 * Outline from the register, roofs and the notches between the blocks from the national height scan, windows and louvres from straightened
 * municipal panoramas of 2019 to 2023. The east side of the tower and the court sides are read from the plan only.
 */
const C = {brick: 'brick', metal: 'concrete', pale: 'white', roof: 'slate', frame: 'frame', steel: 'bronze', dark: 'dark'} as const satisfies Record<string, Col>;
const {SASH, SHOP} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
const W = line([-57.432, 0.323], [-41.057, 45.73]), S = line([-41.057, 45.73], [32.064, 19.341]), N = line([12.063, -24.734], [-38.202, -6.632]), TN = line([-38.202, -6.632], [-57.432, 0.323]);
const p = (L: Line, s: number, d: number): P2 => [L.A[0] + L.U[0] * s + L.N[0] * d, L.A[1] + L.U[1] * s + L.N[1] * d];
const box = (L: Line, [s0, s1]: V2, [d0, d1]: V2, y: number) => ({ring: [p(L, s0, d0), p(L, s1, d0), p(L, s1, d1), p(L, s0, d1)], y});
const TOP = 32, TOWER = 21.6, STOREY = 3.57, FIRST = 11.75, WING = 16.3, ATTIC = 18.75, UNIT = 9.7;
const floors = Array.from({length: 6}, (_, k): V2 => [FIRST + STOREY * k, FIRST + STOREY * k + 0.95]);

/** Leaning metal boards along a front: each stands out at its foot and runs back to the wall at its head. */
function louvres(b: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number) {
  const n = Math.max(1, Math.round((y1 - y0) / 0.87)), h = (y1 - y0) / n;
  for (let k = 0; k < n; k++) {
    const g = new T.ExtrudeGeometry(new T.Shape([[0, 0], [-0.5, 0], [-0.5, 0.1], [-0.12, h - 0.06], [0, h - 0.06]].map(q => new T.Vector2(q[0], q[1]))), {depth: s1 - s0, bevelEnabled: false}).rotateY(Math.PI / 2);
    put(b, F.f, g, s0, y0 + k * h, 0, C.metal);
  }
}
/** The louvres of a tower side, leaving the window strips open. */
const wrap = (b: BuildingTools, F: FR, s0: number, s1: number, from: number) => { let y = from; for (const [a, z] of [...floors, [TOP, TOP] as V2]) { if (a - y > 0.4) louvres(b, F, s0, s1, y, a - 0.05); y = z + 0.05; } };
const strip = (from: number, to: number, pane: number): Win[] => { const n = Math.round((to - from) / pane), w = (to - from) / n; return floors.flatMap(y => Array.from({length: n}, (_, k) => at(from + (k + 0.5) * w, w - 0.12, y, SASH(3, 1, {edge: 0.05, bar: 0.05, sill: false})))); };
const glass = (s0: number, s1: number, y: V2, bars: number[] = [0.45]): Win => at((s0 + s1) / 2, s1 - s0, y, SHOP(Math.max(1, Math.round((s1 - s0) / 1.7)), bars, C.steel));

/** A brick wing's front: narrow windows in pairs, five rows under a brick head each. */
const ROWS: V2[] = [[1.15, 3.0], [4.0, 5.85], [6.95, 9.05], [9.75, 11.85], [12.6, 14.85]];
const columns = (from: number, to: number) => { const n = Math.floor((to - from) / 2.74), g = (to - from) / n; return Array.from({length: n}, (_, k) => [from + (k + 0.27) * g, from + (k + 0.73) * g]).flat(); };
const narrow = (cols: number[], rows: V2[]): Win[] => cols.flatMap(s => rows.map(y => at(s, 0.92, y, SASH(1, 1, {edge: 0.07, sill: false, depth: 0.24}))));
/** Where the blocks of the top storey stand: brick, pale, brick, then a gap. */
const units = (from: number, to: number) => { const n = Math.round((to - from) / UNIT), u = (to - from) / n; return Array.from({length: n}, (_, k): V2 => [from + k * u + 1.3, from + (k + 1) * u - 1.3]); };
function wing(tag: string, L: Line, from: number, to: number, wins: Win[], more: (b: BuildingTools, F: FR) => void = () => {}): Front {
  const tops = units(from, to), up: Win[] = tops.flatMap(([a, z]) => [a + 1.1, a + 2.95, z - 2.95, z - 1.1].map(s => at(s, 1.0, [16.65, 17.9], SASH(1, 1, {edge: 0.08, sill: false}))));
  return front(tag, L, [[99, C.brick]], [...wins, ...up], (b, F) => {
    longBand(b, F, from, to, WING - 0.25, WING, 0.08, C.brick);
    for (const y of ROWS.slice(2)) longBand(b, F, from, to, y[0] - 0.32, y[0] - 0.12, 0.05, C.steel);
    for (const [a, z] of tops) for (const [y0, y1, s0, s1] of [[16.32, 16.6, a + 2.15, z - 2.15], [17.95, ATTIC, a + 2.15, z - 2.15], [16.6, 17.95, a + 2.15, a + 2.42], [16.6, 17.95, a + 3.48, z - 3.48], [16.6, 17.95, z - 2.42, z - 2.15]]) slab(b, F.f, (s0 + s1) / 2, y0, s1 - s0, y1 - y0, 0.05, C.pale, 0);
    more(b, F);
  });
}

export function buildTilanusstraat23(b: BuildingTools) {
  const nEnd = N.L, sFrom = TOWER + 0.1, shell = prisms([
    box(W, [0, W.L], [0, -TOWER], TOP), box(W, [7, 38], [-8, -20.4], 33.4),
    box(S, [TOWER - 0.2, 75], [0, -14.2], WING), box(S, [75, S.L], [0, -9.4], WING), box(N, [0, nEnd], [0, -15.3], WING),
    box(S, [TOWER - 0.2, 74.8], [-2.7, -14], ATTIC), box(N, [0.2, nEnd], [-2.7, -15.1], ATTIC),
    ...units(sFrom, S.L).map(u => box(S, u, [0, -2.9], ATTIC)), ...units(0, nEnd).map(u => box(N, u, [0, -2.9], ATTIC)),
    {ring: [p(N, 0, -15), p(N, nEnd, -15), p(S, TOWER, -14), p(S, 75, -14)], y: 5.95},
  ]);
  const doorS = (t: BuildingTools, F: FR) => { for (const s of units(sFrom, S.L).map(u => u[1] + 0.2)) if (s < F.len - 1) slab(t, F.f, s, 0.05, 1.05, 2.9, 0.06, C.steel, 0.01); };
  const eastS = line(p(S, S.L, 0), p(S, S.L, -9.4)), courtS = line(p(S, 75, -14.2), p(S, TOWER, -14.2)), courtN = line(p(N, nEnd, -15.3), p(N, 0, -15.3)), eastN = line(p(N, 0, -15.3), N.A), back = line(p(W, W.L, -TOWER), p(W, 0, -TOWER));
  const upper = ROWS.slice(2);
  const fronts: Front[] = [
    front('tlw', W, [[99, C.metal]], [...strip(1, W.L - 1, 4.6), glass(0.6, 9, [0.9, 5.7]), glass(9.3, 17.6, [0.9, 5.7]), glass(18.4, 24.2, [0.9, 9.1], [0.27, 0.62]), glass(24.5, 30.4, [0.9, 9.1], [0.27, 0.62]), glass(32, 39.8, [0.9, 2.5], []), glass(40.2, 47.6, [0.9, 2.5], [])], (t, F) => {
      wrap(t, F, 0, F.len, 9.35); louvres(t, F, 0, 17.9, 5.9, 9.3); louvres(t, F, 31, F.len, 2.7, 9.3);
    }),
    {...front('tls', S, [[99, C.metal]], [], () => {}), segs: [
      {s: [0, TOWER - 0.15], bands: [[99, C.metal]], wins: [...floors.map(y => at(2.1, 3.2, y, SASH(3, 1, {edge: 0.05, bar: 0.05, sill: false}))), glass(0.6, 10.2, [0.9, 5.6]), glass(10.6, 20.6, [0.9, 5.6])]},
      {s: [TOWER - 0.15, S.L], bands: [[99, C.brick]], wins: wing('x', S, sFrom, S.L, narrow(columns(sFrom + 0.2, S.L - 0.2), ROWS)).segs[0].wins}],
      extra: (t: BuildingTools, F: FR) => { wrap(t, F, 0, TOWER, 9.35); for (const y of floors) louvres(t, F, 3.9, TOWER, y[0], y[1]); louvres(t, F, 0, TOWER, 5.8, 9.3); wing('x', S, sFrom, S.L, [], doorS).extra!(t, F); }},
    // before the wing's front: the two stand in one line, and the tower's wall runs a metre past the join
    front('tlt', TN, [[99, C.metal]], [...floors.map(y => at(TN.L - 2.1, 3.2, y, SASH(3, 1, {edge: 0.05, bar: 0.05, sill: false}))), glass(0.6, 10, [0.9, 5.6]), glass(10.4, 19.8, [0.9, 5.6])], (t, F) => { wrap(t, F, 0, F.len, 9.35); for (const y of floors) louvres(t, F, 0, F.len - 3.9, y[0], y[1]); louvres(t, F, 0, F.len, 5.8, 9.3); }),
    wing('tln', N, 0, nEnd, [...narrow(columns(0.2, nEnd - 0.2), upper), ...narrow(columns(0.2, 21), ROWS.slice(0, 2)), ...[24, 29.5, 35, 40.5, 46].map(s => glass(s - 2.4, s + 2.4, [0.9, 5.6]))]),
    front('tlb', back, [[99, C.metal]], [], (t, F) => { louvres(t, F, 0, F.len, 19, TOP); }),
    front('tle', eastS, [[99, C.brick]], narrow([2.2, 3.5, 6, 7.3], ROWS), () => {}), front('tlf', eastN, [[99, C.brick]], narrow([2, 3.3, 7, 8.3, 12, 13.3], ROWS), () => {}),
    front('tlc', courtS, [[99, C.brick]], narrow(columns(0.4, courtS.L - 0.4).filter((_, k) => k % 4 < 2), upper), () => {}), front('tld', courtN, [[99, C.brick]], narrow(columns(0.4, courtN.L - 0.4).filter((_, k) => k % 4 < 2), upper), () => {}),
  ];
  raiseBoxes(b, source, joinShells(shell), fronts, {wall: C.brick, roof: C.roof, ledge: C.metal, frame: C.frame, walls: shell.rings.map((_, k) => k < 2 ? C.metal : C.brick)}, () => true);
}
