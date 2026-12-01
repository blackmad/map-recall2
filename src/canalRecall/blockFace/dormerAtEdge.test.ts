/**
 * A `dormerAt` span that ends on the party wall (to: 1) stays inside the front after the fit rounds its left edge and
 * width to the millimetre. bellamy-127-141 (2026-12-02): plot 4 (108097) drew 12.184 + 1.506 m on a 13.68993 m front and
 * the compile refused the face whole ("Invalid observed dormer extent") after a 104k-token author pass.
 *   node --import tsx --test src/canalRecall/blockFace/dormerAtEdge.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import type {BuildingFacts} from '../buildingRecipe/facts.ts';
import {compileBuilding} from '../buildingRecipe/compile.ts';
import {validateIntent, type CanalHouseIntent} from '../buildingRecipe/intent.ts';
import {resolvePlacement} from './houseType.ts';
import {defaultTypeLoader} from './typeLibrary.ts';

const FACE = 'leijnsen-2-30-r1', PAND = '064868', TYPE = 'landlust-1934-tile-pair';
const facts = (): BuildingFacts => JSON.parse(fs.readFileSync(`scripts/block-face/faces/${FACE}/pands/0363100012${PAND}/facts.json`, 'utf8'));
function house(edit: (f: Record<string, unknown>) => void): CanalHouseIntent {
  const t = defaultTypeLoader(TYPE)!, street = JSON.parse(fs.readFileSync(`scripts/block-face/faces/${FACE}/intent.json`, 'utf8')).street as string, design = resolvePlacement(t, {type: TYPE} as never, street).design;
  design.fronts.forEach(edit as never);
  return validateIntent({schemaVersion: 1, kind: 'canal-house', id: `edge-${PAND}`, pandId: `0363100012${PAND}`, address: 'Test', sources: [{id: 'strip', kind: 'street-panorama', capturedAt: '2024-11-21'}], ...design} as never);
}

test('dormerAt ending on the party wall: the compile accepts the dormer at any rounding of its span', async () => {
  const f = facts();
  for (let i = 0; i <= 60; i++) {
    const from = +(0.79 + i * 0.0016).toFixed(4);
    const intent = house(fr => { fr.dormers = 1; fr.dormerStyle = 'flat'; fr.dormerAt = [{from, to: 1}]; delete fr.dormerParty; });
    await assert.doesNotReject(async () => { await compileBuilding(intent, f); }, `from ${from}`);
  }
});
