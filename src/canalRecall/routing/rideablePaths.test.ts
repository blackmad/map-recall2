import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isRideablePathAdmission } from './bikeAccess.ts';
import { classifyDeadEnd, deadEndNodes, type LatLon, type OsmWay } from './deadEnds.ts';
import { admitRideableWays, type RoutingFeatureOut } from './rideablePaths.ts';

test('the rideable allowlist: footway/path with bikes allowed, nothing else', () => {
  assert.ok(isRideablePathAdmission({ highway: 'footway', bicycle: 'yes' }));
  assert.ok(isRideablePathAdmission({ highway: 'path', bicycle: 'designated' }));
  assert.ok(!isRideablePathAdmission({ highway: 'footway' }), 'no bicycle tag: a sidewalk');
  assert.ok(!isRideablePathAdmission({ highway: 'footway', bicycle: 'no' }));
  assert.ok(!isRideablePathAdmission({ highway: 'steps', bicycle: 'yes' }), 'steps never');
  assert.ok(!isRideablePathAdmission({ highway: 'footway', bicycle: 'yes', area: 'yes' }));
  assert.ok(!isRideablePathAdmission({ highway: 'footway', bicycle: 'yes', indoor: 'yes' }));
  assert.ok(!isRideablePathAdmission({ highway: 'footway', bicycle: 'yes', level: '1' }));
  assert.ok(!isRideablePathAdmission({ highway: 'cycleway', bicycle: 'yes' }), 'cycleways are admitted elsewhere');
});

const way = (id: string, tags: Record<string, string>, line: LatLon[]): OsmWay => ({ id, tags, line });

test('dead ends are classed by the dropped ways that meet them, rideable first', () => {
  const end: LatLon[] = [[52.36, 4.94], [52.36, 4.9401]];
  assert.equal(classifyDeadEnd([way('w1', { highway: 'steps' }, end), way('w2', { highway: 'footway', bicycle: 'yes' }, end)]).klass, 'rideable');
  assert.equal(classifyDeadEnd([way('w1', { highway: 'steps' }, end), way('w3', { highway: 'footway' }, end)]).klass, 'steps');
  assert.equal(classifyDeadEnd([way('w4', { highway: 'service', service: 'parking_aisle' }, end)]).klass, 'service-aisle');
  assert.equal(classifyDeadEnd([way('w5', { highway: 'service', access: 'private' }, end)]).klass, 'other-highway');
  assert.equal(classifyDeadEnd([]).klass, 'none');
});

// A street running east, a cul-de-sac stub north off it, and OSM's bike path
// from the stub's end on to a second street: admitting the path removes the
// dead end. A second bike path that leads only to a foot-only path is pruned.
const street = (id: string, path: LatLon[]): RoutingFeatureOut => ({
  id, name: '', type: 'street', cityId: 'amsterdam', center: path[0], highway: 'residential', path,
});
const A: LatLon = [52.36, 4.94], B: LatLon = [52.36, 4.9420];
const stubEnd: LatLon = [52.3610, 4.9410];
const far: LatLon = [52.3630, 4.9410];
const routing = [
  street('routing_0', [A, [52.36, 4.9410], B]),
  street('routing_1', [[52.36, 4.9410], stubEnd]),
  street('routing_2', [[52.3630, 4.9400], far, [52.3630, 4.9420]]),
];

test('admitting a rideable path joins a cul-de-sac to the next street', () => {
  const before = deadEndNodes(routing).length;
  const result = admitRideableWays(routing, [
    way('w10', { highway: 'footway', bicycle: 'yes' }, [stubEnd, [52.3620, 4.9410], far]),
    way('w11', { highway: 'footway', bicycle: 'yes' }, [[52.36, 4.9400], [52.3590, 4.9400]]),
    way('w12', { highway: 'footway' }, [[52.3590, 4.9400], [52.3580, 4.9400]]),
    way('w13', { highway: 'footway', bicycle: 'yes' }, [[52.3700, 4.9500], [52.3710, 4.9500]]),
  ]);
  assert.deepEqual(result.added.map((entry) => entry.osm), ['w10'], 'w11 is a stub to a foot-only path; w13 is not connected');
  assert.equal(result.pruned, 1);
  assert.equal(result.unconnected.rideable, 1);
  assert.equal(result.added[0].id, 'routing_3', 'ids continue the compact numbering');
  assert.ok(deadEndNodes(result.features).length < before, `${deadEndNodes(result.features).length} < ${before}`);
  // routing_2 passes `far` between its vertices only in OSM terms: the junction
  // is already a vertex there, so nothing is spliced.
  assert.equal(result.splices, 0);
});

