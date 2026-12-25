import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { SIGNATURE_MODELS } from '../landmarks/signatureModels';
import type { LandmarkFeature } from './extracts';
import { mergeManualPoiFeatures } from './manualPoiCatalog';
import { metresBeside, onModel } from './modelCentre';

const box = { centre: [4.9, 52.37], headingDegrees: 30, lengthMetres: 40, widthMetres: 10 };
/** The point `along` metres down the heading and `across` metres right of it. */
const at = (along: number, across: number): [number, number] => {
  const th = Math.PI / 6, north = along * Math.cos(th) - across * Math.sin(th), east = along * Math.sin(th) + across * Math.cos(th);
  return [52.37 + north / 111195, 4.9 + east / (111320 * Math.cos(52.37 * Math.PI / 180))];
};

test('onModel: a centre beside the building moves onto it; one inside it or meant for a campus stays', () => {
  assert.equal(metresBeside(at(19, 4), box), 0);
  assert.ok(Math.abs(metresBeside(at(0, 25), box) - 5) < 0.05, 'the nearer of the two readings of the heading');
  assert.deepEqual(onModel(at(35, 0), box), [52.37, 4.9]);
  for (const p of [at(19, 4), at(22, 0), at(200, 0)]) assert.deepEqual(onModel(p, box), p);
  assert.deepEqual(onModel(at(35, 0), null), at(35, 0));
});

test('every modelled landmark in the city has its label on its building', () => {
  const features = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/landmarks.json', 'utf8')) as LandmarkFeature[];
  const byId = new Map(mergeManualPoiFeatures(features).map(f => [f.id, f])), beside: string[] = [];
  let judged = 0;
  for (const model of SIGNATURE_MODELS) {
    const place = byId.get(model.landmarkId ?? '');
    if (!place?.center || !model.footprint || place.modelId !== model.id) continue;
    judged++;
    if (metresBeside(place.center, model.footprint) > 6) beside.push(model.id);
  }
  assert.ok(judged > 200, `${judged} judged`);
  // 6 m, not 3: a fact may state its own point, such as a church's door or where to stand for the Gooyer mill (5.1 m).
  // Roeterseiland is a campus; hall A is one building of it.
  assert.deepEqual(beside, ['roeterseiland-rec-a']);
});
