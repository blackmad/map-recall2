// First-person camera pose maths (issue #171). Run: node --import tsx --test src/canalRecall/engine/fpsCamera.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { cameraFrame, metresPerPixel } from '../ownMap/mapCamera';
import { camViewAtStart, followBackM, followEyeHeightM, followFromQuery, followSide, stepToward, followLens, PHONE_CAM_DEFAULT, easeSpeedToCap, fpsSpeedScaleFromQuery, FPS_SPEED_SCALE, camViewRequested, clearBackM, clearTowardRoad, fpsPose, fpsRequested, nextCamView, FPS_EYE_HEIGHT_M, headBobM, stepFpsYaw, wrapDeg, zoomForMetresPerPixel } from './fpsCamera';

const LAT = 52.3702;
const kx = 111_320 * Math.cos(LAT * Math.PI / 180);
const close = (a: number, b: number, tol: number, msg?: string) => assert.ok(Math.abs(a - b) <= tol, `${msg ?? ''} ${a} vs ${b}`);
const frameOf = (pose: ReturnType<typeof fpsPose>, w = 1440, h = 900) =>
  cameraFrame({ center: [0, 0], zoom: pose.zoom, bearing: pose.bearing, pitch: pose.pitch, fovDeg: pose.fovDeg }, { width: w, height: h }, LAT);

test('the camera model eye is FPS_EYE_HEIGHT_M over the rider for any heading', () => {
  for (const bearing of [0, 37, 90, 211, -150]) {
    const pose = fpsPose({ rider: [4.88, LAT], bearingDeg: bearing, viewportHeightPx: 900 });
    const frame = frameOf(pose);
    close(frame.eye[2], FPS_EYE_HEIGHT_M, 1e-3, 'height');
    close(frame.eye[0], (4.88 - pose.center[0]) * kx, 1e-2, 'east');
    close(frame.eye[1], (LAT - pose.center[1]) * 111_320, 1e-2, 'north');
    assert.equal(pose.pitch, 85);
  }
});

test('backM moves the eye back along the heading and keeps its height', () => {
  const pose = fpsPose({ rider: [4.88, LAT], bearingDeg: 90, viewportHeightPx: 800, backM: 2 });
  const frame = frameOf(pose, 1200, 800);
  close((4.88 - pose.center[0]) * kx, frame.eye[0] + 2, 1e-2);
  close(frame.eye[2], FPS_EYE_HEIGHT_M, 1e-3);
});

test('a lower pitch ceiling and a bob lift are honoured', () => {
  const pose = fpsPose({ rider: [4.88, LAT], bearingDeg: 0, viewportHeightPx: 900, maxPitchDeg: 80, bobM: 0.02 });
  assert.equal(pose.pitch, 80);
  close(pose.eye.heightM, FPS_EYE_HEIGHT_M + 0.02, 1e-9);
});

test('zoom round-trips', () => {
  close(metresPerPixel(zoomForMetresPerPixel(0.03, LAT), LAT), 0.03, 1e-9);
});

test('stepFpsYaw snaps without history and takes the short way round the wrap', () => {
  assert.equal(stepFpsYaw(null, 123, 0.016), 123);
  const next = stepFpsYaw(170, -170, 0.016);
  assert.ok(next > 170 && wrapDeg(next - 170) > 0);
});

test('stepFpsYaw is frame-rate independent and converges', () => {
  let a = 0, b = 0;
  for (let i = 0; i < 60; i++) a = stepFpsYaw(a, 40, 1 / 60);
  for (let i = 0; i < 30; i++) b = stepFpsYaw(b, 40, 1 / 30);
  close(a, b, 0.1);
  assert.ok(a > 39);
});

test('head bob is zero at rest and bounded by its amplitude', () => {
  assert.equal(headBobM(1, 0), 0);
  assert.ok(Math.abs(headBobM(0.6, 5)) <= 0.025);
  assert.equal(headBobM(0.6, 5, 0), 0);
});

