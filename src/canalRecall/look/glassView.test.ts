// node --import tsx --test src/canalRecall/look/glassView.test.ts
// Glass with a view (lane glass-view-20261211, `?glassView=1`): off is the shipped text; on is its own pinned program.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { cityProgramKey, createCityLookMaterial, createCityUniforms, glassViewOn, variantDefines, variantKey, type CityVariant } from './cityLook.ts';
import { GLASS_VIEW_DEFAULT, GLASS_ENV_LINEAR, GLASS_REFLECT, GLASS_REFLECT_GLSL, GLASS_VIEW, GLASS_VIEW_GLSL, GLASS_VIEW_CURTAIN_LINEAR, GLASS_VIEW_INTERIOR_LINEAR, GLASS_VIEW_NET_LINEAR, GLASS_VIEW_ROLLER_LINEAR, PANE_NONE, glassViewCoverInto, glassViewEnabled, glassViewEnvInto, glassViewInteriorInto, glassViewInto, glassViewKind, glassViewR, glassViewState, glassViewTilt, type PaneAt } from './glassReflect.ts';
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

test('flag: on by default since 2026-12-12 (owner approved); ?glassView=0, the global or GLASS_VIEW=0 turn it off', () => {
  assert.equal(GLASS_VIEW_DEFAULT, true);
  withFlag(undefined, () => {
    assert.equal(glassViewEnabled(''), true);
    assert.equal(glassViewEnabled('?cityLook=1'), true);
    assert.equal(glassViewEnabled('?glassView=0'), false);
    assert.equal(glassViewEnabled('?cityLook=1&glassView=1'), true);
    // No page (Node): the env decides, on unless GLASS_VIEW=0.
    const env = process.env.GLASS_VIEW;
    try {
      delete process.env.GLASS_VIEW; assert.equal(glassViewEnabled(), true);
      process.env.GLASS_VIEW = '0'; assert.equal(glassViewEnabled(), false);
      process.env.GLASS_VIEW = '1'; assert.equal(glassViewEnabled(), true);
    } finally { if (env === undefined) delete process.env.GLASS_VIEW; else process.env.GLASS_VIEW = env; }
  });
  withFlag(true, () => assert.equal(glassViewEnabled(), true));
  withFlag(false, () => assert.equal(glassViewEnabled(), false));
});

test('default: the unset flag draws the view (the same programs as the flag on)', () => {
  for (const v of VARIANTS) assert.deepEqual(withFlag(undefined, () => describe(v)), withFlag(true, () => describe(v)), variantKey(v));
  withFlag(undefined, () => {
    assert.equal(cityProgramKey({ lit: true, kind: 'slot' }), 'city-look-v4|lit|slot|gview');
    assert.equal(cityProgramKey({ lit: true, kind: 'chunk', windows: true, farWindows: true }), 'city-look-v4|lit|chunk|wsdf2|inset|fwin|gview');
    // Where the view does not apply (unlit, no analytic windows, records, tagged reflective glass), the shipped key.
    assert.equal(cityProgramKey({ lit: true, kind: 'chunk' }), 'city-look-v4|lit|chunk');
  });
});

test('flag off (global false): shader text, program keys, defines and uniforms are the shipped ones', () => {
  // The window module's constant is the off text of the new function.
  assert.equal(windowSdfGlsl(false), WINDOW_SDF_GLSL);
  assert.doesNotMatch(WINDOW_SDF_GLSL, /cityGlassK|cityGlassOff/);
  withFlag(false, () => {
    for (const v of VARIANTS) {
      const off = describe(v), explicit = describe({ ...v, glassView: false });
      assert.deepEqual(off, explicit, `${variantKey(v)}: the page flag off is the off text`);
      assert.doesNotMatch(off.fs, /cityGlassView|cityGlassK|CITY_GLASS_VIEW|CITY_GLASS_DEBUG/, `${variantKey(v)}: no view code`);
      assert.doesNotMatch(off.key + off.vkey + off.defines, /gview|gdbg|GLASS_VIEW|GLASS_DEBUG/, `${variantKey(v)}: no view key or define`);
    }
    // Shipped key pins (the same as glassReflect.test.ts and cityLook.test.ts hold).
    assert.equal(cityProgramKey({ lit: true, kind: 'slot' }), 'city-look-v4|lit|slot');
    assert.equal(cityProgramKey({ lit: true, kind: 'chunk', windows: true, farWindows: true }), 'city-look-v4|lit|chunk|wsdf2|inset|fwin');
  });
});

