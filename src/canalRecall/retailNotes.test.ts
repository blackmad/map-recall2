// Lane retail-categories-20261128: regressions for David's retail ride notes (retailNotes.ts), each on its pand.
//   node --import tsx --test src/canalRecall/retailNotes.test.ts
import assert from 'node:assert/strict';
import { BLOCK_RUN_ACCENT } from './groundFloor/synth.js';
import { test } from 'node:test';
import { frontBoardHex, retailNotesEnabled } from './retailNotes.js';
import { TEMPLATE_LOOKS } from './retailTemplates.js';
import { ORIGIN, meshBuildingFor, type Feature } from './threeBuildingFeatures.js';

const g = globalThis as { __canalRecallRetailNotes?: boolean };
const withNotes = <T>(on: boolean, f: () => T): T => { g.__canalRecallRetailNotes = on; try { return f(); } finally { delete g.__canalRecallRetailNotes; } };
const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const box = (x: number, y: number, w: number, d: number): number[][] => [[x, y], [x + w, y], [x + w, y + d], [x, y + d], [x, y]].map(([a, b]) => [ORIGIN.lng + a / KX, ORIGIN.lat + b / KY]);

test('flag: on by default, URL beats env', () => {
  assert.equal(retailNotesEnabled(null, null), true);
  assert.equal(retailNotesEnabled('?retailNotes=0', '1'), false);
  assert.equal(retailNotesEnabled('', '0'), false);
});

test('frontBoardHex: chain fascia, else unlogoed paint, else the template board', () => {
  assert.equal(frontBoardHex({ chainFascia: '#0a5c36', paint: '#ffffff', hasLogo: false, lookFascia: '#333333' }), '#0a5c36');
  assert.equal(frontBoardHex({ paint: '#ffffff', hasLogo: false, lookFascia: '#333333' }), '#ffffff');
  assert.equal(frontBoardHex({ paint: '#ffffff', hasLogo: true, lookFascia: '#333333' }), '#333333');
});

// Note e285e8bf, Holland & Barrett, Ferdinand Bolstraat 85 (pand 0363100012236698, staged row
// [chemist, 4.890763, 52.354169, '@holland-and-barrett']): the corner's other shop cells drew the hashed purple sign colour.
test('e285e8bf: a template pand\'s other shop cells take the front\'s board colour (pand 0363100012236698)', () => {
  const purple = '#7a3fa0';
  for (const [tpl, word] of [['chemist', '@holland-and-barrett'], ['chemist', 'APOTHEEK']] as const) {
    const f = { type: 'Feature', properties: { id: 'NL.IMBAG.Pand.0363100012236698', height: 15, minHeight: 0, shopKind: 'groundShop', shopColour: purple, shopTemplate: [tpl, ORIGIN.lng + 4 / KX, ORIGIN.lat, word] }, geometry: { type: 'Polygon', coordinates: [box(0, 0, 9, 14)] } } as unknown as Feature;
    const on = withNotes(true, () => meshBuildingFor(f, 'photo'));
    const off = withNotes(false, () => meshBuildingFor(f, 'photo'));
    if (!on?.retailFront) { assert.equal(JSON.stringify(on), JSON.stringify(off), `${word}: no front, nothing changes`); continue; }
    const rf = on.retailFront;
    assert.equal(on.accentHex, frontBoardHex({ chainFascia: rf.chain?.fascia, paint: rf.paint, hasLogo: !!rf.logo, lookFascia: TEMPLATE_LOOKS[rf.template].fascia }), word);
    assert.notEqual(on.accentHex, purple, word);
    assert.equal(off?.accentHex, purple, `${word}: off keeps the sign colour`);
    // Note 228f57ec: the pand's own colour rides along for a block's long street runs (groundFloor/synth.ts runAccentHex).
    assert.equal(on.blockAccentHex, BLOCK_RUN_ACCENT, word);
    assert.equal(JSON.stringify({ ...on, accentHex: purple, blockAccentHex: undefined }), JSON.stringify(off), `${word}: only the accent changes`);
  }
});
