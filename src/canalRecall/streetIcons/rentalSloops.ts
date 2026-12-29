// The open electric sloops the city's boat hirers rent out, tied up where they lie: every hull read off the 2026 aerial
// (PDOK) at the hirers OpenStreetMap maps; how each fleet steers and sits from the same photo and the canal panoramas. Seen in March, when the fleets are in. Local frame: x east, y north, z up from the water.
import { IconSoup, type IconArrays, type V } from './soup';

export const SLOOP = { length: 5.4, width: 2.1 };
export interface SloopSpot { id: string; at: [lng: number, lat: number]; /** Bearing of the bows. */ bearing: number; hull: string; seat: string; /** A wheel on a stand, or an outboard with its tiller. */ helm: 'wheel' | 'tiller'; /** A grab rail round the well (the Mokumboot fleet). */ rail?: true; /** East and north of the spot in metres, and its own bearing where it lies otherwise. */ boats: readonly (readonly [number, number, number?])[] }
const GREY = '#56616a', WHITE = '#f1f0ea', DARK = '#3b4146', SAND = '#c9b48a', STEEL = '#c6cbce';
export const SLOOP_SPOTS: readonly SloopSpot[] = [
  { id: 'sloops-nassaukade', at: [4.87704, 52.36732], bearing: 3, hull: GREY, seat: SAND, helm: 'wheel', rail: true, boats: [[6, 16, 80], [4.6, 11], [8, 11.5], [10.2, 12], [4.6, 5], [8.2, 6], [10.4, 6], [5, -1], [8.5, -1], [6.5, -6.5, 80], [7, -8.6, 80], [7, -10.7, 80]] },
  { id: 'sloops-amstel', at: [4.90741, 52.35999], bearing: 50, hull: GREY, seat: SAND, helm: 'wheel', rail: true, boats: [[-1.4, 3.8], [0.3, 2.1], [-3.7, -1.8], [-8.6, -3.8], [-7.4, -5.8], [-12.6, -7.7], [-11.4, -9.6], [-16.8, -11.6], [-15.4, -13.4], [-19.8, -17.2], [-25.6, -19.2], [-24.1, -21.1]] },
  { id: 'sloops-weesperzijde', at: [4.91328, 52.34879], bearing: 60, hull: GREY, seat: SAND, helm: 'wheel', rail: true, boats: [[16.8, 4.7], [18.2, 2.8], [22, 8.4], [23.1, 6.4], [26.4, 11.8], [28, 9.6]] },
  { id: 'sloops-adams', at: [4.91094, 52.36068], bearing: 51, hull: WHITE, seat: DARK, helm: 'tiller', boats: [[-26.4, -13.4], [-21, -10.6], [-13.4, -5.6], [-8.4, -2.4], [-4, 0.7], [1.3, 4.6], [5.8, 8], [10.6, 12], [14.9, 15.6], [21.8, 21.8], [26, 25.8]] },
  { id: 'sloops-olympiaplein', at: [4.86751, 52.34405], bearing: 75, hull: GREY, seat: SAND, helm: 'wheel', rail: true, boats: [[-18.8, -6, 88], [-18.8, -8.2, 88], [-18.8, -10.4, 88], [-18.8, -12.6, 88], [-7.9, -3.4], [-2.4, -2.5], [-7.7, -5.6], [-2.2, -4.7], [-7.3, -7.8], [-1.8, -6.9]] },
  { id: 'sloops-amstelkanaal', at: [4.89268, 52.34824], bearing: 92, hull: WHITE, seat: DARK, helm: 'wheel', boats: [[-28.2, 0.6], [-22.4, 0.4], [-22.4, -1.8], [-16.8, 0.2], [-16.8, -2], [-11.2, -0.1], [-11.2, -2.3], [-5.4, -0.4], [-5.4, -2.6], [0.4, -0.9], [0.4, -3.1], [5, 2.2, 104]] },
  { id: 'sloops-singelgracht', at: [4.87712, 52.37727], bearing: 22, hull: WHITE, seat: DARK, helm: 'tiller', boats: [[11, 16.9], [13.2, 16.1], [15.4, 15.3], [8.6, 11.2], [10.8, 10.4], [13, 9.6], [6.6, 5.5], [8.8, 4.7], [11, 3.9], [4.2, 0.1], [6.4, -0.7], [8.6, -1.5], [2.4, -5.6], [4.6, -6.4], [0, -11.4], [2.2, -12.2], [-2, -16.9], [0.2, -17.7], [-4.2, -22.4], [-2, -23.2]] },
  { id: 'sloops-westerdok', at: [4.89141, 52.38892], bearing: 76, hull: WHITE, seat: DARK, helm: 'wheel', boats: [[-25.2, -4.1], [-19.4, -2.6], [-13.4, -1.3], [-7.6, 0.2], [-2, 1.7], [-17.6, -6.8], [-11.9, -5.5], [-6.1, -4.1], [-0.5, -2.8], [-25.8, -9.1]] },
  { id: 'sloops-houthavens', at: [4.87253, 52.38568], bearing: 89, hull: WHITE, seat: DARK, helm: 'wheel', boats: [[-29.4, -3.2], [-23.8, -3.2], [-18.2, -3.1], [-12.6, -2.9], [-7, -2.8], [-1.3, -2.5], [4.3, -2.4], [9.9, -2.2]] },
  { id: 'sloops-singelgracht-oost', at: [4.92299, 52.364], bearing: 50, hull: GREY, seat: SAND, helm: 'wheel', rail: true, boats: [[-6.6, -1.4], [-5, -3.1]] },
  { id: 'sloops-westerdokskade', at: [4.89036, 52.38818], bearing: 2, hull: WHITE, seat: DARK, helm: 'wheel', boats: [[-0.1, 2.6], [-0.8, -3.4], [1.4, -3], [-1.1, -12.6], [1.1, -12.8], [-1.6, -18.6], [0.6, -18.8], [-4.1, -24.2], [-1.9, -24.6], [0.3, -24.4], [3.7, -17.2], [5.9, -17.2]] },
];

