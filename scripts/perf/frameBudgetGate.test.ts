import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { countsOf, evaluateFrameBudget, formatFrameGate, spreadPct, METRICS, PROFILES, type FrameBudget, type PoseResult, type Profile } from './frameBudgetGate';
import { FRAME_POSES } from './framePoses';

const real: FrameBudget = JSON.parse(fs.readFileSync(new URL('../../tests/perf/frame-budget.json', import.meta.url), 'utf8'));

/** Results equal to the measurement the ceilings were pinned from, scaled by `k` (triangles only, or every metric). */
function fromMeasured(budget: FrameBudget, k = 1, only: 'triangles' | 'all' = 'triangles'): PoseResult[] {
  const out: PoseResult[] = [];
  for (const [pose, e] of Object.entries(budget.poses)) for (const profile of PROFILES) {
    const m = e.measured?.[profile];
    if (!m) continue;
    const s = (metric: string, v: number) => (only === 'all' || metric === 'triangles' ? Math.round(v * k * 10) / 10 : v);
    const frames = Array.from({ length: budget.frames }, () => ({ triangles: Math.round(s('triangles', m.triangles)), draws: Math.round(s('draws', m.draws)) }));
    out.push({ pose, profile, settled: true, frames, programs: Math.round(s('programs', m.programs)), gpuMB: s('gpuMB', m.gpuMB) });
  }
  return out;
}

test('frame-budget.json: every pinned pose has ceilings for both profiles, every metric, at or above its measurement', () => {
  assert.equal(real.frames, 5);
  assert.ok(real.source.date && real.source.main && real.source.headroomPct > 0);
  assert.deepEqual(Object.keys(real.poses).sort(), FRAME_POSES.map(p => p.name).sort());
  for (const [pose, e] of Object.entries(real.poses)) for (const profile of PROFILES) {
    const c = e.ceilings[profile], m = e.measured?.[profile];
    assert.ok(c && m, `${pose} ${profile} has ceilings and the measurement they came from`);
    for (const metric of METRICS) {
      assert.equal(typeof c![metric], 'number', `${pose} ${profile} ${metric}`);
      assert.ok(c![metric] >= m![metric], `${pose} ${profile} ${metric}: ceiling ${c![metric]} below its own measurement ${m![metric]}`);
    }
  }
});
test('main as pinned passes the gate', () => {
  const v = evaluateFrameBudget(real, fromMeasured(real));
  assert.equal(v.exitCode, 0, formatFrameGate(v.rows));
  assert.ok(v.rows.every(r => r.status === 'ok'));
});
test('a fixture with +10 % triangles at every pose fails the gate, naming every pose and profile', () => {
  const v = evaluateFrameBudget(real, fromMeasured(real, 1.10));
  assert.equal(v.exitCode, 1);
  const over = v.rows.filter(r => r.status === 'over');
  assert.equal(over.length, Object.keys(real.poses).length * PROFILES.length);
  assert.ok(over.every(r => r.metric === 'triangles'));
  assert.match(formatFrameGate(v.rows), /FRAME BUDGET FAILED/);
});
test('+10 % at one pose only fails at that pose', () => {
  const r = fromMeasured(real);
  const one = r.find(x => x.pose === 'belt-36s' && x.profile === 'desktop')!;
  one.frames = one.frames.map(f => ({ ...f, triangles: Math.round(f.triangles * 1.1) }));
  const v = evaluateFrameBudget(real, r);
  assert.equal(v.exitCode, 1);
  assert.deepEqual(v.rows.filter(x => x.status !== 'ok').map(x => `${x.profile} ${x.pose} ${x.metric}`), ['desktop belt-36s triangles']);
});
test('draws, programs and GPU bytes over fail too', () => {
  for (const metric of ['draws', 'programs', 'gpuMB'] as const) {
    const r = fromMeasured(real);
    const one = r.find(x => x.pose === 'westerkerk' && x.profile === 'iphone')!;
    if (metric === 'draws') one.frames = one.frames.map(f => ({ ...f, draws: f.draws + 1000 }));
    else if (metric === 'programs') one.programs = (one.programs ?? 0) + 100;
    else one.gpuMB = (one.gpuMB ?? 0) + 10_000;
    const v = evaluateFrameBudget(real, r);
    assert.deepEqual(v.rows.filter(x => x.status !== 'ok').map(x => x.metric), [metric]);
  }
});
test('a pose that did not settle, was not run, drew fewer frames or disagrees between frames is not measured and fails', () => {
  const base = fromMeasured(real);
  const pick = (rs: PoseResult[]) => rs.find(x => x.pose === 'nassaukade' && x.profile === 'desktop')!;
  const cases: [string, (rs: PoseResult[]) => PoseResult[]][] = [
    ['unsettled', rs => { pick(rs).settled = false; pick(rs).unsettled = { baked: false }; return rs; }],
    ['missing', rs => rs.filter(x => x !== pick(rs))],
    ['short', rs => { pick(rs).frames = pick(rs).frames.slice(0, 2); return rs; }],
    ['spread', rs => { pick(rs).frames[0] = { ...pick(rs).frames[0], triangles: Math.round(pick(rs).frames[0].triangles * 0.9) }; return rs; }],
    ['empty frame', rs => { pick(rs).frames[1] = { triangles: 0, draws: 0 }; return rs; }],
    ['no gpu bytes', rs => { pick(rs).gpuMB = null; return rs; }],
  ];
  for (const [name, f] of cases) {
    const v = evaluateFrameBudget(real, f(structuredClone(base)));
    assert.equal(v.exitCode, 1, name);
    const bad = v.rows.filter(x => x.status !== 'ok');
    assert.ok(bad.length === METRICS.length && bad.every(x => x.status === 'not measured' && x.pose === 'nassaukade'), `${name}: ${JSON.stringify(bad)}`);
  }
});
test('frame spread and the counts of a result', () => {
  assert.equal(spreadPct([100, 100, 100]), 0);
  assert.equal(spreadPct([99.6, 100]).toFixed(1), '0.4');
  const r: PoseResult = { pose: 'x', profile: 'desktop' as Profile, settled: true, frames: [{ triangles: 1000, draws: 10 }, { triangles: 1004, draws: 10 }], programs: 30, gpuMB: 400 };
  assert.deepEqual(countsOf(r, { frames: 2, frameSpreadPct: 0.5 }).counts, { triangles: 1004, draws: 10, programs: 30, gpuMB: 400 });
  assert.equal(countsOf(r, { frames: 2, frameSpreadPct: 0.1 }).counts, null);
});
