import test from 'node:test';
import assert from 'node:assert/strict';
import { plusForNumber } from './plus-for-number.mjs';

test('Number(x) becomes +x, also inside one another and with a member after it', () => {
  assert.equal(plusForNumber('const a = Number(p.height);'), 'const a = (+(p.height));');
  assert.equal(plusForNumber('f(Number(Number(a) || b).toFixed(1));'), 'f((+((+(a)) || b)).toFixed(1));');
  assert.equal(plusForNumber('const a = -Number(x) ** 1;').includes('-(+(x))'), true);
});

test('what it must leave alone', () => {
  for (const s of ['Number(x)', 'let a = b\nNumber(c).toFixed()', 'xs.map(Number)', 'Number.isFinite(x)', 'new Number(x)', 'Number()', 'a.Number(x)', 'f(Number(...xs))', "f('Number(x)')", 'const a = Number(v.getBigInt64(0));', 'const Number = f; g(Number(x));', 'f(Number(x), 5n);']) assert.equal(plusForNumber(s), s);
});

test('the same value for everything that is not a BigInt', () => {
  const run = (code: string) => new Function('x', code), before = run('return [Number(x)]'), after = run(plusForNumber('return [Number(x)]'));
  assert.notEqual(String(before), String(after));
  for (const x of [0, -0, 4.9, NaN, '', ' 12 ', '4,5', null, undefined, true, [], [7], {}, new Date(5), '0x10', Infinity]) assert.ok(Object.is(before(x)[0], after(x)[0]), String(x));
});
