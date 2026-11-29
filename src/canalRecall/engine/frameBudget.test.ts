import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FAR_WEIGHT, MAX_NOTCH, TIER_BUDGETS, TRIS_PER_DRAW, feedForward, feedForwardState, isFarLayer, notchSettings, predictedMs,
  recordFeedForward, ringDetailKeys, sameNotchSettings, settleFeedForward, treeHash, treeKept, weightedTriangles,
} from './frameBudget';

test('weights: far triangles count FAR_WEIGHT, near and shadow 1', () => {
  assert.equal(FAR_WEIGHT, 0.2);
  assert.equal(weightedTriangles({ triangles: 2_000_000, farTriangles: 1_000_000, draws: 300 }), 1_200_000);
  assert.equal(weightedTriangles({ triangles: 1_000_000, farTriangles: 0, draws: 0 }), 1_000_000);
  // A census can never weigh more far than it drew.
  assert.equal(weightedTriangles({ triangles: 100, farTriangles: 500, draws: 0 }), 20);
  // 1 ms per 100 draws; 2 ms per M near triangles.
  assert.equal(TRIS_PER_DRAW, 5000);
  assert.equal(predictedMs({ triangles: 1_000_000, farTriangles: 0, draws: 100 }), 3);
});

test('far layers: overview, baked and far prisms, landmarks past 300 m', () => {
  assert.equal(isFarLayer('engine-overview', 'x', null), true);
  assert.equal(isFarLayer('facades', 'baked:12/34', null), true);
  assert.equal(isFarLayer('facades', 'far:12/34', null), true);
  assert.equal(isFarLayer('facades', 'near:33/21', null), false);
  assert.equal(isFarLayer('landmarks', 'Group', 299), false);
  assert.equal(isFarLayer('landmarks', 'Group', 301), true);
  assert.equal(isFarLayer('own-ground', 'cell', 900), false);
});

test('notches are cumulative in slot C order; notch 0 sets nothing', () => {
  const n0 = notchSettings(0);
  assert.deepEqual(n0, { shadowCasterM: null, detailRingM: null, treeThin: null, farLandmarkM: null, farCellM: null });
  assert.equal(notchSettings(1).shadowCasterM, 150);
  assert.equal(notchSettings(1).detailRingM, null);
  assert.equal(notchSettings(2).detailRingM, 220);
  assert.equal(notchSettings(2).treeThin, null);
  assert.deepEqual(notchSettings(3).treeThin, { beyondM: 150, keep: 0.5 });
  assert.equal(notchSettings(3).farLandmarkM, null);
  const n4 = notchSettings(4);
  assert.equal(n4.farLandmarkM, 300);
  assert.equal(n4.farCellM, 600);
  assert.equal(n4.shadowCasterM, 150);
  assert.ok(sameNotchSettings(notchSettings(9), n4), 'clamped');
  assert.equal(MAX_NOTCH, 4);
  // The §2 "always" step: far levels at notch 0 too, nothing else.
  const always = notchSettings(0, true);
  assert.equal(always.farLandmarkM, 300);
  assert.equal(always.shadowCasterM, null);
});

test('tree thinning keeps every tree near the centre and a stable half beyond', () => {
  const centre: [number, number] = [4.89, 52.37];
  const thin = { beyondM: 150, keep: 0.5 };
  assert.equal(treeKept(4.8905, 52.3705, centre, thin), true, '~65 m away');
  let kept = 0, n = 2000;
  for (let i = 0; i < n; i++) if (treeKept(4.89 + 0.005 + i * 1e-5, 52.37 + (i % 37) * 1e-5, centre, thin)) kept++;
  assert.ok(Math.abs(kept / n - 0.5) < 0.05, `kept ${kept}/${n}`);
  assert.equal(treeHash(4.9, 52.37), treeHash(4.9, 52.37));
  assert.equal(treeKept(5, 53, centre, null), true);
});

test('ring keeps tiles within the radius; null keeps the block', () => {
  const keys = ['a', 'b', 'c'], d: Record<string, number> = { a: 0, b: 210, c: 280 };
  assert.deepEqual(ringDetailKeys(keys, 220, k => d[k]), ['a', 'b']);
  assert.equal(ringDetailKeys(keys, null, k => d[k]), keys);
});

test('feed-forward: over the ceiling steps down; back up only with room for what the step saved', () => {
  const high = TIER_BUDGETS.high;
  let s = feedForwardState();
  const over = { triangles: 2_600_000, farTriangles: 0, draws: 280 };
  const r = feedForward(s, over, high);
  assert.deepEqual([r.notch, r.reason], [1, 'over']);
  s = recordFeedForward(s, r.notch, r.weighted);
  // Settled at notch 1, 300 k lighter: still too close to the ceiling to come back.
  s = settleFeedForward(s, 2_300_000);
  assert.deepEqual(feedForward(s, { triangles: 2_300_000, farTriangles: 0, draws: 280 }, high).reason, null);
  // Content left (a turn away from the dense block): 1.7 M + 0.3 M saved = 2.0 M <= 0.9 x 2.4 M: up.
  const up = feedForward(s, { triangles: 1_700_000, farTriangles: 0, draws: 280 }, high);
  assert.deepEqual([up.notch, up.reason], [0, 'room']);
  // Weighted: 3 M raw with 2 M far is 1.4 M, under the ceiling: no step.
  assert.equal(feedForward(feedForwardState(), { triangles: 3_000_000, farTriangles: 2_000_000, draws: 300 }, high).reason, null);
  // Never past the last notch.
  assert.equal(feedForward(feedForwardState(MAX_NOTCH), over, high).notch, MAX_NOTCH);
});

test('the shadow pass counts at its redraw share', async () => {
  const { SHADOW_REDRAW_SHARE, frameDraws } = await import('./frameBudget');
  assert.equal(SHADOW_REDRAW_SHARE, 0.4);
  // belt-36s at notch 0 (r24-e counts): 4.72 M raw, 2.15 M of it shadow, 2.35 M far.
  const c = { triangles: 4_716_000, farTriangles: 2_349_000, draws: 472, shadowTriangles: 2_146_000, shadowDraws: 207 };
  assert.equal(weightedTriangles(c), Math.round(4_716_000 - 2_146_000 - 2_349_000 + 2_349_000 * 0.2 + 2_146_000 * 0.4));
  assert.equal(frameDraws(c), Math.round(472 - 207 + 207 * 0.4));
});
