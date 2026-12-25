/**
 * Badhuistheater, the former bath house on the Boerhaaveplein (BAG 0363100012135740, 1922).
 *
 * A low round drum of grey-brown brick with pairs of small windows, a straight entrance front with two porches, and two white rings of
 * windows stepping back under an eight-sided slate cap with a brick chimney. Read on metre grids unrolled round the drum from Gemeente
 * Amsterdam panoramas (CC BY 4.0): recording_2025-06-20_10-43-25_01897 to _01904, _01630, _01633, _01634 and _02090, and for the entrance
 * TMX7316010203-000720_pano_0002_003326 to _003329. Each window was read in two or three of them, 1 degree apart at most. The angles on the
 * east side come from one oblique picture and are good to about 3 degrees. Roof heights: 3DBAG (drum 3.4, lower ring 4.8, cap 7.5 to 9.8).
 * INFERRED: the top of the chimney (behind leaves), a single half-round dormer (only the one over the entrance is in sight).
 *
 * Native metres: z towards the entrance (north-north-east), x to the right of someone facing it. `phi` is the angle round the drum from the
 * entrance axis, positive to the right.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deck, Front, opening, rect, solidBox, strokeLetters, type Col, type P2} from './masonry-front-kit';

const BRICK: Col = 'brick', WHITE: Col = 'white', BOARD: Col = 'stone', DARK: Col = 'dark', SLATE: Col = 'slate', LEAD: Col = 'concrete';
const CX = -0.2, CZ = -0.93, R = 9.45, EAVE = 3.4, RING = 4.72;
/** Entrance block: its front plane, its two ends and where they meet the drum. */
const FZ = 8.85, X0 = -5.4, X1 = 5.07;
const at = (phi: number, r: number): P2 => [CX + r * Math.sin(phi * Math.PI / 180), CZ + r * Math.cos(phi * Math.PI / 180)];

/** Windows of the drum by the angle of their middle; all 1.05 m wide but one. */
export const DRUM_WINDOWS: {phi: number; w?: number}[] = [
  40.4, 48.8, 62.5, 71.1, 86.4, 94.6, 108.1, 116.3, 134.4, 161.7, 175.7, 184.4, 199.4, 207.8, 221.7, 244.6, 253.2, 275.5, 308.5, 316.6, 325,
].map(phi => ({phi})).concat([{phi: 296.5, w: 1.6} as {phi: number}]).sort((a, b) => a.phi - b.phi);
export const DRUM_DOORS = [152.6, 230.3];
const PIPES = [125.1, 237.6];

/** Draws the drum and returns the plan of its wall top, corner by corner. */
function drum(b: BuildingTools): P2[] {
  const plan: P2[] = [];
  const deg = (m: number) => m / R * 180 / Math.PI, D0 = 31.4, D1 = 329.6 + 0.9;
  type Item = {phi: number; half: number; kind: 'window' | 'door'; w: number};
  const items: Item[] = [...DRUM_WINDOWS.map(v => ({phi: v.phi, w: v.w ?? 1.05, kind: 'window' as const})), ...DRUM_DOORS.map(phi => ({phi, w: 1.04, kind: 'door' as const}))]
    .map(v => ({...v, half: deg(v.w + (v.kind === 'door' ? 0.36 : 0.12)) / 2})).sort((p, q) => p.phi - q.phi);
  const plain = (p: number, q: number) => { const n = Math.max(1, Math.ceil((q - p) / 7)); for (let k = 0; k < n; k++) { const f = new Front(b, at(p + (q - p) * k / n, R), at(p + (q - p) * (k + 1) / n, R)); f.patch(0, f.len, 0, EAVE, 0, BRICK); plan.push(at(p + (q - p) * k / n, R)); } };
  let from = D0;
  for (const i of items) {
    plain(from, i.phi - i.half); from = i.phi + i.half;
    plan.push(at(i.phi - i.half, R));
    const f = new Front(b, at(i.phi - i.half, R), at(from, R)), m = f.len / 2, w = i.w - 0.14;
    const h = i.kind === 'door' ? opening(m - w / 2, m + w / 2, 0.68, 2.78) : opening(m - w / 2, m + w / 2, 2.16, 2.8);
    f.wall(rect(0, f.len, 0, EAVE), [h], BRICK, 0, 0.14);
    if (i.kind === 'door') { f.patch(m - w / 2, m + w / 2, h.y0, h.y1, -0.14, DARK); f.box(m - w / 2 - 0.05, m + w / 2 + 0.05, 0, 0.62, 0, 0.35, LEAD); f.box(m - 0.26, m + 0.26, 1.85, 2.5, -0.14, -0.09, WHITE); }
    else f.glaze(h, {frame: DARK, glass: 'glass', depth: 0.14, lights: i.w > 1.2 ? 3 : 2, bar: 0.05}, 0);
    // white boards round the opening
    for (const [a, z, y0, y1] of [[m - i.w / 2, m - w / 2, h.y0 - 0.07, h.y1 + 0.07], [m + w / 2, m + i.w / 2, h.y0 - 0.07, h.y1 + 0.07], [m - w / 2, m + w / 2, h.y1, h.y1 + 0.07], [m - w / 2, m + w / 2, h.y0 - 0.07, h.y0]]) f.box(a, z, y0, y1, 0, 0.05, WHITE);
  }
  plain(from, D1); plan.push(at(D1, R));
  // gutter board on small white brackets, and a soldier course at the foot
  band(b, D0, D1, 46, R - 0.04, 0.32, 3.2, 3.46, WHITE); band(b, D0, D1, 46, R - 0.04, 0.09, 0, 0.2, LEAD);
  for (const phi of PIPES) { const f = new Front(b, at(phi - 2, R), at(phi + 2, R)); f.column(f.len / 2, 0.1, 0, 3.1, 0.06, LEAD); f.box(f.len / 2 - 0.13, f.len / 2 + 0.13, 2.85, 3.2, 0, 0.24, LEAD); }
  return plan;
}

