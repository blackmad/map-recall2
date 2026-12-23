// Two play spots in the Westerpark: the round climbing frame on its blue rubber circle with eleven concrete stepping stones
// at the fork of the paths, and the seven stones further north-west (a table with three stools, and three low ones).
//
// How each was read (+x east, +y north):
//  frame     twelve posts outside and twelve inside, 30 degrees apart: fitted to three panoramas of 2024 and 2025, mean error
//            0.4 degrees; which bay has which bar was read from six panoramas all round it
//  circle    the 2026 aerial photo
//  stones    places from the 2026 aerial photo, heights from the panoramas, both within about 5 cm; the seven stones are one
//            fit over three panoramas (0.2 degrees)
import type { IconSoup, V } from '../streetIcons/soup';
import type { PlayPlace } from './types';

const STEEL = '#b4bec3', BLUE = '#4d9fd0';
const at = (deg: number, r: number, z: number): V => [Math.sin(deg * Math.PI / 180) * r, Math.cos(deg * Math.PI / 180) * r, z];

/** Radii at the ground and at the top ring, metres; post k stands at bearing 8.6 + 30k. Bay k lies between posts k and k + 1. */
export const FRAME = { height: 2.04, first: 8.6, outer: [2.87, 2.36], inner: [1.07, 1.59], rungs: 24, bars: [0.54, 1.04, 1.56] };
/** The bars in a bay, as indexes into FRAME.bars. Every fourth bay is a full ladder, its neighbours have the middle bar and
 *  the bay opposite is open to walk through; inside, the ladders stand where the outside is open. */
export function baysOf(ring: 'outer' | 'inner', bay: number): number[] {
  const q = (bay + (ring === 'outer' ? 0 : 2)) % 4;
  return q === 1 ? [0, 1, 2] : q === 3 ? [] : [1];
}
function climbingFrame(b: IconSoup): void {
  const { height: h, first, rungs, bars } = FRAME, w = 0.05;
  const arc = (d0: number, d1: number, r: number, z: number, n: number): void => { for (let i = 0; i < n; i++) b.bar(at(d0 + (d1 - d0) * i / n, r, z), at(d0 + (d1 - d0) * (i + 1) / n, r, z), w, STEEL, 8); };
  for (const ring of ['outer', 'inner'] as const) {
    const [r0, r1] = FRAME[ring], radius = (z: number): number => r0 + (r1 - r0) * z / h;
    for (let k = 0; k < 12; k++) {
      const d = first + 30 * k;
      b.bar(at(d, radius(-0.1), -0.1), at(d, r1, h), w, STEEL, 8);
      for (const j of baysOf(ring, k)) arc(d, d + 30, radius(bars[j]), bars[j], 5);
    }
    arc(first, first + 360, r1, h, 48);
  }
  for (let k = 0; k < rungs; k++) { const d = first + 360 / rungs * k; b.bar(at(d, FRAME.inner[1], h), at(d, FRAME.outer[1], h), w * 0.9, STEEL, 8); }
}

/** The blue rubber, worn dark under the frame, in its concrete edge. */
function circle(b: IconSoup): void {
  b.drum(0, 0, -0.2, 0.115, 5.02, '#b9b6ac', 64); b.drum(0, 0, -0.2, 0.13, 4.9, BLUE, 64);
  b.drum(0.02, -0.1, -0.2, 0.133, 3.05, '#4a94c4', 48); b.drum(0.02, -0.1, -0.2, 0.136, 2.75, '#478ab8', 48); b.drum(0.02, -0.1, -0.2, 0.139, 2.4, '#457fab', 48);
}

/** [east, north, radius of the top, height]; a stone is a little wider at its foot. */
type Stone = [number, number, number, number];
export const STONES: Record<'fork' | 'path', Stone[]> = {
  fork: [
    [1.43, 5.1, 0.35, 0.46], [2.65, 6.4, 0.34, 0.27], [2.94, 7.84, 0.32, 0.45],
    [-6.1, -2.72, 0.35, 0.29], [-4.8, -4.25, 0.35, 0.47], [-7.83, -4.28, 0.34, 0.66], [-6.2, -4.7, 0.33, 0.32],
    [5.82, -3.8, 0.35, 0.47], [4.73, -5.68, 0.34, 0.6], [6.2, -5.7, 0.37, 0.46], [6.99, -6.8, 0.35, 0.45],
  ],
  path: [
    [-4.66, 4.76, 0.3, 0.48], [-5.44, 5.23, 0.15, 0.28], [-4.22, 5.65, 0.15, 0.35], [-5.05, 3.88, 0.15, 0.39],
    [0.85, 7.33, 0.35, 0.26], [1.38, 6.46, 0.34, 0.18], [0.4, 6.08, 0.35, 0.37],
  ],
};
function stone([, , r, h]: Stone, tone: number): (b: IconSoup) => void {
  const side = ['#a39c90', '#aaa397', '#9d968b'][tone % 3], top = ['#cbc6ba', '#c4bfb3', '#d1ccc1'][tone % 3], n = 24;
  const v = (k: number, q: number, z: number): V => at(k * 360 / n, q, z), foot = r + 0.02 + h * 0.03;
  return b => {
    for (let k = 0; k < n; k++) { // foot, body, worn edge, top; k runs clockwise
      b.quad(v(k + 1, foot, -0.25), v(k, foot, -0.25), v(k, r, h - 0.025), v(k + 1, r, h - 0.025), side);
      b.quad(v(k + 1, r, h - 0.025), v(k, r, h - 0.025), v(k, r - 0.02, h), v(k + 1, r - 0.02, h), '#b9b3a7');
      b.tri([0, 0, h], v(k + 1, r - 0.02, h), v(k, r - 0.02, h), top);
    }
  };
}
const stones = (list: Stone[]): PlayPlace['parts'] => list.map((s, i) => ({ id: `stone-${i + 1}`, foot: [s[0], s[1]], build: stone(s, i) }));
const ring = (x: number, y: number, r: number): [number, number][] => Array.from({ length: 16 }, (_, i) => { const p = at(i * 22.5, r, 0); return [x + p[0], y + p[1]]; });

const photos = ['Aerial photo 2026 (PDOK)', 'Panoramas 29 September 2025', 'Panoramas 11 September 2024'];
export const WESTERPARK_FRAME: PlayPlace = {
  id: 'westerpark-climbing-frame', name: 'Westerpark climbing frame', kind: 'playground', origin: [52.38616, 4.87783], outline: ring(0.44, -1.1, 5.1), pands: [],
  parts: [{ id: 'circle', foot: [0.44, -1.1], build: circle }, { id: 'frame', foot: [0.44, -1.1], build: climbingFrame }, ...stones(STONES.fork)],
  photos,
  unconfirmed: [
    'The height of the southernmost stone in the south-east group: only its top shows, behind another stone.',
    'The sprouting bush against the northernmost stone is left off.',
  ],
};
export const WESTERPARK_STONES: PlayPlace = {
  id: 'westerpark-stones', name: 'Westerpark stepping stones', kind: 'playground', origin: [52.38688, 4.87587], outline: ring(-2, 5.6, 4.6), pands: [],
  parts: stones(STONES.path), photos,
  unconfirmed: ['The tufts of grass at the feet of the stones are left off.'],
};
