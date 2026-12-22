import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { emptyMesh, vertex, type MeshArrays } from '../drape.js';
import { GroundStore } from '../groundStore.js';
import { buildCell } from '../groundCell.js';
import { gradientNormals, settleLayers, SETTLE_TOUCH, slopeField, SETTLE_UNDER_M } from './settle.js';
import { empty, measure, MIX_SPOTS, share } from '../../../../scripts/own-ground/ground-mix.js';
import { toLocal } from '../groundStore.js';

const quad = (x0: number, y0: number, x1: number, y1: number, z: number): MeshArrays => { const m = emptyMesh(); const a = vertex(m, x0, y0, z), b = vertex(m, x1, y0, z), c = vertex(m, x1, y1, z), d = vertex(m, x0, y1, z); m.indices.push(a, b, c, a, c, d); return m; };

test('settleLayers: land through the paving goes under it; outside the paving it keeps its height', () => {
  const layers: Record<string, MeshArrays> = { land: quad(0, 0, 40, 40, 0.1), paving: quad(10, 10, 30, 30, 0.06) };
  assert.ok(settleLayers(layers, [0, 0, 40, 40]) > 0);
  const { positions: p, indices: ix } = layers.land;
  let area = 0;
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3];
    area += ((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a])) / 2;
    for (const q of [a, b, c]) {
      const x = p[q], y = p[q + 1];
      if (x < 10 || x > 30 || y < 10 || y > 30) assert.equal(p[q + 2], 0.1);
      else if (x > 11 && x < 29 && y > 11 && y < 29) assert.ok(p[q + 2] <= 0.06 - SETTLE_UNDER_M + 1e-6, `${x},${y}: ${p[q + 2]}`);
    }
  }
  assert.ok(Math.abs(area - 1600) < 1e-3, `no hole: ${area}`);
});

test('settleLayers: land clear of its cover, or more than a metre over it, is untouched', () => {
  for (const z of [0.02, 1.5]) { const land = quad(0, 0, 40, 40, z), layers = { land, paving: quad(10, 10, 30, 30, 0.06) }; assert.equal(settleLayers(layers, [0, 0, 40, 40]), 0); assert.equal(layers.land.positions.length, 12); }
});

test('settleLayers: with `hang`, a verge standing over the edge of its cover comes down at the border; without, it stays', () => {
  // A path 0.8 m wide: hardly a point on it has its four samples covered.
  const at = (hang: boolean) => { const layers: Record<string, MeshArrays> = { lawn: quad(0, 0, 20, 40, 0.4), paving: quad(10.2, 0, 11, 40, 0.1) }; settleLayers(layers, [0, 0, 40, 40], hang); const { positions: p, indices: ix } = layers.lawn; let over = 0; for (const q of ix) if (p[q * 3] > 10.2 && p[q * 3] < 11 && p[q * 3 + 1] > 5 && p[q * 3 + 1] < 35 && p[q * 3 + 2] > 0.1) over++; return over; };
  assert.ok(at(false) > 0);
  assert.equal(at(true), 0);
});

test('settleLayers: `coarse` (phones) hides the land under a hump in its cover with far fewer pieces', () => {
  const run = (coarse?: { edgeM: number; sinkM: number }) => {
    // Paving that dips 10 cm in the middle, over flat land: a fold the land's one plane does not have.
    const dip = quad(0, 0, 20, 40, 0.2), half = quad(20, 0, 40, 40, 0.2), layers: Record<string, MeshArrays> = { land: quad(4, 4, 36, 36, 0.15), paving: { positions: [...dip.positions, ...half.positions], uvs: [...dip.uvs, ...half.uvs], indices: [...dip.indices, ...half.indices.map(q => q + dip.positions.length / 3)] } };
    const p = layers.paving.positions; for (let i = 0; i < p.length; i += 3) if (p[i] === 20) p[i + 2] = 0.1;
    settleLayers(layers, [0, 0, 40, 40], true, coarse);
    const { positions: q, indices: ix } = layers.land; let over = 0;
    for (let t = 0; t < ix.length; t += 3) { const m = [0, 1, 2].map(e => (q[ix[t] * 3 + e] + q[ix[t + 1] * 3 + e] + q[ix[t + 2] * 3 + e]) / 3); if (m[2] > 0.1 + Math.abs(m[0] - 20) * 0.005) over++; }
    return { over, faces: ix.length / 3 };
  };
  const fine = run(), coarse = run(SETTLE_TOUCH);
  assert.equal(fine.over, 0); assert.equal(coarse.over, 0);
  assert.ok(coarse.faces * 2 < fine.faces, `${coarse.faces} against ${fine.faces}`);
});

