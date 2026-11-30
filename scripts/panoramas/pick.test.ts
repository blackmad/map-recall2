// Recency-first panorama ordering (lane r25-e). node --import tsx --test scripts/panoramas/pick.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { captureYear, orderRecencyFirst, panoramaListUrl, panoramaRecordUrl, pickRecencyFirst, preferWindow, stalePhotoNote, isLeafOffMonth } from './pick.ts';
import { FACADE_WINDOW, rankPanos, rankPanosWithYears, type Wall } from '../pand-reference/select.ts';
import { lngLatToRd, rdToLngLat } from '../pand-reference/core.ts';

type C = { id: string; timestamp: string; mission_year?: number; obl: number };
const c = (id: string, timestamp: string, obl: number, mission_year?: number): C => ({ id, timestamp, obl, ...(mission_year ? { mission_year } : {}) });
const byObl = (a: C, b: C) => a.obl - b.obl;

test('the newest mission year wins over a squarer older capture; quality orders inside a year', () => {
  const xs = [c('2019-square', '2019-12-09T10:00:00Z', 2), c('2025-b', '2025-06-30T05:00:00Z', 20), c('2025-a', '2025-06-30T05:01:00Z', 8), c('2022', '2022-09-02T10:00:00Z', 3)];
  assert.deepEqual(orderRecencyFirst(xs, { quality: byObl }).map(x => x.id), ['2025-a', '2025-b', '2022', '2019-square']);
});

test('mission_year beats the timestamp year (a 2023-01-10 capture of the 2022 mission is 2022)', () => {
  assert.equal(captureYear({ mission_year: 2022, timestamp: '2023-01-10T10:00:00Z' }), 2022);
  assert.equal(captureYear({ timestamp: '2024-11-29T09:28:26Z' }), 2024);
  assert.equal(captureYear({ missionYear: 2025 }), 2025);
});

test('fallback to an older year only when no newer capture is usable, and say why', () => {
  const xs = [c('2025-oblique', '2025-06-30T05:00:00Z', 62), c('2024-oblique', '2024-11-29T09:00:00Z', 58), c('2019', '2019-12-09T10:00:00Z', 4)];
  const r = pickRecencyFirst(xs, { quality: byObl, usable: x => x.obl <= 55 || `obliquity ${x.obl}°` });
  assert.equal(r.pick?.id, '2019');
  assert.equal(r.year, 2019);
  assert.equal(r.newestYear, 2025);
  assert.equal(r.newestUsableYear, 2019);
  assert.equal(r.stale, true);
  assert.equal(r.fallback, 'fallback: no usable 2025/2024 capture: obliquity 62°; obliquity 58°');
  assert.equal(r.note, 'photo 2019, newest 2025');
  const fresh = pickRecencyFirst([...xs, c('2025-ok', '2025-07-01T05:00:00Z', 30)], { quality: byObl, usable: x => x.obl <= 55 || `obliquity ${x.obl}°` });
  assert.equal(fresh.pick?.id, '2025-ok');
  assert.equal(fresh.fallback, null);
  assert.equal(fresh.note, null);
});

test('a seasonal preference acts only inside the newest two mission years', () => {
  const leafOff = (x: C) => isLeafOffMonth(x.timestamp);
  // 2025 summer vs 2024 winter: the winter capture may win (both in the window).
  const near = [c('2025-summer', '2025-06-30T05:00:00Z', 5), c('2024-winter', '2024-11-29T09:00:00Z', 9)];
  assert.equal(orderRecencyFirst(near, { prefer: leafOff, quality: byObl })[0].id, '2024-winter');
  // 2025 summer vs 2019 winter: the window is 2025 (and the next newest year only if within 2 years), so 2025 wins.
  const far = [c('2025-summer', '2025-06-30T05:00:00Z', 5), c('2019-winter', '2019-12-09T09:00:00Z', 1)];
  assert.equal(orderRecencyFirst(far, { prefer: leafOff, quality: byObl })[0].id, '2025-summer');
  // Two years present but three apart: the older is outside the window.
  assert.deepEqual([...preferWindow([2025, 2022, 2019])], [2025]);
  assert.deepEqual([...preferWindow([2025, 2024, 2023])], [2025, 2024]);
  // A numeric preference (foliage): lower wins inside the window, never outside it.
  const leafy = [c('2025-leafy', '2025-07-01T05:00:00Z', 3), c('2024-bare', '2024-12-01T05:00:00Z', 3), c('2021-bare', '2021-12-01T05:00:00Z', 3)];
  const foliage: Record<string, number> = { '2025-leafy': 4, '2024-bare': 0, '2021-bare': 0 };
  assert.deepEqual(orderRecencyFirst(leafy, { prefer: x => foliage[x.id], quality: byObl }).map(x => x.id), ['2024-bare', '2025-leafy', '2021-bare']);
});

test('stale note', () => {
  assert.equal(stalePhotoNote(2019, 2025), 'photo 2019, newest 2025');
  assert.equal(stalePhotoNote(2025, 2025), null);
  assert.equal(stalePhotoNote(2024, 2025, 2), null);
  assert.equal(stalePhotoNote(2024, 2025), null, 'a one-year gap (the foliage window) is not stale by default');
  assert.equal(stalePhotoNote(2023, 2025), 'photo 2023, newest 2025');
  assert.equal(stalePhotoNote(2024, 2025, 1), 'photo 2024, newest 2025');
});

