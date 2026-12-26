/**
 * The older warehouses and workshops round the Minervahaven (1958-2009): flat halls in ribbed metal sheet, a few with pitched roofs, on the
 * Danzigerkade, Danzigerbocht, Minervahavenweg and Rigakade. Read from straightened Gemeente Amsterdam panoramas of 2021-2025 (CC BY 4.0) with 3DBAG
 * heights, BAG outlines and the PDOK aerial photo for the rooflights. Tenants' names and signs are left out, but for the deli's round one.
 */
import type {BuildingTools} from './cultural-builders';
import {beginParts, box, buildMass, endParts, front, offset, placer, plot, ribs, slab, type Item} from './newbuild-kit';
import {wallLetters} from './houthavens-shell';
import {disc} from './nearbar-kit';
import {panel, sheet, spread, strip} from './glass-office-parts';
import {along, bay, door, flare, gables, roller, rooflight, shed, windows} from './shed-parts';
import type {P2} from './modern-front-kit';
import danzigerkade8 from './danzigerkade-8-footprints.json';
import danzigerkade25 from './danzigerkade-25-footprints.json';
import danzigerkade1 from './danzigerkade-1-footprints.json';
import danzigerbocht35 from './danzigerbocht-35-footprints.json';
import minervahavenweg17 from './minervahavenweg-17-19-footprints.json';
import danzigerbocht21 from './danzigerbocht-21-27-footprints.json';
import danzigerbocht15 from './danzigerbocht-15-17-footprints.json';
import danzigerbocht53 from './danzigerbocht-53-59-footprints.json';
import rigakade12 from './rigakade-12-footprints.json';
import rigakade29 from './rigakade-29-37-footprints.json';
import rigakade39 from './rigakade-39-41-footprints.json';

/** DANZIGERKADE 8 (panden 0363100012145238, 1958, and 0363100012110170): a dark two-storey office with rows of white-framed windows and a turquoise porch, and the small white house before it. */
export function buildDanzigerkade8(_w: number, _d: number, b: BuildingTools) {
  const at = placer(danzigerkade8.anchor), Q = plot([-494.1, 381.6], [-502.7, 413.1]), T = 32.65, V = 11; beginParts();
  const ts = spread(1.1, 31.6, 16), white = {frame: 'stone' as const, edge: 0.13};
  const FRONT = sheet('greyBrick', [...windows(ts, 1.5, 4.7, 6.4, 1), ...windows(ts.filter(t => t > 12.5), 1.62, 1, 3.05, 1), {t: 7.2, w: 1.5, y: [0.1, 2.9], kind: 'door', c: 'dark'}], {...white, copingBack: true, coping: [0.25, 0.25, 'slate'], boxes: [[5.6, 6.35, 0.02, 4.5, 0.5, 'gold'], [8.05, 8.8, 0.02, 4.5, 0.5, 'gold'], [6.35, 8.05, 3.1, 4.5, 0.5, 'gold'], ...[1.1, 3.13, 11.3].map((t): [number, number, number, number, number, 'slate'] => [t - 0.8, t + 0.8, 1, 3.05, 0.06, 'slate']), ...ts.slice(1).filter((_, k) => k % 2).map((t): [number, number, number, number, number, 'dark'] => [t - 1.09, t - 0.95, 0.1, 7.2, 0.08, 'dark'])]});
  const REAR = sheet('greyBrick', windows(ts.map(t => T - t).reverse(), 1.5, 4.7, 6.4, 1), {...white, copingBack: true, coping: [0.25, 0.25, 'slate']});
  buildMass(b, at, {ring: slab(Q, 0, T, 0, V), top: 7.65, c: 'greyBrick', roof: 'concrete', walls: [FRONT, sheet('greyBrick', windows([3.5, 7.5], 1.5, 4.7, 6.4, 1), {...white, copingBack: true, coping: [0.25, 0.25, 'slate']}), REAR, sheet('greyBrick', [], {copingBack: true, coping: [0.25, 0.25, 'slate']})]});
  buildMass(b, at, {ring: slab(Q, 11.5, 29, V, V + 7.6), top: 3.4, c: 'greyBrick', walls: ['none', 'plain', 'plain', 'plain']});
  // the house: two storeys, white render
  const H = plot([-490.8, 375.9], [-492.4, 381.95]), h = 6.26;
  buildMass(b, at, {ring: slab(H, 0, h, 0.2, 11.2), top: 6.25, c: 'gold', roof: 'concrete', walls: [sheet('gold', [...windows([1.5, 3, 4.5], 1, 4, 5.4, 1), {t: 2.6, w: 3, y: [0.2, 2.5], cols: 4}], {frame: 'stone', copingBack: true, coping: [0.2, 0.2, 'concrete']}), 'plain', 'plain', sheet('gold', [...windows([2.5, 5.5, 8.5], 1.1, 4, 5.4, 1), ...windows([3, 7.5], 1.6, 1, 2.5, 2)], {frame: 'stone', copingBack: true, coping: [0.2, 0.2, 'concrete']})]});
  rooflight(b, at, slab(Q, 9.5, 12.2, 5, 7), 7.65, 1, 'stone');
  endParts(b);
}

