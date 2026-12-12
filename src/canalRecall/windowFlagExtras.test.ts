import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ExtraSink, EXTRA_BUDGET, WALL_COMPONENTS, WINDOW_TRIM_COMPONENTS, buildingWallExtras, extraUsage, wallExtras, type ExtraContext } from './facadeExtras.js';
import { bayVariantOpenings, type Openings } from './facadeOpenings.js';
import { BAY_STYLES } from './bayLook.js';
import { C19_CORRECTED } from './look/c19Windows.js';
import type { BayVariant } from './bayTextures.js';

// Lane C (2026-12-12, Nassaukade 506 row, pand 0363100012160979): with the window flags on, the wider corrected windows
// changed what the window-sized parts on its front cost, and an atomic bay window that the zeros budget had dropped from
// its side wall fitted: a two-storey glazed erker that was never there. The window design may change window trim (sill,
// head, hood, lintel, keystone, frame) and nothing else: every other wall extra draws iff, and exactly as, with zeros.
const openingsOf = (v: Omit<BayVariant, 'kind' | 'archetype'>): Openings => bayVariantOpenings({ archetype: 'c19', kind: 'upper', ...v } as BayVariant);
const wall = (id: string, key: string, len: number, openings: Openings, streetSide: boolean): ExtraContext => ({
  id, style: 'c19', period: 'c19', wallKey: key, f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len }, base: 0, top: 15.5,
  layout: { bays: Math.max(1, Math.round(len / 3.16)), bayWidthM: len / Math.max(1, Math.round(len / 3.16)), groundM: 4.2, storeys: 3, storeyM: 3.4, doorBays: streetSide ? [0] : [] },
  wallHex: '#6a3a2e', accentHex: '#ffffff', groundLevel: true, streetSide, openings,
});
/** The walls' used parts and, per kept part that is not window trim, its triangles' positions. */
function dress(contexts: ExtraContext[], single = false) {
  const used = new Map<string, string[]>(), parts = new Map<string, string[]>(), pending = new Map<string, string[]>();
  const prev = extraUsage.record, builds = WALL_COMPONENTS.map(c => c.build);
  try {
    WALL_COMPONENTS.forEach((comp, i) => { (comp as { build: typeof comp.build }).build = (c, s, r) => {
      const before = s.tris.length; builds[i](c, s, r);
      if (extraUsage.record && s.tris.length > before && !WINDOW_TRIM_COMPONENTS.has(comp.id))
        pending.set(c.wallKey, [...pending.get(c.wallKey) ?? [], `${comp.id}:${JSON.stringify(s.tris.slice(before).map(t => t.p))}`]);
    }; });
    extraUsage.record = (c, u) => {
      used.set(c.wallKey, u.filter(id => !WINDOW_TRIM_COMPONENTS.has(id)).sort());
      parts.set(c.wallKey, (pending.get(c.wallKey) ?? []).filter(p => u.includes(p.slice(0, p.indexOf(':')))).sort());
      pending.delete(c.wallKey);
    };
    const sink = new ExtraSink(EXTRA_BUDGET.building);
    if (single) wallExtras(contexts[0], sink); else buildingWallExtras(contexts, sink);
    return { used, parts, tris: sink.tris.length };
  } finally { extraUsage.record = prev; WALL_COMPONENTS.forEach((comp, i) => { (comp as { build: typeof comp.build }).build = builds[i]; }); }
}

