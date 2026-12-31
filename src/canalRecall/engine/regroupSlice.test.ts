import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ORIGIN, type Feature } from '../threeBuildingFeatures.js';
import { ThreeBuildings } from '../threeBuildingsBrowser.js';
import { joinSegments } from '../segmentedGrouping.js';

// `?loadSlice=regroup` (lane regroup-slice 2026-12-01): a facade regroup's diff, context index and per-group
// neighbours run in slices after the call. Once the slices are done the groups, every group's context and the
// rebuild queue equal the one-call path's, across tile flushes, a detail move, the baked gate applying (the whole-set
// regroup) and a call that lands while the previous call's slices are still running.

const kx = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
const ll = (x: number, y: number): [number, number] => [ORIGIN.lng + x / kx, ORIGIN.lat + y / 110540];
const box = (id: string, x: number, y: number): Feature => ({
  type: 'Feature', properties: { id, height: 12 },
  geometry: { type: 'Polygon', coordinates: [[ll(x, y), ll(x + 8, y), ll(x + 8, y + 10), ll(x, y + 10), ll(x, y)]] },
} as unknown as Feature);

/** Terraces across z14 tile edges (each house shares walls with its row neighbours), one list per band of rows. */
function bands(from: number, to: number): Feature[][] {
  const out: Feature[][] = [];
  for (let j = from; j < to; j++) {
    const band: Feature[] = [];
    for (let i = 0; i < 300; i++) band.push(box(`way/${i}-${j}`, i * 8 - 1200, j * 120 - 900));
    out.push(band);
  }
  return out;
}

function fresh(sliced: boolean, covered: Set<string>): any {
  const map = { getZoom: () => 17, triggerRepaint() {}, getCanvas: () => ({}) } as never;
  const tb = new ThreeBuildings(map, {} as never, 'photo', { detail: 'full' }) as any;
  tb.pump = () => {};
  tb.regroupSliced = sliced;
  tb.scheduleRegroup = () => {}; // the test drives the slices
  tb.bakedGate = { plan() {}, covers: (cell: string) => covered.has(cell) };
  return tb;
}
const ids = (l: readonly Feature[]) => l.map(f => f.properties.id).join(',');
const snap = (tb: any) => ({
  groups: [...tb.sourceGroups].map(([k, l]: [string, Feature[]]) => `${k}=${ids(l)}`),
  contexts: [...tb.sourceGroups.keys()].map((k: string) => `${k}:${ids(tb.contextGroups.get(k) ?? [])}`),
  pending: [...tb.pending.keys()].sort(),
});
/** Run the sliced job to its end in tiny slices; the number of slices. */
function drain(tb: any): number {
  let n = 0;
  while (tb.coverageRegroup) { tb.stepCoverage(0); n++; assert.ok(n < 100000, 'the grouping ahead ends'); }
  while (tb.regroupJob) { tb.stepRegroup(0); n++; assert.ok(n < 100000, 'the job ends'); }
  return n;
}

test('sliced regroup ends on the one-call groups, contexts and rebuild queue', () => {
  const covered = new Set<string>();
  const one = fresh(false, covered), sliced = fresh(true, covered);
  let segs = bands(0, 12);
  const both = (label: string, act: (tb: any) => void, interrupt?: (tb: any) => void, steps = 2) => {
    act(one);
    act(sliced);
    if (interrupt) { for (let i = 0; i < steps; i++) sliced.stepRegroup(0); interrupt(one); interrupt(sliced); }
    const slices = drain(sliced);
    assert.deepEqual(snap(sliced), snap(one), label);
    return slices;
  };
  const slices = both('first list', tb => tb.setFeatures(joinSegments(segs)));
  assert.ok(slices > 3, `took ${slices} slices`);
  assert.ok(snap(one).contexts.some(c => /:way/.test(c)), 'party walls make contexts');
  for (const tb of [one, sliced]) tb.pending.clear?.() ?? [...tb.pending.keys()].forEach((k: string) => tb.pending.delete?.(k));
  const centre = ll(0, 0);
  both('detail centre', tb => tb.setDetailCentre(...centre));
  segs = segs.slice(2).concat(bands(12, 14));
  both('tile flush', tb => tb.setFeatures(joinSegments(segs)));
  // The baked gate applies: every cell the residents touch is covered at once (the whole-set regroup).
  const cells = new Set<string>();
  for (const f of one.lastFeatures) { const c = one.groupOf(f).cell; if (c) cells.add(c); }
  both('gate applies', tb => { if (tb === one) for (const c of cells) covered.add(c); tb.setFeatures(tb.lastFeatures); });
  // The baked tier's coverage change through its host (bakedCoarseHost().regroup): the tiles grouped ahead, then the call.
  const half = [...cells].filter((_, i) => i % 2 === 0);
  both('coverage changes', tb => { if (tb === one) for (const c of half) covered.delete(c); tb.regroupCoverage(); });
  both('gate lifts', tb => { if (tb === one) for (const c of cells) covered.delete(c); tb.setFeatures(tb.lastFeatures); });
  // A flush lands while the previous call's slices are still running.
  // The first call takes away one house another group has as a party-wall neighbour (that group's own list stays the
  // same), the second adds bands elsewhere: the groups the first call's slices had not reached must still see it.
  const gone = [...one.contextGroups.values()].find((c: Feature[]) => c.length)![0];
  const a = segs.map(s => s.includes(gone) ? s.filter(f => f !== gone) : s), b = a.concat(bands(20, 22));
  both('interrupted', tb => tb.setFeatures(joinSegments(a)), tb => tb.setFeatures(joinSegments(b)));
  // Again before the first slice has even diffed: the owed diff is carried instead of its changes.
  const gone2 = [...one.contextGroups.values()].find((c: Feature[]) => c.length)![0];
  const c = b.map(s => s.includes(gone2) ? s.filter(f => f !== gone2) : s), d = c.concat(bands(24, 25));
  both('interrupted before the diff', tb => tb.setFeatures(joinSegments(c)), tb => tb.setFeatures(joinSegments(d)), 0);
});