test('clearBackM steps back until clear, null when it never does', () => {
  assert.equal(clearBackM(back => back < 1), 1);
  assert.equal(clearBackM(() => true), null);
  assert.equal(clearBackM(() => false), 0);
});

test('fpsRequested reads ?cam= and the stored choice', () => {
  assert.equal(fpsRequested('?cam=fps', null), true);
  assert.equal(fpsRequested('?cam=chase', 'fps'), false);
  assert.equal(fpsRequested('', 'fps'), true);
  assert.equal(fpsRequested('', null), false);
});

// The clearance guard's poses (engine/ownWorldView.ts solveFps): the eye against a wall, and the 2026-11-10 probe at the
// quay (4.88395, 52.37335) and Egelantiersstraat (4.8815, 52.37585), where the guard's `stuck` was right: the probe's
// `exact` test put the eye point itself inside pand ...4217 (top 14.25 m) and ...2887 (8.95 m), the teleport spots being
// off the road graph on the plaza that the footprint covers. Not a margin fault.
import { eyeInsideBuilding, nearPlaneReachM } from './streetVisibility';
import { FPS_LOOK_MAX_YAW_DEG, FPS_NEAR_DIVISOR, FPS_NEAR_DIVISOR_OPEN, fpsNearDivisor, turnFpsLook, clearBackM as clearBack } from './fpsCamera';

const wallEast = (lng: number, lat: number, gapM: number, topM = 12) => {
  const x0 = lng + gapM / kx, x1 = x0 + 10 / kx, dy = 10 / 111_320;
  return { type: 'Feature', properties: { id: 'wall', height: topM }, geometry: { type: 'Polygon', coordinates: [[[x0, lat - dy], [x1, lat - dy], [x1, lat + dy], [x0, lat + dy], [x0, lat - dy]]] } } as never;
};
const reachOf = (distanceM: number) => 0.2 + nearPlaneReachM(distanceM / FPS_NEAR_DIVISOR, 72, 1440 / 900);

function guard(wall: never, rider: [number, number]) {
  const base = { rider, bearingDeg: 90, viewportHeightPx: 900 };
  const reach = reachOf(fpsPose(base).distanceM);
  const blockerAt = (back: number) => { const p = fpsPose({ ...base, backM: back }); return eyeInsideBuilding({ lngLat: p.eye.lngLat, altitude: p.eye.heightM }, [wall], reach); };
  return { reach, blockerAt, back: clearBack(back => !!blockerAt(back)) };
}

test('an eye 0.25 m from a wall backs off until the near plane clears it', () => {
  const { reach, blockerAt, back } = guard(wallEast(4.88, LAT, 0.25), [4.88, LAT]);
  assert.ok(reach > 0.3 && reach < 0.5, `reach ${reach}`);
  assert.ok(back != null && back > 0, `back ${back}`);
  assert.equal(blockerAt(back!), null);
  assert.ok(0.25 + back! >= reach - 0.25, 'the cleared eye is at least the reach (to a probe step) from the wall');
});

test('an eye 2 m from a wall does not move', () => {
  assert.equal(guard(wallEast(4.88, LAT, 2), [4.88, LAT]).back, 0);
});

test('an eye inside a footprint (a passage, or a rider off the road) is stuck: no step back clears it', () => {
  const inside = { type: 'Feature', properties: { id: 'passage', height: 14.25 }, geometry: { type: 'Polygon', coordinates: [[[4.8799, LAT - 0.0001], [4.8805, LAT - 0.0001], [4.8805, LAT + 0.0001], [4.8799, LAT + 0.0001], [4.8799, LAT - 0.0001]]] } } as never;
  const { back, blockerAt } = guard(inside, [4.8802, LAT]);
  assert.equal(back, null);
  assert.ok(blockerAt(0));
});

test('a low footprint under the eye (a kerb-height sliver below 1.6 m - 0.75 m) does not block', () => {
  assert.equal(guard(wallEast(4.88, LAT, 0.1, 0.5), [4.88, LAT]).back, 0);
});

