import test from 'node:test';
import assert from 'node:assert/strict';
import { reasonOf, routeOf, summarize, summaryMarkdown, type LedgerRow } from './ringLedger.ts';

test('routeOf follows the coverage tier precedence, then the generic decorators', () => {
  assert.equal(routeOf({ tier: 'bespoke', landmarkModel: true }), 'landmark');
  assert.equal(routeOf({ tier: 'bespoke' }), 'bespoke');
  assert.equal(routeOf({ tier: 'chunk', chunkAuto: true, minor: true }), 'chunk-auto');
  assert.equal(routeOf({ tier: 'chunk' }), 'chunk-lane');
  assert.equal(routeOf({ tier: 'largeRecipe' }), 'recipe');
  assert.equal(routeOf({ tier: 'ordinaryGlb' }), 'bespoke');
  assert.equal(routeOf({ tier: 'buildingType' }), 'kit-house');
  assert.equal(routeOf({ tier: 'landmarkKit', described: true }), 'landmark');
  assert.equal(routeOf({ tier: 'generic', houseRow: true, described: true }), 'kit-house');
  assert.equal(routeOf({ tier: 'generic', minor: true, described: true }), 'minor');
  assert.equal(routeOf({ tier: 'generic', described: true }), 'house-spec');
  assert.equal(routeOf({ tier: 'generic' }), 'dice');
});

test('reasonOf: the first reason that applies', () => {
  const face = { id: 'ruysch-307-393', hasStrip: true, authored: false, autoPlaced: true };
  assert.equal(reasonOf({ minor: true, retailTemplate: 'bakery', face }).reason, 'minor');
  assert.equal(reasonOf({ heldChunk: 'chunk-face-wallen-ozv-115-125' }).reason, 'held-chunk');
  assert.deepEqual(reasonOf({ retailTemplate: 'bakery', face, autoPlace: { status: 'held', stage: 'match' } }), { reason: 'retail-conflict', detail: 'bakery' });
  // A template on a face without a strip record is not a conflict yet: nothing would be authored there.
  assert.equal(reasonOf({ retailTemplate: 'bakery', proposedFace: 'x-1-9', buurtSurveyed: true }).reason, 'no-strip-record');
  assert.deepEqual(reasonOf({ face, autoPlace: { status: 'held', stage: 'likeness', reason: 'edge NCC 0.142 < 0.15' } }), { reason: 'auto-place-held', detail: 'likeness: edge NCC 0.142 < 0.15' });
  assert.equal(reasonOf({ face, batch: { status: 'failed', reasons: ['strip-quality: cold cast rb'] } }).reason, 'strip-quality');
  assert.equal(reasonOf({ face, batch: { status: 'failed', reasons: ['no-type'] } }).reason, 'batch-failed');
  assert.equal(reasonOf({ face, batch: { status: 'installed', reasons: [] }, autoPlace: { status: 'placed' } }).reason, 'placed-not-installed');
  assert.equal(reasonOf({ face: { ...face, authored: true, autoPlaced: false } }).reason, 'authored-not-installed');
  assert.equal(reasonOf({ face }).reason, 'face-not-run');
  assert.equal(reasonOf({ face: { ...face, hasStrip: false } }).reason, 'no-strip-record');
  assert.equal(reasonOf({ buurtSurveyed: true }).reason, 'no-face');
  assert.equal(reasonOf({}).reason, 'buurt-not-surveyed');
});

test('summarize counts routes, reasons per gebied and retail-conflict faces', () => {
  const rows: LedgerRow[] = [
    { pand: '1', buurt: 'A', gebied: 'G1', route: 'dice', reason: 'retail-conflict', face: 'f1' },
    { pand: '2', buurt: 'A', gebied: 'G1', route: 'dice', reason: 'retail-conflict', face: 'f1' },
    { pand: '3', buurt: 'B', gebied: 'G2', route: 'house-spec', reason: 'auto-place-held', detail: 'match: no type' },
    { pand: '4', buurt: 'B', gebied: 'G2', route: 'minor', reason: 'minor' },
    { pand: '5', buurt: 'B', gebied: 'G2', route: 'chunk-lane', face: 'f2' },
  ];
  const s = summarize(rows);
  assert.equal(s.pands, 5); assert.equal(s.buurten, 2);
  assert.equal(s.nonMinorGeneric, 3);
  assert.deepEqual(s.retailConflict, { pands: 2, faces: 1 });
  assert.equal(s.byGebied.G2.routes.minor, 1);
  assert.deepEqual(s.stages, { match: 1 });
  assert.match(summaryMarkdown(s), /\| dice \| 2 \| 0 \| 2 \|/);
});
