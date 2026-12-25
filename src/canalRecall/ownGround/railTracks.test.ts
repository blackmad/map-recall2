// railTracks.ts (rail-v1) pure pieces, issue #145 (user 2026-10-30: "train tracks buried by surface", "ooof, these
// rails look really bad"): yard beds between close tracks, the bed lifted over the land under its whole top, the rails
// painted into the bed's texture.
import test from 'node:test';
import assert from 'node:assert/strict';
// railBridge.ts's tests run with these (test:own-ground lists this file).
import './railBridge.test.ts';
import './railSpans.test.ts';
import '../railInfraBuildings.test.ts';
import { hasEmbeddedTramTag, isTramCoveredByEmbeddedStreet, MIN_SLAB_DEPTH_M, nearRailBridge, PLATFORM_HEIGHT_M, platformMeshes, RAIL_MERGE, RAIL_SECTION, RAIL_STRIPE, railMeshes, railSegIndex, railStripes, sideGap, SLAB_CLEAR_TARGET_M, tightSoffit, yardReach, type RailPlatform, type RailWay } from './railTracks.ts';

const track = (y: number, extra: Partial<RailWay> = {}): RailWay => ({ kind: 'rail', bridge: false, service: false, points: [[0, y], [60, y]], ...extra });
const topAt = (m: { positions: number[] }, x: number, y: number, tol = 0.3) => {
  let z = -Infinity;
  for (let i = 0; i < m.positions.length; i += 3) if (Math.abs(m.positions[i] - x) < tol && Math.abs(m.positions[i + 1] - y) < tol) z = Math.max(z, m.positions[i + 2]);
  return z;
};
/** Is (x, y) under a triangle of the mesh (seen from above)? */
const covered = (m: { positions: number[]; indices: number[] }, x: number, y: number) => {
  const p = m.positions, I = m.indices;
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]].map(k => [p[3 * k], p[3 * k + 1]]);
    const s = (u: number[], v: number[]) => (v[0] - u[0]) * (y - u[1]) - (v[1] - u[1]) * (x - u[0]);
    const d1 = s(a, b), d2 = s(b, c), d3 = s(c, a);
    if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true;
  }
  return false;
};

test('side gap: a parallel neighbour within maxM, not a crossing track, not another deck', () => {
  const ways = [track(0), track(4.5), { ...track(-5), points: [[30, -20], [30, 20]] as [number, number][] }, track(-6, { bridge: true })];
  const idx = railSegIndex(ways);
  assert.ok(Math.abs(sideGap(idx, ways, 0, [10, 0], [0, 1], [1, 0]) - 4.5) < 1e-9);
  assert.equal(sideGap(idx, ways, 0, [10, 0], [0, -1], [1, 0]), Infinity, 'the bridge track is another deck');
  assert.equal(sideGap(idx, ways, 0, [29, 0], [0, -1], [1, 0]), Infinity, 'a crossing track is not a neighbour');
  assert.equal(yardReach(RAIL_MERGE.maxM + 0.1), null);
  assert.equal(yardReach(4.5), 4.5 / 2 + RAIL_MERGE.overlap);
  assert.equal(yardReach(2), RAIL_SECTION.topHalf, 'never narrower than the bed');
});