test('the settle hold counts an unfinished regroup and hurrying finishes it', () => {
  const tb = fresh(true, new Set());
  tb.visible = true;
  tb.setFeatures(joinSegments(bands(0, 6)));
  assert.ok(tb.regroupJob, 'sliced work is left after the call');
  assert.ok(tb.loadingCount >= 1);
  tb.hurryAtlas();
  assert.equal(tb.regroupJob, null);
});

test('the incremental resident cells equal the whole-set cells the gate plans from', async () => {
  const { SegmentedGrouper } = await import('../segmentedGrouping.js');
  type F = { id: string; cell: string };
  const info = (f: F) => ({ id: f.id, kit: false, tile: 't', coarse: 'c', near: 'n', nearKey: 'near:n', extrasKey: 'extras:n', cell: f.cell });
  const seg = (k: number) => Array.from({ length: 20 }, (_, i) => ({ id: `${k}-${i}`, cell: `c${(k * 7 + i) % 30}` }));
  const planned: string[][] = [[], []];
  const run = (incremental: boolean, slot: number) => {
    const g = new SegmentedGrouper<F>(info, 'kit', 'boat:', [], incremental);
    const gate = { plan: (cells: ReadonlySet<string>) => planned[slot].push([...cells].sort().join(',')), covers: (c: string) => c < 'c2' };
    const segs = [seg(0), seg(1), seg(2), seg(3)];
    const inputs = { detailTiles: new Set<string>(), hidden: new Set(['0-3']), boatIds: new Set<string>(), boatTiles: new Set<string>(), gate };
    for (const list of [segs, segs.slice(1), segs.slice(1).concat([seg(4)]), [segs[2]], segs]) g.group(list, inputs);
  };
  run(false, 0); run(true, 1);
  assert.deepEqual(planned[1], planned[0]);
});

test('grouped ahead against the previewed plan, the call that plans regroups no tile and equals the one-call path', () => {
  const covered = new Set<string>();
  const one = fresh(false, covered), sliced = fresh(true, covered);
  const segs = bands(0, 8);
  for (const tb of [one, sliced]) tb.setFeatures(joinSegments(segs));
  drain(sliced);
  // The next plan covers every other cell; the preview says so before it happens.
  const cells = new Set<string>();
  for (const f of one.lastFeatures) { const c = one.groupOf(f).cell; if (c) cells.add(c); }
  const future = new Set([...cells].filter((_, i) => i % 2 === 0));
  const planGate = (tb: any) => { tb.bakedGate = { plan() { for (const c of future) covered.add(c); }, covers: (c: string) => covered.has(c), previewCovers: () => (c: string) => future.has(c) }; };
  planGate(one); planGate(sliced);
  const next = joinSegments(segs.slice(0, -1).concat(bands(30, 31)));
  while (!sliced.warmFeatures(next, 0)) { /* slices */ }
  for (const tb of [one, sliced]) tb.setFeatures(next);
  assert.equal(sliced.grouper.lastRegrouped, 0, 'every tile was grouped ahead for the planned coverage');
  assert.ok(one.grouper.lastRegrouped > 3);
  drain(sliced);
  assert.deepEqual(snap(sliced), snap(one));
});

test('hurryAtlas lease expires once settle polling stops, restoring sliced detail regroups during rides', async () => {
  const { uploadCoordinator, resetUploadCoordinatorForTests, UploadCoordinator } = await import('./uploadCoordinator.js');
  const coord = new UploadCoordinator({ enabled: true });
  coord.beginFrame(false); // uncovered active ride frame
  resetUploadCoordinatorForTests(coord);
  const realNow = performance.now.bind(performance);
  let clock = 10_000;
  performance.now = () => clock;
  try {
    const tb = fresh(true, new Set());
    tb.setFeatures(joinSegments(bands(0, 6)));
    drain(tb);
    // Simulate a distant pending tile outside SETTLE_FACADE_RING_M while settleChecks polls hurryAtlas().
    tb.pending.push('coarse:far', () => {});
    tb.hurryAtlas();
    assert.equal(tb.hurriedNow(), true, 'hurried while settle hold polls');

    // Once the start hold lifts, hurryAtlas() stops being polled even though the far tile is still pending.
    clock += 350;
    assert.equal(uploadCoordinator().hurried(), false);
    assert.equal(tb.hurriedNow(), false, 'lease expires so active riding is not stuck hurried');

    tb.setDetailCentre(...ll(0, 0));
    assert.ok(tb.regroupJob, 'detail-regroup runs sliced across frames instead of synchronously');
    drain(tb);
  } finally {
    performance.now = realNow;
    resetUploadCoordinatorForTests();
  }
});
