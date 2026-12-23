// The own overview's building footprints, in the city's roof tone (overviewTransition/basemapOverview.ts
// `footprintTone`), from the streamed buildings the client already holds (the world-v1 cells' FOOT stream, as
// GeoJSON from BuildingTileStreamer). MapLibre's basemap draws its `building` footprints in that tone until the
// 3D city is complete and fades them out after (overviewBasemapPatches); without them the own overview showed
// bare land where roofs and gardens then appeared, the last 1.8 points of overview-transition:101 under
// ?engine=own (6.8 % of the view at 14.4 -> 14.5 against MapLibre's 3.7 %, #129 hand-back 18).
//
// One flat mesh per z14 tile, built only while the camera is zoomed out far enough to see them (below
// FOOTPRINT_MAX_ZOOM; the ride's play zoom never builds one) and at most one tile per frame. A tile is rebuilt
// when its set of buildings changes; tiles that leave the resident set are dropped.

import * as THREE from 'three';
import { fillMaterial, polygonGeometry } from '../ownMap/layers';
import { toLocal, type Vec2 } from '../ownMap/frame';
import { BLEND_END_ZOOM } from '../overviewTransition/blend';
import { FOOTPRINT_FADE_ZOOM, footprintTone } from '../overviewTransition/basemapOverview';
import { segmentsOf, tilesPublishEnabled } from '../segmentedGrouping';

/** MapLibre's footprint layer range (overviewBasemapPatches: minzoom 13, maxzoom BLEND_END + FOOTPRINT_FADE). */
export const FOOTPRINT_MIN_ZOOM = 13;
export const FOOTPRINT_MAX_ZOOM = BLEND_END_ZOOM + FOOTPRINT_FADE_ZOOM;
const TILE_ZOOM = 14;
/** The overview root's group order (overviewLayer.ts): first of every transparent draw. */
export const OVERVIEW_GROUP_ORDER = -100;

/** The footprints' opacity at a zoom, as MapLibre's: full until BLEND_END, linear to 0 over FOOTPRINT_FADE_ZOOM. */
export function footprintOpacity(zoom: number): number {
  if (zoom < FOOTPRINT_MIN_ZOOM || zoom >= FOOTPRINT_MAX_ZOOM) return 0;
  return zoom <= BLEND_END_ZOOM ? 1 : 1 - (zoom - BLEND_END_ZOOM) / FOOTPRINT_FADE_ZOOM;
}

export interface FootprintFeatureLike {
  geometry?: { type: string; coordinates: unknown } | null;
  properties?: { id?: unknown } | null;
}

/** The z14 tile a footprint belongs to (by its first vertex), or null for a feature without polygon rings. */
export function footprintTile(f: FootprintFeatureLike): string | null {
  const g = f.geometry;
  if (!g || (g.type !== 'Polygon' && g.type !== 'MultiPolygon')) return null;
  const first = (g.type === 'Polygon' ? (g.coordinates as number[][][])[0]?.[0] : (g.coordinates as number[][][][])[0]?.[0]?.[0]);
  if (!first) return null;
  const n = 2 ** TILE_ZOOM, [lng, lat] = first;
  const x = Math.floor((lng + 180) / 360 * n);
  const y = Math.floor((1 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI) / 2 * n);
  return `${x}/${y}`;
}

/** Local-metre rings of a footprint (ownMap/frame.ts toLocal). */
export function footprintRings(f: FootprintFeatureLike): Vec2[][][] {
  const g = f.geometry!;
  const polys = g.type === 'Polygon' ? [g.coordinates as number[][][]] : g.coordinates as number[][][][];
  return polys.map(rings => rings.map(ring => ring.map(([lng, lat]) => toLocal(lng, lat) as Vec2)));
}

type Tile = { sig: string; features: FootprintFeatureLike[]; mesh: THREE.Mesh | null; built: string };

export class OverviewFootprints {
  readonly root = new THREE.Group();
  private readonly material: THREE.ShaderMaterial;
  private readonly tiles = new Map<string, Tile>();
  /** Built tiles' triangles (stats). */
  triangles = 0;

  constructor(z: number, near: Record<string, { value: unknown }>, renderOrder: number, depth?: { value: number }) {
    this.root.name = 'engine-overview-footprints';
    // three takes a draw's group order from its innermost Group: this one must carry the overview's (first).
    this.root.renderOrder = OVERVIEW_GROUP_ORDER;
    this.material = fillMaterial(`rgb(${footprintTone().join(',')})`, z);
    Object.assign(this.material.uniforms, near, depth ? { uZ: depth } : {});
    this.renderOrder = renderOrder;
  }
  private readonly renderOrder: number;

  /**
   * Each feature's tile, memoised per feature object and geometry (lane E5, #218): every
   * tile flush hands over all ~36,000 resident buildings, and the projection per first vertex ran for each of them
   * in the flush's frame (`setFeatures` 37-46 ms self on the iPhone profile at 4x at ride start).
   */
  private readonly tileOf = new WeakMap<FootprintFeatureLike, { geometry: unknown; key: string | null }>();
  private tileKey(f: FootprintFeatureLike): string | null {
    const held = this.tileOf.get(f);
    if (held && held.geometry === f.geometry) return held.key;
    const key = footprintTile(f);
    this.tileOf.set(f, { geometry: f.geometry, key });
    return key;
  }

