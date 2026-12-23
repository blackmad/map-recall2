// The inscription on the Wilhelmina statue's leaning pedestal head (reported 2026-12-22): rows were placed at the depth of
// the baseline, so the tops of the letters sank into the bronze, and the word was wider than the face it stood on.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {buildWilhelminaRuiterstandbeeld} from './wilhelmina-ruiterstandbeeld-builder';

test('every letter stands in front of the pedestal face and inside its outline', () => {
  const letters: T.BufferGeometry[] = [], solids: T.Mesh[] = [];
  const add = (g: T.BufferGeometry, colour: string) => {
    if (colour === 'gold') letters.push(g);
    else if (solids.length < 2) solids.push(new T.Mesh(g, new T.MeshBasicMaterial({side: T.DoubleSide}))); // shaft, then head
  };
  buildWilhelminaRuiterstandbeeld(0, 0, {add} as unknown as BuildingTools);
  assert.ok(letters.length > 30, 'the inscription is drawn');
  // Look at the head square-on from the canal side (the figure's left; the horse faces 265 degrees, so bearing 175).
  const a = 175 * Math.PI / 180, out = new T.Vector3(Math.sin(a), 0, -Math.cos(a)), ray = new T.Raycaster();
  for (const g of letters) {
    const pos = g.getAttribute('position');
    let front = -Infinity;
    const outline: T.Vector3[] = [];
    for (let i = 0; i < pos.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(pos, i);
      ray.set(v.clone().addScaledVector(out, 10), out.clone().negate());
      const hit = ray.intersectObject(solids[1])[0];
      assert.ok(hit, 'the letter stays inside the outline of the head');
      front = Math.max(front, hit.distance - 10);
      outline.push(v);
      assert.ok(hit.distance - 10 > -1e-4, 'no corner of the letter is behind the face');
    }
    assert.ok(front > 0.005, 'the letter stands proud of the face');
  }
});
