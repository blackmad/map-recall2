// Lane E (wall surfaces): in the mesher, a pand whose own stated colour is not a brick colour keeps today's cells when
// the post-war finish rule (?wallSurface=1) would move it to brick; a stated brick colour still moves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { meshBuildingFor, type Feature } from '../threeBuildingFeatures.ts';
import { resetPostwarFinish } from './postwarFinish.ts';
import { bayLayer, bayLookFor } from '../bayLook.ts';
import { postwarBrickColour } from '../modernFacades.ts';

const ring = (i: number) => { const x = 4.8 + i * 0.001, y = 52.37; return [[x, y], [x + 0.0002, y], [x + 0.0002, y + 0.0001], [x, y + 0.0001], [x, y]]; };
const feature = (i: number, colour: string): Feature => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring(i)] },
  properties: { id: `NL.IMBAG.Pand.03631000${200000 + i}`, height: 12, minHeight: 0, constructionYear: 1970, facadeMappedColour: colour } }) as unknown as Feature;
const mesh = (i: number, colour: string, on: boolean) => { resetPostwarFinish(on); try { return meshBuildingFor(feature(i, colour), 'photo')!; } finally { resetPostwarFinish(); } };
const finish = (i: number) => { resetPostwarFinish(true); try { const [x, y] = ring(i)[0]; return bayLookFor(`NL.IMBAG.Pand.03631000${200000 + i}`, 1970, 12, 'photo', 'quiet', undefined, undefined, null, { footprintM2: 150, buildingType: null, at: [x, y] }).layersKept; } finally { resetPostwarFinish(); } };

test('a stated colour: white or grey keeps today\'s cells under the rule, a brick colour still moves', () => {
  assert.equal(postwarBrickColour('#eeeeea'), false); assert.equal(postwarBrickColour('#7a797a'), false); assert.equal(postwarBrickColour('#8c4a38'), true);
  let moved = 0;
  for (let i = 0; i < 120; i++) {
    for (const white of ['#eeeeea', '#7a797a']) {
      const off = mesh(i, white, false), on = mesh(i, white, true);
      assert.deepEqual(on.layers, off.layers, `${i} ${white}`);
      // These have no facade: a bare wall in its own colour is smooth, whatever cell the windows beside it take.
      assert.ok(on.plainLayer === off.plainLayer || (on.bare && on.plainLayer === bayLayer('modern', 2, 'plain')), `${i} ${white} plain ${on.plainLayer}`);
    }
    const off = mesh(i, '#8c4a38', false), on = mesh(i, '#8c4a38', true);
    // Both finishes have the same wide window since 2026-12-23, so the move shows in the finish rule's record of it.
    if (finish(i)) moved++;
    assert.deepEqual(on.layers, off.layers, `${i} the window is the block's, whatever the wall is made of`);
  }
  assert.ok(moved >= 3, `${moved} fronts with a stated brick colour moved`);
});

test('a front moved to brick takes the brick-tone correction; unmoved fronts and the flag off do not', async () => {
  const { bayLookFor, movedBrickFamily, movedBrickTone } = await import('../bayLook.ts');
  assert.equal(movedBrickFamily('#9a5240', 'brick-red'), 'red-brick'); assert.equal(movedBrickFamily('#7a797a'), 'brown-brick');
  const g = globalThis as { __canalRecallBrickTone?: number };
  const look = (i: number, on: boolean, tone: number) => {
    g.__canalRecallBrickTone = tone; resetPostwarFinish(on);
    try { return bayLookFor(`NL.IMBAG.Pand.03631000${300000 + i}`, 1970, 12, 'photo', 'quiet', undefined, undefined, null, { footprintM2: 400, buildingType: null, at: [4.8, 52.37] }); }
    finally { resetPostwarFinish(); delete g.__canalRecallBrickTone; }
  };
  let toned = 0;
  for (let i = 0; i < 200; i++) {
    const off0 = look(i, false, 0), off1 = look(i, false, 1), on0 = look(i, true, 0), on1 = look(i, true, 1);
    assert.equal(off1.wallHex, off0.wallHex, 'flag off: the tone never touches a post-war front');
    assert.deepEqual(on1.layers, on0.layers);
    const moved = on0.modern?.finishFrom !== undefined && ['brick', 'brickDark'].includes(on0.modern.style);
    if (!moved) { assert.equal(on1.wallHex, on0.wallHex, `${i}: an unmoved front keeps its colour`); continue; }
    toned++;
    assert.equal(on1.wallHex, movedBrickTone(on0.wallHex, 1, on0.modern!.family)); assert.equal(movedBrickTone(on0.wallHex, 0, on0.modern!.family), on0.wallHex);
  }
  assert.ok(toned > 10, `${toned} moved fronts toned`);
});

test('moved tone: hue to the family target, chroma down to the photographed floor and no further', async () => {
  const { movedBrickTone, MOVED_BRICK_CL_FLOOR } = await import('../bayLook.ts');
  const { labOf } = await import('./wallFamilies.ts');
  for (const [hex, fam] of [['#9a5240', 'brick-red'], ['#a85a44', 'brick-red'], ['#a08a70', 'brick-buff'], ['#6e4a3c', 'brick-dark'], ['#7d6a60', undefined], ['#8a6e62', undefined]] as const) {
    const before = labOf(hex), after = labOf(movedBrickTone(hex, 1, fam));
    assert.ok(Math.abs(after.L - before.L) < 1, `${hex}: L kept`);
    assert.ok(after.C <= before.C + 0.6, `${hex}: chroma never raised`);
    assert.ok(after.C >= Math.min(before.C, MOVED_BRICK_CL_FLOOR * before.L) - 0.8, `${hex}: not below the floor (${after.C.toFixed(1)} of ${before.C.toFixed(1)}, L ${before.L.toFixed(1)})`);
  }
});
