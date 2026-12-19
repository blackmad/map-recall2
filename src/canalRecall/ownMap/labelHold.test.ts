// First-person street names stay on the street (feedback of 2026-12-19, Korte Prinsengracht "stuttering/moving like
// crazy any time I move", drawn four times along one quay): holdAt keeps a name's centre on its world point.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeLabels, type LabelCandidate, type PlaceOptions } from './labels.ts';
import type { Vec2 } from './frame.ts';

// A pinhole eye at (ex, 0) looking along +x, 1.6 m up; the quay runs along y = 8 m, 1 m below the eye.
const W = 1200, H = 700, F = 600;
const eyeAt = (ex: number) => (p: Vec2) => {
  const depth = p[0] - ex;
  return { x: W / 2 - (p[1] * F) / depth, y: H / 2 + (1.6 * F) / depth, depth };
};
const opts = (ex: number, extra: Partial<PlaceOptions> = {}): PlaceOptions => ({
  project: eyeAt(ex), width: W, height: H, zoom: 18, advance: () => 8, fontSize: () => 14, maxDepth: 200, centres: true, ...extra,
});
// The quay in three OSM pieces, all named the same.
const pieces: LabelCandidate[] = [0, 1, 2].map(i => ({
  id: `kpg-${i}`, text: 'Korte Prinsengracht', kind: 'street', priority: 1, path: [[10 + i * 30, 8], [40 + i * 30, 8]] as Vec2[], maxDepth: 120,
}));

test('a name is drawn once in view when copies may not repeat on screen', () => {
  // The quay straight across the view 15 m ahead, in three pieces of 8 m (320 px each on screen).
  const across: LabelCandidate[] = [-12, -4, 4].map(y => ({ id: `across-${y}`, text: 'Korte Prinsengracht', kind: 'street', priority: 1, path: [[15, y], [15, y + 8]] as Vec2[] }));
  assert.ok(placeLabels(across, opts(0, { repeatDistance: 260 })).length > 1, 'map spacing repeats the name');
  assert.equal(placeLabels(across, opts(0, { repeatDistance: Infinity })).length, 1);
});

test('a held name keeps its world point as the eye moves', () => {
  let held: Vec2 | undefined, id = '';
  for (const ex of [0, 0.5, 1, 1.5, 2, 3]) {
    const list = pieces.map(c => (held && c.id === id ? { ...c, holdAt: held } : c));
    const [l] = placeLabels(list, opts(ex, { repeatDistance: Infinity }));
    assert.ok(l?.centreAt, `placed at eye ${ex}`);
    if (held) {
      assert.equal(l.id, id);
      assert.ok(Math.hypot(l.centreAt![0] - held[0], l.centreAt![1] - held[1]) < 0.05, `stays put at eye ${ex}: ${l.centreAt} vs ${held}`);
    }
    held = l.centreAt; id = l.id;
  }
  // Without the hold the centre slides with the visible run.
  const a = placeLabels(pieces, opts(0, { repeatDistance: Infinity }))[0].centreAt!, b = placeLabels(pieces, opts(3, { repeatDistance: Infinity }))[0].centreAt!;
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.5, 'unheld names re-centre');
});
