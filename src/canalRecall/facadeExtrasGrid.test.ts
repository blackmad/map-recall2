import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ExtraSink, EXTRA_BUDGET, brickBalconySpots, WALL_COMPONENTS, buildingWallExtras, extraUsage, grilleSpans, julietSpans, railBars, type ExtraContext } from './facadeExtras.js';
import { windowSpans } from './facadeOrnaments.js';

// Lane shop-small-fixes-20261211, cluster R8 (`?extrasGrid=1`). Named regressions:
//  - 31ab9a46 (David's ride 2026-12-11, Bilderdijkstraat above Swapfiets, 52.37026 4.87076): "grates offset from windows":
//    the French-balcony railings were drawn at a fixed 1.2 m on the bay grid, not on the described row's own windows.
//  - fc012d2b (Brederodestraat, 52.36196 4.86706): "grates not lining up": window grilles were dice (p 0.15), five bars
//    at a fixed 0.22 m pitch from base + 0.8 to 2.4 m on the first upper storey's x, whatever the ground window was.
const G = globalThis as Record<string, unknown>;
const withFlag = <T>(on: boolean, f: () => T): T => { const prev = G.__canalRecallExtrasGrid; G.__canalRecallExtrasGrid = on; try { return f(); } finally { G.__canalRecallExtrasGrid = prev; } };

const wall = (over: Partial<ExtraContext> = {}): ExtraContext => ({
  id: 'NL.IMBAG.Pand.test', style: 'c19', period: 'c19', wallKey: 'w0', f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 7.5 }, base: 0, top: 16,
  layout: { bays: 3, bayWidthM: 2.5, groundM: 3.8, storeys: 4, storeyM: 3, doorBays: [0] },
  wallHex: '#8a5a3c', accentHex: '#ffffff', groundLevel: true, streetSide: true, ...over,
});
const drawn = (c: ExtraContext, on: boolean) => withFlag(on, () => {
  const sink = new ExtraSink(EXTRA_BUDGET.building), ids: string[] = [], prev = extraUsage.record;
  try { extraUsage.record = (_c, u) => { ids.push(...u); }; buildingWallExtras([c], sink); } finally { extraUsage.record = prev; }
  return { ids, tris: JSON.stringify(sink.tris) };
});

test('extrasGrid: window grilles are never dice with the flag, dice as before without', () => {
  const comp = WALL_COMPONENTS.find(c => c.id === 'window-grilles')!;
  assert.equal(withFlag(false, () => comp.p), 0.15);
  assert.equal(withFlag(true, () => comp.p), 0);
  let before = 0, after = 0;
  for (let i = 0; i < 400; i++) {
    const c = wall({ id: `NL.IMBAG.Pand.s${i}`, wallKey: `s${i}` });
    if (drawn(c, false).ids.includes('window-grilles')) before++;
    if (drawn(c, true).ids.includes('window-grilles')) after++;
  }
  assert.ok(before > 10, `the old dice drew grilles on ${before} of 400`);
  assert.equal(after, 0);
});

test('extrasGrid (fc012d2b): a stated grille covers each ground window, bars inside its width and from sill to head', () => {
  const c = wall({ registerForce: ['window-grilles'] });
  const spans = grilleSpans(c), ground = windowSpans(c, -1);
  assert.deepEqual(spans.map(s => s.x), ground.map(w => w.x));
  const sink = new ExtraSink(EXTRA_BUDGET.building);
  withFlag(true, () => WALL_COMPONENTS.find(k => k.id === 'window-grilles')!.build(c, sink, 0));
  assert.ok(sink.tris.length > 0);
  for (const t of sink.tris) for (const p of t.p) {
    const inSome = spans.some(w => p[0] >= w.x - w.hw - 1e-6 && p[0] <= w.x + w.hw + 1e-6 && p[2] >= w.z0 - 1e-6 && p[2] <= w.z1 + 1e-6);
    assert.ok(inSome, `bar vertex ${p.map(v => v.toFixed(2))} outside every ground window`);
  }
});

