import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, solidBox, strokeLetters, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './koninkrijkszaal-ganzenhoef-footprints.json';

/**
 * Kingdom Hall of the Jehovah's Witnesses by Ganzenhoef in the Bijlmer (1998): a wedge of near-black brick under one sloping roof. Its short west side bends inwards and is clad in grey
 * boards, with strips of glass from foot to eave where the boards meet the brick; the narrow east end is cut through by a tall slit and closed in steel. A low wing with the entrance lies
 * behind a bent screen of grey boards. Measured on panoramas laid flat (2016 to 2025), the air photo and the national height scan.
 *
 * Axes of the hall: `v` along the street front to the east-north-east, `u` to the right of it; the low wing has its own, `v` to the north and `u` to the east. y = 0 is the pavement.
 */
const C = {brick: 'brick', boards: 'greyBrick', trim: 'stone', steel: 'sandstone', glass: 'glass', dark: 'dark', wood: 'bronze', roof: 'slate', tile: 'ochre'} as const;
/** The bent boarded side, from the north to the south. */
const BEND: P2[] = [[-17.72, 4.74], [-17.59, 4.38], [-16.13, 4.58], [-14.66, 4.65], [-13.19, 4.62], [-11.73, 4.46], [-10.28, 4.18], [-8.85, 3.79], [-7.45, 3.28], [-6.09, 2.65], [-4.79, 1.92], [-3.56, 1.09], [-2.07, -0.13]];
const EAST = 35.05, TIP: P2 = [-0.76, 35.25], NW: P2 = [-19.31, 5.56], SLIT = [32.85, 34, 7.5], roof = (u: number, v: number) => 10.05 - 0.062 * v - 0.095 * u;
/** The screen of boards before the low wing, from the east to the west, in the axes of that wing; the entrance lies between the seventh point and the eighth. */
const SCREEN: P2[] = [[22.38, 6.81], [19.92, 5.95], [17.41, 5.3], [14.85, 4.84], [12.38, 4.59], [9.91, 4.53], [7.31, 4.66], [3.34, 4.76], [1.74, 5.3], [-0.31, 5.84]], HIGH = 5.05, WING = 3.6;

