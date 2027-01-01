/**
 * Model footprints and city-tile lookups shared by check-osm-under-models and build-covers.
 * Moved verbatim out of scripts/check-osm-under-models.ts (2026-10-13, bag-tiles lane); behaviour unchanged.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {ALL_MANUAL_LANDMARKS, MANUAL_LANDMARKS} from '../../src/canalRecall/landmarks/manualModels';
import {SIGNATURE_MODELS} from '../../src/canalRecall/landmarks/signatureModels';
import {PLACED_MODELS} from '../../src/canalRecall/landmarks/placedModels';
import {fullPandId} from '../../src/canalRecall/bagTiles';
import {dropNestedDuplicates} from '../../src/canalRecall/buildingNesting';
import {chunkSpecFor} from '../../src/canalRecall/landmarks/ordinaryChunks';
import {placementFor} from '../../src/canalRecall/landmarks/signaturePlacement';
import type {SignatureModelSpec} from '../../src/canalRecall/landmarks/signaturePlacement';
import {MeshoptDecoder} from 'meshoptimizer';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {soupFromDocument} from './glbSoup';
import {TileIndex, touchingPlain} from './tileIndex';
import {Derived, codeKey, fileKey} from '../gate/derived';
import {clipToParts, type LngLat as LngLatPoint, type PandPart} from '../../src/canalRecall/landmarks/pandParts';
import {nativeRingToLngLat, orientedRectRing, outerRings, ringsFootprint, unionFootprint, soupFootprint, unsuppressedUnder, type Footprint, type Ring, type TileBuilding, type LngLat} from '../../src/canalRecall/landmarks/osmUnderModels';

export const ROOT = path.resolve(import.meta.dirname, '../..');
const TILES = `${ROOT}/public/data/extracts/amsterdam/building-tiles/14`;
export const readJson = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));

export const tileXY = (lon: number, lat: number): [number, number] => {
  const n = 2 ** 14, r = (lat * Math.PI) / 180;
  return [Math.floor(((lon + 180) / 360) * n), Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)];
};
export type Feature = {properties: {id?: string; height?: number; roofShape?: string}; geometry: {type: string; coordinates: unknown}};
// Every building of a tile as the game draws it, read once (scripts/lib/tileIndex.ts holds them and answers the
// lookups below; their behaviour, quirks included, is what it was when they were written out here).
function readTile(x: number, y: number): TileBuilding[] {
  const file = `${TILES}/${x}/${y}.geojson.gz`;
  // The game drops the redundant nested copy (OSM outline vs BAG pand twin) per tile before drawing; so do we.
  const raw: Feature[] = fs.existsSync(file) ? JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString()).features : [];
  const feats = dropNestedDuplicates(raw as never) as unknown as Feature[];
  return feats.filter(f => f.properties.id).map(f => ({id: String(f.properties.id), height: f.properties.height, ...(f.properties.roofShape ? {roofShape: f.properties.roofShape} : {}), rings: outerRings(f.geometry)})).filter(b => b.rings.length);
}
const tiles = new TileIndex(readTile);
export const tileBuildings = (x: number, y: number): TileBuilding[] => tiles.tile(x, y);
const windowOf = (bounds: {w: number; s: number; e: number; n: number}) => {
  const [x0, y1] = tileXY(bounds.w, bounds.s), [x1, y0] = tileXY(bounds.e, bounds.n);
  return [x0, x1, y0, y1] as const;
};
/** Every building of the tiles the bounds lie in (not only those inside the bounds). The list is shared: do not change it. */
export const buildingsIn = (bounds: {w: number; s: number; e: number; n: number}): readonly TileBuilding[] => tiles.inWindow(windowOf(bounds));
/** Tile polygons by id, for resolving a model's own suppressed buildings: whatever `indexAround` has indexed so far. */
export const byIdIndex = {get: (id: string): TileBuilding | undefined => tiles.get(id)};
export function indexAround(centre: LngLat, radiusDeg = .004) {
  tiles.index(windowOf({w: centre[0] - radiusDeg, e: centre[0] + radiusDeg, s: centre[1] - radiusDeg, n: centre[1] + radiusDeg}));
}

