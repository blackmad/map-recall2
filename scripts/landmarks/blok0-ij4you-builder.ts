/**
 * IJ4You, Haparandaweg 650-706 (BAG pand 0363100012242823, 2015): a grey stone house with deep floor ledges and a red-brown one in a
 * brick grid on the street, full-width balconies to a raised garden, a brick wing along the square and two quay houses with a wide
 * stair between them. Read off straightened Gemeente Amsterdam panoramas (2021-2025, CC BY 4.0); heights 3DBAG.
 */
import type {BuildingTools} from './cultural-builders';
import type {Col, P2} from './modern-front-kit';
import {put} from './nearbar-kit';
import {beginParts, box, buildMass, endParts, frontOf, grid, placer, plot, rail, slab, storeys, type Design, type Item} from './newbuild-kit';
import {raisedLettering} from './ornament-kit';
import source from './blok0-ij4you-footprints.json';

type Boxes = NonNullable<Design['boxes']>;
const W = (t0: number, t1: number, y0: number, y1: number, cols: number, more: Partial<Item> = {}): Item => ({t: (t0 + t1) / 2, w: t1 - t0, y: [y0, y1], cols, ...more});
const M = 15.6, L = 30.77, TOP = 28.8, DECK = 4.3, ROWS: [number, number][] = [[4.1, 6.35], [7.2, 9.35], [10.2, 12.2]];
/** Grey stone: five windows a floor between ledges, the top floor set back behind the parapet. */
const GREY: Design = {wall: 'stone', floors: [0], cols: [], frame: 'white', depth: 0.3, items: [...grid([[2, 1.85], [4.7, 1.85], [7.75, 1.85], [10.7, 1.85], [13.6, 1.85]], storeys(4.55, 6.75, 3, 7), {cols: 2}),
  W(1.1, 6, 0.1, 3.4, 4, {bars: [0.72]}), W(6.9, 8.6, 0.9, 3.4, 1, {kind: 'panel', c: 'ochre'}), W(9.7, 11.4, 0.05, 3.4, 2, {bars: [0.74]}), W(11.7, 14.7, 0.05, 3.2, 1, {kind: 'gate'})],
  boxes: Array.from({length: 7}, (_, k): Boxes[number] => [0, M, 3.62 + 3 * k + (k ? 0.12 : 0), 4 + 3 * k + (k ? 0.12 : 0), 0.4, 'stone'])};
const ATTIC: Design = {wall: 'stone', floors: [0], cols: [], frame: 'white', items: grid([[2.6, 3.4], [7.8, 3.4], [13, 3.4]], [[26.75, 28.3]], {cols: 3})};
/** Brick: a grid of piers and floor edges 0.4 m before the windows. */
const BW = L - M, B5 = Array.from({length: 5}, (_, k) => BW * (k + 0.5) / 5);
const BRICK: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', items: [...B5.flatMap((t): Item[] => [...storeys(4.5, 6.7, 3, 6).map(([a, z]) => W(t - 0.85, t + 0.95, a, z, 2)), W(t - 0.85, t + 0.95, 22.4, 23.5, 2), W(t - 0.85, t + 0.95, 23.7, 26.1, 2)]),
  W(0.5, 3.4, 0.05, 3.2, 1, {kind: 'gate'}), W(3.7, 5.7, 0.05, 3.3, 2, {bars: [0.74]}), W(6, 9, 0.9, 3.3, 1, {kind: 'panel', c: 'ochre'}), W(9.9, 14.7, 0.1, 3.4, 5, {bars: [0.72]})],
  boxes: [...Array.from({length: 6}, (_, k): Boxes[number] => { const t = BW * k / 5; return [Math.max(0, t - 0.32), Math.min(BW, t + 0.32), 3.4, TOP, 0.4, 'brick']; }),
    ...Array.from({length: 7}, (_, k) => k).flatMap(k => B5.map((t): Boxes[number] => [t - BW / 10 + (k >= 0 ? 0.32 : 0), t + BW / 10 - 0.32, 3.55 + 3 * k, 4.15 + 3 * k, 0.37, 'brick'])), ...B5.map((t): Boxes[number] => [t - BW / 10 + 0.32, t + BW / 10 - 0.32, 27.1, TOP, 0.37, 'brick'])]};
