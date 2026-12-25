// A cell's files are asked for together, each once (groundStore.ts askTogether).
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { GroundStore } from './groundStore.js';

const ROOT = 'public/data/extracts/amsterdam', CELL = '-1_1';
/** Rounds of waiting: how often the store had to wait for an answer before it could go on. Every file is answered only when nothing else is asked. */
async function rounds(askTogether: boolean) {
  const asked: string[] = [];
  let waiting: (() => void)[] = [], n = 0, on = false;
  const store = new GroundStore(path => new Promise((done, fail) => {
    asked.push(path);
    const answer = () => { try { const file = join(ROOT, path); if (!existsSync(file)) throw new Error(`${path}: 404`); const b = readFileSync(file); done(new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b)); } catch (e) { fail(e); } };
    if (on) waiting.push(answer); else answer();
  }), { parks: true, roads: true, rails: true, askTogether });
  await store.init();
  asked.length = 0; on = true;
  const clock = setInterval(() => { if (waiting.length) { const w = waiting; waiting = []; n++; for (const f of w) f(); } }, 40);
  try { await store.cellInput(CELL, 0); } finally { clearInterval(clock); }
  return { n, asked };
}

test('a cell waits for fewer rounds of files, and asks for each once', async () => {
  const before = await rounds(false), after = await rounds(true);
  const extra = after.asked.filter(p => !before.asked.includes(p));
  assert.deepEqual(before.asked.filter(p => !after.asked.includes(p)), []);
  assert.ok(extra.length <= before.asked.length * 0.25, `${extra.length} files more than before: ${extra.slice(0, 8).join(' ')}`);
  assert.equal(new Set(after.asked).size, after.asked.length);
  assert.ok(after.n <= before.n / 2, `${after.n} rounds, was ${before.n}`);
  console.log(`rounds ${before.n} -> ${after.n}, files ${before.asked.length} -> ${after.asked.length}`);
});
