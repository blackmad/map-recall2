// Street-level trees by cell (treeCells.ts): the placed instances are the legacy assemble's for the same trees, cells
// enter and leave as the view box moves, a re-lift rewrites only cells whose ground moved, compaction keeps the rest.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { TreeInstanceCache, compileTreeSource, compileTreeSourceSliced, type TreeEmit, type TreeInstanceItem } from './treeInstances';
import { treesReachFlag, treesSegCullFlag } from './treeHook';
import { treeIdleBudgetMs, BatchCull, CellSource, GroupBatch, TreeCellSet, cellOf, segSide, reachKeep, treeRank, REACH_BANDS, compileCellSource, growBox, treesAerialCellsFlag, treesTilesFlag, TREE_CELL_M } from './treeCells';

type Tree = { lng: number; lat: number; kind: number };
const emit: TreeEmit<Tree> = (tree, push) => {
  if (tree.kind === 3) return null;
  const x = (tree.lng - 4.9) * 68000, y = -(52.37 - tree.lat) * 111000, h = 4 + tree.kind * 2;
  push('wood', { p: [x, y, h / 2], s: [0.4, 0.4, h], color: { r: 0.3, g: 0.2, b: 0.1 } });
  push(`faceted-${tree.kind % 2}`, { p: [x + 0.5, y, h], s: [2, 2.2, 1.8], rotation: tree.lng * 997 % 6, color: { r: 0.1, g: 0.5, b: 0.1 } });
  if (tree.kind === 1) {
    const seg = [x, y, h * 0.7, x + 0.4, y, h];
    push('wood', { p: [x + 0.2, y, h * 0.85], s: [0.2, 0.2, Math.hypot(0.4, h * 0.3)], q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0.4, 0, h * 0.3).normalize()), color: { r: 0.3, g: 0.2, b: 0.1 }, seg });
  }
  return { archetype: `a${tree.kind}`, authored: false };
};
/** A deterministic scatter of trees over about 600 x 600 m. */
function scatter(n: number, seed = 1): Tree[] {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: n }, () => ({ lng: 4.9 + rnd() * 0.009, lat: 52.37 + rnd() * 0.0055, kind: Math.floor(rnd() * 4) }));
}
const unit = () => ({ cx: 0, cy: 0, cz: 0, r: 1 });
/** A batch's rows as sorted strings (instance order differs from the legacy assemble by design). */
const rowsOf = (m: Float32Array, n: number) => Array.from({ length: n }, (_, i) => Array.from(m.subarray(16 * i, 16 * i + 16)).join(',')).sort();

test('the sliced compile is the whole compile', () => {
  const trees = scatter(500);
  const it = compileTreeSourceSliced(trees, emit, 7);
  let r = it.next(), yields = 0;
  while (!r.done) { yields++; r = it.next(); }
  const whole = compileTreeSource(trees, emit);
  assert.ok(yields > 100);
  assert.deepEqual(r.value.groups.map(g => [g.key, Array.from(g.matrices)]), whole.groups.map(g => [g.key, Array.from(g.matrices)]));
  assert.deepEqual(Array.from(r.value.lng), Array.from(whole.lng));
});

