import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import * as T from 'three';
import {cutOpening, doorParts, openingPlanes, seatGroup, type PhotoDoor} from './photo-doors';

const door: PhotoDoor = {at: [4.9, 52.37], bearing: 0, photo: 'none', w: 1, h: 2.2, leaf: '#1f4a45'};
const run = (u0: number, u1: number, low = 0.7, solid = false) => ({u0, u1, low, top: 2.3, solid});
const area = (g: T.BufferGeometry) => { const p = g.getAttribute('position'), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); let s = 0; for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); s += b.sub(a).cross(c.sub(a)).length() / 2; } return s; };

test('a door stays where it was measured when that is wall', () => assert.deepEqual(seatGroup(-0.6, 0.6, [run(2, 3.5)], []), {shift: 0}));
test('a door goes onto the door-high opening the builder drew for it', () => assert.equal(seatGroup(-0.6, 0.6, [run(0.5, 1.7, 0.3)], [])!.shift, 1.1));
test('a door half across a window moves to the wall beside it', () => { const s = seatGroup(-0.6, 0.6, [run(0.2, 1.4)], [])!; assert.ok(s.shift < -0.38 && s.shift > -0.5 && !s.fill); });
test('a door in the middle of a wide window goes to its near end', () => { assert.ok(Math.abs(seatGroup(-0.6, 0.6, [run(-1.9, 2.1)], [])!.shift + 1.36) < 1e-9); });
test('a door never lands on a door already placed', () => assert.equal(seatGroup(-0.6, 0.6, [run(-3, 3)], [[-3, 3]]), null));

test('the wall is cut open inside the frame, and only there', () => {
  const wall = new T.PlaneGeometry(6, 4).translate(0, 2, -0.02).toNonIndexed(), cut = cutOpening(wall, new T.Matrix4(), openingPlanes(door))!;
  const [w, h] = [door.w + 2 * 0.118, door.h + 0.118 - 0.06];
  assert.ok(Math.abs(area(wall) - area(cut) - w * h) < 1e-3);
  assert.deepEqual(Object.keys(cut.attributes).sort(), Object.keys(wall.attributes).sort());
  assert.equal(cutOpening(wall.clone().translate(9, 0, 0), new T.Matrix4(), openingPlanes(door)), null);
});
test('an arched door takes a round-headed opening', () => {
  const wall = new T.PlaneGeometry(6, 6).translate(0, 3, -0.02).toNonIndexed(), r = door.w / 2 + 0.118, open = 36 - area(cutOpening(wall, new T.Matrix4(), openingPlanes({...door, arch: true}))!);
  const round = Math.PI * r * r / 2 + 2 * r * (door.h - door.w / 2 - 0.06);
  assert.ok(open < round && open > round * 0.97);
});
test('leaves and glass stand behind the wall face, the frame reaches it', () => {
  for (const p of doorParts({...door, glazed: 0.5, light: 0.4}, 0.3)) { p.g.computeBoundingBox(); const front = p.g.boundingBox!.max.z; if (p.name === 'glass' || p.name === 'door') assert.ok(front < -0.1, p.name); assert.ok(front < 0.06, p.name); }
});
test('every door list names its photo and stays door-sized', () => {
  const dir = path.resolve(import.meta.dirname), files = fs.readdirSync(dir).filter(f => f.endsWith('-doors.json'));
  assert.ok(files.length > 0);
  for (const f of files) for (const d of (JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as {doors: PhotoDoor[]}).doors) assert.ok(d.photo && d.w > 0.6 && d.w < 7 && d.h > 1.8 && d.h < 6.5, `${f}: ${d.photo} ${d.w} x ${d.h}`);
});
