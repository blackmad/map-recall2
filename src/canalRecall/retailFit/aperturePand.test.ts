import test from 'node:test';
import assert from 'node:assert/strict';
import { apertureIndexOfPand, type PandRings } from './aperturePand.js';

const sq = (x0: number, x1: number): number[][] => [[x0, 0], [x1, 0], [x1, 10], [x0, 10]];
const op = (x: number) => ({ base: [x, 0.15, 0] as [number, number, number], n: [0, -1] as [number, number] });
const pands: PandRings[] = [{ pand: '0363100012000001', rings: [sq(0, 10)] }, { pand: 'NL.IMBAG.Pand.0363100012000002', rings: [sq(10, 20)] }];
const ids = ['NL.IMBAG.Pand.0363100012000001', 'NL.IMBAG.Pand.0363100012000002'];

test('an aperture on the front line takes the pand behind its glass', () => {
  assert.equal(apertureIndexOfPand(op(4), ids, pands), 0);
  assert.equal(apertureIndexOfPand(op(14), ids, pands), 1);
});

test('exact pand or nothing: a neighbour not among the model pands, outside every ring, or no rings on a shared model', () => {
  assert.equal(apertureIndexOfPand(op(14), ids.slice(0, 1), pands), undefined);
  assert.equal(apertureIndexOfPand(op(25), ids, pands), undefined);
  assert.equal(apertureIndexOfPand(op(4), ids, null), undefined);
  assert.equal(apertureIndexOfPand(op(4), ids.slice(0, 1), null), 0);
  assert.equal(apertureIndexOfPand(op(4), [], pands), undefined);
});

test('a courtyard hole is not the pand', () => {
  const holed: PandRings[] = [{ pand: '0363100012000001', rings: [sq(0, 10), [[2, 2], [8, 2], [8, 8], [2, 8]]] }];
  assert.equal(apertureIndexOfPand({ base: [5, 0, 5], n: [0, -1] }, ids, holed), undefined);
  assert.equal(apertureIndexOfPand(op(5), ids, holed), 0);
});
