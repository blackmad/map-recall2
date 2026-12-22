import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FOOT_PER_M, FOOT_ZERO_M, footKind, footValue, measureFoot, softEdgesOn, type FootPart } from './brickFoot.ts';
import { createCityLook, dressFoot, variantDefines } from './cityLook.ts';

/** An upright wall `w` metres wide from `y0` to `y1`. */
const wall = (kind: FootPart['kind'], w: number, y0: number, y1: number): FootPart => ({ kind, x: [0, w, w, 0], y: [y0, y0, y1, y1], z: [0, 0, 0, 0], index: [0, 1, 2, 0, 2, 3] });

test('brick down to the street takes the foot; a base of its own keeps it off', () => {
  assert.equal(measureFoot([wall('brick', 10, 0, 12)]).foot, true);
  assert.ok(Math.abs(measureFoot([wall('brick', 10, 0, 12)]).brickLow - 10) < 1e-9);
  assert.equal(measureFoot([wall('base', 10, 0, 0.6), wall('brick', 10, 0.6, 12)]).foot, false, 'brick starts on a stone base');
  assert.equal(measureFoot([wall('base', 10, 0, 0.6), wall('brick', 10, 0, 12)]).foot, false, 'a stone base in front of the brick');
  assert.equal(measureFoot([wall('brick', 10, 0, 0.7), wall('brick', 10, 0, 12)]).foot, false, 'a low brick course is a base too');
  assert.equal(measureFoot([wall('brick', 10, 0, 12), wall('base', 1, 0, 2.4)]).foot, true, 'one stone door frame is not a base');
  assert.equal(measureFoot([wall('base', 10, 0, 12)]).foot, false, 'a rendered house');
  assert.equal(measureFoot([wall('brick', 10, 3, 12)]).foot, false, 'brick over an open ground floor');
});

test('slot cells sort into brick, possible bases and the rest', () => {
  assert.deepEqual(['brick', 'brick20', 'stone', 'stucco', 'glass', 'door', null].map(footKind), ['brick', 'brick', 'base', 'base', 'other', 'other', 'base']);
});

test('dressing writes the height on every slot mesh, 0 off the brick, in the model\'s own metres', () => {
  const look = createCityLook(THREE, { size: 8 }), root = new THREE.Group();
  const mesh = (slot: string, y: number, scale: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 1), new THREE.MeshLambertMaterial({ color: '#9a5240' }));
    m.material.userData = { materialSlot: slot, tint: '#9a5240' }; m.position.y = y; m.scale.setScalar(scale); root.add(m); return m;
  };
  // Half-size mesh standing on the ground: its own coordinates are not metres, the attribute is.
  const brick = mesh('brick', 2.5, 0.5), roof = mesh('slate', 20, 1);
  root.position.set(100, 50, 7);
  look.dress(root, { lit: true, foot: true });
  const foot = brick.geometry.getAttribute('foot'), y = brick.geometry.getAttribute('position');
  assert.equal(root.userData.brickFoot, true);
  for (let i = 0; i < foot.count; i++) assert.ok(Math.abs(foot.getX(i) / FOOT_PER_M - FOOT_ZERO_M - (y.getY(i) * 0.5 + 2.5)) < 0.003);
  assert.ok(Array.from(roof.geometry.getAttribute('foot').array).every(v => v === 0), 'same layout, no foot');
  const plain = new THREE.Group(); plain.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 1), new THREE.MeshLambertMaterial({ color: '#9a5240' })));
  (plain.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material.userData = { materialSlot: 'brick', tint: '#9a5240' };
  look.dress(plain, { lit: true });
  assert.equal((plain.children[0] as THREE.Mesh).geometry.getAttribute('foot'), undefined, 'only when asked');
  assert.equal(dressFoot(THREE, new THREE.Group()).foot, false);
});

test('0 stays "no foot" and the range is held', () => {
  assert.equal(footValue(-100), 1);
  assert.equal(footValue(1000), 65535);
});

test('`?edges=0` takes the foot out of the shader', () => {
  assert.equal(softEdgesOn(''), true);
  assert.equal(softEdgesOn('?a=1&edges=0'), false);
  const g = globalThis as { location?: { search?: string } }, before = g.location;
  assert.ok('CITY_FOOT' in variantDefines({ lit: true, kind: 'slot' }));
  assert.ok(!('CITY_FOOT' in variantDefines({ lit: true, kind: 'chunk' })));
  g.location = { search: '?edges=0' };
  try { assert.ok(!('CITY_FOOT' in variantDefines({ lit: true, kind: 'slot' }))); } finally { g.location = before; }
});
