// One business, one room (businessRooms.ts). David 2026-12-22, the Kruidvat / Unlimited corner (pand 0363100012236159,
// Jan van Galenstraat / Admiraal de Ruijterweg): "why are we still getting these internal walls in multi-bay business?"
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { businessRoomProbe, businessShell, cornerKey, internalWalls } from './businessRooms.ts';
import { buildFeatureChunk } from './threeBuildingFeatures.ts';

test('businessShell: same business joins across a door cell, a different business keeps its wall', () => {
  const rooms = [{ a0: 0.2, a1: 8.3, key: 'k' }, { a0: 13, a1: 21, key: 'k' }, { a0: 21.4, a1: 28.9, key: 'k', fixed: true }, { a0: 30, a1: 42, key: 'u' }];
  assert.deepEqual(businessShell(rooms, 0, 51), { r0: 0.2, r1: (8.3 + 13) / 2, sides: [true, false] });
  // Next to the front's own room it meets that room's glass end; next to another business it keeps its wall.
  assert.deepEqual(businessShell(rooms, 1, 51), { r0: (8.3 + 13) / 2, r1: 21.4, sides: [false, false] });
  assert.deepEqual(businessShell(rooms, 3, 51).sides, [true, true]);
  // More than BUSINESS_JOIN_M apart stays two rooms.
  assert.deepEqual(businessShell([{ a0: 0, a1: 4, key: 'k' }, { a0: 10, a1: 14, key: 'k' }], 0, 20).sides, [true, true]);
});

test('businessShell: a room reaching a corner opens onto the same business round it, not onto another', () => {
  const rooms = [{ a0: 0.2, a1: 3.8, key: 'k' }];
  assert.deepEqual(businessShell(rooms, 0, 16.5, 'k', undefined), { r0: 0, r1: 3.8, sides: [false, true] });
  assert.deepEqual(businessShell(rooms, 0, 16.5, 'u', undefined).sides, [true, true]);
  assert.equal(cornerKey([{ a0: 12.8, a1: 16.3, key: 'u' }], 16.5, 'end'), 'u');
  assert.equal(cornerKey([{ a0: 12.8, a1: 15, key: 'u' }], 16.5, 'end'), undefined);
  assert.equal(internalWalls(rooms.concat([{ a0: 6, a1: 9, key: 'k' }]), 0, [true, true]), 1);
});

test('the Kruidvat / Unlimited corner has no walls inside one business (measured on the built walls chunk)', () => {
  const dec = (v: unknown): unknown => v && typeof v === 'object' ? ('__ta' in (v as object) ? new (globalThis as unknown as Record<string, new (d: number[]) => unknown>)[(v as { __ta: string }).__ta]((v as { d: number[] }).d) : Array.isArray(v) ? v.map(dec) : Object.fromEntries(Object.entries(v as object).map(([k, x]) => [k, dec(x)]))) : v;
  // The walls job the game's worker got at the corner (2026-12-22), trimmed to 60 m round it.
  const j = dec(JSON.parse(readFileSync(new URL('./fixtures/business-rooms-kruidvat-unlimited.json', import.meta.url), 'utf8'))) as Record<string, never>;
  const g = globalThis as { __canalRecallBusinessRooms?: boolean; __canalRecallWholeFront?: boolean };
  const count = (on: boolean) => {
    g.__canalRecallBusinessRooms = on;
    const per = new Map<string, number>();
    businessRoomProbe.sink = (id, n) => per.set(id, (per.get(id) ?? 0) + n);
    try { buildFeatureChunk(j.features, j.look, 'walls', j.streets, j.profiles, j.contextFeatures, j.hostOpenings, new Map()); } finally { delete businessRoomProbe.sink; delete g.__canalRecallBusinessRooms; }
    return { kruidvat: per.get('NL.IMBAG.Pand.0363100012236159') ?? 0, all: [...per.values()].reduce((a, b) => a + b, 0) };
  };
  // Shops that stop at their trade's width leave the most cells of one business side by side; a front over the whole wall
  // (wholeFront.ts, the game's default) takes most of those cells away, and the two left still need the rule.
  g.__canalRecallWholeFront = false;
  try {
    const off = count(false);
    assert.ok(off.kruidvat >= 8, `before the fix the corner had partitions inside Kruidvat (${off.kruidvat})`);
    assert.deepEqual(count(true), { kruidvat: 0, all: 0 });
  } finally { delete g.__canalRecallWholeFront; }
  const off = count(false);
  assert.ok(off.kruidvat >= 1 && off.kruidvat < 8, `with whole fronts (${off.kruidvat})`);
  assert.deepEqual(count(true), { kruidvat: 0, all: 0 });
});
