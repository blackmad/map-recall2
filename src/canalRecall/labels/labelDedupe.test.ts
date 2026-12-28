// Named regressions for one label per place under the own engine (lane r25-j, player feedback 2026-11-29).
import test from 'node:test';
import assert from 'node:assert/strict';
import { markerDuplicatePoiIds, type MarkedPlace, type PoiLabelLike } from './labelDedupe';

// Coordinates are the extract's (public/data/extracts/amsterdam/landmarks.json, orientation-pois.json,
// explorer-index.json) as of 2026-11-29.
const SEXMUSEUM: PoiLabelLike = { id: 'extract_landmarks_175435208', text: 'Sexmuseum', lngLat: [4.8972749, 52.3765815] };
const THE_MOVIES: PoiLabelLike = { id: 'extract_landmarks_1215417346', text: 'The Movies', lngLat: [4.8846118, 52.384009] };
const CHET_BAKER: PoiLabelLike = { id: 'extract_landmarks_1196280692', text: 'Plaquette Chet Baker', lngLat: [4.8996656, 52.376525] };
const PARK_PLAZA_OSM: PoiLabelLike = { id: 'own:Park Plaza Victoria Hotel:4.89768', text: 'Park Plaza Victoria Hotel', lngLat: [4.897677, 52.37728] };
const VENUSTEMPEL_OSM: PoiLabelLike = { id: 'own:Venustempel Sexmuseum:4.89727', text: 'Venustempel Sexmuseum', lngLat: [4.8972749, 52.3765815] };
// Neighbours that are their own places and keep their labels.
const STROMMA: PoiLabelLike = { id: 'own:Stromma:4.89906', text: 'Stromma', lngLat: [4.89906, 52.3772] };
const ART_OTEL: PoiLabelLike = { id: "own:art'otel:4.89717", text: "art'otel", lngLat: [4.89717, 52.37745] };
const BLAUWHOOFT: PoiLabelLike = { id: "own:Café 't Blauwhooft:4.88889", text: "Café 't Blauwhooft", lngLat: [4.88889, 52.38242] };

// The marker sits where freeRideRuntime put it (a landmark pin is nudged onto its facade: a few metres off the centre).
const marker = (p: PoiLabelLike, name = p.text, dLng = 0.00004, dLat = -0.00003): MarkedPlace => ({ id: p.id, name, lng: p.lngLat[0] + dLng, lat: p.lngLat[1] + dLat });

test('Damrak (feedback 3d41abb5, 4.8975 52.3765): the Sexmuseum marker hides the engine label of the same landmark and its OSM name', () => {
  const pois = [SEXMUSEUM, VENUSTEMPEL_OSM, CHET_BAKER, PARK_PLAZA_OSM, STROMMA, ART_OTEL];
  const marked = [marker(SEXMUSEUM), marker(CHET_BAKER), { id: 'victoria-hotel', name: 'Park Plaza Victoria Amsterdam', lng: 4.89788, lat: 52.377163 }];
  const out = markerDuplicatePoiIds(pois, marked);
  assert.deepEqual([...out].sort(), [SEXMUSEUM.id, VENUSTEMPEL_OSM.id, CHET_BAKER.id, PARK_PLAZA_OSM.id].sort());
  assert.ok(!out.has(STROMMA.id) && !out.has(ART_OTEL.id), 'other places nearby keep their labels');
});

test('Haarlemmerdijk 161 (feedback a06617a3, 4.8865 52.3830): The Movies is named once, by its marker', () => {
  const out = markerDuplicatePoiIds([THE_MOVIES, BLAUWHOOFT], [marker(THE_MOVIES)]);
  assert.deepEqual([...out], [THE_MOVIES.id]);
});

test('no marker, nothing hidden; a marker without a point still matches its own landmark id', () => {
  assert.equal(markerDuplicatePoiIds([SEXMUSEUM, THE_MOVIES], []).size, 0);
  assert.deepEqual([...markerDuplicatePoiIds([SEXMUSEUM, THE_MOVIES], [{ id: THE_MOVIES.id, name: 'The Movies' }])], [THE_MOVIES.id]);
});

test('a similar name far from the marker is another place', () => {
  // "Sexmuseum" 300 m away is past SIMILAR_NAME_NEAR_M and not a spelling variant of "Venustempel Sexmuseum".
  const far: PoiLabelLike = { ...VENUSTEMPEL_OSM, id: 'far', lngLat: [4.8972749 + 0.0044, 52.3765815] };
  assert.equal(markerDuplicatePoiIds([far], [marker(SEXMUSEUM)]).size, 0);
});

test('storefront chips: shops, food and bike POIs and branded chains drop by default; ?shopLabels=1 keeps them (f1a5483f)', async () => {
  const { shopLabelsOn, signedByStorefront } = await import('./labelPlan');
  const g = globalThis as { __canalRecallShopLabels?: boolean };
  assert.equal(signedByStorefront('own', 'food'), true);
  assert.equal(signedByStorefront('own', 'shop'), true);
  assert.equal(signedByStorefront('own', 'lodging'), false);
  assert.equal(signedByStorefront('own', 'lodging', 70), false);
  assert.equal(signedByStorefront('own', 'lodging', 35), true);
  assert.equal(signedByStorefront('own', 'art', 57), false);
  assert.equal(signedByStorefront('own', 'art', 22), true);
  // d9aac962: a pharmacy (30) or clinic (25) is signed by its own window; a hospital (70) keeps its chip.
  assert.equal(signedByStorefront('own', 'health', 30), true);
  assert.equal(signedByStorefront('own', 'health', 70), false);
  // "Gallery 100" (Haarlemmerstraat, culture 55): a gallery without Wikidata is its own front; a theatre (70) keeps its label.
  assert.equal(signedByStorefront('own', 'culture', 55), true);
  assert.equal(signedByStorefront('own', 'culture', 70), false);
  assert.equal(signedByStorefront('own', 'culture', 80), false);
  assert.equal(signedByStorefront('own', 'civic', 25), true);
  assert.equal(signedByStorefront('own', 'civic', 40), false);
  // little-known places (note d9aac962, 2026-12-26): a studio, a community centre, a daycare, a playground
  for (const [cat, rank] of [['culture', 60], ['civic', 38], ['education', 18], ['leisure', 38]] as const) assert.equal(signedByStorefront('own', cat, rank), true, `${cat} ${rank}`);
  for (const [cat, rank] of [['education', 40], ['leisure', 53], ['civic', 53]] as const) assert.equal(signedByStorefront('own', cat, rank), false, `${cat} ${rank}`);
  assert.equal(signedByStorefront('own', 'worship', 60), false);
  assert.equal(signedByStorefront('own', 'culture'), false);
  assert.equal(signedByStorefront('brand'), true);
  assert.equal(shopLabelsOn(), false);
  g.__canalRecallShopLabels = true;
  assert.equal(shopLabelsOn(), true);
  delete g.__canalRecallShopLabels;
});
