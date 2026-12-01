import assert from 'node:assert/strict';
import test from 'node:test';
import {designRatios, keepHueInFamily} from './colourPatch.ts';
import {keepInFamily, labOfHex} from './frontRead.ts';
import {scaleWall} from './selfCheck.ts';

test('colour patch per design: bellamy-127-141 pale plots 1-2 are not darkened by the shaded plots 3-5', () => {
  const plots = [['099202', 'd1'], ['075066', 'd1'], ['134227', 'd2'], ['108097', 'd2'], ['081452', 'd2']].map(([pandId, design]) => ({pandId, design}));
  const ratios = {'099202': 1.62, '075066': 1.1, '134227': 0.41, '108097': 0.3, '081452': 0.385};
  const r = designRatios(ratios, plots, 0.385);
  assert.equal(r.get('d1'), 1.36);
  assert.equal(r.get('d2'), 0.5, 'clamped');
  assert.equal(designRatios({}, plots, 1.9).get('d1'), 1.9, 'the face median where a design read nothing');
});

test('family after a patch: honthorst-42-50 keeps the patched lightness, the hue stays red-brown', () => {
  // the strip read #a9825e (L* 57), the family clamp drew #82533d (L* 40); the patch x1.84 was clamped back each round.
  const patched = scaleWall('#82533d', 1.84);
  assert.ok(Math.abs(labOfHex(keepInFamily(patched, 'red-brown'))[0] - 40) < 0.5, 'the old clamp undoes the patch (L* back to 40)');
  const kept = keepHueInFamily(patched, 'red-brown'), lab = labOfHex(kept);
  assert.ok(lab[0] > 50 && lab[0] <= 56.5, `L* ${lab[0]}`);
  const hue = (Math.atan2(lab[2], lab[1]) * 180 / Math.PI + 360) % 360;
  assert.ok(hue >= 33 && hue <= 53, `hue ${hue}`);
  // bounded: a near-black patch stops at the widened box
  assert.ok(labOfHex(keepHueInFamily(scaleWall('#593b2e', 0.2), 'red-brown'))[0] >= 11.5);
  assert.equal(keepHueInFamily('#82533d', 'painted'), '#82533d');
});
