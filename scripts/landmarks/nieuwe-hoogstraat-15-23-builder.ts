import type {BuildingTools} from './cultural-builders';
import {poly, slab} from './nearbar-kit';
import type {Col, FR} from './modern-front-kit';
import {drawHoistBeam, longBand} from './hand-block-kit';
import {cells, front, pair, windowKinds} from './canal-monument-row-kit';
import {corniceRun, gableFace, leaf, type V2} from './canal-gables';
import {archBand, at, dormer, entablature, headsAndSills, joinRow, quayRow, raiseRow, ribbon, shopBay, shopFrame, type RowSource} from './quay-row-kit';
import source from './nieuwe-hoogstraat-15-23-footprints.json';

/**
 * Nieuwe Hoogstraat 15-23 (building coverage block F, 2026-12-22): five houses on the north side, 24 m, with live shops on the street floor
 * (David's yes of 22 December 2026). Measured on rectified municipal panoramas, one for every 5 m of front
 * (recording_2025-07-03_03-29-47, July 2025); parts that stand before the wall are brought back to their own distance.
 *  - 15: red brick, carved white keystones, white cornice, black shop front;
 *  - 17: neo-Gothic warehouse front in brown brick with yellow patterns: arched doors, pointed arches, a small gable. Its stone tablet
 *    (CENTRALE COMMISSIE-ONDERZOEK VH NEDERL. VOLKSEIGEN) stays blank;
 *  - 19: grey-brown brick, a tall dentilled cornice, maroon shop front;
 *  - 21: orange brick, white cornice stepping forward over four consoles, cream shop front;
 *  - 23: low, white plaster, dark windows.
 * Rear walls are inferred (no panorama reaches the courts).
 */
const C = {b15: 'red', b17: 'blue', yellow: 'gold', b19: 'greyBrick', b21: 'pink', plaster: 'ochre', cream: 'sandstone', maroon: 'bronze', white: 'stone', hard: 'concrete', frame: 'frame', dark: 'dark', slate: 'slate', iron: 'iron'} as const satisfies Record<string, Col>;
const {SASH, DOOR} = windowKinds(C.frame, C.dark), {SASH: SASHD, DOOR: DOORD} = windowKinds(C.dark, C.dark), TRIM = {trim: C.white, frame: C.frame, dark: C.dark};
const arc = (s: number, y: number, rx: number, ry: number, n = 10): V2[] => Array.from({length: n + 1}, (_, k): V2 => [s - rx * Math.cos(k * Math.PI / n), y + ry * Math.sin(k * Math.PI / n)]);
/** a wall anchor of 17: a stem between two curls */
const anchor = (b: BuildingTools, F: FR, s: number, y: number, h = 0.55, out = 0) => { slab(b, F.f, s, y, 0.05, h, 0.06, C.iron, out); for (const sg of [-1, 1]) ribbon(b, F, sg < 0 ? [[s - 0.16, y + h * 0.62], [s - 0.12, y + h * 0.9], [s, y + h * 0.55]] : [[s, y + h * 0.55], [s + 0.12, y + h * 0.9], [s + 0.16, y + h * 0.62]], 0.05, 0.06, C.iron, out); };

