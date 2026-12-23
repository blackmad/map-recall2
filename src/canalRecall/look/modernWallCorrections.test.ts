import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unifyComplexWalls, type ComplexPart } from './wallRows.js';
import { correctionWalls, handReadWall, modernPandWall } from '../buurtProfiles/modernPandWalls.ts';

// Feedback 174f6f (2026-11-13, "way too dark for our color palette"): Spaarndammerdijk 1-11 (pand 0363100012095236)
// sampled its dark loggias into #2f201c; the correction table draws the red-brown pier brick instead.
test('a corrected per-pand wall wins over the measured row', () => {
  assert.deepEqual(modernPandWall('NL.IMBAG.Pand.0363100012095236'), { hex: '#6e4a42', painted: false });
  assert.deepEqual(modernPandWall('0363100012095236'), { hex: '#6e4a42', painted: false });
});

test('a correction row needs a valid wall code, a reason and a source', () => {
  assert.deepEqual(correctionWalls({ '0363100012095236': { wall: 'b6e4a42', why: 'w', source: 's' } }), { '0363100012095236': 'b6e4a42' });
  assert.throws(() => correctionWalls({ '0363100012095236': { wall: 'x123', why: 'w', source: 's' } }));
  assert.throws(() => correctionWalls({ '0363100012095236': { wall: 'b6e4a42', why: '', source: 's' } }));
});

// Bogortuin 1997 (pand 0363100012064909): near-black brick by its photo, repainted in its orange neighbour's brick by the same-year rule.
test('a wall read by hand is known as such, so a neighbour cannot repaint it', () => {
  assert.equal(handReadWall('NL.IMBAG.Pand.0363100012064909'), true);
  assert.equal(handReadWall('NL.IMBAG.Pand.0000000000000000'), false);
  const wing = (id: string, x: number, w: number, wallHex: string, fixed?: boolean): ComplexPart => ({ id, wallHex, year: 1997, heightM: 15, style: 'modern', authored: false, eligible: true, ...(fixed ? { fixed } : {}),
    ring: [[x, 52.37], [x + w, 52.37], [x + w, 52.3702], [x, 52.3702], [x, 52.37]] });
  const out = (fixed: boolean) => unifyComplexWalls([wing('big', 4.93, 0.0006, '#c08060'), wing('read', 4.9306, 0.0002, '#574b46', fixed), wing('small', 4.9298, 0.0002, '#999999')]);
  assert.equal(out(false).get('read')?.wallHex, '#c08060', 'the rule repaints an unread wing');
  assert.equal(out(true).get('read'), undefined);
  assert.equal(out(true).get('small')?.wallHex, '#c08060', 'the read wall does not spread');
});