test('fpsEye and fpsFov override the lens within bounds; junk falls back to the defaults', async () => {
  const { fpsLensFromQuery, FPS_EYE_HEIGHT_M: eye, FPS_FOV_DEG: fov } = await import('./fpsCamera');
  assert.deepEqual(fpsLensFromQuery(''), { eyeHeightM: eye, fovDeg: fov });
  assert.deepEqual(fpsLensFromQuery('?fpsEye=1.6&fpsFov=72'), { eyeHeightM: 1.6, fovDeg: 72 });
  assert.deepEqual(fpsLensFromQuery('?fpsEye=abc&fpsFov=500'), { eyeHeightM: eye, fovDeg: fov });
  const pose = fpsPose({ rider: [4.88, LAT], bearingDeg: 30, viewportHeightPx: 900, eyeHeightM: 1.8, fovDeg: 60 });
  close(frameOf(pose).eye[2], 1.8, 1e-3, 'eye 1.8');
  assert.equal(pose.fovDeg, 60);
});

// Named regression (lane fps-view-20261128, the user: "zooming out in FPS mode bounces you to third-person view"):
// zoom inside first person changes the lens, bounded, and never goes past the bounds however far the player zooms.
test('zoom inside the first-person view widens and narrows the lens within bounds', async () => {
  const { fpsZoomFov, FPS_ZOOM_FOV_MIN_DEG, FPS_ZOOM_FOV_MAX_DEG } = await import('./fpsCamera');
  const out = fpsZoomFov(65, 1 / 1.25);
  assert.ok(out > 65 && out < 70, `zoom out widens a little: ${out}`);
  assert.ok(fpsZoomFov(65, 1.25) < 65, 'zoom in narrows');
  let f = 65;
  for (let i = 0; i < 100; i++) f = fpsZoomFov(f, 0.5);
  assert.equal(f, FPS_ZOOM_FOV_MAX_DEG);
  for (let i = 0; i < 100; i++) f = fpsZoomFov(f, 2);
  assert.equal(f, FPS_ZOOM_FOV_MIN_DEG);
  assert.equal(fpsZoomFov(65, NaN), 65);
  assert.equal(fpsZoomFov(65, 0), 65);
});

test('fpsLabels=0 turns the eye-level label caps off; the caps parse', async () => {
  const { fpsLabelCapsFromQuery, FPS_LABEL_CAPS } = await import('./fpsCamera');
  assert.deepEqual(fpsLabelCapsFromQuery(''), FPS_LABEL_CAPS);
  assert.equal(fpsLabelCapsFromQuery('?fpsLabels=0'), null);
  assert.deepEqual(fpsLabelCapsFromQuery('?fpsLineM=30&fpsPoiMax=2'), { ...FPS_LABEL_CAPS, lineDepthM: 30, poiMax: 2 });
});

test('a drag looks around within bounds and the head eases back to the heading on release', async () => {
  const { dragFpsLook, releaseFpsLook, FPS_LOOK_MAX_YAW_DEG, FPS_LOOK_MAX_DOWN_DEG } = await import('./fpsCamera');
  let look = dragFpsLook({ yawDeg: 0, downDeg: 0 }, -100, 40);
  assert.ok(look.yawDeg > 0, 'dragging left turns the head right');
  assert.ok(look.downDeg === 0, 'dragging down does not look above the pitch ceiling');
  look = dragFpsLook(look, 0, -80);
  assert.ok(look.downDeg > 0, 'dragging up looks down');
  look = dragFpsLook(look, -1e5, -1e5);
  assert.deepEqual(look, { yawDeg: FPS_LOOK_MAX_YAW_DEG, downDeg: FPS_LOOK_MAX_DOWN_DEG });
  for (let i = 0; i < 120; i++) look = releaseFpsLook(look, 1 / 60);
  assert.deepEqual(look, { yawDeg: 0, downDeg: 0 }, 'back on the heading within 2 s');
});

