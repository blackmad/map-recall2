// Runs (`?wallRuns=1`, lane wall-runs-20261211): one wall per party-wall row / design-unit segment.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { familyDraw, measuredPandWall, mixedHash01, resetWallRunsFlag, runEvidence, runFamilyDraw, runMeasuredWall, runMedianBrick, wallFamilyFor, RUN_PAINT_MIN_MEMBERS, RUN_PAINT_MIN_SHARE, TRUST_LONE_PAINT_IN_RUN, wallRunsEnabled, wallToneJitter, RUN_DRAW_FAMILIES, PAINTED_FAMILIES, type WallFamily, type WallFamilyTable } from './wallFamilies.ts';
import { decodeWallRunHexes, wallRows, type RowBuilding } from './wallRows.ts';

const T: WallFamilyTable = {
  v: 1, source: 'test',
  grid: { lng0: 4.8, lat0: 52.3, dLng: 0.01, dLat: 0.01, cells: { '8,7': 0 } },
  strata: { 'belt|pre1900': { 'red-brick': 0.3, 'brown-brick': 0.2, 'dark-brick': 0.1, 'buff-brick': 0.1, 'light-paint': 0.15, 'grey-render': 0.1, 'dark-paint': 0.05 }, '*|pre1900': { 'brown-brick': 1 } },
  swatches: { 'red-brick': ['#a0503a', '#b05a40'], 'brown-brick': ['#7a5040'], 'dark-brick': ['#54372a'], 'buff-brick': ['#b58b56'], 'light-paint': ['#e8e2d4'], 'grey-render': ['#8a8a88'], 'dark-paint': ['#48423e'] },
  pands: { '0363100012062052': ['#9a4a36', 'red-brick'], '0363100012062053': ['#a85a3d', 'red-brick'], '0363100012062054': ['#e8e2d4', 'light-paint'],
    '0363100012062055': ['#48423e', 'dark-paint'], '0363100012062056': ['#4a4440', 'dark-paint'], '0363100012062057': ['#8a8a88', 'grey-render'] },
};
const AT = [4.885, 52.375] as const;

test('flag: off by default; ?wallRuns=1, WALL_RUNS=1 or the global turn it on', () => {
  assert.equal(wallRunsEnabled('', null), false);
  assert.equal(wallRunsEnabled('?ride=free&wallRuns=1', null), true);
  assert.equal(wallRunsEnabled('?wallRuns=0', '1'), false);
  assert.equal(wallRunsEnabled(null, '1'), true);
});

test('mixed hash: 100 consecutive seeds spread over the brick families', () => {
  const counts = new Map<WallFamily, number>();
  for (let i = 0; i < 100; i++) { const d = runFamilyDraw(`du:ring:${15700 + i}`, 1890, 'c19', AT, T)!; counts.set(d.family, (counts.get(d.family) ?? 0) + 1); }
  // Renormalised shares 0.43 / 0.29 / 0.14 / 0.14: each family within a binomial 3-sigma band of 100 draws.
  const total = 0.7, expect: Record<string, number> = { 'red-brick': 0.3 / total, 'brown-brick': 0.2 / total, 'dark-brick': 0.1 / total, 'buff-brick': 0.1 / total };
  for (const [f, p] of Object.entries(expect)) {
    const n = counts.get(f as WallFamily) ?? 0, sd = Math.sqrt(100 * p * (1 - p));
    assert.ok(Math.abs(n - 100 * p) <= 3 * sd, `${f}: ${n} of 100, expected ${Math.round(100 * p)}`);
  }
  // The finaliser spreads seeds that differ only in their last character over [0, 1).
  const u = Array.from({ length: 13 }, (_, i) => mixedHash01(`du:ring:${15751 + i}`, 'family:'));
  assert.ok(Math.max(...u) - Math.min(...u) > 0.5, `spread ${Math.min(...u).toFixed(2)}-${Math.max(...u).toFixed(2)}`);
});

