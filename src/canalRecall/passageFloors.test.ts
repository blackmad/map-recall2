// Buildings over a passage (passageFloors.ts): the storeys over the road are the storeys beside it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deckFloorM, deckLayout, isPassageDeck, MIN_HEADROOM_M, underDeck } from './passageFloors.ts';
import type { RunLayout } from './facadeLayout.ts';

test('only the raised piece of a passage building is a deck', () => {
  assert.ok(isPassageDeck('passage:NL.IMBAG.Pand.0363100012144674:1', 3.5));
  assert.ok(!isPassageDeck('passage:NL.IMBAG.Pand.0363100012144674:0', 0));
  assert.ok(!isPassageDeck('NL.IMBAG.Pand.0363100012144674', 3.5));
});

test('the deck starts on a floor line of its building, never lower than a rider needs, never at the roof', () => {
  for (const [h, n] of [[9, 3], [12, 4], [15.5, 5], [11, 4]]) {
    const at = deckFloorM(h, n, 3.5), storey = h / n;
    assert.ok(at >= MIN_HEADROOM_M && at < h, `${h} m, ${n} storeys: ${at}`);
    assert.ok(Math.abs(at / storey - Math.round(at / storey)) < 1e-9);
  }
  assert.equal(deckFloorM(4.5, 1, 3.5), 3.5, 'a single storey has no line to start on');
});

test('Potvisstraat: every floor line over the road is one of the wall beside it', () => {
  const whole = { storeys: 3, storeyM: 3, groundM: 3, doorBays: [1] } as unknown as RunLayout, top = 12;
  for (const exposed of [9, 8.5, 7.5, 6]) {
    const l = deckLayout(whole, exposed)!;
    assert.ok(Math.abs(l.groundM + l.storeys * l.storeyM - exposed) < 1e-9, 'the wall is filled');
    assert.deepEqual(l.doorBays, [], 'no front door in the air');
    for (let s = 0; s < l.storeys; s++) { const line = top - (l.storeys - s) * l.storeyM; assert.ok([3, 6, 9].some(z => Math.abs(z - line) < 0.01), `${exposed} m shows a line at ${line}`); }
  }
  assert.equal(deckLayout(null, 9), null);
});

test('a wall along the passage is under its deck; one beside an ordinary neighbour is not', () => {
  const deck = { a0: 0, a1: 0.9, z0: 3.5, other: 'passage:NL.IMBAG.Pand.0363100012144674:1' };
  assert.ok(underDeck([deck], 0));
  assert.ok(!underDeck([{ ...deck, a1: 0.3 }], 0));
  assert.ok(!underDeck([{ ...deck, other: 'NL.IMBAG.Pand.0363100012144675' }], 0));
  assert.ok(!underDeck([deck], 3.5));
  assert.ok(!underDeck(undefined, 0));
});
