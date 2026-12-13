import test from 'node:test';
import assert from 'node:assert/strict';
import {
  houthavensCommercialSpec,
  isCommercialHouthavensBuurt,
  shouldUseHouthavensCommercial,
} from './houthavensCommercial.ts';
import { meshBuildingFor } from './threeBuildingFeatures.ts';
import { CURTAIN_STYLE } from './glassParts.ts';
import { bayLayer } from './bayLook.ts';

function rectAt(lng: number, lat: number, halfLng = 0.00025, halfLat = 0.00018) {
  return {
    type: 'Polygon' as const,
    coordinates: [[
      [lng - halfLng, lat - halfLat],
      [lng + halfLng, lat - halfLat],
      [lng + halfLng, lat + halfLat],
      [lng - halfLng, lat + halfLat],
      [lng - halfLng, lat - halfLat],
    ]],
  };
}

test('buurt gate: only wijk BB (Coenhaven/Minervahaven) matches, never residential Houthavens EC01', () => {
  assert.equal(isCommercialHouthavensBuurt('BB'), true);
  assert.equal(isCommercialHouthavensBuurt('BB04'), true);
  assert.equal(isCommercialHouthavensBuurt('BB05'), true);
  assert.equal(isCommercialHouthavensBuurt('EC01'), false);
  assert.equal(isCommercialHouthavensBuurt('EC'), false);
  assert.equal(isCommercialHouthavensBuurt('EB04'), false);
  assert.equal(isCommercialHouthavensBuurt(null), false);
});

test('eligibility: catches post-1985 offices in BB, excludes sheds/tanks, residential OSM tags, and pre-war buildings', () => {
  assert.equal(shouldUseHouthavensCommercial({ buurtCode: 'BB', year: 2018, heightM: 24 }), true);
  assert.equal(shouldUseHouthavensCommercial({ buurtCode: 'BB04', year: 1972, heightM: 12, industrial: 'office' }), true);
  assert.equal(shouldUseHouthavensCommercial({ buurtCode: 'BB', year: 2015, heightM: 10, industrial: 'shed' }), false);
  assert.equal(shouldUseHouthavensCommercial({ buurtCode: 'BB', year: 2015, heightM: 12, industrial: 'works' }), false);
  assert.equal(shouldUseHouthavensCommercial({ buurtCode: 'BB', year: 2015, heightM: 14, industrial: 'tank' }), false);
  assert.equal(shouldUseHouthavensCommercial({ buurtCode: 'BB', year: 2019, heightM: 20, buildingType: 'apartments' }), false);
  assert.equal(shouldUseHouthavensCommercial({ buurtCode: 'BB', year: 1930, heightM: 16 }), false);
  assert.equal(shouldUseHouthavensBuurtAndHeight(), true);
});

function shouldUseHouthavensBuurtAndHeight() {
  return !shouldUseHouthavensCommercial({ buurtCode: 'EC01', year: 2019, heightM: 24 })
    && !shouldUseHouthavensCommercial({ buurtCode: 'BB', year: 2019, heightM: 3.5 });
}

test('commercial Houthavens office extrusion gets contemporary waterfront office geometry, not residential brick apartments', () => {
  const curtainLayer = bayLayer('modern', CURTAIN_STYLE, 'upper');
  const feature = {
    type: 'Feature' as const,
    geometry: rectAt(4.8788, 52.3974), // Moermanskkade 241 (wijk BB)
    properties: {
      id: 'NL.IMBAG.Pand.0363100012240446',
      height: 24,
      minHeight: 0,
      constructionYear: 2017,
    },
  };
  const b = meshBuildingFor(feature as any, 'photo');
  assert.ok(b);
  assert.equal(b.style, 'modern');
  assert.equal(b.layers?.ground, curtainLayer, 'commercial ground floor should use double-height curtain glazing');
  assert.equal(b.layers?.door, curtainLayer);
  assert.equal(b.shop, false);
  assert.equal(b.shopfront, false);
  assert.equal(b.extras, false);
  assert.equal(b.layoutScale?.doorEvery, 1000);
  assert.ok((b.layoutScale?.storey ?? 0) >= 1.12);
  assert.ok((b.layoutScale?.ground ?? 0) >= 1.32);

  // Spec is deterministic and toggles cleanly off via __canalRecallHouthavensCommercial = false
  const bRepeat = meshBuildingFor(feature as any, 'photo');
  assert.deepEqual(bRepeat, b);
  const g = globalThis as { __canalRecallHouthavensCommercial?: boolean };
  g.__canalRecallHouthavensCommercial = false;
  const bOff = meshBuildingFor(feature as any, 'photo');
  delete g.__canalRecallHouthavensCommercial;
  assert.ok(bOff);
  assert.notEqual(bOff.layers?.ground, curtainLayer, 'turning flag off should restore previous residential fallback');
});

test('residential Houthavens islands (EC01) stay untouched by the commercial generator', () => {
  const g = globalThis as { __canalRecallHouthavensCommercial?: boolean };
  const feature = {
    type: 'Feature' as const,
    geometry: rectAt(4.8805, 52.3928), // Revaleiland (EC01 Houthavens-West)
    properties: {
      id: 'NL.IMBAG.Pand.0363100012250187',
      height: 18,
      minHeight: 0,
      constructionYear: 2019,
    },
  };
  g.__canalRecallHouthavensCommercial = true;
  const on = meshBuildingFor(feature as any, 'photo');
  g.__canalRecallHouthavensCommercial = false;
  const off = meshBuildingFor(feature as any, 'photo');
  delete g.__canalRecallHouthavensCommercial;

  assert.deepEqual(on, off, 'residential Houthavens (EC01) must be byte-identical with commercial generator on vs off');
});

test('height-stratified archetypes cover tall curtain/ribbon towers and lower steel/brick lofts deterministically', () => {
  const tall = new Set<string>();
  const low = new Set<string>();
  for (let i = 0; i < 40; i++) {
    tall.add(houthavensCommercialSpec(`pand-tall-${i}`, 30).archetype);
    low.add(houthavensCommercialSpec(`pand-low-${i}`, 9).archetype);
  }
  assert.equal(tall.has('curtain-tower'), true);
  assert.equal(tall.has('white-slab-ribbon'), true);
  assert.equal(tall.has('brick-creative-loft'), false, 'tall towers should not use low-rise brick loft');
  assert.equal(low.has('steel-grid-loft'), true);
  assert.equal(low.has('brick-creative-loft'), true);
});
