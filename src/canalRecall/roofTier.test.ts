import assert from 'node:assert/strict';
import test from 'node:test';
import { ROOF_CELL_SD_MAX, paintRoofCell } from './roofCells.ts';
import { CELL_TAPS, CELL_TAPS_DESKTOP_DEFAULT, CELL_TAPS_TOUCH_DEFAULT, cellTapPattern, cellTapsDefault, cellTapsEnabled, cellTapsOptions, cellTapsUniform, cellTapsWeight, FACADE_TIER_FROM_TEXELS, FACADE_TIER_GLSL, FACADE_TIER_OFF, FACADE_TIER_TO_TEXELS, FACADE_TIER_UNDER_BAND, facadeTierAnisoEnabled, facadeTierAnisoUniform, facadeTierUniform, facadeTierWeights, footprintAxes, FAR_ROWS_DEFAULT, FAR_ROWS_TAPS, facadeTierGlsl, farRowsEnabled, farRowsLod, FAR_ROWS_MIN_TEXELS, ROOF_LAYERS_OFF, ROOF_TIER_FAR_M, ROOF_TIER_GLSL, ROOF_TIER_MID_M, roofTierUniform, roofTierWeights } from './roofTier.ts';

const stats = (data: Uint8ClampedArray) => {
  let n = 0, s = 0, s2 = 0;
  for (let i = 0; i < data.length; i += 4) { n++; s += data[i]; s2 += data[i] * data[i]; }
  const mean = s / n;
  return { mean: mean / 255, sd: Math.sqrt(s2 / n - mean * mean) / 255 };
};

test('pantile and slate cells sit inside the roof band; the mean is unchanged', () => {
  for (const kind of ['tile', 'slate'] as const) {
    const { sd, mean } = stats(paintRoofCell(kind));
    assert.ok(sd <= ROOF_CELL_SD_MAX, `${kind} sd ${sd.toFixed(3)} <= ${ROOF_CELL_SD_MAX}`);
    assert.ok(mean > 0.78 && mean < 0.84, `${kind} mean ${mean.toFixed(3)} stays where the palette was tuned`);
  }
});

test('the roof tiers are 1x near, crossfade to 0.5x, then to the flat mean', () => {
  const near = roofTierWeights(20), mid = roofTierWeights(ROOF_TIER_MID_M + 40), far = roofTierWeights(ROOF_TIER_FAR_M + 80);
  assert.deepEqual([near.fine, near.mid, near.far], [1, 0, 0]);
  assert.ok(mid.mid > 0.95 && mid.fine < 0.05, 'mid tier is the half-frequency cell');
  assert.ok(far.far > 0.95, 'far tier is flat colour');
  for (let d = 0; d < 400; d += 7) {
    const w = roofTierWeights(d);
    assert.ok(Math.abs(w.fine + w.mid + w.far - 1) < 1e-9, `weights sum to 1 at ${d} m`);
  }
  assert.equal(roofTierWeights(ROOF_TIER_MID_M).fine > 0.4 && roofTierWeights(ROOF_TIER_MID_M).fine < 0.6, true, 'half faded at the tier distance');
});

test('the shader function leaves other layers alone and the uniforms default to off', () => {
  assert.match(ROOF_TIER_GLSL, /uniform vec2 roofLayers/);
  assert.match(ROOF_TIER_GLSL, /roofLayers\.x < 0\.0/, 'lo < 0 returns the cell untouched');
  assert.match(ROOF_TIER_GLSL, /textureLod\(cells, vec3\(uv, layer\), 12\.0\)/, 'the far tier is the cell mean (last mip)');
  assert.deepEqual(ROOF_LAYERS_OFF, [-1, -1]);
  assert.deepEqual(roofTierUniform(), [ROOF_TIER_MID_M, ROOF_TIER_FAR_M, 0.5]);
});

