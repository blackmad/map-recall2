// The baked coarse tier (lane R4-A, #243): the flag, the plan (nearest first, budget, hysteresis), the per-building
// ranges from SHEL bids, the ground lift, and the layer's coverage, install, failure fallback and dissolve.
// Run: node --import tsx --test src/canalRecall/engine/bakedCoarse.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { BAKED_FADE_MS, BAKED_RELEASE_M, BakedCoarse, bakedBytesEnabled, bakedReleaseM, releasedCells, bakedCellOrigin, bakedCoarseBudget, bakedCoarseEnabled, cellDistanceM, liftRanges, planBakedCells, rangeMap, type BakedCellData, type BakedCoarseHost, type BakedEntry } from './bakedCoarse.js';
import { bakedCellArrays } from '../world/bakedCellArrays.js';
import { NO_BID, shellOrigin, type ShellMesh } from '../world/shellMesh.js';
import { cellBounds } from '../world/cellGrid.js';
import { placeShell, type ShellCellData } from '../world/worldCells.js';
import { boundingSphereOf } from '../geometryBounds.js';

const centre = (() => { const [w, s, e, n] = cellBounds(0, 0); return [(w + e) / 2, (s + n) / 2] as const; })();
const grid: string[] = [];
for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) grid.push(`${i}_${j}`);
const avail = (keys: string[]) => new Map(keys.map(k => [k, 1000]));

/** A fixed clock: the dissolve start and every frame read it, so a slow machine cannot move a mid-fade reading (lane Q1). */
const NOW = 5_000_000;

test('flag: on by default on desktop, off on touch; ?bakedCoarse=0 / the global off, =1 forces it on touch too', () => {
  assert.equal(bakedCoarseEnabled(false, '', {}), true, 'desktop default on (the 2026-11-07 Da Costakade gap was a held-sync spec artefact)');
  assert.equal(bakedCoarseEnabled(true, '', {}), false);
  assert.equal(bakedCoarseEnabled(false, '?bakedCoarse=0', {}), false);
  assert.equal(bakedCoarseEnabled(true, '?bakedCoarse=off', {}), false);
  assert.equal(bakedCoarseEnabled(false, '', { __canalRecallBakedCoarse: false }), false);
  assert.equal(bakedCoarseEnabled(true, '?bakedCoarse=desktop', {}), false);
  assert.equal(bakedCoarseEnabled(false, '?bakedCoarse=desktop', {}), true);
  assert.equal(bakedCoarseEnabled(true, '?bakedCoarse=1', {}), true);
  assert.ok(bakedCoarseBudget(true).triangles < bakedCoarseBudget(false).triangles);
  assert.deepEqual(bakedCellOrigin('3_-2'), shellOrigin(3, -2));
});

test('planBakedCells: wanted cells with a shell, nearest first, capped by cells and triangles; residents kept within radius + keep', () => {
  const wanted = ['0_0', '1_0', '0_1', '-1_-1', '3_3', '9_9'];
  const p = planBakedCells(centre[0], centre[1], wanted, avail(grid), { cells: 99, triangles: 1e9 }, () => 1);
  assert.equal(p.want[0], '0_0');
  assert.ok(!p.want.includes('9_9'), 'no shell, not planned');
  assert.equal(p.want.length, 5);
  for (let k = 1; k < p.want.length; k++) assert.ok(cellDistanceM(p.want[k - 1], centre[0], centre[1]) <= cellDistanceM(p.want[k], centre[0], centre[1]));
  assert.equal(planBakedCells(centre[0], centre[1], wanted, avail(grid), { cells: 2, triangles: 1e9 }, () => 1).want.length, 2);
  assert.equal(planBakedCells(centre[0], centre[1], wanted, avail(grid), { cells: 99, triangles: 10 }, () => 4).want.length, 2);
  // The nearest cell is never starved by a budget smaller than it.
  assert.deepEqual(planBakedCells(centre[0], centre[1], wanted, avail(grid), { cells: 99, triangles: 1 }, () => 4).want, ['0_0']);
  // Hysteresis: a resident the plan dropped stays while within the wanted radius + keep; a far one goes.
  const h = planBakedCells(centre[0], centre[1], ['0_0', '1_0'], avail(grid), { cells: 99, triangles: 1e9 }, () => 1, ['2_0', '4_4'], 1200);
  assert.deepEqual(h.want, ['0_0', '1_0']);
  assert.ok(h.keep.has('2_0') && !h.keep.has('4_4'));
  // ...but only up to a tenth over the cell budget (4 wanted -> ceil(4.4) = 5 kept), nearest residents first.
  const c = planBakedCells(centre[0], centre[1], ['0_0', '1_0', '0_1', '1_1'], avail(grid), { cells: 4, triangles: 1e9 }, () => 1, ['2_0', '2_1', '0_2'], 5000);
  assert.equal(c.keep.size, 5);
  // Nothing wanted keeps nothing.
  assert.equal(planBakedCells(centre[0], centre[1], [], avail(grid), { cells: 9, triangles: 9 }, () => 1, ['0_0']).keep.size, 0);
});

const shel = (): ShellMesh => {
  // Three buildings interleaved in first-use order (bids 2, 0, 2, NO_BID), one triangle each plus a shared one.
  const bids = Uint16Array.from([2, 2, 0, 0, 0, 2, NO_BID, NO_BID, NO_BID]);
  const n = bids.length;
  return {
    positions: Float32Array.from({ length: n * 3 }, (_, k) => k), uvs: Float32Array.from({ length: n * 2 }, (_, k) => k / 2),
    layers: Uint8Array.from({ length: n }, (_, k) => k), tints: Uint8Array.from({ length: n * 4 }, (_, k) => k), accents: Uint8Array.from({ length: n * 4 }, (_, k) => 255 - k),
    bids, indices: Uint32Array.from([0, 1, 2, 2, 3, 4, 1, 5, 0, 6, 7, 8]),
  };
};

