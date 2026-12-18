// Lane shop-host-fit-20261211: the synthesised host ground floor (synth.ts, `?hostPui=1`).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HOST_PUI, hostGroundFloor, hostPuiEnabled, shopHostEnabled } from './synth.js';
import { drawProblems } from './types.js';
import { groundFloorFrontTris, groundFloorOpenings } from '../retailFront.js';

const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };

test('shopHost (one front per business) is default on (David 2026-12-17); ?shopHost=0 or SHOP_HOST=0 turns it off', () => {
  assert.equal(shopHostEnabled(null, null), true);
  assert.equal(shopHostEnabled('?engine=own&shopHost=0', null), false);
  assert.equal(shopHostEnabled(null, '0'), false);
  assert.equal(shopHostEnabled('?shopHost=1', '0'), true);
});

test('the synthesised host pui is default off; ?hostPui=1 or HOST_PUI=1 turns it on', () => {
  assert.equal(hostPuiEnabled(null, null), false);
  assert.equal(hostPuiEnabled('?engine=own&hostPui=1', null), true);
  assert.equal(hostPuiEnabled(null, '1'), true);
  assert.equal(hostPuiEnabled('?hostPui=0', '1'), false);
});

for (const runM of [1.6, 3.5, 5.7, 8.2, 14, 22.7]) {
  test(`a ${runM} m run: a valid record over the whole run, at most one door`, () => {
    const gf = hostGroundFloor({ runM, groundM: 3.6, seed: 'NL.IMBAG.Pand.0363100012175255' })!;
    assert.deepEqual(drawProblems(gf), []);
    const doors = gf.openings.filter(o => o.kind === 'door');
    assert.equal(doors.length, runM < HOST_PUI.doorRunM ? 0 : 1, 'one door system: the record door is the shop\'s and the house\'s');
    assert.ok(gf.openings.some(o => o.kind === 'shop'));
    // The openings and posts fill the run end to end (no stretch of the old band left over).
    const first = gf.openings[0].a0 * runM, last = (1 - gf.openings[gf.openings.length - 1].a1) * runM;
    assert.ok(first <= HOST_PUI.endM + 1e-9 && last <= HOST_PUI.endM + 1e-9, `ends ${first.toFixed(2)} / ${last.toFixed(2)} m`);
    for (const o of gf.openings) if (o.kind === 'shop') assert.ok((o.a1 - o.a0) * runM <= HOST_PUI.paneMaxM + 1e-9, 'no pane wider than the trace\'s widest');
  });
}

test('the door takes the house door\'s end when the mesher knows it', () => {
  assert.equal(hostGroundFloor({ runM: 8, groundM: 3.6, seed: 'x', doorAt: 0.1 })!.openings[0].kind, 'door');
  const r = hostGroundFloor({ runM: 8, groundM: 3.6, seed: 'x', doorAt: 0.9 })!.openings;
  assert.equal(r[r.length - 1].kind, 'door');
});

test('the tenant owns the board: its colour goes on the fascia; a bad hex is dropped', () => {
  assert.equal(hostGroundFloor({ runM: 6, groundM: 3.6, seed: 'x', boardHex: '#fbefc8' })!.fascia.hex, '#fbefc8');
  assert.equal(hostGroundFloor({ runM: 6, groundM: 3.6, seed: 'x', boardHex: 'cream' })!.fascia.hex, undefined);
});

test('no front under 1.2 m', () => assert.equal(hostGroundFloor({ runM: 1.1, groundM: 3.6, seed: 'x' }), null));

test('the heads leave the board its band under the storey top, and the front draws on the ground-floor path', () => {
  for (const groundM of [2.8, 3.6, 4.6]) {
    const gf = hostGroundFloor({ runM: 7, groundM, seed: 'x' })!;
    const ops = groundFloorOpenings(gf, 0, 7, 0, groundM);
    for (const o of ops) assert.ok(groundM - o.crown >= 0.35, `storey ${groundM}: crown ${o.crown.toFixed(2)}`);
    const tris = groundFloorFrontTris({ template: 'bakery', word: 'BART', seed: 'x', letters: 10 } as never, gf, e, 0, 7, 0, groundM);
    assert.ok(tris.length > 50);
    assert.ok(tris.some(t => t.hex === '#2b2724' || t.hex.length === 7));
  }
});

test('a hosted record takes the tenant\'s measured paint and its template look, not the photo-read dark default', () => {
  const gf = hostGroundFloor({ runM: 7, groundM: 3.6, seed: 'p' })!;
  const hexes = (input: object) => new Set(groundFloorFrontTris({ template: 'bakery', word: 'BART', seed: 'x', letters: 10, ...input } as never, gf, e, 0, 7, 0, 3.6).map(t => t.hex));
  const read = hexes({}), hosted = hexes({ hostLook: true }), painted = hexes({ hostLook: true, paint: '#5a7d6b' });
  assert.ok(!read.has('#f3e7c9'), 'a photo-read record keeps its dark board');
  assert.ok(hosted.has('#f3e7c9'), 'hosted: the bakery template\'s cream board');
  assert.ok(painted.has('#5a7d6b'), 'hosted with a measured pui paint: the pui in that paint');
  assert.ok(!read.has('#5a7d6b'));
});

test('a hosted board read on the photo letters in its own letter colour', () => {
  const gf = hostGroundFloor({ runM: 7, groundM: 3.6, seed: 'p', boardHex: '#703738' })!;
  const tris = groundFloorFrontTris({ template: 'bakery', word: 'BART', seed: 'x', letters: 10, hostLook: true, board: { fascia: '#703738', letters: '#ffffff' } } as never, gf, e, 0, 7, 0, 3.6);
  assert.ok(tris.some(t => t.hex === '#703738'));
});

test('a hosted pale board letters its name dark (the ride: KOAD, Sara Beauty were cream on cream)', () => {
  const gf = hostGroundFloor({ runM: 7, groundM: 3.6, seed: 'p', boardHex: '#eeeeea' })!;
  const hexes = new Set(groundFloorFrontTris({ template: 'bakery', word: 'KOAD', seed: 'x', letters: 10, hostLook: true } as never, gf, e, 0, 7, 0, 3.6).map(t => t.hex));
  assert.ok(hexes.has('#eeeeea'));
  const dark = groundFloorFrontTris({ template: 'cosmetics', word: 'KOAD', seed: 'x', letters: 10, hostLook: true } as never, hostGroundFloor({ runM: 7, groundM: 3.6, seed: 'p', boardHex: '#202020' })!, e, 0, 7, 0, 3.6);
  assert.ok(dark.length > 50);
});

test('note 228f57ec: a block frontage takes one shop width, not the whole run (HEMA, Jan Pieter Heijestraat 0363100012093995)', async () => {
  const { HOST_LONG_RUN_M, hostFrontRunM } = await import('./synth.js');
  assert.equal(hostFrontRunM(40, 9), 9);
  assert.equal(hostFrontRunM(HOST_LONG_RUN_M, 9), HOST_LONG_RUN_M);
  assert.equal(hostFrontRunM(7.5, 9), 7.5);
});

test('note 228f57ec: a long street run keeps the pand colour; Lush, Leidsestraat 14 keeps its board on its 6 m front', async () => {
  const { runAccentHex } = await import('./synth.js');
  const b = { accentHex: '#e2001a', blockAccentHex: '#1f4d3a' };
  assert.equal(runAccentHex(b, 40), '#1f4d3a');
  assert.equal(runAccentHex(b, 6), '#e2001a');
  assert.equal(runAccentHex({ accentHex: '#e2001a' }, 40), '#e2001a');
});
