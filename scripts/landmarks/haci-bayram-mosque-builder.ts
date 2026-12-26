import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, round, solidBox, strokeLetters, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './haci-bayram-mosque-footprints.json';

/**
 * Hacı Bayram mosque in Osdorp, in a brown brick building of 1931: two wings at right angles under hipped tile roofs with white gutters, dormers on
 * the courtyard, a white canopy and a grey corrugated annex. West, east and courtyard sides are measured on panoramas of 2019 to 2025 laid flat,
 * roofs on the national height scan. The north side stands behind trees and shows only small high windows at its east end; the rest repeats them.
 *
 * Axes: `v` runs along the west wing, `u` along the north wing; y = 0 is the courtyard, 0.85 m below Amsterdam level.
 */
const C = {brick: 'brick', foot: 'greyBrick', white: 'concrete', frame: 'frame', glass: 'glass', tile: 'slate', grey: 'pink', panel: 'blue', dark: 'dark', roof: 'ochre'} as const;
const A = 5.5, B = 3.72;
/** Round-headed opening from `a` to `z`. */
const arched = (a: number, z: number, y0: number, y1: number) => round((a + z) / 2, z - a, y0, y1);

export function buildHaciBayramMosque(_w: number, _d: number, tools: BuildingTools) {
  const {cut, pane, sheet, flat, plain, wall} = hallKit(tools, source.anchorRD, [114281.484, 485792.222], -17.5, C.brick);
  const window = (f: Front, h: Hole, lights = 1, transoms: number[] = []) => { pane(f, h, {frame: C.frame, glass: C.glass, lights, transoms, bar: 0.13, depth: 0.1}); f.box(h.t - h.w / 2 - 0.06, h.t + h.w / 2 + 0.06, h.y0 - 0.1, h.y0 + 0.03, 0, 0.09, C.foot); };
  const foot = (f: Front, gaps: Hole[] = []) => { let p = 0; for (const h of [...gaps, null]) { const q = h ? h.t - h.w / 2 - 0.02 : f.len; if (q > p + 0.05) f.box(p, q, 0, 0.42, -0.02, 0.045, C.foot); if (h) p = h.t + h.w / 2 + 0.02; } };
  /** White boarded gutter that stands out from a wall. */
  const gutter = (p: P2, q: P2, y: number, out: number, l = out, r = out) => { const f = wall(p, q); solidBox(f, -l, f.len + r, y - 0.2, y + 0.06, -0.1, out, C.white); };
  const door = (f: Front, h: Hole, glazed: number) => { f.blind(h, C.frame, 0.16); const w = h.w / 2 - 0.12; if (glazed) { const g = {...h, w: h.w - 0.24, y0: glazed, y1: h.y1 - 0.12, rise: h.rise ? h.rise - 0.1 : 0}; f.slab(outline(g), -0.15, -0.11, C.glass); f.box(h.t - w, h.t + w, glazed + 0.72, glazed + 0.8, -0.11, -0.06, C.frame); } };

  // ==== West wing
  {
    const w = wall([-15.5, 11.8], [-15.5, -12.2]), t = (x: number) => x - 1.2, up = [5.8, 6.9, 7.95].map(c => opening(t(c - 0.42), t(c + 0.42), 4.28, 5.3)), high = Array.from({length: 9}, (_, k) => opening(t(10.15 + 1.36 * k), t(11.15 + 1.36 * k), 4.72, 5.28)), low = Array.from({length: 11}, (_, k) => opening(t(7.42 + 1.36 * k), t(8.47 + 1.36 * k), 1.25, 2.5)), d = arched(t(3.55), t(5.05), 0.06, 2.85);
    cut(w, rect(0, w.len, 0, A), [...up, ...high, ...low, d]); [...up, ...high, ...low].forEach(h => window(w, h)); door(w, d, 0); foot(w, [d]);
    const s = plain([-15.5, -12.2], [-7, -12.2], 0, A); foot(s); s.box(2.6, 4.9, 2.85, 3.55, 0, 0.35, C.white); const nw = wall([-7, 11.8], [-15.5, 11.8]), nh = Array.from({length: 5}, (_, i) => [opening(0.7 + i * 1.7, 1.5 + i * 1.7, 2.35, 3.0), opening(0.6 + i * 1.7, 1.6 + i * 1.7, 4.72, 5.28)]).flat(); cut(nw, rect(0, nw.len, 0, A), nh); nh.forEach(h => window(nw, h)); foot(nw);
    const e = wall([-7, -12.2], [-7, 11.8]), x = (q: number) => q - 0.8, hi = Array.from({length: 7}, (_, k) => opening(x(2.38 + 1.36 * k), x(3.38 + 1.36 * k), 4.68, 5.24)), a1 = arched(x(2.42), x(4.12), 0.12, 2.82), a2 = arched(x(6.15), x(7.85), 0.12, 2.82), sq = opening(x(10.3), x(11.5), 0.1, 2.15), side = opening(11.85, 12.75, 0.1, 2.15);
    cut(e, [[0, 0], [11.9, 0], [11.9, B - 0.02], [e.len, B - 0.02], [e.len, A], [0, A]], [...hi, a1, a2, sq, side].filter(h => h.t + h.w / 2 < 11.75)); hi.forEach(h => window(e, h)); door(e, a1, 1.2); door(e, a2, 1.2); door(e, sq, 1.2); e.box(a2.t - 0.05, a2.t + 0.05, 0.15, 2.65, -0.12, -0.05, C.frame); foot(e, [a1, a2, sq, {...side, t: 17.85, w: 12.1}]);
    strokeLetters(e, 'OSDORP', x(5.3), 4.25, 0.05, 0.24, C.white, 1.4, 0.06); strokeLetters(e, 'HACI BAYRAM CAMII', x(5.45), 3.76, 0.05, 0.27, C.white, 3.45, 0.065); e.box(x(3.2), x(3.62), 3.55, 3.97, 0, 0.08, C.white); e.box(x(7.3), x(7.72), 3.55, 3.97, 0, 0.08, C.white);
    for (const [f, q] of [[e, 0.55], [w, 23.4]] as [Front, number][]) f.box(q - 0.05, q + 0.05, 0.1, A - 0.15, 0.02, 0.13, C.grey);
    const m = -11.25, R = 10.05, n0 = 12.45, s0 = -12.85, l = -16.2, r = -6.3, n1 = 6.3, s1 = -6.7, k = (R - A) / 4.95; sheet([[l, n0], [l, s0], [m, s1], [m, n1]], u => A + (u - l) * k, C.tile); sheet([[r, s0], [r, n0], [m, n1], [m, s1]], u => A + (r - u) * k, C.tile); sheet([[r, n0], [l, n0], [m, n1]], (_u, v) => A + (n0 - v) * (R - A) / (n0 - n1), C.tile); sheet([[l, s0], [r, s0], [m, s1]], (_u, v) => A + (v - s0) * (R - A) / (s1 - s0), C.tile);
    const c: P2[] = [[-15.5, 11.8], [-15.5, -12.2], [-7, -12.2], [-7, 11.8]]; c.forEach((p, i) => gutter(p, c[(i + 1) % 4], A, 0.75)); sheet([[-16.15, -12.8], [-6.35, -12.8], [-6.35, 12.4], [-16.15, 12.4]], () => A, C.white);
    // solar panels on the courtyard slope, chimney on the ridge
    for (const [a, z, q, y] of [[-9.6, 3.6, 0.25, 1.55], [-9.0, 3.6, 1.7, 3.0]]) sheet([[r - q, a], [r - q, z], [r - y, z], [r - y, a]], u => A + (r - u) * k + 0.08, C.panel, undefined, 0.12);
    const h = wall([-11.7, 3.3], [-10.8, 3.3]); solidBox(h, 0, 0.9, 9.2, 10.95, -0.9, 0, C.brick); solidBox(h, -0.06, 0.96, 10.95, 11.07, -0.96, 0.06, C.white);
  }
  // ==== North wing
  {
    const e = wall([16.3, -0.4], [16.3, 11.8]), d = arched(8.75, 10.1, 0.06, 2.45); cut(e, rect(0, e.len, 0, B), [d]); door(e, d, 0); foot(e, [d]);
    const n = wall([16.3, 11.8], [-7, 11.8]), hs = Array.from({length: 13}, (_, k) => opening(1.1 + k * 1.7, 1.9 + k * 1.7, 2.35, 3.0)); cut(n, rect(0, n.len, 0, B), hs); hs.forEach(h => window(n, h)); foot(n);
    const s = wall([-7, -0.4], [16.3, -0.4]), ws = [opening(0.7, 1.7, 0.1, 2.2), opening(2.6, 4.2, 1.0, 2.2), opening(5.2, 6.8, 1.0, 2.2), opening(8.2, 9.8, 1.0, 2.2), opening(11.2, 12.2, 0.1, 2.2)]; cut(s, rect(0, s.len, 0, B), ws); ws.forEach(h => (h.y0 < 0.5 ? door(s, h, 1.2) : window(s, h, 2)));
    const v0 = 5.1, R = 9.95, x = 17, kn = (R - B) / (12.5 - v0), ks = (R - B) / (v0 + 1.05), ke = (R - B) / (x - 10.8); sheet([[-11.1, v0], [10.8, v0], [x, 12.5], [-7, 12.5], [-7, 10.4], [-6.3, 10.34]], (_u, v) => R - (v - v0) * kn, C.tile); sheet([[-11.1, v0], [-6.3, 0.75], [-7, 0.7], [-7, -1.05], [x, -1.05], [10.8, v0]], (_u, v) => R - (v0 - v) * ks, C.tile); sheet([[x, -1.05], [x, 12.5], [10.8, v0]], u => B + (x - u) * ke, C.tile);
    gutter([-7, -0.4], [16.3, -0.4], B, 0.7, 0, 0.75); gutter([16.3, -0.4], [16.3, 11.8], B, 0.75); gutter([16.3, 11.8], [-7, 11.8], B, 0.75, 0.75, 0); sheet([[-7, -1], [16.95, -1], [16.95, 12.45], [-7, 12.45]], () => B, C.white);
    const dormer = (p: P2, q: P2, deep: number, y0: number, y1: number, face: 'pink' | 'concrete') => { const f = wall(p, q), L = f.len, h = opening(0.16, L - 0.16, y0 + 0.28, y1 - 0.2); f.wall(rect(0, L, y0, y1), [h], face); f.rim(outline(h), -0.12, 0, face, true); pane(f, h, {frame: C.frame, glass: C.glass, lights: 2, bar: 0.11, depth: 0.08}); f.tris([[0, y0, 0], [0, y1, 0], [0, y1, -deep]], face); f.tris([[L, y0, 0], [L, y1, -deep], [L, y1, 0]], face); solidBox(f, -0.1, L + 0.1, y1, y1 + 0.13, -deep - 0.1, 0.12, C.grey); };
    for (const u of [-4.8, -1.6, 1.5, 4.6, 7.8]) dormer([u, 0.55], [u + 1.95, 0.55], 1.5, 5.3, 6.75, C.grey); dormer([14.6, 3.6], [14.6, 5.8], 1.35, B + (x - 14.6) * ke - 0.02, 7.45, C.white);
    for (const [a, z, q, y] of [[-6, 10.2, 3.95, 5.3], [-7.6, 9.8, 5.4, 6.0]]) sheet([[a, q - 1.05], [z, q - 1.05], [z, y - 1.05], [a, y - 1.05]], (_u, v) => R - (v0 - v) * ks + 0.08, C.panel, undefined, 0.12);
  }
  // ==== Courtyard: white canopy on posts and the corrugated annex
  {
    const T = 3.05, f = wall([-6.95, -4.35], [7.7, -4.35]); sheet([[-6.95, -4.35], [7.7, -4.35], [7.7, -0.45], [-6.95, -0.45]], (_u, v) => 2.75 + (v + 4.35) * 0.16, C.white, [0, 1, 2, 3], 0.08); solidBox(f, 0, f.len, 2.42, 2.76, -0.14, 0.03, C.white); for (const t of [0.15, 3.5, 7, 10.5, 14.3]) solidBox(f, t - 0.09, t + 0.09, 0, 2.42, -0.16, 0, C.white);
    const c: P2[] = [[7.7, -12.5], [13.85, -12.5], [13.85, -0.42], [7.7, -0.42]]; c.slice(0, 4).forEach((p, i) => { if (i === 2) return; const g = wall(p, c[(i + 1) % 4]), h = i === 0 ? opening(1.35, 3.95, 0.95, 2.3) : i === 3 ? opening(6.2, 7.2, 0.08, 2.2) : opening(3, 5, 0.95, 2.2); cut(g, rect(0, g.len, 0, T), [h], C.grey); if (i === 3) g.blind(h, C.frame, 0.12); else pane(g, h, {frame: C.frame, glass: C.glass, lights: 2, bar: 0.12, depth: 0.1}); for (let y = 0.3; y < T - 0.2; y += 0.3) for (const [a, z] of y > h.y0 - 0.1 && y < h.y1 + 0.05 ? [[0.02, h.t - h.w / 2 - 0.05], [h.t + h.w / 2 + 0.05, g.len - 0.02]] : [[0.02, g.len - 0.02]]) g.box(a, z, y, y + 0.05, -0.01, 0.045, C.grey); }); flat(c, T + 0.05, 0.14, C.grey, C.roof, [2], 0.06);
    for (let k = 0; k < 4; k++) for (const v of [-11.6, -7.6]) { const u = 8.1 + k * 1.4; sheet([[u, v], [u + 1.2, v], [u + 1.2, v + 3.4], [u, v + 3.4]], q => T + 0.03 + (k % 2 ? u + 1.2 - q : q - u) * 0.22, C.panel, [0, 1, 2, 3], 0.05); }
  }
}
