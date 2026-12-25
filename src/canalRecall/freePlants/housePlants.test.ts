import test from 'node:test';
import assert from 'node:assert/strict';
import { ExtraSink } from '../facadeExtraCore.ts';
import { shrub } from '../houseboatVolumes.ts';
import { TriSink } from '../houseboatParts.ts';
import { findBushes, findFlowerBoxes, foldPlants } from './housePlants.ts';

/** As the mesher lays them out: three corners a triangle, one colour each. */
function chunk(tris: readonly { p: readonly (readonly number[])[]; hex: string }[]) {
  const positions = new Float32Array(tris.flatMap(t => t.p.flat())), tints = new Uint8Array(tris.flatMap(t => [0, 1, 2].flatMap(() => [...[1, 3, 5].map(i => parseInt(t.hex.slice(i, i + 2), 16)), 200])));
  return { positions, tints };
}
test('every window box is found where it hangs, with its width, side and colour, whichever way its wall runs', () => {
  for (const turn of [0, 0.7, 2.5, 4]) {
    const s = new ExtraSink(400), ux = Math.cos(turn), uy = Math.sin(turn), f = { x0: 10, y0: -4, ux, uy, nx: uy, ny: -ux, len: 6 } as any;
    s.box(f, 0, 1, 0, 0.3, 2, 2.25, '#6b4a32', true); s.flowers(f, 1, 2.2, 0.05, 0.32, 3, 3.2, ['#e05a86', '#f7d3de']); s.flowers(f, 3, 3.9, 0.05, 0.32, 3, 3.2, ['#f0bd3c', '#fff1c4']); s.box(f, 4, 5, 0, 0.3, 2, 2.25, '#6b4a32');
    const c = chunk(s.tris), found = findFlowerBoxes(c.positions, c.tints);
    assert.equal(found.length, 2); const [a] = found;
    assert.ok(Math.abs(a.width - 1.2) < 1e-4 && Math.abs(a.z - 2.9) < 1e-4 && a.nx * f.nx + a.ny * f.ny > 0.999, JSON.stringify(a));
    assert.ok(Math.hypot(a.x - (10 + ux * 1.6 + f.nx * 0.39), a.y - (-4 + uy * 1.6 + f.ny * 0.39)) < 1e-4); assert.deepEqual(a.colour, [0xe0, 0x5a, 0x86]);
    foldPlants(c.positions, found);
    for (const b of found) { for (let k = 1; k < b.corners; k++) for (let q = 0; q < 3; q++) assert.equal(c.positions[3 * (b.at + k) + q], c.positions[3 * b.at + q]); assert.ok(Math.abs(c.positions[3 * b.at + 2] - b.low - b.z) < 1e-5); }
  }
});
test('a boat\'s bushes are found with their size and colour, its pots stay', () => {
  const s = new TriSink(), f = { at: (a: number, b: number, z: number) => [a, b, z] as [number, number, number], dir: (a: number, b: number, z: number) => [a, b, z] as [number, number, number] };
  shrub(s, f, 3, 1, 0.5, 0.25, 0.6, '#b8643c', '#e0475a'); shrub(s, f, 5, 1, 0.5, 0.25, 0.6, '#b8643c', '#6a9f4c');
  const c = chunk(s.tris), found = findBushes(c.positions, c.tints);
  assert.deepEqual(found.map(p => p.model), ['plant-flower/near', 'plant-mound/near']);
  assert.ok(Math.abs(found[0].x - 3) < 0.01 && Math.abs(found[0].z - 0.83) < 1e-5 && Math.abs(found[0].high - 0.6) < 1e-5 && found[0].width > 0.6);
});
