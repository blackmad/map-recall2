// The first-person bike's maths. Run: node --import tsx --test src/canalRecall/engine/bikeHud.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BIKE_HUD_BAR_NDC_Y, BIKE_HUD_GRIP_END, BIKE_HUD_MAX_GRIP_NDC_X, projectBike, BIKE_HUD_MAX_STEER, BIKE_HUD_REST, bikeHudFromQuery, bikeHudGeometry, bikeHudLayout, bikeHudMoving,
  BIKE_HUD_BAGS, bagDropM, bikeCargoGeometry, enuToBody, stepBikeHudMotion, triangleCount, tube, type V3,
} from './bikeHud';

const close = (a: number, b: number, tol: number, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} vs ${b}`);

test('bikeHud is on by default; ?bikeHud=0 or the global false turns it off', () => {
  assert.equal(bikeHudFromQuery(''), true);
  assert.equal(bikeHudFromQuery('?cam=fps&bikeHud=1'), true);
  assert.equal(bikeHudFromQuery('?bikeHud=0'), false);
  assert.equal(bikeHudFromQuery('', false), false);
});

const screens: Array<[string, number, number]> = [['desktop', 65, 1440 / 900], ['wide', 65, 1920 / 1080], ['phone portrait', 65, 390 / 844], ['phone landscape', 65, 844 / 390], ['zoomed in', 50, 16 / 9], ['zoomed out', 80, 16 / 9]];

test('the bar centre lands at BIKE_HUD_BAR_NDC_Y on every lens and screen', () => {
  for (const [name, fov, aspect] of screens) {
    const l = bikeHudLayout(fov, aspect);
    const [x, y] = projectBike([0, 0, 0], l, fov, aspect);
    close(x, 0, 1e-9, name);
    close(y, BIKE_HUD_BAR_NDC_Y, 1e-9, name);
    assert.ok(l.liftRad > 0, `${name}: the rig is lifted, not lowered`);
  }
});

test('the grips span the same share of the frame height when the width allows, and stay inside a portrait width', () => {
  const span = (fov: number, aspect: number) => bikeHudLayout(fov, aspect).grip[0] * aspect;
  close(span(65, 1440 / 900), span(65, 16 / 9), 1e-6, 'desktop and wide');
  close(span(65, 16 / 9), span(80, 16 / 9), 1e-6, 'any lens');
  const portrait = bikeHudLayout(65, 390 / 844);
  close(portrait.grip[0], BIKE_HUD_MAX_GRIP_NDC_X, 1e-6, 'portrait: capped by the width');
  assert.ok(portrait.scale < bikeHudLayout(65, 1440 / 900).scale, 'smaller on a narrow screen');
});

test('measured on screen: the bars sit in the bottom quarter, grips on screen, clear of the minimap', () => {
  for (const [name, fov, aspect] of screens) {
    const l = bikeHudLayout(fov, aspect);
    const [gx, gy] = l.grip;
    assert.ok(gx < 0.9, `${name}: grips inside the width (${gx})`);
    assert.ok(gy > -0.92 && gy < -0.6, `${name}: grips low but on screen (ndc y ${gy})`);
    const [, cy] = projectBike([0, 0.012, 0], l, fov, aspect);
    assert.ok(cy < -0.45, `${name}: clamp in the bottom ~27 % (ndc y ${cy})`);
    // The left grip's outer end, ndc x; the desktop minimap ends ~15 % across (ndc -0.69).
    const [lx] = projectBike([-BIKE_HUD_GRIP_END[0], BIKE_HUD_GRIP_END[1], BIKE_HUD_GRIP_END[2]], l, fov, aspect);
    if (aspect > 1.2) assert.ok(lx > -0.6, `${name}: left grip clear of the minimap (${lx})`);
  }
});

test('a head turn swings the view, not the bars: the bar centre leaves the middle of the screen', () => {
  const l = bikeHudLayout(65, 16 / 9);
  const [x0] = projectBike([0, 0, 0], l, 65, 16 / 9, 5, 0), [x1] = projectBike([0, 0, 0], l, 65, 16 / 9, 5, 30);
  close(x0, 0, 1e-9);
  assert.ok(x1 < -0.3, `looking right, the bars move left on screen (${x1})`);
  const [, yDown] = projectBike([0, 0, 0], l, 65, 16 / 9, 20, 0);
  assert.ok(yDown > BIKE_HUD_BAR_NDC_Y, 'looking down brings the bars up the frame');
});

test('enuToBody: the sun ahead is -z, to the right is +x, up is +y', () => {
  const near = (a: V3, b: V3) => a.forEach((v, i) => close(v, b[i], 1e-9));
  near(enuToBody([0, 1, 0], 0), [0, 0, -1]);
  near(enuToBody([1, 0, 0], 0), [1, 0, 0]);
  near(enuToBody([1, 0, 0], 90), [0, 0, -1]);
  near(enuToBody([0, 1, 0], 90), [-1, 0, 0]);
  near(enuToBody([0, 0, 1], 123), [0, 1, 0]);
});

const input = { steerInput: 0, speedPxS: 0, headingRad: 0, bobM: 0, dtS: 1 / 60 };

test('steer follows the input, bounded and eased; right input turns the front right (negative about the axis)', () => {
  let m = stepBikeHudMotion(BIKE_HUD_REST, { ...input, steerInput: 1 });
  assert.ok(m.steer < 0 && m.steer > -BIKE_HUD_MAX_STEER * 0.5, `eased: ${m.steer}`);
  for (let i = 0; i < 120; i++) m = stepBikeHudMotion(m, { ...input, steerInput: 5 });
  close(m.steer, -BIKE_HUD_MAX_STEER, 1e-4, 'bounded at the lock');
  for (let i = 0; i < 120; i++) m = stepBikeHudMotion(m, input);
  assert.equal(m.steer, 0, 'back to straight and settled');
  assert.equal(bikeHudMoving(m, input), false);
});

test('at rest it stands still: no lean, no bob, nothing moving', () => {
  let m = BIKE_HUD_REST;
  for (let i = 0; i < 30; i++) m = stepBikeHudMotion(m, { ...input, headingRad: i * 0.01 });
  assert.equal(m.lean, 0);
  assert.equal(m.bobM, 0);
  assert.equal(bikeHudMoving(m, input), false);
});

test('lean follows the turn actually made, into the turn, bounded', () => {
  let m = BIKE_HUD_REST;
  for (let i = 0; i < 60; i++) m = stepBikeHudMotion(m, { ...input, speedPxS: 200, headingRad: i * 0.02 });
  assert.ok(m.lean > 0.05 && m.lean < 0.34, `right turn leans right: ${m.lean}`);
  let n = BIKE_HUD_REST;
  for (let i = 0; i < 60; i++) n = stepBikeHudMotion(n, { ...input, speedPxS: 200, headingRad: -i * 0.02 });
  close(n.lean, -m.lean, 1e-9, 'mirror');
  // Heading wraps through ±π without a spike.
  let w = stepBikeHudMotion(BIKE_HUD_REST, { ...input, speedPxS: 200, headingRad: Math.PI - 0.01 });
  w = stepBikeHudMotion(w, { ...input, speedPxS: 200, headingRad: -Math.PI + 0.01 });
  assert.ok(Math.abs(w.lean) < 0.1, `no wrap spike ${w.lean}`);
});

test('bob: a share of the eye bob, opposite to it', () => {
  const m = stepBikeHudMotion(BIKE_HUD_REST, { ...input, bobM: 0.02 });
  assert.ok(m.bobM < 0 && m.bobM > -0.02);
});

test('geometry: a few hundred triangles in two parts, finite, unit normals', () => {
  const g = bikeHudGeometry();
  const total = triangleCount(g.steer) + triangleCount(g.frame);
  assert.ok(total > 200 && total < 1200, `triangles ${total}`);
  for (const part of [g.steer, g.frame]) {
    assert.equal(part.positions.length, part.normals.length);
    assert.equal(part.positions.length, part.colors.length);
    assert.ok(part.positions.every(Number.isFinite));
    for (let i = 0; i < part.normals.length; i += 3) close(Math.hypot(part.normals[i], part.normals[i + 1], part.normals[i + 2]), 1, 1e-6);
  }
  assert.equal(JSON.stringify(bikeHudGeometry()), JSON.stringify(g), 'deterministic');
});

test('geometry: every face winds counter-clockwise seen from outside (the layer draws front faces only)', () => {
  // Before 2026-12-17 the tubes and discs were wound inside out, so the bars showed their far inner walls and read
  // as loose tubes with gaps at the joints.
  const g = bikeHudGeometry();
  for (const part of [g.steer, g.frame]) {
    const p = part.positions, n = part.normals;
    for (let i = 0; i < p.length; i += 9) {
      const u = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]], v = [p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]];
      const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const d = f[0] * (n[i] + n[i + 3] + n[i + 6]) + f[1] * (n[i + 1] + n[i + 4] + n[i + 7]) + f[2] * (n[i + 2] + n[i + 5] + n[i + 8]);
      assert.ok(d >= 0, `triangle ${i / 9} faces inward`);
    }
  }
});

test('tube: one shared ring per path point, so consecutive segments meet with no gap', () => {
  const m = { positions: [] as number[], normals: [] as number[], colors: [] as number[] };
  tube(m, [[0, 0, 0], [0.1, 0, 0], [0.15, 0, 0.08]], 0.01, [1, 1, 1], 6);
  // Collect the corner points of each segment's triangles; the joint ring must be the same points for both.
  const ptsOf = (seg: number) => {
    const s = new Set<string>();
    for (let t = seg * 12; t < (seg + 1) * 12; t++) for (let c = 0; c < 3; c++) s.add(m.positions.slice(t * 9 + c * 3, t * 9 + c * 3 + 3).map(x => x.toFixed(9)).join(','));
    return s;
  };
  const a = ptsOf(0), b = ptsOf(1);
  const shared = [...a].filter(k => b.has(k));
  assert.equal(shared.length, 6, 'six ring points shared at the bend');
});

test('the crate of bags: every bag stands inside it, and a dropped bag comes to rest', () => {
  const { crate, bag } = bikeCargoGeometry();
  const box = (p: number[]) => [0, 1, 2].map(k => { const v = p.filter((_, i) => i % 3 === k); return [Math.min(...v), Math.max(...v)]; });
  const outer = box(crate.positions), sack = box(bag.positions);
  for (const at of BIKE_HUD_BAGS) for (const k of [0, 2]) {
    assert.ok(at[k] + sack[k][0] >= outer[k][0] && at[k] + sack[k][1] <= outer[k][1], `bag at ${at} sticks out on axis ${k}`);
  }
  assert.ok(triangleCount(crate) + BIKE_HUD_BAGS.length * triangleCount(bag) < 3000);
  assert.ok(bagDropM(0) > 0.5);
  assert.equal(bagDropM(2), 0);
  for (let s = 0; s < 1; s += 0.02) assert.ok(bagDropM(s) >= 0);
});