test('bakedCellArrays: every building one contiguous range in first-use order, named by id, attributes moved with their vertex', () => {
  const m = shel(), out = bakedCellArrays(m, ['a', 'b', 'c']);
  assert.deepEqual(out.ranges, [{ id: 'c', start: 0, count: 3 }, { id: 'a', start: 3, count: 3 }, { id: '', start: 6, count: 3 }]);
  assert.equal(out.triangles, 4);
  assert.ok(out.indices instanceof Uint16Array);
  // Each output triangle is the input triangle with its vertices moved: compare the positions it points at.
  for (let t = 0; t < m.indices.length; t++) {
    const a: number = m.indices[t], b: number = out.indices[t];
    assert.deepEqual([...out.positions.subarray(b * 3, b * 3 + 3)], [...m.positions.subarray(a * 3, a * 3 + 3)]);
    assert.deepEqual([...out.uvs.subarray(b * 2, b * 2 + 2)], [...m.uvs.subarray(a * 2, a * 2 + 2)]);
    assert.equal(out.layers[b], m.layers[a]);
    assert.deepEqual([...out.tints.subarray(b * 4, b * 4 + 4)], [...m.tints.subarray(a * 4, a * 4 + 4)]);
    assert.deepEqual([...out.accents.subarray(b * 4, b * 4 + 4)], [...m.accents.subarray(a * 4, a * 4 + 4)]);
  }
  for (const r of out.ranges) for (let v = r.start; v < r.start + r.count; v++) assert.equal(m.bids[[...m.bids.keys()].find(k => out.positions[v * 3] === m.positions[k * 3])!], r.id === 'c' ? 2 : r.id === 'a' ? 0 : NO_BID);
  // The facade layer's view: '' (allotment gardens) is never named.
  assert.deepEqual([...rangeMap(out.ranges).keys()], ['c', 'a']);
  assert.equal(out.positionUnit, 1);
  // Quantised (the worker's form): the same vertices as Int16 SHEL grid steps of 0.1 m, the mesh scaled by the unit.
  const q = bakedCellArrays(m, ['a', 'b', 'c'], true);
  assert.ok(q.positions instanceof Int16Array);
  assert.equal(q.positionUnit, 0.1);
  for (let k = 0; k < q.positions.length; k++) assert.ok(Math.abs(q.positions[k] * 0.1 - out.positions[k]) < 0.05 + 1e-6);
  // A coordinate off the Int16 grid keeps Float32.
  const wide = shel(); wide.positions[0] = 5000;
  assert.equal(bakedCellArrays(wide, ['a', 'b', 'c'], true).positionUnit, 1);
  // Thin pairs (SHEL level 2) move with their vertex; a mesh without them gives none.
  assert.equal(out.thin, undefined);
  const withThin = { ...m, thin: Uint8Array.from({ length: m.layers.length * 2 }, (_, k) => k) }, t = bakedCellArrays(withThin, ['a', 'b', 'c']);
  for (let k = 0; k < m.indices.length; k++) { const a: number = m.indices[k], b: number = t.indices[k]; assert.deepEqual([...t.thin!.subarray(b * 2, b * 2 + 2)], [a * 2, a * 2 + 1]); }
});

test('liftRanges: known bases move their range by the change, unknown ones wait, null stands on 0, the deadline stops a pass', () => {
  const positions = new Float32Array(4 * 3).fill(1);
  const ranges = new Map([['a', { start: 0, count: 2 }], ['b', { start: 2, count: 2 }]]);
  const applied = new Map<string, number>(), pending = ['a', 'b', 'c'];
  const base: Record<string, number | null | undefined> = { a: 2, b: undefined, c: null };
  const r = liftRanges(positions, ranges, pending, applied, id => base[id]);
  assert.equal(r.lifted, 1);
  assert.deepEqual(pending, ['b']);
  assert.deepEqual([positions[2], positions[5], positions[8]], [3, 3, 1]);
  base.a = 1.5; base.b = -0.5;
  const again = ['a', 'b'];
  liftRanges(positions, ranges, again, applied, id => base[id]);
  assert.deepEqual([positions[2], positions[8]], [2.5, 0.5]);
  assert.equal(again.length, 0);
  // On the Int16 grid (unit 0.1 m) a lift moves whole grid steps from base to base, never drifting.
  const grid = new Int16Array(2 * 3), gridApplied = new Map<string, number>();
  const gridRanges = new Map([['a', { start: 0, count: 2 }]]);
  liftRanges(grid, gridRanges, ['a'], gridApplied, () => 1.26, Infinity, undefined, 0.1);
  assert.deepEqual([grid[2], grid[5]], [13, 13]);
  liftRanges(grid, gridRanges, ['a'], gridApplied, () => 1.34, Infinity, undefined, 0.1);
  assert.deepEqual([grid[2], grid[5]], [13, 13]);
  liftRanges(grid, gridRanges, ['a'], gridApplied, () => -0.2, Infinity, undefined, 0.1);
  assert.deepEqual([grid[2], grid[5]], [-2, -2]);
  // A deadline already past stops after the first 31 (checked every 32 buildings).
  const many = Array.from({ length: 100 }, (_, k) => `x${k}`);
  liftRanges(new Float32Array(3), new Map(), many, new Map(), () => 0, 0, () => 1);
  assert.equal(many.length, 69);
});