test('yard bed: two tracks 4.5 m apart draw one ballast surface, no sand between; 12 m apart stay two beds', () => {
  const near = railMeshes({ ways: [track(0), track(4.5)], inCell: () => true, height: () => 0 });
  for (const y of [1.9, 2.25, 2.6]) assert.ok(covered(near.ballast, 30, y), `ballast between the tracks at y=${y}`);
  assert.ok(Math.abs(topAt(near.ballast, 24, 2.25 + RAIL_MERGE.overlap) - RAIL_SECTION.topLift) < 1e-6, 'the run is at bed height');
  // The outer sides keep their shoulders down to the ground.
  assert.ok(Math.abs(topAt(near.ballast, 24, -RAIL_SECTION.toeHalf, 0.05) - RAIL_SECTION.toeLift) < 1e-6);
  const far = railMeshes({ ways: [track(0), track(12)], inCell: () => true, height: () => 0 });
  assert.ok(!covered(far.ballast, 30, 6), 'separate corridors stay separate');
  // Bridge tracks side by side share one slab (no water between them).
  const bridges = railMeshes({ ways: [track(0, { bridge: true }), track(4.6, { bridge: true })], inCell: () => true, height: () => 0 });
  assert.ok(covered(bridges.slab, 30, 2.3), 'one deck under both bridge tracks');
});

test('cross-deck yard bed (feedback 3ddc4cbf, Hemboog viaduct): a bridge track and a level one off the bridges share one bed; 2 m apart in height they do not', () => {
  const ways = [track(0, { bridge: true }), track(4.5)];
  const lv = (z: number) => ({ s: [0, 60], z: [z, z] });
  const idx = railSegIndex(ways);
  assert.ok(Math.abs(sideGap(idx, ways, 0, [10, 0], [0, 1], [1, 0], () => true) - 4.5) < 1e-9, 'counted with crossDeck');
  assert.equal(sideGap(idx, ways, 0, [10, 0], [0, 1], [1, 0], () => false), Infinity, 'crossDeck refuses');
  const at = (z1: number) => railMeshes({ ways, inCell: () => true, height: () => 0, levels: new Map([[ways[0], lv(2)], [ways[1], lv(z1)]]) as never });
  const level = at(2.2), apart = at(4);
  for (const y of [1.9, 2.25, 2.6]) assert.ok(covered(level.ballast, 30, y), `one bed between the tracks at y=${y}`);
  // The bridge bed's run reaches the midpoint at its top; apart, its shoulder's toe stands there on the slab.
  const run = 2 + RAIL_SECTION.topLift, mid = 4.5 / 2 + RAIL_MERGE.overlap;
  assert.ok(Math.abs(topAt(level.ballast, 24, mid, 0.02) - run) < 1e-6, 'the run at bed height');
  assert.ok(topAt(apart.ballast, 24, mid, 0.02) < run - 0.2, 'a track 2 m higher keeps its own bed');
  // Without levels (no profile) the decks stay separate, as before.
  assert.ok(topAt(railMeshes({ ways, inCell: () => true, height: () => 0 }).ballast, 24, mid, 0.02) < RAIL_SECTION.topLift - 0.2);
});

test('bed lift: the top stands topLift over the highest land under it, not just the centreline', () => {
  // A cross slope: land rises 0.3 m per metre to the left; the left top edge's land is 0.465 m over the centre's.
  const slope = (_x: number, y: number) => Math.max(0, y) * 0.3;
  const m = railMeshes({ ways: [track(0)], inCell: () => true, height: slope });
  const t = topAt(m.ballast, 24, RAIL_SECTION.topHalf, 0.05);
  assert.ok(Math.abs(t - (RAIL_SECTION.topHalf * 0.3 + RAIL_SECTION.topLift)) < 1e-6, `top ${t}`);
  // Yard tracks no longer step 3 cm under the running lines (the dark ridges in Centraal's throat).
  const yard = railMeshes({ ways: [track(0, { service: true })], inCell: () => true, height: () => 0 });
  assert.ok(Math.abs(topAt(yard.ballast, 24, 0, 1.6) - RAIL_SECTION.topLift) < 1e-6);
});

test('rail stripes: at the gauge, inside the sleepered top, darker than the ballast', () => {
  const [l, r] = railStripes();
  assert.ok(Math.abs((r[0] + r[1]) / 2 - (l[0] + l[1]) / 2 - RAIL_SECTION.gauge) < 1e-9);
  assert.ok(l[0] > 0.25 && r[1] < 2 * RAIL_SECTION.topHalf - 0.25);
  assert.ok(RAIL_STRIPE.tone.every((v, i) => v < [126, 117, 106][i] - 40));
});

