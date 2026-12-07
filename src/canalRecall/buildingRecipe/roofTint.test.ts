import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {ROOF_COLOURS} from './fit.ts';
import {markRoofTint} from './oudWest.ts';

/** A house group with the kit's three roof classes (red-tile: steep, low, flat; fit.ts) and a brick wall. */
function house() {
  const g = new T.Group();
  const mesh = (name: string, surface: string, colour: string) => {
    const m = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({color: colour}));
    m.name = name; m.userData.surface = surface; g.add(m); return m;
  };
  const steep = mesh('roof/steep', 'roof', '#8a4632'), steep2 = mesh('roof/dormer', 'roof', '#8a4632');
  steep2.material = steep.material; // the kit shares one material per roof class
  return {g, steep, steep2, low: mesh('roof/low', 'roof', '#7a4a3c'), flat: mesh('roof/flat', 'roof', '#6a6664'), wall: mesh('wall', 'wall', '#6a4a3a')};
}

test('roofTint: the tiled roof classes take the measured colour, exported as measured; flat class and walls untouched', () => {
  const h = house();
  const flatBefore = h.flat.material, wallBefore = h.wall.material;
  assert.equal(markRoofTint(h.g, '#6e4a3e', ROOF_COLOURS['red-tile']), 3);
  for (const m of [h.steep, h.low, h.steep2]) {
    const mat = m.material as T.MeshStandardMaterial;
    assert.equal('#' + mat.color.getHexString(), '#6e4a3e');
    assert.equal(mat.userData.tintSource, 'measured');
  }
  // One clone per source material: the two steep meshes share it.
  assert.equal(h.steep.material, h.steep2.material);
  assert.equal(h.flat.material, flatBefore);
  assert.equal(h.wall.material, wallBefore);
  assert.equal((h.wall.material as T.MeshStandardMaterial).userData.tintSource, undefined);
});

test('roofTint: a roof of another material keeps its classes (only the intent material\'s steep and low are matched)', () => {
  const h = house();
  assert.equal(markRoofTint(h.g, '#6e4a3e', ROOF_COLOURS.slate), 0);
  assert.equal('#' + (h.steep.material as T.MeshStandardMaterial).color.getHexString(), '#8a4632');
});
