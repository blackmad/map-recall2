/**
 * The Carrousel casino, Damrak 72 (1938). BAG 0363100012170988.
 *
 * A former cinema-like front between two old houses: cream tiled flanks curve back to three tall bays of dark glass in brass frames, under a
 * great flaring canopy with eight red lamps; CASINO runs down both flanks and up a slanted sign that leans out over the street.
 *
 * Plan: BAG (the recess and the rounded noses are in it); heights: 3DBAG LoD2.2 (ground +1.29 m NAP). Front read from Gemeente Amsterdam
 * panoramas (CC BY 4.0) b_20250108_1349_Track24_Sphere_00135 (square on) and recording_2025-07-03_03-29-47_02544 to _02547.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {letterBoxes} from './figure-kit';
import {Front, rect, roof, type Col, type P2} from './masonry-front-kit';

const WALL = 13.3, GLASS_TOP = 8.8, LIP = 11.0;

export function buildCarrouselCasino(b: BuildingTools) {
  const f = new Front(b, [7.05, 10.15], [13.8, 1.7]), L = f.len, C = L / 2;
  type P3 = [number, number, number];
  /** Upright wall over a plan line of (t, o) points, seen from the side its normal points to (left to right). */
  const sheet = (line: P2[], y0: number, y1: number, c: Col) => { for (let i = 0; i + 1 < line.length; i++) { const [p, q] = [line[i], line[i + 1]]; f.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], c); } };
  const level = (ring: P2[], y: number, c: Col, up = true) => { const s = T.ShapeUtils.triangulateShape(ring.map(p => new T.Vector2(...p)), []), v: P3[] = []; for (const k of s) { const q = k.map(i => [ring[i][0], y, ring[i][1]] as P3), ny = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]); v.push(...((ny > 0) === up ? q : q.reverse())); } f.tris(v, c); };

  // --- the two flanks: rounded noses that curve back to the glass --------------------------------------------------------------------------------
  const nose: P2[] = [[0, -3], [0, -0.32], [0.05, -0.12], [0.18, 0], [0.8, 0], [0.95, -0.1], [1.04, -0.4], [1.12, -1.0], [1.3, -2.35], [1.3, -3]];
  const mirror = (l: P2[]): P2[] => l.map(([t, o]) => [L - t, o] as P2).reverse();
  const grow = (l: P2[], d: number): P2[] => l.map(([t, o], i) => { const p = l[Math.max(0, i - 1)], q = l[Math.min(l.length - 1, i + 1)], h = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [t - (q[1] - p[1]) / h * d, o + (q[0] - p[0]) / h * d] as P2; });
  for (const l of [nose, mirror(nose)]) {
    sheet(l, 0, WALL, 'stone'); level(l, WALL, 'slate'); sheet(grow(l.slice(1, -1), 0.05), 0, 0.42, 'green'); level([...grow(l.slice(1, -1), 0.05), ...l.slice(1, -1).reverse()], 0.42, 'green');
    const line = l.slice(1, -1), g = grow(line, 0.06); sheet(g, 2.52, 2.6, 'red'); level([...g, ...[...line].reverse()], 2.6, 'red'); level([...g, ...[...line].reverse()], 2.52, 'red', false);
    // tile courses, drawn as thin shadow lines
    for (let y = 3.6; y < 13; y += 1.2) { const h = grow(line, 0.03); sheet(h, y, y + 0.03, 'concrete'); }
  }
  for (const t of [0.5, L - 0.5]) {
    [...'CASINO'].forEach((c, i) => { for (const q of letterBoxes(c, 0.46, 0.4, 0.07)) f.put(q.translate(t, 6.1 - i * 0.56, 0.02), 'red'); });
    // the winged brass badge
    f.put(new T.CylinderGeometry(0.17, 0.17, 0.06, 10).rotateX(Math.PI / 2).translate(t, 1.45, 0.02), 'gold'); for (const s of [-1, 1]) { const w: P2[] = [[t + s * 0.12, 1.37], [t + s * 0.29, 1.5], [t + s * 0.29, 1.58], [t + s * 0.12, 1.52]]; f.slab(s > 0 ? w : w.reverse(), 0, 0.05, 'gold'); }
  }

  // --- three bays of glass between slim round columns ----------------------------------------------------------------------------------------------
  const posts: P2[] = [[1.3, -2.35], [1.3 + (L - 2.6) * 0.32, -1.8], [1.3 + (L - 2.6) * 0.68, -1.8], [L - 1.3, -2.35]];
  for (const [t, o] of posts) f.column(t, o, 0, GLASS_TOP + 0.1, 0.17, 'stone', 10);
  for (let i = 0; i < 3; i++) {
    const w = new Front(b, f.at(...posts[i]), f.at(...posts[i + 1])), W = w.len, a = 0.15, e = W - 0.15, bar = 0.05;
    w.face(rect(a, e, 0.06, 7.0), [], -0.06, 'glass'); w.face(rect(a, e, 7.0, GLASS_TOP), [], -0.06, 'glassShop');
    w.box(a, e, 0, 0.1, -0.06, 0.06, 'green');
    for (const y of [2.86, 6.95, GLASS_TOP - 0.1]) w.box(a, e, y, y + 0.1, -0.06, 0.05, 'gold');
    for (const t of [a + bar, W * 0.22, W * 0.78, e - bar]) w.box(t - bar / 2, t + bar / 2, 0.1, GLASS_TOP, -0.06, 0.04, 'gold');
    // doors behind a screen of brass rods
    w.box(W / 2 - 0.04, W / 2 + 0.04, 0.1, 2.86, -0.06, 0.03, 'gold'); for (let t = W * 0.22 + 0.16; t < W * 0.78 - 0.08; t += 0.16) if (Math.abs(t - W / 2) > 0.07) w.box(t - 0.012, t + 0.012, 0.1, 2.86, -0.06, 0.0, 'gold'); w.box(a, e, 1.42, 1.48, -0.06, 0.02, 'gold');
    w.put(new T.CylinderGeometry(0.2, 0.2, 0.06, 10).rotateX(Math.PI / 2).translate(W / 2, 1.75, 0.04), 'gold'); for (const s of [-1, 1]) { const q: P2[] = [[W / 2 + s * 0.14, 1.66], [W / 2 + s * 0.42, 1.82], [W / 2 + s * 0.42, 1.92], [W / 2 + s * 0.14, 1.84]]; w.slab(s > 0 ? q : q.reverse(), -0.02, 0.05, 'gold'); }
    // the curtain of little lights behind the glass
    for (let k = 0; k < 44; k++) { const t = a + 0.12 + (e - a - 0.24) * ((k * 0.6180339) % 1), y = 3.15 + 5.45 * ((k * 0.7548777 + i * 0.31) % 1), r = 0.028; if (Math.abs(y - 7) < 0.12) continue; w.face([[t - r, y], [t, y - r], [t + r, y], [t, y + r]], [], -0.03, 'gold'); }
  }

  // --- the canopy: up from the glass, out over the pavement ---------------------------------------------------------------------------------------------
  const N = 14, inner = (u: number): P2 => { const t = 1.3 + (L - 2.6) * u; return [t, -2.35 + 0.72 * (1 - (2 * u - 1) ** 2) + 0.14]; };
  const outer = (u: number): P2 => { const v = 2 * u - 1, t = C + v * (C - 0.42), k = Math.abs(v); return [t, k > 0.86 ? 0.05 + (1 - k) / 0.14 * 0.55 : 0.6 + 0.55 * (1 - (k / 0.86) ** 2)]; };
  const us = [...Array.from({length: N + 1}, (_, i) => i / N), 0.07, 0.93].sort((p, q) => p - q);
  const belly = (u: number, k: number): P3 => { const p = inner(u), q = outer(u), g = k * Math.PI / 2, m = 1 - Math.cos(g); return [p[0] + (q[0] - p[0]) * m, GLASS_TOP + 0.55 + (LIP - GLASS_TOP - 0.55) * Math.sin(g), p[1] + (q[1] - p[1]) * m]; };
  const innerLine = us.map(inner), lip = us.map(outer);
  sheet(innerLine, GLASS_TOP, GLASS_TOP + 0.55, 'concrete'); { const g = grow(innerLine, 0.1); sheet(g, GLASS_TOP + 0.18, GLASS_TOP + 0.4, 'concrete'); level([...g, ...[...innerLine].reverse()], GLASS_TOP + 0.4, 'concrete'); level([...g, ...[...innerLine].reverse()], GLASS_TOP + 0.18, 'concrete', false); }
  level([...innerLine, ...[...posts].reverse()], GLASS_TOP, 'concrete', false);
  for (let i = 0; i + 1 < us.length; i++) for (let k = 0; k < 7; k++) { const p = belly(us[i], k / 7), q = belly(us[i + 1], k / 7), r = belly(us[i + 1], (k + 1) / 7), s = belly(us[i], (k + 1) / 7); f.quad(p, q, r, s, 'concrete'); }
  sheet(lip, LIP, LIP + 0.75, 'concrete');
  const trim = grow(lip, 0.05); for (const y of [LIP, LIP + 0.68]) { sheet(trim, y, y + 0.09, 'green'); level([...trim, ...[...lip].reverse()], y + 0.09, 'green'); level([...trim, ...[...lip].reverse()], y, 'green', false); }
  level([...lip, [L - 0.42, -0.6], [0.42, -0.6]], LIP + 0.75, 'slate');
  // the shallow second step on top of it
  { const mid = us.filter(u => u > 0.12 && u < 0.88).map(u => { const [t, o] = outer(u); return [t, o - 0.55] as P2; }), ring: P2[] = [...mid, [mid[mid.length - 1][0], -0.6], [mid[0][0], -0.6]]; sheet(ring, LIP + 0.75, LIP + 1.05, 'concrete'); sheet([ring[ring.length - 1], ring[0]], LIP + 0.75, LIP + 1.05, 'concrete'); level(ring, LIP + 1.05, 'slate'); }
  // eight red lamps under the canopy
  for (let i = 0; i < 8; i++) { const u = 0.14 + 0.72 * i / 7, [t, y, o] = belly(u, 0.8); f.put(new T.CylinderGeometry(0.21, 0.17, 0.22, 12).translate(t, y - 0.02, o), 'red'); }

  // --- the wall over it, its curved cornice, the pole -------------------------------------------------------------------------------------------------------
  const head: P2[] = Array.from({length: 11}, (_, i) => { const u = i / 10; return [0.9 + (L - 1.8) * u, -0.25 - 0.35 * (1 - (2 * u - 1) ** 2)] as P2; });
  sheet(head, LIP, WALL, 'stone'); level([[0.9, -3], ...head, [L - 0.9, -3]].reverse() as P2[], WALL, 'slate');
  { const line: P2[] = [[-0.02, -0.4], [0.05, -0.12], [0.18, 0], ...head.map(([t, o]) => [t, o + 0.05] as P2), [L - 0.18, 0], [L - 0.05, -0.12], [L + 0.02, -0.4]], g = grow(line, 0.22); sheet(g, WALL - 0.12, WALL + 0.12, 'concrete'); level([...g, ...[...line].reverse()], WALL + 0.12, 'concrete'); level([...g, ...[...line].reverse()], WALL - 0.12, 'concrete', false); sheet([...line].reverse(), WALL - 0.02, WALL + 0.12, 'concrete'); }
  f.column(C + 1.0, -1.4, WALL, WALL + 4.2, 0.045, 'concrete', 6);

  // --- the slanted sign: a black arrow edged in red neon, leaning out over the street -----------------------------------------------------------------------------
  {
    const at = f.at(C, 0), out = f.at(C, 1), s = new Front(b, at, out), len = 5.1, tilt = 0.72, from: P2 = [-1.35, WALL + 0.35];
    // u along the sign (up and outwards), v across it; s.a..s.e points out of the wall, its own `o` faces the south side
    const q = (u: number, v: number): P2 => [from[0] + u * Math.cos(tilt) - v * Math.sin(tilt), from[1] + u * Math.sin(tilt) + v * Math.cos(tilt)];
    const arrow: P2[] = [q(0, 0), q(0.5, -0.72), q(0.5, -0.45), q(len, -0.45), q(len - 0.4, 0), q(len, 0.45), q(0.5, 0.45), q(0.5, 0.72)];
    s.slab(arrow, -0.17, 0.17, 'green'); s.face([...arrow].reverse().map(p => p), [], -0.17, 'green');
    for (let i = 0; i < arrow.length; i++) { const p = arrow[i], r = arrow[(i + 1) % arrow.length], l = Math.hypot(r[0] - p[0], r[1] - p[1]); s.put(new T.BoxGeometry(l + 0.06, 0.07, 0.42).rotateZ(Math.atan2(r[1] - p[1], r[0] - p[0])).translate((p[0] + r[0]) / 2, (p[1] + r[1]) / 2, 0), 'red'); }
    for (const side of [1, -1]) for (const g of letterBoxes('CASINO', 0.6, 3.6, 0.06)) { const c = q(2.6, 0); g.translate(0, 0, 0.16); if (side < 0) g.rotateY(Math.PI); s.put(g.rotateZ(tilt * 1).translate(c[0], c[1], 0), 'gold'); }
    for (const u of [0.9, 2.1]) { const p = q(u, -0.4); s.box(p[0] - 0.05, p[0] + 0.05, WALL - 0.02, p[1], -0.06, 0.06, 'green'); }
  }

  // --- the building behind: old plot depth, plain brick, a higher hall at the back ----------------------------------------------------------------------------------
  const S = f.at(0, -3), E = f.at(L, -3), low: P2[] = [S, E, [3.0, -4.27], [-0.43, -6.71], [-4.45, -9.55], [-13.7, -14.36], [-5.4, 3.55]], high: P2[] = [[-5.4, 3.55], [-13.7, -14.36], [-24.36, -19.9], [-35.28, -8.89], [-16.43, 2.04], [-11.78, 4.73], [-9.38, 1.22]];
  const walls = (r: P2[], y0: number, y1: number, skip: number[] = []) => r.forEach((p, i) => { if (skip.includes(i)) return; const w = new Front(b, p, r[(i + 1) % r.length]); w.face(rect(0, w.len, y0, y1), [], 0, 'brick'); });
  walls(low, 0, WALL, [5]); roof(b, low.map(([x, z]) => [x, WALL, z]), 'slate'); walls(high, 0, 16.6, [0]); { const w = new Front(b, high[0], high[1]); w.face(rect(0, w.len, 0, 16.6), [], 0, 'brick'); }
  const v = T.ShapeUtils.triangulateShape(high.map(p => new T.Vector2(...p)), []); for (const k of v) roof(b, k.map(i => [high[i][0], 16.6, high[i][1]] as P3), 'slate');

  // --- the back on the alley off the Nieuwendijk: plaster below, a flat canopy, yellow brick and a few steel windows above (b_20250120_0926_Track02_Sphere_00010)
  const r = new Front(b, high[2], high[3]), R = r.len;
  r.box(0, R, 0, 3.15, 0, 0.12, 'stone'); r.box(0, R, 3.15, 3.3, 0, 0.3, 'concrete'); r.box(0, R, 4.1, 4.45, 0, 0.9, 'concrete');
  const poster = { t: R * 0.44, w: 4.4, y0: 0.95, y1: 2.95 }; r.box(poster.t - 2.25, poster.t + 2.25, poster.y0 - 0.05, poster.y1 + 0.05, 0.12, 0.2, 'green'); r.face(rect(poster.t - 2.1, poster.t + 2.1, poster.y0 + 0.1, poster.y1 - 0.1), [], 0.26, 'red'); for (const g of letterBoxes('CASINO', 0.6, 3, 0.05)) r.put(g.translate(poster.t, 1.95, 0.25), 'gold');
  for (const y of [5.1, 8.2, 11.3]) for (const t of [R - 2.0]) { r.box(t - 1.1, t + 1.1, y, y + 1.7, 0, 0.05, 'glassShop'); for (const x of [-1.1, 0, 1.1]) r.box(t + x - 0.05, t + x + 0.05, y, y + 1.7, 0, 0.1, 'green'); for (const v of [0, 0.85, 1.7]) r.box(t - 1.15, t + 1.15, y + v - 0.04, y + v + 0.04, 0, 0.1, 'green'); }
  r.box(0, R, 16.3, 16.7, 0, 0.16, 'concrete');
}
