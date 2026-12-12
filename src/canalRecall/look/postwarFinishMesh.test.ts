// Lane E (wall surfaces): in the mesher, a pand whose own stated colour is not a brick colour keeps today's cells when
// the post-war finish rule (?wallSurface=1) would move it to brick; a stated brick colour still moves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { meshBuildingFor, type Feature } from '../threeBuildingFeatures.ts';
import { resetPostwarFinish } from './postwarFinish.ts';
import { postwarBrickColour } from '../modernFacades.ts';

const ring = (i: number) => { const x = 4.8 + i * 0.001, y = 52.37; return [[x, y], [x + 0.0002, y], [x + 0.0002, y + 0.0001], [x, y + 0.0001], [x, y]]; };
const feature = (i: number, colour: string): Feature => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring(i)] },
  properties: { id: `NL.IMBAG.Pand.03631000${200000 + i}`, height: 12, minHeight: 0, constructionYear: 1970, facadeMappedColour: colour } }) as unknown as Feature;
const mesh = (i: number, colour: string, on: boolean) => { resetPostwarFinish(on); try { return meshBuildingFor(feature(i, colour), 'photo')!; } finally { resetPostwarFinish(); } };

test('a stated colour: white or grey keeps today\'s cells under the rule, a brick colour still moves', () => {
  assert.equal(postwarBrickColour('#eeeeea'), false); assert.equal(postwarBrickColour('#7a797a'), false); assert.equal(postwarBrickColour('#8c4a38'), true);
  let moved = 0;
  for (let i = 0; i < 120; i++) {
    for (const white of ['#eeeeea', '#7a797a']) {
      const off = mesh(i, white, false), on = mesh(i, white, true);
      assert.deepEqual(on.layers, off.layers, `${i} ${white}`); assert.equal(on.plainLayer, off.plainLayer);
    }
    const off = mesh(i, '#8c4a38', false), on = mesh(i, '#8c4a38', true);
    if (JSON.stringify(on.layers) !== JSON.stringify(off.layers)) moved++;
  }
  assert.ok(moved >= 3, `${moved} fronts with a stated brick colour moved`);
});
