// The harbour cranes (David, 2026-12-22: iconic things that are not buildings). OpenStreetMap maps 38 cranes in the city
// box; the ones here are those that the 2025/2026 aerial photo (PDOK) still shows and that a rider sees: the shipyard at
// NDSM, the saved cranes of the old quays, the Oostenburg quay and the container terminals. Where OSM and the photo
// differ (they run on rails) the photo wins. Heights: AHN surface model (PDOK), checked by angle in street panoramas.
// Kraan 13 at NDSM is the Faralda hotel, a landmark model of its own.
import { IconSoup, offsetFrom, type IconArrays, type V } from './soup';

/** luffer: portal crane with a steep lattice jib. quay: the small splayed-leg one. beam: a fixed steel beam over the quay.
 *  ship: ship-to-shore container crane. bridge: the wide container bridge. */
export type CraneKind = 'luffer' | 'quay' | 'beam' | 'ship' | 'bridge';
export interface CraneLook { steel: string; house: string; trim: string; tip?: string; rail?: string; feet?: string }
export interface Crane {
  id: string; kind: CraneKind; at: [number, number];
  /** Compass bearing the jib or beam points at (over the water). */
  bearing: number;
  /** Top above the ground and the jib tip's reach from the crane's axis (luffer). */
  height: number; reach?: number;
  look: CraneLook;
  /** The shipyard's cranes: a wide arched portal, and a lattice trunk under a small cab where the others have their house. */
  yard?: boolean;
  /** Machine house height, metres (the Figee crane's fills two storeys). */
  house?: number;
  /** A working crane: a luffer slews to and fro, a container crane's trolley runs along its beam. */
  works?: boolean;
}

const YARD: CraneLook = { steel: '#8fa3b5', house: '#3f6ea8', trim: '#f0c22e', tip: '#d8573f' };
const YARD_PALE: CraneLook = { steel: '#b9c4cc', house: '#dfe5e8', trim: '#f0c22e' };
const YARD_DARK: CraneLook = { steel: '#4b5560', house: '#2d57a0', trim: '#f0c22e' };
const NDSM_N = (e: number, n: number) => offsetFrom(52.4085, 4.8805, e, n), NDSM_S = (e: number, n: number) => offsetFrom(52.4063, 4.8830, e, n);
const OOSTENBURG: CraneLook = { steel: '#6d94bd', house: '#6d94bd', trim: '#6d94bd' };
const TERMINAL_WHITE: CraneLook = { steel: '#e9ecec', house: '#f4f5f3', trim: '#e2673a' }, TERMINAL_BLUE: CraneLook = { steel: '#4a78c4', house: '#5f8bd2', trim: '#f0c22e' };

