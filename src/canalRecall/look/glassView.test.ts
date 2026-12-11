// node --import tsx --test src/canalRecall/look/glassView.test.ts
// Glass with a view (lane glass-view-20261211, `?glassView=1`): off is the shipped text; on is its own pinned program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { cityProgramKey, createCityLookMaterial, createCityUniforms, glassViewOn, variantDefines, variantKey, type CityVariant } from './cityLook.ts';
import { GLASS_ENV_LINEAR, GLASS_REFLECT, GLASS_REFLECT_GLSL, GLASS_VIEW, GLASS_VIEW_GLSL, GLASS_VIEW_CURTAIN_LINEAR, GLASS_VIEW_INTERIOR_LINEAR, glassEnvInto, glassViewEnabled, glassViewInteriorInto, glassViewInto, glassViewR } from './glassReflect.ts';
import { WINDOW_SDF_GLSL, windowSdfGlsl } from './windowSdf.ts';

const compiled = (m: any) => {
  if (m.isShaderMaterial) return { vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, uniforms: m.uniforms };
  const lib = THREE.ShaderLib.lambert;
  const shader = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: THREE.UniformsUtils.clone(lib.uniforms) };
  m.onBeforeCompile(shader, null);
  return shader;
};
const withFlag = <T>(on: boolean | undefined, f: () => T): T => {
  const g = globalThis as any;
  const before = g.__canalRecallGlassView;
  if (on === undefined) delete g.__canalRecallGlassView; else g.__canalRecallGlassView = on;
  try { return f(); } finally { if (before === undefined) delete g.__canalRecallGlassView; else g.__canalRecallGlassView = before; }
};
/** Every variant shape the game builds (and some it does not), lit and unlit. */
const VARIANTS: CityVariant[] = [];
for (const lit of [true, false]) for (const kind of ['chunk', 'slot'] as const) for (const uv of ['uv', 'box'] as const) for (const windows of [false, true])
  for (const extra of [{}, { reflect: true }, { records: true }, { swap: true, farWindows: true, lodBias: true }, { highlight: true }, { dim: true }])
    VARIANTS.push({ lit, kind, uv, ...(windows ? { windows: true } : {}), ...extra });
const describe = (v: CityVariant) => {
  const m = createCityLookMaterial(THREE, v, createCityUniforms(THREE)), s = compiled(m);
  return { key: m.customProgramCacheKey?.() ?? `unlit|${variantKey(v)}`, vkey: variantKey(v), defines: JSON.stringify(m.defines), uniforms: Object.keys(s.uniforms).sort().join(','), vs: s.vertexShader, fs: s.fragmentShader };
};

test('flag: off by default in the lane; ?glassView=1, the global or GLASS_VIEW=1 turn it on', () => {
  withFlag(undefined, () => {
    assert.equal(glassViewEnabled(''), false);
    assert.equal(glassViewEnabled('?glassView=0'), false);
    assert.equal(glassViewEnabled('?cityLook=1&glassView=1'), true);
  });
  withFlag(true, () => assert.equal(glassViewEnabled(), true));
  withFlag(false, () => assert.equal(glassViewEnabled(), false));
});

test('flag off: shader text, program keys, defines and uniforms are the shipped ones', () => {
  // The window module's constant is the off text of the new function.
  assert.equal(windowSdfGlsl(false), WINDOW_SDF_GLSL);
  assert.doesNotMatch(WINDOW_SDF_GLSL, /cityGlassK|cityGlassOff/);
  withFlag(undefined, () => {
    for (const v of VARIANTS) {
      const off = describe(v), explicit = describe({ ...v, glassView: false });
      assert.deepEqual(off, explicit, `${variantKey(v)}: the unset flag is the off text`);
      assert.doesNotMatch(off.fs, /cityGlassView|cityGlassK|CITY_GLASS_VIEW|CITY_GLASS_DEBUG/, `${variantKey(v)}: no view code`);
      assert.doesNotMatch(off.key + off.vkey + off.defines, /gview|gdbg|GLASS_VIEW|GLASS_DEBUG/, `${variantKey(v)}: no view key or define`);
    }
    // Shipped key pins (the same as glassReflect.test.ts and cityLook.test.ts hold).
    assert.equal(cityProgramKey({ lit: true, kind: 'slot' }), 'city-look-v4|lit|slot');
    assert.equal(cityProgramKey({ lit: true, kind: 'chunk', windows: true, farWindows: true }), 'city-look-v4|lit|chunk|wsdf2|fwin');
  });
});

