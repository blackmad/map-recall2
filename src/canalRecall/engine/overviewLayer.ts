// The own map's overview (ownMap/layers.ts meshes over own-map-v1/overview.json.gz:
// land, water, parks, streets by class) as a shared-frame participant: the far
// field and the start flight's city view under `?engine=own`, where there is no
// basemap. Flat, depth-write off, drawn first, so the own ground and the
// buildings draw over it; it also feeds `isWater` (engine/waterIndex.ts).
//
// Geometry is in the own map's local frame (ownMap/frame.ts), drawn through
// the building frame's transform (rendererShared/worldFrame.ts) like the own
// ground and the buildings.

import { FAR_LINES_MIN_BAND_PX, bandPx, eyeOf } from './farMapBand';
import * as THREE from 'three';
import { decodeOverview, openOverview, STREET_CLASSES, type OverviewData, type OverviewFile, type StreetClass } from '../ownMap/overviewFormat';
import { fillMaterial, lineMaterial, handover, railLineMaterial, railViewport } from '../ownMap/layers';
import { forUpload, overviewRecipes, railGroups, uploadWithTiles, type BuiltOverviewGeometry, type GeometryArrays, type UploadArrays } from '../ownMap/overviewArrays';
import { overviewFromPool, overviewText } from '../ownMap/overviewPool';
import { awaitWorkerPool } from './workerPool';
import type { CellTile } from '../ownGround/cellTiles';
import { interpolateStops, LANDUSE_STYLE, MIN_LINE_PX, overviewRailFlag, PALETTE, PIER_STYLE, RAIL_LINE_STYLE, RAIL_STYLE, RAIL_TUNNEL_STYLE, railLinePx, STREET_STYLE, type Stops } from '../ownMap/style';
import type { RailKind } from '../ownMap/overviewFormat';
import { LANDUSE_CLASSES } from '../ownMap/overviewFormat';
import { overviewColours } from './themePalette';
import { overviewGroundColours } from '../ownGround/basemapPalette';
import { OVERVIEW_GROUP_ORDER, OverviewFootprints, type FootprintFeatureLike } from './overviewFootprints';
import { ORIGIN, toLocal, type Vec2 } from '../ownMap/frame';
import { metresPerPixel } from '../ownMap/mapCamera';
import { WaterIndex } from './waterIndex';
import { FRAME_MERCATOR_FROM_LOCAL } from '../rendererShared/worldFrame';
import { cutMesh, growTileSpheres } from '../rendererShared/tiledGeometry';
import type { FrameContext, FrameParticipant } from '../rendererShared/sharedFrame';

export async function fetchOverview(extractRoot: string): Promise<OverviewData> {
  const r = await fetch(`${extractRoot}/own-map-v1/overview.json.gz`);
  if (!r.ok) throw new Error(`own-map overview: ${r.status}`);
  return decodeOverviewBytes(new Uint8Array(await r.arrayBuffer()));
}

/** The overview file's bytes (fetchOverviewBytes), decoded. */
export async function decodeOverviewBytes(b: Uint8Array): Promise<OverviewData> {
  return decodeOverview(JSON.parse(await overviewText(b)) as OverviewFile);
}

