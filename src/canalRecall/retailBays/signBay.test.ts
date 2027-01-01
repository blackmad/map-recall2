// Sign bays (David 2026-12-21, Jan Evertsenstraat and the HEMA block on Kinkerstraat): the tenant's sign stands in the
// building's own slot, and a shop set back in an arcade is still found from the pand's outline.
//   node --import tsx --test src/canalRecall/retailBays/signBay.test.ts
import test from 'node:test';
import { shorterNames } from '../retailFront.js';
import assert from 'node:assert/strict';
import { retailFrontTris, type RetailFrontInput } from '../retailFront.js';
import { luifelSignSlots } from '../buildingRecipe/luifel.js';
import { bayFronts } from './mesh.js';
import { clearStretch, signBoard, signSlotProblems, type SignContent } from './signBay.js';
import { mapSignSlots, type RetailBay, type SignSlot } from './types.js';

const wall = { x0: 0, y0: 0, x1: 10, y1: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 10 } as unknown as Parameters<typeof retailFrontTris>[1];
const front = (o: Partial<RetailFrontInput> & Record<string, unknown>) => retailFrontTris({ template: 'boutique', at: [4.87, 52.36], seed: 's', word: 'VOLENDAM', letters: 3, faces: 5, ...o } as RetailFrontInput, wall, 0, 10, 0, 3.2);
const out = (t: { p: number[][] }) => Math.max(...t.p.map(p => -p[1]));
const board: SignSlot = { y0: 3.5, y1: 4.1, outM: 2, mount: 'board' };

test('the board is as wide as its lettering needs, keeps off the shop\'s ends and stands on two legs over a canopy', () => {
  const fit: SignContent['fit'] = (avail, h) => ({ widthM: Math.min(avail, 3), heightM: h });
  const b = signBoard({ ...board, footM: 3.2 }, 0, 10, 0, fit)!;
  assert.ok(b.a1 - b.a0 > 3 && b.a1 - b.a0 < 4 && Math.abs((b.a0 + b.a1) / 2 - 5) < 1e-9);
  assert.equal(b.legs.length, 2);
  assert.equal(signBoard(board, 0, 10, 0, fit)!.legs.length, 0, 'fixed to its beam: no legs');
  assert.ok(signBoard(board, 0, 2, 0, fit)!.a0 >= 0.25);
  assert.equal(signBoard(board, 0, 1, 0, fit), null, 'too narrow a piece');
  assert.equal(signBoard(board, 0, 10, 0, () => null), null, 'nothing legible: no blank board');
});

test('a front with a sign slot letters the slot and not its own fascia; a quiet one letters nothing', () => {
  const plain = front({ template: 'bike' }), signed = front({ template: 'bike', signBay: { main: board } }), quiet = front({ template: 'bike', signBay: { main: board, quiet: true } });
  const lettered = (ts: typeof plain) => ts.filter(t => t.layer !== undefined && t.layer >= 3 && t.p.every(p => p[2] > 2.4));
  assert.ok(lettered(plain).length > 0 && lettered(plain).every(t => out(t) < 1.5));
  assert.ok(lettered(signed).length > 0 && lettered(signed).every(t => out(t) > 2));
  assert.equal(lettered(quiet).length, 0);
});

test('a narrow fascia of an old shop front keeps its name (Haarlemmerdijk 136-142, 22 cm): the lettering takes the whole board', () => {
  for (const h of [0.16, 0.22, 0.26, 0.3]) {
    const main: SignSlot = { ...board, y0: 3, y1: 3 + h, outM: 0.12 }, ts = front({ word: 'DEKSELS', signBay: { main } }).filter(t => t.layer !== undefined && t.layer >= 3 && t.p.every(p => p[2] > 2.8));
    assert.ok(ts.length > 0, `${h} m`);
    assert.ok(ts.every(t => t.p.every(p => p[2] > 3 + h / 2 - 0.16 && p[2] < 3 + h / 2 + 0.16)), 'on its own fascia');
  }
});

test('Volendam and Hoogstins (Kinkerstraat): a name the template\'s face cannot set in the slot falls back to the bold sans', () => {
  for (const [template, word] of [['fishmonger', 'VOLENDAM'], ['books', 'HOOGSTINS']] as const)
    assert.ok(front({ template, word, signBay: { main: board } }).some(t => t.layer !== undefined && out(t) > 2), word);
});

test('loose letters on a beam: a chain\'s name goes before its logo card, on the beam\'s own colour', () => {
  const logo = { layer: 9, rect: [0, 0, 1, 1], aspect: 1 };
  const main: SignSlot = { ...board, mount: 'letters', behindHex: '#848680' };
  const ts = front({ word: 'HEMA', logo, signBay: { main } } as never).filter(t => out(t) > 1.9);
  assert.ok(ts.length > 0 && ts.every(t => t.layer !== 9));
  assert.ok(front({ word: 'HEMA', logo, signBay: { main: board } } as never).some(t => out(t) > 1.9 && t.layer === 9), 'a board carries the logo');
});

