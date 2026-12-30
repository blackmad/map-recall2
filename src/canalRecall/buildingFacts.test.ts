import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeBuilding, noStory, saysNothingKnown } from './buildingCard';
import { BUILDING_TYPES } from './buildingFacts';
import { registerLineUnderArticle } from './buildingArticles';
import { ClickPoiIndex, type ClickPoiRow } from './clickPoiInfo';
import { placeKindLabel, withArticle } from './placeKind';

// Named regression (user shot 2026-11-08, gurdwara-label-empty-card-sloterdijk.png):
// the label "Shri Guru Nanak Gurdwara Sahib" (OSM n2628741158, Schakelstraat 21)
// titled the card and the body said "This building has no name or date".
const GURDWARA = 'Shri Guru Nanak Gurdwara Sahib';
const gurdwaraRow: ClickPoiRow = ['n2628741158', GURDWARA, 4.8490109, 52.3907677, 'worship', 'a Sikh gurdwara', 'Schakelstraat 21', '', ''];
const warehouse = BUILDING_TYPES.indexOf('warehouse');

const NOTHING = 'No story here yet.';

// David, 2026-12-30: "the 'built in XXXX' building facts are so bad".
test('a year, a height or both are never a card', () => {
  for (const row of [[1665, -1, 0], [1887, -1, 0], [1995, BUILDING_TYPES.indexOf('retail'), 0]] as const) {
    assert.deepEqual(describeBuilding([...row], '', null, 'Prinsengracht 263'), { name: 'Prinsengracht 263', detail: NOTHING });
    assert.deepEqual(describeBuilding([...row]), { name: 'This building', detail: NOTHING });
  }
  assert.deepEqual(describeBuilding(null), { name: 'This building', detail: NOTHING });
});

test('a pand with its own name keeps it, over its address', () => {
  assert.deepEqual(describeBuilding([1720, warehouse, 0], 'De Zon', null, 'Singel 2'), { name: 'De Zon', detail: 'A warehouse.' });
  assert.deepEqual(describeBuilding(null, 'De Zon'), { name: 'De Zon', detail: NOTHING });
});

test('a nameless pand with a named, kinded POI says what the place is', () => {
  const place = { name: GURDWARA, kind: 'a Sikh gurdwara', address: 'Schakelstraat 21' };
  assert.deepEqual(describeBuilding([1968, -1, 0], '', place, 'Schakelstraat 21'), { name: GURDWARA, detail: 'A Sikh gurdwara at Schakelstraat 21.' });
  // The register's architect follows the place.
  assert.equal(describeBuilding([0, -1, 2, { a: 'A. Boeken' }], '', { name: GURDWARA, kind: 'a Sikh gurdwara' }).detail,
    'A Sikh gurdwara. Designed by A. Boeken. A national monument (rijksmonument).');
});

test('a nameless pand with a named POI of no kind', () => {
  assert.deepEqual(describeBuilding([1990, -1, 0], '', { name: 'Het Salon' }), { name: 'Het Salon', detail: NOTHING });
  assert.deepEqual(describeBuilding(null, '', { name: 'Het Salon', address: 'Condensatorweg 54' }),
    { name: 'Het Salon', detail: 'A mapped place at Condensatorweg 54.' });
});

test('a POI named like the pand is not repeated; a different POI is named', () => {
  assert.deepEqual(describeBuilding([1720, warehouse, 0], 'De Zon', { name: 'de zon', kind: 'a café' }), { name: 'De Zon', detail: 'A café.' });
  assert.equal(describeBuilding([1720, warehouse, 0], 'De Zon', { name: 'Café Kobalt', kind: 'a café', address: 'Singel 2' }).detail,
    'Café Kobalt is a café at Singel 2.');
});

test('a monument tells its architect, with the monument register\'s years', () => {
  assert.deepEqual(describeBuilding([1933, -1, 3, { n: 'Apollohal', a: 'A. Boeken', y: '1933–1935', f: 6 }]), {
    name: 'Apollohal',
    detail: 'Designed by A. Boeken, 1933–1935. A municipal monument. Originally built for hospitality, sport and recreation.',
  });
  // Its years alone are a bare year like any other.
  assert.equal(describeBuilding([1880, -1, 2, { y: '1665', f: 0 }]).detail, 'A national monument (rijksmonument).');
});

test('a card with nothing to tell adds no line under an article', () => {
  assert(saysNothingKnown(noStory()));
  assert.equal(registerLineUnderArticle(describeBuilding([1995, -1, 0]).detail), '');
  assert.equal(registerLineUnderArticle('Designed by A. Boeken.'), 'Designed by A. Boeken.');
});

test('the address is held back while the ride may still ask for its street', async () => {
  (globalThis as any).window ??= { CanalRecallGameModules: [] };
  const { GameLandmarkRuntime } = await import('./game/landmarkRuntime');
  const { GameShopRuntime } = await import('./game/shopRuntime');
  const host: any = {
    landmarks: [], vectorMap: {}, _landmarkNotice: null, _clickPoiInfo: null, _requestBuildingFacts: () => {},
    _buildingFacts: { lookup: () => [1887, -1, 0], article: () => null, address: () => ({ street: 'Spuistraat', text: 'Spuistraat 12' }) },
    _shownAddress: GameLandmarkRuntime.prototype._shownAddress, _streetHeld: GameShopRuntime.prototype._streetHeld,
  };
  const title = () => GameLandmarkRuntime.prototype._cardForClickedBuilding.call(host, { id: 'P1', name: '', lngLat: [4.9, 52.37], featureTarget: null })!.name;
  assert.equal(title(), 'This building', 'a street the rider has not been told');
  host._mapLabelNames = new Set(['Spuistraat']);
  assert.equal(title(), 'Spuistraat 12', 'a street the map already names');
  host.quizPromptName = 'Spuistraat';
  assert.equal(title(), 'This building', 'the street under question');
  host.quizPromptName = ''; host._mapLabelNames = null; host.freeRide = true;
  assert.equal(title(), 'Spuistraat 12', 'Free Ride asks nothing');
});