// A minimal three stand-in for install / hidden / drop.
class Attr { needsUpdate = false; uploaded: any = null; constructor(public array: any, public itemSize: number) {} onUpload(f: any) { this.uploaded = f; } }
class Geometry { attrs = new Map<string, Attr>(); index: Attr | null = null; disposed = false; boundingSphere = { radius: 1 }; setAttribute(n: string, a: Attr) { this.attrs.set(n, a); } getAttribute(n: string) { return this.attrs.get(n)!; } setIndex(a: Attr) { this.index = a; } computeBoundingSphere() {} dispose() { this.disposed = true; } }
class Mesh { name = ''; visible = true; parent: any = null; castShadow = true; frustumCulled = false; userData: any = {}; position = { x: 0, y: 0, z: 0, set(x: number, y: number, z: number) { this.x = x; this.y = y; this.z = z; } }; constructor(public geometry: Geometry, public material: any) {} }
const THREE = { BufferGeometry: Geometry, BufferAttribute: Attr, Mesh };
const settle = () => new Promise(r => setTimeout(r, 0));

function harness(cellsWithShell: string[]) {
  const added: Mesh[] = [], attached = new Map<string, BakedEntry>();
  const scene = { add(m: Mesh) { added.push(m); m.parent = scene; }, remove(m: Mesh) { added.splice(added.indexOf(m), 1); m.parent = null; } };
  const material = { uniforms: { cityFade: { value: 1 } } };
  const clones: any[] = [];
  const data = (key: string): BakedCellData => ({ key, ...bakedCellArrays(shel(), ['a', 'b', 'c']), gzBytes: 100 });
  const fetched: string[] = [];
  let regroups = 0;
  const bases: Record<string, number | null | undefined> = { a: 2, b: null, c: undefined };
  const host: BakedCoarseHost = {
    THREE, scene: () => scene, material: () => material,
    fadeMaterial: v => { const c = { uniforms: { cityFade: { value: v } }, disposed: false, dispose() { this.disposed = true; } }; clones.push(c); return c; },
    attach: e => { attached.set(e.key, e); e.mesh.geometry.getAttribute('hidden').array.fill(1, 0, 3); },
    detach: e => { attached.delete(e.key); },
    fetchShell: async key => { fetched.push(key); return data(key); },
    available: () => avail(cellsWithShell),
    coverageChanged: () => { regroups++; },
    groundBase: id => bases[id],
    repaint: () => {},
  };
  return { host, added, attached, fetched, clones, material, bases, regroups: () => regroups };
}

test('BakedCoarse: covers the planned cells at once, installs one mesh per cell at its origin, attaches it, dissolves in, then counts as drawn', async () => {
  const h = harness(['0_0', '1_0', '5_5']);
  const baked = new BakedCoarse(h.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 } });
  baked.update(centre[0], centre[1], false);
  baked.plan(new Set(['0_0', '1_0', '2_0']));
  assert.ok(baked.covers('0_0') && baked.covers('1_0'), 'covered while in flight');
  assert.ok(!baked.covers('2_0'), 'no shell: the runtime coarse chunk builds it');
  assert.equal(h.regroups(), 0, 'a plan call from the grouping does not ask for a regroup');
  await settle(); await settle();
  assert.deepEqual(h.fetched.sort(), ['0_0', '1_0']);
  assert.equal(h.added.length, 2);
  const m = h.added.find(x => x.name === 'baked-coarse/0_0')!;
  assert.deepEqual([m.position.x, m.position.y], bakedCellOrigin('0_0'));
  assert.equal(m.userData.coarse, true);
  assert.equal(m.castShadow, false);
  assert.ok(!m.geometry.attrs.has('swapSlot'), 'made at the first swap that touches the cell');
  assert.deepEqual([...m.geometry.getAttribute('hidden').array.subarray(0, 4)], [1, 1, 1, 0], 'the host filled the per-building state');
  assert.ok(h.attached.has('0_0'));
  assert.equal(baked.drawn('0_0'), false, 'dissolving');
  baked.frame(NOW + BAKED_FADE_MS / 2);
  assert.ok(h.clones[0].uniforms.cityFade.value > 0.3 && h.clones[0].uniforms.cityFade.value < 0.7);
  baked.frame(NOW + BAKED_FADE_MS + 10);
  assert.equal(baked.drawn('0_0'), true);
  assert.equal(m.material, h.material);
  assert.ok(h.clones[0].disposed);
  // From the air: the subject's own cell keeps its positions and lifts (the detail tier swaps in there, the shell must
  // stand where the detail does); a cell 500 m off released its positions after upload and lifts nothing.
  const far = h.added.find(x => x.name === 'baked-coarse/1_0')!;
  assert.ok(far.geometry.getAttribute('position').uploaded);
  assert.equal(m.geometry.getAttribute('position').uploaded, null);
  assert.equal(baked.refreshBases(4), 1, "'a' stands on its base in the subject's cell");
  assert.equal(baked.stats().cells, 2);
  // Moving far away (over the 200 m step) re-plans: nothing wanted near there any more is kept, the coverage changes.
  const before = h.regroups();
  baked.plan(new Set(['5_5']));
  assert.ok(!baked.covers('0_0') || baked.covers('5_5'));
  baked.update(centre[0] + 0.07, centre[1] + 0.045, false);
  assert.ok(h.regroups() >= before);
  baked.setEnabled(false);
  assert.equal(h.added.length, 0);
  assert.equal(baked.covers('5_5'), false);
  assert.equal(h.attached.size, 0);
});

