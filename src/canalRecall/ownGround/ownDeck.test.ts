import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GroundSurface, type HeightFn } from './surface.js';
import { foreignDecks, ownSlabHeight } from './ownDeck.js';
import { deckLevelHeight } from './roadSurfaces.js';
import type { DeckProfile } from '../elevation/bridgeDeck.js';

const N = 41;
/** A flat world with one high bridge along y = 12, 4 m over the ground, 8 m wide. */
function highBridge(top = 4) {
  const line = (f: (i: number) => number) => Float64Array.from({ length: N }, (_, i) => f(i));
  const profile = { id: 'HIGH', name: 'HIGH', family: 'way-deck', x: line(i => i), y: line(() => 12), s: line(i => i), h: line(() => 0), halfWidth: line(() => 4), water: [15, 25], deck: [0, 40], bbox: [0, 8, 40, 16] } as unknown as DeckProfile;
  const deck = { profile, z: line(() => top), ends: [top, top], span: [0, 40], ease: 0 } as unknown as GroundSurface['decks'][number];
  const surface = { decks: [deck], ground: () => 0, height: () => 0 } as unknown as GroundSurface;
  const without = (not: ReadonlySet<GroundSurface['decks'][number]>): HeightFn => deckLevelHeight(surface, [0, -60, 40, 40], 60, true, () => 0, not);
  return { deck, surface, without };
}
const rect = (x0: number, y0: number, x1: number, y1: number) => ({ flat: [x0, y0, x1, y0, x1, y1, x0, y1], tris: [0, 1, 2, 0, 2, 3] });

test('a low bridge that ends beside a high one keeps its own level (Korte Prinsengracht, OSM 92316879)', () => {
  const { deck, surface, without } = highBridge(), p = rect(18, -40, 21, 6);
  assert.equal(without(new Set())(19, 0), 4, 'the high deck reaches 15 m beside itself');
  assert.equal(without(new Set())(19, -20), 0);
  const not = foreignDecks(surface.decks, p.flat, p.tris, without);
  assert.deepEqual([...not], [deck]);
  assert.equal(without(not)(19, 0), 0);
});

test('a carriageway beside it, less than a passage higher, is no bridge over it (Westrandweg, OSM 1093974657)', () => {
  const p = rect(18, -40, 21, 6);
  assert.deepEqual([1.9, 2.6].map(top => { const { surface, without } = highBridge(top); return foreignDecks(surface.decks, p.flat, p.tris, without).size; }), [0, 1]);
});

test('the high bridge\'s own pieces keep its level: on it, and the pavement beside it', () => {
  const { surface, without } = highBridge();
  for (const p of [rect(2, 9, 38, 15), rect(2, 4, 38, 7), rect(10, -2, 14, 14)]) assert.equal(foreignDecks(surface.decks, p.flat, p.tris, without).size, 0);
});

test('the slab of a low bridge does not climb on to the high one past its end, and follows a bank that rises', () => {
  const ring: [number, number][] = [[0, 0], [2, 0], [2, 30], [0, 30]], ground = (_x: number, y: number) => (y > 60 ? 3 : 0.3);
  const h = ownSlabHeight(ring, (x, y) => (y > 31 && y < 40 ? 3.9 : ground(x, y)), ground);
  assert.deepEqual([h(1, 10), h(1, 35), h(1, 70)], [0.3, 0.3, 3]);
});

test('a deck that comes down to the street at a declared end is the road\'s own, however little of it was measured (IJdoornlaan, OSM 324836075)', () => {
  const { deck, surface, without } = highBridge(), p = rect(18, -40, 21, 12);
  assert.equal(foreignDecks(surface.decks, p.flat, p.tris, without).size, 1);
  const landed = (landing: [number, number]) => { (deck.profile as { landing?: [number, number] }).landing = landing; return foreignDecks(surface.decks, p.flat, p.tris, without).size; };
  assert.equal(landed([0, 18]), 0, 'the piece lies where the deck comes down');
  assert.equal(landed([0, 7]), 1, 'the line is 12 m further on');
});
