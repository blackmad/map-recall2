// The second playground on the Vrolikstraat, two blocks west of the first and near the Beukenweg: two steel towers with a rope bridge between
// them and a slide on dark rubber tiles, a dish that spins and a spring seat on brown rubber, stone blocks along the
// houses, and the brick wall with its concrete flower boxes on the street side.
//
// How it was read (+x east, +y north): the posts, the wall's boxes, the slide and the blocks in one fit over ten
// panoramas of 2 October 2024 (most points within 0.4 degrees); the towers, the spinner, the slide and the wall lie
// within 0.2 m of the same things in the 2026 aerial photo.
import type { IconSoup, V } from '../streetIcons/soup';
import type { PlayPlace } from './types';
import { fill } from './shapes';
import { add, deck, mid, path, pole, post, railing, slide, springer, unit, v3, wall, type BoxWall, type P, type Slide } from './vrolikstraat';

const STEEL = '#bcc4c8', BRIGHT = '#dfe5e8', ROPE = '#2f6d92', KNOT = '#e7ebea', BLUE = '#2f7fc9';
const RAIL = 2.03, LOW_RAIL = 1.8, HIGH = 1.26, LOW = 1.03;

/** A tower: a square of four tall posts, and on each side a triangle to one low post. Square and tips run anticlockwise
 *  from the west post; tip k stands off the side from post k to post k + 1. */
export const WEST = { square: [[-3.19, -3.48], [-2.26, -3.92], [-1.86, -3.02], [-2.73, -2.57]] as P[], tips: [[-3.09, -4.47], [-1.3, -3.85], [-1.82, -2.11], [-3.73, -2.64]] as P[], low: [0, 2], tops: [2.69, 2.69, 2.69, 2.69] };
export const EAST = { square: [[1.09, -2.07], [1.95, -2.54], [2.36, -1.61], [1.5, -1.14]] as P[], tips: [[1.19, -3.06], [2.93, -2.42], [2.29, -0.62], [0.49, -1.23]] as P[], low: [0, 2], tops: [2.69, 2.69, 2.19, 2.69] };

function frame(b: IconSoup, t: typeof WEST): void {
  t.square.forEach((p, i) => post(b, p, t.tops[i])); t.tips.forEach(p => post(b, p, 2.19));
  deck(b, t.square, HIGH);
  t.tips.forEach((tip, k) => {
    const p = t.square[k], q = t.square[(k + 1) % 4];
    deck(b, [p, tip, q], t.low.includes(k) ? LOW : HIGH);
    if (t.low.includes(k)) for (const z of [1.1, 1.17]) b.bar(v3(p, z), v3(q, z), 0.03, BRIGHT, 5); // the step up to the square
  });
}
const high = (b: IconSoup, p: P, q: P): void => railing(b, p, q, 1.37, RAIL, 8);
const low = (b: IconSoup, p: P, q: P): void => railing(b, p, q, 1.14, LOW_RAIL, 8);
/** An open side: the rail runs on, and a tube bends down from its middle to the ground outside. */
function entrance(b: IconSoup, p: P, q: P, out: P): void { b.bar(v3(p, LOW_RAIL), v3(q, LOW_RAIL), 0.042, BRIGHT, 8); pole(b, mid(p, q), out, LOW_RAIL); }
/** The way outward from the side p-q, with the tower on the left. */
const outward = (p: P, q: P, d: number, along = 0): P => { const u = unit(p, q); return add(add(mid(p, q), [u[1], -u[0]], d), u, along); };

