// The Botel's bOTEL rooftop sign (botel-sign.ts), David 2026-12-17: "botel could do a better job capturing the look of the sign".
//   node --import tsx --test scripts/landmarks/botel-sign.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {BOTEL_GLYPHS, BOTEL_SPAN_H, addBotelSign, botelSignParts, insetOutline, roundedOutline, triangleCount} from './botel-sign';
import type {BoatFrame} from './houseboat-kit';
import type {BuildingTools} from './cultural-builders';

const OPTS = {height: 6.4, depth: 5};

test('five letters read bOTEL with one neon colour each, all different', () => {
  assert.equal(BOTEL_GLYPHS.map(g => g.ch).join(''), 'bOTEL');
  assert.equal(new Set(BOTEL_GLYPHS.map(g => g.neon)).size, 5);
});

test('the run is about 7.4 letter heights (photo: 1.24 / 1.24 / 1.46 / 1.30 / 1.46 plus gaps)', () => {
  assert.ok(BOTEL_SPAN_H > 7.1 && BOTEL_SPAN_H < 7.6, String(BOTEL_SPAN_H));
  const {span} = botelSignParts(OPTS);
  assert.ok(Math.abs(span - BOTEL_SPAN_H * OPTS.height) < 1e-9);
});

test('the sign stays lean: the Botel GLB sits near the 40k-triangle and 500 KB budgets', () => {
  const tris = triangleCount(botelSignParts(OPTS).parts);
  assert.ok(tris < 1000, `${tris} triangles`);
});

test('letters stand on the deck, inside their depth, every vertex finite', () => {
  const {parts} = botelSignParts(OPTS);
  const box = new T.Box3();
  for (const p of parts) {
    for (const v of p.geometry.getAttribute('position').array as Float32Array) assert.ok(Number.isFinite(v));
    p.geometry.computeBoundingBox(); box.union(p.geometry.boundingBox!);
  }
  assert.ok(Math.abs(box.min.y) < 1e-6 && Math.abs(box.max.y - OPTS.height) < 0.3, `y ${box.min.y}..${box.max.y}`);
  assert.ok(box.min.z >= -OPTS.depth / 2 - 1e-6 && box.max.z < OPTS.depth / 2 + 0.2, `z ${box.min.z}..${box.max.z}`);
});

test('every letter has face, side and neon parts; the E has glazed slots, the others portholes', () => {
  const {parts} = botelSignParts(OPTS);
  BOTEL_GLYPHS.forEach((g, i) => {
    const roles = new Set(parts.filter(p => p.letter === i).map(p => p.role));
    for (const role of ['face', 'side', 'neon'] as const) assert.ok(roles.has(role), `${g.ch} ${role}`);
    assert.ok(roles.has(g.ch === 'E' ? 'glass' : 'porthole'), g.ch);
  });
});

test('rounded outlines keep their winding and insets move inward', () => {
  const sq = roundedOutline([[0, 0, 0.15], [1, 0, 0.15], [1, 1, 0.15], [0, 1, 0.15]], 1);
  assert.equal(sq.length, 12);
  for (const [x, y] of insetOutline(sq, 0.1)) assert.ok(x > 0.05 && x < 0.95 && y > 0.05 && y < 0.95);
});

test('placed on a boat, the fronts face the viewer side and the b stands at the +s end', () => {
  const frame: BoatFrame = {L: 100, W: 10, ux: 0, uz: 1, cx: 0, cz: 0, ang: 0, localRing: [], at: (s, t) => [t, s], pt: (s, y, t) => [t, y, s]};
  const added: {g: T.BufferGeometry; c: string}[] = [];
  const b = {add: (g: T.BufferGeometry, c: string, x = 0, y = 0, z = 0, a = 0) => { g.rotateY(a); g.translate(x, y, z); added.push({g, c}); }} as unknown as BuildingTools;
  addBotelSign(frame, b, 0, 10, 0, {...OPTS, facingSide: 1});
  const boxOf = (c: string) => { const box = new T.Box3(); for (const a of added.filter(p => p.c === c)) { a.g.computeBoundingBox(); box.union(a.g.boundingBox!); } return box; };
  const neonB = boxOf('concrete'), neonL = boxOf('pink');
  assert.ok(neonB.min.z > neonL.max.z, 'b (red neon, concrete) on +s, L (pink neon) on -s');
  assert.ok(neonB.min.x > OPTS.depth / 2 - 0.01, 'neon on the +t (viewer) face');
  assert.ok(Math.abs(boxOf('brick').min.y - 10) < 1e-6);
});
