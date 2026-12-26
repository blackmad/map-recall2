import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {opening, rect, solidBox, strokeLetters, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './kraaiennest-120-footprints.json';

/**
 * Kraaiennest 120-123 (2001): church rooms and a nursery beside the metro viaduct. One long building with a rounded north end: brick with upright ribs,
 * a strip of glass and a heavy concrete band on the street side, glass bays and a barred yard on the metro side. All sides are measured on
 * panoramas of 2020 to 2025 laid flat, the roofs on the national height scan. The walls round the yard are only partly on photos.
 *
 * Axes: `v` runs 29 degrees west of north; y = 0 is the path on the metro side, 2.9 m below Amsterdam level. The street side lies 0.4 m higher.
 */
const C = {brick: 'brick', band: 'concrete', post: 'slate', white: 'white', dark: 'dark', glass: 'glass', roof: 'pink', upper: 'stone', grey: 'greyBrick', board: 'gold', letters: 'red', door: 'bronze'} as const;
const W = -12.2, E = 10.9, S = -61.9, HIGH = 5.72, BAND = 1.1, STRIP = 0.62;
/** Top of the roof band: rises from the metro side to the street, and climbs to one level round the north end. */
const top = (u: number, v: number) => v > 4.7 && u > -9.4 ? HIGH : Math.min(HIGH, 4.35 + (u - W) * (HIGH - 4.35) / (E - W) + Math.max(0, v - 3) * 0.128);

export function buildKraaiennest120(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, cut, pane, sheet} = hallKit(tools, source.anchorRD, [127255.469, 480993.634], -29, C.brick);
  /** Concrete band over the wall from p to q, `e` longer at either end to close the corners. */
  const band = (p: P2, q: P2, e0 = 0.13, e1 = 0.13) => { const f = wall(p, q), a = top(...p), z = top(...q), k = (z - a) / f.len, y = (t: number) => a + k * t; f.prism([[-e0, y(-e0) - BAND], [f.len + e1, y(f.len + e1) - BAND], [f.len + e1, y(f.len + e1)], [-e0, y(-e0)]], -0.3, 0.14, C.band); for (let t = 3.9; t < f.len - 1; t += 3.9) f.box(t - 0.015, t + 0.015, y(t) - BAND + 0.03, y(t) - 0.03, 0.1, 0.143, C.post); };
  /** Wall from p to q: `y` is the height just under the band, `edge` the whole outline up to the roof. */
  const under = (p: P2, q: P2) => { const f = wall(p, q), a = top(...p) - BAND + 0.05, z = top(...q) - BAND + 0.05; const y = (t: number) => a + (z - a) * t / f.len, full = (t: number) => y(t) + BAND - 0.1; return {f, y, full, edge: [[0, 0], [f.len, 0], [f.len, full(f.len)], [0, full(0)]] as P2[]}; };

  // ==== Street side and rounded north end
  const arc: P2[] = [[E, 4.8], [10.8, 6.9], [10.3, 9], [9.4, 11], [8.2, 12.8], [6.8, 14.3], [5.1, 15.6], [3.2, 16.6], [1.2, 17.3], [-1.8, 17.6], [-9.3, 17.6]];
  {
    const y0 = HIGH - BAND - STRIP, y1 = HIGH - 0.05, head = HIGH - BAND - 0.04;
    const ribbed = (p: P2, q: P2, a0: number, z0: number) => {
      const f = wall(p, q); f.wall(rect(0, f.len, 0, y0), [], C.brick); const m = z0 < 3.2 ? 0.08 : 0.03, n = Math.max(1, Math.round((z0 - a0) / 3.9)), w = (z0 - a0) / n, hs = Array.from({length: n}, (_, k) => opening(a0 + k * w + m, a0 + (k + 1) * w - m, y0 + 0.05, head)); cut(f, rect(a0, z0, y0, y1), hs, C.band, 0.16);
      hs.forEach(h => pane(f, h, {frame: C.white, glass: C.glass, lights: Math.max(1, Math.round(h.w / 0.97)), bar: 0.035, depth: 0.12, rail: false})); f.box(a0, z0, y0 - 0.02, y0 + 0.04, -0.01, 0.08, C.band); const c = Math.round((z0 - a0) / 0.21); for (let k = 0; k < c; k++) { const t = a0 + (k + 0.5) * (z0 - a0) / c; f.box(t - 0.05, t + 0.05, 0.78, y0 - 0.28, -0.01, 0.075, C.brick); }
      return f;
    };
    const e = ribbed([E, S], arc[0], 5, 66.7); e.wall(rect(0, 5, y0, y1), [], C.brick); e.box(0.75, 1.15, 1.7, 2.25, -0.01, 0.04, C.white); band([E, S], arc[0], 0.13, 0);
    for (let i = 0; i < arc.length - 1; i++) { const f = wall(arc[i], arc[i + 1]); ribbed(arc[i], arc[i + 1], 0, f.len); band(arc[i], arc[i + 1], 0.012, i === arc.length - 2 ? 0.1 : 0.012); }
  }

  // ==== Slanting brick wall with the notice board, and the metro side
  const notice = (f: Front, a: number, z: number, y0: number, y1: number, c: string, lines: [string, number, number][]) => { solidBox(f, a, z, y0, y1, -0.02, 0.09, c); for (const [x0, x1, q0, q1] of [[a - 0.06, z + 0.06, y1, y1 + 0.06], [a - 0.06, z + 0.06, y0 - 0.06, y0], [a - 0.06, a, y0, y1], [z, z + 0.06, y0, y1]]) f.box(x0, x1, q0, q1, -0.01, 0.12, C.white); lines.forEach(([s, y, h]) => strokeLetters(f, s, (a + z) / 2, y, 0.1, h, C.letters, z - a - 0.4, 0.05)); };
  const words: [string, number, number][] = [['DE SCHAAPSKOOI', 1.62, 0.24], ['NOACHS ARK', 0.86, 0.24]];
  const light = (f: Front, h: Hole, transoms: number[] = [], lights = 1) => pane(f, h, {frame: C.white, glass: C.glass, lights, transoms, bar: 0.07, depth: 0.1});
  /** Three glass lights whose heads follow a sloping roof. */
  const steps = (a: number, z: number, n: number, y0: number, y: (t: number) => number) => Array.from({length: n}, (_, k) => { const w = (z - a) / n, p = a + k * w + (k ? 0.03 : 0), q = a + (k + 1) * w - (k < n - 1 ? 0.03 : 0); return opening(p, q, y0, Math.min(y(p), y(q)) - 0.1); });
  {
    const p: P2[] = [[-9.3, 17.6], [-9.5, 17.4], [-11.3, 13], [W, 11], [W, 3]];
    for (let i = 0; i < 3; i++) { const {f, edge} = under(p[i], p[i + 1]); f.wall(edge, [], C.brick); if (i === 1) notice(f, 0.45, 4.4, 1.9, 4.15, C.board, words.map(([s, q, h]) => [s, q + 1.9, h])); }
    for (let i = 0; i < 4; i++) band(p[i], p[i + 1], 0.02, 0.02);
    const {f, y, edge} = under(p[3], p[4]), hs = [steps(0.08, 3.86, 3, 0.1, y), steps(4.12, 7.9, 3, 0.1, y)].flat(); cut(f, edge, hs, C.post, 0.12); hs.forEach(h => light(f, h, [0.85, 1.85]));
    const m: P2 = [W, 3], Y = top(W, 0) - 0.05, hall = under(m, [W, 0.1]).f; hall.wall(rect(0, hall.len, 0, Y), [], C.brick); hall.box(1.75, 2.4, 0.75, 1.75, -0.01, 0.05, C.white); band(m, [W, S], 0.02, 0.13);
    const w = wall([W, -11.8], [W, S]), start = 1.3, pitch = 4.1, kinds = 'wdwwdwwdgggd', all: Hole[] = [], doors: Hole[] = [];
    w.wall(rect(0, start, 0, Y), [], C.brick);
    for (let k = 0; k < kinds.length; k++) {
      const a = start + k * pitch + 0.1, z = a + 3.86; if (kinds[k] === 'w') all.push(opening(a, z, 0.1, 3.18)); else if (kinds[k] === 'g') all.push(opening(a, z, 0.12, 3.18));
      else { all.push(opening(a, a + 0.85, 0.12, 3.18), opening(z - 0.85, z, 0.12, 3.18), opening(a + 0.95, z - 0.95, 2.42, 3.18)); doors.push(opening(a + 0.95, z - 0.95, 0.06, 2.34)); }
    }
    cut(w, rect(start, w.len, 0, Y), [...all, ...doors], C.post, 0.12);
    all.forEach(h => { const wide = h.w > 3; if (wide && h.y0 < 0.11) { light(w, h, [0.85, 1.85]); for (const t of [-0.62, 0.62]) w.box(h.t + t - 0.03, h.t + t + 0.03, 0.88, 1.82, -0.08, -0.02, C.white); } else light(w, h, [], wide ? 4 : 1); });
    doors.forEach(h => { w.blind(h, C.door, 0.07); w.box(h.t - 0.015, h.t + 0.015, 0.1, 2.3, -0.075, -0.02, C.white); w.box(h.t + 0.1, h.t + 0.14, 1, 1.25, -0.075, 0.02, C.white); });
    const chapel = start + 7 * pitch + 2.03; ['THE', 'LIGHTHOUSE', 'CHAPEL'].forEach((s, i) => strokeLetters(w, s, chapel, 3.01 - i * 0.2, -0.04, 0.15, C.white, 1.6, 0.06));
    // bars in front of the yard
    const y0 = wall([W + 0.1, 0.1], [W + 0.1, -11.8]); for (const y of [0.1, 3.2]) y0.box(0, y0.len, y, y + 0.05, -0.03, 0.02, C.post); for (let k = 0; k <= 24; k++) { const t = 0.05 + k * (y0.len - 0.1) / 24, r = k % 4 === 0 ? 0.05 : 0.018; y0.box(t - r, t + r, 0, 3.3, -0.03, 0.03, C.post); } y0.box(10.2, 11.3, 2.15, 2.21, -0.03, 0.03, C.post);
  }

  // ==== South end, under a sloping roof edge
  {
    const {f, y, edge} = under([W, S], [E, S]), a = steps(1.2, 6, 5, 0.38, y), s = steps(6.4, 11.2, 4, 1.85, y), low = [0, 1].map(k => opening(6.4 + k * 2.42, 8.76 + k * 2.44, 0.85, 1.75)), g = steps(11.6, 16.4, 3, 0.85, y), d = opening(16.9, 18.7, 0.36, 2.65), t = opening(16.9, 18.7, 2.75, y(16.9) - 0.1), c = [opening(0.12, 0.95, 0.38, y(0) - 0.1)], hs = [...c, ...a, ...s, ...low, ...g, t];
    cut(f, edge, [...hs, d], C.brick, 0.12); hs.forEach(h => light(f, h)); f.blind(d, C.door, 0.07); for (const q of [1.08, 6.2, 11.4, 16.65, 18.85]) f.box(q - 0.07, q + 0.07, 0.3, y(q) - 0.06, -0.01, 0.05, C.post);
    notice(f, 19.35, 22.5, 2.3, 4.25, C.upper, words.map(([k, q, h]) => [k, q + 2.2, h * 0.85])); band([W, S], [E, S]);
  }

  // ==== Yard and light well: glass fronts between posts
  {
    const r: P2[] = [[W + 0.15, 0.1], [-1.8, 0.1], [-1.8, -13.5], [0.7, -13.5], [0.7, -29], [-2.4, -29], [-2.4, -20.2], [-3.4, -20.2], [-4.8, -11.8], [W, -11.8]];
    r.slice(0, -1).forEach((p, i) => { const q = r[i + 1], {f, edge: e} = under(p, q), n = Math.floor((f.len - 0.3) / 2.45); if (n < 1 || i === 1 && f.len < 3) { f.wall(e, [], C.brick); return; } const w = (f.len - 0.3) / n, hs = Array.from({length: n}, (_, k) => opening(0.15 + k * w + 0.12, 0.15 + (k + 1) * w - 0.12, 0.12, 3)); cut(f, e, hs, C.post, 0.12); hs.forEach(h => light(f, h, [0.9], 2)); });
  }

  // ==== Roof and the rooms on it
  {
    const y = (u: number, v: number) => top(u, v) - 0.05;
    sheet([[W, S], [E, S], [E, 3], [W, 3], [W, 0.1], [-1.8, 0.1], [-1.8, -13.5], [0.7, -13.5], [0.7, -29], [-2.4, -29], [-2.4, -20.2], [-3.4, -20.2], [-4.8, -11.8], [W, -11.8]], y, C.roof, []); sheet([[W, 3], [E, 3], ...arc, [-9.5, 17.4], [-11.3, 13], [W, 11]], y, C.roof, []);
    const box = (u0: number, u1: number, v0: number, v1: number, h: number, c: string, west: Hole[], lights: number) => {
      const p: P2[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; p.forEach((k, i) => { const f = wall(k, p[(i + 1) % 4]), low = 4.4; if (i === 3) { cut(f, rect(0, f.len, low, h - 0.02), west, c, 0.12); west.forEach(q => light(f, q, [], lights)); } else f.wall(rect(0, f.len, low, h - 0.02), [], c); solidBox(f, -0.05, f.len + 0.05, h - 0.12, h + 0.04, -0.2, 0.05, C.band); for (let q = low + 0.9; q < h - 0.2; q += 0.45) if (i !== 3) f.box(0, f.len, q, q + 0.025, -0.01, 0.02, c); });
      const g = new T.Shape(p.map(([u, v]) => { const a = at(u, v); return new T.Vector2(a[0], -a[1]); })); b.add(new T.ShapeGeometry(g).rotateX(-Math.PI / 2), C.roof, 0, h - 0.02, 0);
    };
    box(-1.75, 4.2, -13.3, 3.4, 8, C.upper, [5.4, 9.1, 12.8].map(t => opening(t, t + 3.2, 6, 7.45)), 3); box(-8.6, 1.2, -53, -44.3, 7.65, C.grey, [0.5, 4.5].map(t => opening(t, t + 3.7, 4.95, 7.1)), 3);
    const f = wall([-9.5, -44.3], [-9.5, -53]); f.box(0, f.len, 5.55, 5.6, -0.02, 0.03, C.dark); for (let k = 0; k <= 8; k++) f.box(k * f.len / 8 - 0.02, k * f.len / 8 + 0.02, 4.4, 5.56, -0.02, 0.02, C.dark);
  }
}
