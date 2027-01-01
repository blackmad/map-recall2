import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ExtraSink, WALL_COMPONENTS, type ExtraContext } from './facadeExtras.js';
import { ORNAMENT_COMPONENTS } from './facadeOrnaments.js';
import { layoutRun } from './facadeLayout.js';
import type { FacadeStyle } from './genericFacades.js';
import { buildFeatureChunk } from './threeBuildingFeatures.js';

// Feedback 5fe14920-9dc3-4515-a96e-93656e44c1c3 (Leidsegracht near Wim Sonneveldbrug,
// NL.IMBAG.Pand.0363100012169866, eaves 5.14 m, pitched roof to 9.74 m):
// "what ar ethese floating white lines" — storeysThatFit used Math.max(1, ...), so on a
// single-storey wall (c.layout.storeys === 0), stucco-hoods drew a phantom first-upper-storey
// row of white horizontal mouldings at z = 7.79..8.06 m floating in front of the sloped roof.
// The same bug affected white-lintels, window-sills (k=0), school-window-bars, gable-stone,
// satellite-dishes, and house-flag.

const STYLES: readonly FacadeStyle[] = ['canal', 'c19', 'school', 'postwar', 'modern', 'tower'];
const CROWN_ALLOW = new Set(['corbel-roofline', 'stepped-parapet', 'cornice-vases', 'school-tower']);

// A new-build wall has two floors from 4.6 m (TWO_FLOORS_M, 2026-12-25): its one-floor case is a lower wall.
function singleStoreyWall(style: FacadeStyle, heightM = style === 'modern' ? 4.5 : 5.14): ExtraContext {
  const len = 12;
  const layout = layoutRun(style, [len], heightM, 42, true);
  assert.ok(layout, `${style} at ${heightM} m should produce a layout`);
  assert.equal(layout.storeys, 0, `${style} at ${heightM} m should have 0 upper storeys`);
  return {
    id: 'NL.IMBAG.Pand.0363100012169866',
    style,
    wallKey: 'w0',
    f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1, len },
    base: 0,
    top: heightM,
    layout,
    wallHex: '#8c5b4d',
    accentHex: '#efece4',
    groundLevel: true,
    streetSide: true,
    shopfront: false,
    roofKind: 'pitched',
  };
}

test('no non-crown wall or ornament extra floats above a single-storey wall (storeys === 0)', () => {
  const all = [...WALL_COMPONENTS, ...ORNAMENT_COMPONENTS];
  for (const comp of all) {
    if (CROWN_ALLOW.has(comp.id)) continue;
    for (const style of STYLES) {
      if (!comp.styles.includes(style)) continue;
      let tested = 0;
      for (const h of [3.2, 3.8, 4.5, 5.14]) {
        const layout = layoutRun(style, [12], h, 42, true);
        if (!layout || layout.storeys !== 0) continue;
        tested++;
        const c = singleStoreyWall(style, h);
        const sink = new ExtraSink(2000);
        comp.build(c, sink, 0.3);
        let maxZ = -Infinity;
        for (const t of sink.tris) for (const p of t.p) if (p[2] > maxZ) maxZ = p[2];
        assert.ok(maxZ <= h + 0.1, `${comp.id} (${style}, h=${h}) emitted z=${maxZ.toFixed(2)} above wall top ${h}`);
      }
      assert.ok(tested > 0, `${comp.id} (${style}) should be tested at least once with storeys === 0`);
    }
  }
});

test('window-sills still draws ground-floor sills on a single-storey wall, without floating upper sills', () => {
  const sills = ORNAMENT_COMPONENTS.find(c => c.id === 'window-sills')!;
  const c = singleStoreyWall('canal', 5.14);
  const sink = new ExtraSink(2000);
  sills.build(c, sink, 0.5);
  assert.ok(sink.tris.length > 0, 'ground-floor sills still draw');
  const maxZ = Math.max(...sink.tris.flatMap(t => t.p.map(p => p[2])));
  assert.ok(maxZ < 3.0, `only ground-floor sills should draw, got maxZ=${maxZ.toFixed(2)}`);
});