export function buildKoninkrijkszaalGanzenhoef(_w: number, _d: number, tools: BuildingTools) {
  const {wall, sheet} = hallKit(tools, source.anchorRD, [126074.9, 481460.949], 61.14, C.brick), low = hallKit(tools, source.anchorRD, [126078.171, 481480.119], 3.11, C.boards);
  const cut = (f: Front, h: Hole[], c: string, depth = 0.16) => h.forEach(o => f.rim(outline(o), -depth, 0, c, true));
  /** Panes side by side or over each other in dark frames, set back in the wall. */
  const panes = (f: Front, h: Hole, lights = 1, transoms: number[] = [], bar = 0.07, depth = 0.12) => f.glaze(h, {frame: C.dark, glass: C.glass, depth, lights, transoms, bar, rail: false});
  const top = (f: Front, p: P2, q: P2, t: number) => roof(p[0] + (q[0] - p[0]) * t / f.len, p[1] + (q[1] - p[1]) * t / f.len) - 0.05;
  /** Pale line along the head of a wall. */
  const coping = (f: Front, p: P2, q: P2, c: string = C.trim) => { const a = top(f, p, q, 0), z = top(f, p, q, f.len); f.prism([[0, a - 0.07], [f.len, z - 0.07], [f.len, z + 0.04], [0, a + 0.04]], 0, 0.045, c); };

  // ==== Street front: seven square windows, a column of six slits, four wide openings with timber doors, and the tall slit before the east end
  const S: P2 = [0, 0], T: P2 = [0, EAST], street = wall(S, T), up = [[5.2, 6.6], [8.2, 9.6], [17, 18.4], [20.2, 21.6], [23.45, 24.85], [26.7, 28.1], [29.85, 31.25]].map(([a, z]) => opening(a, z, 6.1, 7.55)), slits = [7.35, 6.15, 4.8, 3.7, 2.55, 1.35].map(y => opening(12.95, 14.35, y - 0.18, y + 0.18));
  const wide: [Hole, string][] = [[opening(5, 9.6, 0.25, 2.9), 'wwg'], [opening(17, 20.05, 0.25, 2.9), 'gg'], [opening(22.9, 25.9, 0.25, 2.9), 'gw'], [opening(28.5, 31.55, 0.1, 2.9), 'ww']];
  street.face([[0, 0], [SLIT[0], 0], [SLIT[0], SLIT[2]], [SLIT[1], SLIT[2]], [SLIT[1], 0], [street.len, 0], [street.len, top(street, S, T, street.len)], [0, top(street, S, T, 0)]], [...up, ...slits, ...wide.map(([h]) => h)].map(h => outline(h)), 0, C.brick);
  cut(street, up, C.dark); up.forEach(h => { panes(street, h); solidBox(street, h.t - h.w / 2 - 0.03, h.t + h.w / 2 + 0.03, h.y0 - 0.09, h.y0 - 0.01, -0.1, 0.05, C.dark); }); cut(street, slits, C.brick); slits.forEach(h => panes(street, h, 1, [], 0.05));
  for (const [h, kind] of wide) {
    const a = h.t - h.w / 2, z = h.t + h.w / 2, n = kind.length, foot = h.y0 > 0.2 ? h.y0 + 0.28 : h.y0 + 0.02, w = (h.w - 0.4) / n; cut(street, [h], C.trim, 0.3);
    solidBox(street, a, a + 0.14, h.y0, h.y1, -0.3, 0.03, C.trim); solidBox(street, z - 0.14, z, h.y0, h.y1, -0.3, 0.03, C.trim); solidBox(street, a + 0.14, z - 0.14, h.y1 - 0.1, h.y1, -0.3, 0.03, C.trim); if (foot > 0.4) solidBox(street, a + 0.14, z - 0.14, h.y0, foot, -0.3, -0.05, C.dark);
    [...kind].forEach((k, i) => { const t = a + 0.2 + i * w; if (k === 'g') panes(street, opening(t, t + w, foot, h.y1 - 0.1)); else solidBox(street, t + 0.03, t + w - 0.03, foot, h.y1 - 0.1, -0.3, -0.12, C.wood); }); for (let i = 0; i <= n; i++) solidBox(street, a + 0.2 + i * w - 0.05, a + 0.2 + i * w + 0.05, foot, h.y1 - 0.1, -0.3, -0.08, C.dark);
  }
  for (const [h] of wide) street.face(outline(h), [], -0.3, C.brick);
  coping(street, S, T);

  // ==== North side over the low wing: five small lights, two bands of three panes and the slits of the stair
  const north = wall(TIP, NW), D = 4.77, small = [0.95, 2.2, 3.47, 4.73, 5.98].map(t => opening(t + D - 0.19, t + D + 0.19, 6.95, 7.45)), bands = [opening(8.85 + D, 13.6 + D, 6.1, 7.4), opening(20.15 + D, 24.75 + D, 6, 7.3)], stair = [8.45, 7.25].map(y => opening(15.8 + D, 17.15 + D, y - 0.17, y + 0.17)), side = opening(23.1 + D, 24 + D, 0.05, 2.35);
  const cutT = [1.47, 2.83]; north.face([[0, 0], [cutT[0], 0], [cutT[0], SLIT[2]], [cutT[1], SLIT[2]], [cutT[1], 0], [north.len, 0], [north.len, top(north, TIP, NW, north.len)], [0, top(north, TIP, NW, 0)]], [...small, ...bands, ...stair, side].map(h => outline(h)), 0, C.brick);
  cut(north, small, C.dark, 0.2); small.forEach(h => panes(north, h, 1, [], 0.05)); cut(north, stair, C.brick); stair.forEach(h => panes(north, h, 1, [], 0.05)); cut(north, [side], C.dark); north.face(outline(side), [], -0.14, C.boards);
  for (const h of bands) { cut(north, [h], C.dark); panes(north, h, 3, [], 0.09); const w = h.w / 3; for (const k of [1, 2]) solidBox(north, h.t - h.w / 2 + k * w - 0.15, h.t - h.w / 2 + k * w + 0.15, h.y0, h.y1, -0.14, -0.03, C.dark); }
  coping(north, TIP, NW);

  // ==== East end: steel, and behind the slit the glass end of the hall
  { const f = wall(T, TIP); f.face([[0, 0], [f.len, 0], [f.len, top(f, T, TIP, f.len)], [0, top(f, T, TIP, 0)]], [], 0, C.steel); for (const y of [1, 4.1, 6.9]) solidBox(f, 0, f.len, y, y + 0.03, -0.02, 0.012, C.dark); coping(f, T, TIP); }
  { const n = (v: number): P2 => [-0.76 - (35.25 - v) * 18.55 / 29.69, v], f = wall([0, SLIT[0]], n(SLIT[0])), h = opening(0.3, 1.75, 0.85, 7.3); f.face(rect(0, f.len, 0, SLIT[2]), [outline(h)], 0, C.brick); cut(f, [h], C.dark); panes(f, h, 1, [2.7, 5, 6.2], 0.1, 0.005); const g = wall(n(SLIT[1]), [0, SLIT[1]]); g.face(rect(0, g.len, 0, SLIT[2]), [], 0, C.brick); sheet([[0, SLIT[0]], [0, SLIT[1]], n(SLIT[1]), n(SLIT[0])], () => SLIT[2] + 0.05, C.brick, undefined, 0.06); }

  // ==== The bent side of grey boards with a pale joint every 3 m, and a strip of glass at either end
  const boards = (p: P2, q: P2) => { const f = wall(p, q); f.face([[0, 0], [f.len, 0], [f.len, top(f, p, q, f.len)], [0, top(f, p, q, 0)]], [], 0, C.boards); coping(f, p, q); return f; };
  BEND.slice(1).forEach((q, i) => { const f = boards(BEND[i], q); if (i > 1 && i % 2 === 0) solidBox(f, 0, 0.05, 0, top(f, BEND[i], q, 0) - 0.08, -0.02, 0.03, C.trim); });
  const strip = (p: P2, q: P2) => { const f = wall(p, q), y = Math.min(top(f, p, q, 0), top(f, p, q, f.len)), h = opening(0.1, f.len - 0.1, 0.35, y - 0.35); f.face([[0, 0], [f.len, 0], [f.len, top(f, p, q, f.len)], [0, top(f, p, q, 0)]], [outline(h)], 0, C.brick); cut(f, [h], C.dark, 0.12); panes(f, h, 1, [2.75, y - 5, y - 1.7], 0.09); for (const z of [2.75, y - 5, y - 1.7]) solidBox(f, 0.1, f.len - 0.1, z - 0.12, z + 0.12, -0.12, -0.02, C.dark); };
  const plain = (p: P2, q: P2) => { const f = wall(p, q); f.face([[0, 0], [f.len, 0], [f.len, top(f, p, q, f.len)], [0, top(f, p, q, 0)]], [], 0, C.brick); };
  plain(NW, [-19.01, 5.38]); plain([-19.01, 5.38], [-18.57, 6.11]); strip([-18.57, 6.11], [-17.48, 4.83]); boards([-17.48, 4.83], BEND[0]); boards(BEND[12], [-1.79, 0.11]); plain([-1.79, 0.11], [-1.95, 0.3]); strip([-1.95, 0.3], [-0.38, 0.81]); plain([-0.38, 0.81], [-0.38, -0.01]); plain([-0.38, -0.01], S);
  sheet([S, T, TIP, NW, [-19.01, 5.38], [-17.72, 4.6], ...BEND.slice(1)], roof, C.roof, undefined, 0.07);

  // ==== The low wing: the screen of boards with its joints, the entrance under a canopy with the name beside it, and the terrace on its roof
  const lw = low.wall; let run = 0;
  SCREEN.slice(1).forEach((q, i) => {
    const p = SCREEN[i], f = lw(p, q), gate = i === 6; f.slab(rect(0, f.len, gate ? 2.75 : 0, HIGH), -0.28, 0, C.boards); f.face(rect(0, f.len, gate ? 2.75 : 0, HIGH), [], 0, C.boards); solidBox(f, 0, f.len, HIGH, HIGH + 0.06, -0.3, 0.02, C.trim);
    for (let t = 1.55 - run % 1.55; t < f.len - 0.03; t += 1.55) solidBox(f, t - 0.03, t + 0.03, gate ? 3.2 : 0.05, HIGH, -0.02, 0.03, C.trim); run += f.len;
    if (i === 4) { solidBox(f, 0.1, 1.85, 2.5, 3.12, 0, 0.09, C.dark); strokeLetters(f, 'KONINKRIJKSZAAL VAN', 0.97, 2.94, 0.13, 0.13, C.trim, 1.5, 0.09, 0.05); strokeLetters(f, 'JEHOVAHS GETUIGEN', 0.97, 2.68, 0.13, 0.16, C.trim, 1.6, 0.1, 0.05); }
    if (gate) solidBox(f, -0.35, f.len + 0.15, 2.75, 3.15, -0.2, 0.95, C.trim);
  });
  for (const [k, l] of [[0, 1], [9, 8]]) { const p = SCREEN[k], q = SCREEN[l], f = k ? lw(q, p) : lw(p, q), t = k ? f.len : 0; f.quad(...(k ? [[t, 0, 0], [t, 0, -0.28], [t, HIGH, -0.28], [t, HIGH, 0]] : [[t, 0, -0.28], [t, 0, 0], [t, HIGH, 0], [t, HIGH, -0.28]]) as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]], C.boards); }
  { const f = lw([7.3, 4.41], [3.63, 3.38]), glass = opening(0.08, 1.2, 0.1, 2.65), doors = opening(1.35, 2.95, 0.05, 2.65); f.face(rect(0, f.len, 0, 2.8), [outline(glass), outline(doors)], 0, C.boards); f.face(rect(0, f.len, 0, 2.8), [], -0.16, C.boards); cut(f, [glass, doors], C.dark); panes(f, glass, 1, [1.3], 0.07, 0.005); f.glaze(doors, {frame: C.wood, glass: C.glass, depth: 0.005, lights: 2, transoms: [0.75, 1.7], bar: 0.12}); lw([7.31, 4.66], [7.3, 4.41]).face(rect(0, 0.25, 0, 2.8), [], 0, C.boards); const g = lw([3.63, 3.38], [3.34, 4.76]); g.face(rect(0, g.len, 0, 2.8), [], 0, C.boards); }
  const W = lw([0, 5.6], [0, 1.6]); W.face(rect(0, W.len, 0, WING - 0.3), [], 0, C.tile); lw([0, 1.6], [0.9, 1.6]).face(rect(0, 0.9, 0, WING - 0.3), [], 0, C.brick); lw([0.9, 1.6], [0.9, 0]).face(rect(0, 1.6, 0, WING - 0.3), [], 0, C.brick); { const E = lw([21.85, 0], [21.99, 6.5]); E.face(rect(0, E.len, 0, WING - 0.3), [], 0, C.boards); }
  low.sheet([[-1.6, 0], [22, 0], [22.1, 6.45], ...SCREEN.slice(1, 9).map(([u, v]): P2 => [u, v - 0.2]), [-0.35, 5.5], [-1.6, 4.4]], () => WING, C.trim, undefined, 0.32); low.sheet([[-1.5, 0.05], [21.9, 0.05], [22, 6.3], ...SCREEN.slice(1, 9).map(([u, v]): P2 => [u, v - 0.29]), [-0.3, 5.3], [-1.5, 4.3]], () => WING + 0.05, C.roof, undefined, 0.05);
  for (const [p, q] of [[[-0.4, 5.35], [-1.5, 4.3]], [[-1.5, 4.3], [-1.5, 0.05]]] as [P2, P2][]) { const f = lw(p, q); solidBox(f, 0, f.len, WING + 0.95, WING + 1, -0.05, 0, C.steel); for (let k = 0; k <= Math.round(f.len / 0.7); k++) { const t = Math.min(f.len - 0.05, k * f.len / Math.round(f.len / 0.7)); solidBox(f, t, t + 0.04, WING, WING + 0.95, -0.045, -0.005, C.steel); } }
  const plant = lw([3.4, 3.4], [1, 3.4]); solidBox(plant, 0, 2.4, WING, WING + 1.25, -1.5, 0, C.steel); solidBox(plant, 2.9, 4.2, WING, WING + 0.75, -1.2, -0.2, C.steel);
}
