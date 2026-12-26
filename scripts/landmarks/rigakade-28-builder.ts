/**
 * RIGAKADE 28-30 (BAG pand 0363100012239475, 2012): a builders' merchant's hall of 60 by 60 metres in grey metal sheet, with a two-storey glass corner for the
 * offices, two drive-through gates and eight long rooflights; the south-east side is the open back of the timber store under its canopy. Read from
 * straightened Gemeente Amsterdam panoramas of 2024-2025 (CC BY 4.0) with 3DBAG heights. The tenant's name is left out.
 */
import type {BuildingTools} from './cultural-builders';
import {beginParts, box, buildMass, endParts, front, placer, plot, slab, type Item} from './newbuild-kit';
import {sheet, strip} from './glass-office-parts';
import source from './rigakade-28-footprints.json';

/** t along the Rigakade front from the north-west, v behind it. */
const Q = plot([-845.1, 277.66], [-804.99, 233.08]), T = 59.97, V = 59.9;
const gate = (t: number): Item[] => [{t, w: 5.2, y: [0.05, 4.9], kind: 'hollow', deep: 3.5, c: 'dark'}, {t: t - 3.7, w: 1.1, y: [0.06, 2.6], kind: 'door'}];
const FRONT = sheet('greyBrick', [...strip(0.3, 22.1, 0.35, 3.6, 1.5), ...strip(0.3, 22.1, 3.75, 6.1, 1.5), ...gate(27), ...gate(50.8)], {base: [0.3, 'concrete'], coping: [0.3, 0.06, 'bronze'], copingBack: true, boxes: [[24.1, 29.9, 4.95, 6.2, 0.1, 'concrete'], [47.9, 53.7, 4.95, 6.2, 0.1, 'concrete'], [35.8, 39.6, 3.4, 6.2, 0.06, 'blue'], [54.2, 55.9, 0.6, 4, 0.06, 'blue']]});
const SIDE = sheet('greyBrick', [{t: 17, w: 1.1, y: [0.06, 2.4], kind: 'door'}, ...strip(48.8, 59.6, 0.35, 3.6, 1.5), ...strip(48.8, 59.6, 3.75, 6.1, 1.5), {t: 32, w: 4, y: [0.06, 4.2], kind: 'gate'}], {gate: 'concrete', base: [0.3, 'concrete'], coping: [0.3, 0.06, 'bronze'], copingBack: true});
const STORE = sheet('greyBrick', [9.6, 21, 32.4, 43.8, 54].map((t): Item => ({t, w: 5.6, y: [0.06, 4.8], kind: 'gate'})), {gate: 'concrete', base: [0.3, 'concrete'], coping: [0.3, 0.06, 'bronze'], copingBack: true});
const REAR = sheet('greyBrick', [12, 30, 48].map((t): Item => ({t, w: 1.1, y: [0.06, 2.4], kind: 'door'})), {base: [0.3, 'concrete'], coping: [0.3, 0.06, 'bronze'], copingBack: true});

export function buildRigakade28(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), F = front(at, Q(0, 0), Q(T, 0)); beginParts();
  buildMass(b, at, {ring: slab(Q, 0, T, 0, V), top: 7.8, c: 'greyBrick', walls: [FRONT, STORE, REAR, SIDE]});
  // joints of the metal sheets
  for (let t = 24; t < T - 1; t += 3) if (!(t > 23.8 && t < 30.2) && !(t > 47.6 && t < 54)) box(b, F, t, t + 0.05, 6.3, 7.45, 0, 0.045, 'concrete');
  // eight rooflights in two rows, as on the aerial photo
  for (const [t, v] of [[8, 20], [8, 40], [22, 9], [22, 28], [37, 9], [37, 30], [37, 48], [51, 14]]) buildMass(b, at, {ring: slab(Q, t, t + 2.6, v, v + 11), y0: 7.75, top: 8.7, c: 'stone', roof: 'stone', walls: ['plain', 'plain', 'plain', 'plain']});
  endParts(b);
}
