import assert from 'node:assert/strict';
import { test } from 'node:test';
import { roomVerdict } from './roomGate.js';

const stores = { near: ['near:1/1', 'near:2/1'], ids: ['way/1', 'way/2'] };
const walls = (held: Record<string, string[]>) => (key: string) => held[key] && new Set(held[key]);

test('a cell room is built once some walls hold a pane for its own square', () => {
  const at = walls({ 'near:1/1': ['way/1', 'way/1:cellpane@538452/344628'] });
  assert.equal(roomVerdict('cellrooms:538452/344628', stores, at), 'build');
  assert.equal(roomVerdict('cellrooms:538453/344628', stores, at), 'wait', 'the other walls may still bring one');
});
test('no pane in any of the walls: there is nothing to build', () => {
  const at = walls({ 'near:1/1': ['way/1', 'way/1:cellpane@538452/344628'], 'near:2/1': ['way/2', 'way/9:cellpane@538453/344628'] });
  assert.equal(roomVerdict('cellrooms:538453/344628', stores, at), 'none');
  assert.equal(roomVerdict('rooms:134613/86157', stores, at), 'none', 'a cell pane is not a template room');
  assert.equal(roomVerdict('rooms:134613/86157', stores, walls({ 'near:1/1': [], 'near:2/1': ['way/2:pane'] })), 'build');
});
test('walls not built yet: wait; any other chunk is never held', () => {
  assert.equal(roomVerdict('rooms:134613/86157', stores, () => undefined), 'wait');
  assert.equal(roomVerdict('near:1/1', stores, () => undefined), 'build');
});
