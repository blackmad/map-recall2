// Culled tiles of one three.js geometry (CANAL-RECALL-7): the geometry's triangles cut into an n×n grid
// (ownGround/cellTiles.ts) as sibling geometries over the same vertex attributes, each with its own index and bounding
// sphere, so three.js frustum-culls the tiles off screen. Used by the own ground (one geometry per cell layer) and the
// facade chunks. THREE is injected; nothing is copied but the index.

import { splitIntoTiles, type CellTile } from '../ownGround/cellTiles.js';
import { urlParams } from '../urlParams.ts';

/**
 * The tiles of `base` (an indexed BufferGeometry whose position is a plain or interleaved float attribute at offset 0),
 * or null when it is not worth cutting (n ≤ 1, fewer than `minTriangles`, no index, or no readable position array).
 * `groups` keeps each vertex range (a building) whole in one tile (cellTiles.ts). The tiles share `base`'s attribute objects (one GPU buffer each); `base`'s own index is not used by them. Groups and
 * draw ranges are not carried over: a geometry with groups is left whole.
 */
/** The index partition behind tileGeometry (null when unfit), for drawAsSpans. */
export function rawTiles(base: any, n: number, minTriangles: number, groups?: readonly { start: number; count: number }[], precomputed?: CellTile[] | null): CellTile[] | null {
  if (n <= 1 || !base?.index?.array || base.groups?.length) return null;
  // Cut where the mesh was built (ownGround/cellTiles.ts layerTiles: the same call on the same arrays).
  if (precomputed !== undefined) return precomputed;
  const position = base.attributes.position;
  if (!position || position.itemSize !== 3) return null;
  const interleaved = !!position.isInterleavedBufferAttribute;
  if (interleaved && position.offset !== 0) return null;
  const array = interleaved ? position.data.array : position.array;
  if (!array || !(array instanceof Float32Array)) return null;
  const range = base.drawRange;
  if (range && (range.start !== 0 || (Number.isFinite(range.count) && range.count < base.index.count))) return null;
  return splitIntoTiles(array, base.index.array, n, minTriangles, interleaved ? position.data.stride : 3, groups);
}

export function tileGeometry(THREE: any, base: any, n: number, minTriangles: number, groups?: readonly { start: number; count: number }[], precomputed?: CellTile[] | null): any[] | null {
  const tiles = rawTiles(base, n, minTriangles, groups, precomputed);
  if (!tiles) return null;
  return tiles.map(t => {
    const g = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(base.attributes)) g.setAttribute(name, attribute);
    for (const [name, list] of Object.entries(base.morphAttributes ?? {})) g.morphAttributes[name] = list;
    g.setIndex(new THREE.BufferAttribute(t.indices, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...t.center), t.radius);
    g.userData = { ...base.userData, tileOf: base.uuid };
    return g;
  });
}

/**
 * How a heavy merged mesh is cut on this device: `spans` on a desktop (one draw call per mesh over the span of its
 * index on screen, drawAsSpans: a desktop frame is bound by draw calls on the CPU), `tiles` on a touch device (child
 * meshes for the tiles on screen only, drawAsTiles: its frame is bound by GPU triangles). `?tileDraw=spans|tiles` (or
 * `window.__canalRecallTileDraw` before load) overrides it.
 */
export type TileDraw = 'spans' | 'tiles';
export function tileDrawFlag(): TileDraw {
  const g = globalThis as { __canalRecallTileDraw?: string; matchMedia?: (query: string) => { matches: boolean }; location?: { search?: string } };
  const asked = g.__canalRecallTileDraw ?? (g.location?.search ? urlParams(g.location.search).get('tileDraw') : null);
  if (asked === 'spans' || asked === 'tiles') return asked;
  return g.matchMedia?.('(pointer: coarse)')?.matches ? 'tiles' : 'spans';
}

/**
 * Cut `owner` the device's way (tileDrawFlag): spans (the index rewritten in place before upload) or tiles (child
 * meshes). Returns false when the mesh is not worth cutting. `groups` keeps vertex ranges whole (a building);
 * `release` / `tilesOnly` as drawAsTiles.
 */
export function cutMesh(THREE: any, owner: any, n: number, minTriangles: number, options: { groups?: readonly { start: number; count: number }[]; release?: boolean; tilesOnly?: boolean; draw?: TileDraw; /** The partition, already computed off the main thread (undefined: compute it here). */ tiles?: CellTile[] | null } = {}): boolean {
  const draw = options.draw ?? tileDrawFlag();
  if (draw === 'spans') {
    const tiles = rawTiles(owner.geometry, n, minTriangles, options.groups, options.tiles);
    if (!tiles || tiles.length < 2) return false;
    drawAsSpans(THREE, owner, tiles, n);
    return true;
  }
  const tiles = tileGeometry(THREE, owner.geometry, n, minTriangles, options.groups, options.tiles);
  if (!tiles) return false;
  drawAsTiles(THREE, owner, tiles, options);
  return true;
}

