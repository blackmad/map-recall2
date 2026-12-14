import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ExtraSink, EXTRA_BUDGET, cutsGlass, wallExtras, type ExtraContext } from './facadeExtras.js';
import { fitBandToSpandrel, spandrelBounds } from './facadeOrnaments.js';
import type { Openings } from './facadeOpenings.js';
import {
  BRICK_HUE_MAX,
  BRICK_HUE_MIN,
  BRICK_YELLOW_C_MAX,
  PAINTED_FAMILIES,
  calibrateBrickWallHex,
  labOf,
  measuredPandWall,
  runMeasuredWall,
  type WallFamily,
} from './look/wallFamilies.js';
import { BRICK_TONE, brickToneHex } from './look/c19Windows.js';
import TABLE from './look/wall-families.json' with { type: 'json' };
import { RETURN_STREET_M, streetSeen } from './blockFace/returnGrid.js';

const tightOpenings: Openings = {
  upper: { axes: [0.25, 0.75], width: 0.34, sill: 0.04, head: 0.94 },
  ground: { axes: [0.25, 0.75], width: 0.34, sill: 0.15, head: 0.96 },
  doorWindow: { axes: [0.75], width: 0.34, sill: 0.15, head: 0.96 },
  door: { axis: 0.25, width: 0.24, bottom: 0, top: 0.85, fanlight: true },
};

const makeWall = (over: Partial<ExtraContext> = {}): ExtraContext => ({
  id: 'NL.IMBAG.Pand.0363100012999999',
  style: 'c19',
  period: 'c19',
  wallKey: 'front',
  f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 9.0 },
  base: 0,
  top: 13.5,
  layout: { bays: 3, bayWidthM: 3.0, groundM: 3.6, storeys: 3, storeyM: 3.2, doorBays: [0] },
  wallHex: '#8f4833',
  accentHex: '#ffffff',
  groundLevel: true,
  streetSide: true,
  openings: tightOpenings,
  ...over,
});

test('4deb07f5 / b30b310f: floor-cornices, string-courses, ribbon-bands, and floor-slab-edges never cut window glass', () => {
  // Tall openings + wide bandM: previously sliced straight across window glass.
  for (const id of ['floor-cornices', 'string-courses'] as const) {
    const c = makeWall({ bandM: 0.4, onlyExtras: [id], registerForce: [id] });
    const sink = new ExtraSink(EXTRA_BUDGET.building);
    wallExtras(c, sink);
    assert.ok(!cutsGlass(c, sink.tris), `${id} with bandM=0.4 must not cut glass`);
  }

  // Row wall with traced windows crossing floor lines: floor-cornices and string-courses must never cut row windows.
  const rowWindows = [
    { x0: 0.5, x1: 1.7, z0: 3.55, z1: 6.2, storey: 1 },
    { x0: 3.5, x1: 4.7, z0: 3.55, z1: 6.2, storey: 1 },
    { x0: 0.5, x1: 1.7, z0: 6.75, z1: 9.4, storey: 2 },
    { x0: 3.5, x1: 4.7, z0: 6.75, z1: 9.4, storey: 2 },
  ];
  for (const id of ['floor-cornices', 'string-courses'] as const) {
    const c = makeWall({
      onlyExtras: [id],
      registerForce: [id],
      rowDress: { windows: rowWindows },
    });
    const sink = new ExtraSink(EXTRA_BUDGET.building);
    wallExtras(c, sink);
    assert.ok(!cutsGlass(c, sink.tris), `row ${id} must not cut row windows`);
  }

  // School ribbon-bands and modern curtain-wall floor-slab-edges must stay clear of glass.
  const schoolWall = makeWall({ style: 'school', period: 'school', onlyExtras: ['ribbon-bands'], registerForce: ['ribbon-bands'] });
  const schoolSink = new ExtraSink(EXTRA_BUDGET.building);
  wallExtras(schoolWall, schoolSink);
  assert.ok(!cutsGlass(schoolWall, schoolSink.tris), 'ribbon-bands must not cut glass');

  const curtainWall = makeWall({
    style: 'modern',
    period: 'modern',
    openings: {
      ...tightOpenings,
      upper: { axes: [0.5], width: 0.9, sill: 16 / 310, head: 302 / 310 },
      ribbon: true,
    },
    onlyExtras: ['floor-slab-edges'],
    registerForce: ['floor-slab-edges'],
  });
  const modernSink = new ExtraSink(EXTRA_BUDGET.building);
  wallExtras(curtainWall, modernSink);
  assert.ok(!cutsGlass(curtainWall, modernSink.tris), 'floor-slab-edges must not cut curtain glass');
});

