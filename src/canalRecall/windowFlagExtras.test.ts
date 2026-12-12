import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ExtraSink, EXTRA_BUDGET, WALL_COMPONENTS, WINDOW_PARTS, WINDOW_TRIM_COMPONENTS, buildingWallExtras, extraUsage, wallExtras, windowPartDrops, windowPartPlan, hash01, type ExtraContext } from './facadeExtras.js';
import { windowSpans } from './facadeOrnaments.js';
import { bayVariantOpenings, type Openings } from './facadeOpenings.js';
import { BAY_STYLES } from './bayLook.js';
import { C19_CORRECTED } from './look/c19Windows.js';
import type { BayVariant } from './bayTextures.js';

// Lane C (2026-12-12, Nassaukade 506 row, pand 0363100012160979): with the window flags on, the wider corrected windows
// changed what the window-sized parts on its front cost, and an atomic bay window that the zeros budget had dropped from
// its side wall fitted: a two-storey glazed erker that was never there. The window design may change window trim (sill,
// head, hood, lintel, keystone, frame) and nothing else: every other wall extra draws iff, and exactly as, with zeros.
// A part that hangs on a window (WINDOW_PARTS: French and iron balconies, flower boxes, grilles) stands on the windows
// the zeros wall chose, at the drawn window's width, sill and head, or is dropped (and counted) when it no longer fits.
const openingsOf = (v: Omit<BayVariant, 'kind' | 'archetype'>): Openings => bayVariantOpenings({ archetype: 'c19', kind: 'upper', ...v } as BayVariant);
const wall = (id: string, key: string, len: number, openings: Openings, streetSide: boolean): ExtraContext => ({
  id, style: 'c19', period: 'c19', wallKey: key, f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len }, base: 0, top: 15.5,
  layout: { bays: Math.max(1, Math.round(len / 3.16)), bayWidthM: len / Math.max(1, Math.round(len / 3.16)), groundM: 4.2, storeys: 3, storeyM: 3.4, doorBays: streetSide ? [0] : [] },
  wallHex: '#6a3a2e', accentHex: '#ffffff', groundLevel: true, streetSide, openings,
});
/** The walls' used parts and, per kept part that is neither window trim nor a window part, its triangles' positions. */
function dress(contexts: ExtraContext[], single = false) {
  const used = new Map<string, string[]>(), parts = new Map<string, string[]>(), pending = new Map<string, string[]>(), dropped: string[] = [];
  const prev = extraUsage.record, prevDrops = windowPartDrops.record, builds = WALL_COMPONENTS.map(c => c.build);
  windowPartDrops.record = (c, id) => { dropped.push(`${c.wallKey}:${id}`); };
  try {
    WALL_COMPONENTS.forEach((comp, i) => { (comp as { build: typeof comp.build }).build = (c, s, r) => {
      const before = s.tris.length; builds[i](c, s, r);
      if (extraUsage.record && s.tris.length > before && !WINDOW_TRIM_COMPONENTS.has(comp.id) && !WINDOW_PARTS.has(comp.id))
        pending.set(c.wallKey, [...pending.get(c.wallKey) ?? [], `${comp.id}:${JSON.stringify(s.tris.slice(before).map(t => t.p))}`]);
    }; });
    extraUsage.record = (c, u) => {
      used.set(c.wallKey, u.filter(id => !WINDOW_TRIM_COMPONENTS.has(id)).sort());
      parts.set(c.wallKey, (pending.get(c.wallKey) ?? []).filter(p => u.includes(p.slice(0, p.indexOf(':')))).sort());
      pending.delete(c.wallKey);
    };
    const sink = new ExtraSink(EXTRA_BUDGET.building);
    if (single) wallExtras(contexts[0], sink); else buildingWallExtras(contexts, sink);
    return { used, parts, dropped, tris: sink.tris.length };
  } finally { extraUsage.record = prev; windowPartDrops.record = prevDrops; WALL_COMPONENTS.forEach((comp, i) => { (comp as { build: typeof comp.build }).build = builds[i]; }); }
}

/** A wall's used parts, the window parts the fit rule dropped put back (they were decided, then did not fit). */
const withDrops = (d: ReturnType<typeof dress>, k: string) => [...d.used.get(k)!, ...d.dropped.filter(x => x.startsWith(`${k}:`)).map(x => x.split(":")[1])].sort();