function west(b: IconSoup): void {
  const { square: [W, S, E, N], tips: [sw, se, ne, nw] } = WEST;
  frame(b, WEST);
  high(b, nw, W); low(b, W, sw); high(b, S, se); low(b, E, ne);
  entrance(b, sw, S, outward(sw, S, 0.34)); entrance(b, ne, N, outward(ne, N, 0.34));
  // The ladder on the side to the houses.
  const a = add(N, unit(N, nw), 0.12), c = add(nw, unit(nw, N), 0.12), u = unit(N, nw), off: P = [u[1], -u[0]], la = add(a, off, 0.16), lc = add(c, off, 0.16);
  pole(b, a, la, RAIL); pole(b, c, lc, RAIL);
  for (const z of [0.13, 0.39, 0.66, 0.92]) b.bar(v3(la, z), v3(lc, z), 0.034, BRIGHT, 6);
}
function east(b: IconSoup): void {
  const { square: [W, S, E, N], tips: [sw, se, ne, nw] } = EAST;
  frame(b, EAST);
  high(b, N, nw); low(b, W, sw); low(b, sw, S); high(b, S, se); low(b, E, ne);
  // The wavy pole outside the low deck, swinging along the deck's side.
  b.bar(v3(ne, LOW_RAIL), v3(N, LOW_RAIL), 0.042, BRIGHT, 8);
  const u = unit(N, ne), foot = outward(ne, N, 0.34), top = mid(ne, N), pts: V[] = [v3(top, LOW_RAIL), v3(mid(top, foot, 0.6), LOW_RAIL), v3(mid(top, foot, 0.95), LOW_RAIL - 0.06)];
  for (let z = 1.65; z > -0.1; z -= 0.05) pts.push(v3(add(foot, u, -0.18 * Math.min(1, (1.65 - z) / 0.3) * Math.cos((z - 0.25) * 4 * Math.PI)), z));
  path(b, pts, 0.036, BRIGHT);
  slide(b, CHUTE);
}
/** Slide in the south-east side of the east tower. */
export const CHUTE: Slide = {
  from: [2.645, -2.015], to: [4.88, -0.37], width: 0.6,
  run: [[0, 1.33, 1.84], [0.22, 1.32, 1.8], [0.45, 1.19, 1.5], [0.7, 1.02, 1.32], [1.05, 0.8, 1.1], [1.4, 0.58, 0.88], [1.7, 0.42, 0.7], [1.95, 0.36, 0.6], [2.25, 0.34, 0.56], [2.48, 0.32, 0.5], [2.62, 0.25, 0.38], [2.72, 0.12, 0.2], [2.78, 0, 0.03]],
};
/** The rope bridge: a net in the shape of a V between two leaning bars at each end, on a floor of short rungs that sags. */
function bridge(b: IconSoup): void {
  const [a0, a1] = [WEST.tips[1], WEST.square[2]], [e0, e1] = [EAST.square[0], EAST.tips[3]], from = mid(a0, a1), to = mid(e0, e1), u = unit(from, to), n: P = [-u[1], u[0]];
  const at = (t: number, off: number, z: number): V => v3(add(mid(from, to, t), n, off), z), bow = (t: number): number => 4 * t * (1 - t);
  const FLOOR = 1.36, SAG = 0.28, N = 16;
  // Height and half width of the net's lines at a point along it: floor edge, two between, top rope.
  const line = (r: number) => (t: number, m: number): V => { const z0 = FLOOR - SAG * bow(t), z1 = 2.04 - 0.19 * bow(t), f = r / 3; return at(t, m * (0.15 + 0.3 * f), z0 + (z1 - z0) * f); };
  for (const m of [-1, 1]) {
    for (const t of [0.02, 0.98]) b.bar(at(t, m * 0.13, 1.3), at(t, m * 0.47, 2.09), 0.045, BRIGHT, 8);
    b.bar(at(-0.02, m * 0.38, 1.39), at(1.02, m * 0.38, 1.39), 0.042, BRIGHT, 8);
    for (let r = 0; r < 4; r++) for (let i = 0; i < N; i++) b.bar(line(r)(i / N, m), line(r)((i + 1) / N, m), r ? 0.024 : 0.03, ROPE, 5);
    for (let k = 1; k <= 11; k++) for (let r = 0; r < 3; r++) {
      const t = k / 12, p = line(r)(t, m), q = line(r + 1)(t, m);
      b.bar(p, q, 0.024, ROPE, 5); b.blob(q, [0.024, 0.024, 0.026], KNOT, 5);
      if (r === 2) b.bar([p[0] + (q[0] - p[0]) * 0.72, p[1] + (q[1] - p[1]) * 0.72, p[2] + (q[2] - p[2]) * 0.72], q, 0.034, '#8b979d', 5); // the steel sleeve below the top rope
    }
  }
  for (let k = 1; k < 30; k++) { const t = k / 30, z = FLOOR - SAG * bow(t); for (const [q, r, hex] of [[-0.2, -0.1, KNOT], [-0.1, 0.1, ROPE], [0.1, 0.2, KNOT]] as const) b.bar(at(t, q, z), at(t, r, z), 0.036, hex, 5); }
}

