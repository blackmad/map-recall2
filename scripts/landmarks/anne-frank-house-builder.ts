/**
 * Anne Frank House, Prinsengracht 263 (1635, front of 1740), BAG 0363100012169583: the front house, the low link and the annex.
 *
 * The front is read from Gemeente Amsterdam panoramas (CC BY 4.0) straightened on the BAG line: recording_2025-06-16_04-42-37_03187
 * and b_20241121_1354_Track03_Sphere_00514 from the pavement, TMX7316010203-001979_pano_0001_000300 from across the canal for the
 * cornice. Roofs follow 3DBAG (CC BY 4.0), redrawn as plain solids. The annex stands inside the block: no street photo shows it, so
 * it has its 3DBAG shape and nothing more.
 *
 * Native frame: x east, z south, y up from the pavement; `t` runs from the viewer's left (north).
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, rect, type Col, type Hole, type P2} from './masonry-front-kit';
import {hull, slabWall, solid} from './shell-front-kit';

type P3 = [number, number, number];
const BRICK: Col = 'brick', TRIM: Col = 'sandstone', FRAME: Col = 'white', BLACK: Col = 'copper', TILE: Col = 'red', SILL: Col = 'greyBrick', LEAD: Col = 'slate';
const FOOT = -0.3, WOOD = 3.02, TOP = 13.15, SHOULDER = 14.95;
const AXES = [1.24, 3.0, 4.72];

export function buildAnneFrankHouse(b: BuildingTools) {
  const f = new Front(b, [-8.891, -8.531], [-11.83, -3.574]);
  front(f); timber(f); cornice(f); houses(b);
}

/** Sash window: white box frame, dark sliding sashes with thin bars. `up` rows of panes over the meeting rail, `down` rows under it. */
function sash(f: Front, h: Hole, meet: number, up: number, down: number, cols = 4) {
  const a = h.t - h.w / 2 + 0.11, e = h.t + h.w / 2 - 0.11, y0 = h.y0 + 0.13, y1 = h.y1 - 0.11;
  f.glaze(h, {frame: FRAME, depth: 0.2, lights: 1, bar: 0.11, rail: true});
  const bar = (t0: number, t1: number, v0: number, v1: number, o: number) => f.face(rect(t0, t1, v0, v1), [], o, BLACK);
  f.face(rect(a, e, y0, y1), [rect(a + 0.07, e - 0.07, y0 + 0.09, y1 - 0.07)], -0.135, BLACK); bar(a, e, meet - 0.05, meet + 0.05, -0.12);
  const grid = (v0: number, v1: number, rows: number) => { if (!rows) return; for (let k = 1; k < rows; k++) { const y = v0 + (v1 - v0) * k / rows; bar(a + 0.07, e - 0.07, y - 0.012, y + 0.012, -0.16); } for (let k = 1; k < cols; k++) { const t = a + (e - a) * k / cols; bar(t - 0.012, t + 0.012, v0, v1, -0.162); } };
  grid(meet + 0.05, y1 - 0.07, up); grid(y0 + 0.09, meet - 0.05, down);
}

function front(f: Front) {
  const L = f.len, W = 1.34, row = (y0: number, y1: number) => AXES.map(t => ({t, w: W, y0, y1}) as Hole);
  const first = row(3.2, 5.78), second = row(6.55, 9.12), third = row(10.05, 12.25); third[1] = {t: AXES[1], w: W, y0: 9.82, y1: 12.25};
  slabWall(f, rect(0, L, WOOD, TOP), [...first, ...second, ...third], BRICK, 0.22);
  for (const h of first) sash(f, h, 5.05, 1, 0, 3); for (const h of second) sash(f, h, 8.3, 1, 3);
  sash(f, third[0], 11.4, 1, 2); sash(f, third[2], 11.4, 1, 2);
  // the hoisting door in the middle: a white weatherboard under two casements
  const m = third[1]; f.glaze(m, {frame: FRAME, depth: 0.2, lights: 2, bar: 0.12, rail: true}); f.box(m.t - 0.56, m.t + 0.56, m.y0 + 0.1, m.y0 + 0.36, -0.2, -0.06, FRAME); for (const y of [10.85, 11.45]) f.face(rect(m.t - 0.55, m.t + 0.55, y - 0.015, y + 0.015), [], -0.13, FRAME);
  // flat brick arches over every window, stone sills
  for (const h of [...first, ...second, ...third]) { const y = h.y1, w = h.w / 2; f.slab([[h.t - w, y], [h.t + w, y], [h.t + w + 0.13, y + 0.3], [h.t, y + 0.36], [h.t - w - 0.13, y + 0.3]], 0, 0.035, SILL); f.box(h.t - w - 0.06, h.t + w + 0.06, h.y0 - 0.1, h.y0, 0, 0.09, SILL); }
  // wall anchors
  for (const y of [6.1, 9.45, 12.55]) for (const t of [0.24, 2.12, 3.86, L - 0.24]) { f.box(t - 0.025, t + 0.025, y - 0.32, y + 0.36, 0, 0.05, BLACK); f.box(t - 0.07, t + 0.07, y + 0.02, y + 0.07, 0, 0.06, BLACK); }
  // flagpole at the south edge, two cameras
  f.put(new T.CylinderGeometry(0.03, 0.04, 6.6, 6).rotateX(0.3).rotateZ(-0.1).translate(L - 0.2, 6.35, 1.02), FRAME); f.box(L - 0.5, L - 0.42, 3.55, 3.65, 0, 0.12, BLACK); f.box(L - 0.5, L - 0.06, 3.57, 3.63, 0.08, 0.13, BLACK);
  for (const t of [0.12, L - 0.1]) { f.box(t - 0.04, t + 0.04, 6.3, 6.42, 0, 0.3, FRAME); f.put(new T.IcosahedronGeometry(0.1, 0).translate(t, 6.25, 0.33), FRAME); }
}

