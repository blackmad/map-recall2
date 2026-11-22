// Lane buurthuizen-20261122: the community-centre sign part, its template wiring and the name rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COMMUNITY_SIGN, communitySignLines, drawCommunitySign, type CommunitySignSink } from './communitySign.ts';
import { centreName, centreSign, communityCentresEnabled, communitySignOf, communitySignWord, isCommunityCentreTags } from '../communityCentres.ts';
import { MIN_LETTER_H, retailDoor, retailFrontTris } from '../retailFront.ts';
import { RETAIL_TEMPLATES, templateForTags } from '../retailTemplates.ts';

const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };
type Call = { kind: 'panel' | 'box' | 'word'; a0: number; a1: number; z0: number; z1: number; hex: string; text?: string };
function sink(): CommunitySignSink & { calls: Call[] } {
  const calls: Call[] = [];
  return {
    calls,
    panel: (a0, a1, _o, z0, z1, hex) => { calls.push({ kind: 'panel', a0, a1, z0, z1, hex }); },
    box: (a0, a1, _o0, _o1, z0, z1, hex) => { calls.push({ kind: 'box', a0, a1, z0, z1, hex }); },
    word: (text, a0, a1, zMid, _o, maxH, hex) => { calls.push({ kind: 'word', a0, a1, z0: zMid - maxH / 2, z1: zMid + maxH / 2, hex, text }); },
  };
}

test('names: the register abbreviations and bookkeeping are cleaned, a neighbourhood prefix moves behind the kicker', () => {
  assert.equal(centreName('HvdW De Pijp', 'huis-van-de-wijk'), 'Huis van de Wijk De Pijp');
  assert.equal(centreName('BK De Dobbekamer', 'buurtkamer'), 'Buurtkamer De Dobbekamer');
  assert.equal(centreName('Zelfbeheer buurtkamer Het Baken'), 'Buurtkamer Het Baken');
  assert.equal(centreName('Bos en Lommer Gibraltarstraat buurtkamer'), 'Buurtkamer Bos en Lommer Gibraltarstraat');
  assert.equal(centreName('Sloterdijk Stationskwartier: Huis van de Wijk'), 'Huis van de Wijk Sloterdijk Stationskwartier');
  assert.equal(centreName('Buurtkamer UJ Klaren (bestaand)'), 'Buurtkamer UJ Klaren');
  assert.equal(centreName('HvdW `t Blommetje'), "Huis van de Wijk 't Blommetje");
  assert.equal(centreName('De Boeg'), 'De Boeg');
  assert.deepEqual(centreSign('Huis van de Wijk De Pijp'), { kicker: 'HUIS VAN DE WIJK', name: 'DE PIJP' });
  assert.deepEqual(centreSign('De Coenen'), { kicker: null, name: 'DE COENEN' });
  assert.deepEqual(centreSign('Buurthuis'), { kicker: null, name: 'BUURTHUIS' });
});

test('sign word: the lettering alphabet, apostrophes kept, long names lose the kicker first', () => {
  assert.equal(communitySignWord("Huis van de Wijk 't Pluspunt"), "HUIS VAN DE WIJK 'T PLUSPUNT");
  assert.equal(communitySignWord('Jeannette Noëlhuis'), 'JEANNETTE NOELHUIS');
  assert.equal(communitySignWord('Huis van de Wijk Sloterdijk Stationskwartier'), 'SLOTERDIJK STATIONSKWARTIER');
  assert.ok(communitySignWord('A'.repeat(50)).length <= 30);
});

test('OSM: club houses, scouting and venues mapped as community centres are not buurthuizen', () => {
  assert.equal(isCommunityCentreTags({ amenity: 'community_centre', name: 'De Meevaart' }), true);
  assert.equal(isCommunityCentreTags({ amenity: 'community_centre', name: 'Scouting Wartburg', community_centre: 'club_home' }), false);
  assert.equal(isCommunityCentreTags({ amenity: 'community_centre', name: 'OT301', community_centre: 'cultural_centre' }), false);
  assert.equal(isCommunityCentreTags({ amenity: 'bar', name: 'Buurtkamer Aetsveld' }), true);
  assert.equal(templateForTags({ amenity: 'community_centre', name: 'De Meevaart' }), 'communityCentre');
  // A cafe named as a buurtkamer keeps its own template path (not a community centre front).
  assert.notEqual(templateForTags({ amenity: 'bar', name: 'Buurtkamer Aetsveld' }), 'communityCentre');
  // Appended last: every older template keeps its extract index.
  assert.equal(RETAIL_TEMPLATES[RETAIL_TEMPLATES.length - 1], 'communityCentre');
  assert.equal(RETAIL_TEMPLATES.indexOf('snackbar'), 55);
});

