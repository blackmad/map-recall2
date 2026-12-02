/**
 * Lean faces round 8 (face lane, 2026-12-02): white sash frames. The kit's `windowFrames.frame` (beltFront.ts, 0.04-0.18 m)
 * was never in the lean digest, so authors drew every white-sashed ring row with the default 0.07 m frame and read dark.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {beltFrontProblems} from '../../buildingRecipe/beltFront.ts';

test('the digest offers windowFrames.frame inside the kit range, and the kit accepts the white-sash widths', () => {
  const digest = fs.readFileSync('scripts/block-face/lean/kit-digest.txt', 'utf8');
  assert.match(digest, /windowFrames \{frame: m\}[^.]*0\.04-0\.18 m; default 0\.07/);
  assert.match(digest, /frame 0\.11-0\.14 with palette\.frame white or cream/);
  assert.match(digest, /pier of stone or brick between them[^.]*\): add windowFrames \{frame: 0\.12-0\.18\}/);
  for (const frame of [0.11, 0.14]) assert.deepEqual(beltFrontProblems({windowFrames: {frame}} as never, 'front0'), []);
  assert.ok(beltFrontProblems({windowFrames: {frame: 0.2}} as never, 'front0').length);
});