test('compact layout (lane R4-I #253): accents RGB, everything else byte-identical; ?bakedBytes=0 restores R4-A, the install reads the item size', async () => {
  assert.equal(bakedBytesEnabled('', {}), true);
  assert.equal(bakedBytesEnabled('?bakedBytes=0', {}), false);
  assert.equal(bakedBytesEnabled('', { __canalRecallBakedBytes: false }), false);
  const m = shel(), full = bakedCellArrays(m, ['a', 'b', 'c'], true), c = bakedCellArrays(m, ['a', 'b', 'c'], true, true);
  assert.equal(full.accentSize, 4); assert.equal(c.accentSize, 3);
  assert.equal(c.accents.length, full.accents.length / 4 * 3);
  for (let v = 0; v < full.layers.length; v++) assert.deepEqual([...c.accents.subarray(v * 3, v * 3 + 3)], [...full.accents.subarray(v * 4, v * 4 + 3)]);
  for (const k of ['positions', 'uvs', 'layers', 'tints', 'indices'] as const) assert.deepEqual([...c[k]], [...full[k]], k);
  assert.deepEqual(c.ranges, full.ranges);
  // Install: the compact host asks for compact cells, and the accent attribute's item size follows the arrays.
  for (const compact of [false, true]) {
    const h = harness(['0_0']), asked: (boolean | undefined)[] = [];
    const fetch = h.host.fetchShell;
    h.host.fetchShell = (key, signal, exact, comp) => { asked.push(comp); return fetch(key, signal, exact, comp).then(d => ({ ...d, ...bakedCellArrays(shel(), ['a', 'b', 'c'], false, !!comp) })); };
    const baked = new BakedCoarse(h.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 }, compact });
    baked.update(centre[0] + 0.05, centre[1] + 0.05, false);
    baked.plan(new Set(['0_0']));
    await settle(); await settle();
    assert.deepEqual(asked, [compact]);
    const mesh = h.added[0];
    assert.equal(mesh.geometry.getAttribute('accent').itemSize, compact ? 3 : 4);
    assert.equal(baked.residentDetail()[0].accent, mesh.geometry.getAttribute('accent').array.length);
  }
});

test('release from the air (lane R4-I #253): the flag, the pure rule with hysteresis, and the tier dropping and refetching a cell', async () => {
  assert.equal(bakedReleaseM('', {}), null, 'off by default');
  assert.equal(bakedReleaseM('?bakedRelease=1', {}), BAKED_RELEASE_M);
  assert.equal(bakedReleaseM('?bakedRelease=2500', {}), 2500);
  assert.equal(bakedReleaseM('?bakedRelease=0', {}), null);
  assert.equal(bakedReleaseM('?bakedRelease=12', {}), null, 'nonsense distances keep the default');
  const eye: [number, number] = [centre[0], centre[1]], d = (k: string) => cellDistanceM(k, eye[0], eye[1]);
  const keys = grid.filter(k => d(k) < 4500);
  const yes = () => true;
  const r = releasedCells(keys, eye, true, 2000, new Set(), yes);
  for (const k of keys) assert.equal(r.has(k), d(k) >= 2000, k);
  assert.equal(releasedCells(keys, eye, false, 2000, new Set(), yes).size, 0, 'street level releases nothing');
  assert.equal(releasedCells(keys, eye, true, null, new Set(), yes).size, 0, 'off');
  assert.equal(releasedCells(keys, eye, true, 2000, new Set(), () => false).size, 0, 'nothing without the far prisms');
  // Hysteresis: a released cell between release - back and release stays released; a fresh one there does not.
  const between = keys.find(k => d(k) >= 1500 && d(k) < 2000)!;
  assert.ok(between);
  assert.ok(releasedCells(keys, eye, true, 2000, new Set([between]), yes).has(between));
  assert.ok(!releasedCells(keys, eye, true, 2000, new Set(), yes).has(between));
  // The street release (600 m) leaves room to come back too: a square released from afar draws again once the eye is near it, or in it.
  const inIt = releasedCells(keys, eye, true, 600, new Set(keys), yes);
  for (const k of keys) assert.equal(inIt.has(k), d(k) >= 450, `street release, ${k}`);
  // The tier: a cell released drops its mesh but stays covered (no runtime coarse), its fetch is not repeated; coming
  // back nearer fetches and installs it again.
  const h = harness(['0_0', '3_0']);
  let farReady = true;
  h.host.farReady = () => farReady;
  const baked = new BakedCoarse(h.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 }, releaseM: 1800 });
  baked.update(centre[0], centre[1], false);
  baked.plan(new Set(['0_0', '3_0']));
  await settle(); await settle();
  assert.equal(h.added.length, 2);
  baked.setEye(centre[0], centre[1]);
  assert.ok(cellDistanceM('3_0', centre[0], centre[1]) >= 1800);
  assert.deepEqual(h.added.map(m => m.name), ['baked-coarse/0_0']);
  assert.ok(baked.covers('3_0') && !baked.drawn('3_0'), 'covered, not drawn: the far tier shows it');
  assert.equal(baked.stats().released, 1);
  baked.setEye(centre[0], centre[1]);
  assert.equal(h.fetched.filter(k => k === '3_0').length, 1, 'not fetched again while released');
  baked.setEye(centre[0] + 0.03, centre[1]);
  await settle(); await settle();
  assert.equal(h.fetched.filter(k => k === '3_0').length, 2, 'back within range: fetched again');
  assert.equal(h.added.length, 2, JSON.stringify({ f: h.fetched, s: baked.stats() }));
  // Street level never releases.
  baked.update(centre[0], centre[1], true); baked.setEye(centre[0], centre[1]);
  assert.equal(baked.stats().released, 0);
  farReady = false;
});

test('BakedCoarse: a failed fetch uncovers its cell and asks for a regroup (runtime coarse fallback); an abort is retried', async () => {
  const h = harness(['0_0', '1_0']);
  let calls = 0;
  h.host.fetchShell = async key => { calls++; if (key === '1_0') throw new Error('404'); throw new DOMException('gone', 'AbortError'); };
  const baked = new BakedCoarse(h.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 } });
  const warn = console.warn; console.warn = () => {};
  baked.plan(new Set(['0_0', '1_0']));
  await settle(); await settle();
  console.warn = warn;
  assert.equal(baked.covers('1_0'), false);
  assert.equal(baked.covers('0_0'), true, 'an abort keeps the cell covered and is asked again');
  assert.equal(h.regroups(), 1);
  assert.equal(baked.stats().failed, 1);
  assert.ok(calls >= 2);
});

