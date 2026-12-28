import { SANS_PAGE } from './retailLogos.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { buildingWallExtras } from './facadeExtras.js';
import { ExtraSink, type ExtraContext } from './facadeExtraCore.js';
import { SHOP_INTERIOR_FRAGMENT_DECLS } from './look/shopInteriorGlsl.js';
import { Builder, FRONT, ROOM_JOIN_GAP_M, retailFrontTris, roomShell, templateBladeAt } from './retailFront.js';
import { shopBoardCapTop } from './shopCornice.js';
import { signatureQuads } from './shopSignature.js';
import { SHOP_SIGN_CLEAR_COMPONENTS, shopSignClearFloor } from './shopVerticals.js';
import { logoAtlasCells, wordColours } from './signFlush.js';
import { meshBuildingFor } from './threeBuildingFeatures.js';

const WALL = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 6 };

function makeCtx(overrides: Partial<ExtraContext> = {}): ExtraContext {
  return {
    id: 'test-shop-wall',
    style: 'c19',
    period: 'c19',
    wallKey: '0,0',
    f: WALL,
    base: 0,
    top: 12,
    layout: { bays: 3, bayWidthM: 2, storeys: 3, groundM: 3.2, storeyM: 2.9, doorBays: [0] },
    wallHex: '#7a4938',
    accentHex: '#f1ece2',
    groundLevel: true,
    streetSide: true,
    shopfront: true,
    ...overrides,
  };
}

test('logoAtlasCells returns the 2x4 logo cells for page 0 (excluding glyph cell 7) and page 1', () => {
  const p0 = logoAtlasCells(0, 7, 512);
  assert.equal(p0.length, 7);
  assert.deepEqual(p0[0], [0, 0, 256, 128]);
  assert.deepEqual(p0[6], [0, 384, 256, 512]);
  const p1 = logoAtlasCells(1, 3, 512);
  assert.equal(p1.length, 3);
  assert.deepEqual(p1[2], [0, 128, 256, 256]);
});

test('paintCrispLetterPages passes chainPage and primary logoPage to paintLogoLayer', () => {
  const src = fs.readFileSync(new URL('./look/paintLookAtlas.ts', import.meta.url), 'utf8');
  assert.match(src, /paintLogoLayer\(colour, mask, k, size, LOGO_ATLAS_PATH, false, undefined, 0\)/);
  assert.match(src, /paintLogoLayer\(colour, mask, k, size, LOGO_ATLAS_2_PATH, false, undefined, 1\)/);
  assert.match(src, /paintLogoLayer\(colour, mask, k, size, chainLogoPath\(off - CHAIN_LOGO_BASE\), false, off - CHAIN_LOGO_BASE\)/);
});

test('unlit fascia logo quads match look.lit=false and blade sideGlyph follows wordColours', () => {
  // 'cafe' has look.lit = false; passing a logo must not force lit=true on the logo quad.
  const tris = retailFrontTris(
    { template: 'cafe', seed: 'unlit-logo', letters: 50, logo: { layer: 51, rect: [0, 0, 0.5, 0.5], aspect: 2 } },
    WALL, 0, 6, 0, 3.2,
  );
  const logoTris = tris.filter(t => t.layer === 51);
  assert.ok(logoTris.length >= 2, 'emits fascia logo quad');
  assert.ok(logoTris.every(t => !t.lit), 'unlit fascia logo quad stays unlit so shade matches fascia board');

  // sideGlyph on a blade sign follows wordColours(ink, board) under signFlush (default on).
  const b = new Builder(WALL);
  b.sideGlyph('A', 0.2, 1, 0.42, 2.8, 0.42, 50, '#d0101b', '#ebe6dc', false);
  const bladeGlyphTris = b.out.filter(t => t.layer === 50 + SANS_PAGE);
  assert.ok(bladeGlyphTris.length >= 2, 'emits blade glyph quad');
  const wc = wordColours('#d0101b', '#ebe6dc', true);
  assert.equal(bladeGlyphTris[0].hex, wc.hex, 'blade glyph tint matches signFlush board channel');
  assert.equal(bladeGlyphTris[0].accentHex, wc.accentHex, 'blade glyph accent matches signFlush ink channel');
});

test('ground-floor doorway frames, stoops, plinths, shutters, and ground flower boxes are suppressed on shopfront walls', () => {
  const groundExtras = ['door-surround', 'portiek', 'brick-door-arch', 'door-pediment', 'door-canopy', 'stoop', 'double-stoop', 'stone-plinth-band', 'shutters-3d', 'ground-flower-boxes'];
  for (const id of groundExtras) {
    const shopSink = new ExtraSink(500);
    buildingWallExtras([makeCtx({ style: id === 'brick-door-arch' || id === 'stone-plinth-band' ? 'school' : 'canal', period: id === 'brick-door-arch' || id === 'stone-plinth-band' ? 'school' : 'canal', shopfront: true, onlyExtras: [id], registerForce: [id] })], shopSink);
    assert.equal(shopSink.tris.length, 0, `${id} must emit 0 triangles on a shopfront ground wall`);
  }
  // Residential wall still draws door-surround.
  const houseSink = new ExtraSink(500);
  buildingWallExtras([makeCtx({ style: 'canal', period: 'canal', shopfront: false, onlyExtras: ['door-surround'], registerForce: ['door-surround'] })], houseSink);
  assert.ok(houseSink.tris.length > 0, 'residential wall still draws door-surround');
});

