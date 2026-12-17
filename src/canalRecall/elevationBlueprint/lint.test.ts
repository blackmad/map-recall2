import assert from 'node:assert/strict';
import test from 'node:test';
import type {BuildingFacts} from '../buildingRecipe/facts.ts';
import {compileElevationBlueprint} from './compile.ts';
import {buildDetailedElevation, ChunkSoupBuilder, expandStoreyRows, makeWallBasis} from './geometry.ts';
import {autoRepairBlueprint, lintBlueprint} from './lint.ts';
import type {BlueprintSeries, ElevationBlueprint} from './types.ts';

function makeSeries(over: Partial<BlueprintSeries> = {}): BlueprintSeries {
  return {
    id: 's1',
    eavesM: 14.8,
    groundHeightM: 3.4,
    palette: {wall: '#7b4d3e', wallMaterial: 'brick', frame: '#ece8df', stone: '#dcd6c8', cornice: '#e6e1d6'},
    cornice: {style: 'entablature', y0: 14.18, y1: 14.8, projM: 0.42, colour: '#e6e1d6'},
    storeyRows: [
      {y0: 4.0, y1: 6.1, bays: [0.22, 0.5, 0.78], width: 0.18, head: 'flat'},
      {y0: 7.0, y1: 9.1, bays: [0.22, 0.5, 0.78], width: 0.18, head: 'flat'},
      {y0: 10.0, y1: 12.1, bays: [0.22, 0.5, 0.78], width: 0.18, head: 'flat'},
    ],
    openings: [
      {t0: 0.13, t1: 0.31, tUnits: 'frac', y0: 0, y1: 2.75, kind: 'door', head: 'flat'},
      {t0: 0.41, t1: 0.59, tUnits: 'frac', y0: 0.9, y1: 2.75, kind: 'window', head: 'flat'},
      {t0: 0.69, t1: 0.87, tUnits: 'frac', y0: 0.9, y1: 2.75, kind: 'window', head: 'flat'},
    ],
    ...over,
  };
}

function makeBp(series: BlueprintSeries[]): ElevationBlueprint {
  return {
    schemaVersion: 1,
    kind: 'elevation-blueprint',
    face: 'test-face',
    street: 'Teststraat',
    stripDate: '2024-01-10',
    series,
    plots: series.map((s, i) => ({pandId: `p${i + 1}`, address: `Teststraat ${i + 1}`, series: s.id})),
  };
}

function makeFacts(pandId: string, widthM: number, eavesM: number, builtYear = 1890): BuildingFacts {
  return {
    pandId,
    fronts: [{widthM, eavesM}],
    heights: {builtYear},
  } as unknown as BuildingFacts;
}

test('lint & autoRepair: repairs blank residential ground floor and doorless retail host', () => {
  const resBlank = makeSeries({id: 's1', openings: []});
  const retailNoDoor = makeSeries({
    id: 's2',
    openings: [],
    retail: {
      y1: 3.6,
      puiColour: '#2a2c2e',
      puiMaterial: 'paint',
      signSlot: {kind: 'none'},
      openings: [{t0: 0.08, t1: 0.92, y0: 0.45, y1: 3.1, kind: 'shop-window', head: 'flat'}],
    },
  });
  const bp = makeBp([resBlank, retailNoDoor]);
  const facts = new Map([
    ['p1', makeFacts('p1', 5.5, 14.8)],
    ['p2', makeFacts('p2', 6.0, 14.8)],
  ]);

  const before = lintBlueprint(bp, facts);
  assert.ok(before.some(f => f.plot === 1 && f.code === 'blank-ground'));
  assert.ok(before.some(f => f.plot === 2 && f.code === 'no-door'));

  const fixes = autoRepairBlueprint(bp, facts);
  assert.ok(fixes >= 2);
  const after = lintBlueprint(bp, facts);
  assert.equal(after.filter(f => f.code === 'blank-ground' || f.code === 'no-door' || f.code === 'opening-overlap').length, 0);
  assert.ok(bp.series[0].openings!.some(o => o.kind === 'door'));
  assert.ok(bp.series[1].retail!.openings.some(o => o.kind === 'shop-door'));
});

test('lint & autoRepair: eliminates above-eaves floating bands and cornice-piercing windows', () => {
  const s = makeSeries({
    eavesM: 14.6,
    cornice: {style: 'entablature', y0: 13.98, y1: 14.6, projM: 0.44, colour: '#e6e1d6'},
    bands: [
      {y0: 6.5, y1: 6.68, colour: '#e6e1d6'},
      {y0: 15.07, y1: 15.18, colour: '#9d998e'},
      {y0: 16.93, y1: 17.1, colour: '#9da09e'},
    ],
    storeyRows: [
      {y0: 4.0, y1: 6.0, bays: [0.22, 0.5, 0.78], width: 0.18, head: 'flat'},
      {y0: 7.0, y1: 9.0, bays: [0.22, 0.5, 0.78], width: 0.18, head: 'flat'},
      {y0: 10.0, y1: 12.0, bays: [0.22, 0.5, 0.78], width: 0.18, head: 'flat'},
      {y0: 13.05, y1: 15.2, bays: [0.22, 0.5, 0.78], width: 0.18, head: 'flat'},
      {y0: 14.1, y1: 15.8, bays: [0.22, 0.5, 0.78], width: 0.18, head: 'flat'},
    ],
  });
  const bp = makeBp([s]);

  const before = lintBlueprint(bp);
  assert.equal(before.filter(f => f.code === 'above-eaves-band').length, 2);
  assert.equal(before.filter(f => f.code === 'above-cornice-opening').length, 2);

  autoRepairBlueprint(bp);
  const after = lintBlueprint(bp);
  assert.equal(after.filter(f => f.code === 'above-eaves-band' || f.code === 'above-cornice-opening').length, 0);
  assert.equal(bp.series[0].bands!.length, 1);
  assert.equal(bp.series[0].storeyRows!.length, 4);
  assert.ok(bp.series[0].storeyRows!.every(r => r.y1 <= 13.85));
});

test('lint & autoRepair: completes swiss-cheese bay grids, splits blobs, clamps edges, and centers dormers', () => {
  const swiss = makeSeries({
    id: 's1',
    storeyRows: [
      {y0: 3.1, y1: 4.95, bays: [0.268, 0.531, 0.873], width: 0.19, head: 'flat'},
      {y0: 5.65, y1: 7.5, bays: [0.19, 0.531], width: [0.334, 0.19], head: 'flat'},
      {y0: 8.05, y1: 10.0, bays: [0.063, 0.268, 0.531], width: 0.19, head: 'flat'},
      {y0: 10.7, y1: 12.6, bays: [0.063, 0.268, 0.531, 0.873], width: 0.19, head: 'flat'},
    ],
    crowns: [
      {
        t0: 0.22,
        t1: 0.57,
        kind: 'dormer',
        riseM: 2.0,
        openings: [{t0: 0.34, t1: 0.45, tUnits: 'frac', y0: 14.95, y1: 15.9, kind: 'window', head: 'flat'}],
      },
    ],
  });
  const sparse = makeSeries({
    id: 's2',
    storeyRows: [
      {y0: 5.0, y1: 6.8, bays: [0.51], width: 0.1, head: 'flat'},
      {y0: 7.5, y1: 9.5, bays: [0.21], width: 0.22, head: 'flat'},
    ],
  });
  const bp = makeBp([swiss, sparse]);
  const facts = new Map([
    ['p1', makeFacts('p1', 4.8, 14.8)],
    ['p2', makeFacts('p2', 4.2, 14.8)],
  ]);

  autoRepairBlueprint(bp, facts);
  const after = lintBlueprint(bp, facts);
  assert.equal(
    after.filter(f => f.code === 'missing-grid-bays' || f.code === 'edge-clipped-bay' || f.code === 'sparse-upper-facade' || f.code === 'off-center-crown').length,
    0,
  );
  // Swiss-cheese 4-bay grid completed and centered symmetrically
  for (const r of bp.series[0].storeyRows!) {
    assert.equal(r.bays.length, 4);
    assert.ok(r.bays[0] > 0.1 && r.bays[3] < 0.9);
  }
  // Dormer and its attic window shifted together to center 0.50
  const cr = bp.series[0].crowns![0];
  assert.ok(Math.abs(((cr.t0! + cr.t1!) / 2) - 0.5) < 0.01);
  const co = cr.openings![0];
  assert.ok(Math.abs(((co.t0 + co.t1) / 2) - 0.5) < 0.015);
  // Sparse corner plot rescued to 3 bays per floor
  assert.equal(bp.series[1].storeyRows![0].bays.length, 3);
});

