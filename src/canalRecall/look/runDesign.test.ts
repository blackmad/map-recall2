import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RUN_DESIGN_DEFAULT, designGroupOf, GROUP_GROUND_SPREAD, resetRunDesignFlag, runDesignEnabled, runDesignModeOf, runDesignOf, runDesignSeedOf, runLayoutScale } from './runDesign.ts';
import { buildFeatureChunk, ORIGIN } from '../threeBuildingFeatures.ts';
import { layoutProbe, type LayoutProbeRun } from '../threeBuildingMesh.ts';
import { extraUsage } from '../facadeExtras.ts';
import { roofPlanForFeature } from '../roofMesh.ts';

// Lane A2 (`?runDesign`, 2026-12-12): a run's undescribed members share storey scale, ground scale, roof kind and crown.

test('flag: default houses; ?runDesign=0, RUN_DESIGN=0 and the global false turn it off; 1, groups, houses select their mode', () => {
  assert.equal(RUN_DESIGN_DEFAULT, 'houses');
  assert.equal(runDesignModeOf(null, null), 'houses');
  assert.equal(runDesignModeOf('', ''), 'houses');
  assert.equal(runDesignEnabled(null, null), true);
  assert.equal(runDesignEnabled('?runDesign=0', '1'), false);
  assert.equal(runDesignEnabled(null, '0'), false);
  assert.equal(runDesignModeOf('?runDesign=1', null), 'run');
  assert.equal(runDesignModeOf('?runDesign=1', 'groups'), 'run');
  assert.equal(runDesignModeOf('?runDesign=groups', null), 'groups');
  assert.equal(runDesignModeOf(null, 'groups'), 'groups');
  assert.equal(runDesignModeOf('?runDesign=houses', '0'), 'houses');
  const g = globalThis as { __canalRecallRunDesign?: boolean };
  g.__canalRecallRunDesign = false;
  try { assert.equal(runDesignEnabled(), false); assert.equal(runDesignModeOf('?runDesign=1'), 'run'); } finally { delete g.__canalRecallRunDesign; }
  g.__canalRecallRunDesign = true;
  try { assert.equal(runDesignModeOf(), 'run'); } finally { delete g.__canalRecallRunDesign; }
  assert.equal(runDesignModeOf(), 'houses');
});

test('seed: off none; on the run; a described house or a house in no run none', () => {
  const p = { id: 'a', wallRun: 'r1' };
  resetRunDesignFlag(false);
  try { assert.equal(runDesignSeedOf(p), null); } finally { resetRunDesignFlag(); }
  resetRunDesignFlag(true);
  try {
    assert.equal(runDesignSeedOf(p), 'run:r1');
    assert.equal(runDesignSeedOf({ id: 'a' }), null);
    for (const k of ['specRecipe', 'houseSpec', 'rowSeries', 'rowFront', 'rowLook', 'designUnit', 'terraceSeed', 'kitWall', 'frontCarrier', 'largeTier'])
      assert.equal(runDesignSeedOf({ ...p, [k]: k === 'kitWall' ? 1 : {} }), null, `${k} is described`);
  } finally { resetRunDesignFlag(); }
  // The run's draws stay in the per-house dice ranges.
  for (let i = 0; i < 200; i++) { const s = runLayoutScale(`run:${i}`); assert.ok(s.storey >= 0.93 && s.storey <= 1.09 && s.ground >= 0.92 && s.ground <= 1.12); }
});

const kx = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
const ll = (x: number, y: number) => [ORIGIN.lng + x / kx, ORIGIN.lat + y / 110540];
/** Four 6 m c19 houses in a row on a street along y = -4, one run unless `run` is null. */
const row = (run: string | null, extra: Record<string, unknown> = {}) => [14, 14.2, 13.9, 14.1].map((h, i) => ({ type: 'Feature' as const,
  properties: { id: `NL.IMBAG.Pand.run-design-${i}`, height: h, minHeight: 0, facade: 'c19-priorBrickRed', facadeStyle: 'c19', constructionYear: 1895, ...(run ? { wallRun: run } : {}), ...(i === 3 ? extra : {}) },
  geometry: { type: 'Polygon', coordinates: [[ll(i * 6, 0), ll(i * 6 + 6, 0), ll(i * 6 + 6, 11), ll(i * 6, 11), ll(i * 6, 0)]] } }));
