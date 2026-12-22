import test from 'node:test';
import assert from 'node:assert/strict';
import { countDoors, type ProbedFront } from './count.ts';

const front = (id: string, bays: Array<[number, number]>, wall: Array<[number, number]> = []): ProbedFront =>
  ({ id, tile: 't', L: 8, s0: 0.3, s1: 5, line: { x0: 0, y0: 0, ux: 1, uy: 0 }, home: { want: 1, here: 1, bays, wall } });

test('a missing, a covered and a sliver door are each counted, a pand seen twice once', () => {
  const r = countDoors([front('ok', [[1, 2]]), front('ok', [[1, 2]]), front('gone', []), front('under', [], [[4.5, 5.5]]), front('thin', [[1, 1.3]])],
    { ok: [0], gone: [0, 0], under: [0], thin: [0], none: [], unseen: [0] });
  assert.deepEqual(r, { wanted: 5, drawn: 3, missing: ['gone', 'gone'], covered: ['under'], narrow: ['thin'], unseen: ['unseen'] });
});
