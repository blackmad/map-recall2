import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ExtraSink, EXTRA_BUDGET, FRONT_OF_WINDOW, WALL_COMPONENTS, WINDOW_PARTS, WINDOW_TRIM_COMPONENTS, buildingWallExtras, cutsGlass, extraUsage, wallExtras, windowPartDrops, windowPartPlan, hash01, type ExtraContext } from './facadeExtras.js';
import { pilasterFit, windowSpans } from './facadeOrnaments.js';
import { bayVariantOpenings, type Openings } from './facadeOpenings.js';
import { BAY_STYLES } from './bayLook.js';
import { C19_CORRECTED } from './look/c19Windows.js';
import type { BayVariant } from './bayTextures.js';

// Lane C (2026-12-12, Nassaukade 506 row, pand 0363100012160979): with the window flags on, the wider corrected windows
// changed what the window-sized parts on its front cost, and an atomic bay window that the zeros budget had dropped from
// its side wall fitted: a two-storey glazed erker that was never there. The window design may change window trim (sill,
// head, hood, lintel, keystone, frame) and nothing else: every other wall extra draws iff it drew with zeros.
// A part that hangs on a window (WINDOW_PARTS: French and iron balconies, flower boxes, grilles) stands on the windows
// the zeros wall chose, at the drawn window's width, sill and head, or is dropped (and counted) when it no longer fits.
// Every other part is placed by its own code against the drawn openings (canal-front-row, 2026-12-12: a string course left
// at the zeros sill line ran across the taller windows' glass): one placed from the wall alone draws exactly as with zeros,
// and one that would now cut the drawn glass where it did not cut the zeros glass is dropped (`id:glass`).
/** Parts placed from the wall alone (floor lines, eaves, plinth; a corner pilaster narrows beside a window: pilasterFit): geometry identical with and without the flags. */
const WALL_PLACED = new Set(['kroonlijst', 'console-cornice', 'corbel-roofline', 'stepped-parapet', 'white-fascia', 'cornice-brackets', 'gutter',
  'floor-cornices', 'rusticated-plinth', 'stone-plinth-band', 'plinth', 'hoist-beam', 'hoist-hood', 'gable-stone', 'brick-balcony', 'climbing-ivy', 'geveltuin']);
const openingsOf = (v: Omit<BayVariant, 'kind' | 'archetype'>): Openings => bayVariantOpenings({ archetype: 'c19', kind: 'upper', ...v } as BayVariant);
const wall = (id: string, key: string, len: number, openings: Openings, streetSide: boolean): ExtraContext => ({
  id, style: 'c19', period: 'c19', wallKey: key, f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len }, base: 0, top: 15.5,
  layout: { bays: Math.max(1, Math.round(len / 3.16)), bayWidthM: len / Math.max(1, Math.round(len / 3.16)), groundM: 4.2, storeys: 3, storeyM: 3.4, doorBays: streetSide ? [0] : [] },
  wallHex: '#6a3a2e', accentHex: '#ffffff', groundLevel: true, streetSide, openings,
});
/** The walls' used parts; per kept part that is neither window trim nor a window part, its triangles' positions; and per
 *  wall the kinds that cut its glass. */
function dress(contexts: ExtraContext[], single = false) {
  const used = new Map<string, string[]>(), parts = new Map<string, string[]>(), pending = new Map<string, string[]>(), dropped: string[] = [];
  const cuts = new Map<string, string[]>(), pendingCuts = new Map<string, string[]>();
  const prev = extraUsage.record, prevDrops = windowPartDrops.record, builds = WALL_COMPONENTS.map(c => c.build);
  windowPartDrops.record = (c, id) => { dropped.push(`${c.wallKey}:${id}`); };
  try {
    WALL_COMPONENTS.forEach((comp, i) => { (comp as { build: typeof comp.build }).build = (c, s, r) => {
      const before = s.tris.length; builds[i](c, s, r);
      if (extraUsage.record && s.tris.length > before && !WINDOW_TRIM_COMPONENTS.has(comp.id) && !WINDOW_PARTS.has(comp.id))
        pending.set(c.wallKey, [...pending.get(c.wallKey) ?? [], `${comp.id}:${JSON.stringify(s.tris.slice(before).map(t => t.p))}`]);
      if (extraUsage.record && s.tris.length > before && !FRONT_OF_WINDOW.has(comp.id) && cutsGlass(contexts.find(x => x.wallKey === c.wallKey)!, s.tris.slice(before)))
        pendingCuts.set(c.wallKey, [...pendingCuts.get(c.wallKey) ?? [], comp.id]);
    }; });
    extraUsage.record = (c, u) => {
      used.set(c.wallKey, u.filter(id => !WINDOW_TRIM_COMPONENTS.has(id)).sort());
      parts.set(c.wallKey, (pending.get(c.wallKey) ?? []).filter(p => u.includes(p.slice(0, p.indexOf(':')))).sort());
      pending.delete(c.wallKey);
      cuts.set(c.wallKey, (pendingCuts.get(c.wallKey) ?? []).filter(id => u.includes(id)).sort());
      pendingCuts.delete(c.wallKey);
    };
    const sink = new ExtraSink(EXTRA_BUDGET.building);
    if (single) wallExtras(contexts[0], sink); else buildingWallExtras(contexts, sink);
    return { used, parts, dropped, cuts, tris: sink.tris.length };
  } finally { extraUsage.record = prev; windowPartDrops.record = prevDrops; WALL_COMPONENTS.forEach((comp, i) => { (comp as { build: typeof comp.build }).build = builds[i]; }); }
}

