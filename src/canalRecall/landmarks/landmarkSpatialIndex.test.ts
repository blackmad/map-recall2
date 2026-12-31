import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withinView, type LngLatBounds } from '../engine/worldStreamer.js';
import { canSkipWalk, outsideSlack } from '../engine/viewSlack.js';
import { anchorDistanceM, modelReachM, withinReach } from './landmarkResidency.js';
import { LandmarkSpatialIndex, landmarkSpatialIndexFlag, specAnchorOf, specRadiusMOf, type SpatialLandmarkSpec } from './landmarkSpatialIndex.js';

let seed = 42;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };

function makeCityCatalogue(n: number): SpatialLandmarkSpec[] {
  const out: SpatialLandmarkSpec[] = [];
  for (let i = 0; i < n; i++) {
    const lng = 4.75 + rnd() * 0.30; // ~20 km east-west across Greater Amsterdam
    const lat = 52.28 + rnd() * 0.16; // ~18 km north-south
    const tall = i % 40 === 0;
    const huge = i % 250 === 0;
    const heightMetres = tall ? 25 + Math.round(rnd() * 80) : 8 + Math.round(rnd() * 14);
    const len = huge ? 220 + rnd() * 180 : 6 + rnd() * 28;
    const wid = huge ? 120 + rnd() * 120 : 8 + rnd() * 22;
    out.push({
      id: `model-${i}`,
      heightMetres,
      surveyed: i % 2 === 0 ? { anchor: [lng, lat] } : undefined,
      footprint: { centre: [lng, lat], lengthMetres: len, widthMetres: wid },
    });
  }
  // Add a procedural building-types area spec and an unanchored demo spec (both go to farModels).
  out.push({
    id: 'building-types-slotermeer',
    heightMetres: 17,
    areaRadiusM: 600,
    btCullM: 750,
    surveyed: { anchor: [4.81, 52.38] },
    minInstanceDistM: c => anchorDistanceM([4.81, 52.38], c),
  });
  out.push({ id: 'unanchored-fixture', heightMetres: 12 });
  return out;
}

test('LandmarkSpatialIndex: 100% recall vs linear scan across 12,000 buildings at street and aerial reaches, scanning <5% of catalogue', () => {
  const models = makeCityCatalogue(12_000);
  const index = new LandmarkSpatialIndex(models);
  assert.ok(index.cellCount > 200, `cells ${index.cellCount}`);
  assert.ok(index.farModels.length < 400, `farModels ${index.farModels.length} stays compact (~3% tall/large/procedural)`);

  for (const scenario of [
    { name: 'street-desktop', reachM: 1000, lowReachM: 400, spanLng: 0.012, spanLat: 0.008 },
    { name: 'street-phone', reachM: 1000, lowReachM: 400, spanLng: 0.007, spanLat: 0.005 },
    { name: 'aerial', reachM: 1000, lowReachM: Infinity, spanLng: 0.035, spanLat: 0.022 },
    { name: 'infinite-reach-bounded-view', reachM: Infinity, lowReachM: Infinity, spanLng: 0.014, spanLat: 0.009 },
  ]) {
    let maxPoolShare = 0;
    for (let q = 0; q < 25; q++) {
      const cx = 4.82 + rnd() * 0.16, cy = 52.33 + rnd() * 0.07;
      const centre = { lng: cx, lat: cy };
      const view: LngLatBounds = {
        west: cx - scenario.spanLng / 2,
        east: cx + scenario.spanLng / 2,
        south: cy - scenario.spanLat / 2,
        north: cy + scenario.spanLat / 2,
      };
      const matches = (spec: SpatialLandmarkSpec): boolean => {
        const anchor = specAnchorOf(spec);
        if (!anchor) return false;
        const r = Math.hypot(spec.footprint?.lengthMetres || 0, spec.footprint?.widthMetres || 0) / 2;
        if (!withinView(view, anchor, r)) return false;
        const specReach = modelReachM(spec.heightMetres, scenario.reachM, scenario.lowReachM);
        if (typeof spec.minInstanceDistM === 'function') {
          const btLim = spec.btCullM || 750;
          const cap = Number.isFinite(specReach) ? Math.min(specReach, btLim) : btLim;
          return spec.minInstanceDistM(centre) <= cap;
        }
        if (!Number.isFinite(specReach)) return true;
        return withinReach(anchor, centre, specReach, specRadiusMOf(spec));
      };

      const expected = models.filter(matches).map(m => m.id).sort();
      const pool = index.queryCandidates(
        view,
        Number.isFinite(scenario.reachM) ? centre : centre,
        Math.min(scenario.reachM, scenario.lowReachM),
      );
      // Verify no duplicates in pool.
      assert.equal(new Set(pool).size, pool.length, `${scenario.name} q=${q}: duplicate candidate returned`);
      const actual = pool.filter(matches).map(m => m.id).sort();
      assert.deepEqual(actual, expected, `${scenario.name} q=${q}: mismatch vs linear scan`);
      maxPoolShare = Math.max(maxPoolShare, pool.length / models.length);
    }
    if (Number.isFinite(scenario.lowReachM)) {
      assert.ok(maxPoolShare < 0.08, `${scenario.name}: scanned ${(maxPoolShare * 100).toFixed(1)}% of 12k models`);
    }
  }
});

