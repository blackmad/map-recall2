import assert from 'node:assert/strict';
import { CARD_STRIP, dpadLayout, isInsideDpad, streetPadButtonAt } from '../touchControls.ts';
import test from 'node:test';
import { hudLayout } from '../hudLayout.ts';
import { COMPACT_MAX_BACKING_SCALE, hudBackingCapFromSearch, MAX_BACKING_SCALE, resolveViewport } from '../viewport.ts';
import { longestWord, needleDegrees, rideHudModel, signLines, type RideHudInput } from './rideHud.ts';

const input: RideHudInput = {
  compact: false, stacked: false, street: 'Spui', hidden: false, neighborhood: 'Centrum', reveal: false,
  score: '0 / 0 named', attempts: 0, rule: '', feedback: '', goal: null,
};

test('a ride that has asked nothing shows no score', () => {
  assert.deepEqual(rideHudModel(input).notes, []);
  assert.deepEqual(rideHudModel({ ...input, score: '1 / 1 named', attempts: 1 }).notes, [{ id: 'score', text: '1 / 1 named' }]);
  assert.deepEqual(rideHudModel({ ...input, score: null, attempts: 3 }).notes, []);
});

test('the name under question never reaches the page', () => {
  const model = rideHudModel({ ...input, street: 'Rozengracht', hidden: true });
  assert.equal(model.here?.hidden, true);
  assert.ok(!JSON.stringify(model).includes('Rozengracht'));
});

test('an unnamed way shows the neighbourhood, and nowhere shows nothing', () => {
  assert.deepEqual(rideHudModel({ ...input, street: '' }).here, { name: 'Centrum' });
  assert.equal(rideHudModel({ ...input, street: '', neighborhood: '' }).here, null);
});

test('the needle points up for straight ahead and turns in steps', () => {
  assert.equal(needleDegrees(-Math.PI / 2), 0);
  assert.equal(needleDegrees(0), 92);
  assert.equal(needleDegrees(Math.PI), 272);
  assert.equal(needleDegrees(null), null);
  assert.equal(needleDegrees(-Math.PI / 2 + 0.01), needleDegrees(-Math.PI / 2 + 0.02));
});

test('on a portrait phone the minimap stands beside the signs, top right, and nothing opens over it', () => {
  const viewport = resolveViewport({ windowWidth: 390, windowHeight: 844, touch: true });
  for (const rideCards of [{ here: 60, goal: 103 }, { here: 44, goal: 0 }, { here: 90, goal: 160 }]) {
    const layout = hudLayout({ viewport, tripWidth: 180, rideCards });
    assert.equal(layout.minimap.y, layout.recall.y);
    assert.equal(layout.minimap.x + layout.minimap.width, layout.recall.x + layout.recall.width);
    assert.ok(layout.compass.y >= layout.minimap.y + layout.minimap.height, JSON.stringify(rideCards));
    assert.ok(layout.compass.y >= layout.recall.y + rideCards.here + rideCards.goal, JSON.stringify(rideCards));
  }
});

test('the turn buttons stand above the card strip, and only a card higher than the strip lifts them', () => {
  const viewport = { ...resolveViewport({ windowWidth: 402, windowHeight: 712, touch: true }), streetPad: true };
  const bottomOf = (cardHeight?: number) => { const { left } = dpadLayout({ ...viewport, cardHeight })!.buttons!; return left.y + left.height; };
  assert.equal(bottomOf(), bottomOf(CARD_STRIP));
  assert.equal(bottomOf(), bottomOf(120));
  assert.ok(bottomOf(230) <= viewport.height - 230);
});