/** DANZIGERKADE 25-27 (pand 0363100012132481, 2007): a plain grey hall with a glass front two storeys high under a deep fascia in green, white and red. */
export function buildDanzigerkade25(_w: number, _d: number, b: BuildingTools) {
  const at = placer(danzigerkade25.anchor), A: P2 = [-587.7, 689.6], B: P2 = [-594.7, 711.3], C: P2 = [-598.8, 716.9]; beginParts();
  const glass = (t0: number, t1: number) => [...strip(t0, t1, 0.3, 2.9, 1.3, {gaps: [[t0 + 1, t0 + 2.6]]}), door(t0 + 1.8, 'glass', 1.4, 2.6), ...strip(t0, t1, 3.1, 6.4, 1.5)];
  shed(b, at, {ring: [[-611.8, 682.6], A, B, C, [-620.1, 711.6]], top: 7.9, c: 'greyBrick', rib: 1.1, ribC: 'concrete', all: {base: [0.3, 'dark'], copingBack: true, coping: [0.25, 0.06, 'concrete']}, walls: {
    1: {items: [...glass(4.2, 11.4), ...glass(11.8, 17.3), ...glass(17.6, 22.6)], rib: 0}, 2: {items: glass(0.3, 6.7), rib: 0}, 3: {items: [...strip(0.4, 3.8, 1.4, 4, 0.9), ...strip(0.4, 3.8, 4.1, 6.9, 0.9), door(7, 'concrete', 0.9, 2.2)]}, 4: {items: [roller(16, 3.6, 4.2, 'concrete')]}}});
  const F = front(at, A, B), G = front(at, B, C); for (const [t0, t1, c] of [[0, 10, 'green'], [10, 18, 'stone'], [18, F.len, 'red']] as [number, number, 'green' | 'stone' | 'red'][]) box(b, F, t0, t1, 6.6, 8.6, 0, 1.3, c);
  // the deli's round sign with its name band, on the plain sheet beside the glass (panorama of 2025)
  disc(b, F.f, 2.1, 3.6, 0.95, 0.05, 'green'); disc(b, F.f, 2.1, 3.6, 0.82, 0.07, 'stone'); box(b, F, 0.9, 3.3, 3.3, 3.9, 0, 0.09, 'stone'); wallLetters(b, F.f, 'BUON GUSTO DELI', 2.1, 3.48, 0.24, 2.2, 'green', 0.09, 0.02);
  box(b, G, 0.02, G.len, 6.6, 8.6, 0, 1.3, 'red'); for (const t of [11.6, 17.45, 22.7]) box(b, F, t - 0.09, t + 0.09, 0.02, 6.6, 0.95, 1.15, 'concrete');
  endParts(b);
}

/** DANZIGERKADE 1 (pand 0363100012140253, 1981): a hall in beige ribbed panels between dark posts, dark strips of windows, and one corner in green sheet. */
export function buildDanzigerkade1(_w: number, _d: number, b: BuildingTools) {
  const at = placer(danzigerkade1.anchor), S: P2 = [-462.2, 202.1], E: P2 = [-435.3, 209.9], N: P2 = [-446, 246.7], W: P2 = [-472.9, 238.9]; beginParts();
  const post = (ts: number[]): [number, number, number, number, number, 'slate'][] => ts.map(t => [t - 0.3, t + 0.3, 0.05, 6.1, 0.1, 'slate']);
  shed(b, at, {ring: [S, E, along(E, N, 32.8), N, W, along(W, S, 7.5), along(W, S, 17.2)], top: 6.45, c: 'ochre', rib: 0.75, ribC: 'stone', all: {base: [0.9, 'brick'], copingBack: true, coping: [0.3, 0.12, 'slate']}, walls: {
    0: {items: [...strip(5.5, 20.4, 1, 2.6, 1.2), ...strip(5.6, 10.2, 4.4, 5.8, 1.2), ...strip(21.2, 27.2, 1, 2.6, 1.2), ...strip(21.2, 27.2, 4.4, 5.8, 1.2)], boxes: post([5.1, 10.6, 15.6, 20.8, 27.6])},
    1: {items: [...strip(0.8, 6.5, 1, 2.6, 1.2), ...strip(0.8, 6.5, 4.2, 5.7, 1.2), ...strip(7.2, 12.6, 1, 2.6, 1.2), ...strip(7.2, 12.6, 4.2, 5.7, 1.2), door(14.6, 'dark', 1.2, 2.4), ...strip(26.6, 32.3, 4.2, 5.7, 1.2), ...strip(19.8, 25.6, 1, 2.6, 1.2)], boxes: post([0.35, 6.85, 13, 19.4, 26.1])},
    2: {wall: 'green', ribC: 'slate', items: strip(0.6, 4.8, 4.2, 5.7, 1.2)}, 3: 'plain', 4: {items: [], boxes: post([0.35, 5])},
    5: {wall: 'green', ribC: 'slate', items: [bay(6.4, 4.6, 0.05, 3.8, 3), door(2, 'stone', 1.6, 3.4)]}, 6: {items: [door(3.6, 'blue'), roller(8.6, 3.2, 4.3, 'stone'), ...strip(14.6, 20.6, 1, 2.6, 1.2)], boxes: post([6.3, 10.6, 14.1])}}});
  for (const [t, v] of [[9, 9], [19, 9], [9, 24], [19, 24]]) rooflight(b, at, slab(plot(S, E), t, t + 2, v, v + 4), 6.45, 0.5);
  endParts(b);
}

