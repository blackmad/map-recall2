// Runs (`?wallRuns=1`, lane wall-runs-20261211): one wall per party-wall row / design-unit segment.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { familyDraw, measuredPandWall, mixedHash01, resetRunBuffFlag, resetWallRunsFlag, runEvidence, runFamilyDraw, runMeasuredWall, runMedianBrick, wallFamilyFor, RUN_PAINT_MIN_MEMBERS, RUN_PAINT_MIN_SHARE, TRUST_LONE_PAINT_IN_RUN, wallRunsEnabled, wallToneJitter, RUN_DRAW_FAMILIES, PAINTED_FAMILIES, type WallFamily, type WallFamilyTable } from './wallFamilies.ts';
import { frontWall } from './frontWalls.ts';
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

test('flag: on by default; ?wallRuns=0, WALL_RUNS=0 or the global set false turn it off', async () => {
  assert.equal(wallRunsEnabled('', null), true);
  assert.equal(wallRunsEnabled(null, null), true);
  assert.equal(wallRunsEnabled('?ride=free&wallRuns=1', null), true);
  assert.equal(wallRunsEnabled('?wallRuns=0', '1'), false);
  assert.equal(wallRunsEnabled('?wallRuns=1', '0'), true);
  assert.equal(wallRunsEnabled(null, '0'), false);
  assert.equal(wallRunsEnabled(null, '1'), true);
  const g = globalThis as { __canalRecallWallRuns?: boolean };
  const { wallRunsOn } = await import('./wallFamilies.ts');
  const { withWorkerFlags } = await import('../engine/workerPool.ts');
  try {
    g.__canalRecallWallRuns = false; resetWallRunsFlag();
    assert.equal(wallRunsOn(), false);
    assert.equal(wallRunsEnabled(undefined, null), false);
    assert.equal(withWorkerFlags('w.js', ''), 'w.js?wallRuns=0', 'the worker hears the page global');
    assert.equal(withWorkerFlags('w.js', '?wallRuns=1'), 'w.js?wallRuns=1', 'the query outranks the global');
  } finally { delete g.__canalRecallWallRuns; resetWallRunsFlag(); }
  assert.equal(withWorkerFlags('w.js', ''), 'w.js');
});

test('mixed hash: 100 consecutive seeds spread over the brick families (?runBuff=1: the dice draw)', () => {
  resetRunBuffFlag(true);
  try { mixedHashSpread(); } finally { resetRunBuffFlag(); }
});
function mixedHashSpread() {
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
}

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

