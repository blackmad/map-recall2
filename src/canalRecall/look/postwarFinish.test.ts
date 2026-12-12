// Lane E (wall surfaces): the post-war finish rule (?wallSurface=1): own, then a run measured brick, then the reviewed
// pool table, then brick; twins keep their openings; off is today's draw exactly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modernVocabulary } from '../modernFacades.ts';
import { contemporaryLookFor } from '../contemporaryFamily.ts';
import { BAY_STYLES, bayPreset } from '../bayLook.ts';
import { POSTWAR_RUN_COUNT, postwarRunBrick, postwarRunWall } from './postwarFinish.ts';
import TABLE from './postwar-run-finish.json' with { type: 'json' };

const SMOOTH = new Set(['smooth', 'smoothDark']), BRICKS = new Set(['brick', 'brickDark']);
const ids = Array.from({ length: 300 }, (_, i) => `NL.IMBAG.Pand.03631000${100000 + i}`);
const facts = (id: string, i: number, year: number) => ({ id, year, heightM: 9 + (i % 20), footprintM2: 300 + 40 * (i % 50) });

test('twins paint the same openings: only the wall material differs, and with modernWindows on the sash', () => {
  // BAY_STYLES.modern 2/3 against 0/1 as listed, and as drawn (bayPreset: look/modernWindows.ts MODERN_CORRECTED gives
  // the brick twins a casement under a toplight and the smooth twins three lights; window count, size and place agree).
  for (const [s, b] of [[2, 0], [3, 1]] as const) {
    const { wallMaterial: _a, ...smooth } = BAY_STYLES.modern[s] as Record<string, unknown>, { wallMaterial: _b, ...brick } = BAY_STYLES.modern[b] as Record<string, unknown>;
    assert.deepEqual(smooth, brick);
    const { wallMaterial: _c, sash: _d, ...ds } = bayPreset('modern', s) as Record<string, unknown>, { wallMaterial: _e, sash: _f, ...db } = bayPreset('modern', b) as Record<string, unknown>;
    assert.deepEqual(ds, db);
  }
});

test('off is today; own walls keep their draw; banded and gallery draws are kept', () => {
  const brickPool = { n: 12, walls: [['#e6e2d8', 1], ['#8c4a38', 2]] as [string, number][] } as never;
  for (const [i, id] of ids.entries()) for (const year of [1955, 1972, 1988, 2003]) for (const m of [undefined, brickPool]) {
    const f = facts(id, i, year), off = modernVocabulary(f, m, null, null, false)!;
    assert.deepEqual(modernVocabulary(f, m, null), off, 'default off');
    const own = { hex: '#e8e4dc', painted: true };
    assert.deepEqual(modernVocabulary(f, m, own, null, true), modernVocabulary(f, m, own, null, false));
    const on = modernVocabulary(f, m, null, null, true)!;
    if (!SMOOTH.has(off.style) && !BRICKS.has(off.style)) assert.deepEqual(on, off, `${off.style} kept`);
  }
});

test('no measured pool, or a brick-majority pool: every twin style draws brick; a brick draw is unchanged', () => {
  const brickPool = { n: 12, walls: [['#e6e2d8', 1], ['#8c4a38', 2]] as [string, number][] } as never;
  let moved = 0;
  for (const [i, id] of ids.entries()) for (const year of [1955, 1972, 1988, 2003]) for (const m of [undefined, brickPool]) {
    const f = facts(id, i, year), off = modernVocabulary(f, m, null, null, false)!, on = modernVocabulary(f, m, null, null, true)!;
    if (BRICKS.has(off.style)) assert.deepEqual(on, off);
    if (SMOOTH.has(off.style)) { moved++; assert.equal(on.style, off.style === 'smooth' ? 'brick' : 'brickDark'); assert.ok(!['render', 'concrete', 'measured-paint'].includes(on.family)); }
  }
  assert.ok(moved > 50);
});

test('a pool draws smooth only when the reviewed table says so (FA03); a painted share alone is brick', () => {
  const paintPool = { n: 12, walls: [['#e6e2d8', 3], ['#8c4a38', 1]] as [string, number][] } as never;
  let moved = 0;
  for (const [i, id] of ids.entries()) {
    const f = facts(id, i, 1988), off = modernVocabulary(f, paintPool, null, null, false)!;
    const listed = modernVocabulary(f, paintPool, null, null, true, 'FA03')!, unlisted = modernVocabulary(f, paintPool, null, null, true, 'FB05')!;
    if (SMOOTH.has(off.style)) { assert.deepEqual(listed, off); assert.equal(unlisted.style, off.style === 'smooth' ? 'brick' : 'brickDark'); }
    if (BRICKS.has(off.style)) { moved++; assert.equal(listed.style, off.style === 'brick' ? 'smooth' : 'smoothDark'); assert.equal(listed.wall, '#e6e2d8'); assert.deepEqual(unlisted, off); }
  }
  assert.ok(moved > 10);
});

