// Named regression, pose `postwar-row` (Theodorus Dobbestraat, Slotermeer: rider [4.833002, 52.379227], heading 284,
// first person). The flats Burgemeester De Vlugtlaan 51-59 (1953) have a row of brick storage annexes along their back
// street, one yellow door each; they drew as back-garden sheds in hashed weathered colours, no door
// (gardenSheds.ts streetAnnexParent). Rings: building-tiles/14/8411/5383.
// Run: node --import tsx --test src/canalRecall/streetAnnex.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { ANNEX, isGardenShed, mappedWallHex, streetAnnexEnabled, streetAnnexParent, wallMeasured } from './gardenSheds';
import { SegmentGrid } from './streetFronts';
import { annexDressed } from './threeBuildingFeatures';
import type { MeshBuilding } from './threeBuildingMesh';

type Ring = Array<[number, number]>;
const pand = (id: string, height: number, ring: Ring, extra: Record<string, unknown> = {}) => ({ type: 'Feature' as const, properties: { id: `NL.IMBAG.Pand.${id}`, height, minHeight: 0, ...extra }, geometry: { type: 'Polygon' as const, coordinates: [ring] } });
const flat = pand('0363100012103311', 14.94, [[4.832799, 52.379455], [4.832741, 52.379464], [4.83274, 52.379467], [4.832736, 52.379466], [4.832734, 52.379469], [4.832701, 52.379463], [4.832684, 52.379466], [4.832648, 52.37938], [4.83276, 52.379362], [4.832799, 52.379455]]);
const annex168 = pand('0363100012202168', 3.49, [[4.83276, 52.379362], [4.832709, 52.37937], [4.832704, 52.379331], [4.832745, 52.379325], [4.83276, 52.379362]]);
const annex169 = pand('0363100012202169', 3.52, [[4.832709, 52.37937], [4.832662, 52.379377], [4.832656, 52.379324], [4.832703, 52.379317], [4.832709, 52.37937]]);
const origin = { lng: 4.8327, lat: 52.3794 };
const kx = 111_320 * Math.cos(origin.lat * Math.PI / 180);
const local = (lng: number, lat: number) => [(lng - origin.lng) * kx, (lat - origin.lat) * 110_540];
// Theodorus Dobbestraat's centreline, about 9 m south of the annexes' street walls (bearing 104/284).
const street = (offsetM: number) => {
  const a = local(4.833716, 52.379117 - offsetM / 110_540), b = local(4.832288, 52.379337 - offsetM / 110_540);
  return new SegmentGrid(Float32Array.from([...a, ...b]), 25);
};
const dobbe = street(3.3);

test('the annexes are sheds by the old rule (their street lies past SHED_STREET_REACH_M)', () => {
  assert.equal(isGardenShed(annex168, dobbe, origin), true);
  assert.equal(isGardenShed(annex169, dobbe, origin), true);
});

test('a shed against a much taller building, by a street, is that building\'s street annex', () => {
  const all = [flat, annex168, annex169];
  assert.equal(streetAnnexParent(annex168, all, dobbe, origin), flat.properties.id);
  assert.equal(streetAnnexParent(annex169, all, dobbe, origin), flat.properties.id);
});

test('not an annex: no taller neighbour, a street past ANNEX.reachM, a shop, no streets known', () => {
  assert.equal(streetAnnexParent(annex168, [annex168, annex169], dobbe, origin), null, 'only its fellow annexes');
  const short = pand('0363100012103311', 5, flat.geometry.coordinates[0] as Ring);
  assert.equal(streetAnnexParent(annex168, [short, annex168], dobbe, origin), null, 'a 5 m neighbour is not much taller');
  assert.equal(streetAnnexParent(annex168, [flat, annex168], street(ANNEX.reachM + 6), origin), null, 'a back-garden shed');
  const shop = pand('0363100012202168', 3.49, annex168.geometry.coordinates[0] as Ring, { shopTemplate: ['florist', 4.8327, 52.37935] });
  assert.equal(streetAnnexParent(shop, [flat, shop], dobbe, origin), null, 'a shop keeps its template front');
  assert.equal(streetAnnexParent(annex168, [flat, annex168], null, origin), null);
});

test('the flag: default on, ?streetAnnex=0 and STREET_ANNEX=0 off', () => {
  assert.equal(streetAnnexEnabled(null, null), true);
  assert.equal(streetAnnexEnabled('?engine=own&streetAnnex=0', null), false);
  assert.equal(streetAnnexEnabled(null, '0'), false);
});

test('annex colour: own measured, else parent measured, else own guess; plain cells and its doors', () => {
  const parent = { id: flat.properties.id, bare: false, wallHex: '#e9e6df', style: 'postwar', period: 'postwar', plainLayer: 11, layers: { upper: 3, ground: 4, door: 5 } } as unknown as MeshBuilding;
  const annex = { id: annex168.properties.id, bare: true, wallHex: '#84503a', plainLayer: undefined } as unknown as MeshBuilding;
  // Annex sheet s1 (pand 0363100012204477): a dark brick annex against a white-rendered block.
  const own = annexDressed(annex, { parent: flat.properties.id, ownHex: '#84503a' }, [parent, annex]);
  assert.equal(own.wallHex, '#84503a', 'its own colour');
  assert.deepEqual(own.layers, { upper: 11, ground: 11, door: 11 }, 'plain wall cells in the parent\'s style: no door cell, no window');
  assert.equal(own.plainWalls, true);
  assert.equal(own.oneDoor, true);
  assert.equal(own.annexDoor, true, 'its door is geometry (annexDoors.ts)');
  assert.equal(annexDressed(annex, { parent: flat.properties.id }, [parent, annex]).wallHex, '#e9e6df', 'no mapped colour: the parent\'s');
  // Annex sheet s1: its #e0d6c2 is the citywide palette's guess (`*not-measured`); a measured parent wins over it,
  // a guessed parent does not.
  assert.equal(annexDressed(annex, { parent: flat.properties.id, guessHex: '#e0d6c2', parentMeasured: true }, [parent, annex]).wallHex, '#e9e6df', 'guess vs measured parent: the parent\'s');
  assert.equal(annexDressed(annex, { parent: flat.properties.id, guessHex: '#e0d6c2', parentMeasured: false }, [parent, annex]).wallHex, '#e0d6c2', 'both guessed: its own guess');
  assert.equal(annexDressed(annex, { parent: flat.properties.id, ownHex: '#84503a', parentMeasured: true }, [parent, annex]).wallHex, '#84503a', 'measured own beats measured parent');
  const alone = annexDressed(annex, { parent: flat.properties.id, ownHex: '#84503a' }, [annex]);
  assert.equal(alone.bare, true, 'parent in the next chunk: its own bare walls');
  assert.equal(alone.annexDoor, true, 'and still its door');
  assert.equal(annexDressed(annex, undefined, [parent, annex]), annex);
});

test('wallMeasured: a `*not-measured` wall source is a guess; mapped data or no source is measured', () => {
  assert.equal(wallMeasured({ sideColour: '#e0d6c2', wallAppearanceStyleSource: 'citywide-identity-palette-v3-not-measured' }), false);
  assert.equal(wallMeasured({ sideColour: '#84503a' }), true);
  assert.equal(wallMeasured({ sideColour: '#84503a', wallAppearanceStyleSource: 'measured-ground' }), true);
  assert.equal(mappedWallHex({ colour: '#AABBCC', sideColour: 'red' }), '#AABBCC');
});
