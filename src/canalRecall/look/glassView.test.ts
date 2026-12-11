// node --import tsx --test src/canalRecall/look/glassView.test.ts
// Glass with a view (lane glass-view-20261211, `?glassView=1`): off is the shipped text; on is its own pinned program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { cityProgramKey, createCityLookMaterial, createCityUniforms, glassViewOn, variantDefines, variantKey, type CityVariant } from './cityLook.ts';
import { GLASS_ENV_LINEAR, GLASS_REFLECT, GLASS_REFLECT_GLSL, GLASS_VIEW, GLASS_VIEW_GLSL, GLASS_VIEW_CURTAIN_LINEAR, GLASS_VIEW_INTERIOR_LINEAR, PANE_NONE, glassViewCurtainInto, glassViewEnabled, glassViewInteriorInto, glassViewInto, glassViewR, glassViewState, glassViewTilt, type PaneAt } from './glassReflect.ts';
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

test('the view (TS twin of cityGlassView): three states by window, bright like the photo, never a flat pane', () => {
  const luma = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const toSrgb = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
  assert.ok(Math.abs(glassViewR(1) - GLASS_VIEW.f0 * GLASS_VIEW.gain) < 1e-12, 'square on: R = f0 gain');
  assert.equal(glassViewR(0), 1, 'glancing: a mirror (no cap)');
  // Shares: curtain / dark / reflect by storey, as counted in the panoramas.
  const share = (ground: number) => { const c = { curtain: 0, dark: 0, reflect: 0 }; const N = 20000; for (let k = 0; k < N; k++) c[glassViewState((k + 0.5) / N, ground)]++; return { curtain: c.curtain / N, dark: c.dark / N, reflect: c.reflect / N }; };
  for (const g of [0, 1]) { const s = share(g), cs = g ? GLASS_VIEW.curtainsGround : GLASS_VIEW.curtainsUpper; assert.ok(Math.abs(s.curtain - cs) < 0.06 && Math.abs(s.dark - GLASS_VIEW.dark) < 0.06, JSON.stringify(s)); }
  // The dark room is neutral-cool, not brown: blue at least red.
  const room = [0, 0, 0]; glassViewInteriorInto(0.5, room);
  assert.ok(room[2] >= room[0] && toSrgb(luma(room)) < 0.17, 'neutral-cool dark room');
  // Hashes of each state.
  const of = (st: string, g = 0) => { for (let k = 1; k < 1000; k++) if (glassViewState(k / 1000, g) === st) return k / 1000; throw new Error(st); };
  const hR = of('reflect'), hD = of('dark'), hC = of('curtain');
  // A wall facing north (+y), the eye level and square on: the reflection state mirrors at least reflMin of its view,
  // so it is far brighter than the dark state, which shows the room under bare Fresnel.
  const flat = [0, 1, 0], a = [0, 0, 0], b = [0, 0, 0];
  glassViewInto(flat, flat, hR, a); glassViewInto(flat, flat, hD, b);
  assert.ok(luma(a) > 2 * luma(b), `reflect ${luma(a)} vs dark ${luma(b)}`);
  // Never flat: the ramp brightens the reflection toward the head.
  const up = [0, Math.cos(0.5), -Math.sin(0.5)], head = [0, 0, 0], foot = [0, 0, 0];
  glassViewInto(flat, up, hR, head, { ...PANE_NONE, qy: 0.9 }); glassViewInto(flat, up, hR, foot, { ...PANE_NONE, qy: -0.9 });
  assert.ok(luma(head) > 1.2 * luma(foot), `ramp ${luma(head)} / ${luma(foot)}`);
  // The row opposite: below the raised skyline the reflection varies across the view.
  const rowL: number[] = [];
  for (let t = -0.3; t <= 0.3; t += 0.01) { glassViewInto(flat, [Math.sin(t), Math.cos(t), 0], hR, a); rowL.push(luma(a)); }
  assert.ok(Math.max(...rowL) / Math.min(...rowL) > 1.3, `row reflection varies ${Math.min(...rowL)}..${Math.max(...rowL)}`);
  // Neighbours differ: the same view through two reflection-state windows.
  let diff = 0, prev = -1;
  for (let k = 0; k < 200; k++) { const h = k / 200; if (glassViewState(h, 0) !== 'reflect') continue; glassViewInto(flat, up, h, a); if (prev >= 0 && Math.abs(luma(a) - prev) > 0.002) diff++; prev = luma(a); }
  assert.ok(diff > 50, `neighbours differ (${diff})`);
  // Curtains: off-white, faint folds (no card stripes), a blind's hem soft; small panes lose the curtain.
  assert.ok(toSrgb(luma(GLASS_VIEW_CURTAIN_LINEAR)) > 0.65, 'off-white curtain');
  const C = [0, 0, 0], at: PaneAt = { qx: 0, qy: 0, xm: 0, mpp: 0.004, px: 100, ground: 0 };
  let closed = -1, blind = -1;
  for (let k = 0; k < 1000; k++) { const h = k / 1000; if (glassViewState(h, 1) !== 'curtain') continue; const s = (h * 5.31) % 1; if (s > 0.7 && closed < 0) closed = h; if (s > 0.36 && s < 0.64 && blind < 0) blind = h; }
  const ls: number[] = [];
  for (let xm = 0; xm < 0.4; xm += 0.004) { glassViewCurtainInto(closed, { ...at, xm }, C); ls.push(luma(C)); }
  const r = Math.max(...ls) / Math.min(...ls);
  assert.ok(r > 1.05 && r < 1.25, `faint folds ${r}`);
  const hem = -0.3 + 0.8 * ((blind * 9.7) % 1), cov: number[] = [];
  for (let d = -0.2; d <= 0.2; d += 0.02) cov.push(glassViewCurtainInto(blind, { ...at, qy: hem + d }, C));
  assert.ok(cov[0] < 0.01 && cov[cov.length - 1] > 0.99 && cov.some(c => c > 0.2 && c < 0.8), 'a blind ends in a soft hem');
  assert.equal(glassViewCurtainInto(closed, { ...at, px: 6 }, C), 0, 'under ~12 px the curtain fades out');
  // The GLSL carries the same constants.
  for (const c of [...GLASS_VIEW_INTERIOR_LINEAR, ...GLASS_VIEW_CURTAIN_LINEAR]) assert.ok(GLASS_VIEW_GLSL.includes(String(+c.toFixed(6))));
  for (const k of ['ramp', 'tilt', 'curtainsGround', 'curtainsUpper', 'dark', 'reflMin', 'reflVar', 'foldAmp', 'head', 'hemShade', 'rowLo', 'rowAmp'] as const) assert.ok(GLASS_VIEW_GLSL.includes(Number.isInteger(GLASS_VIEW[k]) ? (GLASS_VIEW[k] as number).toFixed(1) : String(GLASS_VIEW[k])), k);
  assert.ok(GLASS_ENV_LINEAR.zenith && GLASS_REFLECT.skyline > 0);
});