test('URL builders keep the old cache keys (pand-reference listPanos, record URLs)', () => {
  assert.equal(panoramaListUrl({ near: [4.86, 52.36], radius: 35, pageSize: 500 }), 'https://api.data.amsterdam.nl/panorama/panoramas/?near=4.860000,52.360000&radius=35&srid=4326&page_size=500');
  assert.equal(panoramaListUrl({ near: [4.86, 52.36], radius: 70, pageSize: 500, tags: 'surface-water' }), 'https://api.data.amsterdam.nl/panorama/panoramas/?near=4.860000,52.360000&radius=70&srid=4326&page_size=500&tags=surface-water');
  assert.equal(panoramaListUrl({ bbox: [4.1, 52.1, 4.2, 52.2], pageSize: 100 }), 'https://api.data.amsterdam.nl/panorama/panoramas/?bbox=4.1,52.1,4.2,52.2&page_size=100');
  assert.equal(panoramaRecordUrl('TMX7316010203-001500_pano_0000_002877'), 'https://api.data.amsterdam.nl/panorama/panoramas/TMX7316010203-001500_pano_0000_002877/');
});

// A wall facing north (normal +y) at RD (120000, 487000); captures placed by distance and obliquity.
const wall: Wall = { a: { x: 119995, y: 487000 }, b: { x: 120005, y: 487000 }, len: 10, nx: 0, ny: 1, mid: { x: 120000, y: 487000 }, roadDistM: 5, facing: 1 };
const at = (id: string, timestamp: string, d: number, oblDeg: number) => {
  const r = oblDeg * Math.PI / 180, [lng, lat] = rdToLngLat({ x: 120000 + d * Math.sin(r), y: 487000 + d * Math.cos(r) });
  return { pano_id: id, timestamp, mission_year: Number(timestamp.slice(0, 4)), mission_type: 'bi', surface_type: 'L', geometry: { coordinates: [lng, lat, 45] } };
};

test('rankPanos: recency first inside the 40 deg gate, squarest inside a year', () => {
  const panos = [at('2019-square', '2019-12-09T10:00:00Z', 11, 2), at('2024-square', '2024-11-29T09:00:00Z', 9, 0), at('2025-8', '2025-06-30T05:00:00Z', 11, 8), at('2025-30', '2025-06-30T05:00:01Z', 11, 30)];
  assert.deepEqual(rankPanos(wall, panos).map(p => p.panoId), ['2025-8', '2025-30', '2024-square', '2019-square']);
});

test('rankPanos: a newer capture over the 40 deg gate comes after every usable older one', () => {
  const panos = [at('2025-50', '2025-06-30T05:00:00Z', 11, 50), at('2019-5', '2019-12-09T10:00:00Z', 11, 5), at('2016-60', '2016-08-09T10:00:00Z', 11, 60)];
  const r = rankPanosWithYears(wall, panos);
  assert.deepEqual(r.ranked.map(p => p.panoId), ['2019-5', '2025-50']); // 60 deg is over the 55 deg cap
  assert.equal(r.newestYear, 2025);
  assert.equal(r.newestUsableYear, 2019);
  // A caller window without usableObliquityDeg gates at its own cap: plain recency.
  assert.deepEqual(rankPanos(wall, panos, { minD: 5, maxD: 35, strict: [8, 25], maxObliquityDeg: 55 }).map(p => p.panoId), ['2025-50', '2019-5']);
});

test('rankPanos: a strict-range capture beats a relaxed one inside a year only', () => {
  const panos = [at('2025-relaxed', '2025-06-30T05:00:00Z', 30, 3), at('2025-strict', '2025-06-30T05:00:01Z', 12, 10), at('2024-strict', '2024-06-30T05:00:01Z', 12, 1)];
  assert.deepEqual(rankPanos(wall, panos).map(p => p.panoId), ['2025-strict', '2025-relaxed', '2024-strict']);
});

test('Jan Pieter Heijestraat 0363100012216988 (pipoos): the pick is a 2024/2025 capture, not 2019', () => {
  const fx = JSON.parse(fs.readFileSync(new URL('./fixtures/jph-0363100012216988.json', import.meta.url), 'utf8'));
  const r = rankPanosWithYears(fx.wall, fx.panoramas, FACADE_WINDOW);
  assert.ok(r.ranked.length > 40);
  assert.equal(r.newestUsableYear, 2025);
  assert.ok(r.ranked[0].missionYear >= 2024, `picked ${r.ranked[0].timestamp}`);
  assert.equal(r.ranked[0].timestamp.slice(0, 10), '2025-06-30');
  assert.ok(r.ranked[0].obliquityDeg < 10);
  // Every 2024/2025 capture inside the gate ranks before any older one.
  const firstOld = r.ranked.findIndex(p => p.missionYear < 2024);
  assert.ok(r.ranked.slice(firstOld).every(p => p.missionYear < 2024 || p.obliquityDeg > 40));
  assert.ok(lngLatToRd(fx.panoramas[0].geometry.coordinates).x > 0);
});
