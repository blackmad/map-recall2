import type {BuildingTools} from './cultural-builders';
import {opening, rect, solidBox, strokeLetters, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit, type P3} from './plain-hall-kit';
import source from './herdenkingskerk-footprints.json';

/**
 * Herdenkingskerk, Postjesweg 150 (1964): a brick church hall with a south wall of small windows in white concrete, under a roof that dips and rises again,
 * between low flat wings. North, east and south sides are measured on panoramas of 2021 and 2025 laid flat, the roofs on the national height
 * scan. The west walls are plain brick (panorama of April 2021); the wall between west wing and yard is on no photo.
 *
 * Axes: `u` east, `v` north; y = 0 is the pavement, 0.6 m below Amsterdam level.
 */
const C = {brick: 'brick', stone: 'concrete', white: 'white', dark: 'dark', glass: 'glass', red: 'red', flat: 'pink', roof: 'slate', pipe: 'ochre'} as const;
const LOW = 3.2, W = -3.2, E = 9.1, S = -8.2, N = 11.3, DIP = 7;
/** Top of the church hall: high in the south, lowest at the narrow windows, higher again in the north. */
const top = (_u: number, v: number) => v < DIP ? 8.95 + (DIP - v) * 0.092 : 8.95 + (v - DIP) * 0.186;