test('BakedCoarse: a cell left behind before its ground came is fetched and lifted again on the way back', async () => {
  const h = harness(['0_0', '9_0']);
  const baked = new BakedCoarse(h.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 } });
  delete h.bases.a; // no ground under it yet
  baked.update(centre[0], centre[1], true);
  baked.plan(new Set(['0_0', '9_0']));
  await settle(); await settle();
  baked.refreshBases(4);
  baked.update(centre[0] + 0.06, centre[1], true); // ~4 km east: the cell lets its positions go
  baked.refreshBases(4);
  await settle(); await settle();
  const before = h.fetched.filter(k => k === '0_0').length;
  h.bases.a = -5;
  baked.update(centre[0], centre[1], true);
  await settle(); await settle();
  assert.equal(h.fetched.filter(k => k === '0_0').length, before + 1, 'fetched again, once');
  assert.ok(baked.refreshBases(4) >= 1);
  const m = h.added.filter(x => x.name === 'baked-coarse/0_0').at(-1)!;
  const plain = bakedCellArrays(shel(), ['a', 'b', 'c'], false).positions;
  assert.equal(m.geometry.getAttribute('position').array[3 * 3 + 2], plain[3 * 3 + 2] - 5, "'a' stands on its ground, not at z 0");
});

test('BakedCoarse: a building whose ground has not loaded stands with its neighbours, then on its own ground (Bloemendalergouw)', async () => {
  const h = harness(['0_0']);
  const baked = new BakedCoarse(h.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 } });
  delete h.bases.c; h.bases.a = -2.5; h.bases.b = -2.5;
  baked.update(centre[0], centre[1], true);
  baked.plan(new Set(['0_0']));
  await settle(); await settle();
  const z = h.added[0].geometry.getAttribute('position').array, range = bakedCellArrays(shel(), ['a', 'b', 'c'], false).ranges.find(r => r.id === 'c')!, c = range.start * 3 + 2, z0 = z[c];
  baked.refreshBases(4);
  assert.ok(Math.abs(z[c] - (z0 - 2.5)) < 1e-6, `'c' stands at its neighbours' -2.5 m, not at 0 (${z[c] - z0})`);
  assert.equal(baked.stats().liftPending, 1, 'and still waits for its own ground');
  h.bases.c = -3;
  baked.refreshShellBases({ ms: 4, restart: true });
  assert.ok(Math.abs(z[c] - (z0 - 3)) < 1e-6, 'its own ground came');
});

test('BakedCoarse: at street level a near cell keeps its positions and lifts buildings onto their base in slices', async () => {
  const h = harness(['0_0']);
  const baked = new BakedCoarse(h.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 } });
  baked.update(centre[0], centre[1], true);
  baked.plan(new Set(['0_0']));
  await settle(); await settle();
  const m = h.added[0], pos = m.geometry.getAttribute('position');
  assert.equal(pos.uploaded, null, 'kept on the CPU to be lifted');
  const z0 = pos.array[3 * 3 + 2];
  assert.ok(baked.refreshBases(4) >= 1);
  assert.equal(pos.array[3 * 3 + 2], z0 + 2, "building 'a' (vertices 3..5) stood on its 2 m base");
  assert.equal(pos.needsUpdate, true);
  assert.equal(baked.stats().liftPending, 1, "'c' waits for its relief");
  // A new ground revision (the facade re-base's budget interface): every building is queued again and moved by the change.
  h.bases.a = 3;
  const budget: { ms: number; restart: boolean; done?: boolean } = { ms: 4, restart: true };
  baked.refreshShellBases(budget);
  assert.equal(pos.array[3 * 3 + 2], z0 + 3, "'a' follows its new 3 m base");
  assert.equal(budget.done, false, "'c' still waits");  // Within the lift radius the cell was fetched exact (the SHEL's own unit, Float32), not on the decimetre grid.
  const asked: [string, boolean | undefined][] = [];
  const h2 = harness(['0_0', '5_5']);
  const fetch = h2.host.fetchShell;
  h2.host.fetchShell = (key, signal, exact) => { asked.push([key, exact]); return fetch(key, signal, exact); };
  const b2 = new BakedCoarse(h2.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 } });
  b2.update(centre[0], centre[1], true);
  b2.plan(new Set(['0_0', '5_5']));
  await settle(); await settle();
  assert.deepEqual(asked.sort(), [['0_0', true], ['5_5', false]]);  // Asked before the rider was known (on the decimetre grid), installed within the radius: drawn widened to Float32
  // at once, and fetched again exact.
  const asked3: [string, boolean | undefined][] = [];
  const h3 = harness(['0_0']);
  h3.host.fetchShell = async (key, _signal, exact) => { asked3.push([key, exact]); return { key, ...bakedCellArrays(shel(), ['a', 'b', 'c'], !exact), gzBytes: 100 }; };
  const b3 = new BakedCoarse(h3.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 } });
  b3.plan(new Set(['0_0']));
  b3.update(centre[0], centre[1], true);
  await settle(); await settle(); await settle(); await settle();
  assert.deepEqual(asked3, [['0_0', false], ['0_0', true]]);
  const last = h3.added.at(-1)!;
  assert.ok(last.geometry.getAttribute('position').array instanceof Float32Array);
});