test('the facade tier is per CSS pixel: unchanged at ratio 1, scaled on a Retina canvas', () => {
  assert.deepEqual(facadeTierUniform(), [FACADE_TIER_FROM_TEXELS, FACADE_TIER_TO_TEXELS]);
  assert.deepEqual(facadeTierUniform(1), [FACADE_TIER_FROM_TEXELS, FACADE_TIER_TO_TEXELS]);
  assert.deepEqual(facadeTierUniform(2), [FACADE_TIER_FROM_TEXELS * 2, FACADE_TIER_TO_TEXELS * 2]);
  assert.deepEqual(facadeTierUniform(1.25), [FACADE_TIER_FROM_TEXELS * 1.25, FACADE_TIER_TO_TEXELS * 1.25]);
  // Below 1 or nonsense never flattens earlier than the desktop tier.
  assert.deepEqual(facadeTierUniform(0.5), [FACADE_TIER_FROM_TEXELS, FACADE_TIER_TO_TEXELS]);
  assert.deepEqual(facadeTierUniform(NaN), [FACADE_TIER_FROM_TEXELS, FACADE_TIER_TO_TEXELS]);
});

// Lane R3-D (#233): the anisotropy-aware facade tier's CPU twin. `major`/`minor` are the footprint axes in texels per
// pixel (|dFdx|, |dFdy| x cell size); the DPR 2 tier is [32, 60], the DPR 1 tier [16, 30].
test('anisotropy-aware tier: a grazing wall keeps its grid where the filter covers it and fades where it undersamples', () => {
  const dpr1 = facadeTierUniform(1), dpr2 = facadeTierUniform(2);
  // Grazing: major 24, minor 0.5 at 16x. The major-axis rule flattens it at DPR 1 (the blank wall); rhoEff 1.5 does not.
  const old = facadeTierWeights(24, 0.5, dpr1, null), g = facadeTierWeights(24, 0.5, dpr1, 16);
  assert.ok(old.far > 0.5, `major-axis rule flattens the grazing wall (${old.far.toFixed(2)})`);
  assert.equal(g.rhoEff, 1.5);
  assert.equal(g.flat, 0, 'not flattened on the effective footprint');
  // under = 24 / (16 x max(0.5, 1)) = 1.5: half way through the [1, 2] fade (the brief's 3.0 is 24 / (16 x 0.5), without the max).
  assert.equal(g.under, 1.5);
  assert.ok(g.fade > 0.4 && g.fade < 0.6, `faded where the probes undersample (${g.fade.toFixed(2)})`);
  const steep = facadeTierWeights(48, 0.5, dpr2, 16);
  assert.equal(steep.under, 3);
  assert.equal(steep.fade, 1, 'under 3 is fully the mean colour');
  assert.equal(steep.flat, 0);
});

test('anisotropy-aware tier: a perpendicular wall is untouched by both parts; aniso 4 flattens where 16 does not', () => {
  for (const tier of [facadeTierUniform(1), facadeTierUniform(2)]) {
    const p = facadeTierWeights(6, 5, tier, 16);
    assert.deepEqual([p.flat, p.fade, p.far], [0, 0, 0]);
    assert.equal(facadeTierWeights(6, 5, tier, null).far, 0);
  }
  // A far grazing wall: major 120, minor 3 at DPR 1. At 16x the footprint is 7.5 texels (windows kept, the under fade
  // takes it: 120 / 48 = 2.5); at the phone's 4x it is 30 (flat), as is the major-axis rule.
  const a16 = facadeTierWeights(120, 3, facadeTierUniform(1), 16), a4 = facadeTierWeights(120, 3, facadeTierUniform(1), 4);
  assert.equal(a16.flat, 0);
  assert.equal(a4.rhoEff, 30);
  assert.equal(a4.flat, 1);
  // At 4x the under fade starts earlier: major 6, minor 1 is 1.5 at 4x and 0.375 at 16x.
  assert.ok(facadeTierWeights(6, 1, facadeTierUniform(2), 4).fade > 0.4);
  assert.equal(facadeTierWeights(6, 1, facadeTierUniform(2), 16).fade, 0);
  // Axis order does not matter; the tier off (-1) turns both parts off.
  assert.deepEqual(facadeTierWeights(0.5, 24, facadeTierUniform(1), 16), g16());
  assert.equal(facadeTierWeights(48, 0.5, FACADE_TIER_OFF, 16).far, 0);
  function g16() { return facadeTierWeights(24, 0.5, facadeTierUniform(1), 16); }
});