/** A flat roof with a hole where the storey above stands, sharing both outlines. */
function terrace(b: BuildingTools, ring: P2[], hole: P2[], y: number) {
  const v = (r: P2[]) => r.map(p => new T.Vector2(p[0], -p[1])), s = new T.Shape(v(ring)); s.holes = [new T.Path(v(hole))];
  b.add(new T.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, y, 0), SLATE);
}
const polygon = (n: number, r: number, turn: number): P2[] => Array.from({length: n}, (_, k) => at(turn + 360 * k / n, r));

/** A square-edged band round part of a circle, `out` proud of radius r. */
function band(b: BuildingTools, p0: number, p1: number, n: number, r: number, out: number, y0: number, y1: number, c: Col) {
  const s = (p1 - p0) / n, inset = out * Math.tan(s * Math.PI / 360);
  for (let k = 0; k < n; k++) {
    const f = new Front(b, at(p0 + s * k, r + out), at(p0 + s * (k + 1), r + out)), L = f.len;
    f.patch(0, L, y0, y1, 0, c); f.quad([0, y1, 0], [L, y1, 0], [L - inset, y1, -out], [inset, y1, -out], c); f.quad([inset, y0, -out], [L - inset, y0, -out], [L, y0, 0], [0, y0, 0], c); f.quad([L - inset, y0, -out], [inset, y0, -out], [inset, y1, -out], [L - inset, y1, -out], c);
  }
}

