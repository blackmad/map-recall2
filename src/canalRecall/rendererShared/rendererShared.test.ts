// node --import tsx --test src/canalRecall/rendererShared/rendererShared.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { eyeOfClipMatrix, frameMatrices, invert, mercatorFromWorld, mercatorOfLngLat, mercatorUnitsPerMetre, multiply, worldFromMercator, worldOfMercator, type Vec3 } from './frameMath.js';
import { fitShadowCamera, lightBasis, shadowHalfSizeForZoom } from './shadowFit.js';
import { BAKED_LID_SHADE, BAKED_SHADE_GLSL, bakedFaceShade, bakedWallShade, createLightRig, DEFAULT_LIGHT_RIG, enuDirectionInLocal, mapLibreSunPosition, SHADOW_FILL, SUN_DIRECTION, sunDirection } from './lightRig.js';
import { LayerRegistry, PARTICIPANT_ORDER } from './layerRegistry.js';
import { withinView } from '../engine/worldStreamer.js';
import { fullDepthRangeForShadowMap, renderLosingContext, SharedFrame, SHARED_FRAME_MAIN_ID, SHARED_FRAME_OVERLAY_ID } from './sharedFrame.js';
import { createLitFacadeMaterial, createFacadeDepthMaterial } from './litFacadeMaterial.js';

const close = (a: number, b: number, eps: number, what = '') => assert.ok(Math.abs(a - b) <= eps, `${what} ${a} vs ${b}`);
const apply = (m: ArrayLike<number>, p: Vec3): [number, number, number, number] => {
  const v = new THREE.Vector4(p[0], p[1], p[2], 1).applyMatrix4(new THREE.Matrix4().fromArray(Array.from(m)));
  return [v.x, v.y, v.z, v.w];
};

/** A MapLibre-like clip ← Mercator matrix for an eye over Amsterdam looking at the Westerkerk. */
function amsterdamClip(): { clip: number[]; eye: Vec3; target: Vec3 } {
  const target = mercatorOfLngLat(4.8840, 52.3745, 0);
  const u = mercatorUnitsPerMetre(target[1]);
  // 300 m south-west and 180 m up, in Mercator (y runs south).
  const eye: Vec3 = [target[0] - 200 * u, target[1] + 220 * u, 180 * u];
  const cam = new THREE.PerspectiveCamera(37, 1.6, 1 * u, 5000 * u);
  cam.up.set(0, 0, 1);
  cam.position.set(...eye);
  cam.lookAt(new THREE.Vector3(...target));
  cam.updateMatrixWorld();
  const clip = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  return { clip: clip.toArray(), eye, target };
}

test('Mercator metre units match MapLibre at Amsterdam', () => {
  const [, y] = mercatorOfLngLat(4.9, 52.37);
  close(mercatorUnitsPerMetre(y), 1 / (2 * Math.PI * 6378137 * Math.cos(52.37 * Math.PI / 180)), 1e-15);
  const [x0] = mercatorOfLngLat(0, 0);
  close(x0, 0.5, 1e-12);
});

test('world ↔ Mercator matrices are inverses and keep east/north/up', () => {
  const origin = mercatorOfLngLat(4.9, 52.37, 3);
  const mFromW = mercatorFromWorld(origin), wFromM = worldFromMercator(origin);
  const id = multiply(mFromW, wFromM);
  for (let i = 0; i < 16; i++) close(id[i], i % 5 === 0 ? 1 : 0, 1e-9, `identity[${i}]`);
  const u = mercatorUnitsPerMetre(origin[1]);
  // 10 m north is a smaller Mercator y.
  const north = apply(mFromW, [0, 10, 0]);
  close(north[1], origin[1] - 10 * u, 1e-15);
  const up = apply(mFromW, [0, 0, 10]);
  close(up[2], origin[2] + 10 * u, 1e-15);
});

test('the eye is recovered from the clip matrix', () => {
  const { clip, eye } = amsterdamClip();
  const got = eyeOfClipMatrix(clip)!;
  const u = mercatorUnitsPerMetre(eye[1]);
  for (let i = 0; i < 3; i++) close(got[i] / u, eye[i] / u, 0.01, `eye[${i}] metres`);
});

test('drawing in frame world lands where MapLibre would draw the Mercator point', () => {
  const { clip, target } = amsterdamClip();
  const frame = frameMatrices(clip)!;
  const u = frame.unitsPerMetre;
  for (const offset of [[0, 0, 0], [35, -12, 20], [-80, 60, 2]] as Vec3[]) {
    const p: Vec3 = [target[0] + offset[0] * u, target[1] - offset[1] * u, offset[2] * u];
    const viaMercator = apply(clip, p);
    const viaWorld = apply(frame.clipFromWorld, worldOfMercator(frame, p));
    for (let i = 0; i < 4; i++) close(viaWorld[i] / viaWorld[3], viaMercator[i] / viaMercator[3], 1e-6, `clip[${i}]`);
  }
  // The eye is the world origin.
  const atEye = worldOfMercator(frame, frame.eye);
  for (const v of atEye) close(v, 0, 1e-9);
});

test('invert returns null for singular matrices', () => {
  assert.equal(invert(new Array(16).fill(0)), null);
});

test('sun direction is a unit vector pointing at the given bearing', () => {
  const s = sunDirection(180, 30);
  close(Math.hypot(...s), 1, 1e-12);
  assert.ok(s[1] < 0 && Math.abs(s[0]) < 1e-9 && s[2] > 0, 'south and up');
  const w = sunDirection(270, 0);
  close(w[0], -1, 1e-12);
});

