import test from 'node:test';
import assert from 'node:assert/strict';
import { SegmentedGrouper, changedBySegments, groupWhole, joinSegments, segmentsOf, withSegments, type GroupInfoLike, type GroupingInputs } from './segmentedGrouping.ts';
import { BuildingTileCache, type BuildingFeature } from './buildingTileSource.ts';

type F = { id: string; info: GroupInfoLike };

let seed = 0x1234;
const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const pick = <T>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)];

let next = 0;
/** A tile's features: mostly its own coarse tile, some stragglers into a neighbour, a few kit / hidden / boat ids. */
function tile(t: number, n: number): F[] {
  return Array.from({ length: n }, () => {
    const id = `b${next++}`;
    const own = rand() < 0.9 ? t : t + 1;
    const near = `n${own}-${Math.floor(rand() * 3)}`;
    const cell = rand() < 0.1 ? null : `c${own}-${Math.floor(rand() * 2)}`;
    const coarse = rand() < 0.02 ? null : `coarse:${own}`;
    const kind = rand();
    const fid = kind < 0.03 ? 'hidden1' : kind < 0.06 ? 'boat1' : id;
    return { id, info: { id: fid, kit: rand() < 0.05, tile: coarse === null ? null : `t${own}`, coarse, near, nearKey: `near:${near}`, extrasKey: `extras:${near}`, cell } };
  });
}

class Gate {
  covered = new Set<string>(); planned: string[] = [];
  plan(cells: ReadonlySet<string>): void { this.planned = [...cells]; }
  covers(cell: string): boolean { return this.covered.has(cell); }
}

function compare(segments: F[][], inputs: GroupingInputs, grouper: SegmentedGrouper<F>, oracleGate?: Gate) {
  const flat = segments.flat();
  const got = grouper.group(segments, inputs);
  const plannedGot = inputs.gate ? [...(inputs.gate as Gate).planned] : null;
  const want = groupWhole(flat, f => f.info, oracleGate ? { ...inputs, gate: oracleGate } : inputs, '__kit', 'boats:', []);
  assert.deepEqual([...got.groups.keys()], [...want.groups.keys()], 'group order');
  for (const [k, l] of want.groups) assert.deepEqual(got.groups.get(k)!.map(f => f.id), l.map(f => f.id), `group ${k}`);
  assert.deepEqual([...got.bakedSources.keys()], [...want.bakedSources.keys()], 'baked order');
  for (const [k, l] of want.bakedSources) assert.deepEqual(got.bakedSources.get(k)!.map(f => f.id), l.map(f => f.id), `baked ${k}`);
  if (oracleGate) assert.deepEqual(plannedGot, oracleGate.planned, 'gate planned the same cells in the same order');
  return got;
}

test('the segmented grouping equals the whole-set grouping through tile, detail, gate and boat changes', () => {
  const tiles = new Map<number, F[]>();
  for (let t = 0; t < 6; t++) tiles.set(t, tile(t, 40 + Math.floor(rand() * 60)));
  const grouper = new SegmentedGrouper<F>(f => f.info, '__kit', 'boats:', []);
  const gate = new Gate(), oracle = new Gate();
  let detail = new Set<string>(['n1-0', 'n2-1']);
  let boatIds: ReadonlySet<string> = new Set(['boat1']);
  const boatTiles = new Map<string, unknown>([['t3', 1]]);
  const hidden = new Set(['hidden1']);
  for (let step = 0; step < 60; step++) {
    const r = rand();
    if (r < 0.25) { const t = Math.floor(rand() * 9); if (tiles.has(t) && rand() < 0.5) tiles.delete(t); else tiles.set(t, tile(t, 20 + Math.floor(rand() * 50))); }
    else if (r < 0.5) detail = new Set(Array.from({ length: 3 }, () => `n${Math.floor(rand() * 8)}-${Math.floor(rand() * 3)}`));
    else if (r < 0.7) { const c = `c${Math.floor(rand() * 8)}-${Math.floor(rand() * 2)}`; for (const g of [gate, oracle]) { if (g.covered.has(c)) g.covered.delete(c); else g.covered.add(c); } }
    else if (r < 0.75) boatIds = new Set(rand() < 0.5 ? ['boat1'] : []);
    const segments = [...tiles.keys()].sort((a, b) => a - b).map(t => tiles.get(t)!);
    const gated = step % 3 !== 0;
    compare(segments, { detailTiles: detail, hidden, boatIds, boatTiles, gate: gated ? gate : null }, grouper, gated ? oracle : undefined);
  }
});

