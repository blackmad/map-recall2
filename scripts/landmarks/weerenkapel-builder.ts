import type {BuildingTools} from './cultural-builders';
import {opening, rect, solidBox, strokeLetters, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './weerenkapel-footprints.json';

/**
 * Weerenkapel, Het Breed 2 (1969): low white brick walls under one square roof with deep dark green boards, a strip of glass between the two.
 * North-east, north-west and south-west sides are measured on panoramas of 2020 to 2025 laid flat, the roof on the national height scan.
 * The south-east side stands behind trees on every photo and repeats the south-west side. The painted figures on the back wall are left out.
 *
 * Axes: `v` runs 33.5 degrees east of north, towards the entrance; y = 0 is the pavement, 3.3 m below Amsterdam level.
 */
const C = {soffit: 'concrete', board: 'green', frame: 'dark', glass: 'glass', roof: 'pink', letters: 'slate'} as const;
const W = -6.1, E = 10, S = -6.3, N = 9.7, WALL = 2.55, HEAD = 3.4, TOP = 4.5;

export function buildWeerenkapel(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, flat, plain} = hallKit(tools, source.anchorRD, [124478.811, 489810.986], 33.5, 'stone');
  const white = 'stone' as const;
  /** Strip of glass over the wall, one light every 1.25 m in dark frames. */
  const strip = (f: Front, body: P2[], holes: Hole[] = []) => { const n = Math.round(f.len / 1.25), w = f.len / n; f.face(body, holes.map(h => rect(h.t - h.w / 2, h.t + h.w / 2, h.y0, h.y1)), 0, white); const hs = Array.from({length: n}, (_, k) => opening(k * w + 0.05, (k + 1) * w - 0.05, WALL + 0.08, HEAD - 0.08)); cut(f, rect(0, f.len, WALL, HEAD + 0.05), hs, C.frame, 0.1); hs.forEach(h => pane(f, h, {frame: C.frame, glass: C.glass, lights: 1, bar: 0.03, depth: 0.08, rail: false})); };
  const pipe = (f: Front, t: number) => f.box(t - 0.05, t + 0.05, 0, HEAD, 0.03, 0.13, C.frame);

  // ==== Entrance side, with the door in a niche behind a rounded wall end
  {
    const f = wall([E, N], [W, N]), a = 13.7, slit = opening(7.35, 7.68, 0.7, 2.35); strip(f, [[0, 0], [a, 0], [a, 2.2], [f.len, 2.2], [f.len, WALL], [0, WALL]], [slit]); f.rim(rect(slit.t - slit.w / 2, slit.t + slit.w / 2, slit.y0, slit.y1), -0.12, 0, white, true); f.blind(slit, C.board, 0.08); pipe(f, 1.25);
    strokeLetters(f, 'WEERENKAPEL', 10.4, 2.4, 0.03, 0.2, C.letters, 2, 0.03); strokeLetters(f, 'HET BREED 2', 14.95, 2.38, 0.03, 0.13, C.letters, 1.3, 0.02);
    const q = f.len - a, arc = Array.from({length: 5}, (_, i): P2 => { const r = i * Math.PI / 8; return [E - a - 0.7 * Math.sin(r), N - 0.7 + 0.7 * Math.cos(r)]; }); arc.slice(0, -1).forEach((p, i) => plain(p, arc[i + 1], 0, 2.2, white)); plain(arc[4], [E - a - 0.7, N - 1.6], 0, 2.2, white);
    const back = wall([E - a - 0.7, N - 1.6], [W, N - 1.6]), door = opening(0.05, back.len - 0.05, 0.04, 2.12), side = back.len / 2 + 0.05; cut(back, rect(0, back.len, 0, 2.2), [door], C.board, 0.08); back.blind(door, C.board, 0.08); back.box(0.1, side, 0.05, 2.05, -0.09, -0.03, C.board); pane(back, opening(side + 0.03, back.len - 0.1, 0.1, 2.05), {frame: C.frame, glass: C.glass, lights: 1, bar: 0.09, depth: 0.05}); back.box(0.15, 0.42, 1.05, 1.11, -0.04, 0.02, white); back.box(side - 0.12, side - 0.08, 0.95, 1.2, -0.04, 0.05, white);
    const lid = wall([E - a, N], [W, N]); solidBox(lid, 0, q, 2.14, 2.2, -1.6, -0.01, white);
  }
  // ==== The other sides; two walls run on past the corner
  {
    const w = wall([W, 11.5], [W, S]); strip(wall([W, N], [W, S]), rect(0, N - S, 0, WALL)); w.wall(rect(0, 11.5 - N, 0, WALL), [], white); pipe(w, 2.4); w.prism(rect(0, 11.5 - N, 0, WALL), -0.3, -0.005, white);
    const s = wall([W, S], [E, S]); strip(s, rect(0, s.len, 0, WALL)); const x = wall([-8, S], [W, S]); x.prism(rect(0, x.len, 0, WALL), -0.3, 0, white); pipe(s, 0.3); pipe(s, s.len - 0.06); const e = wall([E, S], [E, N]); strip(e, rect(0, e.len, 0, WALL)); pipe(e, 1.25);
  }
  // ==== Roof
  {
    const r: P2[] = [[-8.1, -8.4], [12.1, -8.4], [12.1, 11.8], [-8.1, 11.8]]; flat(r, TOP, TOP - HEAD - 0.02, C.board, C.roof, [], 0.05); r.forEach((p, i) => { const f = wall(p, r[(i + 1) % 4]); for (let k = 1; k < 6; k++) f.box(-0.09, f.len + 0.09, HEAD + k * 0.18, HEAD + 0.02 + k * 0.18, 0.05, 0.095, C.frame); f.box(-0.05, f.len + 0.05, TOP, TOP + 0.05, -0.2, 0.07, C.soffit); });
    const f = wall([-8.1, -8.4], [12.1, -8.4]); solidBox(f, 0.05, f.len - 0.05, HEAD - 0.02, HEAD + 0.06, -20.15, -0.05, C.soffit);
  }
}
