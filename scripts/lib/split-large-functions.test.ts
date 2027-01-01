import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { transformSync } from 'esbuild';
import { splitLargeFunctions } from './split-large-functions.mjs';

const run = (ts: string, ...args: unknown[]) => new Function(`${transformSync(ts, { loader: 'ts' }).code}; return main(...arguments);`)(...args);
const split = (ts: string, piece = 12) => splitLargeFunctions(ts, 'a.ts', { piece });

const TRICKY = `
function main(list: number[], stop: number) {
  const out: unknown[] = [], early = () => late * 2;
  let total = 0, calls = 0;
  const late = list.length + 1;
  type Pair = { a: number; b: number }; // a type used further on
  outer: for (const n of list) {
    const twice = n * 2, { a, b: [c] } = { a: n + 1, b: [n + 2] };
    let once = twice + 1;
    if (n === 3) continue;
    once += calls++;
    const pair: Pair = { a, b: c };
    for (const k of [1, 2, 3]) { if (k === 2) continue; total += k * pair.a; if (total > 900) break outer; }
    const grow = () => { once++; return once; };
    grow(); grow();
    out.push([twice, once, pair, grow(), a, c]);
    switch (n) { case 4: out.push('four'); break; default: out.push(n) }
    if (n === stop) return { out, total, at: n };
    try { if (n > 6) throw new Error(String(n)); out.push('ok'); } catch (e) { out.push((e as Error).message) } // no semicolon before a bracket
    [total] = [total + late]
    out.push(early())
  }
  function hoisted() { return total + 1; }
  const last = hoisted(), text = \`\${last}:\${calls}\`
  out.push(text); out.push(last - 1); out.push(list.map(n => { const m = n + last; return m * 2; }));
  return { out, total, calls, text };
}`;

test('a split function gives the same answers, however small the pieces', () => {
  for (const piece of [6, 12, 25, 60]) {
    const code = split(TRICKY, piece);
    assert.notEqual(code, TRICKY);
    for (const args of [[[1, 2, 3, 4, 5, 6, 7, 8], 99], [[1, 4, 5], 5], [[], 0], [[60, 70, 80, 90], 90]] as const) assert.deepEqual(run(code, ...args), run(TRICKY, ...args), `pieces of ${piece}`);
  }
});

test('what leaves a run, and a name assigned again and used further on, stay where they are', () => {
  const ts = 'function main(a) { let n = a + 1 + 2 + 3; const b = a * 2 + 3 + 4; n += b + a + 1 + 2; if (n > 50) return n - b - a - 1; const c = n + b + a + 7 + 8; return c + n; }', code = split(ts);
  assert.match(code, /\{ let n = a \+ 1/);
  assert.match(code, /if \(n > 50\) return n - b - a - 1;/);
  for (const a of [1, 100]) assert.equal(run(code, a), run(ts, a));
});

test('a small function keeps its text, and lines keep their numbers', () => {
  assert.equal(splitLargeFunctions(TRICKY), TRICKY);
  assert.equal(split(TRICKY).split('\n').length, TRICKY.split('\n').length);
});

test('the function that builds the houses is in small pieces', () => {
  const file = 'src/canalRecall/threeBuildingMesh.ts', told: { name: string; before: number; after: number }[] = [];
  splitLargeFunctions(readFileSync(file, 'utf8'), file, { report: (r: typeof told[number]) => told.push(r) });
  const build = told.find(r => r.name === 'buildChunk')!;
  assert.ok(build.before > 10_000 && build.after < 2_500, JSON.stringify(build));
});