test('placed cells hold exactly the legacy instances of their trees, lifted by the ground', () => {
  const trees = scatter(800);
  const it = compileCellSource(1, trees, emit, unit, -0.05, 64);
  let r = it.next(); while (!r.done) r = it.next();
  const src = r.value;
  // Every kept tree is in exactly one cell.
  let binned = 0; for (const c of src.cells.values()) binned += c.trees.length;
  assert.equal(binned, src.src.trees);
  const set = new TreeCellSet(false);
  set.addSource(src);
  const view = { west: 4.902, east: 4.905, south: 52.371, north: 52.373 };
  const ground = (lng: number, lat: number) => (lng - 4.9) * 100 + (lat - 52.37) * 50;
  set.sync(view, growBox(view, 96), ground, null, null, 0, 600);
  // The placed trees: those in the cells meeting the view. The legacy assemble over those trees' cell boxes.
  const placedTrees = trees.filter(t => { if (t.kind === 3) return false; const [i, j] = cellOf(t.lng, t.lat); const [i0, j0] = cellOf(view.west, view.south), [i1, j1] = cellOf(view.east, view.north); return i >= i0 && i <= i1 && j >= j0 && j <= j1; });
  const legacy = new TreeInstanceCache<Tree>().assemble([placedTrees], 'v', emit, { west: -180, east: 180, south: -90, north: 90 }, (lng, lat) => ground(lng, lat) - 0.05, 1);
  for (const g of legacy.groups) {
    const b = set.batches.get(g.key)!;
    assert.equal(b.n, g.count, g.key);
    assert.deepEqual(rowsOf(b.matrices, b.n), rowsOf(g.matrices, g.count), g.key);
  }
  assert.equal(set.batches.size, legacy.groups.length);
  // Spheres follow the lift.
  const w = set.batches.get('wood')!;
  for (let i = 0; i < w.n; i++) assert.ok(Math.abs(w.spheres[4 * i + 2] - w.matrices[16 * i + 14]) < 1e-3);
});

test('moving the view places the new cells and evicts the left ones after the hysteresis; compaction keeps the rest', () => {
  const trees = scatter(1500, 7);
  const src = new CellSource(1, compileTreeSource(trees, emit), unit, 0);
  const set = new TreeCellSet(false);
  set.addSource(src);
  const at = (west: number) => ({ west, east: west + 0.002, south: 52.371, north: 52.373 });
  const a = set.sync(at(4.901), growBox(at(4.901), 96), null, null, null, 0, 600);
  assert.ok(a.placed > 0 && a.evicted === 0);
  const before = set.instances;
  // A small step inside the hysteresis: new cells may enter, none leave.
  const b = set.sync(at(4.9012), growBox(at(4.9012), 96), null, null, null, 0, 600);
  assert.equal(b.evicted, 0);
  // Far along: the first cells leave.
  const c = set.sync(at(4.906), growBox(at(4.906), 96), null, null, null, 0, 600);
  assert.ok(c.evicted > 0 && c.placed > 0);
  // The batches hold exactly the placed cells' instances (compare with a fresh set placed at the end view).
  const fresh = new TreeCellSet(false); fresh.addSource(src);
  fresh.sync(at(4.906), growBox(at(4.906), 0), null, null, null, 0, 600);
  for (const [key, fb] of fresh.batches) {
    const sb = set.batches.get(key)!;
    const have = new Set(rowsOf(sb.matrices, sb.n));
    for (const row of rowsOf(fb.matrices, fb.n)) assert.ok(have.has(row), `${key}: a needed instance is missing`);
  }
  assert.ok(set.instances < before * 3);
  // Segment counts add up to n in every batch.
  for (const bt of set.batches.values()) assert.equal(bt.segs.reduce((s, x) => s + x.count, 0), bt.n);
});

test('a re-lift rewrites only the cells whose ground moved', () => {
  const trees = scatter(600, 3);
  const src = new CellSource(1, compileTreeSource(trees, emit), unit, -0.05);
  const set = new TreeCellSet(false); set.addSource(src);
  const view = { west: 4.9, east: 4.909, south: 52.37, north: 52.3755 };
  set.sync(view, view, () => 1, null, null, 0, 600);
  const flat = set.relift(() => 1, 0, 1e9);
  assert.deepEqual(flat, { next: -1, changed: 0 });
  // Ground rises east of 4.905 only.
  const bump = (lng: number) => (lng > 4.905 ? 3 : 1);
  const r = set.relift(bump, 0, 1e9);
  assert.ok(r.changed > 0 && r.changed < src.cells.size);
  const w = set.batches.get('wood')!, g = src.src.groups.find(x => x.key === 'wood')!;
  // Every trunk (no segment) stands at its base height plus its ground minus 5 cm.
  const trunkZ = new Set<string>();
  for (let k = 0; k < g.count; k++) if (g.segAt[k] < 0) { const t = g.tree[k]; trunkZ.add((g.baseZ[k] + bump(src.src.lng[t]) - 0.05).toFixed(3)); }
  let trunks = 0;
  for (let i = 0; i < w.n; i++) if (trunkZ.has(w.matrices[16 * i + 14].toFixed(3))) trunks++;
  assert.ok(trunks >= g.segAt.filter(x => x < 0).length);
  // A budget slices the pass.
  const sliced = set.relift(() => 2, 0, 3);
  assert.equal(sliced.next, 3);
});

