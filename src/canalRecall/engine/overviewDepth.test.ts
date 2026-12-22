// The flat overview lies under the polders at street level (ride of 2026-12-22: J.G. Suurhoffstraat's road was hidden).
import test from 'node:test';
import assert from 'node:assert/strict';
import { OVERVIEW_STREET_Z, OVERVIEW_Z, overviewZ } from './overviewLayer.ts';

/** Road heights read off the game, m NAP: J.G. Suurhoffstraat. The deepest polder floors in the extract are about -6. */
const SUURHOFFSTRAAT_M = -4.07, DEEPEST_POLDER_M = -6.5;

test('at street level the overview is under the polder roads; city views keep their height', () => {
  assert.ok(OVERVIEW_Z > SUURHOFFSTRAAT_M, 'the fault: the old height is above this road');
  for (const zoom of [16.5, 17.5, 19, 21]) assert.ok(overviewZ(zoom) < DEEPEST_POLDER_M - 2, `zoom ${zoom}`);
  for (const zoom of [10, 13, 14.2, 15]) assert.equal(overviewZ(zoom), OVERVIEW_Z);
  assert.ok(overviewZ(15.75) < OVERVIEW_Z && overviewZ(15.75) > OVERVIEW_STREET_Z);
});
