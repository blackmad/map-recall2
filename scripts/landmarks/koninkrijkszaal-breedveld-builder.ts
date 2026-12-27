import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, solidBox, strokeLetters, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './koninkrijkszaal-breedveld-footprints.json';

/**
 * Koninkrijkszaal of the Jehovah's Witnesses on the Breedveld in Amsterdam-Noord (2010): closed walls of purple-brown brick between a dark foot and a deep dark
 * band, two fine pale lines round the whole building, and over the hall a strip of glass under a flat roof. The glass doors stand in the corner between the hall and the low wing.
 * Measured on panoramas laid flat (27 December 2022, 22 September 2025) and the national height scan. The sides towards the bushes on the south are only seen in part.
 *
 * Axes: `v` towards the path on the north-north-east, `u` to the right of it; y = 0 is the path.
 */
const C = {brick: 'brick', foot: 'greyBrick', band: 'dark', line: 'sandstone', frame: 'white', glass: 'glass', roof: 'slate', louvre: 'stone'} as const;
const RING: P2[] = [[-10.9, -1.8], [-5.25, -1.8], [-5.25, -1.47], [-2.18, -1.47], [-2.18, -15.78], [7.95, -15.78], [7.95, 7.17], [-10.9, 7.17]];
const FOOT = 1, BAND = 2.6, TOP = 3.3, HEAD = 4.55;

export function buildKoninkrijkszaalBreedveld(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, flat} = hallKit(tools, source.anchorRD, [124146.8, 489879.4], 33.5, C.brick);
  const doors = opening(0.55, 2.55, 0.15, 2.45), side = opening(7.35, 8.35, 0.15, 2.4), louvre = opening(5.6, 6.6, 1.06, 1.7);
  const holes: Record<number, Hole[]> = {2: [doors], 4: [louvre], 5: [side]};
  RING.forEach((p, i) => {
    const q = RING[(i + 1) % RING.length], f = wall(p, q), h = holes[i] ?? [];
    const strip = (y0: number, y1: number, c: string) => {
      const inside = h.filter(o => o.y0 > y0 && o.y1 < y1), low = h.filter(o => o.y0 < y1 && !inside.includes(o)).sort((a, z) => a.t - z.t), ring: P2[] = [[0, y0]];
      for (const o of low) { const l = o.t - o.w / 2, r = o.t + o.w / 2, y = Math.min(o.y1, y1); if (o.y0 > y0 + 0.01) continue; ring.push([l, y0], [l, y], [r, y], [r, y0]); }
      ring.push([f.len, y0], [f.len, y1], [0, y1]); f.face(ring, inside.map(o => outline(o)), 0, c);
    };
    // the doors rise through the foot, so the wall is drawn in one piece round them
    if (i === 2 || i === 5) f.face(rect(0, f.len, 0, BAND), h.map(o => outline(o)), 0, C.brick); else { strip(0, FOOT, C.foot); strip(FOOT, BAND, C.brick); }
    if (i === 5) { solidBox(f, 0, 7.3, 0, FOOT, -0.02, 0.012, C.foot); solidBox(f, 8.4, f.len, 0, FOOT, -0.02, 0.012, C.foot); }
    h.forEach(o => f.rim(outline(o), -0.16, 0, C.brick, true)); f.face(rect(0, f.len, BAND, TOP), [], 0, C.band);
    for (const y of [FOOT, BAND]) { let t = 0; for (const o of [...h].filter(e => e.y0 < y && e.y1 > y).sort((a, z) => a.t - z.t)) { solidBox(f, t, o.t - o.w / 2 - 0.05, y - 0.03, y + 0.03, -0.02, 0.05, C.line); t = o.t + o.w / 2 + 0.05; } solidBox(f, t, f.len, y - 0.03, y + 0.03, -0.02, 0.05, C.line); }
  });
  pane(wall(RING[2], RING[3]), doors, {frame: C.frame, glass: C.glass, depth: 0.14, lights: 3, transoms: [2.1], bar: 0.08});
  pane(wall(RING[5], RING[6]), side, {frame: C.frame, glass: C.frame, depth: 0.1, lights: 1, bar: 0.08});
  { const f = wall(RING[4], RING[5]); f.patch(5.6, 6.6, 1.06, 1.7, -0.14, C.louvre); for (let y = 1.1; y < 1.66; y += 0.14) solidBox(f, 5.62, 6.58, y, y + 0.07, -0.12, 0.01, C.frame); }
  strokeLetters(wall(RING[0], RING[1]), "KONINKRIJKSZAAL VAN JEHOVAH'S GETUIGEN", 3, BAND + 0.24, 0.05, 0.2, C.line, 4.7, 0.045);

  flat(RING, TOP + 0.04, 0.12, C.band, C.roof, [1], 0.05);
  // ==== The strip of glass over the hall
  const o = 0.12, HALL: P2[] = [[-1.9, -15.78 + o], [7.95 - o, -15.78 + o], [7.95 - o, 7.17 - o], [-1.9, 7.17 - o]];
  HALL.forEach((p, i) => {
    const f: Front = wall(p, HALL[(i + 1) % 4]), n = Math.round(f.len / 1.05), w = (f.len - 0.12) / n, holes = Array.from({length: n}, (_, j) => opening(j * w + 0.12, (j + 1) * w, TOP + 0.16, HEAD - 0.22));
    cut(f, rect(0, f.len, TOP - 0.03, HEAD - 0.02), holes, C.louvre, 0.08); holes.forEach(h => pane(f, h, {frame: C.frame, glass: C.glass, depth: 0.07, lights: 1, bar: 0.05}));
  });
  flat(HALL, HEAD, 0.14, C.frame, C.roof, [], 0.08);
  { const f = wall([3.4, -2], [4.1, -2]); solidBox(f, 0, 0.7, HEAD - 0.1, HEAD + 0.75, -0.7, 0, C.louvre); solidBox(f, -0.08, 0.78, HEAD + 0.75, HEAD + 0.85, -0.78, 0.08, C.frame); }
}
