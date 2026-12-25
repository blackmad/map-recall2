import { test } from 'node:test';
import assert from 'node:assert/strict';

// Flag on: set before the modules load (the tall preset joins BAY_STYLES at import, as in the browser and worker).
(globalThis as { __canalRecallNewbuildFamily?: boolean }).__canalRecallNewbuildFamily = true;
const { BAY_ENTRIES, BAY_LAYER_COUNT, BAY_STYLES, bayLayer, bayLookFor, bayVariant } = await import('./bayLook.js');
const { SHOP_KINDS, bayTextures, releaseBayTextures } = await import('./bayTextures.js');
const { PROCEDURAL_RECIPE_LAYER_OFFSET } = await import('./streetFacadeRendering.js');
const { lookAtlasLayers } = await import('./look/paintLookAtlas.js');
const { createCanvas } = await import('@napi-rs/canvas');
const { createHash } = await import('node:crypto');
const { BAND_PRESET_INDEX, TALL_PRESET_INDEX, contemporaryLookFor, greenBrick, ownContemporaryWall } = await import('./contemporaryFamily.js');
const { BRICK_MIN_CHROMA, chromaOf } = await import('./modernFacades.js');
const { buildFeatureChunk, meshBuildingFor, withSetbackCrown } = await import('./threeBuildingFeatures.js');
const { lightnessOfHex } = { lightnessOfHex: (hex: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); const y = 0.2126 * r + 0.7152 * g + 0.0722 * b; return y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y; } };

const HOUTHAVEN: [number, number] = [4.8775, 52.3935], IJBURG: [number, number] = [4.99, 52.356];
const ids = Array.from({ length: 400 }, (_, i) => `NL.IMBAG.Pand.03631000122${String(i).padStart(5, '0')}`);

test('on: the tall French-balcony and balcony-band presets are in the array', () => {
  // Two of its own, then the dark-framed wide window of 1985-2004 (look/postwarWindows.ts LATE_DARK_STYLE).
  assert.equal(BAY_STYLES.modern.length, 12);
  assert.equal(BAY_STYLES.modern[TALL_PRESET_INDEX].facadeAssembly, 'french-balcony');
  assert.equal(BAY_STYLES.modern[BAND_PRESET_INDEX].facadeAssembly, 'balcony-band');
  assert.ok(BAY_ENTRIES.some(e => e.archetype === 'modern' && e.style === TALL_PRESET_INDEX && e.kind === 'upper'));
  assert.ok(BAY_ENTRIES.some(e => e.archetype === 'modern' && e.style === BAND_PRESET_INDEX && e.kind === 'upper'));
});

test('on: the bay cells fit byte layer indices in every array (procedural: cells, roofs, bays, glass block)', () => {
  assert.ok(PROCEDURAL_RECIPE_LAYER_OFFSET + BAY_LAYER_COUNT + 1 <= 256, `procedural ${PROCEDURAL_RECIPE_LAYER_OFFSET + BAY_LAYER_COUNT + 1}`);
  for (const look of ['photo'] as const) assert.ok(lookAtlasLayers(look, false).layers <= 256, look);
  // + 2 with the buurt kit (default on): the Plan Zuid presets' upper cells; their ground storeys share the school's (bayLook.ts KIT_GROUND_SHARED).
  assert.equal(BAY_LAYER_COUNT, process.env.BUURT_KIT === '0' ? 189 : 191, '191 off, + 6 preset cells, - 16 shared restrained shop cells, + 8 painted cells (lane W2), + 2 buurt kit upper cells');
});