function entrance(b: BuildingTools) {
  const F = new Front(b, [X0, FZ], [X1, FZ]), L = F.len, door = [opening(0.8, 2.5, 0.22, 2.72), opening(7.75, 9.45, 0.22, 2.72)], win = opening(3.9, 6.35, 1.35, 2.6);
  F.wall(rect(0, L, 0, EAVE), [...door, win], BRICK, 0, 0.2);
  // sides back to the drum
  for (const [p, q] of [[[-4.95, 7.27], [X0, FZ]], [[X1, FZ], [4.72, 7.27]]] as [P2, P2][]) { const f = new Front(b, p, q); f.patch(0, f.len, 0, EAVE, 0, BRICK); }
  // open porches: floor, soffit, cheeks, a double door at the back and the opened gate leaves
  for (const h of door) {
    const [t0, t1] = [h.t - h.w / 2, h.t + h.w / 2], d = -0.95;
    F.quad([t0, 0.22, -0.2], [t1, 0.22, -0.2], [t1, 0.22, d], [t0, 0.22, d], LEAD); F.quad([t0, 2.72, d], [t1, 2.72, d], [t1, 2.72, -0.2], [t0, 2.72, -0.2], WHITE);
    F.quad([t0, 0.22, -0.2], [t0, 0.22, d], [t0, 2.72, d], [t0, 2.72, -0.2], BRICK); F.quad([t1, 0.22, d], [t1, 0.22, -0.2], [t1, 2.72, -0.2], [t1, 2.72, d], BRICK);
    F.patch(t0, t1, 0.22, 2.72, d, 'bronze'); for (const t of [t0 + 0.28, h.t + 0.14]) { F.patch(t, t + 0.42, 1.1, 2.4, d + 0.05, 'glass'); } F.patch(h.t - 0.03, h.t + 0.03, 0.22, 2.72, d + 0.06, DARK);
    F.box(t0 - 0.12, t1 + 0.12, 0, 0.12, 0, 0.34, LEAD); F.box(t0 - 0.05, t1 + 0.05, 2.72, 2.86, 0, 0.05, 'ochre');
    for (const t of [t0 - 0.32, t1 + 0.14]) F.slab([[t, 0], [t + 0.18, 0], [t + 0.18, 0.62], [t, 0.62]], 0, 0.22, LEAD);
  }
  F.glaze(win, {frame: WHITE, glass: 'glass', depth: 0.2, lights: 3, bar: 0.09}, 0); F.box(3.82, 6.43, 1.25, 1.35, 0, 0.08, WHITE);
  // red wrought letters on a dark board under the eaves
  F.box(3.75, 6.5, 2.7, 3.08, 0, 0.05, DARK); strokeLetters(F, 'GEMEENTE BADHUIS', 5.12, 2.89, 0.07, 0.24, 'red', 2.6, 0.12);
  // posters and lanterns
  for (const t of [3.16, 7.05]) { F.box(t - 0.25, t + 0.25, 1.15, 1.85, 0, 0.05, 'gold'); F.patch(t - 0.19, t + 0.19, 1.22, 1.78, 0.09, 'blue'); }
  for (const t of [0.42, 2.72, 7.5, 9.8]) { F.box(t - 0.03, t + 0.03, 2.9, 2.96, 0, 0.26, DARK); solidBox(F, t - 0.1, t + 0.1, 2.58, 2.9, 0.12, 0.32, 'gold'); solidBox(F, t - 0.13, t + 0.13, 2.9, 2.98, 0.09, 0.35, DARK); }
  // eaves board round the front and its ends
  F.box(-0.25, L + 0.25, 3.2, 3.46, 0, 0.28, WHITE);
  for (const [p, q] of [[[-5.05, 7.0], [X0, FZ]], [[X1, FZ], [4.8, 7.0]]] as [P2, P2][]) { const f = new Front(b, p, q); f.box(0, f.len, 3.2, 3.46, 0, 0.25, WHITE); }
  // shrubs under the window
  for (const [t, r, h] of [[5.2, 0.5, 0.75], [5.95, 0.6, 1.0], [6.6, 0.42, 0.7], [3.55, 0.3, 1.5]]) F.put(new T.SphereGeometry(1, 8, 6).scale(r, h * 0.6, 0.35).translate(t, h * 0.5, 0.38), 'green');
}

/** A many-sided wall: one Front per side, vertices at `turn` + k * 360 / n. */
function sides(b: BuildingTools, n: number, r: number, turn: number, draw: (f: Front, k: number) => void) {
  for (let k = 0; k < n; k++) draw(new Front(b, at(turn + 360 * k / n, r), at(turn + 360 * (k + 1) / n, r)), k);
}