test('camViewRequested and nextCamView: V cycles chase, close chase, first person', () => {
  assert.equal(camViewRequested('?cam=close', 'fps'), 'close');
  assert.equal(camViewRequested('', 'close'), 'close');
  assert.equal(camViewRequested('?cam=bogus', 'nonsense'), 'chase');
  assert.equal(camViewRequested('', null), 'chase');
  assert.equal(fpsRequested('?cam=close', 'fps'), false);
  assert.deepEqual([nextCamView('chase'), nextCamView('close'), nextCamView('fps')], ['close', 'fps', 'chase']);
});

test('first-person top speed: the scale from the query, and an eased cap', () => {
  assert.equal(fpsSpeedScaleFromQuery(''), FPS_SPEED_SCALE);
  assert.equal(fpsSpeedScaleFromQuery('?fpsSpeed=1'), 1);
  assert.equal(fpsSpeedScaleFromQuery('?fpsSpeed=5'), FPS_SPEED_SCALE);
  assert.equal(easeSpeedToCap(100, 200, 0.016), 100);
  const once = easeSpeedToCap(350, 190, 0.016);
  assert.ok(once < 350 && once > 190);
  let v = 350; for (let i = 0; i < 120; i++) v = easeSpeedToCap(v, 190, 1 / 60);
  assert.ok(Math.abs(v - 190) < 4);
  assert.ok(easeSpeedToCap(-350, 190, 0.1) < -190);
});

// cd7407dc (Prinseneiland): the rider 2.5 m inside pand 0363100012177052, the street's centreline 6.7 m away outside it.
test('inside a footprint off a covered passage, the eye stands at the first clear point towards the road', () => {
  const rider: [number, number] = [4.886695, 52.385699];
  const road: [number, number] = [4.886695 - 6.7 / kx, 52.385699];
  // A wall 2.5 m west of the rider: everything east of it is inside.
  const inside = (at: [number, number]) => (at[0] - rider[0]) * kx > -2.5;
  const out = clearTowardRoad(rider, road, inside)!;
  const west = (out[0] - rider[0]) * kx;
  assert.ok(west <= -2.5 && west >= -2.76, `the first 0.25 m step past the wall (${west.toFixed(3)} m)`);
  // A covered passage: the road runs under the building too, nothing clears before the centreline.
  assert.equal(clearTowardRoad(rider, road, () => true), null);
  assert.equal(clearTowardRoad(rider, rider, () => true), null, 'on the centreline');
});

test('the near plane is close only with a wall at arm\'s length', () => {
  const reach = (near: number) => nearPlaneReachM(near, 65, 1440 / 900), at = (wallM: number, open = true) => fpsNearDivisor(20.65, reach, r => wallM < r, open);
  assert.equal(at(5), FPS_NEAR_DIVISOR_OPEN);
  assert.equal(at(1), FPS_NEAR_DIVISOR);
  assert.equal(at(5, false), FPS_NEAR_DIVISOR);
  // Nothing the open near plane cuts off is beyond the reach asked for.
  assert.ok(reach(20.65 / FPS_NEAR_DIVISOR_OPEN) > 20.65 / FPS_NEAR_DIVISOR_OPEN);
});

const phone = (search = '', stored: string | null = null, short = 390) => ({
  screen: { width: short, height: 844 }, matchMedia: () => ({ matches: true }), location: { search }, localStorage: { getItem: () => stored },
});

test('the start view: address, then the rider\'s choice, then the screen\'s default', () => {
  assert.equal(camViewAtStart(phone('?phoneCam=close')), 'close');
  assert.equal(camViewAtStart(phone('?phoneCam=close', 'chase')), 'chase', 'a rider who chose the high view keeps it');
  assert.equal(camViewAtStart(phone('?phoneCam=close&cam=fps', 'chase')), 'fps');
  assert.equal(camViewAtStart(phone()), PHONE_CAM_DEFAULT);
  assert.equal(camViewAtStart(phone('?phoneCam=close', null, 820)), 'chase', 'a tablet is not a phone');
  assert.equal(camViewAtStart({ ...phone('?phoneCam=close'), matchMedia: () => ({ matches: false }) }), 'chase', 'nor is a small window with a mouse');
});