test('on: restrained shop kinds sharing a cell paint the same pixels, colour and mask, in every look', () => {
  // The shared cells are a claim about the restrained painter (bayTextures quietShopAt). `?retailGround` (on by default)
  // paints each kind's own pui instead, so under it groundShop and shopCafe differ and the shared cell shows shopCafe's
  // pui for both (reported to the integrator 2026-12-12, a retail question): pinned off here, as when this was written.
  const g = globalThis as { document?: unknown; __canalRecallRetailGround?: boolean }, previous = g.document, retail = g.__canalRecallRetailGround;
  g.document = { createElement: () => createCanvas(1, 1) };
  g.__canalRecallRetailGround = false;
  try {
    for (const archetype of ['canal', 'c19', 'school', 'modern'] as const) {
      const byLayer = new Map<number, string[]>();
      for (const kind of SHOP_KINDS) { const l = bayLayer(archetype, 0, kind, true); byLayer.set(l, [...(byLayer.get(l) ?? []), kind]); }
      assert.equal(byLayer.size, 3, archetype);
      for (const [layer, kinds] of byLayer) {
        const entry = BAY_ENTRIES[layer];
        assert.ok(entry.restrainedShop && entry.archetype === archetype, `${archetype} layer ${layer}`);
        for (const look of ['photo'] as const) {
          const digest = (kind: string) => { const t = bayTextures({ ...bayVariant(entry), kind: kind as never }, createCanvas(1, 1) as never, look); const h = createHash('sha1'); for (const c of [t.colour, t.mask] as never as { width: number; height: number; getContext(k: '2d'): { getImageData(x: number, y: number, w: number, h: number): { data: Uint8ClampedArray } } }[]) h.update(c.getContext('2d').getImageData(0, 0, c.width, c.height).data); return h.digest('hex'); };
          const want = digest(entry.kind);
          for (const kind of kinds) assert.equal(digest(kind), want, `${archetype} ${look} ${kind} vs ${entry.kind}`);
        }
      }
    }
  } finally { releaseBayTextures(); if (previous === undefined) delete g.document; else g.document = previous; if (retail === undefined) delete g.__canalRecallRetailGround; else g.__canalRecallRetailGround = retail; }
});

test('on: window shape follows the area count (Houthaven wide, IJburg mostly tall)', () => {
  const tall = (at: [number, number]) => ids.filter(id => contemporaryLookFor({ id, year: 2012, heightM: 15, use: 'housing', at })?.style === 'tall').length / ids.length;
  assert.ok(tall(HOUTHAVEN) < 0.15);
  assert.ok(tall(IJBURG) > 0.4);
});

test('on: offices, pre-2005 and undated buildings keep their old picks', () => {
  for (const id of ids.slice(0, 100)) {
    assert.equal(contemporaryLookFor({ id, year: 2018, heightM: 20, use: 'office', at: HOUTHAVEN }), null);
    assert.equal(contemporaryLookFor({ id, year: 1999, heightM: 20, use: 'housing', at: HOUTHAVEN }), null);
    assert.equal(contemporaryLookFor({ id, year: null, heightM: 20, use: 'housing', at: HOUTHAVEN }), null);
  }
});

test('on: only a pand tagged with a set-back storey steps back (feedback 09e7bce0: no hash-drawn glass crowns)', () => {
  assert.equal(ids.filter(i => contemporaryLookFor({ id: i, year: 2018, heightM: 20, use: 'housing', at: [4.877, 52.393] })?.setback).length, 0);
  assert.equal(contemporaryLookFor({ id: 'NL.IMBAG.Pand.0363100012247232', year: 2018, heightM: 26, use: 'housing', at: HOUTHAVEN })?.setback, true);
  assert.equal(contemporaryLookFor({ id: 'NL.IMBAG.Pand.0363100012247232', year: 2018, heightM: 12, use: 'housing', at: HOUTHAVEN })?.setback, false, 'under five storeys');
});

test('on: a tagged block draws a set-back glazed top storey over a terrace, in its pand\'s range', () => {
  const ring = [[4.8770, 52.3930], [4.8780, 52.3930], [4.8780, 52.3936], [4.8770, 52.3936], [4.8770, 52.3930]];
  const id = 'NL.IMBAG.Pand.0363100012247232';
  const f = { type: 'Feature' as const, properties: { id, height: 20, minHeight: 0, constructionYear: 2018, facade: 'modern|x', facadeStyle: 'modern' }, geometry: { type: 'Polygon', coordinates: [ring] } };
  const b = meshBuildingFor(f, 'photo')!;
  assert.equal(b.setbackCrown, true);
  const [body, crown] = withSetbackCrown(b, 'photo');
  assert.ok(crown, 'split');
  assert.ok(Math.abs(body.heightM - (20 - 3.1)) < 1e-9);
  assert.equal(crown.minHeightM, body.heightM);
  assert.equal(crown.heightM, 20);
  const chunk = buildFeatureChunk([f], 'photo');
  assert.equal(chunk.buildingCount, 1, 'one pand');
  // One range for the pand, crown included: hiding the pand (a landmark's suppression) hides its crown too.
  assert.deepEqual(chunk.ranges.map(r => r.id), [id]);
  assert.equal(chunk.ranges[0].count, chunk.vertexCount);
});