// ---- GLB occupancy (surveyed placement: origin at the anchor, +X east, +Z south, turned by northOffset) -----------
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
export async function glbFootprint(spec: SignatureModelSpec): Promise<Footprint | null> {
  if (!spec.surveyed && !spec.footprint) return null;
  const file = `${ROOT}/public/canal-drive/${spec.modelUrl.replace(/^\.\//, '').replace(/\?.*$/, '')}`;
  if (!fs.existsSync(file)) return null;
  const {positions, indices} = soupFromDocument(await io.read(file));
  if (spec.surveyed) return soupFootprint(positions, indices, spec.surveyed.anchor, spec.surveyed.northOffsetDegrees ?? 0, {mirror: spec.mirror, basis: spec.surveyed.horizontalBasis});
  // Fitted model (signaturePlacement.placementFor): scaled to the footprint width, bbox centred on the placement anchor.
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) { const k = i % 3; if (positions[i] < min[k]) min[k] = positions[i]; if (positions[i] > max[k]) max[k] = positions[i]; }
  const placement = placementFor(spec, {min: min as never, max: max as never});
  const cx = (min[0] + max[0]) / 2, cz = (min[2] + max[2]) / 2, k = placement.scale, fitted = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 3) { fitted[i] = (positions[i] - cx) * k; fitted[i + 1] = (positions[i + 1] - min[1]) * k; fitted[i + 2] = (positions[i + 2] - cz) * k; }
  return soupFootprint(fitted, indices, placement.anchor as LngLat, placement.modelRotationDegrees - 90, {mirror: spec.mirror});
}

// ---- model list -------------------------------------------------------------------------------------------------
export interface Placed { id: string; kind: string; suppress: Set<string>; fp: Footprint | null; source: string; centre: LngLat }
const manualIds = new Set(ALL_MANUAL_LANDMARKS.map(m => m.id));
const signatureIds = new Set(SIGNATURE_MODELS.map(m => m.id));
export const kindOf = (spec: SignatureModelSpec): string => spec.id.startsWith('chunk-') ? 'street-chunk'
  : spec.assetKind === 'ordinary-building' ? (manualIds.has(spec.id) ? 'manual-ordinary' : spec.buildingCategory === 'street-survey' ? 'street-house' : 'ordinary')
  : manualIds.has(spec.id) ? (spec.id.startsWith('olvg') ? 'hospital' : 'manual-landmark') : signatureIds.has(spec.id) ? 'surveyed-3dw' : 'other';
export function allSpecs(): SignatureModelSpec[] {
  const chunksFile = `${ROOT}/public/canal-drive/ordinary-buildings-data/chunks.json`;
  const chunkSpecs = fs.existsSync(chunksFile) ? (readJson(chunksFile).chunks as Parameters<typeof chunkSpecFor>[0][]).map(chunkSpecFor) : [];
  const seen = new Set<string>();
  // PLACED_MODELS = surveyed + manual landmarks/ordinary + ordinary catalogue; add the held-out manual categories and chunks.
  return [...PLACED_MODELS, ...MANUAL_LANDMARKS, ...chunkSpecs].filter(m => !seen.has(m.id) && !!seen.add(m.id));
}

type LngLatRing = LngLatPoint[];
/** A split landmark's declared parts (catalogue `pandParts`), else undefined. */
const partsOf = (spec: SignatureModelSpec): PandPart[] | undefined => (spec as {pandParts?: PandPart[]}).pandParts;

export async function footprintOf(spec: SignatureModelSpec, force = false): Promise<{fp: Footprint | null; source: string; named: Record<string, Footprint>}> {
  const parts: Footprint[] = [], src: string[] = [], named: Record<string, Footprint> = {};
  const native = `${ROOT}/scripts/landmarks/${spec.id}-footprints.json`;
  if (fs.existsSync(native)) {
    const F = readJson(native);
    // A split landmark (pandParts) stands on its part only; its native ring is the whole pand.
    if (F.nativeRing && F.anchor) { parts.push(named.native = ringsFootprint(clipToParts([nativeRingToLngLat(F.nativeRing, F.anchor)] as LngLatRing[], partsOf(spec)))); src.push('native'); }
  }
  const plan = spec.buildingFootprint ? clipToParts(outerRings(spec.buildingFootprint as {type: string; coordinates: unknown}) as LngLatRing[], partsOf(spec)) : [];
  if (plan.length) { parts.push(ringsFootprint(plan)); src.push('plan'); }
  if (!plan.length || force) { const g = await glbFootprint(spec); if (g) { parts.push(named.glb = g); src.push('glb'); } }
  const f = spec.footprint;
  if (!parts.length && f && spec.assetKind !== 'ordinary-building') { parts.push(ringsFootprint([orientedRectRing(f.centre, f.headingDegrees, f.lengthMetres, f.widthMetres)])); src.push('rect'); }
  return parts.length ? {fp: unionFootprint(parts), source: src.join('+'), named} : {fp: null, source: 'none', named};
}

