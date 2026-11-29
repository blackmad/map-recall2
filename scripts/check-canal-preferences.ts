import assert from 'node:assert/strict';
import {
  BUILDING_LOOKS,
  BUILDING_LOOK_LABELS,
  PREFERENCES_STORAGE_KEY,
  nextBuildingLook,
  ZOOM_DEFAULT_VERSION,
  applyDifficulty,
  CAMERA_TILT_MAX,
  CAMERA_TILT_MIN,
  MAP_MAX_PITCH,
  CHASE_PITCH_DEGREES,
  parseChasePitchBase,
  chasePitch,
  coercePreferences,
  defaultPreferences,
  parsePreferences,
  readPreferences,
  writePreferences,
  type CanalPreferences,
} from '../src/canalRecall/game/preferences.ts';

const zoom = { min: 0.2, max: 1.5, defaultZoom: 0.65 };

const memory = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
    data,
  };
};

{
  const prefs = parsePreferences(null, zoom);
  assert.equal(prefs.difficulty, 'medium');
  assert.equal(prefs.answerMode, 'multiple');
  assert.equal(prefs.line, false);
  assert.equal(prefs.arrow, true);
  assert.equal(prefs.gamey, true);
  assert.equal(prefs.sound, false);
  // Sound is permanently disabled: even an explicit saved `true` must not enable it.
  assert.equal(parsePreferences(JSON.stringify({ sound: true }), zoom).sound, false);
  assert.equal(prefs.zoom, 0.65);
  assert.equal(prefs.cameraTilt, 0);
}

{
  const prefs = parsePreferences({ cameraTilt: -12 }, zoom);
  assert.equal(prefs.cameraTilt, -12);
  const clamped = parsePreferences({ cameraTilt: 99 }, zoom);
  assert.equal(clamped.cameraTilt, CAMERA_TILT_MAX);
  assert.equal(parsePreferences({ cameraTilt: -99 }, zoom).cameraTilt, CAMERA_TILT_MIN);
}

// 2026-10-25: the chase default stays 60° (65° cost ~40% more map render on
// desktop); the cap is 75° so the tilt nudge can lower the camera past it.
{
  assert.equal(CHASE_PITCH_DEGREES, 60);
  assert.equal(MAP_MAX_PITCH, 75);
  assert.equal(chasePitch(0), 60);
  assert.equal(chasePitch(CAMERA_TILT_MAX), MAP_MAX_PITCH, 'the slider\'s right end reaches the cap');
  assert.equal(chasePitch(0, 65), 65);
  assert.equal(chasePitch(99, 70), MAP_MAX_PITCH);
  assert.equal(parseChasePitchBase('70'), 70);
  assert.equal(parseChasePitchBase('120'), MAP_MAX_PITCH);
  assert.equal(parseChasePitchBase(null), null);
  assert.equal(parseChasePitchBase('x'), null);
}

// Issue #25: Chase opened at 12°, flatter than the 14° 2D views, and the left
// half of the tilt slider clamped to 0° and did nothing.
{
  assert.ok(chasePitch(0) > 30, `default chase pitch ${chasePitch(0)} must read as 3D`);
  assert.ok(chasePitch(0) <= MAP_MAX_PITCH);
  let previous = -Infinity;
  for (let tilt = CAMERA_TILT_MIN; tilt <= CAMERA_TILT_MAX; tilt++) {
    const pitch = chasePitch(tilt);
    assert.ok(pitch > previous, `tilt ${tilt} -> ${pitch}° must move the camera (previous ${previous}°)`);
    assert.ok(pitch >= 0 && pitch <= MAP_MAX_PITCH, `tilt ${tilt} -> ${pitch}° outside what the map draws`);
    previous = pitch;
  }
  assert.equal(chasePitch(999), chasePitch(CAMERA_TILT_MAX));
  assert.equal(chasePitch(Number.NaN), chasePitch(0));
}

{
  const prefs = parsePreferences({ cameraBearing: 225 }, zoom);
  assert.equal(prefs.cameraBearing, -135);
  assert.equal(parsePreferences({ cameraBearing: Number.NaN }, zoom).cameraBearing, 0);
}

{
  const prefs = parsePreferences({ travelMode: 'transit' }, zoom);
  assert.equal(prefs.travelMode, 'transit', 'transit travel mode parses');
}

{
  const prefs = parsePreferences({ routePattern: 'here' }, zoom);
  assert.equal(prefs.routePattern, 'here');
}

{
  const prefs = parsePreferences({ difficulty: 'nope', travelMode: 'hovercraft' }, zoom);
  assert.equal(prefs.difficulty, 'medium', 'unknown difficulty falls back');
  assert.equal(prefs.travelMode, 'boat', 'unknown travel mode falls back');
}

{
  const prefs = parsePreferences({ difficulty: 'easy' }, zoom);
  assert.equal(prefs.line, true, 'easy turns the route line on');
  assert.equal(prefs.answerMode, 'multiple');
}

{
  const prefs = parsePreferences({
    difficulty: 'medium', answerMode: 'typing', line: true,
  }, zoom);
  assert.equal(prefs.answerMode, 'typing', 'saved answer mode overlays the preset');
  assert.equal(prefs.line, true, 'saved assist overlays the preset');
}

{
  const prefs = parsePreferences({
    difficulty: 'custom', answerMode: 'typing', line: true, arrow: false, minimap: false,
  }, zoom);
  assert.equal(prefs.difficulty, 'custom');
  assert.equal(prefs.answerMode, 'typing');
  assert.equal(prefs.line, true);
  assert.equal(prefs.minimap, false);
}

