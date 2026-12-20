// railTracks.ts (rail-v1) pure pieces, issue #145 (user 2026-10-30: "train tracks buried by surface", "ooof, these
// rails look really bad"): yard beds between close tracks, the bed lifted over the land under its whole top, the rails
// painted into the bed's texture.
import test from 'node:test';
import assert from 'node:assert/strict';
// railBridge.ts's tests run with these (test:own-ground lists this file).
import './railBridge.test.ts';
import './railSpans.test.ts';
import '../railInfraBuildings.test.ts';
import { hasEmbeddedTramTag, isTramCoveredByEmbeddedStreet, RAIL_MERGE, RAIL_SECTION, RAIL_STRIPE, railMeshes, railSegIndex, railStripes, sideGap, yardReach, type RailWay } from './railTracks.ts';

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
