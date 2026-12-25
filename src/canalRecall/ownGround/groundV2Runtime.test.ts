// Ground v2 runtime pieces (lane G2a #372): the loader's frame refusal and surface swap, and the pose index.
import assert from 'node:assert/strict';
import test from 'node:test';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import type { BuiltCell, PackedMesh } from './groundCell';
import { GAME_FRAME_SCALE, GAME_ORIGIN, type Rect } from './groundStore';
import { decodeGrd2, encodeGrd2, frameOf, GRID_Q, grd2TileMeshes, octEncode, tileMeshBytes, type Grd2Content } from './groundV2Format';
import { applyGroundV2 } from './groundV2Loader';
import { buildPoseIndex, poseHeight, poseIndexBytes } from './groundV2Pose';
import { sourceCode } from './sourceTrace';

const frame = frameOf(GAME_ORIGIN, GAME_FRAME_SCALE);
const rect: Rect = [0, 0, 100, 100];
/** One baked 100 m square at z = 1 (two asphalt triangles). */
function baked(): Grd2Content {
  const u = Uint16Array.from([0, GRID_Q, GRID_Q, 0]), v = Uint16Array.from([0, 0, GRID_Q, GRID_Q]), zMm = Int32Array.from([1000, 1000, 1000, 1000]);
  const [a, b] = octEncode(0, 0, 1), oct = Int8Array.from([a, b, a, b, a, b, a, b]);
  return { key: '0_0', lod: 0, levels: 2, frame, rect, u, v, zMm, oct, indices: Uint32Array.from([0, 1, 2, 0, 2, 3]), groups: [{ layer: 'asphalt', kind: 0, tile: 0, first: 0, count: 2 }], seams: [Uint32Array.from([0, 3]), Uint32Array.from([1, 2]), Uint32Array.from([0, 1]), Uint32Array.from([3, 2])] };
}
const quad = (x0: number, y0: number, x1: number, y1: number, z: number): PackedMesh => ({ positions: Float32Array.from([x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z]), normals: new Float32Array(12).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0)), uvs: new Float32Array(8), indices: Uint32Array.from([0, 1, 2, 0, 2, 3]) });
/** A worker build: land over the cell at z = 1, a bridge deck road top at z = 6, a paint overlay. */
const built = (): BuiltCell => ({ key: '0_0', lod: 0, detail: 'full', rect, layers: { land: quad(10, 10, 20, 20, 1), asphalt: quad(40, 40, 60, 60, 6), paint: quad(30, 30, 31, 31, 1.01) }, mask: null } as unknown as BuiltCell);

test('loader refuses a file baked in another frame and keeps the worker build', async () => {
  await MeshoptEncoder.ready; await MeshoptDecoder.ready;
  const bytes = encodeGrd2(baked(), MeshoptEncoder), cell = built();
  const moved = frameOf({ lng: GAME_ORIGIN.lng + 1e-6, lat: GAME_ORIGIN.lat }, GAME_FRAME_SCALE);
  const r = applyGroundV2(cell, bytes, MeshoptDecoder, moved, rect);
  assert.equal(r.used, false); assert.match(r.reason!, /refused: .*origin/); assert.equal(r.cell, cell);
  const r2 = applyGroundV2(cell, bytes, MeshoptDecoder, frame, [0, 0, 100, 101]);
  assert.equal(r2.used, false); assert.match(r2.reason!, /refused: .*rect/);
  assert.equal(applyGroundV2(cell, new Uint8Array(10), MeshoptDecoder, frame, rect).used, false);
});

test('loader swaps the covered surface, keeps decks above and overlays', async () => {
  await MeshoptDecoder.ready;
  const r = applyGroundV2(built(), encodeGrd2(baked(), MeshoptEncoder), MeshoptDecoder, frame, rect);
  assert.equal(r.used, true); assert.equal(r.dropped, 2); assert.equal(r.triangles, 2);
  assert.equal(r.cell.layers.land, undefined, 'the worker land under the baked surface is dropped');
  assert.equal(r.cell.layers.paint!.indices.length, 6, 'overlays untouched');
  // The deck road top at z = 6 stays (6 > 1 + 0.6) and the baked asphalt is appended after it.
  assert.equal(r.cell.layers.asphalt!.indices.length, 12);
  assert.equal(r.cell.layers.asphalt!.positions[2], 6);
});

