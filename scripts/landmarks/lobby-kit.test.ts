import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {cutBox, lobbyTools, subtractBox, type LobbyRun} from './lobby-kit';
import {takeRetailBays} from './hand-block-kit';
import {slab, type Frame} from './nearbar-kit';
import type {BuildingTools} from './cultural-builders';

const F: Frame = {origin: [3, 5], tangent: [0.6, 0.8], n: [0.8, -0.6]};
const area = (g: T.BufferGeometry) => { const f = g.index ? g.toNonIndexed() : g, P = f.getAttribute('position'); let a = 0;
  for (let i = 0; i < P.count; i += 3) { const [p, q, r] = [0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(P, i + k)); a += q.sub(p).cross(r.sub(p)).length() / 2; } return a; };
const wall = () => { const g = new T.PlaneGeometry(10, 6).translate(5, 3, 0); g.rotateY(Math.atan2(F.n[0], F.n[1])).translate(F.origin[0], 0, F.origin[1]); return g; };

test('an opening takes its own area out of a wall, and a wall it does not reach stays the same object', () => {
  const box = cutBox(F, 2, 5, 0.5, 3.5, 4, 0.25);
  assert.ok(Math.abs(area(wall()) - 60) < 1e-6);
  assert.ok(Math.abs(area(subtractBox(wall(), box)) - (60 - 9)) < 1e-4);
  const far = new T.BoxGeometry(1, 1, 1).translate(100, 0, 0);
  assert.equal(subtractBox(far, box), far);
  // touching the box's face is not reaching into it
  const beside = subtractBox(wall(), cutBox(F, 10, 12, 0, 3, 4, 0.25));
  assert.ok(Math.abs(area(beside) - 60) < 1e-6);
});
test('a run cuts the glass, keeps the pier, lines one lobby and records its bays with their ways in', () => {
  takeRetailBays();
  const parts: {g: T.BufferGeometry; c: string}[] = [], b = {add: (g: T.BufferGeometry, c: string) => { parts.push({g, c}); }} as unknown as BuildingTools;
  const run: LobbyRun = {f: F, front: 'w', open: [[1, 4], [4.5, 8]], y: [0.2, 3.2], reveal: 'white', doors: [1]};
  const L = lobbyTools(b, [run]);
  slab(L.b, F, 4.5, 0.2, 7, 3, 0.1, 'glass');
  L.finish();
  const glass = parts.filter(p => p.c === 'glass');
  assert.equal(glass.length, 1);
  const P = glass[0].g.getAttribute('position');
  for (let i = 0; i < P.count; i++) { const t = (P.getX(i) - 3) * 0.6 + (P.getZ(i) - 5) * 0.8; assert.ok(t > 3.99 && t < 4.51, `glass left at ${t}`); }
  assert.equal(parts.filter(p => p.c === 'voidLining').length, 5);
  const bays = takeRetailBays();
  assert.deepEqual(bays.map(x => [x.s, x.door]), [[[1, 4], false], [[4.5, 8], undefined]]);
});