// The moving sun (lane-sun-and-mood-20261013): a light placed in a model's own
// frame must point at the same world sun whatever the model's heading.
test('a model-space light from enuDirectionInLocal stays world-fixed at four headings', () => {
  const u = 1e-8, at = new THREE.Matrix4().makeTranslation(0.51, 0.33, 0);
  for (const headingDeg of [0, 90, 180, 270]) {
    // The vehicles' transform: Mercator scale (y flipped), heading about z, Y-up model.
    const m = at.clone().scale(new THREE.Vector3(u, -u, u))
      .multiply(new THREE.Matrix4().makeRotationZ(headingDeg * Math.PI / 180))
      .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
    const local = enuDirectionInLocal(m.elements, SUN_DIRECTION);
    const merc = new THREE.Vector3(...local).applyMatrix3(new THREE.Matrix3().setFromMatrix4(m)).normalize();
    close(merc.x, SUN_DIRECTION[0], 1e-9, `east @${headingDeg}`);
    close(-merc.y, SUN_DIRECTION[1], 1e-9, `north @${headingDeg}`);
    close(merc.z, SUN_DIRECTION[2], 1e-9, `up @${headingDeg}`);
  }
});

test('the baked shade and MapLibre light follow the rig sun', () => {
  const [az, polar] = mapLibreSunPosition().slice(1);
  assert.equal(az, 215); assert.equal(polar, 50);
  // Walls facing the sun bake brightest, walls facing away darkest.
  const toward = bakedWallShade(Math.sin(215 * Math.PI / 180), Math.cos(215 * Math.PI / 180));
  const away = bakedWallShade(Math.sin(35 * Math.PI / 180), Math.cos(35 * Math.PI / 180));
  close(toward, 1, 1e-12); close(away, 0.84, 1e-12);
  assert.ok(bakedWallShade(0, -1) > bakedWallShade(0, 1), 'south wall over north wall');
  close(BAKED_LID_SHADE, 0.58 + 0.42 * 0.8, 1e-12, 'flat roof level unchanged');
  close(bakedFaceShade([0, 0, -1]), 0.58, 1e-12, 'no sun from below');
  assert.match(BAKED_SHADE_GLSL, /float shade;/);
});

