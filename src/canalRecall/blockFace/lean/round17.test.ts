/**
 * Face round 17: the install's GLB audit as a lean gate; the four refused faces of round 16.
 *   node --import tsx --test src/canalRecall/blockFace/lean/round17.test.ts
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {installAuditCheck} from './faceDefects.ts';
import {stageVerdict} from './stageVerdict.ts';

test('installAuditCheck: the install refusal holds (obrecht-75-81 r16 audit), party-wall holes alone pass (hals-5-19)', () => {
  const obrecht = {exit: 1, passWithPartyExemption: false, out: ['   warn holes: 7 small open boundary loops (largest 28.62 m)', '   FAIL opening-outside: 4 of 235 opening parts reach past their wall\'s silhouette or through a roof plane (2.341 m2 in all)', '   FAIL geometry-regression: geometry audit grew past scripts/landmarks/geometry-audit-baseline.json']};
  const c = installAuditCheck(obrecht);
  assert.equal(c.pass, false);
  assert.match(c.detail, /opening-outside/);
  const hals = {exit: 1, passWithPartyExemption: true, out: ['FAIL chunk (17943 tris, score 71.6)', '   FAIL holes: 38 open boundary loops, largest perimeter 34.6 m']};
  assert.equal(installAuditCheck(hals).pass, true);
  assert.equal(installAuditCheck(undefined).pass, true);
  const v = stageVerdict({plots: [{n: 1, pandId: '0363100012093105'}], checks: [c], judge: []} as any);
  assert.equal(v.verdict, 'hold');
  assert.ok(v.holds.some(h => h.id === 'install-audit'));
});

test('grey-buff family: drawn around L* 60, C* 5, never a light-rule target, not offered to the front read', async () => {
  const {balancedFamily, familyHex, FAMILY_BOX, FRONT_READ_SCHEMA, labOfHex} = await import('./frontRead.ts');
  const lab = (L: number, C: number, h: number) => [L, C * Math.cos(h * Math.PI / 180), C * Math.sin(h * Math.PI / 180)];
  // cronj-1-17 plots 1-4 balanced: one family, one drawn tint band (plots 3 and 4 drew brown and yellow in round 16).
  const hexes = [[61, 6, 74], [61, 5, 78], [56, 4, 97], [63, 10, 98]].map(([L, C, h]) => familyHex(lab(L, C, h), 'grey-buff'));
  for (const h of hexes) {
    const [L, a, b] = labOfHex(h), C = Math.hypot(a, b);
    assert.ok(L >= 56 && L <= 68 && C >= 3.5 && C <= 10, `${h}: L*${L.toFixed(1)} C*${C.toFixed(1)}`);
  }
  assert.ok(FAMILY_BOX['grey-buff']);
  // A very light red-brown read (the light rule) goes to yellow or brown as before, never grey-buff.
  const light = balancedFamily(lab(80, 20, 80), 'red-brown', undefined, {clippedShare: 0});
  assert.notEqual(light.family, 'grey-buff');
  // The model's schema keeps the six read families (cached reads stay valid).
  assert.deepEqual([...FRONT_READ_SCHEMA.properties.plots.items.properties.family.enum], ['red-orange', 'red-brown', 'brown', 'yellow', 'dark', 'painted']);
});

test('seriesFamily: plots of one design keep one brick family (cronj-1-17 d2 plots 3-4); painted and lone plots keep their own', async () => {
  const {seriesFamily} = await import('./frontRead.ts');
  assert.equal(seriesFamily('yellow', 'brown', 2), 'brown');
  assert.equal(seriesFamily('yellow', 'brown', 1), 'yellow');
  assert.equal(seriesFamily('painted', 'brown', 3), 'painted');
  assert.equal(seriesFamily('brown', 'painted', 3), 'brown');
  assert.equal(seriesFamily(undefined, 'brown', 3), undefined);
});

test('clearDormerRoof: an attic top 3 cm over a flat dormer roof stands clear of it (honthorst-42-50 077492)', async () => {
  const {clearDormerRoof, DORMER_ROOF_BAND_M} = await import('../recipeRoof.ts');
  // 077492: dormer body top 12.64 m (roof slab to 12.70), attic top 12.726 m: the dormer's slab z-fought the attic's flat top.
  assert.equal(clearDormerRoof(12.726, 12.64), 12.76);
  assert.ok(clearDormerRoof(12.726, 12.64) - 12.70 > 0.03, 'clear of the 3 cm tight band over the slab');
  // Clear of the band either way: unchanged.
  assert.equal(clearDormerRoof(13.2, 12.64), 13.2);
  assert.equal(clearDormerRoof(12.5, 12.64), 12.5);
  assert.equal(clearDormerRoof(12.726, undefined), 12.726);
  // Never past the faces' meeting line.
  assert.equal(clearDormerRoof(12.7, 12.64, 12.74), 12.7);
  assert.deepEqual([...DORMER_ROOF_BAND_M], [-0.02, 0.12]);
});
