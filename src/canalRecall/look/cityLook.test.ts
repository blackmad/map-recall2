// node --import tsx --test src/canalRecall/look/*.test.ts
// Pins the draw without glass with a view (on by default since 2026-12-12): first, before the modules read the flag.
import '../testing/glassViewOff.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sunlitMeasuredWall } from './sunny.ts';
import { DRAWN_BRICK_CAP, fitStockBrick } from './wallFit.ts';
import { rgbToLab } from './brickTone.js';
import { chunkWallExposure } from './chunkWallExposure.ts';
import * as THREE from 'three';
import { MATERIAL_SLOTS, CITY_ROOF, cityMeasuredGlassTint, cityTint, hexToRgb, rgbToHsl, PHOTO_WALL_CELL_MEAN, BRICK_CELL_MEAN, rgbToHex } from './palette.ts';
import { BOX_PANE_UV, cityProgramKey, createCityLookMaterial, createCityUniforms, BRICK20_FROM, CITY_LIT_LEVEL, CITY_LIT_LEVELS, cityLitLevel, cityLookTint, SLOT_LAYERS, SLOT_LAYER_COUNT, cityLookEnabled, createCityLook, slotLayerOf, slotLayerBytes, slotParams, slotForMaterial, slotTintBytes, variantDefines, variantKey, type CityVariant } from './cityLook.ts';
import { photoMatchedWallTint } from './chunkWallExposure.ts';
import { INFERRED_SLOT_SOURCE, inferMaterialSlot, inferredSlotExtras, linearToSrgbHex, materialWord, slotFromColour } from './materialSlotInference.ts';

test('flag: the city look is on unless ?cityLook=0 opts out', () => {
  assert.equal(cityLookEnabled('?cityLook=1'), true);
  assert.equal(cityLookEnabled('?cityLook=0'), false);
  // On by default (#137, 2026-10-30): a page without the parameter draws the city look.
  assert.equal(cityLookEnabled('?sharedFrame=1'), true);
  assert.equal(cityLookEnabled(''), true);
});

test('slot table: every material slot samples a layer; frame and paint read plain white; glass panes clamp', () => {
  for (const slot of MATERIAL_SLOTS) {
    const layer = slotLayerOf(slot);
    assert.ok(Number.isInteger(layer) && layer >= 0 && layer < SLOT_LAYER_COUNT, slot);
  }
  assert.equal(slotLayerOf('frame'), slotLayerOf('paint'));
  assert.equal(SLOT_LAYERS[slotLayerOf('paint')].cell, 'white');
  assert.equal(slotLayerOf('brick'), slotLayerOf('accent'), 'accent courses are brick');
  assert.equal(SLOT_LAYERS[slotLayerOf('glass')].clampUv, true);
  assert.deepEqual(SLOT_LAYERS.filter(l => l.clampUv).map(l => l.cell), ['glass', 'glassTint'], 'only the glass panes clamp');
  // The brick cell is lifted to the bay cells' mean; lit, it shows its tint (look/palette.ts litWallGain).
  // Lit, the city look's level (CITY_LIT_LEVEL) brings the reference brick into docs/LOOK.md's band.
  assert.ok(Math.abs(SLOT_LAYERS[slotLayerOf('brick')].litGain * PHOTO_WALL_CELL_MEAN - 255 * CITY_LIT_LEVEL) < 1e-9);
  // Roof slots follow the chunk roofs (which take the photo wall gain and the level too): no darker slate on landmarks.
  for (const roof of ['roofTile', 'slate', 'bitumen'] as const) assert.equal(SLOT_LAYERS[slotLayerOf(roof)].litGain, SLOT_LAYERS[slotLayerOf('brick')].litGain, roof);
  const params = slotParams();
  assert.equal(params.length, SLOT_LAYER_COUNT);
  assert.ok(Math.abs(params[slotLayerOf('brick')][0] - 1 / 3.36) < 1e-12, 'brick repeats every 3.36 m');
  // Append-only ordering: the ordinal is written into slot meshes.
  assert.deepEqual(SLOT_LAYERS.map(l => l.cell), ['brick', 'stucco', 'stone', 'white', 'door', 'glass', 'tile', 'slate', 'flat', 'brick20', 'whiteStucco', 'glassTint']);
  // 12 layers of 256² RGBA + RG with mipmaps: the cost of the slot table in the shared array.
  assert.equal(slotLayerBytes(256), Math.round(12 * 65536 * 6 * 4 / 3));
});