test('extrasGrid (31ab9a46): French-balcony railings centre on the described row\'s own windows of that storey', () => {
  const windows = [{ x0: 0.55, x1: 1.65, z0: 7.6, z1: 9.6, storey: 2 }, { x0: 3.2, x1: 4.3, z0: 7.6, z1: 9.6, storey: 2 }, { x0: 5.9, x1: 7.0, z0: 7.6, z1: 9.6, storey: 2 }, { x0: 0.55, x1: 1.65, z0: 4.6, z1: 6.6, storey: 1 }];
  const c = wall({ rowDress: { windows } });
  const spans = julietSpans(c);
  assert.deepEqual(spans.map(s => +s.x.toFixed(3)), [1.1, 3.75, 6.45]);
  for (const s of spans) assert.ok(Math.abs(s.hw - 0.63) < 1e-9);
  // No record boxes: the bay grid's second upper storey.
  assert.deepEqual(julietSpans(wall()).map(s => s.x), windowSpans(wall(), 1).slice(0, 4).map(w => w.x));
});

test('railBars: evenly spread, ends 6 cm in, at least two', () => {
  assert.deepEqual(railBars(0.6, 0.33).map(v => +v.toFixed(3)), [-0.54, -0.18, 0.18, 0.54]);
  assert.equal(railBars(0.05).length, 2);
});

// Named regression, note 31ab9a46 (Bilderdijkstraat, pand 157141, the Swapfiets row): the iron balconies stood up to half
// a bay off their windows. The wall's cells are painted on the run's grid; the extras re-gridded each edge on its own.
test('extrasGrid: an edge keeps the run grid its cells are painted on (bay centres on the run grid, no seam doubles)', async () => {
  const { layoutRun, edgeLayout } = await import('./facadeLayout.js');
  const lens = [4.3, 6.2, 3.1];
  const run = layoutRun('c19', lens, 16, 7, true)!;
  const bw = run.bayWidthM, runCentres = Array.from({ length: run.bays }, (_, i) => (i + 0.5) * bw);
  const drawn: number[] = [];
  lens.forEach((len, k) => {
    const l = edgeLayout(run, k, len, true), s = run.edgeStartM[k];
    assert.ok(Math.abs(l.bayWidthM - bw) < 1e-9);
    for (let i = 0; i < l.bays; i++) drawn.push(s + (l.gridStartM ?? 0) + (i + 0.5) * l.bayWidthM);
    // Off: the edge's own grid, exactly as before.
    const old = edgeLayout(run, k, len);
    assert.equal(old.gridStartM, undefined);
  });
  assert.deepEqual(drawn.map(x => x.toFixed(6)), runCentres.map(x => x.toFixed(6)), 'every run bay once, at its painted centre');
  // A single-edge run: the run grid is the edge grid (identical layouts).
  const one = layoutRun('c19', [9.4], 16, 7, true)!;
  const a = edgeLayout(one, 0, 9.4, true), b = edgeLayout(one, 0, 9.4);
  assert.equal(a.bays, b.bays); assert.ok(Math.abs(a.bayWidthM - b.bayWidthM) < 1e-9); assert.equal(a.gridStartM, 0);
});

// Lane shops-ride-review-20261211, cause 8 of the 12-11 triage (extrasGrid now on by default).
test('extrasGrid is on by default; ?extrasGrid=0 / EXTRAS_GRID=0 turn it off', async () => {
  const { extrasGridOn } = await import('./shopFixFlags.js');
  const prev = G.__canalRecallExtrasGrid;
  try { delete G.__canalRecallExtrasGrid; assert.equal(extrasGridOn(), process.env.EXTRAS_GRID !== '0'); } finally { G.__canalRecallExtrasGrid = prev; }
});

