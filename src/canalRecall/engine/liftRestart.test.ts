// `?basesIdleSkip` (lane hitch-bases-baked 2026-11-30): the baked lifts' restart asks only the buildings whose ground
// changed. The pure helpers (liftRestart.ts), the ground's stamp (ownGround/baseStamp.ts) and the surface's cut log.
// Run: node --import tsx --test src/canalRecall/engine/liftRestart.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { basesIdleSkipFlag, buildingBoxes, stepScan, type LiftScan } from './liftRestart.js';
import { baseChangedSince, takeBaseStamp, type BaseStampStore } from '../ownGround/baseStamp.js';
import { ChangeLog } from '../ownGround/changeLog.js';
import { GroundField, type LocalToRd } from '../ownGround/heightField.js';
import { GroundSurface } from '../ownGround/surface.js';

const IDENTITY: LocalToRd = { cx: 0, cy: 0, r: 1, a: [0, 1, 0, 0, 0, 0], b: [0, 0, 1, 0, 0, 0] };

test('basesIdleSkipFlag: on by default; ?basesIdleSkip=0 or the global false turns it off', () => {
  const g = globalThis as { __canalRecallBasesIdleSkip?: unknown; location?: unknown };
  const had = g.location;
  try {
    assert.equal(basesIdleSkipFlag(), true);
    g.location = { search: '?a=1&basesIdleSkip=0' }; assert.equal(basesIdleSkipFlag(), false);
    g.location = { search: '?basesIdleSkip=1' }; assert.equal(basesIdleSkipFlag(), true);
    g.__canalRecallBasesIdleSkip = false; assert.equal(basesIdleSkipFlag(), false);
  } finally { delete g.__canalRecallBasesIdleSkip; g.location = had; }
});

test('buildingBoxes: each building\'s horizontal box from its vertices (x unit), the cell their union; no vertices, an empty box', () => {
  const positions = Float32Array.from([0, 0, 5, 10, 2, 5, 4, -1, 0, /* b */ 20, 20, 0, 22, 30, 1]);
  const ranges = new Map([['a', { start: 0, count: 3 }], ['b', { start: 3, count: 2 }], ['e', { start: 5, count: 0 }]]);
  const out = buildingBoxes(positions, ranges);
  assert.deepEqual(out.ids, ['a', 'b', 'e']);
  assert.deepEqual([...out.boxes.subarray(0, 8)], [0, -1, 10, 2, 20, 20, 22, 30]);
  assert.ok(!(out.boxes[8] <= out.boxes[10]), 'empty');
  assert.deepEqual(out.cell, [0, -1, 22, 30]);
  assert.deepEqual([...buildingBoxes(Int16Array.from([10, 20, 0]), new Map([['a', { start: 0, count: 1 }]]), 0.1).boxes], [1, 2, 1, 2]);
});

test('stepScan: queues the changed buildings not already pending, notes any change, resumes at the deadline', () => {
  const n = 100, ids = Array.from({ length: n }, (_, i) => `b${i}`), boxes = new Float64Array(n * 4);
  for (let i = 0; i < n; i++) boxes.set([i * 10, 0, i * 10 + 5, 5], i * 4);
  boxes.set([Infinity, Infinity, -Infinity, -Infinity], 80 * 4); // no vertices
  const changed = (x0: number) => x0 === 30 || x0 === 70 || x0 === 500 || !Number.isFinite(x0);
  const pushed: string[] = [];
  const scan: LiftScan = { since: 0, cursor: 0, queued: 0, changed: false, pending: new Set(['b7']) };
  let t = 0;
  // The clock passes the deadline at the first check (every 32 ids): the scan stops at id 31.
  assert.equal(stepScan(scan, ids, boxes, changed, id => pushed.push(id), 10, () => (t += 20)), false);
  assert.equal(scan.cursor, 31);
  assert.deepEqual(pushed, ['b3']);
  assert.equal(stepScan(scan, ids, boxes, changed, id => pushed.push(id), Infinity, () => 0), true);
  assert.deepEqual(pushed, ['b3', 'b50'], 'b7 changed but is pending already; b80 has no vertices');
  assert.equal(scan.queued, 2);
  assert.equal(scan.changed, true);
  const quiet: LiftScan = { since: 0, cursor: 0, queued: 0, changed: false, pending: new Set(['b7']) };
  stepScan(quiet, ids, boxes, x0 => x0 === 70, () => {}, Infinity, () => 0);
  assert.equal(quiet.changed, true, 'a pending building whose ground changed still counts (a stalled cell is read again)');
  assert.equal(quiet.queued, 0);
});

