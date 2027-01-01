import test from 'node:test';
import assert from 'node:assert/strict';
import { GC_ROOM, gcRoomAsked, keepGcRoom } from './gcRoom.js';
import { withWorkerFlags } from './workerPool.js';

test('the room is off unless asked for, and a nonsense size is no room', () => {
  assert.deepEqual(['', '?gcRoom=0', '?gcRoom=x', '?gcRoom=-5', '?gcRoom=99999'].map(gcRoomAsked), [null, null, null, null, null]);
  assert.deepEqual(gcRoomAsked('?gcRoom=1'), GC_ROOM);
  assert.deepEqual(gcRoomAsked('?gcRoom=128,16'), { page: 128, worker: 16 });
});

test('the building worker hears of it', () => assert.match(withWorkerFlags('w.js', '?gcRoom=128,16'), /gcRoom=128%2C16/));

test('the room is kept once and takes no real memory', () => {
  const scope: { __canalRecallGcRoom?: unknown } = {}, before = process.memoryUsage().rss;
  assert.equal(keepGcRoom(256, scope), true);
  assert.equal((scope.__canalRecallGcRoom as WebAssembly.Memory).buffer.byteLength, 256 * 2 ** 20);
  assert.ok(process.memoryUsage().rss - before < 64 * 2 ** 20);
  assert.equal(keepGcRoom(256, scope), false);
  assert.equal(keepGcRoom(0, {}), false);
});
