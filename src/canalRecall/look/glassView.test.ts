// node --import tsx --test src/canalRecall/look/glassView.test.ts
// Glass with a view (lane glass-view-20261211, `?glassView=1`): off is the shipped text; on is its own pinned program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { cityProgramKey, createCityLookMaterial, createCityUniforms, glassViewOn, variantDefines, variantKey, type CityVariant } from './cityLook.ts';
import { GLASS_ENV_LINEAR, GLASS_REFLECT, GLASS_REFLECT_GLSL, GLASS_VIEW, GLASS_VIEW_GLSL, GLASS_VIEW_CURTAIN_LINEAR, GLASS_VIEW_INTERIOR_LINEAR, PANE_NONE, glassEnvInto, glassViewEnabled, glassViewInteriorInto, glassViewInto, glassViewLift, glassViewR, glassViewTilt, type PaneAt } from './glassReflect.ts';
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
    assert.match(b.fs, /cityGlassView\(normalize\(\(vec4\(normal, 0\.0\) \* viewMatrix\)\.xyz\), normalize\(\(vec4\(vViewPosition, 0\.0\) \* viewMatrix\)\.xyz\), cityGlassId, cityQa, cityGlassPx, cityGround\) \* cityGlassK/);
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
    assert.match(chunk.fs, /cityGlassOff = vec4\(\(vec2\(0\.5 \* \(px0 \+ px1\), 0\.5 \* \(py0 \+ py1\)\) - p\) \/ cell, 0\.5 \* vec2\(px1 - px0, py1 - py0\) \/ cell\); cityGlassPx = \(px1 - px0\) \/ fpx\.x;/);
    assert.match(chunk.fs, /cityGround = cityW0\.z < 3\.6 \? 1\.0 : 0\.0;/);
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