test('compact cells keep the bed uv (sleepers across the track, not along world x)', async () => {
  const { compactCell, gpuMeshBytes } = await import('./compactMesh.ts');
  const { packMesh } = await import('./groundCell.ts');
  // A track heading north-east: its bed's uv is not the position's x, y.
  const m = railMeshes({ ways: [{ kind: 'rail', bridge: false, service: false, points: [[0, 0], [40, 40]] }], inCell: () => true, height: () => 0 });
  const ballast = packMesh(m.ballast), land = packMesh(m.track);
  const c = compactCell({ key: '0_0', lod: 0, rect: [0, 0, 1, 1], layers: { ballast, land }, mask: null, stats: { bytes: 0 } } as never);
  const cb = (c.layers as unknown as Record<string, { uvs?: Float32Array }>).ballast;
  assert.ok(cb.uvs && cb.uvs.length === ballast.uvs.length, 'ballast keeps its uv');
  assert.equal((c.layers as unknown as Record<string, { uvs?: Float32Array }>).land.uvs, undefined, 'other layers read the uv from x, y');
  assert.ok(gpuMeshBytes(cb as never) > ballast.positions.byteLength);
});

// Feedback 3a303a05 @ 52.36188, 4.88205 (Leidsebosje / Stadhouderskade / Hobbemastraat): "why do the rails just stop here?"
test('tram rail continuity (3a303a05): keep tram crossings over non-embedded carriageways and perpendicular junctions, drop only parallel embedded tracks', () => {
  assert.equal(hasEmbeddedTramTag({ highway: 'primary', name: 'Stadhouderskade' }), false);
  assert.equal(hasEmbeddedTramTag({ highway: 'residential', name: 'Hobbemastraat', embedded_rails: 'tram' }), true);
  assert.equal(hasEmbeddedTramTag({ highway: 'residential', embedded_rails: 'light_rail;tram' }), true);

  // Stadhouderskade has no embedded_rails=tram, so lookup returns no embedded segments -> crossing tram is kept.
  const crossingTram: [number, number][] = [[-1226.5, -902.1], [-1213.5, -921.7]];
  assert.equal(isTramCoveredByEmbeddedStreet(crossingTram, () => []), false, 'crossing plain carriageway is kept');

  // Even if the crossed street itself has embedded_rails=tram running perpendicular to the tram, the crossing tram stays.
  const perpStreet: [[number, number], [number, number]][] = [[[-1240, -925], [-1200, -898]]];
  assert.equal(isTramCoveredByEmbeddedStreet(crossingTram, () => perpStreet), false, 'perpendicular crossing over embedded street is kept');

  // A tram running parallel along an embedded-rail street (like Hobbemastraat) IS covered and deduplicated.
  const parallelStreet: [[number, number], [number, number]][] = [[[-1228, -901], [-1212, -923]]];
  assert.equal(isTramCoveredByEmbeddedStreet(crossingTram, () => parallelStreet), true, 'parallel tram along embedded street is deduplicated');
});

