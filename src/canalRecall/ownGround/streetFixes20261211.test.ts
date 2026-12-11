// Lane street-fixes-20261211: the named regressions of the 2026-12-11 street notes that have a pure rule.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KLINKER_TONES, klinkerJitter, klinkerToneFlag, klinkerTones } from './streetTextures.js';
import { GROUND_TRIALS, groundTrialFlags, groundTrialOptions } from './groundFixes.js';
import { BELT_RING_LNGLAT, insideBelt } from './bridgeBelt.js';
import { measuredKind, registerHint } from './bridgeKit.js';

const KX = 111320 * Math.cos(52.37 * Math.PI / 180), KY = 110540;
const at = (lng: number, lat: number): [number, number] => [(lng - 4.9) * KX, (lat - 52.37) * KY];

test('3802ecd9 Brederodestraat: muted klinkers keep the mean, lose the hue casts, and mixed is unchanged', () => {
  assert.equal(klinkerTones('mixed'), KLINKER_TONES);
  assert.equal(klinkerJitter('mixed'), 14);
  const muted = klinkerTones('muted');
  assert.equal(muted.length, KLINKER_TONES.length);
  for (let c = 0; c < 3; c++) {
    const mean = muted.reduce((a, t) => a + t[c], 0) / muted.length;
    assert.ok(Math.abs(mean - 1) < 0.02, `channel ${c} mean ${mean}`);
  }
  // No brick's channels more than 2 % apart (the mixed blue-green brick was 14 %), and the spread is under half.
  for (const t of muted) assert.ok(Math.max(...t) - Math.min(...t) <= 0.02, `${t}`);
  const spread = (ts: readonly (readonly number[])[]) => Math.max(...ts.map(t => t[1])) - Math.min(...ts.map(t => t[1]));
  assert.ok(spread(muted) < spread(KLINKER_TONES) / 2);
  assert.equal(klinkerToneFlag('?klinkerTone=muted'), 'muted');
  assert.equal(klinkerToneFlag(''), 'mixed');
});

test('ground trials are opt-in: none on by default, ?name=1 turns one on, the options stay absent when off', () => {
  assert.deepEqual(groundTrialFlags(''), {});
  assert.deepEqual(groundTrialOptions(groundTrialFlags('')), {});
  for (const t of GROUND_TRIALS) {
    assert.deepEqual(groundTrialFlags(`?x=1&${t}=1`), { [t]: true });
    assert.deepEqual(groundTrialOptions(groundTrialFlags(`?${t}=on`)), { trials: { [t]: true } });
    assert.deepEqual(groundTrialFlags(`?${t}=0`), {});
  }
});

test('fd835ca9 Hennetjesbrug (BRU0179): outside the belt a classic humped steel deck is a girder; inside it stays an arch', () => {
  assert.ok(BELT_RING_LNGLAT.length > 10);
  // The Hennetjesbrug, Nicolaas Beetsstraat over the Jacob van Lennepkanaal.
  assert.equal(insideBelt(...at(4.866720, 52.363774)), false);
  // Belt bridges: the Leidsegracht at the Prinsengracht, the Singelgracht at the Leidseplein, the Blauwbrug, the Magere Brug.
  for (const [lng, lat] of [[4.8840, 52.3660], [4.8812, 52.3627], [4.9010, 52.3667], [4.9025, 52.3633]] as const) assert.ok(insideBelt(...at(lng, lat)), `${lng},${lat}`);
  // Outside: De Pijp (Ceintuurbaan over the Boerenwetering), Oost (Linnaeusstraat), Kinkerbuurt (Bilderdijkkade).
  for (const [lng, lat] of [[4.8890, 52.3530], [4.9265, 52.3590], [4.8680, 52.3700]] as const) assert.ok(!insideBelt(...at(lng, lat)), `${lng},${lat}`);
  const hint = registerHint('BRU0179');
  assert.equal(hint?.material, 'steel'); assert.equal(hint?.classic, true);
  assert.equal(measuredKind('steel-deck', 14, 0.6, 12, hint), 'arch');
  assert.equal(measuredKind('steel-deck', 14, 0.6, 12, hint, null, true), 'arch');
  assert.equal(measuredKind('steel-deck', 14, 0.6, 12, hint, null, false), 'girder');
  // Masonry stays an arch wherever it is.
  assert.equal(measuredKind('masonry-arch', 14, 0.6, 12, { material: 'masonry', classic: true, light: false, movable: false }, null, false), 'arch');
});
