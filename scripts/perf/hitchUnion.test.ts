// decode-hitch-dump.ts --union (hitchUnion.ts): dumps grouped by page load, rAF rows de-duplicated by stamp, windows classified alone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { HitchEvidence, RafRow } from '../../src/canalRecall/engine/hitchClassify.ts';
import { classifyHitches } from '../../src/canalRecall/engine/hitchClassify.ts';
import { loadOriginOf, mergeEvidence, unionByLoad, windowsOf } from './hitchUnion.ts';

const P = 1000 / 120;
/** Drawn rows at 120 Hz from `a` to `b` ms, with one 50 ms frame ending at `slowAt`. */
function rows(a: number, b: number, slowAt: number | null): RafRow[] {
  const out: RafRow[] = [];
  for (let t = a; t <= b; t += P) {
    if (slowAt != null && t > slowAt - 50 && t < slowAt) continue;
    out.push({ t: Math.round(t * 1000) / 1000, lag: 0.3, cpu: 3, flags: 33 });
  }
  return out;
}
const ev = (r: RafRow[]): HitchEvidence => ({ t0: r[0].t, period: P, rafs: r, marks: [{ t: r[5].t, ms: 3, kind: 'tree-rebuild', id: 'view' }], loaf: [], canary: [], heap: [], keys: [] });

test('two dumps of one load are de-duplicated; a second load with overlapping stamps stays apart', () => {
  const a1 = rows(10_000, 20_000, 15_000), a2 = rows(14_000, 24_000, 15_000), b = rows(12_000, 22_000, 18_000);
  const load1 = 1_800_000_000_000, load2 = load1 + 7 * 60_000;
  const inputs = [
    { label: 'a1', header: { end: 20_000, wall: load1 + 20_000 }, evidence: ev(a1) },
    // No header wall: the dev server's `at` (passed as wall), one second late.
    { label: 'a2', header: { end: 24_000 }, evidence: ev(a2), wall: load1 + 25_000 },
    { label: 'b', header: { loadWall: load2, end: 22_000 }, evidence: ev(b) },
  ];
  assert.equal(loadOriginOf(inputs[1]), load1 + 1000);
  const loads = unionByLoad(inputs);
  assert.equal(loads.length, 2);
  const [l1, l2] = loads;
  assert.deepEqual(l1.labels, ['a1', 'a2']); assert.deepEqual(l2.labels, ['b']);
  // The 15 s hitch is in both dumps of load 1 and counts once; the union spans 10-24 s without duplicate stamps.
  const stamps = l1.evidence.rafs.map(r => r.t);
  assert.equal(new Set(stamps).size, stamps.length);
  assert.equal(stamps.length, mergeEvidence([ev(a1), ev(a2)]).rafs.length);
  assert.equal(l1.summary.counts.h50, 1);
  assert.equal(l1.summary.counts.h50, classifyHitches(ev(a1)).counts.h50);
  assert.equal(l1.evidence.marks.length, 2, 'marks at different stamps are both kept');
  assert.equal(l2.summary.counts.h50, 1);
});

test('a gap in the stamps splits the load into windows, each classified alone (the gap is not a frame)', () => {
  const e = ev([...rows(1000, 6000, null), ...rows(60_000, 65_000, 62_000)]);
  const w = windowsOf(e);
  assert.equal(w.length, 2);
  const [l] = unionByLoad([{ label: 'x', header: { loadWall: 1, end: 65_000 }, evidence: e }]);
  assert.equal(l.windows.length, 2);
  assert.equal(l.summary.counts.h50, 1, 'the 54 s gap between windows is not counted');
  assert.equal(l.summary.counts.h100, 0);
  assert.ok(l.summary.minutes > 0.15 && l.summary.minutes < 0.18, String(l.summary.minutes));
});

test('the union takes the machine reading once over the load\'s windows, pressure and steal de-duplicated by stamp', () => {
  const a1 = rows(10_000, 20_000, null), a2 = rows(14_000, 24_000, null);
  const load = 1_800_000_000_000;
  const pressure = [{ t: 9_000, state: 'nominal' }, { t: 17_000, state: 'serious' }];
  const steal = (a: number, b: number) => Array.from({ length: (b - a) / 1000 }, (_, i) => ({ t: a + 1000 * (i + 1), med: 2, max: 5, n: 4 }));
  const info = { cores: 12, pressureStatus: 'observing' };
  const loads = unionByLoad([
    { label: 'a1', header: { loadWall: load, end: 20_000 }, evidence: { ...ev(a1), pressure, steal: steal(10_000, 20_000), machineInfo: info } },
    { label: 'a2', header: { loadWall: load, end: 24_000 }, evidence: { ...ev(a2), pressure: pressure.slice(1), steal: steal(14_000, 24_000), machineInfo: info } },
  ]);
  assert.equal(loads.length, 1);
  const m = loads[0].summary.machine!;
  assert.equal(loads[0].evidence.pressure!.length, 2);
  assert.equal(m.steal!.seconds, 14);
  assert.equal(m.pressureWorst, 'serious');
  assert.ok(Math.abs(m.pressure!.nominal - 0.5) < 0.01 && Math.abs(m.pressure!.serious - 0.5) < 0.01, JSON.stringify(m.pressure));
});