test('run draw: brick families only, same seed same wall, never painted', () => {
  for (let i = 0; i < 200; i++) {
    const d = runFamilyDraw(`run${i}`, 1890, 'c19', AT, T)!;
    assert.ok(RUN_DRAW_FAMILIES.includes(d.family) && !d.painted, d.family);
    assert.deepEqual(runFamilyDraw(`run${i}`, 1890, 'c19', AT, T), d);
  }
  assert.ok(RUN_DRAW_FAMILIES.every(f => !PAINTED_FAMILIES.has(f)));
});

test('thresholds are the integrator\'s named constants', () => {
  assert.equal(RUN_PAINT_MIN_MEMBERS, 2); assert.equal(RUN_PAINT_MIN_SHARE, 0.5); assert.equal(TRUST_LONE_PAINT_IN_RUN, false);
});

test('run evidence: brick readings set the run\'s brick; a lone painted reading is overridden', () => {
  const e = runEvidence(['NL.IMBAG.Pand.0363100012062052', '0363100012062053', '0363100012062054', '0363100099999999'], T);
  assert.equal(e.measured, 3); assert.equal(e.painted, 1); assert.equal(e.paintKept, 0); assert.equal(e.paintOverridden, 1);
  const w = runMeasuredWall(e.value!)!;
  assert.ok(!w.painted && w.family.endsWith('brick'), w.family);
  assert.equal(w.hex, runMedianBrick(['0363100012062052', '0363100012062053'], T));
  const lone = runEvidence(['0363100012062054', '0363100099999998'], T);
  assert.equal(lone.value, null, 'a lone painted reading with no brick: no value, the run draws brick');
  assert.equal(lone.paintOverridden, 1);
});

test('run evidence: two agreeing painted readings that are half the measured members make a painted run', () => {
  const e = runEvidence(['0363100012062055', '0363100012062056', '0363100012062052', '0363100012062053'], T);
  assert.equal(e.paintKept, 2); assert.equal(e.paintOverridden, 0);
  const w = runMeasuredWall(e.value!)!;
  assert.equal(w.family, 'dark-paint'); assert.ok(w.painted);
  // two of five measured are painted: under half, so brick
  assert.equal(runEvidence(['0363100012062055', '0363100012062056', '0363100012062052', '0363100012062053', '0363100012062062'], { ...T, pands: { ...T.pands, '0363100012062062': ['#a0503a', 'red-brick'] } }).paintKept, 0);
  // mixed painted families: the commonest painted family's median, the others ride along
  const m = runEvidence(['0363100012062055', '0363100012062056', '0363100012062057'], T);
  assert.equal(runMeasuredWall(m.value!)!.family, 'dark-paint'); assert.equal(m.paintKept, 3);
  // thresholds move: one painted reading alone carries the run when the minimum is 1
  assert.ok(runMeasuredWall(runEvidence(['0363100012062054'], T, 1, 0.5).value!)!.painted);
});

test('runMeasuredWall: plain hex, hex with family index, malformed', () => {
  assert.equal(runMeasuredWall('#884433')!.source, 'run-measured');
  assert.equal(runMeasuredWall('#888888:5')!.family, 'grey-render');
  assert.equal(runMeasuredWall('red'), null);
});

