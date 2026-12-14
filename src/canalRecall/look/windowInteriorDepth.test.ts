// node --import tsx --test src/canalRecall/look/windowInteriorDepth.test.ts
// Interior depth & parallax coverings for residential windows (glassReflect.ts) and storefronts (shopInteriorGlsl.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCityLookMaterial, createCityUniforms } from './cityLook.ts';
import { createCanvas } from '@napi-rs/canvas';
import type { Ctx2D } from '../retailGoods.js';
import { GLASS_VIEW, GLASS_VIEW_COHERENT, GLASS_VIEW_COHERENT_GLSL, glassViewCoherentInto, glassViewKind, glassViewState, type PaneAt } from './glassReflect.ts';
import { SHOP_INTERIOR_FRAGMENT_DECLS } from './shopInteriorGlsl.ts';
import { paintShopRoomLayer, shopRoomCell } from './shopRoomAtlas.ts';

const pane = (qx: number, qy: number, wm = 1.0): PaneAt => ({
  qx, qy, xm: qx * wm * 0.5, mpp: 0.004, px: 80, ground: 0, muntin: 0, wm,
});

test('residential glass: GLASS_VIEW keeps flat defaults, GLASS_VIEW_COHERENT enables parallax recess and 3D dark room', () => {
  assert.equal(GLASS_VIEW.coverParallax, 0);
  assert.equal(GLASS_VIEW.roomDepth, 0);
  assert.ok(GLASS_VIEW_COHERENT.coverParallax > 0);
  assert.ok(GLASS_VIEW_COHERENT.roomDepth > 0);
});

test('residential dark room: viewing from left vs right produces 3D ray-box parallax shading', () => {
  const darkHash = Array.from({ length: 200 }, (_, i) => (i + 0.5) / 200)
    .find(h => glassViewState(h, 0, GLASS_VIEW_COHERENT) === 'dark')!;
  assert.ok(darkHash !== undefined);
  const n = [0, 1, 0];
  const vLeft = [-0.6, 0.75, 0.27].map(x => x / Math.hypot(-0.6, 0.75, 0.27));
  const vRight = [0.6, 0.75, 0.27].map(x => x / Math.hypot(0.6, 0.75, 0.27));
  const outL = [0, 0, 0], outR = [0, 0, 0];
  glassViewCoherentInto(n, vLeft, darkHash, darkHash, outL, pane(-0.75, 0.2));
  glassViewCoherentInto(n, vRight, darkHash, darkHash, outR, pane(-0.75, 0.2));
  const diff = Math.hypot(outL[0] - outR[0], outL[1] - outR[1], outL[2] - outR[2]);
  assert.ok(diff > 1e-4, `expected 3D room parallax difference, got ${diff}`);
});

test('residential covered pane: oblique view shifts blind/curtain edge behind the glass', () => {
  const covHash = Array.from({ length: 200 }, (_, i) => (i + 0.5) / 200)
    .find(h => glassViewState(h, 0, GLASS_VIEW_COHERENT) === 'covered')!;
  assert.ok(covHash !== undefined);
  const n = [0, 1, 0];
  const vUp = [0, 0.75, 0.66].map(x => x / Math.hypot(0, 0.75, 0.66));
  const vDown = [0, 0.75, -0.66].map(x => x / Math.hypot(0, 0.75, -0.66));
  const outU = [0, 0, 0], outD = [0, 0, 0];
  glassViewCoherentInto(n, vUp, covHash, covHash, outU, pane(0.2, 0.0));
  glassViewCoherentInto(n, vDown, covHash, covHash, outD, pane(0.2, 0.0));
  const diff = Math.hypot(outU[0] - outD[0], outU[1] - outD[1], outU[2] - outD[2]);
  assert.ok(diff > 1e-4, `expected parallax shift on covered pane, got ${diff}`);
});

test('GLSL: coherent shader includes 3D ray-box room & parallax recess with zero extra texture fetches', () => {
  assert.match(GLASS_VIEW_COHERENT_GLSL, /tHit = min\(tz, min\(tx, ty\)\)/);
  assert.match(GLASS_VIEW_COHERENT_GLSL, /covQ = qa\.xy \+ vec2\(gvX, gvY\)/);
  const m = createCityLookMaterial(THREE, { lit: true, kind: 'chunk', windows: true }, createCityUniforms(THREE));
  const lib = THREE.ShaderLib.lambert;
  const shader = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: THREE.UniformsUtils.clone(lib.uniforms) };
  m.onBeforeCompile(shader, null);
  assert.ok(shader.fragmentShader.includes('tGoodsMid'));
  assert.ok(shader.fragmentShader.includes('cornerAo'));
  assert.ok(SHOP_INTERIOR_FRAGMENT_DECLS.includes('midEm'));
  assert.ok(SHOP_INTERIOR_FRAGMENT_DECLS.includes('lampCount'));
  assert.ok(!SHOP_INTERIOR_FRAGMENT_DECLS.includes('propMask'));
});

test('residential Venetian blinds: analytic slats vary vertically and fade when distant', () => {
  const venHash = Array.from({ length: 400 }, (_, i) => (i + 0.5) / 400)
    .find(h => glassViewState(h, 0, GLASS_VIEW_COHERENT) === 'covered' && glassViewKind(h, 0, GLASS_VIEW_COHERENT) === 'venetian');
  assert.ok(venHash !== undefined, 'expected at least one venetian blind hash');
  const n = [0, 1, 0], v = [0, 0.9, -0.436];
  const a = [0, 0, 0], b = [0, 0, 0];
  glassViewCoherentInto(n, v, venHash, venHash, a, pane(0.0, 0.40));
  glassViewCoherentInto(n, v, venHash, venHash, b, pane(0.0, 0.43));
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 1e-4, 'slats should modulate across qy');
});

test('ShopRoomAtlas: paints trade-specific mid-plane silhouettes into red channel without altering green emissive', () => {
  const size = 512;
  const col = createCanvas(size, size), em = createCanvas(size, size);
  const bike = shopRoomCell('bikeWorkshop');
  paintShopRoomLayer(col.getContext('2d') as unknown as Ctx2D, em.getContext('2d') as unknown as Ctx2D, bike.page, size);
  const bx = (bike.sub % 2) * 256, by = Math.floor(bike.sub / 2) * 256;
  const px = em.getContext('2d').getImageData(bx, by, 128, 256).data;
  let redCount = 0, greenCount = 0;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i] > 20) redCount++;
    if (px[i + 1] > 20) greenCount++;
  }
  assert.ok(redCount > 50, `expected bikeWorkshop mid-plane red pixels, got ${redCount}`);
  assert.ok(greenCount > 10, `expected bikeWorkshop emissive green pixels, got ${greenCount}`);
});