test('an unchanged call keeps every list and regroups no segment; a detail change regroups no tile', () => {
  next = 0;
  const a = tile(0, 50), b = tile(1, 50), c = tile(2, 50);
  const grouper = new SegmentedGrouper<F>(f => f.info, '__kit', 'boats:', []);
  const boatIds = new Set<string>(), hidden = new Set<string>(), boatTiles = new Map<string, unknown>();
  const inputs = (detail: string[]): GroupingInputs => ({ detailTiles: new Set(detail), hidden, boatIds, boatTiles, gate: null });
  const first = grouper.group([a, b, c], inputs(['n1-0']));
  const again = grouper.group([a, b, c], inputs(['n1-0']));
  assert.equal(grouper.lastRegrouped, 0);
  for (const [k, l] of first.groups) assert.equal(again.groups.get(k), l, `${k} kept its array`);
  const moved = grouper.group([a, b, c], inputs(['n2-0']));
  assert.equal(grouper.lastRegrouped, 0, "a moved detail block regroups no tile");
  const added = grouper.group([a, b, c, tile(3, 50)], inputs(['n2-0']));
  assert.equal(grouper.lastRegrouped, 1, 'a new tile regroups itself only');
  assert.equal(added.groups.get('coarse:0'), moved.groups.get('coarse:0'), 'a coarse group the new tile does not touch keeps its array');
});

test('changedBySegments matches the feature-set difference', () => {
  const s1 = [{ i: 1 }, { i: 2 }], s2 = [{ i: 3 }], s3 = [{ i: 4 }, { i: 5 }];
  const s2b = [s2[0], { i: 6 }]; // a re-styled tile keeping one feature object
  const prev = joinSegments([s1, s2]), next = joinSegments([s1, s2b, s3]);
  const got = changedBySegments(prev, next)!;
  const before = new Set(prev), after = new Set(next);
  const want = [...next.filter(f => !before.has(f)), ...prev.filter(f => !after.has(f))];
  assert.deepEqual(got, want);
  assert.equal(changedBySegments([...prev], next), null, 'an untagged list has no segments');
});

test('segmentsOf rejects a tag that no longer adds up', () => {
  const flat = withSegments([1, 2, 3], [[1, 2], [3]]);
  assert.equal(segmentsOf(flat)!.length, 2);
  flat.push(4);
  assert.equal(segmentsOf(flat), null);
  assert.equal(Object.keys(flat).length, 4, 'the tag is not enumerable');
});

test('BuildingTileCache.segments concatenate to the collection', () => {
  const f = (id: string): BuildingFeature => ({ type: 'Feature', properties: { id }, geometry: null });
  const cache = new BuildingTileCache();
  cache.adopt('14/2/1', [f('c'), f('d')]); cache.adopt('14/1/1', [f('a')]); cache.adopt('14/3/1', [f('e')]);
  const ids = (l: readonly BuildingFeature[]) => l.map(x => x.properties.id).join(',');
  assert.equal(ids(cache.segments().flat()), ids(cache.collection().features));
  const before = cache.segments();
  assert.equal(cache.segments(), before, 'memoised until the tiles change');
  cache.drop('14/2/1');
  assert.equal(ids(cache.segments().flat()), 'a,e');
});