test('shadow box snaps to light-space texels and covers the focus', () => {
  const toSun = sunDirection(215, 40);
  const half = 160, size = 2048;
  const a = fitShadowCamera({ focusAbs: [123.4, -56.7, 0], toSun, halfSizeM: half, mapSize: size });
  const { right, up } = lightBasis(toSun);
  const dot = (p: Vec3, q: Vec3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  // Snapped coordinates are whole texels.
  for (const axis of [right, up]) {
    const t = dot(a.targetAbs, axis) / a.texelM;
    close(t, Math.round(t), 1e-6, 'texel multiple');
  }
  // Moving less than half a texel along the light's right axis does not move the box.
  const nudge = 0.3 * a.texelM;
  const b = fitShadowCamera({ focusAbs: [123.4 + right[0] * nudge, -56.7 + right[1] * nudge, right[2] * nudge], toSun, halfSizeM: half, mapSize: size });
  close(dot(b.targetAbs, right), dot(a.targetAbs, right), 1e-6);
  // The focus and an 87 m spire top on it are inside near/far.
  const dir = [a.targetAbs[0] - a.lightAbs[0], a.targetAbs[1] - a.lightAbs[1], a.targetAbs[2] - a.lightAbs[2]] as Vec3;
  const len = Math.hypot(...dir);
  const depthOf = (p: Vec3) => dot([p[0] - a.lightAbs[0], p[1] - a.lightAbs[1], p[2] - a.lightAbs[2]], dir) / len;
  for (const p of [[123.4, -56.7, 0], [123.4, -56.7, 87], [123.4 + half * 0.9, -56.7, 0]] as Vec3[]) {
    const d = depthOf(p);
    assert.ok(d > a.near && d < a.far, `depth ${d} in [${a.near}, ${a.far}]`);
  }
});

test('a coarse snap step is a whole number of texels', () => {
  const toSun = sunDirection(215, 40);
  const fit = fitShadowCamera({ focusAbs: [333.3, 77.7, 0], toSun, halfSizeM: 160, mapSize: 1024, snapStepM: 8 });
  const { right, up } = lightBasis(toSun);
  const step = Math.round(8 / fit.texelM) * fit.texelM;
  for (const axis of [right, up]) {
    const t = (fit.targetAbs[0] * axis[0] + fit.targetAbs[1] * axis[1] + fit.targetAbs[2] * axis[2]) / step;
    close(t, Math.round(t), 1e-6, 'step multiple');
  }
  // Within a step the box does not move.
  const moved = fitShadowCamera({ focusAbs: [333.3 + right[0] * 2, 77.7 + right[1] * 2, right[2] * 2], toSun, halfSizeM: 160, mapSize: 1024, snapStepM: 8 });
  for (let i = 0; i < 3; i++) close(moved.targetAbs[i], fit.targetAbs[i], 1e-6);
});

test('shadow box size steps with zoom and is clamped', () => {
  assert.equal(shadowHalfSizeForZoom(18), 160);
  assert.equal(shadowHalfSizeForZoom(18.7), 160);
  assert.equal(shadowHalfSizeForZoom(17.5), 320);
  assert.equal(shadowHalfSizeForZoom(12), 640);
  assert.equal(shadowHalfSizeForZoom(20), 100);
});

test('light rig is z-up and its shadow camera basis matches the snap basis', () => {
  const rig = createLightRig(THREE);
  assert.deepEqual(rig.sky.position.toArray(), [0, 0, 1]);
  const fit = rig.follow([10, 20, 0], 18, abs => abs);
  assert.equal(rig.sun.shadow.camera.right, fit.right);
  // Reproduce three's DirectionalLightShadow.updateMatrices.
  const cam = rig.sun.shadow.camera;
  cam.position.copy(rig.sun.position);
  cam.lookAt(rig.sun.target.position);
  cam.updateMatrixWorld();
  const x = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
  const { right } = lightBasis(rig.toSun);
  for (let i = 0; i < 3; i++) close(x.getComponent(i), right[i], 1e-9, `right[${i}]`);
});

test('shadow fill: the rig keeps 15 % of the sun in cast shadow (shadow depth 0.85)', () => {
  assert.equal(SHADOW_FILL, 0.15);
  assert.equal(DEFAULT_LIGHT_RIG.shadowIntensity, 1 - SHADOW_FILL);
  assert.equal(createLightRig(THREE).sun.shadow.intensity, 1 - SHADOW_FILL);
  assert.equal(createLightRig(THREE, { shadowIntensity: 1 }).sun.shadow.intensity, 1);
});

test('the shadow map is drawn at the full depth range, then MapLibre\'s range is restored', () => {
  // MapLibre's 3D custom-layer depth range (depthRangeFor3D), as measured in the game: [0, 0.968].
  let range: [number, number] = [0, 0.968];
  const seenInside: [number, number][] = [];
  const gl = {
    DEPTH_RANGE: 0x0b70,
    getParameter: () => new Float32Array(range),
    depthRange: (lo: number, hi: number) => { range = [lo, hi]; },
  } as unknown as WebGL2RenderingContext;
  const shadowMap: any = { enabled: true, autoUpdate: false, needsUpdate: true, render() { seenInside.push([...range] as [number, number]); } };
  const seen: [number, number][] = [];
  fullDepthRangeForShadowMap({ shadowMap }, gl, r => seen.push(r));
  fullDepthRangeForShadowMap({ shadowMap }, gl); // idempotent
  shadowMap.render();
  assert.deepEqual(seenInside, [[0, 1]]);
  close(range[1], 0.968, 1e-6, 'restored');
  close(seen[0][1], 0.968, 1e-6, 'reported');
  // No redraw this frame: nothing touched.
  shadowMap.needsUpdate = false;
  shadowMap.render();
  assert.equal(seenInside.length, 2);
  close(seenInside[1][1], 0.968, 1e-6, 'untouched when not redrawing');
  // The diagnostics switch draws inside MapLibre's range again (the old behaviour).
  shadowMap.needsUpdate = true; shadowMap.fullDepthRange = false;
  shadowMap.render();
  close(seenInside[2][1], 0.968, 1e-6, 'legacy');
});

test('registry orders by pass, order, then registration and rejects duplicates', () => {
  const r = new LayerRegistry<string>();
  r.add('bike', 'b', { pass: 'overlay', order: PARTICIPANT_ORDER.bike });
  r.add('trees', 't', { order: PARTICIPANT_ORDER.trees });
  r.add('facades', 'f', { order: PARTICIPANT_ORDER.facades });
  r.add('roofs-a', 'a', { order: 40 });
  r.add('roofs-b', 'c', { order: 40 });
  assert.deepEqual(r.all().map(e => e.id), ['facades', 'trees', 'roofs-a', 'roofs-b', 'bike']);
  assert.deepEqual(r.inPass('overlay').map(e => e.id), ['bike']);
  assert.throws(() => r.add('bike', 'x'));
  r.remove('trees');
  assert.deepEqual(r.all().map(e => e.id), ['facades', 'roofs-a', 'roofs-b', 'bike']);
});

test('view residency pads the view and widens for big footprints', () => {
  const bounds = { west: 4.88, east: 4.90, south: 52.37, north: 52.38 };
  assert.equal(withinView(bounds, [4.89, 52.375]), true);
  assert.equal(withinView(bounds, [4.903, 52.375]), true, 'inside the pad');
  assert.equal(withinView(bounds, [4.906, 52.375]), false);
  assert.equal(withinView(bounds, [4.906, 52.375], 200), true, 'a 200 m footprint reaches in');
  assert.equal(withinView(bounds, null), false);
});

test('lit facade materials expose game-compatible uniforms', () => {
  const m = createLitFacadeMaterial(THREE);
  for (const key of ['cells', 'masks', 'cityFade']) assert.ok(key in m.uniforms, key);
  assert.equal(m.flatShading, true);
  const shader = { uniforms: {} as any, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
  m.onBeforeCompile(shader, null);
  assert.match(shader.vertexShader, /attribute float hidden/);
  assert.match(shader.vertexShader, /gl_Position = vec4\(2\.0, 2\.0, 2\.0, 1\.0\)/);
  assert.match(shader.fragmentShader, /cellTierSample\(fp, vFacDist, fc, fm\)/);
  assert.match(shader.fragmentShader, /cityFade/);
  assert.equal(shader.uniforms.cityFade, m.uniforms.cityFade, 'uniform objects are shared, not copied');
  const depth = createFacadeDepthMaterial(THREE);
  const depthShader = { uniforms: {}, vertexShader: THREE.ShaderLib.depth.vertexShader, fragmentShader: THREE.ShaderLib.depth.fragmentShader };
  depth.onBeforeCompile(depthShader, null);
  assert.match(depthShader.vertexShader, /hidden > 0\.5/);
});

function fakeMap() {
  const layers: string[] = [];
  const handlers: Record<string, (() => void)[]> = {};
  return {
    layers,
    getLayer: (id: string) => (layers.includes(id) ? { id } : undefined),
    addLayer: (layer: any, before?: string) => { const i = before ? layers.indexOf(before) : -1; if (i >= 0) layers.splice(i, 0, layer.id); else layers.push(layer.id); },
    moveLayer: (id: string) => { layers.splice(layers.indexOf(id), 1); layers.push(id); },
    getLayersOrder: () => [...layers],
    on: (type: string, fn: () => void) => { (handlers[type] ??= []).push(fn); },
    once: (type: string, fn: () => void) => { const h = handlers[type] ??= []; const w = () => { h.splice(h.indexOf(w), 1); fn(); }; h.push(w); },
    fire: (type: string) => { for (const fn of [...(handlers[type] ?? [])]) fn(); },
    getCanvas: () => ({}),
    getZoom: () => 18,
    getCenter: () => ({ lng: 4.884, lat: 52.3745 }),
    getBounds: () => ({ getWest: () => 4.88, getEast: () => 4.89, getSouth: () => 52.37, getNorth: () => 52.38 }),
    triggerRepaint: () => {},
  };
}

function fakeRenderer(log: string[], frame: SharedFrame) {
  return {
    info: { autoReset: true, reset() {}, render: { calls: 3, triangles: 99 } },
    shadowMap: { needsUpdate: false, autoUpdate: false },
    resetState() { log.push('reset'); },
    setViewport(_x: number, _y: number, w: number, h: number) { log.push(`viewport ${w}x${h}`); },
    render(scene: any) {
      const visible = scene.children.filter((c: any) => c.isGroup && c.visible).map((c: any) => c.name.replace('shared-frame/', ''));
      log.push(`render${scene.overrideMaterial ? '[xray]' : ''}${frame.renderer.shadowMap.needsUpdate ? '[shadow]' : ''} ${visible.join(',')}`);
    },
    compile() {},
    dispose() {},
  };
}

test('shared frame: a lost and restored context re-adds both layers after the style reload and lets participants rebuild', () => {
  const map = fakeMap();
  map.layers.push('city-building-overview');
  const frame = new SharedFrame(THREE, map, { beforeId: () => 'city-building-overview' });
  frame.attach();
  const log: string[] = [];
  let disposed = 0;
  frame.renderer = { ...fakeRenderer(log, frame), dispose() { disposed++; } };
  const calls: string[] = [];
  frame.register('ground', { root: new THREE.Group(), onAttach: () => calls.push('attach ground'), onContextRestored: f => calls.push(`restore ground ${f === frame}`) });
  frame.register('trees', { root: new THREE.Group(), onAttach: () => calls.push('attach trees') });
  assert.deepEqual(calls, ['attach ground', 'attach trees']);

  // MapLibre: style.destroy() calls each custom layer's onRemove with the lost context, then fires the event.
  const lostGl = { isContextLost: () => true } as any;
  frame.mainLayer.onRemove(map, lostGl);
  frame.overlayLayer.onRemove(map, lostGl);
  map.layers.length = 0;
  map.fire('webglcontextlost');
  assert.equal(frame.renderer, null);
  assert.equal(disposed, 1, 'the old renderer is disposed once');

  // Restore: setStyle(serialised) rebuilds the style asynchronously; the layers return on style.load.
  map.fire('webglcontextrestored');
  assert.equal(map.layers.length, 0, 'nothing added before the style has loaded');
  map.layers.push('city-building-overview');
  map.fire('style.load');
  assert.deepEqual(map.layers, [SHARED_FRAME_MAIN_ID, 'city-building-overview', SHARED_FRAME_OVERLAY_ID]);

  // onAdd makes the new renderer (three cannot here): the same step, with a stand-in.
  frame.renderer = fakeRenderer(log, frame);
  (frame as any).rendererReady();
  assert.deepEqual(calls, ['attach ground', 'attach trees', 'restore ground true'], 'onAttach is not repeated; onContextRestored runs once');
  assert.deepEqual(frame.contextEvents, { lost: 1, restored: 1 });
  map.fire('style.load');
  assert.equal(map.layers.filter(id => id === SHARED_FRAME_MAIN_ID).length, 1, 'a later style load does not add the layers twice');
});

test('shared frame: two passes, one renderer, participants placed by their own local→Mercator', () => {
  const map = fakeMap();
  map.layers.push('city-building-overview', 'own-poi-labels');
  const frame = new SharedFrame(THREE, map, { beforeId: () => 'city-building-overview' });
  frame.attach();
  assert.deepEqual(map.layers, [SHARED_FRAME_MAIN_ID, 'city-building-overview', 'own-poi-labels', SHARED_FRAME_OVERLAY_ID]);
  map.layers.push('late-label');
  map.fire('styledata');
  assert.equal(map.layers[map.layers.length - 1], SHARED_FRAME_OVERLAY_ID, 'overlay kept on top');

  const log: string[] = [];
  frame.renderer = fakeRenderer(log, frame);
  const { clip, target } = amsterdamClip();
  const u = mercatorUnitsPerMetre(target[1]);
  const facadeLocal = new THREE.Matrix4().makeTranslation(target[0], target[1], 0).scale(new THREE.Vector3(u, -u, u));
  let attached = 0;
  frame.register('facades', { root: new THREE.Group(), mercatorFromLocal: () => facadeLocal.toArray(), onAttach: () => { attached++; } }, { order: 0 });
  assert.equal(attached, 1, 'attached immediately when the renderer exists');
  frame.register('trees', { root: new THREE.Group(), beforeRender: () => false }, { order: 30 });
  const xray = new THREE.MeshBasicMaterial();
  frame.register('bike', { root: new THREE.Group(), xrayMaterial: () => xray }, { order: 100, pass: 'overlay' });

  const gl = { drawingBufferWidth: 800, drawingBufferHeight: 600 } as any;
  frame.mainLayer.render(gl, { defaultProjectionData: { mainMatrix: clip } });
  // The first shadow redraw also carries the depth-program primer (shadowPrimer.ts), and only that one.
  assert.deepEqual(log, ['reset', 'viewport 800x600', 'render[shadow] facades,shadow-depth-primer']);
  assert.equal(frame.scene.getObjectByName('shadow-depth-primer'), undefined, 'the primer leaves after its pass');
  // The facade wrapper maps local metres to world metres about the eye.
  const wrapper = frame.scene.getObjectByName('shared-frame/facades');
  const atTarget = new THREE.Vector3(0, 0, 0).applyMatrix4(wrapper.matrix);
  const expected = worldOfMercator(frame.lastFrame!, [target[0], target[1], 0]);
  close(atTarget.x, expected[0], 1e-6); close(atTarget.y, expected[1], 1e-6); close(atTarget.z, expected[2], 1e-6);
  log.length = 0;
  // Same view, same casters: the shadow map is reused, only its matrix follows.
  frame.mainLayer.render(gl, { defaultProjectionData: { mainMatrix: clip } });
  assert.deepEqual(log, ['reset', 'render facades']);
  // A new caster under a root forces a redraw.
  frame.scene.getObjectByName('shared-frame/facades')!.children[0].add(new THREE.Mesh());
  log.length = 0;
  frame.mainLayer.render(gl, { defaultProjectionData: { mainMatrix: clip } });
  assert.deepEqual(log, ['reset', 'render[shadow] facades']);
  assert.equal(frame.shadowRedraws, 2);
  log.length = 0;
  frame.overlayLayer.render(gl, { defaultProjectionData: { mainMatrix: clip } });
  assert.deepEqual(log, ['reset', 'render[xray] bike', 'render bike'], 'x-ray first, no shadow redraw in the overlay');
  frame.setShadows(false);
  log.length = 0;
  frame.mainLayer.render(gl, { defaultProjectionData: { mainMatrix: clip } });
  assert.deepEqual(log, ['reset', 'render facades']);
  assert.equal(frame.rig.sun.shadow.intensity, 0);
});

test('shared frame: shadowEvery holds the map for n-1 passes; setShadowMapSize resizes and redraws (lane R5-F #266)', () => {
  const run = (every: number) => {
    const map = fakeMap();
    const frame = new SharedFrame(THREE, map, { shadowMapSize: 2048 });
    frame.attach();
    const log: string[] = [];
    frame.renderer = fakeRenderer(log, frame);
    const { clip } = amsterdamClip();
    frame.register('facades', { root: new THREE.Group() }, { order: 0 });
    frame.shadowEvery = every;
    const gl = { drawingBufferWidth: 800, drawingBufferHeight: 600 } as any;
    // A new caster every pass: without the hold every pass redraws.
    for (let i = 0; i < 8; i++) {
      frame.scene.getObjectByName('shared-frame/facades')!.children[0].add(new THREE.Mesh());
      frame.mainLayer.render(gl, { defaultProjectionData: { mainMatrix: clip } });
    }
    return { frame, gl, clip, log };
  };
  assert.equal(run(1).frame.shadowRedraws, 8, 'shadowEvery 1: today');
  const { frame, gl, clip, log } = run(4);
  assert.equal(frame.shadowRedraws, 2, 'passes 1 and 5 of 8');
  frame.shadowEvery = 1;
  frame.setShadowMapSize(1024);
  assert.equal(frame.rig.sun.shadow.mapSize.x, 1024);
  log.length = 0;
  frame.mainLayer.render(gl, { defaultProjectionData: { mainMatrix: clip } });
  assert.ok(log.some(l => l.startsWith('render[shadow]')), 'a resized map is redrawn');
  frame.setShadowMapSize(null);
  assert.equal(frame.rig.sun.shadow.mapSize.x, 2048, 'null: the tier size again');
});

test('shared frame: shadowGapMs waits between redraws, except for a jump, and draws once more when the wait is over', async () => {
  const map = fakeMap(); let repaints = 0; map.triggerRepaint = () => { repaints++; };
  const frame = new SharedFrame(THREE, map, { shadowMapSize: 1024 });
  frame.attach(); frame.renderer = fakeRenderer([], frame);
  frame.register('facades', { root: new THREE.Group() }, { order: 0 });
  const { clip } = amsterdamClip(), gl = { drawingBufferWidth: 800, drawingBufferHeight: 600 } as any;
  const pass = () => { frame.scene.getObjectByName('shared-frame/facades')!.children[0].add(new THREE.Mesh()); frame.mainLayer.render(gl, { defaultProjectionData: { mainMatrix: clip } }); };
  frame.shadowGapMs = 60;
  for (let i = 0; i < 8; i++) pass();
  assert.equal(frame.shadowRedraws, 1, 'arrivals wait');
  repaints = 0; await new Promise(r => setTimeout(r, 90));
  assert.equal(repaints, 1, 'one frame is asked for when the wait is over');
  pass(); assert.equal(frame.shadowRedraws, 2);
  (frame as any).shadowHeld.focus[0] += 100;
  pass(); assert.equal(frame.shadowRedraws, 3, 'a jump does not wait');
  frame.invalidateShadows();
  pass(); assert.equal(frame.shadowRedraws, 4, 'nor does a forced redraw');
  await new Promise(r => setTimeout(r, 90));
});

test('shared frame: a context lost mid-compile drops the frame instead of throwing (CANAL-RECALL-5)', () => {
  const live = { isContextLost: () => false } as any;
  const scene = {}, camera = {};
  const throwing = (message: string) => ({ render() { throw new TypeError(message); } });
  // Safari: isContextLost() still false while createShader already answers null.
  assert.equal(renderLosingContext(throwing("Argument 1 ('shader') to WebGL2RenderingContext.shaderSource must be an instance of WebGLShader"), scene, camera, live), false);
  assert.equal(renderLosingContext(throwing("Failed to execute 'shaderSource' on 'WebGL2RenderingContext': parameter 1 is not of type 'WebGLShader'."), scene, camera, live), false);
  assert.equal(renderLosingContext(throwing('anything'), scene, camera, { isContextLost: () => true } as any), false, 'any error once the flag has flipped');
  assert.throws(() => renderLosingContext(throwing('Cannot read properties of undefined'), scene, camera, live), /Cannot read/, 'a live-context bug still throws');
  assert.equal(renderLosingContext({ render() {} }, scene, camera, live), true);
});

test('tileGeometry: culled tiles share the vertex attributes, partition the index, and leave unfit geometry whole', async () => {
  const { tileGeometry } = await import('./tiledGeometry');
  const nx = 60, ny = 60, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) pos.push(i * 10, j * 10, 0);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
  const plain = new THREE.BufferGeometry();
  plain.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  plain.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
  const tiles = tileGeometry(THREE, plain, 3, 100)!;
  assert.equal(tiles.length, 9);
  assert.ok(tiles.every(t => t.attributes.position === plain.attributes.position), 'one vertex buffer');
  assert.equal(tiles.reduce((n, t) => n + t.index!.count, 0), idx.length);
  // Interleaved (the compact ground layout: position and uv over one buffer).
  const inter = new THREE.BufferGeometry(), buf = new THREE.InterleavedBuffer(new Float32Array(pos), 3);
  inter.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 3, 0));
  inter.setAttribute('uv', new THREE.InterleavedBufferAttribute(buf, 2, 0));
  inter.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
  const it = tileGeometry(THREE, inter, 2, 100)!;
  assert.equal(it.length, 4);
  assert.ok(it.every(t => t.attributes.uv === inter.attributes.uv));
  for (const t of it) { t.computeBoundingSphere(); }
  // Left whole: one tile, too small, groups, a partial draw range, no index.
  assert.equal(tileGeometry(THREE, plain, 1, 0), null);
  assert.equal(tileGeometry(THREE, plain, 3, idx.length), null);
  const grouped = plain.clone(); grouped.addGroup(0, 6, 0); assert.equal(tileGeometry(THREE, grouped, 3, 0), null);
  const ranged = plain.clone(); ranged.setDrawRange(0, 600); assert.equal(tileGeometry(THREE, ranged, 3, 0), null);
  const loose = new THREE.BufferGeometry(); loose.setAttribute('position', plain.attributes.position); assert.equal(tileGeometry(THREE, loose, 3, 0), null);
});