function upper(b: BuildingTools) {
  // lower ring: sixteen sides, two windows a side; the four beside the axis have a wide and a narrow one
  sides(b, 16, 6.86, 0, (f, k) => {
    const L = f.len, m = L / 2, wide = [-0.92, 0.36] as P2, slim = [0.62, 0.98] as P2, flip = (q: P2): P2 => [-q[1], -q[0]];
    const pair: P2[] = k === 1 || k === 15 ? [wide, slim] : k === 0 || k === 14 ? [flip(slim), flip(wide)] : [[-1.03, -0.06], [0.06, 1.03]];
    const holes = pair.map(q => opening(m + q[0], m + q[1], 3.74, 4.28));
    f.wall(rect(0, L, EAVE, RING), holes, BOARD, 0, 0.12); for (const h of holes) f.glaze(h, {frame: DARK, glass: 'glass', depth: 0.12, lights: h.w > 0.5 ? 2 : 1, bar: 0.05}, 0);
    f.box(-0.03, L + 0.03, 4.5, 4.76, 0, 0.16, BOARD); f.box(-0.09, 0.09, EAVE, 4.5, 0, 0.05, k % 2 ? LEAD : WHITE);
  });
  terrace(b, polygon(16, 6.86, 0), polygon(8, 4.75, 22.5), RING);
  // upper ring under the slate cap
  sides(b, 8, 4.75, 22.5, f => {
    const m = f.len / 2, holes = [-0.86, 0.86].map(s => opening(m + s - 0.62, m + s + 0.62, 4.98, 5.44));
    f.wall(rect(0, f.len, RING, 5.62), holes, BOARD, 0, 0.12); for (const h of holes) f.glaze(h, {frame: DARK, glass: 'glass', depth: 0.12, lights: 2, bar: 0.05}, 0);
    f.box(m - 0.05, m + 0.05, RING, 5.55, 0, 0.05, WHITE);
  });
  const ring = (r0: number, y0: number, r1: number, y1: number, c: Col, n = 8, turn = 22.5) => { for (let k = 0; k < n; k++) { const p = [at(turn + 360 * k / n, r0), at(turn + 360 * (k + 1) / n, r0), at(turn + 360 * (k + 1) / n, r1), at(turn + 360 * k / n, r1)], y = [y0, y0, y1, y1], q = p.map((v, i) => new T.Vector3(v[0], y[i], v[1])); const g = new T.BufferGeometry().setFromPoints([q[0], q[1], q[2], q[0], q[2], q[3]]); g.computeVertexNormals(); b.add(g, c); } };
  ring(4.75, 5.62, 5.05, 5.56, WHITE); ring(5.05, 5.56, 5.05, 5.64, WHITE); ring(5.05, 5.64, 4.62, 7.5, SLATE); ring(4.62, 7.5, 4.68, 7.56, LEAD); ring(4.68, 7.56, 0.7, 9.4, SLATE);
  // chimney
  ring(0.7, 9.2, 0.7, 11.2, BRICK); ring(0.7, 11.2, 0.82, 11.2, LEAD); ring(0.82, 11.2, 0.82, 11.42, LEAD); deck(b, polygon(8, 0.82, 22.5), 11.42, LEAD);
  // half-round dormer over the entrance
  const half = 4.62 * Math.sin(Math.PI / 8), z = CZ + 4.62 * Math.cos(Math.PI / 8) - 0.1, D = new Front(b, [CX - half, z], [CX + half, z]), r = 0.62;
  const arc = (q: number): P2[] => Array.from({length: 9}, (_, k) => { const a = Math.PI * k / 8; return [half + q * Math.cos(a), 7.52 + q * Math.sin(a)]; });
  D.slab(arc(r), -1.35, 0, WHITE, [arc(r - 0.1).map(p => [p[0], Math.max(7.58, p[1])] as P2)]); D.face(arc(r - 0.1).map(p => [p[0], Math.max(7.58, p[1])] as P2), [], -0.1, 'glass');
  for (const a of [45, 90, 135]) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), n = 0.02; D.face([[half - s * n, 7.58 + c * n], [half + s * n, 7.58 - c * n], [half + c * (r - 0.1) + s * n, 7.52 + s * (r - 0.1) - c * n], [half + c * (r - 0.1) - s * n, 7.52 + s * (r - 0.1) + c * n]], [], -0.06, WHITE); }
}

/** The sloping cellar hatch against the west side. */
function hatch(b: BuildingTools) {
  const phi = 88.5, f = new Front(b, at(phi - 5, R - 0.05), at(phi + 5, R - 0.05)), m = f.len / 2, [t0, t1] = [m - 0.8, m + 0.8], o = 2.1;
  f.tris([[t0, 0, 0], [t0, 0, o], [t0, 0.12, o], [t0, 0, 0], [t0, 0.12, o], [t0, 1, 0]], LEAD); f.tris([[t1, 0, o], [t1, 0, 0], [t1, 1, 0], [t1, 0, o], [t1, 1, 0], [t1, 0.12, o]], LEAD);
  f.patch(t0, t1, 0, 0.12, o, LEAD); f.quad([t0, 0.12, o], [t1, 0.12, o], [t1, 1, 0], [t0, 1, 0], LEAD);
  const up = (t: number, k: number): [number, number, number] => [t, 0.12 + 0.88 * k + 0.05, o * (1 - k) + 0.02];
  for (const [a, z] of [[t0 + 0.14, m - 0.03], [m + 0.03, t1 - 0.14]]) f.quad(up(a, 0.06), up(z, 0.06), up(z, 0.94), up(a, 0.94), WHITE);
}

export function buildBadhuistheater(b: BuildingTools) {
  const plan = drum(b); entrance(b);
  terrace(b, [...plan, [-4.95, 7.27], [X0, FZ], [X1, FZ], [4.72, 7.27]], polygon(16, 6.86, 0), EAVE);
  upper(b); hatch(b);
}