export const HARBOUR_CRANES: readonly Crane[] = [
  { id: 'kraan-2868', kind: 'luffer', at: [4.93983, 52.37759], bearing: 268, height: 40, reach: 13, house: 6.6, look: { steel: '#97a5ab', house: '#7cc6d6', trim: '#f0c93a' } },
  { id: 'paard-van-noord', kind: 'luffer', at: [4.90677, 52.40795], bearing: 175, height: 42, reach: 10, look: { steel: '#9db0b8', house: '#c3d0d4', trim: '#cf4a40', tip: '#e6c33c', rail: '#9db0b8', feet: '#7d8c93' } },
  { id: 'entrepotdok', kind: 'quay', at: offsetFrom(52.36779, 4.91688, -0.5, -1.2), bearing: 95, height: 19, look: { steel: '#8d999e', house: '#a65f4e', trim: '#c9d2d2' } },
  { id: 'yard-1', kind: 'luffer', at: NDSM_N(-82, -20), bearing: 27, height: 54, reach: 26, look: YARD_PALE, yard: true, works: true },
  { id: 'yard-2', kind: 'luffer', at: NDSM_N(64, 8), bearing: 27, height: 54, reach: 22, look: YARD, yard: true, works: true },
  { id: 'yard-3', kind: 'luffer', at: NDSM_N(58, -77), bearing: 27, height: 50, reach: 26, look: YARD_DARK, yard: true, works: true },
  { id: 'yard-4', kind: 'luffer', at: offsetFrom(52.40742, 4.88249, -5, -5), bearing: 262, height: 50, reach: 26, look: YARD_PALE, yard: true, works: true },
  { id: 'yard-5', kind: 'luffer', at: NDSM_S(-116, 22), bearing: 40, height: 52, reach: 20, look: YARD, yard: true, works: true },
  { id: 'yard-6', kind: 'luffer', at: NDSM_S(0, 25), bearing: 350, height: 52, reach: 14, look: YARD, yard: true, works: true },
  { id: 'yard-7', kind: 'luffer', at: NDSM_S(80, -30), bearing: 36, height: 56, reach: 11, look: YARD_DARK, yard: true, works: true },
  { id: 'oostenburg-1', kind: 'beam', at: offsetFrom(52.37262, 4.92690, 13, 22.5), bearing: 317, height: 34, look: OOSTENBURG },
  { id: 'oostenburg-2', kind: 'beam', at: offsetFrom(52.37262, 4.92690, -11, -1), bearing: 317, height: 34, look: OOSTENBURG },
  { id: 'container-1', kind: 'ship', at: offsetFrom(52.4240, 4.7664, -28, 0), bearing: 73, height: 58, look: TERMINAL_WHITE, works: true },
  { id: 'container-2', kind: 'ship', at: offsetFrom(52.4240, 4.7664, 0, -87), bearing: 73, height: 58, look: TERMINAL_WHITE, works: true },
  { id: 'container-3', kind: 'bridge', at: offsetFrom(52.4036, 4.8178, -14, -37), bearing: 73, height: 57, look: TERMINAL_BLUE, works: true },
  { id: 'container-4', kind: 'bridge', at: offsetFrom(52.4016, 4.8184, 1, 19), bearing: 73, height: 57, look: TERMINAL_BLUE, works: true },
];

const GLASS = '#5b7f93', DARK = '#3b4349', CABLE = '#30363a';
/** How a crane's moving part goes: `turn` about the crane's axis (radians each way) or `run` along its beam (m). */
export interface CraneMotion { turn?: number; run?: [number, number]; period: number }
export interface CraneModel { still: IconArrays; moving: IconArrays | null; motion: CraneMotion | null }

