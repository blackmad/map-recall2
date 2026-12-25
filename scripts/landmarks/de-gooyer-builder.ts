/**
 * De Gooyer, smock mill of 1725 on the square brick foot of 1814, laid out from Gemeente Amsterdam panoramas (CC BY 4.0) straightened on
 * planes through the mill's axis: b_20250130_0915_Track25_Sphere_00014 (south), _00025 (west), b_20250130_0915_Track08_Sphere_00182
 * (north) and b_20250131_0919_Track01_Sphere_00067 (south-west). Gallery height and sail span (26.6 m) from Stadsherstel.
 *
 * The thatched smock stands flat on the four walls of the foot and sweeps out over its corners; the gallery hangs on a crown of white
 * struts. Native metres: x east (84.8 degrees), z south, y up from the pavement.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';
import {backFace, solid} from './shell-front-kit';

type P3 = [number, number, number];
const THATCH = 'greyBrick' as Col;
const HALF = [5.49, 5.52], EAVE = 7.05, RING = 13.6, DECK = 17.8;
/** Smock outline by height: half width across the flat walls, and distance of the corner walls from the axis. */
const SMOCK: [y: number, flat: number, corner: number][] = [[EAVE, 5.68, 7.72], [7.45, 5.6, 7.15], [8.2, 5.5, 6.45], [9.2, 5.4, 5.88], [10.6, 5.3, 5.48], [12, 5.2, 5.25], [RING, 5.1, 5.1], [DECK, 4.35, 4.35], [29.3, 3.2, 3.2]];
const reach = (y: number, corner: boolean) => { const i = Math.max(1, SMOCK.findIndex(s => s[0] >= y)), [a, b] = [SMOCK[i - 1], SMOCK[i]], k = (y - a[0]) / (b[0] - a[0]), j = corner ? 2 : 1; return a[j] + (b[j] - a[j]) * k; };
/** The eight corners of the smock at one height, from the south-east round by the south. */
const ringAt = ([y, h, d]: [number, number, number]): P3[] => { const k = Math.min(h, d * Math.SQRT2 - h); return ([[h, k], [k, h], [-k, h], [-h, k], [-h, -k], [-k, -h], [k, -h], [h, -k]] as P2[]).map(([x, z]) => [x, y, z]); };
const octagon = (flat: number, y: number) => ringAt([y, flat, flat]);

