// Soft glass glare (owner note 543b2193): the flag, the old pair kept exactly when off, the glint, the baked-quad rewrite.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {glareStreaks, HARD_GLARE_HEX, SOFT_GLARE, SOFT_GLARE_DEFAULT, softGlareEnabled, softHexOf, softenStreakQuad} from './glassGlare.ts';
import type {V3} from './shopProps/kit.ts';

test('flag: on by default, ?softGlare=0 or SOFT_GLARE=0 off', () => {
  assert.equal(SOFT_GLARE_DEFAULT, true);
  assert.equal(softGlareEnabled('', undefined), true);
  assert.equal(softGlareEnabled('?engine=own&softGlare=0', undefined), false);
  assert.equal(softGlareEnabled(null, '0'), false);
  assert.equal(softGlareEnabled('?softGlare=1', '0'), true);
});

test('off: the old two full-height streaks, numbers as before', () => {
  const [a, b] = glareStreaks(0, 3, 0, 3, 0.5, false);
  // w 3, h 3: lean min(0.96, 1.05), w1 0.225, w2 0.09, gap 0.15, room 3 - 0.96 - 0.225 - 0.15 - 0.09 = 1.575; s = 1.575 * 0.5.
  const s = 1.575 * 0.5;
  assert.equal(a.hex, HARD_GLARE_HEX[0]); assert.equal(b.hex, HARD_GLARE_HEX[1]);
  assert.deepEqual(a.quad.map(p => p.map(v => +v.toFixed(6))), [[s, 0], [s + 0.225, 0], [s + 0.225 + 0.96, 3], [s + 0.96, 3]].map(p => p.map(v => +v.toFixed(6))));
  assert.ok(Math.abs(b.quad[0][0] - (s + 0.225 + 0.15)) < 1e-9);
  assert.deepEqual(glareStreaks(0, 0.2, 0, 3, 0.5, false), [], 'a narrow light has none');
});

test('on: a thin glint in the top of the pane, on the old slope, inside the pane', () => {
  const hard = glareStreaks(0, 3, 0, 3, 0.5, false), soft = glareStreaks(0, 3, 0, 3, 0.5, true);
  assert.equal(soft.length, 2);
  for (const [i, g] of soft.entries()) {
    assert.equal(g.hex, SOFT_GLARE.hex[i]);
    assert.ok(Math.abs(g.quad[0][1] - 3 * SOFT_GLARE.from) < 1e-9 && g.quad[2][1] === 3);
    const w = g.quad[1][0] - g.quad[0][0], wh = hard[i].quad[1][0] - hard[i].quad[0][0];
    assert.ok(Math.abs(w - wh * SOFT_GLARE.widthK) < 1e-9);
    const slope = (q: typeof g.quad) => (q[3][0] - q[0][0]) / (q[3][1] - q[0][1]);
    assert.ok(Math.abs(slope(g.quad) - slope(hard[i].quad)) < 1e-9, 'same lean');
    assert.ok(g.quad.every(p => p[0] >= 0 && p[0] <= 3));
  }
});

test('baked: a hard streak quad becomes the glint, any corner order; anything else is left', () => {
  const q: V3[] = [[0, 0, 0], [0.2, 0, 0], [1.2, 3, 0], [1, 3, 0]];
  const s = softenStreakQuad([q[2], q[0], q[3], q[1]])!;
  assert.ok(s);
  assert.ok(Math.abs(s[0][1] - 3 * SOFT_GLARE.from) < 1e-9 && Math.abs(s[2][1] - 3) < 1e-9);
  assert.ok(Math.abs((s[1][0] - s[0][0]) - 0.2 * SOFT_GLARE.widthK) < 1e-9);
  assert.ok(Math.abs((s[0][0] + s[1][0]) / 2 - (0.1 + 1 * SOFT_GLARE.from)) < 1e-9, 'centred on the old centre line');
  assert.equal(softenStreakQuad([[0, 0, 0], [1, 0.5, 0], [1, 3, 0], [0, 3, 0]]), null);
  assert.equal(softHexOf('c4ced4_paint_room'), SOFT_GLARE.hex[0]);
  assert.equal(softHexOf('DFE5E8_paint_room'), SOFT_GLARE.hex[1]);
  assert.equal(softHexOf('c4ced4_paint'), null);
});

test('load pass: a baked streak under a quantised (scaled) node becomes a glint on the root; the baked mesh is hidden, not edited', async () => {
  const THREE = await import('three');
  const {softenBakedGlare} = await import('./glassGlareThree.ts');
  const k = 80, root = new THREE.Group(), node = new THREE.Group();
  node.scale.setScalar(k); root.add(node);
  const q = [[0, 0, 0], [0.2, 0, 0], [1.2, 3, 0], [0, 0, 0], [1.2, 3, 0], [1, 3, 0]].flat().map(v => v / k);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q), 3));
  geo.setIndex([0, 1, 2, 3, 4, 5]);
  geo.userData = {pandRanges: [[0, 0, 2]]};
  const mat = new THREE.MeshStandardMaterial(); mat.name = 'c4ced4_paint_room'; mat.userData = {canalhouseSurface: 'shopRoom', materialSlot: 'paint', tint: '#c4ced4'};
  const baked = new THREE.Mesh(geo, mat); node.add(baked);
  const before = Array.from(geo.attributes.position.array);
  (globalThis as {__canalRecallSoftGlare?: boolean}).__canalRecallSoftGlare = true;
  try {
    assert.equal(softenBakedGlare(THREE, root), 2);
  } finally { delete (globalThis as {__canalRecallSoftGlare?: boolean}).__canalRecallSoftGlare; }
  assert.equal(baked.visible, false);
  assert.deepEqual(Array.from(geo.attributes.position.array), before);
  const soft = root.children.find(c => c !== node) as InstanceType<typeof THREE.Mesh>;
  assert.equal((soft.material as {name: string}).name, `${SOFT_GLARE.hex[0].slice(1)}_paint_room`);
  assert.deepEqual(soft.geometry.userData.pandRanges, [[0, 0, 2]]);
  assert.equal(soft.geometry.userData.liftOnly, true);
  const ys = Array.from(soft.geometry.attributes.position.array).filter((_, i) => i % 3 === 1);
  assert.ok(Math.abs(Math.min(...ys) - 3 * SOFT_GLARE.from) < 1e-5 && Math.abs(Math.max(...ys) - 3) < 1e-5, ys.join(','));
});