/** Garden side: glass from fin to fin on every floor. */
const FL = storeys(4.45, 6.95, 3, 8), BAYB: [number, number][] = [[4.1, 6.9], [12.2, 7]], BAYG: [number, number][] = [[4.1, 6.9], [11.8, 6.6]];
const RB: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', items: grid(BAYB, FL, {cols: 5})}, RG: Design = {wall: 'stone', floors: [0], cols: [], frame: 'white', items: grid(BAYG, FL, {cols: 5})};
/** The wall on the square, from the notch to the quay. */
const TALL: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', items: [...storeys(4.4, 6.5, 3, 7).map(([a, z]) => W(1.15, 2.85, a, z, 2)), W(1.65, 2.8, 0.05, 3.2, 1, {kind: 'door', c: 'iron'})]};
const LOW: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', items: [...grid([[1.75, 1.7], [4.9, 1.7], [8.25, 1.7], [11.4, 1.7]], ROWS.slice(0, 2), {cols: 2}), ...([[1.4, 'iron'], [3.95, 'iron'], [6.6, 'glass'], [9.15, 'glass'], [11.6, 'iron']] as [number, Col][]).map(([t, c]) => W(t - 0.55, t + 0.55, 0.05, 3, 1, {kind: 'door', c}))]};
const CORNER: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', items: [...grid([[2.05, 1.8]], ROWS, {cols: 2}), W(1.3, 2.4, 0.05, 3, 1, {kind: 'door', c: 'iron'}), W(6.2, 8.4, 1.4, 2.05, 2)]};
const UNDER: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', items: [W(0.7, 1.8, 0.05, 2.9, 1, {kind: 'door', c: 'iron'}), W(2.5, 5, 2.1, 2.9, 2)]};
const NOTCH: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', items: [W(0.7, 1.8, 0.05, 2.9, 1, {kind: 'door', c: 'iron'}), W(3, 4.6, 0.4, 2.9, 2)]};
/** The quay houses. */
const QB: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', depth: 0.28, items: [...grid([[1.85, 1.8], [4.7, 1.8], [7.6, 1.8], [10.4, 1.8]], ROWS, {cols: 2}),
  W(1.1, 3.6, 0.15, 3, 3, {bars: [0.68]}), W(3.68, 4.6, 0.04, 3, 1, {kind: 'door', c: 'ochre'}), W(4.68, 5.4, 0.04, 3, 1, {kind: 'panel', c: 'ochre'}), W(6.6, 7.3, 0.04, 3, 1, {kind: 'panel', c: 'ochre'}), W(7.38, 8.3, 0.04, 3, 1, {kind: 'door', c: 'glass'}), W(8.38, 10.9, 0.15, 3, 3, {bars: [0.68]})]};
const QS: Design = {wall: 'stone', floors: [0], cols: [], frame: 'white', depth: 0.28, items: [...grid([[1.85, 1.8], [4.6, 1.8], [7.35, 1.8], [10.1, 1.8]], ROWS, {cols: 2}),
  W(1, 3.7, 0.1, 2.95, 4, {bars: [0.68]}), W(3.78, 4.7, 0.04, 2.95, 1, {kind: 'door', c: 'glass'}), W(4.78, 5.4, 0.04, 2.95, 1, {kind: 'panel', c: 'ochre'}), W(6.4, 7, 0.04, 2.95, 1, {kind: 'panel', c: 'ochre'}), W(7.08, 8, 0.04, 2.95, 1, {kind: 'door', c: 'glass'}), W(8.08, 10.9, 0.1, 2.95, 4, {bars: [0.68]})]};
const cheek = (c: Col, t: number, more: Item[] = []): Design => ({wall: c, floors: [0], cols: [], frame: 'white', depth: 0.28, items: [...grid([[t, 1.5]], ROWS, {cols: 2}), ...more]});
const back = (c: Col, w: number): Design => ({wall: c, floors: [0], cols: [], frame: 'white', items: grid([[w * 0.17, 1.8], [w * 0.5, 1.8], [w * 0.83, 1.8]], [[4.45, 6.6], ...ROWS.slice(1)], {cols: 2})});
const yard: Design = {wall: 'brick', floors: [0], cols: [], frame: 'white', items: grid([[2, 1.7], [5, 1.7], [8, 1.7], [11, 1.7]], [[4.45, 6.6], ROWS[1]], {cols: 2})};
const PENT = (c: Col, w: number): Design => ({wall: c, floors: [0], cols: [], frame: 'white', items: [W(0.5, w - 0.5, 13.85, 16.1, 4)]});