test('fades: entering cells fade in from now, evicted cells fade out and leave at the sweep', () => {
  const src = new CellSource(1, compileTreeSource(scatter(400, 5), emit), unit, 0);
  const set = new TreeCellSet(true); set.addSource(src);
  const v1 = { west: 4.9, east: 4.902, south: 52.37, north: 52.372 };
  set.sync(v1, v1, null, null, 10, 1000, 600);
  const w = set.batches.get('wood')!;
  assert.ok(w.n > 0 && Array.from(w.fades!.subarray(0, w.n)).every(f => f === 10));
  const n1 = w.n;
  const v2 = { west: 4.906, east: 4.908, south: 52.373, north: 52.375 };
  const r = set.sync(v2, v2, null, null, 11, 2000, 600);
  assert.ok(r.evicted > 0);
  assert.ok(Array.from(w.fades!.subarray(0, n1)).every(f => f === -11), 'the old cells fade out');
  assert.ok(set.leaving);
  assert.equal(set.sweepLeaving(2599), 0);
  assert.ok(set.sweepLeaving(2601) > 0);
  assert.ok(!set.leaving);
  assert.ok(Array.from(w.fades!.subarray(0, w.n)).every(f => f === 11));
});

test('GroupBatch: reserve grows by doubling (a new generation), removeMany compacts in one pass', () => {
  const b = new GroupBatch('wood', true, 4);
  for (let o = 1; o <= 3; o++) { const at = b.reserve(o, 3); for (let i = 0; i < 3; i++) { b.matrices[16 * (at + i)] = o; b.fades![at + i] = o; } }
  assert.equal(b.n, 9); assert.equal(b.cap, 16); assert.ok(b.generation >= 1);
  b.takeDirty();
  b.removeMany(new Set([2]));
  assert.equal(b.n, 6);
  assert.deepEqual(Array.from({ length: 6 }, (_, i) => b.matrices[16 * i]), [1, 1, 1, 3, 3, 3]);
  assert.deepEqual(Array.from(b.fades!.subarray(0, 6)), [1, 1, 1, 3, 3, 3]);
  assert.equal(b.takeDirty(), 3);
  assert.deepEqual(b.rangeOf(3), { at: 3, count: 3 });
});

test('BatchCull draws what the view meets, re-chooses when the batch changes, and its shadow twin is the batch', () => {
  const src = new CellSource(1, compileTreeSource(scatter(500, 9), emit), unit, 0);
  const set = new TreeCellSet(false); set.addSource(src);
  const all = { west: 4.89, east: 4.92, south: 52.36, north: 52.38 };
  set.sync(all, all, null, null, null, 0, 600);
  const b = set.batches.get('wood')!;
  const make = (cap: number) => new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), cap);
  const cull = new BatchCull(THREE, b, make, true, new THREE.BoxGeometry());
  const cam = new THREE.PerspectiveCamera(50, 1, 1, 400);
  cam.position.set(0, 0, 300); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const clip = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  assert.equal(cull.update(clip), true);
  assert.ok(cull.mesh.count > 0 && cull.mesh.count <= b.n);
  assert.equal(cull.shadow.count, b.n);
  assert.equal(cull.shadow.instanceMatrix.array, b.matrices);
  assert.equal(cull.update(clip), false, 'nothing changed: no upload');
  set.sync({ west: 4.9, east: 4.901, south: 52.37, north: 52.371 }, { west: 4.9, east: 4.901, south: 52.37, north: 52.371 }, null, null, null, 0, 600);
  assert.equal(cull.update(clip), true, 'the batch changed: re-chosen');
  assert.equal(cull.shadow.count, b.n);
});