test('BakedCoarse paceInstalls (?arrivalPace, lane R4-E #248): fetched cells wait and install one a frame, nearest first; a cell planned away while waiting never installs and is not fetched twice', async () => {
  const h = harness(['0_0', '1_0', '2_0', '3_0']);
  const baked = new BakedCoarse(h.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 }, paceInstalls: true });
  baked.update(centre[0], centre[1], false);
  baked.plan(new Set(['0_0', '1_0', '2_0', '3_0']));
  await settle(); await settle();
  assert.equal(h.fetched.length, 4, 'every fetch went out (BAKED_INFLIGHT 4)');
  assert.equal(h.added.length, 0, 'nothing installs on the fetch');
  assert.equal(baked.stats().pending, 4);
  const t = NOW + 1000;
  baked.frame(t); baked.frame(t + 1);
  assert.deepEqual(h.added.map(m => m.name), ['baked-coarse/0_0'], 'one install in one frame (two calls 1 ms apart), the nearest');
  baked.frame(t + 16);
  assert.deepEqual(h.added.map(m => m.name), ['baked-coarse/0_0', 'baked-coarse/1_0']);
  // 3_0 is planned away while it waits: it is dropped, and a re-plan does not fetch the waiting 2_0 again.
  baked.plan(new Set(['0_0', '1_0', '2_0']));
  await settle();
  assert.equal(h.fetched.length, 4, 'the waiting cell is not fetched again');
  baked.frame(t + 32); baked.frame(t + 48);
  assert.deepEqual(h.added.map(m => m.name).sort(), ['baked-coarse/0_0', 'baked-coarse/1_0', 'baked-coarse/2_0']);
  assert.equal(baked.stats().pending, 0);
  // Unpaced (the default): installs on the fetch, as before.
  const h2 = harness(['0_0', '1_0']);
  const b2 = new BakedCoarse(h2.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 } });
  b2.update(centre[0], centre[1], false);
  b2.plan(new Set(['0_0', '1_0']));
  await settle(); await settle();
  assert.equal(h2.added.length, 2);
});

test('BakedCoarse.holdsFar (lane R4-K #255): the far prisms stand in for a released cell, and on its return until the baked mesh has dissolved in', async () => {
  const h = harness(['0_0', '3_0']);
  h.host.farReady = () => true;
  // Release off: never holds, whatever is drawn (the far tier's R2-B hand-over is unchanged).
  const off = new BakedCoarse(h.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 } });
  off.update(centre[0], centre[1], false);
  off.plan(new Set(['0_0', '3_0']));
  assert.ok(!off.holdsFar('0_0') && !off.holdsFar('3_0'), 'off: arriving cells are not held');
  off.dispose();

  const h2 = harness(['0_0', '3_0']);
  h2.host.farReady = () => true;
  const baked = new BakedCoarse(h2.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 }, releaseM: 1800 });
  baked.update(centre[0], centre[1], false);
  baked.plan(new Set(['0_0', '3_0']));
  assert.ok(baked.holdsFar('3_0'), 'covered and still arriving: the prisms show');
  await settle(); await settle();
  baked.frame(NOW + BAKED_FADE_MS + 1);
  assert.ok(baked.drawn('3_0') && !baked.holdsFar('3_0'), 'drawn: the baked mesh hides the prisms');
  baked.setEye(centre[0], centre[1]);
  assert.ok(!baked.drawn('3_0') && baked.holdsFar('3_0'), 'released: the prisms show');
  assert.ok(!baked.holdsFar('0_0'), 'a drawn near cell is not held');
  assert.ok(!baked.holdsFar('9_9'), 'an uncovered cell is not held (the tile-wide rule applies)');
  // Return: fetched again, installed with a dissolve; held (prisms shown) until the dissolve is done, then hidden.
  baked.setEye(centre[0] + 0.03, centre[1]);
  await settle(); await settle();
  const t0 = NOW;
  assert.ok(baked.holdsFar('3_0'), 'dissolving in: the prisms stay under it');
  baked.frame(t0 + BAKED_FADE_MS / 2);
  assert.ok(baked.holdsFar('3_0'), 'half way: still held');
  baked.frame(t0 + BAKED_FADE_MS + 1);
  assert.ok(baked.drawn('3_0') && !baked.holdsFar('3_0'), 'dissolve done: the hand-over back');
});

test('BakedCoarse release (lane R4-K): a released cell the plan only keeps stays covered (no runtime coarse), and is fetched again on its return', async () => {
  const h = harness(['0_0', '1_0', '2_0']);
  h.host.farReady = () => true;
  const baked = new BakedCoarse(h.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 }, releaseM: 1800 });
  baked.update(centre[0], centre[1], false);
  baked.plan(new Set(['0_0', '1_0', '2_0']));
  await settle(); await settle();
  baked.frame(NOW + BAKED_FADE_MS + 1);
  assert.equal(baked.stats().drawn, 3);
  // The eye far to the west: every cell released.
  const west = centre[0] - 0.08;
  baked.setEye(west, centre[1]);
  assert.equal(baked.stats().released, 3);
  // The facade layer no longer lists 1_0: the plan keeps it only by hysteresis, as it would a resident.
  baked.plan(new Set(['0_0', '2_0']));
  assert.ok(baked.covers('1_0'), 'released and kept: still covered, so no runtime coarse chunk is built for it');
  // Back: every cell is fetched again, the keep-only one too.
  baked.setEye(centre[0], centre[1]);
  await settle(); await settle();
  for (const k of ['0_0', '1_0']) assert.equal(h.fetched.filter(f => f === k).length, 2, `${k} fetched again`);
  assert.ok(baked.holdsFar('2_0') && h.fetched.filter(f => f === '2_0').length === 1, '2_0 (1,500 m) stays released: hysteresis to 1,200 m');
  baked.frame(NOW + BAKED_FADE_MS + 1);
  assert.ok(baked.drawn('1_0') && !baked.holdsFar('1_0'));
});