test('letters on a beam keep off the piers that run through it: the widest clear stretch, the middle one among equals', () => {
  const main: SignSlot = { ...board, mount: 'letters', clearM: [[0, 1.5], [2.4, 9], [10, 16.7]] };
  assert.deepEqual(clearStretch(main, 0, 16.7), [2.4, 9]);
  assert.deepEqual(clearStretch({ ...board, mount: 'letters' }, 0, 8), [0, 8]);
  assert.deepEqual(mapSignSlots({ main }, y => y, s => s - 9.5).main!.clearM![2], [0.5, 16.7 - 9.5], 'a second unit\'s piece counts from its own start');
});

test('the low sign places of old houses (Damstraat, 2.5 m of shop, 0.47 m high) letter a one-word name too', () => {
  const low: SignSlot = { y0: 3.65, y1: 4.12, outM: 0.12 };
  const at = (len: number, word: string) => retailFrontTris({ template: 'boutique', at: [4.87, 52.36], seed: 's', word, letters: 3, faces: 5, signBay: { main: low } } as unknown as RetailFrontInput, { ...wall, x1: len, len } as never, 0, len, 0, 3.4);
  for (const [len, word] of [[2.5, 'FRITES'], [2.5, 'ARGENTINOS'], [3, 'BAVARIA'], [3.4, 'WOK TO WALK']] as const)
    assert.ok(at(len, word).some(t => t.layer !== undefined && t.layer >= 3 && t.p.every(p => p[2] > 3.5)), `${word} on ${len} m`);
  assert.equal(at(1.9, 'TER MARSCH & COMPANY').filter(t => t.layer !== undefined && t.layer >= 3 && t.p.every(p => p[2] > 3.5)).length, 9 * 2, 'TER MARSCH in small print, never only TER');
});

const origin = { lng: 4.87, lat: 52.365 }, kx = 111320 * Math.cos(origin.lat * Math.PI / 180);
const ll = (x: number, y: number): [number, number] => [origin.lng + x / kx, origin.lat + y / 110540];
const bay = (x0: number, x1: number, y: number, o: Partial<RetailBay> = {}): RetailBay => ({ pandId: '0363100012093995', model: 'kinkerstraat-265', mode: 'open', a: ll(x0, y), b: ll(x1, y), y0: 0.1, y1: 3.4, depthM: 4, ...o });
const withBays = <T>(f: () => T): T => { const g = globalThis as { __canalRecallRetailBays?: boolean }; g.__canalRecallRetailBays = true; try { return f(); } finally { delete g.__canalRecallRetailBays; } };

test('one shop over several bays: only the bay at the shop signs, unless a bay has a sign of its own (HEMA on both streets)', () => {
  const main: SignSlot = { ...board, mount: 'letters' };
  const run = (each?: true) => withBays(() => bayFronts([bay(0, 8, 0, { signs: { main } }), bay(9, 17, 0, { signs: {} }), bay(18, 26, 0, { signs: { main: { ...main, ...(each ? { each } : {}) } } })],
    { template: 'hema', at: ll(4, 0), word: 'HEMA' }, origin)).map(p => [p.front.word, (p.front.signBay as { quiet?: true }).quiet]);
  assert.deepEqual(run(), [['HEMA', undefined], [undefined, true], [undefined, true]]);
  assert.deepEqual(run(true), [['HEMA', undefined], [undefined, true], ['HEMA', undefined]]);
});

test('an arcade\'s shop: units on the pand\'s outline reach the set-back bay, and one unit alone is that bay\'s shop', () => {
  const s = (x0: number, x1: number) => [...ll(x0, 0), ...ll(x1, 0)] as [number, number, number, number];
  const f = { template: 'boutique', at: ll(4, 0), word: 'GSM WEST', units: [{ template: 'boutique', s: s(0, 8), word: 'ZEEMAN' }, { template: 'salon', s: s(10, 18), word: 'REALHAIR' }] };
  const words = (o: Partial<RetailBay>) => withBays(() => bayFronts([bay(0, 8, 4.5, o), bay(10, 18, 4.5, o)], f, origin)).map(p => p.front.word);
  assert.deepEqual(words({ setbackM: 4.5 }), ['ZEEMAN', 'REALHAIR']);
  assert.ok(!words({}).includes('REALHAIR'), 'without the set-back the bays are drawn as before');
});

test('slots a sign can stand in: the canopy\'s own are, a sliver or one at head height is not', () => {
  for (const e of ['gutter', 'nose'] as const) assert.deepEqual(signSlotProblems(luifelSignSlots({ edge: e, under: true }, 3.0), e), []);
  assert.equal(signSlotProblems({ main: { ...board, y1: 3.55 } }, 'x').length, 1);
  assert.equal(signSlotProblems({ main: { ...board, y0: 1.2, y1: 1.7 } }, 'x').length, 1);
  assert.equal(signSlotProblems({ main: { ...board, outM: 7 } }, 'x').length, 1);
});