/** One sloop into the soup; `put` takes its own frame (x to the bow) to the spot's. */
function sloop(s: IconSoup, put: (p: V) => V, { hull, seat, helm, rail }: SloopSpot): void {
  const L = SLOOP.length / 2, W = SLOOP.width / 2, inner = '#cfc8b8', wood = '#8b6a45';
  const q = (a: V, b: V, c: V, d: V, hex: string) => s.quad(put(a), put(b), put(c), put(d), hex);
  // Rings from the stern: x, half width, height of the rim.
  const rings = [[-L, W * 0.8, 0.62], [-L * 0.45, W, 0.6], [L * 0.25, W * 0.97, 0.64], [L * 0.72, W * 0.6, 0.74], [L, 0.04, 0.86]], rub = 0.1;
  rings.slice(1).forEach((n, i) => {
    const r = rings[i];
    for (const y of [-1, 1]) {
      const low = (k: number[]): V => [k[0] * 0.95, y * k[1] * 0.72, -0.3], mid = (k: number[]): V => [k[0], y * k[1], k[2] - rub], top = (k: number[]): V => [k[0], y * k[1], k[2]], lip = (k: number[]): V => [k[0] * 0.95, y * k[1] * 0.84, k[2]], floor = (k: number[]): V => [k[0] * 0.95, y * k[1] * 0.84, 0.18];
      const [a, b] = y < 0 ? [r, n] : [n, r];
      q(low(a), low(b), mid(b), mid(a), hull); q(mid(a), mid(b), top(b), top(a), DARK); q(top(a), top(b), lip(b), lip(a), wood); q(lip(a), lip(b), floor(b), floor(a), inner);
    }
    q([r[0] * 0.95, -r[1] * 0.84, 0.18], [n[0] * 0.95, -n[1] * 0.84, 0.18], [n[0] * 0.95, n[1] * 0.84, 0.18], [r[0] * 0.95, r[1] * 0.84, 0.18], inner);
  });
  const [b] = rings;
  q([-L * 0.95, b[1] * 0.72, -0.3], [-L * 0.95, -b[1] * 0.72, -0.3], [-L, -b[1], b[2]], [-L, b[1], b[2]], hull); q([-L, b[1], b[2]], [-L, -b[1], b[2]], [-L * 0.95, -b[1] * 0.84, b[2]], [-L * 0.95, b[1] * 0.84, b[2]], wood);
  // Benches round the sides and stern, a table, the foredeck.
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, hex: string) => {
    q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex); q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex); q([x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], hex);
    q([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], hex); q([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], hex);
  };
  for (const y of [-1, 1]) box(-L * 0.55, y > 0 ? W * 0.42 : -W * 0.82, 0.18, L * 0.2, y > 0 ? W * 0.82 : -W * 0.42, 0.5, seat);
  box(-L * 0.93, -W * 0.66, 0.18, -L * 0.7, W * 0.66, 0.5, seat); box(-0.45, -0.32, 0.6, 0.55, 0.32, 0.65, WHITE); box(-0.02, -0.06, 0.18, 0.12, 0.06, 0.6, DARK);
  q([L * 0.5, -W * 0.68, 0.68], [L * 0.97, -0.04, 0.84], [L * 0.97, 0.04, 0.84], [L * 0.5, W * 0.68, 0.68], hull);
  if (helm === 'wheel') {
    // A slim stand with a sloping dashboard, a low windscreen before it and the wheel on the skipper's side.
    const x0 = -L * 0.5, x1 = x0 + 0.26, y0 = 0.06, y1 = 0.5, lo = 0.86, hi = 1.02;
    q([x0, y1, 0.18], [x0, y0, 0.18], [x0, y0, lo], [x0, y1, lo], hull); q([x1, y0, 0.18], [x1, y1, 0.18], [x1, y1, hi], [x1, y0, hi], hull);
    q([x0, y0, 0.18], [x1, y0, 0.18], [x1, y0, hi], [x0, y0, lo], hull); q([x1, y1, 0.18], [x0, y1, 0.18], [x0, y1, lo], [x1, y1, hi], hull);
    q([x0, y0, lo], [x1, y0, hi], [x1, y1, hi], [x0, y1, lo], DARK);
    for (const [a, b] of [[y0, y1], [y1, y0]]) q([x1, a, hi], [x1, b, hi], [x1 + 0.1, b, hi + 0.2], [x1 + 0.1, a, hi + 0.2], '#8fb3c4');
    const cy = (y0 + y1) / 2, R = 0.19, at = (k: number): V => { const a = k * Math.PI / 4; return put([x0 - 0.1 + Math.sin(a) * R * 0.35, cy + Math.cos(a) * R, 0.84 + Math.sin(a) * R]); };
    for (let k = 0; k < 8; k++) s.bar(at(k), at(k + 1), 0.035, DARK, 3);
    s.bar(at(0), at(4), 0.03, STEEL, 3); s.bar(at(2), at(6), 0.03, STEEL, 3); s.bar(put([x0 - 0.1, cy, 0.84]), put([x0, cy, 0.8]), 0.04, STEEL, 3);
  } else {
    // An electric outboard on the stern, its tiller reaching over the bench.
    box(-L - 0.3, -0.13, 0.62, -L + 0.02, 0.13, 0.96, DARK); box(-L - 0.2, -0.05, -0.3, -L - 0.08, 0.05, 0.62, DARK);
    s.bar(put([-L, 0, 0.84]), put([-L * 0.72, 0.12, 0.9]), 0.05, DARK, 4);
  }
  if (rail) for (const y of [-1, 1]) {
    const top = [[-L * 0.88, W * 0.76], [-L * 0.45, W * 0.9], [L * 0.2, W * 0.88], [L * 0.55, W * 0.66]].map(([x, w]): V => put([x, y * w, 0.92])), foot = [[-L * 0.88, W * 0.76], [-L * 0.45, W * 0.9], [L * 0.2, W * 0.88], [L * 0.55, W * 0.66]].map(([x, w]): V => put([x, y * w, 0.62]));
    top.forEach((p, k) => { s.bar(foot[k], p, 0.03, STEEL, 3); if (k) s.bar(top[k - 1], p, 0.035, STEEL, 3); });
  }
}

/** Every sloop of a spot in one model, origin at the spot on the water. */
export function sloopFleet(spot: SloopSpot): IconArrays {
  const s = new IconSoup();
  spot.boats.forEach(([e, n, own], i) => {
    const a = Math.PI / 2 - ((own ?? spot.bearing) + ((i * 37) % 7 - 3) * 0.6) * Math.PI / 180, c = Math.cos(a), t = Math.sin(a);
    sloop(s, ([x, y, z]) => [e + x * c - y * t, n + x * t + y * c, z], spot);
  });
  return s.done();
}

export function* sloopFleetSteps(spot: SloopSpot): Generator<void, IconArrays> {
  const s = new IconSoup();
  for (let i = 0; i < spot.boats.length; i++) {
    const [e, n, own] = spot.boats[i];
    const a = Math.PI / 2 - ((own ?? spot.bearing) + ((i * 37) % 7 - 3) * 0.6) * Math.PI / 180, c = Math.cos(a), t = Math.sin(a);
    sloop(s, ([x, y, z]) => [e + x * c - y * t, n + x * t + y * c, z], spot);
    if ((i + 1) % 3 === 0) yield;
  }
  return s.done();
}
