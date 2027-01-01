import test from 'node:test';
import assert from 'node:assert/strict';
import { MadeOnRead, packLine, packLines, unpackLine, unpackLines } from './packedLine';

test('a packed line gives back its points to the bit', () => {
  const line: [number, number][] = [[4.883730000000001, 52.37437], [-0.1, 1e-9], [1 / 3, 7]];
  assert.deepEqual(unpackLine(packLine(line)), line);
  assert.deepEqual(unpackLine(packLine([])), []);
  const lines = [line, [], [[1, 2], [3, 4]] as [number, number][]];
  assert.deepEqual(unpackLines(packLines(lines)), lines);
});

test('a list made on read answers as the array of the same items', () => {
  const array = [5, 6, 7, 8], list = new MadeOnRead(4, i => i + 5);
  assert.deepEqual([...list], array);
  assert.equal(list.length, 4);
  for (const i of [0, 3, 4, -1, -5]) assert.equal(list.at(i), array.at(i));
  assert.deepEqual(list.map((v, i) => v * i), array.map((v, i) => v * i));
  assert.deepEqual(list.filter(v => v % 2 === 0), [6, 8]);
  assert.deepEqual(list.flatMap(v => [v, v]), array.flatMap(v => [v, v]));
});