test('pose index: the drawn height under a point, NaN off the surface; step strips never stood on', () => {
  // A sloped square (z 1, 2, 3, 2 at the corners) plus a step strip standing 5 m tall over its diagonal.
  const c = baked();
  c.zMm = Int32Array.from([1000, 2000, 3000, 2000, 6000]);
  c.u = Uint16Array.from([...c.u, 0]); c.v = Uint16Array.from([...c.v, 0]); c.oct = Int8Array.from([...c.oct, 0, 0]);
  c.indices = Uint32Array.from([0, 1, 2, 0, 2, 3, 0, 2, 4]);
  c.groups = [{ layer: 'asphalt', kind: 0, tile: 0, first: 0, count: 2 }, { layer: 'kerb', kind: 1, tile: 0, first: 2, count: 1 }];
  const p = buildPoseIndex(decodeGrd2(encodeGrd2(c)));
  assert.ok(Math.abs(poseHeight(p, 50, 10) - 1.6) < 1e-6, String(poseHeight(p, 50, 10)));
  assert.ok(Math.abs(poseHeight(p, 10, 50) - 1.6) < 1e-6);
  assert.ok(Math.abs(poseHeight(p, 100, 100) - 3) < 1e-6, 'the far corner (the last bucket)');
  assert.ok(Number.isNaN(poseHeight(p, -1, 50)));
  assert.equal(p.u.length, 4, 'the strip-only vertex is not kept');
  assert.equal(poseIndexBytes(p), 4 * 6 + p.start.byteLength + p.base.byteLength + p.tri.byteLength);
});

test('tile meshes: one per 3×3 tile over its own vertices, u16 indices, groups renumbered', () => {
  const c = baked();
  // The same square drawn twice: once in tile 0, once (as paving) in tile 4.
  c.indices = Uint32Array.from([0, 1, 2, 0, 2, 3, 0, 1, 2]);
  c.groups = [{ layer: 'asphalt', kind: 0, tile: 0, first: 0, count: 2 }, { layer: 'paving', kind: 0, tile: 4, first: 2, count: 1 }];
  const tiles = grd2TileMeshes(decodeGrd2(encodeGrd2(c)));
  assert.deepEqual(tiles.map(t => t.tile), [0, 4]);
  assert.ok(tiles[0].indices instanceof Uint16Array);
  assert.equal(tiles[1].positions.length, 9, 'tile 4 keeps only its three vertices');
  assert.deepEqual([...tiles[1].indices], [0, 1, 2]);
  assert.equal(tiles[1].groups[0].first, 0);
  assert.equal(tiles[0].positions[3], 100); assert.equal(tiles[0].normals[2], 127);
  assert.equal(tileMeshBytes(tiles), 4 * 15 + 6 * 2 + 3 * 15 + 3 * 2);
});

test('loader keeps covered worker triangles the bake does not own (traced OSM bands), drops owned ones', async () => {
  await MeshoptDecoder.ready;
  const cell = built();
  // Two land quads under the baked surface: the first from an OSM street band, the second the land grid.
  cell.layers.land = { ...quad(10, 10, 20, 20, 1), indices: Uint32Array.from([0, 1, 2, 0, 2, 3]) };
  (cell as BuiltCell & { sources: Record<string, Uint8Array> }).sources = { land: Uint8Array.from([sourceCode('band'), sourceCode('land')]) };
  const r = applyGroundV2(cell, encodeGrd2(baked(), MeshoptEncoder), MeshoptDecoder, frame, rect);
  assert.equal(r.used, true); assert.equal(r.kept, 1);
  assert.equal(r.cell.layers.land!.indices.length, 3, 'the band triangle stays');
  assert.equal((r.cell as { sources?: unknown }).sources, undefined, 'sources are not shipped to the main thread');
});

test('floor caps: the Piet Kranenbergpad A10 deck lowers the relief to the record street level inside its ring only, never lifts it', async () => {
  const { CROSSINGS } = await import('./crossings');
  const { cappedRelief, floorCapsNear } = await import('./groundV2Caps');
  const { toLocal } = await import('./groundStore');
  const project = (p: [number, number]) => toLocal(p[0], p[1]);
  const [x, y] = project([4.85333, 52.33849]);
  const rect: Rect = [x - 50, y - 50, x + 50, y + 50];
  const caps = floorCapsNear(CROSSINGS, project, 1.37, rect, 2).filter(c => c.id === 'piet-kranenbergpad-a10-south-abutment');
  const rings = caps.filter(c => !c.level), levels = caps.filter(c => c.level);
  assert.ok(rings.length >= 1);
  // The deck rings stand at the record's streetUnder; each streetsUnder polygon at its own level, lowest first.
  const z = 0.62 - 1.37;
  for (const c of rings) assert.ok(Math.abs(c.z - z) < 1e-9);
  for (let i = 1; i < levels.length; i++) assert.ok(levels[i - 1].z <= levels[i].z);
  const high = cappedRelief(() => 3, caps), low = cappedRelief(() => -2, caps);
  // The deck's centre lies in its ring: lowered to the street level there (the streetsUnder polygon holding it, else
  // streetUnder); a lower relief stays; outside the ring untouched.
  const [cx, cy] = project([4.8533, 52.33849]);
  const { insideRing } = await import('./crossings');
  const want = levels.find(l => insideRing(l.ring, cx, cy))?.z ?? z;
  assert.equal(high(cx, cy), want);
  assert.equal(low(cx, cy), -2);
  assert.equal(high(x + 49, y + 49), 3);
  // No caps: the relief itself (byte-identical bakes where none lies).
  const r = (_x: number, _y: number) => 1;
  assert.equal(cappedRelief(r, []), r);
});

