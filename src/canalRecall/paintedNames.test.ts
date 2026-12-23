import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import { paintedFront, type FrontAt } from './paintedNames.ts';

const front = (o: Partial<FrontAt>): FrontAt => ({ template: 'eatery', inside: [], listed: null, registered: false, lettered: () => false, ...o });
const food = (name: string) => ({ name, tags: { name, amenity: 'restaurant', cuisine: 'indonesian' } });

test('a front without a name takes the business in the building, and goes where that business is drawn next door', () => {
  const v = paintedFront(front({ inside: [food('Srikandi')] })); assert.equal(v.do, 'name'); assert.equal(v.do === 'name' && v.name, 'Srikandi');
  assert.deepEqual(paintedFront(front({ inside: [food('Srikandi')], lettered: () => true })), { do: 'remove', why: 'drawn next door' });
  assert.deepEqual(paintedFront(front({ inside: [food('Srikandi')], lettered: () => true, registered: true })), { do: 'leave', why: 'drawn next door' });
  assert.deepEqual(paintedFront(front({ registered: true })), { do: 'leave', why: 'nothing known' });
  assert.deepEqual(paintedFront(front({ inside: [{ name: 'Obrechtkerk', tags: { amenity: 'place_of_worship' } }] })), { do: 'remove', why: 'no shop' });
});
test('the house beside Srikandi shows no shop (note 60684081), and no new row has an empty board', () => {
  const x = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8')) as { quiet: string[]; buildings: Record<string, [number, number, number, string?]> };
  assert.ok(x.quiet.includes('NL.IMBAG.Pand.0363100012156466'));
  const receipts = (JSON.parse(fs.readFileSync('data/retail-ground/settled-trades.json', 'utf8')) as { receipts: Record<string, string> }).receipts;
  const named = Object.entries(receipts).filter(([k, v]) => k.endsWith('(no name)') && v.includes('"do":"name"')).map(([k]) => k.split(' ')[0]);
  assert.ok(named.length >= 75); for (const p of named) assert.ok(x.buildings[p]?.[3], p);
});
