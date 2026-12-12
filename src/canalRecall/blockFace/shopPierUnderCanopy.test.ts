/**
 * Under a rigid canopy the shop piers stop at its underside (fit.ts shopPierUnderCanopy, face-fronts audit 2026-12-12):
 * Jan Evertsenstraat 59 (evertsen-59-89 093459) ran its 0.1 m shop piers to the first floor (4.88 m), through the
 * canopy and the glass-block band, 1.5 cm from the half lisenes standing on the band at every party wall (2.8 m2 of
 * coplanar overlap on the row).
 *   node --import tsx --test src/canalRecall/blockFace/shopPierUnderCanopy.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {houseIntents} from './intent.ts';
import {fitIntent, shopPierUnderCanopy} from '../buildingRecipe/fit.ts';

const FACE = 'evertsen-59-89', PAND = '0363100012093459';

test('evertsen-59-89 093459: the shop piers end under the canopy; no lisene stands on a pier', () => {
  const it = houseIntents(JSON.parse(fs.readFileSync(`scripts/block-face/faces/${FACE}/intent.json`, 'utf8'))).find(h => h.pandId === PAND)!;
  const r = fitIntent(it, JSON.parse(fs.readFileSync(`scripts/block-face/faces/${FACE}/pands/${PAND}/facts.json`, 'utf8')));
  const f = r.report.fronts[0], canopy = f.canopy!, piers = r.recipe.elevations[0].blocks!.value.filter(b => b.id.startsWith('shop-pier'));
  assert.equal(piers.length, 2);
  for (const p of piers) assert.ok(p.bottomM + p.heightM <= canopy.bottomM + 1e-9, `${p.id} top ${p.bottomM + p.heightM} over the canopy underside ${canopy.bottomM}`);
  for (const l of f.lisenes!) assert.ok(l.bottomM >= canopy.bottomM + canopy.thicknessM - 1e-9, 'lisene over the canopy');
});

test('shopPierUnderCanopy: other blocks and piers already under the canopy are unchanged', () => {
  const pier = {id: 'shop-pier-left', bottomM: 0.3, heightM: 4.578};
  assert.equal(shopPierUnderCanopy(pier, 2.6).heightM, 2.3);
  const low = {id: 'shop-pier-left', bottomM: 0.3, heightM: 2};
  assert.equal(shopPierUnderCanopy(low, 2.6), low);
  const other = {id: 'stoop', bottomM: 0, heightM: 4.6};
  assert.equal(shopPierUnderCanopy(other, 2.6), other);
});
