import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addLanding, landedAt, landedGroups, newestFirst, type LandedFile } from './whatsNewLanded.ts';

const note = (date: string, title: string, src?: string) => ({ date, title, ...(src ? { images: [{ src }] } : {}) });
const empty = (): LandedFile => ({ through: '', landings: [], notes: {} });
const early = note('2026-12-25', 'Live since yesterday noon'), late = note('2026-12-25', 'Written the same day, landed at night'), bikes = note('2026-12-26', 'Written today');

function site(): LandedFile {
  const file = empty();
  addLanding(file, 'a', '2026-12-25T12:00:00Z', [], [early]);
  addLanding(file, 'b', '2026-12-26T10:00:00Z', [early], [bikes, early]);
  addLanding(file, 'c', '2026-12-26T12:00:00Z', [bikes, early], [bikes, late, early]);
  return file;
}

test('the newest landing comes first, whatever day its notes were written', () => {
  const file = site();
  assert.deepEqual(newestFirst([bikes, late, early], file).map(n => n.title), [late.title, bikes.title, early.title]);
  assert.deepEqual(newestFirst([early, bikes], null)[0], bikes, 'without landing times: by the day written');
});

test('the newest landing is a part of its own, then a part for each day', () => {
  const groups = landedGroups([bikes, late, early], site());
  assert.deepEqual(groups.map(g => [g.kind, g.notes.length]), [['newest', 1], ['day', 1], ['day', 1]]);
  assert.equal(groups[0].at, '2026-12-26T12:00:00Z');
});

test('a note that has not landed comes first and says so', () => {
  const groups = landedGroups([bikes, late, early, note('2026-12-01', 'On a branch')], site());
  assert.equal(groups[0].kind, 'waiting');
  assert.equal(groups[1].kind, 'newest');
});

test('a landing without new notes is no update, and a new title keeps the time', () => {
  const file = empty(), before = note('2026-12-20', 'Old words', 'x-before.jpg'), after = note('2026-12-20', 'Better words', 'x-before.jpg');
  addLanding(file, 'a', '2026-12-20T12:00:00Z', [], [before]);
  addLanding(file, 'b', '2026-12-22T12:00:00Z', [before], [after]);
  assert.equal(landedAt(after, file), '2026-12-20T12:00:00Z');
  assert.deepEqual([file.through, file.landings.length], ['b', 1]);
});
