// The ride notes of 2026-12-18 (shopNoteFixes.ts) as named regressions on the published shop-templates extract.
import { SANS_PAGE } from './retailLogos.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { NOTE_FIXES } from './shopNoteFixes.js';
import { applyNoteFixes } from './shopNoteFixesApply.js';
import { archetypeFor } from './shopProps/archetypes/theme.js';
import { refinedTemplateForFsq, studioTradeForTags } from './shopKinds2.js';
import { tradeTemplateForTags } from './shopTrades.js';
import { isGardenShed } from './gardenSheds.js';
import { kioskExcluded } from './utilityKiosk.js';
import { specBeside } from './storefrontSpecFit.js';
import { decorateShopTemplate, setShopTemplates, type ShopTemplateExtract } from './shopfronts.js';
import { FRONT, retailFrontTris } from './retailFront.js';
import { PROP_PAVEMENT_LIFT_M } from './shopPropGround.js';
import { DRAPE_TOL, SIDEWALK_TOP } from './ownGround/roadSurfaces.js';
import { buildFeatureChunk, meshBuildingFor, ORIGIN } from './threeBuildingFeatures.js';
import { BLOCK_RUN_ACCENT } from './groundFloor/synth.js';
import { SegmentGrid } from './streetFronts.js';

const ROOT = path.resolve(import.meta.dirname, '../..');
const read = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/extracts/amsterdam/shop-templates.json'), 'utf8'));

test('the published shop extract carries every ride-note fix (re-run scripts/retail-ground/apply-note-fixes.ts)', () => {
  const ext = read(), before = JSON.stringify(ext);
  applyNoteFixes(ext, NOTE_FIXES);
  assert.equal(JSON.stringify(ext), before, 'applying the fixes again changed the extract');
  for (const f of NOTE_FIXES) {
    const r = ext.buildings[f.pand];
    if (f.row) assert.deepEqual([ext.templates[r[0]], r[3], ext.names[f.pand]], [f.row.template, f.row.word, !f.row.word || f.row.word.startsWith('@') ? undefined : f.row.word], `${f.note} ${f.place}`);
    if (f.refine) assert.equal(ext.refine[f.pand], f.refine, f.note);
    if (f.layout) assert.deepEqual(ext.units[f.pand].map((u: unknown[]) => [ext.templates[u[0] as number], ...u.slice(1)]), f.layout.map(u => [u.template, ...u.s, u.word]), `${f.note} layout`);
  }
});

test('lingerie is a generic kind; the Spuistraat 44 fetish shops take the leather room', () => {
  assert.equal(studioTradeForTags({ shop: 'clothes', name: 'Evenstars Lingerie' }), 'lingerie');
  assert.equal(studioTradeForTags({ shop: 'clothes', clothes: 'underwear', name: 'Salon' }), 'lingerie');
  assert.equal(refinedTemplateForFsq('Salon de Lingerie', ['Retail > Fashion Retail > Lingerie Store']), 'lingerie');
  assert.equal(archetypeFor('lingerie', 'evenstars'), 'lingerie');
  for (const k of ['gays-gadgets', 'underground-fetish', 'mister-b']) assert.equal(archetypeFor('boutique', k), 'leather', k);
  assert.equal(tradeTemplateForTags({ shop: 'erotic', name: 'Underground Fetish' }), 'boutique');
});

const G = globalThis as Record<string, unknown>;

test('Zizou (1f246f14): small freestanding shop kiosk is never classified as a garden shed or utility kiosk', () => {
  const streets = new SegmentGrid(Float32Array.from([0, 100, 10, 100]), 25);
  const kiosk = {
    properties: {
      id: 'NL.IMBAG.Pand.0363100012243802',
      height: 3.65,
      shopTemplate: ['coffeeBar', 4.864584, 52.370504, 'ZIZOU'],
      shopKind: 'shopCafe',
    },
    geometry: {
      type: 'Polygon',
      coordinates: [[[4.86455, 52.37048], [4.86461, 52.37048], [4.86461, 52.37052], [4.86455, 52.37052], [4.86455, 52.37048]]],
    },
  };
  assert.equal(isGardenShed(kiosk, streets, { lng: 4.86458, lat: 52.3705 }), false);
  assert.equal(kioskExcluded(kiosk.properties), true);
  const shed = { ...kiosk, properties: { id: 'NL.IMBAG.Pand.shed', height: 2.6 } };
  assert.equal(isGardenShed(shed, streets, { lng: 4.86458, lat: 52.3705 }), true);
  assert.equal(kioskExcluded(shed.properties), false);
});

