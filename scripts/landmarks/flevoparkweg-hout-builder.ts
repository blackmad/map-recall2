/**
 * The timber flats at Flevoparkweg 74-114 (pand 0363100012090775, BAG 2002): two wings with a shallow kink, dark weathered boards over a brick ground
 * floor, a row of tall windows under the roof edge, white rain pipes per house, an open glazed stair between the wings, and on the
 * dyke side a lean-to roof over a terrace.
 *
 * Plan and roof heights: BAG and 3DBAG. Fronts laid flat with front-photo.ts on city panoramas (CC BY 4.0): water side
 * TMX7316010203-001907_pano_0003_000441, dyke side TMX7316010203-001207_pano_0000_001278, ends of May 2019 and September 2021; both wings
 * and the stair recording_2025-09-26_13-32-36_00035 and _00040. The lower floors on the dyke side stand behind the dyke and trees:
 * they repeat the visible storey.
 */
import type {BuildingTools} from './cultural-builders';
import {face, flushFaces, opening, pipe, planFrame, resetFaces, slab, type Col, type Face, type P2} from './modern-front-kit';
import {boardFace, boardedWall, casing, solid} from './timber-front-kit';

const BOARDS: Col[] = ['greyBrick', 'bronze', 'ochre'], BASE = 2.3, EDGE = 9.4, ROOF = 11.75, RIDGE = 12.75, EAVE = 11.6, STRIP = 8.8, DEPTH = 10.75;
type Wing = {a: P2; c: P2; /** rain pipes, one a house, from the viewer's left of the water front */ pitch: number[]; seed: number; /** the outer end is at the viewer's left of the water front */ outerLeft: boolean};

function win(b: BuildingTools, F: Face, t: number, y: number, w: number, h: number, colsAt?: number[], bars?: number[]) {
  opening(b, F, t, y, w, h, {depth: 0.12, frame: 'frame', edge: 0.07, bar: 0.08, ...(colsAt ? {colsAt} : {}), ...(bars ? {bars} : {}), sill: false});
  casing(b, F, t, y, w, h, 'frame', 0.07, 0.1);
}