test('slot tints are the city palette mapping (one rule for recipe houses and landmarks)', () => {
  // Since the re-level (2026-10-30) the city look's chunks take the sunny wall exposure (litFacadeWallGain), so brick
  // without an exposure record takes the default look's generic sunlit gain (#73) too, and the slots still match the
  // chunks (building-look.spec "share one brick", #76). The legacy look keeps the plain tint.
  assert.deepEqual(slotTintBytes('brick', '#9a5240'), [...hexToRgb(photoMatchedWallTint('brick', cityTint('brick', fitStockBrick('#9a5240')), null, null, 'sunny')), 255]);
  assert.notDeepEqual(slotTintBytes('brick', '#9a5240'), [...hexToRgb(cityTint('brick', fitStockBrick('#9a5240'))), 255]);
  assert.deepEqual(slotTintBytes('brick', '#9a5240', null, 'legacy'), [...hexToRgb(cityTint('brick', fitStockBrick('#9a5240'))), 255]);
  assert.deepEqual(slotTintBytes('brick', '#808080', null, 'legacy'), [...hexToRgb(cityLookTint('brick', '#808080')), 255], 'the city look mapping (grey brick stays grey)');
  assert.deepEqual(slotTintBytes('stone', '#cfc2a6'), [...hexToRgb(cityLookTint('stone', '#cfc2a6')), 255], 'stone takes no gain');
  assert.deepEqual(slotTintBytes('glass', '#123456'), [255, 255, 255, 255]);
  assert.deepEqual(slotTintBytes('paint', '#D9B24C'), [0xd9, 0xb2, 0x4c, 255], 'paint keeps the authored colour');
});

test('variants: one program per (lit, kind, uv, highlight); side does not split the program', () => {
  const all: CityVariant[] = [];
  for (const lit of [false, true]) for (const highlight of [false, true]) {
    all.push({ lit, kind: 'chunk', highlight });
    for (const uv of ['uv', 'box'] as const) all.push({ lit, kind: 'slot', uv, highlight });
  }
  assert.equal(new Set(all.map(variantKey)).size, all.length);
  // HL_* defines follow the page's highlight style (look/highlight.ts; default a adds HL_KEEP), not the variant.
  const own = (v: CityVariant) => Object.keys(variantDefines(v)).filter(k => !k.startsWith('HL_')).sort();
  assert.deepEqual(own({ lit: false, kind: 'slot', uv: 'box', highlight: true }), ['CITY_BOX_UV', 'CITY_HIGHLIGHT', 'CITY_SLOT', 'CITY_SLOT_COUNT']);
  // Lit: box UVs and the highlight state are uniforms (cityVariantUniforms), not defines.
  assert.deepEqual(own({ lit: true, kind: 'slot', uv: 'box', highlight: true }), ['CITY_FOOT', 'CITY_SCAN', 'CITY_SLOT', 'CITY_SLOT_COUNT', 'CITY_SLOT_RANK', 'CITY_VARIANT_UNIFORMS']);
  assert.deepEqual(own({ lit: false, kind: 'chunk' }), ['CITY_SLOT_COUNT']);
});

test('lit variants of a kind share one program: same key, defines and shader source; only cityForce/cityBoxUv differ', () => {
  const uniforms = createCityUniforms(THREE);
  const compiled = (m: any) => {
    const lib = THREE.ShaderLib.lambert;
    const shader = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: THREE.UniformsUtils.clone(lib.uniforms) };
    m.onBeforeCompile(shader, null);
    return shader;
  };
  for (const kind of ['slot', 'chunk'] as const) {
    const variants: CityVariant[] = kind === 'slot'
      ? [{ lit: true, kind, uv: 'uv' }, { lit: true, kind, uv: 'box' }, { lit: true, kind, uv: 'uv', highlight: true }, { lit: true, kind, uv: 'box', dim: true }, { lit: true, kind, uv: 'uv', side: 2 }]
      : [{ lit: true, kind }, { lit: true, kind, highlight: true }, { lit: true, kind, dim: true }];
    const ms = variants.map(v => createCityLookMaterial(THREE, v, uniforms));
    const ref = compiled(ms[0]);
    for (const m of ms) {
      assert.equal(m.customProgramCacheKey(), ms[0].customProgramCacheKey());
      assert.deepEqual(m.defines, ms[0].defines);
      const c = compiled(m);
      assert.equal(c.vertexShader, ref.vertexShader);
      assert.equal(c.fragmentShader, ref.fragmentShader);
      assert.equal(c.uniforms.cells, uniforms.cells, 'the atlas stays shared');
    }
    assert.deepEqual(ms.map(m => compiled(m).uniforms.cityForce.value), variants.map(v => (v.highlight ? 1 : v.dim ? 2 : 0)));
    assert.deepEqual(ms.map(m => compiled(m).uniforms.cityBoxUv.value), variants.map(v => (v.uv === 'box' ? 1 : 0)));
  }
  assert.notEqual(cityProgramKey({ lit: true, kind: 'slot' }), cityProgramKey({ lit: true, kind: 'chunk' }));
  assert.notEqual(cityProgramKey({ lit: false, kind: 'slot', uv: 'box' }), cityProgramKey({ lit: false, kind: 'slot', uv: 'uv' }), 'unlit keeps its defines');
});

