import assert from 'node:assert/strict';
import {test} from 'node:test';
import {body, formSkin, type Joints} from './bodyForm';
import {meshVolume} from './solidSkin';

const standing: Joints = {
  head: [0, 1.66, 0], neck: [0, 1.52, 0], chest: [0, 1.32, 0], waist: [0, 1.1, 0], pelvis: [0, 0.94, 0],
  shoulders: [[-0.2, 1.46, 0], [0.2, 1.46, 0]], elbows: [[-0.27, 1.16, 0], [0.27, 1.16, 0]], hands: [[-0.28, 0.86, 0], [0.28, 0.86, 0]],
  knees: [[-0.1, 0.5, 0], [0.1, 0.5, 0]], ankles: [[-0.11, 0.08, 0], [0.11, 0.08, 0]],
};

test('a standing body is one closed skin of human size', () => {
  const mesh = formSkin(body(standing, 1.78), {cell: 0.04, blend: 0.03}), edges = new Map<string, number>();
  for (let t = 0; t < mesh.indices.length; t += 3) for (let k = 0; k < 3; k++) {
    const a = mesh.indices[t + k], b = mesh.indices[t + (k + 1) % 3], key = `${Math.min(a, b)}-${Math.max(a, b)}`;
    edges.set(key, (edges.get(key) ?? 0) + 1);
  }
  assert.ok([...edges.values()].every(n => n % 2 === 0), 'closed');
  const volume = meshVolume(mesh);
  assert.ok(volume > 0.05 && volume < 0.12, `a person is about 0.075 m3, got ${volume.toFixed(3)}`);
  const y = mesh.positions.filter((_, i) => i % 3 === 1);
  assert.ok(Math.max(...y) > 1.72 && Math.max(...y) < 1.8);
});

test('a figure against a wall loses only the skin behind the wall', () => {
  const rods = body(standing, 1.78), whole = formSkin(rods, {cell: 0.04}), relief = formSkin(rods, {cell: 0.04, behind: 0});
  assert.ok(relief.indices.length < whole.indices.length * 0.7);
  for (let t = 0; t < relief.indices.length; t += 3) assert.ok([0, 1, 2].some(k => relief.positions[relief.indices[t + k] * 3 + 2] >= 0));
});
