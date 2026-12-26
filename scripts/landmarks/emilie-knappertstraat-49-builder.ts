import type {BuildingTools} from './cultural-builders';
import {opening, rect, solidBox, type Front, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './emilie-knappertstraat-49-footprints.json';

/**
 * Emilie Knappertstraat 49 (1968): a small meeting hall of red-brown brick with a strip of curtained windows under a dark green roof edge, and a low L of
 * side rooms round it. West and south sides are measured on panoramas of 2019 to 2025 laid flat, the roofs on the national height scan. The east side
 * shows only in part between trees; the north side is on no photo and repeats the west side.
 *
 * Axes: `v` runs 0.6 degrees west of north; y = 0 is the pavement, 0.7 m below Amsterdam level.
 */
const C = {brick: 'brick', white: 'white', panel: 'stone', green: 'green', steel: 'concrete', glass: 'glass', curtain: 'slate', roof: 'pink', dark: 'dark', sign: 'blue'} as const;
const W = -4.4, E = 8.15, S = -10.75, N = 9.2, LOW = 2.95, TOP = 4.6, HE = 6.4, HS = -4.85, EAST = 8.4;

export function buildEmilieKnappertstraat49(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, flat, plain} = hallKit(tools, source.anchorRD, [116982.193, 484756.884], -0.6, C.brick);
  const pipe = (f: Front, t: number, y = LOW - 0.1) => f.box(t - 0.05, t + 0.05, 0, y, 0.03, 0.13, C.steel);
  /** Corrugated steel shutter between two heights. */
  const shutter = (f: Front, a: number, z: number, y0: number, y1: number, d: number) => { f.box(a, z, y0, y1, d - 0.03, d, C.steel); for (let y = y0 + 0.1; y < y1 - 0.03; y += 0.1) f.box(a + 0.02, z - 0.02, y, y + 0.022, d - 0.01, d + 0.02, C.dark); };

  // ==== Church hall, two metres higher than the rest
  const strip = (f: Front, low: number, skip: (t: number) => boolean = () => false) => {
    const n = Math.round((f.len - 0.3) / 0.85), w = (f.len - 0.3) / n, hs = Array.from({length: n}, (_, k) => opening(0.15 + k * w + 0.05, 0.15 + (k + 1) * w - 0.05, LOW + 0.08, 3.86)).filter(h => !skip(h.t)); f.wall(rect(0, f.len, low, LOW), [], C.brick); cut(f, rect(0, f.len, LOW, TOP - 0.09), hs, C.panel, 0.1); hs.forEach(h => pane(f, h, {frame: C.white, glass: C.glass, lights: 1, bar: 0.035, depth: 0.08, rail: false})); f.box(0, f.len, LOW - 0.05, LOW + 0.03, -0.01, 0.06, C.steel);
  };
  strip(wall([W, N], [W, HS]), 0);
  strip(wall([W, HS], [HE, HS]), 0, t => t > 4.1 && t < 8); // no glass right behind the big roof light
  strip(wall([HE, HS], [HE, N]), 0); strip(wall([HE, N], [W, N]), 0);
  flat([[W, HS], [HE, HS], [HE, N], [W, N]], TOP, 0.68, C.green, C.roof, [], 0.12);

  // ==== Low side rooms
  {
    const w = wall([W, -6.85], [W, S]); w.wall(rect(0, w.len, 0, LOW - 0.07), [], C.brick); w.box(2.8, 3.75, 2.2, 2.5, -0.01, 0.04, C.sign); w.box(2.85, 3.4, 0, 0.75, 0.05, 0.4, C.panel); w.box(0.55, 1, 1.35, 1.6, -0.01, 0.03, C.panel);
    // door in a niche behind a steel shutter, under a white panel
    const d = wall([-3.3, HS], [-3.3, -6.85]), h = opening(0.06, d.len - 0.06, 0.05, 2.2); cut(d, rect(0, d.len, 0, LOW - 0.07), [h], C.brick, 0.1); d.blind(h, C.steel, 0.08); shutter(d, 0.08, d.len - 0.08, 0.06, 2.18, -0.05); plain([W, -6.85], [-3.3, -6.85], 0, LOW - 0.07); solidBox(wall([W, HS], [W, -6.85]), 0.02, 2.65, 2.22, LOW + 0.03, -1.05, 0.22, C.panel);
    const s = wall([W, S], [E, S]), slits = [0.55, 1.45, 2.4, 3.35].map(t => opening(t - 0.07, t + 0.07, 1.98, 2.36)), low = Array.from({length: 11}, (_, k) => opening(5 + k * 0.605, 5.3 + k * 0.605, 0.62, 1.52)); cut(s, rect(0, s.len, 0, LOW - 0.07), [...slits, ...low], C.brick, 0.14); slits.forEach(h1 => s.blind(h1, C.panel, 0.1)); low.forEach(h1 => pane(s, h1, {frame: C.white, glass: C.glass, lights: 1, transoms: [0.92, 1.22], bar: 0.03, depth: 0.1, rail: false}));
    pipe(s, 0.22); shutter(s, 4.87, 11.45, 1.58, 2.58, 0.06); solidBox(s, 4.7, 11.6, 2.58, 2.86, -0.02, 0.28, C.steel); for (const t of [4.75, 11.5]) s.box(t, t + 0.1, 0.05, 2.58, -0.01, 0.09, C.steel); s.box(4.75, 11.6, 0.02, 0.08, -0.01, 0.09, C.steel);
    const e = wall([E, S], [EAST, 8.45]); e.wall(rect(0, e.len, 0, LOW - 0.07), [], C.brick); pipe(e, 6.6); pipe(e, 13.4); plain([EAST, 8.45], [HE, 8.45], 0, LOW - 0.07);
    flat([[W, S], [E, S], [EAST, 8.45], [HE, 8.45], [HE, HS], [-3.3, HS], [-3.3, -6.85], [W, -6.85]], LOW, 0.12, C.steel, C.roof, [3, 4, 5, 6], 0.05);
    const k = wall([-0.1, -7.15], [3.4, -7.15]); k.prism(rect(0, 3.4, LOW - 0.1, 3.75), -1.6, 0, C.panel); k.box(0.2, 3.2, 3.75, 3.8, -1.5, -0.1, C.steel); const c = wall([4.2, -8.4], [5.5, -8.4]); c.prism(rect(0, 1.3, LOW - 0.1, 3.2), -1.3, 0, C.panel); c.prism([[0.1, 3.2], [1.2, 3.2], [0.95, 3.5], [0.35, 3.5]], -1.2, -0.1, C.glass);
  }
}