  private byTileOf(features: readonly FootprintFeatureLike[]): Map<string, FootprintFeatureLike[]> {
    const byTile = new Map<string, FootprintFeatureLike[]>();
    for (const f of features) {
      const key = this.tileKey(f);
      if (!key) continue;
      let list = byTile.get(key);
      if (!list) byTile.set(key, list = []);
      list.push(f);
    }
    return byTile;
  }
  /** `?tilesPublish` (segmentedGrouping.ts): each streamed tile split once; the same map `byTileOf` builds from the list. */
  private readonly tilesPublish = tilesPublishEnabled();
  private readonly segmentTiles = new WeakMap<readonly FootprintFeatureLike[], Map<string, FootprintFeatureLike[]>>();
  private byTileOfSegments(segments: readonly (readonly FootprintFeatureLike[])[]): Map<string, FootprintFeatureLike[]> {
    const parts = new Map<string, FootprintFeatureLike[][]>();
    for (const s of segments) {
      let own = this.segmentTiles.get(s);
      if (!own) this.segmentTiles.set(s, own = this.byTileOf(s));
      for (const [key, list] of own) { const p = parts.get(key); if (p) p.push(list); else parts.set(key, [list]); }
    }
    const byTile = new Map<string, FootprintFeatureLike[]>();
    for (const [key, p] of parts) byTile.set(key, p.length === 1 ? p[0] : ([] as FootprintFeatureLike[]).concat(...p));
    return byTile;
  }

  /**
   * The resident buildings (all of them, as the streamer hands them over). Only noted: sorting them by tile took
   * 20-70 ms a delivery on a 4-core cloud machine, and at the riding zooms no footprint is ever drawn.
   */
  setFeatures(features: readonly FootprintFeatureLike[]): void { this.pending = features; }
  private pending: readonly FootprintFeatureLike[] | null = null;

  /** Sort the noted buildings by tile, at most one streamed tile a call; true once done. */
  private takePending(): boolean {
    const features = this.pending;
    if (!features) return true;
    const segments = this.tilesPublish ? segmentsOf(features) : null;
    const cold = segments?.filter(s => !this.segmentTiles.has(s)) ?? [];
    if (cold.length) this.segmentTiles.set(cold[0], this.byTileOf(cold[0]));
    if (cold.length > 1) return false;
    this.pending = null;
    const byTile = segments ? this.byTileOfSegments(segments) : this.byTileOf(features);
    for (const [key, t] of this.tiles) if (!byTile.has(key)) { this.drop(t); this.tiles.delete(key); }
    for (const [key, list] of byTile) {
      const sig = `${list.length}|${String(list[0].properties?.id)}|${String(list[list.length - 1].properties?.id)}`;
      const t = this.tiles.get(key);
      if (t) { t.features = list; t.sig = sig; } else this.tiles.set(key, { sig, features: list, mesh: null, built: '' });
    }
    return true;
  }

  /**
   * The frame's opacity, and at most one tile built (only when the footprints can show). Returns true while
   * tiles are still waiting to be built, so the host asks for another frame.
   */
  update(zoom: number): boolean {
    const opacity = footprintOpacity(zoom);
    this.root.visible = opacity > 0;
    this.material.uniforms.uOpacity.value = opacity;
    // Out of sight: only what an earlier look from above built is worth keeping up to date (its memory is given back).
    if (opacity <= 0) { if (this.triangles) this.takePending(); return false; }
    let waiting = !this.takePending(), builtOne = false;
    for (const t of this.tiles.values()) {
      if (t.built === t.sig) continue;
      if (builtOne) { waiting = true; break; }
      this.build(t);
      builtOne = true;
    }
    return waiting;
  }

  private build(t: Tile): void {
    this.drop(t);
    const polygons: Vec2[][][] = [];
    for (const f of t.features) for (const poly of footprintRings(f)) polygons.push(poly);
    const geometry = polygonGeometry(polygons);
    const mesh = new THREE.Mesh(geometry, this.material);
    mesh.renderOrder = this.renderOrder;
    mesh.frustumCulled = true;
    mesh.castShadow = mesh.receiveShadow = false;
    this.root.add(mesh);
    t.mesh = mesh;
    t.built = t.sig;
    this.triangles += (geometry.index?.count ?? 0) / 3;
  }

  private drop(t: Tile): void {
    if (!t.mesh) return;
    this.triangles -= (t.mesh.geometry.index?.count ?? 0) / 3;
    this.root.remove(t.mesh);
    t.mesh.geometry.dispose();
    t.mesh = null;
    t.built = '';
  }

  /** A new renderer after a context loss: rebuild every tile on demand. */
  onContextRestored(): void { for (const t of this.tiles.values()) this.drop(t); }

  stats(): { tiles: number; built: number; triangles: number } {
    let built = 0;
    for (const t of this.tiles.values()) if (t.mesh) built++;
    return { tiles: this.tiles.size, built, triangles: this.triangles };
  }
}