export function buildBlok0Ij4you(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), s = plot([-537.51, 79.4], [-560.69, 59.16]), q = plot([-534.98, 27.3], [-512.72, 46.22]), D = 15.6, D2 = 17.8, H = 29.2;
  const P1: P2 = [-557.25, 53.75], P2: P2 = [-554.85, 55.5], P3: P2 = [-551.05, 51.1], P4: P2 = [-553.35, 49], E: P2 = [-534.98, 27.3], el = Math.hypot(E[0] - P4[0], E[1] - P4[1]);
  const x = (d: number): P2 => [P4[0] + (E[0] - P4[0]) * d / el, P4[1] + (E[1] - P4[1]) * d / el], c = x(3.1);
  beginParts();
  // the street houses
  buildMass(b, at, {ring: slab(s, 0, M, 0, 1.5), top: 26.4, c: 'stone', walls: [GREY, 'none', 'none', 'plain']});
  buildMass(b, at, {ring: slab(s, 0, M, 1.5, D), top: TOP, c: 'stone', walls: [{d: ATTIC, from: 26.4}, 'none', RG, 'plain']});
  buildMass(b, at, {ring: [s(M, 0), s(L, 0), P1, P2, P3, P4, c, s(M, D)], top: TOP, c: 'brick', walls: [BRICK, UNDER, 'plain', NOTCH, 'plain', TALL, RB, {d: 'plain', from: 26.4}]});
  const F = frontOf(at, s(0, 0), s(L, 0));
  for (const [text, t] of [['680-706', 7.75], ['650-678', M + 7.5]] as [string, number][]) put(b, F.f, raisedLettering({text, heightM: 0.36, maxWidthM: 1.5, depthM: 0.04}).geometry, t, 2.5, -0.06, 'white');
  // balconies from fin to fin, a brick frame over the left two bays
  const R = frontOf(at, c, s(0, D)), Z = R.len, X = Z - M, out = 2.2;
  const fins: [number, number, Col, number][] = [[0, 0.4, 'brick', 25.7], [7.75, 8.15, 'brick', 25.3], [X - 0.45, X - 0.02, 'brick', 26.3], [X + 0.02, X + 0.4, 'stone', 25.3], [X + 7.8, X + 8.2, 'stone', 25.3], [Z - 0.4, Z, 'stone', 25.3]];
  for (const [a, z, col, y] of fins) box(b, R, a, z, a ? DECK : 0, y, 0, a ? out : 2.28, col);
  box(b, R, 0.4, X - 0.45, 25.3, 26.3, out - 0.35, out - 0.02, 'brick');
  for (const [a, z] of [[0.4, 7.75], [8.15, X - 0.45], [X + 0.4, X + 7.8], [X + 8.2, Z - 0.4]]) for (let k = 1; k <= 7; k++) {
    const y = DECK + 3 * k; box(b, R, a, z, y - 0.3, y, 0, k === 7 ? out - 0.4 : out - 0.1, 'concrete');
    if (k < 7 || a > X) rail(b, R, a + 0.02, z - 0.02, y, (k === 7 ? out - 0.4 : out - 0.1) - 0.08, 'glass', 'white', false);
  }
  // the wing along the square, and the brick quay house at its end
  const lo = x(5.4), hi = x(18.4), inn = (p: P2, d: number): P2 => { const u = q(1, 0), o = q(0, 0); return [p[0] + (u[0] - o[0]) * d, p[1] + (u[1] - o[1]) * d]; };
  const deep = el - 18.4;
  buildMass(b, at, {ring: [lo, hi, inn(hi, 5), inn(lo, 5)], top: 10.8, c: 'brick', walls: [LOW, 'none', yard, 'plain']});
  buildMass(b, at, {ring: [q(0, 0), q(12, 0), q(12, deep), hi], top: 13.7, c: 'brick', walls: [QB, cheek('brick', 1.9), back('brick', 12), CORNER]});
  buildMass(b, at, {ring: slab(q, 2.5, 9.5, 3.5, 8.5), y0: 13.69, top: 16.7, c: 'brick', walls: [PENT('brick', 7), 'plain', 'plain', 'plain']});
  // the stone quay house
  const g = 17.3, gd = 11;
  buildMass(b, at, {ring: slab(q, g, H, 0, gd), top: 13.6, c: 'stone', walls: [QS, cheek('stone', 1.9, [W(1, 3.2, 1.3, 2.3, 2)]), back('stone', H - g), cheek('stone', gd - 1.9)]});
  buildMass(b, at, {ring: slab(q, g + 2.5, H - 2.5, 3.5, 8.5), y0: 13.59, top: 16.7, c: 'stone', walls: [PENT('stone', 6.9), 'plain', 'plain', 'plain']});
  const Q = frontOf(at, q(0, 0), q(H, 0));
  box(b, Q, g, H, 3.15, 3.95, 0, 1.25, 'stone'); rail(b, Q, g + 0.05, H - 0.05, 3.95, 1.2, 'glass', 'white');
  for (const [a, z] of [[0.45, 5.75], [6.25, 11.55]]) { box(b, Q, a, z, 3.6, 3.95, 0, 1.25, 'concrete'); rail(b, Q, a + 0.05, z - 0.05, 3.95, 1.2, 'glass', 'white'); }
  // the raised garden and the wide stair up to it
  const back0 = 41 - D, v0 = 1.5, N = 16, top = 9.5, dv = (top - v0) / N;
  buildMass(b, at, {ring: slab(q, 5, H, deep, back0), top: DECK, c: 'stone', roof: 'green', walls: ['plain', 'plain', 'plain', 'plain']});
  buildMass(b, at, {ring: slab(q, 0.6, 5, back0 - D2 + D, back0), top: DECK, c: 'stone', roof: 'green', walls: ['plain', 'none', 'plain', 'plain']});
  buildMass(b, at, {ring: slab(q, 12, g, top, deep), top: DECK + 0.01, c: 'concrete', roof: 'concrete', walls: ['none', 'none', 'none', 'none']});
  for (let i = 0; i < N; i++) buildMass(b, at, {ring: slab(q, 12, g, v0 + i * dv, v0 + (i + 1) * dv), top: DECK * (i + 1) / N, c: 'concrete', roof: 'concrete', walls: [{d: 'plain', from: DECK * i / N}, 'none', 'none', 'none']});
  endParts(b);
}
