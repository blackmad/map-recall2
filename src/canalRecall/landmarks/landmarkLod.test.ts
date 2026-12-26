import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  LOD1_BUILD_VERSION, LOD_DOWNGRADE_RADIUS_PX, LOD_UPGRADE_RADIUS_PX,
  chooseLevel, footprintRadiusPixels, initialLevel, lod1IsCurrent, lod1Url, metresPerPixel,
} from './landmarkLod';

test('lod1Url keeps the query string', () => {
  assert.equal(lod1Url('./models/a.glb'), './models/a.lod1.glb');
  assert.equal(lod1Url('http://x/models/a.glb?asset=1'), 'http://x/models/a.lod1.glb?asset=1');
});

test('metres per pixel halves per zoom level', () => {
  assert.ok(Math.abs(metresPerPixel(15, 52) / metresPerPixel(16, 52) - 2) < 1e-9);
  assert.ok(Math.abs(metresPerPixel(14.8, 52.37) - 1.68) < 0.05);
});

test('hysteresis keeps the current level between thresholds', () => {
  const mid = (LOD_UPGRADE_RADIUS_PX + LOD_DOWNGRADE_RADIUS_PX) / 2;
  assert.equal(chooseLevel('lod1', mid), 'lod1');
  assert.equal(chooseLevel('full', mid), 'full');
  assert.equal(chooseLevel('lod1', LOD_UPGRADE_RADIUS_PX + 1), 'full');
  assert.equal(chooseLevel('full', LOD_DOWNGRADE_RADIUS_PX - 1), 'lod1');
  assert.equal(initialLevel(5), 'lod1');
  assert.equal(initialLevel(100), 'full');
});

test('overview is lod1, street is full for a 40 m radius', () => {
  assert.equal(initialLevel(footprintRadiusPixels(40, 11.2, 52.37)), 'lod1');
  assert.equal(initialLevel(footprintRadiusPixels(40, 17.6, 52.37)), 'full');
});

test('lod1IsCurrent requires matching hash and build version', () => {
  const rec = { sourceHash: 'a', buildVersion: LOD1_BUILD_VERSION, bytes: 1, triangles: 1 };
  assert.ok(lod1IsCurrent(rec, 'a'));
  assert.ok(!lod1IsCurrent(rec, 'b'));
  assert.ok(!lod1IsCurrent({ ...rec, buildVersion: 0 }, 'a'));
  assert.ok(!lod1IsCurrent(undefined, 'a'));
  assert.ok(!lod1IsCurrent(rec, undefined));
});

test('a GLB rebuilt after its lod1 (new asset version) is stale, so full is drawn', () => {
  const lods = { palace: { sourceHash: 'old', buildVersion: LOD1_BUILD_VERSION, bytes: 1, triangles: 1 } };
  const versions: Record<string, string> = { palace: 'new' };
  assert.ok(!lod1IsCurrent(lods.palace, versions.palace));
  versions.palace = 'old';
  assert.ok(lod1IsCurrent(lods.palace, versions.palace));
});

test('lod1 error: Centraal keeps its east-wing storey bands (0.43 m on a 430 m site); others keep the default', async () => {
  const {lod1SimplifyOptions, LOD1_MAX_ERROR, LOD1_TRIANGLE_RATIO} = await import('./landmarkLod');
  assert.deepEqual(lod1SimplifyOptions('centraal-station'), {ratio: LOD1_TRIANGLE_RATIO, error: 0.001});
  assert.deepEqual(lod1SimplifyOptions('nassaukerk'), {ratio: LOD1_TRIANGLE_RATIO, error: LOD1_MAX_ERROR});
});