test('drawAsTiles: the owner draws through its tiles or whole, chosen by the triangles on screen; tiles follow its material', async () => {
  const { drawAsTiles, chooseTileDraws, disposeTiles, setTilesDrawn, tileGeometry, tileRegistry, TILE_OWNER_LAYER } = await import('./tiledGeometry');
  const nx = 30, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nx; j++) for (let i = 0; i <= nx; i++) pos.push(i * 10, j * 10, 0);
  for (let j = 0; j < nx; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
  g.computeBoundingSphere();
  const owner = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
  const scene = new THREE.Scene(); scene.add(owner); scene.updateMatrixWorld(true);
  drawAsTiles(THREE, owner, tileGeometry(THREE, g, 3, 0)!);
  assert.equal(owner.children.length, 9);
  assert.ok(!owner.layers.test(new THREE.Layers()), 'the owner leaves the camera layer while the tiles draw');
  assert.ok(owner.layers.isEnabled(TILE_OWNER_LAYER));
  const other = new THREE.MeshBasicMaterial(); owner.material = other;
  assert.equal((owner.children[0] as any).material, other, 'a tile reads the owner material live');
  // A camera that sees one corner tile only, then the whole field.
  const cam = new THREE.OrthographicCamera(0, 60, 60, 0, -10, 10); cam.updateMatrixWorld(true);
  const clip = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  assert.deepEqual(chooseTileDraws(THREE, clip, 0.6), { tiled: 1, whole: 0 });
  assert.ok(owner.userData.tilesDrawn);
  const all = new THREE.OrthographicCamera(-50, 350, 350, -50, -10, 10); all.updateMatrixWorld(true);
  assert.deepEqual(chooseTileDraws(THREE, new THREE.Matrix4().multiplyMatrices(all.projectionMatrix, all.matrixWorldInverse), 0.6), { tiled: 0, whole: 1 });
  assert.ok(owner.layers.test(new THREE.Layers()) && owner.children.every(t => !t.visible), 'whole: the owner draws, the tiles hide');
  assert.deepEqual(chooseTileDraws(THREE, clip, 2), { tiled: 1, whole: 0 }, 'a share over 1 always draws tiles');
  tileRegistry().mode = 'whole'; chooseTileDraws(THREE, clip, 2); assert.ok(!owner.userData.tilesDrawn, 'forced whole');
  tileRegistry().mode = 'auto';
  owner.userData.tilesOnly = true; setTilesDrawn(owner, false); assert.ok(owner.userData.tilesDrawn, 'tiles-only never draws whole');
  disposeTiles(owner);
  assert.equal(owner.children.length, 0);
  assert.ok(!tileRegistry().owners.has(owner));
});

