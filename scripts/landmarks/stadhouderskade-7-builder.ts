import type {BuildingTools} from './cultural-builders';
import {letters, poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {longBand, type Front, type P2, type Win} from './hand-block-kit';
import {front, line, windowKinds} from './canal-monument-row-kit';
import {at, quayRow, type RowSource} from './quay-row-kit';
import {lump, prisms, raiseBoxes} from './hip-block-kit';
import source from './stadhouderskade-7-footprints.json';

/**
 * Stadhouderskade 7 (1928), the hotel by the Leidseplein: dark brick between flat piers that flare out under the upper floors, a row of deep
 * loggias below a bulging parapet, two set-back floors, an eight-sided corner tower with a stone crown and a round glass café at its foot.
 * The street front and the long south front are measured on straightened municipal panoramas; the bodies follow the roof heights of the
 * national height scan. The sides on the inner court are not in any photo and take the south front's windows.
 */
const C = {brick: 'brick', stone: 'sandstone', crown: 'stone', roof: 'concrete', frame: 'frame', dark: 'dark', iron: 'bronze'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark);
type V2 = [number, number];
type Line = ReturnType<typeof line>;
const pane = (s: number, w: number, y: V2, cols = 1): Win => at(s, w, y, SASH(cols, 1, {edge: 0.12, bar: 0.07, bars: [(y[1] - y[0]) * 0.72]}));
const strip = (s: number, w: number, y: V2, cols = 3): Win => at(s, w, y, SASH(cols, 1, {edge: 0.08, bar: 0.06}));
const evenly = (a: number, z: number, step: number) => { const n = Math.max(1, Math.round((z - a) / step)); return Array.from({length: n}, (_, k) => a + (k + 0.5) * (z - a) / n); };
/** Flat piers between the windows, flaring forward in three steps under the floor above. */
function flares(t: BuildingTools, F: FR, piers: number[], [y0, y1]: V2, w = 0.62) {
  for (const s of piers) { slab(t, F.f, s, y0, w, y1 - y0, 0.14, C.brick, 0); slab(t, F.f, s, y1 - 0.5, w + 0.2, 0.25, 0.24, C.brick, 0); slab(t, F.f, s, y1 - 0.25, w + 0.45, 0.25, 0.32, C.brick, 0); slab(t, F.f, s, y0 - 0.22, w * 0.8, 0.26, 0.2, C.stone, 0); }
}
const coping = (t: BuildingTools, F: FR, y: number, a = 0, z = F.len) => longBand(t, F, a, z, y - 0.16, y + 0.03, 0.12, C.stone);

/** The front on the Stadhouderskade. */
function street(L: Line): Front {
  const cols = Array.from({length: 8}, (_, k) => 4.0 + 2.48 * k), piers = Array.from({length: 9}, (_, k) => 2.76 + 2.48 * k), rows: V2[] = [[5.1, 7.1], [8.1, 9.9], [10.9, 12.7], [13.75, 15.35]], slim = [1.35, 23.7], toilet = 26.1;
  const shops: [number, number][] = [[2.6, 3.9], [4.7, 7.8], [9.1, 10.9], [12.1, 15.2], [16.0, 19.4], [20.8, 22.5]], gate = at(26.0, 2.3, [0.15, 3.2], DOOR(2.4));
  const wins = [
    ...cols.flatMap(s => rows.map(y => pane(s, 1.45, y, 2))), ...cols.map(s => at(s, 1.95, [17.35, 18.85], {...DOOR(), depth: 0.42, edge: 0.03, frame: C.brick})), ...cols.map(s => strip(s, 1.75, [21.35, 22.15])),
    ...shops.map(([a, z]) => at((a + z) / 2, z - a, [0.85, 3.3], SASH(Math.max(1, Math.round((z - a) / 1.6)), 1, {frame: C.iron, bars: [1.9]}))), gate,
    ...[[8.1, 9.8], [11, 12.7], [13.8, 15.4], [16.7, 18.2], [19.4, 20.9]].map(([a, z], k) => pane(toilet, 1.35, [a, k ? z - 0.75 : z] as V2, 3)), pane(toilet, 1.9, [5.1, 6.6], 3),
  ];
  return front('nh7f', L, [[3.6, C.stone], [99, C.brick]], wins, (t, F) => {
    flares(t, F, piers, [5.05, 16.2]); longBand(t, F, 1.6, 23.6, 16.2, 16.34, 0.34, C.stone); longBand(t, F, 0, F.len, 3.5, 3.75, 0.14, C.stone); longBand(t, F, 2.5, 23.4, 4.82, 5.05, 0.16, C.stone);
    // the loggias: walls between them, and the parapet swelling out above
    for (const s of piers) { slab(t, F.f, s, 16.34, 0.46, 6.9, 0.34, C.brick, 0); slab(t, F.f, s, 21.3, 0.5, 1.1, 0.5, C.stone, 0); slab(t, F.f, s, 18.75, 0.5, 0.3, 0.42, C.stone, 0); }
    for (const s of cols) { [[18.95, 0.24, 0.16], [19.19, 0.24, 0.26], [19.43, 1.3, 0.34], [20.73, 0.36, 0.24]].forEach(([y, h, d]) => slab(t, F.f, s, y, 2.04, h, d, C.brick, 0)); slab(t, F.f, s, 17.12, 2.04, 0.2, 0.2, C.stone, 0); }
    for (const s of cols) for (const x of [-0.42, 0.42]) { slab(t, F.f, s - 0.2 + x, 17.38, 0.8, 0.95, 0.04, C.frame, -0.4); slab(t, F.f, s - 0.2 + x, 17.48, 0.6, 0.75, 0.06, 'glass', -0.4); }
    // the slim angled lights beside the piers, and the small panes over the windows by the stairs
    for (const s of slim) for (const [k, y] of [8.2, 11.1, 14, 17, 19.9].entries()) if (k < 4 || s < 2) { slab(t, F.f, s, y, 0.42, 1.95, 0.22, C.frame, 0); slab(t, F.f, s, y + 0.12, 0.26, 1.7, 0.26, 'glass', 0); poly(t, F.f, s, y - 0.3, [[-0.26, 0.3], [0, 0], [0.26, 0.3]], 0.3, C.stone, 0); poly(t, F.f, s, y + 1.95, [[-0.26, 0], [0.26, 0], [0, 0.22]], 0.3, C.stone, 0); }
    for (const y of [12.12, 14.82, 17.62, 20.32]) for (const x of [-0.5, 0, 0.5]) { slab(t, F.f, toilet + x, y, 0.42, 0.52, 0.09, C.frame, 0); slab(t, F.f, toilet + x, y + 0.1, 0.24, 0.32, 0.12, 'glass', 0); }
    slab(t, F.f, 26.1, 7.9, 2.3, 0.16, 0.85, C.stone, 0); for (const y of [8.35, 8.7, 9.0]) slab(t, F.f, 26.1, y, 2.2, 0.04, 0.04, C.iron, 0.78); for (let k = 0; k < 9; k++) slab(t, F.f, 25.05 + k * 0.26, 8.06, 0.03, 0.98, 0.03, C.iron, 0.78);
    slab(t, F.f, 25.7, 3.55, 3.8, 0.62, 1.5, C.stone, 0); letters(t, F.f, 'NH HOTELS', 12.7, 16.42, 0.36, 0.115, 0.08, C.frame);
    coping(t, F, 23.3); slab(t, F.f, F.len / 2, 0, F.len, 0.35, 0.1, C.stone, 0);
    for (const s of [6.5, 11.4, 16.4, 21.3]) slab(t, F.f, s, 22.6, 0.09, 9.5, 0.09, C.frame, 0.12);
  });
}
/** A plain front of the wing: bays of `n` windows between flared piers, a dark glazed ground floor and a tall brick parapet. */
function wingFront(tag: string, L: Line, o: {a?: number; z?: number; step?: number; top?: number; ground?: boolean} = {}): Front {
  const a = o.a ?? 0.3, z = o.z ?? L.L - 0.3, step = o.step ?? 2.1, cols = evenly(a, z, step), p = (z - a) / cols.length, rows: V2[] = [[5.6, 7.4], [8.35, 10.05], [10.95, 12.65]];
  const wins = [...cols.flatMap(s => rows.map(y => pane(s, Math.min(1.35, p - 0.6), y))), ...(o.ground === false ? [] : evenly(a, z, 3).map(s => at(s, (z - a) / Math.max(1, Math.round((z - a) / 3)) - 0.6, [0.7, 3.2], SASH(2, 1, {frame: C.iron, bars: [1.7]}))))];
  return front(tag, L, [[3.6, C.stone], [99, C.brick]], wins, (t, F) => { flares(t, F, cols.map(s => s - p / 2).concat(z), [5.5, 13.6], 0.45); longBand(t, F, a - 0.2, z + 0.2, 13.6, 13.76, 0.32, C.brick); longBand(t, F, 0, F.len, 3.5, 3.75, 0.14, C.stone); coping(t, F, o.top ?? 16.5); });
}
/** A set-back floor: a ribbon of low windows under the coping. */
const attic = (tag: string, L: Line, y: V2, top: number, step = 2.48, w = 1.6, a = 0.5): Front => front(tag, L, [[99, C.brick]], evenly(a, L.L - 0.5, step).map(s => strip(s, w, y)), (t, F) => coping(t, F, top));

/** A wall on the inner court over its low roof: five floors of windows; a short one shows only its top floor over the low wing. */
const court = (tag: string, L: Line, top: number, o = 0.6): Front => front(tag, L, [[99, C.brick]], (L.L < 6 ? [1.1, 3] : evenly(0.6, L.L - o, 3)).flatMap(s => (L.L < 6 ? [18] : [5.6, 8.7, 11.8, 14.9, 18]).map(y => pane(s, 1.35, [y, y + 1.7]))), (t, F) => coping(t, F, top));

export function buildStadhouderskade7(b: BuildingTools) {
  const raw = source as unknown as RowSource & {corners: Record<'a' | 'c', P2>}, {P} = quayRow({...raw, nativeRings: []}, raw.corners.a, raw.corners.c);
  // every body's outline runs clockwise from above as (s, d), so that an edge reads left to right from outside
  const body = (y: number, ...ring: V2[]) => { const area = ring.reduce((v, p, k) => { const q = ring[(k + 1) % ring.length]; return v + p[0] * q[1] - q[0] * p[1]; }, 0), r = area > 0 ? ring.slice().reverse() : ring; return {ring: r.map(([s, d]) => P(s, d)), y}; };
  const round = (c: V2, r: number, n: number, turn = 0): V2[] => Array.from({length: n}, (_, k) => { const g = turn + (k * 2 * Math.PI) / n; return [c[0] - r * Math.cos(g), c[1] + r * Math.sin(g)]; });
  const A: V2 = [3.48, -25.56], Z: V2 = [22.84, -45.56], len = Math.hypot(Z[0] - A[0], Z[1] - A[1]), u: V2 = [(Z[0] - A[0]) / len, (Z[1] - A[1]) / len], S = (t: number, d: number): V2 => [A[0] + u[0] * t - u[1] * d, A[1] + u[1] * t + u[0] * d];
  const tc: V2 = [-1.5, -4.7], R = 3.75, tower = round(tc, R, 8, Math.PI / 8), foot = round([-1.5, -4.6], 5.05, 12), cafe = round([-1.9, -4.9], 7.75, 20);
  const main = [
    body(23.3, [0, 0], [27.6, 0], [27.6, -1.6], [0, -1.6]), body(26, [1.2, -1.62], [27.62, -1.62], [28, -12.9], [1.2, -13.4]),
    body(26, [-6.73, -5.6], [1.18, -5.6], [1.18, -13.6], [-2.94, -17.9], [-4.57, -18.4], [-6.73, -15.96]), body(26.6, ...tower), body(7.7, ...foot), body(4.3, ...cafe),
    body(16.5, S(-10.4, 0), S(len, 0), S(len, 1.35), S(-9.2, 1.35)), body(19.6, S(-9.1, 1.37), S(len, 1.37), S(len, 4.4), S(-7.4, 4.4)),
    body(23.3, [1.2, -13.62], [8.4, -13.5], [33.3, -33.8], [36.4, -36.5], [36.4, -48.9], [25.6, -50.98], S(len, 4.42), S(-7.4, 4.42)),
    body(26.5, [26.3, -39.5], [29.3, -37.1], [35.9, -40.3], [35.9, -46.2], [30.9, -45.2]), body(29.3, [1.6, -7.2], [8.2, -7.5], [8.4, -13.2], [1.6, -13.2]),
    body(19.2, [36.42, -36.4], [64, -30.4], [67.36, -42.93], [61.33, -44.7], [42.8, -47.4], [36.42, -48.8]), body(16.5, [33.8, -34.1], [57.6, -28.9], [58.4, -25.4], [62.6, -24.3], [64, -30.38], [36.4, -36.38]),
    body(4.6, [28.4, -13], [28.53, -26.3], [33.6, -33.4], [32.3, -32.9], [10, -14.8], [15.6, -13]), body(4.4, [32.81, -30.73], [58.38, -25.3], [57.58, -28.88], [33.8, -34.08]),
  ];
  const shell = prisms(main), edge = (k: number, e: number): Line => { const r = main[k].ring; return line(r[e], r[(e + 1) % r.length]); }, facing = (k: number, dir: V2) => { const o = P(0, 0), q = P(dir[0], dir[1]), l = Math.hypot(...dir), D: V2 = [(q[0] - o[0]) / l, (q[1] - o[1]) / l]; return main[k].ring.map((_, e) => edge(k, e)).filter(L => L.L > 1.4 && L.N[0] * D[0] + L.N[1] * D[1] > 0.86); };
  const out: V2 = [u[1], -u[0]];
  // the tower: a tall window to every floor on two sides, three lights on the front, and the stone crown
  const turret = main[3].ring.map((_, e): Front => { const L = edge(3, e), m = L.L / 2, toStreet = L.N[0] * edge(0, 0).N[0] + L.N[1] * edge(0, 0).N[1], rows: V2[] = [[8.2, 10], [11.05, 12.85], [13.95, 15.75], [16.8, 18.6], [19.6, 21.4], [22.4, 24.2]];
    const wins = Math.abs(toStreet - Math.SQRT1_2) < 0.1 ? rows.map(y => pane(m, 1.5, y, 4)) : toStreet > 0.9 ? [-0.62, 0, 0.62].map(x => strip(m + x, 0.4, [23.9, 25.3], 1)) : [];
    return front(`nh7t${e}`, L, [[99, C.brick]], wins, (t, F) => { longBand(t, F, -0.1, F.len + 0.1, 25.9, 26.3, 0.22, C.crown); const n = 6; for (let k = 0; k < n; k++) { const s = (k + 0.5) * F.len / n; slab(t, F.f, s, 26.3, F.len / n * 0.7, 1.0, 0.34, C.crown, 0); slab(t, F.f, s, 27.3, 0.12, 0.42, 0.2, C.crown, 0.06); lump(t, F, s, 27.0, F.len / n * 0.42, 0.24, 0.14, C.crown, 0.3); } }); });
  // a light of the round first floor counts only where no other body stands before it
  const F0 = edge(0, 0), clear = (x: number, z: number) => { const s = (x - F0.A[0]) * F0.U[0] + (z - F0.A[1]) * F0.U[1], d = (x - F0.A[0]) * F0.N[0] + (z - F0.A[1]) * F0.N[1]; return s < -0.6 && d > -4.9; };
  const bulge = main[4].ring.map((_, e): Front => { const L = edge(4, e), m = L.L / 2; return front(`nh7b${e}`, L, [[99, C.brick]], [-0.62, 0.62].filter(x => clear(L.A[0] + L.U[0] * (m + x), L.A[1] + L.U[1] * (m + x))).map(x => pane(m + x, 0.95, [5.0, 7.0])), (t, F) => { longBand(t, F, 0, F.len, 7.5, 7.75, 0.14, C.stone); slab(t, F.f, m, 8.35, L.L, 0.05, 0.05, C.crown, 0); for (const x of [0.1, 0.3, 0.5, 0.7, 0.9]) slab(t, F.f, L.L * x, 7.75, 0.05, 0.62, 0.05, C.crown, 0); }); });
  const glass = main[5].ring.map((_, e): Front => { const L = edge(5, e), m = L.L / 2; return front(`nh7c${e}`, L, [[99, C.iron]], [at(m, L.L - 0.16, [0.35, 3.3], SASH(2, 1, {frame: C.iron, edge: 0.07, bar: 0.06, bars: [2.1]}))], (t, F) => { longBand(t, F, -0.1, F.len + 0.1, 3.6, 3.8, 0.55, C.iron); longBand(t, F, -0.05, F.len + 0.05, 3.8, 4.05, 0.3, C.roof); }); });
  const south = facing(6, out).sort((p, q) => q.L - p.L)[0];
  const fronts: Front[] = [
    street(edge(0, 0)), attic('nh7u', facing(1, [0, 1])[0], [24.1, 24.85], 26, 2.48, 1.7, 1.4), ...facing(1, [0, -1]).map((L, k) => attic(`nh7ur${k}`, L, [24.1, 24.9], 26)), ...turret, ...bulge, ...glass,
    wingFront('nh7s', south, {a: 1, z: south.L - 1, step: 2.25}),
    ...facing(7, out).map((L, k) => attic(`nh7p${k}`, L, [17.6, 18.5], 19.6, 2.25, 1.4)), ...facing(8, out).map((L, k) => attic(`nh7q${k}`, L, [21.1, 22], 23.3, 2.25, 1.4)),
    ...facing(8, [-u[1], u[0]]).map((L, k) => court(`nh7r${k}`, L, 23.3)), ...facing(8, [-0.97, -0.235]).filter(L => L.L > 4).map((L, k) => court(`nh7v${k}`, L, 23.3)), ...[...facing(8, [0, -1]), ...facing(8, [1, 0])].map((L, k) => wingFront(`nh7w${k}`, L, {top: 23.3})),
    ...facing(11, [0, 1]).map((L, k) => attic(`nh7g${k}`, L, [17.1, 18.4], 19.2)), ...[...facing(11, [0, -1]), ...facing(11, [1, -0.3])].filter(L => L.L > 5).map((L, k) => wingFront(`nh7h${k}`, L, {top: 19.2})), ...facing(12, [0.2, 1]).filter(L => L.L > 5).map((L, k) => wingFront(`nh7i${k}`, L, {top: 16.5, ground: false})),
    ...facing(13, [1, 0]).map((L, k) => front(`nh7y${k}`, L, [[99, C.brick]], evenly(0.5, L.L - 0.5, 3).map(s => pane(s, 1.6, [1, 3], 2)), (t, F) => coping(t, F, 4.6))), ...facing(14, [0.2, 1]).map((L, k) => front(`nh7z${k}`, L, [[99, C.brick]], evenly(0.5, L.L - 0.5, 3).map(s => pane(s, 1.6, [1, 3], 2)), (t, F) => coping(t, F, 4.4))),
  ];
  // the end wall beside the café: two wide windows to a floor, and a shop window in the stone foot clear of the café's ring
  const end = facing(2, [-1, 0]).filter(L => L.L > 5)[0]; if (end) fronts.push(front('nh7e', end, [[4.5, C.stone], [99, C.brick]], [...[8.4, 11.2, 14.1, 17, 19.8].flatMap(y => [3.2, 6.8].map(s => pane(s, 1.8, [y, y + 1.8], 3))), pane(5, 1, [23.4, 24.3], 2), at(3.2, 1.8, [1.4, 4.2], SASH(1, 1, {frame: C.iron}))], (t, F) => { coping(t, F, 26); for (let k = 0; k < Math.floor(F.len / 0.4); k++) slab(t, F.f, 0.2 + k * 0.4, 26, 0.14, 0.4, 0.2, C.stone, -0.1); }));
  // the tall corner that closes the south front
  for (const [k, L] of facing(2, out).filter(v => v.L > 3).entries()) fronts.push(front(`nh7k${k}`, L, [[3.6, C.stone], [99, C.brick]], [5.6, 8.35, 10.95, 13.8, 16.8, 19.8].map(y => pane(L.L / 2, 0.8, [y, y + 1.6])), (t, F) => coping(t, F, 26)));
  // the court behind lies 2 m under the street: every outer wall runs on down to it
  main.forEach((body, k) => body.ring.forEach((_, e) => { const L = edge(k, e); if (![1, 9, 10].includes(k) && L.L > 0.4) slab(b, {origin: L.A, tangent: L.U, n: L.N}, L.L / 2, -2.3, L.L, 2.35, 0.3, C.stone, -0.32); }));
  raiseBoxes(b, raw, shell, fronts, {wall: C.brick, roof: C.roof, ledge: C.stone, frame: C.frame}, () => true);
}
