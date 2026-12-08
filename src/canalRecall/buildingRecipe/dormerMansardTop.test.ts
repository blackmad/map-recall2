import assert from 'node:assert/strict';
import test from 'node:test';
import {dormerRiseUnderMansardTop} from './fit.ts';

// effen-2-12-r1 084995 (Van Effenstraat 8): a 1.91 m mansard from the 13.154 m cornice, 0.62 m back at its head; two plain
// dormers from 13.204 m, 1.6 m bodies, 0.05 m behind the cornice.
const mansard = {bottomM: 13.154, heightM: 1.91, setbackM: 0.62};
const effen = {style: 'plain', mansard, footM: 13.204, heightM: 1.6, setbackM: 0.05};

test('dormerRiseUnderMansardTop: a plain dormer ridge over the mansard top, its back inside it, drops 2 cm under the top', () => {
  const rise = dormerRiseUnderMansardTop(0.45, effen);
  assert.equal(rise, 0.24);
  assert.ok(effen.footM + effen.heightM + rise < mansard.bottomM + mansard.heightM);
});

test('dormerRiseUnderMansardTop: byte-identical cases keep the rise', () => {
  // off a mansard, other styles (clercq-236681's pediments), a flat dormer
  assert.equal(dormerRiseUnderMansardTop(0.45, {...effen, mansard: undefined}), 0.45);
  assert.equal(dormerRiseUnderMansardTop(0.5, {...effen, style: 'pediment'}), 0.5);
  assert.equal(dormerRiseUnderMansardTop(0, effen), 0);
  // a dormer clearing the top (a 2.6 m mansard)
  assert.equal(dormerRiseUnderMansardTop(0.45, {...effen, mansard: {...mansard, heightM: 2.6}}), 0.45);
  // a dormer reaching past the top's back (set back 0.6 m: 1.9 m against the top's 1.82 m)
  assert.equal(dormerRiseUnderMansardTop(0.45, {...effen, setbackM: 0.6}), 0.45);
});

test('dormerRiseUnderMansardTop: a body already over the top goes flat, never negative', () => {
  assert.equal(dormerRiseUnderMansardTop(0.45, {...effen, heightM: 2.0}), 0);
});