test('lod2: url, freshness and extent-relative error with tower overrides', async () => {
  const { lod2Url, lod2IsCurrent, lod2SimplifyOptions, LOD2_BUILD_VERSION, LOD2_MAX_ERROR_M, LOD2_TRIANGLE_RATIO } = await import('./landmarkLod');
  assert.equal(lod2Url('./models/a.glb?asset=1'), './models/a.lod2.glb?asset=1');
  const rec = { sourceHash: 'a', buildVersion: LOD2_BUILD_VERSION, bytes: 1, triangles: 1 };
  assert.ok(lod2IsCurrent(rec, 'a'));
  assert.ok(!lod2IsCurrent({ ...rec, buildVersion: 0 }, 'a'));
  assert.ok(!lod2IsCurrent(undefined, 'a'));
  assert.deepEqual(lod2SimplifyOptions('nassaukerk', 50), { ratio: LOD2_TRIANGLE_RATIO, error: LOD2_MAX_ERROR_M / 50 });
  assert.ok(lod2SimplifyOptions('westerkerk', 87).error < LOD2_MAX_ERROR_M / 87, 'spire keeps a tighter bound');
});

test('lod2 level choice: small on screen, and far from the centre only from the air', async () => {
  const { chooseLandmarkLevel, initialLandmarkLevel, LOD2_DOWNGRADE_RADIUS_PX, LOD2_HYSTERESIS, LOD2_AERIAL_M, LOD2_AERIAL_RETURN } = await import('./landmarkLod');
  const base = { radiusPixels: 60, hasLod1: true, hasLod2: true, aerialDistanceM: null };
  // Street view: the aerial rule never applies, whatever the distance; full/lod1 as before.
  assert.equal(chooseLandmarkLevel('full', base), 'full');
  assert.equal(initialLandmarkLevel(base), 'full');
  assert.equal(chooseLandmarkLevel('full', { ...base, radiusPixels: 25 }), 'full');
  assert.equal(chooseLandmarkLevel('full', { ...base, radiusPixels: 15 }), 'lod1');
  // Tiny on screen: lod2, with hysteresis on the way back.
  assert.equal(chooseLandmarkLevel('lod1', { ...base, radiusPixels: LOD2_DOWNGRADE_RADIUS_PX - 1 }), 'lod2');
  assert.equal(chooseLandmarkLevel('lod2', { ...base, radiusPixels: LOD2_DOWNGRADE_RADIUS_PX * LOD2_HYSTERESIS - 1 }), 'lod2');
  assert.equal(chooseLandmarkLevel('lod2', { ...base, radiusPixels: LOD2_DOWNGRADE_RADIUS_PX * LOD2_HYSTERESIS + 1 }), 'lod1');
  assert.equal(chooseLandmarkLevel('lod2', { ...base, radiusPixels: 100 }), 'full');
  // From the air: beyond LOD2_AERIAL_M, lod2 even when large; back below the return share.
  assert.equal(chooseLandmarkLevel('full', { ...base, aerialDistanceM: LOD2_AERIAL_M + 1 }), 'lod2');
  assert.equal(chooseLandmarkLevel('full', { ...base, aerialDistanceM: LOD2_AERIAL_M - 1 }), 'full');
  assert.equal(chooseLandmarkLevel('lod2', { ...base, aerialDistanceM: LOD2_AERIAL_M * LOD2_AERIAL_RETURN + 1 }), 'lod2');
  assert.equal(chooseLandmarkLevel('lod2', { ...base, aerialDistanceM: LOD2_AERIAL_M * LOD2_AERIAL_RETURN - 1 }), 'full');
  assert.equal(initialLandmarkLevel({ ...base, aerialDistanceM: 900 }), 'lod2');
  assert.equal(chooseLandmarkLevel('full', { ...base, aerialDistanceM: 300, lod2AerialM: 250 }), 'lod2');
  // Leaving the air drops the aerial rule at once.
  assert.equal(chooseLandmarkLevel('lod2', { ...base, aerialDistanceM: null }), 'full');
  // The card's landmark and models without a lod2 never take it.
  assert.equal(chooseLandmarkLevel('lod2', { ...base, aerialDistanceM: 900, highlighted: true }), 'full');
  assert.equal(chooseLandmarkLevel('full', { ...base, hasLod2: false, aerialDistanceM: 900 }), 'full');
  // No lod1 (small models): lod2 or full.
  assert.equal(chooseLandmarkLevel('lod2', { ...base, hasLod1: false, radiusPixels: 5, aerialDistanceM: null }), 'lod2');
  assert.equal(chooseLandmarkLevel('lod2', { ...base, hasLod1: false, radiusPixels: 40 }), 'full');
});