// Skew-street bridge ends (w739107380 @ 4.8814,52.3865 and w30768416 @ 4.9188,52.3439): a non-bridge raised track
// starting at a bridge end over a street or lowered under-rail floor must keep its slab at slabDepth instead of
// dropping a solid concrete side wall down to the street.
test('raised track slab stays open over roads and lowered under-rail floors (w739107380, w30768416)', () => {
  const way: RailWay = { kind: 'rail', bridge: false, service: false, points: [[0, 0], [30, 0]] };
  const levels = new Map([[way, { s: [0, 30], z: [4, 4] }]]) as never;
  const minSlabZ = (m: ReturnType<typeof railMeshes>, x0: number, x1: number) => {
    let z = Infinity;
    for (let i = 0; i < m.slab.positions.length; i += 3) {
      const x = m.slab.positions[i];
      if (x >= x0 - 0.1 && x <= x1 + 0.1) z = Math.min(z, m.slab.positions[i + 2]);
    }
    return z;
  };
  // Over natural land (no road, no floor drop), the raised track's slab still reaches down to the ground.
  const onLand = railMeshes({ ways: [way], inCell: () => true, height: () => 0, levels, under: () => 'land' });
  assert.ok(minSlabZ(onLand, 0, 30) < 0, 'slab walls down to natural land');

  // Over a road (x <= 8) or lowered under-rail floor (x <= 14 where bedLand=2 > height=0), the slab stays at st - slabDepth.
  const overSkewStreet = railMeshes({
    ways: [way],
    inCell: () => true,
    height: () => 0,
    bedLand: (x) => (x <= 14 ? 2 : 0),
    levels,
    under: (x) => (x <= 8 ? 'road' : 'land'),
  });
  const soffit = 4 - RAIL_SECTION.slabDepth;
  assert.ok(Math.abs(minSlabZ(overSkewStreet, 0, 12) - soffit) < 0.05, 'open slab over road and lowered floor');
  assert.ok(minSlabZ(overSkewStreet, 18, 30) < 0, 'still walls down to natural land past the underpass');
});

test('platformMeshes skips metro platforms crossing over heavy rail, clips under plaza lids, and stays open over underpass streets (Sloterdijk w138353844/w780624212 @ 4.83888,52.38853, w164192851/w184283607 @ 4.83697,52.38755, Diemen Zuid w777304341 @ 4.95497,52.33012)', () => {
  // 1. Metro viaduct platform flanked along its 80 m length by subway tracks at z=6.6, crossing one perpendicular low heavy-rail track at z=-1.1.
  const metroPlat: RailPlatform = { ring: [[0, -4], [80, -4], [80, 4], [0, 4]] };
  const subwayN: RailWay = { kind: 'subway', bridge: true, service: false, points: [[-10, 5.5], [90, 5.5]] };
  const subwayS: RailWay = { kind: 'subway', bridge: true, service: false, points: [[-10, -5.5], [90, -5.5]] };
  const lowRail: RailWay = { kind: 'rail', bridge: false, service: false, points: [[40, -30], [40, 30]] };
  const metroLevels = new Map<RailWay, { s: number[]; z: number[] }>([
    [subwayN, { s: [0, 100], z: [6.6, 6.6] }],
    [subwayS, { s: [0, 100], z: [6.6, 6.6] }],
    [lowRail, { s: [0, 60], z: [-1.1, -1.1] }],
  ]);
  const skipped = platformMeshes([metroPlat], [subwayN, subwayS, lowRail], metroLevels, () => -0.4, () => true);
  assert.equal(skipped.stats.platforms, 0, 'metro platform crossing over heavy rail must not be drawn at heavy-rail height');
  assert.equal(skipped.stats.skipped, 1);

  // Shared heavy-rail + metro island platform (heavy rail on one side, subway on the other) is still drawn.
  const sharedRail: RailWay = { kind: 'rail', bridge: true, service: false, points: [[-10, 5.5], [90, 5.5]] };
  const sharedLevels = new Map<RailWay, { s: number[]; z: number[] }>([
    [sharedRail, { s: [0, 100], z: [5.0, 5.0] }],
    [subwayS, { s: [0, 100], z: [5.0, 5.0] }],
  ]);
  const shared = platformMeshes([metroPlat], [sharedRail, subwayS], sharedLevels, () => 0, () => true);
  assert.equal(shared.stats.platforms, 1, 'shared rail+metro island platform stays drawn');

  // 2. Platform clipped by `skip` (underRailLid at Orlyplein, Sloterdijk) emits no triangles inside the lid.
  const railPlat: RailPlatform = { ring: [[0, -3], [40, -3], [40, 3], [0, 3]] };
  const railBridge: RailWay = { kind: 'rail', bridge: true, service: false, points: [[-10, 4.5], [50, 4.5]] };
  const railLevelsMap = new Map([[railBridge, { s: [0, 60], z: [5.0, 5.0] }]]);
  const clipped = platformMeshes([railPlat], [railBridge], railLevelsMap, () => 4.8, () => true, w => !!w.bridge, { skip: (x) => x > 20 });
  for (let t = 0; t < clipped.mesh.indices.length; t += 3) {
    const P = clipped.mesh.positions;
    const cx = (P[clipped.mesh.indices[t] * 3] + P[clipped.mesh.indices[t + 1] * 3] + P[clipped.mesh.indices[t + 2] * 3]) / 3;
    assert.ok(cx <= 20.5, `platform triangle leaked into plaza lid at x=${cx.toFixed(1)}`);
  }

  // 3. Raised bridge platform keeps its wall open at slab depth over an underpass street (`openUnder`), even where AHN hump reduces headroom below 2.5 m.
  const rise = RAIL_SECTION.topLift + RAIL_SECTION.railHeight + PLATFORM_HEIGHT_M;
  const soffitZ = 5.0 + rise - (rise + RAIL_SECTION.slabDepth); // 5.0 - slabDepth = 3.9
  const withOpen = platformMeshes(
    [railPlat],
    [railBridge],
    railLevelsMap,
    // Bank/hump at z=2.0 (headroom 1.9 m < 2.5 m) at x=10..20, low ground z=0 elsewhere.
    (x) => (x >= 10 && x <= 20 ? 2.0 : 0),
    () => true,
    w => !!w.bridge,
    { openUnder: (x) => x >= 10 && x <= 20 },
  );
  let minWallZ = Infinity;
  for (let i = 0; i < withOpen.mesh.positions.length; i += 3) {
    const x = withOpen.mesh.positions[i];
    if (x >= 11 && x <= 19) minWallZ = Math.min(minWallZ, withOpen.mesh.positions[i + 2]);
  }
  assert.ok(minWallZ >= soffitZ - 0.05, `platform wall dropped to z=${minWallZ.toFixed(2)} across underpass (expected >= ${soffitZ.toFixed(2)})`);
});

