import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FOOT, sinkFoot, sinkFootSteps, standingMinY } from './modelFoot.js';

test('the walls of a model go down into the ground, its floor and everything over it stay', () => {
  const root = new THREE.Group(), node = new THREE.Group();
  node.scale.set(2, 2, 2); node.position.set(5, 0, 0); root.add(node); root.position.set(100, 7, 0);
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.5, 0);
  const floor = new THREE.PlaneGeometry(1, 1); floor.rotateX(-Math.PI / 2);
  node.add(new THREE.Mesh(box), new THREE.Mesh(floor));
  assert.equal(sinkFoot(THREE, root), 12, 'the lower corners of four sides and the underside');
  const y = (g: THREE.BufferGeometry) => [...new Set(Array.from({ length: g.attributes.position.count }, (_, i) => +(g.attributes.position.getY(i) * 2).toFixed(3)))].sort((a, b) => a - b);
  assert.deepEqual(y(box), [-FOOT.deepM, 2]);
  assert.deepEqual(y(floor).map(v => v + 0), [0]);
  assert.ok(Math.abs(box.boundingBox!.min.y * 2 + FOOT.deepM) < 1e-6);
});

test('a quantised position (int16, normalised) keeps its other vertices', () => {
  const g = new THREE.BufferGeometry(), q = new Int16Array([0, -32767, 0, 0, 32767, 0, 32767, -32767, 0]);
  g.setAttribute('position', new THREE.BufferAttribute(q, 3, true));
  const mesh = new THREE.Mesh(g); mesh.position.y = 3; mesh.scale.set(4, 3, 4);
  const root = new THREE.Group(); root.add(mesh);
  assert.equal(sinkFoot(THREE, root), 2);
  const p = g.attributes.position; assert.ok(Math.abs(p.getY(1) - 1) < 1e-4 && Math.abs(p.getX(2) - 1) < 1e-4 && Math.abs(p.getY(0) * 3 + 3 + FOOT.deepM) < 1e-3);
});

test('a model that stands on nothing at its zero is left as it is', () => {
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 3, 0); const before = box.attributes.position, root = new THREE.Group(); root.add(new THREE.Mesh(box));
  assert.equal(sinkFoot(THREE, root), 0); assert.equal(box.attributes.position, before);
});

test('a model with a foundation of its own, or a bridge, is left as it is', () => {
  const box = new THREE.BoxGeometry(1, 1, 1), root = new THREE.Group(); root.add(new THREE.Mesh(box));
  assert.equal(sinkFoot(THREE, root), 0);
});

test('a model with a longer foot still stands at the height it stood at', () => {
  const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0.49, 0); const root = new THREE.Group(); root.add(new THREE.Mesh(box));
  const minY = () => new THREE.Box3().setFromObject(root).min.y, before = minY();
  assert.ok(sinkFoot(THREE, root) > 0);
  assert.ok(minY() < before - 0.5);
  assert.ok(Math.abs(standingMinY(root.clone(true), minY()) - before) < 1e-6);
});

test('a model with a foundation of its own reaches a lower yard once it is set to its street, and a rider sees no gap', async () => {
  const { afterFoot } = await import('./modelEdge.js');
  const box = new THREE.BoxGeometry(1, 1, 1), root = new THREE.Group(); root.add(new THREE.Mesh(box)); // from -0.5 to 0.5
  assert.ok(sinkFoot(THREE, root, 1.3) > 0);
  assert.ok(Math.abs(new THREE.Box3().setFromObject(root).min.y + 1.3) < 1e-6);
  assert.equal(afterFoot(-0.5, -0.5, 1.3), -1.3);
  assert.equal(afterFoot(-0.5, -0.5), -0.5);
  assert.equal(afterFoot(0.2, -0.5, 1.3), 0.2, 'a part that starts over the floor stays');
  assert.equal(afterFoot(0, 0, 1.3), -1.3);
});

test('walls a kit ends 0.46 m down run on too, and the model stands where it stood; a real foundation is left', () => {
  const at = (low: number) => { const box = new THREE.BoxGeometry(1, 1 - low, 1); box.translate(0, (1 + low) / 2, 0); const root = new THREE.Group(); root.add(new THREE.Mesh(box)); return { box, root, moved: sinkFoot(THREE, root) }; };
  const kit = at(-0.46);
  assert.equal(kit.moved, 12);
  assert.ok(Math.abs(kit.box.boundingBox!.min.y + 0.46 + FOOT.deepM) < 1e-6);
  assert.ok(Math.abs(standingMinY(kit.root, kit.box.boundingBox!.min.y) + 0.46) < 1e-6);
  assert.equal(at(-1.3).moved, 0);
});

test('sinkFootSteps lowers multi-mesh walls identically to sinkFoot, one mesh step at a time', () => {
  const makeScene = () => {
    const root = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const box = new THREE.BoxGeometry(1, 1, 1);
      box.translate(k * 2, 0.5, 0);
      root.add(new THREE.Mesh(box));
    }
    return root;
  };
  const whole = makeScene(), stepped = makeScene();
  const moved = sinkFoot(THREE, whole);
  assert.ok(moved > 0);
  const steps = sinkFootSteps(THREE, stepped);
  assert.equal(steps.length, 4);
  for (const step of steps) step();
  assert.equal(stepped.userData.footLowest, whole.userData.footLowest);
  for (let k = 0; k < 3; k++) {
    const a = ((whole.children[k] as THREE.Mesh).geometry.attributes.position as THREE.BufferAttribute).array;
    const b = ((stepped.children[k] as THREE.Mesh).geometry.attributes.position as THREE.BufferAttribute).array;
    assert.deepEqual([...b], [...a]);
  }
});
