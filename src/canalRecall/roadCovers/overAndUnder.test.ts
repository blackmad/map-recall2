import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeLights, encodeLights, SAG_M } from '../hangingLights/extract.js';
import { lightMesh } from '../hangingLights/models.js';
import { toLocal } from '../terraces/extract.js';
import { coverMesh, decodeCovers, encodeCovers } from './extract.js';

const near = (a: readonly number[], b: readonly number[], m: number): boolean => Math.hypot(a[0] - b[0], a[1] - b[1]) < m;
test('a hanging lamp and its wire keep their place, height and direction through the file', () => {
  const lamp = { x: 499.2, y: -12.5, z: 8.6 }, to = [508.6, -8.1] as const;
  const items = [...encodeLights([lamp], [{ ...lamp, to, level: false }])].flatMap(([k, t]) => decodeLights(k, t));
  assert.equal(items.length, 2);
  const [l, w] = items; assert.ok(near(toLocal(l.lng, l.lat), [lamp.x, lamp.y], 0.03)); assert.equal(l.z, 8.6);
  const m = Number(w.model.split('-')[1]) * w.scale, start = toLocal(w.lng, w.lat);
  assert.ok(near([start[0] + Math.cos(w.yaw) * m, start[1] + Math.sin(w.yaw) * m], to, 0.05), 'its far end is where the register fixes it');
});
test('a wire rises from the lamp to the wall, one between two lamps is level', () => {
  const top = (id: string): number => { const p = lightMesh(id).positions; let z = -9; for (let i = 2; i < p.length; i += 3) z = Math.max(z, p[i]); return z; };
  assert.ok(Math.abs(top('wire-8') - SAG_M) < 0.03); assert.ok(top('level-8') < 0.03); assert.ok(lightMesh('lamp', true).triangles < 80);
});
test('a cover lies just over the surface it is in', () => {
  const put = (['manhole-road', 'manhole-pavement', 'hydrant-path'] as const).map((model, i) => ({ model, x: 20 + i * 5, y: 40, faces: 0.4 }));
  const z = new Map([...encodeCovers(put)].flatMap(([k, t]) => decodeCovers(k, t)).map(i => [i.model, i.z]));
  assert.equal(z.size, 3); assert.ok(z.get('manhole-pavement')! > z.get('manhole-road')!);
  const p = coverMesh('manhole-road').positions; for (let i = 2; i < p.length; i += 3) assert.ok(p[i] >= 0 && p[i] < 0.005);
});