// Named regression: the Pontsteiger (Houthavens, landmark `pontsteiger`, feedback a4013653 / 10ada6d9 on 2cd2fb7, "overlapping
// windows", "rendered with generic windows"). Its GLB has no UVs, so its glass is box-projected, and the glass cell (one
// pane, 0..1 on authored UVs) repeated every metre: each 2.2 x 1.9 m window drew two or three stacked stock panes.
test('box-projected glass takes one flat mid-pane sample, never the pane cell repeated per metre (Pontsteiger)', async () => {
  const fs = await import('node:fs');
  const b = fs.readFileSync('public/canal-drive/models/pontsteiger.glb');
  const gltf = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'));
  const glass = gltf.meshes.flatMap((m: any) => m.primitives).filter((p: any) => gltf.materials[p.material].name === 'glass');
  assert.ok(glass.length && glass.every((p: any) => p.attributes.TEXCOORD_0 === undefined), 'the pin: Pontsteiger glass has no authored UVs (box path)');
  assert.equal(inferMaterialSlot('glass', '#527787').slot, 'glass');
  const uniforms = createCityUniforms(THREE);
  for (const lit of [true, false]) {
    const m = createCityLookMaterial(THREE, { lit, kind: 'slot', uv: 'box' }, uniforms);
    const lib = THREE.ShaderLib.lambert;
    const shader = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: THREE.UniformsUtils.clone(lib.uniforms) };
    m.onBeforeCompile(shader, null);
    const vs: string = m.isShaderMaterial ? m.vertexShader : shader.vertexShader;
    assert.match(vs, /#define BOX_PANE_UV vec2\(0\.50, 0\.59\)/, `${lit ? 'lit' : 'unlit'}: the mid-pane constant is defined`);
    const projected = vs.match(/vFacUv = [^;]*cityUv \* vSlot\.x;/g) ?? [];
    assert.ok(projected.length >= 1, `${lit ? 'lit' : 'unlit'}: a box branch exists`);
    for (const line of projected) assert.match(line, /vSlot\.y > 0\.5 \? BOX_PANE_UV : cityUv \* vSlot\.x/, `${lit ? 'lit' : 'unlit'}: every box branch keeps clamped (pane) layers off the metre tiling`);
  }
  // Mid-pane, clear of the streak (slotCells.ts paintGlassCanvas: a 64 x 128 canvas, streak from x 10..34 at the top to
  // -20..4 at y 70; texture v runs up, so canvas y = (1 - v) * 128).
  const [u, v] = BOX_PANE_UV, x = u * 64, y = (1 - v) * 128;
  assert.ok(y < 70 ? x > 34 - 30 * y / 70 : true, 'the sample is right of the streak');
  assert.ok(Math.abs(y - 64) < 16, 'the sample sits mid-pane (near the gradient mean)');
});

test('dress: a legacy landmark mesh (no UVs, untagged "brick") takes the brick slot, box UVs and attributes', () => {
  const city = createCityLook(THREE, { brick: null });
  const g = new THREE.BoxGeometry(4, 6, 3);
  g.deleteAttribute('uv');
  const wall = new THREE.Mesh(g, Object.assign(new THREE.MeshStandardMaterial({ color: '#9a5240' }), { name: 'brick' }));
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.1), Object.assign(new THREE.MeshStandardMaterial({ color: '#527787' }), { name: 'glass_2' }));
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const root = new THREE.Group(); root.add(wall, glass, decal);
  assert.equal(city.dress(root, { lit: true }), 0, 'without inference only tagged materials change');
  assert.equal(city.dress(root, { lit: true, infer: true }), 2, 'the unlit decal is left alone');
  assert.equal(wall.material.userData.cityLook, true);
  assert.deepEqual(wall.material.userData.cityVariant, { lit: true, kind: 'slot', uv: 'box', side: THREE.FrontSide });
  assert.equal(wall.geometry.getAttribute('layer').getX(0), slotLayerOf('brick'));
  assert.equal(Math.round(wall.geometry.getAttribute('tint').getX(0) * 255), slotTintBytes('brick', '#9a5240')[0]);
  assert.deepEqual(wall.userData.citySlot, { slot: 'brick', tint: '#9a5240', inferred: true, from: 'brick', layer: slotLayerOf('brick') });
  assert.equal(glass.geometry.getAttribute('layer').getX(0), slotLayerOf('glass'));
  assert.equal(glass.material.userData.cityVariant.uv, 'uv', 'authored UVs are kept');
  assert.equal(decal.material.isMeshBasicMaterial, true);
  // Shared: one material per variant for every building.
  const other = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), Object.assign(new THREE.MeshStandardMaterial({ color: '#cfc2a6' }), { userData: { materialSlot: 'stone', tint: '#cfc2a6' } }));
  other.geometry.deleteAttribute('uv');
  city.dress(other, { lit: true });
  assert.equal(other.material, wall.material);
  // Highlight is a variant swap, not a mutation of the shared material.
  const lit = city.highlighted(wall.material, true);
  assert.notEqual(lit, wall.material);
  assert.equal(lit.userData.cityVariant.highlight, true);
  assert.equal(city.highlighted(lit, false), wall.material);
});