// Lane LS (2026-11-13): liftRanges was the third-largest source of ride garbage (`splice(0, k, ...waiting)` every frame).
test('liftRanges compacts pending in place to what the splice gave: [waiting..., unread tail], deadline or not', () => {
  const ref = (pending: string[], base: (id: string) => number | null | undefined, stopAt: number) => {
    const waiting: string[] = []; let k = 0;
    for (; k < pending.length; k++) { if ((k & 31) === 31 && k >= stopAt) break; if (base(pending[k]) === undefined) waiting.push(pending[k]); }
    return [...waiting, ...pending.slice(k)];
  };
  let s = 9;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
  for (let trial = 0; trial < 200; trial++) {
    const n = Math.floor(rnd() * 150), pending = Array.from({ length: n }, (_, i) => `b${i}`);
    const known = new Set(pending.filter(() => rnd() < 0.5));
    const base = (id: string) => (known.has(id) ? 1 : undefined);
    // Deadline: a clock that passes it after `stopAt` reads (checked every 32 ids), or never.
    const stopAt = rnd() < 0.5 ? Infinity : 31 + 32 * Math.floor(rnd() * 4);
    let reads = 0; const now = () => (++reads > Math.floor(stopAt / 32) ? 1 : 0);
    const expected = ref(pending, base, stopAt);
    const array = pending;
    const ranges = new Map(pending.map((id, i) => [id, { start: i, count: 0 }]));
    liftRanges(new Float32Array(3 * Math.max(1, n)), ranges, pending, new Map(), base, stopAt === Infinity ? Infinity : 0.5, now);
    assert.equal(pending, array, 'the same array');
    assert.deepEqual(pending, expected);
  }
});

test('refreshShellBases: a cell none of whose bases is known is skipped until the host\'s base token or the ground changes', async () => {
  const h = harness(['0_0']);
  h.bases.a = undefined; h.bases.b = undefined; h.bases.c = undefined;
  let token = {}, asks = 0;
  const groundBase = h.host.groundBase;
  h.host.groundBase = id => { asks++; return groundBase(id); };
  h.host.baseToken = () => token;
  const baked = new BakedCoarse(h.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 } });
  baked.update(centre[0], centre[1], true);
  baked.plan(new Set(['0_0']));
  await settle(); await settle();
  const pos = h.added[0].geometry.getAttribute('position'), z0 = pos.array[3 * 3 + 2];
  assert.equal(baked.refreshBases(4), 0);
  const first = asks;
  const pending0 = baked.stats().liftPending;
  assert.ok(pending0 >= 2 && first === pending0, `the first pass asks every waiting building (${first} asks, ${pending0} pending)`);
  for (let i = 0; i < 5; i++) baked.refreshBases(4);
  assert.equal(asks, first, 'nothing known and nothing changed: no pass');
  assert.equal(baked.stats().liftPending, pending0);
  // The feature list changed (a new token): the next pass asks again and lifts what is now known.
  h.bases.a = 2; token = {};
  assert.equal(baked.refreshBases(4), 1);
  assert.equal(pos.array[3 * 3 + 2], z0 + 2);
  assert.ok(asks > first);
  // A ground restart also re-asks, even with the same token.
  const before = asks;
  baked.refreshBases(4); baked.refreshBases(4);
  const stalled = asks;
  assert.ok(stalled - before <= 2, 'stalled again after one more pass');
  baked.refreshShellBases({ ms: 4, restart: true });
  assert.ok(asks > stalled, 'restart re-asks');
});

test('BakedCoarse.setRank (view priority, feedback 748b1a8f): queued cells are fetched in the view\'s order, not nearest the rider', async () => {
  const h = harness(['0_0', '1_0', '2_0', '3_0', '4_0', '5_0']);
  const gate: (() => void)[] = [];
  h.host.fetchShell = key => new Promise(res => { h.fetched.push(key); gate.push(() => res({ key, ...bakedCellArrays(shel(), ['a', 'b', 'c']), gzBytes: 100 })); });
  const baked = new BakedCoarse(h.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 } });
  baked.update(centre[0], centre[1], false);
  // The camera looks at 5_0 and 4_0 (5_0 largest on screen); the rider sits in 0_0.
  const view: Record<string, number> = { '5_0': -2, '4_0': -1, '3_0': 10, '2_0': 20, '1_0': 30, '0_0': 40 };
  baked.setRank(key => view[key] ?? 99);
  baked.plan(new Set(Object.keys(view)));
  assert.deepEqual(h.fetched, ['5_0', '4_0', '3_0', '2_0'], `BAKED_INFLIGHT (${4}) at once, in view order`);
  gate.shift()!(); await settle(); await settle();
  assert.deepEqual(h.fetched.slice(4), ['1_0']);
  // Withdrawn (the camera re-centred): the plan's own order again (nearest the rider first).
  baked.setRank(null);
  const h2 = harness(['0_0', '1_0', '2_0', '3_0', '4_0', '5_0']);
  const b2 = new BakedCoarse(h2.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 } });
  b2.update(centre[0], centre[1], false);
  b2.plan(new Set(Object.keys(view)));
  assert.equal(h2.fetched[0], '0_0', 'without a rank the cell nearest the rider goes first');
});

