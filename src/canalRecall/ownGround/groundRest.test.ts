import assert from 'node:assert/strict';
import { groundRestFlag, mayRest, REST_MESSAGE } from './groundRest.js';

assert.equal(groundRestFlag(true, ''), true);
assert.equal(groundRestFlag(false, ''), false, 'a desktop keeps its data');
assert.equal(groundRestFlag(true, '?groundRest=0'), false);
assert.equal(groundRestFlag(false, '?groundRest=1'), true);

const idle = { finished: 'on', cells: 0, far: 0, standIns: 0 };
assert.equal(mayRest(idle), true);
assert.equal(mayRest({ ...idle, finished: 'other source' }), false, 'a worker that builds its cells needs the data for the next one');
assert.equal(mayRest({ ...idle, finished: undefined }), false);
for (const busy of [{ cells: 1 }, { far: 1 }, { standIns: 1 }]) assert.equal(mayRest({ ...idle, ...busy }), false);
assert.deepEqual(REST_MESSAGE.keep, []);
assert.ok(REST_MESSAGE.keepM < 0, 'a tile the point is in goes too');
console.log('ground rest ok');