const mix = (a: V, b: V, t: number): V => a.map((v, i) => v + (b[i] - v) * t) as V;
function railing(b: IconSoup, x0: number, y0: number, x1: number, y1: number, z: number, hex: string): void {
  const c: V[] = [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
  c.forEach((p, i) => { const q = c[(i + 1) % 4]; for (const h of [0.55, 1.1]) b.bar([p[0], p[1], z + h], [q[0], q[1], z + h], 0.12, hex, 3); for (const t of [0, 0.5]) { const m = mix(p, q, t); b.bar(m, [m[0], m[1], z + 1.1], 0.12, hex, 3); } });
}
/** Four wheeled feet, four legs leaning in and the platform they carry; returns the platform's top. */
function portal(b: IconSoup, s: number, look: CraneLook): number {
  const legs = look.steel, top = 7.2 * s;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    b.box(sx * 4 * s - 1.1 * s, sy * 3.6 * s - 0.45 * s, 0, sx * 4 * s + 1.1 * s, sy * 3.6 * s + 0.45 * s, 1 * s, look.feet ?? look.trim);
    b.bar([sx * 4 * s, sy * 3.6 * s, 0.9 * s], [sx * 2.7 * s, sy * 2.5 * s, top], 0.75 * s, legs, 4, 1.15 * s);
  }
  for (const sy of [-1, 1]) b.bar([-3.8 * s, sy * 3.45 * s, 2 * s], [3.8 * s, sy * 3.45 * s, 2 * s], 0.4 * s, legs);
  b.box(-3.6 * s, -3.4 * s, top - 0.2, 3.6 * s, 3.4 * s, top + 0.8 * s, legs, '#aab2b3');
  railing(b, -3.6 * s, -3.4 * s, 3.6 * s, 3.4 * s, top + 0.8 * s, look.rail ?? look.trim);
  return top + 0.8 * s;
}
/** The yard's portal: two arches with bent knees astride the dock road (wide across the jib), a round deck on top. */
function arch(b: IconSoup, look: CraneLook): number {
  const top = 10.4;
  for (const x of [-3.4, 3.4]) {
    for (const side of [-1, 1]) {
      b.box(x - 2, side * 7 - 0.6, 0, x + 2, side * 7 + 0.6, 1.3, look.trim);
      b.bar([x, side * 7, 1.1], [x, side * 6.3, 7], 1.25, look.steel); b.bar([x, side * 6.45, 6.4], [x * 0.8, side * 2, 9.4], 1.35, look.steel);
    }
    b.bar([x * 0.8, -2.4, 9.3], [x * 0.8, 2.4, 9.3], 1.4, look.steel);
  }
  b.box(-3.2, -2.6, 8.7, 3.2, 2.6, top - 0.4, look.steel);
  b.drum(0, 0, top - 0.4, top, 4.1, look.steel, 12, '#aab2b3');
  railing(b, -2.9, -2.9, 2.9, 2.9, top, look.trim);
  return top;
}
/** A lattice jib from the pivot to the tip, widest just past its foot as the Figee cranes' are. */
function jib(b: IconSoup, foot: V, tip: V, wide: number, panels: number, post: number, brace: number, look: CraneLook): void {
  const dx = tip[0] - foot[0], dz = tip[2] - foot[2], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l;
  const half = (t: number) => t < 0.14 ? wide * (0.62 + 0.38 * t / 0.14) : wide + (0.28 - wide) * (t - 0.14) / 0.86;
  const sections = Array.from({ length: panels + 1 }, (_, i): [V, V, V, V] => {
    // Panels shorten toward the tip, so the diagonals keep their slope.
    const t = 1 - (1 - i / panels) ** 1.35, c = mix(foot, tip, t), h = half(t), d = h * 0.85;
    return [[c[0] - nx * d, -h, c[2] - nz * d], [c[0] - nx * d, h, c[2] - nz * d], [c[0] + nx * d, h, c[2] + nz * d], [c[0] + nx * d, -h, c[2] + nz * d]];
  });
  b.lattice(sections, post, brace, i => look.tip && i >= panels - 2 ? look.tip : look.steel);
}
function hook(b: IconSoup, x: number, from: number, to: number, hex: string, s = 1): void {
  for (const y of [-0.22 * s, 0.22 * s]) b.bar([x, y, from], [x, y, to], 0.09, CABLE, 3);
  b.box(x - 0.45 * s, -0.4 * s, to - 1.1 * s, x + 0.45 * s, 0.4 * s, to, hex);
  b.bar([x, 0, to - 1.1 * s], [x, 0, to - 1.9 * s], 0.28 * s, DARK);
}