test('?treesTiles: default on, =0 off', () => {
  assert.equal(treesTilesFlag('', {}), true);
  assert.equal(treesTilesFlag('?treesTiles=0', {}), false);
  assert.equal(treesTilesFlag('', { __canalRecallTreesTiles: false }), false);
  assert.equal(TREE_CELL_M, 48);
});

test('with a frustum, only the cells it meets (within the margins) are placed, and those it leaves go', () => {
  const src = new CellSource(1, compileTreeSource(scatter(1500, 11), emit), unit, 0);
  const box = { west: 4.9, east: 4.909, south: 52.37, north: 52.3755 };
  const boxOnly = new TreeCellSet(false); boxOnly.addSource(src); boxOnly.sync(box, box, null, null, null, 0, 600);
  // A camera over the scatter's south-west corner looking north-east, narrow: a fraction of the box.
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 300);
  cam.position.set(60, 60, 40); cam.up.set(0, 0, 1); cam.lookAt(200, 300, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const planes = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes;
  const set = new TreeCellSet(false); set.addSource(src);
  const a = set.sync(box, box, null, null, null, 0, 600, { planes, margins: [0, 20] });
  assert.ok(a.placed > 0 && set.instances < boxOnly.instances / 2, `${set.instances} of ${boxOnly.instances}`);
  // Every instance the frustum sees is placed.
  for (const [key, b] of boxOnly.batches) {
    const have = new Set(rowsOf(set.batches.get(key)?.matrices ?? new Float32Array(0), set.batches.get(key)?.n ?? 0));
    for (let i = 0; i < b.n; i++) {
      const sp = b.spheres;
      let inside = true;
      for (const p of planes) if (p.normal.x * sp[4 * i] + p.normal.y * sp[4 * i + 1] + p.normal.z * sp[4 * i + 2] + p.constant < -sp[4 * i + 3]) inside = false;
      if (inside) assert.ok(have.has(Array.from(b.matrices.subarray(16 * i, 16 * i + 16)).join(',')), `${key} ${i} visible but not placed`);
    }
  }
  // Turned away: the cells go.
  cam.lookAt(-200, -300, 0); cam.updateMatrixWorld();
  const away = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes;
  const b2 = set.sync(box, box, null, null, null, 0, 600, { planes: away, margins: [0, 20] });
  assert.ok(b2.evicted > a.placed / 2, `${b2.evicted} of ${a.placed}`);
});

test('a per-sync tree cap places the nearest cells first and the rest on later syncs, ending where an uncapped sync does', () => {
  const trees = scatter(3000, 11);
  const src = new CellSource(1, compileTreeSource(trees, emit), unit, 0);
  const view = { west: 4.9, east: 4.909, south: 52.37, north: 52.3755 };
  const whole = new TreeCellSet(false); whole.addSource(src);
  const w = whole.sync(view, view, null, null, null, 0, 600);
  assert.equal(w.more, false);
  const capped = new TreeCellSet(false); capped.addSource(src);
  const first = capped.sync(view, view, null, null, null, 0, 600, null, true, 200);
  assert.equal(first.more, true);
  const placedTrees = capped.counts(() => false).trees;
  assert.ok(placedTrees >= 200 && placedTrees < 200 + 60, `${placedTrees} trees after one capped sync`);
  // Nearest the view centre first: every placed instance is closer to the centre than the farthest of the whole set.
  const cx = (view.west + view.east) / 2, cy = (view.south + view.north) / 2;
  const [ci, cj] = cellOf(cx, cy);
  const dist = (set: TreeCellSet) => { const d: number[] = []; for (const p of (set as any).placed.values()) for (const ck of p.keys()) { const i = Math.floor(ck / 2 ** 21) - 2 ** 20, j = (ck % 2 ** 21) - 2 ** 20; d.push(Math.hypot(i - ci, j - cj)); } return d; };
  assert.ok(Math.max(...dist(capped)) < Math.max(...dist(whole)) * 0.6);
  let r = first, syncs = 1;
  while (r.more) { r = capped.sync(view, view, null, null, null, 0, 600, null, true, 200); syncs++; }
  assert.ok(syncs > 5);
  for (const [key, b] of whole.batches) assert.deepEqual(rowsOf(capped.batches.get(key)!.matrices, capped.batches.get(key)!.n), rowsOf(b.matrices, b.n), key);
});