test('the window flags add or remove no wall extra that is not window trim, and draw each one alike', () => {
  let walls = 0, bays = 0, unguarded = 0;
  for (const style of [5, 6, 7, 8, 9]) {
    const zeros = openingsOf(BAY_STYLES.c19[style]), corrected = C19_CORRECTED[style];
    assert.ok(corrected, `c19 ${style} is repainted`);
    const on: Openings = { ...openingsOf(corrected), ...(corrected.head ? { c19Head: { head: corrected.head, ...(corrected.keystone ? { keystone: true as const } : {}) } } : {}), zeros };
    for (let i = 0; i < 60; i++) {
      const id = `NL.IMBAG.Pand.93631000${String(style * 1000 + i).padStart(8, '0')}`;
      const fronts = (o: Openings) => [wall(id, 'front', 9.48, o, true), wall(id, 'side', 6 + (i % 7), o, false), wall(id, 'back', 9.48, o, false)];
      const a = dress(fronts(zeros)), b = dress(fronts(on));
      for (const k of ['front', 'side', 'back']) {
        assert.deepEqual(b.used.get(k), a.used.get(k), `${id} c19/${style} ${k}: the same parts`);
        assert.deepEqual(b.parts.get(k), a.parts.get(k), `${id} c19/${style} ${k}: drawn alike`);
        walls++; if (a.used.get(k)!.includes('bay-window')) bays++;
      }
      // The same corrected openings without the zeros ones (the draw before this fix) do change parts: the fixture bites.
      const { zeros: _z, ...bare } = on; void _z; const u = dress(fronts(bare));
      if (['front', 'side', 'back'].some(k => JSON.stringify(u.parts.get(k)) !== JSON.stringify(a.parts.get(k)))) unguarded++;
      assert.ok(b.tris <= a.tris, `${id}: the flags add no triangles (window trim stays within the zeros trim's)`);
      const s0 = dress([fronts(zeros)[0]], true), s1 = dress([fronts(on)[0]], true);
      assert.deepEqual(s1.used.get('front'), s0.used.get('front'), `${id} single wall: the same parts`);
      assert.deepEqual(s1.parts.get('front'), s0.parts.get('front'), `${id} single wall: drawn alike`);
    }
  }
  assert.equal(walls, 900);
  assert.ok(bays > 0, 'the fixture reaches the bay window');
  assert.ok(unguarded > 0, `without the zeros openings the flags would move parts (${unguarded} buildings)`);
});

test('a wall without the flags draws as it always did (no zeros openings, no replay)', () => {
  const o = openingsOf(BAY_STYLES.c19[5]);
  const a = dress([wall('NL.IMBAG.Pand.0363100012160979', 'side', 9.48, o, false)]);
  const b = dress([wall('NL.IMBAG.Pand.0363100012160979', 'side', 9.48, { ...o }, false)]);
  assert.deepEqual(b, a);
});

// The door is not part of the window design (2026-12-12, Brederodestraat 67, Helmers): the c19 re-pick moved pands off a
// restrained preset (the quiet door, no fanlight) onto a corrected one (the full door with a fanlight). Such a pand keeps
// the door cell it draws with the flags at 0 (bayLook zerosDoor).
test('the window flags change no painted door', async () => {
  const { c19WindowsOn } = await import('./look/c19Windows.js');
  if (!c19WindowsOn()) return; // the env forces the flags to 0: both sides are the zeros draw
  const on = await import('./bayLook.js');
  const { bayDoorGeometry } = await import('./bayTextures.js');
  const g = globalThis as Record<string, unknown>, saved = [g.__canalRecallC19Windows, g.__canalRecallModernWindows, g.__canalRecallBrickTone];
  g.__canalRecallC19Windows = false; g.__canalRecallModernWindows = false; g.__canalRecallBrickTone = 0;
  const zerosUrl = './bayLook.js?door-zeros';
  const zeros = await import(zerosUrl) as typeof import('./bayLook.js');
  [g.__canalRecallC19Windows, g.__canalRecallModernWindows, g.__canalRecallBrickTone] = saved;
  const { buurtProfileAt } = await import('./buurtProfiles/data.js');
  let moved = 0, kept = 0;
  for (const at of [[4.8821, 52.3768], [4.8742, 52.376], [4.865, 52.37], [4.89, 52.355], [4.8, 52.3]] as const) for (let i = 0; i < 600; i++) {
    const id = `NL.IMBAG.Pand.9363100012${String(i).padStart(6, '0')}`, year = 1870 + (i % 45), profile = buurtProfileAt(at[0], at[1]);
    const a = on.bayLookFor(id, year, 15, 'photo', undefined, undefined, undefined, profile), z = zeros.bayLookFor(id, year, 15, 'photo', undefined, undefined, undefined, profile);
    if (a.painted || z.painted) continue;
    const door = (m: typeof on, layer: number) => JSON.stringify(bayDoorGeometry(m.bayVariant(m.BAY_ENTRIES[layer])));
    assert.equal(door(on, a.layers.door), door(zeros, z.layers.door), `${id} (${year}): the same door`);
    if (door(on, on.bayLayer(a.archetype, a.style, 'groundDoor')) !== door(zeros, z.layers.door)) moved++;
    if (a.zerosDoor) kept++;
  }
  assert.ok(moved > 0 && kept === moved, `the re-pick's own door cell would change ${moved} doors; ${kept} keep theirs`);
});
