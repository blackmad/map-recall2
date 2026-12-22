/**
 * The old houses on the west side of the Arti et Amicitiae pand (BAG 0363100012165109): Kalverstraat 141-145 (Rancho
 * steakhouse and Holland & Barrett) and, on the Spui, Rancho's two houses and the grey warehouse beside the hall. Until
 * 2026-12-22 they were the bare 3DBAG shell in brick: blank walls on two of the busiest streets in the game.
 * Read off the 2025-06-30 panoramas recording_2025-06-30_05-16-46_01299 (Kalverstraat), _01304, _01305 and _01307 (Spui),
 * Gemeente Amsterdam, CC BY 4.0. House lines and heights are the 3DBAG gables; sills and heads are read to about 0.2 m.
 */
import type {BuildingTools} from './cultural-builders';
import {Acc} from './tier-kit';
import {bar, faceOf, quad, type Face} from './block-massing-kit';
import {houseFront, type HouseWindow} from './shop-house-front-kit';

type P = [number, number];
/** Front lines, the viewer's left end first. */
export const WEST_FRONTS: Readonly<Record<'kalver' | 'spui' | 'warehouse', readonly [P, P]>> = {
  kalver: [[-28.26, -0.25], [-24.46, 10.99]],
  spui: [[-8.6, -7.64], [-19.72, -5.46]],
  warehouse: [[-1.36, -8.08], [-8.6, -7.42]],
};
const faceBetween = ([l, r]: readonly [P, P]): Face => faceOf(r, l);

/** Is every corner of a shell wall on one of these fronts (its 3DBAG jogs stay within `tol`)? Then this file draws it. */
export function onWestFront(ring: number[][], tol = 0.45): boolean {
  return Object.values(WEST_FRONTS).some(([a, b]) => ring.every(p => {
    const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[2] - a[1]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(p[0] - a[0] - t * dx, p[2] - a[1] - t * dz) <= tol;
  }));
}

const row = (ts: number[], w: number, y: [number, number], o: Partial<HouseWindow> = {}): HouseWindow[] => ts.map(t => ({t, w, y, ...o}));
const letters = (y0: number, y1: number, behindHex: string) => ({main: {y0, y1, outM: 0.1, mount: 'letters' as const, each: true as const, behindHex}});

