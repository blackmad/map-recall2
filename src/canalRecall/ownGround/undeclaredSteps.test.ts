import { test } from 'node:test';
import assert from 'node:assert/strict';
import { A10_RING, binOf, inPolygon, stepClass, tallyEdgeM, tallySteepM2, undeclaredSteps, type StepContext } from './undeclaredSteps.ts';
import type { BuiltCell, PackedMesh } from './groundCell.ts';

const mesh = (pts: number[][], tris: number[]): PackedMesh => ({ positions: new Float32Array(pts.flat()), normals: new Float32Array(pts.length * 3), uvs: new Float32Array(pts.length * 2), indices: new Uint32Array(tris) });
const quad = (x0: number, y0: number, x1: number, y1: number, z: number) => mesh([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 1, 2, 0, 2, 3]);
/** A vertical wall along x = x0 from y0 to y1, z from za to zb. */
const wall = (x: number, y0: number, y1: number, za: number, zb: number) => mesh([[x, y0, za], [x, y1, za], [x, y1, zb], [x, y0, zb]], [0, 1, 2, 0, 2, 3]);
const run = (layers: BuiltCell['layers'], extra?: Parameters<typeof undeclaredSteps>[0]['declaredTriangles']) => undeclaredSteps({ cell: { rect: [0, 0, 20, 20], layers }, declaredTriangles: extra });

test('bins', () => {
  assert.equal(binOf(0.1), -1); assert.equal(binOf(0.2), 0); assert.equal(binOf(0.7), 1); assert.equal(binOf(2), 2); assert.equal(binOf(9), 3);
});

test('a road standing 0.4 m over the land beside it is a 10 m undeclared step, counted once', () => {
  const r = run({ land: quad(0, 0, 20, 10, 0), asphalt: quad(0, 10, 20, 20, 0.4) });
  assert.ok(Math.abs(r.total.edgeM[0] - 20) < 0.01, `edge ${r.total.edgeM}`);
  assert.ok(Math.abs(r.total.riserM2 - 8) < 0.01);
  assert.equal(tallySteepM2(r.total), 0);
});

test('a step under 0.15 m, or with a kerb or a quay at it, is no undeclared step', () => {
  assert.equal(tallyEdgeM(run({ land: quad(0, 0, 20, 10, 0), asphalt: quad(0, 10, 20, 20, 0.1) }).total), 0);
  const face = () => mesh([[0, 10, 0], [20, 10, 0], [20, 10, 0.4], [0, 10, 0.4]], [0, 1, 2, 0, 2, 3]);
  assert.equal(tallyEdgeM(run({ land: quad(0, 0, 20, 10, 0), asphalt: quad(0, 10, 20, 20, 0.4), kerb: face() }).total), 0);
  assert.equal(tallyEdgeM(run({ land: quad(0, 0, 20, 10, 0), asphalt: quad(0, 10, 20, 20, 0.4), quay: face() }).total), 0);
  // A kerb elsewhere declares only the metre it stands within reach of.
  assert.ok(Math.abs(tallyEdgeM(run({ land: quad(0, 0, 20, 10, 0), asphalt: quad(0, 10, 20, 20, 0.4), kerb: wall(10, 0, 20, 0, 0.4) }).total) - 19) < 0.01);
});

test('a probe over nothing (a building, the cell edge) is no step; overlapping layers step at the upper one\'s edge', () => {
  assert.equal(tallyEdgeM(run({ land: quad(0, 0, 10, 20, 0), asphalt: quad(12, 0, 20, 20, 2) }).total), 0);
  const r = run({ land: quad(0, 0, 20, 20, 0), paving: quad(5, 5, 15, 15, 0.6) });
  assert.ok(Math.abs(r.total.edgeM[1] - 40) < 0.01, `edge ${r.total.edgeM}`);
});

test('a steep land face rising 1 m is an undeclared steep face; as a ground v2 step strip it is declared', () => {
  const layers = { land: wall(10, 0, 20, 0, 1) };
  const r = run(layers);
  assert.ok(Math.abs(r.total.steepM2[2] - 20) < 0.01, `steep ${r.total.steepM2}`);
  assert.equal(tallySteepM2(run(layers, { land: new Set([0, 1]) }).total), 0);
});

test('spots carry the riser area; the A10 ring holds the Dam and not Schiphol', () => {
  const r = run({ land: quad(0, 0, 20, 10, 0), asphalt: quad(0, 10, 20, 20, 2) });
  assert.ok(Math.abs(r.spots.reduce((s, p) => s + p.riserM2, 0) - 40) < 0.05);
  assert.ok(inPolygon(4.8932, 52.3731, A10_RING));
  assert.ok(!inPolygon(4.7639, 52.3105, A10_RING));
});

test('a paved ramp steeper than 15° is a ridden step even beside a deck body; a lawn bank at 20° is not', () => {
  const ramp = (layer: 'paving' | 'lawn') => ({ [layer]: mesh([[0, 0, 0], [20, 0, 0], [20, 2, 0.6], [0, 2, 0.6]], [0, 1, 2, 0, 2, 3]) });
  const r = run({ ...ramp('paving'), deckBody: wall(0, 0, 2, 0, 0.6) });
  assert.ok(r.total.riddenM2 > 11 && r.total.riddenM2 < 13, `ridden ${r.total.riddenM2}`);
  assert.equal(tallySteepM2(run(ramp('lawn')).total), 0);
});

test('an edge over the water is a bank (not in the riser area), unless a deck is within 15 m: a deck end', () => {
  const bank = run({ paving: quad(0, 10, 20, 20, 0.5), water: quad(0, 0, 20, 10, -1.77) });
  assert.equal(bank.total.riserM2, 0); assert.ok(Math.abs(bank.total.bankM - 20) < 0.01);
  const end = run({ paving: quad(0, 10, 20, 20, 0.5), water: quad(0, 0, 20, 10, -1.77), deckTop: quad(8, 0, 12, 9, 0.5) });
  assert.ok(end.total.riserM2 > 40, `riser ${end.total.riserM2}`);
});

test('ridden steps no a-e class names are sorted by what is beside them', () => {
  const base: StepContext = { kind: 'steep', layer: 'paving', lower: 'steep', nearDeckTop: false, underDeck: false, rail20: false, rail40: false, nearAbutment: false, nearDeck30: false, gapM: 0.3, quayM: 10, kerbM: 10, waterM: 10, deckM: 99 };
  assert.equal(stepClass(base), 'k-shallow-slope');
  assert.equal(stepClass({ ...base, gapM: 2 }), 'j-cut-fill-slope');
  assert.equal(stepClass({ ...base, quayM: 3 }), 'f-quay-slope');
  assert.equal(stepClass({ ...base, waterM: 1, kerbM: 0.3 }), 'f-quay-slope');
  assert.equal(stepClass({ ...base, kerbM: 1 }), 'g-kerb-ramp');
  assert.equal(stepClass({ ...base, deckM: 10 }), 'i-deck-approach');
  assert.equal(stepClass({ ...base, kind: 'edge', lower: 'asphalt', gapM: 0.4 }), 'h-paved-seam');
  assert.equal(stepClass({ ...base, layer: 'land' }), 'other', 'not ridden');
  assert.equal(stepClass({ ...base, kind: 'edge', layer: 'asphalt', lower: 'land' }), 'other', 'paved over ground is not ridden');
  assert.equal(stepClass({ ...base, gapM: undefined }), 'other', 'older callers');
  assert.equal(stepClass({ ...base, layer: 'asphalt', nearDeckTop: true }), 'a-sawtooth', 'a-e keep priority');
});
