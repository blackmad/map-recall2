/**
 * Five offices and a car park of 2001-2019 on the Danzigerkade and Koivistokade, between the warehouses of the Minervahaven. Read from straightened
 * Gemeente Amsterdam panoramas of 2024-2025 (CC BY 4.0) with 3DBAG heights and BAG outlines. Tenants' names are left out.
 */
import type {BuildingTools} from './cultural-builders';
import {beginParts, box, buildMass, deck, endParts, front, offset, placer, plot, slab, spacedLetters, type Item} from './newbuild-kit';
import {panel, posts, sheet, spread, strip} from './glass-office-parts';
import {bay, door, flare, windows} from './shed-parts';
import type {P2} from './modern-front-kit';
import koivistokade3 from './koivistokade-3-footprints.json';
import danzigerkade11 from './danzigerkade-11-footprints.json';
import danzigerkade17 from './danzigerkade-17-footprints.json';
import danzigerkade3 from './danzigerkade-3-footprints.json';
import koivistokade36 from './koivistokade-36-footprints.json';

/** KOIVISTOKADE 3 (pand 0363100012135579, 2006): a slab of pale concrete, 54 metres of glass bands with an open gallery on the third floor, and a low wing behind. */
export function buildKoivistokade3(_w: number, _d: number, b: BuildingTools) {
  const at = placer(koivistokade3.anchor), Q = plot([-615.1, 506.8], [-600, 454.6]), T = 54.34, V = 18.1; beginParts();
  const WEST = sheet('concrete', [
    bay(3.4, 6, 0.05, 3.9, 2.5), ...strip(7.6, 42.4, 0.5, 4.7, 1.2, {gaps: [[8, 13]]}), bay(45, 4.4, 0.05, 4.9, 1.6),
    ...strip(0.4, 48, 7.1, 11.9, 1.2, {bars: [0.36], max: 28}), ...strip(0.4, 48, 12.7, 15.4, 1.3, {max: 18}).map((i): Item => ({...i, kind: 'loggia', deep: 2.2})), ...strip(0.4, 48, 16.7, 19.7, 1.2),
    ...[[0.4, 4.7], [5, 8.4], [8.7, 12], [12.3, 15.6], [15.9, 19.7]].flatMap(([a, z]) => strip(48.4, 54, a, z, 1.2))], {railC: 'dark', copingBack: true, coping: [0.4, 0.06, 'stone'], boxes: [[7.7, 13, 0.3, 7, 0.25, 'stone'], [0.3, 7.2, 4, 4.25, 1.2, 'stone']]});
  const SOUTH = sheet('concrete', [bay(2.75, 4.7, 0.05, 4.9, 1.6), ...strip(8, 17.9, 9.2, 12.3, 1.2), ...strip(8, 17.9, 12.7, 15.9, 1.2), ...windows([8.7, 10.1, 11.5, 12.9, 14.3, 15.7, 17.1], 0.6, 1.6, 7.2, 1)], {copingBack: true, coping: [0.4, 0.06, 'stone'], boxes: [[7.7, 18.05, 16, 16.35, 0.3, 'dark']]});
  const EAST = {d: sheet('concrete', [...strip(0.3, 9.5, 9.5, 12.3, 1.2), ...strip(0.3, 9.5, 12.7, 15.9, 1.2), ...strip(12, 53, 10, 12.2, 1.6), ...strip(12, 53, 13.2, 15.6, 1.6), ...strip(12, 53, 16.8, 19.4, 1.6)], {copingBack: true, coping: [0.4, 0.06, 'stone']}), from: 0};
  buildMass(b, at, {ring: slab(Q, 0, T, 0, V), top: 20.9, c: 'concrete', sink: 1.2, walls: [WEST, SOUTH, EAST, 'plain']});
  const low: P2[] = [Q(T - 0.02, V - 0.06), [-576.6, 461.4], [-578.5, 467.9], [-572.4, 469.6], [-585.7, 515.4], Q(0.02, V - 0.06)];
  buildMass(b, at, {ring: low, top: 9.15, c: 'concrete', sink: 1.2, walls: [sheet('concrete', windows([0.9, 2.3, 3.7, 5.1], 0.6, 1.6, 7.2, 1)), 'plain', sheet('concrete', [{t: 3, w: 5, y: [0.05, 2.6], kind: 'gate'}], {gate: 'bronze'}), 'plain', 'plain', 'plain']});
  // joints between the concrete panels of the south wall
  const S = front(at, Q(T, 0), Q(T, V)); for (const y of [7.6, 10.4, 13.1, 15.8, 18.4]) box(b, S, 0.1, 7.6, y, y + 0.05, 0, 0.045, 'dark');
  buildMass(b, at, {ring: slab(Q, 24, 31, 6, 12), y0: 20.85, top: 23, c: 'stone', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}

/** DANZIGERKADE 11 (pand 0363100012075463, 2006), the KADE 11 building: a concrete body with timber windows, an open floor of steel trusses, a flaring roof, and a tower wing behind orange timber fins. */
export function buildDanzigerkade11(_w: number, _d: number, b: BuildingTools) {
  const at = placer(danzigerkade11.anchor), Q = plot([-569.4, 463.5], [-519, 478.1]), T = 52.47, V = 34; beginParts();
  const wood = {frame: 'brick' as const, edge: 0.18, depth: 0.3};
  const SOUTH = sheet('concrete', [...strip(0.2, 3, 0.2, 4.4, 1.4), {t: 4.3, w: 2.2, y: [0.1, 4.4], kind: 'door', c: 'brick'}, ...strip(0.2, 5.4, 4.7, 8.6, 1.7), ...strip(10.8, 41.4, 6, 8, 4.4, wood), ...strip(41.6, 52, 6, 8, 1.7), ...strip(10.8, 31.4, 1.4, 4, 4.4, wood), {t: 34.4, w: 5, y: [0.5, 3.7], kind: 'door', c: 'brick'}, ...strip(37.4, 47, 1, 3.8, 4.4, wood)], {boxes: [[31.8, 37, 0.02, 0.4, 1.2, 'concrete']]});
  const EAST = sheet('concrete', [...strip(0.2, 33.8, 6, 8, 1.8), {t: 8.4, w: 5, y: [1.1, 3.8], ...wood, cols: 1}, {t: 16.9, w: 3.8, y: [0.3, 4.1], kind: 'door', c: 'brick'}, {t: 25.2, w: 3.8, y: [0.06, 3.8], kind: 'gate'}, {t: 31.2, w: 4.4, y: [0.06, 3.8], kind: 'gate'}], {gate: 'brick', boxes: [[15, 18.8, 0.02, 0.28, 0.9, 'concrete']]});
  const NORTH = sheet('concrete', [...[4.6, 13, 21.4, 29.8, 38.2, 46.6].map((t): Item => ({t, w: 8, y: [0.4, 4.7], kind: 'void', deep: 3.4, c: 'dark'})), ...strip(0.4, 52.1, 5.4, 9.4, 2)]);
  buildMass(b, at, {ring: slab(Q, 0, T, 0, V), top: 10, c: 'concrete', sink: 1.4, walls: [SOUTH, EAST, NORTH, 'plain']});
  // the wing behind the fins, over the whole depth at the west end
  const W = 22.9, wing = slab(Q, 0, W, 0, V), glass = (len: number) => sheet('stone', [...strip(0.2, len - 0.2, 10.2, 13.2, 1.5), ...strip(0.2, len - 0.2, 13.9, 17.2, 1.5), ...strip(0.2, len - 0.2, 17.6, 21.2, 1.5)], {boxes: [[0, len, 13.3, 13.8, 0.35, 'brick'], [0, len, 17.25, 17.55, 0.2, 'brick']]});
  buildMass(b, at, {ring: wing, y0: 10, top: 21.6, c: 'stone', walls: [glass(W), sheet('stone', strip(0.2, V - 0.2, 17.9, 21.2, 1.5)), glass(W), glass(V)]});
  deck(b, at, offset(wing, 1.1), 21.6, 22.6, 'concrete', {roof: 'slate', soffit: 'brick'});
  for (const [A, B, len, y] of [[Q(0, 0), Q(W, 0), W, 10.4], [Q(W, 0), Q(W, V), V, 17.8], [Q(W, V), Q(0, V), W, 10.4], [Q(0, V), Q(0, 0), V, 10.4]] as [P2, P2, number, number][]) { const F = front(at, A, B); for (const t of spread(0.6, len - 0.6, Math.round(len / 1.5))) box(b, F, t - 0.05, t + 0.05, y, 21.5, 0.3, 0.62, 'brick'); }
  // the open floor of trusses: a set-back core, posts and diagonals along the edge, and the terrace over it
  buildMass(b, at, {ring: slab(Q, W, T - 3.5, 3.5, V - 3.5), y0: 10, top: 13, c: 'dark', walls: ['plain', 'plain', 'plain', 'none']});
  deck(b, at, slab(Q, W + 0.02, T + 0.3, -0.3, V + 0.3), 13, 13.6, 'stone', {roof: 'slate', soffit: 'dark'});
  for (const [A, B, len] of [[Q(W, 0), Q(T, 0), T - W], [Q(T, 0), Q(T, V), V], [Q(T, V), Q(W, V), T - W]] as [P2, P2, number][]) {
    const F = front(at, A, B), n = Math.round(len / 5.7), s = (len - 0.6) / n; posts(b, F, spread(0.3, len - 0.3, n + 1), -0.25, 0.28, 10, 13, 'concrete');
    for (let k = 0; k < n; k++) for (const up of [true, false]) { // a pair of diagonals a bay, meeting under the terrace
      const a = 0.45 + s * k + (up ? 0 : s / 2), z = a + s / 2 - 0.45, [p, q] = up ? [10.02, 12.95] : [12.95, 10.02];
      panel(b, F, up ? [[a, p], [a + 0.3, p], [z + 0.3, q], [z, q]] : [[z, q], [z + 0.3, q], [a + 0.3, p], [a, p]], -0.14, 0.24, 'concrete');
    }
  }
  const top = slab(Q, W + 0.4, T - 2.6, 2.4, V - 2.4), wide = slab(Q, W + 0.4, T - 0.1, 0.1, V - 0.1);
  buildMass(b, at, {ring: top, y0: 13.6, top: 15.4, c: 'dark', walls: [sheet('dark', strip(0.2, T - W - 3.2, 13.8, 15.2, 1.6)), sheet('dark', strip(0.2, V - 5, 13.8, 15.2, 1.6)), sheet('dark', strip(0.2, T - W - 3.2, 13.8, 15.2, 1.6)), 'none']});
  flare(b, at, top, 15.4, wide, 17.3, 'concrete'); deck(b, at, wide, 17.3, 17.6, 'bronze', {roof: 'slate'});
  spacedLetters(b, front(at, Q(T, 0), Q(T, V)), 'KADE 11', 2.2, 8.4, 1.15, 1.15, 1.1, 'dark', 0);
  endParts(b);
}

/** DANZIGERKADE 17 (pand 0363100012114685, 2001): a front of white steel, glass bays two storeys high that take turns with open terraces under timber ceilings. */
export function buildDanzigerkade17(_w: number, _d: number, b: BuildingTools) {
  const at = placer(danzigerkade17.anchor), Q = plot([-564.6, 626.8], [-569.7, 645.1]), T = 19, V = 47.2, D = 42.1, w = 5.9; beginParts();
  const glass = (t: number, y0: number, y1: number): Item => ({t, w, y: [y0, y1], cols: 3, bars: [0.5]}), open = (t: number, y0: number, y1: number): Item => ({t, w, y: [y0, y1], kind: 'loggia', deep: 3, cols: 3});
  const [a, m, z] = [3.2, 9.5, 15.8];
  const FRONT = sheet('stone', [glass(a, 5.5, 9.7), open(a, 10, 11.9), glass(a, 12.2, 17.6), glass(a, 18, 23.7), glass(m, 5.5, 9.8), glass(m, 11.4, 16.5), open(m, 17, 21.9), {t: m, w, y: [22.2, 23.7], cols: 3}, glass(z, 5.5, 10.7), open(z, 11.1, 16.6), glass(z, 17, 22.8)], {rail: 'glass', soffit: 'brick', coping: [0.35, 0.1, 'stone']});
  const REAR = {d: sheet('concrete', [...strip(0.4, 18.6, 5.3, 8.1, 1.2), ...strip(0.4, 18.6, 8.4, 11.6, 1.2), ...strip(0.4, 18.6, 11.9, 14.9, 1.2), ...strip(0.4, 18.6, 15.2, 18.6, 1.2), ...strip(0.4, 18.6, 19, 23.6, 1.2)], {coping: [0.35, 0.1, 'stone']}), from: 5};
  buildMass(b, at, {ring: slab(Q, 0, T, 0, D), y0: 5, top: 24.4, c: 'concrete', soffit: 'brick', walls: [FRONT, 'plain', REAR, 'plain']});
  buildMass(b, at, {ring: slab(Q, 0, T, 2.6, V), top: 5, c: 'concrete', walls: [sheet('stone', [...strip(0.3, 9.6, 0.1, 4.6, 1.5), {t: 11.2, w: 2.4, y: [0.06, 2.7], kind: 'door', c: 'glass'}, bay(15.8, 5.4, 0.05, 3.9, 3)]), 'plain', 'plain', 'plain']});
  const F = front(at, Q(0, 0), Q(T, 0)); posts(b, F, [0.2, 6.35, 12.65, 18.8], -0.2, 0.3, 0, 5, 'stone');
  // the escape stair at the back: a pole with treads that wind round it
  const R = front(at, Q(T, D), Q(0, D)); posts(b, R, [15.2], 0.95, 0.14, 4.95, 17.3, 'dark');
  for (let k = 0; k < 56; k++) { const u = k * Math.PI / 7, x = 15.2 + 0.55 * Math.cos(u), o = 0.95 + 0.55 * Math.sin(u); box(b, R, x - 0.3, x + 0.3, 5.15 + k * 0.215, 5.2 + k * 0.215, o - 0.3, o + 0.3, 'dark'); }
  for (const [t, v, l, h] of [[8, 14, 6, 1], [2.4, 30, 7, 2.9], [9.5, 27, 5, 1.2]]) buildMass(b, at, {ring: slab(Q, t, t + 3.4, v, v + l), y0: 24.35, top: 24.4 + h, c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}

/** DANZIGERKADE 3 (pand 0363100012129144, 2004): ten metres of glass between two bigger offices, a concrete balcony on every storey, front and rear alike. */
export function buildDanzigerkade3(_w: number, _d: number, b: BuildingTools) {
  const at = placer(danzigerkade3.anchor), Q = plot([-454.45, 277.75], [-457.1, 286.95]), T = 9.57, V = 19.15, fl = [4, 7.1, 10.2, 13.3]; beginParts();
  const wall = (entry: Item[]) => sheet('greyBrick', [...entry, ...fl.flatMap((y, k) => strip(0.25, T - 0.85, y + 0.3, (fl[k + 1] ?? 16.3) - 0.45, 1.05, {max: 8, joint: 0.22}))]);
  buildMass(b, at, {ring: slab(Q, 0.3, T - 0.3, 1.3, V - 1.3), top: 16.3, c: 'greyBrick', walls: [wall([...strip(0.1, 5.4, 0.1, 3.6, 1.2), {t: 6.5, w: 1.8, y: [0.06, 2.6], kind: 'door', c: 'dark'}, ...strip(7.6, 8.9, 0.1, 3.6, 1.2)]), 'none', wall(strip(0.1, T - 0.7, 0.1, 3.6, 1.2)), 'none']});
  for (const t of [0, T - 0.3]) buildMass(b, at, {ring: slab(Q, t, t + 0.3, 0, V), top: 16.5, c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  for (const [A, B] of [[Q(0, 0), Q(T, 0)], [Q(T, V), Q(0, V)]] as [P2, P2][]) {
    const F = front(at, A, B); for (const y of [...fl, 16.2]) box(b, F, 0.31, T - 0.31, y - 0.3, y, -1.62, 0.1, 'concrete');
    for (const y of fl) { box(b, F, 0.35, T - 0.35, y + 0.98, y + 1.04, -0.02, 0.04, 'bronze'); for (const h of [0.35, 0.67]) box(b, F, 0.35, T - 0.35, y + h, y + h + 0.03, 0, 0.03, 'bronze'); for (const t of spread(0.5, T - 0.5, 6)) box(b, F, t - 0.02, t + 0.02, y - 0.01, y + 1, -0.02, 0.02, 'bronze'); }
  }
  buildMass(b, at, {ring: slab(Q, 0.3, T - 0.3, 0.2, V - 0.2), y0: 16.25, top: 16.5, c: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}

/** KOIVISTOKADE 36 (pand 0363100012250252, 2019): a car park of 108 metres; open decks behind upright concrete fins at the street end, panels with small slits along the side. */
export function buildKoivistokade36(_w: number, _d: number, b: BuildingTools) {
  const at = placer(koivistokade36.anchor), Q = plot([-622.8, 403.1], [-592.9, 299.2]), T = 108.12, M = 14.7; beginParts();
  const deckRows = (t0: number, t1: number, ys: [number, number][]): Item[] => ys.flatMap(([y0, y1], r) => Array.from({length: Math.round((t1 - t0) / 5)}, (_, k, n = Math.round((t1 - t0) / 5)): Item => ({t: t0 + (t1 - t0) * (k + 0.5) / n, w: (t1 - t0) / n - 0.2, y: [y0, y1], kind: 'hollow', deep: y0 < 1 ? 2.4 : 3 + 0.8 * ((k + 2 * r) % 5), c: 'dark'})));
  const levels: [number, number][] = [[4.9, 7], [7.9, 10], [10.9, 13], [13.9, 16]];
  const slits = [5.6, 16.4, 27.2, 38].flatMap(t => windows([t], 0.22, 5.4, 6.5, 1).concat(windows([t], 0.22, 8.1, 9.2, 1), windows([t], 0.22, 11, 12.1, 1)));
  const cop = {copingBack: true, coping: [0.15, 0.06, 'stone'] as [number, number, 'stone']};
  buildMass(b, at, {ring: slab(Q, 0, T, 0, M), top: 20.1, c: 'concrete', roof: 'concrete', walls: [sheet('concrete', slits, cop), sheet('concrete', deckRows(0.6, M - 0.4, levels), cop), {d: sheet('concrete', [], cop), from: 18.6}, sheet('dark', [bay(5.8, 5, 0.05, 4, 2.4), bay(11.5, 5, 0.05, 4, 2.4), ...deckRows(3.2, 14.3, levels)], cop)]});
  const east: P2[] = [Q(T, M), [-566.9, 306.9], [-583.9, 365.7], [-579.2, 367.2], [-592.2, 412], Q(0, M)];
  buildMass(b, at, {ring: east, top: 18.7, c: 'concrete', roof: 'concrete', walls: [sheet('concrete', deckRows(0.4, 11.6, levels).map((i): Item => ({...i, kind: 'gate'})), {...cop, gate: 'bronze'}), sheet('concrete', deckRows(6.5, 60, levels), cop), 'plain', sheet('concrete', deckRows(1, 40, levels), cop), sheet('dark', deckRows(0.4, 12.2, levels.concat([[0.3, 4]])), cop), 'none']});
  // the street end: fins from the ground to a beam over the roof, and the lift tower
  const N = front(at, [-592.2, 412], Q(0, 0)), L = N.len;
  for (const t of spread(0.2, L - 0.2, 19)) if (t < 12.4 || t > 20.2) box(b, N, t - 0.09, t + 0.09, t < 20 ? 0.02 : 4.6, 21, 0.25, 0.6, 'stone'); else box(b, N, t - 0.09, t + 0.09, 0.02, 21, 0.56, 0.7, 'stone');
  box(b, N, 0, L, 21, 21.35, 0.2, 0.65, 'stone'); box(b, N, 20.3, L, 4.25, 4.6, 0.02, 0.65, 'stone');
  for (const y of [7.2, 10.2, 13.2, 16.2]) { box(b, N, 0.1, 12.3, y + 0.6, y + 0.66, 0.02, 0.1, 'bronze'); box(b, N, 20.3, L - 0.1, y + 0.6, y + 0.66, 0.02, 0.1, 'bronze'); }
  const tower = plot([-592.2, 412], Q(0, 0)); buildMass(b, at, {ring: slab(tower, 12.4, 20.2, -0.55, 7), top: 23.5, c: 'greyBrick', walls: [sheet('greyBrick', [door(18.2 - 12.4 - 0.4, 'dark', 1.2, 2.4)], {coping: [0.3, 0.06, 'stone']}), 'plain', 'plain', 'plain']});
  const W = front(at, Q(0, 0), Q(T, 0)); for (const t of spread(0.2, T - 0.2, 61)) box(b, W, t - 0.08, t + 0.08, 13.2, 20.4, 0, 0.32, 'stone');
  for (const t of spread(3.8, 105, 28)) if (![5.6, 16.4, 27.2, 38].some(s => Math.abs(s - t) < 0.3)) box(b, W, t, t + 0.05, 0.1, 13, 0, 0.045, 'stone');
  const S = front(at, Q(T, 0), Q(T, M)); for (const t of spread(0.2, M - 0.2, 9)) box(b, S, t - 0.08, t + 0.08, 13.2, 20, 0, 0.24, 'stone');
  // the side towards the Koivistokade has the same fins over its whole height
  const E = front(at, [-579.2, 367.2], [-592.2, 412]); for (const t of spread(0.3, E.len - 0.3, 27)) box(b, E, t - 0.09, t + 0.09, 3.6, 19.3, 0.02, 0.24, 'stone'); box(b, E, 0, E.len, 19.3, 19.6, 0.02, 0.28, 'stone');
  const lift = slab(Q, 97, 105, 17.5, 26); buildMass(b, at, {ring: lift, y0: 18.65, top: 23.5, c: 'greyBrick', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}