/** DANZIGERBOCHT 35 (pand 0363100012077261, 1992): a hall of 60 by 36 metres in grey sheet laid level, with blue gates and three rooflights. */
export function buildDanzigerbocht35(_w: number, _d: number, b: BuildingTools) {
  const at = placer(danzigerbocht35.anchor), Q = plot([-683.8, 344.4], [-625.8, 360.7]), T = 60.2, V = 36.4; beginParts();
  shed(b, at, {ring: slab(Q, 0, T, 0, V), top: 6.9, c: 'greyBrick', level: 0.55, ribC: 'concrete', all: {base: [0.9, 'concrete'], copingBack: true, coping: [0.25, 0.08, 'blue'], gate: 'blue'}, walls: {
    0: {items: [bay(33, 6, 0.05, 4.2, 3), bay(51, 4, 0.05, 4.2, 3), ...strip(6, 22, 1.1, 2.4, 1.5)]}, 1: 'plain', 2: {items: [bay(37.6, 4.6, 0.05, 4.2, 3), ...windows([44], 2.2, 3.9, 5.2, 2), ...strip(14, 18, 1.1, 2.4, 1.4), door(27, 'blue')]},
    3: {items: [roller(9.3, 5, 4.1, 'blue'), ...strip(12.6, 17.6, 1.1, 2.4, 1.3), ...strip(24.5, 36, 1.1, 2.4, 1.3), ...windows([27.2], 0.9, 4.4, 5.4, 1)]}}});
  for (const t of [11.6, 23.4, 35.4]) box(b, front(at, Q(T, V), Q(0, V)), t, t + 0.3, 0.05, 6.6, 0.055, 0.14, 'blue');
  for (const [t, v, l, w] of [[2, 6, 24, 6.5], [27, 25, 6.5, 3.4], [36, 26, 6, 3.4], [44, 26, 6, 3.4]]) rooflight(b, at, slab(Q, t, t + w, v, v + l), 6.9, 1);
  endParts(b);
}

/** MINERVAHAVENWEG 17 and 19 (panden 0363100012085106 and 0363100012109655, 1991): a low blue-grey shed with a white porch, and a taller one that is yellow at the back, dark on a yellow foot at the side and pale grey with red stripes in front. */
export function buildMinervahavenweg17(_w: number, _d: number, b: BuildingTools) {
  const at = placer(minervahavenweg17.anchor); beginParts();
  const w: P2 = [-649.4, 705.8], s: P2 = [-641.1, 676.9], e: P2 = [-623.9, 681.9], n: P2 = [-632.1, 710.7];
  shed(b, at, {ring: [s, e, n, along(n, w, 12), w], top: 6.7, c: 'concrete', rib: 0.8, ribC: 'stone', all: {copingBack: true, coping: [0.25, 0.08, 'slate']}, walls: {0: 'plain',
    1: {wall: 'gold', ribC: 'ochre', base: [1.4, 'concrete'], items: [bay(20.2, 4, 0.05, 4.7, 4), door(23.7, 'stone', 1, 2.4), ...windows([27.2], 1.8, 4.4, 5.7, 2), ...windows([27.2], 1.8, 1.7, 2.8, 2)]},
    2: {wall: 'greyBrick', ribC: 'slate', base: [1.3, 'gold'], items: [...windows([2.8, 5.4], 1, 4.3, 5.2, 1), ...windows([2.2], 2.2, 1.6, 2.6, 2)]}, 3: {wall: 'blue', ribC: 'greyBrick', base: [0.9, 'gold'], items: windows([1.4, 3.6], 1, 3.8, 4.8, 1)},
    4: {boxes: [6.8, 8.8, 22, 24].map((t): [number, number, number, number, number, 'red'] => [t, t + 1.1, 1.5, 6.3, 0.08, 'red']), base: [1.3, 'greyBrick']}}});
  const W: P2 = [-670.5, 685.8], S: P2 = [-661.3, 654.3];
  shed(b, at, {ring: [S, [-646.7, 658.6], [-655.9, 690.1], W, along(W, S, 6)], top: 4.65, c: 'blue', rib: 0.6, ribC: 'greyBrick', all: {base: [1.1, 'concrete'], copingBack: true, coping: [0.2, 0.1, 'stone']}, walls: {
    0: {items: [], boxes: [[1, 4.2, 0.02, 3, 1.5, 'stone']]}, 2: {items: [...strip(9.8, 14.2, 1.2, 2.7, 1.3), ...strip(1.5, 7.5, 1.3, 2.5, 1.5)]}, 3: {items: strip(1.1, 5.2, 1.3, 2.6, 1.3)},
    4: {items: [door(3, 'glass', 1.8, 2.6), ...strip(5.2, 8.4, 1.2, 2.6, 1)], boxes: [[1.3, 8, 2.95, 3.9, 0.7, 'stone']]}}});
  box(b, front(at, S, [-646.7, 658.6]), 1.8, 2.9, 0.05, 2.2, 1.5, 1.55, 'dark');
  endParts(b);
}