test('flag on: lit chunks with analytic windows and lit slot meshes take their own program; everything else is unchanged', () => {
  const on = (v: CityVariant) => withFlag(true, () => describe(v)), off = (v: CityVariant) => withFlag(undefined, () => describe(v));
  for (const v of VARIANTS) {
    const a = off(v), b = on(v), applies = withFlag(true, () => glassViewOn(v));
    assert.equal(applies, v.lit && !(v.records && v.kind === 'chunk') && !(v.reflect && v.kind === 'slot') && (v.kind === 'slot' || !!v.windows), `${variantKey(v)}: where it applies`);
    if (!applies) { assert.deepEqual(b, a, `${variantKey(v)}: untouched (unlit, records, tagged reflective glass, no analytic windows)`); continue; }
    assert.equal(b.key, `${a.key}|gview`, `${variantKey(v)}: one suffix on the shipped key`);
    assert.equal(b.vkey, `${a.vkey}|gview`);
    assert.deepEqual(JSON.parse(b.defines), { ...JSON.parse(a.defines), CITY_GLASS_VIEW: '' });
    assert.equal(b.uniforms, a.uniforms, 'no new uniform');
    assert.equal(b.vs, a.vs, 'the vertex stage is shared');
    assert.match(b.fs, /cityGlassView\(normalize\(\(vec4\(normal, 0\.0\) \* viewMatrix\)\.xyz\), normalize\(\(vec4\(vViewPosition, 0\.0\) \* viewMatrix\)\.xyz\), cityGlassId\) \* cityGlassK/);
    assert.match(b.fs, /diffuseColor\.rgb \*= 1\.0 - cityGlassK;/);
    // Arithmetic only: the view adds no texture fetch.
    const fetches = (s: string) => (s.match(/\btexture(Lod|Grad)?\(|\btexelFetch\(/g) ?? []).length;
    assert.equal(fetches(b.fs), fetches(a.fs), `${variantKey(v)}: no texture sample added`);
  }
  // Program count: the variants map one-to-one, so the set of programs is the same size on and off.
  const keys = (flag: boolean | undefined) => new Set(VARIANTS.filter(v => v.lit).map(v => withFlag(flag, () => cityProgramKey(v))));
  assert.equal(keys(true).size, keys(undefined).size);
});

test('flagged variant pins: the chunk program draws black glass and keeps its share; the slot program picks the stock glass layer', () => {
  withFlag(true, () => {
    const chunk = describe({ lit: true, kind: 'chunk', windows: true });
    assert.equal(chunk.key, 'city-look-v4|lit|chunk|wsdf2|gview');
    assert.match(chunk.fs, /vec3 gc = vec3\(0\.0\);/);
    assert.match(chunk.fs, /cityGlassK = mix\(cityGlassK, 1\.0, glass \* wk\);/);
    assert.match(chunk.fs, /cityGlassK = mix\(cityGlassK, \(1\.0 - clamp\(barMean, 0\.0, 1\.0\)\) \* \(1\.0 - bars\), pane \* wk\);/);
    assert.match(chunk.fs, /cityC \/= max\(1\.0 - cityGlassK, 1e-4\);/);
    assert.doesNotMatch(chunk.fs, /gc = min\(gc \* glassGain/, 'no longer scaled to the wall (glassGain)');
    const slot = describe({ lit: true, kind: 'slot' });
    assert.equal(slot.key, 'city-look-v4|lit|slot|gview');
    assert.match(slot.fs, /cityGlassK = vSlot\.w > 0\.5 && abs\(vLayer - slotBase - 5\.0\) < 0\.5 \? 1\.0 : 0\.0;/);
    assert.match(slot.fs, /uniform highp float slotBase;/);
    assert.equal(GLASS_VIEW_GLSL.split('vec3 cityGlassEnv(').length, 2, 'the view carries the env once');
    assert.ok(GLASS_REFLECT_GLSL.includes(GLASS_VIEW_GLSL.split('\nfloat cityGlassHash')[0].trim()), 'one env for landmark and ordinary glass');
  });
  assert.equal(windowSdfGlsl(true).length > WINDOW_SDF_GLSL.length, true);
});

test('the view (TS twin of cityGlassView): dark square-on, a mirror at a glancing angle, sky above, the row opposite at eye level', () => {
  const out = [0, 0, 0];
  const luma = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  assert.ok(Math.abs(glassViewR(1) - GLASS_VIEW.f0 * GLASS_VIEW.gain) < 1e-12, 'square on: R = f0 gain');
  assert.equal(glassViewR(0.05), GLASS_VIEW.rmax, 'glancing: the most it mirrors');
  // A wall facing north (n = +y), the eye level with the window and square on: interior plus a fifth of the row opposite.
  glassViewInto([0, 1, 0], [0, 1, 0], 0.5, out);
  const env = [0, 0, 0]; glassEnvInto(0, 1, 0, env);
  const R = glassViewR(1);
  const room = [0, 0, 0]; glassViewInteriorInto(0.5, room);
  out.forEach((c, k) => assert.ok(Math.abs(c - (room[k] * (1 - R) + env[k] * R)) < 1e-12));
  const level = luma(out);
  // An upper window seen from the street below: the eye ray goes up, the reflection is sky.
  const up = [0, Math.cos(0.5), -Math.sin(0.5)];
  glassViewInto([0, 1, 0], up, 0.5, out);
  assert.ok(luma(out) > level * 1.5, `upper window ${luma(out)} vs eye-level ${level}`);
  // The interior varies by window: a dark room (+-spread) or, on a share of windows, a pale curtain.
  const lo = [0, 0, 0], hi = [0, 0, 0], curtain = [0, 0, 0];
  glassViewInto([0, 1, 0], [0, 1, 0], 0.9, lo); glassViewInto([0, 1, 0], [0, 1, 0], 0.95, hi);
  assert.ok(luma(lo) < level * 1.5 && luma(hi) < level * 1.5, 'dark rooms stay dark');
  glassViewInto([0, 1, 0], [0, 1, 0], GLASS_VIEW.curtains / 2, curtain);
  assert.ok(luma(curtain) > 3 * luma(lo), `a curtained window ${luma(curtain)} reads pale against a dark room ${luma(lo)}`);
  // Glancing along the wall: the reflection takes rmax of the pixel, the room the rest.
  const graze = [Math.cos(0.03), Math.sin(0.03), 0.3].map((x, _, a) => x / Math.hypot(...a));
  glassViewInto([0, 1, 0], graze, 0.9, lo);
  const nv = graze[1], r = [-graze[0], 2 * nv - graze[1], -graze[2]], e = [0, 0, 0], I = [0, 0, 0];
  glassEnvInto(r[0], r[1], r[2], e); glassViewInteriorInto(0.9, I);
  lo.forEach((c, k) => assert.ok(Math.abs(c - (I[k] * (1 - GLASS_VIEW.rmax) + e[k] * GLASS_VIEW.rmax)) < 1e-9));
  // The GLSL carries the same constants.
  assert.match(GLASS_VIEW_GLSL, new RegExp(`\\(${GLASS_VIEW.f0} \\+ ${1 - GLASS_VIEW.f0} \\* pow\\(1\\.0 - nv, 5\\.0\\)\\) \\* ${GLASS_VIEW.gain}, ${GLASS_VIEW.rmax}\\)`));
  for (const c of [...GLASS_VIEW_INTERIOR_LINEAR, ...GLASS_VIEW_CURTAIN_LINEAR]) assert.ok(GLASS_VIEW_GLSL.includes(String(+c.toFixed(6))));
  assert.ok(GLASS_ENV_LINEAR.zenith && GLASS_REFLECT.skyline > 0);
});