test('anisotropy-aware tier: the shader carries both rules; without CELL_TIER_ANISO it is the major-axis rule as before', () => {
  // The define-off text: drop the CELL_TIER_ANISO blocks (their #else body stays) and the rule is the old two lines.
  const off = FACADE_TIER_GLSL.replace(/#ifdef CELL_TIER_ANISO\n[\s\S]*?#endif\n#endif\n/, '').replace(/#ifdef CELL_TIER_ANISO\n[\s\S]*?#else\n([\s\S]*?)#endif\n/, '$1');
  assert.ok(!/cellAniso|CELL_TIER_ANISO|rhoEff/.test(off), 'nothing of the new rule is left with the define off');
  assert.match(off, /  if \(cellTier\.x >= 0\.0\) \{\n    float rho = max\(length\(dFdx\(p\.xy\)\), length\(dFdy\(p\.xy\)\)\) \* float\(textureSize\(cells, 0\)\.x\);\n    far = smoothstep\(cellTier\.x, cellTier\.y, rho\);\n  \}\n/);
  assert.match(FACADE_TIER_GLSL, /float rhoEff = cellAniso > 0\.0 && cellAnisoRule\.x > 0\.5 \? max\(minor, major \/ cellAniso\) : major;/);
  assert.match(FACADE_TIER_GLSL, /else under = major \/ \(cellAniso \* max\(minor, 1\.0\)\);/);
  assert.match(FACADE_TIER_GLSL, /under = s1 \/ \(cellAniso \* max\(det \/ max\(s1, 1e-6\), 1\.0\)\);/);
  assert.match(FACADE_TIER_GLSL, /far = max\(farFlat, farUnder\);/);
  assert.deepEqual(facadeTierAnisoUniform(16), { cellAniso: 16, cellAnisoRule: [1, 1, FACADE_TIER_UNDER_BAND[0], FACADE_TIER_UNDER_BAND[1]] });
  assert.equal(facadeTierAnisoUniform(0).cellAniso, 1);
});

test('anisotropy-aware tier: off by default (measured, #233), ?cellTierAniso=1 on, =0 off', () => {
  const g = globalThis as Record<string, unknown>, had = g.location;
  try {
    assert.equal(facadeTierAnisoEnabled(), false);
    g.location = { search: '?cellTierAniso=0' };
    assert.equal(facadeTierAnisoEnabled(), false);
    g.location = { search: '?cellTierAniso=1' };
    assert.equal(facadeTierAnisoEnabled(), true);
  } finally { if (had === undefined) delete g.location; else g.location = had; }
});

test('footprint ellipse axes: a wall receding diagonally is thin although both derivatives are long', () => {
  // Axis-aligned: the axes are the derivative lengths.
  const a = footprintAxes([24, 0], [0, 0.5]);
  assert.ok(Math.abs(a.major - 24) < 1e-9 && Math.abs(a.minor - 0.5) < 1e-9);
  // The same footprint turned 45° on screen: |dFdx| = |dFdy| ~ 17, so min(|dFdx|, |dFdy|) reads it as nearly isotropic.
  const c = Math.SQRT1_2, d = footprintAxes([24 * c, 0.5 * c], [-24 * c, 0.5 * c]);
  assert.ok(Math.abs(d.major - 24) < 1e-6 && Math.abs(d.minor - 0.5) < 1e-6, `${d.major} ${d.minor}`);
  // A degenerate footprint has no minor axis.
  assert.equal(footprintAxes([3, 4], [6, 8]).minor, 0);
});

// Lane R4-D (#246): the footprint prefilter of the facade cell sample.
test('cell taps: one tap at or below the threshold, the full taps from 1.25 x, a smooth ramp between', () => {
  for (const t of [8, 12, 16]) {
    assert.equal(cellTapsWeight(t * 0.5, t), 0);
    assert.equal(cellTapsWeight(t, t), 0, 'at the threshold: one tap, as before');
    assert.equal(cellTapsWeight(1.25 * t, t), 1);
    assert.equal(cellTapsWeight(64, t), 1);
    const mid = cellTapsWeight(1.125 * t, t);
    assert.ok(mid > 0.4 && mid < 0.6, `ramp midpoint ${mid}`);
  }
  // S2's quay walls (chase 8-16 texels/px at DPR 2) sit under a 16 threshold.
  assert.equal(cellTapsWeight(15.9, 16), 0);
  assert.equal(cellTapsWeight(40, 16, 1), 0, 'taps < 2: off');
  assert.equal(cellTapsWeight(40, -1), 0, 'threshold < 0: off');
  assert.equal(cellTapsWeight(1, 0), 1, 'threshold 0 is a step, not NaN');
});

test('cell taps: the patterns are centred, symmetric and their weights sum to 1 (a tent for 3 x 3)', () => {
  for (const [n, spread] of [[2, 0.5], [4, 0.5], [4, 1], [9, 0.5]] as const) {
    const taps = cellTapPattern(n, spread);
    assert.equal(taps.length, n);
    const sum = taps.reduce((a, t) => a + t.w, 0), cx = taps.reduce((a, t) => a + t.w * t.x, 0), cy = taps.reduce((a, t) => a + t.w * t.y, 0);
    assert.ok(Math.abs(sum - 1) < 1e-12, `${n} taps sum ${sum}`);
    assert.ok(Math.abs(cx) < 1e-12 && Math.abs(cy) < 1e-12, `${n} taps centred`);
    for (const t of taps) assert.ok(Math.abs(t.x) <= spread + 1e-12 && Math.abs(t.y) <= spread + 1e-12);
  }
  const four = cellTapPattern(4, 0.5);
  assert.deepEqual(four.map(t => [t.x, t.y]), [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]);
  const nine = cellTapPattern(9, 1);
  assert.deepEqual(nine.map(t => t.w), [1 / 16, 1 / 8, 1 / 16, 1 / 8, 1 / 4, 1 / 8, 1 / 16, 1 / 8, 1 / 16]);
  assert.deepEqual(cellTapPattern(2, 0.5).map(t => [t.x, t.y]), [[-0.25, 0], [0.25, 0]]);
});

test('cell taps: a 2 x 2 supersample of a grid at the pixel pitch returns its mean where one tap returns a stripe', () => {
  // A 1D window grid of period 2 px on screen (near Nyquist): one tap at the pixel centre reads 0 or 1 by phase; the
  // 4 taps at +-0.25 px (spread 0.5) of a box-prefiltered grid read close to the mean at every phase.
  const grid = (x: number) => (((x % 2) + 2) % 2 < 1 ? 1 : 0);
  const prefiltered = (x: number, w: number) => { let a = 0; const n = 64; for (let i = 0; i < n; i++) a += grid(x - w / 2 + (w * (i + 0.5)) / n); return a / n; };
  let oneSpread = 0, tapsSpread = 0;
  const one = [] as number[], tapped = [] as number[];
  for (let k = 0; k < 20; k++) {
    const phase = k * 0.1;
    one.push(prefiltered(phase, 1));
    tapped.push(cellTapPattern(4, 1).reduce((a, t) => a + t.w * prefiltered(phase + t.x, 0.5), 0));
  }
  oneSpread = Math.max(...one) - Math.min(...one);
  tapsSpread = Math.max(...tapped) - Math.min(...tapped);
  assert.ok(tapsSpread < 0.6 * oneSpread, `taps ${tapsSpread.toFixed(3)} vs one ${oneSpread.toFixed(3)}`);
});

test('cell taps: desktop on, touch off by default (#247); the shader carries them only under CELL_TAPS, and the uniform scales like the tier', () => {
  assert.equal(CELL_TAPS_DESKTOP_DEFAULT, true);
  assert.equal(CELL_TAPS_TOUCH_DEFAULT, false);
  assert.equal(cellTapsDefault({ matchMedia: () => ({ matches: true }) }), false);
  assert.equal(cellTapsDefault({ matchMedia: () => ({ matches: false }) }), true);
  assert.equal(cellTapsDefault({}), true);
  const g = globalThis as Record<string, unknown>;
  try {
    g.__canalRecallCellTaps = undefined; assert.equal(cellTapsEnabled(), cellTapsDefault());
    g.__canalRecallCellTaps = '1'; assert.equal(cellTapsEnabled(), true);
    g.__canalRecallCellTaps = '0'; assert.equal(cellTapsEnabled(), false);
  } finally { delete g.__canalRecallCellTaps; }
  assert.deepEqual(cellTapsOptions(), { ...CELL_TAPS });
  assert.deepEqual(cellTapsUniform(CELL_TAPS, 2).cellTaps, [40, 9, 1, 0.85]);
  assert.deepEqual(cellTapsUniform(CELL_TAPS).cellTaps, [20, 9, 1, 0.85]);
  // The quay walls of S2 (chase 8-16 texels/px at DPR 2) stay one tap at the default threshold.
  assert.equal(cellTapsWeight(16, CELL_TAPS.threshold, CELL_TAPS.taps), 0);
  // Drop the CELL_TAPS blocks (nested #if aware), as the preprocessor does without the define.
  const off = (() => { const out: string[] = []; let skip = 0; for (const line of FACADE_TIER_GLSL.split('\n')) { const t = line.trim(); if (skip) { if (/^#if/.test(t)) skip++; else if (t === '#endif') skip--; continue; } if (t === '#ifdef CELL_TAPS') { skip = 1; continue; } out.push(line); } return out.join('\n'); })();
  assert.ok(!/cellTaps|textureGrad/.test(off), 'without the define the program has no taps');
  assert.equal((FACADE_TIER_GLSL.match(/#ifdef CELL_TAPS/g) ?? []).length, 2);
  assert.match(FACADE_TIER_GLSL, /textureGrad\(cells, q, gx, gy\)/);
});

test('far rows: on by default; the far sample averages the cell across u only, off is the one mean colour as before', () => {
  const g = globalThis as Record<string, unknown>, had = g.location;
  try {
    assert.equal(farRowsEnabled(), FAR_ROWS_DEFAULT);
    assert.equal(FAR_ROWS_DEFAULT, true);
    g.location = { search: '?farRows=0' };
    assert.equal(farRowsEnabled(), false);
  } finally { if (had === undefined) delete g.location; else g.location = had; }
  const off = facadeTierGlsl(false), on = facadeTierGlsl(true);
  assert.match(off, /vec4 fc = textureLod\(cells, p, 12\.0\); vec2 fm = textureLod\(masks, p, 12\.0\)\.rg;\n  c = mix\(c, fc\.rgb, far\);/);
  assert.ok(!/frLod/.test(off), 'off: no trace of the rows');
  assert.equal(FACADE_TIER_GLSL, on);
  assert.ok(!/textureLod\(cells, p, 12\.0\)/.test(on), 'on: no single mean sample');
  assert.match(on, new RegExp(`for \\(int k = 0; k < ${FAR_ROWS_TAPS}; k\\+\\+\\)`));
  // The tap level is read from derivatives before the early return (uniform control flow).
  assert.ok(on.indexOf('float frTexels') < on.indexOf('if (far <= 0.0) return;'));
  assert.ok(on.indexOf('if (far <= 0.0) return;') < on.indexOf('textureLod(cells, q, frLod)'));
  // Off and on differ only in the far sample (and the tap level): the near field is the same text.
  assert.equal(on.slice(0, on.indexOf('  float frTexels')), off.slice(0, off.indexOf('  if (far <= 0.0) return;')));
});

test('far rows: taps read the 32-texel level or the pixel row height, whichever is coarser; eight taps cancel bay harmonics 1-7', () => {
  assert.equal(farRowsLod(256, 0.5), 3);
  assert.equal(farRowsLod(256, 4), 3);
  assert.equal(farRowsLod(256, 16), 4);
  assert.equal(farRowsLod(512, 1), 4);
  assert.equal(farRowsLod(128, 1), 2);
  for (let h = 1; h < FAR_ROWS_TAPS; h++) {
    let re = 0, im = 0;
    for (let k = 0; k < FAR_ROWS_TAPS; k++) { re += Math.cos(2 * Math.PI * h * k / FAR_ROWS_TAPS); im += Math.sin(2 * Math.PI * h * k / FAR_ROWS_TAPS); }
    assert.ok(Math.hypot(re, im) < 1e-9, `harmonic ${h} cancels`);
  }
  const on = facadeTierGlsl(true);
  assert.match(on, new RegExp(`log2\\(frTexels / ${FAR_ROWS_MIN_TEXELS}\\.0\\)`));
  assert.ok(!/textureGrad\(cells, q, vec2\(/.test(on), 'no anisotropic taps');
});
