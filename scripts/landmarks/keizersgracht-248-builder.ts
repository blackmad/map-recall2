import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, solidBox, strokeLetters, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './keizersgracht-248-footprints.json';

/**
 * Keizersgracht 248: a white plastered canal house of 1710 (MDCCX under the cornice) with two carved coats of arms in the frieze, dark sashes, a double door up a stone stoop
 * and the bicycle shop Purcy Bikes in the basement. Measured on a panorama taken from the water in winter (2021), street panoramas of 2020 to 2025, the national height scan and
 * the air photo. Behind the front house stand a lower link and the back house; they are seen from no street and are drawn plain.
 *
 * Axes: `u` to the east, so the canal front stands at u = 0; `v` to the north. y = 0 is the pavement.
 */
const C = {wall: 'concrete', trim: 'stone', grey: 'sandstone', sash: 'dark', glass: 'glass', door: 'bronze', roof: 'slate', iron: 'blue', red: 'red', sign: 'white'} as const;
const D = 5.81, TOP = 14.45, HOUSE = -12.6, LINK = -17, BACK = -24.75;

export function buildKeizersgracht248(_w: number, _d: number, tools: BuildingTools) {
  const {wall, cut, pane, flat, plain} = hallKit(tools, source.anchorRD, [120764.081, 487245.72], 3.53, C.wall);
  const f: Front = wall([0, -D], [0, 0]), cols = [1.1, 2.9, 4.69], L = f.len;
  const at = (t: number, y0: number, y1: number): Hole => opening(t - 0.61, t + 0.61, y0, y1);
  const sash = (h: Hole, up: number, meet: number) => { const step = (h.y1 - h.y0) / up; pane(f, h, {frame: C.sash, glass: C.glass, depth: 0.14, lights: 3, transoms: Array.from({length: up - 1}, (_, k) => h.y0 + step * (k + 1)), bar: 0.05}); solidBox(f, h.t - 0.58, h.t + 0.58, h.y0 + step * meet - 0.05, h.y0 + step * meet + 0.05, -0.09, -0.05, C.sash); };

  // ==== The front
  const main = [at(cols[1], 2.75, 5.25), at(cols[2], 2.75, 5.25)], first = cols.map(t => at(t, 6.25, 8.1)), second = cols.map((t, i) => at(t, i === 1 ? 8.65 : 9, 10.4)), third = cols.map((t, i) => at(t, i === 1 ? 10.95 : 11.3, 12.65));
  const door = opening(0.52, 1.66, 1.92, 5.25), cellar = opening(2.32, 3.5, 0.55, 1.82), shop = opening(3.78, 5.32, 0.02, 1.82), hatch = opening(2.4, 3.4, 13.45, 13.8);
  cut(f, rect(0, L, 0, TOP), [...main, ...first, ...second, ...third, door, cellar, shop, hatch]);
  main.forEach(h => sash(h, 4, 3)); first.forEach(h => sash(h, 3, 2)); [...second, ...third].forEach((h, i) => { if (i % 3 === 1) pane(f, h, {frame: C.sash, glass: C.glass, depth: 0.14, lights: 2, transoms: [h.y0 + 0.6], bar: 0.09}); else sash(h, 2, 1); }); f.face(outline(hatch), [], -0.12, C.sash);
  for (const h of [...main, ...first, ...second, ...third]) solidBox(f, h.t - 0.7, h.t + 0.7, h.y0 - 0.11, h.y0 - 0.005, -0.1, 0.07, C.grey);
  solidBox(f, 1.95, L, 2.3, 2.5, -0.02, 0.06, C.grey); solidBox(f, 1.95, L, 2.5, 2.56, -0.02, 0.1, C.grey);
  f.face(outline(door), [], -0.22, C.trim); solidBox(f, 0.62, 1.56, 1.95, 4.32, -0.23, -0.14, C.door); solidBox(f, 1.075, 1.105, 1.95, 4.32, -0.15, -0.125, C.sash); solidBox(f, 0.55, 1.63, 4.36, 4.52, -0.22, -0.06, C.trim); solidBox(f, 0.66, 1.52, 4.62, 5.15, -0.23, -0.17, C.glass);
  for (const [a, z] of [[0.69, 1.03], [1.15, 1.49]]) for (const [p, q] of [[2.15, 2.9], [3.05, 4.15]]) f.slab(rect(a, z, p, q), -0.14, -0.115, C.door);
  f.face(outline(cellar), [], -0.2, C.glass); for (let i = 0; i < 6; i++) solidBox(f, 2.4 + i * 0.2, 2.44 + i * 0.2, 0.55, 1.82, -0.1, -0.06, C.iron); solidBox(f, 2.32, 3.5, 1.15, 1.19, -0.11, -0.05, C.iron);
  f.face(outline(shop), [], -0.2, C.door); solidBox(f, 4.535, 4.565, 0.04, 1.8, -0.21, -0.17, C.sash); for (const [a, z] of [[3.9, 4.45], [4.66, 5.2]]) for (const [p, q] of [[0.15, 0.4], [0.5, 1.7]]) f.slab(rect(a, z, p, q), -0.2, -0.175, C.door);
  solidBox(f, 3.8, 5.36, 1.9, 2.2, 0.005, 0.06, C.sign); strokeLetters(f, 'PURCY BIKES', 4.58, 2.05, 0.085, 0.18, C.sash, 1.4, 0.12, 0.02);
  strokeLetters(f, 'MDCCX', L / 2, 13.08, 0.025, 0.24, C.grey, 1.2, 0.1, 0.02);

  // ==== Frieze, cornice and attic, with the two coats of arms and the housing of the hoist beam
  for (const [t, c] of [[1.12, C.iron], [L - 1.12, C.red]] as [number, 'blue' | 'red'][]) {
    const lobe = Array.from({length: 20}, (_, i): P2 => { const a = i * Math.PI / 10, r = i % 2 ? 0.44 : 0.53; return [t + r * Math.cos(a), 13.55 + r * 1.12 * Math.sin(a)]; });
    f.slab(lobe, 0, 0.12, C.trim); for (let i = 0; i < 20; i += 2) f.slab(Array.from({length: 6}, (_, k): P2 => [lobe[i][0] * 0.88 + t * 0.12 + 0.1 * Math.cos(k * Math.PI / 3), lobe[i][1] * 0.88 + 13.55 * 0.12 + 0.1 * Math.sin(k * Math.PI / 3)]), 0.1, 0.2, C.trim);
    f.slab([[t - 0.21, 13.4], [t, 13.2], [t + 0.21, 13.4], [t + 0.21, 13.88], [t - 0.21, 13.88]], 0.1, 0.18, c);
  }
  for (const t of [0.12, L - 0.4]) solidBox(f, t, t + 0.28, 13.5, 14.25, 0, 0.1, C.trim);
  solidBox(f, 0, L, 14.25, 14.42, -0.05, 0.16, C.trim); solidBox(f, 0, L, 14.42, 14.62, -0.05, 0.34, C.trim);
  f.prism(rect(0, L, 14.62, 15.5), -0.35, -0.02, C.wall); solidBox(f, 0, L, 15.5, 15.64, -0.4, 0.06, C.trim); for (const [a, z] of [[0.45, 2.1], [3.7, 5.35]]) f.slab(rect(a, z, 14.8, 15.35), -0.02, 0.02, C.trim);
  solidBox(f, L / 2 - 0.35, L / 2 + 0.35, 14.7, 15.75, -0.3, 0.22, C.trim); solidBox(f, L / 2 - 0.06, L / 2 + 0.06, 15.1, 15.24, 0, 1, C.trim);

  // ==== The stoop: a landing before the door, steps down to the right, an iron railing
  solidBox(f, 0.05, 1.95, 0, 1.78, 0, 1.15, C.grey); solidBox(f, 0, 2, 1.78, 1.9, 0, 1.2, C.trim); for (let i = 0; i < 6; i++) solidBox(f, 1.95 + i * 0.26, 2.21 + i * 0.26, 0, 1.6 - i * 0.27, 0.35, 1.15, C.grey);
  for (const t of [0.1, 0.75, 1.4, 1.88]) solidBox(f, t, t + 0.035, 1.9, 2.75, 1.08, 1.115, C.iron); solidBox(f, 0.1, 1.915, 2.72, 2.76, 1.075, 1.12, C.iron);
  f.slab([[1.88, 2.72], [3.5, 0.98], [3.54, 1.02], [1.915, 2.76]], 1.08, 1.115, C.iron); solidBox(f, 3.5, 3.55, 0, 1.02, 1.07, 1.12, C.iron);

  // ==== The house behind the front, the link and the back house
  const box = (u0: number, u1: number, v0: number, v1: number, y: number, open: string) => {
    const r: P2[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    if (!open.includes('s')) plain(r[0], r[1], 0, y); if (!open.includes('e')) plain(r[1], r[2], 0, y); if (!open.includes('n')) plain(r[2], r[3], 0, y); if (!open.includes('w')) plain(r[3], r[0], 0, y);
    flat(r, y + 0.12, 0.14, C.trim, C.roof, open.includes('e') ? [1] : [], 0.03);
  };
  box(HOUSE, 0, -D, 0, TOP, 'e'); box(LINK, HOUSE, -D, 0, 6.2, 'ew'); box(BACK, LINK, -D, 0, 13, ''); box(-38.5, BACK, -1.53, 0, 2.4, 'ew'); box(-43.04, -38.5, D * -1, 0, 3.6, '');
  for (const u of [-10.2, -5.2]) { const r: P2[] = [[u - 1.4, -3.9], [u + 1.4, -3.9], [u + 1.4, -1.5], [u - 1.4, -1.5]]; r.forEach((p, i) => plain(p, r[(i + 1) % 4], TOP, TOP + 0.6, C.trim)); flat(r, TOP + 0.72, 0.14, C.trim, C.roof, [], 0.03); }
}