test('gradientNormals: the same normal from any triangle or cell; walls and decks keep their own', () => {
  const f = (x: number, y: number) => 0.1 * x + 0.02 * Math.sin(y), a = slopeField(f), b = slopeField(f);
  assert.deepEqual(a(12.3, 4.5), b(12.3, 4.5));
  const m = { positions: Float32Array.from([5, 5, f(5, 5), 5, 5, f(5, 5), 5, 5, 6]), normals: Float32Array.from([0, 0, 1, 1, 0, 0, 0, 0, 1]) };
  gradientNormals(m, a);
  assert.ok(Math.abs(m.normals[0] + 0.1 / Math.hypot(0.1, 1)) < 0.01);
  assert.deepEqual([...m.normals.slice(3)], [1, 0, 0, 0, 0, 1]);
});

// Pins: T1 David's a5806a8e (Lelylaan, "ground still looks really bad here"), T2 his 0949a52a ("what's with the broken ground here?").
test('levels: the reported places keep one surface per point and smooth light', { timeout: 120_000 }, async () => {
  const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, levels: true });
  await store.init();
  for (const [id, poke, facets] of [['a5806a8e', 5, 4], ['0949a52a', 5, 3]] as const) {
    const [, lng, lat] = MIX_SPOTS.find(s => s[0] === id)!, at = toLocal(lng, lat), row = empty();
    measure(buildCell(await store.cellInput(store.cellAt(at[0], at[1]), 0)), (x, y) => (Math.hypot(x - at[0], y - at[1]) <= 60 ? [row] : []));
    assert.ok(row.poke <= poke, `${id}: ${row.poke} m2 of open ground through what lies over it (was 39 and 17)`);
    assert.ok(share(row.shade, 4) <= facets, `${id}: ${share(row.shade, 4)} % of the light breaks over 4 degrees (was 13.3 and 16.8)`);
  }
});

test('groundSettle: the default is the trial on; it settles poke-through and smooths normals without ?levels=1', { timeout: 120_000 }, async () => {
  const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const [, lng, lat] = MIX_SPOTS.find(s => s[0] === '0949a52a')!, at = toLocal(lng, lat);
  const input = await store.cellInput(store.cellAt(at[0], at[1]), 0);
  const onDefault = buildCell(input);
  const on = buildCell({ ...input, trials: { groundSettle: true } }), off = buildCell({ ...input, trials: { groundSettle: false } });
  // The default is the trial on, byte for byte.
  assert.deepEqual(Object.keys(onDefault.layers), Object.keys(on.layers));
  for (const [layer, mesh] of Object.entries(onDefault.layers)) {
    const other = on.layers[layer as keyof typeof on.layers]!;
    assert.deepEqual(mesh!.positions, other.positions, `${layer} positions`);
    assert.deepEqual(mesh!.normals, other.normals, `${layer} normals`);
    assert.deepEqual(mesh!.indices, other.indices, `${layer} indices`);
  }
  const rOff = empty(), rOn = empty();
  measure(off, (x, y) => (Math.hypot(x - at[0], y - at[1]) <= 60 ? [rOff] : []));
  measure(on, (x, y) => (Math.hypot(x - at[0], y - at[1]) <= 60 ? [rOn] : []));
  assert.ok(rOn.poke < rOff.poke && rOn.poke <= 5, `0949a52a poke: ${rOff.poke} -> ${rOn.poke} m2`);
  assert.ok(share(rOn.shade, 4) < share(rOff.shade, 4) && share(rOn.shade, 4) <= 3, `0949a52a shade > 4 deg: ${share(rOff.shade, 4).toFixed(1)} -> ${share(rOn.shade, 4).toFixed(1)} %`);
});
