import assert from 'node:assert/strict';
import test from 'node:test';
import { landmarkMet, quickStartPatch, TEACH_FIRST_DEFAULT, teachFirstBriefKey, teachFirstEnabled } from './teachFirst.ts';
import { routePlaqueName } from './recallRules.ts';
import { pickReviewRoute } from './routeSelection.ts';
import { store } from '../recallStore.ts';

function tab() {
  const kept = new Map<string, string>();
  return { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => { kept.set(key, value); } };
}

test('the switch: the address wins, and the tab remembers it once route setup drops the query', () => {
  assert.equal(teachFirstEnabled(''), TEACH_FIRST_DEFAULT);
  const store = tab();
  assert.equal(teachFirstEnabled('?teach=1', store), true);
  assert.equal(teachFirstEnabled('', store), true);
  assert.equal(teachFirstEnabled('?teach=0', store), false);
  assert.equal(teachFirstEnabled('', store), false);
});

const plaque = { roadName: 'Rozengracht', currentName: 'Prinsengracht', promptName: '', candidateName: 'Rozengracht', revealed: false, learned: false };

test('a street never met shows its name while it settles; a met one is still withheld', () => {
  assert.deepEqual(routePlaqueName({ ...plaque, teaches: true }), { routeName: 'Rozengracht', answerHidden: false });
  assert.deepEqual(routePlaqueName(plaque), { routeName: '', answerHidden: true });
});

test('an open question hides the name even of a street that would be taught', () => {
  assert.equal(routePlaqueName({ ...plaque, promptName: 'Prinsengracht', teaches: true }).answerHidden, true);
});

test('the start line: first ride, nothing met on the way, one, many', () => {
  assert.equal(teachFirstBriefKey({ firstRide: true, metOnRoute: 0 }), 'mission.teach.first');
  assert.equal(teachFirstBriefKey({ firstRide: false, metOnRoute: 0 }), 'mission.teach.new');
  assert.equal(teachFirstBriefKey({ firstRide: false, metOnRoute: 1 }), 'mission.teach.metOne');
  assert.equal(teachFirstBriefKey({ firstRide: false, metOnRoute: 4 }), 'mission.teach.metMany');
});

test('a landmark is met once asked, noticed or shown on a card', () => {
  const none = { reviews: {}, sightings: {}, seenNames: [] };
  const okura = { id: 'okura', name: 'Hotel Okura' };
  assert.equal(landmarkMet(okura, none), false);
  assert.equal(landmarkMet(okura, { ...none, reviews: { okura: {} } }), true);
  assert.equal(landmarkMet(okura, { ...none, sightings: { okura: {} } }), true);
  assert.equal(landmarkMet(okura, { ...none, seenNames: ['Hotel Okura'] }), true);
});

test('start at once: a new rider bikes, a returning one keeps their settings', () => {
  assert.deepEqual(quickStartPatch(null), { travelMode: 'car', viewMode: 'chase', routePattern: 'surprise' });
  const boat = { travelMode: 'boat' as const, viewMode: 'north', routePattern: 'surprise', homeAddress: '' };
  assert.deepEqual(quickStartPatch(boat), {});
  assert.deepEqual(quickStartPatch({ ...boat, routePattern: 'free' }), { routePattern: 'surprise' });
  assert.deepEqual(quickStartPatch({ ...boat, routePattern: 'home' }), { routePattern: 'surprise' });
  assert.deepEqual(quickStartPatch({ ...boat, routePattern: 'home', homeAddress: 'Dam 1' }), {});
});

test('a review ride never ends on a hidden street when unnamed stops are off', () => {
  // Two landmarks in the centre; the due street is far north of any line between them.
  const pois = [{ id: 'a', name: 'A', lat: 52.37, lng: 4.88 }, { id: 'b', name: 'B', lat: 52.37, lng: 4.9 }];
  const due = [{ name: 'Avenhornstraat', center: [52.4, 4.89] as [number, number] }];
  assert.ok(pickReviewRoute({ pois, due })?.stop, 'the old pick ends on the due street');
  assert.equal(pickReviewRoute({ pois, due, allowStop: false }), null);
});

test('hasMetAny: false on a new profile, true once a street has shown its sign', () => {
  assert.equal(store.hasMetAny('amsterdam'), false);
  store.expose({ name: 'Nes', type: 'street', cityId: 'amsterdam', center: [52.37, 4.894] });
  assert.equal(store.hasMetAny('amsterdam'), true);
  assert.equal(store.hasMetAny('utrecht'), false);
});
