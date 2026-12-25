// The shopping arcade under a block (arcade-kit.ts), first built for the HEMA block on Kinkerstraat.
//   node --import tsx --test scripts/landmarks/arcade-kit.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import type * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {ARCADE_Y, arcadeMouth, beamBoard, beamLetters, drawArcade, lampSpots} from './arcade-kit';
import {flushFaces, resetFaces} from './modern-front-kit';
import {signSlotProblems} from '../../src/canalRecall/retailBays/signBay';

const F = {f: {origin: [0, 0] as [number, number], tangent: [1, 0] as [number, number], n: [0, 1] as [number, number]}, len: 20};
const colours = {back: 'brick', pier: 'stone', soffit: 'concrete', floor: 'ochre', column: 'copper'} as const;

test('the walk: floor up, soffit down, columns behind the front, shops on the set-back line', () => {
  const got: {c: string; min: number[]; max: number[]; ny: number}[] = [];
  const b = {add: (g: T.BufferGeometry, c: string) => {
    g.computeBoundingBox(); const m = g.boundingBox!, n = g.getAttribute('normal');
    got.push({c, min: m.min.toArray(), max: m.max.toArray(), ny: n.getY(0)});
  }} as unknown as BuildingTools;
  resetFaces();
  const front = drawArcade(b, F, {s: [0, 20], setbackM: 3.5, pierDepthM: 0.9, piers: [[9, 11]], columns: [5], columnR: 0.2, columnInM: 0.35, colours});
  assert.equal(front.len, 20); assert.equal(front.f.origin[1], -3.5);
  flushFaces(b);
  const of = (c: string) => got.filter(g => g.c === c);
  assert.ok(of('ochre')[0].ny > 0.9 && of('concrete')[0].ny < -0.9);
  assert.ok(got.every(g => g.max[2] <= 1e-6 && g.min[2] >= -3.5 - 1e-6), 'nothing stands out over the street');
  assert.ok(of('copper')[0].max[2] <= -0.14 && Math.abs(of('copper')[0].max[1] - ARCADE_Y[1]) < 1e-6);
});

test('a mouth is open: no glass, frame or back', () => {
  const m = arcadeMouth(1, 7);
  assert.equal(m.o!.back, null); assert.equal(m.o!.edge, 0); assert.equal(m.w, 6); assert.equal(m.s, 4);
});

test('lamps spread evenly; signs on the beam count the set-back', () => {
  assert.deepEqual(lampSpots(0, 9, 3), [1.5, 4.5, 7.5]); assert.deepEqual(lampSpots(0, 9, 0), []);
  assert.equal(beamLetters(3.98, 4.6, 0.93, 3.5).main!.outM, 4.43);
  for (const s of [beamLetters(3.98, 4.6, 0.93, 3.5), beamBoard(3.48, 4.16, 0.24, 3.5)]) assert.deepEqual(signSlotProblems(s, 'x'), []);
});

test('Kinkerstraat 109, 173, 227 and 265: their arcade shops stand back, and HEMA signs on both streets', () => {
  const bays = (id: string) => JSON.parse(fs.readFileSync(`scripts/landmarks/kinkerstraat-${id}-retail-bays.json`, 'utf8')).bays as {setbackM?: number; signs?: {main?: {each?: true}}}[];
  for (const [id, n] of [['109', 13], ['173', 10], ['227', 5], ['265', 3]] as const) assert.equal(bays(id).filter(b => (b.setbackM ?? 0) >= 2.6).length, n, id);
  assert.equal(bays('265').filter(b => b.signs?.main?.each).length, 3);
});

test("HEMA's letters stand on the concrete beam, not on the brick over it, and on the Kinkerstraat 0.4 m tall (David 2026-12-22)", () => {
  const bays = JSON.parse(fs.readFileSync('scripts/landmarks/kinkerstraat-265-retail-bays.json', 'utf8')).bays as {signs?: {main?: {y0: number; y1: number}}}[];
  const slots = bays.flatMap(b => b.signs?.main ?? []);
  for (const m of slots) assert.ok(m.y0 >= 3.49 && m.y1 <= 4.36, `${m.y0}-${m.y1}`);
  assert.ok(slots.some(m => (m.y1 - m.y0) * 0.72 >= 0.4 && (m.y1 - m.y0) * 0.72 < 0.45), 'capitals of 0.4 m');
});

test('Kinkerstraat: the shopfronts reach as high as the 2025 panoramas show their boards (David 2026-12-22, "are signs fixed across kinker?")', () => {
  // Lowest top of any store bay per block: the front hangs its board 0.4 m under it. At 3.25-3.35 m the names hung up to 1.2 m low.
  const tops: Record<string, number> = {'1-29': 4.1, '2-30': 4.1, '31-49': 4.1, '49-63': 3.95, '65-87': 3.75, '86-110': 4.05, '112-116': 4.6, '186-202': 3.75, '206-242': 3.55, '288-332': 3.85};
  const bays = (id: string) => JSON.parse(fs.readFileSync(`scripts/landmarks/kinkerstraat-${id}-retail-bays.json`, 'utf8')).bays as {y1: number; signs?: {main?: {mount?: string}}}[];
  for (const [id, y] of Object.entries(tops)) assert.ok(Math.min(...bays(id).map(b => b.y1)) >= y - 1e-6, `${id}: ${Math.min(...bays(id).map(b => b.y1))} m`);
  assert.equal(bays('109').filter(b => b.signs?.main?.mount === 'letters').length, 7, 'letters on the beam of 109-161');
});