test('G2b: the loader hands back the decoded file (the worker builds the pose index from it)', async () => {
  await MeshoptDecoder.ready;
  const r = applyGroundV2(built(), encodeGrd2(baked(), MeshoptEncoder), MeshoptDecoder, frame, rect);
  assert.ok(r.decoded); assert.equal(buildPoseIndex(r.decoded!).u.length, 4);
});

test('G2b: bakedSurface skips only surface passes; every overlay layer is byte-identical to the full build', { timeout: 300_000 }, async () => {
  const { existsSync, readFileSync } = await import('node:fs');
  const { gunzipSync } = await import('node:zlib');
  const ROOT = 'public/data/extracts/amsterdam';
  if (!existsSync(`${ROOT}/roads-v1/cells.json`)) return;
  const { GroundStore } = await import('./groundStore');
  const { buildCell } = await import('./groundCell');
  const { V2_SURFACE_LAYERS } = await import('./groundV2Loader');
  const { setSourceTracing, sourceOfCode } = await import('./sourceTrace');
  const read = async (p: string) => { const b = readFileSync(`${ROOT}/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const input = await store.cellInput('-1_1', 0, 'full');
  // A quay's coping lies on the pavement as drawn (quayCap.ts), and the skipping build has none: both leave it on the relief.
  setSourceTracing(true);
  let full: BuiltCell, skip: BuiltCell;
  try { full = buildCell({ ...input, copingOnPaving: false }); skip = buildCell({ ...input, bakedSurface: true }); } finally { setSourceTracing(false); }
  const same = (a?: PackedMesh, b?: PackedMesh) => !!a && !!b && Buffer.from(a.positions.buffer, a.positions.byteOffset, a.positions.byteLength).equals(Buffer.from(b.positions.buffer, b.positions.byteOffset, b.positions.byteLength)) && Buffer.from(a.indices.buffer, a.indices.byteOffset, a.indices.byteLength).equals(Buffer.from(b.indices.buffer, b.indices.byteOffset, b.indices.byteLength));
  let overlays = 0;
  for (const [layer, m] of Object.entries(full.layers) as [string, PackedMesh][]) {
    if (V2_SURFACE_LAYERS.has(layer as never)) continue;
    overlays++;
    assert.ok(same(m, (skip.layers as Record<string, PackedMesh>)[layer]), `${layer} differs`);
  }
  assert.ok(overlays >= 4);
  // No pocket triangle is built, and OSM area fill only along the cell's edge: the overhang its neighbours rely on.
  const [x0, y0, x1, y1] = store.cellRect('-1_1'), EDGE_M = 8;
  for (const [layer, src] of Object.entries(skip.sources ?? {})) {
    const m = (skip.layers as Record<string, PackedMesh>)[layer], p = m.positions;
    src.forEach((c, t) => {
      const from = sourceOfCode(c) as string;
      if (layer === 'park' || !['osmArea', 'pocket'].includes(from)) return;
      assert.notEqual(from, 'pocket', `${layer}: pocket`);
      const [a, b, d] = [0, 1, 2].map(k => m.indices[3 * t + k] * 3);
      const mx = (p[a] + p[b] + p[d]) / 3, my = (p[a + 1] + p[b + 1] + p[d + 1]) / 3;
      assert.ok(Math.min(mx - x0, x1 - mx, my - y0, y1 - my) < EDGE_M, `${layer}: ${from} at ${mx.toFixed(1)},${my.toFixed(1)}, inside the cell`);
    });
  }
  assert.ok((skip.stats.triangles) < full.stats.triangles);
});

test('own zone: the worker keeps its surface where its heights leave the relief the bake stood on (frames 2026-12-17)', async () => {
  const { v2OwnZone, groundV2Keep, rasterAt } = await import('./groundV2Keep');
  // A flat relief at 3 m and a floor cap (the register's street level, 0 m) over 40..60 × 40..60: the bake is capped
  // there, the worker (no registered decks) is not, so the cap ring is the worker's own.
  const surface = { relief: () => 3, height: () => 3, streetHeight: () => 3, ground: () => 3, cutFloor: () => NaN } as unknown as Parameters<typeof v2OwnZone>[0]['surface'];
  const input = { rect, surface, decks: [], cuts: [], project: (p: [number, number]) => [p[0] * 1e6, p[1] * 1e6] as [number, number] };
  assert.equal(v2OwnZone(input), null, 'no deck, cut or cap: nothing is the worker\'s own');
  const cap = { id: 'c', ring: [[40, 40], [60, 40], [60, 60], [40, 60]] as [number, number][], box: [40, 40, 60, 60] as Rect, z: 0 };
  const zone = v2OwnZone(input, [cap])!;
  assert.ok(zone && rasterAt(zone, 50, 50) && rasterAt(zone, 39, 50), 'the ring, grown');
  assert.ok(!rasterAt(zone, 10, 10) && !rasterAt(zone, 70, 50));
  // The baked square's two triangles both reach the ring: neither is drawn, and every worker triangle they covered stays.
  await MeshoptDecoder.ready;
  const dec = decodeGrd2(encodeGrd2(baked(), MeshoptEncoder), MeshoptDecoder), keep = groundV2Keep(dec, rect, zone);
  assert.equal(keep.dropped, 2);
  const r = applyGroundV2(built(), dec, MeshoptDecoder, frame, rect, keep);
  assert.equal(r.used, true); assert.equal(r.bakedDropped, 2); assert.equal(r.triangles, 0);
  assert.equal(r.cell.layers.land!.indices.length, 6, 'the worker land stays where the baked triangles were dropped');
  assert.equal(r.own, 0, 'nothing baked is left over it: it stays uncovered');
});

test('own zone, G2c (a file baked on the worker\'s surface): a deck ramp and an open cut strip are the bake\'s; a cap ring, a deck\'s hole and a covered roof stay the worker\'s', async () => {
  const { v2OwnZone, rasterAt } = await import('./groundV2Keep');
  // A ramp (deck lift) over 10..30 × 10..30: height = streetHeight = ground + 2; a hole range over 70..90 × 10..30:
  // height lifted, streetHeight on the ground; an open cut strip over 40..60 × 70..90 (height = the floor, ground the
  // wall top); a covered roof over 10..30 × 70..90.
  const inBox = (x: number, y: number, a: number, b: number, c: number, d: number) => x >= a && x <= c && y >= b && y <= d;
  const ground = () => 3;
  const height = (x: number, y: number) => (inBox(x, y, 10, 10, 30, 30) || inBox(x, y, 70, 10, 90, 30) ? 5 : inBox(x, y, 40, 70, 60, 90) ? -1 : 3);
  const streetHeight = (x: number, y: number) => (inBox(x, y, 70, 10, 90, 30) ? 3 : height(x, y));
  const surface = { relief: () => 3, ground, height, streetHeight, deckWeight: (x: number, y: number) => (inBox(x, y, 9, 9, 31, 31) || inBox(x, y, 69, 9, 91, 31) ? 1 : 0), cutFloor: (x: number, y: number) => (inBox(x, y, 40, 70, 60, 90) ? -1 : NaN), coverFloor: (x: number, y: number) => (inBox(x, y, 10, 70, 30, 90) ? 0 : NaN) } as unknown as Parameters<typeof v2OwnZone>[0]['surface'];
  const deck = (b: [number, number, number, number]) => ({ profile: { bbox: b, x: [b[0], b[2]], y: [(b[1] + b[3]) / 2, (b[1] + b[3]) / 2], halfWidth: [10, 10] } });
  const cut = (b: [number, number, number, number]) => ({ bbox: b, x: [b[0], b[2]], y: [(b[1] + b[3]) / 2, (b[1] + b[3]) / 2], s: [0, b[2] - b[0]], floor: [-1, -1], left: [10, 10], right: [10, 10], portals: [] });
  const input = { rect, surface, decks: [deck([10, 10, 30, 30]), deck([70, 10, 90, 30])], cuts: [cut([40, 70, 60, 90]), cut([10, 70, 30, 90])], project: (p: [number, number]) => [p[0] * 1e6, p[1] * 1e6] as [number, number] } as unknown as Parameters<typeof v2OwnZone>[0];
  const g2a = v2OwnZone(input)!, g2c = v2OwnZone(input, [], true)!;
  for (const [x, y] of [[20, 20], [80, 20], [50, 80]]) assert.ok(rasterAt(g2a, x, y), `G2a: ${x},${y} the worker's`);
  assert.ok(!rasterAt(g2c, 20, 20), 'G2c: the ramp is the bake\'s');
  assert.ok(!rasterAt(g2c, 50, 80), 'G2c: the open cut strip is the bake\'s');
  assert.ok(rasterAt(g2c, 80, 20), 'G2c: the hole range stays the worker\'s (streetHeight leaves the bake there)');
  assert.ok(rasterAt(g2c, 20, 80), 'G2c: the covered roof stays the worker\'s (the passage floor under it)');
});

test('own zone: a baked triangle clear of the zone is drawn, the worker triangle under it dropped', async () => {
  const { groundV2Keep } = await import('./groundV2Keep');
  await MeshoptDecoder.ready;
  // Four baked triangles (the square cut at its centre); a zone in the lower-left corner only.
  const c = baked();
  c.u = Uint16Array.from([0, GRID_Q, GRID_Q, 0, GRID_Q / 2]); c.v = Uint16Array.from([0, 0, GRID_Q, GRID_Q, GRID_Q / 2]); c.zMm = Int32Array.from([1000, 1000, 1000, 1000, 1000]);
  c.oct = Int8Array.from([...c.oct, c.oct[0], c.oct[1]]);
  c.indices = Uint32Array.from([0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]); c.groups = [{ layer: 'asphalt', kind: 0, tile: 0, first: 0, count: 4 }];
  const dec = decodeGrd2(encodeGrd2(c, MeshoptEncoder), MeshoptDecoder);
  const zone = { x0: 0, y0: 0, res: 1, nx: 100, ny: 100, bits: new Uint8Array(100 * 100) };
  for (let j = 0; j < 4; j++) for (let i = 45; i < 55; i++) zone.bits[j * 100 + i] = 1; // along the south edge's middle: the south triangle only
  const keep = groundV2Keep(dec, rect, zone);
  assert.equal(keep.dropped, 1);
  const cell = built();
  cell.layers.land = quad(70, 40, 80, 60, 1); // under the east baked triangle, clear of the zone
  const r = applyGroundV2(cell, dec, MeshoptDecoder, frame, rect, keep);
  assert.equal(r.triangles, 3); assert.equal(r.cell.layers.land, undefined);
});

test('outsideRect: a dropped worker triangle keeps its part past the cell edge (the phone Overschiestraat teeth)', async () => {
  const { outsideRect } = await import('./groundV2Loader');
  const area = (p: number[], pieces: ReturnType<typeof outsideRect>) => pieces.reduce((s, t) => {
    const pt = (w: (typeof t)[number]) => [0, 1].map(k => w[3] * p[3 * w[0] + k] + w[4] * p[3 * w[1] + k] + w[5] * p[3 * w[2] + k]);
    const [a, b, c] = t.map(pt);
    return s + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
  }, 0);
  const p = [90, 10, 0, 110, 10, 0, 90, 30, 0]; // a right triangle of 200 m² across the east edge (x = 100)
  assert.equal(outsideRect([10, 10, 0, 20, 10, 0, 10, 20, 0], 0, 1, 2, [0, 0, 100, 100]).length, 0, 'inside: nothing');
  assert.ok(Math.abs(area(p, outsideRect(p, 0, 1, 2, [0, 0, 100, 100])) - 50) < 1e-9, 'the 50 m² past x = 100');
  const q = [95, 95, 0, 105, 95, 0, 95, 105, 0]; // over the north-east corner: 50 m², the 25 m² square 95..100 inside
  assert.ok(Math.abs(area(q, outsideRect(q, 0, 1, 2, [0, 0, 100, 100])) - 25) < 1e-9, 'east, and north between: no overlap');
  // The loader appends them: a land triangle across the edge under a baked cover keeps only its outer part.
  await MeshoptDecoder.ready;
  const cell = built();
  cell.layers.land = { positions: Float32Array.from(p.map((v, i) => i % 3 === 2 ? 1 : v)), normals: new Float32Array(9), uvs: new Float32Array(6), indices: Uint32Array.from([0, 1, 2]) };
  const r = applyGroundV2(cell, encodeGrd2(baked(), MeshoptEncoder), MeshoptDecoder, frame, rect);
  const land = r.cell.layers.land!;
  assert.ok(land.indices.length >= 3 && [...land.indices].every(i => i >= 3), 'only the new vertices past the edge are drawn');
  for (const i of land.indices) assert.ok(land.positions[3 * i] >= 100 - 1e-4);
});