test('refreshShellBases ?basesIdleSkip: a ground restart asks only the buildings whose ground changed; off, every building', async () => {
  const run = async (skip: boolean) => {
    const h = harness(['0_0']);
    h.bases.c = 5;
    const asked: string[] = [];
    const groundBase = h.host.groundBase;
    h.host.groundBase = id => { asked.push(id); return groundBase(id); };
    // A ground with a version: each change a box at that version (ownGround/baseStamp.ts in miniature).
    let version = 0;
    const dirty: { v: number; box: number[] }[] = [];
    const hit = (b: number[], x0: number, y0: number, x1: number, y1: number) => b[0] <= x1 && b[2] >= x0 && b[1] <= y1 && b[3] >= y0;
    h.host.baseStamp = () => version;
    h.host.baseChanged = (stamp, x0, y0, x1, y1) => dirty.some(d => d.v > (stamp as number) && hit(d.box, x0, y0, x1, y1));
    const baked = new BakedCoarse(h.host, { now: () => NOW, budget: { cells: 10, triangles: 1e6 }, basesIdleSkip: skip });
    baked.update(centre[0], centre[1], true);
    baked.plan(new Set(['0_0']));
    await settle(); await settle();
    const pos = h.added[0].geometry.getAttribute('position'), z0 = pos.array[3 * 3 + 2];
    baked.refreshBases(4);
    assert.deepEqual(asked.sort(), ['a', 'c'], "the install asks every building ('b' has no faces in this shell)");
    assert.equal(baked.stats().liftPending, 0);
    // 'c' (vertices 0..2) wraps 'a' in this shell: move it a kilometre east so the two have their own ground.
    for (let v = 0; v < 3; v++) pos.array[v * 3] += 1000;
    // The box of 'a' (vertices 3..5), as the lift sees it (absolute metres).
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (let v = 3; v < 6; v++) { const x = pos.array[v * 3], y = pos.array[v * 3 + 1]; box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
    const restart = () => { asked.length = 0; const b = { ms: 4, restart: true, done: undefined as boolean | undefined }; baked.refreshShellBases(b); return b; };
    // A ground revision that changed nothing under the cell.
    version++; dirty.push({ v: version, box: [box[0] + 1e5, box[1], box[2] + 1e5, box[3]] });
    const quiet = restart();
    const quietAsked = [...asked].sort();
    assert.equal(quiet.done, true);
    // Relief under 'a' only, and its base moved.
    version++; dirty.push({ v: version, box }); h.bases.a = 3;
    restart();
    const changedAsked = [...asked].sort();
    assert.equal(pos.array[3 * 3 + 2], z0 + 3, "'a' follows its new base either way");
    // Two restarts while the first scan is cut at its deadline keep the older stamp: the change is not lost.
    version++; dirty.push({ v: version, box: [box[0] + 1000, box[1], box[2] + 1000, box[3]] }); h.bases.c = 6;
    baked.refreshShellBases({ ms: -1, restart: true });
    version++; dirty.push({ v: version, box: [box[0] + 1e5, box[1], box[2] + 1e5, box[3]] });
    restart();
    const carriedAsked = [...asked].sort();
    return { quietAsked, changedAsked, carriedAsked, stats: baked.liftStats() };
  };
  const on = await run(true), off = await run(false);
  assert.deepEqual(on.quietAsked, [], 'nothing changed under the cell: no base asked');
  assert.deepEqual(on.changedAsked, ['a']);
  assert.deepEqual(on.carriedAsked, ['c'], "'c' changed under the cut scan and is asked by the next");
  assert.ok(on.stats.idleSkip && on.stats.cellSkips >= 1, `${JSON.stringify(on.stats)}`);
  for (const a of [off.quietAsked, off.changedAsked, off.carriedAsked]) assert.deepEqual(a, ['a', 'c'], 'off: every building, as before');
  assert.equal(off.stats.idleSkip, false);
});

test('BakedCoarse.previewCovers answers what plan then covers, and plans nothing itself', async () => {
  const h = harness(['0_0', '1_0', '5_5', '2_1']);
  const baked = new BakedCoarse(h.host, { now: () => NOW, budget: { cells: 2, triangles: 1e6 } });
  baked.update(centre[0], centre[1], false);
  const cells = (...k: string[]) => new Set(k);
  for (const want of [cells('0_0', '1_0', '2_0'), cells('0_0', '1_0', '5_5', '2_1'), cells('5_5'), cells('5_5')]) {
    const ask = ['0_0', '1_0', '2_0', '5_5', '2_1'];
    const before = ask.map(c => baked.covers(c)), fetches = h.fetched.length;
    const preview = baked.previewCovers(want);
    await settle();
    assert.deepEqual(ask.map(c => baked.covers(c)), before, 'the preview changed nothing');
    assert.equal(h.fetched.length, fetches, 'and fetched nothing');
    baked.plan(want);
    assert.deepEqual(ask.map(preview), ask.map(c => baked.covers(c)));
    await settle();
  }
});

test('the worker places an exact cell in the metres the install used to work out, and measures its sphere', () => {
  const key = '3_-2', [ox, oy] = bakedCellOrigin(key), local = Float32Array.from({ length: 90 }, (_, i) => Math.fround(Math.sin(i * 7.1) * 500));
  const here = Float32Array.from(local); for (let k = 0; k < here.length; k += 3) { here[k] += ox; here[k + 1] += oy; }
  const shell = { key, positions: Float32Array.from(local), positionUnit: 1 } as unknown as ShellCellData;
  placeShell(shell);
  assert.equal(shell.placed, true);
  assert.deepEqual(shell.positions, here);
  assert.deepEqual(shell.sphere, boundingSphereOf(here));
  // A far cell on the decimetre grid keeps its own frame: the mesh carries the origin and the unit.
  const grid = Int16Array.from([0, 0, 0, 10, 20, 30, -5, 7, 9]), far = { key, positions: grid.slice(), positionUnit: 0.1 } as unknown as ShellCellData;
  placeShell(far);
  assert.equal(far.placed, undefined);
  assert.deepEqual(far.positions, grid);
  assert.deepEqual(far.sphere, boundingSphereOf(grid));
});
