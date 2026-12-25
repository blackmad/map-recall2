import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { landmarkLabelPoint, MONUMENT_LABEL_POINTS } from './monumentLabelPoints.ts';

const catalogue = JSON.parse(readFileSync('src/canalRecall/landmarks/manualCatalogue.json', 'utf8')) as { assetKind?: string; surveyed?: { anchor?: [number, number] }; footprint: { centre: [number, number] } }[];
const metres = (a: readonly number[], b: readonly number[]) => Math.hypot((a[0] - b[0]) * 68000, (a[1] - b[1]) * 111200);

test('each moved name stands on its monument', () => {
  for (const [id, at] of Object.entries(MONUMENT_LABEL_POINTS)) {
    const nearest = Math.min(...catalogue.filter(m => m.assetKind === 'memorial').map(m => metres(at, m.surveyed?.anchor ?? m.footprint.centre)));
    assert.ok(nearest < 1, `${id}: ${nearest.toFixed(1)} m from its model`);
  }
});
test('every other landmark keeps its map point, turned to [lng, lat]', () => {
  assert.deepEqual(landmarkLabelPoint('extract_landmarks_1', [52.37, 4.89]), [4.89, 52.37]);
});