/** overview.json.gz as fetched (the engine hands a copy to the worker pool, overviewPool.ts). */
export async function fetchOverviewBytes(extractRoot: string): Promise<Uint8Array> {
  const r = await fetch(`${extractRoot}/own-map-v1/overview.json.gz`);
  if (!r.ok) throw new Error(`own-map overview: ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
}

/**
 * The overview's data and its geometry, both made in a pool worker (ownMap/overviewPool.ts) so that the page never holds
 * the parsed file; without a pool, or if the worker fails, the data is decoded here and the layer builds the geometry.
 * A function of its own: the layer's callbacks live all ride long and must not keep the file's bytes with them.
 */
export async function loadOverviewParts(extractRoot: string): Promise<{ data: OverviewData; prebuilt: readonly BuiltOverviewGeometry[] | null }> {
  const bytes = await fetchOverviewBytes(extractRoot);
  // The facades layer owns the pool's stamped URL and loads in parallel: wait for its decision instead of racing it.
  const made = await overviewFromPool(await awaitWorkerPool(), bytes, overviewTileGrid(), OVERVIEW_TILE_MIN_TRIANGLES);
  return made ? { data: openOverview(made.packed), prebuilt: made.built } : { data: await decodeOverviewBytes(bytes), prebuilt: null };
}

/** A geometry over these arrays (overviewArrays.ts forUpload): polygonGeometry / lineGeometry's in fewer bytes. */
export function geometryOf(a: UploadArrays): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(a.attributes.position, 2));
  if (a.attributes.aDir) g.setAttribute('aDir', new THREE.BufferAttribute(a.attributes.aDir, 2, true));
  if (a.attributes.aCorner) g.setAttribute('aCorner', new THREE.BufferAttribute(a.attributes.aCorner, 2));
  g.setIndex(new THREE.BufferAttribute(a.index, 1));
  const [x, y, z, r] = a.sphere;
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r);
  return g;
}

/**
 * Mercator ← own-map local metres (column-major): the building frame (rendererShared/worldFrame.ts), so the overview
 * and the route lines lie on the own ground and the buildings. Only the vertical scale follows `lat` (metres above
 * z = 0 at the view centre). It was linearised in y at the view centre, i.e. exact Mercator there, which put it up
 * to 4 m north of the ground in Zuidoost (lane point-frame-20261201).
 */
export function mercatorFromOwnLocal(lat: number): number[] {
  const m = [...FRAME_MERCATOR_FROM_LOCAL];
  m[10] = 1 / (2 * Math.PI * 6371008.8 * Math.cos(lat * Math.PI / 180));
  return m;
}

/**
 * Metres below z = 0: under the own ground's sunken water, so wherever the ground is resident it wins the depth test
 * (the flat layers do not write depth and keep their order by renderOrder).
 */
export const OVERVIEW_Z = -3;
/**
 * The same at street level. The polders lie at 4 to 6 m below z = 0, so at OVERVIEW_Z the flat land lay over their streets
 * and hid everything under the horizon from a rider (J.G. Suurhoffstraat 52.38007, 4.78955, road at -4.1 m, eye at
 * -2.3 m) until the own ground covered a full disc round the rider, and past that disc for good. This is under the
 * lowest polder and its ditches. City views keep OVERVIEW_Z: there the few metres would show as a shift.
 */
export const OVERVIEW_STREET_Z = -12;
/** The overview's height at a zoom: OVERVIEW_Z up to 15, OVERVIEW_STREET_Z from 16.5. */
export function overviewZ(zoom: number): number {
  const t = Math.min(1, Math.max(0, (zoom - 15) / 1.5));
  return OVERVIEW_Z + (OVERVIEW_STREET_Z - OVERVIEW_Z) * t;
}

type Lines = { cls: StreetClass; fill: THREE.Mesh; casing: THREE.Mesh | null };
/** v2 overview lines with their own width stops (rail by kind, pier walkways). */
type ExtraLine = { mesh: THREE.Mesh; width: Stops; scale: number; opacity: number; kind: 'pier' | 'rail'; base: string };
/** A rail line with contrast (style.ts RAIL_LINE_STYLE, #232): its core or halo mesh, floored on screen by the shader. */
type RailLine = { mesh: THREE.Mesh; kind: RailKind; service: boolean; part: 'core' | 'halo'; base: string };

export class OverviewLayer implements FrameParticipant {
  readonly root = new THREE.Group();
  readonly water: WaterIndex;
  private readonly lines: Lines[] = [];
  private readonly extraLines: ExtraLine[] = [];
  private readonly railLines: RailLine[] = [];
  /** `?overviewRail=0`: rail lines as before #232 (one RAIL_STYLE line, no halo, no screen floor). */
  private readonly railContrast = overviewRailFlag();
  private readonly land: THREE.Mesh;
  private readonly parks: THREE.Mesh;
  private readonly waterMesh: THREE.Mesh;
  /** v2 flat fills with their class, for setTheme. */
  private readonly fills: { mesh: THREE.Mesh; kind: 'pier' | string }[] = [];
  private centreLat: number = ORIGIN.lat;
  /** How to build each geometry again (a lost context): the CPU copies are freed once uploaded (heap gate, #130). */
  private readonly rebuild = new Map<THREE.BufferGeometry, () => THREE.BufferGeometry>();
  /** Each overview geometry's recipe by id (overviewArrays.ts), and what the pool built (constructor `prebuilt`). */
  private readonly recipes = new Map<string, () => GeometryArrays>();
  private readonly prebuilt = new Map<string, BuiltOverviewGeometry>();
  /** Span tiles cut in the pool worker, per geometry (cutSpans: undefined means cut here). */
  private readonly preTiles = new Map<THREE.BufferGeometry, CellTile[] | null>();
  /**
   * The geometry `id` (overviewArrays.ts overviewRecipes), freeing its CPU arrays after upload, with the recipe to make
   * it again. Wraps the pool's arrays when it built them (the same arrays and sphere as the recipe: overviewArrays.test).
   */
  private built(id: string): THREE.BufferGeometry {
    const recipe = this.recipes.get(id)!, make = () => geometryOf(forUpload(recipe()));
    const pre = this.prebuilt.get(id);
    this.prebuilt.delete(id);
    const made = pre ?? uploadWithTiles(recipe(), overviewTileGrid(), OVERVIEW_TILE_MIN_TRIANGLES), g = geometryOf(made);
    this.preTiles.set(g, made.tiles);
    return this.track(g, make);
  }
  private track(g: THREE.BufferGeometry, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
    for (const a of [...Object.values(g.attributes), g.index]) (a as THREE.BufferAttribute | null)?.onUpload(releaseArray);
    this.rebuild.set(g, make);
    return g;
  }

  /**
   * The overview's own near-field uniforms (not ownMap/layers.ts's shared `handover`, which the engine's overlay
   * lines also read): fragments inside the radius the own ground fully covers round the rider are discarded.
   */
  private readonly near = { uRider: { value: new THREE.Vector2() }, uNearR: { value: 600 }, uNear: { value: 0 } };
  /** The height every flat material of the overview reads (overviewZ), set each frame. */
  private readonly depth = { value: OVERVIEW_Z };
  private coverCheckAt = -Infinity;
  /** The inputs of the last cover check (rider metre, zoom, ground residency revision). */
  private coverKey = '';
  private coveredR = 0;
  /** Span-culled geometries (cutSpans): the mesh that owns the spans and every mesh drawing that geometry. */
  private readonly spanned: { owner: THREE.Mesh; meshes: THREE.Mesh[]; line: boolean }[] = [];
  private spansOn = true;
  /** Building footprints in the roof tone (overviewFootprints.ts), from the streamed buildings. */
  readonly footprints: OverviewFootprints;
  /** The resident buildings, for the footprints (ownWorldView hands them over as the streamer does). */
  setFootprints(features: readonly FootprintFeatureLike[]): void { this.footprints.setFeatures(features); this.view.repaint?.(); }

  constructor(readonly data: OverviewData, private readonly view: {
    center(): { lng: number; lat: number }; zoom(): number; rider?(): [number, number] | null;
    /** The own ground (gameGround.ts coversRect), when there is one. */
    ground?(): { coversRect(x0: number, y0: number, x1: number, y1: number): boolean; coverRevision?: number } | null;
    /** Ask the host for a frame (a cover check due later than this frame). */
    repaint?(): void;
    /** The canvas in CSS px: the rail lines' screen floor (#232). */
    viewport?(): { width: number; height: number };
  }, prebuilt?: readonly BuiltOverviewGeometry[] | null) {
    this.root.name = 'engine-overview';
    // First of every transparent draw. three takes a draw's group order from its innermost Group, so this root (not
    // the shared frame's wrapper, `order: -100`) decides it. At group order 0 the dissolving own ground (transparent
    // while presence < 1, renderOrder 0-2, writing depth above OVERVIEW_Z) drew before the overview's streets and
    // water, which then failed the depth test: at zoom 14.2 (presence 0.11) the view showed the clear colour through
    // a 10 % ground, ΔE>20 on 17.7 % of the frame (overview-transition:101 under ?engine=own).
    this.root.renderOrder = OVERVIEW_GROUP_ORDER;
    this.water = new WaterIndex(data.waterStore, data.underBridges);
    for (const r of overviewRecipes(data)) this.recipes.set(r.id, r.make);
    for (const g of prebuilt ?? []) if (this.recipes.has(g.id)) this.prebuilt.set(g.id, g);
    this.land = new THREE.Mesh(this.built('land'), fillMaterial(PALETTE.land, OVERVIEW_Z));
    this.land.renderOrder = -1;
    const water = new THREE.Mesh(this.built('water'), fillMaterial(PALETTE.water, OVERVIEW_Z)); water.renderOrder = 2;
    const parks = new THREE.Mesh(this.built('parks'), fillMaterial(PALETTE.park, OVERVIEW_Z)); parks.renderOrder = 1;
    this.parks = parks; this.waterMesh = water;
    for (const m of [this.land, parks, water]) m.frustumCulled = false;
    this.root.add(this.land, parks, water);
    this.addV2Layers(data);
    const ordered = [...STREET_CLASSES].sort((a, b) => STREET_STYLE[a].order - STREET_STYLE[b].order);
    for (const cls of ordered) {
      const geo = this.built(`street:${cls}`);
      const st = STREET_STYLE[cls];
      const fill = new THREE.Mesh(geo, lineMaterial(st.fill, OVERVIEW_Z)); fill.renderOrder = 20 + st.order; fill.frustumCulled = false;
      let casing: THREE.Mesh | null = null;
      if (st.casing) { casing = new THREE.Mesh(geo, lineMaterial(st.casing, OVERVIEW_Z)); casing.renderOrder = 10 + st.order; casing.frustumCulled = false; this.root.add(casing); }
      this.root.add(fill);
      this.lines.push({ cls, fill, casing });
    }
    // The overview sits under everything; nothing casts.
    this.root.traverse(o => { const u = ((o as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms; if (u?.uZ) u.uZ = this.depth; });
    this.root.traverse(o => {
      const u = ((o as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms;
      if (u?.uNear) { u.uRider = this.near.uRider; u.uNearR = this.near.uNearR; u.uNear = this.near.uNear; }
    });
    this.root.traverse(o => { (o as THREE.Mesh).castShadow = false; (o as THREE.Mesh).receiveShadow = false; });
    this.cutSpans();
    // Roof-tone footprints over the land and parks, under the streets (overviewFootprints.ts); never span-cut.
    this.footprints = new OverviewFootprints(OVERVIEW_Z, this.near as unknown as Record<string, { value: unknown }>, 5, this.depth);
    this.root.add(this.footprints.root);
  }

  /**
   * Each heavy geometry drawn over only the span of its index on screen (tiledGeometry.ts drawAsSpans): the overview
   * covers the whole region, ~0.7 M triangles plus casings, every one transformed and set up each frame though most
   * are off screen; that is what a CPU rasteriser and a weak GPU are bound by (hand-back on #129, 2026-11-01). One
   * draw call per mesh, as before. The index is reordered by tile; every mesh is one colour with no depth write, so
   * the order inside a mesh changes no pixel. A fill and its casing share a geometry: the casing reuses the fill's
   * spans. `?overviewSpans=0` keeps the whole index.
   */
  private cutSpans(): void {
    if (new URLSearchParams((globalThis as { location?: { search?: string } }).location?.search ?? '').get('overviewSpans') === '0') return;
    const byGeo = new Map<THREE.BufferGeometry, THREE.Mesh[]>();
    this.root.traverse(o => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.geometry.index) byGeo.set(m.geometry, [...(byGeo.get(m.geometry) ?? []), m]);
    });
    for (const [geo, meshes] of byGeo) {
      const owner = meshes[0];
      if (!cutMesh(THREE, owner, overviewTileGrid(), OVERVIEW_TILE_MIN_TRIANGLES, { draw: 'spans', tiles: this.preTiles.has(geo) ? this.preTiles.get(geo) : undefined })) continue;
      const cull = owner.onBeforeRender;
      const whole = () => { geo.drawRange.start = 0; geo.drawRange.count = Infinity; };
      for (const m of meshes) {
        m.onBeforeRender = (...a) => { if (this.spansOn) cull.apply(owner, a); else whole(); };
        m.onAfterRender = whole;
      }
      this.spanned.push({ owner, meshes, line: !!geo.getAttribute('aDir') });
    }
    // The spans hold their own ranges: the pool's index copies (9 MB) are done with.
    this.preTiles.clear();
  }

  /** The A/B for span culling (the census, specs): off draws every geometry whole. */
  setSpans(on: boolean): void { this.spansOn = on; }

  /**
   * v2 overview layers (scripts/own-map/fetch-osm-extras.ts), absent from a v1 file: landuse under the parks, piers
   * over the water, rail over the streets' casings. Footways arrive as `path` street lines and need nothing here.
   * All of them reuse the flat fill/line programs (one colour uniform each), so they add draws, not programs.
   */
  private addV2Layers(data: OverviewData): void {
    const add = (m: THREE.Mesh, order: number) => { m.renderOrder = order; m.frustumCulled = false; this.root.add(m); return m; };
    for (const cls of LANDUSE_CLASSES) {
      if (!this.recipes.has(`landuse:${cls}`)) continue;
      // Between the land (-1) and the parks (1), in the style's order.
      const mesh = add(new THREE.Mesh(this.built(`landuse:${cls}`), fillMaterial(LANDUSE_STYLE[cls].fill, OVERVIEW_Z)), LANDUSE_STYLE[cls].order / 10);
      this.fills.push({ mesh, kind: cls });
    }
    if (data.piers.length) this.fills.push({ mesh: add(new THREE.Mesh(this.built('piers'), fillMaterial(PIER_STYLE.fill, OVERVIEW_Z)), 3), kind: 'pier' });
    if (data.pierLines.length) {
      const mesh = add(new THREE.Mesh(this.built('pierLines'), lineMaterial(PIER_STYLE.fill, OVERVIEW_Z)), 4);
      this.extraLines.push({ mesh, width: PIER_STYLE.width, scale: 1, opacity: 1, kind: 'pier', base: PIER_STYLE.fill });
    }
    for (const g of railGroups(data)) {
      const st = RAIL_STYLE[g.kind as keyof typeof RAIL_STYLE];
      if (this.railContrast && !g.tunnel) {
        // Surface track (#232): a ballast halo under a dark core, both over the street fills, both floored on screen.
        const kind = g.kind as RailKind, geo = this.built(`rail:${g.key}`);
        if (RAIL_LINE_STYLE.haloed[kind]) this.railLines.push({ mesh: add(new THREE.Mesh(geo, railLineMaterial(RAIL_LINE_STYLE.halo, OVERVIEW_Z)), 29), kind, service: g.service, part: 'halo', base: RAIL_LINE_STYLE.halo });
        const core = RAIL_LINE_STYLE.haloed[kind] ? RAIL_LINE_STYLE.core : RAIL_LINE_STYLE.tram;
        this.railLines.push({ mesh: add(new THREE.Mesh(geo, railLineMaterial(core, OVERVIEW_Z)), 30), kind, service: g.service, part: 'core', base: core });
        continue;
      }
      // Tunnels under the streets, faint; surface track over the street fills.
      const mesh = add(new THREE.Mesh(this.built(`rail:${g.key}`), lineMaterial(st.fill, OVERVIEW_Z)), g.tunnel ? 9 : 30);
      this.extraLines.push({ mesh, width: st.width, scale: g.service ? 0.6 : 1, opacity: g.tunnel ? RAIL_TUNNEL_STYLE.opacity : 1, kind: 'rail', base: st.fill });
    }
  }

  /**
   * A palette theme (themePalette.ts) as the flat materials' colours. 'clean' draws the own ground's palette
   * (ownGround/basemapPalette.ts overviewGroundColours), as MapLibre's patched basemap does under the own ground, so
   * the overview -> city blend dissolves into ground of the same colour.
   */
  setTheme(theme: string): void {
    const t = overviewColours(theme), g = t ? null : overviewGroundColours();
    const set = (m: THREE.Mesh, c: string) => { ((m.material as THREE.ShaderMaterial).uniforms.uColor.value as THREE.Color).setStyle(c, THREE.LinearSRGBColorSpace); };
    const flat = t ?? g;
    set(this.land, flat ? flat.land : PALETTE.land);
    set(this.parks, flat ? flat.park : PALETTE.park);
    set(this.waterMesh, flat ? flat.water : PALETTE.water);
    for (const l of this.lines) {
      const st = STREET_STYLE[l.cls];
      set(l.fill, g && l.cls === 'path' ? g.pathFill : flat ? flat.streetFill : st.fill);
      if (l.casing && st.casing) set(l.casing, g && l.cls === 'path' ? g.pathFill : flat ? flat.streetCasing : st.casing);
    }
    for (const f of this.fills) {
      const base = f.kind === 'pier' ? PIER_STYLE.fill : LANDUSE_STYLE[f.kind as keyof typeof LANDUSE_STYLE].fill;
      set(f.mesh, g ? (f.kind === 'pier' ? g.pier : g.landuse[f.kind] ?? g.land) : base);
    }
    for (const e of this.extraLines) set(e.mesh, g ? (e.kind === 'pier' ? g.pier : g.rail) : e.base);
    // Rail lines with contrast keep their tones in every theme: they are the own ground's (and far ring's) rail tones
    // already, and a theme's pale rail was the problem (#232). `?overviewRail=0` keeps the clean recolour above.
    for (const r of this.railLines) set(r.mesh, r.base);
  }

  isWater(lng: number, lat: number): boolean { return this.water.isWater(lng, lat); }

  /** Build the overview's flat fill/line/rail programs on attach instead of inside the first frame. */
  onAttach(frame: { compile(object: unknown): void }): void { frame.compile(this.root); }

  /** A new renderer after a context loss: the freed CPU copies are built again from the overview data. */
  onContextRestored(): void {
    const fresh = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
    this.root.traverse(o => {
      const m = o as THREE.Mesh, old = m.geometry as THREE.BufferGeometry | undefined;
      if (!old) return;
      let g = fresh.get(old); // a casing shares its fill's geometry
      if (!g) {
        const make = this.rebuild.get(old);
        if (!make) return;
        g = this.track(make(), make); fresh.set(old, g); this.rebuild.delete(old); old.dispose();
      }
      m.geometry = g;
    });
  }

  mercatorFromLocal(): number[] { return mercatorFromOwnLocal(this.centreLat); }

  /** `?farLines=1`: the far map's streets and rails also where they are a strip of a few px under the horizon (farMapBand.ts). */
  private readonly allLines = /[?&]farLines=1\b/.test((globalThis as { location?: { search?: string } }).location?.search ?? '');
  /** Draw the far map's lines this frame? From a low eye with the own ground all round, they are under 3 px of the horizon. */
  private linesShow(ctx: FrameContext): boolean {
    const clip = this.allLines || !(this.coveredR > 0) ? null : ctx.clipFromWorld?.elements, vp = clip && this.view.viewport?.();
    const eye = vp ? eyeOf(clip) : null;
    return !eye || bandPx(eye, this.coveredR, vp.height) >= FAR_LINES_MIN_BAND_PX;
  }

  beforeRender(ctx: FrameContext): boolean {
    const c = this.view.center();
    this.centreLat = c.lat;
    const zoom = this.view.zoom();
    const mpp = metresPerPixel(zoom, c.lat);
    this.depth.value = overviewZ(zoom);
    if (this.footprints.update(zoom)) this.view.repaint?.();
    for (const l of this.lines) {
      const st = STREET_STYLE[l.cls];
      const px = interpolateStops(st.width, zoom);
      const visible = px >= MIN_LINE_PX;
      l.fill.visible = visible;
      const fm = l.fill.material as THREE.ShaderMaterial;
      fm.uniforms.uHalf.value = px / 2 * mpp;
      fm.uniforms.uOpacity.value = Math.min(1, px / 0.9);
      if (l.casing) {
        l.casing.visible = visible && px > 1.2;
        (l.casing.material as THREE.ShaderMaterial).uniforms.uHalf.value = (px + st.casingExtra) / 2 * mpp;
      }
    }
    for (const l of this.extraLines) {
      const px = interpolateStops(l.width, zoom) * l.scale;
      l.mesh.visible = px >= MIN_LINE_PX;
      const m = l.mesh.material as THREE.ShaderMaterial;
      m.uniforms.uHalf.value = px / 2 * mpp;
      m.uniforms.uOpacity.value = l.opacity * Math.min(1, px / 0.9);
    }
    if (this.railLines.length) {
      const vp = this.view.viewport?.();
      if (vp) railViewport.uViewport.value.set(vp.width, vp.height);
      for (const r of this.railLines) {
        const w = railLinePx(r.kind, zoom, r.service), px = r.part === 'halo' ? w.halo ?? 0 : w.core, min = r.part === 'halo' ? w.minHalo ?? 0 : w.minCore;
        // Always drawn (the floor keeps it a line); faded in only where even the floor is under a hair.
        r.mesh.visible = Math.max(px, min) >= MIN_LINE_PX;
        const m = r.mesh.material as THREE.ShaderMaterial;
        m.uniforms.uHalf.value = px / 2 * mpp;
        m.uniforms.uMinHalfPx.value = min / 2;
        m.uniforms.uOpacity.value = 1;
      }
    }
    // The spans' spheres were built round the stored (z = 0, centreline) vertices: grow them by the draw depth and,
    // for lines, the corner extrusion (uHalf × √2) of the widest mesh drawing that geometry.
    for (const sp of this.spanned) {
      let half = 0;
      if (sp.line) for (const m of sp.meshes) half = Math.max(half, (m.material as THREE.ShaderMaterial).uniforms.uHalf.value as number);
      growTileSpheres(sp.owner, half * Math.SQRT2 + Math.abs(this.depth.value) + 1);
    }
    if (!this.linesShow(ctx)) {
      for (const l of this.lines) { l.fill.visible = false; if (l.casing) l.casing.visible = false; }
      for (const l of this.extraLines) l.mesh.visible = false;
      for (const r of this.railLines) r.mesh.visible = false;
    }
    // Inside the radius the own ground fully covers round the rider the flat fills and lines would only be overdraw:
    // discard them there (checked twice a second; the ground's ring changes a cell at a time).
    const rider = this.view.rider?.();
    const ground = this.view.ground?.();
    if (rider && ground) {
      const [x, y] = toLocal(rider[0], rider[1]);
      this.near.uRider.value.set(x, y);
      const now = performance.now();
      // The radius only changes with the rider's spot, the zoom or the ground's residency. Throttled while those
      // change, a check skipped here asks for the frame that runs it: otherwise a rider who stops (or a cell that
      // finishes dissolving) within 500 ms of the last check kept the old radius on screen until some unrelated
      // repaint, and a still frame differed from a redraw at the far road edges (#129 render on change, iPhone).
      const key = `${Math.round(x)},${Math.round(y)},${this.view.zoom().toFixed(2)},${ground.coverRevision ?? ''}`;
      if (key !== this.coverKey) {
        if (now - this.coverCheckAt > 500) { this.coverCheckAt = now; this.coverKey = key; this.coveredR = coveredRadius(ground, x, y); }
        else this.view.repaint?.();
      }
    } else { this.coveredR = 0; this.coverKey = ''; }
    this.near.uNearR.value = this.coveredR;
    this.near.uNear.value = this.coveredR > 0 ? 1 : 0;
    void handover;
    return true;
  }
}

/**
 * Span grid per side over each overview geometry's extent, and the smallest geometry worth cutting. 32, not 8: a span
 * runs from the first to the last tile on screen in serpentine order, so with tiles ~3 km across one chase-zoom frame
 * drew whole rows of the region (iPad Jordaan ride: 263 k overview triangles per frame, p50, of the frame's 1.2 M);
 * at 32 the same frames draw ~81 k, same draws, same pixels (pure culling, #129 2026-11-01). Skipping the tiles
 * inside the own ground's covered disc was measured too and saves ~1 k: the disc (≤ 960 m of discard) holds hardly a
 * whole tile at any grid that keeps the per-frame span test cheap. `?overviewCull=0` keeps the old 8 (the A/B).
 */
export const OVERVIEW_TILES = 32;
export const OVERVIEW_TILES_BEFORE = 8;
export const OVERVIEW_TILE_MIN_TRIANGLES = 2000;

/** The span grid in use: OVERVIEW_TILES, or the old 8 under `?overviewCull=0` / `__canalRecallOverviewCull = false`. */
export function overviewTileGrid(): number {
  const g = globalThis as { location?: { search?: string }; __canalRecallOverviewCull?: boolean };
  const off = g.__canalRecallOverviewCull === false || new URLSearchParams(g.location?.search ?? '').get('overviewCull') === '0';
  return off ? OVERVIEW_TILES_BEFORE : OVERVIEW_TILES;
}
/** three's `onUpload` callback (`this` is the attribute): drop the CPU copy. */
function releaseArray(this: { array: unknown }): void { this.array = null; }

/** Candidate radii (m) for the covered disc round the rider, largest first. */
const COVER_RADII = [1200, 900, 600, 400, 250] as const;

/** The largest candidate radius whose bounding square the own ground fully covers round (x, y); 0 if none. */
export function coveredRadius(ground: { coversRect(x0: number, y0: number, x1: number, y1: number): boolean }, x: number, y: number): number {
  for (const r of COVER_RADII) if (ground.coversRect(x - r, y - r, x + r, y + r)) return r;
  return 0;
}
