import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, solidBox, strokeLetters, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './pathe-noord-footprints.json';

/**
 * Pathé Noord, cinema and leisure hall on the Buikslotermeerplein, 2020: two tall blocks clad in pale concrete panels, a dark brick block on the corner of
 * the square and, between them, a slanting front of light brick with ten bays of glass between brick piers on white feet. Windows in the panels and
 * the dark brick stand in white boxes that push out of the wall. Walls are measured on panoramas of September 2025 laid flat, roofs on the height scan.
 *
 * Axes: `u` south-east, `v` north-east; y = 0 is the square, 3.35 m below Amsterdam level. The IJdoornlaan behind lies 3.2 m higher.
 */
const C = {panel: 'concrete', joint: 'greyBrick', brick: 'brick', dark: 'sandstone', white: 'stone', frame: 'dark', glass: 'glass', slats: 'bronze', roof: 'slate', yellow: 'ochre', sign: 'pink', poster: 'copper'} as const satisfies Record<string, Col>;
const TALL = 23.75, WIDE = 18.45, CORNER = 15.9, FRONT = 14.1, PLINTH = 9.9, STREET = 3.2;

export function buildPatheNoord(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, flat, plain} = hallKit(tools, source.anchorRD, [124203.171, 490451.782], 38.32, C.panel);
  /** Joints between the concrete panels: upright every `step` metres from t0, level lines at `ys`. */
  const joints = (f: Front, t0: number, t1: number, y0: number, y1: number, step: number, ys: number[], skip: Hole[] = []) => {
    const n = Math.round((t1 - t0) / step), free = (t: number, y: number) => !skip.some(h => Math.abs(t - h.t) < h.w / 2 + 0.3 && y > h.y0 - 0.3 && y < h.y1 + 0.3), lines = [y0, ...ys, y1];
    for (const y of ys) for (let i = 0; i < n; i++) { const a = t0 + (t1 - t0) * i / n, z = t0 + (t1 - t0) * (i + 1) / n; if (free((a + z) / 2, y) && free(a + 0.1, y) && free(z - 0.1, y)) f.patch(a, z, y - 0.025, y + 0.025, 0.045, C.joint); }
    for (let i = 1; i < n; i++) { const t = t0 + (t1 - t0) * i / n; for (let k = 0; k + 1 < lines.length; k++) if (free(t, (lines[k] + lines[k + 1]) / 2)) f.patch(t - 0.025, t + 0.025, lines[k] + 0.025, lines[k + 1] - 0.025, 0.045, C.joint); }
  };
  /** The white box round a window: outer edges, how far it stands out, its thickness. */
  const box = (f: Front, [a, z, lo, hi]: number[], out: number, th = 0.3, foot = true) => {
    const hole = rect(a + th, z - th, foot ? lo + th : lo + 0.02, hi - th); f.slab(rect(a, z, lo, hi), -0.05, out, C.white, [hole]);
    // closed behind, so that no edge stays open where the box stands past the corner of the wall
    const [[l, d], , [r, u]] = hole, q = (t0: number, t1: number, y0: number, y1: number) => f.quad([t1, y0, -0.05], [t0, y0, -0.05], [t0, y1, -0.05], [t1, y1, -0.05], C.white);
    q(a, l, lo, hi); q(r, z, lo, hi); q(l, r, lo, d); q(l, r, u, hi);
  };
  const inside = ([a, z, lo, hi]: number[], th = 0.3, foot = true): Hole => opening(a + th, z - th, foot ? lo + th : lo + 0.06, hi - th);
  const glass = (f: Front, h: Hole, lights: number, transoms: number[] = [], bar = 0.09) => pane(f, h, {frame: C.frame, glass: C.glass, lights, transoms, bar, depth: 0.2});
  const slats = (f: Front, a: number, z: number, lo: number, hi: number, o: number) => { f.patch(a, z, lo, hi, o, C.slats); for (let y = lo + 0.12; y < hi - 0.05; y += 0.3) f.box(a, z, y, y + 0.1, o, o + 0.06, C.frame); };
  /** A shallow brick bay beside a tall narrow window. */
  const bay = (f: Front, [a, z]: P2, lo: number, hi: number, [wa, wz]: P2, louvre: number) => {
    const deep = 0.35, w = opening(wa, wz, lo + 0.08, hi - 0.06); f.face(rect(a, z, lo, hi), [outline(w)], -deep, C.brick); f.rim(outline(w), -deep - 0.2, -deep, C.brick, true); f.glaze(w, {frame: C.frame, glass: C.glass, lights: 2, transoms: [louvre], bar: 0.08, rail: true, depth: 0.14}, -deep);
    slats(f, wa + 0.08, wz - 0.08, louvre + 0.05, hi - 0.14, -deep - 0.04); f.box(a, z, lo - 0.1, lo, -deep, 0.06, C.joint);
  };
  /** The cinema's sign: letters over a yellow balloon with its small dark cockerel. */
  const sign = (f: Front, t: number, y: number, k: number) => {
    const oval = (w: number, h: number, dx: number, dy: number) => Array.from({length: 18}, (_, i): P2 => [t + dx + w * Math.cos(i * Math.PI / 9), y + dy + h * Math.sin(i * Math.PI / 9)]);
    f.slab(oval(2.5 * k, 1.75 * k, 0, 0), 0.05, 0.35, C.yellow); f.slab(oval(0.8 * k, 1.25 * k, 3.35 * k, -0.2 * k), 0.05, 0.35, C.yellow);
    f.slab([[t - 1.6 * k, y - 2.15 * k], [t - 0.7 * k, y - 1.55 * k], [t - 1.5 * k, y - 1.1 * k]], 0.05, 0.35, C.yellow);
    strokeLetters(f, 'PATHE', t - 0.1 * k, y + 0.35 * k, 0.62, 2.1 * k, C.sign, 5 * k, 0.11, 0.2); f.prism([[t + 1.75 * k, y + 1.6 * k], [t + 2.3 * k, y + 1.95 * k], [t + 2.2 * k, y + 2.15 * k], [t + 1.65 * k, y + 1.8 * k]], 0.42, 0.62, C.sign);
    f.prism([[t + 3.1 * k, y - 0.35 * k], [t + 3.35 * k, y - 0.35 * k], [t + 3.8 * k, y + 1.35 * k], [t + 3.2 * k, y + 1.35 * k]], 0.42, 0.62, C.sign); f.prism([[t + 3 * k, y - 0.95 * k], [t + 3.35 * k, y - 0.95 * k], [t + 3.35 * k, y - 0.6 * k], [t + 3 * k, y - 0.6 * k]], 0.42, 0.62, C.sign);
    f.prism([[t - 2.4 * k, y - 2.9 * k], [t - 1.9 * k, y - 2.9 * k], [t - 1.45 * k, y - 2.2 * k], [t - 1.9 * k, y - 2 * k], [t - 2.3 * k, y - 2.35 * k], [t - 2.75 * k, y - 1.95 * k], [t - 2.8 * k, y - 2.4 * k]], 0.05, 0.25, C.frame);
  };

  // ==== Tall block along the IJdoornlaan
  {
    const n = wall([-42.7, 41.5], [-42.7, 8.3]), wide = [-0.02, 12.2, 16.2, 20.9], tall = [24.3, 28.3, 15.3, 22.4], W = [inside(wide), opening(25.6, 27.9, 15.9, 21.4)];
    const bays: P2[] = [[4.9, 9.1], [10.4, 16.7], [17.9, 24.4], [25.5, 32.3]], doors = bays.map(([a, z]) => opening(a, z, 0.08, 3.9)), up = bays.map(([a, z]) => opening(a, z, 5.1, PLINTH - 0.25));
    cut(n, rect(0, n.len, PLINTH, TALL), W, C.panel, 0.2); joints(n, 0, n.len, PLINTH, TALL, 5.5, [12.7, 15.5, 18.3, 21.1], [opening(-0.5, 12.2, 16.2, 20.9), opening(24.3, 28.3, 15.3, 22.4)]);
    cut(n, rect(0, n.len, 0, PLINTH), [...doors, ...up], C.brick, 0.35); bays.forEach(([a, z], i) => { bay(n, [a, z], 5.1, PLINTH - 0.25, [z - 1.45, z - 0.15], 8.1); if (i === 2) { n.blind(doors[i], C.slats, 0.35); for (let y = 0.3; y < 3.8; y += 0.32) n.box(a, z, y, y + 0.08, -0.35, -0.29, C.frame); } else pane(n, doors[i], {frame: C.frame, glass: C.glass, lights: i ? 6 : 4, transoms: [2.75], bar: 0.09, depth: 0.35}); });
    box(n, wide, 1); glass(n, W[0], 12); box(n, tall, 1); n.patch(24.6, 25.6, 15.6, 22.1, 0.045, C.white); n.patch(25.6, 28, 21.4, 22.1, 0.045, C.white); glass(n, W[1], 3, [17.9]);

    const s = wall([21.9, 41.5], [-42.7, 41.5]), long = [1, 30.2, 17, 21.2], end = [60.8, s.len + 0.02, 16.2, 20.9], S = [inside(long), inside(end)];
    const marks: [P2, P2][] = [[[2.8, 8.3], [2.95, 5.2]], [[9.3, 15.5], [9.6, 12]], [[16.3, 22.7], [16.6, 18.9]], [[23.4, 29.9], [23.6, 25.9]], [[30.6, 37], [30.7, 33]], [[37.8, 44.4], [38, 40]], [[45.1, 52], [45.5, 47.2]], [[52.7, 59.2], [53, 54.6]]];
    cut(s, rect(0, s.len, PLINTH, TALL), S, C.panel, 0.2); joints(s, 0, s.len, PLINTH, TALL, 7.18, [12.7, 15.5, 18.3, 21.1], [opening(1, 30.2, 17, 21.2), opening(60.8, 65.5, 16.2, 20.9)]);
    cut(s, rect(0, s.len, 0, PLINTH), marks.map(([[a, z]]) => opening(a, z, STREET + 1.5, PLINTH - 0.3)), C.brick, 0.35); for (const [e, w] of marks) bay(s, e, STREET + 1.5, PLINTH - 0.3, w, STREET + 4.7);
    box(s, long, 0.8); glass(s, S[0], 28, [], 0.08); box(s, end, 1); glass(s, S[1], 4); sign(s, 54.4, STREET + 15.8, 1.1);
    const e = wall([21.9, 34], [21.9, 41.5]); cut(e, rect(0, e.len, PLINTH, TALL)); cut(e, rect(0, e.len, 0, PLINTH), [], C.brick); joints(e, 0, e.len, PLINTH, TALL, 3.75, [12.7, 15.5, 18.3, 21.1]);
    const i = wall([21.9, 8.3], [21.9, 34]); cut(i, rect(0, i.len, WIDE - 0.5, TALL)); joints(i, 0, i.len, WIDE - 0.5, TALL, 7.2, [21.1]);
    const k = wall([-42.7, 8.3], [21.9, 8.3]); cut(k, rect(0, k.len, FRONT - 0.6, TALL)); joints(k, 0, k.len, CORNER + 0.1, TALL, 7.2, [18.3, 21.1]);
    flat([[-42.7, 8.3], [21.9, 8.3], [21.9, 41.5], [-42.7, 41.5]], TALL, 0.12, C.joint, C.roof, [], 0.05);
  }

  // ==== Lower block along the car park, its front with tall white frames on the square
  {
    const s = wall([20.6, -41.5], [42.8, -41.5]), top = [10.5, 21.5, 13.1, 16.6], T0 = inside(top), frames = [[0.1, 2.75], [3.4, 6.4], [7.05, 10.1], [10.75, 13.9], [14.55, 17.7], [18.3, 21.4]], tallOnes = frames.map(([a, z]) => opening(a + 0.3, z - 0.3, 0.06, 6.95));
    cut(s, rect(0, s.len, 0, WIDE), [T0, ...tallOnes], C.panel, 0.2); joints(s, 0, s.len, 7.3, WIDE, 3.7, [10.1, 13, 15.9], [opening(10.5, 21.5, 13.1, 16.6)]);
    box(s, top, 0.9); glass(s, T0, 7);
    frames.forEach(([a, z], i) => { box(s, [a, z, 0, 7.25], 0.55, 0.3, false); const h = tallOnes[i]; pane(s, h, {frame: C.frame, glass: C.glass, lights: 2, transoms: [2.65, 5.05], bar: 0.09, depth: 0.2}); slats(s, h.t - h.w / 2 + 0.1, h.t + h.w / 2 - 0.1, 2.72, 4.98, -0.13); });
    sign(s, 4.4, 15.95, 0.95); strokeLetters(s, 'DE BEREN', 7.7, 8, 0.14, 0.55, C.sign, 3.1, 0.13, 0.08); s.disc(5.4, 8, 0.42, 0.1, C.slats);

    const e = wall([42.8, -41.5], [42.8, 34]); cut(e, [[0, 2.75], [66, 2.75], [66, 4.7], [e.len, 4.7], [e.len, WIDE], [0, WIDE]]); e.wall([[0, 0], [e.len, 0], [e.len, 4.7], [66, 4.7], [66, 2.75], [0, 2.75]], [], C.dark);
    joints(e, 0, e.len, 4.7, WIDE, 7.55, [7.4, 10.1, 13, 15.9], [opening(4.3, 20.2, 7.1, 15.8)]); e.slab(rect(4.3, 20.2, 7.1, 15.8), 0, 0.18, C.poster); e.slab(rect(4.3, 20.2, 7.1, 8.7), 0.18, 0.23, C.white);
    const n = wall([42.8, 34], [21.9, 34]), marks: [P2, P2][] = [[[1, 6], [1.3, 3.8]], [[7, 11.9], [7.3, 9.8]], [[12.8, 17.6], [13.1, 15.6]]];
    cut(n, rect(0, n.len, PLINTH, WIDE)); joints(n, 0, n.len, PLINTH, WIDE, 3, [12.7, 15.5]); cut(n, rect(0, n.len, 0, PLINTH), marks.map(([[a, z]]) => opening(a, z, STREET + 1.5, PLINTH - 0.4)), C.brick, 0.35); for (const [m, w] of marks) bay(n, m, STREET + 1.5, PLINTH - 0.4, w, STREET + 4.5);
    const w = wall([20.6, 8.3], [20.6, -41.5]); cut(w, rect(0, w.len - 1.4, FRONT - 0.6, WIDE)); w.wall(rect(w.len - 1.4, w.len, 0, WIDE), [], C.panel); joints(w, 0, w.len, FRONT + 0.1, WIDE, 7.1, [15.9]);
    flat([[20.6, -41.5], [42.8, -41.5], [42.8, 34], [21.9, 34], [21.9, 8.3], [20.6, 8.3]], WIDE, 0.12, C.joint, C.roof, [], 0.05);
  }

  // ==== Dark brick block on the corner of the square, white boxes round its windows
  {
    const w = wall([-42.7, 8.3], [-42.7, -15.2]), a = [3.6, w.len - 0.2, 6.1, 11.2], g = [7.5, w.len + 0.55, 0, 5.05], ha = inside(a), hg = opening(7.8, w.len - 0.1, 0.06, 4.75);
    cut(w, rect(0, w.len, 0, CORNER), [ha, hg], C.dark, 0.2); box(w, a, 0.8); glass(w, ha, 11, [9.35]); slats(w, a[0] + 0.4, a[1] - 0.4, 9.42, 10.8, -0.13); box(w, g, 0.55, 0.3, false); glass(w, hg, 9, [2.75, 3.75]);
    const s = wall([-42.7, -15.2], [-24, -23.1]), c = [5.3, 15, 9.3, 13.3], d = [-0.55, 15.6, 0, 5.05], hc = inside(c), hd = opening(0.1, 15.3, 0.06, 4.75);
    cut(s, rect(0, s.len, 0, CORNER), [hc, hd], C.dark, 0.2); box(s, c, 0.9); glass(s, hc, 6, [11.9]); box(s, d, 0.55, 0.3, false); glass(s, hd, 9, [2.75, 3.75]); strokeLetters(s, 'BOULES', 7.6, 4.2, 0.02, 0.5, C.sign, 2.2, 0.12, 0.08);
    const r = wall([-24, -23.1], [-23.5, -21.7]); cut(r, rect(0, r.len, 0, CORNER), [], C.dark); const i = wall([-23.5, -21.7], [-23.5, 8.3]); cut(i, rect(0, i.len, FRONT - 0.6, CORNER), [], C.dark);
    flat([[-42.7, -15.2], [-24, -23.1], [-23.5, -21.7], [-23.5, 8.3], [-42.7, 8.3]], CORNER, 0.12, C.joint, C.roof, [], 0.05);
  }

  // ==== Light brick front: ten bays of glass between eleven piers
  {
    const s = wall([-23.5, -21.7], [20.6, -40.1]), piers = Array.from({length: 11}, (_, i) => 3.25 + i * 4.255), top = 11.55, holes = piers.slice(0, 10).map(t => opening(t + 0.34, t + 3.915, 0.06, top)), D = 0.5;
    cut(s, rect(0, s.len, 0, FRONT), holes, C.brick, D);
    holes.forEach((h, i) => {
      const [a, z] = [h.t - h.w / 2, h.t + h.w / 2]; s.patch(a, z, 7.05, 8.25, -0.22, C.brick); s.quad([a, 7.05, -D], [z, 7.05, -D], [z, 7.05, -0.22], [a, 7.05, -0.22], C.brick); s.quad([a, 8.25, -0.22], [z, 8.25, -0.22], [z, 8.25, -D], [a, 8.25, -D], C.joint);
      s.glaze(opening(a, z, 8.25, top), {frame: C.frame, glass: C.glass, lights: 3, transoms: [10.45], bar: 0.09, rail: true, depth: 0.14}, -D + 0.14);
      s.glaze(opening(a, z, 0.06, 4.62), {frame: C.frame, glass: C.glass, lights: 4, transoms: [2.6], bar: 0.09, rail: true, depth: 0.14}, -D + 0.14); s.glaze(opening(a, z, 4.62, 7.05), {frame: C.frame, glass: C.glass, lights: 2, bar: 0.09, rail: true, depth: 0.14}, -D + 0.14);
      for (let y = 4.95; y < 6.9; y += 0.27) s.box(a + 0.02, z - 0.02, y, y + 0.07, -D + 0.12, -D + 0.24, C.slats);
      if (i === 5) { s.slab(Array.from({length: 16}, (_, k): P2 => [h.t + 0.8 * Math.cos(k * Math.PI / 8), 3.55 + 0.62 * Math.sin(k * Math.PI / 8)]), -D + 0.12, -D + 0.18, C.yellow); strokeLetters(s, 'PATHE', h.t, 3.6, -D + 0.24, 0.62, C.sign, 1.6, 0.11); }
      solidBox(s, a - 0.45, z + 0.45, 4.55, 4.68, -0.02, 1.1, C.frame); for (const t of [a - 0.3, h.t, z + 0.3]) s.box(t - 0.03, t + 0.03, 4.4, 4.55, 0.02, 1.05, C.frame);
    });
    for (const t of piers) { s.box(t - 0.33, t + 0.33, 0, 2.55, 0, 0.32, C.white); s.box(t - 0.33, t + 0.33, 2.55, 11.7, 0, 0.16, C.brick); s.box(t - 0.36, t + 0.36, 11.7, 12.35, 0, 0.42, C.white); }
    flat([[-23.5, -21.7], [20.6, -40.1], [20.6, 8.3], [-23.5, 8.3]], FRONT, 0.12, C.joint, C.roof, [], 0.05);
    // plant room behind it
    const p: P2[] = [[-7.8, -16], [4.4, -16], [4.4, 8.2], [-7.8, 8.2]]; for (const [i, q] of p.entries()) if (i !== 2) plain(q, p[(i + 1) % 4], FRONT - 0.1, 19.6, C.slats); flat(p, 19.6, 0.1, C.joint, C.roof, [2], 0.04);
  }
}