test('flag on: lit chunks with analytic windows and lit slot meshes take their own program; everything else is unchanged', () => {
  const on = (v: CityVariant) => withFlag(true, () => describe(v)), off = (v: CityVariant) => withFlag(false, () => describe(v));
  for (const v of VARIANTS) {
    const a = off(v), b = on(v), applies = withFlag(true, () => glassViewOn(v));
    assert.equal(applies, v.lit && !(v.records && v.kind === 'chunk') && !(v.reflect && v.kind === 'slot') && (v.kind === 'slot' || !!v.windows), `${variantKey(v)}: where it applies`);
    if (!applies) { assert.deepEqual(b, a, `${variantKey(v)}: untouched (unlit, records, tagged reflective glass, no analytic windows)`); continue; }
    assert.equal(b.key, `${a.key}|gview`, `${variantKey(v)}: one suffix on the shipped key`);
    assert.equal(b.vkey, `${a.vkey}|gview`);
    assert.deepEqual(JSON.parse(b.defines), { ...JSON.parse(a.defines), CITY_GLASS_VIEW: '', ...(v.kind === 'slot' ? { CITY_PANES: '' } : {}) }); // CITY_PANES: a model's own panes (landmarks/modelPanes.ts)
    assert.equal(b.uniforms, a.uniforms, 'no new uniform');
    assert.equal(b.vs, a.vs, 'the vertex stage is shared');
    assert.match(b.fs, /cityGlassView\(normalize\(\(vec4\(normal, 0\.0\) \* viewMatrix\)\.xyz\), normalize\(\(vec4\(vViewPosition, 0\.0\) \* viewMatrix\)\.xyz\), cityGlassId, (cityGlassHouse, cityGlassPaneM, )?cityQa, cityGlassPx, cityGround, cityGlassMuntin\) \* cityGlassK/);
    assert.match(b.fs, /diffuseColor\.rgb \*= 1\.0 - cityGlassK;/);
    // Arithmetic only: the view adds no texture fetch of its own.
    // The one exception is the pictures in the living rooms (homeArt.ts), sampled on a picture's own pixels.
    const fetches = (s: string) => (s.replace('textureGrad(homeArt,', '').match(/\btexture(Lod|Grad)?\(|\btexelFetch\(/g) ?? []).length;
    assert.equal(fetches(b.fs), fetches(a.fs), `${variantKey(v)}: no texture sample added`);
  }
  // Program count: the variants map one-to-one, so the set of programs is the same size on and off.
  const keys = (flag: boolean | undefined) => new Set(VARIANTS.filter(v => v.lit).map(v => withFlag(flag, () => cityProgramKey(v))));
  assert.equal(keys(true).size, keys(false).size);
  assert.equal(keys(undefined).size, keys(false).size);
});

test('flagged variant pins: the chunk program draws black glass and keeps its share; the slot program picks the stock glass layer', () => {
  withFlag(true, () => {
    const chunk = describe({ lit: true, kind: 'chunk', windows: true });
    assert.equal(chunk.key, 'city-look-v4|lit|chunk|wsdf2|inset|gview');
    assert.match(chunk.fs, /vec3 gc = vec3\(0\.0\);/);
    // The view's share of the glass; the window recess (look/windowRecess.ts) shades it at the head, jambs and bars.
    assert.match(chunk.fs, /cityGlassK = mix\(cityGlassK, (1\.0|recessShade), glass \* wk\);/);
    assert.match(chunk.fs, /cityGlassK = mix\(cityGlassK, \(1\.0 - clamp\(barMean, 0\.0, 1\.0\)\) \* \(1\.0 - bars\), pane \* wk\);/);
    assert.match(chunk.fs, /cityC \/= max\(1\.0 - cityGlassK, 1e-4\);/);
    assert.match(chunk.fs, /cityGlassOff = vec4\(\(vec2\(0\.5 \* \(px0 \+ px1\), 0\.5 \* \(py0 \+ py1\)\) - p\) \/ cell, 0\.5 \* vec2\(px1 - px0, py1 - py0\) \/ cell\); cityGlassPx = \(px1 - px0\) \/ fpx\.x;/);
    assert.match(chunk.fs, /cityGround = cityW0\.z < 3\.6 \? 1\.0 : 0\.0;/);
    // Screen derivatives only in uniform control flow: none inside the glass branch (undefined by spec there; it
    // happened to work on Metal). The branch is matched to its closing brace.
    for (const fs of [chunk.fs, describe({ lit: true, kind: 'slot' }).fs]) {
      const at = fs.indexOf('if (cityGlassK > 0.0) {');
      assert.ok(at >= 0, 'the glass branch');
      let depth = 0, end = at;
      for (let i = fs.indexOf('{', at); i < fs.length; i++) { if (fs[i] === '{') depth++; else if (fs[i] === '}' && --depth === 0) { end = i; break; } }
      assert.doesNotMatch(fs.slice(at, end), /\b(dFdx|dFdy|fwidth)\b/, 'no derivative inside the glass branch');
    }
    assert.match(chunk.fs, /vec3 cityLP = vFacPos, cityVP = -vViewPosition;\nvec3 cityLX = \(vec4\(dFdx\(cityVP\), 0\.0\) \* viewMatrix\)\.xyz, cityLY = \(vec4\(dFdy\(cityVP\), 0\.0\) \* viewMatrix\)\.xyz;\nvec2 cityUX = dFdx\(cityUv\), cityUY = dFdy\(cityUv\);\n#endif\n(?:#ifdef CITY_PANES\nfloat cityPaneStep = .*\n#endif\n)?if \(cityGlassK > 0\.0\) \{/);
    assert.doesNotMatch(chunk.fs, /gc = min\(gc \* glassGain/, 'no longer scaled to the wall (glassGain)');
    const slot = describe({ lit: true, kind: 'slot' });
    assert.equal(slot.key, 'city-look-v4|lit|slot|gview');
    assert.match(slot.fs, /cityGlassK = vSlot\.w > 0\.5 && abs\(vLayer - slotBase - 5\.0\) < 0\.5 \? 1\.0 : vSlot\.w > 0\.5 && abs\(vLayer - slotBase - \d+\.0\) < 0\.5 \? 0\.75 : 0\.0;/);
    assert.match(slot.fs, /uniform highp float slotBase;/);
    assert.doesNotMatch(GLASS_VIEW_GLSL, /cityGlassEnv\b|cloud/, 'the view draws its sky without the env clouds (four sines a fragment)');
    assert.match(GLASS_REFLECT_GLSL, /vec3 cityGlassEnv\(vec3 r\)/, 'the landmark glass keeps its env');
    assert.ok(GLASS_REFLECT_GLSL.includes(GLASS_VIEW_GLSL.split('\nfloat cityGlassHash')[0].trim()), 'one env for landmark and ordinary glass');
  });
  assert.equal(windowSdfGlsl(true).length > WINDOW_SDF_GLSL.length, true);
});

test('the view (TS twin of cityGlassView): three states, covered panes of three kinds, bright like the photo, never a flat pane', () => {
  const luma = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const toSrgb = (x: number) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
  assert.ok(Math.abs(glassViewR(1) - GLASS_VIEW.f0 * GLASS_VIEW.gain) < 1e-12, 'square on: R = f0 gain');
  assert.equal(glassViewR(0), 1, 'glancing: a mirror (no cap)');
  const N = 20000, hs = Array.from({ length: N }, (_, k) => (k + 0.5) / N);
  // State shares by storey; covered kinds by muntin (plain: mostly roller blinds; sash: mostly nets).
  for (const g of [0, 1]) {
    const c = { covered: 0, dark: 0, reflect: 0 }; for (const h of hs) c[glassViewState(h, g)]++;
    const cs = g ? GLASS_VIEW.coveredGround : GLASS_VIEW.coveredUpper;
    assert.ok(Math.abs(c.covered / N - cs) < 0.06 && Math.abs(c.dark / N - GLASS_VIEW.dark) < 0.06, JSON.stringify(c));
  }
  const kinds = (m: number) => { const c = { roller: 0, net: 0, curtain: 0, venetian: 0 }; for (const h of hs) c[glassViewKind(h, m)]++; return c; };
  const kp = kinds(0), km = kinds(2);
  assert.ok(kp.roller > kp.net && kp.net > kp.curtain && km.net > km.roller && km.curtain < N / 4, JSON.stringify({ kp, km }));
  // The dark room is neutral-cool, not brown.
  const room = [0, 0, 0]; glassViewInteriorInto(0.5, room);
  assert.ok(room[2] >= room[0] && toSrgb(luma(room)) < 0.17, 'neutral-cool dark room');
  const of = (pred: (h: number) => boolean) => { const h = hs.find(pred); if (h === undefined) throw new Error('no hash'); return h; };
  const hR = of(h => glassViewState(h, 0) === 'reflect'), hD = of(h => glassViewState(h, 0) === 'dark');
  const flat = [0, 1, 0], a = [0, 0, 0], b = [0, 0, 0];
  glassViewInto(flat, flat, hR, a); glassViewInto(flat, flat, hD, b);
  assert.ok(luma(a) > 2 * luma(b), `reflect ${luma(a)} vs dark ${luma(b)}`);
  // Never flat: the ramp; the row opposite varies across the view; neighbours differ.
  const up = [0, Math.cos(0.5), -Math.sin(0.5)], head = [0, 0, 0], foot = [0, 0, 0];
  glassViewInto(flat, up, hR, head, { ...PANE_NONE, qy: 0.9 }); glassViewInto(flat, up, hR, foot, { ...PANE_NONE, qy: -0.9 });
  assert.ok(luma(head) > 1.2 * luma(foot), `ramp ${luma(head)} / ${luma(foot)}`);
  const rowL: number[] = [];
  for (let t = -0.3; t <= 0.3; t += 0.01) { glassViewInto(flat, [Math.sin(t), Math.cos(t), 0], hR, a); rowL.push(luma(a)); }
  assert.ok(Math.max(...rowL) / Math.min(...rowL) > 1.3, `row reflection varies ${Math.min(...rowL)}..${Math.max(...rowL)}`);
  // The skyline is a soft blend: no step over a small change of r.z (the hard diagonal shape in a large pane).
  const e1 = [0, 0, 0], e2 = [0, 0, 0];
  for (let z = -0.3; z < 0.3; z += 0.005) { glassViewEnvInto(0.3, 0.9, z, hR, 0, e1); glassViewEnvInto(0.3, 0.9, z + 0.005, hR, 0, e2); assert.ok(Math.abs(luma(e2) - luma(e1)) < 0.02, `step at r.z ${z}: ${luma(e1)} -> ${luma(e2)}`); }
  // Covered kinds. Net: bright, nearly smooth, the glass faintly through it.
  const at: PaneAt = { qx: 0, qy: 0, xm: 0, mpp: 0.004, px: 100, ground: 1, muntin: 2 }, behind = [0.05, 0.05, 0.05], o = [0, 0, 0];
  const hNet = of(h => glassViewState(h, 1) === 'covered' && glassViewKind(h, 2) === 'net');
  glassViewCoverInto(hNet, at, behind, 0.2, o);
  assert.ok(toSrgb(luma(o)) > 0.5, `net bright ${toSrgb(luma(o))}`);
  const netL: number[] = []; for (let x = -1; x <= 1; x += 0.05) { glassViewCoverInto(hNet, { ...at, qx: x, xm: x * 0.5 }, behind, 0.2, o); netL.push(luma(o)); }
  assert.ok(Math.max(...netL) / Math.min(...netL) < 1.02, 'a net has no stripes');
  // Roller blind: smooth; a part-drawn one ends in a darker hem bar with a soft shadow below it on the glass.
  const hRoll = of(h => glassViewState(h, 1) === 'covered' && glassViewKind(h, 0) === 'roller' && (h * 9.7) % 1 > 0.5);
  const hem = -0.6 + 1.3 * ((hRoll * 9.7) % 1), plain: PaneAt = { ...at, muntin: 0 };
  const L = (qy: number) => { glassViewCoverInto(hRoll, { ...plain, qy }, behind, 0.2, o); return luma(o); };
  assert.ok(L(hem + 0.3) > 3 * L(hem - 0.5), 'blind above, glass below');
  assert.ok(L(hem + 0.04) < 0.85 * L(hem + 0.3), 'a darker bar at the hem');
  assert.ok(L(hem - 0.05) < L(hem - 0.5), 'a soft shadow under the hem');
  const rollL: number[] = []; for (let x = -1; x <= 1; x += 0.05) { glassViewCoverInto(hRoll, { ...plain, qx: x, xm: x * 0.5, qy: hem + 0.4 }, behind, 0.2, o); rollL.push(luma(o)); }
  assert.ok(Math.max(...rollL) / Math.min(...rollL) < 1.02, 'a roller blind has no folds');
  // Drawn curtains: the folds' pitch and depth differ between windows.
  const hC = hs.filter(h => glassViewState(h, 1) === 'covered' && glassViewKind(h, 2) === 'curtain').filter((_, i) => i % 40 === 0).slice(0, 40);
  const prof = (h: number) => { const v: number[] = []; for (let xm = 0; xm < 0.6; xm += 0.01) { glassViewCoverInto(h, { ...at, xm, qx: 0.9 }, behind, 0, o); v.push(luma(o)); } return v; };
  const p0 = prof(hC[0]); let differ = 0;
  for (const h of hC.slice(1)) { const p = prof(h); if (p.some((x, i) => Math.abs(x - p0[i]) > 0.01)) differ++; }
  assert.ok(differ >= hC.length - 2, `curtain folds differ (${differ}/${hC.length - 1})`);
  // Small panes lose a blind or curtain to the glass behind it.
  glassViewCoverInto(hRoll, { ...plain, qy: 0.9, px: 6 }, behind, 0.2, o);
  assert.ok(Math.abs(luma(o) - luma(behind)) < 1e-12, 'under ~12 px the blind fades out');
  // The GLSL carries the same constants.
  for (const c of [...GLASS_VIEW_INTERIOR_LINEAR, ...GLASS_VIEW_CURTAIN_LINEAR, ...GLASS_VIEW_ROLLER_LINEAR, ...GLASS_VIEW_NET_LINEAR]) assert.ok(GLASS_VIEW_GLSL.includes(String(+c.toFixed(6))));
  for (const k of ['ramp', 'tilt', 'coveredGround', 'coveredUpper', 'dark', 'reflMin', 'reflVar', 'netCover', 'hemBar', 'hemShadow', 'skyBlend', 'rowLo', 'rowAmp'] as const) assert.ok(GLASS_VIEW_GLSL.includes(Number.isInteger(GLASS_VIEW[k]) ? (GLASS_VIEW[k] as number).toFixed(1) : String(GLASS_VIEW[k])), k);
  assert.ok(GLASS_ENV_LINEAR.zenith && GLASS_REFLECT.skyline > 0);
});

test('?glassCost=1 (debug): one material flips between the off and on programs in a held page, and matches each', () => {
  const g = globalThis as any, loc = g.location;
  const v: CityVariant = { lit: true, kind: 'chunk', windows: true };
  const off = withFlag(false, () => describe(v)), on = withFlag(true, () => describe(v));
  try {
    g.location = { search: '?glassCost=1' };
    withFlag(false, () => {
      const m = createCityLookMaterial(THREE, v, createCityUniforms(THREE));
      const same = (want: typeof off) => {
        const s = compiled(m);
        assert.equal(m.customProgramCacheKey(), want.key); assert.deepEqual(m.defines, JSON.parse(want.defines), "the same defines (order aside)"); assert.equal(s.fragmentShader, want.fs);
      };
      same(off);
      const v0 = m.version;
      assert.ok(g.__canalGlassCost.set(true) >= 1);
      assert.ok(m.version > v0, 'the material is marked for a recompile');
      same(on);
      g.__canalGlassCost.set(false);
      same(off);
    });
  } finally {
    if (loc === undefined) delete g.location; else g.location = loc;
    g.__canalGlassCostRefresh?.clear();
  }
  // Without ?glassCost the material is fixed at creation (the shipped path).
  withFlag(false, () => {
    const m = createCityLookMaterial(THREE, v, createCityUniforms(THREE));
    g.__canalRecallGlassView = true;
    assert.equal(m.customProgramCacheKey(), off.key);
  });
});