/** DANZIGERBOCHT 21, 23 and 27 (panden 0363100012093255, 0363100012117369 and 0363100012187100, 1991-1994): three workshops that touch, one dark over a white foot, one white with a red stripe and a little pavilion under a hipped roof, one with long low roofs. */
export function buildDanzigerbocht21(_w: number, _d: number, b: BuildingTools) {
  const at = placer(danzigerbocht21.anchor); beginParts();
  // number 21: dark sheet from four metres up, white below
  const foot: Partial<Parameters<typeof shed>[2]['all'] & object> = {base: [4, 'stone'], copingBack: true, coping: [0.25, 0.08, 'slate']};
  shed(b, at, {ring: [[-577.5, 244.6], [-563.1, 240.3], [-558.1, 257.4], [-547.5, 254.2], [-548.8, 278.3], [-566, 283.4]], top: 7, c: 'greyBrick', rib: 0.6, ribC: 'slate', all: foot, walls: {
    0: {items: [roller(2.9, 4, 3.8, 'greyBrick'), door(6.7, 'dark', 1.1, 2.4), ...windows([8.8, 11.2, 12.9, 14.2], 1.05, 4.5, 5.7, 1), ...windows([9.3, 12.6], 1.9, 1, 2.6, 2)]}, 1: {items: [roller(10, 6, 3.3, 'green'), ...windows([3], 1.6, 4.6, 5.7, 2)]},
    2: {items: [bay(6.6, 5.6, 0.05, 3.7, 3), ...windows([7.8], 1.7, 4.7, 5.8, 2)]}, 5: 'plain'}});
  // number 23
  const red = (A: P2, B: P2, t0: number, t1: number) => panel(b, front(at, A, B), [[t0, 0.3], [t0 + 1.3, 0.3], [t1, 6.6], [t1 - 1.3, 6.6]], 0.05, 0.05, 'red');
  const a: P2 = [-601.8, 255.7], c: P2 = [-579.3, 248.9], d: P2 = [-568.6, 284.8], w: P2 = [-598.8, 265.8];
  shed(b, at, {ring: [a, c, d, [-572.6, 298.6], [-590.5, 293.4], w], top: 6.95, c: 'stone', all: {copingBack: true, coping: [0.25, 0.06, 'concrete']}, walls: {
    0: {items: [...strip(4.8, 16.2, 4, 6.2, 1.2), ...strip(5.4, 15.8, 0.8, 2.7, 1.2), ...windows([18.1], 1.6, 0.9, 2.6, 2), ...windows([18.1], 1.6, 3.4, 5.6, 2)], boxes: [[16.95, 17.25, 0.05, 6.7, 0.06, 'blue'], [18.95, 19.25, 0.05, 6.7, 0.06, 'blue'], [17.25, 18.95, 2.7, 3.3, 0.06, 'blue'], [17.25, 18.95, 5.7, 6.7, 0.06, 'blue']]},
    1: {items: windows([4, 8, 12, 16, 20, 24, 28, 32], 2.4, 4.2, 5.8, 2).concat(windows([12, 20, 28], 2.4, 1, 2.5, 2)), edge: 0.12}, 2: {items: windows([4, 10], 2.4, 4.2, 5.8, 2)}, 3: {items: windows([4, 9, 14], 2.4, 4.2, 5.8, 2)}, 5: {items: [...windows([3.3], 2.4, 4.3, 6, 2), ...windows([2.6], 2.4, 1, 2.6, 2)]}}});
  red(w, a, 5.6, 10); red(a, c, 22.9, 21.4);
  const pav: P2[] = [[-595.4, 277.1], [-611.7, 281.8], [-619.2, 275.1], [-615.9, 271.4], [-598.9, 266]], L = (i: number) => Math.hypot(pav[(i + 1) % 5][0] - pav[i][0], pav[(i + 1) % 5][1] - pav[i][1]);
  buildMass(b, at, {ring: pav, top: 2.8, c: 'ochre', walls: pav.map((_, i) => i === 4 ? 'plain' as const : sheet('ochre', strip(0.5, L(i) - 0.5, 0.5, 2.5, 1.4)))});
  const eaves = offset(pav, 0.35), top = offset(pav, -3.6); flare(b, at, eaves, 2.75, top, 4.55, 'slate'); buildMass(b, at, {ring: top, y0: 4.45, top: 4.55, c: 'slate', walls: pav.map(() => 'none' as const)}); buildMass(b, at, {ring: eaves, y0: 2.6, top: 2.75, c: 'stone', soffit: 'stone', walls: pav.map(() => 'plain' as const)});
  // number 27: a low pitched hall between a taller street side and a brown south end
  const H = plot([-612.8, 303.2], [-597.6, 307.6]), T = 15.8, V = 39.8;
  buildMass(b, at, {ring: slab(H, 0, T, 0, V), top: 5.6, c: 'concrete', walls: ['plain', sheet('concrete', [roller(12, 4, 4, 'greyBrick'), roller(26, 4, 4, 'greyBrick')]), 'plain', 'plain']}); gables(b, at, H, 0, T, 0, V, 5.6, 6.7, 'concrete', 'slate', 'slate');
  const p: P2 = [-639.9, 336.7], q: P2 = [-619.6, 304.6]; shed(b, at, {ring: [q, H(-0.03, 0.02), H(-0.03, V - 0.02), p], top: 6.3, c: 'gold', all: {copingBack: true, coping: [0.25, 0.08, 'slate']}, walls: {0: 'plain', 1: 'plain', 2: {items: windows([4, 8, 12], 1.8, 3.9, 5.3, 2)}, 3: {items: [...windows([2, 4.6], 1.7, 1, 2.5, 2), ...windows([2, 4.6], 1.7, 4, 5.4, 2), roller(13, 5, 5, 'stone'), ...windows([23, 26, 30, 33], 1.7, 4, 5.4, 2), ...strip(24, 29.4, 0.3, 2.8, 1.3), ...windows([20], 1.7, 1, 2.5, 2)]}}});
  buildMass(b, at, {ring: [[-615, 293.5], [-595, 299.6], H(T, -0.05), H(-1.3, -0.05)], top: 4.2, c: 'ochre', walls: [sheet('ochre', [...strip(0.4, 3, 0.8, 3, 1.3), door(8, 'dark', 1.6, 2.7), ...strip(14.2, 18.2, 0.9, 3.4, 1.3)], {base: [0.6, 'concrete'], copingBack: true, coping: [0.25, 0.3, 'slate']}), sheet('ochre', windows([4], 2, 1, 2.6, 2), {copingBack: true, coping: [0.25, 0.1, 'slate']}), 'plain', sheet('ochre', windows([5], 2, 1, 2.6, 2), {copingBack: true, coping: [0.25, 0.1, 'slate']})]});
  rooflight(b, at, slab(H, 7.2, 8.6, 8, 34), 6.55, 0.4);
  for (const [t, v] of [[6, 12], [14, 18]]) rooflight(b, at, slab(plot(a, c), t, t + 3, v, v + 11), 6.95, 1);
  rooflight(b, at, slab(plot([-577.5, 244.6], [-563.1, 240.3]), 5, 7.4, 8, 18), 7, 0.8);
  endParts(b);
}

