/**
 * Lean faces round 18: a series keeps one window cell (seriesCell.ts, cronj-1-17 plot 6 slits).
 *   node --import tsx --test src/canalRecall/blockFace/lean/round18b.test.ts
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {designsFromIntent, expandToIntent} from './designs.ts';
import {holdSeriesCells} from './seriesCell.ts';
import {houseIntents, validateBlockFace} from '../intent.ts';

const R0 = 'src/canalRecall/blockFace/lean/fixtures/cronj-1-17-r17-r0.json';

test('holdSeriesCells: cronj 141046 (6.07 m) in plot 7\'s 15.3 m five-bay design draws 2 bays at the series pitch; plot 7 and other faces unchanged', () => {
  const face = validateBlockFace(JSON.parse(fs.readFileSync(R0, 'utf8')));
  const fd = designsFromIntent(face), before = structuredClone(fd);
  const widths = new Map([['0363100012129435', 14.824], ['0363100012090011', 12.801], ['0363100012082509', 6.401], ['0363100012082065', 6.665], ['0363100012144602', 6.228], ['0363100012141046', 6.071], ['0363100012098579', 15.306]]);
  const out = holdSeriesCells(fd, widths, new Map([['0363100012141046', null], ['0363100012098579', 6]]));
  assert.deepEqual(out.map(o => o.pand), ['0363100012141046']);
  const p6 = fd.plots.find(p => p.pandId === '0363100012141046')!;
  assert.equal(p6.placement!.overrides!.bays, 2);
  assert.equal(p6.placement!.doorBay, 1);
  // Everything else as before; the expanded face validates and plot 6 draws 2 bays.
  assert.deepEqual(fd.plots.filter(p => p !== p6), before.plots.filter(p => p.pandId !== p6.pandId));
  const intent = validateBlockFace(expandToIntent(fd)), f6 = houseIntents(intent)[5].fronts[0];
  assert.equal(f6.bays, 2);
  assert.equal(f6.doorBay, 1);
  // The strip reading the design's count on that plot keeps it (the photo shows the squeeze).
  const fd2 = designsFromIntent(face);
  assert.deepEqual(holdSeriesCells(fd2, widths, new Map([['0363100012141046', 5]])), []);
});