/** The layer a tiled owner mesh moves to so the camera skips it (three.js still walks, and draws, its children). */
export const TILE_OWNER_LAYER = 31;

/**
 * Every tiled owner on the page, on `globalThis`: the own ground, the facades and the shared frame are separate
 * bundles, each with its own copy of this module, and the frame picks the draw for all of them (chooseTileDraws).
 */
type TileRegistry = { owners: Set<any>; mode: TileMode };
/** `auto`: per owner and frame, whole or tiles (chooseTileDraws); `tiles` / `whole`: forced (A/B, diagnostics). */
export type TileMode = 'auto' | 'tiles' | 'whole';
export function tileRegistry(): TileRegistry {
  const g = globalThis as { __canalRecallTiles?: TileRegistry };
  return (g.__canalRecallTiles ??= { owners: new Set(), mode: 'auto' });
}

/**
 * Draw `owner` (a merged mesh kept whole for everything else that reads it: its geometry, `hidden` flags, picking,
 * highlight passes, fades) through `tiles` when that saves work: each tile is a child mesh over the owner's
 * attributes that reads the owner's material and shadow settings live, so a fade clone or a look switch on the owner
 * reaches every tile. While the tiles draw, the owner sits on TILE_OWNER_LAYER, which no camera enables; its other
 * children (highlight passes) still draw. `release` frees each tile's CPU index after its upload; `tilesOnly` (the
 * owner's index freed, a phone) never draws the owner whole.
 */
export function drawAsTiles(THREE: any, owner: any, tiles: any[], options: { release?: boolean; tilesOnly?: boolean } = {}): void {
  const parts: any[] = [];
  let total = 0;
  for (const [i, g] of tiles.entries()) {
    if (options.release) g.index.onUpload(function (this: any) { this.array = null; });
    const tile = new THREE.Mesh(g);
    for (const key of ['material', 'castShadow', 'receiveShadow', 'customDepthMaterial', 'customDistanceMaterial', 'renderOrder'] as const) {
      Object.defineProperty(tile, key, { get: () => owner[key], set: () => {}, configurable: true });
    }
    tile.name = `${owner.name || 'mesh'}/tile-${i}`;
    tile.frustumCulled = true;
    tile.raycast = () => {};
    const triangles = g.index.count / 3;
    total += triangles;
    tile.userData = { tile: true, radius0: g.boundingSphere.radius, triangles };
    owner.add(tile);
    parts.push(tile);
  }
  owner.userData.tiles = parts;
  owner.userData.tileTriangles = total;
  owner.userData.tilesOnly = !!options.tilesOnly;
  setTilesDrawn(owner, true);
  tileRegistry().owners.add(owner);
}

/** Draw `owner` through its tiles (true) or whole (false). */
export function setTilesDrawn(owner: any, drawn: boolean): void {
  const parts: any[] | undefined = owner?.userData?.tiles;
  if (!parts?.length) return;
  if (!drawn && owner.userData.tilesOnly) drawn = true;
  if (owner.userData.tilesDrawn === drawn) return;
  owner.userData.tilesDrawn = drawn;
  for (const t of parts) t.visible = drawn && !t.userData.beyondReach;
  if (drawn) owner.layers.set(TILE_OWNER_LAYER); else owner.layers.set(0);
}

/** Grow every tile's sphere by `margin` metres over its install radius (vertices moved since, e.g. a ground lift). */
export function growTileSpheres(owner: any, margin: number): void {
  for (const t of owner?.userData?.tiles ?? []) t.geometry.boundingSphere.radius = t.userData.radius0 + Math.max(0, margin);
  const spans = owner?.userData?.spans;
  if (!spans?.length) return;
  let changed = false;
  for (const sp of spans) { const r = sp.radius0 + Math.max(0, margin); if (sp.radius !== r) { sp.radius = r; changed = true; } }
  if (changed) owner.userData.spanVersion = (owner.userData.spanVersion ?? 0) + 1;
}

/** Dispose the tiles' own geometry (their index); the shared attributes go with the owner's geometry. */
export function disposeTiles(owner: any): void {
  for (const t of owner?.userData?.tiles ?? []) { owner.remove(t); t.geometry.dispose(); }
  if (owner?.userData) owner.userData.tiles = [];
  tileRegistry().owners.delete(owner);
}