/** The black timber ground floor: three pairs of doors between flat posts, under a ledge. */
function timber(f: Front) {
  const L = f.len, W = 1.46, gate = AXES.map(t => ({t, w: W, y0: 0.06, y1: 2.72}) as Hole);
  slabWall(f, rect(0, L, FOOT, WOOD), gate, BLACK, 0.16);
  gate.forEach((h, k) => {
    const a = h.t - W / 2, e = h.t + W / 2, mid = k === 1;
    // a row of small lights over the side doors; tall panes in the middle ones
    const lights: Hole = mid ? {t: h.t, w: W - 0.12, y0: 0.98, y1: 2.6} : {t: h.t, w: W - 0.08, y0: 2.25, y1: 2.66};
    f.slab(rect(a, e, h.y0, h.y1), -0.16, -0.09, BLACK, [rect(lights.t - lights.w / 2, lights.t + lights.w / 2, lights.y0, lights.y1)]);
    f.glaze(lights, {frame: BLACK, depth: 0.05, lights: mid ? 2 : 4, bar: 0.05, rail: true}, -0.09);
    if (mid) f.box(h.t - 0.13, h.t + 0.13, 0.98, 2.6, -0.09, -0.03, BLACK);
    for (const s of [-1, 1]) for (const [y0, y1] of mid ? [[0.2, 0.85]] : [[0.2, 0.95], [1.05, 2.05]]) { const t = h.t + s * W / 4; f.slab(rect(t - 0.28, t + 0.28, y0, y1), -0.09, -0.04, BLACK, [rect(t - 0.21, t + 0.21, y0 + 0.07, y1 - 0.07)]); }
    f.box(h.t - 0.02, h.t + 0.02, 0.06, mid ? 0.98 : 2.2, -0.09, -0.03, BLACK); f.put(new T.IcosahedronGeometry(0.035, 0).translate(h.t + 0.08, 1.05, -0.04), 'gold');
  });
  for (const t of [0.24, 2.12, 3.86, L - 0.24]) { const w = t < 1 || t > 5 ? 0.17 : 0.1; f.box(t - w, t + w, 0.2, 2.75, 0, 0.07, BLACK); f.box(t - w - 0.02, t + w + 0.02, -0.1, 0.2, 0, 0.13, SILL); }
  f.box(2.02, 2.2, 1.78, 1.94, 0.07, 0.1, FRAME);
  f.box(0, L, 2.74, 2.88, 0, 0.12, BLACK); f.slab(rect(-0.03, L + 0.03, 2.88, 2.98), 0, 0.26, BLACK); f.slab(rect(-0.05, L + 0.05, 2.98, 3.05), 0, 0.3, LEAD);
}

/** The white cornice: architrave, plain frieze, blocks, a deep crown, and the hoisting beam that sticks out over it. */
function cornice(f: Front) {
  const L = f.len, part = (y0: number, y1: number, out: number, e = 0.04) => solid(f, -e, L + e, y0, y1, -0.35, out, TRIM);
  part(TOP, 13.36, 0.08); part(13.36, 13.5, 0.14, 0.07); part(13.5, 14.28, 0.05, 0.02); part(14.28, 14.36, 0.1);
  for (let k = 0; k < 12; k++) { const t = 0.24 + k * (L - 0.48) / 11; f.box(t - 0.055, t + 0.055, 14.36, 14.52, 0.05, 0.42, TRIM); }
  part(14.36, 14.54, 0.08, 0.02); part(14.54, 14.66, 0.5, 0.12); part(14.66, 14.82, 0.6, 0.18); part(14.82, SHOULDER, 0.7, 0.22);
  solid(f, 2.86, 3.14, 14.98, 15.32, -1.2, 1.35, TRIM); solid(f, 2.8, 3.2, 15.32, 15.42, -1.25, 1.42, LEAD); f.box(2.98, 3.02, 14.86, 14.98, 1.02, 1.06, BLACK); f.put(new T.TorusGeometry(0.06, 0.018, 4, 8).translate(3, 14.82, 1.04), BLACK);
}

