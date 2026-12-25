import assert from 'node:assert/strict';
import test from 'node:test';
import { entryFeedback, modelFeedback } from './whatsNewFeedback';

const entry = { date: '2026-12-24', title: 'No two houseboats alike', where: [4.88945, 52.37925] };

test('an entry and each of its photos are separate targets', () => {
  const whole = entryFeedback(entry);
  const before = entryFeedback(entry, { src: 'whats-new/a-before.jpg', caption: 'Noord — Before' });
  const after = entryFeedback(entry, { src: 'whats-new/a-after.jpg', caption: 'Noord — After' });
  assert.equal(new Set([whole.id, before.id, after.id]).size, 3);
  assert.match(before.label, /No two houseboats alike \(photo: Noord — Before\)/);
  assert.deepEqual(whole.subject, { kind: 'point', lngLat: [4.88945, 52.37925] });
  assert.deepEqual(after.context().whatsNew, { date: entry.date, title: entry.title, where: [4.88945, 52.37925], photo: { src: 'whats-new/a-after.jpg', caption: 'Noord — After' } });
});

test('an entry without a place has no subject, and a photo without a caption falls back to its alt text', () => {
  const t = entryFeedback({ date: '2026-12-01', title: 'Quieter bell' }, { src: 'x.jpg', alt: 'A bell' });
  assert.equal('subject' in t, false);
  assert.match(t.label, /photo: A bell/);
});

test('a model card names its model and keeps within the rules for a subject id', () => {
  const t = modelFeedback({ id: 'dijkman', name: 'Dijkman', kind: 'landmark', lng: 4.88, lat: 52.37 });
  assert.deepEqual(t.subject, { kind: 'model', id: 'dijkman', lngLat: [4.88, 52.37] });
  const long = modelFeedback({ id: 'x'.repeat(80), name: 'Long', kind: 'ordinary', lng: null, lat: null });
  assert.deepEqual(long.subject, { kind: 'model' });
  assert.equal(long.id, `whats-new-model:${'x'.repeat(80)}`);
});
