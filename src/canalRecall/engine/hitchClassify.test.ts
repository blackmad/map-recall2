// Every hitch class from synthetic evidence (spec §1), the snapped counts and cadence breaks (§5), afterStepMs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyHitches, snapHold, type HitchEvidence, type Mark, type RafRow } from './hitchClassify';
import { HR_FLAG, PH } from './hitchRecorder';

const P = 1000 / 120;
const RIDE = HR_FLAG.riding;
const ph = (submit = 2, game = 2, sync = 0) => { const a = [0, 0, 0, 0, 0, 0, 0, 0]; a[PH.submit] = submit; a[PH.game] = game; a[PH.sync] = sync; return a; };
const drawnRow = (t: number, o: Partial<RafRow> = {}): RafRow => ({ t, lag: 0.3, cpu: 5, flags: HR_FLAG.drawn | RIDE, ph: ph(), ...o });
const skipRow = (t: number, o: Partial<RafRow> = {}): RafRow => ({ t, lag: 0.2, cpu: 0.05, flags: HR_FLAG.capSkip | RIDE, ...o });

/**
 * A 60-on-120 ride (drawn every other rAF) of 4 s with one long drawn interval of `slots` periods after the drawn row at
 * 2 s. `between`: 'cadence' keeps a cap-skip row every period inside it, 'gap' leaves none (the browser issued no frame).
 */
function ride(slots: number, opts: { between?: 'cadence' | 'gap'; a?: Partial<RafRow>; b?: Partial<RafRow>; marks?: (s: number) => Mark[]; extra?: (s: number, e: number) => Partial<HitchEvidence>; noLag?: boolean } = {}): HitchEvidence {
  const rows: RafRow[] = [];
  let t = 0;
  const at = 240; // rAF index of the slow frame's start (2 s)
  for (let i = 0; i < at; i++) { rows.push(i % 2 === 0 ? drawnRow(t) : skipRow(t)); t += P; }
  const s = t;
  rows.push(drawnRow(s, opts.a));
  if ((opts.between ?? 'cadence') === 'cadence') for (let k = 1; k < slots; k++) rows.push(skipRow(s + k * P));
  t = s + slots * P;
  const e = t;
  rows.push(drawnRow(e, opts.b));
  t += P;
  for (let i = 1; i < 240; i++) { rows.push(i % 2 === 0 ? drawnRow(t) : skipRow(t)); t += P; }
  if (opts.noLag) for (const r of rows) delete r.lag;
  return { t0: 0, rafs: rows, marks: opts.marks?.(s) ?? [], ...(opts.extra?.(s, e) ?? {}) };
}
const only = (ev: HitchEvidence) => { const s = classifyHitches(ev); assert.equal(s.hitches, 1, JSON.stringify(s.hitchList)); return s.hitchList[0]; };

test('a steady 60-on-120 ride: no hitches, no cadence breaks, n* = 2', () => {
  const s = classifyHitches(ride(2));
  assert.equal(s.hitches, 0); assert.equal(s.nStar, 2); assert.equal(s.cadenceBreaks, 0); assert.ok(Math.abs(s.period - P) < 0.01);
  assert.equal(s.slotOverruns, 0);
});

test('pause: over 1 s is counted apart, never a hitch', () => {
  const s = classifyHitches(ride(150, { between: 'gap' }));
  assert.equal(s.hitches, 0); assert.equal(s.pauses, 1);
});
test('step', () => assert.equal(only(ride(4, { marks: s => [{ t: s + 1, ms: 12, kind: 'notch-step', id: '3->2' }] })).class, 'step'));
test('compile needs a program delta and submit time', () => {
  assert.equal(only(ride(4, { a: { dProg: 1, ph: ph(12) } })).class, 'compile');
  assert.notEqual(only(ride(4, { a: { dProg: 1, cpu: 14, ph: ph(1, 12) } })).class, 'compile');
});
test('gc: trace, precise heap, and the canary proxy', () => {
  assert.equal(only(ride(4, { extra: s => ({ trace: [{ t: s + 2, ms: 20, name: 'MajorGC', where: 'main' }] }) })).class, 'gc');
  assert.equal(only(ride(4, { extra: (s, e) => ({ heapPrecise: true, heap: [{ t: s - 100, mb: 500 }, { t: e + 100, mb: 480 }] }) })).basis, 'trace');
  const h = only(ride(4, { b: { lag: 20 }, extra: s => ({ canary: [s + 5] }) }));
  assert.equal(h.class, 'gc'); assert.equal(h.basis, 'proxy');
});
test('arrival <kind>, and arrival upload:<kind>', () => {
  const h = only(ride(4, { marks: s => [{ t: s + 6, ms: 15, kind: 'chunk-install', id: 'ruysch-1', where: 0 }] }));
  assert.equal(h.class, 'arrival'); assert.equal(h.detail, 'chunk-install ruysch-1'); assert.equal(h.parts.arrival['chunk-install'], 15);
  const u = only(ride(4, { a: { ph: ph(15), upKB: 2048 }, marks: s => [{ t: s + 1, ms: 0.3, kind: 'baked-install', bytes: 2 << 20 }] }));
  assert.equal(u.class, 'arrival'); assert.match(u.detail, /^upload:baked-install/);
});
test('stacked: no kind alone reaches 0.3 I, two together reach 0.4 I', () => {
  const h = only(ride(4, { marks: s => [{ t: s + 5, ms: 8, kind: 'ground-slice' }, { t: s + 14, ms: 7, kind: 'bases-buildings' }] }));
  assert.equal(h.class, 'stacked'); assert.match(h.detail, /ground-slice 8 \+ bases-buildings 7/);
});
test('gpu submit', () => assert.equal(only(ride(4, { a: { cpu: 22, ph: ph(20) } })).class, 'gpu submit'));
test('frame <slot> names the top slot (world sync inside game frame)', () => {
  const h = only(ride(4, { a: { cpu: 20, ph: ph(2, 15, 12) } }));
  assert.equal(h.class, 'frame'); assert.equal(h.detail, 'world sync');
});
test('script <fn>: a LoAF script outside our frame callback, I ≥ 50', () => {
  const h = only(ride(6, { extra: s => ({ loaf: [{ t: s + 1, ms: 52, blocking: 20, scripts: [{ ms: 20, fn: 'onMessage worker-host.js', inv: 'event-listener' }, { ms: 30, fn: 'frame game.js', inv: 'user-callback', invoker: 'FrameRequestCallback' }] }] }) }));
  assert.equal(h.class, 'script'); assert.equal(h.detail, 'onMessage worker-host.js');
});
test('gpu present: a stamp gap, prompt callbacks, little accounted time', () => {
  const h = only(ride(3, { between: 'gap' }));
  assert.equal(h.class, 'gpu present');
});
test('pacing: stamps on cadence, nothing busy, a slot skipped', () => {
  const h = only(ride(3));
  assert.equal(h.class, 'pacing'); assert.equal(h.detail, '2 skipped slots');
});
test('busy: large entry lag, nobody named', () => assert.equal(only(ride(4, { b: { lag: 20 } })).class, 'busy'));
test('unknown: no lag evidence, nothing named', () => assert.equal(only(ride(3, { noLag: true })).class, 'unknown'));