test('wallFamilyFor: off is the old draw; on, run wall > own brick > run draw; no run = a run of one', async () => {
  const at = [4.8655, 52.3615] as const, id = 'NL.IMBAG.Pand.0363100012000001';
  resetWallRunsFlag(false);
  const off = wallFamilyFor(id, id, 1890, 'c19', at, 'abc', '#884433');
  assert.deepEqual(off, familyDraw(id, 1890, 'c19', at), 'off: run arguments ignored');
  resetWallRunsFlag(true);
  try {
    // A house in no run draws like a run of one since the brick refit (look/wallFit.ts; `?wallFit=0`: familyDraw).
    assert.deepEqual(wallFamilyFor(id, id, 1890, 'c19', at, null, null), runFamilyDraw(id, 1890, 'c19', at), 'no run: a run of one');
    assert.equal(wallFamilyFor('a', null, 1890, 'c19', at, 'abc', '#884433')!.hex, '#884433');
    assert.equal(wallFamilyFor('a', null, 1890, 'c19', at, 'abc', null)!.source, 'run-family');
    assert.deepEqual(wallFamilyFor('a', null, 1890, 'c19', at, 'abc', null), wallFamilyFor('b', null, 1890, 'c19', at, 'abc', null), 'one run, one wall');
    assert.equal(wallFamilyFor('a', null, 1990, 'modern', at, 'abc', null), null, 'post-war: no family draw');
    // measured pands of the published table: a brick reading in a run without a run value keeps itself; a painted one does not
    const pands = Object.entries((await import('./wall-families.json', { with: { type: 'json' } })).default.pands as unknown as Record<string, [string, string]>);
    const unread = pands.filter(([id]) => !frontWall(id)); // a front read off its own photo comes before all of these
    const brick = unread.find(([, r]) => r[1] === 'red-brick')![0], paint = unread.find(([, r]) => r[1] === 'dark-paint')![0];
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

test('evidence sources: strongest reading per pand; photo-read pool first, judged rows only without one', async () => {
  const { addRunReading, RUN_EVIDENCE_TRUST, RUN_PHOTO_READ } = await import('./wallFamilies.ts');
  assert.deepEqual([...RUN_EVIDENCE_TRUST], ['spec-reviewed', 'spec-measured', 'face', 'survey', 'judged-row']);
  assert.ok(!RUN_PHOTO_READ.has('judged-row'));
  const m = new Map<string, import('./wallFamilies.ts').RunReading>();
  addRunReading(m, 'NL.IMBAG.Pand.1', { hex: '#8a8a88', family: 'grey-render', tier: 'survey' });
  addRunReading(m, '1', { hex: '#9a4a36', family: 'red-brick', tier: 'spec-measured' });
  addRunReading(m, '1', { hex: '#54372a', family: 'dark-brick', tier: 'judged-row' });
  assert.equal(m.get('1')!.tier, 'spec-measured');
  // One photo-read brick reading outranks three judged ones: the run takes the photo reading.
  addRunReading(m, '2', { hex: '#54372a', family: 'dark-brick', tier: 'judged-row' });
  addRunReading(m, '3', { hex: '#54372a', family: 'dark-brick', tier: 'judged-row' });
  const e = runEvidence(['1', '2', '3'], T, undefined, undefined, m);
  assert.equal(e.pool, 'photo'); assert.equal(e.value, '#9a4a36:0'); assert.deepEqual(e.tiers, { 'spec-measured': 1 });
  // No photo-read member: the judged rows decide.
  const j = runEvidence(['2', '3', '4'], T, undefined, undefined, m);
  assert.equal(j.pool, 'judged'); assert.equal(j.value, '#54372a:2');
  // The paint rule is the same on every source: two agreeing painted readings out of three make a painted run.
  addRunReading(m, '5', { hex: '#e8e2d4', family: 'light-paint', tier: 'spec-reviewed' });
  addRunReading(m, '6', { hex: '#e6dfcf', family: 'light-paint', tier: 'face' });
  assert.equal(runEvidence(['1', '5', '6'], T, undefined, undefined, m).paintKept, 2);
  assert.equal(runEvidence(['1', '5'], T, undefined, undefined, m).paintOverridden, 1);
  // No readings at all: no value, no pool.
  assert.deepEqual([runEvidence(['9'], T, undefined, undefined, m).value, runEvidence(['9'], T, undefined, undefined, m).pool], [null, null]);
});

test('run readings: spec walls through the spec rule, block-face palettes, judged rows', async () => {
  const { specRunReading, faceRunReading, judgedRunReading, readingFamily } = await import('./runReadings.ts');
  const { specWallColour } = await import('../houseSpec/decorate.ts');
  const view = { src: { wallHex: 'streetlevel-measured' }, wallHex: '#7a4535' } as never;
  const r = specRunReading(view)!;
  assert.equal(r.hex, specWallColour(view, {})!.toLowerCase(), 'the run gets the colour the spec house draws');
  assert.equal(r.tier, 'spec-measured');
  assert.equal(specRunReading({ src: { wallHex: 'reviewed' }, wallHex: '#7a4535' } as never)!.tier, 'spec-reviewed');
  assert.equal(specRunReading({ src: {} } as never), null);
  // A stated finish decides paint against brick.
  assert.equal(readingFamily('#8a8a88', 'brick'), 'brown-brick');
  assert.ok(['light-paint', 'grey-render', 'dark-paint'].includes(readingFamily('#a0503a', 'paint')));
  assert.equal(faceRunReading({ pandId: '1', type: { measuredPalette: { brick: '#7A4535' }, paletteOverrides: { brick: '#6e4238' } } })!.hex, '#6e4238');
  assert.equal(faceRunReading({ pandId: '1', design: { palette: { brick: '#5a3a30' } } })!.tier, 'face');
  assert.equal(faceRunReading({ pandId: '1', type: {} }), null, 'a type default is not a reading');
  assert.equal(judgedRunReading({ hex: '#6e4238', source: 'judged', finish: 'brick' })!.tier, 'judged-row');
  assert.equal(judgedRunReading(undefined), null);
});