test('lint & autoRepair: resolves overlapping doors/windows, syncs dipped terrace eaves, and lifts overcast brick only', () => {
  const p1 = makeSeries({
    id: 's1',
    eavesM: 14.8,
    palette: {wall: '#3a241e', wallMaterial: 'brick', frame: '#ece8df', stone: '#dcd6c8', cornice: '#e6e1d6'},
    openings: [
      {t0: 0.06, t1: 0.74, tUnits: 'frac', y0: 0.9, y1: 2.8, kind: 'window', head: 'flat'},
      {t0: 0.69, t1: 0.87, tUnits: 'frac', y0: 0, y1: 2.8, kind: 'door', head: 'flat'},
      {t0: 0.71, t1: 0.85, tUnits: 'frac', y0: 0, y1: 2.7, kind: 'door', head: 'flat'},
    ],
  });
  const p2 = makeSeries({
    id: 's2',
    eavesM: 13.75,
    cornice: {style: 'entablature', y0: 13.13, y1: 13.75, projM: 0.42, colour: '#e6e1d6'},
    palette: {wall: '#2f2f31', wallMaterial: 'brick', frame: '#ece8df', stone: '#dcd6c8', cornice: '#e6e1d6'},
  });
  const bp = makeBp([p1, p2]);
  const facts = new Map([
    ['p1', makeFacts('p1', 5.0, 14.8, 1889)],
    ['p2', makeFacts('p2', 5.0, 14.82, 1889)],
  ]);

  autoRepairBlueprint(bp, facts);
  const after = lintBlueprint(bp, facts);
  assert.equal(after.filter(f => f.code === 'opening-overlap').length, 0);
  // Duplicate door removed, remaining door preserved, window trimmed clear of door
  assert.equal(bp.series[0].openings!.filter(o => o.kind === 'door').length, 1);
  // Same-year terrace eaves dip on p2 snapped to p1's 14.8m
  assert.equal(bp.series[1].eavesM, 14.8);
  assert.equal(bp.series[1].cornice!.y1, 14.8);
  // Crushed winter-shadow warm brick lifted gently, neutral charcoal untouched
  assert.notEqual(bp.series[0].palette.wall, '#3a241e');
  assert.equal(bp.series[1].palette.wall, '#2f2f31');
});

test('geometry compiler: never emits floating above-eaves band geometry even on unlinted input', () => {
  const soup = new ChunkSoupBuilder();
  const F = makeWallBasis([0, 0], [5.5, 0], [0, 1]);
  buildDetailedElevation(soup, {
    F,
    eavesM: 14.0,
    groundHeightM: 3.4,
    palette: {wall: '#7b4d3e', wallMaterial: 'brick', frame: '#ece8df', stone: '#dcd6c8', cornice: '#e6e1d6'},
    cornice: {style: 'entablature', y0: 13.4, y1: 14.0, projM: 0.4, colour: '#e6e1d6'},
    bands: [{y0: 15.5, y1: 15.8, colour: '#e6e1d6', outM: 0.06}],
    openings: [
      ...expandStoreyRows([{y0: 12.2, y1: 15.1, bays: [0.3, 0.7], width: 0.2, head: 'flat'}]),
      {t0: 0.2, t1: 0.4, tUnits: 'frac', y0: 0, y1: 2.6, kind: 'door', head: 'flat'},
    ],
    mirror: false,
    retailMode: 'A',
    pandSeed: 1,
  });
  // Max Y across every vertex in every bucket must stay <= eavesM + 0.05 (cornice cap)
  let maxY = 0;
  for (const b of soup.buckets.values()) {
    for (let i = 1; i < b.positions.length; i += 3) {
      if (b.positions[i] > maxY) maxY = b.positions[i];
    }
  }
  assert.ok(maxY <= 14.15, `expected maxY <= 14.15m with no crowns, got ${maxY.toFixed(2)}m`);
});

test('windowPlan: splits merged 4.6m rows, preserves 3.6m bel-etage, snaps balconies, fills blank upper floors, and aligns ground bays', () => {
  const mergedAndBlankTop = makeSeries({
    id: 's1',
    eavesM: 12.2,
    groundHeightM: 2.75,
    cornice: {style: 'entablature', y0: 11.7, y1: 12.2, projM: 0.4, colour: '#e6e1d6'},
    storeyRows: [{y0: 2.6, y1: 7.2, bays: [0.22, 0.5, 0.78], width: 0.2, head: 'flat'}],
    balconies: [{t0: 0.37, t1: 0.82, floorY: 2.6, depthM: 0.7}],
    openings: [
      {t0: 0.12, t1: 0.32, tUnits: 'frac', y0: 0, y1: 2.4, kind: 'door', head: 'flat'},
      {t0: 0.4, t1: 0.6, tUnits: 'frac', y0: 0.9, y1: 2.4, kind: 'window', head: 'flat'},
    ],
  });
  const tallBelEtageAndZeroUpper = makeSeries({
    id: 's2',
    eavesM: 11.8,
    groundHeightM: 3.4,
    cornice: {style: 'entablature', y0: 11.3, y1: 11.8, projM: 0.4, colour: '#e6e1d6'},
    storeyRows: [],
  });
  const tallBelEtage = makeSeries({
    id: 's3',
    eavesM: 10.6,
    groundHeightM: 2.6,
    crowns: [{kind: 'bell', t0: 0, t1: 1, riseM: 2.2}],
    storeyRows: [
      {y0: 2.9, y1: 6.4, bays: [0.22, 0.5, 0.78], width: 0.2, head: 'flat'},
      {y0: 7.0, y1: 9.0, bays: [0.22, 0.5, 0.78], width: 0.2, head: 'flat'},
    ],
  });
  const bp = makeBp([mergedAndBlankTop, tallBelEtageAndZeroUpper, tallBelEtage]);
  const facts = new Map([
    ['p1', makeFacts('p1', 5.4, 12.2)],
    ['p2', makeFacts('p2', 5.2, 11.8)],
    ['p3', makeFacts('p3', 5.8, 10.6)],
  ]);

  const before = lintBlueprint(bp, facts);
  assert.ok(before.some(f => f.plot === 1 && f.code === 'merged-tall-row'));
  assert.ok(before.some(f => f.plot === 1 && f.code === 'blank-upper-floor'));
  assert.ok(before.some(f => f.plot === 2 && f.code === 'blank-upper-floor'));
  // Plot 3's 3.5m bel-etage window must NOT be flagged as merged!
  assert.ok(!before.some(f => f.plot === 3 && f.code === 'merged-tall-row'));

  autoRepairBlueprint(bp, facts);
  const after = lintBlueprint(bp, facts);
  assert.equal(after.filter(f => f.severity === 'fail').length, 0);
  // Plot 1: merged row split into 2 + missing top floor filled (>=3 rows), ground floor has all 3 bays, balcony snapped to center bay!
  assert.ok(bp.series[0].storeyRows!.length >= 3);
  assert.ok(bp.series[0].storeyRows!.every(r => r.y1 - r.y0 < 4.25));
  assert.equal(bp.series[0].openings!.length, 3);
  assert.ok(bp.series[0].balconies![0].t1 < 0.70, `expected balcony snapped to center bay, got ${bp.series[0].balconies![0].t1}`);
  // Plot 2: zero-row blank upper facade populated with >=2 crisp 3-bay storeys
  assert.ok(bp.series[1].storeyRows!.length >= 2);
  assert.equal(bp.series[1].storeyRows![0].bays.length, 3);
  // Plot 3: 3.5m tall bel-etage preserved intact (still 2 upper floors, not squished into 3!)
  assert.equal(bp.series[2].storeyRows!.length, 2);
});

test('lint & windowPlan: snaps narrow single canal gables to full width [0..1] and slims landscape upper windows', () => {
  const wideNeck = makeSeries({
    id: 's1',
    eavesM: 10.0,
    groundHeightM: 5.5,
    crowns: [{kind: 'neck', t0: 0.22, t1: 0.78, riseM: 5.0}],
    storeyRows: [
      {y0: 5.86, y1: 7.79, bays: [0.2, 0.5, 0.8], width: 0.205, head: 'flat'},
      {y0: 8.17, y1: 9.42, bays: [0.2, 0.5, 0.8], width: 0.205, head: 'flat'},
    ],
  });
  const bp = makeBp([wideNeck]);
  const facts = new Map([['p1', makeFacts('p1', 6.56, 10.0)]]);
  autoRepairBlueprint(bp, facts);
  const c = bp.series[0].crowns![0];
  assert.equal(c.t0, 0);
  assert.equal(c.t1, 1);
  assert.equal(c.breaksCornice, true);
  const topW = (bp.series[0].storeyRows![1].width as number) * 6.56;
  assert.ok(topW <= 1.15, `expected slimmed vertical window <= 1.15m on 6.56m facade, got ${topW.toFixed(2)}m`);
});

