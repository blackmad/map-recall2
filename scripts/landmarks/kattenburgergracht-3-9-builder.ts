import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {front, windowKinds} from './canal-monument-row-kit';
import {gableFace, gableSeat, type GableLight, type V2} from './canal-gables';
import {at, dormer, entablature, fan, ironRail, joinRow, quayRow, raiseRow, stoop, surround, wallAnchors, type RowSource} from './quay-row-kit';
import source from './kattenburgergracht-3-9-footprints.json';

/**
 * Kattenburgergracht 3-9 (monument row Kattenburgergracht, 2026-12-23): 25 m between the corner of the Kattenburgerplein and number 11.
 * Measured on rectified municipal panoramas, one for every 5 m (b_20250130_0915_Track09, January 2025), the heights again on the far side
 * of the street (b_20241210_1246_Track01, December 2024). From the left:
 *  - 3 (1940): white painted brick, three bands of windows between grey piers, blue balcony doors, ivy over the shop front;
 *  - 5 and 7: black brick under cream cornices; 5 with a high stoop and a dormer, 7 with yellow glazed brick beside its shop window;
 *  - 9: brown step gable with carved oval lights, two carved shields and a cream wooden front two floors high.
 * Rear walls are inferred; the plants before the fronts are left out.
 */
const C = {h3: 'sandstone', black: 'greyBrick', h9: 'bronze', cream: 'ochre', blue: 'blue', glazed: 'gold', leaf: 'green', pier: 'pink', ivy: 'red', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark);

/** An uneven round of leaves about the origin, `r` m in radius. */
const clump = (r: number, k: number): V2[] => Array.from({length: 9}, (_, j): V2 => { const a = j * 2 * Math.PI / 9 + k, w = r * (0.8 + 0.22 * ((j * 2 + k) % 3)); return [w * Math.cos(a), w * Math.sin(a)]; });

