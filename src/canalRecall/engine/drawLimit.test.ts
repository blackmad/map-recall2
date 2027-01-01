// Draw limit and pop fade (lane P2, #325). Run: node --import tsx --test src/canalRecall/engine/drawLimit.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { clampToDrawLimit, drawLimitClearRange, drawLimitColour, drawLimitFlag, drawLimitFogFragment, drawLimitFogRange, drawLimitM, drawLimitWeights, highView, packFogFar, unpackFogFar, DRAW_LIMIT_STREET_M } from './drawLimit.js';
import { LeavingFades, popFadeFlag } from './popFade.js';
import { keepReachM, pastMinDwell, RESIDENCY_MIN_DWELL_MS } from '../landmarks/landmarkResidency.js';
import { DEPTH_FADE_DETAIL_GLSL, depthFadeColour, depthFadeRange, DEPTH_FADE_DESATURATE, DEPTH_FADE_HAZE } from '../look/depthFade.js';

const withSearch = (search: string, fn: () => void) => { const g = globalThis as { location?: unknown }; const old = g.location; g.location = { search }; try { fn(); } finally { g.location = old; } };

test('flags: on by default, ?drawLimit=0 / ?popFade=0 off', () => {
  withSearch('', () => { assert.equal(drawLimitFlag(), true); assert.equal(popFadeFlag(), true); });
  withSearch('?drawLimit=0&popFade=0', () => { assert.equal(drawLimitFlag(), false); assert.equal(popFadeFlag(), false); });
});

test('the limit: fixed on the street, a clamped multiple of the eye-to-centre distance from the air', () => {
  assert.equal(drawLimitM(false, 60), DRAW_LIMIT_STREET_M);
  assert.equal(drawLimitM(true, 300), 4000);
  assert.equal(drawLimitM(true, 1000), 6000);
  assert.equal(drawLimitM(true, 5000), 9000);
});

test('the start overview is never inside the haze: whatever the height, the view centre stays clear of the ramp', () => {
  assert.equal(highView(250, 2800), false, 'a chase view keeps the street limit');
  for (const eye of [500, 1500, 2500, 3967, 8000, 20000]) {
    assert.equal(highView(eye, 2800), true, `${eye} m`);
    const limit = drawLimitM(true, eye, 2800, 4000), range = drawLimitFogRange(depthFadeRange(eye), limit, true);
    // The corner of a flat 16:9 view is about 1.2 times as far as its centre.
    assert.equal(drawLimitWeights(eye * 1.2, range.near, range.far).opaque, 0, `${eye} m: no opaque haze over the map`);
  }
});

test('fogFar packs the limit and the gentle ratio; float32 round trip within 0.5 %', () => {
  for (const [limit, ratio] of [[2000, 2], [6000, 5], [9000, 8.5], [4000, 1.3]] as const) {
    const u = unpackFogFar(packFogFar(limit, ratio));
    assert.equal(u.limitM, limit);
    assert.ok(Math.abs(u.ratio - ratio) / ratio < 0.005, `${limit} ${ratio} -> ${u.ratio}`);
  }
});

test('street: the gentle fade starts at 500 m, keeps the depth fade far edge, and is opaque at the limit', () => {
  const gentle = depthFadeRange(50, [1.35, 5.5], 500); // chase: near 500, far 1000
  const r = drawLimitFogRange(gentle, 2800, false);
  assert.equal(r.near, 500);
  const w = drawLimitWeights(1000, r.near, r.far);
  assert.ok(Math.abs(w.gentleFar - 1000) < 4, `gentle far ${w.gentleFar}`);
  assert.equal(drawLimitWeights(450, r.near, r.far).gentle, 0, 'the 0-500 m clear band is untouched');
  assert.equal(drawLimitWeights(450, r.near, r.far).opaque, 0);
  assert.equal(drawLimitWeights(2000, r.near, r.far).opaque, 0, 'the opaque ramp starts at 72 % of the 2800 m limit');
  assert.equal(drawLimitWeights(2800, r.near, r.far).opaque, 1);
  const haze: [number, number, number] = [0.85, 0.90, 0.94];
  assert.deepEqual(drawLimitColour([0.2, 0.4, 0.1], haze, 2900, r.near, r.far, DEPTH_FADE_DESATURATE, DEPTH_FADE_HAZE).map(x => +x.toFixed(6)), haze, 'past the limit: the haze colour');
  // Under the opaque ramp the colour is the depth fade's own (same gentle edges).
  const own = depthFadeColour([0.2, 0.4, 0.1], haze, 750, { near: 500, far: 1000 }, 1);
  const lim = drawLimitColour([0.2, 0.4, 0.1], haze, 750, r.near, r.far, DEPTH_FADE_DESATURATE, DEPTH_FADE_HAZE);
  lim.forEach((c, i) => assert.ok(Math.abs(c - own[i]) < 2e-3));
});