test('multi-storey walls still draw stucco-hoods, white-lintels, gable-stone and house-flag', () => {
  const check = (id: string, style: FacadeStyle) => {
    const comp = [...WALL_COMPONENTS, ...ORNAMENT_COMPONENTS].find(x => x.id === id)!;
    const len = 12, h = 11.5;
    const layout = layoutRun(style, [len], h, 42, true);
    assert.ok(layout && layout.storeys >= 2);
    const c: ExtraContext = {
      id: 'NL.IMBAG.Pand.test-multi', style, wallKey: 'w0',
      f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1, len },
      base: 0, top: h, layout, wallHex: '#8c5b4d', accentHex: '#efece4',
      groundLevel: true, streetSide: true, shopfront: false, roofKind: 'pitched',
    };
    const sink = new ExtraSink(2000);
    comp.build(c, sink, 0.3);
    assert.ok(sink.tris.length > 0, `${id} should still emit geometry on multi-storey walls`);
  };
  check('stucco-hoods', 'canal');
  check('white-lintels', 'canal');
  check('gable-stone', 'canal');
  check('house-flag', 'canal');
});

test('feedback 2026-12-17 (Pieter Calandlaan, white plate above Broodjeszaak Polat): no postwar wall dices satellite dishes', () => {
  const all = [...WALL_COMPONENTS, ...ORNAMENT_COMPONENTS];
  assert.ok(!all.some(x => x.id === 'satellite-dishes'), 'the satellite-dishes extra is retired');
  // No postwar extra draws a free-standing white plate well off the wall (the dish stood 0.9..0.95 m out).
  for (const comp of all.filter(x => x.styles.includes('postwar'))) {
    const len = 12, h = 11.5, layout = layoutRun('postwar', [len], h, 42, true)!;
    const c: ExtraContext = {
      id: 'NL.IMBAG.Pand.0363100012124357', style: 'postwar', wallKey: 'w0',
      f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1, len },
      base: 0, top: h, layout, wallHex: '#8c5b4d', accentHex: '#efece4',
      groundLevel: true, streetSide: true, shopfront: true, roofKind: 'flat',
    };
    const sink = new ExtraSink(4000);
    comp.build(c, sink, 0.3);
    const floating = sink.tris.filter(t => t.hex === '#e9e7e2' && t.p.every(p => p[1] > 0.5));
    assert.equal(floating.length, 0, `${comp.id} draws a white plate off the wall`);
  }
});

test('regression 5fe14920: NL.IMBAG.Pand.0363100012169866 emits no floating extras above its 5.14 m eaves', () => {
  const feat = {
    type: 'Feature' as const,
    properties: {
      id: 'NL.IMBAG.Pand.0363100012169866',
      tier: 3,
      minHeight: 0,
      height: 9.74,
      constructionYear: 1812,
      roofSlot: 'slate',
      roofMeasured: '#5a5a5a',
      roofConfidence: 1,
      roofDormer: true,
      facadeStyle: 'canal',
      facade: 'canal-priorBrickRed',
      sideColour: '#8c5b4d',
      groundColour: '#8c5b4d',
      groundFloorHeightM: 3.2,
      roofPlanned: true,
      roofShape: 'pitched',
      roofEavesHeightM: 5.14,
      shopTemplate: ['brownBar', 4.880635, 52.365577, 'STUDENTEN'],
      shopQuiet: true,
    },
    geometry: {
      type: 'Polygon' as const,
      coordinates: [[[4.880648, 52.365739], [4.880565, 52.365716], [4.880568, 52.365711], [4.880446, 52.365679], [4.880507, 52.365596], [4.880554, 52.365547], [4.880738, 52.365615], [4.880648, 52.365739]]],
    },
  };
  const chunk = buildFeatureChunk([feat], 'photo', 'extras');
  let maxZ = -Infinity;
  for (let i = 2; i < chunk.positions.length; i += 3) if (chunk.positions[i] > maxZ) maxZ = chunk.positions[i];
  assert.ok(maxZ <= 5.2, `expected no extras above 5.14 m eaves, got maxZ=${maxZ.toFixed(2)}`);
});
