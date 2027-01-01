import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toLocal } from '../terraces/extract.js';
import { readFileSync, readdirSync } from 'node:fs';
import { agreed, CELL_M, isLeaf, PER, plantsOf, ROWS } from './frontMask.js';
import { decodeLeaves, encodeFronts, leafTone, grounded, tuftsOf, type LeafTile } from './leaves.js';
import { underEave } from './lowEaves.js';
import { TUFTS, TUFT_R, tuftModel } from './tuft.js';

const N = 200;
const patch = (from: number, to: number, z0: number, z1: number) => { const m = new Uint8Array(N * ROWS); for (let h = z0; h < z1; h++) for (let i = from; i < to; i++) m[h * N + i] = 1; return m; };
test('a leaf is green, brick, sky and grey stone are not', () => {
  assert.ok(isLeaf(80, 110, 50)); assert.ok(isLeaf(40, 55, 30));
  for (const [r, g, b] of [[150, 90, 70], [120, 150, 190], [120, 122, 118], [200, 205, 196]]) assert.ok(!isLeaf(r, g, b));
});
test('two photos agree on a plant on the wall, not on a tree before it', () => {
  const wall = patch(40, 80, 0, 40), seen = agreed(wall, patch(42, 82, 0, 40), N), plants = plantsOf(seen, N);
  assert.equal(plants.length, 1); assert.ok(Math.abs(plants[0].width - 2) <= CELL_M); assert.equal(plants[0].foot, 0);
  assert.equal(plantsOf(agreed(wall, patch(100, 140, 0, 40), N), N).length, 0);
});
test('a plant is filled with tufts, each at its own place after a trip through the file', () => {
  const cells = Array.from({ length: 12 }, (_, u) => Array.from({ length: 6 }, (_, z) => ({ u: 100 + u, z, tone: 1 }))).flat(), tufts = tuftsOf(cells);
  assert.equal(tufts.length, 18); assert.ok(tufts.some(t => t.out === 3) && tufts.some(t => t.out === 1));
  const a = [1234, 777] as const, b = [1234 + 60, 777 + 80] as const, tiles = encodeFronts([{ a, b, tufts }]), items = [...tiles].flatMap(([k, t]) => decodeLeaves(k, t));
  assert.equal(items.length, 18);
  for (const t of tufts) {
    const best = Math.min(...items.map(i => { const [x, y] = toLocal(i.lng, i.lat), u = (x - a[0]) * 0.6 + (y - a[1]) * 0.8, off = (x - a[0]) * 0.8 - (y - a[1]) * 0.6; assert.ok(off > 0.1 && off < 0.6, `on the street side, ${off}`); return Math.hypot(u - t.u, i.z - t.z); }));
    assert.ok(best < 0.2, `${best}`); // off the photo's grid by up to 0.09 m each way
  }
});
test('a climber lies flat on the wall', () => { const tall = tuftsOf(Array.from({ length: 16 }, (_, z) => [0, 1, 2, 3].map(u => ({ u, z, tone: 0 }))).flat()); assert.ok(tall.every(t => t.out === 0)); });
test('hue tells the green', () => { assert.equal(leafTone(110, 112, 60), 2); assert.equal(leafTone(70, 90, 50), 1); assert.equal(leafTone(50, 66, 54), 0); });
test('a tuft is off the wall, half a metre, and light from afar', () => {
  for (const id of TUFTS) { const m = tuftModel(id), lo = tuftModel(id, true); assert.ok(m.triangles < 140 && lo.triangles <= 40, `${m.triangles} ${lo.triangles}`); for (let i = 0; i < m.positions.length; i += 3) { assert.ok(m.positions[i + 1] > -0.12); assert.ok(Math.hypot(m.positions[i], m.positions[i + 2]) < TUFT_R * 1.7); } }
});
test('a cell is a whole number of steps', () => assert.equal(ROWS % PER, 0));
test('a shrub read from its middle up reaches the ground, not in front of a door; a climber stays high and a scrap goes', () => {
  const block = (u0: number, u1: number, z0: number, z1: number) => Array.from({ length: (u1 - u0) * (z1 - z0) }, (_, i) => ({ u: u0 + i % (u1 - u0), z: z0 + Math.floor(i / (u1 - u0)) }));
  const has = (l: readonly { u: number; z: number }[], u: number, z: number) => l.filter(c => c.u === u && c.z === z).length;
  const shrub = grounded(block(0, 4, 3, 6), u => u === 3); assert.deepEqual([0, 1, 2, 3].map(u => has(shrub, u, 0)), [1, 1, 1, 0]); assert.equal(shrub.length, 12 + 9);
  assert.equal(grounded(block(0, 4, 9, 13)).length, 16); assert.equal(grounded(block(0, 2, 9, 11)).length, 0);
});
test('no leaf hangs above a low eave', () => {
  const dir = 'public/data/extracts/amsterdam/front-leaves-v1', [x, y] = toLocal(4.947620, 52.389780);
  assert.ok(underEave(x, y, 1)); assert.ok(!underEave(x, y, 4));
  for (const f of readdirSync(dir).filter(n => n.startsWith('pack'))) for (const [k, t] of Object.entries((JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as { tiles: Record<string, LeafTile> }).tiles)) for (const l of decodeLeaves(k, t)) { const [lx, ly] = toLocal(l.lng, l.lat); assert.ok(underEave(lx, ly, l.z), `${f} ${k} ${l.lng},${l.lat} ${l.z}`); }
});