test('street chunk lod2 (lane R4-C): current only for this GLB hash and build version; chunkSpecFor carries it only then', async () => {
  const { chunkLod2IsCurrent, CHUNK_LOD2_BUILD_VERSION } = await import('./landmarkLod');
  const { chunkSpecFor } = await import('./ordinaryChunks');
  const sha256 = 'abcdef0123456789' + '0'.repeat(48);
  const record = { sourceHash: 'abcdef0123456789', buildVersion: CHUNK_LOD2_BUILD_VERSION, bytes: 9, triangles: 3 };
  assert.ok(chunkLod2IsCurrent(record, sha256));
  assert.ok(!chunkLod2IsCurrent({ ...record, buildVersion: CHUNK_LOD2_BUILD_VERSION + 1 }, sha256));
  assert.ok(!chunkLod2IsCurrent(record, 'ffff' + sha256.slice(4)));
  assert.ok(!chunkLod2IsCurrent(undefined, sha256));
  const row = { id: 'chunk-x', category: 'street-survey' as const, name: 'x', modelUrl: './x.glb', sha256, bytes: 1, triangles: 1, primitives: 1,
    instance: { anchor: [4.9, 52.37] as [number, number], northOffsetDegrees: 0, mirror: false as const }, bounds: { min: [0, 0, 0], max: [10, 10, 5] }, height: 10,
    suppress: [], replaces: [], footprint: { type: 'MultiPolygon' as const, coordinates: [] }, pands: [] };
  assert.equal(chunkSpecFor(row).chunkLod2, undefined);
  assert.deepEqual(chunkSpecFor({ ...row, lod2: record }).chunkLod2, record);
  assert.equal(chunkSpecFor({ ...row, lod2: { ...record, sourceHash: 'stale' } }).chunkLod2, undefined);
  // House rows: a chunk's ROW_FRONT variant (the walls a row record draws left out) loads only with the flag on (the
  // default since the round-1 install) AND a loaded row-front record stating that wall (`wallOnly.chunk`).
  const { chunkSpecWith, rowWallChunks, applyStreetChunks } = await import('./ordinaryChunks');
  const variant = { ...row, lod2: record, rowFront: { modelUrl: './x-row.glb', sha256: 'ffff' + sha256.slice(4), bytes: 1, triangles: 1 } };
  const walls = rowWallChunks({ records: [{ pandId: '1' }, { pandId: '2', wallOnly: { chunk: 'chunk-x', edge: [[0, 0], [1, 0]] } }] });
  assert.deepEqual([...walls], ['chunk-x']);
  assert.deepEqual([...rowWallChunks(null)], []);
  const env = process.env.ROW_FRONT;
  try {
    delete process.env.ROW_FRONT;
    assert.equal(chunkSpecWith(variant, walls).modelUrl, './x-row.glb', 'default on, a record states the wall: the variant');
    assert.equal(chunkSpecWith(variant, walls).chunkLod2, undefined, 'the original GLB\'s lod2 is not the variant\'s');
    assert.equal(JSON.stringify(chunkSpecWith(variant, new Set())), JSON.stringify(chunkSpecFor({ ...row, lod2: record })), 'no record states the wall: the chunk whole, never a hole');
    assert.equal(JSON.stringify(chunkSpecFor(variant)), JSON.stringify(chunkSpecFor({ ...row, lod2: record })), 'chunkSpecFor knows no records');
    const manifest = { version: 1 as const, chunks: [variant] };
    assert.equal(applyStreetChunks([], manifest as never, new Set(), walls).chunks[0].modelUrl, './x-row.glb');
    assert.equal(applyStreetChunks([], manifest as never).chunks[0].modelUrl, './x.glb');
    process.env.ROW_FRONT = '0';
    assert.equal(JSON.stringify(chunkSpecWith(variant, walls)), JSON.stringify(chunkSpecFor({ ...row, lod2: record })), 'ROW_FRONT=0: the chunk as installed');
    assert.equal(chunkSpecWith({ ...row, lod2: record }, walls).modelUrl, './x.glb', 'no variant: the chunk as installed');
  } finally { if (env === undefined) delete process.env.ROW_FRONT; else process.env.ROW_FRONT = env; }
});