test('tightSoffit trims tight station-concourse slabs to clear riders while keeping normal bridges byte-identical (Amstel Julianapassage w422954807, w398813089)', () => {
  // Normal bridge (5.0 m over z=0): unchanged at st - slabDepth (3.9 m).
  assert.equal(tightSoffit(5.0, 0), 5.0 - RAIL_SECTION.slabDepth);
  // Tight concourse (Amstel: rail bed 4.53 m over floor 1.00 m): trimmed to floor + SLAB_CLEAR_TARGET_M while keeping >= MIN_SLAB_DEPTH_M.
  const amstelSoffit = tightSoffit(4.53, 1.0);
  assert.ok(amstelSoffit >= 1.0 + SLAB_CLEAR_TARGET_M - 1e-9, `Amstel soffit ${amstelSoffit.toFixed(2)} clears target`);
  assert.ok(4.53 - amstelSoffit >= MIN_SLAB_DEPTH_M - 1e-9, 'keeps structural slab thickness');
  // Too low to clear even with MIN_SLAB_DEPTH_M (e.g. unfloored hump): left at default slabDepth.
  assert.equal(tightSoffit(3.0, 0), 3.0 - RAIL_SECTION.slabDepth);
});

test('raised track transitioning onto an embankment keeps a continuous deck-depth soffit across the transition segment (w37746966)', () => {
  const way: RailWay = { kind: 'rail', bridge: false, service: false, points: [[0, 0], [6, 0], [12, 0], [18, 0]] };
  const levels = new Map([[way, { s: [0, 18], z: [5, 5] }]]) as never;
  // Ground climbs from 0 m at x=0 (under viaduct edge) to 4.5 m at x>=6 (solid embankment).
  const m = railMeshes({ ways: [way], inCell: () => true, height: (x) => (x < 4 ? 0 : 4.5), levels, under: () => 'land' });
  // Segment [0, 6] crosses from rawSlab[0]=true to rawSlab[1]=false; its soffit must still be emitted across x=3 at deck depth (5 - slabDepth).
  let hasTransitionSoffit = false;
  let minTransitionZ = Infinity;
  const P = m.slab.positions, I = m.slab.indices;
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3];
    const x0 = Math.min(P[a], P[b], P[c]), x1 = Math.max(P[a], P[b], P[c]);
    if (x0 <= 3 && x1 >= 3) {
      const nz = (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[c] - P[a]);
      if (nz < 0) hasTransitionSoffit = true;
    }
    if (P[a] >= 5.5 && P[a] <= 6.5) minTransitionZ = Math.min(minTransitionZ, P[a + 2]);
  }
  assert.ok(hasTransitionSoffit, 'downward-facing soffit spans the bridge-to-embankment transition');
  assert.ok(minTransitionZ >= 5 - RAIL_SECTION.slabDepth - 0.05, `transition station stays at deck depth (${minTransitionZ.toFixed(2)} m)`);
});

