// From the detector's boxes to openings (scripts/postwar-fronts/endReads.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { formatReadEnd } from '../../src/canalRecall/postwarKit/endWalls.ts';
import { cleanOpenings, type FoundBox, type WallPhoto } from './endReads.ts';

const photo = (over: Partial<WallPhoto> = {}): WallPhoto => ({ id: 'x', lenM: 11.62, topM: 13.52, ppm: 40, w: 465, h: 601, foliage: 0.1, distM: 5.3, ...over });
const text = (boxes: FoundBox[], over?: Partial<WallPhoto>) => { const o = cleanOpenings(photo(over), boxes); return typeof o === 'string' ? o : formatReadEnd({ lenM: 11.62, openings: o }); };
/** Archimedesplantsoen, pand 0363100012105838, as the detector saw it. */
const COLUMN: FoundBox[] = [['w', 0.82, 375, 101, 435, 166], ['w', 0.75, 372, 338, 434, 404], ['w', 0.72, 372, 453, 435, 525], ['w', 0.63, 375, 220, 432, 284]];

test('Archimedesplantsoen: four windows in one column by the right corner', () => {
  const o = cleanOpenings(photo(), COLUMN);
  assert.ok(Array.isArray(o)); assert.equal(o.length, 4);
  assert.equal(new Set(o.map(w => `${w.a0},${w.a1}`)).size, 1); assert.ok(o[0].a0 > 9 && o[0].a1 < 11);
});
test('a storey missed inside a regular column is filled in', () => assert.equal((cleanOpenings(photo(), COLUMN.slice(0, 3)) as unknown[]).length, 4));
test('what stands at the edge, above the wall, or is too large or small is no window', () => {
  assert.equal(text([['w', 0.9, 0, 200, 60, 260], ['w', 0.9, 100, 10, 160, 60], ['w', 0.9, 20, 60, 440, 590], ['w', 0.9, 100, 560, 125, 590]]), '116');
});
test('blank only where the wall is plainly seen', () => {
  assert.equal(text([]), '116');
  assert.equal(text([], { foliage: 0.2 }), 'greenery');
  assert.equal(text([], { distM: 40 }), 'too far');
  assert.equal(text([['w', 0.2, 100, 200, 160, 260]]), 'a faint window');
  assert.equal(text(COLUMN, { foliage: 0.5 }), 'greenery');
});
test('a tall glazed opening on the pavement is a door, and overlapping boxes never stay', () => {
  assert.match(text([['w', 0.9, 100, 510, 140, 598]]), / d25\.35\.0\./);
  const o = cleanOpenings(photo(), [['w', 0.9, 100, 200, 180, 260], ['w', 0.8, 165, 210, 260, 270]]);
  assert.ok(Array.isArray(o) && o.length === 2 && Math.min(o[0].a1, o[1].a1) <= Math.max(o[0].a0, o[1].a0));
});