function luffer(c: Crane): CraneModel {
  const base = new IconSoup(), b = new IconSoup(), { look, height: h } = c, r = c.reach ?? 14, s = c.yard ? 1.2 : 1;
  const deck = c.yard ? arch(base, look) : portal(base, s, look), z = deck + 0.5 * s, house = c.house ?? 3.6;
  const ring = (x: number, w: number, at: number): [V, V, V, V] => [[x - w, -w, at], [x + w, -w, at], [x + w, w, at], [x - w, w, at]];
  b.drum(0, 0, deck, z, 2.3 * s, DARK, 12);
  const cab = z + (c.yard ? 6.4 : house + 1.6), top = cab + 9 * s;
  if (c.yard) {
    // The trunk stands open; the cab hangs in it, blue with a yellow front.
    b.lattice([ring(0, 1.9, z), ring(0, 1.6, z + 3.2), ring(0, 1.8, cab)], 0.36, 0.19, () => look.steel);
    b.box(-1.9, -1.7, z + 0.1, 1.4, 1.7, z + 2.5, look.house);
  } else {
    b.box(-3, -1.8, z, 1.9, 1.8, z + house, look.house);
    b.box(-3.2, -2, z + house, 2.1, 2, z + house + 0.25, look.trim);
    for (let floor = 0; floor < Math.floor(house / 3); floor++) for (const side of [-1, 1]) for (const x of [-2.3, -0.9, 0.5]) b.box(x, side * 1.8 - 0.05, z + 1.5 + floor * 3.1, x + 0.95, side * 1.8 + 0.05, z + 2.7 + floor * 3.1, GLASS);
  }
  b.box(0.6 * s, -1.4 * s, cab, 3.7 * s, 1.4 * s, cab + 2.4 * s, look.house);
  b.box(3.7 * s, -1.4 * s, cab, 3.8 * s, 1.4 * s, cab + 0.9 * s, look.trim); b.box(3.66 * s, -1.2 * s, cab + 0.95 * s, 3.79 * s, 1.2 * s, cab + 2.1 * s, GLASS);
  for (const side of [-1, 1]) b.box(2 * s, side * 1.4 * s - 0.05, cab + 0.95 * s, 3.4 * s, side * 1.4 * s + 0.05, cab + 2.1 * s, GLASS);
  b.box(0.4 * s, -1.6 * s, cab + 2.4 * s, 3.9 * s, 1.6 * s, cab + 2.62 * s, look.trim);
  // The tower the jib hangs from, its back stays and the two counterweight slabs beside it.
  const foot0 = c.yard ? cab : z + house;
  b.lattice([ring(-0.6 * s, 1.75 * s, foot0), ring(-0.8 * s, 1.5 * s, foot0 + (top - foot0) * 0.34), ring(-1 * s, 1.15 * s, foot0 + (top - foot0) * 0.68), ring(-1.2 * s, 0.7 * s, top)], 0.32 * s, 0.17 * s, () => look.steel);
  const foot: V = [1.2 * s, 0, foot0 + 0.4], tip: V = [r, 0, h];
  jib(b, foot, tip, 1.95 * s, 11, 0.27 * s, 0.15 * s, look);
  const hold = mix(foot, tip, 0.5);
  for (const y of [-1, 1]) {
    b.bar([-1.2 * s, y * 0.7 * s, top], [hold[0], y * 0.9 * s, hold[2]], 0.2 * s, look.steel, 3);
    b.bar([-1.2 * s, y * 0.7 * s, top], [-3.6 * s, y * 2 * s, cab + 2 * s], 0.24 * s, look.steel, 3);
    b.box(-4.6 * s, y * 2 * s - 0.35 * s, cab - 1.6 * s, -2.7 * s, y * 2 * s + 0.35 * s, cab + 2.1 * s, '#8b9498');
  }
  hook(b, r, h - 0.4, h * 0.42, look.trim, s);
  return { still: base.done(), moving: b.done(), motion: c.works ? { turn: 0.38, period: 90 } : null };
}

/** The Entrepotdok's crane: a round-backed cabin on a railed deck, four splayed legs, a low jib. */
function quay(c: Crane): CraneModel {
  const b = new IconSoup(), { look } = c, deck = 7;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    b.bar([sx * 2.9, sy * 2.6, 0], [sx * 1.8, sy * 1.7, deck], 0.42, look.steel);
    b.bar([sx * 2.6, sy * 2.35, 2], [sx * -2.6, sy * 2.35, 2], 0.18, look.steel, 3);
  }
  b.drum(0, 0, deck, deck + 0.4, 3.1, look.steel, 8, '#9aa5a8');
  for (let k = 0; k < 8; k++) {
    const p = (i: number, z: number): V => [Math.cos(i / 4 * Math.PI) * 3.05, Math.sin(i / 4 * Math.PI) * 3.05, z];
    for (const z of [0.95, 1.4]) b.bar(p(k, deck + z), p(k + 1, deck + z), 0.08, look.steel, 3);
    b.bar(p(k, deck + 0.4), p(k, deck + 1.4), 0.08, look.steel, 3);
  }
  const z = deck + 0.8, hi = z + 3.3;
  b.drum(0, 0, deck + 0.4, z, 1.3, DARK, 10);
  b.box(-1.4, -1.75, z, 2.7, 1.75, hi, look.house, look.trim);
  b.drum(-1.4, 0, z, hi - 0.02, 1.75, look.trim, 14);
  b.box(-1.5, -1.9, hi, 2.85, 1.9, hi + 0.18, '#7f4a3e');
  for (const side of [-1, 1]) b.box(0.7, side * 1.75 - 0.05, z + 1.2, 2.1, side * 1.75 + 0.05, z + 2.3, GLASS);
  b.box(2.65, -1.1, z + 1.2, 2.76, 1.1, z + 2.4, GLASS);
  jib(b, [1.6, 0, hi + 0.2], [14.5, 0, c.height], 0.95, 8, 0.14, 0.09, look);
  const hold = mix([1.6, 0, hi + 0.2], [14.5, 0, c.height], 0.5);
  for (const y of [-1, 1]) { b.bar([-0.6, y, hi], [0.4, y * 0.6, hi + 2.4], 0.14, look.steel, 3); b.bar([0.4, y * 0.6, hi + 2.4], [hold[0], y * 0.5, hold[2]], 0.09, look.steel, 3); }
  hook(b, 14.4, c.height - 0.2, c.height - 5, DARK, 0.6);
  return { still: b.done(), moving: null, motion: null };
}

