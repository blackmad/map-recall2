/**
 * THEATER AMSTERDAM, DANZIGERKADE 5 (BAG pand 0363100012242100, 2014): a large windowless hall in dark ribbed metal with a glass foyer on the kade
 * side, three glass storeys between dark floor bands on a stepped plinth, under a thin dark roof that hangs five metres out on slender columns.
 * Read from straightened Gemeente Amsterdam panoramas of 2021-2025 (CC BY 4.0) with 3DBAG heights; replaces the model in canal-stage-builder.ts,
 * which had the glass box without its columns, floor bands and steps.
 */
import type {BuildingTools} from './cultural-builders';
import type {P2} from './modern-front-kit';
import {beginParts, box, buildMass, deck, endParts, front, placer, plot, ribs, slab, spacedLetters, type MassWall} from './newbuild-kit';
import {glassFloor, posts, sheet, spread, strip} from './glass-office-parts';
import source from './theater-amsterdam-footprints.json';

const HALL: P2[] = [[-500.97, 310.01], [-520.71, 377.6], [-578.73, 360.58], [-559, 293]];
/** The foyer: t along the kade front from the south, v behind it. */
const Q = plot([-479.96, 318.42], [-492.07, 359.83]), T = 43.15, V = 22.48;

export function buildTheaterAmsterdam(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), foyer = slab(Q, 0, T, 0, V); beginParts();
  const north = sheet('greyBrick', [{t: 14, w: 3.6, y: [0.06, 3.6], kind: 'gate'}, {t: 34, w: 1.2, y: [0.06, 2.4], kind: 'door'}], {gate: 'dark'}), walls: MassWall[] = ['plain', north, 'plain', 'plain'];
  buildMass(b, at, {ring: HALL, top: 17.2, c: 'greyBrick', walls});
  for (const [i, a, z] of [[0, 45.6, 70], [1, 0.3, 60], [2, 0.3, 70], [3, 0.3, 60]] as const) {
    const F = front(at, HALL[i], HALL[(i + 1) % 4]), e = Math.min(z, F.len - 0.3); ribs(b, F, a, e, 0.2, 17, 0.9, 0.3, 0.09, 'greyBrick', i === 1 ? [[12.1, 15.9, 0, 3.8], [33.3, 34.7, 0, 2.6]] : []);
    for (const t of spread(a + 0.5, e - 0.5, Math.round((e - a) / 11.7) + 1)) box(b, F, t, t + 0.16, i === 1 && t > 12 && t < 16 ? 4 : 0.1, 17, 0.1, 0.24, 'concrete');
  }
  // the foyer: plinth with steps, a double-height floor, a gallery floor and a set-back top
  for (const [t0, t1, v0, v1, y] of [[-0.6, T + 0.6, -0.6, V, 0.85], [6, T - 6, -1.2, -0.61, 0.58], [6, T - 6, -1.8, -1.21, 0.3]] as const) buildMass(b, at, {ring: slab(Q, t0, t1, v0, v1), top: y, sink: 0, c: 'concrete', roof: 'concrete', walls: ['plain', 'plain', 'plain', 'plain']});
  const tall = (L: number) => sheet('dark', strip(0.2, L - 0.2, 0.95, 7.95, 1.75, {bars: [0.32]}));
  buildMass(b, at, {ring: foyer, y0: 0.84, top: 8.05, c: 'dark', walls: [tall(T), tall(V), 'none', tall(V)]});
  deck(b, at, slab(Q, -0.15, T + 0.15, -0.15, V), 8, 9, 'slate');
  glassFloor(b, at, foyer, 8.98, 11.92, 1.75, 'dark', {2: 'none'}); deck(b, at, slab(Q, -0.15, T + 0.15, -0.15, V), 11.9, 12.4, 'slate', {rail: 'bars', railC: 'bronze', edges: [0], step: 0.5});
  glassFloor(b, at, slab(Q, 2.6, T - 2.6, 2.6, V), 12.38, 15.65, 1.75, 'dark', {2: 'none'});
  deck(b, at, slab(Q, -5, T + 5, -5, V), 15.6, 16.5, 'bronze', {roof: 'slate'});
  const F = front(at, Q(0, 0), Q(T, 0)); posts(b, F, spread(-3.3, T + 3.3, 9), 3.4, 0.3, 0, 15.65, 'bronze');
  for (const [G, t0, t1] of [[front(at, Q(T, 0), Q(T, V)), 2.6, 17], [front(at, Q(0, V), Q(0, 0)), 5.5, V - 2.6]] as const) posts(b, G, spread(t0, t1, 3), 3.3, 0.3, 0, 15.65, 'bronze');
  spacedLetters(b, F, 'THEATER AMSTERDAM', 30.6, 8.22, 0.62, 0.68, 1, 'red', 0.17);
  buildMass(b, at, {ring: slab(Q, 8, 34, 9, 19), y0: 16.45, top: 19, c: 'concrete', roof: 'slate', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}
