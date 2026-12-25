import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newTest, parseState, withOutcome } from './model.ts';
import { deviceLabel, documentId, rideFields, sendResults, sends } from './send.ts';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
const crashed = { variant: 'now', kind: 'crashed' as const, phase: 'riding' as const, s: 31 };
const two = () => withOutcome(withOutcome(newTest('compare', ['now', 'shops'], 1_766_690_000_000), crashed), { variant: 'shops', kind: 'interrupted' });

test('only the live site sends', () => {
  for (const h of ['rideamsterdam.nl', 'www.rideamsterdam.nl', 'rideamsterdam.pages.dev']) assert.ok(sends(h));
  for (const h of ['localhost', 'rideamsterdam.nl.example.com', 'canalrecall-blackmad.web.app']) assert.ok(!sends(h));
});

test('the device: system, version and screen, nothing else of the browser', () => {
  assert.equal(deviceLabel({ userAgent: IPHONE, width: 402, height: 874, ratio: 3 }), 'iOS 26.1 · 402 × 874 points, 3×');
  assert.equal(deviceLabel({ userAgent: 'Mozilla/5.0 (Linux; Android 16; K) Chrome/143', width: 412, height: 915, ratio: 2.625 }), 'Android 16 · 412 × 915 points, 2.63×');
});

test('each ride is sent once; a taken number is drawn again', async () => {
  const s = two(), urls: string[] = [], numbers = [0.1, 0.1, 0.2];
  const sent = await sendResults(s, 'iOS', 'abc', async url => { urls.push(url); const taken = urls.length === 2; return { ok: !taken, status: taken ? 409 : 200 }; }, () => numbers.shift()!);
  assert.equal(sent, 2);
  assert.deepEqual(urls.map(u => u.split('-').at(-1)), ['100', '100', '200']);
  assert.equal(await sendResults({ ...s, sent }, '', '', () => assert.fail('sent twice')), 2);
});

test('without a connection or with an error the ride waits for the next opening', async () => {
  assert.equal(await sendResults(two(), '', '', async () => { throw new TypeError('offline'); }), 0);
  assert.equal(await sendResults(two(), '', '', async () => ({ ok: false, status: 503 })), 0);
});

test('a test made when the page said that nothing is sent stays on the phone', async () => {
  const { tells: _, ...old } = two();
  assert.equal(await sendResults(parseState(JSON.stringify(old))!, '', '', () => assert.fail('sent')), 0);
});

test('what is sent, and the id: the day and a number under 1,000', () => {
  assert.deepEqual(rideFields(two(), 0, 'iOS', 'abc'), {
    v: { integerValue: '1' }, test: { integerValue: '1766690000000' }, ride: { integerValue: '0' }, of: { integerValue: '2' }, variant: { stringValue: 'now' },
    result: { stringValue: '{"kind":"crashed","phase":"riding","s":31}' }, device: { stringValue: 'iOS' }, version: { stringValue: 'abc' },
  });
  assert.equal(documentId(86_400_000 * 20000 + 5, 0.9999), '20000-999');
});