export function buildHerdenkingskerk(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, sheet, flat, plain, tri} = hallKit(tools, source.anchorRD, source.anchorRD as P2, 0, C.brick);
  /** Rows of small windows in white concrete, every other row half a step aside, each with a fin on its left. */
  const grid = (f: Front, t0: number, cols: number, rows: number, y0: number, pitch = 0.7, high = 1.09) => {
    const hs: Hole[] = []; for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const t = t0 + (k + 0.5) * pitch + (r % 2 ? 0.07 : -0.07); hs.push(opening(t - 0.17, t + 0.17, y0 + r * high + 0.14, y0 + (r + 1) * high - 0.12)); }
    const a = t0, z = t0 + cols * pitch, y1 = y0 + rows * high; cut(f, rect(a, z, y0, y1), hs, C.stone, 0.18); hs.forEach(h => { f.face(rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1), [], -0.17, C.glass); f.box(h.t - 0.25, h.t - 0.19, h.y0 - 0.04, h.y1 + 0.04, -0.01, 0.1, C.stone); }); for (let r = 0; r <= rows; r++) f.box(a, z, y0 + r * high - 0.05, y0 + r * high + 0.05, -0.01, 0.13, C.stone);
    return {a, z, y0, y1};
  };

  // ==== Church hall
  {
    const s = wall([W, S], [E, S]), g = grid(s, 0.9, 15, 6, LOW + 0.05), T = top(0, S) - 0.06; s.wall(rect(0, g.a, 0, T), [], C.brick); s.wall(rect(g.z, s.len, 0, T), [], C.brick); s.wall(rect(g.a, g.z, g.y1, T), [], C.stone);
    for (const [f, side] of [[wall([E, S], [E, N]), 1], [wall([W, N], [W, S]), -1]] as [Front, number][]) {
      const t = (v: number) => side > 0 ? v - S : N - v, y = (v: number) => top(0, v) - 0.06, a = t(side > 0 ? 7.1 : 9.2), q = grid(f, a, 3, 5, LOW + 0.05), poly = (v0: number, v1: number, low: number) => { const p: P2[] = [[t(v0), low], [t(v1), low], [t(v1), y(v1)], ...(v0 < DIP && v1 > DIP ? [[t(DIP), y(DIP)] as P2] : []), [t(v0), y(v0)]]; f.wall(side > 0 ? p : [...p].reverse(), [], C.brick); };
      poly(S, DIP, 0); poly(DIP, 7.1, 0); poly(7.1, 9.2, q.y1); poly(9.2, N, 0); if (side > 0) { f.box(t(-6) - 0.05, t(-6) + 0.05, 3.75, 4.8, 0.02, 0.1, C.white); f.box(t(-6) - 0.3, t(-6) + 0.3, 4.36, 4.46, 0.02, 0.1, C.white); }
    }
    const n = wall([E, N], [W, N]), slit = opening(5.4, 6.05, 5.4, 8.5), reds = [1.55, 8.45].map(t => opening(t - 0.52, t + 0.52, 3.9, 4.95)); cut(n, rect(0, n.len, 0, top(0, N) - 0.06), [slit, ...reds]); pane(n, slit, {frame: C.dark, glass: C.glass, lights: 1}); reds.forEach(h => { n.blind(h, C.red, 0.06); for (let k = 1; k < 6; k++) n.box(h.t - 0.5, h.t + 0.5, h.y0 + k * 0.175, h.y0 + k * 0.175 + 0.03, -0.07, -0.02, C.red); });
    const o = 0.16; sheet([[W - o, S - 0.55], [E + o, S - 0.55], [E + o, DIP], [W - o, DIP]], top, C.roof, [0, 1, 3], 0.05); sheet([[W - o, DIP], [E + o, DIP], [E + o, N + o], [W - o, N + o]], top, C.roof, [1, 2, 3], 0.05);
    const lip = (u: number, v0: number, v1: number, x: number) => { const y0 = top(u, v0) + 0.05, y1 = top(u, v1) + 0.05, a = u + x, p = (q: number, v: number, y: number): P3 => [q, v, y]; tri([p(a, v0, y0 - 0.3), p(a, v1, y1 - 0.3), p(a, v1, y1)], C.stone); tri([p(a, v0, y0 - 0.3), p(a, v1, y1), p(a, v0, y0)], C.stone); };
    lip(E + o, S - 0.55, DIP, 0.04); lip(E + o, DIP, N + o, 0.04); lip(W - o, DIP, S - 0.55, -0.04); lip(W - o, N + o, DIP, -0.04); solidBox(s, -o - 0.03, s.len + o + 0.03, T - 0.3, T + 0.11, 0, 0.6, C.stone); solidBox(n, -o - 0.03, n.len + o + 0.03, top(0, N) - 0.25, top(0, N) + 0.07, 0, o + 0.05, C.stone);
    const c = wall([W, 6.95], [W, 5.95]); c.prism(rect(0, 1, 0, 10.4), 0, 1, C.brick); c.box(-0.05, 1.05, 10.4, 10.48, -0.03, 1.05, C.stone);
  }

  // ==== Low wings
  {
    const Y = LOW - 0.07, s = wall([-8.1, -13.45], [14, -13.35]), at0 = (u: number) => u + 8.1, ws = [opening(at0(7.35), at0(9.6), 0.8, 1.8), opening(at0(11.2), at0(13.4), 0.8, 1.8)]; s.wall(rect(0, at0(0.8), 0, Y), [], C.brick); cut(s, rect(at0(6.9), s.len, 0, Y), ws); ws.forEach(h => { pane(s, h, {frame: C.dark, glass: C.glass, lights: 3}); s.box(h.t - h.w / 2 - 0.04, h.t + h.w / 2 + 0.04, 0.68, 0.8, -0.04, 0.07, C.stone); }); s.wall(rect(at0(0.8), at0(6.9), 2.85, Y), [], C.brick);
    strokeLetters(s, 'HERDENKINGSKERK', at0(12.5), 2.42, 0.03, 0.17, C.white, 2.2, 0.08); s.box(at0(-0.9), at0(-0.55), 1.7, 1.85, -0.01, 0.05, C.white); s.box(at0(7.05), at0(7.4), 2.05, 2.2, -0.01, 0.05, C.dark);
    // entrance, two metres back, glass between white columns
    const e = wall([0.8, -11.4], [6.9, -11.4]); for (const [a, z] of [[0, 1.68], [2.18, 3.95], [4.45, 6.1]]) { const h = opening(a + 0.02, z - 0.02, 0.05, 2.85); pane(e, h, {frame: C.dark, glass: C.glass, lights: 2, transoms: [2.1], depth: 0.05, bar: 0.08}); } for (const a of [1.68, 3.95]) solidBox(e, a, a + 0.5, 0, 2.85, -0.05, 0.3, C.stone); e.box(0, 6.1, 0, 0.05, -0.3, 0.02, C.stone); plain([0.8, -13.4], [0.8, -11.4], 0, 2.85); plain([6.9, -11.4], [6.9, -13.4], 0, 2.85); sheet([[0.8, -13.4], [6.9, -13.4], [6.9, -11.2], [0.8, -11.2]], () => 2.9, C.stone, [], 0.05);
    const f = wall([14, -13.35], [13.7, 11.3]), hs = Array.from({length: 11}, (_, k) => opening(3.77 + 1.84 * k, 5.27 + 1.84 * k, 1.05, 2.75)); cut(f, rect(0, f.len, 0, Y), hs); hs.forEach(h => { pane(f, h, {frame: C.white, glass: C.glass, lights: 1, transoms: [2.35], bar: 0.1}); f.box(h.t - 0.8, h.t + 0.8, 0.95, 1.05, -0.04, 0.09, C.white); }); for (const t of [0.35, 12.7]) f.box(t, t + 0.09, 0, 2.85, 0.03, 0.12, C.pipe);
    const n = wall([13.7, 11.3], [E, 11.3]); n.wall(rect(0, n.len, 0, Y), [], C.brick); n.box(4.05, n.len, 0.05, 2.85, -0.02, 0.06, C.stone);
    const w = wall([W, 11.2], [-16.85, 11]), rs = Array.from({length: 7}, (_, k) => opening(1.25 + 1.72 * k, 2.8 + 1.72 * k, 2.2, 2.82)); cut(w, rect(0, w.len, 0, Y), rs); rs.forEach(h => { w.blind(h, C.red, 0.08); }); w.box(0.02, 0.85, 0.05, 2.85, -0.02, 0.06, C.stone);
    plain([-16.85, 11], [-16.8, 6.6], 0, Y); plain([-16.8, 6.6], [-8.2, 6.65], 0, Y); plain([-8.2, 6.65], [-8.1, -13.45], 0, Y);
    flat([[-8.1, -13.45], [14, -13.35], [13.7, 11.3], [E, 11.3], [W, 11.2], [-16.85, 11], [-16.8, 6.6], [-8.2, 6.65]], LOW, 0.34, C.stone, C.flat, [3], 0.12);
  }
}