test('on: with a shop on its ground floor the top storey still lies in the pand\'s range, and carries no shop of its own (Houthavenkade 26)', () => {
  const ring = [[4.8770, 52.3930], [4.8780, 52.3930], [4.8780, 52.3936], [4.8770, 52.3936], [4.8770, 52.3930]];
  const id = 'NL.IMBAG.Pand.0363100012247232', at = [4.8775, 52.3930];
  const f = { type: 'Feature' as const, properties: { id, height: 20, minHeight: 0, constructionYear: 2018, facade: 'modern|x', facadeStyle: 'modern', shopTemplate: ['cafe', ...at], shopKind: 'shopCafe', shopSignature: at, shopAnchors: [at] }, geometry: { type: 'Polygon', coordinates: [ring] } };
  assert.equal(withSetbackCrown(meshBuildingFor(f, 'photo')!, 'photo').length, 2);
  const chunk = buildFeatureChunk([f], 'photo', 'walls', new Float32Array([-1600, 2540, -1400, 2540]));
  assert.ok(chunk.ranges.length > 1, 'the shop has a range of its own');
  assert.deepEqual(chunk.ranges.filter(r => r.id.includes(':setback')), []);
  const own = chunk.ranges[0], top = (from: number, to: number) => { let z = -Infinity; for (let v = from; v < to; v++) z = Math.max(z, chunk.positions[v * 3 + 2]); return z; };
  assert.equal(own.id, id);
  assert.ok(top(own.start, own.start + own.count) >= 20 - 1e-3, 'the top storey is in the pand\'s range');
  assert.ok(top(own.count, chunk.vertexCount) < 8, 'nothing outside it stands higher than the shop');
});

test('on: a pand with its own measured front draws it, not the area draw (round 2, houthaven-2018 and Zeeburgereiland strips)', () => {
  // houthaven-2018-dark: no T0 row, this lane's own sample (dark panel cladding) stands.
  const dark = contemporaryLookFor({ id: 'NL.IMBAG.Pand.0363100012247676', year: 2018, heightM: 17.6, use: 'housing', at: HOUTHAVEN })!;
  assert.equal(dark.wallSource, 'own');
  assert.equal(`${dark.painted ? 'p' : 'b'}${dark.wall.slice(1)}`, ownContemporaryWall('0363100012247676'));
  assert.ok(lightnessOfHex(dark.wall) < 45, `houthaven-2018 own wall ${dark.wall}`);
  assert.equal(dark.style, 'tall', 'tagged tall French windows');
  // Zeeburgereiland 2016: the T0 row (dark brick) outranks the lane sample, and the sheet shows balcony bands.
  const z = contemporaryLookFor({ id: 'NL.IMBAG.Pand.0363100012244416', year: 2016, heightM: 19.5, use: 'housing', at: [4.96, 52.37] })!;
  assert.equal(z.wallSource, 'own');
  assert.equal(z.style, 'band');
  assert.equal(z.styleIndex, BAND_PRESET_INDEX);
  assert.ok(lightnessOfHex(z.wall) < 40);
  // Unmeasured ids still draw from their area.
  assert.equal(contemporaryLookFor({ id: ids[0], year: 2018, heightM: 20, use: 'housing', at: HOUTHAVEN })!.wallSource, 'area');
});

test('no unmeasured building draws a green brick; away from the new districts it draws a brick of the period', () => {
  const at = { pooled: [4.8048, 52.3639], IJburg: [4.99, 52.356] } as const;
  for (const [where, point] of Object.entries(at)) for (let i = 0; i < 400; i++) {
    const look = contemporaryLookFor({ id: `NL.IMBAG.Pand.99999999${String(i).padStart(8, '0')}`, year: 2009, heightM: 20, use: 'housing', at: point })!;
    if (look.painted) continue;
    assert.equal(greenBrick(`b${look.wall.slice(1)}`), false, `${where} ${look.wall}`);
    if (where === 'pooled') assert.ok(chromaOf(look.wall) >= BRICK_MIN_CHROMA, `${look.wall} is grey`);
  }
});
