import assert from 'node:assert/strict';
import test from 'node:test';
import { frontEvidence, mergeReadings, photoFront, trusted, wallFamilyOf, wallHeight, type PhotoReading } from './generate.ts';
import type { GenMember } from '../buurtGenerator/rows.ts';
import { hexToOklab } from '../houseSpec/wallColour.ts';

const reading = (x: Partial<PhotoReading> = {}): PhotoReading => ({ shows_front: true, fronts: 1, storeys: 4, bays: 3, top: 'cornice', cornice: 'bracketed', roof: 'none', wall: 'brick', wall_colour: 'brown', windows: 'sash', balconies: [], bay_windows: [], bands: false, unsure: [], ...x });
const member = (x: { lengthM?: number; year?: number; eavesM?: number | null; heightM?: number | null; ridgeM?: number | null; erkers?: unknown[] } = {}): GenMember => ({
  pand: { id: 'NL.IMBAG.Pand.0363100012000001', year: x.year ?? 1890, eavesM: x.eavesM === undefined ? 15 : x.eavesM, heightM: x.heightM === undefined ? 15.5 : x.heightM, ridgeM: x.ridgeM ?? null, roofSlot: null },
  front: { lengthM: x.lengthM ?? 7, street: 'Teststraat', erkers: x.erkers ?? [] },
} as unknown as GenMember);
const drawn = (m: GenMember, r: PhotoReading, ...rest: [Parameters<typeof photoFront>[3]?, Parameters<typeof photoFront>[4]?]) => {
  const out = photoFront(m, r, 'photo-000001', ...rest);
  assert.ok(typeof out !== 'string', `not drawn: ${out}`);
  return out;
};

test('two photos of one house: the field most of them agree on, a photo without the front has no say', () => {
  const m = mergeReadings([reading({ storeys: 3 }), reading({ storeys: 4 }), reading({ storeys: 4 }), reading({ shows_front: false, storeys: 9 })]);
  assert.equal(m?.storeys, 4);
  assert.equal(mergeReadings([reading({ shows_front: false })]), null);
});

test('a flat 1920s front loses the low band read as a balcony, a cornice front keeps its balcony', () => {
  assert.deepEqual(trusted(reading({ top: 'flat', balconies: [1] })).balconies, []);
  assert.deepEqual(trusted(reading({ balconies: [1, 2] })).balconies, [1, 2]);
  assert.deepEqual(trusted(reading({ balconies: [1], unsure: ['balconies'] })).balconies, []);
});

test('the wall height comes from the height that fits the storeys', () => {
  const m = member({ eavesM: 5, heightM: 15.2 }); // 3DBAG's eaves is a rear wing's
  assert.equal(wallHeight(m, 4, false, undefined, 3.7)?.wallM, 15.2);
  assert.equal(wallHeight(m, 4, false, { form: 'flat', eavesM: 14.8, ridgeM: 15 }, 3.7)?.wallM, 14.8);
  assert.equal(wallHeight(m, 9, false, undefined, 3.7), null);
  assert.equal(photoFront(m, reading({ storeys: 9 }), 's'), 'height-disagrees');
});

test('a steep roof whose survey height is already its top leaves the storeys their wall', () => {
  const h = wallHeight(member({ eavesM: 15.5, heightM: 16.5 }), 3, false, { form: 'flat', eavesM: 15.5, ridgeM: 16.5 }, 3.7, true);
  assert.ok(h && h.wallM < 13 && h.topM === 16.5);
});

test('a reading becomes a record: storeys, cornice, wall, bands, bay window', () => {
  const r = drawn(member(), reading({ bands: true, bay_windows: [1, 2] }));
  assert.equal(r.storeys, 4);
  assert.equal(r.bays, 3);
  assert.equal(r.series?.cornice, 'bracketed');
  assert.deepEqual(r.series?.extras, ['speklagen']);
  assert.deepEqual(r.series?.erker?.storeys, [1, 2]);
  assert.ok(r.wall?.hex && r.sources?.wall, 'the wall says where it comes from, or a street survey overrules it');
});

test('a gable is the house\'s own only on a narrow front; a bay window of the outline is not drawn twice', () => {
  assert.equal(drawn(member({ lengthM: 7, heightM: 18 }), reading({ top: 'step' })).crown?.family, 'step');
  const wide = drawn(member({ lengthM: 12, heightM: 18 }), reading({ top: 'step' }));
  assert.equal(wide.crown?.family, 'cornice');
  assert.equal(wide.series?.roofStorey?.kind, 'pitched');
  assert.equal(drawn(member({ erkers: [{}] }), reading({ bay_windows: [1] })).series?.erker, undefined);
});

test('window groups counted for windows on an old front are overruled by its width', () => {
  assert.equal(drawn(member({ lengthM: 9 }), reading({ bays: 2 })).bays, 4);
  assert.equal(drawn(member({ lengthM: 7, year: 1925 }), reading({ bays: 2 })).bays, 2);
});

test('walls: a word for the brick gives its family, and red brick stays a brown red', () => {
  assert.equal(wallFamilyOf(reading({ wall: 'stucco', wall_colour: 'white' })), 'painted-white');
  assert.equal(wallFamilyOf(reading({ wall: null })), null);
  const [, a, b] = hexToOklab(drawn(member(), reading({ wall_colour: 'red-brown' })).wall!.hex);
  assert.ok(Math.hypot(a, b) < 0.07 && Math.hypot(a, b) > 0.035);
});

test('what cannot be drawn says why', () => {
  assert.equal(photoFront(member(), reading({ storeys: null }), 's'), 'unread');
  assert.equal(photoFront(member(), reading({ fronts: 2 }), 's'), 'two-fronts');
  assert.equal(photoFront(member({ lengthM: 40 }), reading(), 's'), 'too-wide');
});

test('a photo front counts as covered only when its window bays were read too', () => {
  assert.equal(frontEvidence({ pandId: 'x', sources: { record: 'photo-fronts P.C. Hooftstraat', bays: 'read' } }), 'front');
  assert.equal(frontEvidence({ pandId: 'x', sources: { record: 'photo-fronts P.C. Hooftstraat' } }), 'part');
  assert.equal(frontEvidence({ pandId: 'x', sources: { record: 'buurt-generator de-baarsjes', bays: 'read' } }), null);
});
