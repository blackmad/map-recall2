import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {deepFoot, turned} from './flat-block-kit';
import {deck, opening, rect, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import source from './weteringkerk-footprints.json';

/**
 * Weteringkerk (1969), Veluwelaan: a square church hall of dark brown brick with pairs of tall wall ends standing up at its four corners, concrete
 * bands over wide windows of glass blocks, and an L of two storeys with black steel windows between concrete bands. A low annex and the orange
 * wooden entrance lie on the south side, and an open bell hangs in a ring above the north-east corner. All four sides are measured on panoramas
 * of January and March 2022 laid flat, plan on the register, roofs and wall ends on the national height scan.
 *
 * Axes: `u` eastwards, `v` northwards, y = 0 is the pavement (0.65 m above NAP).
 */
const C = {brick: 'brick', band: 'concrete', steel: 'dark', glass: 'glass', block: 'green', joint: 'white', roof: 'pink', zinc: 'ochre', wood: 'copper', bell: 'bronze'} as const;
const H = 7.1, TOP = 9.85, ROOF = 6.85, LOW = 3.75;

export function buildWeteringkerk(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall} = turned(deepFoot(tools), source.anchorRD, [121584.9, 483587], 4.7);
  const flat = (r: P2[], y: number, c: Col = C.roof) => deck(b, r.map(p => at(...p)), y, c);
  const coping = (f: Front, y: number) => solidBox(f, 0, f.len, y - 0.02, y + 0.08, -0.25, 0.05, C.zinc);
  const steel = (f: Front, h: Hole) => f.glaze(h, {frame: C.steel, glass: C.glass, depth: 0.16, lights: 3, transoms: [h.y0 + (h.y1 - h.y0) * 0.38], bar: 0.07, rail: true});
  /** A window of glass blocks: pale panes with a net of joints. */
  const blocks = (f: Front, h: Hole) => { f.glaze(h, {frame: C.joint, glass: C.block, depth: 0.14, lights: Math.round(h.w / 0.27), bar: 0.05, rail: true, transoms: Array.from({length: 5}, (_, k) => h.y0 + (k + 1) * (h.y1 - h.y0) / 6)}); };
  /** A wall end that stands up above the roof: brick outside, bare concrete on the roof side. */
  const fin = (p: P2, q: P2, y0 = 0) => { const f = wall(p, q), L = f.len, d = -0.3; f.patch(0, L, y0, TOP, 0, C.brick); f.sub([L, d], [0, d]).patch(0, L, 6.8, TOP, 0, C.band); f.sub([0, d], [0, 0]).patch(0, 0.3, 6.8, TOP, 0, C.brick); f.sub([L, 0], [L, d]).patch(0, 0.3, 6.8, TOP, 0, C.brick); solidBox(f, -0.03, L + 0.03, TOP - 0.02, TOP + 0.06, d - 0.03, 0.03, C.zinc); return f; };
  /** Two storeys: concrete under the roof edge and between the floors, brick piers beside the windows. */
  const floors = (f: Front, up: Hole[], lo: Hole[], blind: Hole[] = [], from = 0, extra: Hole[] = []) => {
    f.wall(rect(0, f.len, 0, H), [...up, ...lo, ...blind, ...extra], C.brick, 0, 0.2); [...up, ...lo].forEach(h => steel(f, h)); blind.forEach(h => f.blind(h, C.brick, 0.08));
    f.box(0, f.len, 6.3, H - 0.02, -0.01, 0.045, C.band); f.box(from, f.len, 3.2, 4.5, -0.01, 0.045, C.band); coping(f, H);
  };
  const six = (y0: number, y1: number, skip: number[] = []) => [0, 1, 2, 3, 4, 5].filter(i => !skip.includes(i)).map(i => opening(0.38 + i * 3.32, 3.03 + i * 3.32, y0, y1));

  // ==== The hall: two long brick walls and four pairs of wall ends
  for (const f of [wall([12.1, 0.1], [12.1, 10.4]), wall([8.8, 13.7], [-1.5, 13.7])]) {
    const hs = [[0.7, 3.35], [3.95, 6.6], [7.2, 9.85]].map(([a, z]) => opening(a, z, 1.2, 2.93)); f.wall(rect(0, f.len, 0, H), hs, C.brick, 0, 0.2); hs.forEach(h => blocks(f, h)); f.box(0.35, f.len - 0.2, 2.95, 3.85, -0.01, 0.045, C.band); coping(f, H);
  }
  fin([12.1, 10.4], [8.8, 10.4]); fin([8.8, 10.4], [8.8, 13.7]); fin([8.8, -3.2], [8.8, 0.1]); fin([8.8, 0.1], [12.1, 0.1]); fin([-1.5, 13.7], [-1.5, 10.4]); fin([-1.5, 10.4], [-4.9, 10.4]); fin([-1.5, 0.1], [-1.5, -3.2], 6.8); fin([-4.9, 0.1], [-1.5, 0.1], 6.8);
  flat([[-11.3, -9.7], [8.8, -9.7], [8.8, 0.1], [12.1, 0.1], [12.1, 10.4], [8.8, 10.4], [8.8, 13.7], [-1.5, 13.7], [-1.5, 10.4], [-11.3, 10.4]], ROOF);
  // rain pipes with their hoppers in the open corners
  for (const [p, q, t] of [[[12.1, 10.4], [8.8, 10.4], 2.95], [[8.8, 0.1], [12.1, 0.1], 0.35], [[-1.5, 10.4], [-4.9, 10.4], 0.35]] as [P2, P2, number][]) { const f = wall(p, q); solidBox(f, t - 0.28, t + 0.28, 5.6, 6.5, -0.02, 0.4, C.band); f.box(t - 0.06, t + 0.06, 0.1, 5.6, 0.07, 0.19, C.zinc); }
  // the bell in its ring
  {
    const f = wall([12.1, 10.4], [8.8, 10.4]), t = 1.5, y = 10.85, o = -0.15; for (const a of [0, Math.PI / 2]) f.put(new T.TorusGeometry(0.85, 0.045, 6, 20).rotateY(a).translate(t, y, o), C.steel); f.put(new T.TorusGeometry(0.85, 0.045, 6, 20).rotateX(Math.PI / 2).translate(t, y, o), C.steel);
    f.put(new T.CylinderGeometry(0.16, 0.38, 0.55, 12).translate(t, y, o), C.bell); f.put(new T.CylinderGeometry(0.05, 0.05, 0.6, 6).translate(t, y + 0.55, o), C.steel); solidBox(f, t - 0.45, t + 0.45, TOP + 0.04, TOP + 0.16, -0.25, -0.05, C.steel);
  }

  // ==== The L of two storeys
  {
    const w = wall([-11.3, 10.4], [-11.3, -9.7]); floors(w, six(4.55, 6.28), six(1.35, 3.18, [3]), [opening(10.34, 12.99, 1.35, 3.18)]);
    const s = wall([-11.3, -9.7], [8.8, -9.7]), door = opening(10.9, 13, 0.08, 2.75); floors(s, six(4.55, 6.28), six(1.35, 3.18, [0, 1, 2, 3]), [], 10.4, [door]); steel(s, {...door, y0: 0.08});
    const e = wall([8.8, -9.7], [8.8, -3.2]), n = wall([-4.9, 10.4], [-11.3, 10.4]), two = (y0: number, y1: number) => [opening(0.38, 3.03, y0, y1), opening(3.55, 6.15, y0, y1)]; floors(e, two(4.55, 6.28), two(1.35, 3.18)); const [d, k] = two(1.35, 3.18); floors(n, two(4.55, 6.28), [{...d, y0: 0.1}, k]);
    for (const [f, t] of [[w, 0.12], [w, w.len - 0.12], [e, 0.12]] as [Front, number][]) f.box(t - 0.06, t + 0.06, 0.1, H - 0.1, 0.07, 0.19, C.joint);
  }

  // ==== Low annex, orange entrance
  {
    const s = wall([-11.3, -12.9], [-0.9, -12.9]), w = wall([-11.3, -9.7], [-11.3, -12.9]), e = wall([-0.9, -12.9], [-0.9, -9.7]);
    for (const [f, hs] of [[s, [[0.6, 3.25], [3.85, 6.5], [7.1, 9.75]]], [w, [[0.35, 2.8]]], [e, []]] as [Front, number[][]][]) { const o = hs.map(([a, z]) => opening(a, z, 1.25, 2.93)); f.wall(rect(0, f.len, 0, LOW), o, C.brick, 0, 0.2); o.forEach(h => blocks(f, h)); f.box(0, f.len, 2.95, LOW - 0.02, -0.01, 0.045, C.band); coping(f, LOW); }
    flat([[-11.3, -12.9], [-0.9, -12.9], [-0.9, -9.7], [-11.3, -9.7]], 3.55);
    solidBox(e, 0.35, 0.65, 0, 3.4, 0.03, 1.1, C.wood); solidBox(e, 0.2, 3.24, 3.4, 3.62, 0.06, 4.6, C.wood); for (let k = 0; k < 4; k++) solidBox(e, 0.75 + k * 0.7, 0.87 + k * 0.7, 3.2, 3.42, 0.06, 4.55, C.wood);
  }
}