test('lint & autoRepair: strips impossible stoops, prevents awning collisions, and removes sub-1.80m Hobbit floors', () => {
  const s = makeSeries({
    id: 's1',
    eavesM: 11.2,
    groundHeightM: 2.75,
    openings: [
      {t0: 0.4, t1: 0.6, tUnits: 'frac', y0: 0.95, y1: 2.55, kind: 'door', head: 'flat', stoop: {landingH: 0.95, depthM: 0.92, rail: 'iron'}},
    ],
    storeyRows: [
      {y0: 3.0, y1: 4.1, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
      {y0: 4.5, y1: 5.6, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
      {y0: 6.0, y1: 7.1, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
      {y0: 7.5, y1: 8.6, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
      {y0: 9.0, y1: 10.1, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
    ],
  });
  const retailHit = makeSeries({
    id: 's2',
    eavesM: 11.5,
    groundHeightM: 4.1,
    retail: {
      y1: 4.1,
      puiColour: '#2a2e2c',
      signSlot: {kind: 'fascia-band', t0: 0.08, t1: 0.92, y0: 3.6, y1: 4.0},
      awning: {style: 'straight', t0: 0.05, t1: 0.95, y: 3.0, colour: '#7a2222'},
      openings: [
        {t0: 0.08, t1: 0.55, y0: 0.4, y1: 3.65, kind: 'shop-window'},
        {t0: 0.60, t1: 0.90, y0: 0.0, y1: 3.2, kind: 'shop-door'},
      ],
    },
    storeyRows: [{y0: 4.6, y1: 6.8, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'}],
  });
  const bp = makeBp([s, retailHit]);
  const facts = new Map([
    ['p1', makeFacts('p1', 4.6, 12.2)],
    ['p2', makeFacts('p2', 4.8, 11.5)],
  ]);
  autoRepairBlueprint(bp, facts);
  assert.equal(bp.series[0].openings![0].stoop, undefined, 'crushed 1.60m stoop door must be dropped');
  assert.equal(bp.series[0].openings![0].y0, 0);
  assert.ok(bp.series[0].storeyRows!.length <= 4, `expected Hobbit 5-floor stack reduced, got ${bp.series[0].storeyRows!.length}`);
  const awnY = bp.series[1].retail!.awning!.y;
  for (const ro of bp.series[1].retail!.openings) {
    assert.ok(ro.y1 <= awnY - 0.04, `retail opening y1=${ro.y1} must stay below awning y=${awnY}`);
  }
});

test('lint & geometry: blank-slab retail auto-glazing fills huge blank gaps and glass ramp stays neutral (no violet/teal)', () => {
  const blankShop = makeSeries({
    id: 's0',
    eavesM: 11.5,
    groundHeightM: 3.8,
    retail: {
      y1: 3.8,
      puiColour: '#282b2e',
      signSlot: {kind: 'fascia-band', t0: 0.04, t1: 0.96, y0: 3.3, y1: 3.74},
      openings: [
        // Only a single narrow door on the right + a tiny high cellar slit — 75% blank dark slab!
        {t0: 0.10, t1: 0.24, y0: 1.85, y1: 2.35, kind: 'shop-window'},
        {t0: 0.80, t1: 0.94, y0: 0, y1: 2.85, kind: 'shop-door'},
      ],
    },
    storeyRows: [{y0: 4.5, y1: 6.6, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'}],
  });
  const bp = makeBp([blankShop]);
  const facts = new Map([['p1', makeFacts('p1', 6.2, 11.5)]]);
  autoRepairBlueprint(bp, facts);
  const ops = bp.series[0].retail!.openings;
  const cov = ops.reduce((a, o) => a + (o.t1 - o.t0), 0);
  assert.ok(cov >= 0.58, `expected blank shopfront auto-glazed to >= 58% coverage, got ${(cov * 100).toFixed(1)}%`);
  const slit = ops.find(o => o.t0 <= 0.12 && o.kind === 'shop-window');
  assert.ok(slit && slit.y0 <= 0.5, `expected high cellar slit lowered to display sill, got y0=${slit?.y0}`);

  // Verify ChunkSoupBuilder glass ramp produces strictly cool-neutral glass (never violet/emerald chroma spikes!)
  const soup = new ChunkSoupBuilder();
  const F = makeWallBasis([0, 0], [5.5, 0], [0, 1]);
  for (const weirdHex of ['#3f4653', '#553f72', '#296e5e', '#4c5261', '#607880']) {
    soup.wallQuad(F, 0, 1, 0, 1, 0, 'glass', weirdHex, 'glass');
  }
  for (const bkt of soup.buckets.values()) {
    const n = parseInt(bkt.tint.replace('#', ''), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    assert.ok(r <= g && g <= b && b - r <= 38, `glass tint ${bkt.tint} must stay neutral cool slate-blue, not violet/teal`);
  }
});

test('Phase 5: rich retail (timber-multipane, red-light, arched-arcade), attic oculi/fanlights/crest, and multi-facade subFacades compile cleanly', async () => {
  // 1. Historic timber-multipane shopfront + bell gable with circular oculus + attic hoist shutters
  const historicShop = makeSeries({
    id: 's0',
    eavesM: 11.2,
    groundHeightM: 3.6,
    crowns: [
      {
        t0: 0,
        t1: 1,
        kind: 'bell',
        riseM: 2.8,
        wallColour: '#6c4034',
        coping: {colour: '#e2dcd0', h: 0.14},
        hoistBeam: true,
        openings: [
          {t0: 0.41, t1: 0.59, tUnits: 'frac', y0: 11.75, y1: 12.55, kind: 'window', head: 'oculus', frameColour: '#ece8df', shutters: {colour: '#7e2a24'}},
        ],
      },
    ],
    retail: {
      y1: 3.6,
      shopStyle: 'timber-multipane',
      puiColour: '#25352c',
      pilasters: {colour: '#25352c'},
      signSlot: {kind: 'fascia-band', t0: 0.04, t1: 0.96, y0: 3.1, y1: 3.54, colour: '#25352c'},
      openings: [
        {t0: 0.06, t1: 0.30, y0: 0, y1: 3.0, kind: 'shop-door', head: 'flat'},
        {t0: 0.34, t1: 0.94, y0: 0.38, y1: 3.0, kind: 'shop-window', head: 'flat', panes: [3, 2], toplightCols: 3},
      ],
    },
    storeyRows: [
      {y0: 4.1, y1: 6.4, bays: [0.22, 0.5, 0.78], width: 0.2, head: 'flat', panes: [2, 3]},
      {y0: 7.3, y1: 9.4, bays: [0.22, 0.5, 0.78], width: 0.2, head: 'flat', panes: [2, 3]},
    ],
    openings: [],
  });

  // 2. De Wallen red-light showcase doorways + ornamental cornice crest
  const redLightCrest = makeSeries({
    id: 's1',
    eavesM: 12.0,
    groundHeightM: 3.5,
    crowns: [{t0: 0.2, t1: 0.8, kind: 'crest', riseM: 1.25, wallColour: '#e2dcd0'}],
    retail: {
      y1: 3.5,
      shopStyle: 'red-light',
      puiColour: '#242222',
      pilasters: {colour: '#242222'},
      signSlot: {kind: 'none'},
      openings: [
        {t0: 0.06, t1: 0.33, y0: 0, y1: 2.95, kind: 'shop-door', head: 'flat', curtainColour: '#9c1b28'},
        {t0: 0.36, t1: 0.64, y0: 0, y1: 2.95, kind: 'shop-door', head: 'flat', curtainColour: '#9c1b28'},
        {t0: 0.67, t1: 0.94, y0: 0, y1: 2.95, kind: 'shop-door', head: 'flat', curtainColour: '#9c1b28'},
      ],
    },
    storeyRows: [
      {y0: 4.1, y1: 6.4, bays: [0.22, 0.5, 0.78], width: 0.2, head: 'flat', panes: [2, 3]},
      {y0: 7.3, y1: 9.6, bays: [0.22, 0.5, 0.78], width: 0.2, head: 'flat', panes: [2, 3]},
    ],
    openings: [],
  });

  // 3. Merged wide BAG plot split via subFacades into 2 independent narrow Amsterdam houses at DIFFERENT heights!
  const mergedPlot = makeSeries({
    id: 's2',
    eavesM: 9.8,
    groundHeightM: 3.5,
    subFacades: [
      {
        t0: 0,
        t1: 0.52,
        eavesM: 13.4,
        groundHeightM: 3.6,
        palette: {wall: '#7b4538', wallMaterial: 'brick', frame: '#ece8df', stone: '#dcd6c8', cornice: '#e6e1d6'},
        storeyRows: [
          {y0: 4.1, y1: 6.3, bays: [0.22, 0.5, 0.78], width: 0.2, head: 'flat', panes: [2, 3]},
          {y0: 7.1, y1: 9.3, bays: [0.22, 0.5, 0.78], width: 0.2, head: 'flat', panes: [2, 3]},
          {y0: 10.1, y1: 12.1, bays: [0.22, 0.5, 0.78], width: 0.2, head: 'flat', panes: [2, 3]},
        ],
        crowns: [
          {
            t0: 0,
            t1: 1,
            kind: 'spout',
            riseM: 2.6,
            wallColour: '#7b4538',
            wideAttic: true,
            openings: [{t0: 0.28, t1: 0.72, tUnits: 'frac', y0: 13.55, y1: 14.85, kind: 'window', head: 'round', frameColour: '#ece8df'}],
          },
        ],
        retail: {
          y1: 3.6,
          shopStyle: 'arched-arcade',
          puiColour: '#283034',
          signSlot: {kind: 'fascia-band', t0: 0.04, t1: 0.96, y0: 3.1, y1: 3.52, colour: '#283034'},
          openings: [
            {t0: 0.06, t1: 0.34, y0: 0, y1: 3.0, kind: 'shop-door', head: 'round'},
            {t0: 0.38, t1: 0.94, y0: 0.35, y1: 3.0, kind: 'shop-window', head: 'round'},
          ],
        },
      },
      {
        t0: 0.52,
        t1: 1.0,
        eavesM: 9.8,
        groundHeightM: 3.3,
        palette: {wall: '#4e423d', wallMaterial: 'brick', frame: '#ece8df', stone: '#dcd6c8', cornice: '#e6e1d6'},
        storeyRows: [
          {y0: 3.9, y1: 6.0, bays: [0.25, 0.75], width: 0.24, head: 'flat', panes: [1, 1], transomAt: 0.7},
          {y0: 6.8, y1: 8.8, bays: [0.25, 0.75], width: 0.24, head: 'flat', panes: [1, 1], transomAt: 0.7},
        ],
        crowns: [{t0: 0, t1: 1, kind: 'neck', riseM: 2.4, wallColour: '#4e423d', openings: [{t0: 0.36, t1: 0.64, tUnits: 'frac', y0: 9.95, y1: 11.1, kind: 'window', head: 'segmental'}]}],
        openings: [
          {t0: 0.12, t1: 0.38, tUnits: 'frac', y0: 0, y1: 2.55, kind: 'door', head: 'flat'},
          {t0: 0.56, t1: 0.88, tUnits: 'frac', y0: 0.85, y1: 2.75, kind: 'window', head: 'flat'},
        ],
      },
    ],
  });

  const makeFullFacts = (pandId: string, x0: number, x1: number, eavesM: number): BuildingFacts => {
    const bx = 120000, by = 486500, depth = 11;
    const ring = [[bx + x0, by], [bx + x1, by], [bx + x1, by + depth], [bx + x0, by + depth]];
    return {
      pandId,
      buildingId: `NL.IMBAG.Pand.${pandId}`,
      attributes: {b3_h_maaiveld: 1.0, oorspronkelijkbouwjaar: 1750},
      bagFootprintRD: [ring],
      surveyFootprintPolygonsRD: [[ring]],
      heights: {groundNAP: 1.0, roofMinM: eavesM, roofMaxM: eavesM + 2.8, ridgeM: eavesM + 2.8, dak50pM: eavesM + 1.2, dak70pM: eavesM + 2.1, builtYear: 1750},
      fronts: [{
        endpointsRD: [[bx + x0, by], [bx + x1, by]],
        outwardNormalRD: [0, -1],
        widthM: x1 - x0,
        eavesM,
        topM: eavesM + 2.8,
        topProfile: [{u: 0, heightM: eavesM}, {u: 0.5, heightM: eavesM + 2.8}, {u: 1, heightM: eavesM}],
      }],
    } as unknown as BuildingFacts;
  };
  const bp = makeBp([historicShop, redLightCrest, mergedPlot]);
  const facts = new Map([
    ['p1', makeFullFacts('p1', 0, 5.2, 11.2)],
    ['p2', makeFullFacts('p2', 5.2, 10.6, 12.0)],
    ['p3', makeFullFacts('p3', 10.6, 21.0, 11.6)],
  ]);

  autoRepairBlueprint(bp, facts);
  const fails = lintBlueprint(bp, facts).filter(f => f.severity === 'fail');
  assert.equal(fails.length, 0, `expected 0 lint fails, got: ${fails.map(f => f.message).join('; ')}`);

  const compiled = await compileElevationBlueprint(bp, facts, {retailMode: 'A'});
  assert.ok(compiled.glb.byteLength > 20_000, `expected rich compiled GLB, got ${compiled.glb.byteLength} bytes`);
  assert.equal(compiled.perPand.length, 3);
  for (const pp of compiled.perPand) {
    assert.ok(pp.triangles > 150, `expected rich triangles for ${pp.pand}, got ${pp.triangles}`);
  }
});

test('windowPlan: lowers car/bike-clipped ground residential sills (y0=1.41 -> 0.60) while preserving raised bel-etage', () => {
  const streetLevel = makeSeries({
    id: 's0',
    eavesM: 15.2,
    groundHeightM: 3.55,
    openings: [
      {t0: 0.10, t1: 0.30, tUnits: 'frac', y0: 1.41, y1: 3.33, kind: 'window', head: 'segmental'},
      {t0: 0.40, t1: 0.60, tUnits: 'frac', y0: 1.41, y1: 2.65, kind: 'window', head: 'segmental'},
      {t0: 0.68, t1: 0.92, tUnits: 'frac', y0: 0, y1: 3.35, kind: 'door', head: 'flat', leaves: 2},
    ],
  });
  const raisedBelEtage = makeSeries({
    id: 's1',
    eavesM: 13.0,
    groundHeightM: 5.2,
    openings: [
      {t0: 0.10, t1: 0.32, tUnits: 'frac', y0: 1.45, y1: 4.8, kind: 'door', head: 'flat', stoop: {landingH: 1.45, depthM: 1.0, rail: 'iron'}},
      {t0: 0.42, t1: 0.64, tUnits: 'frac', y0: 1.50, y1: 4.85, kind: 'window', head: 'flat'},
      {t0: 0.44, t1: 0.62, tUnits: 'frac', y0: 0.15, y1: 1.05, kind: 'window', head: 'flat'},
    ],
  });
  const bp = makeBp([streetLevel, raisedBelEtage]);
  const facts = new Map([
    ['p1', makeFacts('p1', 5.89, 15.2)],
    ['p2', makeFacts('p2', 5.5, 13.0)],
  ]);
  autoRepairBlueprint(bp, facts);
  const w0 = bp.series[0].openings![0];
  const w1 = bp.series[0].openings![1];
  assert.equal(w0.y0, 0.6, `car-clipped sill must drop to 0.60m, got ${w0.y0}`);
  assert.ok(w1.y1 >= 3.25, `stubby ground window head must lift to align with door head, got ${w1.y1}`);
  // Raised bel-etage window above souterrain MUST NOT be dropped to 0.60m!
  assert.equal(bp.series[1].openings![1].y0, 1.5, 'raised bel-etage window sill must be preserved');
});

test('lint & autoRepair: harmonizes identical same-era terrace roofs, dormers, brick & bands while keeping custom ground floors', () => {
  const mkTerrace = (id: string, wall: string, ridge: number, dormerRise: number, groundWall?: string) =>
    makeSeries({
      id,
      eavesM: 14.8,
      palette: {wall, wallMaterial: 'brick', frame: '#ece8df', stone: '#dcd6c8', cornice: '#e6e1d6', ...(groundWall ? {groundWall} : {})},
      roof: {form: 'mansard', ridgeAboveEavesM: ridge, material: 'slate'},
      crowns: [{t0: 0.34, t1: 0.66, kind: 'dormer', riseM: dormerRise, wallColour: '#e6e1d6', openings: [{t0: 0.42, t1: 0.58, tUnits: 'frac', y0: 14.96, y1: 15.8, kind: 'window', head: 'flat'}]}],
      bands: [{y0: 6.4, y1: 6.56, colour: '#e6e1d6'}, {y0: 9.4, y1: 9.56, colour: '#e6e1d6'}],
    });
  const s1 = mkTerrace('s1', '#6e3b2e', 1.65, 1.45);
  const s2 = mkTerrace('s2', '#7a4835', 2.55, 1.80, '#e8e4da');
  const s3 = mkTerrace('s3', '#6b392c', 2.05, 1.60);
  const bp = makeBp([s1, s2, s3]);
  const facts = new Map([
    ['p1', makeFacts('p1', 5.8, 14.8, 1889)],
    ['p2', makeFacts('p2', 5.85, 14.8, 1889)],
    ['p3', makeFacts('p3', 5.8, 14.8, 1889)],
  ]);
  autoRepairBlueprint(bp, facts);
  // Roof ridges, dormer heights, and brick color unified across the 3-house 1889 terrace!
  assert.equal(bp.series[0].roof!.ridgeAboveEavesM, bp.series[1].roof!.ridgeAboveEavesM);
  assert.equal(bp.series[1].roof!.ridgeAboveEavesM, bp.series[2].roof!.ridgeAboveEavesM);
  assert.equal(bp.series[0].crowns![0].riseM, bp.series[1].crowns![0].riseM);
  assert.equal(bp.series[0].palette.wall, bp.series[1].palette.wall);
  // Custom per-house white plastered ground floor on Plot 2 strictly preserved!
  assert.equal(bp.series[1].palette.groundWall, '#e8e4da');
});

test('Phase 7b: arched upper windows propagate segmental archRing to ground doors & brick dormers compile as flat hoist towers', () => {
  const s = makeSeries({
    id: 's1',
    eavesM: 14.5,
    storeyRows: [
      {y0: 4.1, y1: 6.3, bays: [0.22, 0.5, 0.78], width: 0.2, head: 'segmental', archRing: {style: 'solid', thicknessM: 0.2, keystone: true, springers: true}, transomAt: 0.7},
      {y0: 7.1, y1: 9.3, bays: [0.22, 0.5, 0.78], width: 0.2, head: 'segmental', archRing: {style: 'solid', thicknessM: 0.2, keystone: true, springers: true}, transomAt: 0.7},
    ],
    openings: [
      {t0: 0.12, t1: 0.32, tUnits: 'frac', y0: 0.6, y1: 3.0, kind: 'window', head: 'segmental'},
      {t0: 0.68, t1: 0.88, tUnits: 'frac', y0: 0, y1: 3.0, kind: 'door', head: 'flat'},
    ],
    crowns: [{t0: 0.36, t1: 0.64, kind: 'dormer', riseM: 1.8, wallColour: '#6a3e30', openings: [{t0: 0.42, t1: 0.58, tUnits: 'frac', y0: 14.66, y1: 15.8, kind: 'window', head: 'round'}]}],
  });
  const bp = makeBp([s]);
  const facts = new Map([['p1', makeFacts('p1', 5.6, 14.5, 1894)]]);
  autoRepairBlueprint(bp, facts);
  const door = bp.series[0].openings!.find(o => o.kind === 'door')!;
  assert.equal(door.head, 'segmental');
  assert.ok(door.archRing?.keystone, 'ground residential door must inherit segmental archRing from arched upper facade');

  // Verify brick dormer builds cleanly with flat hoist cap + protruding hoist beam (no pointed pediment peak > eaves + rise + 0.15)
  const soup = new ChunkSoupBuilder();
  const F = makeWallBasis([0, 0], [5.6, 0], [0, 1]);
  buildDetailedElevation(soup, {
    F,
    eavesM: 14.5,
    groundHeightM: 3.4,
    palette: s.palette,
    crowns: s.crowns,
    openings: [...expandStoreyRows(s.storeyRows), ...s.openings!],
    mirror: false,
    retailMode: 'A',
    pandSeed: 7,
  });
  let maxY = 0;
  for (const b of soup.buckets.values()) {
    for (let i = 1; i < b.positions.length; i += 3) if (b.positions[i] > maxY) maxY = b.positions[i];
  }
  assert.ok(maxY <= 14.5 + 1.8 + 0.15, `flat brick hoist dormer must not add tall wooden triangular pediment, got maxY=${maxY.toFixed(2)}`);
});

test('Amsterdam stoops & inset staircases: enforces parallel exterior bordestrap and converts 5m bel-etage doors to recessed inset stairs', () => {
  // Plot 1: exterior raised stoop wrongly set to perpendicular 'front' (like Oudezijds Achterburgwal 23)
  const extPerp = makeSeries({
    id: 's1',
    eavesM: 12.2,
    groundHeightM: 5.5,
    openings: [
      {
        t0: 0.09, t1: 0.31, tUnits: 'frac', y0: 1.45, y1: 5.03, kind: 'door', head: 'segmental',
        stoop: {landingH: 1.45, depthM: 1.05, flight: 'front', rail: 'iron'},
      },
      {t0: 0.39, t1: 0.61, tUnits: 'frac', y0: 1.5, y1: 5.15, kind: 'window', head: 'flat'},
      {t0: 0.41, t1: 0.59, tUnits: 'frac', y0: 0.15, y1: 1.05, kind: 'window', head: 'flat'},
    ],
  });
  // Plot 2: 5.03m Slenderman door next to raised bel-etage + souterrain (like Oudezijds Achterburgwal 25A/25B)
  const insetBel = makeSeries({
    id: 's2',
    eavesM: 12.2,
    groundHeightM: 5.5,
    openings: [
      {t0: 0.09, t1: 0.31, tUnits: 'frac', y0: 0, y1: 5.03, kind: 'door', head: 'flat', recessM: 0.42},
      {t0: 0.39, t1: 0.61, tUnits: 'frac', y0: 1.5, y1: 5.03, kind: 'window', head: 'flat'},
      {t0: 0.41, t1: 0.59, tUnits: 'frac', y0: 0.15, y1: 1.05, kind: 'window', head: 'flat'},
    ],
  });
  // Plot 3: street-level house with accidentally stretched 5.03m door above normal 0.60..3.15 ground windows
  const streetTall = makeSeries({
    id: 's3',
    eavesM: 12.2,
    groundHeightM: 5.5,
    openings: [
      {t0: 0.09, t1: 0.31, tUnits: 'frac', y0: 0, y1: 5.03, kind: 'door', head: 'flat'},
      {t0: 0.39, t1: 0.61, tUnits: 'frac', y0: 0.6, y1: 3.15, kind: 'window', head: 'flat'},
    ],
  });

  const bp = makeBp([extPerp, insetBel, streetTall]);
  const facts = new Map([
    ['p1', makeFacts('p1', 5.2, 12.2, 1740)],
    ['p2', makeFacts('p2', 4.8, 12.2, 1740)],
    ['p3', makeFacts('p3', 5.0, 12.2, 1840)],
  ]);

  const before = lintBlueprint(bp, facts);
  assert.ok(before.some(f => f.plot === 1 && f.code === 'perpendicular-exterior-stoop'));
  assert.ok(before.some(f => f.plot === 2 && f.code === 'oversized-door'));
  assert.ok(before.some(f => f.plot === 3 && f.code === 'oversized-door'));

  autoRepairBlueprint(bp, facts);
  const after = lintBlueprint(bp, facts);
  assert.equal(after.filter(f => f.code === 'perpendicular-exterior-stoop' || f.code === 'oversized-door').length, 0);

  // Plot 1: exterior stoop repaired to parallel 'right' (toward house center), compact depth <= 0.86m, compiles with maxZ <= 0.90m!
  const d1 = bp.series[0].openings!.find(o => o.kind === 'door')!;
  assert.equal(d1.stoop!.flight, 'right');
  assert.ok((d1.stoop!.depthM ?? 1) <= 0.86);
  {
    const soup = new ChunkSoupBuilder();
    const F = makeWallBasis([0, 0], [5.2, 0], [0, 1]);
    buildDetailedElevation(soup, {
      F, eavesM: 12.2, groundHeightM: 5.5, palette: bp.series[0].palette,
      openings: bp.series[0].openings!, mirror: false, retailMode: 'A', pandSeed: 1,
    });
    let maxZ = -Infinity;
    for (const b of soup.buckets.values()) {
      for (let i = 2; i < b.positions.length; i += 3) if (b.positions[i] > maxZ) maxZ = b.positions[i];
    }
    assert.ok(maxZ <= 0.90, `parallel exterior stoop must stay tightly tucked against facade (<=0.90m), got maxZ=${maxZ.toFixed(2)}m`);
  }

  // Plot 2: 5.03m bel-etage door converted to recessed INSET perpendicular staircase (z goes INWARD to -0.96m, outward <= 0.08m!)
  const d2 = bp.series[1].openings!.find(o => o.kind === 'door')!;
  assert.equal(d2.stoop!.flight, 'inset');
  assert.ok(d2.stoop!.landingH >= 1.2 && d2.stoop!.landingH <= 1.45);
  assert.ok((d2.recessM ?? 0) >= 0.95);
  assert.ok(d2.y1 <= d2.stoop!.landingH + 3.2);
  {
    const soup = new ChunkSoupBuilder();
    const F = makeWallBasis([0, 0], [4.8, 0], [0, 1]);
    buildDetailedElevation(soup, {
      F, eavesM: 12.2, groundHeightM: 5.5, palette: bp.series[1].palette,
      openings: bp.series[1].openings!, mirror: false, retailMode: 'A', pandSeed: 2,
    });
    let maxZ = -Infinity, minZ = Infinity;
    for (const b of soup.buckets.values()) {
      for (let i = 2; i < b.positions.length; i += 3) {
        if (b.positions[i] > maxZ) maxZ = b.positions[i];
        if (b.positions[i] < minZ) minZ = b.positions[i];
      }
    }
    assert.ok(maxZ <= 0.12, `inset staircase must NOT protrude across sidewalk, got maxZ=${maxZ.toFixed(2)}m`);
    assert.ok(minZ <= -0.90, `inset staircase must recess deep INTO building, got minZ=${minZ.toFixed(2)}m`);
    // Ensure the interior backing baffle sits BEHIND the deep inset doorway (never at -0.38m slicing through the door!)
    let baffleBlocksDoor = false;
    for (const [k, b] of soup.buckets) {
      if (!k.includes('paint')) continue;
      for (let i = 0; i < b.positions.length; i += 3) {
        const x = b.positions[i], y = b.positions[i + 1], z = b.positions[i + 2];
        if (x > 0.02 && x < 0.06 && y < 3.0 && z > -0.95 && z < -0.10) baffleBlocksDoor = true;
      }
    }
    assert.equal(baffleBlocksDoor, false, 'interior backing baffle must sit behind the inset doorway, never slicing across it!');
  }

  // Plot 3: street-level door without souterrain capped cleanly to normal door height (<= 3.35m)
  const d3 = bp.series[2].openings!.find(o => o.kind === 'door')!;
  assert.equal(d3.stoop, undefined);
  assert.ok(d3.y1 <= 3.35, `street-level door must cap at <=3.35m, got ${d3.y1}`);
});

test('vertical cornice breathing & inter-floor spandrel solver: clears cornice jams and touching ground/1st-floor windows', () => {
  // Plot 1: top windows jammed 14cm below white cornice with architrave surround (like Oudezijds Achterburgwal 25A)
  const jammedCornice = makeSeries({
    id: 's1',
    eavesM: 11.14,
    groundHeightM: 5.5,
    cornice: {style: 'entablature', y0: 10.52, y1: 11.14, projM: 0.44, colour: '#ece8df'},
    storeyRows: [
      {y0: 5.94, y1: 8.02, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat', surround: {kind: 'architrave'}},
      {y0: 8.46, y1: 10.38, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat', surround: {kind: 'architrave'}},
    ],
    openings: [
      {t0: 0.09, t1: 0.31, tUnits: 'frac', y0: 0, y1: 4.5, kind: 'door', head: 'flat', stoop: {landingH: 1.35, depthM: 0.96, flight: 'inset', rail: 'none'}},
      {t0: 0.39, t1: 0.61, tUnits: 'frac', y0: 1.5, y1: 5.03, kind: 'window', head: 'flat'},
    ],
  });
  // Plot 2: ground windows (y1=3.77) nearly touching 1st-floor windows (y0=3.91 -> 14cm gap, like Oudezijds Achterburgwal 27)
  const touchingFloors = makeSeries({
    id: 's2',
    eavesM: 11.2,
    groundHeightM: 3.4,
    cornice: {style: 'overhang', y0: 10.92, y1: 11.2, projM: 0.32, colour: '#5a4c36'},
    storeyRows: [
      {y0: 3.91, y1: 5.99, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
      {y0: 6.43, y1: 8.51, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
      {y0: 8.95, y1: 10.7, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
    ],
    openings: [
      {t0: 0.09, t1: 0.31, tUnits: 'frac', y0: 0, y1: 3.77, kind: 'door', head: 'flat', stoop: {landingH: 1.35, depthM: 0.96, flight: 'inset', rail: 'none'}},
      {t0: 0.39, t1: 0.61, tUnits: 'frac', y0: 1.5, y1: 3.77, kind: 'window', head: 'flat'},
      {t0: 0.41, t1: 0.59, tUnits: 'frac', y0: 0.15, y1: 1.05, kind: 'window', head: 'flat'},
    ],
  });

  const bp = makeBp([jammedCornice, touchingFloors]);
  const facts = new Map([
    ['p1', makeFacts('p1', 4.6, 11.14, 1740)],
    ['p2', makeFacts('p2', 4.6, 11.2, 1740)],
  ]);

  const before = lintBlueprint(bp, facts);
  assert.ok(before.some(f => f.plot === 1 && f.code === 'tight-cornice-clearance'));
  assert.ok(before.some(f => f.plot === 2 && f.code === 'tight-floor-spandrel'));

  autoRepairBlueprint(bp, facts);
  const after = lintBlueprint(bp, facts);
  assert.equal(after.filter(f => f.code === 'tight-cornice-clearance' || f.code === 'tight-floor-spandrel').length, 0);

  // Plot 1: top windows now sit cleanly >= 0.38m below white entablature cornice
  const p1Top = bp.series[0].storeyRows![bp.series[0].storeyRows!.length - 1];
  assert.ok(10.52 - p1Top.y1 >= 0.36, `expected >= 0.36m clearance under cornice, got ${(10.52 - p1Top.y1).toFixed(2)}m`);

  // Plot 2: ground openings & 1st-floor windows now separated by >= 0.48m structural spandrel, AND top row >= 0.28m under cornice!
  const p2Rows = bp.series[1].storeyRows!;
  const p2MaxG = Math.max(...bp.series[1].openings!.map(o => o.y1));
  assert.ok(p2Rows[0].y0 - p2MaxG >= 0.46, `expected >= 0.46m ground-to-1st spandrel, got ${(p2Rows[0].y0 - p2MaxG).toFixed(2)}m`);
  assert.ok(10.92 - p2Rows[p2Rows.length - 1].y1 >= 0.28, `expected >= 0.28m clearance under overhang cornice, got ${(10.92 - p2Rows[p2Rows.length - 1].y1).toFixed(2)}m`);
  for (let k = 0; k < p2Rows.length - 1; k++) {
    assert.ok(p2Rows[k + 1].y0 - p2Rows[k].y1 >= 0.40, `expected >= 0.40m upper spandrel, got ${(p2Rows[k + 1].y0 - p2Rows[k].y1).toFixed(2)}m`);
  }
});

test('crammed-extra-floor guard: collapses 4 squished floors (<2.22m pitch) to 3 crisp storeys and remaps balconies', () => {
  // Exact Achterburgwal 29 failure mode: 4 floors + 4 stacked center balconies crammed into 8.77m above retail (2.19m/fl!)
  const crammed = makeSeries({
    id: 's1',
    eavesM: 13.19,
    groundHeightM: 3.8,
    cornice: {style: 'entablature', y0: 12.57, y1: 13.19, projM: 0.44, colour: '#e6e1d6'},
    retail: {
      y1: 3.8,
      puiColour: '#2b2d2b',
      puiMaterial: 'paint',
      signSlot: {kind: 'none'},
      openings: [
        {t0: 0.06, t1: 0.24, y0: 0, y1: 2.9, kind: 'shop-door', head: 'flat'},
        {t0: 0.28, t1: 0.94, y0: 0.3, y1: 2.9, kind: 'shop-window', head: 'flat'},
      ],
    },
    storeyRows: [
      {y0: 4.24, y1: 6.09, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
      {y0: 6.53, y1: 8.23, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
      {y0: 8.67, y1: 10.4, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
      {y0: 10.84, y1: 12.27, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
    ],
    balconies: [
      {t0: 0.36, t1: 0.64, floorY: 4.24, depthM: 0.55},
      {t0: 0.36, t1: 0.64, floorY: 6.53, depthM: 0.55},
      {t0: 0.36, t1: 0.64, floorY: 8.67, depthM: 0.55},
      {t0: 0.36, t1: 0.64, floorY: 10.84, depthM: 0.55},
    ],
  });
  const bp = makeBp([crammed]);
  const facts = new Map([['p1', makeFacts('p1', 5.09, 13.19, 1895)]]);

  const before = lintBlueprint(bp, facts);
  assert.ok(before.some(f => f.plot === 1 && f.code === 'crammed-extra-floor'));

  autoRepairBlueprint(bp, facts);
  const after = lintBlueprint(bp, facts);
  assert.equal(after.filter(f => f.code === 'crammed-extra-floor').length, 0);
  assert.equal(bp.series[0].storeyRows!.length, 3, '4 squished floors must collapse cleanly to 3 storeys');
  assert.equal(bp.series[0].balconies!.length, 3, '4 stacked balconies must remap cleanly onto the 3 real floors');
  for (let k = 0; k < 3; k++) {
    assert.equal(bp.series[0].balconies![k].floorY, bp.series[0].storeyRows![k].y0);
  }
});

test('hygiene spot-check fixes: strips vivid shutter bleed on mullions and flattens wide segmental balcony arches', () => {
  const shutterBleed = makeSeries({
    id: 's1',
    palette: {wall: '#6e4535', wallMaterial: 'brick', frame: '#1a1a1a', stone: '#dcd6c8', cornice: '#e6e1d6'},
    storeyRows: [
      {y0: 4.1, y1: 6.1, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'round', frameColour: '#c8402e', shutters: {colour: '#c82820'}},
    ],
  });
  const wideArch = makeSeries({
    id: 's2',
    storeyRows: [
      {y0: 4.1, y1: 6.2, bays: [0.15, 0.5, 0.85], width: [0.16, 0.36, 0.16], head: 'segmental', bayPanes: {1: [3, 1]}},
      {y0: 7.1, y1: 9.2, bays: [0.15, 0.5, 0.85], width: [0.16, 0.36, 0.16], head: 'segmental', bayPanes: {1: [3, 1]}},
      {y0: 10.1, y1: 12.2, bays: [0.15, 0.5, 0.85], width: [0.16, 0.36, 0.16], head: 'segmental', bayPanes: {1: [3, 1]}},
    ],
  });
  const bp = makeBp([shutterBleed, wideArch]);
  autoRepairBlueprint(bp);
  assert.equal(bp.series[0].storeyRows![0].frameColour, '#1a1a1a', 'vivid red shutter hue must not remain on window mullions');
  assert.equal(bp.series[1].storeyRows![0].bayHead?.[1], 'flat', 'wide center balcony bay must flatten mushroom segmental arch');
});

test('balcony bracket clearance: balcony slabs and corbels never reach down to touch windows below', () => {
  const soup = new ChunkSoupBuilder();
  const F = makeWallBasis([0, 0], [5.0, 0], [0, 1]);
  buildDetailedElevation(soup, {
    F,
    eavesM: 10.2,
    groundHeightM: 3.4,
    palette: {wall: '#5a3a2a', wallMaterial: 'brick', frame: '#ece8df', stone: '#dcd6c8', cornice: '#e6e1d6'},
    openings: [
      ...expandStoreyRows([
        {y0: 5.8, y1: 7.9, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat', surround: {kind: 'architrave', widthM: 0.07}},
        {y0: 8.38, y1: 9.6, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
      ]),
    ],
    balconies: [{t0: 0.36, t1: 0.64, floorY: 8.38, depthM: 0.65, brackets: 'iron'}],
    mirror: false,
    retailMode: 'A',
    pandSeed: 2,
  });
  // Check every projecting vertex (z > 0.10) in the balcony's X span [1.6..3.4] and Y band [7.0..8.35]:
  // NO balcony slab or bracket vertex may reach down to <= lower window head + surround (7.90 + 0.07 = 7.97)!
  let minBalY = Infinity;
  for (const b of soup.buckets.values()) {
    for (let i = 0; i < b.positions.length; i += 3) {
      const x = b.positions[i], y = b.positions[i + 1], z = b.positions[i + 2];
      if (z > 0.12 && x > 1.6 && x < 3.4 && y >= 7.0 && y <= 8.38) {
        if (y < minBalY) minBalY = y;
      }
    }
  }
  assert.ok(minBalY >= 8.02, `balcony slab/brackets must stay clear of lower window head (7.97m), got minY=${minBalY.toFixed(2)}m`);
});

test('Dutch white sandstone jack-blocks & band dedup: deduplicates close bands, strips mid-window stripes on jack-blocks, and propagates to ground', () => {
  const s = makeSeries({
    id: 's1',
    eavesM: 11.4,
    groundHeightM: 4.8,
    bands: [
      {y0: 5.05, y1: 5.20, colour: '#e6e1d6', outM: 0.05}, // valid spandrel band -> kept
      {y0: 6.51, y1: 6.69, colour: '#e6e1d6', outM: 0.05}, // mid-window stripe on jack-blocks -> stripped
      {y0: 9.31, y1: 9.49, colour: '#e6e1d6', outM: 0.05}, // mid-window stripe on jack-blocks -> stripped
    ],
    storeyRows: [
      {y0: 5.4, y1: 7.5, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat', surround: {kind: 'jack-blocks', colour: '#ebe6dc'}},
      {y0: 8.1, y1: 10.1, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat', surround: {kind: 'jack-blocks', colour: '#ebe6dc'}},
    ],
    openings: [
      {t0: 0.09, t1: 0.31, tUnits: 'frac', y0: 0, y1: 4.2, kind: 'door', head: 'flat', stoop: {landingH: 1.35, depthM: 0.96, flight: 'inset', rail: 'none'}},
      {t0: 0.39, t1: 0.61, tUnits: 'frac', y0: 1.5, y1: 4.5, kind: 'window', head: 'flat'},
      {t0: 0.41, t1: 0.59, tUnits: 'frac', y0: 0.15, y1: 1.05, kind: 'window', head: 'flat'},
    ],
  });
  const s2 = makeSeries({
    id: 's2',
    bands: [
      {y0: 6.51, y1: 6.69, colour: '#e6e1d6', outM: 0.05},
      {y0: 6.91, y1: 7.09, colour: '#ece8df', outM: 0.05},
      {y0: 9.31, y1: 9.49, colour: '#e6e1d6', outM: 0.05},
    ],
  });
  const bp = makeBp([s, s2]);
  autoRepairBlueprint(bp);
  assert.equal(bp.series[0].bands!.length, 1, 'mid-window stripes stripped on jack-blocks while spandrel band kept');
  assert.equal(bp.series[1].bands!.length, 2, 'duplicate bands within 0.65m must deduplicate');
  // Ground door and tall bel-etage window inherit jack-blocks, low cellar window does not
  assert.equal(bp.series[0].openings![0].surround?.kind, 'jack-blocks');
  assert.equal(bp.series[0].openings![1].surround?.kind, 'jack-blocks');
  assert.equal(bp.series[0].openings![2].surround, undefined);
});

test('white balustrade balconies & vertical center strip compile in stone/stucco buckets (never black iron)', () => {
  const soup = new ChunkSoupBuilder();
  const F = makeWallBasis([0, 0], [5.1, 0], [0, 1]);
  buildDetailedElevation(soup, {
    F,
    eavesM: 12.6,
    groundHeightM: 3.8,
    palette: {wall: '#5a4236', wallMaterial: 'brick', frame: '#ece8df', stone: '#e6e1d6', cornice: '#e6e1d6'},
    wallZones: [{kind: 'rect', t0: 0.34, t1: 0.66, y0: 3.8, y1: 12.0, colour: '#e6e1d6', outM: 0.01, slot: 'stucco'}],
    openings: expandStoreyRows([
      {y0: 4.3, y1: 6.3, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
      {y0: 7.0, y1: 9.0, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
      {y0: 9.7, y1: 11.7, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
    ]),
    balconies: [{t0: 0.35, t1: 0.65, floorY: 7.0, depthM: 0.65, rail: 'stone-balustrade'}],
    mirror: false,
    retailMode: 'A',
    pandSeed: 5,
  });
  const keys = [...soup.buckets.keys()];
  assert.ok(keys.some(k => k.includes('stucco')), 'vertical flush center strip must emit stucco wall bucket');
  assert.ok(keys.some(k => k.includes('stone') && !k.startsWith('2')), 'stone-balustrade balcony must emit light stone color, not charcoal');
});

test('bel-etage door bovenlicht & slender neck gable: aligns raised door fanlight flush with salon windows', () => {
  const s = makeSeries({
    id: 's1',
    eavesM: 10.85,
    groundHeightM: 5.2,
    crowns: [{kind: 'neck', t0: 0, t1: 1, riseM: 3.0, openings: [{t0: 0.42, t1: 0.58, tUnits: 'frac', y0: 11.4, y1: 12.6, kind: 'window', head: 'flat'}]}],
    storeyRows: [
      {y0: 5.5, y1: 7.4, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
      {y0: 7.9, y1: 9.9, bays: [0.2, 0.5, 0.8], width: 0.2, head: 'flat'},
    ],
    openings: [
      {t0: 0.09, t1: 0.31, tUnits: 'frac', y0: 1.5, y1: 4.95, kind: 'window', head: 'flat'},
      {t0: 0.39, t1: 0.61, tUnits: 'frac', y0: 1.5, y1: 4.95, kind: 'window', head: 'flat'},
      {t0: 0.69, t1: 0.91, tUnits: 'frac', y0: 1.45, y1: 3.8, kind: 'door', head: 'flat', stoop: {landingH: 1.45, depthM: 0.84, flight: 'left', rail: 'iron'}},
    ],
  });
  const bp = makeBp([s]);
  const facts = new Map([['p1', makeFacts('p1', 4.8, 10.85, 1680)]]);
  autoRepairBlueprint(bp, facts);
  const door = bp.series[0].openings!.find(o => o.kind === 'door')!;
  const win = bp.series[0].openings!.find(o => o.kind === 'window')!;
  assert.equal(door.y1, win.y1, 'raised bel-etage door + bovenlicht must align flush with adjacent salon windows');
  assert.ok((door.fanlight?.h ?? 0) >= 0.85, `expected tall glazed bovenlicht fanlight >= 0.85m, got ${door.fanlight?.h}`);
});

test('narrow retail de-cramp: merges 2 pinched <0.94m side doors into 1 balanced shop door + wider window', () => {
  const s = makeSeries({
    id: 's1',
    openings: [],
    retail: {
      y1: 3.4,
      shopStyle: 'timber-multipane',
      puiColour: '#2a221e',
      puiMaterial: 'paint',
      signSlot: {kind: 'none'},
      openings: [
        {t0: 0.05, t1: 0.21, y0: 0, y1: 2.8, kind: 'residential-door', head: 'flat'},
        {t0: 0.24, t1: 0.42, y0: 0, y1: 2.8, kind: 'shop-door', head: 'flat'},
        {t0: 0.44, t1: 0.95, y0: 0.38, y1: 2.8, kind: 'shop-window', head: 'flat'},
      ],
    },
  });
  const bp = makeBp([s]);
  const facts = new Map([['p1', makeFacts('p1', 4.78, 10.9, 1780)]]);
  autoRepairBlueprint(bp, facts);
  assert.equal(bp.series[0].retail!.openings.length, 2, 'narrow <5.25m shopfront must merge 2 pinched side doors into 1 clean door + 1 window');
  assert.equal(bp.series[0].retail!.openings[0].kind, 'shop-door');
  assert.ok(bp.series[0].retail!.openings[0].t1 - bp.series[0].retail!.openings[0].t0 >= 0.22);
});

test('shuttered arched warehouse: pier-aware curved shutters never overlap & arched carriage door keeps archRing', () => {
  const soup = new ChunkSoupBuilder();
  const W = 6.58;
  const F = makeWallBasis([0, 0], [W, 0], [0, 1]);
  buildDetailedElevation(soup, {
    F,
    eavesM: 10.9,
    groundHeightM: 3.4,
    palette: {wall: '#5c4436', wallMaterial: 'brick', frame: '#1a1a1a', sash: '#1a1a1a', stone: '#dad4c7', cornice: '#8a5137', door: '#1d1e1c'},
    openings: [
      {
        t0: 0.32, t1: 0.68, tUnits: 'frac', y0: 0, y1: 2.95, kind: 'garage', head: 'round',
        doorColour: '#1d1e1c', frameColour: '#1a1a1a', recessM: 0.34,
        archRing: {style: 'solid', thicknessM: 0.22, keystone: true, springers: true},
      },
      ...expandStoreyRows([
        {
          y0: 3.6, y1: 5.9, bays: [0.199, 0.5, 0.801], width: 0.173, head: 'round', panes: [2, 3],
          frameColour: '#1a1a1a', shutters: {colour: '#c8321e', side: 'both'},
          bayY: {0: [4.6, 5.75], 2: [4.6, 5.75]},
        },
      ]),
    ],
    mirror: false,
    retailMode: 'A',
    pandSeed: 52,
  });

  // Collect all shutter X-spans from vivid red paint buckets (accounting for ±2% bucket quantization)
  const xs: number[] = [];
  for (const b of soup.buckets.values()) {
    if (b.slot !== 'paint') continue;
    const h = b.tint.replace('#', '');
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), bl = parseInt(h.slice(4, 6), 16);
    if (r > 130 && r > g * 2 && r > bl * 2) {
      for (let i = 0; i < b.positions.length; i += 3) xs.push(b.positions[i]);
    }
  }
  assert.ok(xs.length > 0, 'expected red shutter paint vertices');
  assert.ok(Math.min(...xs) >= 0.02, `shutter spilled past left party wall: minX=${Math.min(...xs)}`);
  assert.ok(Math.max(...xs) <= W - 0.02, `shutter spilled past right party wall: maxX=${Math.max(...xs)}`);

  // Center bay [2.72..3.86] keeps both flanking shutters, while narrow/shorter outer bays drop their inner shutters ->
  // verify there are ZERO red shutter vertices inside the inner gap immediately next to bay 0's right edge (1.88..2.22)!
  const bay0Right = (0.199 + 0.173 / 2) * W; // ~1.88m
  const bay1Left = (0.5 - 0.173 / 2) * W; // ~2.72m
  const pierRedXs = xs.filter(x => x > bay0Right && x < bay1Left);
  assert.ok(pierRedXs.length > 0, 'center bay left shutter must exist in pier');
  assert.ok(
    Math.min(...pierRedXs) >= bay0Right + 0.05,
    `outer bay inner shutter should drop to avoid colliding in pier: minPierX=${Math.min(...pierRedXs).toFixed(3)} vs bay0Right=${bay0Right.toFixed(3)}`,
  );

  // Verify arched carriage door emitted both dark solid door geometry AND sandstone archRing stone vertices
  const keys = [...soup.buckets.keys()];
  assert.ok(keys.some(k => k.includes('door')), 'carriage door must emit door bucket');
  assert.ok(keys.some(k => k.includes('stone')), 'arched carriage door must render its sandstone keystone/springers');
});

test('Amsterdam grammar P0: brick-tower, pedimented-box, brick-corbel/frieze cornices, wide relieving brick arches & Oud-West ground sills', () => {
  // 1. Lint: wide segmental bay WITH archRing converts to shallow 'relieving' brick arch (never stripped flat!)
  //    and floating Oud-West street-level ground window (y0=1.22, h=1.40) lowers cleanly to y0=0.65!
  const oudWest = makeSeries({
    id: 's1',
    eavesM: 13.9,
    groundHeightM: 3.6,
    palette: {wall: '#5a3a30', wallMaterial: 'brick', frame: '#ece8df', stone: '#d8c69e', cornice: '#5a3a30'},
    cornice: {style: 'brick-corbel', y0: 13.45, y1: 13.9, colour: '#5a3a30', material: 'brick'},
    crowns: [
      {t0: 0.30, t1: 0.70, kind: 'brick-tower', towerCap: 'curved', riseM: 2.3, wallColour: '#5a3a30', wallSlot: 'brick', hoistBeam: true, breaksCornice: true, openings: [{t0: 0.38, t1: 0.62, tUnits: 'frac', y0: 14.05, y1: 15.4, kind: 'window', head: 'round', frameColour: '#ece8df'}]},
    ],
    storeyRows: [
      {y0: 4.3, y1: 6.7, bays: [0.35, 0.82], width: [0.50, 0.18], head: 'segmental', archRing: {style: 'solid', thicknessM: 0.22, keystone: false, springers: false}},
      {y0: 7.5, y1: 9.9, bays: [0.35, 0.82], width: [0.50, 0.18], head: 'segmental', archRing: {style: 'solid', thicknessM: 0.22, keystone: false, springers: false}},
      {y0: 10.7, y1: 12.9, bays: [0.35, 0.82], width: [0.50, 0.18], head: 'segmental', archRing: {style: 'solid', thicknessM: 0.22, keystone: false, springers: false}},
    ],
    openings: [
      {t0: 0.10, t1: 0.60, tUnits: 'frac', y0: 1.22, y1: 2.62, kind: 'window', head: 'relieving', archRing: {style: 'solid', keystone: false, springers: false}},
      {t0: 0.72, t1: 0.92, tUnits: 'frac', y0: 0, y1: 3.05, kind: 'door', head: 'round', recessM: 0.96, stoop: {landingH: 0.95, depthM: 0.96, flight: 'inset', rail: 'none', impostColour: '#e2dcd0'}},
    ],
    wallAnchors: true,
  });
  const bp = makeBp([oudWest]);
  const facts = new Map([['p1', makeFacts('p1', 6.41, 13.9, 1894)]]);
  autoRepairBlueprint(bp, facts);
  assert.equal(bp.series[0].storeyRows![0].bayHead?.[0], 'relieving', 'wide bay with archRing must become relieving arch, not stripped flat');
  assert.ok(bp.series[0].openings![0].y0 <= 0.75, `floating street-level Oud-West ground window must drop to <= 0.75m, got ${bp.series[0].openings![0].y0}`);

  // 2. Geometry: brick-tower + brick-corbel + relieving arch + portiek imposts + wallAnchors + pedimented-box + frieze all compile cleanly
  const soup = new ChunkSoupBuilder();
  const F = makeWallBasis([0, 0], [6.41, 0], [0, 1]);
  buildDetailedElevation(soup, {
    F,
    eavesM: 13.9,
    groundHeightM: 3.6,
    palette: oudWest.palette,
    cornice: oudWest.cornice,
    crowns: [
      ...oudWest.crowns!,
      {t0: 0.72, t1: 0.96, kind: 'pedimented-box', riseM: 1.9, wallColour: '#ece8df', wallSlot: 'stucco', openings: [{t0: 0.78, t1: 0.90, tUnits: 'frac', y0: 14.05, y1: 14.95, kind: 'window', head: 'flat'}]},
    ],
    openings: [...oudWest.openings!, ...expandStoreyRows(bp.series[0].storeyRows!)],
    wallAnchors: true,
    mirror: false,
    retailMode: 'A',
    pandSeed: 59,
  });
  const keys = [...soup.buckets.keys()];
  assert.ok(keys.some(k => k.includes('brick')), 'brick-tower & brick-corbel must emit brick geometry');
  assert.ok(keys.some(k => k.includes('stone')), 'portiek imposts & pedimented-box must emit stone/trim geometry');
});

test('retail rhythm & margin solver: eliminates asymmetric blank side walls, pinched sliver windows, and staggered door/window lintels', () => {
  // Reproduces "WE ARE LABELS" (30% blank left & right walls, pinched sliver window, door 40cm shorter than window)
  const pinchedShop = makeSeries({
    id: 's0',
    eavesM: 9.2,
    groundHeightM: 3.4,
    retail: {
      y1: 3.4,
      puiColour: '#242527',
      plinthH: 0.32,
      signSlot: {kind: 'fascia-band', t0: 0.05, t1: 0.95, y0: 2.95, y1: 3.34},
      openings: [
        {t0: 0.30, t1: 0.46, y0: 0.58, y1: 2.86, kind: 'shop-window'},
        {t0: 0.52, t1: 0.68, y0: 0.0, y1: 2.42, kind: 'shop-door'},
      ],
    },
    storeyRows: [{y0: 4.1, y1: 6.2, bays: [0.28, 0.72], width: 0.28, head: 'flat'}],
  });
  // Reproduces "HOUTMAN" (25% blank right margin + misaligned door head)
  const lopsidedShop = makeSeries({
    id: 's1',
    eavesM: 9.4,
    groundHeightM: 3.4,
    retail: {
      y1: 3.4,
      puiColour: '#242527',
      plinthH: 0.32,
      signSlot: {kind: 'fascia-band', t0: 0.05, t1: 0.95, y0: 2.95, y1: 3.34},
      openings: [
        {t0: 0.08, t1: 0.45, y0: 0.58, y1: 2.86, kind: 'shop-window'},
        {t0: 0.50, t1: 0.75, y0: 0.0, y1: 2.48, kind: 'shop-door'},
      ],
    },
    storeyRows: [{y0: 4.1, y1: 6.2, bays: [0.28, 0.72], width: 0.28, head: 'flat'}],
  });
  const bp = makeBp([pinchedShop, lopsidedShop]);
  const facts = new Map([
    ['p1', makeFacts('p1', 4.4, 9.2)],
    ['p2', makeFacts('p2', 4.6, 9.4)],
  ]);
  autoRepairBlueprint(bp, facts);

  for (let i = 0; i < 2; i++) {
    const ops = bp.series[i].retail!.openings;
    assert.equal(ops.length, 2);
    const leftM = ops[0].t0;
    const rightM = 1 - ops[1].t1;
    assert.ok(leftM >= 0.04 && leftM <= 0.08, `s${i}: expected crisp left margin 4..8%, got ${(leftM * 100).toFixed(1)}%`);
    assert.ok(rightM >= 0.04 && rightM <= 0.08, `s${i}: expected crisp right margin 4..8%, got ${(rightM * 100).toFixed(1)}%`);
    assert.ok(Math.abs(leftM - rightM) <= 0.02, `s${i}: outer margins must be symmetric (${leftM} vs ${rightM})`);
    const fill = ops.reduce((a, o) => a + (o.t1 - o.t0), 0);
    assert.ok(fill >= 0.78, `s${i}: expected >= 78% balanced shopfront fill, got ${(fill * 100).toFixed(1)}%`);
    assert.ok(Math.abs(ops[0].y1 - ops[1].y1) <= 0.02, `s${i}: window y1=${ops[0].y1} and door y1=${ops[1].y1} must align flush`);
    assert.ok(ops[0].y0 <= 0.46, `s${i}: expected shop window sill <= 0.46m, got ${ops[0].y0}`);
  }
});

test('window pier & arched spandrel clearance + retail ceiling clamp: prevents touching windows and fascia blowouts', () => {
  const s = makeSeries({
    id: 's0',
    eavesM: 12.2,
    groundHeightM: 3.0,
    retail: {
      y1: 3.0,
      puiColour: '#e6e1d6',
      signSlot: {kind: 'none'},
      openings: [
        {t0: 0.06, t1: 0.29, y0: 0, y1: 2.6, kind: 'shop-door'},
        // Window poking 29cm ABOVE the 3.0m retail fascia!
        {t0: 0.34, t1: 0.95, y0: 0.38, y1: 3.29, kind: 'shop-window'},
      ],
    },
    storeyRows: [
      // Relieving-arched rows with only 0.48m vertical spandrel AND horizontally touching bays (0.28+0.25=0.53 vs 0.65-0.13=0.52!)
      {y0: 4.0, y1: 6.4, bays: [0.28, 0.65], width: [0.50, 0.26], head: 'relieving'},
      {y0: 6.88, y1: 9.28, bays: [0.28, 0.65], width: [0.50, 0.26], head: 'relieving'},
    ],
  });
  const bp = makeBp([s]);
  const facts = new Map([['p1', makeFacts('p1', 5.0, 12.2)]]);
  autoRepairBlueprint(bp, facts);

  const out = bp.series[0];
  // 1. Retail openings clamped strictly below 3.0m fascia and aligned flush
  const rOps = out.retail!.openings;
  assert.ok(rOps.every(o => o.y1 <= 2.76), `retail openings must stay below 3.0m fascia, got ${rOps.map(o => o.y1)}`);
  assert.ok(Math.abs(rOps[0].y1 - rOps[1].y1) <= 0.02, `retail door & window must align flush (${rOps[0].y1} vs ${rOps[1].y1})`);

  // 2. Vertical arched spandrel >= 0.60m so relieving arches never touch sills above
  const rows = out.storeyRows!;
  const sp = rows[1].y0 - rows[0].y1;
  assert.ok(sp >= 0.60, `expected relieving-arch vertical spandrel >= 0.60m, got ${sp.toFixed(2)}m`);

  // 3. Horizontal brick pier between adjacent bays >= 0.16m (0.032 frac on 5.0m wall)
  const row0 = rows[0];
  const ws = Array.isArray(row0.width) ? row0.width : row0.bays.map(() => row0.width as number);
  const gapM = ((row0.bays[1] - ws[1] / 2) - (row0.bays[0] + ws[0] / 2)) * 5.0;
  assert.ok(gapM >= 0.15, `expected horizontal brick pier >= 0.15m, got ${gapM.toFixed(3)}m`);
});