test('dress: a geometry shared by two slots gets its own copy instead of conflicting attributes', () => {
  const city = createCityLook(THREE, { brick: null });
  const g = new THREE.BoxGeometry(1, 1, 1);
  const a = new THREE.Mesh(g, Object.assign(new THREE.MeshStandardMaterial({ color: '#9a5240' }), { name: 'brick' }));
  const b = new THREE.Mesh(g, Object.assign(new THREE.MeshStandardMaterial({ color: '#4a525d' }), { name: 'slate' }));
  const root = new THREE.Group(); root.add(a, b);
  city.dress(root, { lit: false, infer: true });
  assert.notEqual(a.geometry, b.geometry);
  assert.equal(a.geometry.getAttribute('layer').getX(0), slotLayerOf('brick'));
  assert.equal(b.geometry.getAttribute('layer').getX(0), slotLayerOf('slate'));
});

test('inference: the landmark palette names map to slots (survey of 310 GLBs, 2026-10-13)', () => {
  const cases: [string, string, string][] = [
    ['glass', '#527787', 'glass'], ['glassrail', '#527787', 'glass'], ['dark', '#303b43', 'frame'], ['slate', '#4a525d', 'slate'],
    ['stone', '#cfc2a6', 'stone'], ['sandstone', '#a09580', 'stone'], ['white', '#efe9db', 'stucco'], ['frame', '#9daaa8', 'frame'],
    ['greyframe', '#9daaa8', 'frame'], ['brick', '#9a5240', 'brick'], ['greyBrick', '#7d7871', 'brick'], ['gold', '#d9b24c', 'paint'],
    ['red', '#ac624e', 'brick'], ['concrete', '#d4d5d0', 'stucco'], ['bronze', '#3d5148', 'paint'], ['ochre', '#9f825c', 'brick'],
    ['blue', '#3f5f9a', 'paint'], ['green', '#718b58', 'paint'], ['copper', '#43888b', 'paint'], ['pink', '#be9295', 'stucco'],
    ['roof', '#b5543a', 'roofTile'], ['roof', '#4a525d', 'slate'], ['wall', '#9a5240', 'brick'], ['wall', '#e4ddcd', 'stucco'],
    ['door', '#2b2d2c', 'door'], ['doorB', '#2b2d2c', 'door'], ['slab', '#d4d5d0', 'stucco'], ['terracotta', '#c0603f', 'brick'],
    ['column', '#cfc2a6', 'stone'], ['render', '#e4ddcd', 'stucco'], ['louvre', '#9daaa8', 'frame'], ['decal-2ff4d7-unlit', '#2ff4d7', 'paint'],
    ['brick.001', '#9a5240', 'brick'], ['Material_7', '#9a5240', 'brick'],
  ];
  for (const [name, hex, slot] of cases) assert.equal(inferMaterialSlot(name, hex).slot, slot, `${name} ${hex}`);
  assert.equal(inferMaterialSlot('brick', '#9a5240').confidence, 'name');
  assert.equal(inferMaterialSlot('white', '#efe9db').confidence, 'colour-word');
  assert.equal(inferMaterialSlot('Material_7', '#9a5240').confidence, 'colour');
  assert.equal(materialWord('Brick_12'), 'brick');
  assert.equal(slotFromColour('#111111').slot, 'frame');
  assert.deepEqual(inferredSlotExtras('slate', '#4A525D'), { materialSlot: 'slate', tint: '#4a525d', materialSlotSource: INFERRED_SLOT_SOURCE });
  assert.equal(linearToSrgbHex(1, 0, 0.2158605), '#ff0080');
});

