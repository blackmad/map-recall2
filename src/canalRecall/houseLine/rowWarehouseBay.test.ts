// Prinseneiland warehouse loading-door bay (row-warehouse-bay): white-framed glazed loading doors stacked up the
// centre axis of each front, with optional paired open wooden shutters, white quoins and projecting hoist beam.
// Byte-identical when absent (p: 0, omitted from rowDressOf unless stated).
import test from 'node:test';
import assert from 'node:assert/strict';
import { warehouseBayOf, WAREHOUSE_SHUTTER_HEX } from './rowSeries.ts';
import { rowDressOf } from './rowFront.ts';
import { ORNAMENT_COMPONENTS } from '../facadeOrnaments.ts';
import type { ExtraContext, ExtraSink } from '../facadeExtraCore.ts';

function sink(): { s: ExtraSink; calls: Array<{ kind: string; hex: string }> } {
  const calls: Array<{ kind: string; hex: string }> = [];
  const s = {
    box: (_f: unknown, _x0: number, _x1: number, _y0: number, _y1: number, _z0: number, _z1: number, hex: string) => { calls.push({ kind: 'box', hex }); },
    strip: (_f: unknown, _x0: number, _x1: number, _out: number, _z0: number, _z1: number, hex: string) => { calls.push({ kind: 'strip', hex }); },
  } as unknown as ExtraSink;
  return { s, calls };
}

function ctx(warehouseBays?: NonNullable<NonNullable<ExtraContext['rowDress']>['warehouseBays']>): ExtraContext {
  return {
    f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1, len: 12 },
    base: 0, top: 13.5, groundLevel: true, style: 'canal',
    layout: { storeys: 5, groundM: 3.1, storeyM: 2.5, bayWidthM: 3.0, lengthM: 12 },
    rowDress: warehouseBays ? { warehouseBays } : undefined,
  } as unknown as ExtraContext;
}

test('warehouseBayOf: resolves named and hex shutter colours, quoins and hoist; absent draws nothing', () => {
  assert.equal(warehouseBayOf(undefined), null);
  assert.deepEqual(warehouseBayOf({ shutters: 'red', hoist: true }), { shutterHex: WAREHOUSE_SHUTTER_HEX.red, hoist: true });
  assert.deepEqual(warehouseBayOf({ shutters: 'oxblood' }), { shutterHex: WAREHOUSE_SHUTTER_HEX.oxblood });
  assert.deepEqual(warehouseBayOf({ shutters: 'none', quoins: true }), { quoins: true });
  assert.deepEqual(warehouseBayOf({ shutters: '#882211' }), { shutterHex: '#882211' });
});

test('rowDressOf: warehouseBays adds row-warehouse-bay only when stated (byte-identical when absent)', () => {
  const bare = rowDressOf({ id: 's', roofStorey: { kind: 'none', riseM: 0, dormers: [] } } as never);
  assert.equal(bare.warehouseBays, undefined);
  assert.ok(!bare.extras?.includes('row-warehouse-bay'));
  const d = rowDressOf({
    id: 's',
    roofStorey: { kind: 'none', riseM: 0, dormers: [] },
    warehouseBays: [{ a0: 0, a1: 0.5, shutterHex: '#a8342c' }, { a0: 0.5, a1: 1, shutterHex: '#a8342c' }],
  } as never);
  assert.ok(d.extras?.includes('row-warehouse-bay'));
  assert.equal(d.warehouseBays?.length, 2);
});

test('row-warehouse-bay: p is 0 (never dice), emits nothing when absent, draws stacked loading doors + paired shutters per sub-front', () => {
  const comp = ORNAMENT_COMPONENTS.find(c => c.id === 'row-warehouse-bay');
  assert.ok(comp, 'row-warehouse-bay registered in ORNAMENT_COMPONENTS');
  assert.equal(comp!.p, 0, 'never fires by dice');

  const empty = sink();
  comp!.build(ctx(undefined), empty.s, 0.5);
  assert.equal(empty.calls.length, 0, 'absent warehouseBays draws nothing');

  // 2 twin sub-fronts x (ground + 4 upper = 5 rows, layout.storeys=4 upper) x 2 open shutter leaves = 20 shutter leaves
  const twin = sink();
  comp!.build({ ...ctx([
    { x0: 0, x1: 6, shutterHex: '#a8342c', hoist: true },
    { x0: 6, x1: 12, shutterHex: '#a8342c', hoist: true },
  ]), layout: { storeys: 4, groundM: 3.1, storeyM: 2.5, bayWidthM: 3.0, lengthM: 12 } } as unknown as ExtraContext, twin.s, 0.5);
  const shutterBoxes = twin.calls.filter(c => c.kind === 'box' && c.hex === '#a8342c');
  assert.equal(shutterBoxes.length, 20, `expected 20 open shutter leaves, got ${shutterBoxes.length}`);

  const quoinOnly = sink();
  comp!.build(ctx([{ x0: 0, x1: 6, quoins: true }]), quoinOnly.s, 0.5);
  assert.equal(quoinOnly.calls.filter(c => c.hex === '#a8342c').length, 0);
  assert.ok(quoinOnly.calls.filter(c => c.hex === '#e4d9bf').length >= 30, 'quoins drawn on every storey');
});