/** Oostenburg: a plate girder across the quay on one double post, a stay each way, a raked back leg and a tall mast. */
function beam(c: Crane): CraneModel {
  const b = new IconSoup(), hex = c.look.steel, lo = 13.2, hi = 14.8;
  for (const [z0, z1, w] of [[lo, lo + 0.18, 0.5], [lo + 0.18, hi - 0.18, 0.16], [hi - 0.18, hi, 0.5]] as const) b.box(-14.5, -w, z0, 14.5, w, z1, hex);
  for (let x = -13; x <= 13; x += 2.6) b.box(x - 0.06, -0.42, lo + 0.18, x + 0.06, 0.42, hi - 0.18, hex);
  b.bar([3.6, 1, 0], [3.6, 1, c.height], 0.85, hex, 8); b.bar([2.2, 0, 0], [2.2, 0, lo], 1.1, hex); b.bar([2.4, 1, hi], [2.4, 1, 26], 0.4, hex, 6);
  b.bar([2.4, 1, 26], [3.6, 1, 26], 0.4, hex, 6);
  for (const y of [-0.9, 0.9]) { b.bar([2.8, y * 0.4, 0.4], [11.5, y * 0.4, lo], 0.55, hex); b.bar([1.8, y * 0.4, 0.4], [-13, y * 0.4, lo], 0.55, hex); }
  b.bar([-13.4, 0, 0], [-13.4, 0, lo], 0.95, hex);
  b.box(2.4, -0.2, c.height, 4.8, 2.2, c.height + 0.15, hex); railing(b, 2.4, -0.2, 4.8, 2.2, c.height + 0.15, hex);
  return { still: b.done(), moving: null, motion: null };
}

/** The trolley under a container crane's beam: cables, spreader and a box in a bright line's colour. */
function trolley(beamZ: number, drop: number, hex: string): IconArrays {
  const b = new IconSoup();
  b.box(-3, -3.2, beamZ - 1.2, 3, 3.2, beamZ, '#d9dde0');
  for (const x of [-1, 1]) for (const y of [-2.6, 2.6]) b.bar([x, y, beamZ - 1.2], [x, y, drop + 3.4], 0.14, CABLE, 3);
  b.box(-1.1, -6, drop + 2.9, 1.1, 6, drop + 3.4, '#f0c22e');
  b.box(-1.25, -6.1, drop, 1.25, 6.1, drop + 2.85, hex);
  for (let y = -5; y <= 5; y += 2) for (const side of [-1, 1]) b.box(side * 1.25 - 0.06, y - 0.3, drop + 0.3, side * 1.25 + 0.06, y + 0.3, drop + 2.5, hex);
  return b.done();
}