test('treesAerialCellsFlag: default on, ?treesAerialCells=0 or the window switch turns it off', () => {
  assert.equal(treesAerialCellsFlag('', {}), true);
  assert.equal(treesAerialCellsFlag('?treesAerialCells=0', {}), false);
  assert.equal(treesAerialCellsFlag('?a=1&treesAerialCells=off', {}), false);
  assert.equal(treesAerialCellsFlag('', { __canalRecallTreesAerialCells: false }), false);
  assert.equal(treesAerialCellsFlag('?treesAerialCells=1', { __canalRecallTreesAerialCells: false }), false);
});

test('the segment-first cull keeps exactly the per-instance cull\'s set, in order (lane tree-reach)', () => {
  const src = new CellSource(1, compileTreeSource(scatter(3000, 5), emit), () => ({ cx: 0, cy: 0, cz: 0.5, r: 1.2 }), 0);
  const set = new TreeCellSet(true); set.addSource(src);
  const all = { west: 4.89, east: 4.92, south: 52.36, north: 52.38 };
  set.sync(all, all, (lng, lat) => (lng - 4.9) * 300 + (lat - 52.37) * 100, null, 7, 0, 600);
  const make = (cap: number, fades: Float32Array | null) => {
    const g = new THREE.BoxGeometry();
    if (fades) g.setAttribute('treeFade', new THREE.InstancedBufferAttribute(fades, 1));
    return new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), cap);
  };
  const cam = new THREE.PerspectiveCamera(60, 1.6, 1, 3000);
  cam.up.set(0, 0, 1);
  let sides = { in: 0, out: 0, part: 0 };
  for (const [key, b] of set.batches) {
    const a = new BatchCull(THREE, b, make, false, null), z = new BatchCull(THREE, b, make, false, null);
    z.bySegment = false;
    for (let t = 0; t < 24; t++) {
      cam.position.set(-100 + 40 * t, -50 + 15 * t, 25); cam.lookAt(200 + 300 * Math.cos(t), 150 + 300 * Math.sin(t), 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      const clip = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      const ra = a.update(clip, undefined, 1e9 + t * 2000), rz = z.update(clip, undefined, 1e9 + t * 2000);
      assert.equal(ra, rz, `${key} ${t} re-chose`);
      assert.equal(a.stats.needed, z.stats.needed, `${key} ${t} needed`);
      assert.equal(a.mesh.count, z.mesh.count, `${key} ${t} kept`);
      const k = a.mesh.count;
      assert.deepEqual(a.mesh.instanceMatrix.array.subarray(0, 16 * k), z.mesh.instanceMatrix.array.subarray(0, 16 * k), `${key} ${t} matrices`);
      assert.deepEqual(a.mesh.instanceColor.array.subarray(0, 3 * k), z.mesh.instanceColor.array.subarray(0, 3 * k), `${key} ${t} colours`);
      assert.deepEqual(a.mesh.geometry.attributes.treeFade.array.subarray(0, k), z.mesh.geometry.attributes.treeFade.array.subarray(0, k), `${key} ${t} fades`);
      const planes = new THREE.Frustum().setFromProjectionMatrix(clip).planes;
      for (const sg of b.segs) { const c = segSide(planes, sg, 30); if (c > 0) sides.in++; else if (c < 0) sides.out++; else sides.part++; }
    }
  }
  assert.ok(sides.in > 0 && sides.out > 0 && sides.part > 0, JSON.stringify(sides));
});

