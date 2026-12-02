import assert from 'node:assert/strict';
import test from 'node:test';
import {designRatios, keepHueInFamily} from './colourPatch.ts';
import {keepInFamily, labOfHex} from './frontRead.ts';
import {scaleWall} from './selfCheck.ts';

test('colour patch per design, on well-exposed plots only (bellamy-127-141, mieris-14-22 round 9 strips)', () => {
  // bellamy: plot 1 clipped 18 %, plot 2 luma 108 (reads), plots 3-5 luma 62/36/45 (crushed, below 70)
  const plots = [['099202', 'd1'], ['075066', 'd1'], ['134227', 'd2'], ['108097', 'd2'], ['081452', 'd2']].map(([pandId, design]) => ({pandId, design}));
  const ratios = {'099202': 1.62, '075066': 1.1, '134227': 0.41, '108097': 0.3, '081452': 0.385};
  const ok = new Set(['075066']), r = designRatios(ratios, plots, p => ok.has(p));
  assert.equal(r.get('d1'), 1.1, 'd1 by its one well-exposed plot (half its plots read)');
  assert.equal(r.get('d2'), 1, 'd2 all crushed: left as authored, not darkened x0.5');
  // all exposed: the median of the design's plots, clamped
  const all = designRatios(ratios, plots, () => true);
  assert.equal(all.get('d1'), 1.36);
  assert.equal(all.get('d2'), 0.5, 'clamped');
  // mieris: one design over five plots, four clipped 13-18 %: not read, not lightened (it drew salmon at x2)
  const m = ['a', 'b', 'c', 'd', 'e'].map(pandId => ({pandId, design: 'd1'}));
  assert.equal(designRatios({a: 2.8, b: 2.9, c: 3.1, d: 2.7, e: 2.2}, m, p => p === 'e').get('d1'), 1);
  // a design with no measured plot takes the face's well-exposed median, when the face reads
  const x = [...plots, {pandId: 'stucco', design: 'd3'}];
  assert.equal(designRatios(ratios, x, () => true).get('d3'), 0.5);
  assert.equal(designRatios(ratios, x, p => ok.has(p)).get('d3'), 1, 'the face reads 1 of 5: no face median');
});

test('family after a patch: honthorst-42-50 keeps the patched lightness, the hue stays red-brown', () => {
  // the strip read #a9825e (L* 57), the family clamp drew #82533d (L* 40); the patch x1.84 was clamped back each round.
  const patched = scaleWall('#82533d', 1.84);
  assert.ok(Math.abs(labOfHex(keepInFamily(patched, 'red-brown'))[0] - 40) < 0.5, 'the old clamp undoes the patch (L* back to 40)');
  const kept = keepHueInFamily(patched, 'red-brown'), lab = labOfHex(kept);
  assert.ok(lab[0] > 50 && lab[0] <= 56.5, `L* ${lab[0]}`);
  const hue = (Math.atan2(lab[2], lab[1]) * 180 / Math.PI + 360) % 360;
  assert.ok(hue >= 33 && hue <= 53, `hue ${hue}`);
  // asymmetric: a darkening patch (bellamy-127-141's shaded panorama, ratio 0.5, drew #33190c at L* 12) stops at the
  // inner box, as the old clamp did; lightening stops at the widened box
  assert.ok(Math.abs(labOfHex(keepHueInFamily(scaleWall('#593b2e', 0.5), 'red-brown'))[0] - 28) < 0.6);
  assert.ok(labOfHex(keepHueInFamily(scaleWall('#c1956d', 2), 'red-brown'))[0] <= 56.5);
  assert.equal(keepHueInFamily('#82533d', 'painted'), '#82533d');
});