// ---- remembered footprints (scripts/gate/derived.ts) ------------------------------------------------------------
// The audits over every placed model (check-osm-under-models, check-landmark-abutters) ran in full whenever one
// landmark was added: each decodes ~1,390 GLBs and tests every model against the buildings round it. They now
// remember each model's result by what it was computed from, and this is the part they share: which sources a
// model's footprint has and its bounds, enough to find the buildings near it without decoding the GLB again.

/** The code a footprint is made of. The model lists this file imports are data: their values go into the key. */
export const FOOTPRINT_CODE = {
  files: ['scripts/lib/placedFootprints.ts', 'scripts/lib/glbSoup.ts', 'scripts/lib/tileIndex.ts'],
  closures: ['src/canalRecall/landmarks/osmUnderModels.ts', 'src/canalRecall/landmarks/signaturePlacement.ts', 'src/canalRecall/landmarks/pandParts.ts'],
};
/** This file's imports that are data, not footprint code: model lists, and what shapes the tile buildings and spells their ids (which reach a key as values). */
export const FOOTPRINT_DATA = ['src/canalRecall/landmarks/manualModels', 'src/canalRecall/landmarks/signatureModels', 'src/canalRecall/landmarks/placedModels', 'src/canalRecall/landmarks/ordinaryChunks', 'src/canalRecall/buildingNesting', 'src/canalRecall/bagTiles'];

/** check-osm-under-models' own loop and test, on top of the footprint's code. */
export const UNDER_CODE = {files: [...FOOTPRINT_CODE.files, 'scripts/check-osm-under-models.ts'], closures: FOOTPRINT_CODE.closures};

/** Everything `footprintOf(spec)` reads, as a key: the spec, its footprints file and its GLB. */
export function modelIdentity(spec: SignatureModelSpec): unknown[] {
  const glb = `public/canal-drive/${spec.modelUrl.replace(/^\.\//, '').replace(/\?.*$/, '')}`;
  return [spec, fileKey(`scripts/landmarks/${spec.id}-footprints.json`), fileKey(glb)];
}

export interface FootprintSummary { source: string; bounds: Footprint['bounds'] | null }
let summaries: Derived<FootprintSummary> | undefined;
/**
 * `footprintOf(spec)` as source and bounds, remembered. `real` is the footprint itself when it had to be computed in
 * this run; a caller that needs it otherwise calls `footprintOf`.
 */
export async function footprintSummary(spec: SignatureModelSpec, identity = modelIdentity(spec)): Promise<{summary: FootprintSummary; real?: Footprint | null}> {
  summaries ??= new Derived<FootprintSummary>('model-footprint', codeKey(FOOTPRINT_CODE).key);
  let real: Footprint | null | undefined;
  const summary = await summaries.through(identity, async () => { const {fp, source} = await footprintOf(spec); real = fp; return {source, bounds: fp ? fp.bounds : null}; }, spec.id);
  return real === undefined ? {summary} : {summary, real};
}
/**
 * The buildings with a ring whose box touches `bounds`. `buildingsIn` returns every building of the tiles the
 * bounds lie in (some 4,000 a tile), and the audits hand all of them to their tests; but a building wholly outside
 * the bounds cannot be told from an absent one by a test against a footprint inside them (`overlapFraction`
 * returns 0 when the boxes are apart, and the audits' other probes are bounded the same way), so only these go
 * into a model's key. The caller grows `bounds` by its test's reach first. A list from `buildingsIn` is looked up
 * in its grid (scripts/lib/tileIndex.ts); any other list is filtered.
 */
export const touching = (buildings: readonly TileBuilding[], bounds: Footprint['bounds']): TileBuilding[] => tiles.touching(buildings, bounds) ?? touchingPlain(buildings, bounds);

/** A stand-in with the remembered bounds, for the union's bounds only: it holds no shape. */
export const boundsOnly = (bounds: Footprint['bounds']): Footprint => ({bounds, contains: () => { throw new Error('boundsOnly: a remembered footprint has bounds, not a shape'); }});

export function buildingTypesPlaced(): Placed[] {
  const file = `${ROOT}/public/canal-drive/building-types/instances.json`;
  if (!fs.existsSync(file)) return [];
  const inst = readJson(file) as {pand: string; anchor: [number, number]; alsoSuppress?: string[]}[];
  // Each instance replaces its own pand and what it says it also covers, as the game does (runtime.ts suppressionIds).
  return inst.map(i => ({id: `building-type:${i.pand}`, kind: 'building-type', suppress: new Set([i.pand, ...(i.alsoSuppress ?? [])].map(fullPandId)), fp: null, source: 'bag-pand', centre: i.anchor}));
}