test('Mamas & Tapas (14ff83ed): specBeside draws MAMAS TAPAS beside Viswinkel Tol despite legacy slug mamas-tapas-63129', () => {
  const stamp: [number, number, number, number, number, number, string] = [
    4.873306, 52.374729, 4.873468, 52.374772, 0.3826955074875208, 1, 'mamas-tapas-63129',
  ];
  const row: [number, number, number, string] = [0, 4.873318, 52.374764, 'MAMAS TAPAS'];
  const beside = specBeside('Viswinkel Tol', stamp, undefined, row);
  assert.ok(beside, 'Mamas & Tapas outside Viswinkel Tol span should be placed beside the spec');
  assert.equal(beside.units.length, 1);
  assert.equal(beside.units[0][5], 'MAMAS TAPAS');
  const insideRow: [number, number, number, string] = [0, 4.87340, 52.374755, 'VISWINKEL TOL'];
  assert.equal(specBeside('Viswinkel Tol', stamp, undefined, insideRow), null);
});

test('Bloemenweelde (997f4167): decorateShopTemplate unifies puiPaint and puiDark across shopSpan siblings', () => {
  const p1 = 'NL.IMBAG.Pand.0363100012111602', p2 = 'NL.IMBAG.Pand.0363100012132346';
  const span: [number, number, number, number] = [4.8661863, 52.3701334, 4.866415, 52.370184];
  const ext: ShopTemplateExtract = {
    version: 1,
    templates: ['florist'],
    buildings: { [p1]: [0, 4.866249, 52.370148, 'BLOEMENWEELDE'], [p2]: [0, 4.866321, 52.370163, 'BLOEMENWEELDE'] },
    paint: { [p1]: '#3b3e3b', [p2]: '#dae7f1' },
    dark: [p1],
    spans: { [p1]: span, [p2]: span },
  };
  setShopTemplates(ext);
  try {
    const f1 = decorateShopTemplate({ type: 'Feature', properties: { id: p1 } as Record<string, unknown>, geometry: null });
    const f2 = decorateShopTemplate({ type: 'Feature', properties: { id: p2 } as Record<string, unknown>, geometry: null });
    assert.equal(f1.properties.puiPaint, '#3b3e3b');
    assert.equal(f2.properties.puiPaint, '#3b3e3b');
    assert.equal(f1.properties.puiDark, 1);
    assert.equal(f2.properties.puiDark, 1);
  } finally {
    setShopTemplates(null);
  }
});

test('Kruidvat / UNLIMITED (e83e959d): multi-unit pand uses neutral BLOCK_RUN_ACCENT instead of Kruidvat red', () => {
  const f = {
    type: 'Feature' as const,
    properties: {
      id: 'NL.IMBAG.Pand.0363100012236159',
      height: 16.41,
      facade: 'c19-red',
      facadeStyle: 'c19',
      shopKind: 'shopBike',
      shopTemplate: ['kruidvat', 4.859278, 52.374852],
      shopUnits: [
        ['kruidvat', 4.858726, 52.374765, 4.859468, 52.374852, ''],
        ['bike', 4.85868, 52.374912, 4.858726, 52.374765, 'UNLIMITED'],
      ],
    },
    geometry: {
      type: 'Polygon' as const,
      coordinates: [[[4.85868, 52.374912], [4.858726, 52.374765], [4.859468, 52.374852], [4.85942, 52.37499], [4.85868, 52.374912]]],
    },
  };
  const b = meshBuildingFor(f as never, 'photo');
  assert.ok(b, 'meshBuildingFor should build the multi-unit pand');
  assert.equal(b.accentHex, BLOCK_RUN_ACCENT, 'multi-unit pand accentHex must stay neutral, not Kruidvat red');
});