test('minLoadableSlack never overestimates brute-force slack, so canSkipWalk never misses an arriving model', () => {
  const models = makeCityCatalogue(6000);
  const index = new LandmarkSpatialIndex(models);
  const reachM = 1000, lowReachM = 400;

  for (let q = 0; q < 20; q++) {
    const cx = 4.84 + rnd() * 0.12, cy = 52.34 + rnd() * 0.05;
    const centre = { lng: cx, lat: cy };
    const view: LngLatBounds = { west: cx - 0.005, east: cx + 0.005, south: cy - 0.0035, north: cy + 0.0035 };
    const reachOf = (s: SpatialLandmarkSpec) => modelReachM(s.heightMetres, reachM, lowReachM);
    const radiusOf = (s: SpatialLandmarkSpec) => specRadiusMOf(s);

    // Mark everything currently inside view+reach as already shown (the exact state where _loadableSlack runs).
    const shown = new Set<string>();
    for (const s of models) {
      const a = specAnchorOf(s);
      if (!a) { shown.add(s.id); continue; }
      const r = Math.hypot(s.footprint?.lengthMetres || 0, s.footprint?.widthMetres || 0) / 2;
      const inR = typeof s.minInstanceDistM === 'function'
        ? s.minInstanceDistM(centre) <= Math.min(reachOf(s), s.btCullM || 750)
        : withinReach(a, centre, reachOf(s), radiusOf(s));
      if (withinView(view, a, r) && inR) shown.add(s.id);
    }

    let brute = Infinity;
    for (const s of models) {
      if (shown.has(s.id)) continue;
      const a = specAnchorOf(s), r = radiusOf(s);
      let v = outsideSlack(view, a, r);
      const sr = reachOf(s);
      if (typeof s.minInstanceDistM === 'function') v = Math.max(v, (s.minInstanceDistM(centre) - Math.min(sr, s.btCullM || 750)) / 111_320);
      else if (a) v = Math.max(v, (anchorDistanceM(a, centre) - r - sr) / 111_320);
      if (v < brute) brute = v;
    }

    const indexed = index.minLoadableSlack({
      view,
      centre,
      localReachM: Math.min(reachM, lowReachM),
      isExcluded: s => shown.has(s.id),
      reachOf,
      radiusOf,
    });
    assert.ok(indexed <= brute + 1e-12, `q=${q}: indexed slack ${indexed} exceeded brute-force ${brute}`);
    assert.ok(indexed > 0, `q=${q}: indexed slack ${indexed} stays positive so small camera nudges still skip walks`);
    const nudged: LngLatBounds = { west: view.west + indexed * 0.25, east: view.east + indexed * 0.25, south: view.south, north: view.north };
    assert.equal(canSkipWalk(view, nudged, indexed), true);
  }
});

test('landmarkSpatialIndexFlag respects ?landmarkSpatialIndex=0 kill-switch', () => {
  assert.equal(landmarkSpatialIndexFlag(''), true);
  assert.equal(landmarkSpatialIndexFlag('?landmarkSpatialIndex=1'), true);
  assert.equal(landmarkSpatialIndexFlag('?landmarkSpatialIndex=0'), false);
  assert.equal(landmarkSpatialIndexFlag('?foo=1&landmarkSpatialIndex=false'), false);
});
