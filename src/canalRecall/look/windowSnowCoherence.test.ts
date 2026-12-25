// node --import tsx --test src/canalRecall/look/windowSnowCoherence.test.ts
// Regression tests for Pass 3 Lane J:
// - 394aed23: eliminate remaining window "snow" (0.7 m boundary hash flipping + vFacPos derivative precision + covering Nyquist AA)
// - e8ea4677, e2cd4551, 7185fcc1: per-house window coherence and gentler dark-room floor (no pitch-black holes)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCityLookMaterial, createCityUniforms } from './cityLook.ts';
import {
  GLASS_HOUSE_GRID_M,
  GLASS_VIEW_COHERENT,
  glassViewCoherentInto,
  glassViewCoverInto,
  glassViewKind,
  glassViewPick,
  glassViewState,
  type PaneAt,
} from './glassReflect.ts';

const fract = (x: number) => x - Math.floor(x);
const mod = (x: number, y: number) => x - y * Math.floor(x / y);
const cityGlassHash = (x: number, y: number, z: number) => fract(Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453);
const luma = (rgb: readonly number[]) => 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
const toSrgb = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);

const compileChunkFs = (): string => {
  const m = createCityLookMaterial(THREE, { lit: true, kind: 'chunk', windows: true }, createCityUniforms(THREE));
  const lib = THREE.ShaderLib.lambert;
  const shader = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: THREE.UniformsUtils.clone(lib.uniforms) };
  m.onBeforeCompile(shader, null);
  return shader.fragmentShader;
};

test('394aed23: chunk shader eliminates floor(cityW0 / 0.7) and uses camera-relative derivatives + exact UV-cell window identity', () => {
  const fs = compileChunkFs();
  assert.doesNotMatch(fs, /floor\(cityW0 \/ 0\.7\)/, 'must not hash jittery floor(cityW0 / 0.7)');
  assert.ok(fs.includes('vec3 cityLP = vFacPos, cityVP = -vViewPosition;'), 'uses camera-relative -vViewPosition for derivatives');
  assert.ok(fs.includes('vec3 cityLX = (vec4(dFdx(cityVP), 0.0) * viewMatrix).xyz'), 'transforms dFdx(-vViewPosition) to world space');
  assert.ok(fs.includes('cityGlassIdx = float(i);'), 'windowSdf records exact window index within cell');
  assert.ok(fs.includes(`floor(cityO.xy / ${GLASS_HOUSE_GRID_M.toFixed(2)} + vec2(0.317, 0.713))`), 'uses irrational sub-cell offset on cityWallCell');
  assert.ok(fs.includes('cityGlassId = cityGlassHash(vec3(floor(cityUv) + mod(cityWallCell, 256.0) * 19.0, cityGlassIdx + 1.0 + cityGround * 5.0));'));
});

test('394aed23: window center sitting dead on a 0.7 m boundary (z = 11.2 m = 16 * 0.7 m) has zero per-pixel hash snow', () => {
  // Simulate a 3rd-floor Leidsegracht window whose world center sits right on 0.7 m multiples:
  // x = -2415.0 (3450 * 0.7), y = 182.0 (260 * 0.7), z = 11.2 (16 * 0.7), wall origin O = (-2420.0, 182.0).
  const W0 = [-2415.0, 182.0, 11.2] as const;
  const O = [-2420.0, 182.0] as const;
  const oldIds = new Set<number>();
  const newIds = new Set<number>();
  const houseIds = new Set<number>();
  const cellBx = 2, cellBy = 3, winIdx = 0;

  // Sweep 64 pixels across the pane with realistic ±3 mm 2x2-quad float32 derivative jitter.
  for (let py = 0; py < 8; py++) {
    for (let px = 0; px < 8; px++) {
      const jitterX = (((px * 7 + py * 13) % 11) - 5) * 0.0006;
      const jitterY = (((px * 11 + py * 5) % 11) - 5) * 0.0006;
      const jitterZ = (((px * 3 + py * 17) % 11) - 5) * 0.0006;
      // Old formula: floor(cityW0 / 0.7) flips across the 0.7 m cliff -> salt-and-pepper snow!
      oldIds.add(cityGlassHash(Math.floor((W0[0] + jitterX) / 0.7), Math.floor((W0[1] + jitterY) / 0.7), Math.floor((W0[2] + jitterZ) / 0.7)));
      // New formula: camera-relative cityO (jitter <= 1 mm) + offset wallCell + exact UV cell (floor(cityUv), winIdx).
      const wx = Math.floor((O[0] + jitterX) / GLASS_HOUSE_GRID_M + 0.317);
      const wy = Math.floor((O[1] + jitterY) / GLASS_HOUSE_GRID_M + 0.713);
      const uvX = cellBx + 0.15 + 0.7 * (px / 7);
      const uvY = cellBy + 0.15 + 0.7 * (py / 7);
      const ground = (W0[2] + jitterZ) < 3.6 ? 1 : 0;
      newIds.add(cityGlassHash(Math.floor(uvX) + mod(wx, 256) * 19, Math.floor(uvY) + mod(wy, 256) * 19, winIdx + 1 + ground * 5));
      houseIds.add(cityGlassHash(wx, wy, 7));
    }
  }
  assert.ok(oldIds.size >= 4, `expected legacy floor(cityW0 / 0.7) to flip across boundary, got ${oldIds.size} unique hashes`);
  assert.equal(newIds.size, 1, 'new UV-cell cityGlassId must be strictly constant across the entire window pane');
  assert.equal(houseIds.size, 1, 'offset cityWallCell house hash must be strictly constant across the entire window pane');
});