test('Mr Meat / Bank Hotel (1c43a774): glass names fit one pane or split cleanly across two without crossing mullions', () => {
  const prev = G.__canalRecallGlassName;
  G.__canalRecallGlassName = true;
  try {
    const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1 };
    const tris = retailFrontTris(
      { template: 'eatery', seed: 'NL.IMBAG.Pand.0363100012167540', word: 'MR MEAT', letters: 50 },
      e, 0, 9, 0, 3.5,
    );
    const letterTris = tris.filter(t => t.layer === 50 + SANS_PAGE);
    assert.ok(letterTris.length > 0, 'MR MEAT should render glass letters');
    const bay0 = 1.28, bay1 = 8.78, pw = (bay1 - bay0) / 4;
    const mullions = [1, 2, 3].map(k => bay0 + k * pw);
    for (const t of letterTris) {
      const xs = t.p.map(p => p[0]);
      const lo = Math.min(...xs), hi = Math.max(...xs);
      for (const m of mullions) {
        assert.ok(hi <= m - FRONT.mullionM / 2 + 1e-3 || lo >= m + FRONT.mullionM / 2 - 1e-3,
          `letter quad [${lo.toFixed(3)}, ${hi.toFixed(3)}] crosses mullion at ${m.toFixed(3)}`);
      }
    }
    const longTris = retailFrontTris(
      { template: 'eatery', seed: 'NL.IMBAG.Pand.0363100012167540', word: 'BANK HOTEL', letters: 50 },
      e, 0, 9, 0, 3.5,
    );
    const longLetters = longTris.filter(t => t.layer === 50 + SANS_PAGE);
    assert.ok(longLetters.length > 0, 'long multi-word glass name should render');
    for (const t of longLetters) {
      const xs = t.p.map(p => p[0]);
      const lo = Math.min(...xs), hi = Math.max(...xs);
      for (const m of mullions) {
        assert.ok(hi <= m - FRONT.mullionM / 2 + 1e-3 || lo >= m + FRONT.mullionM / 2 - 1e-3,
          `split glass letter [${lo.toFixed(3)}, ${hi.toFixed(3)}] crosses mullion at ${m.toFixed(3)}`);
      }
    }
  } finally {
    G.__canalRecallGlassName = prev;
  }
});

test('Bikes pavement lift (3f050446): the props stand on the pavement, and over a hollow a tyre sinks 2 cm at most', () => {
  // The shop of the note stood 15 cm under its own pavement; ownGround/shopBase.test.ts pins that.
  assert.ok(PROP_PAVEMENT_LIFT_M >= SIDEWALK_TOP && PROP_PAVEMENT_LIFT_M >= SIDEWALK_TOP + DRAPE_TOL.foot.float - 0.02 - 1e-9);
});

test('See-through bay census fix: redLight shop with cell-glass cuts still emits matching cellRooms', () => {
  const kx = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), ky = 110_540;
  const ring = [[0, 0], [18, 0], [18, 10], [0, 10], [0, 0]].map(([x, y]) => [ORIGIN.lng + x / kx, ORIGIN.lat + y / ky]);
  const f = {
    type: 'Feature' as const,
    properties: {
      id: 'NL.IMBAG.Pand.0363100012175289',
      height: 12,
      minHeight: 0,
      facade: 'canal-red',
      facadeStyle: 'canal',
      shopKind: 'shopWindow',
      shopTemplate: ['redLight', ORIGIN.lng + 3 / kx, ORIGIN.lat],
    },
    geometry: { type: 'Polygon' as const, coordinates: [ring] },
  };
  const streets = Float32Array.from([-20, -4, 40, -4]);
  const walls = buildFeatureChunk([f as never], 'photo', 'walls', streets, [], [f as never]);
  const cellPanes = walls.ranges.filter(r => r.id.includes(':cellpane'));
  assert.ok(cellPanes.length > 0, 'walls chunk should emit :cellpane ranges on the redLight pand');
  const cr = buildFeatureChunk([f as never], 'photo', 'cellRooms', streets, [], [f as never]);
  const crRange = cr.ranges.find(r => r.id === f.properties.id);
  assert.ok(crRange && crRange.count > 0, 'cellRooms chunk must emit rooms for the redLight pand instead of leaving see-through holes');
});
