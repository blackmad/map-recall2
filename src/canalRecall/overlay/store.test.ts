import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultPreferences } from '../game/preferences';
import { createOverlayStore } from './store';

test('a change of the riding screen leaves the page state the same object, any other change does not', () => {
  const store = createOverlayStore(defaultPreferences({ min: 0.2, max: 1.5, defaultZoom: 0.5 }));
  const first = store.getPage();
  store.setRide({} as any);
  store.setNotice({} as any); store.setPause({} as any); store.setShop({} as any);
  assert.equal(store.getPage(), first);
  assert.ok(store.getState().ride);
  store.setSettingsOpen(true);
  assert.notEqual(store.getPage(), first);
  assert.equal(store.getPage().settingsOpen, true);
  const second = store.getPage();
  store.setArrival({} as any);
  assert.notEqual(store.getPage(), second);
  assert.equal(store.getPage(), store.getPage());
});