test('fitBandToSpandrel suppresses bands when no clear spandrel exists and preserves bands that already fit', () => {
  // Zero spandrel: head of storey 0 touches sill of storey 1.
  const zeroSpandrel = makeWall({
    openings: {
      ...tightOpenings,
      upper: { axes: [0.5], width: 0.5, sill: 0.0, head: 1.0 },
    },
  });
  const [lo, hi] = spandrelBounds(zeroSpandrel, 1);
  assert.ok(hi - lo < 0.035);
  assert.equal(fitBandToSpandrel(zeroSpandrel, 1, 6.75, 6.85), null);

  // Roomy spandrel: band already inside stays byte-identical.
  const roomy = makeWall({
    openings: {
      ...tightOpenings,
      upper: { axes: [0.5], width: 0.4, sill: 0.22, head: 0.8 },
      ground: { axes: [0.5], width: 0.4, sill: 0.25, head: 0.8 },
    },
  });
  assert.deepEqual(fitBandToSpandrel(roomy, 1, 6.77, 6.84), [6.77, 6.84]);
});

test('3b54d64d / 181b51e6: wide canal-facing flanks up to RETURN_STREET_M see the opposite quay street', () => {
  assert.ok(RETURN_STREET_M >= 45, `RETURN_STREET_M (${RETURN_STREET_M}) covers wide canals`);
  // Wall at y=0 facing north (0, 1); canal quay street 38 m across the water.
  const seen = streetSeen(
    [[0, 0], [4, 0], [8, 0]],
    [0, 1],
    [{ a: [-20, 38], b: [30, 38], name: 'Bilderdijkkade' }],
    [],
  );
  assert.ok(seen, 'canal-facing flank 38 m from opposite quay sees the street');
  assert.equal(seen!.name, 'Bilderdijkkade');
});

test('e649702b / 21d4416d: brick swatch calibration prevents pink/mauve and overly yellow bricks', () => {
  // Explicit pink/mauve regression cases from wall-families.json
  for (const pink of ['#b4606f', '#9f7679', '#a76b6e', '#b67f7c']) {
    const before = labOf(pink);
    const fixed = calibrateBrickWallHex(pink, 'red-brick');
    const after = labOf(fixed);
    assert.ok(after.h >= BRICK_HUE_MIN && after.h <= BRICK_HUE_MAX, `${pink} -> ${fixed} hue ${after.h} in brick range`);
    assert.ok(Math.abs(after.L - before.L) < 1.5, `${pink} keeps lightness`);
  }

  // Explicit overly yellow regression cases
  for (const yellow of ['#e9c889', '#dfba80', '#cdbb86', '#c3a367']) {
    const before = labOf(yellow);
    const fixed = calibrateBrickWallHex(yellow, 'buff-brick');
    const after = labOf(fixed);
    assert.ok(after.h <= BRICK_HUE_MAX + 1, `${yellow} -> ${fixed} hue ${after.h} <= ${BRICK_HUE_MAX}`);
    assert.ok(after.C <= BRICK_YELLOW_C_MAX + 1, `${yellow} -> ${fixed} chroma ${after.C} <= ${BRICK_YELLOW_C_MAX}`);
    assert.ok(Math.abs(after.L - before.L) < 1.5, `${yellow} keeps lightness`);
  }

  // Painted families pass through untouched.
  for (const fam of ['light-paint', 'dark-paint', 'grey-render'] as const) {
    assert.equal(calibrateBrickWallHex('#b4606f', fam), '#b4606f');
  }

  // Every measured brick pand in wall-families.json is within realistic brick bounds after measuredPandWall / runMeasuredWall.
  const pands = (TABLE as unknown as { pands: Record<string, [string, WallFamily]> }).pands;
  for (const [id, [, fam]] of Object.entries(pands)) {
    if (PAINTED_FAMILIES.has(fam)) continue;
    const draw = measuredPandWall(id)!;
    const c = labOf(draw.hex);
    if (c.C >= 8) assert.ok(c.h >= BRICK_HUE_MIN - 1 && c.h <= 300, `${id} (${draw.hex}) not pink/mauve: h=${c.h.toFixed(1)}`);
    if (c.C >= 12) assert.ok(c.h <= BRICK_HUE_MAX + 1.5, `${id} (${draw.hex}) not overly yellow hue: h=${c.h.toFixed(1)}`);
    if (c.h > 66 && c.C >= 12) assert.ok(c.C <= BRICK_YELLOW_C_MAX + 1.5, `${id} (${draw.hex}) not overly saturated yellow: C=${c.C.toFixed(1)}`);
  }

  // runMeasuredWall also calibrates brick values.
  const runPink = runMeasuredWall('#b4606f:0')!;
  assert.ok(labOf(runPink.hex).h >= BRICK_HUE_MIN);

  // buff-brick swatches toned via brickToneHex stay muted warm buff.
  const buffSwatches = (TABLE as { swatches: Record<string, string[]> }).swatches['buff-brick'];
  assert.ok(BRICK_TONE['buff-brick'].chromaKeep <= 0.6);
  for (const hex of buffSwatches) {
    const toned = labOf(brickToneHex(hex, 1, 'buff-brick'));
    assert.ok(toned.C <= BRICK_YELLOW_C_MAX + 1, `buff swatch ${hex} toned C=${toned.C.toFixed(1)} <= ${BRICK_YELLOW_C_MAX}`);
    assert.ok(toned.h <= BRICK_HUE_MAX, `buff swatch ${hex} toned h=${toned.h.toFixed(1)} <= ${BRICK_HUE_MAX}`);
  }
});
