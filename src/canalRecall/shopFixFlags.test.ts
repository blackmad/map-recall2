// The shop-fix flags' defaults (shopFixFlags.ts): signFlush, noEmptyBoard and propGround on by default since the 12-12
// A/B round, extrasGrid since 12-11; `?name=0` and ENV=0 turn each off, as before the flip. The readers cache their
// first answer, so each case runs in a fresh Node process.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const MODULE = fileURLToPath(new URL('./shopFixFlags.ts', import.meta.url));
const FLAGS = [['signFlushOn', 'signFlush', 'SIGN_FLUSH'], ['noEmptyBoardOn', 'noEmptyBoard', 'NO_EMPTY_BOARD'], ['propGroundOn', 'propGround', 'PROP_GROUND'], ['extrasGridOn', 'extrasGrid', 'EXTRAS_GRID']] as const;

/** Each reader's answer in a fresh process with this page search and environment. */
function read(search: string, env: Record<string, string> = {}): Record<string, boolean> {
  const clean = Object.fromEntries(Object.entries(process.env).filter(([k]) => !FLAGS.some(f => f[2] === k)));
  const code = `globalThis.location = { search: ${JSON.stringify(search)} }; const m = await import(${JSON.stringify(MODULE)}); console.log(JSON.stringify({ ${FLAGS.map(([fn]) => `${fn}: m.${fn}()`).join(', ')} }));`;
  return JSON.parse(execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', code], { env: { ...clean, ...env }, encoding: 'utf8' }).trim().split('\n').pop()!);
}

test('signFlush, noEmptyBoard, propGround and extrasGrid are on by default; =1 leaves them on', () => {
  for (const [fn] of FLAGS) assert.equal(read('')[fn], true, `${fn} default`);
  const asked = read(`?${FLAGS.map(f => `${f[1]}=1`).join('&')}`);
  for (const [fn] of FLAGS) assert.equal(asked[fn], true, `${fn} =1`);
});

test('?name=0 and ENV=0 turn each off, alone', () => {
  for (const [fn, name, env] of FLAGS) {
    const q = read(`?x=1&${name}=0`), e = read('', { [env]: '0' });
    for (const [other] of FLAGS) {
      assert.equal(q[other], other !== fn, `?${name}=0: ${other}`);
      assert.equal(e[other], other !== fn, `${env}=0: ${other}`);
    }
  }
});

test('the page global forces either way', () => {
  const G = globalThis as Record<string, unknown>;
  return import('./shopFixFlags.js').then(m => {
    const prev = G.__canalRecallSignFlush;
    try {
      G.__canalRecallSignFlush = false; assert.equal(m.signFlushOn(), false);
      G.__canalRecallSignFlush = true; assert.equal(m.signFlushOn(), true);
    } finally { G.__canalRecallSignFlush = prev; }
  });
});