/** A wall's used parts, the window parts the fit rule dropped put back (they were decided, then did not fit). */
const withDrops = (d: ReturnType<typeof dress>, k: string) => [...d.used.get(k)!, ...d.dropped.filter(x => x.startsWith(`${k}:`)).map(x => x.split(":")[1])].sort();
/** Parts placed from the wall alone, less those the drawn windows grew onto (dropped as `id:glass`). */
const wallPlaced = (parts: string[] | undefined, glassDrops: string[] = []) => (parts ?? []).filter(p => WALL_PLACED.has(p.slice(0, p.indexOf(':'))) && !glassDrops.includes(p.slice(0, p.indexOf(':'))));
const glassDropped = (d: { dropped: string[] }, k: string) => d.dropped.filter(x => x.startsWith(`${k}:`) && x.endsWith(':glass')).map(x => x.split(':')[1]);

test('the window flags add no wall extra that is not window trim, drop only parts that no longer fit, move only parts placed on openings', () => {
  let walls = 0, bays = 0, sized = 0, drops = 0, moved = 0, still = 0;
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
        for (const x of b.dropped) assert.ok(WINDOW_PARTS.has(x.split(":")[1]) || x.endsWith(':glass'), `${id}: only window parts and glass cutters drop (${x})`);
        assert.deepEqual(wallPlaced(b.parts.get(k)), wallPlaced(a.parts.get(k), glassDropped(b, k)), `${id} c19/${style} ${k}: parts placed from the wall drawn alike`);
        still += wallPlaced(a.parts.get(k)).length;
        if (JSON.stringify(b.parts.get(k)) !== JSON.stringify(a.parts.get(k))) moved++;
        // No part cuts the drawn glass unless it cut the zeros glass too (the old draw's own faults stay counted, never added).
        for (const kind of b.cuts.get(k)!) assert.ok(a.cuts.get(k)!.includes(kind), `${id} c19/${style} ${k}: ${kind} cuts the drawn glass`);
        walls++; if (a.used.get(k)!.includes('bay-window')) bays++;
      }
      // The one part of this fixture that cut the drawn glass, the corner pilaster, narrows beside it now (pilasterFit).
      assert.ok(!b.dropped.some(d => d.includes('corner-pilasters')), `${id}: no pilaster dropped`);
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
      assert.deepEqual(wallPlaced(s1.parts.get('front')), wallPlaced(s0.parts.get('front'), glassDropped(s1, 'front')), `${id} single wall: parts placed from the wall drawn alike`);
      for (const kind of s1.cuts.get('front')!) assert.ok(s0.cuts.get('front')!.includes(kind), `${id} single wall: ${kind} cuts the drawn glass`);
    }
  }
  assert.equal(walls, 900);
  assert.ok(bays > 0, 'the fixture reaches the bay window');
  assert.ok(sized > 0, 'the fixture reaches window parts');
  assert.ok(still > 0 && moved > 0, `the fixture reaches parts placed from the wall (${still}) and walls whose parts follow the openings (${moved})`);
  void drops;
});

