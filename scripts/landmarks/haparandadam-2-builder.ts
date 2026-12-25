/**
 * Haparandadam 2 (BAG pand 0363100012248827, 2018-2020): a grid of dark glazed tiles, a tower of eleven storeys whose top steps back at
 * all four corners, and a low wing of four with deep balconies on the Houthavenkade. Some windows stand out as glass boxes. Read off
 * straightened Gemeente Amsterdam panoramas (2021-2025, CC BY 4.0); heights 3DBAG. Replaces a single extruded block (2026-12-13).
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './modern-front-kit';
import {beginParts, buildMass, endParts, frontOf, placer, plot, rail, slab, type Design, type Item} from './newbuild-kit';
import source from './haparandadam-2-footprints.json';

/** Storey sills; the last row belongs to the crown and is taller. */
export const SILL = [6.6, 10, 13.4, 16.8, 20.2, 23.6, 27, 30.4, 33.8], PITCH = 4.03;
/** One wall of the tile grid: bays by their middles, rows by number, `out` the windows that stand out as boxes, `deep` balconies. */
export const tiles = (mids: number[], rows: number[], o: {ground?: boolean; out?: [number, number][]; deep?: boolean; crown?: number[]} = {}): Design => ({wall: 'bronze', floors: [0], cols: [], frame: 'frame', depth: 0.42, rail: 'glass', railC: 'frame', items: [
  ...(o.ground ? mids.map((t): Item => ({t, w: 3.05, y: [0.12, 5.3], cols: 1, bars: [0.44]})) : []),
  ...mids.flatMap((t, i) => rows.map((k): Item => o.out?.some(([a, b]) => a === i && b === k) ? {t, w: 3.3, y: [SILL[k] - 0.1, SILL[k] + 2.75], kind: 'bay', deep: 0.75, c: 'frame', cols: 1, bars: [0.42]}
    : o.deep ? {t, w: 3.05, y: [SILL[k], SILL[k] + 2.6], kind: 'loggia', deep: 1.8, c: 'stone', cols: 3} : {t, w: 3.05, y: [SILL[k], SILL[k] + 2.55], cols: 1, bars: [0.4]})),
  ...(o.crown ?? []).map((t): Item => ({t, w: 3.05, y: [39, 41.7], cols: 1, bars: [0.3]}))],
  // the pale stone feet of the ground-floor piers
  boxes: o.ground ? [...mids.map(t => t - PITCH / 2), mids[mids.length - 1] + PITCH / 2].map((t): [number, number, number, number, number, 'stone'] => [t - 0.47, t + 0.47, 0, 1.3, 0.06, 'stone']) : []});
const mid = (n: number, at = 1.95) => Array.from({length: n}, (_, k) => at + PITCH * k);

export function buildHaparandadam2(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), p = plot([-322.9, 208.2], [-348.9, 238.9]), S = 16.15, L = 40.2, D = 16.4, V = -0.3;
  const all = [0, 1, 2, 3, 4, 5, 6, 7, 8], from = (k: number) => all.slice(k), up = 37.8;
  beginParts();
  // the low wing: windows on the water side, balconies on the quay
  const low = [0, 1, 2];
  buildMass(b, at, {ring: slab(p, -0.4, S, V, D), top: 17.1, c: 'bronze', walls: [tiles(mid(4, 2.3), low, {ground: true}), 'none', {d: tiles(mid(4, S + 0.4 - 2.3 - 3 * PITCH), low), from: 0}, {d: tiles(mid(4, 2.3), low, {ground: true, deep: true}), from: 0}]});
  // the tower
  const T = L - S;
  buildMass(b, at, {ring: slab(p, S, L, V, D), top: up, c: 'bronze', walls: [tiles(mid(6), all, {ground: true, out: [[2, 0], [1, 1], [2, 2], [1, 3]]}), tiles(mid(4, 2.25), all, {ground: true, out: [[3, 0], [2, 1], [3, 2], [2, 3], [3, 4]]}),
    // over the neighbours' wing the grid starts higher at the north-west end
    {d: {...tiles(mid(6, T - 1.95 - 5 * PITCH), from(0)), items: tiles(mid(6, T - 1.95 - 5 * PITCH), from(0)).items!.filter(i => i.t > 12 || i.y[0] > 23.9)}, from: 0},
    {d: {...tiles(mid(4, 2.3), from(3)), items: tiles(mid(4, 2.3), from(3)).items!.map(i => ({...i, y: [Math.max(17.45, i.y[0]), i.y[1]] as [number, number]}))}, from: 17.09}]});
  // the crown: a cross in plan, so that each corner is a terrace
  const c = 4.05, X = L - S, q = (t: number, v: number): P2 => p(S + t, V + v), H = D - V;
  const wide = mid(4, 1.95), side = mid(2, 2.2), blank: Design = {...tiles([2], [], {crown: [2]})};
  buildMass(b, at, {ring: [q(c, 0), q(X - c, 0), q(X - c, c), q(X, c), q(X, H - c), q(X - c, H - c), q(X - c, H), q(c, H), q(c, H - c), q(0, H - c), q(0, c), q(c, c)], y0: up - 0.01, top: 42.7, c: 'bronze',
    walls: [tiles([], [], {crown: wide}), blank, blank, tiles([], [], {crown: side}), blank, blank, tiles([], [], {crown: wide}), blank, blank, tiles([], [], {crown: side}), blank, blank]});
  for (const [A, B] of [[q(0, 0), q(c, 0)], [q(X - c, 0), q(X, 0)], [q(X, 0), q(X, c)], [q(X, H - c), q(X, H)], [q(X, H), q(X - c, H)], [q(c, H), q(0, H)], [q(0, H), q(0, H - c)], [q(0, c), q(0, 0)]] as [P2, P2][]) { const F = frontOf(at, A, B); rail(b, F, 0.1, F.len - 0.1, up, -0.12, 'glass', 'frame', false); }
  buildMass(b, at, {ring: slab(p, S + 7, S + 14, 5.5, 10.5), y0: 42.69, top: 44, c: 'slate', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}
