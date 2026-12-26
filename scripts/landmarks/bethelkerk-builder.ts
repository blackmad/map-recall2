import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, rect, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './bethelkerk-footprints.json';

/**
 * Bethelkerk (1958), Noord: a hall on concrete frames under a folded roof. The south-west side is five bays of glass in staggered white bars behind
 * a gallery, the ends are brick, the street side has a strip of windows under the roof, a brick stair block and an open porch with a mosaic wall.
 * An open steel bell frame stands in front. All four sides are measured on panoramas of 2022 to 2025 laid flat, plan on the register, heights on
 * the national height scan. The lower half of the last glass bay stands behind the bell frame; its doors are inferred.
 *
 * Axes: `u` south-eastwards along the glass front, `v` north-eastwards to the street, y = 0 is the pavement (2.2 m below NAP).
 */
const C = {panel: 'concrete', brick: 'brick', white: 'white', glass: 'glass', blue: 'blue', band: 'slate', soffit: 'red', roof: 'pink', steel: 'ochre', mosaic: 'gold', step: 'stone', dark: 'dark'} as const;
const W = -13.3, E = 13.4, S = -8.95, G = -6.9, N = 7.7, FLOOR = 3, EDGE = 0.72, CEIL = 10;
/** The folded roof, front to back. */
const FOLD: P2[] = [[S, 11.1], [G, 10.588], [-5.35, 10.2], [0.45, 11.5], [5.85, 10.2], [N, 10.35]];
const FRAMES = [W + 0.24, -7.95, -2.75, 2.4, 7.55, E - 0.24];
const roofAt = (v: number) => { const i = Math.max(1, FOLD.findIndex(p => p[0] >= v - 1e-6)), [a, p] = FOLD[i - 1], [z, q] = FOLD[i]; return p + (q - p) * (v - a) / (z - a); };