test('variants: 20th-century brick by BAG year, smooth white render for white-named materials', () => {
  assert.equal(BRICK20_FROM, 1915, 'docs/LOOK.md era scheme: Amsterdamse School and later');
  assert.equal(slotLayerOf('brick', { year: 1914 }), slotLayerOf('brick'));
  assert.equal(SLOT_LAYERS[slotLayerOf('brick', { year: 1915 })].cell, 'brick20');
  assert.equal(SLOT_LAYERS[slotLayerOf('accent', { year: 1960 })].cell, 'brick20');
  assert.equal(slotLayerOf('brick', { year: null }), slotLayerOf('brick'), 'no year: canal brick, as before');
  assert.equal(slotLayerOf('stucco', { year: 1990 }), slotLayerOf('stucco'), 'the year only picks brick');
  assert.equal(SLOT_LAYERS[slotLayerOf('stucco', { white: true })].cell, 'whiteStucco');
  assert.equal(slotLayerOf('frame', { white: true }), slotLayerOf('frame'));
  const city = createCityLook(THREE, { brick: null });
  const g = new THREE.BoxGeometry(4, 6, 3); g.deleteAttribute('uv');
  const root = new THREE.Group();
  const wall = new THREE.Mesh(g, Object.assign(new THREE.MeshStandardMaterial({ color: '#9a5240' }), { name: 'brick' }));
  const trim = new THREE.Mesh(new THREE.BoxGeometry(4, 0.3, 0.3), Object.assign(new THREE.MeshStandardMaterial({ color: '#f4f0e6' }), { name: 'white_3' }));
  const render = new THREE.Mesh(new THREE.BoxGeometry(4, 6, 0.3), Object.assign(new THREE.MeshStandardMaterial({ color: '#e8e2d4' }), { name: 'stucco' }));
  root.add(wall, trim, render);
  city.dress(root, { lit: true, infer: true, year: 1928 });
  assert.equal(SLOT_LAYERS[wall.geometry.getAttribute('layer').getX(0)].cell, 'brick20');
  assert.equal(SLOT_LAYERS[trim.geometry.getAttribute('layer').getX(0)].cell, 'whiteStucco');
  assert.equal(SLOT_LAYERS[render.geometry.getAttribute('layer').getX(0)].cell, 'stucco', 'a stucco name keeps the grained stucco');
});

test('measured brick/accent: cell x tint lands on the authored hex; every unmeasured path is unchanged', () => {
  const L = (hex: string) => rgbToHsl(hexToRgb(hex))[2];
  const cell = (hex: string) => { const [r, g, b] = hexToRgb(hex).map(v => Math.round(v * BRICK_CELL_MEAN)); return rgbToHex([r, g, b]); };
  for (const slot of ['brick', 'accent'] as const) for (const hex of ['#3a2a28', '#8a3e2e', '#d8d2c4']) {
    assert.equal(cityLookTint(slot, hex), cityLookTint(slot, hex, null), 'no source = unchanged');
    assert.ok(Math.abs(L(cell(cityLookTint(slot, hex, 'measured', 'legacy'))) - L(hex)) <= 0.02, `${slot} ${hex}`);
    // Sunny look (default): it lands on the wall at sunlit exposure (look/sunny.ts), at least as light as the hex.
    assert.ok(Math.abs(L(cell(cityLookTint(slot, hex, 'measured', 'sunny'))) - L(sunlitMeasuredWall(hex))) <= 0.02, `${slot} ${hex} sunny`);
    assert.ok(L(sunlitMeasuredWall(hex)) >= L(hex) - 1e-9);
    assert.deepEqual(slotTintBytes(slot, hex, 'measured'), [...hexToRgb(cityLookTint(slot, hex, 'measured')), 255]);
  }
  assert.ok(L(cityLookTint('brick', '#3a2a28')) >= 0.3 - 1e-9, 'unmeasured dark wall is still clamped');
  assert.equal(cityLookTint('stucco', '#d8d2c4', 'measured'), cityLookTint('stucco', '#d8d2c4'));
  // a measured pitched roof (large recipes' roof.pitchedHex, issue #73) is drawn as is; unmeasured slate keeps the review rule
  assert.equal(cityLookTint('slate', '#8f9698', 'measured'), '#8f9698');
  // slotForMaterial reads the extra; untagged materials are as before.
  const base = { materialSlot: 'brick', tint: '#3a2a28' };
  assert.deepEqual(slotForMaterial({ userData: { ...base, tintSource: 'measured' } }, false), { slot: 'brick', tint: '#3a2a28', inferred: false, source: 'measured' });
  assert.deepEqual(slotForMaterial({ userData: base }, false), { slot: 'brick', tint: '#3a2a28', inferred: false });
  // Sign lettering keeps its own texture, also on models exported with a slot on it (Holocaust museum, 2026-12-22: the name was a black board).
  assert.equal(slotForMaterial({ userData: { ...base, signLabel: true } }, true), null);
  assert.equal(slotForMaterial({ userData: { ...base, tintSource: 'prior' } }, false)!.source, undefined);
  // dress writes the measured tint into the geometry attribute.
  const city = createCityLook(THREE, { brick: null });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(4, 6, 3), new THREE.MeshStandardMaterial({ color: '#3a2a28', userData: { ...base, tintSource: 'measured' } }));
  wall.material.userData = { ...base, tintSource: 'measured' };
  city.dress(wall, { lit: false });
  assert.equal(Math.round(wall.geometry.getAttribute('tint').getX(0) * 255), hexToRgb(cityLookTint('brick', '#3a2a28', 'measured'))[0]);
  assert.equal(wall.userData.citySlot.source, 'measured');
});

