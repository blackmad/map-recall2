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
