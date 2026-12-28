import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {opening, strokeLetters, rect, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit, type P3} from './plain-hall-kit';
import source from './lucaskerk-osdorp-footprints.json';

/**
 * Sint-Lucaskerk, Osdorper Ban 130 (1965), since used as the Ikeda Centre: a flat hall with rows of upright windows under its roof, a copper roof ridge
 * across it, long walls of brick in two shades on either side, and an open concrete bell tower. South, east and west sides are measured on panoramas of
 * 2020 to 2025 laid flat, the roofs on the national height scan. The garden side, the west wing and the small east wing show only in part.
 *
 * Axes: `v` runs 17.8 degrees west of north, `u` along Osdorper Ban; y = 0 is the pavement, 0.6 m below Amsterdam level.
 */
const C = {brick: 'brick', pale: 'greyBrick', edge: 'stone', tower: 'concrete', white: 'white', dark: 'dark', glass: 'glass', copper: 'green', shingle: 'slate', roof: 'pink', steel: 'ochre'} as const;
const LOW = 5.5, TOP = 7.75, W = -14.1, E = 23.9, S = -18.2, N = 3.3;

export function buildLucaskerkOsdorp(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, tri, cut, pane, flat, plain} = hallKit(tools, source.anchorRD, [114718.146, 486134.57], -17.8, C.brick);
  /** Brick in two shades, twelve bands high. */
  const striped = (p: P2, q: P2, y1 = LOW - 0.07) => { const f = wall(p, q), n = Math.round(y1 / 0.45), h = y1 / n; for (let k = 0; k < n; k++) f.face(rect(0, f.len, k * h, (k + 1) * h), [], 0, k % 2 ? C.pale : C.brick); return f; };
  const light = (f: Front, h: Hole, transoms: number[] = [], lights = 1) => pane(f, h, {frame: C.white, glass: C.glass, lights, transoms, bar: 0.07, depth: 0.12});

  // ==== Hall: brick below, a beam, a row of upright windows, a deep roof edge
  for (const side of [1, -1]) {
    const f = side > 0 ? wall([E, S], [E, N]) : wall([W, N], [W, S]), L = f.len, ends = [[0.75, 1.6], [L - 1.6, L - 0.75]].map(([a, z]) => opening(a, z, 0.55, 4.9)), n = 34, w = (L - 0.9) / n, rows = Array.from({length: n}, (_, k) => opening(0.45 + k * w + 0.04, 0.45 + (k + 1) * w - 0.04, 5.62, 7.36));
    cut(f, rect(0, L, 0, 5), ends, C.pale, 0.18); ends.forEach(h => light(f, h, [3.4])); for (const t of [0.4, L - 0.4]) solidBox(f, t - 0.2, t + 0.2, 0, 5, -0.45, 0.22, C.edge); cut(f, rect(0, L, 5, TOP - 0.09), rows, C.edge, 0.2); rows.forEach(h => pane(f, h, {frame: C.dark, glass: C.glass, lights: 1, bar: 0.025, depth: 0.17, rail: false})); solidBox(f, 0, L, 5.02, 5.5, -0.45, 0.3, C.edge);
    solidBox(f, -0.2, L + 0.2, 7.45, TOP, -0.45, 0.3, C.edge); for (const t of [0.06, L - 0.06]) solidBox(f, t - 0.12, t + 0.12, 5.5, 7.45, -0.45, 0.28, C.edge);
  }
  for (const f of [wall([W, S], [E, S]), wall([E, N], [W, N])]) {
    const mid = f.at(0.5, 0)[0], south = Math.abs(mid - at(W + 0.5, S)[0]) < 0.5, x = (u: number) => south ? u - W : E - u; f.wall(rect(0, f.len, 0, TOP - 0.09), [], C.copper); for (let t = 0.6; t < f.len - 0.3; t += 0.6) f.box(t - 0.02, t + 0.02, LOW + 0.03, TOP - 0.1, -0.01, 0.045, C.copper); for (const u of [-0.6, 10.6]) f.box(x(u) - 0.09, x(u) + 0.09, LOW + 0.03, TOP - 0.1, -0.01, 0.07, C.edge); solidBox(f, 0.32, f.len - 0.32, TOP - 0.1, TOP, -0.3, 0.06, C.edge);
  }
  flat([[W, S], [E, S], [E, N], [W, N]], TOP - 0.02, 0.05, C.edge, C.roof, [0, 1, 2, 3]);

  // ==== Copper ridge across the roof, with shingled ends
  {
    const m = 5, half = 4.3, y0 = LOW + 0.02, y1 = 12.9, tip = 0.28, a = S - 0.45, z = N + 0.45, p = (s: number, v: number, y: number): P3 => [m + s, v, y];
    for (const s of [1, -1]) { const q = [p(s * half, a, y0), p(s * half, z, y0), p(s * tip, z, y1), p(s * tip, a, y1)], k = s > 0 ? q : [...q].reverse(); tri([k[0], k[1], k[2]], C.copper); tri([k[0], k[2], k[3]], C.copper); }
    tri([p(tip, a, y1), p(tip, z, y1), p(-tip, z, y1)], C.copper); tri([p(tip, a, y1), p(-tip, z, y1), p(-tip, a, y1)], C.copper); tri([p(half, a, y0), p(-half, z, y0), p(half, z, y0)], C.shingle); tri([p(half, a, y0), p(-half, a, y0), p(-half, z, y0)], C.shingle);
    for (const f of [wall([m - half, a], [m + half, a]), wall([m + half, z], [m - half, z])]) {
      f.wall([[0, y0], [2 * half, y0], [half + tip, y1], [half - tip, y1]], [], C.shingle); const at1 = (y: number) => (y - y0) / (y1 - y0) * (half - tip); for (let y = y0 + 0.55; y < y1 - 0.5; y += 0.55) f.box(at1(y) + 0.12, 2 * half - at1(y) - 0.12, y, y + 0.05, -0.01, 0.05, C.shingle);
      for (const s of [0, 1]) { const x = (t: number) => s ? 2 * half - t : t, q: P2[] = [[x(-0.06), y0], [x(0.14), y0], [x(half - tip + 0.14), y1], [x(half - tip - 0.06), y1]]; f.prism(s ? [...q].reverse() : q, -0.02, 0.09, C.steel); }
    }
    for (let v = a + 1.2; v < z - 0.4; v += 1.2) for (const s of [1, -1]) { const g = new T.BoxGeometry(0.05, Math.hypot(half - tip, y1 - y0) - 0.1, 0.05), c = at(m + s * ((half + tip) / 2 + 0.01), v), r = Math.atan2(half - tip, y1 - y0) * s; g.rotateZ(r).rotateY(17.8 * Math.PI / 180); b.add(g, C.copper, c[0], (y0 + y1) / 2, c[1]); }
  }

  // ==== Long striped walls before and behind the hall, under a flat roof with a white edge
  {
    const front = striped([-16.9, -20], [26.5, -20]), m = 9.1, ring = (x: number, y: number, a: number, q: number, tilt: number) => Array.from({length: 18}, (_, k): P2 => { const g = k * Math.PI / 9, u = a * Math.cos(g), v = q * Math.sin(g); return [x + u * Math.cos(tilt) - v * Math.sin(tilt), y + u * Math.sin(tilt) + v * Math.cos(tilt)]; });
    strokeLetters(front, 'IKEDA CENTRUM VOOR VRIENDSCHAP EN VREDE', m, 2.88, 0.05, 0.25, C.edge, 7.8, 0.09); strokeLetters(front, 'IKEDA FRIENDSHIP AND PEACE CENTER', m, 2.23, 0.05, 0.25, C.edge, 6.4, 0.09); strokeLetters(front, 'SGI', m, 4.1, 0.1, 0.5, C.edge, 0.85, 0.07);
    for (const [x, y, a, q, tilt] of [[0, 0.3, 0.62, 0.3, 0.4], [0, -0.3, 0.62, 0.3, 0.4], [-0.3, 0, 0.5, 0.34, 1.2], [0.3, 0, 0.5, 0.34, 1.2]]) front.slab(ring(m + x, 4.1 + y, a, q, tilt), 0, 0.05, C.edge, [ring(m + x, 4.1 + y, a - 0.045, q - 0.045, tilt)]);
    striped([26.5, -20], [26.5, -18]); plain([26.5, -18], [E, -18], 0, LOW - 0.07); plain([W, -18], [-16.9, -18], 0, LOW - 0.07); striped([-16.9, -18], [-16.9, -20]); flat([[-16.9, -20], [26.5, -20], [26.5, -18], [-16.9, -18]], LOW - 0.04, 0.34, C.edge, C.roof, [], 0.06);
    striped([26.5, 2.6], [26.5, 6.1]); plain([E, 2.6], [26.5, 2.6], 0, LOW - 0.07); striped([26.5, 6.1], [-26.2, 6.1]); striped([-26.2, 6.1], [-26.2, 2.3]); const pier = wall([-26.2, 2.3], [-25.6, 2.3]); pier.wall(rect(0, 0.6, 0, LOW - 0.07), [], C.brick);
    flat([[-26.2, 2.3], [W, 2.3], [W, N - 0.02], [E, N - 0.02], [E, 2.6], [26.5, 2.6], [26.5, 6.1], [-26.2, 6.1]], LOW - 0.04, 0.34, C.edge, C.roof, [1, 2, 3], 0.06);
    // glass front beside and behind the tower
    const f = wall([-25.6, 2.3], [W, 2.3]), x = (u: number) => u + 25.6, tall = [[-25.5, -24.6], [-24.5, -23.6], [-16.5, -15.6], [-15.5, -14.6]].map(([p, q]) => opening(x(p), x(q), 0.45, 5.02)), top = [[-20.9, -19.75], [-19.65, -18.5], [-18.4, -17.25]].map(([p, q]) => opening(x(p), x(q), 3.95, 5.02)), side = opening(x(-20.9), x(-19.2), 0.45, 3.35), doors = opening(x(-19.1), x(-17.25), 0.45, 3.35);
    cut(f, rect(0, f.len, 0, LOW - 0.11), [...tall, ...top, side, doors], C.edge, 0.16); tall.forEach(h => light(f, h, [3.6])); top.forEach(h => light(f, h)); light(f, side); light(f, doors, [2.6], 2); solidBox(f, x(-21), x(-15.2), 3.5, 3.8, -0.02, 2.2, C.steel); solidBox(f, x(-17.05), x(-16.7), 0, 5, -0.02, 0.25, C.edge);
    solidBox(f, x(-21), x(-14.2), 0, 0.42, -0.1, 2.1, C.edge); solidBox(f, x(-19.8), x(-14.6), 0, 0.28, 2.1, 2.45, C.edge); solidBox(f, x(-19.8), x(-14.6), 0, 0.14, 2.45, 2.8, C.edge);
  }

  // ==== Bell tower: two concrete walls with bars between them and three bells
  {
    const f = wall([-23.5, 0.9], [-21.1, 0.9]), H = 16.5, d = -2.4; solidBox(f, 0, 0.5, 0, H, d, 0, C.tower); solidBox(f, 1.9, 2.4, 0, H, d, 0, C.tower); for (const [a, z] of [[15.95, H - 0.02], [14.35, 14.6], [12.3, 12.62], [11.3, 11.5], [10.7, 10.88], [10.15, 10.35], [9, 9.35], [6.15, 6.95]]) solidBox(f, 0.48, 1.92, a, z, d + 0.1, -0.08, C.tower);
    const w = opening(1.2 - 0.7, 1.2 + 0.7, 4.15, 5.1), low = opening(0.75, 1.65, 0.5, 1.4); f.face(rect(0.5, 1.9, 0, 6.2), [rect(0.5 + 0.02, 1.9 - 0.02, 4.15, 5.1), rect(low.t - low.w / 2, low.t + low.w / 2, low.y0, low.y1)], -0.12, C.tower); f.box(0.52, 1.88, 3.7, 3.85, -0.1, 0.06, C.tower); for (const h of [w, low]) { const g = {...h, w: h.w - 0.04}; f.rim(rect(g.t - g.w / 2, g.t + g.w / 2, g.y0, g.y1), -0.2, -0.12, C.tower, true); f.box(g.t - g.w / 2, g.t + g.w / 2, g.y0, g.y1, -0.2, -0.16, C.glass); }
    for (const [y, r] of [[15.2, 0.36], [13.75, 0.34], [12.95, 0.24]] as P2[]) { f.put(new T.CylinderGeometry(r * 0.45, r, r * 1.5, 12).translate(1.2, y, d / 2), C.shingle); f.box(0.45, 1.95, y + r * 0.75, y + r * 0.75 + 0.07, d / 2 - 0.04, d / 2 + 0.04, C.shingle); }
  }

  // ==== Lower wings to the north
  {
    const w = wall([-24.8, 16.5], [-24.8, 6.1]), wide = opening(7.4, 9.7, 1.6, 2.6), small = [1.3, 4.3].map(t => opening(t, t + 1.2, 1.4, 2.6)), Y = 3.9 - 0.07; cut(w, rect(0, w.len, 0, Y), [wide, ...small]); light(w, wide, [], 2); small.forEach(h => light(w, h)); const e = wall([-14, 6.1], [-14, 16.5]), hs = [1, 3.4, 5.8, 8.2].map(t => opening(t, t + 1.4, 0.9, 2.6)); cut(e, rect(0, e.len, 0, Y), hs); hs.forEach(h => light(e, h)); plain([-14, 16.5], [-24.8, 16.5], 0, Y); flat([[-24.8, 6.1], [-14, 6.1], [-14, 16.5], [-24.8, 16.5]], 3.9, 0.3, C.edge, C.roof, [0], 0.06);
    const y = 3.5 - 0.07, k = wall([23.8, 6.1], [23.8, 15.1]), ks = [1.6, 5.2].map(t => opening(t, t + 1.5, 1, 2.5)); cut(k, rect(0, k.len, 0, y), ks); ks.forEach(h => light(k, h)); const q = wall([23.8, 15.1], [13.2, 15.1]), qs = [1.5, 4.8, 7.6].map(t => opening(t, t + 1.5, 1, 2.5)); cut(q, rect(0, q.len, 0, y), qs); qs.forEach(h => light(q, h)); plain([13.2, 15.1], [13.2, 6.1], 0, y); flat([[13.2, 6.1], [23.8, 6.1], [23.8, 15.1], [13.2, 15.1]], 3.5, 0.3, C.edge, C.roof, [0], 0.06);
  }
}
