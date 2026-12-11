import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ExtraSink, EXTRA_BUDGET, WALL_COMPONENTS, buildingWallExtras, extraUsage, grilleSpans, julietSpans, railBars, type ExtraContext } from './facadeExtras.js';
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
