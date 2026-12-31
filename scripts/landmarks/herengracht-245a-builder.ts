import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, solidBox, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './herengracht-245a-footprints.json';

/**
 * Herengracht 245A, on the corner of the Gasthuismolensteeg: a small house of dark painted brick under a heavy white cornice on brackets, with a white wooden shopfront round both
 * sides. The shop door stands in the cut-off corner, under the house above. Measured on panoramas laid flat (2018 to 2024) and the national height scan.
 *
 * Axes: `u` to the east along the Gasthuismolensteeg, `v` to the north; the canal front looks west. y = 0 is the pavement.
 */
const C = {brick: 'greyBrick', base: 'concrete', trim: 'stone', white: 'white', sash: 'dark', glass: 'glass', door: 'bronze', roof: 'slate'} as const;
const PUI = 4.35, BRICK = 12.2, TOP = 13.45;
const NW: P2 = [-0.41, 4.88], SW: P2 = [-0.04, 0], NE: P2 = [6.44, 4.7], SE: P2 = [6.44, 0];

export function buildHerengracht245a(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, flat, plain, sheet} = hallKit(tools, source.anchorRD, [120960.224, 487261.905], 6.75, C.brick);
  const street = wall(NE, NW), canal = wall(NW, SW), S = street.len, W = canal.len, CUT = 1.42;
  /** White case with a dark sash in it. */
  const sash = (f: Front, h: Hole, across: number, bars: number[]) => { f.surround(h, C.white, 0.09, 0.03); pane(f, h, {frame: C.sash, glass: C.glass, depth: 0.12, lights: across, transoms: bars.map(k => h.y0 + (h.y1 - h.y0) * k), bar: 0.06}); solidBox(f, h.t - h.w / 2 - 0.14, h.t + h.w / 2 + 0.14, h.y0 - 0.1, h.y0 - 0.005, -0.1, 0.08, C.trim); };
  const rows: [number, number][] = [[4.72, 6.45], [7.3, 9.1], [10.1, 11.4]];

  // ==== The house above: a row of windows, a row of blind ones and a row of narrow windows on the street; three by three on the canal
  const wide = rows.map(([a, b]) => opening(1, 2.25, a, b)), slim = rows.map(([a, b]) => opening(5.45, 6.35, a, b)), blind = rows.map(([a, b]) => opening(3.15, 4.55, a - 0.05, b + 0.1));
  cut(street, rect(0, S, PUI - 0.1, BRICK), [...wide, ...slim, ...blind]); wide.forEach((h, i) => sash(street, h, 3, i === 2 ? [0.3] : [0.32, 0.62])); slim.forEach((h, i) => sash(street, h, i === 2 ? 2 : 1, [i === 2 ? 0.3 : 0.62])); blind.forEach(h => { street.blind(h, C.brick, 0.07); });
  const three = rows.flatMap(([a, b], i) => [0.95, 2.42, 3.9].map(t => ({h: opening(t - 0.48, t + 0.48, a, b), i})));
  cut(canal, rect(0, W, PUI - 0.1, BRICK), three.map(q => q.h)); three.forEach(({h, i}) => sash(canal, h, i === 2 ? 2 : 1, [i === 2 ? 0.3 : 0.62]));
  for (const [f, L, at] of [[street, S, [0.45, 2.7, 4.95, 6.6]], [canal, W, [0.2, 1.68, 3.16, 4.65]]] as [Front, number, number[]][]) {
    for (const t of at) for (const y of [6.7, 9.35, 11.45]) solidBox(f, t - 0.025, t + 0.025, y, y + 0.5, 0.005, 0.05, C.sash);
    // the cornice: a board, a row of brackets and the gutter
    const a = f === street ? 0 : -0.62, z = f === street ? L + 0.62 : L;
    solidBox(f, f === street ? 0 : -0.1, f === street ? L + 0.1 : L, BRICK - 0.02, 12.75, -0.05, 0.1, C.trim); solidBox(f, a + (f === street ? 0 : 0.42), z - (f === street ? 0.42 : 0), 12.75, 12.9, -0.05, 0.2, C.trim);
    const n = Math.round(L / 0.34); for (let i = 0; i <= n; i++) solidBox(f, i * (L - 0.14) / n, i * (L - 0.14) / n + 0.14, 12.9, 13.12, 0, 0.5, C.trim);
    solidBox(f, a, z, 13.12, 13.45, -0.05, 0.62, C.trim);
  }

  // ==== The shopfront, with its corner cut off
  const P: P2 = [NW[0] + (NE[0] - NW[0]) * CUT / S, NW[1] + (NE[1] - NW[1]) * CUT / S], Q: P2 = [NW[0] + (SW[0] - NW[0]) * CUT / W, NW[1] + (SW[1] - NW[1]) * CUT / W];
  const shop = (f: Front, L: number, panes: {h: Hole; n: number; bars: number[]}[], piers: [number, number][], door?: Hole) => {
    cut(f, rect(0, L, 0, PUI), [...panes.map(p => p.h), ...(door ? [door] : [])], C.base);
    for (const {h, n, bars} of panes) { pane(f, h, {frame: C.white, glass: C.glass, depth: 0.12, lights: n, transoms: bars, bar: 0.08}); solidBox(f, h.t - h.w / 2 - 0.1, h.t + h.w / 2 + 0.1, 0.78, 0.92, 0, 0.18, C.trim); solidBox(f, h.t - h.w / 2 - 0.08, h.t + h.w / 2 + 0.08, 0.02, 0.76, 0, 0.03, C.door); }
    for (const [a, z] of piers) { solidBox(f, a, z, 0.55, 3.85, 0, 0.1, C.trim); solidBox(f, a - 0.02, z + 0.02, 0, 0.55, 0, 0.13, C.trim); }
  };
  const along = wall(NE, P), front = wall(Q, SW), corner = wall(P, Q), K = corner.len;
  shop(along, along.len, [{h: opening(0.62, 2.76, 0.95, 3.7), n: 2, bars: [2.85]}, {h: opening(3.25, 4.98, 0.95, 3.55), n: 1, bars: []}], [[0.15, 0.48], [2.86, 3.13], [along.len - 0.3, along.len - 0.02]]);
  const own = opening(2.45, 3.15, 0.04, 3.6); shop(front, front.len, [{h: opening(0.45, 2.15, 1, 3.6), n: 1, bars: []}], [[0.03, 0.32], [2.2, 2.38], [front.len - 0.27, front.len - 0.02]], own);
  front.face(outline(own), [], -0.2, C.door); solidBox(front, 2.52, 3.08, 2.75, 3.5, -0.22, -0.16, C.glass); solidBox(front, 2.45, 3.15, 2.5, 2.68, -0.2, -0.08, C.white);
  const entry = opening(K / 2 - 0.46, K / 2 + 0.46, 0.05, 3.6); cut(corner, rect(0, K, 0, PUI), [entry], C.base); corner.face(outline(entry), [], -0.14, C.white);
  for (const [a, b] of [[0.75, 1.95], [2.12, 2.4], [2.6, 3.5]]) solidBox(corner, K / 2 - 0.34, K / 2 + 0.34, a, b, -0.15, -0.09, C.glass);
  sheet([P, NW, Q], () => PUI - 0.05, C.trim, [], 0.05);
  for (const [f, L] of [[street, S], [canal, W]] as [Front, number][]) { const e = f === street ? [0, 0.32] : [0.32, 0]; solidBox(f, -e[0] / 2, L + e[1] / 2, 3.88, 4.12, -0.06, 0.12, C.trim); solidBox(f, -e[0], L + e[1], 4.12, 4.36, -0.06, 0.32, C.trim); }

  plain(SW, SE, 0, TOP - 0.1); plain(SE, NE, 0, TOP - 0.1); flat([SW, SE, NE, NW], TOP + 0.02, 0.14, C.trim, C.roof, [2, 3], 0.03);
}