test('review corrections: light slate keeps its lightness, mid-grey joinery and dark stone keep their colour (flag on only)', () => {
  // Dark slate (the landmark kit's #4a525d): the city's default measured slate, not the lightest (re-level 2026-10-30);
  // near-black slate the darkest measured one.
  assert.equal(cityLookTint('slate', '#4a525d'), CITY_ROOF.slate[0]);
  assert.equal(cityLookTint('slate', '#2a2e33'), CITY_ROOF.slate[1]);
  // Light slate / zinc: lighter than the lightest city tone, and ordered.
  const l = (hex: string) => rgbToHsl(hexToRgb(hex))[2];
  assert.ok(l(cityLookTint('slate', '#707e86')) > l(cityTint('slate', '#707e86')));
  assert.ok(l(cityLookTint('slate', '#8f9698')) > l(cityLookTint('slate', '#707e86')));
  // The builders' default grey-green frame stays; white frames still take the city cream; dark frames unchanged.
  assert.equal(cityLookTint('frame', '#9daaa8'), '#9daaa8');
  assert.equal(cityLookTint('frame', '#efeadb'), cityTint('frame', '#efeadb'));
  assert.equal(cityLookTint('frame', '#303b43'), cityTint('frame', '#303b43'));
  // Dark stone keeps its colour; pale stone takes the city stone.
  assert.equal(cityLookTint('stone', '#7c7870'), '#7c7870');
  assert.equal(cityLookTint('stone', '#cfc2a6'), cityTint('stone', '#cfc2a6'));
  // Grey brick stays neutral (no hue cast from the saturation floor); brick-coloured brick is the palette mapping.
  assert.ok(rgbToHsl(hexToRgb(cityLookTint('brick', '#696a65')))[1] < 0.12);
  assert.ok(rgbToHsl(hexToRgb(cityTint('brick', '#696a65')))[1] >= 0.119);
  assert.equal(cityLookTint('brick', '#9a5240'), cityTint('brick', fitStockBrick('#9a5240')));
  // A red-brown roof named slate takes the pantile tint.
  assert.equal(cityLookTint('slate', '#7d5144'), cityTint('roofTile', '#7d5144'));
  // Every other slot is the palette mapping.
  for (const slot of ['stucco', 'door', 'glass', 'roofTile', 'bitumen', 'paint'] as const) assert.equal(cityLookTint(slot, '#8a7656'), cityTint(slot, '#8a7656'), slot);
});

test('measured glass samples the grey pane with the authored tint; measured brick keeps the canal brick whatever the year', () => {
  const glass = SLOT_LAYERS[slotLayerOf('glass', { source: 'measured' })];
  assert.equal(glass.cell, 'glassTint');
  // Same pane behaviour as the unmeasured glass: per-pane UVs clamped, sky tint when lit, no gain.
  const plain = SLOT_LAYERS[slotLayerOf('glass')];
  assert.equal(plain.cell, 'glass');
  assert.deepEqual([glass.clampUv, glass.skyTint, glass.litGain, glass.tileM], [plain.clampUv, plain.skyTint, plain.litGain, plain.tileM]);
  for (const hex of ['#1e262c', '#8e9ea4']) {
    assert.equal(cityLookTint('glass', hex), '#ffffff', 'unmeasured glass: unchanged');
    assert.equal(cityLookTint('glass', hex, 'measured'), cityMeasuredGlassTint(hex));
  }
  // The 20th-century brick is painted lighter (BRICK20_CELL_MEAN 238 vs 225): a measured tint divides by the canal
  // brick's mean, so a measured wall samples that cell in every era; unmeasured brick keeps the era variant.
  assert.equal(SLOT_LAYERS[slotLayerOf('brick', { year: 2004, source: 'measured' })].cell, 'brick');
  assert.equal(SLOT_LAYERS[slotLayerOf('accent', { year: 1934, source: 'measured' })].cell, 'brick');
  assert.equal(SLOT_LAYERS[slotLayerOf('brick', { year: 2004 })].cell, 'brick20');
  // dress: the glass extra reaches the attributes (Houthavenkade 26's reflective glass, Waagdragerhof's dark glass).
  const city = createCityLook(THREE, { brick: null });
  const pane = (hex: string, source?: string) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 2), new THREE.MeshStandardMaterial({ color: hex }));
    m.material.userData = { materialSlot: 'glass', tint: hex, ...(source ? { tintSource: source } : {}) };
    return m;
  };
  const dark = pane('#1e262c', 'measured'), pale = pane('#8e9ea4', 'measured'), kit = pane('#2a3a42'), kitPale = pane('#8e9ea4');
  const named = pane('#8e9ea4'); named.material.userData.materialSlotSource = 'inferred';
  for (const m of [dark, pale, kit, kitPale, named]) city.dress(m, { lit: false, year: 2018 });
  const tintOf = (m: any) => [0, 1, 2].map(i => Math.round(m.geometry.getAttribute('tint').getComponent(0, i) * 255));
  assert.deepEqual(tintOf(dark), hexToRgb(cityMeasuredGlassTint('#1e262c')));
  assert.deepEqual(tintOf(pale), hexToRgb(cityMeasuredGlassTint('#8e9ea4')));
  // 2026-12-01: an authored kit glass (a block face's #2a3a42) is drawn in its colour; a pale one is not glass and keeps the stock pane.
  assert.deepEqual(tintOf(kit), hexToRgb(cityMeasuredGlassTint('#2a3a42')));
  assert.deepEqual(tintOf(kitPale), [255, 255, 255]);
  // Glass found by name keeps the stock pane (the unmeasured floor).
  assert.deepEqual(tintOf(named), [255, 255, 255]);
  assert.equal(SLOT_LAYERS[dark.userData.citySlot.layer].cell, 'glassTint');
  assert.equal(SLOT_LAYERS[kit.userData.citySlot.layer].cell, 'glassTint');
  assert.equal(SLOT_LAYERS[named.userData.citySlot.layer].cell, 'glass');
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.MeshStandardMaterial());
  wall.material.userData = { materialSlot: 'brick', tint: '#4a302b', tintSource: 'measured' };
  city.dress(wall, { lit: false, year: 2004 });
  assert.equal(SLOT_LAYERS[wall.userData.citySlot.layer].cell, 'brick');
});