test('?hazeV2=0 restores legacy 180 m near, 2000 m limit, and 45 % ramp', () => {
  withSearch('?hazeV2=0', () => {
    assert.equal(drawLimitM(false, 60), 2000);
    const gentle = depthFadeRange(50, [0.8, 4], 200);
    const r = drawLimitFogRange(gentle, 2000, false);
    assert.equal(r.near, 180);
    assert.equal(drawLimitWeights(899, r.near, r.far).opaque, 0);
    assert.ok(drawLimitWeights(1200, r.near, r.far).opaque > 0);
  });
});

test('the "Distance haze" switch off: clear air up to the horizon, which stays', () => {
  const r = drawLimitClearRange(2800);
  for (const dist of [450, 1000, 1400, 2000]) {
    const w = drawLimitWeights(dist, r.near, r.far);
    assert.equal(w.gentle + w.opaque, 0, `${dist} m is clear`);
    const on = drawLimitFogRange(depthFadeRange(120), 2800, false);
    if (dist >= 1000) assert.ok(drawLimitWeights(dist, on.near, on.far).gentle > 0, `${dist} m is hazy with the switch on`);
  }
  for (const dist of [2100, 2400, 2700]) assert.equal(drawLimitWeights(dist, r.near, r.far).gentle, 0, 'no ring where the ramp starts');
  assert.equal(drawLimitWeights(2800, r.near, r.far).opaque, 1, 'nothing past the limit draws');
});

test('aerial: the depth fade range is kept, the limit packed on top', () => {
  const gentle = depthFadeRange(1000, [0.8, 4], 200); // 800..4000
  const r = drawLimitFogRange(gentle, drawLimitM(true, 1000), true);
  assert.equal(r.near, 800);
  const w = drawLimitWeights(3000, r.near, r.far);
  assert.ok(Math.abs(w.gentleFar - 4000) < 20);
  assert.equal(w.limitM, 6000);
});

test('the GLSL: the opaque mix, and the facade detail edge unpacked only with the limit', () => {
  assert.match(drawLimitFogFragment(0.5, 0.38), /floor\( fogFar \)/);
  assert.doesNotMatch(DEPTH_FADE_DETAIL_GLSL('d', 1, false), /fract/);
  assert.match(DEPTH_FADE_DETAIL_GLSL('d', 1, true), /fract\(fogFar\)/);
});

test('clamp: a far radius stops at the limit plus the eye offset, rounded up to the step; no limit, no change', () => {
  assert.equal(clampToDrawLimit(7000, null, 0, 1000), 7000);
  assert.equal(clampToDrawLimit(7000, { from: 900, to: 2000, aerial: false, eyeToCentreM: 60 }, 60, 1000), 3000);
  assert.equal(clampToDrawLimit(2000, { from: 900, to: 4000, aerial: true, eyeToCentreM: 600 }, 600, 1000), 2000);
});

test('landmark residency hysteresis: keep at 1.25 x the reach, 10 s minimum dwell', () => {
  assert.equal(keepReachM(2000, true), 2500);
  assert.equal(keepReachM(2000, false), 2000);
  assert.equal(keepReachM(Infinity, true), Infinity);
  assert.equal(pastMinDwell(1000, 1000 + RESIDENCY_MIN_DWELL_MS - 1, true), false);
  assert.equal(pastMinDwell(1000, 1000 + RESIDENCY_MIN_DWELL_MS, true), true);
  assert.equal(pastMinDwell(1000, 1001, false), true);
  assert.equal(pastMinDwell(undefined, 0, true), true);
});

test('leaving fades: dissolve out over the fade, then removed and released once', () => {
  const removed: unknown[] = []; let released = 0;
  const parent = { remove: (o: unknown) => removed.push(o) };
  const mesh = { material: 'shared' as unknown, parent };
  const clone = { uniforms: { cityFade: { value: 1 } }, disposed: 0, dispose() { this.disposed++; } };
  const f = new LeavingFades(600);
  assert.equal(f.leave({ material: 1, parent: null }, clone, () => {}), false, 'not in a scene: removed by the caller');
  assert.equal(f.leave(mesh, null, () => {}), false, 'no clone: removed by the caller');
  assert.equal(f.leave(mesh, clone, () => released++, 0), true);
  assert.equal(mesh.material, clone);
  assert.equal(f.step(300, 1), true);
  assert.equal(clone.uniforms.cityFade.value, 0.5);
  assert.equal(f.step(600, 1), false);
  assert.deepEqual(removed, [mesh]); assert.equal(released, 1); assert.equal(clone.disposed, 1);
  f.flush(); assert.equal(released, 1);
});
