import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { chainOfName, withChainWords } from './chainWords.js';

test('a branch lettered under its bare name is its chain; a namesake of another trade is not', () => {
  assert.equal(chainOfName('STARBUCKS', 'coffeeBar'), 'starbucks'); assert.equal(chainOfName('DOMINO S', 'takeaway'), 'domino-s');
  assert.equal(chainOfName('BAGELS BEANS', 'coffeeBar'), 'bagels-and-beans');
  assert.equal(chainOfName('HERMES', 'brownBar'), null); assert.equal(chainOfName('BLOEM', 'florist'), null); assert.equal(chainOfName('@starbucks', 'coffeeBar'), null);
});

test('in the published shops no chain branch is left in plain letters, and nothing else moved', () => {
  const x = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8')), before = JSON.stringify(x), y = withChainWords(x);
  assert.equal(JSON.stringify(x), before, 'the input stays as it is');
  assert.deepEqual(withChainWords(y), y);
  let moved = 0;
  for (const [id, list] of Object.entries(x.units as Record<string, unknown[][]>)) list.forEach((u, i) => { const v = (y.units as typeof x.units)[id][i]; if (v !== u) { moved++; assert.deepEqual(v.slice(0, 5), u.slice(0, 5)); assert.match(v[5], /^@/); } });
  assert.ok(moved > 100, `${moved} branches`);
});