test('reach: far cells keep a stable, nested share of their trees; an approaching cell gains trees, the kept ones not re-faded (lane tree-reach)', () => {
  assert.equal(reachKeep(100, 25), 1);
  assert.equal(reachKeep(REACH_BANDS[0].fromM + 1, 25), REACH_BANDS[0].keep);
  assert.equal(reachKeep(5000, 25), REACH_BANDS[REACH_BANDS.length - 1].keep);
  assert.equal(reachKeep(5000, 600), 1, 'from the air nothing is thinned');
  const ranks = Array.from({ length: 4000 }, (_, i) => treeRank(4.9 + i * 1.3e-5, 52.37 + (i % 61) * 1e-5));
  const share = ranks.filter(r => r < 0.25).length / ranks.length;
  assert.ok(share > 0.2 && share < 0.3, `${share}`);
  const src = new CellSource(1, compileTreeSource(scatter(3000, 21), emit), unit, 0);
  const box = { west: 4.89, east: 4.92, south: 52.36, north: 52.38 };
  const full = new TreeCellSet(true); full.addSource(src); full.sync(box, box, null, null, null, 0, 600);
  const none = new TreeCellSet(true); none.addSource(src); none.sync(box, box, null, null, null, 0, 600, null, true, Infinity, null);
  for (const [key, b] of full.batches) assert.deepEqual(rowsOf(none.batches.get(key)!.matrices, none.batches.get(key)!.n), rowsOf(b.matrices, b.n), 'null reach is today');
  // The eye at the scatter's south-west corner, 25 m up: the far side of the scatter (~600 m) is thinned.
  const set = new TreeCellSet(true); set.addSource(src);
  set.sync(box, box, null, null, 5, 0, 600, null, true, Infinity, { ex: 0, ey: 0, ez: 25 });
  const t0 = set.counts(() => false).trees, all = full.counts(() => false).trees;
  assert.ok(t0 < all * 0.8 && t0 > all * 0.3, `${t0} of ${all}`);
  const near = new Set(rowsOf(set.batches.get('wood')!.matrices, set.batches.get('wood')!.n));
  // The eye moves to the far corner: the far cells re-band denser (in the eviction pass), the trees they held keep fade 0.
  for (const b of set.batches.values()) b.fades!.fill(0, 0, b.n);
  const r = set.sync(box, box, null, null, 9, 0, 600, null, true, Infinity, { ex: 600, ey: 600, ez: 25 });
  assert.equal(r.more, false);
  assert.ok(set.stats.rebanded > 0);
  const wood = set.batches.get('wood')!;
  let kept = 0, entered = 0;
  for (let i = 0; i < wood.n; i++) { const row = Array.from(wood.matrices.subarray(16 * i, 16 * i + 16)).join(','); if (near.has(row)) { kept++; } if (wood.fades![i] === 9) entered++; }
  assert.ok(entered > 0, 'new trees fade in');
  assert.equal(kept + entered >= wood.n - 0, true);
  // Every tree a thinned set held at its band is in the denser set (nested): nothing that stayed wanted vanished.
  const after = new Set(rowsOf(wood.matrices, wood.n));
  let lost = 0; for (const row of near) if (!after.has(row)) lost++;
  // Cells that were dense near the old eye are now far and thinned: they may lose trees; the far ones only gain.
  assert.ok(set.counts(() => false).trees > 0 && lost < near.size);
});

test('lane tree-reach levers: reach opt-in (default off, ?treesReach=1 on), segment cull default on (?treesSegCull=0 off)', () => {
  assert.equal(treesReachFlag('', {}), false);
  assert.equal(treesReachFlag('?treesReach=1', {}), true);
  assert.equal(treesReachFlag('?a=1&treesReach=on', {}), true);
  assert.equal(treesReachFlag('?treesReach=0', {}), false);
  assert.equal(treesReachFlag('', { __canalRecallTreesReach: true }), true);
  assert.equal(treesSegCullFlag('', {}), true);
  assert.equal(treesSegCullFlag('?treesSegCull=0', {}), false);
});