test('one store behind several signed bays has one door on each street, and none where the photos show only glass (De Opgang, David 2026-12-22)', () => {
  const each = { signs: { main: { ...board, each: true as const } } };
  const run = (bays: RetailBay[]) => withBays(() => bayFronts(bays, { template: 'telecom', at: ll(4, 0), word: 'MEDIAMARKT', units: [{ template: 'telecom', word: 'MEDIAMARKT', s: [...ll(0, 0), ...ll(26, 0)] }] }, origin)).map(p => [p.front.word, !!p.front.noDoor]);
  assert.deepEqual(run([bay(0, 8, 0, each), bay(9, 17, 0, each), bay(18, 26, 0, each)]), [['MEDIAMARKT', false], ['MEDIAMARKT', true], ['MEDIAMARKT', true]]);
  assert.deepEqual(run([bay(0, 8, 0, { ...each, door: false }), bay(9, 17, 0, each)]), [['MEDIAMARKT', true], ['MEDIAMARKT', false]]);
  // round the corner (HEMA): the window nearest the shop's point cannot take the door, the signed bays there share one
  const side = (y0: number, y1: number, o: Partial<RetailBay> = {}): RetailBay => ({ ...bay(0, 8, 0, o), a: ll(0, y0), b: ll(0, y1) });
  const store = withBays(() => bayFronts([bay(1, 8, 0), side(1, 5), side(6, 10, each), side(11, 15, each)], { template: 'hema', at: ll(4, 0), word: 'HEMA' }, origin));
  assert.deepEqual(store.map(p => [p.front.word, !!p.front.noDoor || !!p.front.bayWindow]), [['HEMA', false], [undefined, true], ['HEMA', false], ['HEMA', true]]);
});

test('a unit\'s word and door go on the bay that may have a door, not on a wider window (Decathlon, Bilderdijkstraat 49)', () => {
  const f = { template: 'etos', at: ll(40, 0), word: 'ETOS', units: [{ template: 'clothes', word: 'DECATHLON', chain: { fascia: '#fff', letters: '#000', word: 'Decathlon' }, s: [...ll(0, 0), ...ll(20, 0)] }] };
  const p = withBays(() => bayFronts([bay(0, 5, 0, { door: false }), bay(6, 10, 0), bay(11, 16.5, 0, { door: false })], f as never, origin)).map(q => [q.front.word, !!q.front.noDoor, (q.front.chain as { shop?: string }).shop]);
  assert.deepEqual(p, [[undefined, true, 'Decathlon'], ['DECATHLON', false, undefined], [undefined, true, 'Decathlon']]);
});

test('a bay\'s own glass: one wide pane, a lower crossbar, and the photo\'s frame colour over the chain\'s (Carl Denig, Coolblue 2026-12-25)', () => {
  const plain = front({}), wide = front({ glass: { paneM: 10, headM: 2, frame: '#e8e6de', lights: '#2c3230' } });
  assert.ok(wide.length < plain.length, 'fewer uprights');
  assert.deepEqual(front({ glass: undefined }), plain, 'absent: the same front');
  const hexes = new Set(wide.map(t => (t as unknown as { hex?: string }).hex));
  assert.ok(hexes.has('#e8e6de') && hexes.has('#2c3230'), [...hexes].join(' '));
});

test('a long name over one old shop window goes on whole, in small print (Prinsengracht 122, 2.5 m)', () => {
  const main: SignSlot = { y0: 3.36, y1: 3.7, outM: 0.11 };
  const at = (len: number, word: string) => retailFrontTris({ template: 'boutique', at: [4.87, 52.36], seed: 's', word, letters: 3, faces: 5, signBay: { main } } as unknown as RetailFrontInput, { ...wall, x1: len, len } as never, 0, len, 0, 3.2)
    .filter(t => t.layer !== undefined && t.layer >= 3 && t.p.every(p => p[2] > 3.3));
  const ts = at(2.49, 'DUIJN HORECAMAKELAARS');
  assert.equal(ts.length, 20 * 2, 'every letter');
  assert.ok(ts.every(t => t.p.every(p => p[0] > 0.08 && p[0] < 2.41)), 'inside the shop');
  assert.equal(at(1.39, 'KAPSALON JEROEN BRUGGEMAN').length, 6 * 2, 'under 10 cm caps: the name gets shorter instead');
});

test('a name too long for its board loses its last words, never down to a common word', () => {
  assert.deepEqual(shorterNames('HOENSON VRIJETIJDSKLEDING'), ['HOENSON VRIJETIJDSKLEDING', 'HOENSON']);
  assert.deepEqual(shorterNames('THE SUN OF LISBON'), ['THE SUN OF LISBON']);
  assert.deepEqual(shorterNames('LA FUCINA'), ['LA FUCINA']);
  assert.deepEqual(shorterNames('COFFEESHOP GREEN PLACE'), ['COFFEESHOP GREEN PLACE', 'GREEN PLACE', 'GREEN']);
  assert.deepEqual(shorterNames('AMSTERDAM'), ['AMSTERDAM']);
});
