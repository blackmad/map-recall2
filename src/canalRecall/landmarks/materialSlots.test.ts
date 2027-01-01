import assert from 'node:assert/strict';
import test from 'node:test';
import {RECIPE_SLOTS} from '../buildingRecipe/recipeLook';
import {accentIsMasonry, drawnSlot, landmarkSlot, PALETTE_SLOT, slotExtras} from './materialSlots';

test('every builder palette colour maps to a slot the shared look knows', () => {
  for (const [name, slot] of Object.entries(PALETTE_SLOT)) assert.ok(RECIPE_SLOTS.includes(slot), `${name} -> ${slot}`);
  // The 17 colours of build-manual-landmarks.ts `palette`.
  for (const name of ['brick', 'stone', 'sandstone', 'slate', 'white', 'gold', 'glass', 'dark', 'frame', 'red', 'blue', 'pink', 'bronze', 'copper', 'green', 'ochre', 'concrete', 'greyBrick']) {
    assert.ok(landmarkSlot(name), `${name} has a slot`);
  }
});

test('decals take accent, unknown names take nothing, extras carry the tint', () => {
  assert.equal(landmarkSlot('decal-ff0000-unlit'), 'accent');
  assert.equal(landmarkSlot('mystery'), undefined);
  assert.deepEqual(slotExtras('brick', '#9A5240'), {materialSlot: 'brick', tint: '#9a5240'});
  assert.equal(slotExtras('brick', 'red'), undefined);
});

test('only brickwork accents keep the brick layer; letters, flags, plants and posters are paint', () => {
  for (const [name, hex] of [['greyBrick', '#7a5f4c'], ['pink', '#b0573c'], ['pink', '#a8503a'], ['red', '#9a5233'], ['ochre', '#c9a45c']]) assert.ok(accentIsMasonry(name, hex), `${name} ${hex}`);
  for (const [name, hex] of [['gold', '#c9a552'], ['green', '#7f9a62'], ['blue', '#3b5fa3'], ['pink', '#fb86c2'], ['red', '#c44c32'], ['ochre', '#d9792e'], ['copper', '#b0763e'], ['decal-ce2537-unlit', '#ce2537']]) assert.equal(drawnSlot(name, 'accent', hex), 'paint', `${name} ${hex}`);
  assert.equal(drawnSlot('accent:band', 'accent', '#c9a552'), 'accent', 'house kits keep their own accents');
  assert.equal(drawnSlot('gold', 'brick', '#c9a552'), 'brick');
});