/**
 * Per frame, before the main pass: draw each owner whole when the tiles on screen hold at least `wholeShare` of its
 * triangles (one draw call instead of several, for a few culled triangles), through its tiles otherwise. Uses last
 * frame's world matrices (the choice only moves work between draw calls and triangles; either way the picture is the
 * same). `wholeShare` > 1 always draws tiles. Returns the owners drawn each way.
 */
export function chooseTileDraws(THREE: any, clipFromWorld: any, wholeShare: number, scratch?: { frustum: any; sphere: any; m: any }): { tiled: number; whole: number } {
  const reg = tileRegistry();
  let tiled = 0, whole = 0;
  if (!reg.owners.size) return { tiled, whole };
  const s = scratch ?? { frustum: new THREE.Frustum(), sphere: new THREE.Sphere(), m: new THREE.Matrix4() };
  s.frustum.setFromProjectionMatrix(clipFromWorld);
  for (const owner of reg.owners) {
    if (!owner.parent) continue;
    let drawn = reg.mode !== 'whole';
    if (reg.mode === 'auto' && wholeShare <= 1) {
      let visible = 0;
      for (const t of owner.userData.tiles) if (s.frustum.intersectsSphere(s.sphere.copy(t.geometry.boundingSphere).applyMatrix4(owner.matrixWorld))) visible += t.userData.triangles;
      drawn = visible < wholeShare * owner.userData.tileTriangles;
    }
    setTilesDrawn(owner, drawn);
    if (owner.userData.tilesDrawn) tiled++; else whole++;
  }
  return { tiled, whole };
}

/** The tiles' numbers in serpentine order over the grid cells they came from. */
const serpentineOrder = (tiles: readonly CellTile[], n: number): number[] =>
  tiles.map((_, i) => i).sort((a, b) => serpentine(tiles[a].cell, n) - serpentine(tiles[b].cell, n));

/**
 * Draw `owner` in one call over only the span of its index that holds the tiles on screen (a desktop: bound by draw
 * calls, not triangles). The index is rewritten once, before upload, tile after tile in a serpentine order (rows
 * alternate direction, so tiles side by side on screen sit side by side in the index), each tile's triangles in their
 * original order. Per main-pass draw, `onBeforeRender` sets the draw range from the first to the last tile on screen
 * (none: nothing drawn); the shadow pass draws the whole mesh (`onBeforeShadow`), since off-screen buildings cast
 * shadows onto the screen. One object and one draw call per mesh, as before; only the triangle count changes.
 */
export function drawAsSpans(THREE: any, owner: any, tiles: readonly CellTile[], n: number): void {
  const geometry = owner.geometry, index = geometry.index;
  const spans = writeSpans(tiles, n, index.array);
  index.needsUpdate = true;
  drawSpans(THREE, owner, spans);
}

/** A run of an index, with the sphere (the mesh's own frame) round the vertices it uses. */
export interface IndexSpan { start: number; count: number; center: [number, number, number]; radius: number }

/** Rewrites `index` tile after tile in the serpentine order; what each tile became. Pure: a worker may do it (world/worldCells.ts far). */
export function writeSpans(tiles: readonly CellTile[], n: number, index: Uint16Array | Uint32Array): IndexSpan[] {
  const spans: IndexSpan[] = [];
  let at = 0;
  // The tiles hold copies of the indices (cellTiles.ts), so `index` can be written in place.
  for (const i of serpentineOrder(tiles, n)) {
    const t = tiles[i];
    index.set(t.indices, at);
    spans.push({ start: at, count: t.indices.length, center: t.center, radius: t.radius });
    at += t.indices.length;
  }
  return spans;
}

