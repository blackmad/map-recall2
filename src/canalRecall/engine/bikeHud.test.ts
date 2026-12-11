// The first-person bike's maths. Run: node --import tsx --test src/canalRecall/engine/bikeHud.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BIKE_HUD_BAR_FROM_EYE, BIKE_HUD_BAR_NDC_Y, BIKE_HUD_MAX_STEER, BIKE_HUD_REST, bikeHudFromQuery, bikeHudGeometry, bikeHudLayout, bikeHudMoving,
  enuToBody, liftPoint, projectBody, stepBikeHudMotion, triangleCount, type V3,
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
    const [x, y] = projectBody(liftPoint(BIKE_HUD_BAR_FROM_EYE, l.liftRad), fov, aspect);
    close(x, 0, 1e-9, name);
    close(y, BIKE_HUD_BAR_NDC_Y, 1e-9, name);
    assert.ok(l.liftRad > 0, `${name}: the rig is lifted, not lowered`);
  }
});

test('the bars span the same share of the frame height when the width allows, and never most of a portrait width', () => {
  const desk = bikeHudLayout(65, 1440 / 900), wide = bikeHudLayout(65, 16 / 9), portrait = bikeHudLayout(65, 390 / 844);
  close(desk.widthOfHeight, wide.widthOfHeight, 1e-9);
  assert.ok(desk.widthOfWidth < 0.35, `desktop bars ${desk.widthOfWidth} of the width (minimap and cards stay clear)`);
  assert.ok(portrait.widthOfWidth <= 0.66 + 1e-9, `portrait ${portrait.widthOfWidth}`);
  assert.ok(portrait.scale < desk.scale, 'smaller on a narrow screen');
});

test('measured on screen: grip ends stay in the bottom fifth, inside the width, at the layout width', () => {
  for (const [name, fov, aspect] of screens) {
    const l = bikeHudLayout(fov, aspect);
    const at = (p: V3) => projectBody(liftPoint([p[0] * l.scale, BIKE_HUD_BAR_FROM_EYE[1] + p[1] * l.scale, BIKE_HUD_BAR_FROM_EYE[2] + p[2] * l.scale], l.liftRad), fov, aspect);
    // The grip ends of bikeHudGeometry: x ±0.3, y 0.042, z 0.31 (back toward the rider).
    const [lx, ly] = at([-0.3, 0.042, 0.31]), [rx] = at([0.3, 0.042, 0.31]);
    assert.ok(lx > -1 && rx < 1, `${name}: grips on screen ${lx}..${rx}`);
    assert.ok(ly < -0.55, `${name}: grips in the bottom ~22 % (ndc y ${ly})`);
    // The bar crossing the clamp: inside the bottom 20 % of the frame (ndc -0.6).
    const [, cy] = at([0, 0.012, 0]);
    assert.ok(cy < -0.6, `${name}: clamp ndc y ${cy}`);
  }
});

test('a head turn swings the view, not the bars: the bar centre leaves the middle of the screen', () => {
  const l = bikeHudLayout(65, 16 / 9), p = liftPoint(BIKE_HUD_BAR_FROM_EYE, l.liftRad);
  const [x0] = projectBody(p, 65, 16 / 9, 5, 0), [x1] = projectBody(p, 65, 16 / 9, 5, 30);
  close(x0, 0, 1e-9);
  assert.ok(x1 < -0.3, `looking right, the bars move left on screen (${x1})`);
  const [, yDown] = projectBody(p, 65, 16 / 9, 20, 0);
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
