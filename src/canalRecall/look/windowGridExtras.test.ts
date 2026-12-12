// node --import tsx --test src/canalRecall/look/windowGridExtras.test.ts
// Lane blank-walls pass 4, job C: a block-face return's own window (material extras windowGridW/H/Frame) read by the
// city look as per-material uniforms. Absent extras draw today's constants exactly; the extras never reach a program key.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { WINDOW_GRID_BOX, cityGridUniforms, cityProgramKey, createCityLook, createCityUniforms, slotForMaterial, variantKey } from './cityLook.ts';
import { WINDOW_GRID_BOX_GLSL, WINDOW_GRID_FRAME_SRGB, WINDOW_GRID_GLSL, windowGridDefaults, windowGridLook } from './windowGridGlsl.ts';

const RETURN = { materialSlot: 'brick', tint: '#8a5a44', canalhouseSurface: 'wall', windowGrid: true, chunkReturn: true };
const OWN = { windowGridW: 0.498, windowGridH: 0.533 };
const gltfMaterial = (extras: Record<string, unknown>, color = 0x8a5a44) => { const m = new THREE.MeshStandardMaterial({ color }); m.userData = { ...extras }; return m; };

test('no extras: the grid uniforms are WINDOW_GRID_BOX and the frame literal, bit for bit', () => {
  const d = windowGridDefaults(), u = cityGridUniforms(), shared = createCityUniforms(THREE);
  const box = [WINDOW_GRID_BOX.x0, WINDOW_GRID_BOX.y0, WINDOW_GRID_BOX.x1, WINDOW_GRID_BOX.y1];
  for (const got of [d.box, u.cityGridBox.value, shared.cityGridBox.value]) {
    assert.equal(got.length, 4);
    got.forEach((v, i) => assert.ok(Object.is(v, box[i]), `box[${i}] ${v} vs ${box[i]}`));
    // As the GPU holds them (float32) too.
    assert.deepEqual(new Uint32Array(Float32Array.from(got).buffer), new Uint32Array(Float32Array.from(box).buffer));
  }
  const frame = [0.86, 0.85, 0.82];
  for (const got of [d.frame, u.cityGridFrame.value, shared.cityGridFrame.value, [...WINDOW_GRID_FRAME_SRGB]]) got.forEach((v, i) => assert.ok(Object.is(v, frame[i]), `frame[${i}]`));
  // The literal the stock grid (and the galleries) draws is the same three numbers.
  assert.ok(WINDOW_GRID_GLSL.includes(`vec3(${frame.join(', ')})`), 'WINDOW_GRID_GLSL frame literal');
  // The uniform grid is the stock grid with the box and frame lifted to uniforms: same text otherwise.
  const strip = (s: string) => s.replace(/uniform [^\n]+\n/g, '').replace('cityWindowGridBox', 'cityWindowGrid')
    .replace(/vec2 lo = [^;]+;/, '').replace(/\s*\/\/[^\n]*/g, '').replace(/mix\(vec3\(0\.86, 0\.85, 0\.82\)|mix\(cityGridFrame/, 'mix(F').replace(/\s+/g, ' ').trim();
  assert.equal(strip(WINDOW_GRID_BOX_GLSL), strip(WINDOW_GRID_GLSL));
});

test('windowGridLook: an own box (W and H in range), an own frame, both, or nothing', () => {
  assert.equal(windowGridLook(undefined), null);
  assert.equal(windowGridLook(RETURN), null);
  assert.equal(windowGridLook({ ...RETURN, windowGridW: 0.4 }), null, 'no height');
  assert.equal(windowGridLook({ ...RETURN, ...OWN, windowGridW: 0.95 }), null, 'wider than the bay');
  assert.deepEqual(windowGridLook({ ...RETURN, ...OWN, windowGridFrame: 'white' })!.frame, [0.86, 0.85, 0.82], 'a malformed frame is the stock frame');
  assert.deepEqual(windowGridLook({ ...RETURN, ...OWN, windowGridFrame: '#a5aea1' })!.frame.map(v => Math.round(v * 255)), [0xa5, 0xae, 0xa1], 'the uniform takes the frame');
  // A frame with no own box (lane return-ground: a front window under RETURN_GRID_MIN_WIDTH): the stock box in that frame.
  const fo = windowGridLook({ ...RETURN, windowGridFrame: '#DBDBDB' })!;
  assert.deepEqual(fo.box, [WINDOW_GRID_BOX.x0, WINDOW_GRID_BOX.y0, WINDOW_GRID_BOX.x1, WINDOW_GRID_BOX.y1]);
  assert.deepEqual(fo.frame.map(v => Math.round(v * 255)), [219, 219, 219]);
  assert.equal(fo.key, 'stock|#dbdbdb');
  assert.equal(windowGridLook({ ...RETURN, windowGridW: 0.95, windowGridH: 0.5, windowGridFrame: '#dbdbdb' })!.key, 'stock|#dbdbdb', 'an out-of-range box keeps the stock box');
  const g = windowGridLook({ ...RETURN, ...OWN })!;
  assert.ok(Math.abs(g.box[2] - g.box[0] - 0.498) < 1e-12 && Math.abs(g.box[3] - g.box[1] - 0.533) < 1e-12, 'the box is the front window');
  assert.ok(Math.abs((g.box[0] + g.box[2]) / 2 - 0.5) < 1e-12 && Math.abs((g.box[1] + g.box[3]) / 2 - (WINDOW_GRID_BOX.y0 + WINDOW_GRID_BOX.y1) / 2) < 1e-12, 'centred as the stock box');
  assert.ok(g.frame.every((v, i) => Object.is(v, [0.86, 0.85, 0.82][i])), 'no frame extra: the stock frame, exactly');
  assert.equal(g.key, '0.498|0.533');
});

test('slotForMaterial and dress: a return with extras gets its own material instance with its own uniforms, never a program', () => {
  assert.equal(slotForMaterial(gltfMaterial(RETURN), true)?.grid, undefined);
  assert.equal(slotForMaterial(gltfMaterial({ ...RETURN, ...OWN }), true)?.grid?.key, '0.498|0.533');
  // A chunk's materials: walls, glass, a stock return and two returns of their own. Dressed with and without extras.
  const chunk = (withExtras: boolean) => {
    const root = new THREE.Group();
    const mats = [
      gltfMaterial({ materialSlot: 'brick', tint: '#8a5a44', canalhouseSurface: 'wall' }),
      gltfMaterial({ materialSlot: 'glass', tint: '#2a3a42', canalhouseSurface: 'glass' }, 0x2a3a42),
      gltfMaterial({ materialSlot: 'stucco', tint: '#e4dcc4', canalhouseSurface: 'stone' }, 0xe4dcc4),
      gltfMaterial(RETURN),
      gltfMaterial(withExtras ? { ...RETURN, ...OWN } : RETURN),
      gltfMaterial(withExtras ? { ...RETURN, windowGridW: 0.541, windowGridH: 0.555 } : RETURN),
    ];
    for (const m of mats) root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m));
    return root;
  };
  for (const lit of [true, false]) {
    const programs = (withExtras: boolean) => {
      const city = createCityLook(THREE, { size: 8 }), root = chunk(withExtras);
      city.dress(root, { lit, infer: true });
      const ms = root.children.map((o: any) => o.material);
      return { ms, keys: new Set(ms.map((m: any) => (m.customProgramCacheKey ? m.customProgramCacheKey() : cityProgramKey(m.userData.cityVariant)))) };
    };
    const off = programs(false), on = programs(true);
    assert.deepEqual([...on.keys].sort(), [...off.keys].sort(), `lit ${lit}: the same program keys with and without extras`);
    for (const m of on.ms) assert.ok(!cityProgramKey(m.userData.cityVariant).includes('grid:'), 'no grid in a program key');
    // With extras: three return materials (stock + two own) instead of one; the walls are untouched.
    assert.equal(new Set(off.ms.slice(3)).size, 1, 'without extras the returns share one material');
    assert.equal(new Set(on.ms.slice(3)).size, 3, 'with extras each grid is its own material instance');
    assert.ok(variantKey(on.ms[4].userData.cityVariant).endsWith('|grid:0.498|0.533'));
    const u = (m: any) => lit ? (() => { const s = { uniforms: {} as any, vertexShader: THREE.ShaderLib.lambert.vertexShader, fragmentShader: THREE.ShaderLib.lambert.fragmentShader }; m.onBeforeCompile(s, null); return s.uniforms; })() : m.uniforms;
    assert.deepEqual(u(on.ms[3]).cityGridBox.value, [WINDOW_GRID_BOX.x0, WINDOW_GRID_BOX.y0, WINDOW_GRID_BOX.x1, WINDOW_GRID_BOX.y1], 'the stock return keeps the constants');
    assert.ok(Math.abs(u(on.ms[4]).cityGridBox.value[2] - u(on.ms[4]).cityGridBox.value[0] - 0.498) < 1e-12, 'its own window');
    assert.deepEqual(u(on.ms[5]).cityGridFrame.value, [0.86, 0.85, 0.82], 'own box, stock frame');
    // The walls' material is the same variant (and so the same instance kind) with and without extras.
    assert.equal(variantKey(on.ms[0].userData.cityVariant), variantKey(off.ms[0].userData.cityVariant));
  }
});