test('shared frame: behind a covering card no pass draws and no participant runs (no warm-up); it resumes when uncovered', () => {
  const map = fakeMap();
  map.layers.push('city-building-overview');
  const frame = new SharedFrame(THREE, map, { beforeId: () => 'city-building-overview' });
  frame.attach();
  const log: string[] = [];
  frame.renderer = fakeRenderer(log, frame);
  let runs = 0;
  frame.register('ground', { root: new THREE.Group(), beforeRender: () => { runs++; return true; } });
  frame.register('bike', { root: new THREE.Group() }, { pass: 'overlay' });
  const watch = { covered: true, check: () => watch.covered };
  (frame as any).coverWatch = watch;
  const { clip } = amsterdamClip();
  const gl = { drawingBufferWidth: 800, drawingBufferHeight: 600 } as any;
  frame.mainLayer.render(gl, { defaultProjectionData: { mainMatrix: clip } });
  frame.overlayLayer.render(gl, { defaultProjectionData: { mainMatrix: clip } });
  assert.deepEqual(log, [], 'nothing drawn');
  assert.equal(runs, 0, 'beforeRender (the ground warm-up lives there) does not run');
  assert.equal(frame.coverPaused, true);
  assert.equal(frame.coverSkipped, 2);
  assert.deepEqual(frame.drawStats(), {});
  assert.equal(frame.warmupDue(), false, 'no warm-up behind the card');
  const compiled: any[] = [];
  frame.renderer.compile = (object: any) => { compiled.push(object); };
  const vehicle = new THREE.Group();
  frame.compile(vehicle);
  assert.deepEqual(compiled, [], 'a precompile behind the card waits');
  watch.covered = false;
  frame.mainLayer.render(gl, { defaultProjectionData: { mainMatrix: clip } });
  assert.deepEqual(compiled, [vehicle], 'and runs in the first frame the map shows');
  assert.equal(frame.warmupDue(), true);
  (frame as any).resumedAt = performance.now();
  assert.equal(frame.warmupDue(), false, 'held just after the card goes, while the first draw compiles');
  assert.equal(runs, 1);
  assert.deepEqual(log, ['reset', 'reset', 'viewport 800x600', 'render[shadow] ground,shadow-depth-primer'], 'the compile resets state, then the pass draws (its first shadow redraw with the depth primer)');
});

