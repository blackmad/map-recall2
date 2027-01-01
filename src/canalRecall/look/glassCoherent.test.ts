// node --import tsx --test src/canalRecall/look/glassCoherent.test.ts
// Coherent glass (lane glass-coherent-20261212): under `?glassView=1` the windows of one front share their state and
// covering (the owner: "why do the windows look like a patchwork?"); `?glassCoherent=0` is the per-window view.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { cityProgramKey, createCityLookMaterial, createCityUniforms, glassCoherentOn, variantKey, type CityVariant } from './cityLook.ts';
import {
  GLASS_VIEW, GLASS_VIEW_COHERENT, GLASS_VIEW_COHERENT_GLSL, GLASS_VIEW_GLSL, PANE_NONE, glassCoherentEnabled, glassViewCoherentInto, glassViewGlsl,
  glassViewInto, glassViewKind, glassViewPick, glassViewState, type PaneAt,
} from './glassReflect.ts';

const compiled = (m: any) => {
  if (m.isShaderMaterial) return { vertexShader: m.vertexShader, fragmentShader: m.fragmentShader };
  const lib = THREE.ShaderLib.lambert;
  const shader = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: THREE.UniformsUtils.clone(lib.uniforms) };
  m.onBeforeCompile(shader, null);
  return shader;
};
const withGlobals = <T>(view: boolean | undefined, coherent: boolean | undefined, f: () => T): T => {
  const g = globalThis as any, bv = g.__canalRecallGlassView, bc = g.__canalRecallGlassCoherent;
  if (view === undefined) delete g.__canalRecallGlassView; else g.__canalRecallGlassView = view;
  if (coherent === undefined) delete g.__canalRecallGlassCoherent; else g.__canalRecallGlassCoherent = coherent;
  try { return f(); } finally {
    if (bv === undefined) delete g.__canalRecallGlassView; else g.__canalRecallGlassView = bv;
    if (bc === undefined) delete g.__canalRecallGlassCoherent; else g.__canalRecallGlassCoherent = bc;
  }
};
const describe = (v: CityVariant) => {
  const m = createCityLookMaterial(THREE, v, createCityUniforms(THREE)), s = compiled(m);
  return { key: m.customProgramCacheKey?.() ?? `unlit|${variantKey(v)}`, defines: JSON.stringify(m.defines), vs: s.vertexShader, fs: s.fragmentShader };
};
const VARIANTS: CityVariant[] = [];
for (const lit of [true, false]) for (const kind of ['chunk', 'slot'] as const) for (const windows of [false, true])
  for (const extra of [{}, { reflect: true }, { records: true }, { swap: true, farWindows: true, lodBias: true }])
    VARIANTS.push({ lit, kind, ...(windows ? { windows: true } : {}), ...extra });

test('flag: coherent by default; ?glassCoherent=0, the global or GLASS_COHERENT=0 restore the per-window view', () => {
  withGlobals(undefined, undefined, () => {
    assert.equal(glassCoherentEnabled(''), true);
    assert.equal(glassCoherentEnabled('?glassView=1'), true);
    assert.equal(glassCoherentEnabled('?glassView=1&glassCoherent=0'), false);
  });
  withGlobals(undefined, false, () => assert.equal(glassCoherentEnabled(), false));
  withGlobals(undefined, true, () => assert.equal(glassCoherentEnabled(), true));
});