test('place kinds: religion and denomination, shop goods, articles', () => {
  assert.equal(placeKindLabel('place_of_worship', { religion: 'sikh' }), 'a Sikh gurdwara');
  assert.equal(placeKindLabel('place_of_worship', { religion: 'muslim', denomination: 'sunni' }), 'a mosque');
  assert.equal(placeKindLabel('place_of_worship', { religion: 'christian', denomination: 'roman_catholic' }), 'a Roman Catholic church');
  assert.equal(placeKindLabel('place_of_worship', { religion: 'christian', denomination: 'Reformed (GKV)' }), 'a church');
  assert.equal(placeKindLabel('place_of_worship', {}), 'a place of worship');
  assert.equal(placeKindLabel('cafe'), 'a café');
  assert.equal(placeKindLabel('art', {}, 'shop'), 'an art shop');
  assert.equal(placeKindLabel('gift', {}, 'shop'), 'a gift shop');
  assert.equal(placeKindLabel('butcher', {}, 'shop'), 'a butcher');
  assert.equal(placeKindLabel('fire_station', {}, 'amenity'), 'a fire station');
  assert.equal(placeKindLabel('artwork', {}, 'tourism'), 'an artwork');
  assert.equal(withArticle('an old one'), 'an old one');
});

test('a POI label finds its mapped row by name and point', () => {
  const index = new ClickPoiIndex({ version: 1, source: 'OSM', points: [
    gurdwaraRow,
    ['n2', GURDWARA, 4.8600, 52.3907677, 'worship', 'a Sikh gurdwara', '', '', ''],
    ['n3', 'Black Cat Theater', 4.8491, 52.3908, 'culture', 'a theatre', '', '', ''],
  ] });
  // Label points are rounded to 6 decimals (orientation-pois.json).
  assert.equal(index.named(GURDWARA, [4.849011, 52.390768])?.[0], 'n2628741158');
  assert.equal(index.named(GURDWARA.toUpperCase(), [4.8491, 52.3908])?.[0], 'n2628741158', 'case-insensitive');
  assert.equal(index.named(GURDWARA, [4.8550, 52.3907677]), null, '~400 m away is another place');
  assert.equal(index.named('Het Salon', [4.849011, 52.390768]), null);
  assert.equal(index.named('', [4.849011, 52.390768]), null);
});

test('tapping the gurdwara label opens a card that says what it is', async () => {
  (globalThis as any).window ??= { CanalRecallGameModules: [] };
  const { GameLandmarkRuntime } = await import('./game/landmarkRuntime');
  const host: any = {
    landmarks: [], vectorMap: { _spoils: () => false }, _landmarkNotice: null,
    _clickPoiInfo: new ClickPoiIndex({ version: 1, source: 'OSM', points: [gurdwaraRow] }),
    _buildingFacts: { lookup: () => null, article: () => null, ensureAt: () => Promise.resolve() },
    _requestBuildingFacts: () => {},
  };
  // labelLayer.ts hitTest's shape.
  const label = { id: `own:${GURDWARA}:4.84901`, landmarkId: `own:${GURDWARA}:4.84901`, name: GURDWARA,
    lngLat: [4.849011, 52.390768] as [number, number], poi: true, featureTarget: null };
  const card = GameLandmarkRuntime.prototype._cardForClickedBuilding.call(host, label)!;
  assert.equal(card.name, GURDWARA);
  assert.equal(card.detail, 'A Sikh gurdwara at Schakelstraat 21.');
  assert.equal(card.sourceUrl, 'https://www.openstreetmap.org/node/2628741158');
  // A label with no mapped row still does not say "no name".
  host._clickPoiInfo = new ClickPoiIndex({ version: 1, source: 'OSM', points: [] });
  assert.equal(GameLandmarkRuntime.prototype._cardForClickedBuilding.call(host, label)!.detail, NOTHING);
  // A label whose name would spoil a question stays untitled, as before.
  host.vectorMap._spoils = () => true;
  assert.deepEqual(
    (({ name, detail }) => ({ name, detail }))(GameLandmarkRuntime.prototype._cardForClickedBuilding.call(host, label)!),
    { name: 'This building', detail: NOTHING });
  // A clicked facade (no `poi`) with no row is unchanged.
  host.vectorMap._spoils = () => false;
  const facade = GameLandmarkRuntime.prototype._cardForClickedBuilding.call(host, { id: 'P1', name: '', lngLat: [4.9, 52.37], featureTarget: null })!;
  assert.equal(facade.detail, NOTHING);
  // A researched landmark owner still wins over everything (Hortus-like).
  host.landmarks = [{ id: 'hortus', name: 'Hortus Botanicus', detail: 'One of the oldest botanical gardens.', buildingIds: ['P9'] }];
  assert.equal(GameLandmarkRuntime.prototype._cardForClickedBuilding.call(host, { id: 'P9', name: '', lngLat: [4.9, 52.37], featureTarget: null })!.id, 'hortus');
});

test('a type starting with a vowel takes "an" (page check 2026-11-08: "A industrial building")', () => {
  assert.equal(describeBuilding([1965, BUILDING_TYPES.indexOf('industrial'), 0]).detail, 'An industrial building.');
});