test('a junction the published way simplified away is spliced back in', () => {
  const top: LatLon[] = [[52.3620, 4.9400], [52.3620, 4.9410], [52.3620, 4.9420]];
  const simplified = [street('routing_0', [A, B]), street('routing_1', top)];
  const mid: LatLon = [52.36, 4.9410];
  const result = admitRideableWays(simplified, [
    way('w20', { highway: 'residential' }, [A, mid, B]),
    way('w21', { highway: 'path', bicycle: 'yes' }, [mid, [52.3610, 4.9410], [52.3620, 4.9410]]),
    way('w22', { highway: 'residential' }, top),
  ]);
  assert.equal(result.splices, 1);
  assert.deepEqual(result.features[0].path, [A, mid, B]);
});

// Lane street-leftovers-20261211, feedback 8ad71fbf (Vondelpark, "I should be able to bike into the park").
test('park footways: admitted inside leisure=park unless a tag or sign forbids cycling', async () => {
  const { isParkPathCandidate } = await import('./bikeAccess.ts');
  assert.ok(isParkPathCandidate({ highway: 'footway' }), 'an untagged Vondelpark side path');
  assert.ok(isParkPathCandidate({ highway: 'path', surface: 'compacted' }));
  assert.ok(isParkPathCandidate({ highway: 'footway', foot: 'yes' }));
  for (const tags of [
    { highway: 'footway', bicycle: 'no' }, { highway: 'path', bicycle: 'use_sidepath' },
    { highway: 'footway', access: 'private' }, { highway: 'path', access: 'forestry' }, { highway: 'footway', foot: 'designated' },
    { highway: 'footway', traffic_sign: 'NL:G7' }, { highway: 'footway', traffic_sign: 'NL:G07' }, { highway: 'footway', traffic_sign: 'NL:G7-ZB,OB' },
    { highway: 'footway', traffic_sign: 'NL:G07zb' }, { highway: 'path', traffic_sign: 'NL:G9' }, { highway: 'footway', traffic_sign: 'NL:C15' },
    { highway: 'footway', footway: 'sidewalk' }, { highway: 'footway', footway: 'crossing' }, { highway: 'steps' }, { highway: 'bridleway' },
    { highway: 'footway', area: 'yes' }, { highway: 'footway', level: '1' },
  ] as Array<Record<string, string>>) assert.ok(!isParkPathCandidate(tags), JSON.stringify(tags));
  // Feedback 02297507 (Houthavenpark grey paving_stones paths): bicycle=dismount park paths stay playable (flagged as restricted in HUD).
  assert.ok(isParkPathCandidate({ highway: 'footway', surface: 'paving_stones', bicycle: 'dismount' }));
  // A bike permission overrides a closed access; G11/G13 are cycle-path signs, not bans.
  assert.ok(isParkPathCandidate({ highway: 'footway', access: 'no', bicycle: 'yes' }));
  assert.ok(isParkPathCandidate({ highway: 'path', traffic_sign: 'NL:G13' }));
  assert.ok(isParkPathCandidate({ highway: 'path', traffic_sign: 'NL:G11' }));
});

test('park footways join through admitRideableWays only with inPark; without it the result is identical', async () => {
  const { parkPathsEnabled, parkPathWays } = await import('./parkPaths.ts');
  const osm = [
    way('w10', { highway: 'footway', bicycle: 'yes' }, [stubEnd, [52.3620, 4.9410], far]),
    // A park side path from the main street's west end to the top street: untagged, inside the park.
    way('w30', { highway: 'footway' }, [A, [52.3615, 4.9400], [52.3630, 4.9400]]),
    // The same outside a park: a sidewalk-like footway, never admitted.
    way('w31', { highway: 'footway' }, [B, [52.3615, 4.9420], [52.3630, 4.9420]]),
  ];
  const inPark = ([, lon]: LatLon) => lon < 4.9405;
  const off = admitRideableWays(routing, osm);
  assert.deepEqual(off, admitRideableWays(routing, osm, { inPark: undefined }));
  assert.deepEqual(Object.keys(off.candidates), ['rideable', 'service'], 'the D2 report keeps its shape');
  const on = admitRideableWays(routing, osm, { inPark });
  assert.deepEqual(on.added.map((e) => [e.osm, e.klass]), [['w10', 'rideable'], ['w30', 'park']]);
  // The first features are the D2 ones, unchanged.
  assert.deepEqual(on.features.slice(0, off.features.length), off.features);
  // The runtime flag: on by default since 12-12; `?parkPaths=0` off.
  assert.equal(parkPathsEnabled(''), true);
  assert.equal(parkPathsEnabled('?parkPaths=0'), false);
  assert.equal(parkPathsEnabled('?x=1&parkPaths=off'), false);
  assert.equal(parkPathsEnabled('?parkPaths=1'), true);
  assert.equal(parkPathsEnabled('?x=2&parkPaths=on'), true);
  assert.equal(parkPathsEnabled('?parkPaths=0', true), false);
  assert.equal(parkPathsEnabled('', true), true);
  const ways = parkPathWays({ ways: [{ id: 'park_30', osm: 'w30', highway: 'footway', path: [A, [52.3630, 4.9400]] }, { id: 'park_1', osm: 'w1', highway: 'path', path: [A] }] });
  assert.deepEqual(ways, [{ id: 'park_30:0', nodes: [{ lat: A[0], lon: A[1] }, { lat: 52.3630, lon: 4.9400 }], tags: { name: '', highway: 'footway', parkPath: 'yes' }, highway: 'footway' }]);
  assert.deepEqual(parkPathWays(null), []);
});

