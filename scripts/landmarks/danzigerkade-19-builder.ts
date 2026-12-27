/**
 * DANZIGERKADE 19-21 (BAG pand 0363100012076680, 2008): a concrete frame with long glass balconies on the kade, an open terrace on the top floor
 * under a roof slab with a round hole in it, a spiral stair and a white ground floor with the car park entrance; a parking deck runs on behind.
 * Read from straightened Gemeente Amsterdam panoramas of 2024-2025 (CC BY 4.0) with 3DBAG heights and the municipal aerial photo.
 */
import * as THREE from 'three';
import type {BuildingTools} from './cultural-builders';
import {beginParts, box, buildMass, deck, endParts, front, placer, plot, slab, type Item} from './newbuild-kit';
import {glassFloor, sheet, strip, strips} from './glass-office-parts';
import source from './danzigerkade-19-footprints.json';

/** t along the kade front from the south, v behind it. */
const Q = plot([-567.44, 647.02], [-573.68, 669.14]), T = 22.98, V = 71.1, MID = 46;
const FRONT = sheet('stone', [{t: 8.75, w: 4.4, y: [0.06, 3.5], cols: 3, bars: [0.7]}, {t: 13.9, w: 4.4, y: [0.06, 3.6], kind: 'hollow', deep: 4.5, c: 'dark'}, {t: 18.7, w: 4.4, y: [0.06, 3.6], kind: 'hollow', deep: 4.5, c: 'dark'}], {coping: [0.1, 0.06, 'concrete']});
const UPPER = sheet('concrete', strips(0.6, T - 0.6, [[5.1, 8.1], [8.95, 12.1]], 1.6));
const REAR = sheet('stone', [...strips(0.3, T - 0.3, [[5.3, 9.1], [9.3, 13.1], [13.3, 17]], 1.5, {bars: [0.72]})]);
const NORTH: Item[] = strips(1, 43.6, [[5.4, 8], [9.2, 11.9], [13.8, 16.4]], 2.4);

export function buildDanzigerkade19(_w: number, _d: number, b: BuildingTools) {
  const at = placer(source.anchor), F = front(at, Q(0, 0), Q(T, 0)); beginParts();
  buildMass(b, at, {ring: slab(Q, 0, T, 0, MID), top: 4.6, c: 'stone', walls: [FRONT, 'plain', 'none', 'plain']});
  const side = (d: Item[]) => sheet('concrete', d);
  buildMass(b, at, {ring: slab(Q, 0, T, 1.9, MID), y0: 4.6, top: 13.2, c: 'concrete', walls: [UPPER, side(NORTH.filter(i => i.y[1] < 13)), 'none', side(NORTH.filter(i => i.y[1] < 13))]});
  // the top floor: glass on the north half, an open terrace on the south half
  glassFloor(b, at, slab(Q, 11.3, T - 0.35, 1.9, 9), 13.28, 16.85, 1.7, 'concrete'); buildMass(b, at, {ring: slab(Q, 0, T, 9, MID), y0: 13.28, top: 17.6, c: 'concrete', walls: [sheet('concrete', strip(0.4, 11.1, 13.5, 16.6, 1.6)), side(strips(1, 36, [[13.8, 16.4]], 2.4)), {d: REAR, from: 5}, side(strips(1, 36, [[13.8, 16.4]], 2.4))]});
  buildMass(b, at, {ring: slab(Q, 0.01, T - 0.01, MID - 0.02, MID), y0: 4.6, top: 13.29, c: 'stone', walls: ['none', 'none', REAR.items ? sheet('stone', REAR.items.filter(i => i.y[1] < 13.2)) : 'plain', 'none']});
  for (const y of [4.9, 8.45]) deck(b, at, slab(Q, 0.35, T - 0.35, 0, 1.89), y - 0.3, y, 'concrete', {rail: 'glass', railC: 'dark', edges: [0]});
  deck(b, at, slab(Q, 0.35, T - 0.35, 0, 9), 12.75, 13.3, 'concrete', {rail: 'glass', railC: 'dark', edges: [0]});
  // the roof slab over the terrace, with its round hole
  const hole = new THREE.Shape([[0.02, 0.02], [T - 0.02, 0.02], [T - 0.02, 8.98], [0.02, 8.98]].map(([x, y]) => new THREE.Vector2(x, y))), ring = new THREE.Path(); ring.absellipse(6.2, 3.4, 2.3, 2.3, 0, Math.PI * 2, true); hole.holes.push(ring);
  const g = new THREE.ExtrudeGeometry(hole, {depth: 0.75, bevelEnabled: false, curveSegments: 7}), o = at(Q(0, 0)), u = at(Q(1, 0)), v = at(Q(0, 1));
  g.applyMatrix4(new THREE.Matrix4().set(u[0] - o[0], v[0] - o[0], 0, o[0], 0, 0, 1, 16.85, u[1] - o[1], v[1] - o[1], 0, o[1], 0, 0, 0, 1)); b.add(g, 'concrete');
  for (const t of [0, T - 0.35]) box(b, F, t + 0.01, t + 0.34, 4.6, 16.86, -1.88, -0.02, 'concrete');
  // the spiral stair at the south corner
  const c = [1.7, 1.1]; box(b, F, c[0] - 0.08, c[0] + 0.08, 5, 12.8, c[1] - 2.2, c[1] - 2.04, 'dark');
  for (let k = 0; k < 40; k++) { const a = k * 0.42, y = 5.05 + k * 0.2, x = c[0] + Math.cos(a) * 0.55, z = -1.02 + Math.sin(a) * 0.55; box(b, F, x - 0.25, x + 0.25, y, y + 0.06, z - 0.25, z + 0.25, 'dark'); }
  // the parking deck behind
  buildMass(b, at, {ring: slab(Q, 0, T, MID, V), top: 5, c: 'concrete', walls: ['none', sheet('concrete', strips(0.5, 24.6, [[1.6, 3.8]], 3)), sheet('concrete', [{t: 5, w: 5, y: [0.06, 3.4], kind: 'gate'}, ...strip(9, 22, 1.6, 3.8, 3)], {gate: 'dark'}), sheet('concrete', strips(0.5, 24.6, [[1.6, 3.8]], 3))]});
  endParts(b);
}
