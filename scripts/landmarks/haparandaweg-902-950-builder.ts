/**
 * HET PAKHUIS, Haparandaweg 902-950 (BAG pand 0363100012244558, 2015): five brown-brick warehouse gables in a row, cream portals two
 * storeys high, the name across the wall, balconies in the middle bays, and timber-posted galleries with a spiral stair at the
 * garden. Street front read off straightened Gemeente Amsterdam panoramas (2021-2025), the garden side from across the water (2021-2022,
 * CC BY 4.0); heights 3DBAG.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './modern-front-kit';
import {beginParts, box, buildMass, dress, endParts, frontOf, gableWall, grid, placer, plot, rail, saddle, slab, spacedLetters, type Design, type Item} from './newbuild-kit';
import {addPolys} from './modern-front-kit';
import source from './haparandaweg-902-950-footprints.json';

const L = 20.07, M = L / 5, C = [0, 1, 2, 3, 4].map(k => M * (k + 0.5)), W = 2.75, UP = 21.6;
const LEFT: [number, number][] = [[7.4, 8.95], [9.35, 11.7], [12.3, 14.65], [15.1, 17.6], [17.95, 20.6]];
const louvred = (y: [number, number]): Item[] => [{t: C[0], w: W, y, cols: 2, bars: [0.4]}];
const STREET: Design = {wall: 'brick', floors: [0, 6.4], cols: [], frame: 'white', rail: 'bars', railC: 'copper', slab: 'concrete', soffit: 'concrete', items: [
  ...LEFT.flatMap(louvred),
  ...C.slice(1).map((t): Item => ({t, w: W, y: [7.35, 9], kind: 'loggia', deep: 1.5, c: 'concrete', cols: 3})),
  ...C.slice(1, 4).flatMap(t => ([[9.3, 11.75], [12.25, 14.7]] as [number, number][]).flatMap((y): Item[] => [{t, w: W, y, kind: 'loggia', deep: 1.5, c: 'concrete', cols: 3, rail: 'none'}])),
  ...([[9.3, 11.75], [12.25, 14.7]] as [number, number][]).map((y): Item => ({t: C[4], w: W, y, kind: 'loggia', deep: 1.5, c: 'concrete', cols: 3, rail: 'glass', railC: 'white'})),
  ...grid(C.slice(1).map(t => [t, W]), [[15.1, 17.6], [17.95, 20.6]], {cols: 4, bars: [0.33]}),
  // the portals: a tall window over a taupe panel over shop glass with a door
  ...grid(C.map(t => [t, 2.4]), [[4.2, 6]], {cols: 2, bars: [0.4], frame: 'copper'}), ...grid(C.map(t => [t, 2.4]), [[3.2, 4.1]], {kind: 'panel', c: 'copper'}),
  ...C.flatMap((t): Item[] => [{t: t - 0.45, w: 1.5, y: [0.12, 3.1], cols: 1, bars: [0.76], frame: 'copper'}, {t: t + 0.77, w: 0.86, y: [0.05, 3.1], kind: 'door', c: 'copper'}]),
], boxes: [...C.flatMap(t => [[t - 1.6, t - 1.27, 0, 6.35, 0.1, 'white'], [t + 1.27, t + 1.6, 0, 6.35, 0.1, 'white'], [t - 1.27, t + 1.27, 6.05, 6.35, 0.1, 'white']] as NonNullable<Design['boxes']>),
  ...C.slice(1).map(t => [t - W / 2, t + W / 2, 14.72, 14.95, 0.05, 'white'] as [number, number, number, number, number, 'white'])]};

const DECK = [4.5, 7.4, 10.3, 13.2, 16.1, 19, 21.9], R = 16.1;
/** The wall behind the galleries, t from the south-west: cream panels, a wide window and a door in every bay. */
const GARDEN: Design = {wall: 'sandstone', floors: [0, 4], cols: [], frame: 'white', items: DECK.flatMap(y => [0, 1, 2, 3].flatMap((k): Item[] => [
  {t: M * k + 1.35, w: 1.7, y: [y + 0.1, y + 2.35], cols: 2}, {t: M * k + 2.95, w: 0.95, y: [y + 0.1, y + 2.35], cols: 1}]))};