test('embankment rail track >= UNDER_STREET_M above a foot-of-embankment cycleway is not flattened or ramped off its bridge (Muiderpoort w161975529)', () => {
  // Approach runs along x=0..30 at z=3.5 on an embankment (ground=3.5 for x<=12, sloping down to -1.1 at x=30 where it meets a bridge).
  // A low cycleway at z=-0.6 runs beside the embankment foot near x=10 (20 m from the bridge end, outside ABUTMENT_M=12).
  const approach: RailWay = { kind: 'rail', bridge: false, service: true, points: [[0, 0], [10, 0], [26, 0], [30, 0]] };
  const levels = new Map([[approach, { s: [0, 30], z: [3.5, 3.5] }]]) as never;
  const height = (x: number) => (x <= 10 ? 3.5 : x >= 26 ? -1.1 : 3.5 - (4.6 * (x - 10)) / 16);
  // Street strip at foot of embankment returns z=-0.6 when queried without floor guard (near x=10..16).
  const atGrade = (a: [number, number], b: [number, number]) => (Math.min(a[0], b[0]) < 16 && Math.max(a[0], b[0]) > 8 ? -0.6 : false);
  const m = railMeshes({
    ways: [approach],
    inCell: () => true,
    height,
    levels,
    atGrade,
    under: x => (x >= 25 ? 'road' : 'land'),
    bridgeEnd: p => Math.hypot(p[0] - 30, p[1]) < 0.5,
  });
  // Every slab vertex at the bridge end (x >= 26) must stay at bridge deck height (3.5 - slabDepth = 2.4 m), never dropped to a low floating box.
  const P = m.slab.positions;
  let minEndZ = Infinity, maxEndZ = -Infinity;
  for (let i = 0; i < P.length; i += 3) {
    if (P[i] >= 25.5) { minEndZ = Math.min(minEndZ, P[i + 2]); maxEndZ = Math.max(maxEndZ, P[i + 2]); }
  }
  assert.ok(maxEndZ >= 3.4, `bridge-end slab top dropped to z=${maxEndZ.toFixed(2)} m`);
  assert.ok(minEndZ >= 3.5 - RAIL_SECTION.slabDepth - 0.1, `bridge-end slab soffit dropped to z=${minEndZ.toFixed(2)} m`);
});