export function buildKattenburgergracht39(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow({...raw, nativeRings: []}, [-5.638, 4.065], [15.969, 16.663]), {L0, P} = q, X = [0, 6.15, 12.49, 18.72, 25.01];
  const rings = ([
    [[0, 0], [6.15, 0], [6.12, -11.57], [5.89, -11.57], [5.83, -14.27], [-0.28, -14.08], [-0.2, -9.18]],
    [[6.15, 0], [12.49, 0], [12.34, -11.61], [6.12, -11.57]],
    [[12.49, 0], [18.72, 0], [18.5, -11.65], [12.34, -11.61]],
    [[18.72, 0], [25.01, 0], [25.14, -12.17], [18.49, -12.23], [18.5, -11.65]],
  ] as V2[][]).map(r => r.map(([s, d]) => P(s, d))); joinRow(q, rings, [0, 1, 2, 3]);
  const house = (i: number) => q.house(rings[i], X[i], X[i + 1]);
  const heads = (t: BuildingTools, F: FR, ss: number[], w: number, ys: V2[], c: Col) => { for (const s of ss) for (const y of ys) { surround(t, F, s, w, y, C.white); fan(t, F, s, y[1] + 0.12, w + 0.1, c, 0.22); } };

  // ---- 3
  const H3 = house(0), b3: V2[] = [[1.32, 1.26], [3.06, 1.44], [4.76, 1.26]], y3: V2[] = [[7.1, 9.0], [10.12, 12.04]];
  const f3 = front('s210a', H3.L, [[99, C.h3]], [...b3.flatMap(([s, w]) => y3.map(y => at(s, w, y, SASHD(2, 1)))), ...b3.map(([s, w]) => at(s, w, [3.5, 5.9], DOOR(2.0))), at(1.42, 0.86, [0.16, 2.3], DOORD(2.0)), at(3.24, 2.2, [0.96, 2.6], SASHD(3, 1)), at(5.24, 0.84, [0.3, 2.66], DOORD(2.26))], (t, F) => {
    for (const [s, w] of [[2.2, 0.3], [3.98, 0.34]]) for (const y of [...y3, [3.5, 5.9]]) slab(t, F.f, s, y[0], w, y[1] - y[0], 0.05, C.pier, 0);
    for (const y of y3) slab(t, F.f, 3.05, y[0] - 0.12, 4.86, 0.12, 0.16, C.hard, 0);
    for (const [s, w] of b3) { for (const x of [-0.25, 0.25]) { slab(t, F.f, s + x * (w - 0.1), 3.56, (w - 0.1) / 2 - 0.05, 0.86, 0.05, C.blue, -0.15); slab(t, F.f, s + x * (w - 0.1) - 0.2, 4.42, 0.09, 1.04, 0.05, C.blue, -0.15); } ironRail(t, F, s, w + 0.1, 3.52, 1.0, C.white, 0.06); }
    slab(t, F.f, 3.05, 3.34, 4.86, 0.14, 0.2, C.hard, 0); for (const [s, w, y, h] of [[1.42, 0.62, 0.28, 0.7], [5.24, 0.62, 0.42, 1.98]]) slab(t, F.f, s, y, w, h, 0.05, C.blue, -0.14);
    longBand(t, F, 0.3, 5.9, 2.72, 2.9, 0.12, C.white);
    // ivy: clumps of leaves along the shop front's head and down its piers
    for (let k = 0; k < 24; k++) poly(t, F.f, 0.42 + k * 0.23, 3.08 - 0.09 * ((k * 5) % 4), clump(0.25 + 0.04 * (k % 3), k), 0.09 + 0.045 * (k % 3), C.ivy, 0.02);
    for (const [s, y, n] of [[0.5, 0.5, 8], [2.0, 1.5, 5], [4.58, 0.4, 8]]) for (let k = 0; k < n; k++) poly(t, F.f, s + 0.07 * ((k * 3) % 4 - 1.5), y + k * 0.3, clump(0.2, k), 0.08 + 0.045 * (k % 3), C.ivy, 0.02);
    for (const s of [0.28, 5.9]) slab(t, F.f, s, 0.3, 0.09, 12.2, 0.09, C.hard, 0); longBand(t, F, 0, F.len, 12.62, 12.8, 0.3, C.white); longBand(t, F, 0, F.len, 12.8, 13.14, 0.52, C.white);
  });

  // ---- 5
  const H5 = house(1), b5 = [1.24, 3.24, 5.16], y5: V2[] = [[4.74, 6.72], [7.62, 9.28]];
  const f5 = front('s210b', H5.L, [[0.9, C.hard], [99, C.black]], [...b5.flatMap(s => y5.map(y => at(s, 1.14, y, SASHD(2, 2)))), ...[0.86, 1.7].map(s => at(s, 0.7, [1.0, 3.86], DOORD(2.2))), ...b5.slice(1).map(s => at(s, 1.14, [1.3, 4.0], SASHD(1, 2))), ...b5.slice(1).map(s => at(s, 1.2, [0.08, 0.72], SASHD(2, 1)))], (t, F) => {
    heads(t, F, b5, 1.14, y5, C.black); heads(t, F, b5.slice(1), 1.14, [[1.3, 4.0]], C.black);
    for (const s of [0.34, 2.24]) slab(t, F.f, s, 0.96, 0.24, 3.0, 0.14, C.cream, 0); slab(t, F.f, 1.28, 0.96, 0.12, 3.0, 0.12, C.cream, 0); for (const s of [0.86, 1.7]) slab(t, F.f, s, 3.18, 0.72, 0.16, 0.08, C.cream, 0); slab(t, F.f, 1.28, 3.92, 2.26, 0.24, 0.14, C.cream, 0); slab(t, F.f, 1.28, 4.16, 2.36, 0.1, 0.26, C.cream, 0); slab(t, F.f, 1.28, 4.26, 2.46, 0.1, 0.38, C.cream, 0);
    stoop(t, F, 1.28, 0.94, 2.1, 0, {stone: C.hard}, 0.6); wallAnchors(t, F, [2.24, 4.2].flatMap((s): V2[] => [[s, 6.9], [s, 4.4]]), C.iron, 0.5);
    entablature(t, F, [9.94, 10.36, 11.06], C.cream, {proj: 0.56}); dormer(t, F, 3.24, 11.06, 1.3, 1.36, {trim: C.white, frame: C.frame, dark: C.dark}, {flat: true, out: 0}); drawHoistBeam(t, F, 3.24, 12.64, {c: C.cream, reach: 1.2, out: 0.1});
  });

  // ---- 7
  const H7 = house(2), b7 = [1.22, 3.06, 4.94], y7: V2[] = [[4.46, 6.5], [7.26, 8.86], [9.56, 10.52]];
  const f7 = front('s210c', H7.L, [[3.62, C.glazed], [99, C.black]], [...b7.flatMap(s => y7.map((y, k) => at(s, 1.2, y, SASH(k === 2 ? 4 : 2, 2)))), at(2.04, 2.7, [0.86, 3.56], SASH(4, 2)), ...[4.1, 5.1].map(s => at(s, 0.82, [0.24, 3.54], DOORD(2.56)))], (t, F) => {
    heads(t, F, b7, 1.2, y7, C.black); for (const s of [0.6, 3.52, 4.6, 5.6]) slab(t, F.f, s, 0.22, 0.13, 3.42, 0.1, C.cream, 0); slab(t, F.f, 2.04, 2.8, 2.72, 0.14, 0.09, C.cream, 0); slab(t, F.f, 2.04, 0.66, 2.9, 0.16, 0.16, C.cream, 0); for (const s of [4.1, 5.1]) slab(t, F.f, s, 2.8, 0.84, 0.14, 0.08, C.cream, 0);
    longBand(t, F, 0, F.len, 3.68, 3.94, 0.1, C.cream); longBand(t, F, 0, F.len, 3.94, 4.06, 0.24, C.cream); slab(t, F.f, 4.6, 0, 2.1, 0.2, 0.5, C.hard, 0); wallAnchors(t, F, [2.14, 4.0, 5.9].flatMap((s): V2[] => [[s, 6.6], [s, 9.0]]), C.iron, 0.5);
    longBand(t, F, 0, F.len, 11.2, 11.36, 0.14, C.cream); longBand(t, F, 0, F.len, 11.36, 11.96, 0.08, C.cream); longBand(t, F, 0, F.len, 11.96, 12.14, 0.24, C.cream); longBand(t, F, 0, F.len, 12.14, 12.34, 0.42, C.cream); longBand(t, F, 0, F.len, 12.34, 12.54, 0.58, C.cream); drawHoistBeam(t, F, 3.0, 12.0, {c: C.cream, reach: 1.3, out: 0.12});
  });

  // ---- 9: the step gable
  const H9 = house(3), l9 = H9.L.L, a9 = l9 / 2, b9 = [1.16, a9, l9 - 1.16], y9: V2[] = [[6.76, 8.3], [9.24, 10.64]], st: V2[] = [[l9 / 2 - 0.02, 12.8], [2.66, 13.55], [2.13, 14.3], [1.6, 15.06], [1.07, 15.82], [0.5, 16.6], [0.2, 16.92]];
  const f9 = front('s210d', H9.L, [[0.72, C.leaf], [5.6, C.cream], [99, C.h9]], [...b9.flatMap(s => y9.map(y => at(s, s === a9 ? 1.4 : 0.92, y, SASH(s === a9 ? 4 : 2, 2)))), at(a9, 2.9, [3.94, 5.5], SASH(4, 2)), ...[1.16, l9 - 1.16].map(s => at(s, 0.72, [3.94, 5.5], SASH(2, 2))), at(a9, 2.9, [0.86, 2.92], SASH(4, 2)), at(0.9, 0.74, [0.2, 2.92], DOORD(2.2)), at(l9 - 0.9, 0.74, [0.2, 2.92], DOORD(2.2))], (t, F) => {
    heads(t, F, [a9], 1.4, y9, C.h9); heads(t, F, [b9[0], b9[2]], 0.92, y9, C.h9);
    // the wooden front: posts, a boarded breast, two cornices
    for (const [s, w] of [[0.24, 0.42], [1.54, 0.34], [l9 - 1.54, 0.34], [l9 - 0.24, 0.42]]) { slab(t, F.f, s, 1.5, w, 1.6, 0.12, C.cream, 0); slab(t, F.f, s, 0.72, w, 0.78, 0.14, C.leaf, 0); } for (const [s, w] of [[0.37, 0.7], [1.62, 0.14], [l9 - 1.62, 0.14], [l9 - 0.37, 0.7]]) slab(t, F.f, s, 3.36, w, 2.3, 0.12, C.cream, 0);
    slab(t, F.f, l9 / 2, 3.36, l9 - 0.04, 0.5, 0.09, C.cream, 0); longBand(t, F, 0, l9, 3.0, 3.18, 0.12, C.cream); longBand(t, F, 0, l9, 3.18, 3.34, 0.26, C.cream); longBand(t, F, 0, l9, 5.56, 5.74, 0.12, C.cream); longBand(t, F, 0, l9, 5.74, 5.94, 0.34, C.cream); slab(t, F.f, a9, 0.74, 3.06, 0.14, 0.18, C.cream, 0); for (const s of [0.9, l9 - 0.9]) { slab(t, F.f, s, 2.4, 0.76, 0.12, 0.08, C.cream, 0); slab(t, F.f, s, 0, 0.9, 0.18, 0.4, C.hard, 0); }
    slab(t, F.f, a9, 6.02, 0.5, 0.54, 0.09, C.cream, 0); poly(t, F.f, a9, 6.1, [[-0.13, 0], [0.13, 0], [0.13, 0.22], [0, 0.36], [-0.13, 0.22]], 0.05, C.pier, 0.09);
    for (const s of [b9[0], b9[2]]) { poly(t, F.f, s, 8.74, Array.from({length: 14}, (_, k): V2 => { const a = k * Math.PI / 7, r = k % 2 ? 0.3 : 0.25; return [r * 1.1 * Math.cos(a), r * Math.sin(a)]; }), 0.1, C.white, 0); slab(t, F.f, s, 8.68, 0.26, 0.12, 0.04, C.cream, 0.1); }
    wallAnchors(t, F, [[2.0, 9.0], [l9 - 2.0, 9.0], [0.4, 10.9], [l9 - 0.4, 10.9], [2.0, 10.9], [l9 - 2.0, 10.9]], C.iron, 0.5);
    const R = st.flatMap(([h, y], k): V2[] => [[a9 + h, y], ...(st[k + 1] ? [[a9 + st[k + 1][0], y] as V2] : [])]), Lf = R.slice().reverse().map(([s, y]): V2 => [2 * a9 - s, y]), oval = (s: number): GableLight => ({s, w: 0.42, y: [11.3, 12.1], head: 'oval', cols: 1, rows: 1, frame: C.dark, ring: {w: 0.13, c: C.white}});
    gableFace(t, F.f, [[a9 - l9 / 2 + 0.02, 11.1], [a9 + l9 / 2 - 0.02, 11.1], ...R, ...Lf], 0.42, C.h9, 0.05, [oval(b9[0]), oval(b9[2]), {s: a9, w: 1.4, y: [11.36, 12.76], head: 'flat', cols: 4, rows: 2, frame: C.frame, ring: {w: 0.09, c: C.white}}, {s: a9, w: 0.62, y: [13.8, 14.5], head: 'flat', cols: 1, rows: 1, frame: C.frame, ring: {w: 0.08, c: C.white}}], C.frame);
    st.forEach(([h, y], k) => { const inner = st[k + 1]?.[0] ?? 0; for (const sg of inner ? [-1, 1] : [1]) slab(t, F.f, inner ? a9 + sg * (h + inner) / 2 : a9, y, inner ? h - inner + 0.08 : 2 * h + 0.1, 0.09, 0.56, C.hard, -0.38); });
  });

  raiseRow(b, raw, q, rings, {
    0: {depth: 9.2, eaves: 12.9, ridge: 13.0, run: 2, rear: 9}, 1: {depth: 11.5, eaves: 10.9, ridge: 13.2}, 2: {depth: 11.3, eaves: 12.3, ridge: 13.2, run: 4},
    3: {depth: 11.6, eaves: 11.3, ridge: 15.6, across: true, acrossOnFront: true, steps: [gableSeat(P(X[3], 0), P(X[4], 0), 11.1)]},
  }, {walls: [C.h3, C.black, C.black, C.h9], roof: C.slate, ledge: C.white, frame: C.frame, doors: [null, C.leaf, C.leaf, C.leaf]}, [f3, f5, f7, f9], [L0]);
}