test('wallFamilyFor: off is the old draw; on, run wall > own brick > run draw; no run = today', async () => {
  const at = [4.8655, 52.3615] as const, id = 'NL.IMBAG.Pand.0363100012000001';
  resetWallRunsFlag(false);
  const off = wallFamilyFor(id, id, 1890, 'c19', at, 'abc', '#884433');
  assert.deepEqual(off, familyDraw(id, 1890, 'c19', at), 'off: run arguments ignored');
  resetWallRunsFlag(true);
  try {
    assert.deepEqual(wallFamilyFor(id, id, 1890, 'c19', at, null, null), familyDraw(id, 1890, 'c19', at), 'no run: today, dice included');
    assert.equal(wallFamilyFor('a', null, 1890, 'c19', at, 'abc', '#884433')!.hex, '#884433');
    assert.equal(wallFamilyFor('a', null, 1890, 'c19', at, 'abc', null)!.source, 'run-family');
    assert.deepEqual(wallFamilyFor('a', null, 1890, 'c19', at, 'abc', null), wallFamilyFor('b', null, 1890, 'c19', at, 'abc', null), 'one run, one wall');
    assert.equal(wallFamilyFor('a', null, 1990, 'modern', at, 'abc', null), null, 'post-war: no family draw');
    // measured pands of the published table: a brick reading in a run without a run value keeps itself; a painted one does not
    const pands = Object.entries((await import('./wall-families.json', { with: { type: 'json' } })).default.pands as unknown as Record<string, [string, string]>);
    const brick = pands.find(([, r]) => r[1] === 'red-brick')![0], paint = pands.find(([, r]) => r[1] === 'dark-paint')![0];
    assert.equal(wallFamilyFor(brick, brick, 1890, 'c19', at, 'abc', null)!.hex, measuredPandWall(brick)!.hex);
    assert.equal(wallFamilyFor(paint, paint, 1890, 'c19', at, 'abc', null)!.source, 'run-family');
    assert.equal(wallFamilyFor(paint, paint, 1890, 'c19', at, null, null)!.hex, measuredPandWall(paint)!.hex, 'no run: the painted reading stays');
    assert.equal(wallFamilyFor(paint, paint, 1890, 'c19', at, 'abc', '#884433')!.hex, '#884433', 'a run value overrides every member');
  } finally { resetWallRunsFlag(undefined); }
});

test('tone: off ±10 % per house; in a run ±3 % per house on the run\'s ±6 %', () => {
  assert.equal(wallToneJitter(0.37, null), 0.9 + 0.37 * 0.2);
  assert.equal(wallToneJitter(0, 0), 0.97 * 0.94);
  assert.ok(Math.abs(wallToneJitter(1, 1) - 1.03 * 1.06) < 1e-12);
});

test('rows: eaves break and segment override; absent options keep the old rows', () => {
  const sq = (x: number): RowBuilding['ring'] => [[x, 0], [x + 1e-4, 0], [x + 1e-4, 1e-4], [x, 1e-4], [x, 0]];
  const bs: RowBuilding[] = [0, 1, 2, 3].map(i => ({ id: `b${i}`, ring: sq(4.9 + i * 1e-4), year: 1900, heightM: i === 2 ? 20 : 15 }));
  const pairs: [number, number][] = [[0, 1], [1, 2], [2, 3]];
  assert.equal(new Set(wallRows(bs, pairs).values()).size, 1, 'old rows: one row of four');
  const eaves = wallRows(bs, pairs, undefined, { eavesBreakM: 1.6 });
  assert.equal(eaves.get('b0'), eaves.get('b1'));
  assert.ok(!eaves.has('b2') && !eaves.has('b3'), 'a 5 m step breaks the row; the singles drop out');
  const seg = wallRows(bs, pairs, undefined, { eavesBreakM: 1.6, segments: new Map([['b1', 'du:x#0'], ['b2', 'du:x#0'], ['b3', 'du:lone']]) });
  assert.equal(seg.get('b1'), 'du:x#0'); assert.equal(seg.get('b2'), 'du:x#0');
  assert.ok(!seg.has('b0'), 'b0 lost its partner to the segment');
  assert.ok(!seg.has('b3'), 'a one-member segment is no run, and b3 still breaks on eaves from b2');
  // join (what build-wall-rows.ts stamps): a segment adds links and never cuts a row
  const join = wallRows(bs, pairs, undefined, { eavesBreakM: 1.6, segments: new Map([['b1', 'du:x#0'], ['b3', 'du:x#0']]), segmentMode: 'join' });
  assert.equal(new Set([join.get('b0'), join.get('b1'), join.get('b3')]).size, 1, 'b0-b1 by party wall, b1-b3 by the segment');
  assert.ok(!join.has('b2'), 'b2 still breaks on eaves');
  assert.deepEqual([...decodeWallRunHexes({ abc: '#884433', p: '#e8e2d4:4', bad: 'red' })], [['abc', '#884433'], ['p', '#e8e2d4:4']]);
  assert.equal(decodeWallRunHexes(undefined).size, 0);
});
