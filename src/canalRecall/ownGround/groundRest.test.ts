import assert from 'node:assert/strict';
import { GroundStore } from './groundStore.js';
import { groundRestFlag, mayRest, REST_MESSAGE, restStore } from './groundRest.js';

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

// The page's store: the maps are named from outside, so a renamed one must fail here and not silently keep its data.
const store = new GroundStore(async () => { throw new Error('no file'); }, { prepareOnly: true });
await store.osmCell('0_0');
await store.roadCell('0_0');
assert.equal(restStore(store), 2);
assert.equal(restStore(store), 0);
assert.throws(() => restStore({}), /no map "osm"/);
console.log('ground rest ok');
