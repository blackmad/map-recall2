import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { RoomKitLayer } from './layer.js';
import { roomOwnerId, type KitRoom } from './slots.js';

test('rooms are placed about a point near the rider: kilometre coordinates made pictures and labels flicker', () => {
  const fetched = globalThis.fetch; globalThis.fetch = (() => new Promise(() => {})) as typeof fetch;
  try {
    const layer = new RoomKitLayer(THREE, { base: 'room-kit', liftOf: () => 0, repaint: () => {} });
    const room = (x: number, y: number): KitRoom => ({ id: 'a', key: 'x', trade: 'restaurant', seed: 'a', at: [x, y], ax: [1, 0], ay: [0, 1], z0: 0, W: 4, D: 3, H: 2.6, sill: 0.4, bays: [[-1.9, 1.9]] } as unknown as KitRoom);
    // a view that shows everything: w = 1, x = y = 0
    const all = new THREE.Matrix4().set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1);
    for (const [x, y] of [[-5120.25, 3300.5], [4100.5, -2750.25]]) {
      layer.setChunk('c', [room(x, y)]); layer.update({ x: x + 2, y: y + 9, z: 1.6 }, all);
      const shell = layer.root.children.find((c: THREE.Object3D) => c.name === 'room-kit/shell'); assert.equal(shell.count, 1);
      const m = shell.instanceMatrix.array as Float32Array;
      assert.ok(Math.hypot(m[12], m[13]) < 200, `placed ${m[12]}, ${m[13]} from its origin`);
      assert.ok(Math.abs(layer.root.position.x + m[12] - x) < 1e-4 && Math.abs(layer.root.position.y + m[13] - y) < 1e-4, 'and still at its shop');
    }
  } finally { globalThis.fetch = fetched; }
});

test("a shop in the second piece of a building hides and lifts with its pand (Van Aemstel, Hobbemakade 122)", () => {
  assert.equal(roomOwnerId('NL.IMBAG.Pand.0363100012078791:part1'), 'NL.IMBAG.Pand.0363100012078791');
  assert.equal(roomOwnerId('NL.IMBAG.Pand.0363100012078791'), 'NL.IMBAG.Pand.0363100012078791');
  assert.equal(roomOwnerId('NL.IMBAG.Pand.0363100012078791:bay'), 'NL.IMBAG.Pand.0363100012078791:bay');
});
