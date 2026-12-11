/**
 * Note 029bcfd1 (Kinkerstraat 224, Fat Phill's, face kinker-206-242; the note was placed at 228): the photo shows one dark timber pui across
 * the house, residential doors and all; the kit drew two narrow shop fronts with brick round the doors and over the
 * shop entrances. A residential door in the shopfront's colour now stands in the pui (end strip, door head, head band),
 * and its shop entrance gets a transom panel to the glass head. Any other shopfront compiles byte-identically.
 *   node --import tsx --test src/canalRecall/buildingRecipe/puiEncloses.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import type {BuildingFacts} from './facts.ts';
import {compileBuilding} from './compile.ts';
import {validateIntent, type CanalHouseIntent} from './intent.ts';
import {resolvePlacement} from '../blockFace/houseType.ts';
import {defaultTypeLoader} from '../blockFace/typeLibrary.ts';

const PAND = '0363100012166034', FACE = 'kinker-206-242';
const facts: BuildingFacts = JSON.parse(fs.readFileSync(`scripts/block-face/faces/${FACE}/pands/${PAND}/facts.json`, 'utf8'));
const names = (g: T.Object3D) => { const out: string[] = []; g.traverse(o => { if (o instanceof T.Mesh) out.push(o.name); }); return out; };
async function build(rdColour: string) {
  const t = defaultTypeLoader('kinker-1890-plain-brick')!;
  const ground = {shopfront: {colour: '#4a2a20', fascia: false, sign: {text: "Fat Phill's", textColour: 'white', mount: 'wall'}, entrance: 'right', residentialDoor: {side: 'left', colour: rdColour}, glazing: 'transom', stallriser: 'low'}};
  const design = resolvePlacement(t, {type: t.id, overrides: {bays: 2}, ground} as never, 'Kinkerstraat').design;
  const intent = validateIntent({schemaVersion: 1, kind: 'canal-house', id: 'pui-224', pandId: PAND, address: 'Kinkerstraat 224', sources: [{id: 'strip', kind: 'street-panorama', capturedAt: '2024-12-11'}], ...design, notes: []} as CanalHouseIntent);
  return names((await compileBuilding(intent, facts)).group).join('\n');
}

test('note 029bcfd1: a residential door in the pui colour closes the pui round it; another colour leaves the wall', async () => {
  const same = await build('#4a2a20'), other = await build('#ece6d6');
  for (const id of ['shop-pui-end', 'shop-pui-head', 'shop-pui-door-head']) {
    assert.match(same, new RegExp(id), `${id} drawn when the door is the pui's colour`);
    assert.doesNotMatch(other, new RegExp(id), `${id} not drawn for a door in another colour`);
  }
  assert.match(same, /shop-door-head/, 'the shop entrance has its transom panel');
  assert.doesNotMatch(other, /shop-door-head/);
});
