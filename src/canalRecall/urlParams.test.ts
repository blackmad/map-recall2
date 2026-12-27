import assert from 'node:assert/strict';
import test from 'node:test';
import { urlParams } from './urlParams';

test('an address is parsed once, and another address is read afresh', () => {
  const first = urlParams('?a=1&b=');
  assert.equal(urlParams('?a=1&b='), first);
  assert.deepEqual([first.get('a'), first.get('b'), first.get('c')], ['1', '', null]);
  assert.equal(urlParams('?a=2').get('a'), '2');
  assert.equal(urlParams('').get('a'), null);
});