export function buildDeGooyer(_w: number, _d: number, b: BuildingTools): void {
  const mesh = (v: P3[], c: Col) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); b.add(g, c); };
  const band = (lo: P3[], hi: P3[], c: Col) => mesh(lo.flatMap((p, i) => { const j = (i + 1) % lo.length; return [p, hi[i], hi[j], p, hi[j], lo[j]]; }), c);
  const fan = (r: P3[], up: boolean, c: Col) => mesh(r.slice(1, -1).flatMap((p, i) => up ? [r[0], r[i + 2], p] : [r[0], p, r[i + 2]]), c);
  const beam = (p: P3, q: P3, w: number, c: Col, turn = 0, h = w) => {
    const a = new T.Vector3(...p), e = new T.Vector3(...q), l = a.distanceTo(e), g = new T.BoxGeometry(w, l, h); if (turn) g.rotateY(turn);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), e.clone().sub(a).normalize())); g.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); b.add(g, c);
  };

  // --- the brick foot ------------------------------------------------------------------------------------------------------------------
  const [X, Z] = HALF, corners: P2[] = [[-X, Z], [X, Z], [X, -Z], [-X, -Z]];
  const sash = (f: Front, h: Hole, lights: number, rows: number) => { f.glaze(h, {frame: 'white', depth: 0.14, lights, rail: true, transoms: Array.from({length: rows - 1}, (_, i) => h.y0 + (h.y1 - h.y0) * (i + 1) / rows)}); f.box(h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, h.y0 - 0.12, h.y0, 0, 0.1, 'stone'); };
  corners.forEach((p, i) => {
    const f = new Front(b, p, corners[(i + 1) % 4]), c = f.len / 2, side = 'SENW'[i];
    const eyes = side === 'W' ? [-3.7, 0, 3.7].map(d => (r: number): P2[] => Array.from({length: 16}, (_, k) => [c + d + r * Math.cos(k * Math.PI / 8), 4.8 + r * Math.sin(k * Math.PI / 8)])) : [], tall: Hole[] = side === 'W' ? [] : [{t: c, w: 1.35, y0: 4.3, y1: 6.3}];
    const doors: Hole[] = side === 'W' ? [round(c, 1.8, 0.05, 3)] : side === 'N' ? [{t: c, w: 1.3, y0: 0.05, y1: 3.1}] : [];
    f.face(rect(0, f.len, 0, EAVE), [...eyes.map(e => e(0.5)), ...[...tall, ...doors].map(h => outline(h))], 0, 'brick'); for (const h of [...tall, ...doors]) f.rim(outline(h), -0.14, 0, 'brick', true);
    for (const e of eyes) { f.rim(e(0.5), -0.14, 0, 'brick', true); f.face(e(0.5), [], -0.14, 'glass'); f.slab(e(0.5), -0.14, -0.05, 'white', [e(0.4)]); const [x] = e(0)[0]; f.box(x - 0.42, x + 0.42, 4.77, 4.83, -0.14, -0.06, 'white'); f.box(x - 0.03, x + 0.03, 4.38, 5.22, -0.14, -0.07, 'white'); f.slab(e(0.66), 0, 0.04, 'brick', [e(0.5)]); }
    for (const h of tall) sash(f, h, 3, 4);
    for (const h of doors) {
      const spring = h.y1 - (h.rise ?? 0.8); f.glaze(h, {frame: 'white', depth: 0.14, lights: 2, transoms: [spring], rail: true});
      f.slab(rect(h.t - h.w / 2 + 0.1, h.t + h.w / 2 - 0.1, h.y0 + 0.05, spring - 0.08), -0.13, -0.05, 'green'); f.box(h.t - 0.02, h.t + 0.02, h.y0 + 0.1, spring - 0.12, -0.05, -0.02, 'white');
    }
    f.box(0, f.len, 0, 0.35, 0, 0.06, 'brick'); for (const t of [0.5, f.len - 0.5]) f.box(t - 0.36, t + 0.36, 0.35, EAVE, 0, 0.07, 'brick');
  });

  // --- the thatched smock ----------------------------------------------------------------------------------------------------------------
  const rings = SMOCK.map(ringAt);
  rings.slice(1).forEach((r, i) => band(rings[i], r, THATCH)); fan(rings[0], false, THATCH); fan(rings[rings.length - 1], true, THATCH);
  // windows stand upright in the sloping thatch, each in a small box of its own
  const light = (dir: number, off: number, y0: number, w: number, h: number, corner: boolean) => {
    const a = dir * Math.PI / 4, n: P2 = [Math.sin(a), Math.cos(a)], s: P2 = [n[1], -n[0]], o = reach(y0, corner) + 0.12, p = (t: number): P2 => [n[0] * o + s[0] * t, n[1] * o + s[1] * t], f = new Front(b, p(off - w / 2 - 0.1), p(off + w / 2 + 0.1));
    const ring = rect(0, f.len, y0 - 0.1, y0 + h + 0.12), hole: Hole = {t: f.len / 2, w, y0, y1: y0 + h}, back = -(o - reach(y0 + h + 0.12, corner)) - 0.15;
    f.wall(ring, [hole], THATCH, 0, 0.1); f.rim(ring, back, 0, THATCH); backFace(f, ring, back, THATCH);
    f.glaze(hole, {frame: 'white', depth: 0.1, lights: 2, transoms: [y0 + h * 0.5], bar: 0.09, rail: true}); solid(f, -0.12, f.len + 0.12, y0 + h + 0.12, y0 + h + 0.2, back, 0.16, THATCH);
  };
  for (const d of [0, 2, 4, 6]) { light(d, 0, 8.35, 1.05, 1.25, false); for (const s of [-1.12, 1.12]) light(d, s, 11.95, 0.95, 1.2, false); light(d, 0, 22.3, 0.85, 0.95, false); light(d, 0, 15.6, 0.8, 0.95, false); }
  for (const d of [1, 3, 5, 7]) { light(d, 0, 15.6, 0.75, 1, true); light(d, 0, 25.4, 0.65, 0.9, true); }

  // --- the gallery -------------------------------------------------------------------------------------------------------------------------
  const FLAT = 9, foot = octagon(5.3, RING - 0.12), footTop = octagon(5.3, RING + 0.14);
  band(foot, footTop, 'white'); band(footTop, octagon(5, RING + 0.14), 'white'); band(octagon(5, RING - 0.12), foot, 'white'); band(octagon(5, RING + 0.14), octagon(5, RING - 0.12), 'white');
  const deck = octagon(FLAT, DECK), under = octagon(FLAT, DECK - 0.16), hub = octagon(4.2, DECK), hubUnder = octagon(4.2, DECK - 0.16);
  band(deck, hub, 'dark'); band(under, deck, 'dark'); band(hubUnder, under, 'dark');
  const lerp = (p: P3, q: P3, k: number): P3 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
  const top = octagon(FLAT - 0.45, DECK - 0.42), N = 7, rail = octagon(FLAT - 0.06, DECK);
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8, lift = (p: P3, y: number): P3 => [p[0], y, p[2]];
    beam(top[i], top[j], 0.2, 'white');
    for (let k = 0; k < N; k++) {
      const p = lerp(foot[i], foot[j], k / N), q = lerp(top[i], top[j], k / N), l = Math.hypot(q[0], q[2]), w = Math.hypot(p[0], p[2]);
      beam([p[0], RING + 0.1, p[2]], q, 0.16, 'white'); const at = (r: number): P3 => [q[0] * r / l, DECK - 0.24, q[2] * r / l]; beam(at(w * 0.86), at(l + 1), 0.15, 'dark');
    }
    // three rails on posts, the top one white
    for (const [y, w, c] of [[0.42, 0.09, 'dark'], [0.78, 0.09, 'dark'], [1.14, 0.12, 'white']] as [number, number, Col][]) beam(lift(rail[i], DECK + y), lift(rail[j], DECK + y), w, c);
    for (let k = 0; k < 4; k++) { const p = lerp(rail[i], rail[j], k / 4); beam(lift(p, DECK - 0.1), lift(p, DECK + 1.14), 0.1, 'dark'); }
  }

  // --- the cap, turned to the south-west as it stood in January 2025 ------------------------------------------------------------------------
  const YAW = -Math.PI / 4 + 0.09, cy = Math.cos(YAW), sy = Math.sin(YAW), turn = ([x, y, z]: P3): P3 => [x * cy + z * sy, y, z * cy - x * sy], spar = (p: P3, q: P3, w: number, c: Col, h = w) => beam(turn(p), turn(q), w, c, 0, h);
  band(octagon(3.42, 29.05), octagon(3.42, 29.3), 'dark'); fan(octagon(3.42, 29.05), false, 'dark'); fan(octagon(3.42, 29.3), true, 'dark');
  const loop = (y: number, rx: number, front: number, rear: number, n = 16): P3[] => Array.from({length: n}, (_, i) => { const a = 2 * Math.PI * i / n, s = Math.sin(a), c = Math.cos(a); return turn([rx * s, y, c > 0 ? front * c : rear * c]); });
  // the seam is wound like the smock: seen from above, anticlockwise from the front
  const caps: P3[][] = [[29.3, 3.85, 3.95, 4.2], [29.75, 3.9, 4, 4.3], [30.6, 3.62, 3.95, 4.1], [31.7, 3, 3.75, 3.5], [32.8, 2.1, 3.3, 2.7], [33.65, 1.1, 2.5, 1.6], [34, 0.35, 1.5, 0.6]].map(([y, x, f, r]) => loop(y, x, f, r));
  caps.slice(1).forEach((r, i) => band(caps[i], r, i ? THATCH : 'white')); fan(caps[0], false, 'white'); fan(caps[caps.length - 1], true, THATCH);
  // front board under the shaft, and the box at the back of the cap
  const face = new Front(b, ((p: P3): P2 => [p[0], p[2]])(turn([-1.7, 0, 4.1])), ((p: P3): P2 => [p[0], p[2]])(turn([1.7, 0, 4.1])));
  const board: P2[] = [[0, 30], [0.5, 29.45], [2.9, 29.45], [3.4, 30], [3.1, 31.3], [2.4, 32.3], [1, 32.3], [0.3, 31.3]]; face.face(board, [], 0, 'green'); face.rim(board, -1.4, 0, 'green'); backFace(face, board, -1.4, 'green'); face.slab([[0.5, 29.45], [2.9, 29.45], [3.4, 30], [0, 30]], 0, 0.08, 'white');
  { const g = new T.BoxGeometry(2.6, 1.5, 1.2).rotateY(YAW), [x, y, z] = turn([0, 30.9, -3.7]); b.add(g, 'dark', x, y, z); }
  // shaft, cross and sails: lattice on the leading side, boards on the other
  const HUB: P3 = [0, 31.25, 5.5], LEAN = 0.16, PHASE = 0.32;
  spar([0, 30.9, 2.5], [0, 31.32, 5.95], 0.55, 'green');
  for (let k = 0; k < 4; k++) {
    const a = PHASE + k * Math.PI / 2, p = (r: number, l: number, o = 0): P3 => { const u = Math.sin(a) * r + Math.cos(a) * l, v = Math.cos(a) * r - Math.sin(a) * l; return [u, HUB[1] + v, HUB[2] - v * LEAN + o + (k % 2 ? 0.3 : 0)]; };
    spar(p(0, 0), p(13.3, 0), 0.28, 'dark'); spar(p(2.4, 0.95), p(13.2, 0.95), 0.08, 'white'); spar(p(2.4, 1.9), p(13.2, 1.9), 0.08, 'white'); spar(p(2.4, -0.32), p(13.2, -0.32), 0.3, 'dark', 0.06);
    for (let i = 0; i <= 18; i++) { const r = 2.4 + i * 0.6; spar(p(r, 0), p(r, 1.95), 0.07, 'white'); }
  }
  // long and short cross beams, the braces down to the tail, and its winch on the gallery
  spar([-5.6, 30.3, -0.6], [5.6, 30.3, -0.6], 0.32, 'dark'); spar([-3.9, 30, -3.4], [3.9, 30, -3.4], 0.26, 'dark'); spar([0, 31.4, -4.2], [0, DECK + 1, -8.1], 0.34, 'dark');
  for (const s of [-1, 1]) { spar([s * 5.4, 30.3, -0.6], [s * 0.35, DECK + 2, -7.8], 0.2, 'dark'); spar([s * 3.8, 30, -3.4], [s * 0.3, DECK + 3.4, -7.4], 0.18, 'dark'); for (const o of [-0.35, 0.35]) spar([s * 5.4, 30.1, -0.6 + o], [s * 5.4, 30.7, -0.6 + o], 0.1, 'white'); }
  { const g = new T.TorusGeometry(0.75, 0.07, 5, 14).rotateY(Math.PI / 2 + YAW), [x, y, z] = turn([0.35, DECK + 1.2, -8]); b.add(g, 'dark', x, y, z); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4, u = Math.sin(a) * 0.9, v = Math.cos(a) * 0.9; spar([0.35, DECK + 1.2 + v, -8 + u], [0.35, DECK + 1.2 - v, -8 - u], 0.06, 'dark'); } }
}
