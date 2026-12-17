import assert from 'node:assert/strict';
import test from 'node:test';
import { loadRoutingFeatures } from '../../../scripts/lib/routingFeatures.ts';
import { buildRoadSpatialIndex, contactsAt, roadsNear } from '../routing/roadSurface.ts';
import { bridgeWayNetwork, carriedStreetName, routeQuestionRoadName } from './bridgeStreetName.ts';
import { freeRidePlaqueName, namedWayBeside, PlaqueNameHold, unnamedWayKey } from './freeRidePlaque.ts';
import { t } from '../../i18n/index.ts';
import { en } from '../../i18n/messages/en.ts';
import { nl } from '../../i18n/messages/nl.ts';

const PPM = 3;

test('the question name wins; a transparent deck shows its own name; an unnamed way the way beside', () => {
  assert.equal(freeRidePlaqueName({ questionName: 'Raadhuisstraat', rawName: 'Niek Engelschmanbrug', besideName: () => 'x' }), 'Raadhuisstraat');
  assert.equal(freeRidePlaqueName({ questionName: '', rawName: 'Brug 69', besideName: () => 'x' }), 'Brug 69');
  assert.equal(freeRidePlaqueName({ questionName: '', rawName: '', besideName: () => 'Nassaukade' }), 'Nassaukade');
  assert.equal(freeRidePlaqueName({ questionName: '', rawName: '', besideName: () => '', wayKind: () => 'Cycle path' }), 'Cycle path');
  assert.equal(unnamedWayKey({ type: 'cycleway' }), 'freeRide.wayCyclePath');
  assert.equal(unnamedWayKey({ type: 'footway', walkBike: true }), 'freeRide.wayFootbridge');
  assert.equal(unnamedWayKey({ type: 'footway', walkBike: true, walkKind: 'carry' }), 'freeRide.wayFootbridge', 'a stepped bridge (36bb3f52)');
  assert.equal(unnamedWayKey({ type: 'footway', walkBike: true, walkKind: 'park' }), 'freeRide.wayPath', 'a bike-free park path (218082f3)');
  for (const catalog of [en, nl]) for (const key of ['ride.walkBike', 'ride.carryBike', 'ride.walkBikePark'] as const) assert.ok(catalog[key], key);
  assert.equal(nl['ride.carryBike'], 'Trappen: fiets dragen');
  assert.equal(unnamedWayKey({ type: 'service' }), null, 'an unnamed service road is not named by kind');
});

test('a track takes the name of a parallel way beside it, not of a crossing one or one too far', () => {
  const segments = [
    { name: '', width: 6, points: [{ x: 0, y: 0 }, { x: 300, y: 0 }] },
    { name: 'Nassaukade', width: 20, points: [{ x: 0, y: 30 }, { x: 300, y: 30 }] },
    { name: 'Crossing', width: 20, points: [{ x: 150, y: -100 }, { x: 150, y: 100 }] },
    { name: 'Far', width: 20, points: [{ x: 0, y: -80 }, { x: 300, y: -80 }] },
  ];
  const index = buildRoadSpatialIndex(segments, 100);
  assert.equal(namedWayBeside(index, 100, 0, 0, PPM), 'Nassaukade');
  assert.equal(namedWayBeside(index, 100, 0, Math.PI, PPM), 'Nassaukade', 'either direction');
  assert.equal(namedWayBeside(index, 150, 0, Math.PI / 2, PPM), 'Crossing', 'a way running along the crossing takes its name');
  assert.equal(namedWayBeside(index, 100, -40, 0, PPM, 5), '', 'nothing within reach');
});

test('a name is held over a short unnamed stretch and dropped after it', () => {
  const hold = new PlaqueNameHold(25 * PPM);
  assert.equal(hold.update('Singel', 0, 0), 'Singel');
  assert.equal(hold.update('', 20 * PPM, 0), 'Singel');
  assert.equal(hold.update('', 30 * PPM, 0), '');
  assert.equal(hold.update('', 0, 0), '', 'once dropped it does not come back');
});

// Named regressions: the notes' rider positions (context.player via the camera centre, scripts/feedback/note-pose-shots.mjs).
type Feature = { name?: string; highway?: string; path?: [number, number][]; paths?: [number, number][][] };
const routing = await loadRoutingFeatures<Feature>();
const world = (lat0: number, lng0: number, radius = 250) => {
  const kx = 111_320 * Math.cos(lat0 * Math.PI / 180) * PPM, ky = 111_320 * PPM;
  const to = (lat: number, lng: number) => ({ x: (lng - lng0) * kx, y: -(lat - lat0) * ky });
  const segments = routing.flatMap(f => (f.paths ?? (f.path ? [f.path] : [])).map(p => ({ name: f.name ?? '', type: f.highway, width: 8, points: p.map(([la, ln]) => to(la, ln)) })))
    .filter(s => s.points.some(q => Math.hypot(q.x, q.y) < radius * PPM));
  const index = buildRoadSpatialIndex(segments, 100);
  /** What the Free Ride plaque prints at (lat, lng): nearest way, its question name, the deck's name, the way beside. */
  const plaque = (lat: number, lng: number) => {
    const at = to(lat, lng);
    const under = contactsAt(roadsNear(index, at.x, at.y, 1), at.x, at.y).sort((a, b) => a.dist - b.dist)[0];
    const raw = segments[under.segIdx].name;
    const question = routeQuestionRoadName({
      rawName: raw, deliberateBridge: false,
      carriedStreet: () => carriedStreetName(bridgeWayNetwork(segments, index), under.segIdx, { touchRadius: 6 * PPM }),
    });
    return { raw, question, shown: freeRidePlaqueName({ questionName: question, rawName: raw, besideName: () => namedWayBeside(index, at.x, at.y, under.angle, PPM),
      wayKind: () => { const key = unnamedWayKey(segments[under.segIdx]); return key ? t(key) : ''; } }) };
  };
  return { plaque };
};

test('bcd21440: on Brug 69 over the Prinsengracht (Spiegelgracht to Nieuwe Spiegelstraat) the plaque names the bridge', () => {
  const deck = world(52.362526, 4.887875).plaque(52.36264, 4.88798);
  assert.equal(deck.raw, 'Brug 69');
  assert.equal(deck.question, '', 'the deck is transparent to the street question');
  assert.equal(deck.shown, 'Brug 69');
});

for (const [id, at, expected] of [
  ['56d184b2 (Nassaukade cycle track by the Tweede Hugo de Grootstraat)', [52.374124, 4.874962], /^(Nassaukade|Tweede Hugo de Grootstraat)$/],
  ['2203c245 (cycle path by the Haarlemmersluis)', [52.379206, 4.894305], /./],
  // The cycle bridge passes under the Haarlemmer Houttuinen viaduct at right angles: nothing named runs beside it.
  ['76b10d46 (cycle bridge under the Haarlemmer Houttuinen)', [52.382503, 4.889934], /^Cycle path$/],
] as const) {
  test(`${id}: the unnamed way under the rider is named after the way beside it`, () => {
    const p = world(at[0], at[1]).plaque(at[0], at[1]);
    assert.equal(p.raw, '', 'the way under the rider is unnamed');
    assert.match(p.shown, expected, `shown "${p.shown}"`);
    console.log(`  ${id}: "${p.shown}"`);
  });
}