export function buildNieuweHoogstraat1523(_w: number, _d: number, b: BuildingTools) {
  const raw = source as unknown as RowSource, q = quayRow(raw, [-7.487, 11.754], [15.084, 21.239]), {L0, rings} = q;
  joinRow(q, rings, [0, 1, 2, 3, 4]);
  const X = [0, 4.7, 9.66, 14.68, 19.88, 24.48];

  // ---- 15
  const H15 = q.house(rings[0], X[0], X[1]), b15 = [0.68, 2.08, 3.6], y15 = [pair(4.35, 5.9), pair(7.2, 8.75), pair(10.2, 11.75)];
  const f15 = front('n203', H15.L, [[4.0, C.iron], [99, C.b15]], [...cells(b15, 1.06, y15, SASH(1, 2), 0.14), at(0.72, 0.62, [0.1, 2.95], DOORD(2.3)), shopBay(1.18, 3.42, [0.3, 2.95], [3.3, 3.72]), at(3.95, 0.8, [0.1, 2.95], DOORD(2.3))], (t, F) => {
    shopFrame(t, F, [3.1, 3.78, 3.96], [[0.14, 0.26], [F.len - 0.14, 0.26]], {pier: C.iron, fascia: C.iron, cornice: C.iron}, {proj: 0.4}); slab(t, F.f, 2.3, 0.02, 2.5, 0.24, 0.16, C.hard, 0);
    for (const [y0, y1] of y15) { for (const s of b15) { archBand(t, F, s, y1 + 0.02, 1.3, 0.15, C.b15, 0.3, 0.07); slab(t, F.f, s, y0 - 0.14, 1.25, 0.13, 0.12, C.hard, 0); slab(t, F.f, s, y1 + 0.05, 0.22, 0.6, 0.12, C.white, 0); poly(t, F.f, s, y1 + 0.42, [[-0.17, 0], [0.17, 0], [0.2, 0.26], [-0.2, 0.26]], 0.2, C.white, 0); }
      for (const [x0, x1] of [[0.02, 0.1], [1.26, 1.5], [2.66, 3.02], [4.18, 4.68]]) for (const y of [y0 + 0.45, y0 + 1.0]) longBand(t, F, x0, x1, y, y + 0.1, 0.04, C.hard); for (const s of [0.12, 1.37, 2.85, F.len - 0.2]) { slab(t, F.f, s, y1 + 0.1, 0.05, 0.42, 0.06, C.iron, 0); slab(t, F.f, s, y1 + 0.28, 0.2, 0.05, 0.06, C.iron, 0); } }
    entablature(t, F, [12.72, 13.35, 13.95], C.white, {proj: 0.75}); for (const s of b15) slab(t, F.f, s, 12.55, 0.26, 0.8, 0.3, C.white, 0); dormer(t, F, 2.15, 13.85, 1.3, 0.7, TRIM, {out: -0.06}); drawHoistBeam(t, F, 2.15, 14.05, {c: C.white, reach: 1.7, out: 0.1});
  });

  // ---- 17: the neo-Gothic front. Its own face stands 5 cm before the piers' foot; yellow bands and diapers
  const H17 = q.house(rings[1], X[1], X[2]), b17 = [1.5, 3.32], a17 = 2.42;
  const f17 = front('n203', H17.L, [[99, C.b17]], [...b17.flatMap(s => [at(s, 1.24, [4.12, 6.5], SASHD(2, 3)), at(s, 1.24, [7.75, 9.72], SASHD(2, 2))]), ...[1.48, 3.5].map(s => at(s, 1.52, [0.12, 2.78], SASHD(2, 3), {head: {spring: 2.5, segmental: true}}))], (t, F) => {
    for (const s of [1.48, 3.5]) { archBand(t, F, s, 2.52, 1.72, 0.3, C.yellow, 0.2, 0.08); slab(t, F.f, s, 0.02, 1.5, 1.25, 0.09, C.iron, -0.08); slab(t, F.f, s, 0.02, 1.5, 0.1, 0.35, C.hard, 0); } longBand(t, F, 0.5, F.len - 0.5, 3.62, 3.9, 0.06, C.white); longBand(t, F, 0.45, F.len - 0.45, 3.92, 4.06, 0.14, C.hard);
    for (const s of [0.24, F.len - 0.24]) { slab(t, F.f, s, 0.02, 0.44, 12.3, 0.1, C.b17, 0); slab(t, F.f, s, 0.02, 0.5, 0.45, 0.14, C.hard, 0); slab(t, F.f, s, 2.3, 0.48, 0.1, 0.14, C.hard, 0); poly(t, F.f, s, 12.32, [[-0.28, 0], [0.28, 0], [0.28, 0.14], [0.08, 0.28], [0, 0.5], [-0.08, 0.28], [-0.28, 0.14]], 0.34, C.hard, -0.2); for (let k = 0; k < 26; k++) if (k % 9 !== 7) slab(t, F.f, s, 0.7 + k * 0.45, 0.45, 0.1, 0.04, C.yellow, 0.1); anchor(t, F, s, 3.1, 0.55, 0.1); anchor(t, F, s, 7.2, 0.6, 0.1); anchor(t, F, s, 10.9, 0.6, 0.1); }
    // under and over the windows: rows of yellow diapers
    for (const [y, n] of [[7.0, 2], [11.45, 3], [3.2, 1]] as const) for (let r = 0; r < n; r++) for (let k = 0; k < 9; k++) slab(t, F.f, 0.72 + k * 0.44 + (r % 2) * 0.22, y + r * 0.2, 0.2, 0.09, 0.04, C.yellow, 0);
    for (const s of b17) { fan(t, F, s, 6.55); fan(t, F, s, 9.78); slab(t, F.f, s, 7.6, 1.4, 0.14, 0.14, C.hard, 0); ribbon(t, F, [[s - 0.74, 10.12], [s - 0.66, 10.55], [s - 0.4, 10.95], [s, 11.2], [s + 0.4, 10.95], [s + 0.66, 10.55], [s + 0.74, 10.12]], 0.18, 0.1, C.yellow); } for (const s of [0.68, a17, 4.18]) for (let k = 0; k < 9; k++) if (k !== 4) slab(t, F.f, s, 4.5 + k * 0.56, 0.24, 0.09, 0.04, C.yellow, 0); longBand(t, F, 0.5, F.len - 0.5, 12.0, 12.16, 0.12, C.hard);
    gableFace(t, F.f, [[a17 - 0.95, 12.16], [a17 + 0.95, 12.16], [a17 + 0.95, 13.85], [a17, 14.65], [a17 - 0.95, 13.85]], 0.35, C.b17, 0.04, [{s: a17, w: 0.74, y: [12.3, 13.2], head: 'round', cols: 2, frame: C.dark}]); for (const [r, c] of [[0.52, C.yellow], [0.72, C.white]] as const) ribbon(t, F, arc(a17, 12.86, r, r), 0.13, 0.08, c, 0.04);
    for (const sg of [-1, 1]) { ribbon(t, F, sg < 0 ? [[a17 - 1.12, 13.78], [a17, 14.72]] : [[a17, 14.72], [a17 + 1.12, 13.78]], 0.13, 0.5, C.hard, -0.28); slab(t, F.f, a17 + sg * 0.98, 13.5, 0.16, 0.28, 0.48, C.hard, -0.28); } slab(t, F.f, a17, 14.7, 0.13, 0.5, 0.13, C.hard, -0.1); slab(t, F.f, a17, 12.18, 1.1, 0.1, 0.14, C.hard, 0.04); for (const s of [a17, 1.5, 3.32]) anchor(t, F, s, s === a17 ? 10.3 : 11.42, 0.5);
  });

  // ---- 19
  const H19 = q.house(rings[2], X[2], X[3]), b19 = [0.82, 2.4, 3.98], y19 = [pair(4.2, 6.35), pair(7.3, 9.15), pair(10.35, 11.85), pair(12.55, 13.7)];
  const f19 = front('n203', H19.L, [[3.95, C.maroon], [99, C.b19]], [...cells(b19, 1.14, y19, SASH(2, 2)), at(0.72, 1.0, [0.25, 2.95], DOOR(2.1)), shopBay(1.5, 3.55, [0.42, 2.95], [3.12, 3.38]), at(4.12, 0.72, [0.1, 2.95], DOOR(2.1))], (t, F) => {
    shopFrame(t, F, [3.04, 3.72, 3.95], [[0.12, 0.2], [1.36, 0.12], [3.68, 0.12], [F.len - 0.16, 0.26]], {pier: C.maroon, fascia: C.maroon, cornice: C.maroon}, {proj: 0.4}); for (const [x0, x1] of [[0.2, 1.3], [1.5, 3.1], [3.3, 4.8]]) longBand(t, F, x0, x1, 3.44, 3.62, 0.13, C.white); slab(t, F.f, 2.5, 0.02, 2.3, 0.36, 0.3, C.hard, 0);
    headsAndSills(t, F, b19, 1.14, y19, C.b19, C.white); for (const s of [0.13, 1.6, 3.2, F.len - 0.12]) for (const y of [6.7, 9.5, 12.05]) slab(t, F.f, s, y, 0.05, 0.42, 0.06, C.iron, 0);
    entablature(t, F, [14.0, 14.5, 15.05], C.white, {proj: 0.72, dentils: 0.16}); for (const s of [0.6, 1.9, 3.2, 4.4]) slab(t, F.f, s, 14.3, 0.55, 0.16, 0.3, C.white, 0); drawHoistBeam(t, F, 1.65, 15.1, {c: C.white, reach: 1.4, out: 0.1});
  });

  // ---- 21
  const H21 = q.house(rings[3], X[3], X[4]), b21 = [0.86, 2.5, 4.05], y21 = [pair(4.02, 5.8), pair(6.72, 8.35), pair(9.35, 11.05)];
  const f21 = front('n203', H21.L, [[3.88, C.white], [99, C.b21]], [...cells(b21, 1.14, y21, SASH(1, 2)), at(0.72, 0.95, [0.1, 2.8], SASHD(1, 3)), shopBay(1.75, 3.3, [0.85, 2.8], [2.86, 3.02]), at(4.08, 0.76, [0.1, 2.8], DOORD(2.2))], (t, F) => {
    shopFrame(t, F, [2.84, 3.06, 3.4], [[0.1, 0.18], [1.48, 0.3], [3.52, 0.24], [F.len - 0.35, 0.3]], {pier: C.cream, fascia: C.cream, cornice: C.cream}, {proj: 0.34}); slab(t, F.f, 2.52, 0.1, 1.7, 0.7, 0.09, C.cream, 0); for (const s of [2.12, 2.92]) archBand(t, F, s, 0.18, 0.62, 0.42, C.iron, 0.1, 0.03, 0.09);
    for (const s of b21) for (const [y0, y1] of y21) { archBand(t, F, s, y1 + 0.02, 1.35, 0.13, C.b21, 0.26, 0.06); slab(t, F.f, s, y1 + 0.03, 0.17, 0.32, 0.13, C.white, 0); for (const sg of [-1, 1]) slab(t, F.f, s + sg * 0.67, y1 - 0.02, 0.15, 0.2, 0.09, C.white, 0); slab(t, F.f, s, y0 - 0.12, 1.32, 0.11, 0.14, C.white, 0); } for (const s of [1.68, 3.27, 4.84]) for (const y of [6.0, 8.6, 11.35]) { slab(t, F.f, s, y - 0.12, 0.05, 0.36, 0.06, C.iron, 0); slab(t, F.f, s, y + 0.02, 0.17, 0.05, 0.06, C.iron, 0); }
    entablature(t, F, [11.62, 12.2, 12.8], C.white, {proj: 0.66}); for (const s of [0.16, 1.68, 3.27, F.len - 0.2]) { slab(t, F.f, s, 11.45, 0.22, 0.85, 0.28, C.white, 0); poly(t, F.f, s, 11.5, [[-0.14, 0], [0, -0.2], [0.14, 0], [0.16, 0.3], [-0.16, 0.3]], 0.34, C.white, 0); corniceRun(t, F.f, Math.max(0.0, s - 0.36), Math.min(F.len, s + 0.36), 12.26, 0.62, 0.88, C.white); } for (const s of [0.9, 2.48, 4.05]) slab(t, F.f, s, 11.86, 0.95, 0.2, 0.11, C.white, 0);
    dormer(t, F, 2.4, 12.7, 1.3, 0.6, TRIM, {out: -0.06}); drawHoistBeam(t, F, 2.4, 12.9, {c: C.white, reach: 1.7, out: 0.1});
  });

  // ---- 23
  const H23 = q.house(rings[4], X[4], X[5]), b23 = [1.18, 3.12], y23 = [pair(3.52, 5.35), pair(6.2, 7.85)];
  const f23 = front('n203', H23.L, [[3.35, C.cream], [99, C.plaster]], [...b23.flatMap(s => y23.map(y => at(s, 1.36, y, SASHD(2, 2), {head: {spring: y[1] - 0.12, segmental: true}}))), shopBay(0.2, 1.72, [0.4, 2.5], [2.72, 3.08]), at(2.28, 0.78, [0.1, 2.5], DOORD(2.1)), at(3.62, 0.76, [0.1, 2.5], DOORD(2.1))], (t, F) => {
    shopFrame(t, F, [2.62, 3.14, 3.36], [[0.07, 0.12], [2.98, 0.3], [F.len - 0.28, 0.4]], {pier: C.cream, fascia: C.cream, cornice: C.cream}, {proj: 0.32});
    for (const s of b23) for (const [y0, y1] of y23) { archBand(t, F, s, y1 + 0.02, 1.5, 0.12, C.white, 0.12, 0.06); slab(t, F.f, s, y1 + 0.18, 0.2, 0.28, 0.1, C.white, 0); slab(t, F.f, s, y0 - 0.12, 1.5, 0.11, 0.14, C.white, 0); } for (const [x0, x1] of [[0.02, 0.4], [1.96, 2.34], [3.9, 4.58]]) for (let k = 0; k < 9; k++) longBand(t, F, x0, x1, 3.8 + k * 0.52, 3.83 + k * 0.52, 0.035, C.hard);
    entablature(t, F, [8.45, 9.05, 9.6], C.white, {proj: 0.66}); for (const s of [0.24, 2.15, F.len - 0.3]) { slab(t, F.f, s, 8.55, 0.2, 0.72, 0.32, C.white, 0); leaf(t, F.f, s, 9.0, 0.5, 0.2, -Math.PI / 2, 0.1, C.white, 0.32, 0.1); } dormer(t, F, 2.12, 9.55, 1.1, 0.95, {trim: C.white, frame: C.dark, dark: C.dark}, {out: -0.06, lights: 2}); drawHoistBeam(t, F, 2.12, 10.4, {c: C.white, reach: 1.5, out: 0.1});
  });
  function fan(t: BuildingTools, F: FR, s: number, y: number) { ribbon(t, F, [[s - 0.72, y], [s - 0.35, y + 0.08], [s, y + 0.11], [s + 0.35, y + 0.08], [s + 0.72, y]], 0.24, 0.06, C.b15); }

  raiseRow(b, raw, q, rings, {
    0: {depth: 9, eaves: 13.9, ridge: 15.6, run: 3}, 1: {depth: 9, eaves: 12.1, ridge: 14.0, run: 3}, 2: {depth: 8, eaves: 15.0, ridge: 16.0, run: 2.5}, 3: {depth: 7, eaves: 12.75, ridge: 14.8, run: 3}, 4: {depth: 8, eaves: 9.55, ridge: 11.8, run: 3},
  }, {walls: [C.b15, C.b17, C.b19, C.b21, C.plaster], roof: C.slate, ledge: C.white, frame: C.frame, doors: [C.iron, C.cream, C.iron, C.iron]}, [f15, f17, f19, f21, f23], [L0]);
}