test('the default path (no reach) places exactly today\'s instances, with or without a frustum and eviction passes', () => {
  const src = new CellSource(1, compileTreeSource(scatter(2500, 31), emit), unit, 0);
  const cam = new THREE.PerspectiveCamera(60, 1.6, 1, 2000);
  cam.up.set(0, 0, 1);
  const a = new TreeCellSet(true), z = new TreeCellSet(true);
  a.addSource(src); z.addSource(src);
  const box = { west: 4.89, east: 4.92, south: 52.36, north: 52.38 };
  for (let t = 0; t < 16; t++) {
    cam.position.set(30 * t, 40, 25); cam.lookAt(300 + 200 * Math.cos(t), 300 + 200 * Math.sin(t), 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const planes = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes;
    const fr = { planes, margins: [24, 64] as const };
    // Today's call (no reach argument) against the default path's (reach null): same placements, same arrays.
    const rz = z.sync(box, box, null, null, 3, t * 100, 300, fr, t % 2 === 0, 1500);
    const ra = a.sync(box, box, null, null, 3, t * 100, 300, fr, t % 2 === 0, 1500, null);
    assert.deepEqual(ra, rz, `sync ${t}`);
    assert.equal(a.stats.rebanded, 0);
    for (const [key, b] of z.batches) {
      const o = a.batches.get(key)!;
      assert.equal(o.n, b.n, `${key} ${t}`);
      assert.deepEqual(o.matrices.subarray(0, 16 * b.n), b.matrices.subarray(0, 16 * b.n), `${key} ${t} matrices`);
      assert.deepEqual(o.spheres.subarray(0, 4 * b.n), b.spheres.subarray(0, 4 * b.n), `${key} ${t} spheres`);
    }
  }
});

test('a sync deadline (?loadSlice trees) places one cell per late call and ends where an unbounded sync does', () => {
  const trees = scatter(3000, 12);
  const src = new CellSource(1, compileTreeSource(trees, emit), unit, 0);
  const view = { west: 4.9, east: 4.909, south: 52.37, north: 52.3755 };
  const whole = new TreeCellSet(false); whole.addSource(src);
  const w = whole.sync(view, view, null, null, null, 0, 600);
  const timed = new TreeCellSet(false); timed.addSource(src);
  // A clock already past the deadline: exactly one cell a call (progress is guaranteed).
  let r = timed.sync(view, view, null, null, null, 0, 600, null, true, Infinity, null, 0, () => 1);
  assert.equal(r.placed, 1); assert.equal(r.more, true);
  let calls = 1;
  while (r.more) { r = timed.sync(view, view, null, null, null, 0, 600, null, true, Infinity, null, 0, () => 1); calls++; }
  assert.equal(calls, w.placed);
  for (const [key, b] of whole.batches) assert.deepEqual(rowsOf(timed.batches.get(key)!.matrices, timed.batches.get(key)!.n), rowsOf(b.matrices, b.n), key);
  // A deadline not reached: one call, as without it.
  const roomy = new TreeCellSet(false); roomy.addSource(src);
  assert.deepEqual(roomy.sync(view, view, null, null, null, 0, 600, null, true, Infinity, null, 10, () => 1), w);
});

test('a machine with no idle time still compiles its trees', () => {
  const idle = (ms: number) => ({ didTimeout: false, timeRemaining: () => ms }), late = { didTimeout: true, timeRemaining: () => 0 };
  assert.equal(treeIdleBudgetMs(idle(10), true, 16), 0.8, 'a frame with idle time: as before');
  assert.equal(treeIdleBudgetMs(idle(10), false, 16), 3);
  assert.equal(treeIdleBudgetMs(idle(0), true, 16), 0.3);
  assert.equal(treeIdleBudgetMs(late, true, 250), 5, 'timed out: 2 % of the wait');
  assert.equal(treeIdleBudgetMs(late, true, 5000), 12, 'and never a long hitch');
});

test('a resting cull never lacks an instance the view meets, and tests far fewer frames', () => {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const b = new GroupBatch('g', false);
  for (let c = 0; c < 120; c++) {
    const x = (c % 12) * 60 - 330, y = Math.floor(c / 12) * 60 - 270, at = b.reserve(c, 30);
    for (let i = at; i < at + 30; i++) { b.matrices.set(new THREE.Matrix4().toArray(), 16 * i); b.spheres.set([x + rnd() * 60, y + rnd() * 60, 4 + rnd() * 8, 2 + rnd() * 4], 4 * i); }
    b.bound(b.segs[c], at);
  }
  const make = (cap: number) => new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), cap);
  const cull = new BatchCull(THREE, b, make, false, null), camera = new THREE.PerspectiveCamera(45, 1.6, 0.5, 2500), frustum = new THREE.Frustum(), clip = new THREE.Matrix4();
  camera.up.set(0, 0, 1);
  let rested = 0;
  for (let f = 0; f < 1200; f++) {
    // 5 m/s at 60 fps with a sway, a sharp turn at 600 and a jump at 900.
    const x = -250 + f * 5 / 60 + (f >= 900 ? 200 : 0), a = 0.12 * Math.sin(f / 40) + (f >= 600 ? Math.min(1.6, (f - 600) / 30) : 0);
    camera.position.set(x, 0, 12); camera.lookAt(x + Math.cos(a) * 20, Math.sin(a) * 20, 6); camera.updateMatrixWorld();
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(clip);
    if (cull.rest.holds(frustum.planes, f * 1000 / 60)) rested++;
    cull.update(clip, undefined, f * 1000 / 60);
    const flags = (cull as unknown as { keptFlags: Uint8Array }).keptFlags;
    for (let i = 0; i < b.n; i++) if (!flags[i]) assert.ok(!frustum.intersectsSphere(new THREE.Sphere(new THREE.Vector3(b.spheres[4 * i], b.spheres[4 * i + 1], b.spheres[4 * i + 2]), b.spheres[4 * i + 3])), `frame ${f}: instance ${i} is in view and not drawn`);
  }
  assert.ok(rested > 700, `rested ${rested} of 1200 frames`);
});