test('a tram track on a paved street draws its rails in the surface and no gravel bed; beside it the bed stays (Frederik Hendrikplantsoen)', () => {
  const tram: RailWay = { kind: 'tram', bridge: false, service: false, points: [[0, 0], [10, 0], [20, 0], [30, 0], [40, 0]] };
  const build = (kind: RailWay['kind'], paved?: (x: number) => boolean) => railMeshes({ ways: [{ ...tram, kind }], inCell: () => true, height: () => 0, ...(paved ? { paved } : {}) });
  const xs = (m: { positions: ArrayLike<number>; indices: ArrayLike<number> }) => Array.from(m.indices, i => m.positions[i * 3]);
  const m = build('tram', x => x >= 20), all = build('tram');
  assert.ok(Math.max(...xs(m.ballast)) <= 20 + 1e-6, 'no bed on the street');
  assert.ok(Math.min(...xs(m.ballast)) <= 1e-6, 'the bed off the street stays');
  assert.equal(Math.max(...xs(m.track)), 40, 'the rails run on');
  const heads = xs(m.track).map((x, k) => [x, m.track.positions[m.track.indices[k] * 3 + 2]]).filter(([x]) => x >= 20).map(([, z]) => z);
  assert.ok(Math.max(...heads) <= 0.1, `rails lie in the street (${Math.max(...heads)})`);
  assert.ok(Math.abs((m.stats.inStreetMetres ?? 0) - 20) < 1e-6);
  // A gap of a few metres in the paving leaves no stub of bed; a longer one keeps its bed.
  const fine = (paved: (x: number) => boolean) => railMeshes({ ways: [{ ...tram, points: Array.from({ length: 11 }, (_, i) => [i * 4, 0] as [number, number]) }], inCell: () => true, height: () => 0, paved });
  assert.equal(fine(x => x < 19 || x > 21).ballast.indices.length, 0);
  assert.ok(fine(x => x < 9 || x > 31).ballast.indices.length > 0);
  // Nothing paved, or a railway: byte for byte as before.
  assert.deepEqual(build('tram', () => false).ballast, all.ballast);
  assert.deepEqual(build('rail', () => true).ballast, build('rail').ballast);
});

test('a tram bridge on a paved street deck draws its rails on that deck, without a second deck or bed (Plantage)', () => {
  const tram: RailWay = { kind: 'tram', bridge: true, service: false, points: [[0, 0], [10, 0], [20, 0]] };
  const build = (deck: number | null) => railMeshes({ ways: [tram], inCell: () => true, height: () => 1, pavedDeck: () => deck });
  const on = build(1), high = build(4), none = build(null);
  assert.equal(on.ballast.indices.length, 0);
  assert.equal(on.slab.indices.length, 0);
  const z = Array.from(on.track.positions).filter((_, i) => i % 3 === 2);
  assert.ok(Math.min(...z) > 1 && Math.max(...z) < 1.12, 'rails lie on the street deck');
  // A canal bridge with a street at both ends only: one flat deck between them, still without a bed.
  const canal = railMeshes({ ways: [tram], inCell: () => true, height: () => 0, pavedDeck: x => (x < 1 || x > 19 ? 0.4 : null) });
  assert.equal(canal.ballast.indices.length, 0);
  assert.ok(canal.slab.indices.length > 0);
  assert.ok(Math.max(...Array.from(canal.track.positions).filter((_, i) => i % 3 === 2)) < 0.52);
  // No street deck, or one at another level (a tram viaduct over a street's bridge): the tram's own deck stays.
  assert.ok(none.slab.indices.length > 0);
  assert.deepEqual(high.slab, none.slab);
});

test('nearRailBridge: beside a railway bridge, not beside a track on the ground or a tram bridge', () => {
  const near = nearRailBridge([track(0, { bridge: true }), track(200), track(400, { bridge: true, kind: 'tram' })], 12)!;
  assert.deepEqual([[30, 11], [30, 13], [70, 0], [73, 0], [30, 200], [30, 400]].map(([x, y]) => near(x, y)), [true, false, true, false, false, false]);
  assert.equal(nearRailBridge([track(0)], 12), undefined);
});
