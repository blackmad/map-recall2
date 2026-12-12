/**
 * A painted storey or a per-front facing stops at the foot of the cornice-shadow band in front of it (fit.ts, face-fronts
 * audit 2026-12-12):
 * the 4 cm painted facing ran up under the 5 cm shadow band, 1 cm behind it, a coplanar overlap across the front that
 * the install audit failed (P.C. Hooftstraat 17, hooft-13-27 160173: 0.8 m2; Van Baerlestraat 50, baerle-32-50: 0.9 m2);
 * the 3 cm per-front facing 2 cm behind it likewise (wallen-oza-41-57 177943 front b: 1.2 m2).
 *   node --import tsx --test src/canalRecall/blockFace/paintedUnderCorniceShadow.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import type {BuildingFacts} from '../buildingRecipe/facts.ts';
import {fitIntent, PAINTED_STOREY_DEPTH_M, CORNICE_SHADOW_BAND} from '../buildingRecipe/fit.ts';
import {validateIntent, type CanalHouseIntent} from '../buildingRecipe/intent.ts';
import {GEOMETRY_THRESHOLDS} from '../landmarks/geometryAudit.ts';
import {houseIntents} from './intent.ts';

const FACE = 'hooft-13-27', PAND = '0363100012160173';
const facts = (): BuildingFacts => JSON.parse(fs.readFileSync(`scripts/block-face/faces/${FACE}/pands/${PAND}/facts.json`, 'utf8'));
function house(): CanalHouseIntent {
  const h = JSON.parse(fs.readFileSync(`scripts/block-face/faces/${FACE}/intent.json`, 'utf8')).houses.find((x: {pandId: string}) => x.pandId === PAND);
  return validateIntent({schemaVersion: 1, kind: 'canal-house', id: `painted-${PAND}`, pandId: PAND, address: 'Test', sources: [{id: 'strip', kind: 'street-panorama', capturedAt: '2024-12-11'}], ...h.design} as never);
}

test('hooft-13-27 160173: the painted top storey ends where the cornice-shadow band starts, nothing 1 cm behind the band', () => {
  assert.ok(CORNICE_SHADOW_BAND.depthM - PAINTED_STOREY_DEPTH_M < GEOMETRY_THRESHOLDS.zTightTol, 'the two faces are inside the audit band');
  const bands = fitIntent(house(), facts()).recipe.elevations[0].bands!.value;
  const shadow = bands.find(b => b.id === 'cornice-shadow');
  assert.ok(shadow, 'a cornice-shadow band under the bracketed cornice');
  const painted = bands.filter(b => b.id.startsWith('painted-storey-s'));
  assert.ok(painted.length >= 2, 'storeys 1 and 2 painted');
  for (const b of painted) assert.ok(b.bottomM + b.heightM <= shadow!.bottomM + 1e-9, `${b.id} top ${b.bottomM + b.heightM} under the band foot ${shadow!.bottomM}`);
  // The storey still reaches the band: no gap of wall between them.
  const top = Math.max(...painted.map(b => b.bottomM + b.heightM));
  assert.ok(Math.abs(top - shadow!.bottomM) < 0.002, `top ${top} at the band foot ${shadow!.bottomM}`);
});

test('wallen-oza-41-57 177943 front b: the per-front facing ends at the cornice-shadow band foot', () => {
  const face = 'wallen-oza-41-57', pand = '0363100012177943';
  const it = houseIntents(JSON.parse(fs.readFileSync(`scripts/block-face/faces/${face}/intent.json`, 'utf8'))).find(h => h.pandId === pand)!;
  const r = fitIntent(it, JSON.parse(fs.readFileSync(`scripts/block-face/faces/${face}/pands/${pand}/facts.json`, 'utf8')));
  let checked = 0;
  for (const el of r.recipe.elevations) {
    const bands = el.bands?.value ?? [], shadow = bands.find(b => b.id === 'cornice-shadow'), facing = bands.find(b => b.id === 'facing');
    if (!shadow || !facing) continue;
    checked++;
    assert.ok(facing.bottomM + facing.heightM <= shadow.bottomM + 1e-9, `${el.id}: facing top ${facing.bottomM + facing.heightM} over the band foot ${shadow.bottomM}`);
  }
  assert.ok(checked >= 1, 'a front with both a facing and a cornice-shadow band');
});