const streets = new Float32Array([-20, -4, 50, -4]);
/** Per house: its street run's grid and its street walls' crown parts; and the chunks' arrays. */
function draw(features: ReturnType<typeof row>, on: boolean | 'groups' | 'houses', street = streets) {
  resetRunDesignFlag(on);
  const grids = new Map<string, LayoutProbeRun>(), crowns = new Map<string, string>(), arrays: unknown[] = [];
  try {
    for (const f of features) {
      layoutProbe.sink = (id, r) => { if (r.street) grids.set(id, r); };
      const w = buildFeatureChunk([f] as never, 'photo', 'walls', street);
      layoutProbe.sink = undefined;
      extraUsage.record = (c, used) => { if ((c as { streetSide?: boolean }).streetSide) crowns.set(c.id, used.filter(u => ['kroonlijst', 'console-cornice', 'cornice-brackets', 'gutter'].includes(u)).join('+')); };
      const x = buildFeatureChunk([f] as never, 'photo', 'extras', street);
      extraUsage.record = null;
      arrays.push([...w.positions], [...w.indices], [...w.tints], [...x.positions], [...x.indices]);
    }
  } finally { resetRunDesignFlag(); layoutProbe.sink = undefined; extraUsage.record = null; }
  return { grids, crowns, arrays };
}

test('off: byte-identical (a run stamp changes nothing the flag owns); on: a run shares ground and storey scale and crown', () => {
  const offRun = draw(row('fixture-run'), false), onNoRun = draw(row(null), true), offNoRun = draw(row(null), false);
  // With the flag off the mesher reads no run design: a stamped row draws as the flag-on row with no stamp (both own dice).
  assert.deepEqual(onNoRun.arrays, offNoRun.arrays, 'a house in no run is unchanged by the flag');
  const on = draw(row('fixture-run'), true);
  assert.notDeepEqual(on.arrays, offRun.arrays, 'the fixture bites');
  const g = [...on.grids.values()], g0 = [...offRun.grids.values()];
  assert.equal(g.length, 4);
  assert.equal(new Set(g.map(r => r.groundM.toFixed(6))).size, 1, 'one ground height along the run');
  assert.ok(new Set(g0.map(r => r.groundM.toFixed(6))).size > 1, 'own dice: several ground heights');
  assert.equal(new Set([...on.crowns.values()]).size, 1, 'one crown along the run');
});

test('on: a described member keeps its own draw', () => {
  // A kit wall (kitWall) is described: with the flag on the row's last house draws exactly as with the flag off.
  const off = draw(row('fixture-run', { kitWall: 1 }), false), on = draw(row('fixture-run', { kitWall: 1 }), true);
  assert.deepEqual(on.arrays.slice(15), off.arrays.slice(15), 'the described house is unchanged');
});

test('on: the roof plan takes the run kind; each house keeps its own gable shape seed', () => {
  resetRunDesignFlag(true);
  try {
    const plans = row('fixture-run').map(f => roofPlanForFeature(f as never));
    assert.equal(new Set(plans.map(p => p?.kind ?? 'flat')).size, 1, 'one roof kind along the run');
    assert.equal(new Set(plans.map(p => p?.seed)).size, plans.filter(Boolean).length, 'each house its own plan seed');
  } finally { resetRunDesignFlag(); }
  resetRunDesignFlag(false);
  try {
    const own = row('fixture-run').map(f => roofPlanForFeature(f as never)), bare = row(null).map(f => roofPlanForFeature(f as never));
    assert.deepEqual(own, bare, 'off: the run stamp does not move the roof');
  } finally { resetRunDesignFlag(); }
});

// Pass 3 (`?runDesign=groups`): seeded design groups inside a run (look/runDesign.ts designGroupOf).
/** Forty 6 m houses on one street, one run: their groups under `seed`. */
const longRow = (run: string) => Array.from({ length: 40 }, (_, i) => ({ type: 'Feature' as const,
  properties: { id: `NL.IMBAG.Pand.run-groups-${i}`, height: 14 + (i % 3) * 0.1, minHeight: 0, facade: 'c19-priorBrickRed', facadeStyle: 'c19', constructionYear: 1895, wallRun: run },
  geometry: { type: 'Polygon', coordinates: [[ll(i * 6, 0), ll(i * 6 + 6, 0), ll(i * 6 + 6, 11), ll(i * 6, 11), ll(i * 6, 0)]] } }));

const longStreet = new Float32Array([-20, -4, 260, -4]);

test('groups: a partition of the run; ones draw nothing, the rest one key per stretch', () => {
  const f = longRow('fixture-groups'), keys = f.map(x => designGroupOf('run:fixture-groups', x.geometry));
  assert.ok(keys.some(k => k === null), 'some groups of one');
  const sizes = new Map<string, number>(); for (const k of keys) if (k) sizes.set(k, (sizes.get(k) ?? 0) + 1);
  assert.ok([...sizes.values()].some(n => n >= 2), 'some groups of two or more');
  // Consecutive: a key never comes back after another one.
  const seen = new Set<string>(); let last: string | null = null;
  for (const k of keys) { if (k && k !== last) { assert.ok(!seen.has(k), 'groups are stretches'); seen.add(k); } last = k; }
  resetRunDesignFlag('groups');
  try {
    keys.forEach((k, i) => { const d = runDesignOf(f[i].properties, f[i].geometry); assert.equal(d ? d.group : null, k ? `group:${k}` : null); if (d) assert.equal(d.run, 'run:fixture-groups'); });
  } finally { resetRunDesignFlag(); }
});