function ship(c: Crane): CraneModel {
  const b = new IconSoup(), { look, height: h } = c, z = 36, hex = look.steel;
  for (const x of [-13, 13]) for (const y of [-9, 9]) { b.box(x - 1.2, y - 4, 0, x + 1.2, y + 4, 1.6, look.trim); b.bar([x, y, 1.4], [x, y, z], 1.5, hex); }
  for (const y of [-9, 9]) { b.bar([-13, y, 13], [13, y, 13], 1.3, hex); b.bar([-13, y, z], [13, y, z], 1.2, hex); b.bar([-13, y, 13.6], [13, y, z - 0.6], 0.7, hex); }
  for (const x of [-13, 13]) { b.bar([x, -9, 13], [x, 9, 13], 1.2, hex); b.bar([x, -9, z], [x, 9, z], 1.3, hex); }
  // Twin girders over the quay, the open lattice boom over the water.
  for (const y of [-3.4, 3.4]) b.box(-41, y - 0.5, z + 0.8, 14, y + 0.5, z + 2.8, hex);
  b.lattice(Array.from({ length: 10 }, (_, i): [V, V, V, V] => { const x = 14 + i * 5.1; return [[x, -3.4, z + 0.8], [x, 3.4, z + 0.8], [x, 3.4, z + 3.2], [x, -3.4, z + 3.2]]; }), 0.5, 0.26, i => i >= 8 ? look.trim : hex);
  b.box(-32, -4.4, z + 3, -17, 4.4, z + 8, look.house); b.box(-32.3, -4.7, z + 8, -16.7, 4.7, z + 8.5, look.trim);
  for (const y of [-1, 1]) {
    b.bar([13, y * 8, z], [9, y * 2.2, h], 0.9, hex); b.bar([-4, y * 4, z + 2.6], [9, y * 2.2, h], 0.6, hex);
    for (const x of [32, 55]) b.bar([9, y * 2.2, h], [x, y * 3.4, z + 3.2], 0.34, hex, 3);
    b.bar([9, y * 2.2, h], [-38, y * 3.4, z + 2.8], 0.34, hex, 3);
  }
  b.bar([9, -2.4, h], [9, 2.4, h], 0.8, look.trim);
  return { still: b.done(), moving: trolley(z + 0.8, 17, '#e2673a'), motion: { run: [-6, 44], period: 70 } };
}

function bridge(c: Crane): CraneModel {
  const b = new IconSoup(), { look, height: h } = c, z = 31, hex = look.steel, land = -43, water = 43;
  for (const x of [land, water]) for (const y of [-9, 9]) { b.box(x - 1.2, y - 3.6, 0, x + 1.2, y + 3.6, 1.6, look.trim); b.bar([x, y, 1.4], [x, y * 0.5, z], 1.5, hex); }
  for (const x of [land, water]) { b.bar([x, -8.2, 7], [x, 8.2, 7], 1.1, hex); b.bar([x, -5, z], [x, 5, z], 1.4, hex); }
  for (const y of [-3.2, 3.2]) b.box(-61, y - 0.55, z + 0.7, 64, y + 0.55, z + 3.4, hex);
  for (let x = -60; x <= 64; x += 15.5) b.box(x - 0.4, -3.2, z + 2.6, x + 0.4, 3.2, z + 3.2, hex);
  // Mast over the landward legs and the stays that carry the beam.
  for (const y of [-1, 1]) {
    b.bar([land, y * 4.5, z + 3.2], [land + 3, y * 1.4, h], 0.9, hex);
    for (const x of [-60, -8, 24]) b.bar([land + 3, y * 1.4, h], [x, y * 3.2, z + 3.4], 0.34, hex, 3);
  }
  b.box(land + 1.6, -1.8, h - 0.4, land + 4.4, 1.8, h + 0.4, look.trim);
  b.box(land - 12, -3.6, z + 3.5, land - 3, 3.6, z + 7.2, look.house); b.box(land - 12.2, -3.8, z + 7.2, land - 2.8, 3.8, z + 7.6, look.trim);
  return { still: b.done(), moving: trolley(z + 0.7, 15, '#3f9a72'), motion: { run: [-34, 54], period: 95 } };
}

export function craneModel(c: Crane): CraneModel {
  return c.kind === 'luffer' ? luffer(c) : c.kind === 'quay' ? quay(c) : c.kind === 'beam' ? beam(c) : c.kind === 'ship' ? ship(c) : bridge(c);
}
/** Where the moving part stands at `t` seconds: a turn (radians) and a shift along the beam (m). Rests at each end. */
export function craneAt(m: CraneMotion, t: number, phase: number): { turn: number; x: number } {
  const a = (t / m.period + phase) * Math.PI * 2, k = Math.max(-1, Math.min(1, Math.sin(a) * 1.35)), eased = Math.sin(k * Math.PI / 2);
  return { turn: (m.turn ?? 0) * eased, x: m.run ? m.run[0] + (m.run[1] - m.run[0]) * (eased + 1) / 2 : 0 };
}