/** Front house and annex under tiled saddle roofs, the link between them, the chimneys. */
function houses(b: BuildingTools) {
  const at = ([x, z]: P2, y: number): P3 => [x, y, z], mid = (p: P2, q: P2): P2 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], mix = (p: P2, q: P2, k: number): P2 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
  // corners run along the front (n, s) and back (sb, nb); the ridge lies between the middles of the two gable walls
  const saddle = (n: P2, s: P2, sb: P2, nb: P2, eave: number, ridge: number, hip: number) => {
    const g0 = mix(mid(n, s), mid(sb, nb), hip), g1 = mid(sb, nb), F = FOOT, R0 = at(g0, ridge), R1 = at(g1, ridge), q = (p: P2, r: P2): P3[] => [at(p, F), at(r, F), at(r, eave), at(p, eave)];
    hull(b, [[[at(n, F), at(s, F), at(sb, F), at(nb, F)], BRICK], [q(n, s), BRICK], [q(s, sb), BRICK], [[...q(sb, nb).slice(0, 3), R1, at(sb, eave)], BRICK], [q(nb, n), BRICK],
      [[at(n, eave), at(s, eave), R0], TILE], [[at(s, eave), at(sb, eave), R1, R0], TILE], [[at(nb, eave), at(n, eave), R0, R1], TILE]]);
  };
  const N: P2 = [-8.891, -8.531], S: P2 = [-11.83, -3.574], NB: P2 = [2.88, -1.925], SB: P2 = [0.322, 3.246], n = mix(N, NB, 0.026), s = mix(S, SB, 0.026);
  saddle(n, s, SB, NB, 11.3, 15.65, 0.13);
  const box = (r: P2[], y1: number, wall: Col, cap: Col, y0 = FOOT) => hull(b, [[r.map(p => at(p, y0)), wall], [r.map(p => at(p, y1)), cap], ...r.map((p, i) => { const e = r[(i + 1) % r.length]; return [[at(p, y0), at(e, y0), at(e, y1), at(p, y1)], wall] as [P3[], Col]; })]);
  // brick behind the cornice, so the white front is not a loose board against the sky
  box([n, s, mix(S, SB, 0.075), mix(N, NB, 0.075)], 14.8, BRICK, LEAD, 11.0);
  // link: a stair of full height along the north side, a one-storey room beside it
  const A: P2 = [5.358, -0.534], B: P2 = [12.064, 3.229], C: P2 = [9.246, 8.254], D: P2 = [2.036, 4.208];
  box([mix(N, NB, 0.98), mix(NB, SB, 0.36), mix(A, D, 0.36), mix(A, B, 0.03)], 12.45, BRICK, LEAD); box([mix(NB, SB, 0.3), mix(SB, S, 0.02), mix(D, C, 0.03), mix(A, D, 0.3)], 3.6, BRICK, LEAD);
  // annex: its ridge runs across the plot
  const m0 = mid(A, B), m1 = mid(C, D), F = FOOT, E = 13.1, Y = 17.5, r0 = at(m0, Y), r1 = at(m1, Y);
  hull(b, [[[A, B, C, D].map(p => at(p, F)), BRICK], [[at(A, F), at(B, F), at(B, E), r0, at(A, E)], BRICK], [[at(C, F), at(D, F), at(D, E), r1, at(C, E)], BRICK], [[at(B, F), at(C, F), at(C, E), at(B, E)], BRICK], [[at(D, F), at(A, F), at(A, E), at(D, E)], BRICK],
    [[at(A, E), at(D, E), r1, r0], TILE], [[at(B, E), at(C, E), r1, r0], TILE]]);
  const stack = (p: P2, y0: number, y1: number) => { const r = 0.32, k = (q: number): P2[] => [[p[0] - q, p[1] - q], [p[0] + q, p[1] - q], [p[0] + q, p[1] + q], [p[0] - q, p[1] + q]]; box(k(r), y1, BRICK, LEAD, y0); box(k(r + 0.06), y1 + 0.12, SILL, SILL, y1 - 0.02); };
  stack(mix(mid(NB, SB), mid(N, S), 0.45), 15.0, 16.7); stack(mix(m0, m1, 0.12), 16.6, 18.1);
}