test('a run moves a front toward brick, never to smooth', () => {
  assert.equal(POSTWAR_RUN_COUNT, Object.keys(TABLE).length);
  const [paintSeed] = Object.entries(TABLE as Record<string, string>).find(([, c]) => c[0] === 'p')!;
  const [brickSeed] = Object.entries(TABLE as Record<string, string>).find(([, c]) => c[0] === 'b')!;
  assert.equal(postwarRunBrick(paintSeed), null); assert.deepEqual(postwarRunBrick(brickSeed), postwarRunWall(brickSeed));
  const paintPool = { n: 12, walls: [['#e6e2d8', 3], ['#8c4a38', 1]] as [string, number][] } as never;
  let toBrick = 0, keptBrick = 0;
  for (const [i, id] of ids.entries()) {
    const f = facts(id, i, 1988), off = modernVocabulary(f, undefined, null, null, false)!;
    if (!SMOOTH.has(off.style) && !BRICKS.has(off.style)) continue;
    // A run measured brick: a smooth front moves to brick with the run's wall; a brick front keeps today's draw.
    const brick = modernVocabulary(f, undefined, null, brickSeed, true)!;
    if (SMOOTH.has(off.style)) { toBrick++; assert.ok(BRICKS.has(brick.style)); assert.equal(brick.wall, postwarRunWall(brickSeed)!.hex); } else assert.deepEqual(brick, off);
    // A run measured painted counts as no run: a brick front stays brick (today's draw), whatever the pool.
    const paint = modernVocabulary(f, undefined, null, paintSeed, true)!;
    assert.deepEqual(paint, modernVocabulary(f, undefined, null, null, true));
    if (BRICKS.has(off.style)) { keptBrick++; assert.deepEqual(paint, off); }
    // The reviewed pool table still draws smooth, with or without a painted run; own walls keep their draw.
    const fa = modernVocabulary(f, paintPool, null, paintSeed, true, 'FA03')!;
    assert.deepEqual(fa, modernVocabulary(f, paintPool, null, null, true, 'FA03'));
    assert.ok(SMOOTH.has(fa.style));
    const own = { hex: '#e8e4dc', painted: true };
    assert.deepEqual(modernVocabulary(f, undefined, own, paintSeed, true), modernVocabulary(f, undefined, own, paintSeed, false));
  }
  assert.ok(toBrick > 10 && keptBrick > 10, `${toBrick} ${keptBrick}`);
});

test('contemporary: a painted run is no run; a brick run moves a painted draw to brick', () => {
  const [paintSeed] = Object.entries(TABLE as Record<string, string>).find(([, c]) => c[0] === 'p')!;
  const [brickSeed] = Object.entries(TABLE as Record<string, string>).find(([, c]) => c[0] === 'b')!;
  let moved = 0;
  for (const [i, id] of ids.entries()) {
    const f = { id, year: 2012, heightM: 12, use: 'housing', at: [4.869, 52.368] as const };
    const none = contemporaryLookFor(f, true), paint = contemporaryLookFor({ ...f, run: paintSeed }, true), brick = contemporaryLookFor({ ...f, run: brickSeed }, true);
    const off = contemporaryLookFor({ ...f, run: brickSeed }, false);
    if (!none || !off) continue;
    assert.deepEqual(paint, none);
    if (off.style === 'tall' || off.style === 'band') continue;
    assert.equal(brick!.painted, false);
    if (off.painted) { moved++; assert.equal(brick!.wall, postwarRunWall(brickSeed)!.hex); } else assert.deepEqual(brick, off);
  }
  assert.ok(moved > 10, `${moved}`);
});

test('contemporary: off is today; on, an unmeasured draw takes the pool majority (brick) or its run', () => {
  let changed = 0;
  for (const [i, id] of ids.entries()) {
    const f = { id, year: 2012, heightM: 12, use: 'housing', at: [4.869, 52.368] as const };
    const off = contemporaryLookFor(f, false), on = contemporaryLookFor(f, true);
    assert.deepEqual(contemporaryLookFor(f), off);
    if (!off || !on) continue;
    if (!off.painted) assert.deepEqual(on, off); else { changed++; assert.equal(on.painted, false); assert.equal(on.style, off.style === 'smoothDark' ? 'brickDark' : 'brick', 'the twin: same openings'); }
  }
  assert.ok(changed > 10, `${changed}`);
});

test('strength: ?wallSurface=0.5 and =2 scale the mottle; 1 and other on values are as built', async () => {
  const { surfaceField, wallSurfaceStrength } = await import('./wallSurface.ts');
  assert.equal(wallSurfaceStrength('?wallSurface=1'), 1); assert.equal(wallSurfaceStrength('?wallSurface=true'), 1);
  assert.equal(wallSurfaceStrength('?wallSurface=0.5'), 0.5); assert.equal(wallSurfaceStrength('?wallSurface=99'), 8);
  const a = surfaceField('render', 'upper', 520, 310), b = surfaceField('render', 'upper', 520, 310, 0.5);
  for (let i = 0; i < a.length; i += 97) assert.ok(Math.abs(b[i] - a[i] / 2) < 1e-6);
});
