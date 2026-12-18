import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arrivalActions, domToCanvasBounds, inkMap, numbersLine, signStrip } from './arrivalCard.ts';

const say = { nextStop: 'Next stop', nextRoute: 'Next route', routeSetup: 'Route setup', share: 'Share', copied: 'Copied', endRun: 'End run' };

test('the strip keeps each sign once, in order, and counts the rest', () => {
  assert.deepEqual(signStrip(['Spui', 'spui', '', 'Rokin', 'Dam', 'Kalverstraat'], 3), { signs: ['Spui', 'Rokin', 'Dam'], more: 1 });
  assert.deepEqual(signStrip(null), { signs: [], more: 0 });
});

test('numbers are one line, label after value, empty values dropped', () => {
  assert.equal(numbersLine([{ label: 'streets', value: '2/3' }, { label: '', value: '5:12' }, { label: 'points', value: '' }]), '2/3 streets  ·  5:12');
});

test('actions keep the order the specs read, with one copper action', () => {
  const run = arrivalActions({ compact: false, nextStop: false, inRun: true, canShare: true, copied: false, say });
  assert.deepEqual(run.map(action => action.id), ['again', 'route', 'copy', 'end']);
  assert.deepEqual(run.filter(action => action.primary).map(action => action.id), ['again']);
  assert.equal(run[0].caption, 'Next stop');
  const single = arrivalActions({ compact: true, nextStop: false, inRun: false, canShare: false, copied: false, say });
  assert.deepEqual(single.map(action => action.id), ['again', 'route']);
  assert.equal(single[0].caption, 'Next route');
  assert.equal(single[1].key, '');
});

test('the ink map fits the route in its box, north up', () => {
  const ink = inkMap([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 50 }], 160, 110, 10)!;
  assert.ok(ink.d.startsWith('M'));
  for (const p of [ink.start, ink.end]) {
    assert.ok(p.x >= 10 && p.x <= 150 && p.y >= 10 && p.y <= 100);
  }
  assert.ok(ink.end.y > ink.start.y, 'world y south is down on the map');
  assert.equal(inkMap([{ x: 1, y: 1 }]), null);
});

test('DOM rects map into canvas units', () => {
  const b = domToCanvasBounds({ left: 200, top: 100, width: 90, height: 45 }, { left: 0, top: 0, width: 1440, height: 900 }, 1280, 800);
  assert.deepEqual(b, { x: 200 * 1280 / 1440, y: 100 * 800 / 900, w: 90 * 1280 / 1440, h: 45 * 800 / 900 });
});
