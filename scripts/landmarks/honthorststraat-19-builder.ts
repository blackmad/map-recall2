import type {BuildingTools} from './cultural-builders';
import {slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type P2, type Win} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import {at, quayRow, type RowSource} from './quay-row-kit';
import {hipBoxes, joinShells, prisms, raiseBoxes, sides, type HipBox} from './hip-block-kit';
import source from './honthorststraat-19-footprints.json';

/**
 * Honthorststraat 19, the free-standing office at the Museumplein: orange-red brick on a striped foot, a slightly proud middle with a
 * columned entrance up a flight of steps, stone strings and cornice, and a set-back glass attic under a thin roof that reaches out on
 * posts. The front and two sides are measured on straightened municipal panoramas; roof heights come from the national height scan.
 */
const C = {brick: 'brick', stone: 'stone', white: 'white', roof: 'slate', frame: 'frame', dark: 'dark', iron: 'bronze', attic: 'greyBrick'} as const satisfies Record<string, Col>;
const {SASH} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
const ROWS: V2[] = [[3.0, 4.6], [5.75, 8.1], [9.35, 11.35], [12.6, 14.45]], WALL = 16.5, STEP = 0.35, IN = 1.4;

const cols = (list: V2[]): Win[] => list.flatMap(([s, w]) => ROWS.map(y => at(s, w, y, {...SASH(w > 1.1 ? 2 : 1, 1), bars: [y[1] - y[0] - 0.42], sill: false})));
/** The striped foot, the strings, the cornice, and lintel shadow, sill and low rail at every window. */
function dress(t: BuildingTools, F: FR, list: V2[], o: {mid?: boolean; gap?: V2; over?: [number, number]} = {}) {
  const runs: V2[] = o.gap ? [[0, o.gap[0]], [o.gap[1], F.len]] : [[0, F.len]], [l, r] = o.over ?? [0, 0];
  for (const [a, z] of runs) {
    longBand(t, F, a, z, 0, 0.45, 0.07, C.stone); for (const y of [1.25, 2.15]) longBand(t, F, a, z, y, y + 0.2, 0.05, C.stone); longBand(t, F, a, z, 4.95, 5.12, 0.05, C.stone); longBand(t, F, a, z, 5.42, 5.6, 0.14, C.stone);
    const inside = list.filter(v => v[0] > a && v[0] < z), edge = [a, ...inside.flatMap(([s, w]) => [s - w / 2 - 0.02, s + w / 2 + 0.02]), z]; for (let k = 0; k < edge.length; k += 2) if (edge[k + 1] - edge[k] > 0.12) for (const y of [3.05, 3.95]) longBand(t, F, edge[k], edge[k + 1], y, y + 0.2, 0.05, C.stone);
  }
  longBand(t, F, 0, F.len, 8.85, 9.03, 0.12, C.white); if (o.mid) longBand(t, F, 0, F.len, 12.05, 12.22, 0.12, C.white); longBand(t, F, 0, F.len, 15.05, 15.22, 0.1, C.stone);
  for (const [y0, y1, p] of [[15.7, 15.95, 0.18], [15.95, 16.2, 0.32], [16.2, 16.45, 0.46], [16.45, 16.7, 0.62]]) longBand(t, F, -p * l, F.len + p * r, y0, y1, p, C.stone);
  for (const [s, w] of list) ROWS.forEach((y, k) => { if (o.gap && k < 2 && s > o.gap[0] && s < o.gap[1]) return; slab(t, F.f, s, y[0] - 0.13, w + 0.16, 0.13, 0.13, C.stone, 0); if (k === 1) { slab(t, F.f, s, y[0], w - 0.1, 0.5, 0.05, C.white, -0.1); for (const h of [0.42, 0.72]) slab(t, F.f, s, y[0] + h, w - 0.02, 0.05, 0.05, C.iron, 0.03); } });
}
const N = 0.86, W = 1.55, WING: V2[] = [[1.45, N], [3.4, W], [5.35, N]], SIDE: V2[] = [[1.7, N], [3.45, W], [5.2, N], [7.25, W], [9.25, W], [11.3, N], [13.05, W], [14.8, N]];