/** DANZIGERBOCHT 15 and 17 (panden 0363100012116573, 1992, and 0363100012143489, 2007): a pair of joined gabled halls, one dark and one cream, and a pale hall with a single wide gable. */
export function buildDanzigerbocht15(_w: number, _d: number, b: BuildingTools) {
  const at = placer(danzigerbocht15.anchor), Q = plot([-521.2, 233.3], [-492.3, 236.4]), M = 14.53, T = 29.06, V = 43.5; beginParts();
  const none = {coping: undefined};
  shed(b, at, {ring: [Q(0, 0), Q(M, 0), Q(T, 0), Q(T, V), Q(M, V), Q(0, V)], top: 5.65, c: 'concrete', rib: 0.9, ribC: 'stone', all: {...none, base: [0.35, 'greyBrick']}, walls: {
    0: {wall: 'greyBrick', ribC: 'slate', rib: 0, items: [door(3.6, 'dark', 1, 2.3), ...strip(5, 9.4, 0.3, 2.2, 1.1), ...strip(5, 8.6, 2.8, 5, 1.8), ...windows([12.4], 1.8, 4.1, 5.3, 2)]},
    1: {rib: 0, items: [...windows([3.4], 2.2, 4, 5.5, 2), ...strip(6.1, 10, 0.8, 2.6, 1.3), {t: 8.05, w: 3.9, y: [2.8, 5.1], kind: 'panel', c: 'greyBrick'}, door(11.2, 'gold', 1.1, 2.3), ...windows([13], 1.7, 1, 2.5, 2)]},
    2: {items: [...windows([1.5], 1.2, 1.4, 2.4, 1), ...windows([7.4, 20.4], 2, 3.9, 5, 2), ...windows([13], 2.2, 1.4, 2.6, 2), ...windows([25.5], 1.2, 1, 2.1, 1), ...windows([30.4], 1.4, 3.8, 5, 1), roller(38, 4, 4.5, 'gold')]},
    3: {rib: 0, items: strip(4.6, 14, 3.6, 5, 1.2)}, 4: {rib: 0, items: strip(0.5, 11.8, 3.6, 5, 1.2)}, 5: {items: [door(20, 'greyBrick')]}}});
  gables(b, at, Q, 0, M, 0, V, 5.65, 7.65, ['greyBrick', 'concrete'], 'slate', 'slate'); gables(b, at, Q, M, T, 0, V, 5.65, 7.65, ['concrete', 'concrete'], 'slate', 'slate');
  for (const t of [M / 2, M * 1.5]) rooflight(b, at, slab(Q, t - 1, t + 1, 5, 38), 7.4, 0.5);
  const R = plot([-545.2, 230.6], [-525, 232.8]), t = 20.32, v = 17.55;
  shed(b, at, {ring: slab(R, 0, t, 0, v), top: 5.8, c: 'concrete', rib: 0.9, ribC: 'stone', walls: {0: {items: [bay(4.4, 5, 0.05, 4.2, 3), ...windows([10.2], 1.8, 4, 5.3, 2)]}, 3: {items: [], boxes: [[11, 14, 0.02, 4.2, 1.2, 'stone']]}}});
  gables(b, at, R, 0, t, 0, v, 5.8, 9.4, 'concrete', 'greyBrick', 'slate');
  buildMass(b, at, {ring: slab(R, 8.7, 11.6, 1.5, 15.5), y0: 8.8, top: 9.6, c: 'stone', roof: 'stone', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}

/** DANZIGERBOCHT 53 to 59 (panden 0363100012102631, 0363100012154507, 0363100012194187 and 0363100012091590, 1991-2009): a dark hall, a long brick hall under a pitched roof with a dark band of windows, a small shed behind it and a grey hall on the corner. */
export function buildDanzigerbocht53(_w: number, _d: number, b: BuildingTools) {
  const at = placer(danzigerbocht53.anchor); beginParts();
  shed(b, at, {ring: [[-681.2, 225.2], [-647.7, 208.7], [-643.2, 217.7], [-646.9, 219.5], [-645.1, 223.1], [-658.3, 229.5], [-668.9, 235.6], [-671.3, 236], [-676.8, 234.2]], top: 8.9, c: 'greyBrick', rib: 0.75, ribC: 'slate', all: {base: [0.4, 'concrete'], copingBack: true, coping: [0.25, 0.08, 'slate']}, walls: {
    4: {items: [roller(2.6, 3, 3.2, 'concrete'), door(5.4, 'dark'), roller(9.5, 4.2, 4, 'concrete'), ...windows([6], 2, 6.4, 7.6, 2)]}, 5: {items: [...strip(1, 7, 6.2, 7.6, 1.4), ...strip(1, 5, 1, 2.6, 1.3), door(8, 'dark', 1.2, 2.5)]}}});
  const Q = plot([-597.9, 200.5], [-591.8, 212.7]), T = 13.64, V = 48.3;
  const N = sheet('brick', [...[[5.4, 8.1], [10, 14.2], [18, 24], [25, 30], [31.2, 35.2], [36.2, 41.2]].flatMap(([a, z]) => strip(a, z, 4.55, 6.2, 1)), ...windows([3.6], 1.7, 1, 3, 2), ...windows([16.2], 1.6, 1, 2.6, 1), ...windows([33.4], 2.6, 1.2, 2.6, 2), ...windows([44], 1.6, 1, 2.6, 1), door(10.6, 'concrete', 1.1, 2.4)], {zones: [[4.4, 9.1, 'greyBrick']], copingBack: true, coping: [0.2, 0.12, 'slate']});
  const S = sheet('brick', [...[[1, 5], [6, 9.4], [10.4, 14], [15, 22], [23, 30], [31, 38], [39, 47]].flatMap(([a, z]) => strip(a, z, 4.55, 6.2, 1)), ...windows([3.4, 11, 21, 33.6, 44], 1.7, 1, 2.6, 2)], {zones: [[4.4, 9.1, 'greyBrick']], copingBack: true, coping: [0.2, 0.12, 'slate']}), STRIPS: Item[] = [{t: 3.9, w: 0.85, y: [2.15, 3.75], c: 'glass'}, {t: 3.9, w: 0.85, y: [0.08, 2.1], kind: 'door', c: 'gold'}, {t: 9.9, w: 0.85, y: [0.15, 3.75], rows: 3, c: 'glass'}];
  // the ends: upright brown boards, a tall window either side of the drive, the yellow door (panorama of 2019 at the Danzigerbocht end; no photo of the other, built alike)
  const end = sheet('bronze', STRIPS, {zones: [[4.4, 9.1, 'greyBrick']]});
  // OSM maps the drive as a passage right through the hall, end to end (way 848812240)
  buildMass(b, at, {ring: slab(Q, 0, T, 0, V), top: 9.1, c: 'brick', walls: [end, N, end, S], passage: {i: 0, t: [4.7, 9.1], j: 2, s: [T - 9.1, T - 4.7], h: 4, side: 'concrete', ceiling: 'concrete'}});
  for (const [p, q, no] of [[slab(Q, 0, T, 0, V)[0], slab(Q, 0, T, 0, V)[1], true], [slab(Q, 0, T, 0, V)[2], slab(Q, 0, T, 0, V)[3], false]] as [P2, P2, boolean][]) {
    const E = front(at, p, q); ribs(b, E, 0.2, T - 0.2, 0.05, 4.35, 0.3, 0.05, 0.03, 'pink', [[4.65, 9.15, 0, 4.1], [3.4, 4.4, 0, 3.85], [9.4, 10.4, 0, 3.85], ...(no ? [[10.95, 12.45, 2.4, 3.5] as [number, number, number, number]] : [])]);
    box(b, E, 5.6, 8.2, 4.12, 4.36, 0, 0.06, 'stone'); if (no) wallLetters(b, E.f, '55', 11.7, 2.5, 0.9, 1.4, 'gold');
  }
  gables(b, at, Q, 0, T, 0, V, 9.1, 11.35, 'greyBrick', 'slate', 'slate');
  const H = plot([-626.2, 195.6], [-621.3, 205.4]), t = 10.95, v = 20; shed(b, at, {ring: slab(H, 0, t, 0, v), top: 4.2, c: 'concrete', rib: 0.9, ribC: 'stone', walls: {0: {items: [roller(5.5, 4, 3.6, 'greyBrick')]}}}); gables(b, at, H, 0, t, 0, v, 4.2, 5.95, 'concrete', 'stone', 'concrete');
  const A: P2 = [-549.6, 163.9], B: P2 = [-540.3, 182.7], C: P2 = [-561.3, 193.1], D: P2 = [-570.6, 174.3];
  shed(b, at, {ring: [D, A, along(A, B, 18), along(B, C, 3), C], top: 7.1, c: 'blue', rib: 0.7, ribC: 'concrete', all: {base: [0.4, 'greyBrick'], copingBack: true, coping: [0.25, 0.08, 'slate']}, walls: {3: {items: [...[[5.7, 8.3], [9, 11.8], [13, 16.2]].flatMap(([a, z]) => strip(a, z, 4.6, 5.9, 1.2)), ...windows([18.8], 1, 4.6, 5.9, 1), ...windows([2.25, 4.3], 0.7, 1.55, 2.5, 1), ...strip(5.7, 10.9, 1, 2.6, 0.87), door(12.4, 'dark', 1.8, 2.5), ...strip(14, 17, 0.8, 2.6, 1.3)], boxes: [[11, 14, 2.85, 3.15, 1.2, 'dark']]}}});
  rooflight(b, at, slab(plot(D, A), 8, 10.5, 6, 15), 7.1, 0.6);
  endParts(b);
}

/** RIGAKADE 12-16 (pand 0363100012080324, 1991): a five-sided hall, blue-grey ribbed sheet over a brick foot, with square windows upstairs. */
export function buildRigakade12(_w: number, _d: number, b: BuildingTools) {
  const at = placer(rigakade12.anchor); beginParts();
  shed(b, at, {ring: [[-741.8, 172.2], [-725.1, 153.7], [-721.1, 157.4], [-712.9, 173.7], [-727, 189.4]], top: 6.95, c: 'blue', rib: 0.6, ribC: 'concrete', all: {base: [2.6, 'brick'], copingBack: true, coping: [0.25, 0.08, 'slate'], frame: 'stone'}, walls: {
    0: {items: [...windows([2.2, 5, 9.8, 22.4], 2.2, 4.4, 5.8, 2), ...strip(1, 5.4, 1, 2.4, 1.4), roller(19.3, 2.4, 2.8, 'brick'), ...windows([13.5], 2.2, 1, 2.4, 2), door(16.4, 'dark')]}, 3: {items: windows([4, 9, 14, 18], 2.2, 4.4, 5.8, 2)},
    4: {items: [...strip(6, 11.2, 4.4, 5.8, 1.3), ...windows([17.8, 20.8], 1.8, 4.4, 5.8, 2), ...windows([17.8, 20.8], 1.8, 1, 2.4, 2), door(14.4, 'stone', 1.2, 2.4), ...strip(6, 11.2, 1, 2.4, 1.3)]}}});
  rooflight(b, at, [[-733, 172], [-731, 169.8], [-729.8, 170.9], [-731.8, 173.1]], 6.95, 0.6); rooflight(b, at, [[-727, 178], [-725, 175.8], [-723.8, 176.9], [-725.8, 179.1]], 6.95, 0.6);
  endParts(b);
}

/** RIGAKADE 29 to 37 (panden 0363100012108505, 0363100012073016 and 0363100012146169, 1989-1993): three halls in a row; the middle one grey with a lime green porch, the long one a builders' store with open bays under a dark fascia with an orange line. */
export function buildRigakade29(_w: number, _d: number, b: BuildingTools) {
  const at = placer(rigakade29.anchor); beginParts();
  const dark = {copingBack: true, coping: [0.25, 0.08, 'slate'] as [number, number, 'slate']};
  shed(b, at, {ring: [[-749.3, 99.2], [-745.5, 95], [-723.4, 92.7], [-715.2, 100.1], [-730, 116.6]], top: 6.5, c: 'greyBrick', rib: 0.7, ribC: 'concrete', all: {base: [0.4, 'dark'], frame: 'stone', ...dark}, walls: {
    1: {items: windows([4.8, 6.4, 8, 9.6, 14, 16], 1.05, 4.1, 5.2, 1)}, 2: {items: windows([1.6, 3.2, 4.8], 1.05, 4.1, 5.2, 1)}, 3: {items: windows([1.4, 3, 6.4, 8, 11.8, 13.2, 14.8, 18.6, 20.2], 1.05, 4.2, 5.4, 1)},
    4: {items: [roller(2.7, 3.6, 4.7, 'gold'), door(6.2, 'dark'), roller(13.4, 4, 5, 'concrete'), ...windows([7.6, 9.6], 1.2, 4.2, 5.4, 1), ...strip(17, 25, 4.2, 5.4, 1.3), ...strip(17, 21.8, 1, 2.6, 1.3), door(23.4, 'dark', 1.2, 2.4)]}}});
  const w: P2 = [-805.2, 131.9], s: P2 = [-775, 98.1], e: P2 = [-746.4, 123.8], n: P2 = [-776.5, 157.5];
  shed(b, at, {ring: [w, s, e, along(e, n, 21.8), along(e, n, 34), n], top: 6.55, c: 'concrete', rib: 0.8, ribC: 'stone', all: {base: [0.4, 'dark'], ...dark}, walls: {
    0: {items: [...strip(12, 17.4, 2.9, 4.1, 1.3), roller(23.5, 4, 4.2, 'greyBrick'), roller(31, 4, 4.2, 'greyBrick'), door(27.2, 'dark')]}, 1: {items: [...strip(3.6, 6.2, 5, 6, 1.2), ...strip(6.7, 8.2, 0.6, 4.6, 1.5), ...windows([18, 30.2, 35.2], 1.7, 4.9, 6, 2)]},
    2: {wall: 'greyBrick', ribC: 'concrete', frame: 'stone', items: [...windows([1.3, 3, 4.7, 11.9, 13.6, 17.4, 19.1], 1.2, 3.9, 5.2, 1), ...strip(1, 8, 1, 2.6, 1.3), door(9.4, 'dark')]}, 3: {wall: 'blue', ribC: 'greyBrick', items: [door(8.2, 'stone', 1.2, 2.5), ...windows([4], 2.4, 1.1, 2.5, 2), {t: 11.05, w: 1.5, y: [0.1, 4.3], kind: 'door', c: 'dark'}], boxes: [[9.95, 10.25, 0.02, 4.8, 0.3, 'green'], [10.25, 11.9, 4.4, 4.8, 0.3, 'green']]},
    4: {wall: 'greyBrick', items: [bay(3.6, 5.6, 0.05, 3.9, 2.5), ...strip(6.6, 10.8, 4.2, 5.8, 1.3), ...strip(6.8, 10.6, 0.8, 2.8, 1.3)]}, 5: 'plain'}});
  // the builders' store
  const a: P2 = [-835.5, 217.7], c: P2 = [-861.5, 194.3], d: P2 = [-805.3, 131.8], f: P2 = [-779.2, 155.2], open = [[18.2, 24], [24.4, 30.2], [30.6, 36.4], [36.8, 42.2], [42.6, 47.6], [54.2, 59.4], [60, 65.8], [66.2, 71.8]];
  shed(b, at, {ring: [d, f, a, along(a, c, 24.5), c], top: 6.9, c: 'concrete', roof: 'concrete', rib: 0.8, ribC: 'stone', all: {...dark}, walls: {0: 'plain', 4: 'plain',
    1: {wall: 'greyBrick', ribC: 'slate', ribY: [5.6, 6.6], gate: 'copper', items: [...strip(0.6, 6, 0.4, 4.4, 1.4), {t: 11.2, w: 6.2, y: [0.05, 4.4], kind: 'gate'}, ...strip(14.8, 17.8, 0.4, 4.4, 1.4), ...open.map(([p, q]) => bay((p + q) / 2, q - p, 0.05, 4.5, p % 3 > 1.4 ? 3.4 : 4.2)), roller(51, 5.4, 4.3, 'concrete'), ...strip(72.4, 77.4, 0.2, 4.4, 1.3), ...windows([80.6], 3.4, 1, 2.8, 3)], boxes: [[0, 84, 4.75, 5.3, 0.12, 'copper']]},
    2: {items: [door(18, 'blue'), roller(9, 4, 4.4, 'greyBrick')]}, 3: {wall: 'greyBrick', ribC: 'slate', items: strip(5.2, 10, 1, 2.6, 1.3), boxes: [[0, 10.6, 4.75, 5.3, 0.12, 'copper']]}}});
  const S = plot(d, f); for (let k = 0; k < 9; k++) buildMass(b, at, {ring: slab(S, 2, 33, 7 + k * 6.6, 7.35 + k * 6.6), y0: 6.85, top: 7.5, c: 'greyBrick', walls: ['plain', 'plain', 'plain', 'plain']});
  const M = plot(s, e); for (const [t, v] of [[4, 6], [14, 14], [22, 6], [6, 27], [25, 30]]) rooflight(b, at, slab(M, t, t + 2.6, v, v + 8), 6.55, 0.7);
  endParts(b);
}

/** RIGAKADE 39 and 41 (panden 0363100012085691 and 0363100012112830, 1989): two joined halls in pale ribbed sheet, each with a glazed office in blue and white and a roller gate on the street. */
export function buildRigakade39(_w: number, _d: number, b: BuildingTools) {
  const at = placer(rigakade39.anchor); beginParts();
  const m: P2 = [-842.3, 237], z: P2 = [-862.1, 219.2], blue = {frame: 'blue' as const, edge: 0.12, rib: 0};
  shed(b, at, {ring: [[-855.5, 201], [-834.1, 220.4], [-837.9, 224.8], [-834.3, 228.1], m, z, [-862.5, 208.7]], top: 6.75, c: 'concrete', rib: 0.6, ribC: 'stone', all: {base: [0.35, 'greyBrick'], copingBack: true, coping: [0.25, 0.08, 'greyBrick']}, walls: {
    0: {items: []}, 1: {items: [roller(2.9, 4.2, 4.9, 'stone')]}, 2: {items: [door(3.2, 'blue')]}, 3: {...blue, items: [...strip(0.5, 5.6, 0.3, 2.5, 1.3), ...strip(0.5, 5.6, 3, 5, 1.3), ...strip(6.3, 11.6, 0.3, 2.9, 1.3), ...strip(6.3, 11.6, 3.7, 5.7, 1.3)], boxes: [[6.1, 11.8, 3.05, 3.55, 0.1, 'blue']]}, 4: 'plain', 5: {items: [door(8.4, 'blue')]}, 6: {items: windows([5], 1.6, 1, 2.4, 2)}}});
  shed(b, at, {ring: [z, m, [-851.6, 247.5], [-861.4, 236.5]], top: 6.75, c: 'concrete', rib: 0.6, ribC: 'stone', all: {base: [0.35, 'greyBrick'], copingBack: true, coping: [0.25, 0.08, 'greyBrick']}, walls: {0: 'plain',
    1: {...blue, items: [roller(3.5, 4, 4.9, 'stone'), ...strip(7, 13.7, 0.3, 2.3, 1.3), {t: 10.35, w: 6.5, y: [2.5, 3.3], kind: 'panel', c: 'stone'}, ...strip(7, 13.7, 3.5, 5.2, 1.3)]}, 2: {items: [...strip(0.5, 6, 2.9, 5.2, 1.3), ...strip(0.5, 6, 0.5, 2.3, 1.3), door(9, 'blue')]}, 3: {items: []}}});
  rooflight(b, at, [[-855, 215], [-849, 220.4], [-850.4, 222], [-856.4, 216.6]], 6.75, 0.6);
  endParts(b);
}
