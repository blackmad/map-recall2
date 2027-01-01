import test from 'node:test';
import assert from 'node:assert/strict';
import { ExtraSink } from '../facadeExtraCore.ts';
import { shrub } from '../houseboatVolumes.ts';
import { TriSink } from '../houseboatParts.ts';
import { planterBox } from '../shopProps/props.ts';
import { storefrontPlanter } from '../storefrontPlanter.ts';
import { findBushes, findFlowerBoxes, findPottedTrees, foldPlants } from './housePlants.ts';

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
test('both potted trees at shop doors are found, and only their crowns are folded, with corners shared or not', () => {
  const away = (tris: ReturnType<typeof planterBox>, dx: number) => tris.map(t => ({ hex: t.hex, p: t.p.map(q => [q[0] + dx, q[1], q[2]]) }));
  const tris = [...away(planterBox(), 0), ...away(storefrontPlanter('a'), 3), ...away(planterBox('#9e5436', '#2f562e'), 6)], c = chunk(tris), own = Uint32Array.from({ length: 3 * tris.length }, (_, i) => i);
  // A wall chunk: equal corners of one colour next to each other drawn once.
  const at = new Map<string, number>(), shared = { p: [] as number[], t: [] as number[], i: [] as number[] };
  own.forEach(v => {
    const p = [...c.positions.slice(3 * v, 3 * v + 3)], t = [...c.tints.slice(4 * v, 4 * v + 4)], key = `${Math.floor(v / 6)}:${p}:${t}`;
    if (!at.has(key)) { at.set(key, shared.p.length / 3); shared.p.push(...p); shared.t.push(...t); } shared.i.push(at.get(key)!);
  });
  for (const [positions, tints, indices] of [[c.positions, c.tints, own], [new Float32Array(shared.p), new Uint8Array(shared.t), shared.i]] as const) {
    const found = findPottedTrees(positions, tints, indices); assert.deepEqual(found.map(p => Math.abs(Math.round(p.x / 3))), [0, 1, 2]);
    assert.ok(found[0].width < 0.5 && found[0].z > 0.385 && found[0].z < 0.5 && found[1].width > 0.7 && found[1].z > 0.7, JSON.stringify(found));
    const before = positions.slice(); foldPlants(positions, found);
    const moved = new Set<number>(); positions.forEach((w, i) => { if (w !== before[i]) moved.add(Math.floor(i / 3)); });
    for (const v of moved) assert.ok(found.some(p => v > p.at && v < p.at + p.corners));
    // Pots and stems stand as they were: 18 of a planter box's 36 triangles, 20 of the larger planter's 92.
    const flat = (i: number) => [1, 2].every(k => [0, 1, 2].every(q => positions[3 * indices[i + k] + q] === positions[3 * indices[i] + q])); let left = 0; for (let i = 0; i < indices.length; i += 3) if (!flat(i)) left++;
    assert.equal(left, 18 + 20 + 18);
  }
});
