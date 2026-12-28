import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  GPS_ORIGIN_ID,
  GpsOriginError,
  browserGpsReader,
  describeGpsFailure,
  geolocationFailureCode,
  gpsOriginPoi,
  pointInGeocodeViewbox,
  resolveGpsOrigin,
  type GpsReader,
} from './gpsOrigin.ts';
import { type GeocodeViewbox } from './cities.ts';

// Nominatim order: west, north, east, south.
const BOX: GeocodeViewbox = [4.8, 52.4, 5.0, 52.3];
const INSIDE = { lat: 52.35, lng: 4.9 };

test('pointInGeocodeViewbox: inside, on each edge, and just outside each edge', () => {
  assert.equal(pointInGeocodeViewbox(INSIDE.lat, INSIDE.lng, BOX), true);
  // edges are inclusive
  assert.equal(pointInGeocodeViewbox(52.35, 4.8, BOX), true, 'on the west edge');
  assert.equal(pointInGeocodeViewbox(52.35, 5.0, BOX), true, 'on the east edge');
  assert.equal(pointInGeocodeViewbox(52.4, 4.9, BOX), true, 'on the north edge');
  assert.equal(pointInGeocodeViewbox(52.3, 4.9, BOX), true, 'on the south edge');
  // just outside each edge
  assert.equal(pointInGeocodeViewbox(52.35, 4.7999, BOX), false, 'west of the box');
  assert.equal(pointInGeocodeViewbox(52.35, 5.0001, BOX), false, 'east of the box');
  assert.equal(pointInGeocodeViewbox(52.4001, 4.9, BOX), false, 'north of the box');
  assert.equal(pointInGeocodeViewbox(52.2999, 4.9, BOX), false, 'south of the box');
});

test('geolocationFailureCode maps the PositionError codes, everything else is unavailable', () => {
  assert.equal(geolocationFailureCode(1), 'denied');
  assert.equal(geolocationFailureCode(3), 'timeout');
  assert.equal(geolocationFailureCode(2), 'unavailable');
  assert.equal(geolocationFailureCode(0), 'unavailable');
  assert.equal(geolocationFailureCode(99), 'unavailable');
});

test('describeGpsFailure has one message per failure code, outside-city names the city', () => {
  assert.equal(describeGpsFailure('denied', 'Amsterdam'), 'Location permission was denied. Allow it for this site, or pick Surprise / Home.');
  assert.equal(describeGpsFailure('timeout', 'Amsterdam'), 'Location request timed out. Try again, or pick Surprise / Home.');
  assert.equal(describeGpsFailure('unsupported', 'Amsterdam'), 'Location needs HTTPS (or localhost) and a browser that can share it.');
  assert.equal(describeGpsFailure('unavailable', 'Amsterdam'), 'Could not read your location. Try again, or pick Surprise / Home.');
  assert.equal(describeGpsFailure('outside-city', 'Amsterdam'), "You're outside Amsterdam. Switch city, or use Home / Surprise.");
});

test('gpsOriginPoi is the fixed "here" place at the fix', () => {
  assert.deepEqual(gpsOriginPoi({ lat: 52.35, lng: 4.9, accuracyM: 12 }), { id: GPS_ORIGIN_ID, name: 'Here', lat: 52.35, lng: 4.9 });
  assert.equal(GPS_ORIGIN_ID, 'here');
});

test('resolveGpsOrigin returns the here-POI for a fix inside the city viewbox', async () => {
  const readFix: GpsReader = async () => ({ lat: INSIDE.lat, lng: INSIDE.lng, accuracyM: 30 });
  const poi = await resolveGpsOrigin({ cityName: 'Amsterdam', viewbox: BOX, readFix });
  assert.deepEqual(poi, { id: 'here', name: 'Here', lat: INSIDE.lat, lng: INSIDE.lng });
  // on the viewbox edge is still inside
  const edge = await resolveGpsOrigin({ cityName: 'Amsterdam', viewbox: BOX, readFix: async () => ({ lat: 52.4, lng: 4.8 }) });
  assert.deepEqual(edge, { id: 'here', name: 'Here', lat: 52.4, lng: 4.8 });
});

test('resolveGpsOrigin throws outside-city for a fix outside the viewbox', async () => {
  const readFix: GpsReader = async () => ({ lat: 53.0, lng: 4.9 });
  await assert.rejects(
    resolveGpsOrigin({ cityName: 'Amsterdam', viewbox: BOX, readFix }),
    (error: unknown) => {
      assert.ok(error instanceof GpsOriginError);
      assert.equal(error.name, 'GpsOriginError');
      assert.equal(error.code, 'outside-city');
      assert.equal(error.message, "You're outside Amsterdam. Switch city, or use Home / Surprise.");
      return true;
    },
  );
});

test('resolveGpsOrigin throws unavailable for a non-finite fix', async () => {
  for (const fix of [{ lat: NaN, lng: 4.9 }, { lat: 52.35, lng: Infinity }, { lat: -Infinity, lng: 4.9 }]) {
    await assert.rejects(
      resolveGpsOrigin({ cityName: 'Amsterdam', viewbox: BOX, readFix: async () => fix }),
      (error: unknown) => {
        assert.ok(error instanceof GpsOriginError);
        assert.equal(error.code, 'unavailable');
        return true;
      },
    );
  }
});

/** A fake geolocation object that records its call and answers as scripted. */
function fakeGeo(answer: { fix?: { latitude: number; longitude: number; accuracy?: number }; errorCode?: number }) {
  const calls: { options?: unknown }[] = [];
  const geo = {
    getCurrentPosition(
      success: (position: { coords: { latitude: number; longitude: number; accuracy?: number } }) => void,
      error?: (error: { code: number; message?: string }) => void,
      options?: unknown,
    ) {
      calls.push({ options });
      if (answer.fix) success({ coords: answer.fix });
      else error?.({ code: answer.errorCode ?? 2, message: 'fake failure' });
    },
  };
  return { geo, calls };
}

test('browserGpsReader resolves the fix and asks for high accuracy with bounded waits', async () => {
  const { geo, calls } = fakeGeo({ fix: { latitude: 52.35, longitude: 4.9, accuracy: 12 } });
  const reader = browserGpsReader(geo, true);
  assert.deepEqual(await reader(), { lat: 52.35, lng: 4.9, accuracyM: 12 });
  assert.deepEqual(calls, [{ options: { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 } }]);
});

test('browserGpsReader rejects unsupported without a secure context or without geolocation', async () => {
  const { geo } = fakeGeo({ fix: { latitude: 52.35, longitude: 4.9 } });
  await assert.rejects(browserGpsReader(geo, false)(), (error: unknown) => {
    assert.ok(error instanceof GpsOriginError);
    assert.equal(error.code, 'unsupported');
    return true;
  });
  await assert.rejects(browserGpsReader(undefined, true)(), (error: unknown) => {
    assert.ok(error instanceof GpsOriginError);
    assert.equal(error.code, 'unsupported');
    return true;
  });
});

test('browserGpsReader maps every geolocation error code to its failure code', async () => {
  for (const [code, expected] of [[1, 'denied'], [2, 'unavailable'], [3, 'timeout'], [7, 'unavailable']] as const) {
    const { geo } = fakeGeo({ errorCode: code });
    await assert.rejects(browserGpsReader(geo, true)(), (error: unknown) => {
      assert.ok(error instanceof GpsOriginError);
      assert.equal(error.code, expected, `PositionError code ${code}`);
      assert.equal(error.message, describeGpsFailure(expected, ''));
      return true;
    });
  }
});