test('the window flags add no wall extra that is not window trim, drop only window parts that no longer fit, and draw the rest alike', () => {
  let walls = 0, bays = 0, unguarded = 0, sized = 0, drops = 0;
  for (const style of [5, 6, 7, 8, 9]) {
    const zeros = openingsOf(BAY_STYLES.c19[style]), corrected = C19_CORRECTED[style];
    assert.ok(corrected, `c19 ${style} is repainted`);
    const on: Openings = { ...openingsOf(corrected), ...(corrected.head ? { c19Head: { head: corrected.head, ...(corrected.keystone ? { keystone: true as const } : {}) } } : {}), zeros };
    for (let i = 0; i < 60; i++) {
      const id = `NL.IMBAG.Pand.93631000${String(style * 1000 + i).padStart(8, '0')}`;
      const fronts = (o: Openings) => [wall(id, 'front', 9.48, o, true), wall(id, 'side', 6 + (i % 7), o, false), wall(id, 'back', 9.48, o, false)];
      const a = dress(fronts(zeros)), b = dress(fronts(on));
      for (const k of ['front', 'side', 'back']) {
        assert.deepEqual(withDrops(b, k), a.used.get(k), `${id} c19/${style} ${k}: the same parts, less window parts that no longer fit`);
        for (const x of b.dropped) assert.ok(WINDOW_PARTS.has(x.split(":")[1]), `${id}: only window parts drop (${x})`);
        assert.deepEqual(b.parts.get(k), a.parts.get(k), `${id} c19/${style} ${k}: drawn alike`);
        walls++; if (a.used.get(k)!.includes('bay-window')) bays++;
      }
      // The same corrected openings without the zeros ones (the draw before this fix) do change parts: the fixture bites.
      const { zeros: _z, ...bare } = on; void _z; const u = dress(fronts(bare));
      if (['front', 'side', 'back'].some(k => JSON.stringify(u.parts.get(k)) !== JSON.stringify(a.parts.get(k)))) unguarded++;
      drops += b.dropped.length;
      assert.ok(b.tris <= a.tris, `${id}: the flags add no extras triangles (${b.tris} vs ${a.tris}): window parts keep their bar count, trim stays within the zeros trim's`);
      // Every window part drawn sits on a drawn window, as wide as it plus its own margin (at most 0.12 m a side).
      for (const c of fronts(on)) for (const pid of b.used.get(c.wallKey)!.filter(x => WINDOW_PARTS.has(x))) {
        const plan = windowPartPlan(pid, c, hash01(`${id}:${pid}:v`))!;
        assert.ok(plan.fits, `${id} ${c.wallKey} ${pid}: drawn, so it fits`);
        for (const q of plan.parts) {
          const w = windowSpans(c, q.storey).find(v => Math.abs(v.x - q.x) < 1e-6);
          assert.ok(w, `${id} ${pid}: on a drawn window`);
          const margin = (q.a1 - q.a0 - 2 * w!.hw) / 2;
          assert.ok(margin >= -1e-9 && margin <= 0.12 + 1e-9, `${id} ${pid}: as wide as its window (margin ${margin})`);
          sized++;
        }
      }
      const s0 = dress([fronts(zeros)[0]], true), s1 = dress([fronts(on)[0]], true);
      assert.deepEqual(withDrops(s1, 'front'), s0.used.get('front'), `${id} single wall: the same parts`);
      assert.deepEqual(s1.parts.get('front'), s0.parts.get('front'), `${id} single wall: drawn alike`);
    }
  }
  assert.equal(walls, 900);
  assert.ok(bays > 0, 'the fixture reaches the bay window');
  assert.ok(unguarded > 0, `without the zeros openings the flags would move parts (${unguarded} buildings)`);
  assert.ok(sized > 0, 'the fixture reaches window parts');
  void drops;
});

test('a wall without the flags draws as it always did (no zeros openings, no replay)', () => {
  const o = openingsOf(BAY_STYLES.c19[5]);
  const a = dress([wall('NL.IMBAG.Pand.0363100012160979', 'side', 9.48, o, false)]);
  const b = dress([wall('NL.IMBAG.Pand.0363100012160979', 'side', 9.48, { ...o }, false)]);
  assert.deepEqual(b, a);
});

// The door cell follows the window design (integrator's ruling, 2026-12-12): a pand the c19 re-pick moves off a
// restrained preset (quiet door, no fanlight) onto a corrected one takes that preset's door cell whole (the full door with
// its fanlight, as the photographs of these streets show, and the window beside it), so one ground floor never mixes two
// window designs. The fanlights this adds are an intended change, counted here.
test('one ground floor draws one window design, the door cell included', async () => {
  const { c19WindowsOn } = await import('./look/c19Windows.js');
  if (!c19WindowsOn()) return; // the env forces the flags to 0: nothing re-picked
  const on = await import('./bayLook.js');
  const { bayDoorGeometry } = await import('./bayTextures.js');
  const { buurtProfileAt } = await import('./buurtProfiles/data.js');
  const g = globalThis as Record<string, unknown>, saved = [g.__canalRecallC19Windows, g.__canalRecallModernWindows, g.__canalRecallBrickTone];
  g.__canalRecallC19Windows = false; g.__canalRecallModernWindows = false; g.__canalRecallBrickTone = 0;
  const zerosUrl = './bayLook.js?door-zeros';
  const zeros = await import(zerosUrl) as typeof import('./bayLook.js');
  [g.__canalRecallC19Windows, g.__canalRecallModernWindows, g.__canalRecallBrickTone] = saved;
  let fanlights = 0, n = 0;
  for (const at of [[4.8821, 52.3768], [4.8742, 52.376], [4.865, 52.37], [4.89, 52.355], [4.8, 52.3]] as const) for (let i = 0; i < 600; i++) {
    const id = `NL.IMBAG.Pand.9363100012${String(i).padStart(6, '0')}`, year = 1870 + (i % 45), profile = buurtProfileAt(at[0], at[1]);
    const a = on.bayLookFor(id, year, 15, 'photo', undefined, undefined, undefined, profile), z = zeros.bayLookFor(id, year, 15, 'photo', undefined, undefined, undefined, profile);
    if (a.painted) continue;
    const door = on.BAY_ENTRIES[a.layers.door], ground = on.BAY_ENTRIES[a.layers.ground];
    assert.equal(door.archetype, a.archetype, id);
    assert.equal(door.style, a.style, `${id}: the door cell is the pand's own preset`);
    if (!ground.restrainedShop && ground.kind === 'ground') assert.equal(ground.style, door.style, `${id}: the ground windows and the door cell share a design`);
    n++;
    if (!z.painted && bayDoorGeometry(on.bayVariant(door)).fanlight && !bayDoorGeometry(zeros.bayVariant(zeros.BAY_ENTRIES[z.layers.door])).fanlight) fanlights++;
  }
  assert.ok(n > 2000 && fanlights > 0, `${fanlights} of ${n} pands gain a fanlight with their re-picked preset`);
});
