/**
 * `footprint-vs-bag` source limit (compile.ts footprintSourceLimited): continuous at the 10 % seam. First-batch install
 * holds hals-69-79 159685 and ruysch-307-393 157939 (2026-12-02): 3DBAG 9.94 % / 9.84 % short of BAG, survey wholly covered.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {footprintSourceLimited, surveyShortfall} from './compile.ts';

test('the two held plots: shortfall just under 10 %, survey matched, accepted', () => {
  for (const [face, pand, iou] of [['hals-69-79', '0363100012159685', 0.8999], ['ruysch-307-393', '0363100012157939', 0.895]] as const) {
    const s = surveyShortfall(JSON.parse(fs.readFileSync(`scripts/block-face/faces/${face}/pands/${pand}/facts.json`, 'utf8')));
    assert.ok(s.fraction > 0.098 && s.fraction < 0.1, `${face} shortfall ${s.fraction}`);
    assert.ok(1 - s.fraction < 0.902, 'a perfect survey copy clears 0.90 by under 0.2 points');
    assert.equal(footprintSourceLimited(iou, s, 0.99), true);
  }
});

test('the 10 % rule is unchanged, and a model missing its own survey still fails', () => {
  assert.equal(footprintSourceLimited(0.7, {fraction: 0.2}, 0.9), true);
  assert.equal(footprintSourceLimited(0.7, {fraction: 0.2}, 0.89), false);
  assert.equal(footprintSourceLimited(0.895, {fraction: 0.0984}, 0.85), false);
  assert.equal(footprintSourceLimited(0.85, null, null), false);
});

test('under 10 %, the BAG bar drops by exactly the shortfall', () => {
  assert.equal(footprintSourceLimited(0.879, {fraction: 0.02}, 0.95), false);
  assert.equal(footprintSourceLimited(0.881, {fraction: 0.02}, 0.95), true);
  assert.equal(footprintSourceLimited(0.89, {fraction: 0}, 1), false);
});