export function buildBethelkerk(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall} = turned(deepFoot(tools), source.anchorRD, [120885, 491955], 37.6);
  const quad = (p: [number, number, number][], c: Col) => { const s = p.map(([u, v, y]) => { const g = at(u, v); return [g[0], y, g[1]]; }), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([s[0], s[1], s[2], s[0], s[2], s[3]].flat(), 3)); g.computeVertexNormals(); b.add(g, c); };
  const flat = (r: P2[], y: number, c: Col) => deck(b, r.map(p => at(...p)), y, c);
  const pane = (f: Front, h: Hole, lights = 1, transoms: number[] = []) => f.glaze(h, {frame: C.white, glass: C.glass, depth: 0.16, lights, bar: 0.06, rail: true, transoms});

  // ==== Folded roof with its deep concrete edge
  for (let i = 1; i < FOLD.length; i++) { const [a, p] = FOLD[i - 1], [z, q] = FOLD[i]; quad([[W, a, p], [E, a, p], [E, z, q], [W, z, q]], C.roof); }

  // ==== Brick ends
  const end = (f: Front, v: (t: number) => number, holes: Hole[], band: [number, number], bandCol: Col) => {
    const ts = [0, ...FOLD.map(p => p[0]).filter(q => q > Math.min(v(0), v(f.len)) + 0.01 && q < Math.max(v(0), v(f.len)) - 0.01).map(q => Math.abs(q - v(0))).sort((x, y) => x - y), f.len], top = ts.map((t): P2 => [t, roofAt(v(t))]);
    f.wall([[0, 0], [f.len, 0], ...[...top].reverse()], holes, C.brick, 0, 0.2);
    for (let i = 1; i < top.length; i++) f.prism([[top[i - 1][0], top[i - 1][1] - EDGE], [top[i][0], top[i][1] - EDGE], [top[i][0], top[i][1] + 0.05], [top[i - 1][0], top[i - 1][1] + 0.05]], -0.02, 0.12, C.panel);
    f.box(0, f.len, band[0], band[1], -0.01, 0.05, bandCol);
    for (const q of [-5.35, 5.85]) { const t = Math.abs(q - v(0)); f.box(t - 0.08, t + 0.08, 0.2, roofAt(q) - EDGE, 0.05, 0.2, C.white); f.box(t - 0.22, t + 0.22, roofAt(q) - EDGE - 0.1, roofAt(q) + 0.12, 0.05, 0.34, C.panel); }
  };
  {
    const f = wall([W, N], [W, G]), hs = [[2.2, 5.5], [5.9, 9.15], [9.55, 12.8]].map(([a, z]) => opening(a, z, 0.95, 2.95)); end(f, t => N - t, hs, [3, 3.5], C.band);
    for (const h of hs) { f.blind(h, C.glass, 0.16); const a = h.t - h.w / 2, z = h.t + h.w / 2, m = h.t; for (const y of [0.98, 1.3, 2.55, 2.92]) f.box(a, z, y - 0.035, y + 0.035, -0.17, -0.08, C.white); for (const t of [a + 0.03, m, z - 0.03]) f.box(t - 0.035, t + 0.035, 2.55, 2.95, -0.17, -0.08, C.white); for (const t of [a + 0.03, z - 0.03]) f.box(t - 0.035, t + 0.035, 0.95, 2.55, -0.17, -0.08, C.white); for (const t of [m - 0.5, m + 0.5]) f.box(t - 0.05, t + 0.05, 1.33, 2.51, -0.17, -0.05, C.blue); for (const y of [1.38, 2.46]) f.box(m - 0.45, m + 0.45, y - 0.05, y + 0.05, -0.17, -0.05, C.blue); f.box(a - 0.05, z + 0.05, 0.86, 0.99, -0.05, 0.08, C.panel); }
    for (const t of [5.7, 9.35]) f.box(t - 0.15, t + 0.15, 0, 2.98, -0.01, 0.07, C.panel); f.box(0, 0.42, 0, 9.7, -0.01, 0.1, C.panel); f.box(f.len - 0.45, f.len, 0, roofAt(G) - EDGE, -0.01, 0.1, C.panel);
  }
  {
    const f = wall([E, S], [E, N]), blocks = opening(8.85, 10.7, 3.55, 4.7), low = opening(1.6, 3.1, 0.55, 2.15), door = opening(4.6, 6, 0.06, 2.45), strip = opening(6.45, 8.05, 1.95, 2.45), side = opening(8.75, 10.9, 0.06, 2.45), wide = opening(11.9, 14.2, 1, 2.2);
    end(f, t => S + t, [blocks, low, door, strip, side, wide], [2.75, 3.35], C.panel); f.box(0, 0.45, 0, 10.2, -0.01, 0.1, C.panel);
    f.blind(blocks, C.glass, 0.12); for (let k = 0; k <= 6; k++) f.box(8.85 + k * 0.308 - 0.02, 8.85 + k * 0.308 + 0.02, 3.58, 4.67, -0.13, -0.07, C.white); for (let k = 0; k <= 4; k++) f.box(8.85, 10.7, 3.585 + k * 0.27 - 0.02, 3.585 + k * 0.27 + 0.02, -0.13, -0.07, C.white); f.box(8.75, 10.8, 4.7, 4.86, -0.05, 0.07, C.panel);
    f.blind(low, C.white, 0.12); pane(f, strip, 2); pane(f, wide, 2, [1.95]); f.box(11.8, 14.3, 0.9, 1.04, -0.05, 0.08, C.panel);
    f.blind(door, C.glass, 0.16); f.box(5.15, 5.95, 0.08, 2.4, -0.17, -0.125, C.dark); for (const t of [4.64, 5.08, 5.96]) f.box(t - 0.05, t + 0.05, 0.06, 2.45, -0.17, -0.08, C.white); f.box(4.5, 6.2, 2.5, 2.6, -0.02, 0.45, C.white);
    f.blind(side, C.glass, 0.16); f.box(8.85, 9.6, 0.08, 2.4, -0.17, -0.125, C.dark); f.box(9.68, 10.86, 0.06, 1.1, -0.17, -0.09, C.white); for (let k = 0; k < 6; k++) f.box(9.68 + k * 0.215, 9.78 + k * 0.215, 1.1, 2.45, -0.17, -0.08, C.white); f.box(8.75, 10.9, 2.38, 2.45, -0.17, -0.08, C.white);
    // chimney
    solidBox(f, 14.85, 16.1, 0, 11.7, 0, 0.85, C.brick); solidBox(f, 14.8, 16.15, 11.68, 11.82, -0.05, 0.9, C.panel); for (const t of [15.15, 15.5, 15.8]) f.box(t - 0.1, t + 0.1, 11.8, 12.15, 0.3, 0.5, C.steel);
  }

  // ==== Glass front behind the gallery
  {
    const f = wall([W, G], [E, G]), t = (u: number) => u - W, bays = FRAMES.slice(1).map((u, i): [number, number] => [t(FRAMES[i]) + 0.24, t(u) - 0.24]), TOP = 9.75, holes = bays.map(([a, z]) => opening(a, z, FLOOR + 0.14, TOP));
    const small = [6.9, 12.2, 17.1].map(a => opening(a, a + 1.3, 1.95, 2.5)); f.wall(rect(0, f.len, 0, 2.8), small, C.brick, 0, 0.2); small.forEach(h => pane(f, h, 2)); f.wall([[0, 2.8], [f.len, 2.8], [f.len, CEIL], [0, CEIL]], holes, C.panel, 0, 0.24); for (const u of FRAMES) f.box(t(u) - 0.18, t(u) + 0.18, 0, 2.8, -0.01, 0.06, C.panel);
    // staggered bars: every bay has four strips of three narrow lights, broken at other heights
    const cuts = [[4.95, 6.95, 8.55], [3.85, 5.65, 7.65, 9.05], [4.6, 6.2, 7.2, 8.8], [3.85, 5.35, 7.9]];
    bays.forEach(([a, z], n) => {
      const h = holes[n], w = (z - a) / 4, bar = (p: number, q: number, y0: number, y1: number, d = -0.06) => f.box(p, q, y0, y1, -0.19, d, C.white); f.blind(h, C.glass, 0.18); bar(a, z, h.y0, h.y0 + 0.1); bar(a, z, TOP - 0.1, TOP);
      for (let k = 0; k <= 4; k++) { const x = Math.min(z - 0.07, Math.max(a + 0.07, a + k * w)); bar(x - 0.07, x + 0.07, h.y0 + 0.1, TOP - 0.1); }
      for (let k = 0; k < 4; k++) {
        const gate = n === 4 ? k > 0 : n === 1 && k === 0, base = gate ? 5.35 : h.y0 + 0.1, p = a + k * w + 0.07, q = p + w - 0.14; for (const s of [1, 2]) { const x = p + s * (q - p) / 3; bar(x - 0.03, x + 0.03, base, TOP - 0.1, -0.09); }
        for (const y of cuts[(k + n) % 4]) if (y > base + 0.4) bar(p, q, y - 0.05, y + 0.05, -0.075); if (!gate) continue;
        bar(p, q, 5.22, 5.36); for (const [x0, x1] of [[p + 0.02, (p + q) / 2 - 0.015], [(p + q) / 2 + 0.015, q - 0.02]]) { for (const x of [x0 + 0.05, x1 - 0.05]) f.box(x - 0.05, x + 0.05, h.y0 + 0.02, 5.2, -0.17, -0.1, C.blue); for (const y of [h.y0 + 0.1, 3.9, 5.12]) f.box(x0, x1, y - 0.07, y + 0.07, -0.17, -0.105, C.blue); }
      }
    });
    // gallery floor, posts, roof edge, red-brown soffit and rails
    const g = wall([W, S], [E, S]), D = G - S; solidBox(g, 0.02, f.len - 0.02, 2.78, FLOOR, -D, -0.12, C.panel); for (const u of FRAMES) solidBox(g, Math.max(0.05, t(u) - 0.23), Math.min(f.len - 0.05, t(u) + 0.23), 0, 10.3, -0.52, -0.02, C.panel);
    g.face(rect(0, f.len, 11.1 - EDGE, 11.1), [], 0, C.panel); solidBox(g, 0, f.len, 11.08, 11.18, -0.25, 0.05, C.panel); quad([[W, G, CEIL], [E, G, CEIL], [E, S, 11.1 - EDGE], [W, S, 11.1 - EDGE]], C.soffit);
    for (let i = 1; i < 5; i++) for (const y of [3.22, 4]) g.box(t(FRAMES[i - 1]) + 0.2, t(FRAMES[i]) - 0.2, y - 0.03, y + 0.03, -0.3, -0.24, C.steel);
    // the roof beam and rails across the open west end
    const w = wall([W, G], [W, S]); w.face([[0, CEIL], [D, 11.1 - EDGE], [D, 11.1], [0, roofAt(G)]], [], 0, C.panel); w.prism([[0, roofAt(G) - EDGE], [D, 11.1 - EDGE], [D, 11.15], [0, roofAt(G) + 0.05]], -0.05, 0.12, C.panel); for (const y of [3.22, 4]) w.box(0, D - 0.5, y - 0.03, y + 0.03, -0.3, -0.24, C.steel);
  }

  // ==== Landing before the doors, with broad steps down to the square
  {
    const a = 7.6, z = E - 0.35, f = wall([a, -18], [z, -18]); solidBox(f, 0, z - a, 0, 2.94, -(S + 18), 0, C.step); const s = wall([a, -13.1], [a, -18]); for (let k = 0; k < 10; k++) solidBox(s, 0.02, s.len - 0.02, 0, 2.76 - k * 0.17, k * 0.41 - 0.01, (k + 1) * 0.41, C.step);
    for (const [p, q] of [[[a, S - 0.1], [a, -13.1]], [[a, -18], [z, -18]]] as [P2, P2][]) { const g = wall(p, q); for (const y of [3.45, 3.95]) g.box(0, g.len, y - 0.03, y + 0.03, -0.12, -0.06, C.steel); for (let k = 0; k <= 3; k++) { const t = 0.04 + k * (g.len - 0.08) / 3; g.box(t - 0.04, t + 0.04, 2.9, 3.97, -0.13, -0.05, C.steel); } }
  }

  // ==== Street side: strip of windows under the roof, bow window, stair block, porch
  {
    const f = wall([E, N], [W, N]), t = (u: number) => E - u, H = 10.35, posts = [E - 0.24, 7.6, 2.4, -2.75, -7.9, W + 0.24], strips = posts.slice(1).map((u, i) => opening(t(posts[i]) + 0.24, t(u) - 0.24, 8.4, 9.6)), low = [opening(t(5.1), t(2.65), 0.5, 2.85), opening(t(2.1), t(-1.35), 0.5, 2.85)], bow = opening(t(12.75), t(8), 3.55, 6.05), door = opening(t(-3.3), t(-5.3), 0.06, 2.5);
    f.wall(rect(0, f.len, 0, H), [...strips, ...low, bow, door], C.brick, 0, 0.2); strips.forEach((h, i) => { pane(f, h, 4); const w = h.w / 4; for (const k of i % 2 ? [0, 2] : [1, 3]) f.box(h.t - h.w / 2 + k * w + 0.03, h.t - h.w / 2 + (k + 1) * w - 0.03, 8.98, 9.04, -0.17, -0.1, C.white); });
    for (const h of low) pane(f, h, 4, [1.3, 2.2]); f.box(0, f.len, H - EDGE, H + 0.05, -0.01, 0.13, C.panel); for (const u of posts) f.box(t(u) - 0.22, t(u) + 0.22, 0, H - EDGE, -0.01, 0.1, C.panel); f.box(0, f.len, 3, 3.42, -0.01, 0.06, C.band);
    // bow window
    const a = bow.t - bow.w / 2, z = bow.t + bow.w / 2; f.blind(bow, C.glass, 0.1); f.box(a - 0.08, z + 0.08, 6.02, 6.25, -0.05, 0.4, C.band); f.box(a - 0.08, z + 0.08, 3.4, 3.62, -0.05, 0.4, C.white); const g = f.sub([a, 0.32], [z, 0.32]); g.face(rect(0, g.len, 3.6, 6.02), [rect(0.1, g.len - 0.1, 3.98, 5.92)], 0, C.white); g.face(rect(0.1, g.len - 0.1, 3.98, 5.92), [], -0.06, C.glass);
    for (const x of [g.len / 3, 2 * g.len / 3]) g.box(x - 0.05, x + 0.05, 3.98, 5.92, -0.06, 0.01, C.white); g.box(0.1, g.len - 0.1, 5.5, 5.57, -0.06, 0.01, C.white); for (const x of [0, g.len]) { const s = x ? f.sub([z, 0.32], [z, 0]) : f.sub([a, 0], [a, 0.32]); s.face(rect(0, s.len, 3.6, 6.02), [], 0, C.panel); }
    // stair block
    const s0: P2 = [7.7, N], s1: P2 = [7.7, 10], s2: P2 = [5.3, 10], s3: P2 = [5.3, N]; const K = 10.5;
    for (const [p, q, vent] of [[s1, s0, false], [s2, s1, true], [s3, s2, false]] as [P2, P2, boolean][]) { const w = wall(q, p); const h = vent ? [opening(0.95, 1.45, 9, 9.5)] : []; w.wall(rect(0, w.len, 0, K), h, C.brick, 0, 0.16); h.forEach(o => w.glaze(o, {frame: C.white, glass: C.dark, depth: 0.1, lights: 2, transoms: [9.17, 9.33], bar: 0.03, rail: true})); w.box(0, w.len, K - EDGE, K + 0.05, -0.02, 0.1, C.panel); }
    flat([s3, s0, s1, s2], K, C.roof); wall([5.3, N - 0.02], [7.7, N - 0.02]).face(rect(0, 2.4, H - 0.1, K), [], 0, C.panel);
    // porch: two walls and a slab, mosaic on the south-east one, the blue doors behind
    const P = 12.05, c = wall([-1.6, P], [-6.8, P]); solidBox(c, 0, 5.2, 2.66, 2.92, -(P - N) + 0.02, 0, C.step); solidBox(c, 0, 0.24, 0, 2.7, -(P - N) + 0.12, -0.02, C.step); solidBox(c, 4.96, 5.2, 0, 2.7, -(P - N) + 0.12, -0.02, C.step); const m = wall([-1.84, P - 0.3], [-1.84, N + 0.3]); m.box(0, m.len, 0.12, 2.55, -0.01, 0.05, C.mosaic);
    f.blind(door, C.glass, 0.16); for (const [x0, x1] of [[door.t - 0.98, door.t - 0.01], [door.t + 0.01, door.t + 0.98]]) { for (const x of [x0 + 0.07, x1 - 0.07]) f.box(x - 0.07, x + 0.07, 0.08, 2.46, -0.17, -0.08, C.blue); for (const y of [0.25, 1.1, 2.38]) f.box(x0, x1, y - 0.09, y + 0.09, -0.17, -0.085, C.blue); }
  }

  // ==== Open steel bell frame
  {
    const u0 = 3.5, u1 = 5.95, v0 = -12.75, v1 = -10.3, H = 18.5, w = 0.28, c: P2[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    c.forEach((p, i) => { const f = wall(p, c[(i + 1) % 4]), L = f.len; solidBox(f, 0, w, 0, H, -w, 0, C.steel); for (const y of [3.3, 6.4, 9.6, 12.7, 15.6, H - 0.25]) f.box(w, L - w + 0.02, y, y + 0.22, -0.2, -0.05, C.steel); for (const y of [6.4, 9.6, 12.7]) f.box(w, L - w + 0.02, y + 1.05, y + 1.1, -0.15, -0.1, C.steel); });
    const f = wall(c[0], c[1]); for (const y of [6.44, 9.64, 12.74]) solidBox(f, 0.2, f.len - 0.2, y, y + 0.08, -2.2, -0.25, C.steel); solidBox(f, -0.05, f.len + 0.05, H - 0.04, H + 0.1, -2.5, 0.05, C.steel);
    // ladder, bell and the hoops of the aerials
    for (const t of [1, 1.4]) f.box(t - 0.025, t + 0.025, 0.3, 12.7, -1.3, -1.25, C.steel); for (let y = 0.7; y < 12.6; y += 0.6) f.box(1, 1.4, y - 0.02, y + 0.02, -1.295, -1.255, C.steel);
    const g = at((u0 + u1) / 2, (v0 + v1) / 2); b.add(new T.CylinderGeometry(0.24, 0.55, 0.95, 12), C.dark, g[0], 17.1, g[1]); b.add(new T.CylinderGeometry(0.07, 0.07, 1, 6), C.steel, g[0], 18, g[1]);
    for (const [u, v] of [[u0 - 0.1, v0 - 0.1], [u1 + 0.1, v1 + 0.1]]) { const p = at(u, v), r = new T.TorusGeometry(0.75, 0.03, 4, 16); r.scale(1, 1.6, 1); b.add(r, C.steel, p[0], 14.1, p[1]); }
  }
}
