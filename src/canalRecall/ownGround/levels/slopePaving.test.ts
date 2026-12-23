import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { emptyMesh, vertex, type MeshArrays } from '../drape.js';
import { GroundStore, toLocal } from '../groundStore.js';
import { buildCell } from '../groundCell.js';
import { undeclaredSteps } from '../undeclaredSteps.js';
import { BANK_LAYER, faceBanks, motorEdges, paveOffBanks, type BankFacing } from './slopePaving.js';
import { slopeField } from './settle.js';

// A 40 m strip of paving over flat ground that climbs 4 m between x = 20 and x = 30.
const ground = (x: number) => 4 * Math.max(0, Math.min(1, (x - 20) / 10));
const strip = (): MeshArrays => { const m = emptyMesh(); for (let x = 0; x < 40; x += 5) for (let y = 0; y < 20; y += 5) { const q = [[x, y], [x + 5, y], [x + 5, y + 5], [x, y + 5]].map(p => vertex(m, p[0], p[1], ground(p[0]))); m.indices.push(q[0], q[1], q[2], q[0], q[2], q[3]); } return m; };
const area = (m?: MeshArrays) => { let a = 0; if (m) for (let t = 0; t < m.indices.length; t += 3) { const [i, j, k] = [m.indices[t] * 3, m.indices[t + 1] * 3, m.indices[t + 2] * 3], p = m.positions; a += ((p[j] - p[i]) * (p[k + 1] - p[i + 1]) - (p[j + 1] - p[i + 1]) * (p[k] - p[i])) / 2; } return a; };

test('paveOffBanks: the paving on the bank goes to the grass, on its own planes, with no hole', () => {
  const layers: Record<string, MeshArrays> = { paving: strip() };
  paveOffBanks(layers, slopeField(ground), []);
  assert.ok(Math.abs(area(layers.paving) + area(layers[BANK_LAYER]) - 800) < 1e-3);
  assert.ok(area(layers[BANK_LAYER]) > 160 && area(layers[BANK_LAYER]) < 280, `${area(layers[BANK_LAYER])} m2`);
  const p = layers[BANK_LAYER].positions;
  for (let i = 0; i < p.length; i += 3) assert.ok(p[i] > 17 && p[i] < 33 && Math.abs(p[i + 2] - ground(p[i])) < 0.5);
});

test('paveOffBanks: a way climbing the slope keeps its ramp; a way along the contour does not; a road on a deck stays', () => {
  const kept = (ways: [number, number][][], lift = 0) => { const m = strip(); if (lift) m.positions = m.positions.map((v, i) => (i % 3 === 2 ? v + lift : v)); const layers: Record<string, MeshArrays> = { paving: m }; paveOffBanks(layers, slopeField(ground), ways); return area(layers[BANK_LAYER]); };
  const all = kept([]);
  assert.ok(kept([[[0, 10], [40, 10]]]) < all * 0.75, 'the ramp along the slope');
  assert.ok(Math.abs(kept([[[25, 0], [25, 20]]]) - all) < 1e-6, 'a way along the contour');
  assert.equal(kept([], 6), 0);
});

// Pins: class j examples (undeclared steps, 2026-12-18): paving up an embankment at the A10 south and in Noord.
test('levels: no paving up the bank at the two class j examples', { timeout: 180_000 }, async () => {
  const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, levels: true });
  await store.init();
  for (const [lat, lng] of [[52.33844, 4.88986], [52.41691, 4.86706]]) {
    const at = toLocal(lng, lat), input = await store.cellInput(store.cellAt(at[0], at[1]), 0);
    const j = (settle: boolean) => { let m2 = 0; undeclaredSteps({ cell: buildCell(settle ? input : { ...input, settle: undefined }), onItem: i => { if (i.cls === 'j-cut-fill-slope' && Math.hypot(i.x - at[0], i.y - at[1]) <= 60) m2 += i.riserM2; } }); return m2; };
    const before = j(false), after = j(true);
    console.log(`${lat},${lng}: class j ${before.toFixed(0)} -> ${after.toFixed(0)} m2 within 60 m`);
    assert.ok(before > 50 && after <= before * 0.25, `${lat},${lng}: ${before} -> ${after}`);
  }
});

test('faceBanks: a marked bank takes its photo material on its own planes; a pale one and the cycle path beside it stay', () => {
  const box: [number, number, number, number] = [20, 0, 30, 20], bank = (tone?: string): BankFacing[] => [{ rings: [[[20, 0], [30, 0], [30, 20], [20, 20], [20, 0]]], box, ...(tone ? { tone } : {}) }];
  for (const [tone, to] of [['stone', 'brick'], ['green', BANK_LAYER], [undefined, 'brick']] as const) {
    const layers: Record<string, MeshArrays> = { paving: strip(), cycle: strip() };
    assert.ok(Math.abs(faceBanks(layers, bank(tone)) - 200) < 1e-3);
    assert.ok(Math.abs(area(layers[to]) - 200) < 1e-3 && Math.abs(area(layers.paving) - 600) < 1e-3 && Math.abs(area(layers.cycle) - 800) < 1e-3);
  }
  const pale: Record<string, MeshArrays> = { paving: strip() };
  assert.equal(faceBanks(pale, bank('pale')), 0);
  assert.ok(Math.abs(area(pale.paving) - 800) < 1e-3);
});

test('faceBanks: a planted verge takes the bare land along its line with it, not the footpath beside it', () => {
  const quad = (x: number, w: number) => [x, 0, 0, x + w, 0, 0, x + w, 4, 0, x, 4, 0], mesh = (...q: number[][]): MeshArrays => ({ positions: q.flat(), uvs: new Array(q.length * 8).fill(0), indices: q.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map(v => v + i * 4)) });
  const layers: Record<string, MeshArrays> = { paving: mesh(quad(0, 4), quad(4, 1)), land: mesh(quad(-1, 1), quad(-9, 2)) }, ring: [number, number][] = [[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]];
  assert.ok(Math.abs(faceBanks(layers, [{ rings: [ring], box: [-2.5, -2.5, 6.5, 6.5], tone: 'bush', pad: 2.5 }]) - 20) < 1e-6);
  assert.equal(layers.paving.indices.length, 6);
  assert.equal(layers.land.indices.length, 6);
  assert.equal(layers.shrub.indices.length, 12);
});

test('motorEdges: paving beside a motorway is asphalt, a street near it keeps its pavement, on a deck the motorway alone counts', () => {
  const flat = () => 0, lift = (m: MeshArrays, z: number): MeshArrays => ({ ...m, positions: m.positions.map((v, i) => (i % 3 === 2 ? z : v)) });
  const motor = { tags: { highway: 'motorway', lanes: '2' }, points: [[0, -5], [40, -5]] as [number, number][] }, street = { tags: { highway: 'residential' }, points: [[0, -5], [0, 25]] as [number, number][] };
  const run = (m: MeshArrays, ways: (typeof motor | typeof street)[], edge = () => true) => { const layers: Record<string, MeshArrays> = { paving: m }; motorEdges(layers, flat, ways, edge); return area(layers.asphalt); };
  const all = run(lift(strip(), 0), [motor]);
  assert.ok(all > 100 && all < 600, `${all} m2`);
  assert.ok(run(lift(strip(), 0), [motor, street]) < all);
  assert.equal(run(lift(strip(), 5), [motor, street]), all);
  assert.equal(run(lift(strip(), 0), [street]), 0);
  assert.equal(run(lift(strip(), 0), [motor], () => false), 0, 'a footway beside it');
});