function wing(b: BuildingTools, w: Wing) {
  const L = Math.hypot(w.c[0] - w.a[0], w.c[1] - w.a[1]), U: P2 = [(w.c[0] - w.a[0]) / L, (w.c[1] - w.a[1]) / L], G = planFrame(w.a, U, [U[1], -U[0]]);
  const out = w.outerLeft ? [1.25, L] : [0, L - 1.25], mid = 5.2;           // the top storey stands back 1.25 m from the outer end
  const boards = (F: Face, k: number, topAt?: (t: number) => number) => boardedWall(b, F, {tones: BOARDS, seed: w.seed + k, course: 0.42, ...(topAt ? {topAt} : {})});
  resetFaces();
  const R: P2[] = [[0, 0], [L, 0], [L, DEPTH], [0, DEPTH]];
  const base = R.map((p, i) => face(G.fr(p, R[(i + 1) % 4]), 0, BASE, 'brick'));
  const up = R.map((p, i) => boardFace(G.fr(p, R[(i + 1) % 4]), BASE, i ? STRIP : EDGE, BOARDS[0]));
  // water side, house by house: windows from the photographs, mirrored lengths kept
  const cuts = [...w.pitch, L];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const s = cuts[i], n = cuts[i + 1] - s;
    if (n < 4.5) { win(b, up[0], s + n / 2, 3.85, 0.6, 0.6); continue; }
    const wide = i < cuts.length - 3;
    win(b, up[0], s + 1.75, 3.7, 1.5, 1.05, [1.0]); if (wide) win(b, up[0], s + 4.05, 3.7, 1.5, 1.05, [0.55]);
    if (wide) win(b, up[0], s + 2.9, 6.55, 3.25, 1.05, [1.1, 2.2]); else { win(b, up[0], s + 1.75, 6.55, 1.5, 1.05, [1.0]); win(b, up[0], s + 4.25, 7.25, 0.65, 0.6); win(b, up[0], s + 4.25, 4.5, 0.65, 0.6); }
    opening(b, base[0], s + (i % 2 ? 3.6 : 1.85), 0.06, 0.95, 2.05, {depth: 0.14, frame: 'frame', back: 'blue', edge: 0.07});
    win(b, base[0], s + (i % 2 ? 1.75 : 4.05), 0.85, 1.4, 1.1, [0.95]);
  }
  for (const p of w.pitch) pipe(b, up[0], p, BASE, EDGE + 0.1, 'stone');
  // dyke side: the storey seen over the dyke, repeated below
  for (let t = 1.9, k = 0; t < L - 1.6; t += 2.9, k++) for (const y of [3.75, 6.6]) win(b, up[2], t, y, k % 3 ? 1.6 : 2.4, 1.1, k % 3 ? [0.55] : [0.8, 1.6]);
  for (let t = 1.9; t < L - 1.6; t += 2.9) win(b, base[2], t, 0.85, 1.4, 1.1, [0.9]);
  for (let t = 5.8; t < L - 1; t += 5.8) pipe(b, up[2], t, BASE, STRIP, 'stone');
  // the outer end: a double, a small and a single window on each storey
  const e = w.outerLeft ? 3 : 1, at = (t: number) => (w.outerLeft ? t : DEPTH - t);
  for (const y of [3.7, 6.5]) { win(b, up[e], at(2.6), y, 1.4, 1.1, [0.45]); win(b, up[e], at(4.75), y + 0.55, 0.65, 0.55); win(b, up[e], at(7.8), y, 1.15, 1.1); }
  win(b, base[e], at(2.7), 0.8, 0.85, 1.1); win(b, base[e], at(6.9), 0.8, 0.85, 1.1);
  up.forEach((F, i) => boards(F, i + 1));
  flushFaces(b);
  G.capDown(b, R, 0, 'brick'); G.capUp(b, R, STRIP, 'slate');
  slab(b, base[0].f, L / 2, BASE - 0.08, L, 0.14, 0.1, 'concrete');

  // top storey towards the water: windows side by side under a grey roof edge
  resetFaces();
  const q: P2[] = [[out[0], 0.02], [out[1], 0.02], [out[1], mid], [out[0], mid]], T = q.map((p, i) => face(G.fr(p, q[(i + 1) % 4]), i ? STRIP : EDGE, ROOF, i % 2 ? BOARDS[0] : 'concrete')), t0 = T[0].len;
  const tc = [0, ...w.pitch.map(p => p - out[0]).filter(p => p > 1 && p < t0 - 1), t0];
  for (let i = 0; i + 1 < tc.length; i++) { const m = tc[i + 1] - tc[i]; opening(b, T[0], (tc[i] + tc[i + 1]) / 2, EDGE + 0.12, m - 0.3, 1.5, {depth: 0.12, frame: 'frame', edge: 0.08, bar: 0.09, cols: Math.max(1, Math.round(m / 0.95))}); }
  flushFaces(b);
  // the lap of wall between the lower block's roof and the windows' sill
  slab(b, T[0].f, t0 / 2, EDGE - 0.06, t0, 0.12, 0.08, 'stone', -0.02);
  G.capUp(b, q, ROOF, 'slate'); G.capDown(b, q, STRIP + 0.01, 'concrete');
  slab(b, T[0].f, t0 / 2, ROOF - 0.52, t0 + 0.3, 0.58, 0.28, 'concrete', -0.05);

  // and towards the dyke: glazed terrace doors under the lean-to roof
  resetFaces();
  const back = DEPTH - 1.5, s: P2[] = [[out[0], mid + 0.02], [out[1], mid + 0.02], [out[1], back], [out[0], back]], rise = (v: number) => RIDGE - 0.12 + (v - mid) * (EAVE - RIDGE) / (DEPTH - mid);
  const D = face(G.fr(s[2], s[3]), STRIP, rise(back), 'stone');
  for (let t = 1.6, k = 0; t < D.len - 1.2; t += 2.9, k++) opening(b, D, t, STRIP + 0.1, 2.4, 2.1, {depth: 0.1, frame: 'frame', edge: 0.08, bar: 0.09, cols: k % 3 ? 2 : 3});
  flushFaces(b);
  for (const [p, r, falls] of [[s[1], s[2], true], [s[3], s[0], false]] as [P2, P2, boolean][]) { const F = boardFace(G.fr(p, r), STRIP, rise(mid), BOARDS[0]); boards(F, falls ? 7 : 8, t => rise(falls ? mid + t : back - t)); }
  const N3 = (u: number, v: number, y: number): [number, number, number] => { const a = G.A(u, v); return [a[0], y, a[1]]; };
  const roof = (y: number) => [N3(out[0] - 0.15, mid - 0.1, RIDGE - 0.12 + y), N3(out[1] + 0.15, mid - 0.1, RIDGE - 0.12 + y), N3(out[1] + 0.15, DEPTH + 0.1, EAVE - 0.12 + y), N3(out[0] - 0.15, DEPTH + 0.1, EAVE - 0.12 + y)];
  solid(b, roof(0), roof(0.14), 'slate');
  // parapet of the terrace, vents on the ridge
  slab(b, up[2].f, L / 2, STRIP, L, 0.55, 0.12, 'bronze', -0.12);
  for (let t = out[0] + 4; t < out[1] - 1; t += 5.8) G.prism(b, [[t, mid + 0.3], [t + 0.95, mid + 0.3], [t + 0.95, mid + 0.9], [t, mid + 0.9]], RIDGE - 0.35, RIDGE + 0.75, 'concrete', 'concrete');
}

export function buildFlevoparkwegHout(b: BuildingTools) {
  wing(b, {a: [34.57, -6.22], c: [2.25, -4.27], pitch: [1.6, 7.3, 13.0, 18.75, 24.5, 30.2], seed: 11, outerLeft: true});
  wing(b, {a: [-1.32, -4.99], c: [-30.87, -7.08], pitch: [0.6, 6.3, 12.0, 17.75, 23.5], seed: 23, outerLeft: false});
  // open stair between the wings: glass both sides, a yellow roof edge
  const J: P2[] = [[-2.0, -5.72], [2.95, -5.72], [2.2, 3.4], [-1.32, 3.6]], G = planFrame([0, 0], [1, 0], [0, -1]);
  resetFaces();
  const F = J.map((p, i) => face(G.fr(p, J[(i + 1) % 4]), 0, 11.45, 'concrete'));
  for (const f of [F[0], F[2]]) for (let k = 0; k < 4; k++) for (const t of [0.29, 0.71]) opening(b, f, f.len * t, 0.15 + k * 2.85, f.len * 0.42 - 0.3, 2.3, {depth: 0.2, frame: 'concrete', edge: 0.08, bar: 0.08, cols: 2, bars: [1.0]});
  flushFaces(b);
  G.capUp(b, J, 11.45, 'slate'); G.capDown(b, J, 0, 'concrete');
  for (const f of [F[0], F[2]]) slab(b, f.f, f.len / 2, 11.3, f.len, 0.28, 0.3, 'gold', -0.05);
}