test('afterStepMs: a governor step in the 1.5 s before', () => {
  const h = only(ride(4, { b: { lag: 20 }, marks: s => [{ t: s - 1000, ms: 1, kind: 'notch-step' }] }));
  assert.equal(h.class, 'busy'); assert.equal(h.afterStepMs, 1000);
});

test('snapped holds: a one-period slip counts whatever the jitter; cadence breaks see the catch-up', () => {
  assert.equal(snapHold(24.9, P), 25); assert.ok(Math.abs(snapHold(25.1, P) - 25) < 1e-9);
  const ev = ride(3);
  // jitter the slow row's stamp by ±0.2 ms: still one hold of 3 periods
  for (const d of [-0.2, 0.2]) {
    const j = structuredClone(ev); const i = j.rafs.findIndex(r => r.t > 2000 && (r.flags! & HR_FLAG.drawn) && r.t - 2000 > 2 * P);
    j.rafs[i].t += d;
    const s = classifyHitches(j); assert.equal(s.counts.h25, 1); assert.equal(s.counts.h34, 0);
  }
  // 3 slots then the 1-slot catch-up: two breaks
  const rows = ride(2).rafs; const k = rows.findIndex(r => r.t > 2000 && (r.flags! & HR_FLAG.drawn));
  rows[k].t += P; rows[k + 1].flags = HR_FLAG.capSkip | RIDE;
  const c = classifyHitches({ t0: 0, rafs: rows, marks: [] });
  assert.ok(c.cadenceBreaks >= 1);
  assert.equal(classifyHitches({ t0: 0, rafs: rows.map(r => ({ ...r, t: r.t })), marks: [] }).counts.h25, 1);
});

test('the summary ranks classes by ms and keeps kinds over long frames and over everything', () => {
  const ev = ride(6, { marks: s => [{ t: s + 6, ms: 30, kind: 'tree-rebuild' }, { t: 100, ms: 3, kind: 'ribbon-rebuild' }] });
  const s = classifyHitches(ev);
  assert.equal(s.byClass[0].class, 'arrival');
  assert.equal(s.byKindLong['tree-rebuild'], 30); assert.equal(s.byKindAll['ribbon-rebuild'], 3);
  assert.equal(classifyHitches(ride(6, { marks: () => [{ t: 100, ms: 3, kind: 'label-place' }] })).byKindAll['label-place'], undefined, 'label placement is frame work, not an arrival');
  assert.equal(s.namedMs, s.longMs);
});

test('the learned period is the lowest interval cluster, not the median of a loaded stream', async () => {
  const { learnPeriod } = await import('./hitchClassify');
  const P120 = 1000 / 120;
  // 70 % of intervals at 2-3 periods (loaded), 30 % single-period cap skips: the median would read 2P.
  const rows: RafRow[] = []; let t = 0;
  for (let i = 0; i < 1000; i++) { t += (i % 10 < 3 ? 1 : i % 2 ? 2 : 3) * P120 + (i % 7 - 3) * 0.05; rows.push({ t }); }
  assert.ok(Math.abs(learnPeriod(rows) - P120) < 1e-9);
  assert.ok(Math.abs(learnPeriod(Array.from({ length: 100 }, (_, i) => ({ t: i * 16.7 }))) - 1000 / 60) < 1e-9);
});