/** The dish on a pole, about (0, 0): blue inside a steel rim. */
function spinner(b: IconSoup): void {
  const ring = (r: number, z: number, i: number): V => [r * Math.cos(i / 16 * Math.PI), r * Math.sin(i / 16 * Math.PI), z];
  for (let i = 0; i < 32; i++) {
    b.quad(ring(0.05, 0.02, i), ring(0.05, 0.02, i + 1), ring(0.2, 0.1, i + 1), ring(0.2, 0.1, i), '#747d82'); b.quad(ring(0.2, 0.1, i), ring(0.2, 0.1, i + 1), ring(0.29, 0.24, i + 1), ring(0.29, 0.24, i), STEEL);
    b.tri([0, 0, 0.21], ring(0.28, 0.24, i), ring(0.28, 0.24, i + 1), BLUE); b.bar(ring(0.285, 0.245, i), ring(0.285, 0.245, i + 1), 0.022, BRIGHT, 5);
  }
  b.bar([0, 0, 0.2], [0, 0, 0.34], 0.085, STEEL, 10, 0.05); b.bar([0, 0, 0.3], [0, 0, 1.02], 0.042, STEEL, 10); b.bar([0, 0, 1.0], [0, 0, 1.14], 0.05, STEEL, 10, 0.058);
}

/** The rubber floors: dark tiles under the towers, brown under the spinner. */
export const FLOORS: { hex: string; ring: P[] }[] = [
  { hex: '#454b4e', ring: [[-5.7, -8.05], [1.9, -4.45], [8.95, -1.35], [7.05, 3.8], [-6.85, -2.45]] },
  { hex: '#7a5a52', ring: [[9.95, -0.9], [14.35, 1.25], [17.45, 3.9], [20.3, 5.5], [19.55, 7.9], [8.95, 3.35]] },
];
function floors(b: IconSoup): void {
  for (const { hex, ring } of FLOORS) { fill(b, ring, 0.055, hex); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; b.quad(v3(p, -0.15), v3(q, -0.15), v3(q, 0.055), v3(p, 0.055), hex); }); }
  b.drum(12.27, 2.77, 0.04, 0.062, 0.15, '#c8504c', 20);
}