const NOOK: Design = {wall: 'brick', floors: [0, 4], cols: [], frame: 'white', items: grid([[2, 1.6]], DECK.map(y => [y + 0.3, y + 2.3] as [number, number]), {cols: 2})};

export function buildHetPakhuis(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), A: P2 = [-473.72, 133.05], B: P2 = [-489.01, 120.05], p = plot(A, B);
  beginParts();
  // the gabled house, the nook in the north-east corner, and the way the roofs end at each
  buildMass(b, at, {ring: slab(p, 0, L, 0, 15.6), top: UP, c: 'brick', walls: [STREET, 'plain', 'none', 'plain']});
  buildMass(b, at, {ring: slab(p, 0, L - R, 15.6, 17.95), top: 25.7, c: 'brick', walls: [{d: 'plain', from: 25.69}, {d: {...NOOK, items: []}, from: 3.9}, {d: NOOK, from: 3.9}, 'plain']});
  dress(b, frontOf(at, p(L, 15.6), p(0, 15.6)), GARDEN, 0, 24.6);
  const F = frontOf(at, A, B), K = frontOf(at, p(L, 15.6), p(0, 15.6)), E = 28.15, T = 30.5;
  for (let k = 0; k < 5; k++) {
    const t0 = M * k, t1 = M * (k + 1), m = (t0 + t1) / 2;
    gableWall(b, F, t0, t1, UP, E, T, 'brick', {a: m - 1.42, z: m + 1.42, y0: 21.95, sh: 27.35, tip: 29.05, cols: 4, bars: [0.1], frame: 'white', rail: [23.85, 0.32, 'white']});
    gableWall(b, K, t0, t1, 24.6, E, T, 'brick', k < 4 ? {a: m - 1.45, z: m + 1.45, y0: 25.3, sh: 27.2, tip: 29.1, cols: 3, bars: [0.48], frame: 'white'} : undefined);
    saddle(b, F, t0, t1, 15.6, E, T, 'slate');
  }
  // the outer cheeks of the row from the top of the walls to the gutters
  for (const S of [frontOf(at, p(0, 15.6), A), frontOf(at, B, p(L, 15.6))]) addPolys(b, S.f, [{pts: [[0, UP, 0], [S.len, UP, 0], [S.len, E, 0], [0, E, 0]]}], 'brick');
  // the ventilation louvres down the left side of the stair bay
  for (const [a, z] of LEFT) box(b, F, C[0] - W / 2 + 0.06, C[0] - W / 2 + 0.5, a + 0.06, z - 0.06, -0.12, -0.06, 'bronze');
  // balconies in front of the three middle bays
  for (const t of C.slice(1, 4)) for (const y of [9.25, 12.2]) { box(b, F, t - 1.36, t + 1.36, y - 0.2, y, 0, 1, 'concrete'); rail(b, F, t - 1.32, t + 1.32, y, 0.95, 'bars', 'copper'); }
  // garden galleries: decks, posts, rails, and the spiral stair at the south-west end
  for (const y of [...DECK, 25.1]) { box(b, K, 0.03, R - 0.03, y - 0.22, y, 0, 2.3, 'ochre'); rail(b, K, 0.1, R - 0.1, y, 2.22, 'bars', 'copper', true); }
  for (let k = 0; k <= 4; k++) { const t = Math.min(R - 0.2, Math.max(0.2, M * k)); box(b, K, t - 0.09, t + 0.09, 3.9, 26.2, 2.32, 2.5, 'ochre'); }
  const cx = 1.2, cz = 1.2, r = 0.9, n = 14;
  box(b, K, cx - 0.06, cx + 0.06, 3.9, 23.2, cz - 0.06, cz + 0.06, 'ochre');
  for (let i = 0; i < n * 6; i++) { const y = 4.5 + (i + 1) * 2.9 / n, q = (k: number): [number, number, number] => { const a = 2 * Math.PI * k / n; return [cx + r * Math.sin(a), y, cz - r * Math.cos(a)]; }; addPolys(b, K.f, [{pts: [[cx, y, cz], q(i + 1), q(i)]}], 'ochre'); }
  spacedLetters(b, F, 'HET', 1.35, 6.7, 0.56, 1.95, 2.3, 'white'); spacedLetters(b, F, 'PAKHUIS', 8.3, 6.7, 0.56, 1.7, 2.3, 'white');
  endParts(b);
}