test('groups: a group of one draws as the flag off; one cell draws one design, two cells two crowns within the group factor', () => {
  const f = longRow('fixture-groups'), keys = f.map(x => designGroupOf('run:fixture-groups', x.geometry));
  const one = keys.findIndex(k => k === null);
  const off = draw([f[one]] as never, false, longStreet), on = draw([f[one]] as never, 'groups', longStreet);
  assert.deepEqual(on.arrays, off.arrays, 'a group of one is byte-identical to the flag off');
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) if (keys[i] && keys[j]) pairs.push([i, j]);
  const same = pairs.filter(([i, j]) => keys[i] === keys[j]), diff = pairs.filter(([i, j]) => keys[i] !== keys[j]);
  assert.ok(same.length && diff.length);
  const d = draw(f.filter((_, i) => keys[i]) as never, 'groups', longStreet), at = (i: number) => f[i].properties.id;
  for (const [i, j] of same) {
    assert.equal(d.grids.get(at(i))!.groundM, d.grids.get(at(j))!.groundM, 'one ground height in a group');
    assert.equal(d.crowns.get(at(i)), d.crowns.get(at(j)), 'one crown in a group');
  }
  const lim = (1 + GROUP_GROUND_SPREAD) / (1 - GROUP_GROUND_SPREAD) + 1e-9;
  for (const [i, j] of diff) { const r = d.grids.get(at(i))!.groundM / d.grids.get(at(j))!.groundM; assert.ok(r <= lim && 1 / r <= lim, `ground within the group factor (${r})`); }
  assert.ok(diff.some(([i, j]) => d.crowns.get(at(i)) !== d.crowns.get(at(j))), 'groups draw their own crowns');
  assert.ok(diff.some(([i, j]) => d.grids.get(at(i))!.groundM !== d.grids.get(at(j))!.groundM), 'groups draw their own ground factor');
  // The run keeps one roof kind (wall tops stay aligned).
  resetRunDesignFlag('groups');
  try { assert.equal(new Set(f.filter((_, i) => keys[i]).map(x => roofPlanForFeature(x as never)?.kind ?? 'flat')).size, 1, 'one roof kind'); } finally { resetRunDesignFlag(); }
});

// Pass 4 (`?runDesign=houses`): each member its own design, crown and roof; only its storey and ground scale come from
// the run, times a small factor of its own.
test('houses: a house in no run is unchanged; a run member keeps crown and roof, its ground within the house factor', () => {
  assert.deepEqual(draw(row(null), 'houses').arrays, draw(row(null), false).arrays, 'no run: byte-identical to the flag off');
  const off = draw(row('fixture-run'), false), on = draw(row('fixture-run'), 'houses');
  assert.notDeepEqual(on.arrays, off.arrays, 'the fixture bites');
  assert.deepEqual([...on.crowns.entries()].sort(), [...off.crowns.entries()].sort(), 'crowns are the flag-off crowns');
  const g = [...on.grids.values()].map(r => r.groundM), lim = (1 + GROUP_GROUND_SPREAD) / (1 - GROUP_GROUND_SPREAD) + 1e-9;
  assert.equal(g.length, 4);
  assert.ok(Math.max(...g) / Math.min(...g) <= lim, `ground heights within the house factor (${g})`);
  // Run bands on (default, note 85ec8220): a terrace shares its storey lines, so every member has the run's ground.
  assert.equal(new Set(g.map(x => x.toFixed(6))).size, 1, `one storey line per run (${g})`);
  const G = globalThis as { __canalRecallRunBands?: boolean };
  G.__canalRecallRunBands = false;
  let own: number[];
  try { own = [...draw(row('fixture-run'), 'houses').grids.values()].map(r => r.groundM); } finally { delete G.__canalRecallRunBands; }
  assert.ok(new Set(own.map(x => x.toFixed(6))).size > 1, '?runBands=0: each house its own factor');
  assert.ok(Math.max(...own) / Math.min(...own) <= lim, `ground heights within the house factor (${own})`);
  resetRunDesignFlag('houses');
  let housesRoofs; try { housesRoofs = row('fixture-run').map(f => roofPlanForFeature(f as never)); } finally { resetRunDesignFlag(); }
  resetRunDesignFlag(false);
  try { assert.deepEqual(housesRoofs, row('fixture-run').map(f => roofPlanForFeature(f as never)), 'roofs are the flag-off roofs'); } finally { resetRunDesignFlag(); }
});
