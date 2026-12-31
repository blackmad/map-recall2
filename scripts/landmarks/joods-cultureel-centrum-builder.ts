import type {BuildingTools} from './cultural-builders';
import {opening, rect, solidBox, strokeLetters, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './joods-cultureel-centrum-footprints.json';

/**
 * Joods Cultureel Centrum in Buitenveldert (1967): a long white brick block of two floors, a high hall behind it with blue panels and windows under
 * its roof, low rooms along two sides of the hall, and a thin concrete canopy over the entrance. East, south and west sides are measured on
 * panoramas of 2020 to 2024 laid flat, heights on the national height scan. The garden side of the hall shows only through trees, so its panes are
 * approximate; the spiral escape stair and the ramp railing are left out.
 *
 * Axes: `v` runs north, `u` east; y = 0 is the pavement, 0.7 m below Amsterdam level.
 */
const C = {brick: 'greyBrick', edge: 'concrete', frame: 'frame', glass: 'glass', blue: 'blue', panel: 'slate', roof: 'pink', door: 'bronze', dark: 'dark'} as const;
const TOP = 7.2, HALL = 10.1, LOW = 5.8;

export function buildJoodsCultureelCentrum(_w: number, _d: number, tools: BuildingTools) {
  const {cut, pane, flat, plain, wall} = hallKit(tools, source.anchorRD, [119162.832, 482796.492], 0.4, C.brick);
  const window = (f: Front, h: Hole, lights = 1, transoms: number[] = []) => pane(f, h, {frame: C.frame, glass: C.glass, lights, transoms, bar: 0.07, depth: 0.14});
  const panel = (f: Front, h: Hole, c: 'blue' | 'slate') => f.blind(h, c, 0.1);
  /** Window wall: posts and rails of white wood round columns of panes and panels, `rows` as [from, to, panel or none]. */
  const curtain = (f: Front, t0: number, t1: number, n: number, rows: [number, number, 'blue' | 'slate' | null][]) => {
    const w = (t1 - t0) / n, hs = rows.flatMap(([a, z, c]) => Array.from({length: n}, (_, k) => ({h: opening(t0 + k * w + 0.045, t0 + (k + 1) * w - 0.045, a, z), c, k})));
    const y0 = rows[0][0] - 0.08, y1 = rows[rows.length - 1][1] + 0.08; cut(f, rect(t0 - 0.03, t1 + 0.03, y0, y1), hs.map(q => q.h), C.frame, 0.12);
    hs.forEach(({h, c, k}) => { if (c) panel(f, h, c); else pane(f, h, {frame: C.frame, glass: C.glass, lights: 1, bar: 0.05, depth: 0.1}); if (!c && k % 2) f.box(h.t + h.w / 2 - 0.5, h.t + h.w / 2 - 0.44, h.y0, h.y1, -0.1, -0.03, C.frame); });
    return rect(t0 - 0.03, t1 + 0.03, y0, y1);
  };

  // ==== Front block. East side on the street: a window band, name on the canopy
  {
    const f = wall([12, -17.5], [12, 2.5]), t = (x: number) => x - 3, panes = [[10.2, 12.05], [12.15, 12.6], [12.7, 14.35], [14.6, 15.1], [15.2, 17.55], [17.7, 19.55], [19.65, 20.1], [20.2, 22.15]].map(([a, z]) => opening(t(a), t(z), 4.55, 5.85));
    cut(f, rect(0, f.len, 0, TOP - 0.05), panes); panes.forEach(h => window(f, h)); f.box(t(14.44), t(14.53), 0.3, 6.6, 0, 0.09, C.edge); f.box(t(3), t(17.3), 0.05, 1.05, 0, 0.12, C.panel);
  }
  {
    // south side: fourteen bays of windows over dark panels, the brick end on the left
    const f = wall([-28, -17.5], [12, -17.5]), t0 = 5.75, t1 = 39.75, bay = (t1 - t0) / 14, door = opening(24.95, 26.9, 0.06, 2.3), inner = t0 + 8 * bay, annex = 27.6;
    f.wall(rect(0, t0 - 0.03, 0, TOP - 0.05), [], C.brick); f.wall(rect(t1 + 0.03, f.len, 0, TOP - 0.05), [], C.brick); f.wall(rect(t0 - 0.03, t1 + 0.03, 6.03, TOP - 0.05), [], C.brick); f.box(4.0, 4.35, 2.1, 2.35, 0, 0.06, C.dark);
    curtain(f, t0, t1, 14, [[3.18, 3.82, 'slate'], [3.95, 5.95, null]]); f.wall(rect(t0 - 0.03, inner + 0.03, 0, 0.42), [], C.brick); curtain(f, t0, inner, 8, [[0.5, 1.12, 'slate'], [1.24, 3.02, null]]);
    cut(f, rect(inner + 0.03, t1 + 0.03, 0, 3.1), [door]); f.blind(door, C.door, 0.18); f.box((door.t) - 0.02, door.t + 0.02, 0.1, 2.25, -0.18, -0.14, C.dark); solidBox(f, inner + 0.1, annex, 2.62, 2.8, -0.05, 1.3, C.edge);
  }
  {
    // small glazed room before the south wall
    const s = wall([-0.5, -20], [12, -20]), hs = Array.from({length: 5}, (_, k) => opening(0.35 + k * 2.42, 2.65 + k * 2.42, 0.15, 2.72)); cut(s, rect(0, s.len, 0, 3.05), hs, C.edge, 0.12); hs.forEach(h => window(s, h));
    plain([-0.5, -17.5], [-0.5, -20], 0, 3.05); const e = wall([12, -20], [12, -17.5]), p = opening(0.2, 2.3, 0.15, 2.72); cut(e, rect(0, e.len, 0, 3.05), [p], C.edge, 0.12); window(e, p, 2); flat([[-0.5, -20], [12, -20], [12, -17.5], [-0.5, -17.5]], 3.12, 0.16, C.edge, C.roof, [2], 0.08);
  }
  {
    // west side on the car park: window band and the recessed second entrance
    const f = wall([-28, 4], [-28, -17.5]), t = (x: number) => x - 16, band = [[23.55, 24.8], [24.9, 27.25], [27.35, 29.8], [29.9, 32.25], [32.35, 34.7], [34.8, 36.95]].map(([a, z]) => opening(t(a), t(z), 4.6, 5.95)), door = opening(t(27.4), t(34.75), 0.05, 2.25);
    cut(f, rect(0, f.len, 0, TOP - 0.05), [...band, door]); band.forEach((h, k) => { window(f, h); if (k) f.box(h.t - h.w / 2 + 0.5, h.t - h.w / 2 + 0.56, 4.65, 5.9, -0.14, -0.06, C.frame); });
    f.glaze(door, {frame: C.panel, glass: C.glass, lights: 6, transoms: [0.95], bar: 0.09, rail: true, depth: 0.18}); f.box(door.t - 2.45, door.t - 0.02, 0.1, 0.9, -0.18, -0.09, C.panel);
    solidBox(f, t(27.2), t(34.9), 2.27, 2.45, -0.05, 0.35, C.edge); solidBox(f, t(32.0), t(32.35), 0, 2.27, -0.2, 0.3, C.brick);
    plain([-22.6, 4], [-28, 4], LOW - 0.07, TOP - 0.05);
    // north side beside the canopy: glass under a brick wall with one corner window
    const n = wall([12, 2.5], [-5.6, 2.5]), up = opening(5.1, 7.4, 4.55, 5.9), up2 = opening(11, 13.4, 4.55, 5.9), low = [opening(12.4, 14.6, 0.3, 2.75), opening(14.75, 16.95, 0.3, 2.75)];
    cut(n, rect(0, n.len, 0, TOP - 0.05), [up, up2, ...low]); window(n, up, 2); window(n, up2, 2); low.forEach(h => window(n, h, 1, [1.9]));
    flat([[-28, -17.5], [12, -17.5], [12, 2.5], [-5.7, 2.5], [-22.5, 2.5], [-22.5, 4], [-28, 4]], TOP, 0.14, C.edge, C.roof, [3, 4], 0.05);
  }

  // ==== High hall: brick to the south, blue panels over a strip of windows on the other sides
  {
    const sw: P2 = [-22.6, -4], w0: P2 = [-22.6, 2.5], nw: P2 = [-19.3, 17.8], ne: P2 = [-5.6, 17.8], se: P2 = [-5.6, -4];
    const strip = (p: P2, q: P2, base: number, n: number) => { const f = wall(p, q), L = f.len; f.face(rect(0, L, base, HALL - 0.05), [curtain(f, 0.2, L - 0.2, n, [[7.83, 8.9, null], [9.02, HALL - 0.2, 'blue']])], 0, C.brick); };
    plain(sw, [-5.6, -4], TOP - 0.07, HALL - 0.05); plain(w0, sw, TOP - 0.07, HALL - 0.05); strip(nw, w0, LOW - 0.07, 5); strip(ne, nw, LOW - 0.07, 5);
    const e = wall(se, ne), a = 6.47; e.wall(rect(0, a, TOP - 0.07, HALL - 0.05), [], C.brick); e.wall(rect(a, e.len, 0, 0.32), [], C.brick); e.wall(rect(e.len - 0.17, e.len, 0.32, HALL - 0.05), [], C.brick);
    curtain(e, a + 0.03, e.len - 0.2, 6, [[0.4, 1.2, null], [1.32, 3.0, null], [3.12, 5.3, null], [5.42, 6.5, 'blue'], [6.62, 8.9, null], [9.02, HALL - 0.13, 'blue']]); flat([sw, se, ne, nw, w0], HALL, 0.14, C.edge, C.roof, [], 0.05);
  }
  // ==== Low rooms round the hall
  {
    const a: P2 = [-28.05, 4], c: P2 = [-24.2, 18.4], d: P2 = [-23.2, 22.5], f = wall(c, a), near = opening(1.5, 2.6, 0.08, 2.15), w = opening(6.75, 7.25, 1.4, 2.1), far = opening(13.05, 14.55, 0.08, 2.15);
    cut(f, rect(0, f.len, 0, LOW - 0.05), [near, w, far]); [near, far].forEach(h => { f.blind(h, C.door, 0.12); f.box(h.t - 0.02, h.t + 0.02, 0.1, 2.1, -0.12, -0.08, C.dark); }); window(f, w); for (let k = 0; k < 7; k++) f.box(1 + k * 2, 1.05 + k * 2, LOW, LOW + 0.75, -0.02, 0.03, C.dark);
    plain(d, c, 0, LOW - 0.05); const n = wall([-3.1, 22.5], d), ns = Array.from({length: 6}, (_, k) => opening(1.2 + k * 3.2, 2.9 + k * 3.2, 1.0, 2.5)); cut(n, rect(0, n.len, 0, LOW - 0.05), ns); ns.forEach(h => window(n, h, 2));
    const e = wall([-3.1, 15], [-3.1, 22.5]), door = opening(5.6, 6.6, 0.08, 2.2); cut(e, rect(0, e.len, 0, LOW - 0.05), [door]); e.blind(door, C.door, 0.12); plain([-5.6, 15], [-3.1, 15], 0, LOW - 0.05);
    flat([a, [-22.6, 4], [-22.25, 4], [-19.3, 17.8], [-5.6, 17.8], [-5.6, 15], [-3.1, 15], [-3.1, 22.5], d, c], LOW, 0.14, C.edge, C.roof, [0, 1, 2, 3, 4], 0.05);
  }
  // ==== Entrance: glass porch under a thin canopy with the name on its edge
  {
    const g: P2[] = [[9.4, 2.5], [9.4, 5], [4.4, 5], [4.4, 2.5]]; g.slice(0, 3).forEach((p, i) => { const f = wall(p, g[i + 1]), n = i === 1 ? 4 : 2, w = f.len / n, hs = Array.from({length: n}, (_, k) => opening(k * w + 0.06, (k + 1) * w - 0.06, 0.12, 2.7)); cut(f, rect(0, f.len, 0, 2.85), hs, C.edge, 0.1); hs.forEach(h => pane(f, h, {frame: C.frame, glass: C.glass, lights: 1, transoms: [2.1], bar: 0.05, depth: 0.08})); });
    const c = wall([13.7, -1.8], [13.7, 7.3]); solidBox(c, 0, c.len, 2.82, 3.25, -1.66, 0, C.edge); solidBox(c, 4.36, c.len, 2.82, 3.25, -11.2, -1.66, C.edge); strokeLetters(c, 'JOODS CULTUREEL CENTRUM', 5.2, 3.03, 0.02, 0.24, C.dark, 5.2, 0.05);
    for (const [u, v] of [[13.2, 6.9], [3.2, 6.9]]) { const p = wall([u + 0.06, v - 0.06], [u + 0.06, v + 0.06]); solidBox(p, 0, 0.12, 0, 2.82, -0.12, 0, C.dark); }
  }
}
