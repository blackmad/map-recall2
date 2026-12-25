// Seam tears and skirts (seamTears.ts, lane ground-tears-20261218, Vossiusstraat 0497d907). Pure, synthetic; the named
// place is pinned in scripts/own-ground/check-ground-spots.ts (seamTearRegressions.ts).
//   node --import tsx --test src/canalRecall/ownGround/seamTears.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { seamPasses, seamTears, skirtSeams, FREE_MAX_DZ_M, SEAM_MAX_DZ_M } from './seamTears';
import type { MeshArrays } from './drape';

/** A flat square x0..x1 × 0..10 at height z, two triangles, CCW from above (optionally its border at x = xs split at y = 5, to zs). */
function square(x0: number, x1: number, z: number, split?: { x: number; z: number }): MeshArrays {
  const m: MeshArrays = { positions: [], uvs: [], indices: [] };
  const v = (x: number, y: number, h = z) => { m.positions.push(x, y, h); m.uvs.push(x, y); return m.positions.length / 3 - 1; };
  if (!split) { const a = v(x0, 0), b = v(x1, 0), c = v(x1, 10), d = v(x0, 10); m.indices.push(a, b, c, a, c, d); return m; }
  // Fan from the far side's centre, the border at x = split.x carrying a midpoint at (split.x, 5).
  const far = split.x === x0 ? x1 : x0, o = v(far, 5);
  const ring = split.x === x0 ? [v(x0, 10), v(x0, 5, split.z), v(x0, 0), v(x1, 0), v(x1, 10)] : [v(x0, 0), v(x1, 0), v(x1, 5, split.z), v(x1, 10), v(x0, 10)];
  for (let i = 0; i < ring.length; i++) m.indices.push(o, ring[i], ring[(i + 1) % ring.length]);
  return m;
}

test('seamTears: a level seam has no slit; a sidewalk 10 cm over the lawn opens one, counted once from the high side', () => {
  assert.equal(seamTears({ lawn: square(0, 10, 0), paving: square(10, 20, 0) }).m2, 0);
  const t = seamTears({ lawn: square(0, 10, 0), paving: square(10, 20, 0.1) });
  assert.ok(Math.abs(t.m2 - 1) < 1e-6, `10 m × 0.1 m = 1 m2, got ${t.m2}`);
  assert.deepEqual(Object.keys(t.byLayer), ['paving']);
  assert.ok(Math.abs(t.list[0].depth - 0.1) < 1e-6);
  assert.equal(seamTears({ lawn: square(0, 10, 0), paving: square(10, 20, SEAM_MAX_DZ_M + 0.1) }).m2, 0, 'a drawn step is another class');
});

test('seamTears: a T-junction (one side splits the border on the relief) opens a wedge', () => {
  // The lawn splits its east border at (10, 5) 6 cm up; the park draws it straight at 0.
  const t = seamTears({ lawn: square(0, 10, 0, { x: 10, z: 0.06 }), park: square(10, 20, 0) });
  assert.ok(Math.abs(t.m2 - 0.3) < 1e-6, `a 10 m wedge 6 cm deep = 0.3 m2, got ${t.m2}`);
  assert.equal(t.list.length, 2, 'both halves of the split border');
});

test('seamTears: a kerb face along the seam closes it', () => {
  const kerb: MeshArrays = { positions: [10, 0, 0, 10, 10, 0, 10, 10, 0.1, 10, 0, 0.1], uvs: [0, 0, 0, 0, 0, 0, 0, 0], indices: [0, 1, 2, 0, 2, 3] };
  assert.equal(seamTears({ lawn: square(0, 10, 0), paving: square(10, 20, 0.1), kerb }).m2, 0);
});

test('seamTears: a kerb that only touches the ends of a seam does not close it (Dickenslaan: sky under the pavement)', () => {
  // Kerb faces turning away from the seam's two corners, as round a parking bay; nothing stands along x = 10 itself.
  const kerb: MeshArrays = { positions: [10, 0, 0, 15, -5, 0, 15, -5, 0.1, 10, 0, 0.1, 10, 10, 0, 15, 15, 0, 15, 15, 0.1, 10, 10, 0.1], uvs: new Array(16).fill(0), indices: [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7] };
  const lawn = square(0, 10, 0), paving = square(10, 20, 0.1), t = seamTears({ lawn, paving, kerb });
  assert.ok(t.m2 >= 0.5, `the 10 m seam is open between its ends, got ${t.m2} m2`);
  assert.equal(seamTears({ lawn, paving: skirtSeams(paving, t.list), kerb }).m2, 0);
});