// Named regression, note 2d036e59 (Eerste Helmersstraat, pand 0363100012160110, 52.36296 4.87371): "why gate in front of
// door?": the light-well railing stood on the first floor's last window axis, which on that wall is the door bay's.
test('extrasGrid (2d036e59): the basement railing is never dice; a stated one stands before a ground window clear of every door, as wide as it', async () => {
  const comp = WALL_COMPONENTS.find(k => k.id === 'basement-well')!;
  assert.equal(withFlag(false, () => comp.p), 0.25);
  assert.equal(withFlag(true, () => comp.p), 0);
  const { basementWellSpan } = await import('./facadeExtras.js');
  const { doorSpans } = await import('./facadeOrnaments.js');
  const oneBay = wall({ f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 2.5 }, layout: { bays: 1, bayWidthM: 2.5, groundM: 3.8, storeys: 4, storeyM: 3, doorBays: [0] } });
  assert.equal(basementWellSpan(oneBay), null, 'a one-bay house whose only ground bay is the door: no well');
  const c = wall({ layout: { bays: 3, bayWidthM: 2.5, groundM: 3.8, storeys: 4, storeyM: 3, doorBays: [2] } });
  const w = basementWellSpan(c)!, d = doorSpans(c)[0];
  assert.ok(w.x + w.hw < d.x - d.hw - 0.3 + 1e-9, 'clear of the door');
  const sink = new ExtraSink(EXTRA_BUDGET.building);
  withFlag(true, () => WALL_COMPONENTS.find(k => k.id === 'basement-well')!.build(c, sink, 0));
  for (const t of sink.tris) for (const p of t.p) assert.ok(p[0] <= d.x - d.hw - 0.3 + 1e-6, `railing vertex at ${p[0].toFixed(2)} m reaches the door`);
  const old = new ExtraSink(EXTRA_BUDGET.building);
  withFlag(false, () => WALL_COMPONENTS.find(k => k.id === 'basement-well')!.build(c, old, 0));
  assert.ok(old.tris.some(t => t.p.some(p => p[0] > d.x - d.hw)), 'before: across the door');
});

// Named regression, note b7d3702a (Overtoom, pand 0363100012156981): an upper flower box hung across the middle of a
// tall window: a fixed box 0.85 m over the floor whatever the window's sill.
test('extrasGrid (b7d3702a): an upper flower box sits under its own window\'s sill, as wide as it; none before near-floor glass', async () => {
  const { upperFlowerBoxes } = await import('./facadeExtras.js');
  const c = wall();
  const ws = windowSpans(c, 0).slice(0, 4), floor = c.base + c.layout.groundM;
  const sink = new ExtraSink(EXTRA_BUDGET.building);
  upperFlowerBoxes(c, sink, 0.3);
  const kept = ws.filter(w => w.z0 >= floor + 0.35 && w.hw >= 0.25);
  assert.ok(sink.tris.length > 0 || !kept.length);
  for (const t of sink.tris) for (const p of t.p) {
    const under = kept.some(w => p[0] >= w.x - w.hw - 0.04 - 1e-6 && p[0] <= w.x + w.hw + 0.04 + 1e-6 && p[2] >= w.z0 - 0.25 - 1e-6 && p[2] <= w.z0 + 0.2 + 1e-6);
    assert.ok(under, `box vertex ${p.map(v => v.toFixed(2))} is not under a window sill`);
  }
});

// Named regression, note 6a5d75e4 (Overtoom 0363100012089651, the apotheek run): the blade hung at a span member's
// joined end, mid-run, in the middle of the run's word.
test('templateBladeAt (6a5d75e4): a blade keeps to a free end clear of the lettering, else none; off as before', async () => {
  const { templateBladeAt } = await import('./retailFront.js');
  assert.equal(templateBladeAt('end', 0, 6, { word: [2, 10], joinEnd: true }, null, true), 0.3, 'joined end: the free start');
  assert.equal(templateBladeAt('end', 0, 6, { word: null, joinStart: true, joinEnd: true }, null, true), null, 'both ends joined: none');
  assert.equal(templateBladeAt('end', 0, 6, undefined, [1, 5], true), 5.7, 'clear of a centred word');
  assert.equal(templateBladeAt('end', 0, 6, undefined, [0.2, 5.8], true), null, 'a board-wide word: none');
  assert.equal(templateBladeAt('end', 0, 6, { word: [2, 10], joinEnd: true }, null, false), 5.7, 'off: the old end');
});

test('a brick balcony (886a199c, Jan van Galenstraat) hangs before a window, never on bare wall or straight over a shop', () => {
  const c = wall({ style: 'school', period: 'school' }), xs = windowSpans(c, 0).map(w => w.x), spots = brickBalconySpots(c);
  assert.deepEqual(spots.map(s => s.k), [1, 2]);
  for (const s of spots) assert.ok(xs.includes(s.x));
  assert.deepEqual(brickBalconySpots(wall({ style: 'school', period: 'school', shopfront: true })).map(s => s.k), [2]);
  // a chamfered corner narrower than the parapet
  assert.deepEqual(brickBalconySpots(wall({ f: { ...c.f, len: 1.4 }, layout: { ...c.layout, bays: 1, bayWidthM: 1.4, doorBays: [] } })), []);
});