export function buildWestHouses(b: BuildingTools) {
  const acc = new Acc(b), WHITE = '#e9e6dd';
  const k = faceBetween(WEST_FRONTS.kalver);
  // 141, Rancho steakhouse: white shopfront of two storeys, three tall lights over the red name, brown brick above
  houseFront(acc, k, {t0: 0, t1: 3.42, top: 12.5, wall: 'ochre', frame: 'white', sill: 'white', cap: 'white',
    surround: {top: 6.1, c: 'white', piers: [[0.03, 0.27], [3.15, 3.39]], plinth: 'dark', cornice: 'white'},
    shops: [{t0: 0.32, t1: 3.1, y0: 0.12, y1: 2.95, paint: '#e4e2da', signs: letters(3.05, 3.45, WHITE)}],
    windows: [...row([1.71], 2.5, [3.75, 5.6], {bars: 2, transom: 0.5}), ...row([1.71], 2.1, [6.75, 8.0], {bars: 3}), ...row([1.71], 2.1, [9.2, 10.2], {bars: 3})]});
  // 143, Holland & Barrett: white shopfront with black name boards, dark grey-brown brick with white sashes
  const hb = (t0: number, t1: number, o: {top: number; gable: {t: number; y: number}; wall: 'greyBrick' | 'ochre'; ws: number[]}) => {
    const L = t1 - t0, f = houseFront(acc, k, {t0, t1, top: o.top, gable: o.gable, wall: o.wall, frame: 'white', sill: 'white', cap: 'white',
      surround: {top: 4.1, c: 'white', piers: [[0.03, 0.27], [L - 0.27, L - 0.03]], plinth: 'dark', cornice: 'white'},
      shops: [{t0: 0.34, t1: L - 0.34, y0: 0.12, y1: 2.95, paint: '#e4e2da', signs: letters(3.14, 3.56, '#1d1f1f')}],
      windows: [...row(o.ws, 1.05, [4.7, 6.45], {transom: 0.5}), ...row(o.ws, 1.05, [7.4, 8.9], {transom: 0.5})]});
    bar(acc, 'dark', f, 0.34, L - 0.34, 3.0, 3.72, 0, 0.08);
  };
  hb(3.42, 7.6, {top: 10.7, gable: {t: 2.4, y: 14.1}, wall: 'greyBrick', ws: [1.15, 3.0]});
  hb(7.6, k.L, {top: 9.75, gable: {t: 1.9, y: 11.8}, wall: 'ochre', ws: [1.15, 3.1]});

  const s = faceBetween(WEST_FRONTS.spui);
  // Rancho's neck-gabled house: white stucco to the first floor, red-brown brick above
  const n = houseFront(acc, s, {t0: 0, t1: 5.85, top: 9.3, gable: {t: 2.92, y: 12.2}, wall: 'brick', frame: 'white', sill: 'white', cap: 'white',
    surround: {top: 6.7, c: 'white', cornice: 'white'},
    shops: [{t0: 0.35, t1: 4.2, y0: 0.12, y1: 3.0, paint: '#2a2c2c', signs: letters(5.95, 6.4, WHITE)}, {t0: 4.5, t1: 5.55, y0: 0.12, y1: 2.7, paint: '#2a2c2c', signs: {}, depthM: 1.2}],
    windows: [...row([1.0, 2.7], 1.15, [3.7, 5.75], {transom: 0.72, frame: 'dark'}), ...row([4.85], 0.8, [3.7, 5.75], {transom: 0.72, frame: 'dark'}),
      ...row([1.0, 2.92, 4.85], 1.1, [7.2, 8.6], {transom: 0.55})]});
  bar(acc, 'brick', n, 2.05, 3.79, 10.6, 13.0, 0, 0.06);
  bar(acc, 'white', n, 1.95, 3.89, 13.0, 13.2, -0.2, 0.2);
  bar(acc, 'white', n, 2.45, 3.39, 11.0, 12.2, 0.06, 0.1); bar(acc, 'dark', n, 2.55, 3.29, 11.08, 12.1, 0.1, 0.12);
  bar(acc, 'white', n, 2.86, 2.98, 12.55, 12.7, 0.06, 0.8);
  // the steakhouse: white stucco with a wide and a narrow dark window, plain brown brick with one double window
  houseFront(acc, s, {t0: 5.85, t1: s.L, top: 10.9, wall: 'ochre', frame: 'white', sill: 'white', cap: 'white',
    surround: {top: 6.7, c: 'white', cornice: 'white'},
    shops: [{t0: 0.35, t1: s.L - 5.85 - 0.35, y0: 0.12, y1: 3.0, paint: '#2a2c2c', signs: letters(5.95, 6.45, WHITE)}],
    windows: [...row([1.9], 2.2, [3.7, 5.7], {transom: 0.72, bars: 2, frame: 'dark'}), ...row([4.35], 0.9, [3.7, 5.7], {transom: 0.72, frame: 'dark'}),
      ...row([2.3], 2.2, [7.4, 8.7], {bars: 3, transom: 0.55})]});

  // the grey warehouse: painted brick under a round gable, a column of loading doors, white blocks and small windows
  const w = faceBetween(WEST_FRONTS.warehouse), L = w.L, m = L / 2;
  houseFront(acc, w, {t0: 0, t1: L, top: 10.2, wall: 'bronze', frame: 'white', sill: 'white', cap: null,
    shops: [], windows: [...row([1.35, L - 1.35], 1.05, [3.6, 4.9], {transom: 0.5}), ...row([1.35, L - 1.35], 1.05, [6.6, 7.6]),
      ...row([1.35, 5.9], 1.6, [0.35, 2.4], {frame: 'dark'}), ...row([m], 1.5, [0.2, 2.4], {frame: 'dark'})]});
  for (const [y0, y1] of [[3.1, 5.3], [5.95, 7.6], [8.2, 9.5]] as const) {
    bar(acc, 'green', w, m - 0.85, m + 0.85, y0, y1, 0, 0.07); bar(acc, 'dark', w, m - 0.015, m + 0.015, y0, y1, 0.07, 0.08);
    for (const sd of [-1, 1]) for (const y of [y0 - 0.02, y1 - 0.18]) bar(acc, 'white', w, m + sd * 1.05 - 0.2, m + sd * 1.05 + 0.2, y, y + 0.2, 0, 0.06);
    bar(acc, 'white', w, m - 1.05, m + 1.05, y1 + 0.04, y1 + 0.16, 0, 0.22);
  }
  // the round gable, following the arched roof of the 3DBAG shell (13.7 m at the crown)
  const seg = 14, crown = 13.7, at = (i: number): [number, number] => { const a = Math.PI * (1 - i / seg); return [m + (L / 2) * Math.cos(a), 10.2 + (crown - 10.2) * Math.sin(a)]; };
  for (let i = 0; i < seg; i++) {
    const [ta, ya] = at(i), [tb, yb] = at(i + 1);
    acc.tri('bronze', w.P(m, 10.2, 0), w.P(tb, yb, 0), w.P(ta, ya, 0));
    quad(acc, 'white', w.P(ta, ya - 0.14, 0.08), w.P(tb, yb - 0.14, 0.08), w.P(tb, yb + 0.04, 0.08), w.P(ta, ya + 0.04, 0.08));
    quad(acc, 'white', w.P(ta, ya + 0.04, 0.08), w.P(tb, yb + 0.04, 0.08), w.P(tb, yb + 0.04, -0.3), w.P(ta, ya + 0.04, -0.3));
    // the crown stands in front of the roof: close its back
    acc.tri('bronze', w.P(m, 10.2, -0.3), w.P(ta, ya, -0.3), w.P(tb, yb, -0.3));
  }
  bar(acc, 'green', w, m - 0.55, m + 0.55, 10.9, 12.1, 0, 0.07);
  acc.flush();
}