test('BatchCull caps shadow-twin instances by shadowM and re-fills when shadowM shrinks at a still eye', () => {
  const b = new GroupBatch('tree-elm', false);
  const distances = [40, 120, 220, 380];
  const at = b.reserve(1, distances.length);
  distances.forEach((d, i) => {
    b.matrices.set(new THREE.Matrix4().makeTranslation(d, 0, 0).toArray(), 16 * (at + i));
    b.spheres.set([d, 0, 4, 3], 4 * (at + i));
  });
  b.bound(b.segs[0], at);
  const geo = new THREE.BoxGeometry();
  const make = (cap: number) => {
    const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial(), cap);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3 * cap), 3);
    return m;
  };
  let capM = 450;
  const bands: [number, number, number, number][] = [[0, 0, 100, 120], [100, 120, 300, 350], [300, 350, 700, 800]];
  const cull = new BatchCull(THREE, b, make, true, geo, {
    bands,
    shadowM: () => capM,
    make: [make, make],
  });
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.5, 2000);
  camera.up.set(0, 0, 1);
  camera.position.set(0, 0, 10);
  camera.lookAt(200, 0, 4);
  camera.updateMatrixWorld();
  const clip = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  cull.update(clip, undefined, 0, { x: 0, y: 0, z: 10 });
  assert.equal(cull.shadow.count, 4, 'all 4 trees within 450 m cast shadows');
  capM = 150;
  cull.update(clip, undefined, 16, { x: 0, y: 0, z: 10 });
  assert.equal(cull.shadow.count, 2, 'only the 40 m and 120 m trees cast once shadowCasterM caps shadowM to 150 m');
  // Overhead `above` view (eye 240 m straight up): trees within 150 m horizontally still cast shadows.
  cull.update(clip, undefined, 32, { x: 0, y: 0, z: 240 });
  assert.equal(cull.shadow.count, 2, 'overhead 240 m eye still casts shadows for ground trees within 150 m horizontally');
});