test('re-level 2026-10-30: level 1 under the sunny rig, 0.9 under the legacy one', () => {
  assert.equal(cityLitLevel('sunny'), 1);
  assert.equal(cityLitLevel('legacy'), 0.9);
  assert.equal(CITY_LIT_LEVEL, CITY_LIT_LEVELS.sunny, 'the default look is sunny');
});

test('re-level 2026-10-30: level faces of an inferred slate roof are a flat roof, pitched faces stay slate', () => {
  const city = createCityLook(THREE, { brick: null });
  // A box: top face level (glTF +Y up), sides vertical; a tilted plane stays pitched.
  const deck = new THREE.Mesh(new THREE.BoxGeometry(10, 2, 10), Object.assign(new THREE.MeshStandardMaterial({ color: '#4a525d' }), { name: 'slate' }));
  const pitched = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), Object.assign(new THREE.MeshStandardMaterial({ color: '#4a525d' }), { name: 'slate' }));
  pitched.rotation.x = -Math.PI / 4;
  const root = new THREE.Group(); root.add(deck, pitched);
  city.dress(root, { lit: true, infer: true });
  const layers = (m: any) => new Set(Array.from(m.geometry.getAttribute('layer').array as Uint8Array));
  assert.deepEqual(layers(deck), new Set([slotLayerOf('slate'), slotLayerOf('bitumen')]));
  assert.deepEqual(layers(pitched), new Set([slotLayerOf('slate')]));
  const top = Array.from({ length: deck.geometry.getAttribute('normal').count }, (_, i) => i).find(i => deck.geometry.getAttribute('normal').getY(i) > 0.99)!;
  assert.equal(Math.round(deck.geometry.getAttribute('tint').getX(top) * 255), slotTintBytes('bitumen', '#4a525d')[0]);
  // A declared (recipe) slate is left as authored.
  const tagged = new THREE.Mesh(new THREE.BoxGeometry(10, 2, 10), new THREE.MeshStandardMaterial({ color: '#4a525d' }));
  tagged.material.userData = { materialSlot: 'slate', tint: '#4a525d' };
  city.dress(tagged, { lit: true });
  assert.deepEqual(layers(tagged), new Set([slotLayerOf('slate')]));
});

test('window grid: the flag rides on wall slot ordinals only, and absent changes nothing (lane newbuild-kit-20261110)', async () => {
  const { slotLayerOf, slotForMaterial, WINDOW_GRID_LAYER_FLAG, SLOT_LAYER_COUNT } = await import('./cityLook.ts');
  assert.ok(WINDOW_GRID_LAYER_FLAG >= SLOT_LAYER_COUNT && WINDOW_GRID_LAYER_FLAG * 2 <= 256, 'flag clear of the ordinals and inside a byte');
  for (const slot of ['brick', 'stucco', 'stone', 'accent'] as const) {
    assert.equal(slotLayerOf(slot, { windowGrid: true }), slotLayerOf(slot) + WINDOW_GRID_LAYER_FLAG, slot);
    assert.equal(slotLayerOf(slot, { windowGrid: true, year: 2018 }), slotLayerOf(slot, { year: 2018 }) + WINDOW_GRID_LAYER_FLAG, slot);
  }
  for (const slot of ['glass', 'door', 'frame', 'roofTile', 'slate', 'bitumen', 'paint'] as const) assert.equal(slotLayerOf(slot, { windowGrid: true }), slotLayerOf(slot), slot);
  // The GLB extra reaches the hints; a material without it is read as before.
  assert.deepEqual(slotForMaterial({ userData: { materialSlot: 'brick', tint: '#884433', windowGrid: true } }, false), { slot: 'brick', tint: '#884433', inferred: false, windowGrid: true });
  assert.equal(slotForMaterial({ userData: { signLabel: true, materialSlot: 'brick', tint: '#884433' } }, true), null, 'letters keep their own texture');
  assert.deepEqual(slotForMaterial({ userData: { materialSlot: 'brick', tint: '#884433' } }, false), { slot: 'brick', tint: '#884433', inferred: false });
});

