import assert from 'node:assert/strict';
import test from 'node:test';
import { goneFront, type GoneFront } from './goneFronts';

const gone: GoneFront[] = [{ id: 'hall', pand: '0363100000000001', at: [4.877, 52.3965], widthM: 3.6, stoodIn: 2021, goneIn: [2023], why: 'test' }];
const place = { id: 'hall', pand: 'NL.IMBAG.Pand.0363100000000001', at: [4.877, 52.3965] as const, widthM: 3.6 };

test('the recorded piece is left out', () => assert.equal(goneFront(place, gone), gone[0]));

test('another spot, a longer hole, another building or another model still counts', () => {
  assert.equal(goneFront({ ...place, at: [4.877, 52.39652] }, gone), undefined);
  assert.equal(goneFront({ ...place, widthM: 4.5 }, gone), undefined);
  assert.equal(goneFront({ ...place, pand: 'NL.IMBAG.Pand.0363100000000002' }, gone), undefined);
  assert.equal(goneFront({ ...place, id: 'other' }, gone), undefined);
});