test('projectedRadiusPx (lane R4-C): perspective size halves with distance, null behind the camera', async () => {
  const THREE = await import('three');
  const { projectedRadiusPx } = await import('./landmarkLod');
  const camera = new THREE.PerspectiveCamera(60, 1.5, 1, 1e5);
  camera.position.set(0, 0, 0); camera.lookAt(0, 0, -1); camera.updateMatrixWorld(true);
  const clip = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements;
  const near = projectedRadiusPx(clip, [0, 0, -500], 20, 1500, 1000)!, far = projectedRadiusPx(clip, [0, 0, -1000], 20, 1500, 1000)!;
  // 60° vertical field: 1000 px over 2*tan(30°)*500 m = 577 m, so 20 m at 500 m is ~34.6 px.
  assert.ok(Math.abs(near - 20 * 1000 / (2 * Math.tan(Math.PI / 6) * 500)) < 0.5, `${near}`);
  assert.ok(Math.abs(near / far - 2) < 0.02);
  assert.equal(projectedRadiusPx(clip, [0, 0, 500], 20, 1500, 1000), null);
});

test('ordinary installs (R4-H): lod1 boundary from the atlas density, own build versions, street views full', async () => {
  const { ORDINARY_LOD1_BUILD_VERSION, ORDINARY_LOD1_TEXELS_PER_DEVICE_PX, ORDINARY_LOD2_BUILD_VERSION, chooseLandmarkLevel, initialLandmarkLevel, lod2IsCurrent, ordinaryLod1DowngradePx } = await import('./landmarkLod');
  // 20 m radius, 4 texels/m: one texel per 1.5 device px at 2x is 4 / (1.5 * 2) px per metre -> 26.7 px radius.
  const down = ordinaryLod1DowngradePx(20, 4, 2);
  assert.ok(Math.abs(down - 20 * 4 / (ORDINARY_LOD1_TEXELS_PER_DEVICE_PX * 2)) < 1e-9);
  assert.equal(ordinaryLod1DowngradePx(20, 0, 2), 0, 'no density: never lod1');
  assert.equal(ordinaryLod1DowngradePx(20, 4, 0.5), ordinaryLod1DowngradePx(20, 4, 1), 'dpr under 1 counts as 1');
  const base = { hasLod1: true, hasLod2: true, aerialDistanceM: null, lod2DowngradePx: 12, lod1DowngradePx: down };
  assert.equal(chooseLandmarkLevel('full', { ...base, radiusPixels: down + 1 }), 'full');
  assert.equal(chooseLandmarkLevel('full', { ...base, radiusPixels: down - 1 }), 'lod1');
  assert.equal(chooseLandmarkLevel('lod1', { ...base, radiusPixels: down * 1.4 }), 'lod1', 'hysteresis up to 1.5x');
  assert.equal(chooseLandmarkLevel('lod1', { ...base, radiusPixels: down * 1.6 }), 'full');
  assert.equal(chooseLandmarkLevel('lod1', { ...base, radiusPixels: 8 }), 'lod2');
  assert.equal(chooseLandmarkLevel('lod2', { ...base, radiusPixels: down * 1.4 }), 'lod1', 'leaving lod2 takes the no-history rule with the ordinary upgrade');
  assert.equal(chooseLandmarkLevel('lod2', { ...base, radiusPixels: down * 1.6 }), 'full');
  assert.equal(initialLandmarkLevel({ ...base, radiusPixels: Infinity }), 'full', 'street views pass Infinity');
  // Without lod1DowngradePx the landmark thresholds hold (curated landmarks unchanged).
  assert.equal(chooseLandmarkLevel('full', { hasLod1: true, hasLod2: false, aerialDistanceM: null, radiusPixels: LOD_DOWNGRADE_RADIUS_PX - 1 }), 'lod1');
  assert.equal(chooseLandmarkLevel('lod1', { hasLod1: true, hasLod2: false, aerialDistanceM: null, radiusPixels: LOD_UPGRADE_RADIUS_PX + 1 }), 'full');
  // Records: the ordinary flag picks the ordinary build version; the hash is the catalogue sha256.
  const sha = 'f'.repeat(64);
  assert.ok(lod1IsCurrent({ sourceHash: sha, buildVersion: ORDINARY_LOD1_BUILD_VERSION, bytes: 1, triangles: 1, ordinary: true }, sha));
  assert.equal(lod1IsCurrent({ sourceHash: sha, buildVersion: ORDINARY_LOD1_BUILD_VERSION + 1, bytes: 1, triangles: 1, ordinary: true }, sha), false);
  assert.ok(lod2IsCurrent({ sourceHash: sha, buildVersion: ORDINARY_LOD2_BUILD_VERSION, bytes: 1, triangles: 1, ordinary: true }, sha));
  assert.ok(lod1IsCurrent({ sourceHash: 'a', buildVersion: LOD1_BUILD_VERSION, bytes: 1, triangles: 1 }, 'a'), 'landmark records keep their version');
});

