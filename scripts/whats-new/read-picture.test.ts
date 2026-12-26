import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { unread, zooms, type Read } from './read-picture.ts';

test('the enlarged parts overlap, leave out the handlebars and are as large as a reader can use', async () => {
  const picture = await sharp({ create: { width: 960, height: 600, channels: 3, background: '#888' } }).jpeg().toBuffer();
  const sizes = await Promise.all((await zooms(picture)).map(async z => { const m = await sharp(z).metadata(); return [m.width, m.height]; }));
  assert.deepEqual(sizes, [[1261, 1300], [1261, 1300], [1261, 1300]]);
});

test('reminds of new pictures nobody read and of faults without an answer', () => {
  const read = (answer: string): Read => ({ pic: 'x', sha: '', at: '', photo: '', faults: [{ kind: 'strip', where: 'a', what: 'b', answer }] });
  const kept: Record<string, Read> = { 'done-after': read('fixed'), 'open-after': read(' ') };
  const note = (date: string, ...names: string[]) => ({ date, images: names.map(n => ({ src: `whats-new/${n}.jpg` })) });
  const lines = unread([note('2026-12-27', 'done-before', 'done-after', 'open-after', 'new-after'), note('2026-12-26', 'old-after')], p => kept[p] ?? null);
  assert.deepEqual(lines.map(l => l.split(':')[0]), ['whats-new/open-after.jpg', 'whats-new/new-after.jpg']);
});