export function buildHonthorststraat19(b: BuildingTools) {
  const raw = source as unknown as RowSource & {corners: Record<'a' | 'c', P2>}, {P} = quayRow({...raw, nativeRings: []}, raw.corners.a, raw.corners.c), L = 25.5, D = -16.5, a = 6.4, z = L - a;
  const body = ([[0, -STEP], [a, -STEP], [a, 0], [z, 0], [z, -STEP], [L, -STEP], [L, D], [0, D]] as V2[]).map(p => P(p[0], p[1]));
  const attic: HipBox = {s: [IN, L - IN], d: [-STEP - IN, D + IN], levels: [{y: 18.55, in: [0, 0, 0, 0]}, {y: 18.6, in: [-1.25, -1.25, -1.25, -1.25]}, {y: 18.8, in: [-1.25, -1.25, -1.25, -1.25]}, {y: 19.8, in: [6.4, 6.4, 6.4, 6.4]}]};
  const wins = cols(WING), M = z - a, c = M / 2, midList: V2[] = [[1.6, W], [3.95, W], [c, W], [M - 3.95, W], [M - 1.6, W]];
  const porch = at(c, 2.5, [2.9, 7.75], {depth: 1.1, back: C.dark, frame: C.frame, cols: 3, rows: 1, bars: [2.3], edge: 0.1, bar: 0.1, sill: false});
  raiseBoxes(b, raw, joinShells(prisms([{ring: body, y: WALL}]), hipBoxes(P, [attic])), [
    front('hom', line(P(a, 0), P(z, 0)), [[99, C.brick]], [...cols(midList).filter(w => w.s !== c || w.y[0] > 9), porch], (t, F) => {
      dress(t, F, midList, {mid: true, gap: [c - 1.52, c + 1.52], over: [1, 1]});
      // the columned entrance: stone frame, two columns, balcony ledge and a flight of steps between brick walls
      slab(t, F.f, c, 7.75, 3.2, 0.45, 0.42, C.stone, 0); for (const g of [-1, 1]) { slab(t, F.f, c + g * 1.39, 2.9, 0.24, 4.85, 0.1, C.stone, 0); slab(t, F.f, c + g * 0.72, 2.9, 0.26, 4.6, 0.26, C.white, -0.35); slab(t, F.f, c + g * 0.72, 7.4, 0.42, 0.35, 0.42, C.white, -0.43); }
      slab(t, F.f, c, 5.55, 2.5, 0.3, 0.2, C.stone, -0.6); slab(t, F.f, c, 0, 2.6, 2.88, 1.0, C.stone, 0); const n = 10; for (let k = 0; k < n; k++) slab(t, F.f, c, 0, 2.3, 2.88 - (k + 1) * 0.26, 0.3, C.stone, 1.0 + k * 0.3);
      for (const g of [-1, 1]) { slab(t, F.f, c + g * 1.32, 0, 0.32, 3.7, 1.0, C.brick, 0); slab(t, F.f, c + g * 1.32, 3.7, 0.42, 0.14, 1.05, C.stone, 0); for (let k = 0; k < 5; k++) { slab(t, F.f, c + g * 1.32, 0, 0.32, 3.3 - k * 0.52, 0.6, C.brick, 1.0 + k * 0.6); slab(t, F.f, c + g * 1.32, 3.3 - k * 0.52, 0.42, 0.12, 0.62, C.stone, 1.0 + k * 0.6); } }
    }),
    front('hol', line(P(0, -STEP), P(a, -STEP)), [[99, C.brick]], wins, (t, F) => dress(t, F, WING, {over: [1, 0]})),
    front('hor', line(P(z, -STEP), P(L, -STEP)), [[99, C.brick]], cols(WING.map(([s, w]): V2 => [a - s, w])), (t, F) => dress(t, F, WING.map(([s, w]): V2 => [a - s, w]), {over: [0, 1]})),
    ...([[P(L, -STEP), P(L, D)], [P(0, D), P(0, -STEP)]] as [P2, P2][]).map((v, k) => front(`hos${k}`, line(...v), [[99, C.brick]], cols(SIDE), (t, F) => dress(t, F, SIDE, {over: [1, 1]}))),
    front('hob', line(P(L, D), P(0, D)), [[99, C.brick]], cols([...SIDE, ...SIDE.map(([s, w]): V2 => [L - s, w]).filter(v => v[0] > 15.7)]), (t, F) => dress(t, F, [...SIDE, ...SIDE.map(([s, w]): V2 => [L - s, w]).filter(v => v[0] > 15.7)], {over: [1, 1]})),
    ...sides(P, attic).map((G, k) => { const n = Math.round(G.L / 1.9), p = G.L / n; return front(`hoa${k}`, G, [[99, C.attic]], Array.from({length: n}, (_, i) => at((i + 0.5) * p, p - 0.34, [16.95, 18.3], {...SASH(2, 1), sill: false})), (t, F) => {
      for (let i = 0; i <= n; i++) slab(t, F.f, Math.min(F.len - 0.1, Math.max(0.1, i * p)), WALL, 0.2, 2.06, 0.2, C.white, 0.5);
    }); }),
  ], {wall: C.brick, roof: C.roof, ledge: C.stone, frame: C.frame, walls: [C.brick, C.white]}, w => w.len < 1);
}
