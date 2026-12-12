import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resetRunDesignFlag, runDesignEnabled, runDesignSeedOf, runLayoutScale } from './runDesign.ts';
import { buildFeatureChunk, ORIGIN } from '../threeBuildingFeatures.ts';
import { layoutProbe, type LayoutProbeRun } from '../threeBuildingMesh.ts';
import { extraUsage } from '../facadeExtras.ts';
import { roofPlanForFeature } from '../roofMesh.ts';

// Lane A2 (`?runDesign`, 2026-12-12): a run's undescribed members share storey scale, ground scale, roof kind and crown.

test('flag: default off; query, global and env turn it on', () => {
  assert.equal(runDesignEnabled(null, null), false);
  assert.equal(runDesignEnabled('?runDesign=1', null), true);
  assert.equal(runDesignEnabled('?runDesign=0', '1'), false);
  assert.equal(runDesignEnabled(null, '1'), true);
  const g = globalThis as { __canalRecallRunDesign?: boolean };
  g.__canalRecallRunDesign = true;
  try { assert.equal(runDesignEnabled(), true); } finally { delete g.__canalRecallRunDesign; }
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
function draw(features: ReturnType<typeof row>, on: boolean) {
  resetRunDesignFlag(on);
  const grids = new Map<string, LayoutProbeRun>(), crowns = new Map<string, string>(), arrays: unknown[] = [];
  try {
    for (const f of features) {
      layoutProbe.sink = (id, r) => { if (r.street) grids.set(id, r); };
      const w = buildFeatureChunk([f] as never, 'photo', 'walls', streets);
      layoutProbe.sink = undefined;
      extraUsage.record = (c, used) => { if ((c as { streetSide?: boolean }).streetSide) crowns.set(c.id, used.filter(u => ['kroonlijst', 'console-cornice', 'cornice-brackets', 'gutter'].includes(u)).join('+')); };
      const x = buildFeatureChunk([f] as never, 'photo', 'extras', streets);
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
