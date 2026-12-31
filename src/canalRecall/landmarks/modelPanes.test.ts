import test from 'node:test';
import assert from 'node:assert/strict';
import { PANE_MAX_M } from '../look/clearWindows.js';
import { paneValues } from './modelPanes.js';

/** An upright quad facing +z, from (x, y), w wide and h high. */
const quad = (x: number, y: number, w: number, h: number): number[] => [x, y, 0, x + w, y, 0, x + w, y + h, 0, x, y + h, 0];
const QUAD = [0, 1, 2, 0, 2, 3];

test('every opening is one pane with its own place, width and hash', () => {
  const v = paneValues([...quad(0, 1, 1.2, 1.8), ...quad(2, 1, 0.9, 1.8)], [...QUAD, ...QUAD.map(i => i + 4)]);
  // Seen from the front, x runs right and y up.
  assert.deepEqual([...v.slice(0, 2)], [-127, -127]);
  assert.deepEqual([...v.slice(8, 10)], [127, 127]);
  assert.equal(v[2], Math.round(127 * 1.2 / PANE_MAX_M));
  assert.equal(v[18], Math.round(127 * 0.9 / PANE_MAX_M));
  assert.equal(new Set([v[3], v[7], v[11], v[15]]).size, 1);
  assert.notEqual(v[3], v[19]);
});

test('two triangles that share places but no vertices are one pane', () => {
  const q = quad(0, 0, 1, 2), at = (i: number) => q.slice(i * 3, i * 3 + 3), v = paneValues(QUAD.flatMap(at), [0, 1, 2, 3, 4, 5]);
  assert.equal(v[3], v[15]);
  assert.equal(v[2], v[14]);
});

test('level glass and sheets wider than a pane keep the plain view', () => {
  assert.deepEqual([...paneValues([0, 0, 0, 1, 0, 0, 1, 0, 1], [0, 2, 1])], new Array(12).fill(0));
  assert.deepEqual([...paneValues(quad(0, 0, PANE_MAX_M + 1, 3), QUAD)], new Array(16).fill(0));
});

test('preparePanesSteps matches preparePanes on identity and transformed meshes', async () => {
  const THREE = await import('three');
  const { createCityLook } = await import('../look/cityLook.ts');
  const { preparePanes, preparePanesSteps } = await import('./modelPanes.ts');
  const look = createCityLook(THREE, { size: 8 });
  const build = () => {
    const root = new THREE.Group();
    for (const [dx, rotY] of [[0, 0], [4, Math.PI / 3]] as const) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([...quad(0, 1, 1.1, 1.6), ...quad(1.5, 1, 0.9, 1.6)], 3));
      g.setIndex([...QUAD, ...QUAD.map(i => i + 4)]);
      const m = new THREE.MeshLambertMaterial({ color: '#446688' });
      m.userData = { materialSlot: 'glass', tint: '#446688' };
      const mesh = new THREE.Mesh(g, m);
      mesh.position.x = dx;
      mesh.rotation.y = rotY;
      root.add(mesh);
    }
    look.dress(root, { lit: true });
    root.userData.recipeLook = true;
    return root;
  };
  const whole = build(), sliced = build();
  assert.equal(preparePanes(THREE, whole), 2);
  const steps = preparePanesSteps(THREE, sliced);
  assert.equal(steps.length, 2);
  for (const step of steps) step();
  for (let i = 0; i < 2; i++) {
    const pa = (whole.children[i] as any).geometry.getAttribute('pane');
    const pb = (sliced.children[i] as any).geometry.getAttribute('pane');
    assert.ok(pa && pb, `mesh ${i} pane`);
    assert.deepEqual([...pa.array], [...pb.array], `mesh ${i} pane values`);
  }
});
