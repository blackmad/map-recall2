/**
 * Koninginneweg 5-13 (lean face, staged round r2 of 2026-12-01, the fixture intent): the two kit gates that held a face
 * the judge passed on every plot.
 *
 * - 162397 (Koninginneweg 5, corner pand): the attic is squared to the frontage chord and a facade corner stands 1.3 cm in
 *   front of it. Clamped to the eaves, that corner tilted the attic piece and the roof stood 5 cm over the crown 5 mm
 *   inside the facade (gate: 3 cm). The leading face now extends its plane in front of the chord (recipeRoof.ts).
 * - 159961|163144 (Koninginneweg 9|11, the 3.4 m eaves step): a 5.5 cm front slit closed to the midpoint put the shared
 *   corner 2.7 cm into 159961's BAG ring; 163144's bands and cornice, ending on that corner, read 3.8 cm "over" the BAG
 *   party line. A closed slit's pair is measured from the corner both houses are built to (compile.ts).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import type {BuildingFacts} from '../buildingRecipe/facts.ts';
import {sharedTerrain} from '../../../scripts/lib/terrainField.ts';
import {compileBlockFace} from './compile.ts';
import {validateBlockFace} from './intent.ts';

const DIR = 'scripts/block-face/faces/koninginneweg-5-13';

test('Koninginneweg 5-13: roof under the crown on the chord-squared attic (162397), no detail over the slit-closed party line (159961|163144)', async () => {
  const members = JSON.parse(fs.readFileSync(path.join(DIR, 'discovery.json'), 'utf8')).members;
  const face = validateBlockFace(JSON.parse(fs.readFileSync('src/canalRecall/blockFace/lean/fixtures/koninginneweg-5-13-intent.json', 'utf8')), members);
  const facts = new Map(face.houses.map(h => [h.pandId, JSON.parse(fs.readFileSync(path.join(DIR, 'pands', h.pandId, 'facts.json'), 'utf8')) as BuildingFacts]));
  const s = JSON.parse(fs.readFileSync(path.join(DIR, 'strip.json'), 'utf8'));
  const r = await compileBlockFace(face, facts, 'face-koninginneweg-kit-gates-test', {inferRears: true, strip: {heightPx: s.height, pixelsPerMetre: s.pixelsPerMetre, groundNAP: s.groundNAP}, terrainAt: sharedTerrain()});
  assert.ok((r.recipeRoofs ?? []).some(x => x.pandId.endsWith('162397') && x.notes.some(n => /square to the frontage chord/.test(n))), '162397 attic squared to the chord');
  const crown = r.gates.find(g => g.pand === '162397' && g.id === 'roof-under-crown')!;
  assert.ok(crown.pass, `162397 roof-under-crown: ${JSON.stringify(crown.value)}`);
  assert.ok((crown.value as {maxAboveCrownM: number}).maxAboveCrownM <= 0.02, 'the attic rises from the chord: 1.5 cm at 5 mm inside');
  assert.deepEqual(r.slitsClosed.map(x => [x.left.slice(-6), x.right.slice(-6)]), [['159961', '163144']]);
  const pair = r.interference.find(x => x.left.endsWith('159961') && x.right.endsWith('163144'))!;
  assert.ok(Math.abs(pair.eavesStepM) > 3, 'the 3.4 m eaves step');
  assert.ok(pair.detailOverhangM.right <= 0.03 && pair.detailOverhangM.left <= 0.03, JSON.stringify(pair.detailOverhangM));
  assert.ok(pair.pass);
  assert.deepEqual(r.gates.filter(g => !g.pass), []);
  assert.deepEqual(r.interference.filter(x => !x.pass), []);
  // 162397's 3DBAG ground is +0.11 NAP on a -0.92 street (not shifted: over 1 m off), but it is drawn from the street
  // like every pand: its strip cornice (row 329, 9.9 m over the strip ground) is 9.9 m over the street, not 8.87 m.
  assert.equal(r.ground.shiftsM[0], 0);
  const stripM = (s.height - 329) / s.pixelsPerMetre;
  const p = r.perPand.find(x => x.pand.endsWith('162397'))!;
  assert.ok(Math.abs(p.eavesM - stripM) <= 0.02, `162397 eaves ${p.eavesM} vs strip ${stripM}`);
  for (const q of r.perPand.slice(1)) assert.ok([9.9, 13.3, 13.31].includes(q.eavesM), `${q.pand} eaves ${q.eavesM} unchanged`);
});

/** A face from scripts/block-face/faces as compileFace builds it (strip scale for measured eaves, shared terrain). */
async function compileTracked(id: string) {
  const dir = path.join('scripts/block-face/faces', id), members = JSON.parse(fs.readFileSync(path.join(dir, 'discovery.json'), 'utf8')).members;
  const face = validateBlockFace(JSON.parse(fs.readFileSync(path.join(dir, 'intent.json'), 'utf8')), members);
  const facts = new Map(face.houses.map(h => [h.pandId, JSON.parse(fs.readFileSync(path.join(dir, 'pands', h.pandId, 'facts.json'), 'utf8')) as BuildingFacts]));
  const s = face.continuity.measuredEaves?.length ? JSON.parse(fs.readFileSync(path.join(dir, 'strip.json'), 'utf8')) : null;
  return compileBlockFace(face, facts, `face-${id}-kit-gates-test`, {inferRears: true, ...(s ? {strip: {heightPx: s.height, pixelsPerMetre: s.pixelsPerMetre, groundNAP: s.groundNAP}} : {}), terrainAt: sharedTerrain()});
}

test('chord-squared attics: PC Hooftstraat 158320 (facade 1-1.7 cm out of the chord) stands under its crown; Schuytstraat 155519 (2.7 mm) keeps the eaves', async () => {
  // hooft-80-112 158320 read 6 cm over the crown on the base kit; schuyt-17-33 is under CHORD_LEAD_M and byte-identical.
  const hooft = await compileTracked('hooft-80-112');
  const g = hooft.gates.find(x => x.pand === '158320' && x.id === 'roof-under-crown')!;
  assert.ok(g.pass && (g.value as {maxAboveCrownM: number}).maxAboveCrownM <= 0.02, JSON.stringify(g.value));
  const schuyt = await compileTracked('schuyt-17-33');
  const s = schuyt.gates.find(x => x.pand === '155519' && x.id === 'roof-under-crown')!;
  assert.ok(s.pass, JSON.stringify(s.value));
});

test('PC Hooftstraat 67-99: Louis Vuitton (254583) flat behind its cornice; the pui end on the slit-closed corner 166585|160724 is not inside the neighbour', async () => {
  // 2026-12-22 (PR 621 follow-up): 254583's 3DBAG front roof stood 6 cm over the cornice (the strip shows a flat roof
  // behind it); 160724's pui end faces lay on the corner closeFrontSlits built both houses to, inside a 25 x 20 cm BAG lip
  // of 166585's ring, and read as 0.4 m2 of penetration. Both failed the face's install gate.
  const r = await compileTracked('hooft-67-99');
  const crown = r.gates.find(g => g.pand === '254583' && g.id === 'roof-under-crown')!;
  assert.ok(crown.pass, JSON.stringify(crown.value));
  const pair = r.interference.find(x => x.left.endsWith('166585') && x.right.endsWith('160724'))!;
  assert.ok(r.slitsClosed.some(x => x.left.endsWith('166585') && x.right.endsWith('160724')), 'the slit is closed');
  assert.equal(pair.penetrationM2.rightIntoLeft, 0);
  assert.ok(pair.pass);
});