/** Stone blocks: near front-left corner, size along the houses and away from them, height, and whether red. */
const HOUSES: P = unit([0, 0], [1, 0.456]);
export const BLOCKS: { at: P; size: P; h: number; red?: boolean }[] = [
  ...([[-0.75, 0.55], [-0.24, 0.78], [0.65, 1.19], [1.16, 1.42], [3.14, 2.35], [3.68, 2.58], [4.76, 3.02], [5.3, 3.26]] as P[]).map(at => ({ at, size: [0.49, 0.42] as P, h: 0.3 })),
  { at: [-1.5, 0.22], size: [0.3, 0.3], h: 0.5, red: true }, { at: [2.2, 1.9], size: [0.33, 0.33], h: 0.5 }, { at: [6.1, 3.6], size: [0.33, 0.33], h: 0.5 },
  { at: [8.87, 2.2], size: [0.32, 0.32], h: 0.5 }, { at: [9.27, 1.0], size: [0.32, 0.32], h: 0.5, red: true }, { at: [8.05, 3.95], size: [0.32, 0.32], h: 0.5, red: true },
  { at: [10.0, 5.2], size: [0.32, 0.32], h: 0.5, red: true }, { at: [13.6, 6.85], size: [0.32, 0.32], h: 0.5 }, { at: [15.9, 8.15], size: [0.32, 0.32], h: 0.5 },
  { at: [21.05, 5.85], size: [0.32, 0.32], h: 0.5, red: true },
];
function blocks(b: IconSoup): void {
  const u = HOUSES, n: P = [-u[1], u[0]];
  for (const { at, size: [w, d], h, red } of BLOCKS) {
    const ring = [at, add(at, u, w), add(add(at, u, w), n, d), add(at, n, d)], side = red ? '#8c4f45' : '#8d8d80', top = red ? '#9c5b4f' : '#a5a596';
    ring.forEach((p, i) => { const q = ring[(i + 1) % 4]; b.quad(v3(p, -0.15), v3(q, -0.15), v3(q, h), v3(p, h), side); });
    b.quad(v3(ring[0], h), v3(ring[1], h), v3(ring[2], h), v3(ring[3], h), top);
    if (w > 0.4) ring.forEach((p, i) => b.bar(v3(p, h), v3(ring[(i + 1) % 4], h), 0.022, '#c9c9bd', 4)); // the worn pale edge of the low cubes
  }
}
/** The green bench by the houses: three seats of punched steel on one beam, front to -y, middle of its front edge at (0, 0). */
function bench(b: IconSoup): void {
  const GREEN = '#3c6a5e', LIGHT = '#4b7c6f';
  for (const k of [-1, 0, 1]) {
    const x0 = k * 0.52 - 0.25, x1 = k * 0.52 + 0.25;
    b.sheet([x0, 0, 0.41], [x1, 0, 0.41], [x1, 0.1, 0.44], [x0, 0.1, 0.44], LIGHT, GREEN); b.sheet([x0, 0.1, 0.44], [x1, 0.1, 0.44], [x1, 0.44, 0.41], [x0, 0.44, 0.41], LIGHT, GREEN);
    b.sheet([x0, 0.44, 0.41], [x1, 0.44, 0.41], [x1, 0.58, 0.82], [x0, 0.58, 0.82], LIGHT, GREEN);
    for (const x of [x0, x1]) path(b, [[x, 0, 0.41], [x, 0.1, 0.44], [x, 0.44, 0.41], [x, 0.58, 0.82]], 0.026, GREEN, 5);
    b.bar([x0, 0.58, 0.82], [x1, 0.58, 0.82], 0.026, GREEN, 5);
  }
  b.bar([-0.76, 0.27, 0.36], [0.76, 0.27, 0.36], 0.06, GREEN, 6);
  for (const x of [-0.5, 0.5]) b.bar([x, 0.27, -0.1], [x, 0.27, 0.36], 0.06, GREEN, 6);
}