test('low ground storey clamps storefront fascia cap below base + groundM (2nd-floor window sills)', () => {
  const groundM = 2.45;
  const tris = retailFrontTris({ template: 'cafe', seed: 'low-ground', word: 'DIONYSOS', letters: 50 }, WALL, 0, 5, 0, groundM);
  const maxZ = Math.max(...tris.flatMap(t => t.p.map(p => p[2])));
  assert.ok(maxZ <= groundM + 1e-6, `storefront top ${maxZ.toFixed(3)} must not exceed groundM ${groundM}`);
});

test('kitWall landmark buildings suppress retailFront, shopfront, signature, and chain', () => {
  const feature = {
    type: 'Feature',
    id: 'NL.IMBAG.Pand.0363100012174226',
    properties: {
      height: 18,
      minHeight: 0,
      facade: 'canal',
      facadeStyle: 'canal',
      kitWall: 'plain',
      kitWallHex: '#8d5b44',
      shop: true,
      shopfront: true,
      shopTemplate: ['cafe', 4.883763, 52.374374, 'TEST'],
      shopSignature: [4.883763, 52.374374],
    },
    geometry: {
      type: 'Polygon',
      coordinates: [[[4.8837, 52.3743], [4.8838, 52.3743], [4.8838, 52.3744], [4.8837, 52.3744], [4.8837, 52.3743]]],
    },
  };
  const b = meshBuildingFor(feature as any, 'photo')!;
  assert.equal(b.retailFront, undefined, 'kitWall suppresses retailFront');
  assert.equal(b.shopfront, false, 'kitWall suppresses shopfront');
  assert.equal(b.shop, false, 'kitWall suppresses shop');
  assert.equal(b.signature, undefined, 'kitWall suppresses signature');
  assert.equal(b.chain, undefined, 'kitWall suppresses chain');
});

test('templateBladeAt moves to pier edge outside fascia word bounds and clears awnings', () => {
  // Word occupies [0.24, 5.76]: standard 0.30 inset collides, so blade moves to pier edge (0.14) outside the word.
  const at = templateBladeAt('start', 0, 6, undefined, [0.35, 5.65], true);
  assert.ok(at !== null && at <= 0.2, `expected pier edge placement outside word, got ${at}`);

  // With an awning on a blade template, blade bottom stays above fascia bottom + 0.02 (clear of awning).
  const groundM = 3.2;
  const top = groundM - FRONT.fasciaGapM;
  const bottom = top - FRONT.fasciaM;
  const tris = retailFrontTris(
    { template: 'apotheek', seed: 'blade-awning', word: 'APOTHEEK', letters: 50, awning: '#1f5a38' },
    WALL, 0, 6, 0, groundM,
  );
  // Blade box projects to o = 0.68 with normal along +/-x (x = 0.14 +/- 0.045), z around fascia.
  const bladeBoxes = tris.filter(t => Math.abs(t.n[0]) > 0.5 && t.p.some(p => -p[1] > 0.6 && -p[1] < 0.72));
  assert.ok(bladeBoxes.length > 0, 'blade sign emitted with awning');
  const minBladeZ = Math.min(...bladeBoxes.flatMap(t => t.p.map(p => p[2])));
  assert.ok(minBladeZ >= bottom + 0.019, `blade min z ${minBladeZ.toFixed(3)} must clear awning below ${bottom.toFixed(3)}`);
});

test('balconies and trim/corbel boxes clamp above shopBoardCapTop on shopfront walls', () => {
  const cap = shopBoardCapTop(0, 3.2);
  assert.ok(SHOP_SIGN_CLEAR_COMPONENTS.has('iron-balconies'));
  assert.ok(SHOP_SIGN_CLEAR_COMPONENTS.has('window-sills'));
  assert.equal(shopSignClearFloor('iron-balconies', true, cap), cap);
  assert.equal(shopSignClearFloor('iron-balconies', false, cap), null);

  const sink = new ExtraSink(500);
  buildingWallExtras([makeCtx({ shopfront: true, onlyExtras: ['iron-balconies'], registerForce: ['iron-balconies'] })], sink);
  if (sink.tris.length > 0) {
    const minZ = Math.min(...sink.tris.flatMap(t => t.p.map(p => p[2])));
    assert.ok(minZ >= cap - 1e-6, `balcony/corbel min z ${minZ.toFixed(3)} must stay above shop board cap ${cap.toFixed(3)}`);
  }
});

test('signatureQuads skips blade sign on a heavily chamfered wall', () => {
  const wall = { x0: 0, y0: 0, x1: 1.0, y1: 0, len: 1.0, nx: 0, ny: -1, hole: false };
  const quads = signatureQuads(0.5, -0.5, wall, [wall], 0, 3.2, '#b04020');
  assert.equal(quads.length, 0, 'heavily trimmed short wall emits neither awning nor protruding blade sign');
});

test('roomShell joins bays across a recessed doorway and parallax shader omits internal partition walls', () => {
  assert.ok(ROOM_JOIN_GAP_M >= 1.5, 'ROOM_JOIN_GAP_M spans recessed doorway width');
  const segs: Array<[number, number]> = [[0.2, 2.2], [3.5, 5.8]]; // 1.3 m door gap
  const left = roomShell(segs, () => true, 0);
  const right = roomShell(segs, () => true, 1);
  assert.deepEqual(left.sides, [true, false], 'left bay omits inner partition wall beside door');
  assert.deepEqual(right.sides, [false, true], 'right bay omits inner partition wall beside door');
  assert.match(SHOP_INTERIOR_FRAGMENT_DECLS, /aspect > 1\.2 \? min\(tz, ty\) : min\(tz, min\(tx, ty\)\)/);
  assert.doesNotMatch(SHOP_INTERIOR_FRAGMENT_DECLS, /counterEdge/);
});