test('shared frame, host driver: no custom layers, drive() draws both passes, a restore adopts the new renderer', () => {
  const map = fakeMap();
  const log: string[] = [];
  let current: any = null;
  const frame = new SharedFrame(THREE, map, { host: { renderer: () => current } });
  const gl = { isContextLost: () => false, getExtension: () => null, drawingBufferWidth: 800, drawingBufferHeight: 600 };
  current = { ...fakeRenderer(log, frame), getContext: () => gl };
  frame.attach();
  assert.equal(map.layers.length, 0, 'the host driver adds no MapLibre layer');
  assert.equal(frame.renderer, current);
  const calls: string[] = [];
  frame.register('ground', { root: new THREE.Group(), onAttach: () => calls.push('attach'), onContextRestored: () => calls.push('restore') });
  frame.register('bike', { root: new THREE.Group() }, { pass: 'overlay' });
  frame.drive(amsterdamClip().clip);
  assert.deepEqual(log.filter(l => l.startsWith('render')).map(l => l.replace('[shadow]', '')), ['render ground,shadow-depth-primer', 'render bike']);
  let disposed = 0;
  current.dispose = () => { disposed++; };
  map.fire('webglcontextlost');
  assert.equal(frame.renderer, null);
  assert.equal(disposed, 0, "the host's renderer is the host's to dispose");
  current = { ...fakeRenderer(log, frame), getContext: () => gl };
  map.fire('webglcontextrestored');
  assert.equal(frame.renderer, current);
  assert.deepEqual(calls, ['attach', 'restore']);
});