test('the view (TS twin of cityGlassView): a dark room, a mirror at a glancing angle, sky above, never a flat pane', () => {
  const out = [0, 0, 0];
  const luma = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const toSrgb = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
  assert.ok(Math.abs(glassViewR(1) - GLASS_VIEW.f0 * GLASS_VIEW.gain) < 1e-12, 'square on: R = f0 gain');
  assert.equal(glassViewR(0), 1, 'glancing: a mirror (no cap)');
  // A dark room: sRGB luma 0.10-0.16 (the panoramas' rooms), +-spread by window.
  const room = [0, 0, 0];
  for (const h of [0.93, 0.97]) { glassViewInteriorInto(h, room); const l = toSrgb(luma(room)); assert.ok(l > 0.09 && l < 0.17, `room luma ${l}`); }
  // The tilt: a pane's normal leans at most tilt, differently by hash.
  const t1 = glassViewTilt([0, 1, 0], 0.11), t2 = glassViewTilt([0, 1, 0], 0.61);
  assert.ok(Math.acos(t1[1]) <= Math.SQRT2 * GLASS_VIEW.tilt + 1e-9 && Math.hypot(t1[0] - t2[0], t1[2] - t2[2]) > 1e-4);
  // The twin above the raised skyline: room (1 - R) + env(r) (1 + ramp q.y) R with the tilted normal.
  const at: PaneAt = { qx: 0.2, qy: 0.5, xm: 0.1, mpp: 0.01, px: 80, ground: 0 }, h = 0.95, vu = [0, Math.cos(0.7), -Math.sin(0.7)];
  glassViewInto([0, 1, 0], vu, h, out, at);
  const n = glassViewTilt([0, 1, 0], h), nv = n[1] * vu[1] + n[2] * vu[2], env = [0, 0, 0], I = [0, 0, 0], R = glassViewR(nv);
  assert.ok(2 * nv * n[2] - vu[2] - glassViewLift(h) > 0.05, 'this ray clears the row opposite');
  glassEnvInto(2 * nv * n[0] - vu[0], 2 * nv * n[1] - vu[1], 2 * nv * n[2] - vu[2] - glassViewLift(h), env); glassViewInteriorInto(h, I, at);
  out.forEach((c, k) => assert.ok(Math.abs(c - (I[k] * (1 - R) + env[k] * (1 + GLASS_VIEW.ramp * at.qy) * R)) < 1e-12));
  // Below the skyline the pane mirrors the row opposite: darker than the env's flat facade and varying across the pane.
  const rowL: number[] = [];
  for (let a = -0.3; a <= 0.3; a += 0.01) { const vv = [Math.sin(a), Math.cos(a), 0]; glassViewInto([0, 1, 0], vv, h, out); rowL.push(luma(out)); }
  assert.ok(Math.max(...rowL) / Math.min(...rowL) > 1.3, `row reflection varies ${Math.min(...rowL)}..${Math.max(...rowL)}`);
  // An upper window seen from the street below mirrors the sky, far brighter than the room.
  const up = [0, Math.cos(0.5), -Math.sin(0.5)];
  glassViewInto([0, 1, 0], up, h, out);
  assert.ok(luma(out) > 3 * luma(room), `upper window ${luma(out)} vs room ${luma(room)}`);
  // Never flat: head brighter than foot by the ramp, on the same window.
  const head = [0, 0, 0], foot = [0, 0, 0];
  glassViewInto([0, 1, 0], up, h, head, { ...PANE_NONE, qy: 0.9 }); glassViewInto([0, 1, 0], up, h, foot, { ...PANE_NONE, qy: -0.9 });
  assert.ok(luma(head) > 1.25 * luma(foot), `ramp ${luma(head)} / ${luma(foot)}`);
  // Curtains: the share by storey; a curtain sits at sRGB ~0.42 (1.0-1.3 x the brick in the panoramas), folds +-foldAmp, the head shaded; fades when small.
  const share = (ground: number) => { let c = 0; const N = 4000; for (let k = 0; k < N; k++) { const x = (k + 0.5) / N; if ((x * 3.71) % 1 < (ground ? GLASS_VIEW.curtainsGround : GLASS_VIEW.curtainsUpper)) c++; } return c / N; };
  assert.ok(Math.abs(share(1) - GLASS_VIEW.curtainsGround) < 0.05 && Math.abs(share(0) - GLASS_VIEW.curtainsUpper) < 0.05);
  assert.ok(Math.abs(toSrgb(luma(GLASS_VIEW_CURTAIN_LINEAR)) - 0.42) < 0.04);
  let closed = -1;
  for (let k = 0; k < 1000 && closed < 0; k++) { const x = k / 1000; if ((x * 3.71) % 1 < GLASS_VIEW.curtainsGround && (x * 5.31) % 1 > 0.7) closed = x; }
  const g: PaneAt = { qx: 0, qy: 0, xm: 0, mpp: 0.005, px: 100, ground: 1 };
  const lums: number[] = [];
  for (let xm = 0; xm < 0.3; xm += 0.005) { glassViewInteriorInto(closed, room, { ...g, xm }); lums.push(luma(room)); }
  const lo = Math.min(...lums), hi = Math.max(...lums);
  assert.ok(hi / lo > 1.18 && hi / lo < 1.3, `folds ${hi / lo}`);
  glassViewInteriorInto(closed, room, { ...g, qy: 0.9 }); const top = luma(room);
  glassViewInteriorInto(closed, room, { ...g, qy: 0.0 });
  assert.ok(top < 0.8 * luma(room), 'shade under the head');
  glassViewInteriorInto(closed, room, { ...g, px: 6 }); const dark = [0, 0, 0]; glassViewInteriorInto(closed, dark, { ...g, ground: 0, px: 6 });
  assert.ok(Math.abs(luma(room) - luma(dark)) < 1e-12, 'under ~12 px the curtain fades to the room');
  // The GLSL carries the same constants.
  assert.match(GLASS_VIEW_GLSL, new RegExp(`\\(${GLASS_VIEW.f0} \\+ ${1 - GLASS_VIEW.f0} \\* pow\\(1\\.0 - nv, 5\\.0\\)\\) \\* ${Number.isInteger(GLASS_VIEW.gain) ? GLASS_VIEW.gain.toFixed(1) : GLASS_VIEW.gain}, 1\\.0\\)`));
  for (const c of [...GLASS_VIEW_INTERIOR_LINEAR, ...GLASS_VIEW_CURTAIN_LINEAR]) assert.ok(GLASS_VIEW_GLSL.includes(String(+c.toFixed(6))));
  for (const k of ['ramp', 'tilt', 'curtainsGround', 'curtainsUpper', 'foldAmp', 'head'] as const) assert.ok(GLASS_VIEW_GLSL.includes(String(GLASS_VIEW[k])), k);
  assert.ok(GLASS_ENV_LINEAR.zenith && GLASS_REFLECT.skyline > 0);
});