{
  // Map style, Detailed 3D and Photoreal left settings on 2026-09-28; a
  // value saved before then must not lock a player into it.
  const retired = parsePreferences({ themeMode: '8bit', detailed3d: true, googleTiles: true }, zoom);
  assert.equal(retired.themeMode, 'clean');
  assert.equal(retired.detailed3d, false);
  assert.equal('googleTiles' in retired, false, 'the retired Photoreal key is ignored');
}

{
  const migrated = parsePreferences({ zoom: 1.2 }, zoom);
  assert.equal(migrated.zoom, 0.65, 'a zoom saved without a version flag becomes the default');
  const halfZoom = parsePreferences({ zoom: 0.5, zoomDefaultVersion: 3 }, zoom);
  assert.equal(halfZoom.zoom, 0.65, 'v4 resets the 50% default, which framed the whole route, to 65%');
  const kept = parsePreferences({ zoom: 0.9, zoomDefaultVersion: ZOOM_DEFAULT_VERSION }, zoom);
  assert.equal(kept.zoom, 0.9, 'a zoom saved since v4 is kept');
  assert.equal(parsePreferences({ routePattern: 'study' }, zoom).routePattern, 'surprise', 'the retired study choice is not restored from a save');
}



{
  const store = memory();
  assert.deepEqual(readPreferences(store, zoom), defaultPreferences(zoom));
  const next: CanalPreferences = {
    ...defaultPreferences(zoom),
    difficulty: 'hard',
    answerMode: 'typing',
    line: false,
    arrow: true,
    minimap: false,
    homeAddress: 'Prinsengracht 263',
  };
  writePreferences(store, next);
  assert.ok(store.data.has(PREFERENCES_STORAGE_KEY));
  const roundTrip = readPreferences(store, zoom);
  assert.equal(roundTrip.difficulty, 'hard');
  assert.equal(roundTrip.homeAddress, 'Prinsengracht 263');
  assert.equal(roundTrip.zoomDefaultVersion, ZOOM_DEFAULT_VERSION);
}

{
  const store = memory();
  store.setItem(PREFERENCES_STORAGE_KEY, '{not json');
  assert.deepEqual(readPreferences(store, zoom), defaultPreferences(zoom));
}

{
  const easy = applyDifficulty(defaultPreferences(zoom), 'expert');
  assert.equal(easy.difficulty, 'expert');
  assert.equal(easy.answerMode, 'typing');
  assert.equal(easy.minimap, false);
  const custom = applyDifficulty(easy, 'custom');
  assert.equal(custom.difficulty, 'custom');
  assert.equal(custom.answerMode, 'typing', 'custom keeps the previous assist choices');
}

{
  const live = coercePreferences({
    difficulty: 'medium', answerMode: 'typing', line: true, arrow: false, minimap: false,
  }, zoom);
  assert.equal(live.difficulty, 'medium');
  assert.equal(live.answerMode, 'typing');
  assert.equal(live.line, true);
  assert.equal(live.arrow, false);
}

{
  assert.equal(defaultPreferences(zoom).cityId, 'amsterdam');
  // Retired 2026-11-27 (Amsterdam only): stored Utrecht and Den Haag fold to Amsterdam.
  assert.equal(parsePreferences({ cityId: 'utrecht' }, zoom).cityId, 'amsterdam');
  assert.equal(parsePreferences({ cityId: 'den-haag' }, zoom).cityId, 'amsterdam');
  assert.equal(parsePreferences({ cityId: 'paris' }, zoom).cityId, 'amsterdam');
  assert.equal(parsePreferences({}, zoom).cityId, 'amsterdam');
}

// B cycles the building look in settings order and wraps; every look has a label.
{
  let look: string = BUILDING_LOOKS[0];
  const seen: string[] = [look];
  for (let i = 0; i < BUILDING_LOOKS.length; i++) { look = nextBuildingLook(look); seen.push(look); }
  assert.deepEqual(seen, [...BUILDING_LOOKS, BUILDING_LOOKS[0]], 'one full turn visits every look in order and returns to the start');
  assert.equal(nextBuildingLook('untextured'), 'photo', 'wraps from the last look');
  assert.equal(nextBuildingLook('nonsense'), 'photo', 'an unknown look starts again at the first');
  assert.equal(nextBuildingLook(undefined), 'photo');
  // The retired 'default' pattern look is not offered; a saved one reads as Photo, the new default.
  assert.ok(!(BUILDING_LOOKS as readonly string[]).includes('default'));
  assert.equal(parsePreferences({ buildingLook: 'default' }, zoom).buildingLook, 'photo');
  assert.equal(parsePreferences({}, zoom).buildingLook, 'photo');
  // Cartoon was deleted 2026-11-28 (David: "always seeing the same view ... as any other players"): a saved one reads as Photo.
  assert.ok(!(BUILDING_LOOKS as readonly string[]).includes('cartoon'));
  assert.equal(parsePreferences({ buildingLook: 'cartoon' }, zoom).buildingLook, 'photo');
  assert.equal(nextBuildingLook('storybook'), 'untextured', 'B goes from Storybook straight to Untextured');
  for (const look of BUILDING_LOOKS) assert.ok(BUILDING_LOOK_LABELS[look], `${look} has a label`);
}

console.log('canal preferences: checks passed');

// Sound is permanently disabled: nothing under src/ or the legacy runtime may construct an AudioContext.
{
  const { execSync } = await import('node:child_process');
  const hits = execSync(
    "grep -rlE 'AudioContext' src public/canal-drive/js/sound.js public/canal-drive/js/game.js public/canal-drive/js/game-route.js || true",
    { encoding: 'utf8' },
  ).trim();
  assert.equal(hits, '', `AudioContext must not appear: ${hits}`);
}
