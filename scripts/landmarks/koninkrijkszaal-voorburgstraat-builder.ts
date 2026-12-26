import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, outline, rect, solidBox, type Hole, type P2} from './masonry-front-kit';
import source from './koninkrijkszaal-voorburgstraat-footprints.json';

/**
 * Voorburgstraat 246, Slotervaart (1985): the Kingdom Hall of Jehovah's Witnesses, a low hall of pale brick with a strip of windows under a dark roof
 * board and pairs of narrow windows, and a lower wing with the entrance between the two. West and south fronts measured on panoramas of August
 * 2025 laid flat, heights on the national height scan; the north side is seen from Voorburgstraat (2024), the garden side is on no photo.
 *
 * Axes: `u` east, `v` north; y = 0 is the pavement, 0.5 m below Amsterdam level.
 */
const C = {brick: 'brick', board: 'concrete', edge: 'white', dark: 'dark', glass: 'glass', roof: 'slate', door: 'bronze', pipe: 'ochre', sign: 'stone', letter: 'greyBrick'} as const;

export function buildVoorburgstraat246(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall} = turned(deepFoot(tools), source.anchorRD, source.anchorRD as P2, 0);
  /** A wall of the hall: strips between piers, narrow windows, doors, and the roof board over all of it. */
  const hall = (p: P2, q: P2, strips: P2[], slits: number[], doors: Hole[] = [], y0 = 0) => {
    const f = wall(p, q), hs = [...strips.map(([a, z]) => opening(a, z, 2.96, 3.38)), ...slits.map(t => opening(t - 0.19, t + 0.19, 0.55, 2.62))];
    f.face(rect(0, f.len, y0, 3.44), [...hs, ...doors].map(h => outline(h)), 0, C.brick); [...hs, ...doors].forEach(h => f.rim(outline(h), -0.2, 0, C.brick, true));
    strips.forEach(([a, z]) => f.glaze(opening(a, z, 2.96, 3.38), {frame: C.dark, glass: C.glass, depth: 0.14, lights: Math.max(1, Math.round((z - a) / 1.05)), bar: 0.06, rail: true})); slits.forEach(t => f.glaze(opening(t - 0.19, t + 0.19, 0.55, 2.62), {frame: C.dark, glass: C.glass, depth: 0.14, lights: 1, bar: 0.05, rail: true}));
    for (const [a, z] of strips) f.box(a - 0.03, z + 0.03, 2.84, 2.93, -0.05, 0.07, C.dark); doors.forEach(h => { f.blind(h, C.door, 0.12); f.box(h.t + h.w / 2 - 0.17, h.t + h.w / 2 - 0.13, 0.95, 1.15, -0.13, -0.05, C.edge); });
    solidBox(f, -0.1, f.len + 0.1, 3.44, 4.08, -0.2, 0.1, C.board); solidBox(f, -0.12, f.len + 0.12, 4.08, 4.15, -0.24, 0.13, C.edge); return f;
  };
  const bays = (len: number, first: number): P2[] => { const out: P2[] = []; for (let a = first; a < len - 0.8; a += 2.85) out.push([Math.max(0.35, a), Math.min(len - 0.35, a + 2.47)]); return out; };
  {
    const f = hall([-9.8, 16.4], [-9.8, -6.6], bays(23, 0.6), [5.76, 6.5, 11.45, 12.13, 17.13, 17.86], [opening(3.92, 4.9, 0.02, 2.06)]); f.box(20.96, 22.8, 2, 2.67, 0, 0.08, C.sign);
    f.box(21.3, 22.46, 2.4, 2.47, 0.06, 0.12, C.letter); f.box(21.18, 22.58, 2.2, 2.29, 0.06, 0.12, C.letter); f.box(8.8, 9.25, 2.3, 2.45, -0.01, 0.05, C.edge);
  }
  hall([-9.8, -6.6], [0.4, -6.6], [[0.35, 1.95], [2.35, 4.82], [5.25, 9.7]], [4.68, 5.4]).box(9.7, 10, 2.05, 2.2, -0.01, 0.05, C.edge);
  hall([0.4, 16.4], [-9.8, 16.4], [[0.5, 4.85], [5.25, 9.7]], []); hall([0.4, 5], [0.4, 16.4], bays(11.4, 0.6), [2.9, 3.6, 8.4, 9.1]); wall([0.4, -6.6], [0.4, -5.6]).wall(rect(0, 1, 0, 3.44), [], C.brick);
  { const f = wall([0.4, -6.6], [0.4, 2.7]); f.wall(rect(0, f.len, 3, 3.44), [], C.brick); solidBox(f, 0, f.len - 0.05, 3.44, 4.08, -0.2, 0.1, C.board); solidBox(f, 0, f.len - 0.05, 4.08, 4.15, -0.24, 0.13, C.edge); }
  deck(b, [at(-9.9, -6.7), at(0.5, -6.7), at(0.5, 16.5), at(-9.9, 16.5)], 4.1, C.roof);
  // higher store at the back of the entrance
  for (const [p, q] of [[[2.9, 2.6], [2.9, 5]], [[2.9, 5], [0.4, 5]], [[0.4, 2.7], [2.9, 2.7]]] as [P2, P2][]) { const f = wall(p, q); f.wall(rect(0, f.len, 0, 3.92), [], C.brick); solidBox(f, 0, f.len, 3.92, 4, -0.2, 0.06, C.edge); } deck(b, [at(0.4, 2.7), at(2.9, 2.7), at(2.9, 5), at(0.4, 5)], 3.94, C.roof);

  // ==== Entrance between hall and wing, and the lower wing
  { const f = wall([0.4, -5.6], [2.3, -5.6]), d = opening(0.12, 1.8, 0.04, 2.3); f.wall(rect(0, 1.9, 0, 2.72), [d], C.brick, 0, 0.15); f.glaze(d, {frame: C.door, glass: C.glass, depth: 0.12, lights: 2, transoms: [0.9], bar: 0.12, rail: true}); solidBox(f, 0.02, 1.88, 2.72, 3.08, -0.02, 0.95, C.board); solidBox(f, 0.02, 1.88, 3.08, 3.14, -0.02, 0.98, C.edge); solidBox(f, 0.02, 1.88, -0.3, 0.04, -0.1, 0.7, C.board); }
  const low = (p: P2, q: P2, slits: number[]) => { const f = wall(p, q), hs = slits.map(t => opening(t - 0.17, t + 0.17, 0.55, 2.62)); f.face(rect(0, f.len, 0, 3.12), hs.map(h => outline(h)), 0, C.brick); hs.forEach(h => { f.rim(outline(h), -0.2, 0, C.brick, true); f.glaze(h, {frame: C.dark, glass: C.glass, depth: 0.14, lights: 1, bar: 0.05, rail: true}); }); solidBox(f, -0.05, f.len + 0.05, 3.12, 3.19, -0.24, 0.07, C.edge); return f; };
  low([2.3, -7], [9.6, -7], [3.62, 4.32]).box(0.9, 1.02, 0, 3.05, 0.03, 0.14, C.pipe); low([2.3, -5.6], [2.3, -7], []); low([9.6, -7], [9.6, 2.7], [2, 2.7, 6.5, 7.2]); low([9.6, 2.7], [2.9, 2.7], [1.6, 2.3, 4.6, 5.3]);
  deck(b, [at(0.4, -5.6), at(2.3, -5.6), at(2.3, -7), at(9.6, -7), at(9.6, 2.7), at(0.4, 2.7)], 3.13, C.roof);
}