test('programs: glassView off is untouched by the coherence flag; on, one program either way, the per-window one is the shipped text', () => {
  for (const v of VARIANTS) {
    // Off: the coherence flag changes nothing at all.
    assert.deepEqual(withGlobals(false, false, () => describe(v)), withGlobals(false, undefined, () => describe(v)), `${variantKey(v)} off`);
    assert.equal(withGlobals(false, undefined, () => glassCoherentOn(v)), false);
    // The default (glass with a view on since 2026-12-12) is the coherent view.
    assert.deepEqual(withGlobals(undefined, undefined, () => describe(v)), withGlobals(true, undefined, () => describe(v)), `${variantKey(v)} default`);
    const coh = withGlobals(true, undefined, () => describe(v)), old = withGlobals(true, false, () => describe(v));
    const applies = /\|gview/.test(coh.key);
    if (!applies) { assert.deepEqual(coh, old, `${variantKey(v)}: not a glass-view program`); continue; }
    // One suffix tells the per-window program apart; the default keeps glass with a view's key.
    assert.equal(old.key, `${coh.key}|gcoh0`);
    assert.equal(coh.vs, old.vs, 'the vertex stage is shared');
    // A model's own panes (landmarks/modelPanes.ts, 2026-12-25) are read by the coherent view only: its slot program carries one define more.
    const { CITY_PANES, ...rest } = JSON.parse(coh.defines) as Record<string, string>;
    assert.equal(CITY_PANES, v.kind === 'slot' ? '' : undefined);
    assert.equal(JSON.stringify(rest), old.defines, 'no other define');
    assert.ok(old.fs.includes(GLASS_VIEW_GLSL.trim()) && !old.fs.includes('cityGlassHouse'), 'the per-window program carries the shipped view text');
    assert.ok(coh.fs.includes(GLASS_VIEW_COHERENT_GLSL.trim()) && coh.fs.includes('cityGlassHouse'));
    // The one exception is the pictures in the living rooms (homeArt.ts), sampled on a picture's own pixels.
    const fetches = (s: string) => (s.replace('textureGrad(homeArt,', '').match(/\btexture(Lod|Grad)?\(|\btexelFetch\(/g) ?? []).length;
    assert.equal(fetches(coh.fs), fetches(old.fs), 'no texture sample added');
  }
  // As many programs on as off: the coherence flag swaps the glass-view programs one for one.
  const keys = (view: boolean | undefined, coherent: boolean | undefined) => new Set(VARIANTS.filter(v => v.lit).map(v => withGlobals(view, coherent, () => cityProgramKey(v))));
  assert.equal(keys(true, undefined).size, keys(false, undefined).size);
  assert.equal(keys(true, false).size, keys(false, undefined).size);
  assert.equal(glassViewGlsl(false), GLASS_VIEW_GLSL);
  // The house: the facade uv origin in plan, no derivative inside the glass branch (asserted in glassView.test.ts).
  const chunk = withGlobals(true, undefined, () => describe({ lit: true, kind: 'chunk', windows: true }));
  assert.match(chunk.fs, /vec3 cityO = cityLP - cityPU \* vFacUv\.x - cityPV \* vFacUv\.y;/);
  assert.match(chunk.fs, /vec2 cityWallCell = floor\(cityO\.xy \/ 2\.00 \+ vec2\(0\.317, 0\.713\)\);/);
  assert.match(chunk.fs, /cityGlassHouse = cityGlassHash\(vec3\(cityWallCell, 7\.0\)\);/);
});

const N = 400, hashes = Array.from({ length: N }, (_, k) => (Math.sin((k + 1) * 91.17) * 43758.5453) % 1).map(h => (h < 0 ? h + 1 : h));
const pane = (ground: number, muntin = 2): PaneAt => ({ qx: 0.2, qy: 0.1, xm: 0.1, mpp: 0.004, px: 60, ground, muntin });

test('the per-window path (glassCoherent=0) is today\'s TS twin exactly', () => {
  const n = [0, 1, 0], v = [0.2, 0.9, 0.3].map(x => x / Math.hypot(0.2, 0.9, 0.3)), a = [0, 0, 0];
  // Outputs of glassViewInto at c456d66924 (before this lane), ground storey, sash muntins.
  const PINS: Record<number, number[]> = {
    0.05: [0.314763856, 0.302628089, 0.278205418], 0.37: [0.113297591, 0.101238703, 0.088581819],
    0.61: [0.063526985, 0.057501109, 0.051398433], 0.93: [0.041334278, 0.038861509, 0.036847587],
  };
  for (const [h, want] of Object.entries(PINS)) {
    glassViewInto(n, v, Number(h), a, { qx: 0.2, qy: 0.1, xm: 0.1, mpp: 0.004, px: 60, ground: 1, muntin: 2 });
    a.forEach((x, c) => assert.ok(Math.abs(x - want[c]) < 1e-8, `hash ${h}: ${a} vs ${want}`));
  }
  // The coherent constants leave the per-window ones alone.
  assert.equal(GLASS_VIEW.coveredUpper, 0.3); assert.equal(GLASS_VIEW.tilt, 0.026); assert.equal(GLASS_VIEW.depart, 0);
});

test('two windows of one house share a state and covering on every storey, but for a depart share', () => {
  let same = 0, total = 0, kindSame = 0, kindTotal = 0;
  for (const house of hashes.slice(0, 100)) {
    const ws = hashes.slice(100, 140);
    const pick = ws.map(w => glassViewPick(house, w));
    const states = pick.map((h, i) => glassViewState(h, i % 3 === 0 ? 1 : 0, GLASS_VIEW_COHERENT));
    const hs = glassViewState(house, 0, GLASS_VIEW_COHERENT);
    for (const s of states) { total++; if (s === hs) same++; }
    if (hs === 'covered') for (const h of pick) { kindTotal++; if (glassViewKind(h, 2, GLASS_VIEW_COHERENT) === glassViewKind(house, 2, GLASS_VIEW_COHERENT)) kindSame++; }
    // The ground and upper storeys never flip by storey alone.
    assert.equal(glassViewState(house, 1, GLASS_VIEW_COHERENT), glassViewState(house, 0, GLASS_VIEW_COHERENT));
  }
  assert.ok(same / total > 0.8, `share of windows in their house's state ${same / total}`);
  assert.ok(kindSame / kindTotal > 0.8, `share of covered windows with their house's covering ${kindSame / kindTotal}`);
  // A departing window is a real departure: the house's own hash for 80 %, its own for the rest.
  const departed = hashes.filter(w => glassViewPick(0.123, w) === w).length / N;
  assert.ok(Math.abs(departed - GLASS_VIEW_COHERENT.depart) < 0.06, `depart ${departed}`);
  // The render: the panes of one front vary far less than the per-window view's (tilt and room lightness only).
  const n = [0, 1, 0], v = [0, Math.cos(0.4), -Math.sin(0.4)], o = [0, 0, 0];
  const luma = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  // The share of a front's panes within 15 % of its median pane.
  const cv = (xs: number[]) => { const m = [...xs].sort((a, b) => a - b)[xs.length >> 1]; return xs.filter(x => Math.abs(x / m - 1) < 0.15).length / xs.length; };
  const ws = hashes.slice(0, 120);
  let coh = 0, old = 0;
  for (const house of hashes.slice(200, 240)) {
    coh += cv(ws.map(w => { glassViewCoherentInto(n, v, w, house, o, pane(0)); return luma(o); }));
  }
  old = 40 * cv(ws.map(w => { glassViewInto(n, v, w, o, pane(0)); return luma(o); }));
  assert.ok(coh / 40 > 0.7 && coh > 1.5 * old, `panes near their front's median: coherent ${coh / 40} vs per-window ${old / 40}`);
});

test('a large glazed unit (wider than coverMaxM) never draws a covered state; c19 sashes lean to cloth', () => {
  const covered = hashes.filter(h => glassViewState(h, 0, GLASS_VIEW_COHERENT) === 'covered');
  const n = [0, 1, 0], v = [0, Math.cos(0.3), -Math.sin(0.3)], big = [0, 0, 0], ref = [0, 0, 0];
  const luma = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  for (const h of covered.slice(0, 20)) {
    // The bay draws the house's reflecting glass: the same as a reflecting pane of its own hash bar the cover.
    // Somewhere on the pane: a parted curtain or a half-lowered blind (clearWindows.ts) leaves its middle or foot as glass.
    const differs = [[0.2, 0.1], [-0.9, 0.1], [0.9, 0.1], [0.2, 0.9], [0.2, -0.9]].some(([qx, qy]) => {
      glassViewCoherentInto(n, v, h, h, big, { ...pane(0), qx, qy, wm: GLASS_VIEW_COHERENT.coverMaxM + 0.5 });
      glassViewCoherentInto(n, v, h, h, ref, { ...pane(0), qx, qy, wm: 1.0 });
      return Math.abs(luma(big) - luma(ref)) > 1e-4;
    });
    assert.ok(differs, 'the cover is dropped');
  }
  assert.ok(GLASS_VIEW_COHERENT_GLSL.includes(`paneM <= ${GLASS_VIEW_COHERENT.coverMaxM.toFixed(1)}`));
  const k = { roller: 0, net: 0, curtain: 0, venetian: 0 }; for (const h of hashes) k[glassViewKind(h, 2, GLASS_VIEW_COHERENT)]++;
  assert.ok((k.net + k.curtain) / hashes.length > 0.6, JSON.stringify(k));
});

test('shares: covered ~0.43, reflect ~0.44, dark ~0.13 of panes, by house and departure', () => {
  const c = { covered: 0, dark: 0, reflect: 0 }, H = 300, W = 300;
  let n = 0;
  for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) {
    const house = (i + 0.5) / H, w = ((j + 0.5) / W + 0.37 * i / H) % 1;
    c[glassViewState(glassViewPick(house, w), j % 4 === 0 ? 1 : 0, GLASS_VIEW_COHERENT)]++; n++;
  }
  const s = { covered: c.covered / n, dark: c.dark / n, reflect: c.reflect / n };
  // Without panes over coverMaxM; on four real detail cells (~8 % of windows wider) the drawn shares are 0.340 / 0.129 / 0.531.
  // Those were the Brederodestraat count. The lighter glass (David's pick, 2026-12-25) covers a few more: 0.36 / 0.13 / 0.51 before it.
  assert.ok(Math.abs(s.covered - 0.43) < 0.03 && Math.abs(s.dark - 0.13) < 0.03 && Math.abs(s.reflect - 0.44) < 0.03, JSON.stringify(s));
});

test('the skyline: the row opposite fills the glass seen level; the sky comes in softly above it', () => {
  const h = [0.5, 0.6, 0.7, 0.8].find(x => glassViewState(x, 0, GLASS_VIEW_COHERENT) === 'reflect')!, n = [0, 1, 0], o = [0, 0, 0];
  // The eye below the pane looking up at sin(elevation) s: blue over red, the sky's share of the reflection.
  const blue = (s: number) => { glassViewCoherentInto(n, [0, Math.sqrt(1 - s * s), -s], h, h, o, PANE_NONE); return o[2] / o[0]; };
  // Clear windows (David's yes, 2026-12-23): a dark pane with some sky in it from about 15 degrees up; the grey row filled it before.
  for (let s = 0; s <= 0.2; s += 0.05) assert.ok(blue(s) < 1.4, `the row's tone seen level: ${s} ${blue(s)}`);
  assert.ok(blue(0.9) > 1.6, `sky high up ${blue(0.9)}`);
  for (let s = 0.3; s < 0.9; s += 0.05) assert.ok(blue(s + 0.05) - blue(s) < 0.3, `soft skyline at ${s}: ${blue(s)} -> ${blue(s + 0.05)}`);
});

test('the reflected street row reads only the varying it declares (vViewPosition and vFacDist come later: a compile error hid every custom model)', () => {
  const fs = withGlobals(true, true, () => compiled(createCityLookMaterial(THREE, { lit: true, kind: 'slot', uv: 'uv' }, createCityUniforms(THREE)))).fragmentShader as string;
  const start = fs.indexOf('vec3 cityGlassRow('), end = fs.indexOf('void main()'), at = fs.indexOf('varying vec4 vSlotPos;');
  assert.ok(at >= 0 && start > at && end > start);
  assert.doesNotMatch(fs.slice(start, fs.indexOf('varying vec2 vFacUv;')), /vViewPosition|vFacDist/);
});