test('ChangeLog: only changes over the box after the version; a reader older than the log assumes a change', () => {
  const log = new ChangeLog(4);
  assert.equal(log.changedSince(0, 0, 0, 10, 10), false);
  log.note(1000, 1000, 1100, 1010);
  assert.equal(log.changedSince(0, 0, 0, 10, 10), false, 'elsewhere');
  assert.equal(log.changedSince(0, 990, 990, 1001, 1001), true);
  const v = log.version;
  assert.equal(log.changedSince(v, 990, 990, 1001, 1001), false);
  for (let i = 0; i < 5; i++) log.note(5000, 5000, 5001, 5001);
  assert.equal(log.changedSince(v, 0, 0, 10, 10), true, 'older than the kept entries');
  assert.equal(log.changedSince(log.version - 2, 0, 0, 10, 10), false);
});

test('GroundSurface: cut and deck changes are logged where they happen (the deterministic re-plan swapping a far cut changes nothing here)', () => {
  const field = new GroundField(1, 100);
  const s = new GroundSurface(field, IDENTITY, 0);
  const far = { bbox: [1000, 1000, 1100, 1010] } as any;
  const v0 = s.cutLog.version;
  s.addCut(far); s.removeCut(far); s.addCut(far);
  assert.equal(s.cutsChangedSince(v0, 0, 0, 10, 10), false);
  assert.equal(s.cutsChangedSince(v0, 1050, 1005, 1060, 1006), true);
  const d0 = s.deckLog.version;
  const n = 21, x = Float64Array.from({ length: n }, (_, i) => i), y = new Float64Array(n), st = Float64Array.from(x), h = new Float64Array(n), hw = new Float64Array(n).fill(2);
  s.addDeck({ id: 'D', name: 'd', family: 'masonry-arch', x, y, s: st, h, halfWidth: hw, water: [5, 15], deck: [4, 16], bbox: [0, -2, 20, 2] } as any, () => 0);
  assert.equal(s.deckLog.changedSince(d0, 5, 0, 6, 1), true);
  assert.equal(s.deckLog.changedSince(d0, 500, 500, 600, 600), false);
});

test('baseChangedSince: relief tiles, cuts, decks and water over the box change a base; elsewhere not; globals change everything', () => {
  const field = new GroundField(1, 100), tile = () => new Float32Array(100 * 100).fill(1);
  field.addTile(0, 0, tile());
  const cutLog = new ChangeLog(), deckLog = new ChangeLog(), waterLog = new ChangeLog();
  const surface = { fallbackZ: 0, localToRd: IDENTITY, cutLog, deckLog };
  const store: BaseStampStore = { field, waterLog, surface };
  const stamp = takeBaseStamp(store, true, true), noBridges = takeBaseStamp(store, true, false);
  const at = (x0: number, y0: number, x1: number, y1: number, bridges = true) => baseChangedSince(stamp, store, true, bridges, x0, y0, x1, y1);
  assert.equal(at(10, 10, 20, 20), false, 'nothing changed');
  assert.equal(baseChangedSince(null, store, true, true, 0, 0, 1, 1), true, 'no stamp');
  field.addTile(3, 3, tile());
  assert.equal(at(10, 10, 20, 20), false, 'a relief tile elsewhere');
  assert.equal(at(290, 290, 298, 298), true, 'within the pad of the new tile (300 m)');
  cutLog.note(50, 50, 60, 60);
  assert.equal(at(10, 10, 20, 20), false);
  assert.equal(at(61, 61, 70, 70), true, 'a cut beside the walls (inside the pad)');
  deckLog.note(-100, -100, -95, -95);
  assert.equal(at(-90, -90, -80, -80), true, 'a deck placed beside it');
  assert.equal(baseChangedSince(noBridges, store, true, false, -90, -90, -80, -80), false, 'no bridge houses: decks do not matter');
  assert.equal(baseChangedSince(stamp, store, true, false, -90, -90, -80, -80), true, 'the bridge-house rule itself changed');
  waterLog.note(-300, 0, -200, 100);
  assert.equal(at(-210, 50, -205, 55), true, 'water made resident there');
  assert.equal(at(-500, -500, -400, -400), false, 'all of it far off');
  surface.fallbackZ = 1;
  assert.equal(at(-500, -500, -400, -400), true, 'the fallback level is global');
  surface.fallbackZ = 0;
  assert.equal(baseChangedSince(stamp, store, false, true, -500, -500, -400, -400), true, 'the rule changed');
});