test('ordinary installs (R4-H): the nearest point of the footprint sphere is larger on screen than its centre', async () => {
  const { nearestRadiusPx } = await import('./landmarkLod');
  // r = 20 m at d = 1000 m, f = 1500 px: centre 30 px; nearest point at 980 m: 30.61 px.
  assert.ok(Math.abs(nearestRadiusPx(30, 1500) - 20 * 1500 / 980) < 1e-9);
  assert.equal(nearestRadiusPx(1500, 1500), Infinity, 'the sphere reaches the camera');
  assert.ok(nearestRadiusPx(1, 1500) - 1 < 0.001, 'far off: the same');
});

test('far lod (?landmarkFarLod=<m>, off by default): street-level models beyond <m> by eye distance go to lod1, back under 0.9 x', async () => {
  const { farLodLevel, landmarkFarLodM, FAR_LOD_RETURN } = await import('./landmarkLod');
  assert.equal(landmarkFarLodM(''), null, 'off by default: today\'s look');
  assert.equal(landmarkFarLodM('?engine=own'), null);
  assert.equal(landmarkFarLodM('?landmarkFarLod=0'), null);
  assert.equal(landmarkFarLodM('?engine=own&landmarkFarLod=300'), 300);
  assert.equal(landmarkFarLodM('?landmarkFarLod=10'), 50, 'floor');
  // Off: the ordinary rule's answer, whatever the distance.
  assert.equal(farLodLevel('full', 'full', 2000, null, true, false), 'full');
  // Beyond 300 m with a lod1: lod1; within: the ordinary answer.
  assert.equal(farLodLevel('full', 'full', 301, 300, true, false), 'lod1');
  assert.equal(farLodLevel('full', 'full', 299, 300, true, false), 'full');
  // Hysteresis: a model on lod1 stays until nearer than 0.9 x.
  assert.equal(farLodLevel('lod1', 'full', 300 * FAR_LOD_RETURN + 1, 300, true, false), 'lod1');
  assert.equal(farLodLevel('lod1', 'full', 300 * FAR_LOD_RETURN - 1, 300, true, false), 'full');
  // No lod1, from the air, a lod2 wanted, or no distance: untouched.
  assert.equal(farLodLevel('full', 'full', 900, 300, false, false), 'full');
  assert.equal(farLodLevel('full', 'full', 900, 300, true, true), 'full');
  assert.equal(farLodLevel('full', 'lod2', 900, 300, true, false), 'lod2');
  assert.equal(farLodLevel('full', 'full', null, 300, true, false), 'full');
});