const GREENS = { silver: '#a3ada0', grass: '#7fa352', leaf: '#5f8f4c', dark: '#5d7d4a', olive: '#8f9a5a', lilac: '#b9adc4', yellow: '#e3b93a', white: '#dfe3d6', grey: '#93a5a8' };
/** The wall from its west end round the street side to its east end, outer line; box starts in metres along each segment. */
export const EAST_WALL: BoxWall = {
  height: 1.1, thick: 0.44, line: [[-7.8, -4.6], [-5.92, -8.72], [1.66, -4.92], [10.85, -0.9], [14.6, 0.98], [17.7, 3.56], [20.83, 5.27], [19.97, 8.3]], stones: [1, 6, 7],
  brick: ['#77655c', '#6e5d55', '#806e64', '#726158'], strip: '#a9adac',
  boxes: [
    { seg: 0, at: 1.75, plants: [[GREENS.grass, 0.5, 6], [GREENS.white, 0.55, 3]] },
    { seg: 1, at: 1.2, plants: [[GREENS.silver, 0.12, 8]] }, { seg: 1, at: 3.45, plants: [[GREENS.grass, 0.45, 5], [GREENS.leaf, 0.3, 4]] },
    { seg: 1, at: 5.4, plants: [[GREENS.silver, 0.2, 5], [GREENS.olive, 0.7, 4]] }, { seg: 1, at: 7.4, plants: [[GREENS.grass, 0.28, 6]] },
    { seg: 2, at: 0.95, plants: [[GREENS.dark, 0.35, 4], [GREENS.lilac, 0.5, 4]] }, { seg: 2, at: 2.9, plants: [[GREENS.grey, 0.45, 5], [GREENS.leaf, 0.35, 5]] },
    { seg: 2, at: 5.1, plants: [[GREENS.dark, 0.5, 5], [GREENS.leaf, 0.35, 4]] }, { seg: 2, at: 7.0, plants: [[GREENS.lilac, 0.45, 4], [GREENS.grass, 0.25, 5]] },
    { seg: 2, at: 9.0, plants: [[GREENS.silver, 0.4, 5], [GREENS.grass, 0.25, 6]] }, { seg: 3, at: 1.05, plants: [[GREENS.grey, 0.5, 8]] },
    { seg: 3, at: 3.1, plants: [[GREENS.silver, 0.3, 4], [GREENS.leaf, 0.3, 5]] }, { seg: 4, at: 0.65, plants: [[GREENS.grass, 0.18, 5], [GREENS.leaf, 0.45, 4]] },
    { seg: 4, at: 2.85, plants: [[GREENS.grass, 0.22, 7]] }, { seg: 5, at: 0.95, plants: [[GREENS.leaf, 0.45, 5], [GREENS.yellow, 0.7, 2]] },
    { seg: 6, at: 1.1, plants: [[GREENS.grass, 0.16, 7]] },
  ],
};
/** The notice on the east end of the wall, "Dit is een speelplek voor kleine kinderen", with its lines of letters as dark strokes. */
function notice(b: IconSoup): void {
  const p = EAST_WALL.line[6], u = unit(p, EAST_WALL.line[7]), out: P = [u[1], -u[0]], at = (d: number, z: number, o: number): V => v3(add(add(p, u, d), out, o), z);
  const plate = (d0: number, d1: number, z0: number, z1: number, o: number, hex: string): void => b.quad(at(d0, z0, o), at(d1, z0, o), at(d1, z1, o), at(d0, z1, o), hex);
  plate(0.44, 1.0, 0.45, 0.91, 0.012, '#f0f1ee');
  for (const [d0, d1, z0, z1] of [[0.46, 0.98, 0.465, 0.473], [0.46, 0.98, 0.887, 0.895], [0.46, 0.468, 0.465, 0.895], [0.972, 0.98, 0.465, 0.895]]) plate(d0, d1, z0, z1, 0.016, '#24272a');
  const words: [number, number[]][] = [[0.8, [3, 2, 3]], [0.71, [9, 2]], [0.62, [6]], [0.53, [8]]];
  for (const [z, w] of words) {
    let d = 0.72 - (w.reduce((s, n) => s + n, 0) + w.length - 1) * 0.018;
    for (const n of w) { for (let i = 0; i < n; i++, d += 0.036) { plate(d, d + 0.007, z, z + 0.05, 0.016, '#24272a'); plate(d + 0.007, d + 0.026, z + (i % 2) * 0.022, z + 0.008 + (i % 2) * 0.022, 0.016, '#24272a'); } d += 0.036; }
  }
}

export const VROLIKSTRAAT_EAST: PlayPlace = {
  id: 'vrolikstraat-towers', name: 'Vrolikstraat towers', kind: 'playground', origin: [52.35651, 4.919],
  outline: [[-7.8, -4.6], [-5.92, -8.72], [1.66, -4.92], [10.85, -0.9], [14.6, 0.98], [17.7, 3.56], [20.83, 5.27], [19.97, 8.3], [-7.6, -1.1]], pands: [],
  parts: [
    { id: 'floors', foot: [0, 0], build: floors }, { id: 'towers', foot: [0, 0], build: b => { west(b); east(b); bridge(b); } },
    { id: 'spinner', foot: [11.88, 2.17], build: spinner }, { id: 'spring', foot: [15.22, 4.8], yaw: 1.97, build: springer(BLUE, false) },
    { id: 'blocks', foot: [0, 0], build: blocks }, { id: 'bench', foot: [-6.15, -1.72], yaw: Math.atan2(HOUSES[1], HOUSES[0]), build: bench },
    { id: 'wall', foot: [0, 0], build: b => { wall(b, EAST_WALL); notice(b); } },
  ],
  photos: ['Aerial photo 2026 (PDOK)', 'Panoramas 2 October 2024'],
  unconfirmed: [
    'The north end of the wall on the west side stands behind bicycles and is placed to about half a metre.',
    'The plants stand in the boxes as they did in October 2024; they are grown anew each year.',
    'The bicycle stands, the parking signs and the litter bin beside the playground are left off.',
  ],
};
