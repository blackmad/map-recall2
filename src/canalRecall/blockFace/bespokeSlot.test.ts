/**
 * Bespoke slots (bespokeSlot.ts, the 2D sweep of 2026-12-18): which bespoke front hands a stale logo or a closed shop to
 * the live layer and which is kept; live names matched exactly (as tokens); the text rewrite keeps the file's formatting.
 *   node --import tsx --test src/canalRecall/blockFace/bespokeSlot.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {aliasMatches, applyBespokeSlots, decideBespoke, liveMatches, nameKey} from './bespokeSlot.ts';
import {rewriteShopfrontObjects} from './retailSlotMigrate.ts';

const logo = (t: string) => ['DIOR', 'PRADA', 'CELINE', 'ZADIG & VOLTAIRE', 'MASSIMO DUTTI', 'BVLGARI', 'BOSS', 'WEEKEND'].includes(t.toUpperCase()) ? {slug: t} : null;
const lux = (o: object = {}) => ({colour: '#1c1c1a', fascia: true, display: '#e8c890', ...o});

test('nameKey / liveMatches: exact as tokens, never a near spelling', () => {
  assert.equal(nameKey('Zadig & Voltaire'), 'ZADIG VOLTAIRE');
  assert.equal(nameKey('Schaap en Citroen'), 'SCHAAP CITROEN');
  assert.equal(nameKey('Hermès'), 'HERMES');
  assert.ok(liveMatches('ZADIG & VOLTAIRE', ['ZADIG VOLTAIRE']));
  assert.ok(!liveMatches('MASSIMO DUTTI', ['MASSIMU DUTTI']));
  assert.ok(!liveMatches('BOSS', ['Hugo Boss']));
  assert.ok(!liveMatches('&', ['']));
});

test('aliasMatches: one brand under another spelling (PC Hooftstraat 73, 76, 118-120D, 131, 140), never another brand', () => {
  assert.ok(aliasMatches('BVLGARI', ['BULGARI']));
  assert.ok(aliasMatches('Bvlgari', ['bulgari']));
  assert.ok(aliasMatches('ZEGNA', ['ERMENEGILDO']));
  assert.ok(aliasMatches('Zegna', ['Ermenegildo Zegna']));
  assert.ok(aliasMatches('BOSS', ['hugo boss', 'Hugo Boss']));
  assert.ok(aliasMatches('MASSIMO DUTTI', ['MASSIMU DUTTI']));
  assert.ok(aliasMatches('VAN CLEEF & ARPELS', ['VAN CLEEF']));
  assert.ok(aliasMatches('Van Cleef & Arpels', ['Van Cleef and Arpels']));
  assert.ok(aliasMatches('Hermès', ['HERMES PARIS']), 'containment, accents folded');
  // Other brands on the same street: never an alias.
  assert.ok(!aliasMatches('WEEKEND', ['MAX MARA']));
  assert.ok(!aliasMatches('IWC', ['CARTIER']));
  assert.ok(!aliasMatches('CELINE', ['KAREN MILLEN']));
  assert.ok(!aliasMatches('FENDI', ['JIMMY CHOO']));
  // Containment is by whole tokens, and at least 4 letters: no substring or short-token matches.
  assert.ok(!aliasMatches('DIOR', ['DIORAMA']));
  assert.ok(!aliasMatches('S', ['CHURCH S']));
  assert.ok(!aliasMatches('&', ['']));
});

test('decideBespoke: a logo of the live brand under another spelling is kept', () => {
  const a = decideBespoke(lux({sign: {text: 'BVLGARI', textColour: '#fff'}}), false, ['BULGARI'], logo);
  assert.equal(a.kind, 'keep');
  assert.match(a.why, /same brand as live tenant \(alias\); bespoke logo kept/);
  assert.equal(decideBespoke(lux({sign: {text: 'BOSS', textColour: '#fff'}}), false, ['Hugo Boss'], logo).kind, 'keep');
  assert.equal(decideBespoke(lux({sign: {text: 'MASSIMO DUTTI', textColour: '#fff'}}), false, ['MASSIMU DUTTI'], logo).kind, 'keep');
  assert.equal(decideBespoke(lux({sign: {text: 'WEEKEND', textColour: '#fff'}}), false, ['MAX MARA'], logo).kind, 'retail-slot');
});

test('decideBespoke: kept by default; a stale logo or a closed shop over a named tenant goes to the live layer', () => {
  assert.equal(decideBespoke(lux(), false, [], logo).kind, 'keep');
  // Logo of the live tenant: kept.
  assert.equal(decideBespoke(lux({sign: {text: 'PRADA', textColour: '#fff'}}), false, ['PRADA'], logo).kind, 'keep');
  // Logo, no named live record: not known to be stale, kept.
  assert.equal(decideBespoke(lux({sign: {text: 'PRADA', textColour: '#fff'}}), false, [], logo).kind, 'keep');
  // Logo of another business: a retail slot when the front can be one...
  assert.equal(decideBespoke(lux({sign: {text: 'CELINE', textColour: '#fff'}}), false, ['KAREN MILLEN'], logo).kind, 'retail-slot');
  // ...an arched head too since 2026-12-18 (the slot keeps the arch, retailSlot.ts retailFanlight)...
  assert.equal(decideBespoke(lux({head: 'round', sign: {text: 'DIOR', textColour: '#fff'}}), false, ['CHANEL'], logo).kind, 'retail-slot');
  // ...else kept as it is (an arched head under a canopy, a historic ground front).
  assert.equal(decideBespoke(lux({head: 'round', awning: {style: 'rigid', colour: '#333333'}, sign: {text: 'DIOR', textColour: '#fff'}}), false, ['CHANEL'], logo).kind, 'keep');
  assert.equal(decideBespoke(lux({sign: {text: 'DIOR', textColour: '#fff'}}), true, ['CHANEL'], logo).kind, 'keep');
  // A plain text sign (no drawn logo) is not judged.
  assert.equal(decideBespoke(lux({sign: {text: 'BAKKERIJ', textColour: '#fff'}}), false, ['VAN VESSEM'], logo).kind, 'keep');
  // A hoarding or an empty shop: a slot only over a named live tenant (else the live layer draws a vacant void, PC Hooftstraat 45).
  assert.equal(decideBespoke(lux({evidence: 'strip 2024: black hoarding over the ground floor'}), false, ['IKKS'], logo).kind, 'retail-slot');
  const vacant = decideBespoke(lux({evidence: 'strip 2024: black hoarding over the ground floor'}), false, [], logo);
  assert.equal(vacant.kind, 'keep');
  assert.match(vacant.why, /no named live tenant/);
  assert.equal(decideBespoke(lux({head: 'round', evidence: 'hoarding'}), false, ['IKKS'], logo).kind, 'retail-slot');
  assert.equal(decideBespoke(lux({head: 'round', storeys: 2, evidence: 'hoarding'}), false, ['IKKS'], logo).kind, 'keep');
});

test('applyBespokeSlots + rewriteShopfrontObjects: only slots are edited, the file keeps its formatting, a hoarding slot carries no paint', () => {
  const raw = `{
 "houses": [
  {
   "pandId": "0363100012158272",
   "design": {
    "fronts": [
     {
      "id": "a",
      "shopfront": {
       "colour": "#1c1c1a",
       "fascia": true,
       "display": "#d8b880",
       "sign": {"text": "PRADA", "textColour": "#f0ece4"},
       "evidence": "strip"
      }
     },
     {"id": "b", "shopfront": {"colour": "#c8a070", "fascia": true, "display": "#3a3a36", "evidence": "plywood hoarding"}}
    ]
   }
  },
  {"pandId": "0363100012155334", "design": {"fronts": [{"id": "a", "shopfront": {"colour": "#e2ded4", "fascia": true, "sign": {"text": "CELINE", "textColour": "#fff"}, "display": "#f0d8a8"}}]}},
  {"pandId": "0363100012158410", "design": {"fronts": [{"id": "a", "shopfront": {"colour": "#e2ded4", "fascia": true, "display": "#f0d8a8", "evidence": "hoarding"}}]}}
 ]
}
`;
  const live: Record<string, string[]> = {'0363100012158272': ['PRADA'], '0363100012155334': ['KAREN MILLEN']};
  const r = applyBespokeSlots(JSON.parse(raw), p => live[p] ?? [], logo);
  assert.deepEqual(r.decisions.map(d => d.action.kind), ['keep', 'retail-slot', 'retail-slot', 'keep']);
  assert.equal(r.decisions[2].hint?.sign?.text, 'CELINE', 'what the photo read is kept as a hint');
  assert.equal(r.edits.length, 2);
  const text = rewriteShopfrontObjects(raw, r.edits);
  assert.deepEqual(JSON.parse(text), r.intent);
  assert.ok(text.includes('       "evidence": "strip"\n      }'), 'a kept front is untouched');
  assert.ok(text.includes('{"id": "b", "retailSlot": {"evidence": "plywood hoarding"}}'), 'the hoarding colour is no pui paint');
  assert.ok(text.includes('"retailSlot": {"paint": "#e2ded4"}'));
  assert.ok(text.includes('"shopfront": {"colour": "#e2ded4", "fascia": true, "display": "#f0d8a8", "evidence": "hoarding"}'), 'a hoarding with no live tenant is kept');
  // Applied twice: nothing left to edit.
  assert.equal(applyBespokeSlots(r.intent, p => live[p] ?? [], logo).edits.length, 0);
});