test('plaque: a board over the door heads, under the storey top, the name and kicker inside it', () => {
  const s = sink(), span = drawCommunitySign(s, 'HUIS VAN DE WIJK DE PIJP', undefined, 0, 8, 0, 3.4, 7);
  assert.ok(span);
  assert.ok(span!.z0 >= COMMUNITY_SIGN.minBottomM - 1e-9, `bottom ${span!.z0}`);
  assert.ok(span!.z1 <= 3.4 + 0.5);
  assert.ok(span!.a0 >= 0 && span!.a1 <= 8);
  const words = s.calls.filter(c => c.kind === 'word');
  assert.deepEqual(words.map(w => w.text), ['DE PIJP', 'HUIS VAN DE WIJK']);
  assert.equal(words[1].hex, COMMUNITY_SIGN.kickerInk);
  assert.ok(words.every(w => w.a0 >= span!.a0 && w.a1 <= span!.a1));
  assert.ok(s.calls.some(c => c.kind === 'box' && c.hex === COMMUNITY_SIGN.edge));
  assert.deepEqual(communitySignLines('HUIS VAN DE WIJK DE PIJP', { kicker: false }), { kicker: null, name: 'DE PIJP' });
});

test('letters: never under the fascia minimum, a long kicker is dropped whole', () => {
  assert.equal(COMMUNITY_SIGN.minLetterM, MIN_LETTER_H);
  const s = sink();
  drawCommunitySign(s, 'HUIS VAN DE WIJK DE PIJP', undefined, 0, 2.6, 0, 3.2, 7);
  const words = s.calls.filter(c => c.kind === 'word');
  assert.ok(words.every(w => w.z1 - w.z0 >= MIN_LETTER_H - 1e-9));
  assert.ok(!words.some(w => w.text === 'HUIS VAN DE'));
});

test('wall letters: no board, the read ink, and the sign follows `at`', () => {
  const s = sink(), span = drawCommunitySign(s, 'DE COENEN', { kind: 'wall', ink: '#222222', board: '#d8c9a0', at: 0.2 }, 0, 10, 0, 3.6, 7)!;
  assert.ok(!s.calls.some(c => c.kind === 'box'));
  assert.equal(s.calls.find(c => c.kind === 'word')!.hex, '#222222');
  assert.ok((span.a0 + span.a1) / 2 < 5);
});

test('a front too narrow draws nothing', () => {
  assert.equal(drawCommunitySign(sink(), 'DE BOEG', undefined, 0, 0.8, 0, 3, 7), null);
});

test('template: retailFrontTris draws only the sign for a community centre, and no door is cut', () => {
  const input = { template: 'communityCentre' as const, word: 'DE BOEG', seed: 'x', letters: 7 };
  const tris = retailFrontTris(input, e, 1, 7, 0, 3.2);
  assert.ok(tris.length > 0);
  assert.ok(tris.every(t => t.p.every(p => p[2] >= COMMUNITY_SIGN.minBottomM - 1e-6)), 'nothing under the door heads: the ground storey stays');
  assert.equal(retailDoor(input, 1, 7), null);
  // A shop template is untouched by the part.
  const shop = retailFrontTris({ template: 'bakery', word: 'VERHAGEN', seed: 'x', letters: 7 }, e, 1, 7, 0, 3.2);
  assert.ok(shop.some(t => t.p.some(p => p[2] < 1)));
});

test('read sign: only well-formed fields pass; the flag defaults on', () => {
  assert.deepEqual(communitySignOf({ cs: { kind: 'wall', ink: '#123456', board: 'red', at: 2, kicker: false } }), { kind: 'wall', ink: '#123456', kicker: false });
  assert.equal(communitySignOf({ s: [1, 2, 3, 4] }), undefined);
  assert.equal(communitySignOf(undefined), undefined);
  assert.equal(communityCentresEnabled('?buurthuis=0'), false);
  assert.equal(communityCentresEnabled(''), true);
  assert.equal(communityCentresEnabled(null, '0'), false);
});