test('394aed23: Venetian blinds and drawn curtains have zero Nyquist aliasing at mid/far distances', () => {
  const hs = Array.from({ length: 500 }, (_, i) => (i + 0.5) / 500);
  const venHash = hs.find(h => glassViewState(h, 0, GLASS_VIEW_COHERENT) === 'covered' && glassViewKind(h, 0, GLASS_VIEW_COHERENT) === 'venetian')!;
  const curHash = hs.find(h => glassViewState(h, 0, GLASS_VIEW_COHERENT) === 'covered' && glassViewKind(h, 0, GLASS_VIEW_COHERENT) === 'curtain')!;
  assert.ok(venHash !== undefined && curHash !== undefined);
  const behind = [0.16, 0.16, 0.17];

  // Venetian blind at mpp = 0.014 m/px (a short 0.7 m upper-storey window at ~1.8 px/slat):
  // slat modulation must already be smoothly attenuated to avoid horizontal moire.
  const venLumas: number[] = [];
  for (let qy = 0.2; qy <= 0.6; qy += 0.015) {
    const o = [0, 0, 0];
    const at: PaneAt = { qx: 0, qy, xm: 0, mpp: 0.014, px: 50, ground: 0, muntin: 0, wm: 0.9 };
    glassViewCoverInto(venHash, at, behind, 0.2, o, GLASS_VIEW_COHERENT);
    venLumas.push(luma(o));
  }
  const venSpread = Math.max(...venLumas) - Math.min(...venLumas);
  assert.ok(venSpread < 0.005, `Venetian slats at mpp=0.014 must be alias-free, got spread=${venSpread}`);

  // Drawn curtain at the 1.37x harmonic's Nyquist limit (mpp = 0.35 * pitch):
  // fold oscillation must be completely attenuated to 0.
  const pitch = GLASS_VIEW_COHERENT.foldPitch[0] + (GLASS_VIEW_COHERENT.foldPitch[1] - GLASS_VIEW_COHERENT.foldPitch[0]) * fract(curHash * 17.1);
  const curLumas: number[] = [];
  for (let xm = -0.3; xm <= 0.3; xm += 0.015) {
    const o = [0, 0, 0];
    const at: PaneAt = { qx: 0.85, qy: 0, xm, mpp: 0.35 * pitch, px: 40, ground: 0, muntin: 0, wm: 1.0 };
    glassViewCoverInto(curHash, at, behind, 0.2, o, GLASS_VIEW_COHERENT);
    curLumas.push(luma(o));
  }
  const curSpread = Math.max(...curLumas) - Math.min(...curLumas);
  assert.ok(curSpread < 1e-6, `Curtain folds at 1.37x Nyquist (mpp=0.35*pitch) must be flat, got spread=${curSpread}`);
});

test('e8ea4677, e2cd4551, 7185fcc1: adjacent windows on one house stay within calm luminance bounds without pitch-black holes', () => {
  const n = [0, 1, 0];
  const v = [0, 0.92, -0.39].map(x => x / Math.hypot(0, 0.92, -0.39));
  const at: PaneAt = { qx: 0, qy: 0.1, xm: 0, mpp: 0.006, px: 70, ground: 0, muntin: 2, wm: 1.0 };
  const hashes = Array.from({ length: 300 }, (_, i) => fract(Math.sin((i + 1) * 73.13) * 43758.5453));

  // 1. Tighter per-house coherence: >= 88% of windows on a house share the house's state.
  let sameState = 0, total = 0;
  for (const house of hashes.slice(0, 80)) {
    const hs = glassViewState(house, 0, GLASS_VIEW_COHERENT);
    for (const w of hashes.slice(80, 120)) {
      total++;
      if (glassViewState(glassViewPick(house, w, GLASS_VIEW_COHERENT), 0, GLASS_VIEW_COHERENT) === hs) sameState++;
    }
  }
  assert.ok(sameState / total >= 0.88, `expected >= 88% per-house state coherence, got ${(100 * sameState / total).toFixed(1)}%`);

  // 2. No pitch-black upper-window holes and calm max/min sRGB luminance spread across all states on a house.
  const stateLumas: Record<'dark' | 'reflect' | 'covered', number[]> = { dark: [], reflect: [], covered: [] };
  const o = [0, 0, 0];
  for (const h of hashes) {
    const st = glassViewState(h, 0, GLASS_VIEW_COHERENT);
    glassViewCoherentInto(n, v, h, h, o, at);
    stateLumas[st].push(toSrgb(luma(o)));
  }
  const minDark = Math.min(...stateLumas.dark);
  const maxCovered = Math.max(...stateLumas.covered);
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

  assert.ok(minDark >= 0.24, `close-up dark window must not read as a pitch-black hole (min sRGB=${minDark.toFixed(3)})`);
  assert.ok(maxCovered / minDark < 2.5, `max/min sRGB contrast across states on one house should stay calm (${maxCovered.toFixed(3)} / ${minDark.toFixed(3)} = ${(maxCovered / minDark).toFixed(2)})`);
  // States still separate cleanly so facades keep realistic variety.
  assert.ok(mean(stateLumas.dark) < mean(stateLumas.reflect) - 0.05, 'dark rooms stay noticeably darker than reflecting glass');
  assert.ok(mean(stateLumas.reflect) < mean(stateLumas.covered) - 0.04, 'covered windows stay noticeably lighter than reflecting glass');
});
