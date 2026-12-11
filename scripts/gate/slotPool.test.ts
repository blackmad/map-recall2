// The machine-wide slot pool (scripts/gate/slotPool.ts).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { MAX_HOLD_MS, SlotPool, poolSize } from './slotPool.ts';

const base = mkdtempSync(join(tmpdir(), 'gate-slots-'));
after(() => rmSync(base, { recursive: true, force: true }));
const fresh = (name: string) => join(base, name);
/** A pid that is certainly dead: a child that has exited. */
const deadPid = () => spawnSync(process.execPath, ['-e', '0']).pid!;

test('take gives at most what is free; release gives it back', () => {
  const pool = new SlotPool(fresh('a'), 3);
  const two = pool.take(2, 'unit a');
  assert.equal(two.length, 2);
  assert.equal(pool.take(5, 'unit b').length, 1, 'only one left');
  assert.deepEqual(pool.take(1, 'unit c'), []);
  assert.deepEqual(pool.holders().map(holder => [holder.pid, holder.alive]), [[process.pid, true], [process.pid, true], [process.pid, true]]);
  pool.release(two);
  assert.equal(pool.take(4, 'unit d').length, 2);
  pool.releaseAll();
  assert.deepEqual(pool.holders(), []);
});

test('two pools on one directory share it, as two gates do', () => {
  const dir = fresh('b'), one = new SlotPool(dir, 2), other = new SlotPool(dir, 2);
  const held = one.take(2, 'gate one');
  assert.deepEqual(other.take(1, 'gate two'), []);
  other.release(held);
  assert.deepEqual(other.take(1, 'gate two'), [], 'a pool releases only its own');
  one.release(held);
  assert.equal(other.take(2, 'gate two').length, 2);
});

test('a dead holder\'s slot is reclaimed; a live one\'s is not', () => {
  const dir = fresh('c'), pool = new SlotPool(dir, 2);
  mkdirSync(join(dir, 'slot-0'));
  writeFileSync(join(dir, 'slot-0', 'owner'), JSON.stringify({ pid: deadPid(), since: Date.now(), what: 'crashed gate' }));
  mkdirSync(join(dir, 'slot-1'));
  writeFileSync(join(dir, 'slot-1', 'owner'), JSON.stringify({ pid: process.ppid, since: Date.now(), what: 'live gate' }));
  assert.deepEqual(pool.take(2, 'unit').map(slot => slot.slice(-6)), ['slot-0']);
  assert.deepEqual(pool.holders().map(holder => holder.what), ['unit', 'live gate']);
});

test('a slot past the longest hold, or left without an owner, is reclaimed', () => {
  const dir = fresh('d'), pool = new SlotPool(dir, 2);
  mkdirSync(join(dir, 'slot-0'));
  writeFileSync(join(dir, 'slot-0', 'owner'), JSON.stringify({ pid: process.ppid, since: Date.now() - MAX_HOLD_MS - 1000, what: 'a reused pid' }));
  mkdirSync(join(dir, 'slot-1'));
  assert.equal(pool.take(2, 'unit').length, 1, 'the ownerless slot is too young to clear');
  utimesSync(join(dir, 'slot-1'), new Date(Date.now() - 60_000), new Date(Date.now() - 60_000));
  assert.equal(pool.take(2, 'unit').length, 1);
});

test('release leaves a slot that someone else took after it expired', () => {
  const dir = fresh('e'), pool = new SlotPool(dir, 1);
  const [slot] = pool.take(1, 'unit');
  writeFileSync(join(slot, 'owner'), JSON.stringify({ pid: process.ppid, since: Date.now(), what: 'the next holder' }));
  pool.release([slot]);
  assert.deepEqual(pool.holders().map(holder => holder.what), ['the next holder']);
});

test('poolSize: CANAL_SLOTS, cores − 2 by default, none on CI', () => {
  assert.equal(poolSize({ CANAL_SLOTS: '5' }), 5);
  assert.equal(poolSize({ CANAL_SLOTS: '0' }), 0);
  assert.equal(poolSize({ CI: 'true', CANAL_SLOTS: '5' }), 0);
  assert.ok(poolSize({}) >= 2);
});