test('shared frame, host driver: one camera read per frame, shared by both passes and every participant (#129)', () => {
  const map = fakeMap();
  const reads = { zoom: 0, center: 0, bounds: 0 };
  map.getZoom = () => { reads.zoom++; return 18; };
  map.getCenter = () => { reads.center++; return { lng: 4.884, lat: 52.3745 }; };
  map.getBounds = () => { reads.bounds++; return { getWest: () => 4.88, getEast: () => 4.89, getSouth: () => 52.37, getNorth: () => 52.38 }; };
  const log: string[] = [];
  let current: any = null;
  const frame = new SharedFrame(THREE, map, { host: { renderer: () => current } });
  const gl = { isContextLost: () => false, getExtension: () => null, drawingBufferWidth: 800, drawingBufferHeight: 600 };
  current = { ...fakeRenderer(log, frame), getContext: () => gl };
  frame.attach();
  const seen: { pass: string; zoom: number; bounds: unknown }[] = [];
  const reader = { beforeRender: (ctx: any) => { seen.push({ pass: ctx.pass, zoom: ctx.zoom, bounds: ctx.bounds() }); } };
  frame.register('ground', { root: new THREE.Group(), ...reader });
  frame.register('trees', { root: new THREE.Group(), ...reader });
  frame.register('bike', { root: new THREE.Group(), ...reader }, { pass: 'overlay' });
  frame.drive(amsterdamClip().clip);
  assert.deepEqual(seen.map(s => s.pass), ['main', 'main', 'overlay']);
  assert.equal(reads.zoom, 1, 'one zoom read for the frame');
  assert.equal(reads.bounds, 1, 'one bounds read for the frame');
  assert.ok(reads.center <= 1, 'at most one centre read (the shadow focus)');
  assert.ok(seen.every(s => s.zoom === 18 && s.bounds === seen[0].bounds), 'every participant sees the same view');
  assert.deepEqual(seen[0].bounds, { west: 4.88, east: 4.89, south: 52.37, north: 52.38 });
  frame.drive(amsterdamClip().clip);
  assert.equal(reads.zoom, 2, 'the next frame reads the camera again');
  assert.notEqual(seen[3].bounds, seen[0].bounds);
});