// Feedback 8ad71fbf (Vondelpark entrance) & 02297507 (Houthavenpark grey paths)
test('short park-entrance connectors and bicycle=dismount park paths admit into the graph (8ad71fbf, 02297507)', () => {
  const streetEdge: LatLon = [52.3600, 4.9400];
  const gate: LatLon = [52.3601, 4.9400];
  const insidePark: LatLon = [52.3602, 4.9400];
  const farInside: LatLon = [52.3630, 4.9400];
  // Only 1 of 3 vertices of w40 is inside the park polygon, yet it is a ~22 m entrance connector.
  const inPark = ([lat, lon]: LatLon) => lon < 4.9405 && lat >= 52.36018;
  const osm = [
    way('w40', { highway: 'footway', surface: 'paving_stones', bicycle: 'dismount' }, [streetEdge, gate, insidePark]),
    way('w41', { highway: 'footway', surface: 'paving_stones' }, [insidePark, [52.3615, 4.9400], farInside]),
    // A long (150 m+) sidewalk outside the park that merely touches the park edge at one end stays out.
    way('w42', { highway: 'footway' }, [B, [52.3610, 4.9420], [52.3620, 4.9400]]),
  ];
  const result = admitRideableWays(routing, osm, { inPark });
  assert.deepEqual(result.added.map((e) => e.osm), ['w40', 'w41']);
});

test('alleys (9f736f75): public -steeg and -gang footways, private ones only by note', async () => {
  const { alleysEnabled, alleyWays, alleyBicycle, isAlleyCandidate } = await import('./alleys.ts');
  const way = (name: string, tags: Record<string, string> = {}, id = 'w1') => ({ id, tags: { highway: 'footway', name, ...tags } });
  assert.equal(isAlleyCandidate(way('Zoutsteeg')), true);
  assert.equal(isAlleyCandidate(way('Taksteeg', { bicycle: 'no' })), true, 'a bike ban is said, not enforced, as on the pedestrian streets');
  assert.equal(isAlleyCandidate(way('Boerensteeg', { access: 'private' })), false);
  assert.equal(isAlleyCandidate(way('Pijlsteeg', { tunnel: 'building_passage' })), false);
  assert.equal(isAlleyCandidate(way('Damrak')), false, 'a sidewalk with a street name');
  assert.equal(isAlleyCandidate(way('Begijnhof', { access: 'private' })), false);
  assert.equal(isAlleyCandidate(way('Zwartehandsteeg', { access: 'private' }, 'w446663695')), true);
  assert.equal(alleyBicycle({ access: 'private' }), 'private');
  assert.equal(alleyBicycle({}), undefined);
  assert.equal(alleysEnabled(''), true); assert.equal(alleysEnabled('?alleys=0'), false);
  const [w] = alleyWays({ ways: [{ id: 'alley_1', osm: 'w1', name: 'Taksteeg', path: [[52, 4], [52.1, 4]], bicycle: 'no' }] });
  assert.deepEqual(w.tags, { name: 'Taksteeg', highway: 'footway', bicycle: 'no', bicycleRestricted: 'yes' });
});

test('a foot-only bridge the rider walks over is never also a park path (Kleine Jan Wilsbrug, bdbf1bf2)', async () => {
  const { withoutWalkedBridges } = await import('./parkPaths.ts');
  const walk = { links: [{ bridges: ['w1', 'w2'] }, { bridges: ['w3'] }] };
  assert.deepEqual(withoutWalkedBridges([{ osm: 'w2' }, { osm: 'w4' }, { osm: 'w3' }], walk), [{ osm: 'w4' }]);
  const read = (file: string) => JSON.parse(readFileSync(new URL(`../../../public/data/extracts/amsterdam/${file}`, import.meta.url), 'utf8'));
  const parks = read('park-paths-v1.json').ways as Array<{ osm: string }>, links = read('walk-bridges-v1.json') as typeof walk;
  assert.ok(links.links.some((link) => link.bridges.includes('w27302446')), 'the Kleine Jan Wilsbrug is a walk link');
  assert.equal(withoutWalkedBridges(parks, links).length, parks.length, 'the published park paths hold no walked bridge');
});