// canal-front-row (round-8 blind read, 2026-12-12): with the flags on a pale string course ran across the glass of both
// upper windows of the yellow-brick house, left at the zeros sill line under a taller window. Its place is read from the
// sill line, so it follows the drawn sills.
test('a string course runs under the drawn sills, not across their glass', () => {
  const zeros = openingsOf(BAY_STYLES.c19[5]), corrected = C19_CORRECTED[5]!;
  const on: Openings = { ...openingsOf(corrected), ...(corrected.head ? { c19Head: { head: corrected.head } } : {}), zeros };
  const tops = (o: Openings) => {
    const c = { ...wall('NL.IMBAG.Pand.0363100099990001', 'front', 9.48, o, true), onlyExtras: ['string-courses'], registerForce: ['string-courses'] };
    const sink = new ExtraSink(EXTRA_BUDGET.building);
    assert.deepEqual(wallExtras(c, sink), ['string-courses']);
    assert.ok(!cutsGlass(c, sink.tris), 'the band cuts no glass');
    return { tops: [...new Set(sink.tris.map(t => Math.max(...t.p.map(p => p[2]))).map(z => Math.round(z * 100) / 100))].sort((x, y) => x - y), sills: windowSpans(c, 0).map(w => w.z0) };
  };
  const a = tops(zeros), b = tops(on);
  assert.ok(b.sills[0] < a.sills[0] - 0.05, 'the corrected window sits lower');
  assert.equal(b.tops[0], Math.round((b.sills[0] - 0.04) * 100) / 100, 'the band tops out 4 cm under the drawn sill');
  // The zeros band under the drawn windows would cut their glass: what the fix removes.
  const c = wall('NL.IMBAG.Pand.0363100099990001', 'front', 9.48, on, true), zc = { ...c, openings: zeros, onlyExtras: ['string-courses'], registerForce: ['string-courses'] };
  const sink = new ExtraSink(EXTRA_BUDGET.building); wallExtras(zc, sink);
  assert.ok(cutsGlass(c, sink.tris), 'the zeros band cuts the drawn glass');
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

// Lane A2 (`?runDesign=1`, look/runDesign.ts): a run member's crown rolls on its run seed (`crownSeed`) and dresses before
// the per-house parts (crownFirst). The zeros replay and the drawn pass see the same seed and order, so with the seed set
// the window flags still add no part that is not window trim.
test('with a run crown seed the window flags add no wall extra that is not window trim', () => {
  let walls = 0, crowned = 0;
  for (const style of [5, 6, 7, 8, 9]) {
    const zeros = openingsOf(BAY_STYLES.c19[style]), corrected = C19_CORRECTED[style]!;
    const on: Openings = { ...openingsOf(corrected), ...(corrected.head ? { c19Head: { head: corrected.head, ...(corrected.keystone ? { keystone: true as const } : {}) } } : {}), zeros };
    for (let i = 0; i < 40; i++) {
      const id = `NL.IMBAG.Pand.93631000${String(style * 1000 + i).padStart(8, '0')}`, crownSeed = `run:fixture${i % 4}`;
      const fronts = (o: Openings) => [wall(id, 'front', 9.48, o, true), wall(id, 'side', 6 + (i % 7), o, false), wall(id, 'back', 9.48, o, false)].map(c => ({ ...c, crownSeed }));
      const a = dress(fronts(zeros)), b = dress(fronts(on));
      for (const k of ['front', 'side', 'back']) {
        assert.deepEqual(withDrops(b, k), a.used.get(k), `${id} c19/${style} ${k} (run crown): the same parts, less window parts that no longer fit`);
        walls++;
      }
      assert.ok(b.tris <= a.tris, `${id} (run crown): the flags add no extras triangles`);
      if (a.used.get('front')!.some(x => ['kroonlijst', 'console-cornice', 'cornice-brackets', 'gutter'].includes(x))) crowned++;
    }
  }
  assert.equal(walls, 600);
  assert.ok(crowned > 0, 'the fixture reaches crown parts');
});

test('members of one run draw one crown on their street front; without the seed each house rolls its own', () => {
  const zeros = openingsOf(BAY_STYLES.c19[5]);
  const crownOf = (id: string, crownSeed?: string) => {
    const d = dress([{ ...wall(id, 'front', 9.48, zeros, true), ...(crownSeed ? { crownSeed } : {}) }], true);
    return d.used.get('front')!.filter(x => ['kroonlijst', 'console-cornice', 'cornice-brackets', 'gutter', 'corbel-roofline', 'white-fascia'].includes(x)).join('+');
  };
  const ids = Array.from({ length: 24 }, (_, i) => `NL.IMBAG.Pand.9363100099${String(i).padStart(6, '0')}`);
  assert.equal(new Set(ids.map(id => crownOf(id, 'run:fixture'))).size, 1, 'one crown along the run');
  assert.ok(new Set(ids.map(id => crownOf(id))).size > 1, 'the fixture bites: own dice draw several crowns');
});

test('pilasterFit: a corner pilaster narrows to the brick beside a wide window, and is left out under 0.2 m', () => {
  const c = wall('NL.IMBAG.Pand.9363100000000001', 'front', 9.48, openingsOf(BAY_STYLES.c19[5]), true);
  const edge = Math.min(...Array.from({ length: c.layout.storeys }, (_, k) => windowSpans(c, k)).flat().map(w => w.x - w.hw));
  // the same wall, its edge moved so that `room` metres of brick stand left of the first window
  const withRoom = (room: number) => ({ ...c, layout: { ...c.layout, gridStartM: (c.layout.gridStartM ?? 0) + room - edge } });
  assert.deepEqual(pilasterFit(withRoom(0.6), 0), { a0: 0, a1: 0.42, cap: 0.05 });
  const narrow = pilasterFit(withRoom(0.34), 0)!;
  assert.ok(narrow.a0 === 0 && Math.abs(narrow.a1 - 0.31) < 1e-9, `${narrow.a1}`);
  assert.equal(pilasterFit(withRoom(0.2), 0), null);
});