test('turning round is offered once the bike has set off; the two arrows do not move', () => {
  const viewport = { ...resolveViewport({ windowWidth: 402, windowHeight: 712, touch: true }), streetPad: true };
  const parked = dpadLayout({ ...viewport, parked: true })!, riding = dpadLayout(viewport)!;
  assert.equal(parked.buttons!.back, null);
  assert.deepEqual(parked.buttons!.left, riding.buttons!.left);
  assert.deepEqual(parked.buttons!.right, riding.buttons!.right);
  const back = riding.buttons!.back!, at = { x: back.x + back.width / 2, y: back.y + 6 };
  assert.equal(streetPadButtonAt(at, riding), 'back');
  assert.equal(isInsideDpad(at, riding), true);
  assert.equal(isInsideDpad(at, parked), false);
  assert.equal(streetPadButtonAt(at, parked), 'right');
});

test('the turn to find is said above the sign, and never over a withheld name', () => {
  assert.equal(rideHudModel({ ...input, neighborhood: '', lead: 'Your next turn' }).lead, 'Your next turn');
  assert.equal(rideHudModel({ ...input, hidden: true, lead: 'Your next turn' }).lead, undefined);
  assert.equal('lead' in rideHudModel(input), false);
});

test('a street named like its neighbourhood is said once; a real neighbourhood stays', () => {
  assert.equal(rideHudModel({ ...input, street: 'Narva-eiland', neighborhood: 'Narva-eiland' }).here?.sub, undefined);
  assert.equal(rideHudModel({ ...input, street: 'Narva-eiland', neighborhood: 'Narva Eiland' }).here?.sub, undefined);
  assert.equal(rideHudModel({ ...input, street: 'Spui', neighborhood: 'Centrum' }).here?.sub, 'Centrum');
});

test('a sign sizes its type by the longest word, not the whole name', () => {
  assert.equal(longestWord('Utrechtsestraat'), 15);
  assert.equal(longestWord('Eerste Weteringdwarsstraat'), 19.8, 'a W is wider');
  assert.equal(longestWord('Homomonument'), 13.2, 'an M is wider');
  assert.equal(longestWord('Narva-eiland'), 6);
  assert.equal(longestWord(''), 1);
});

test('a long name goes on two lines, broken where the longer line is shortest', () => {
  assert.deepEqual(signLines('Nieuwe Keizersgracht'), ['Nieuwe', 'Keizersgracht']);
  assert.deepEqual(signLines('Eerste Weteringdwarsstraat'), ['Eerste', 'Weteringdwarsstraat']);
  assert.deepEqual(signLines('Burgemeester de Vlugtlaan'), ['Burgemeester', 'de Vlugtlaan']);
  assert.deepEqual(signLines('Van Baerlestraat'), ['Van Baerlestraat']);
  assert.deepEqual(signLines('Commandeursdwarsstraat'), ['Commandeursdwarsstraat']);
});

test('the story stands first under the sign, and never under a withheld name or the turn to find', () => {
  const story = 'After the lock (spui) that stood here.';
  assert.deepEqual(rideHudModel({ ...input, story, rule: 'Walk' }).notes.map(note => note.id), ['story', 'rule']);
  assert.deepEqual(rideHudModel({ ...input, story, hidden: true }).notes, []);
  assert.deepEqual(rideHudModel({ ...input, story, lead: 'Your next turn' }).notes, []);
});

test('compact 2D HUD canvas caps backing scale at 2x by default and honours ?hudDpr=3', () => {
  const phone = resolveViewport({ windowWidth: 402, windowHeight: 874, devicePixelRatio: 3, touch: true });
  assert.equal(phone.mode, 'compact');
  assert.equal(phone.backingScale, COMPACT_MAX_BACKING_SCALE);
  const phone3x = resolveViewport({
    windowWidth: 402, windowHeight: 874, devicePixelRatio: 3, touch: true,
    maxBackingScale: hudBackingCapFromSearch('?hudDpr=3'),
  });
  assert.equal(phone3x.backingScale, MAX_BACKING_SCALE);
  const desktop = resolveViewport({ windowWidth: 1280, windowHeight: 720, devicePixelRatio: 3, touch: false });
  assert.equal(desktop.mode, 'desktop');
  assert.equal(desktop.backingScale, MAX_BACKING_SCALE);
});