test('coplanar parts: a trim always wins from the wall in its plane, by less than a real step (note 4f960194, Rijksmuseum)', async () => {
  const { COPLANAR_MAX_M, coplanarShare } = await import('./cityLook.ts');
  for (const wall of ['brick', 'brick20', 'stucco', 'whiteStucco'] as const) for (const trim of ['stone', 'glass', 'door', 'white'] as const) for (const d of [5, 30, 90, 400]) {
    // The worst tints: the wall's pushes it forward most, the trim's not at all.
    const gap = (coplanarShare(trim, d, 0) - coplanarShare(wall, d, 1)) * d;
    assert.ok(gap > 0, `${trim} in front of ${wall} at ${d} m`);
    // A 24-bit depth buffer with the near plane at 0.3 m steps d^2 / (0.3 * 2^24) metres.
    if (d <= 90) assert.ok(gap > 2 * d * d / (0.3 * 2 ** 24), `${trim}/${wall} at ${d} m: ${(gap * 1000).toFixed(2)} mm is more than two depth steps`);
    assert.ok(coplanarShare(trim, d, 1) * d <= COPLANAR_MAX_M + 1e-9 && COPLANAR_MAX_M < 0.025, `${trim} at ${d} m moves less than the audit's least step`);
  }
});

test("an open bay's dark lining keeps its place on screen and gives way to the shop's room", () => {
  const uniforms = createCityUniforms(THREE), slot: CityVariant = { lit: true, kind: 'slot', uv: 'box' };
  const plain = createCityLookMaterial(THREE, slot, uniforms), lining = createCityLookMaterial(THREE, { ...slot, lining: true }, uniforms);
  assert.ok('CITY_LINING' in lining.defines); assert.ok(!('CITY_LINING' in plain.defines));
  assert.notEqual(lining.customProgramCacheKey(), plain.customProgramCacheKey());
  const lib = THREE.ShaderLib.lambert, shader = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: THREE.UniformsUtils.clone(lib.uniforms) };
  lining.onBeforeCompile(shader, null);
  assert.match(shader.vertexShader, /#ifdef CITY_LINING[\s\S]*gl_Position\.z = /); assert.doesNotMatch(shader.vertexShader, /gl_Position\.[xyw]+ =/);
});
test('sign letters keep the font texture they are cut from, whatever slot their colour was given', () => {
  const material = Object.assign(new THREE.MeshStandardMaterial({ map: new THREE.Texture() }), { userData: { signLabel: true, materialSlot: 'stucco', tint: '#ebe7e2' } });
  assert.equal(slotForMaterial(material, true), null);
  assert.equal(slotForMaterial(Object.assign(material, { userData: { materialSlot: 'stucco', tint: '#ebe7e2' } }), true)?.slot, 'stucco');
});

test('a chunk wall stays under the brick cap after its photo gain, measured or not', () => {
  const chroma = ([r, g, b]: readonly number[]) => { const [, a, c] = rgbToLab([r, g, b]); return Math.hypot(a, c); };
  const nassau = chunkWallExposure('face-nassau-145-152');
  for (const [hex, source] of [['#9c674a', 'measured'], ['#a77457', 'measured'], ['#9c674a', null]] as const) {
    const free = slotTintBytes('brick', hex, source, 'sunny', '#b8b897', nassau), held = slotTintBytes('brick', hex, source, 'sunny', '#b8b897', nassau, false, true);
    assert.ok(chroma(held) <= DRAWN_BRICK_CAP + 0.7, `${hex} draws chroma ${chroma(held).toFixed(1)}`);
    if (source) assert.ok(chroma(free) > 35, 'the fault: the gain alone draws orange');
  }
  assert.deepEqual(slotTintBytes('brick', '#745243', 'measured', 'sunny', '#bbb99a', nassau, false, true), slotTintBytes('brick', '#745243', 'measured', 'sunny', '#bbb99a', nassau), 'a brown wall is untouched');
});
