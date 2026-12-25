/** Rays at the Heineken fronts (t = metres from the east end, seen from the street): the openings are open, the blank walls blank. */
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildHeinekenExperience} from './landmarks/heineken-builder';
import {Front} from './landmarks/masonry-front-kit';
import spec from './landmarks/heineken-spec.json';

const triangles: {colour: string; v: T.Vector3[]}[] = [];
const add = (g: T.BufferGeometry, colour: string) => {
  const p = (g.index ? g.toNonIndexed() : g).getAttribute('position');
  for (let i = 0; i < p.count; i += 3) triangles.push({colour, v: [0, 1, 2].map(j => new T.Vector3().fromBufferAttribute(p, i + j))});
};
buildHeinekenExperience({add} as never);
assert.deepEqual(spec.suppressOsmIds, ['w44451454', 'NL.IMBAG.Pand.0363100012166152']);
assert.ok(triangles.length < 32000 && triangles.every(t => t.v.every(p => Number.isFinite(p.x + p.y + p.z))));

const front = new Front({add} as never, [49.27, -15.33], [-47.11, -24.78]), hit = new T.Vector3();
/** Heights count from 0.52 m NAP, as in the builder. Colour of the first face met by a ray square to the street front at (t, y). */
function seen(t: number, y: number) {
  const [x, z] = front.at(t, 30), [x1, z1] = front.at(t, 0), ray = new T.Ray(new T.Vector3(x, y - 0.35, z), new T.Vector3(x1 - x, 0, z1 - z).normalize());
  return triangles.flatMap(k => ray.intersectTriangle(k.v[0], k.v[1], k.v[2], true, hit) ? [{d: ray.origin.distanceTo(hit), c: k.colour}] : []).sort((a, b) => a.d - b.d)[0]?.c;
}
for (const c of [21.52, 26.53, 31.54, 36.51]) for (const [d, y] of [[0.6, 3], [0.6, 7.6], [0.4, 12], [0.4, 14.5]]) assert.equal(seen(c + d, y), 'glass', `brew house window at ${c + d}, ${y}`);
assert.equal(seen(43, 7.5), 'glassShop', 'the entrance is glass'); assert.equal(seen(43, 15), 'ochre', 'with a blank buff wall over it');
assert.equal(seen(8.3, 12), 'ochre', 'the silo is blank between its ribs'); assert.equal(seen(65, 11), 'greyBrick', 'the hall is blank');
assert.equal(seen(65, 4), 'white', 'over a pale plinth');
console.log('heineken geometry ok');
