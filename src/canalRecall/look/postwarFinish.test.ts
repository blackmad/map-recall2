// Lane E (wall surfaces): the post-war finish rule (?wallSurface=1): own, then a run measured brick, then the reviewed
// pool table, then brick; twins keep their openings; off is today's draw exactly.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BRICK_MIN_CHROMA, chromaOf, modernVocabulary } from '../modernFacades.ts';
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

test('off (?wallSurface=0) is today; own walls keep their draw; banded and gallery draws are kept', () => {
  const brickPool = { n: 12, walls: [['#e6e2d8', 1], ['#8c4a38', 2]] as [string, number][] } as never;
  for (const [i, id] of ids.entries()) for (const year of [1955, 1972, 1988, 2003]) for (const m of [undefined, brickPool]) {
    const f = facts(id, i, year), off = modernVocabulary(f, m, null, null, false)!;
    assert.deepEqual(modernVocabulary(f, m, null, null, false), off, 'finishRule false is today');
    assert.deepEqual(modernVocabulary(f, m, null), modernVocabulary(f, m, null, null, true), 'default on (owner approved 2026-12-12)');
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
    // (Its seed still names the row, so a swatch drawn for a grey colour may differ from the no-run draw: finish and style agree.)
    const paint = modernVocabulary(f, undefined, null, paintSeed, true)!, none = modernVocabulary(f, undefined, null, null, true)!;
    assert.equal(paint.style, none.style);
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

const grey = (hex: string) => chromaOf(hex) < BRICK_MIN_CHROMA;

test('contemporary: a home nobody looked at never draws a neutral grey brick, whatever its area or windows (Saltetstraat, 2026-12-23)', () => {
  const styles = new Set<string>();
  // The Houthavens, IJburg, Overhoeks, the Sluisbuurt and a place with no measured area.
  for (const at of [[4.8775, 52.3935], [4.99, 52.356], [4.9, 52.386], [4.956, 52.373], [4.869, 52.3]] as const) for (const id of ids) {
    const l = contemporaryLookFor({ id, year: 2012, heightM: 12, use: 'housing', at }, true);
    if (!l || l.wallSource === 'own' || l.painted) continue;
    styles.add(l.style);
    assert.ok(!grey(l.wall), `${id} at ${at}: ${l.wall}`);
  }
  assert.ok(styles.has('tall') && styles.size >= 3, [...styles].join());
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
    assert.equal(paint!.painted, none.painted); assert.equal(paint!.style, none.style);
    if (off.style === 'tall' || off.style === 'band') continue;
    assert.equal(brick!.painted, false);
    if (off.painted) { moved++; assert.equal(brick!.wall, postwarRunWall(brickSeed)!.hex); } else {
      // Away from the measured districts a brick front draws its run's brick too (a row shares one wall); all else stays.
      assert.deepEqual({ ...brick, wall: off.wall }, off); assert.equal(brick!.wall, postwarRunWall(brickSeed)!.hex);
    }
  }
  assert.ok(moved > 10, `${moved}`);
});

test('contemporary: off is today; on, an unmeasured draw takes the pool majority (brick) or its run', () => {
  let changed = 0;
  for (const [i, id] of ids.entries()) {
    const f = { id, year: 2012, heightM: 12, use: 'housing', at: [4.869, 52.368] as const };
    const off = contemporaryLookFor(f, false), on = contemporaryLookFor(f, true);
    assert.deepEqual(contemporaryLookFor(f), on, 'default on (owner approved 2026-12-12)');
    if (!off || !on) continue;
    if (!off.painted && grey(off.wall)) assert.deepEqual({ ...on, wall: '' }, { ...off, wall: '' }, 'only the grey goes'); else if (!off.painted) assert.deepEqual(on, off); else { changed++; assert.equal(on.painted, false); assert.equal(on.style, off.style === 'smoothDark' ? 'brickDark' : 'brick', 'the twin: same openings'); }
  }
  assert.ok(changed > 10, `${changed}`);
});

test('moved to brick, a front takes a brick colour: a grey pool wall or swatch gives way to a post-war brick swatch, seeded on the run', () => {
  const greyPool = { n: 12, walls: [['#e6e2d8', 1], ['#7a797a', 3]] as [string, number][] } as never;
  const [brickSeed, brickCode] = Object.entries(TABLE as Record<string, string>).find(([, c]) => c[0] === 'b')!;
  const paintSeed = Object.entries(TABLE as Record<string, string>).find(([, c]) => c[0] === 'p')![0];
  let moved = 0, swatched = 0, unchanged = 0;
  const rowWalls = new Map<string, Set<string>>();
  for (const [i, id] of ids.entries()) for (const year of [1955, 1972, 1988]) for (const m of [undefined, greyPool]) {
    const f = facts(id, i, year), off = modernVocabulary(f, m, null, null, false)!, on = modernVocabulary(f, m, null, null, true)!;
    if (BRICKS.has(off.style)) { unchanged++; assert.deepEqual(on, off, 'brick today keeps its colour, grey or not'); continue; }
    if (!SMOOTH.has(off.style)) continue;
    moved++;
    assert.ok(chromaOf(on.wall) >= BRICK_MIN_CHROMA, `${on.wall} is a brick colour`);
    if (m) { assert.notEqual(on.wall, '#7a797a'); swatched++; }
    // A painted run is no run, but its seed still names the row: the row draws one swatch.
    const inRow = modernVocabulary(f, m, null, paintSeed, true)!;
    if (m) { const k = `${year}`; rowWalls.set(k, (rowWalls.get(k) ?? new Set()).add(inRow.wall)); }
    // A run's own brick median stays as measured.
    assert.equal(modernVocabulary(f, m, null, brickSeed, true)!.wall, `#${brickCode.slice(1)}`);
  }
  assert.ok(moved > 50 && swatched > 20 && unchanged > 20, `${moved} ${swatched} ${unchanged}`);
  for (const [k, walls] of rowWalls) assert.ok(walls.size <= 2, `${k}: one row, one colour per era family draw (${[...walls]})`);
});

test('contemporary: moved to brick, never a neutral grey from the pool', () => {
  let moved = 0;
  for (const [i, id] of ids.entries()) for (const at of [[4.869, 52.368], [4.79, 52.37], [4.95, 52.36]] as const) {
    const f = { id, year: 2012, heightM: 12, use: 'housing', at };
    const off = contemporaryLookFor(f, false), on = contemporaryLookFor(f, true);
    if (!off || !on || !off.painted || on.painted) continue;
    moved++; assert.ok(chromaOf(on.wall) >= BRICK_MIN_CHROMA, on.wall);
    void i;
  }
  assert.ok(moved > 10, `${moved}`);
});

test('strength: ?wallSurface=0.5 and =2 scale the mottle; 1 and other on values are as built', async () => {
  const { surfaceField, wallSurfaceStrength } = await import('./wallSurface.ts');
  assert.equal(wallSurfaceStrength('?wallSurface=1'), 1); assert.equal(wallSurfaceStrength('?wallSurface=true'), 1);
  assert.equal(wallSurfaceStrength('?wallSurface=0.5'), 0.5); assert.equal(wallSurfaceStrength('?wallSurface=99'), 8);
  const a = surfaceField('render', 'upper', 520, 310), b = surfaceField('render', 'upper', 520, 310, 0.5);
  for (let i = 0; i < a.length; i += 97) assert.ok(Math.abs(b[i] - a[i] / 2) < 1e-6);
});