test('seamTears: an overhead deckBody face above the street does not hide a ground seam (Centraal west 4.89615,52.37995; Duivendrecht 4.93519,52.32346)', () => {
  // Viaduct side wall 5 m overhead at x = 10, directly over a 12 cm ground seam between klinker (z = -0.85) and paving (z = -0.73).
  const overheadDeck: MeshArrays = { positions: [10, 0, 3.5, 10, 10, 3.5, 10, 10, 5.5, 10, 0, 5.5], uvs: [0, 0, 0, 0, 0, 0, 0, 0], indices: [0, 1, 2, 0, 2, 3] };
  const t = seamTears({ klinker: square(0, 10, -0.85), paving: square(10, 20, -0.73), deckBody: overheadDeck });
  assert.ok(Math.abs(t.m2 - 1.2) < 1e-6, `10 m × 0.12 m ground slit under viaduct must be detected, got ${t.m2}`);
  // A ground-level deckBody wall spanning the seam z range still closes it.
  const groundWall: MeshArrays = { positions: [10, 0, -1.0, 10, 10, -1.0, 10, 10, -0.5, 10, 0, -0.5], uvs: [0, 0, 0, 0, 0, 0, 0, 0], indices: [0, 1, 2, 0, 2, 3] };
  assert.equal(seamTears({ klinker: square(0, 10, -0.85), paving: square(10, 20, -0.73), deckBody: groundWall }).m2, 0);
});

test('skirtSeams: the skirt closes the slit, faces out of the piece, and leaves a level cell unchanged', () => {
  const lawn = square(0, 10, 0), paving = square(10, 20, 0.1);
  const t = seamTears({ lawn, paving });
  const skirted = skirtSeams(paving, t.list.filter(e => e.layer === 'paving'));
  assert.equal(skirted.indices.length, paving.indices.length + 6);
  assert.equal(seamTears({ lawn, paving: skirted }).m2, 0);
  // The skirt's normal points west (-x), out of the paving towards the lawn.
  const p = skirted.positions, [a, b, c] = skirted.indices.slice(-6, -3).map(i => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]);
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  assert.ok(u[1] * v[2] - u[2] * v[1] < 0, 'normal x < 0');
  assert.ok(Math.min(...skirted.positions.filter((_, i) => i % 3 === 2)) < 0, 'reaches under the lawn');
  assert.equal(skirtSeams(paving, []), paving, 'no seams: the mesh itself');
});

test('seamTears: a long diagonal edge is bucketed along its length, not its bounding box (ownGround.test ran to 15 GB on a 1e7 m sentinel: those are skipped)', () => {
  assert.equal(seamTears({ lawn: { positions: [0, 0, 0, 1e7, 0, 0, 0, 10, 0], indices: [0, 1, 2] } }).m2, 0);
  const tri = (pts: number[][]): MeshArrays => ({ positions: pts.flat(), uvs: pts.flatMap(p => [p[0], p[1]]), indices: [0, 1, 2] });
  const t0 = Date.now();
  // Two triangles sharing a 1.4 km diagonal, one 5 cm higher.
  const t = seamTears({ lawn: tri([[0, 0, 0], [1000, 1000, 0], [0, 1000, 0]]), paving: tri([[0, 0, 0.05], [1000, 0, 0.05], [1000, 1000, 0.05]]) });
  assert.ok(Date.now() - t0 < 2000, `${Date.now() - t0} ms`);
  assert.ok(Math.abs(t.m2 - Math.hypot(1000, 1000) * 0.05) < 1e-3);
});

test('seamPasses free: a pavement over a car park that runs on under it gets a side, once and only there', () => {
  const layers = { paving: square(10, 20, 0.11), parking: square(0, 15, 0) };
  const pass = seamPasses(layers);
  assert.equal(pass.first.list.length, 0, 'no border of the car park meets the pavement edge');
  const free = pass.free(layers);
  assert.equal(free.length, 1, 'the west edge; east, north and south have nothing beside them');
  assert.ok(Math.abs(free[0].depth - 0.11) < 1e-6 && Math.abs(free[0].m2 - 1.1) < 1e-6, JSON.stringify(free[0]));
  const m = skirtSeams(layers.paving, free);
  assert.equal(Math.min(...m.positions.filter((_, k) => k % 3 === 2)) < 0, true, 'the side reaches under the car park');
});

test('seamPasses free: a level edge, a kerb face and a high wall need none', () => {
  const kerb: MeshArrays = { positions: [10, 0, 0, 10, 10, 0, 10, 10, 0.1, 10, 0, 0.1], uvs: [0, 0, 0, 0, 0, 0, 0, 0], indices: [0, 1, 2, 0, 2, 3] };
  for (const layers of [{ paving: square(10, 20, 0.02), parking: square(0, 15, 0) }, { paving: square(10, 20, 0.1), parking: square(0, 15, 0), kerb }, { paving: square(10, 20, FREE_MAX_DZ_M + 0.1), parking: square(0, 15, 0) }]) assert.equal(seamPasses(layers).free(layers).length, 0);
});

test('a side already hung closes its own edge but stays the border a sliver beside it finds across', () => {
  // Paving at 0.12 beside a lawn at 0, sharing x = 10: measured, hung with a side, and then closed.
  const split = { paving: square(0, 10, 0.12), lawn: square(10, 20, 0) };
  const first = seamTears(split);
  assert.equal(first.list.length, 1);
  const hung = { ...split, paving: skirtSeams(split.paving, first.list) };
  assert.equal(seamTears(hung).m2, 0, 'the hung edge is closed');
  // A lawn on the same edge at the paving's own height finds the paving across, not the lower lawn under it.
  const level = { ...hung, garden: square(10, 20, 0.12) };
  assert.equal(seamTears(level).list.filter(e => e.layer === 'garden').length, 0, 'the level neighbour is not torn');
});
