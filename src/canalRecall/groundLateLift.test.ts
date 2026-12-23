import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { buildFeatureChunk, ORIGIN, type Feature } from './threeBuildingFeatures.js';
import { ThreeBuildings } from './threeBuildingsBrowser.js';

// A chunk installed before the own ground is ready is lifted in place when it is, never built again.
const kx = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
const ll = (x: number, y: number): [number, number] => [ORIGIN.lng + x / kx, ORIGIN.lat + y / 110540];
const house = (id: string, x: number): Feature => ({
  type: 'Feature', geometry: { type: 'Polygon', coordinates: [[ll(x, 5), ll(x + 6, 5), ll(x + 6, 18), ll(x, 18), ll(x, 5)]] },
  properties: { id, height: 14, minHeight: 0, constructionYear: 1680 },
});
const houses = [house('a', 0), house('b', 6)];

function layer(): any {
  const map = { getZoom: () => 17, triggerRepaint() {}, getCanvas: () => ({}) } as never;
  const city = new ThreeBuildings(map, {} as never, 'photo', { detail: 'touch' }) as any;
  city.THREE = THREE; city.scene = new THREE.Group(); city.material = new THREE.MeshBasicMaterial(); city.ready = true;
  city.sourceGroups = new Map([['near:1/1', houses]]);
  return city;
}
const install = (city: any) => city.install('near:1/1', houses, buildFeatureChunk(houses, 'photo', 'walls'), 0);
const heights = (city: any, id: string): number[] => {
  const entry = city.chunks.get('near:1/1'), r = entry.ranges.get(id), p = entry.mesh.geometry.getAttribute('position').array;
  return Array.from({ length: r.count }, (_, i) => p[(r.start + i) * 3 + 2]);
};
const near = (got: number[], want: number[]) => got.forEach((z, i) => assert.ok(Math.abs(z - want[i]) < 1e-4, `vertex ${i}: ${z}, not ${want[i]}`));

test('installed while the ground loads, then lifted in place as each relief tile arrives', () => {
  const city = layer();
  city.expectGround(true);
  install(city);
  const flat = { a: heights(city, 'a'), b: heights(city, 'b') };
  let known = false;
  city.setGroundBase((f: Feature) => (f.properties.id === 'a' ? 1.5 : known ? -0.75 : undefined));
  assert.equal(city.groundLateRebuilds, 0);
  near(heights(city, 'a'), flat.a.map(z => z + 1.5));
  near(heights(city, 'b'), flat.b);
  known = true;
  city.refreshGroundBases();
  near(heights(city, 'a'), flat.a.map(z => z + 1.5));
  near(heights(city, 'b'), flat.b.map(z => z - 0.75));
  assert.equal(city.chunks.get('near:1/1').lift.pending.size, 0);
});

test('without a ground on its way the chunk keeps no lift, and a ground that comes anyway rebuilds it', () => {
  const city = layer();
  install(city);
  assert.equal(city.chunks.get('near:1/1').lift, undefined);
  city.setGroundBase(() => 1);
  assert.equal(city.groundLateRebuilds, 1);
});

test('a ground that failed to load lets the kept arrays go', () => {
  const city = layer();
  city.expectGround(true);
  install(city);
  city.expectGround(false);
  assert.equal(city.chunks.get('near:1/1').lift, undefined);
});
