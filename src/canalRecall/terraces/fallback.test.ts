// Lane street-leftovers-20261211, feedback f0863d66 (Lunchroom Wilhelmina): fallback terraces for OSM outdoor seating.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { FALLBACK_WALKWAY_M, WALL_GAP_M, placeFallbackTerrace, terraceFallbackFlag } from './fallback.js';
import { UNIT_SIZE } from './kit.js';
import type { Vec2 } from './extract.js';

// A street along x: the premises at y < 0, the pavement 0 ≤ y < depth, the road beyond.
const street = (depth: number, from = -50, to = 50) => ({
  paved: (p: Vec2) => p[1] >= 0 && p[1] < depth && p[0] >= from && p[0] <= to,
  open: (p: Vec2) => p[1] >= 0,
});

test('a café 4 m inside its premises gets three wall sets against its front, the walkway kept clear', () => {
  const s = street(4.5), r = placeFallbackTerrace([0, -4], s.paved, s.open);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.units.length, 3);
  const half = UNIT_SIZE['set-wall'].halfY;
  for (const u of r.units) {
    assert.equal(u.model, 'set-wall');
    assert.ok(Math.abs(u.y - (WALL_GAP_M + half)) < 0.3, `set ${u.y} m out`);
    assert.ok(4.5 - (u.y + half) >= FALLBACK_WALKWAY_M - 1e-6, 'walkway');
    assert.ok(Math.abs(Math.sin(u.yawDeg * Math.PI / 180)) < 0.05, 'along the front');
  }
  assert.ok(Math.abs(r.normal[1] - 1) < 0.05);
});

test('a narrow pavement keeps no terrace; a short front gets two sets; no pavement at all: no front', () => {
  assert.deepEqual(placeFallbackTerrace([0, -2], street(2.2).paved, street(2.2).open), { ok: false, reason: 'no-room' });
  const short = street(4.5, -2, 2), r = placeFallbackTerrace([0, -2], short.paved, short.open);
  assert.ok(r.ok && r.units.length === 2, JSON.stringify(r));
  assert.deepEqual(placeFallbackTerrace([0, -2], () => false, () => false), { ok: false, reason: 'no-front' });
});

test('on by default since 12-12; ?terraceFallback=0 / TERRACE_FALLBACK=0 turn it off', () => {
  const g = globalThis as { location?: { search?: string } }, prevLoc = g.location, prevEnv = process.env.TERRACE_FALLBACK;
  try {
    delete process.env.TERRACE_FALLBACK;
    g.location = { search: '' }; assert.equal(terraceFallbackFlag(), true);
    g.location = { search: '?terraceFallback=1' }; assert.equal(terraceFallbackFlag(), true);
    g.location = { search: '?x=2&terraceFallback=0' }; assert.equal(terraceFallbackFlag(), false);
    g.location = { search: '' }; process.env.TERRACE_FALLBACK = '0'; assert.equal(terraceFallbackFlag(), false);
  } finally {
    g.location = prevLoc;
    if (prevEnv === undefined) delete process.env.TERRACE_FALLBACK; else process.env.TERRACE_FALLBACK = prevEnv;
  }
});

test('f0863d66 pinned on the staged fallback: Lunchroom Wilhelmina (Eerste Helmersstraat 83-A) has its terrace', () => {
  const f = 'data/terraces/terraces-v1/fallback.json';
  if (!existsSync(f)) return;
  const ex = JSON.parse(readFileSync(f, 'utf8'));
  const t = ex.terraces.find((x: { id: string }) => x.id === 'osm:node/977340214');
  assert.ok(t, 'Lunchroom Wilhelmina');
  assert.ok(t.units.length >= 2);
  assert.ok(Math.abs(t.lng - 4.87347) < 0.0002 && Math.abs(t.lat - 52.36299) < 0.0002);
});