test('lod2CapFor: six or more BAG pands is a housing block at the block cap; fewer, or OSM ways, keep the default', async () => {
  const { lod2CapFor, LOD2_BLOCK_MAX_TRIANGLES, LOD2_MAX_TRIANGLES } = await import('./landmarkLod');
  const pands = (n: number) => Array.from({ length: n }, (_, i) => `036310001${String(i).padStart(7, '0')}`);
  assert.equal(lod2CapFor(pands(6)), LOD2_BLOCK_MAX_TRIANGLES);
  assert.equal(lod2CapFor(pands(5)), LOD2_MAX_TRIANGLES);
  assert.equal(lod2CapFor(['NL.IMBAG.Pand.0363100012152192', ...pands(5)]), LOD2_BLOCK_MAX_TRIANGLES);
  assert.equal(lod2CapFor(['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7']), LOD2_MAX_TRIANGLES);
  assert.equal(lod2CapFor(undefined), LOD2_MAX_TRIANGLES);
});

test('far-form lod1: heavy models without a lod1 source, glass whole, a metric bound, and the default far switch only for them', async () => {
  const { wantsFarLod1, farLod1KeepsWhole, farLod1Error, farLodDefaultM, lod1IsCurrent, FAR_LOD1_MIN_SOURCE_TRIANGLES, FAR_LOD1_BUILD_VERSION, FAR_LOD1_MAX_ERROR_M, FAR_LOD_DEFAULT_M, LOD1_BUILD_VERSION } = await import('./landmarkLod');
  assert.equal(wantsFarLod1(FAR_LOD1_MIN_SOURCE_TRIANGLES, false), true);
  assert.equal(wantsFarLod1(FAR_LOD1_MIN_SOURCE_TRIANGLES - 1, false), false, 'light models keep the plain lod1');
  assert.equal(wantsFarLod1(90000, true), false, 'a hand-made lod1 source wins');
  assert.equal(farLod1KeepsWhole('glass'), true);
  assert.equal(farLod1KeepsWhole('canopyGlass'), true);
  assert.equal(farLod1KeepsWhole('stone'), false);
  assert.equal(farLod1KeepsWhole(undefined), false);
  assert.ok(Math.abs(farLod1Error(100) - FAR_LOD1_MAX_ERROR_M / 100) < 1e-12, 'metres over the primitive extent');
  assert.equal(farLod1Error(0.01), 1, 'clamped');
  const far = { sourceHash: 'a', buildVersion: FAR_LOD1_BUILD_VERSION, bytes: 1, triangles: 1, far: true as const };
  const plain = { sourceHash: 'a', buildVersion: LOD1_BUILD_VERSION, bytes: 1, triangles: 1 };
  assert.equal(lod1IsCurrent(far, 'a'), true);
  assert.equal(lod1IsCurrent({ ...far, buildVersion: FAR_LOD1_BUILD_VERSION + 1 }, 'a'), false);
  assert.equal(farLodDefaultM(far, ''), FAR_LOD_DEFAULT_M, 'on by default for a far-form lod1');
  assert.equal(farLodDefaultM(far, '?engine=own'), FAR_LOD_DEFAULT_M);
  assert.equal(farLodDefaultM(plain, ''), null, 'a plain lod1 keeps today\'s rule');
  assert.equal(farLodDefaultM(undefined, ''), null);
  assert.equal(farLodDefaultM(far, '?landmarkFarLod=0'), null, '=0 turns it off');
  assert.equal(farLodDefaultM(far, '?landmarkFarLod=300'), null, 'the URL value replaces it (landmarkFarLodM)');
  assert.equal(farLodDefaultM(far, '?landmarkFarFormM=300'), 300, 'the sweep knob');
  assert.equal(farLodDefaultM(far, '?landmarkFarFormM=0'), null);
  assert.equal(farLodDefaultM(plain, '?landmarkFarFormM=300'), null);
  // A large facade image (texelsPerMetre): half size beyond 300 m on a touch device only, and only that kind of model.
  const image = { ...plain, texelsPerMetre: 8.26, ordinary: true as const };
  assert.equal(farLodDefaultM(image, '', true), 300);
  assert.equal(farLodDefaultM(image, ''), null, 'desktops keep the full image');
  assert.equal(farLodDefaultM(plain, '', true), null, 'other models keep their windows on a phone too');
  assert.equal(farLodDefaultM(far, '', true), FAR_LOD_DEFAULT_M);
  assert.equal(farLodDefaultM(image, '?landmarkFarLod=0', true), null, '=0 turns it off');
});
