// Ground v2: one cell from the store to GRD2 bytes (lane G2a #372). Shared by bake-ground.ts and check-ground-v2.ts.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { MeshoptEncoder } from 'meshoptimizer';
import { GAME_FRAME_SCALE, GAME_ORIGIN, type GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { bakeSurface, type BakedSurface, type SurfaceBakeOptions } from '../../src/canalRecall/ownGround/groundPartition.ts';
import { partitionSources, type PartitionSources } from '../../src/canalRecall/ownGround/groundV2Sources.ts';
import { encodeGrd2, frameOf, tileOfUnits, type Grd2Content, type Grd2Group, GRID_Q, FLAG_WORKER_SURFACE } from '../../src/canalRecall/ownGround/groundV2Format.ts';
import { GROUND_LAYERS, type GroundLayer } from '../../src/canalRecall/ownGround/groundCell.ts';
import { CROSSINGS } from '../../src/canalRecall/ownGround/crossings.ts';
import { cappedRelief, floorCapsNear, type FloorCap } from '../../src/canalRecall/ownGround/groundV2Caps.ts';
import { cellConstraints, cutConstraints, listProvider, type LevelRegion } from '../../src/canalRecall/ownGround/groundConstraints.ts';
import { v2Heights, type V2Heights } from '../../src/canalRecall/ownGround/groundV2Height.ts';

export const frame = frameOf(GAME_ORIGIN, GAME_FRAME_SCALE);
/** The bake's own sources: a change rebakes every cell (--changed) and its neighbours. */
export const CODE = ['src/canalRecall/ownGround/groundPartition.ts', 'src/canalRecall/ownGround/groundV2Sources.ts', 'src/canalRecall/ownGround/groundV2Format.ts', 'scripts/own-ground/groundV2BakeCell.ts', 'src/canalRecall/ownGround/groundV2Caps.ts', 'src/canalRecall/ownGround/groundV2Height.ts', 'src/canalRecall/ownGround/groundConstraints.ts'];
export function codeDigest(opt: SurfaceBakeOptions): Uint8Array {
  const h = createHash('sha256'); for (const f of CODE) h.update(readFileSync(f)); h.update(JSON.stringify(opt)); return h.digest().subarray(0, 16);
}

/** Order triangles by (kind, layer, tile), each group's triangles in vertex-cache order, vertices in first-use order. */
export function toContent(b: BakedSurface, groupsLayer: readonly GroundLayer[], lod: 0 | 1, reorder: boolean, codeHash?: Uint8Array): Grd2Content {
  type Tri = { a: number; b: number; c: number; layer: number; kind: 0 | 1; tile: number };
  const tris: Tri[] = [];
  const tileOf = (a: number, bb: number, c: number) => tileOfUnits((b.u[a] + b.u[bb] + b.u[c]) / 3, (b.v[a] + b.v[bb] + b.v[c]) / 3);
  // Counter-clockwise in the game frame (x east, y north): three.js front faces, normals up.
  const ccw = (a: number, bb: number, c: number) => (b.u[bb] - b.u[a]) * (b.v[c] - b.v[a]) - (b.u[c] - b.u[a]) * (b.v[bb] - b.v[a]) >= 0;
  for (let k = 0; k < b.triGroup.length; k++) {
    let [p, q, r] = [b.tris[3 * k], b.tris[3 * k + 1], b.tris[3 * k + 2]];
    if (!ccw(p, q, r)) [q, r] = [r, q];
    tris.push({ a: p, b: q, c: r, layer: GROUND_LAYERS.indexOf(groupsLayer[b.triGroup[k]]), kind: 0, tile: tileOf(p, q, r) });
  }
  for (let k = 0; k < b.stepLayer.length; k++) { const [p, q, r] = [b.steps[3 * k], b.steps[3 * k + 1], b.steps[3 * k + 2]]; tris.push({ a: p, b: q, c: r, layer: GROUND_LAYERS.indexOf(b.stepLayer[k]), kind: 1, tile: tileOf(p, q, r) }); }
  tris.sort((x, y) => x.kind - y.kind || x.layer - y.layer || x.tile - y.tile);
  const groups: Grd2Group[] = [];
  for (let i = 0; i < tris.length;) {
    let j = i; while (j < tris.length && tris[j].kind === tris[i].kind && tris[j].layer === tris[i].layer && tris[j].tile === tris[i].tile) j++;
    groups.push({ layer: GROUND_LAYERS[tris[i].layer], kind: tris[i].kind, tile: tris[i].tile, first: i, count: j - i });
    i = j;
  }
  let idx = new Uint32Array(tris.length * 3); tris.forEach((t, i) => { idx[3 * i] = t.a; idx[3 * i + 1] = t.b; idx[3 * i + 2] = t.c; });
  if (reorder) {
    // Vertex-cache order within each group (meshopt), then every vertex renumbered by first use (vertex-fetch order).
    for (const g of groups) {
      const sub = idx.slice(g.first * 3, (g.first + g.count) * 3);
      const used = [...new Set(sub)].sort((p, q) => p - q), local = new Map(used.map((v, i) => [v, i]));
      const loc = Uint32Array.from(sub, v => local.get(v)!);
      const [remap] = MeshoptEncoder.reorderMesh(loc, true, false);
      const inv = new Uint32Array(used.length); for (let i = 0; i < used.length; i++) if (remap[i] !== 0xffffffff) inv[remap[i]] = used[i];
      for (let i = 0; i < loc.length; i++) idx[g.first * 3 + i] = inv[loc[i]];
    }
  }
  const V = b.u.length, newId = new Int32Array(V).fill(-1); let n = 0;
  const order: number[] = [];
  if (reorder) { for (let i = 0; i < idx.length; i++) if (newId[idx[i]] < 0) { newId[idx[i]] = n++; order.push(idx[i]); } }
  for (let v = 0; v < V; v++) if (newId[v] < 0) { newId[v] = n++; order.push(v); }
  idx = idx.map(v => newId[v]);
  const u = Uint16Array.from(order, v => b.u[v]), vv = Uint16Array.from(order, v => b.v[v]), zMm = Int32Array.from(order, v => b.zMm[v]);
  const oct = new Int8Array(2 * V); order.forEach((v, i) => { oct[2 * i] = b.oct[2 * v]; oct[2 * i + 1] = b.oct[2 * v + 1]; });
  // Seams: per side, the vertex ids in order along it (by the other coordinate, then z).
  const side = (test: (i: number) => boolean, along: (i: number) => number) => { const ids: number[] = []; for (let i = 0; i < V; i++) if (test(i)) ids.push(i); ids.sort((p, q) => along(p) - along(q) || zMm[p] - zMm[q]); return Uint32Array.from(ids); };
  const seams: Grd2Content['seams'] = [side(i => u[i] === 0, i => vv[i]), side(i => u[i] === GRID_Q, i => vv[i]), side(i => vv[i] === 0, i => u[i]), side(i => vv[i] === GRID_Q, i => u[i])];
  return { key: b.key, lod, levels: lod === 0 ? 2 : 1, frame, rect: b.rect, u, v: vv, zMm, oct, indices: idx, groups, seams, ...(codeHash ? { codeHash } : {}) };
}

/**
 * The cell's level regions (G2c): every open cut strip near the cell on the floor (`floor`), then every cut's relief
 * region on the cut's relief (`cutGround`; groundConstraints.ts cutConstraints over the cell's cuts, cellConstraints'
 * order; groundV2Height.ts). Covered regions add no break: the ground runs over a covered passage's roof at the lid
 * (the worker keeps the passage under it, groundV2Keep.ts).
 */
export function cutRegions(input: { rect: [number, number, number, number]; cuts?: readonly import('../../src/canalRecall/ownGround/tunnels.ts').Cut[] }, hs: Pick<V2Heights, 'floor' | 'cutGround'>) {
  const cons = cellConstraints(input.rect, [listProvider('cuts', (input.cuts ?? []).flatMap(c => cutConstraints(c)))], 2).filter((c): c is LevelRegion => c.type === 'level');
  return [...cons.filter(c => c.level.kind === 'stations').map(c => ({ ring: c.ring, z: hs.floor, kind: 'floor' as const })), ...cons.filter(c => c.level.kind === 'relief').map(c => ({ ring: c.ring, z: hs.cutGround, kind: 'relief' as const }))];
}

/**
 * The cell's input with the 5×5 neighbourhood's surface sources (cellInput carries the 3×3): a polygon or kerb run
 * owned by a cell two away can still cross a seam, and both neighbours must see it (seam determinism).
 */
/** Neighbour rings loaded around the cell: 2 = the 5×5 (GROUND_V2_WIDEN=3 for the 7×7; 7×7 changed no seam measured). */
export const WIDEN = Number(process.env.GROUND_V2_WIDEN ?? 2);
const ringAround = (key: string, n: number): string[] => {
  const [cx, cy] = key.split('_').map(Number), ring: string[] = [];
  for (let dx = -n; dx <= n; dx++) for (let dy = -n; dy <= n; dy++) if (Math.max(Math.abs(dx), Math.abs(dy)) >= 2) ring.push(`${cx + dx}_${cy + dy}`);
  return ring;
};

/**
 * The cell's input as the bake reads its heights. G2c: the cuts of the 5×5 are planned first (a cut reaching a seam
 * has its portal within one cell of either neighbour, and an overlap's lower-keyed plan one further), so both
 * neighbours, the audit and the check stand on the same cuts whatever the store prepared before.
 */
export async function bakeInput(store: GroundStore, key: string, g2c = true) {
  if (g2c) for (const k of ringAround(key, 2)) if (store.covers(k)) await store.planCutsFor(k);
  return store.cellInput(key, 0);
}

/** The surface a baked file stood on: G2c's (FLAG_WORKER_SURFACE: groundV2Height.ts, caps on) or G2a's capped relief. */
export function bakedGround(input: Awaited<ReturnType<GroundStore['cellInput']>>, flags: number, caps = true): (x: number, y: number) => number {
  const cs = caps ? floorCapsNear(CROSSINGS, input.project, input.surface.datumNAP, input.rect, 2) : [];
  return flags & FLAG_WORKER_SURFACE ? v2Heights(input.surface, input.cuts ?? [], cs).ground : cappedRelief(input.surface.relief, cs);
}

/** The vertical faces the worker draws at a G2c file's floor regions (open cut strips' walls and headwalls): the audit's step lines. */
export function bakedWalls(input: Awaited<ReturnType<GroundStore['cellInput']>>, flags: number): [number, number][][] {
  if (!(flags & FLAG_WORKER_SURFACE)) return [];
  const cons = cellConstraints(input.rect, [listProvider('cuts', (input.cuts ?? []).flatMap(c => cutConstraints(c)))], 2);
  return cons.filter((c): c is LevelRegion => c.type === 'level' && c.level.kind === 'stations').map(c => c.ring.map(p => [p[0], p[1]] as [number, number]));
}

export async function widenedInput(store: GroundStore, key: string, g2c = false) {
  const ring = ringAround(key, WIDEN);
  const input = await bakeInput(store, key, g2c);
  const [roads, parks, yards, open, osm, water] = await Promise.all([
    Promise.all(ring.map(k => store.roadCell(k))), Promise.all(ring.map(k => store.parkCell(k))), Promise.all(ring.map(k => store.courtyardCell(k))),
    Promise.all(ring.map(k => store.openGroundCell(k))), Promise.all(ring.map(k => store.osmCell(k))), Promise.all(ring.map(k => store.waterCell(k))),
  ]);
  return { ...input, roadsAround: [...(input.roadsAround ?? []), ...roads], parksAround: [...(input.parksAround ?? []), ...parks], courtyardsAround: [...(input.courtyardsAround ?? []), ...yards],
    openGroundAround: [...(input.openGroundAround ?? []), ...open], osmAround: [...input.osmAround, ...osm.filter((o): o is NonNullable<typeof o> => !!o)], waterAround: [...input.waterAround, ...water.filter((w): w is NonNullable<typeof w> => !!w)] };
}

export interface BakedCellFile { key: string; lod: 0 | 1; caps: FloorCap[]; /** G2c: the open cut strips baked as level regions. */ regions: number; baked: BakedSurface; src: PartitionSources; inputsHash: Uint8Array; fileGz: Buffer; rawGz: number; meshoptGz: number; inputMs: number; bakeMs: number }

/** Bake one cell to its gzipped GRD2 file, measuring the byte variants (raw u16 + gzip, meshopt without and with the reorder). */
export async function bakeCellFile(store: GroundStore, key: string, lod: 0 | 1, opt: SurfaceBakeOptions, o: { kerbBand: boolean; codeHash: Uint8Array; skipIfInputs?: (hash: Uint8Array) => boolean; /** Floor caps from the crossing register (groundV2Caps.ts); default on, false: the round-1 relief. */ caps?: boolean;
  /** G2c (default on): drape on the worker's riding surface (groundV2Height.ts) with the open cut strips as level regions; false: the G2a relief. */ g2c?: boolean }): Promise<BakedCellFile | null> {
  await MeshoptEncoder.ready;
  const t0 = performance.now();
  const g2c = o.g2c !== false;
  const input = await widenedInput(store, key, g2c);
  const src = partitionSources(input, { kerbBand: o.kerbBand && lod === 0, levels: lod === 0 });
  // Caps reaching into the cell (the 2 m seam grid's vertices on a neighbour's cap must agree: pad by one grid step).
  const caps = o.caps === false ? [] : floorCapsNear(CROSSINGS, input.project, input.surface.datumNAP, input.rect, 2);
  const hs = g2c ? v2Heights(input.surface, input.cuts ?? [], caps) : null;
  const bare = hs ? hs.outside : input.surface.relief, relief = hs ? hs.ground : cappedRelief(input.surface.relief, caps);
  const regions = hs ? cutRegions(input, hs) : [];
  const inHash = createHash('sha256'); inHash.update(JSON.stringify([src.groups, src.features.map(f => [f.group, f.id, f.rings])]));
  { const [x0, y0, x1, y1] = input.rect; const zs: number[] = []; for (let x = x0; x <= x1; x += 16) for (let y = y0; y <= y1; y += 16) zs.push(Math.round(relief(x, y) * 1000)); inHash.update(Int32Array.from(zs)); inHash.update(JSON.stringify(caps)); if (regions.length) inHash.update(JSON.stringify(regions.map(r => r.ring))); }
  const inputsHash = inHash.digest().subarray(0, 16);
  if (o.skipIfInputs?.(inputsHash)) return null;
  const t1 = performance.now();
  const baked = bakeSurface({ key, rect: input.rect, groups: src.groups, features: src.features, restGroup: src.restGroup, height: relief, levelZ: src.levelZ, ...(caps.length || regions.length ? { relief: bare, caps: caps.map(c => ({ ring: c.ring, z: c.z })) } : {}), ...(regions.length ? { regions } : {}) }, opt);
  const t2 = performance.now();
  const layers = src.groups.map(g => g.layer ?? 'water');
  const plain = toContent(baked, layers, lod, false), re = toContent(baked, layers, lod, true, o.codeHash);
  const rawGz = gzipSync(encodeGrd2(plain), { level: 9 }).length;
  const meshoptGz = gzipSync(encodeGrd2(plain, MeshoptEncoder), { level: 9 }).length;
  const fileGz = gzipSync(encodeGrd2({ ...re, inputsHash, ...(g2c ? { flags: FLAG_WORKER_SURFACE } : {}) }, MeshoptEncoder), { level: 9 });
  return { key, lod, caps, regions: regions.length, baked, src, inputsHash, fileGz, rawGz, meshoptGz, inputMs: Math.round(t1 - t0), bakeMs: Math.round(t2 - t1) };
}