/** The drawing half of `drawAsSpans`: `owner`'s index already runs span after span (writeSpans). */
export function drawSpans(THREE: any, owner: any, listed: readonly IndexSpan[]): void {
  const geometry = owner.geometry;
  // The callbacks below live as long as the mesh: they capture the spans only, never the tiles' index copies (10 MB of the city overview on a phone).
  const spans: { start: number; count: number; center: any; radius: number; radius0: number; beyond?: boolean }[] =
    listed.map(s => ({ start: s.start, count: s.count, center: new THREE.Vector3(...s.center), radius: s.radius, radius0: s.radius }));
  const frustum = new THREE.Frustum(), sphere = new THREE.Sphere(), clip = new THREE.Matrix4();
  owner.userData.spans = spans;
  owner.onBeforeShadow = () => { geometry.drawRange.start = 0; geometry.drawRange.count = Infinity; };
  // The last range chosen, for the clip ← local matrix and sphere version it was chosen under: meshes sharing this
  // geometry (an overview fill and its casing) and an unchanged camera reuse it instead of testing every span again.
  const memo = { m: new Float64Array(16).fill(NaN), version: -1, start: 0, count: 0 };
  owner.onBeforeRender = (_renderer: any, _scene: any, camera: any) => {
    geometry.drawRange.start = 0; geometry.drawRange.count = Infinity;
    if (tileRegistry().mode === 'whole') return;
    // The frustum in the owner's local frame (clip ← local), so a span's sphere is tested as stored: the same planes
    // as transforming every sphere to world, without the per-span matrix product (a fine span grid is ~1000 spans).
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(owner.matrixWorld);
    const e = clip.elements, version = (owner.userData.spanVersion ?? 0) + (owner.userData.reachVersion ?? 0) * 65536;
    let same = memo.version === version;
    for (let i = 0; same && i < 16; i++) same = memo.m[i] === e[i];
    if (!same) {
      memo.m.set(e); memo.version = version;
      frustum.setFromProjectionMatrix(clip);
      let first = -1, last = -1;
      const reach = owner.userData.tileReach as TileReach | undefined;
      for (let k = 0; k < spans.length; k++) {
        if (reach && beyondReach(spans[k], spans[k].center, spans[k].radius, reach)) continue;
        sphere.center.copy(spans[k].center); sphere.radius = spans[k].radius;
        if (!frustum.intersectsSphere(sphere)) continue;
        if (first < 0) first = k;
        last = k;
      }
      memo.start = first < 0 ? 0 : spans[first].start;
      memo.count = first < 0 ? 0 : spans[last].start + spans[last].count - spans[first].start;
    }
    geometry.drawRange.start = memo.start;
    geometry.drawRange.count = memo.count;
  };
  // Passes that share this geometry (highlight outline/rim, picking) draw the whole range, not the owner's span.
  owner.onAfterRender = () => { geometry.drawRange.start = 0; geometry.drawRange.count = Infinity; };
}

/**
 * A distance limit for one tiled mesh (#129, own ground's small detail): tiles whose sphere lies wholly farther than
 * `r` metres (x/y, the owner's local frame) from (`x`, `y`) are not drawn. Hysteresis: a tile that went beyond comes
 * back only once it is within `r` again, and goes only past `r + h`, so a rider at the edge does not flicker it.
 */
export type TileReach = { x: number; y: number; r: number; h: number };
type ReachState = { beyond?: boolean };

function beyondReach(state: ReachState, center: { x: number; y: number }, radius: number, reach: TileReach): boolean {
  const d = Math.hypot(center.x - reach.x, center.y - reach.y) - radius;
  state.beyond = state.beyond ? d > reach.r : d > reach.r + reach.h;
  return state.beyond;
}

/**
 * Set (or clear, `null`) `owner`'s distance limit, for both draws: spans skip the tiles beyond it in their range;
 * tile meshes beyond it are hidden (and stay hidden while the owner draws whole: then the limit does not apply).
 */
export function setTileReach(owner: any, reach: TileReach | null): void {
  if (!owner?.userData) return;
  if (!reach) {
    if (!owner.userData.tileReach) return;
    delete owner.userData.tileReach;
    for (const sp of owner.userData.spans ?? []) sp.beyond = false;
    for (const t of owner.userData.tiles ?? []) { t.userData.beyondReach = false; t.userData.beyond = false; t.visible = !!owner.userData.tilesDrawn; }
    owner.userData.reachVersion = (owner.userData.reachVersion ?? 0) + 1;
    return;
  }
  const was = owner.userData.tileReach as TileReach | undefined;
  if (was && was.x === reach.x && was.y === reach.y && was.r === reach.r && was.h === reach.h) return;
  owner.userData.tileReach = { ...reach };
  owner.userData.reachVersion = (owner.userData.reachVersion ?? 0) + 1;
  for (const t of owner.userData.tiles ?? []) {
    const bs = t.geometry.boundingSphere;
    const beyond = beyondReach(t.userData, bs.center, bs.radius, reach);
    t.userData.beyondReach = beyond;
    t.visible = !!owner.userData.tilesDrawn && !beyond;
  }
}

/** Position of row-major grid cell `k` along the serpentine (rows alternate direction). */
function serpentine(k: number, n: number): number {
  const j = Math.floor(k / n), i = k % n;
  return j * n + (j % 2 ? n - 1 - i : i);
}