test('lit facade: every instance shares one program (fixed key, same source; uniforms carry the per-layer state)', () => {
  const compiled = (m: any, lib: any) => {
    const shader = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: THREE.UniformsUtils.clone(lib.uniforms) };
    m.onBeforeCompile(shader, null);
    return shader;
  };
  const a = createLitFacadeMaterial(THREE), b = createLitFacadeMaterial(THREE, { cityTone: { value: 0.5 } });
  assert.equal(a.customProgramCacheKey(), b.customProgramCacheKey());
  assert.deepEqual(a.defines, b.defines);
  const ca = compiled(a, THREE.ShaderLib.lambert), cb = compiled(b, THREE.ShaderLib.lambert);
  assert.equal(ca.fragmentShader, cb.fragmentShader);
  assert.equal(ca.vertexShader, cb.vertexShader);
  assert.equal(cb.uniforms.cityTone.value, 0.5);
  const da = createFacadeDepthMaterial(THREE), db = createFacadeDepthMaterial(THREE);
  assert.equal(da.customProgramCacheKey(), db.customProgramCacheKey());
  assert.equal(compiled(da, THREE.ShaderLib.depth).vertexShader, compiled(db, THREE.ShaderLib.depth).vertexShader);
});

test('shadowCasterM splits whole-drawn tiled chunks for the shadow pass, culls distant tiles and InstancedMeshes, and restores whole after', async () => {
  const { drawAsTiles, setTilesDrawn, disposeTiles } = await import('./tiledGeometry.js');
  const map = fakeMap();
  const log: string[] = [];
  let current: any = null;
  const frame = new SharedFrame(THREE, map, { host: { renderer: () => current } });
  const gl = { isContextLost: () => false, getExtension: () => null, drawingBufferWidth: 800, drawingBufferHeight: 600 };
  const shadowSeen: { ownerTilesDrawn: boolean; nearTileVisible: boolean; farTileVisible: boolean; farInstVisible: boolean }[] = [];

  const base = new THREE.BufferGeometry();
  // Two triangles: one near the eye (target - ~200m = near eye), one 600 m north-east.
  const pos = new Float32Array([
    -195, -215, 110, -190, -215, 110, -195, -210, 120,
     400,  400,   0,  410,  400,   0,  400,  410,  10,
  ]);
  base.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  base.setIndex([0, 1, 2, 3, 4, 5]);
  base.computeBoundingSphere();

  const nearTileGeo = new THREE.BufferGeometry();
  nearTileGeo.setAttribute('position', base.getAttribute('position'));
  nearTileGeo.setIndex([0, 1, 2]);
  // Ground-level z = 5 m under an elevated z = 180 m eye (`above` / aerial): horizontal XY distance keeps near shadows.
  nearTileGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(-193, -213, 5), 10);

  const farTileGeo = new THREE.BufferGeometry();
  farTileGeo.setAttribute('position', base.getAttribute('position'));
  farTileGeo.setIndex([3, 4, 5]);
  farTileGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(405, 405, 5), 15);

  const owner = new THREE.Mesh(base, new THREE.MeshBasicMaterial());
  owner.castShadow = true;
  drawAsTiles(THREE, owner, [nearTileGeo, farTileGeo]);
  // Simulate chooseTileDraws picking whole-mesh draw for the 2000 m main frustum.
  setTilesDrawn(owner, false);
  assert.equal(owner.userData.tilesDrawn, false);

  const farInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial(), 1);
  farInst.castShadow = true;
  farInst.boundingSphere = new THREE.Sphere(new THREE.Vector3(500, 500, 0), 20);

  const { clip, target } = amsterdamClip();
  const u = mercatorUnitsPerMetre(target[1]);
  const local = new THREE.Matrix4().makeTranslation(target[0], target[1], 0).scale(new THREE.Vector3(u, -u, u));
  const root = new THREE.Group();
  root.add(owner, farInst);

  try {
    current = {
      ...fakeRenderer(log, frame),
      getContext: () => gl,
      shadowMap: {
        enabled: true,
        needsUpdate: true,
        autoUpdate: false,
        render() {
          shadowSeen.push({
            ownerTilesDrawn: owner.userData.tilesDrawn,
            nearTileVisible: owner.userData.tiles[0].visible,
            farTileVisible: owner.userData.tiles[1].visible,
            farInstVisible: farInst.visible,
          });
          assert.deepEqual(owner.userData.tiles[0].matrixWorld.elements, owner.matrixWorld.elements, 'unhidden tile has fresh world matrix');
        },
      },
      render(scene: any, cam: any) {
        if (current.shadowMap.needsUpdate) current.shadowMap.render([], scene, cam);
      },
    };
    frame.attach();
    frame.register('facades', { root, mercatorFromLocal: () => local.toArray(), beforeRender: () => { setTilesDrawn(owner, false); return true; } });
    frame.setShadowCasterM(150);
    // Prevent chooseTileDraws inside drive() from overriding our whole-mode test setup before sm.render.
    (frame as any).tileWholeShare = 0;
    frame.drive(clip);

    assert.equal(shadowSeen.length, 1);
    assert.deepEqual(shadowSeen[0], {
      ownerTilesDrawn: true,
      nearTileVisible: true,
      farTileVisible: false,
      farInstVisible: false,
    });
    assert.equal(owner.userData.tilesDrawn, false, 'restored to whole-mesh mode after shadow pass');
    assert.equal(farInst.visible, true, 'far InstancedMesh restored for main pass');
  } finally {
    disposeTiles(owner);
  }
});
