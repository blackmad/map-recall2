import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, rect, solidBox, strokeLetters, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './taqwa-mosque-footprints.json';

/**
 * Taqwa mosque: a flat white building with a walled yard on its west side, an upper floor of glass under a thin roof, a dome of cut-out screens
 * and two square minarets of the same star screens at the ends of the street front. South and east sides are measured on panoramas of March 2021,
 * plan on the register, heights on the national height scan; the yard wall and the minarets are younger than the scan and come from the photographs.
 * The north side faces the railway and no street photo shows it: its ground floor stays plain.
 *
 * Axes: `u` eastwards, `v` northwards, y = 0 is the street (1 m above NAP).
 */
const C = {wall: 'concrete', white: 'white', glass: 'glass', dark: 'dark', screen: 'stone', silver: 'greyBrick', roof: 'slate', green: 'green', shade: 'copper'} as const;
const TOP = 4.6, UP = 6.35, W = -4.9, E = 17.3, N = 14.2, S = -8.6, U = -3.1, HALF = 0.6;

export function buildTaqwaMosque(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, sheet} = turned(deepFoot(tools), source.anchorRD, source.anchorRD as [number, number], 0);
  const lathe = (u: number, v: number, prof: P2[], c: Col, n = 12) => { const p = at(u, v); b.add(new T.LatheGeometry(prof.map(([r, y]) => new T.Vector2(r, y)), n), c, p[0], 0, p[1]); };
  const edge = (f: Front) => solidBox(f, 0, f.len, TOP - 0.09, TOP + 0.05, -0.12, 0.05, C.green);
  const strip = (f: Front, h: Hole, lights: number, frame: Col = C.white) => f.glaze(h, {frame, glass: C.glass, depth: 0.12, lights, bar: 0.07, rail: true});

  // ==== Street front: the yard wall with its two gateways, then the hall
  const X = -19.1, gate = wall([X, S], [W, S]), t = (u: number) => u - X, G = 2.65;
  gate.prism([[0, 0], [0.2, 0], [0.2, G], [t(-13), G], [t(-13), 0], [t(-12.65), 0], [t(-12.65), G], [t(-6.9), G], [t(-6.9), 0], [gate.len, 0], [gate.len, TOP], [0, TOP]], -0.4, 0, C.wall); edge(gate);
  strokeLetters(gate, 'MOSKEE TAQWA', t(-10), 3.84, 0.05, 0.44, C.green, 4.3, 0.085); strokeLetters(gate, 'AMSTERDAM', t(-10), 3.4, 0.05, 0.18, C.green, 1.5, 0.08);
  const yard = wall([X - HALF * 2, N], [X - HALF * 2, S + HALF * 2]); yard.prism(rect(0, yard.len, 0, TOP), -0.35, 0, C.wall); edge(yard);
  const doorway = (f: Front, h: Hole) => { f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.16, lights: 2, transoms: [2.1], bar: 0.1, rail: true}); };
  const row = (f: Front, doors: Hole[], panes: Hole[], c = 5) => { f.wall(rect(0, f.len, 0, TOP), [...doors, ...panes], C.wall, 0, 0.18); doors.forEach(h => doorway(f, h)); panes.forEach(h => { strip(f, h, c); f.box(h.t - h.w / 2 - 0.05, h.t + h.w / 2 + 0.05, h.y0 - 0.08, h.y0 + 0.05, -0.05, 0.06, C.wall); }); };
  const front = wall([W, S], [16, S]), q = (u: number) => u - W;
  row(front, [opening(q(-3), q(-1.45), 0.06, 2.6), opening(q(5.85), q(7.45), 0.06, 2.6)], [0, 1, 2].map(k => opening(q(-1.3) + k * 2.4, q(-1.3) + k * 2.4 + 2.2, 1.1, 2.6))); edge(front); front.box(q(5.7), q(6), 3.68, 3.8, -0.02, 0.05, C.dark);
  const east = wall([E, S + HALF * 2], [E, N]), e = (v: number) => v - S - HALF * 2;
  row(east, [opening(e(0.35), e(1.7), 0.06, 2.6), opening(e(8.75), e(10.1), 0.06, 2.6)], [0, 1, 2].map(k => opening(e(1.95) + k * 2.25, e(1.95) + k * 2.25 + 2.05, 1.1, 2.6))); edge(east);
  // yard side: glass between the columns of a shallow arcade; the north-west corner is open under the upper floor
  const west = wall([W, 8.1], [W, S + 0.4]), cols = [7.9, 2.55, -2.8, -8]; west.wall(rect(0, west.len, 0, TOP), [0, 1, 2].map(k => opening(0.75 + k * 5.35, 5.05 + k * 5.35, 0.1, 2.6)), C.wall, 0, 0.18); [0, 1, 2].forEach(k => strip(west, opening(0.75 + k * 5.35, 5.05 + k * 5.35, 0.1, 2.6), 6));
  for (const v of cols) solidBox(west, 8.1 - v - 0.2, 8.1 - v + 0.2, 0, 3.3, 0, 0.5, C.wall); solidBox(west, 0, west.len, 3.25, 3.6, -0.02, 0.5, C.wall);
  for (const [a, z] of [[[-0.84, N], [-0.84, 8.1]], [[-0.84, 8.1], [W, 8.1]], [[E, N], [-0.84, N]], [[16, S], [16, S + HALF * 2]], [[16, S + HALF * 2], [E, S + HALF * 2]]] as [P2, P2][]) { const f = wall(a, z); f.wall(rect(0, f.len, 0, TOP), [], C.wall); }
  solidBox(wall([W, N], [W, N - 0.45]), 0, 0.45, 0, TOP, -0.45, 0, C.wall); sheet([[W, 8.1, TOP], [-0.84, 8.1, TOP], [-0.84, N, TOP], [W, N, TOP]], C.wall, 0.3);
  deck(b, ([[W, S + 0.3], [E - 0.2, S + 0.3], [E - 0.2, U], [W, U]] as P2[]).map(p => at(...p)), 3.7, C.roof);
  solidBox(front, 0, front.len, 3.6, TOP, -0.3, -0.2, C.wall);

  // ==== Upper floor: a band of glass under a thin white roof, with the raised white middle of the street side
  const b0 = -0.9, b1 = 12.9;
  for (const [a, z, n] of [[[W, N], [W, U], 13], [[W, U], [b0, U], 3], [[b1, U], [E, U], 4], [[E, U], [E, N], 14], [[E, N], [W, N], 17]] as [P2, P2, number][]) {
    const f = wall(a, z), h = opening(0.12, f.len - 0.12, TOP + 0.1, UP - 0.06); f.wall(rect(0, f.len, TOP, UP + 0.1), [h], C.dark, 0, 0.12); f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.12, lights: n, bar: 0.08, rail: true});
    for (let k = 1; k < n; k += 4) { const w = (f.len - 0.24) / n, x = 0.12 + k * w; f.face(rect(x + 0.04, x + w - 0.04, TOP + 0.18, UP - 0.14), [rect(x + 0.14, x + w - 0.14, TOP + 0.28, UP - 0.24)], -0.05, C.white); }
  }
  deck(b, ([[W, U], [E, U], [E, N], [W, N]] as P2[]).map(p => at(...p)), UP + 0.1, C.wall);
  const o = 0.42, lid: P2[] = [[W - o, U - o], [E + o, U - o], [E + o, N + o], [W - o, N + o]]; sheet(lid.map(([u, v]) => [u, v, UP + 0.6] as [number, number, number]), C.wall, 0.6); deck(b, ([[W, U + 0.3], [E, U + 0.3], [E, N], [W, N]] as P2[]).map(p => at(...p)), UP + 0.66, C.roof);
  const mid = wall([b0, -4.2], [b1, -4.2]), eyes = [[1.25, 0.55], [3.85, 0.32], [4.85, 0.32], [5.8, 0.32]].map(([x, w]) => opening(x - w / 2, x + w / 2, 5.45, 6.15));
  mid.wall(rect(0, mid.len, 3.7, 7.2), eyes, C.wall, 0, 0.15); eyes.forEach(h => strip(mid, h, 1)); for (const [a, z] of [[[b0, -1.6], [b0, -4.2]], [[b1, -4.2], [b1, -1.6]], [[b1, -1.6], [b0, -1.6]]] as [P2, P2][]) { const f = wall(a, z); f.wall(rect(0, f.len, 3.7, 7.2), [], C.wall); }
  deck(b, ([[b0, -4.2], [b1, -4.2], [b1, -1.6], [b0, -1.6]] as P2[]).map(p => at(...p)), 7.2, C.roof);

  // ==== Dome: a shell in shade with the white screen over it
  {
    const u = 6.3, v = 3, R = 2.6, y = UP + 0.6, H = 3.45, P = (a: number, r = R, k = 1): P2 => [r * Math.cos(a), y + H * k * Math.sin(a)], [cx, cz] = at(u, v);
    lathe(u, v, [[R, y], ...Array.from({length: 7}, (_, k) => P((k + 1) * Math.PI / 16)), [0, y + H]], C.shade, 24); lathe(u, v, [[R + 0.14, y], [R + 0.14, y + 0.2], [R - 0.1, y + 0.2]], C.screen, 24);
    const pt = (a: number, m: number, k: number) => { const [r, h] = P(a, R + k, 1 + k / H); return new T.Vector3(r * Math.cos(m), h, r * Math.sin(m)); };
    const bar = (a0: number, m0: number, a1: number, m1: number, w: number) => { const p = pt(a0, m0, 0.06), z = pt(a1, m1, 0.06), L = p.distanceTo(z), mid3 = p.clone().add(z).multiplyScalar(0.5), dir = z.clone().sub(p).normalize(), out = new T.Vector3(mid3.x, (mid3.y - y) * 0.6, mid3.z).normalize(), side = new T.Vector3().crossVectors(dir, out).normalize(), up = new T.Vector3().crossVectors(side, dir), g = new T.PlaneGeometry(w, L); g.applyMatrix4(new T.Matrix4().makeBasis(side, dir, up).setPosition(mid3)); b.add(g, C.screen, cx, 0, cz); };
    const levels = [0.06, 0.3, 0.55, 0.8, 1.06, 1.32];
    for (let k = 0; k < 16; k++) for (let j = 0; j < 5; j++) { const m = (k + (j % 2) / 2) * Math.PI / 8, d = Math.PI / 16; bar(levels[j], m, levels[j + 1], m + d, 0.11); bar(levels[j], m, levels[j + 1], m - d, 0.11); if (j) bar(levels[j], m, levels[j], m + 2 * d, 0.08); }
    lathe(u, v, [[0.3, y + H - 0.06], [0.1, y + H + 0.2], [0.24, y + H + 0.42], [0.08, y + H + 0.66], [0.17, y + H + 0.82], [0.04, y + H + 1], [0.03, y + H + 1.2]], C.silver, 10); b.add(new T.TorusGeometry(0.26, 0.045, 5, 14, 5.2).rotateZ(Math.PI / 2 + 0.55), C.silver, cx, y + H + 1.42, cz);
  }

  // ==== Minarets: star screens in a steel frame round a slim white core
  const SH = 14.6, cell = HALF, rows = 24, ch = SH / rows;
  const star = (cx: number, cy: number): P2[] => Array.from({length: 16}, (_, k) => { const a = k * Math.PI / 8, r = k % 2 ? 0.165 : 0.24; return [cx + r * Math.sin(a), cy + r * Math.cos(a)]; });
  for (const [u, v] of [[X - HALF, S + HALF], [E - HALF, S + HALF]] as P2[]) {
    const c: P2[] = [[u - HALF, v - HALF], [u + HALF, v - HALF], [u + HALF, v + HALF], [u - HALF, v + HALF]], k: P2[] = [[u - 0.3, v - 0.3], [u + 0.3, v - 0.3], [u + 0.3, v + 0.3], [u - 0.3, v + 0.3]];
    c.forEach((p, i) => {
      const f = wall(p, c[(i + 1) % 4]), core = wall(k[i], k[(i + 1) % 4]); core.wall(rect(0, core.len, 0, SH), [], C.wall);
      for (let r = 0; r < rows; r++) for (let s = 0; s < 2; s++) {
        const x = s * cell, y = r * ch, m = 0.17, i4 = 0.04; const corner = (a: number, d: number, sx: number, sy: number): P2[] => { const l: P2[] = [[a + sx * i4, d + sy * i4], [a + sx * m, d + sy * i4], [a + sx * i4, d + sy * m]]; return sx * sy > 0 ? l : [l[0], l[2], l[1]]; };
        f.face(rect(x, x + cell, y, y + ch), [star(x + cell / 2, y + ch / 2), corner(x, y, 1, 1), corner(x + cell, y, -1, 1), corner(x + cell, y + ch, -1, -1), corner(x, y + ch, 1, -1)], 0, C.screen);
      }
      for (let r = 0; r <= 8; r++) f.box(0, f.len, Math.max(0, r * SH / 8 - 0.03), r * SH / 8 + 0.03, -0.06, 0.05, C.screen);
    });
    solidBox(wall([u - 0.7, v - 0.7], [u + 0.7, v - 0.7]), 0, 1.4, SH, SH + 0.14, -1.4, 0, C.screen);
    const y = SH + 0.14; lathe(u, v, [[0.46, y], [0.46, y + 0.3], [0.36, y + 0.6], [0.14, y + 0.8], [0.13, y + 1.05], [0.36, y + 1.3], [0.38, y + 1.5], [0.12, y + 1.8], [0.12, y + 1.95], [0.27, y + 2.15], [0.25, y + 2.35], [0.08, y + 2.55], [0.06, y + 2.95]], C.silver, 12);
    const p = at(u, v); b.add(new T.TorusGeometry(0.5, 0.08, 6, 18, 5.2).rotateZ(Math.PI / 2 + 0.55), C.silver, p[0], y + 3.4, p[1]);
  }
}
