import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toLocal } from '../terraces/extract.js';
import { decodePosts, encodePosts, POST_KINDS, postMesh } from './extract.js';
import { EYE_M, scorePlace, type GreyPano } from './postScan.js';
import { stepOut } from './stepOut.js';

/** A grey street with a dark post at each place, as a panorama taken at `rd` sees it. */
function street(rd: readonly [number, number], posts: readonly (readonly [number, number])[], top = 1): GreyPano {
  const w = 2000, h = 1000, data = new Uint8Array(w * h).fill(150);
  for (const p of posts) { const dx = p[0] - rd[0], dy = p[1] - rd[1], d = Math.hypot(dx, dy), a = Math.atan2(dx, dy), half = 0.08 / d; for (let x = Math.floor((a - half + Math.PI) / (2 * Math.PI) * w); x <= (a + half + Math.PI) / (2 * Math.PI) * w; x++) for (let y = Math.floor((0.5 - Math.atan2(top - EYE_M, d) / Math.PI) * h); y < (0.5 - Math.atan2(-EYE_M, d) / Math.PI) * h; y++) data[y * w + x] = 60; }
  return { data, w, h, rd };
}
const cams = [[0, 0], [0, 5], [0, 10]] as const;
test('a post is found where it stands, from photos that cross', () => {
  const panos = cams.map(c => street(c, [[3, 4]]));
  assert.ok(scorePlace([3, 4], panos)!.score > 0.75); assert.ok((scorePlace([3, 6], panos)?.score ?? 0) < 0.5); assert.ok((scorePlace([4.5, 4], panos)?.score ?? 0) < 0.64);
});
test('a lamp post goes on above it and scores lower; post-model.py tells them apart', () => { const panos = cams.map(c => street(c, [[3, 4]], 6)); const free = cams.map(c => street(c, [[3, 4]])); assert.ok(scorePlace([3, 4], panos)!.score < scorePlace([3, 4], free)!.score - 0.1); });
test('one photo alone proves nothing', () => assert.equal(scorePlace([3, 4], [street([0, 0], [[3, 4]])]), null));
test('a post in the carriageway steps over its edge, one in the middle goes', () => {
  const road = [[[0, 0], [6, 0], [6, 50], [0, 50], [0, 0]]] as const;
  assert.deepEqual(stepOut([-0.3, 9], [road], 0.7, 0.15), [-0.3, 9]);
  const p = stepOut([0.4, 9], [road], 0.7, 0.15)!; assert.ok(Math.abs(p[0] + 0.15) < 1e-6 && Math.abs(p[1] - 9) < 1e-6);
  assert.equal(stepOut([3, 9], [road], 0.7, 0.15), null);
});
test('posts keep their place through the file, and the far one is light', () => {
  const at = [[12.34, -567.89], [499.99, 0.02]] as const, back = [...encodePosts(at)].flatMap(([k, t]) => decodePosts(k, t)).map(i => toLocal(i.lng, i.lat));
  for (const p of at) assert.ok(back.some(b => Math.hypot(b[0] - p[0], b[1] - p[1]) < 0.02));
  assert.ok(postMesh(true).triangles < 60 && postMesh().triangles < 200);
  const z = postMesh().positions.filter((_, i) => i % 3 === 2); assert.ok(Math.max(...z) > 0.95 && Math.max(...z) < 1.1);
});
test('each kind of post comes back as itself, about as tall as it is in the street', () => {
  const back = [...encodePosts(POST_KINDS.map((k, i) => [10 + i * 3, 20, k] as const))].flatMap(([k, t]) => decodePosts(k, t));
  assert.deepEqual(back.map(b => b.model), [...POST_KINDS]);
  for (const k of POST_KINDS) for (const lo of [false, true]) { const p = postMesh(lo, k).positions; let top = 0; for (let i = 2; i < p.length; i += 3) top = Math.max(top, p[i]); assert.ok(top > 0.75 && top < 1.05, `${k} ${top}`); }
});