test('a phone\'s close view keeps the whole bike on an upright screen, above the touch buttons', () => {
  const lens = followLens(390 / 844), focal = 422 / Math.tan(lens.fovDeg * Math.PI / 360);
  const yAt = (heightM: number, backM: number) => 422 + focal * Math.tan(Math.atan2(lens.eyeHeightM - heightM, backM) - lens.lookDownDeg * Math.PI / 180);
  const wheel = yAt(0, lens.backM - 0.9) / 844, bars = yAt(1.1, lens.backM + 0.5) / 844;
  assert.ok(wheel < 0.81, `the back wheel at ${wheel.toFixed(2)} of the height is over the help line (0.81)`);
  assert.ok(bars > 0.5, `the bars at ${bars.toFixed(2)} leave the street ahead free`);
});

test('a wall behind the rider stops the eye in front of it, and lowers it to the rider\'s height', () => {
  const lens = followLens(0.46);
  assert.equal(followBackM(() => false, lens.backM), lens.backM);
  assert.equal(followBackM(back => back > 3.2, lens.backM), 3);
  assert.equal(followBackM(back => back > 2 && back < 4, lens.backM), 2, 'never through a wall to the far side');
  assert.equal(followBackM(() => true, lens.backM), 0);
  assert.equal(followEyeHeightM(lens, lens.backM), lens.eyeHeightM);
  assert.equal(followEyeHeightM(lens, 0), FPS_EYE_HEIGHT_M);
});

test('along a house front the eye steps aside just far enough, and comes back when there is room', () => {
  assert.deepEqual(followSide(() => 7, 7), { shiftM: 0, roomM: 7 });
  assert.deepEqual(followSide(shift => (shift >= 0.5 ? 7 : 1), 7), { shiftM: 0.5, roomM: 7 });
  assert.deepEqual(followSide(() => 3, 7), { shiftM: 0, roomM: 3 }, 'no step that gains nothing');
  assert.equal(followSide(() => 7, 7, 0.4).shiftM, 0.4, 'a held step eases back at the caller\'s pace');
  const [lng, lat] = stepToward([4.88, 52.37], [4.88, 52.38], 10);
  assert.ok(Math.abs((lat - 52.37) * 111_320 - 10) < 0.01 && lng === 4.88);
  assert.deepEqual(stepToward([4.88, 52.37], [4.88, 52.37], 1), [4.88, 52.37]);
});

test('the head turns to a door the short way round, within what a drag allows, and comes level', () => {
  let look = { yawDeg: 0, downDeg: 10 };
  for (let i = 0; i < 200; i++) look = turnFpsLook(look, 330, 1 / 60);
  assert.ok(Math.abs(look.yawDeg + 30) < 0.5 && look.downDeg < 0.5, JSON.stringify(look));
  for (let i = 0; i < 400; i++) look = turnFpsLook(look, 170, 1 / 60);
  assert.ok(look.yawDeg <= FPS_LOOK_MAX_YAW_DEG && look.yawDeg > FPS_LOOK_MAX_YAW_DEG - 1);
  assert.equal(turnFpsLook(look, 0, 0), look);
});

test('?follow= asks for another stand, and nonsense is ignored', () => {
  assert.deepEqual(followFromQuery('?follow=9,16,65,14'), { eyeHeightM: 9, backM: 16, fovDeg: 65, lookDownDeg: 14, turnDeg: 0 });
  assert.equal(followFromQuery('?follow=9,16,65,14,-18')?.turnDeg, -18);
  for (const q of ['', '?follow=', '?follow=9,16', '?follow=900,16,65,14', '?follow=a,b,c,d']) assert.equal(followFromQuery(q), null);
});
