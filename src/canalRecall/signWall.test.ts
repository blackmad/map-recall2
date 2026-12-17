import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signWall, SIGN_WALL_VERSION, ELSEWHERE, type SignWallStreets } from './signWall.ts';
import type { KnowledgeMapGeometry } from './knowledgeMap.ts';

const square = (name: string, lat: number, lng: number, size = 0.01) => ({
  name, kind: 'neighbourhood', rank: 4, area: size * size,
  rings: [[[lat, lng], [lat + size, lng], [lat + size, lng + size], [lat, lng + size], [lat, lng]] as [number, number][]],
  bbox: { minLat: lat, minLng: lng, maxLat: lat + size, maxLng: lng + size },
});
const geometry: KnowledgeMapGeometry = {
  buurts: [square('Jordaan', 52.37, 4.87), square('Plantage', 52.36, 4.90)],
  water: [],
  frame: { minLat: 52.35, minLng: 4.86, maxLat: 52.39, maxLng: 4.92 },
};
const streets: SignWallStreets = {
  version: SIGN_WALL_VERSION,
  buurts: {
    Jordaan: ['Rozengracht', 'Westerstraat', 'Bloemgracht', 'Elandsgracht', 'Lauriergracht'],
    Plantage: ['Plantage Middenlaan', 'Plantage Kerklaan'],
  },
};
const item = (name: string, type: string, center?: [number, number], status = 'known' as const) =>
  ({ key: `${name}_guess_name`, name, type, status, center });

test('owned signs group by the buurt of their centre, gaps are that buurt’s other streets', () => {
  const wall = signWall([
    item('Westerstraat', 'street', [52.375, 4.875]),
    item('Bloemgracht', 'canal', [52.372, 4.872]),
    item('Plantage Kerklaan', 'street', [52.365, 4.905]),
  ], geometry, streets);
  assert.deepEqual(wall.map(group => group.buurt), ['Jordaan', 'Plantage']);
  const jordaan = wall[0];
  assert.deepEqual(jordaan.owned.map(sign => sign.name), ['Bloemgracht', 'Westerstraat']);
  assert.deepEqual(jordaan.gaps, ['Rozengracht', 'Elandsgracht', 'Lauriergracht']);
  assert.equal(jordaan.total, 5);
});

test('a name with no centre is placed by the street lists; one with neither is elsewhere, last', () => {
  const wall = signWall([item('Rozengracht', 'street'), item('Nowhere Lane', 'street')], geometry, streets);
  assert.equal(wall[0].buurt, 'Jordaan');
  assert.equal(wall[wall.length - 1].buurt, ELSEWHERE);
});

test('stops and landmarks are no sign; a name owned twice is one sign; gaps are capped', () => {
  const wall = signWall([
    item('Westerstraat', 'street', [52.375, 4.875]),
    item('Westerstraat', 'street', [52.376, 4.876]),
    item('Centraal Station', 'stop', [52.375, 4.875]),
    item('Westerkerk', 'landmark', [52.375, 4.875]),
  ], geometry, streets, { maxGaps: 2 });
  assert.equal(wall.length, 1);
  assert.equal(wall[0].owned.length, 1);
  assert.equal(wall[0].gaps.length, 2);
  assert.equal(wall[0].moreGaps, 2);
});

test('without street lists the wall still shows what you own', () => {
  const wall = signWall([item('Westerstraat', 'street', [52.375, 4.875])], geometry, null);
  assert.equal(wall[0].owned.length, 1);
  assert.deepEqual(wall[0].gaps, []);
});
