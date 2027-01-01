// One three.js frame inside MapLibre: one WebGLRenderer, one scene graph, one
// light rig and one sun shadow map for every three.js layer the game draws.
// Phase 1 of docs/archive/research/own-renderer-spike-20261009.md.
//
// Before this, each layer (facades, landmarks — one THREE.Scene *per model* —
// trees, roofs, the zoo, four vehicles) was its own MapLibre custom layer with
// its own renderer, its own lights and its own `resetState()`; nothing could
// share a shadow map or a light, and coplanar ties between layers were decided
// by MapLibre layer order. Now those layers register a root object here and
// the frame draws them in two passes (see layerRegistry.ts):
//
//   main     — at the old facade slot, below the game's labels
//   overlay  — the player's vehicles, last, so their x-ray sees every depth
//
// The world is east/north/up metres about the camera eye (frameMath.ts).
// Each participant's root sits under a wrapper whose matrix maps that
// participant's own local space (whatever it used to bake into its camera) to
// the world, so legacy geometry needs no rewrite.
//
// THREE is injected: the page's one copy (window.CanalRecallThree).

import { SHADOW_ONLY_LAYER, SHADOW_STAND_IN_SOURCE, shadowOnlyLayerPass, shadowSideOf } from './shadowStandIns.js';
import { frameMatrices, mercatorOfLngLat, mercatorUnitsPerMetre, worldOfMercator, type FrameMatrices, type Mat4, type Vec3 } from './frameMath.js';
import { ContactAo } from './contactAo.js';
import { softEdgesOn } from '../look/brickFoot.js';
import { LIVELY_LIGHTS, installLivelyTone, lightLookFrom, type LivelyLight } from './livelyLight.js';
import { createLightRig, type LightRig, type LightRigOptions } from './lightRig.js';
import { shadowHalfSizeForZoom } from './shadowFit.js';
import { hazeV2Flag, mapLibreSky, SKY } from '../look/sunny.js';
import { TIME } from '../look/timeOfDay.js';
import { StreetLights } from './streetLights.js';
import { DEPTH_FADE_OFF_RANGE, depthFadeFlag, depthFadeMultiples, depthFadeRange, distanceHazeOn, installDepthFade } from '../look/depthFade.js';
import { activeDrawLimitRampFrom, drawLimitClearRange, drawLimitFlag, drawLimitFogRange, drawLimitM, drawLimitStreetM, highView, publishDrawLimit } from '../engine/drawLimit.js';
import { createSkyGradient, type SkyGradientHandle } from '../engine/skyGradient.js';
import { isAerialView } from './aerialView.js';
import { markingFadeFlag, markingFadeRange, markingFadeUniforms, type MarkingFadeUniforms } from '../look/markingFade.js';
import { LayerRegistry, type FramePass } from './layerRegistry.js';
import { FAR_LANDMARK_M, isFarLayer, type FrameCensus } from '../engine/frameBudget.js';
import { plainBounds, type LngLatBounds } from '../engine/worldStreamer.js';
import { worldCameraOf } from '../engine/worldCameraOf.js';
import { framePhases } from '../engine/framePhases.js';
import { hitchRecorder, PH } from '../engine/hitchRecorder.js';
import type { LngLat, WorldCamera } from '../engine/worldViewApi.js';
import { chooseTileDraws, setTilesDrawn, tileRegistry } from './tiledGeometry.js';
import { updateDrawnWorld, type WorldNode } from './drawnWorld.js';
import { coverPauseFlag, MapCoverWatch, RESUME_DEFERRED_COMPILE_MS, RESUME_WARMUP_HOLD_MS } from './mapCover.js';
import { PRECOMPILE_STEP_MS } from './compileBudget.js';
import { LateParts } from './lateParts.js';
import { firstVertexProvokes } from './provokingVertex.js';
import { disposeShadowPrimer, shadowPrimer } from './shadowPrimer.js';
import { hideInstanceColor, installDepthIgnoresInstanceColor, restoreInstanceColor } from './depthInstanceColor.js';

export type FrameContext = {
  readonly pass: FramePass;
  readonly frame: FrameMatrices;
  /** three Matrix4: world ← Mercator. */
  readonly worldFromMercator: any;
  /** three Matrix4: clip ← world (also the shared camera's projection). Use for picking against matrixWorld. */
  readonly clipFromWorld: any;
  readonly zoom: number;
  /** View bounds, computed at most once per frame (once per pass under the MapLibre driver). */
  bounds(): LngLatBounds;
};

/**
 * The camera read once per frame (#129): zoom now, centre and bounds on first use. The host driver takes one for both
 * passes; the MapLibre driver one per pass. Read through the WorldCamera (worldCameraOf), not the CameraMap shim.
 */
type FrameView = { readonly zoom: number; center(): LngLat; bounds(): LngLatBounds };

/** `?frameViewCheck=1`: after every participant, compare the frame's view with a fresh camera read (exactness pin). */
type FrameViewCheck = { checks: number; misses: number; samples: string[] };
function frameViewCheckOf(): FrameViewCheck | null {
  const g = globalThis as { location?: { search?: string }; __canalRecallFrameViewCheck?: FrameViewCheck };
  if (g.__canalRecallFrameViewCheck) return g.__canalRecallFrameViewCheck;
  if (!/[?&]frameViewCheck=1\b/.test(g.location?.search ?? '')) return null;
  return g.__canalRecallFrameViewCheck = { checks: 0, misses: 0, samples: [] };
}

/**
 * Tiled meshes draw whole when the tiles on screen hold at least this share of their triangles (chooseTileDraws). A
 * desktop is bound by draw calls on the CPU, so a mesh mostly on screen draws in one call; a touch device is bound by
 * the GPU, so it always draws only the tiles on screen (> 1). `?tileWhole=0..2` (or `window.__canalRecallTileWhole`)
 * overrides it.
 */
export const DESKTOP_TILE_WHOLE_SHARE = 0.6;
/**
 * An explicit `tileWhole` share, or null when none was asked. A page with any query string but no `tileWhole` reads
 * `get('tileWhole')` as null, and `Number(null)` is 0: that forced every tiled mesh whole on every page with a query
 * (`?engine=own` included), so an iPad drew whole facade chunks: 668k facade triangles per frame on the Jordaan ride
 * against 255k through the tiles (P4 counters gate, 2026-11-01).
 */
export function askedTileWhole(raw: number | string | null | undefined): number | null {
  if (raw === null || raw === undefined || (typeof raw === 'string' && raw.trim() === '')) return null;
  const asked = Number(raw);
  return Number.isFinite(asked) && asked >= 0 && asked <= 2 ? asked : null;
}
export function tileWholeShareFlag(): number {
  const g = globalThis as { __canalRecallTileWhole?: number | string; matchMedia?: (query: string) => { matches: boolean }; location?: { search?: string } };
  const asked = askedTileWhole(g.__canalRecallTileWhole ?? (g.location?.search ? new URLSearchParams(g.location.search).get('tileWhole') : null));
  if (asked !== null) return asked;
  return g.matchMedia?.('(pointer: coarse)')?.matches ? 2 : DESKTOP_TILE_WHOLE_SHARE;
}

export interface FrameParticipant {
  /** The object drawn. Its local space is mapped to Mercator by `mercatorFromLocal`. */
  root: any;
  /** Local → Mercator, column-major. Omit (or return null) when the root's local space *is* Mercator. */
  mercatorFromLocal?(ctx: FrameContext): Mat4 | null | undefined;
  /** Per-frame update; return false to skip this participant this pass. */
  beforeRender?(ctx: FrameContext): boolean | void;
  /** What may join the picture mid-ride: a mesh under it is drawn once its shader is ready (lateParts.ts). */
  lateRoot?(): any | null;
  /** Changes whenever something that casts changes without adding/removing root children (e.g. suppressed walls). */
  revision?(): number | string;
  /** Overlay only: drawn first with this override, then normally (the vehicle x-ray). */
  xrayMaterial?(): any | null;
  /** Called once the renderer exists (immediately if it already does). */
  onAttach?(frame: SharedFrame): void;
  /**
   * After a WebGL context loss and restore the frame has a new renderer (`frame.renderer`) and nothing is on the
   * GPU. three re-uploads whatever still has its CPU copy; a participant that freed CPU copies after upload (ground
   * cells on phones, the facade chunks and textures) rebuilds them here. `onAttach` is not called again.
   */
  onContextRestored?(frame: SharedFrame): void;
}

/** A held shadow box may lag this far behind the view, metres (`shadowGapMs`): the box reaches 100 m or more. */
const SHADOW_GAP_REACH_M = 24;

export type SharedFrameOptions = {
  shadows?: boolean;
  shadowMapSize?: number;
  light?: LightRigOptions;
  /** MapLibre layer the main pass goes beneath (resolved when the layer is added). */
  beforeId?: () => string | undefined;
  /** Minimum map zoom for shadows; below it the box would be too coarse to read. */
  shadowMinZoom?: number;
  /**
   * Shadow strength by map zoom, 0..1 (the overview → city blend, overviewTransition/blend.ts): replaces the hard
   * `shadowMinZoom` step; the shadow is drawn while it is above 0 and its intensity scales with it.
   */
  shadowRamp?: (zoom: number) => number;
  /** Shadow box step while following the view, metres (default 16). */
  shadowSnapM?: number;
  /** Redraw the shadow map at least this often, frames (default 120), for changes no signature catches. */
  shadowRefreshFrames?: number;
  /**
   * The second driver (engine/frameHost.ts, `?engine=own`): the host owns the canvas, the WebGLRenderer and the
   * frame loop, and calls `drive(clipFromMercator)` once per frame. No MapLibre custom layer is added; `map` is then
   * the host's camera surface (engine/cameraMap.ts) and its `webglcontextlost` / `webglcontextrestored` events are
   * the host's. Without it the MapLibre custom-layer driver below is used (until P5).
   */
  host?: FrameRendererHost;
};

/** Contact darkening is a street-level cue: from the air the reach is under a pixel. */
const CONTACT_AO_MIN_ZOOM = 16.5;

export interface FrameRendererHost {
  /** The live renderer, or null while the context is lost. A restore hands out a new one. */
  renderer(): any | null;
}

type Handle = { wrapper: any; participant: FrameParticipant; attached: boolean };

export const SHARED_FRAME_MAIN_ID = 'shared-frame-main';
export const SHARED_FRAME_OVERLAY_ID = 'shared-frame-overlay';

export class SharedFrame {
  readonly THREE: any;
  readonly map: any;
  readonly scene: any;
  readonly camera: any;
  readonly rig: LightRig;
  readonly registry = new LayerRegistry<Handle>();
  /** `?lateParts=0`: a new mesh's shader is built inside the frame that first draws it, as before 2026-12-27. */
  readonly late = /[?&]lateParts=0\b/.test(typeof location === 'undefined' ? '' : location.search) ? null
    // The shadows are drawn again with what came back.
    : new LateParts(mesh => this.compileAsync(mesh), () => { this.shadowKey = ''; this.map.triggerRepaint?.(); });
  readonly mainLayer: any;
  readonly overlayLayer: any;
  renderer: any = null;
  lastFrame: FrameMatrices | null = null;
  /** Per-pass diagnostics for the perf harnesses. */
  /** Tiled meshes' whole-draw share (tileWholeShareFlag) and the last main pass's choice. */
  private readonly tileWholeShare = tileWholeShareFlag();
  private tileScratch: { frustum: any; sphere: any; m: any } | null = null;
  tileDraws = { tiled: 0, whole: 0 };
  readonly stats = { main: { ms: 0, calls: 0, triangles: 0, frames: 0 }, overlay: { ms: 0, calls: 0, triangles: 0, frames: 0 }, shadowCasters: 0 };
  private readonly options: SharedFrameOptions;
  private readonly worldFromMercatorM: any;
  private readonly tmp: any;
  private anchor: Vec3 | null = null;
  private anchorUnits = 0;
  private viewport = [0, 0];
  private keepOverlayOnTop: (() => void) | null = null;
  private removedLayers = 0;
  /** A context was lost: the next renderer `onAdd` creates is a restore (participants' `onContextRestored`). */
  private restorePending = false;
  /** Context losses and restores seen (diagnostics, the lose/restore spec). */
  readonly contextEvents = { lost: 0, restored: 0 };
  private shadowsOn = true;
  /** Shadow-map reuse: the box and caster signature it was drawn for, and its age in frames. */
  private shadowKey = '';
  private shadowAge = 0;
  /** Frames whose main pass redrew the shadow map (diagnostics / perf). */
  shadowRedraws = 0;
  /**
   * Redraw the shadow map at most every n-th main pass (engine/aerialPower.ts `?aerialShadows=0`: 4 while the camera
   * flies from the air; 1 = whenever the box, the casters or the age say so). Between redraws the box stays where the
   * map was drawn (the focus and zoom of that redraw), so the map and its matrix always agree.
   */
  shadowEvery = 1;
  /**
   * Redraw the shadow map at most once in this many ms while riding (phones 500, ownWorldView.ts; 0: whenever the box or
   * the casters change). Every arriving part, also one that casts nothing, asked for a redraw: 416 of 585 frames of a
   * phone-size ride, 412,000 triangles each, 82 of them because the rider had moved (2026-12-27).
   */
  shadowGapMs = 0;
  private shadowAt = -Infinity;
  private shadowTimer: ReturnType<typeof setTimeout> | null = null;
  private shadowHeld: { focus: Vec3; zoom: number } | null = null;
  private shadowSince = 0;
  /** The tier's shadow-map size (the rig's at attach), restored by `setShadowMapSize(null)`. */
  private baseShadowMapSize: number | null = null;
  /** The depth programs were linked in a shadow redraw (shadowPrimer.ts); `?shadowPrimer=0` skips it. */
  private shadowPrimed = shadowPrimerOff();
  /** `?precompileShadows=0` off: compile shadow depth variants off-frame inside compile / compileAsync. */
  private readonly precompileShadows = precompileShadowsFlag();
  private shadowCompileTarget: any = null;
  private readonly shadowDepthMaterials = new Map<string, any>();
  /** MapLibre's depth range when the shadow map was last drawn (diagnostics; the map itself is drawn at [0, 1]). */
  shadowDepthRange: [number, number] | null = null;
  /**
   * An opaque card (the guest briefing) hides the whole map: no pass draws and no participant runs, so nothing is
   * drawn or warmed up behind it (#109, Sentry CANAL-RECALL-7/-J/-N). Measured from the layout (mapCover.ts).
   * Touch devices only by default (a desktop draws behind cards as before); `?coverPause=1|0` forces it.
   */
  private coverWatch: MapCoverWatch | null = null;
  /** Passes skipped behind a card (diagnostics). */
  coverSkipped = 0;
  get coverPaused(): boolean { return !!this.coverWatch?.covered; }
  private readonly deferredCompiles: { object: any; pass: FramePass; scene?: any; camera?: any }[] = [];
  /** When the map last showed again after a cover; warm-ups wait a little longer than the first draw's own compiles. */
  private resumedAt = -Infinity;
  private lastDeferredCompile = -Infinity;
  /**
   * May a participant run its shader warm-up now? Not behind a card, nor in the first RESUME_WARMUP_HOLD_MS after it
   * goes: the first draw links its own programs then (trees, shadows, ~6 in 40 ms on the phone profile), and the
   * ground's spread warm-up on top made 10 links in 100 ms at Start. Always true without a cover watch (desktop).
   */
  warmupDue(now = performance.now()): boolean { return !this.coverPaused && now - this.resumedAt >= RESUME_WARMUP_HOLD_MS; }

  constructor(THREE: any, map: any, options: SharedFrameOptions = {}) {
    this.THREE = THREE;
    this.map = map;
    this.options = options;
    this.shadowsOn = options.shadows ?? true;
    this.host = options.host ?? null;
    this.scene = new THREE.Scene();
    this.scene.name = 'shared-frame';
    // Shadow depth ignores instance colour: one depth program fewer per shadow side (depthInstanceColor.ts).
    { const g = globalThis as { __canalRecallDepthInstanceColor?: unknown; location?: { search?: string } };
      installDepthIgnoresInstanceColor(THREE, g.__canalRecallDepthInstanceColor ?? /[?&]depthInstanceColor=([^&]*)/.exec(g.location?.search ?? '')?.[1]); }
    // `?depthFade=1`: aerial perspective toward the horizon haze (look/depthFade.ts), ranged per frame by the
    // eye-to-centre distance.
    if (depthFadeFlag()) { installDepthFade(THREE); this.scene.fog = new THREE.Fog(TIME?.sky.haze ?? (hazeV2Flag() ? SKY.haze : SKY.horizon), 1e7, 2e7); }
    // Only for a host, whose canvas is this frame's alone: on a MapLibre map the gradient fills the screen and hid the
    // map under it (the Parks page was trees on plain blue, 2026-12-25). There `attach` sets the map's own sky.
    this.skyGradient = options.host && hazeV2Flag() ? createSkyGradient(THREE, TIME?.sky.zenith ?? SKY.zenith, TIME?.sky.haze ?? SKY.haze, TIME) : null;
    if (this.skyGradient) this.scene.add(this.skyGradient.mesh);
    // World matrices are refreshed right before each render for what can draw (drawnWorld.ts: three's
    // updateMatrixWorld without the invisible subtrees, #129); the camera's own matrices stay identity (the view
    // lives in its projection).
    this.scene.matrixWorldAutoUpdate = false;
    this.camera = new THREE.Camera();
    this.camera.matrixWorldAutoUpdate = false;
    this.rig = createLightRig(THREE, { ...options.light, ...TIME?.rig, shadows: options.shadows ?? true, shadowMapSize: options.shadowMapSize ?? options.light?.shadowMapSize });
    for (const object of this.rig.objects) this.scene.add(object);
    if (TIME?.street.head) this.lightStreets(new StreetLights(THREE, TIME));
    // `?light=` (livelyLight.ts, default bright): the tone curve and the contact darkening; the rig above already took its light.
    const look = lightLookFrom();
    if (look !== 'today' && this.host) {
      this.lively = { ...LIVELY_LIGHTS[look], ...TIME?.tone };
      installLivelyTone(THREE, this.lively);
      // A touch device keeps the light and the tone but not the contact shade: a full-screen pass and a depth copy every
      // frame, never timed on a phone. `?contactAo=1` tries it there, `=0` drops it anywhere.
      const asked = /[?&]contactAo=([01])/.exec(typeof location === 'undefined' ? '' : location.search)?.[1];
      const touch = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
      if (asked ? asked === '1' : !touch) this.contactAo = new ContactAo();
    }
    this.worldFromMercatorM = new THREE.Matrix4();
    this.tmp = new THREE.Matrix4();
    this.mainLayer = this.makeLayer(SHARED_FRAME_MAIN_ID, 'main');
    this.overlayLayer = this.makeLayer(SHARED_FRAME_OVERLAY_ID, 'overlay');
    // MapLibre rebuilds its style after a context loss (`setStyle` from a serialised copy) and drops custom layers
    // ("cannot be restored after WebGL context loss"): until 2026-10-24 the 3D layer stayed blank until a reload.
    this.map.on?.('webglcontextlost', () => this.contextLost());
    this.map.on?.('webglcontextrestored', () => this.contextRestored());
  }

  /** The street lamps' light, evening and night only (look/timeOfDay.ts): the layers that draw lamps hand over their heads. */
  streetLights: StreetLights | null = null;
  private lightStreets(s: StreetLights): void {
    this.streetLights = s;
    for (const light of s.lights) this.scene.add(light);
    // The layers' metres are the map's (mean earth radius, engine/cameraMap.ts), 0.1 % off this frame's: 0.8 m at the Magere Brug.
    const [ox, oy] = mercatorOfLngLat(4.9, 52.37), u = 1 / (2 * Math.PI * 6371008.8 * Math.cos(52.37 * Math.PI / 180));
    const place = [u, 0, 0, 0, 0, -u, 0, 0, 0, 0, u, 0, ox, oy, 0, 1];
    this.register('street-lights', { root: s.root, mercatorFromLocal: () => place, beforeRender: ctx => {
      const e = ctx.frame.eye;
      return s.update((e[0] - ox) / u, -(e[1] - oy) / u, this.viewport[1] || 900, p => worldOfMercator(ctx.frame, [ox + p.x * u, oy - p.y * u, p.z * u])) && ctx.zoom >= 15;
    } }, { order: 90 });
  }

  private readonly host: FrameRendererHost | null;
  /** The livelier light, or null (`?light=today`); a probe may null it to draw the same page without tone or contact shade. */
  lively: LivelyLight | null = null;
  private contactAo: ContactAo | null = null;
  /** `?wallRelief=0`: the contact shade takes fine ribs for corners again (contactAo.ts RELIEF_M). */
  private readonly wallRelief = !/[?&]wallRelief=0/.test(typeof location === 'undefined' ? '' : location.search);
  /** `?edges=0` off (look/brickFoot.ts): the shade line where walls meet the street and the light on proud corners. */
  private softEdges = softEdgesOn();
  private readonly skyGradient: SkyGradientHandle | null = null;

  private contextLost(): void {
    this.contextEvents.lost++;
    const old = this.renderer;
    this.renderer = null;
    this.late?.reset();
    this.restorePending = true;
    this.removedLayers = 0;
    this.shadowKey = '';
    this.shadowCompileTarget = null;
    this.shadowDepthMaterials.clear();
    this.shadowPrimed = shadowPrimerOff();
    if (this.contactAo) this.contactAo = new ContactAo();
    // Its GL objects are gone with the context; dispose drops its canvas listeners and caches.
    // A host's renderer is the host's to dispose; it makes a new one on restore.
    if (!this.host) { try { old?.dispose(); } catch (_) { /* lost context */ } }
  }

  private contextRestored(): void {
    this.contextEvents.restored++;
    // The restored style loads asynchronously; the layers go back once it has.
    const reattach = () => this.attach();
    // The host has made its new renderer before it fires the restore.
    if (this.host || this.map.isStyleLoaded?.()) reattach();
    else if (this.map.once) this.map.once('style.load', reattach);
    else this.map.on?.('style.load', reattach);
  }

  /** Whether the first corner gives a triangle its flat values (provokingVertex.ts); Safari then copies no index lists. */
  firstVertex = false;

  /** The renderer exists: attach new participants, or after a restore let every participant rebuild. */
  private rendererReady(): void {
    const g = globalThis as { __canalPerf?: Record<string, unknown> };
    // rendererInfo: what three.js holds, under either engine (the ride heartbeat's memory proxy on Safari, which has no
    // performance.memory; monitoring.ts). The own engine's fuller snapshot() wins where it exists.
    g.__canalPerf = Object.assign(g.__canalPerf ?? {}, {
      shaderErrors: () => this.shaderErrors(),
      rendererInfo: () => { const m = this.renderer?.info?.memory; return m ? { geometries: m.geometries, textures: m.textures } : null; },
    });
    const gl = this.renderer.getContext?.();
    this.firstVertex = !!gl && firstVertexProvokes(gl);
    const debug = this.renderer.debug;
    if (debug && !debug.onShaderError?.__counted) {
      // Replaces three's report (which also prints source context) with the info logs, counted.
      const next = debug.onShaderError;
      const count = (gl: WebGL2RenderingContext, program: WebGLProgram, vs: WebGLShader, fs: WebGLShader) => {
        this.shaderErrorCount++;
        if (next) return next(gl, program, vs, fs);
        console.error(`THREE.WebGLProgram: Shader Error (${this.shaderErrorCount} since attach)\nProgram Info Log: ${gl.getProgramInfoLog(program)}\nVERTEX: ${gl.getShaderInfoLog(vs)}\nFRAGMENT: ${gl.getShaderInfoLog(fs)}`);
      };
      debug.onShaderError = Object.assign(count, { __counted: true });
    }
    shadowOnlyLayerPass(this.renderer);
    if (this.skyGradient) { this.skyGradient.mesh.visible = true; this.compile(this.skyGradient.mesh); }
    if (!this.shadowPrimed && !this.coverPaused && this.canCompileShadows()) {
      const primer = shadowPrimer(this.THREE);
      this.compile(primer);
      disposeShadowPrimer(primer);
      this.shadowPrimed = true;
    }
    const restored = this.restorePending;
    this.restorePending = false;
    for (const entry of this.registry.all()) {
      if (!entry.participant.attached) { this.attachParticipant(entry.participant); continue; }
      if (!restored) continue;
      try { entry.participant.participant.onContextRestored?.(this); }
      catch (error) { console.warn(`Shared frame participant ${entry.id} failed to restore`, error); }
    }
    this.map.triggerRepaint?.();
  }

  /** Add both passes to the map. The overlay is kept last, like the vehicles were. */
  attach(): void {
    if (this.host) { this.attachHost(); return; }
    if (!this.coverWatch && typeof document !== 'undefined' && typeof this.map.getCanvas === 'function' && coverPauseFlag()) {
      const canvas = this.map.getCanvas();
      if (canvas?.getBoundingClientRect) this.coverWatch = new MapCoverWatch(canvas, covered => { if (!covered) { this.resumedAt = performance.now(); this.map.triggerRepaint?.(); } });
    }
    const before = this.options.beforeId?.();
    if (!this.map.getLayer(SHARED_FRAME_MAIN_ID)) this.map.addLayer(this.mainLayer, before && this.map.getLayer(before) ? before : undefined);
    if (!this.map.getLayer(SHARED_FRAME_OVERLAY_ID)) this.map.addLayer(this.overlayLayer);
    // The sunny look's measured sky above the horizon (look/sunny.ts SKY); without it MapLibre shows the basemap's
    // background there, the land colour, which read as a pale cream sky.
    const sky = mapLibreSky();
    if (sky && typeof this.map.setSky === 'function') { try { this.map.setSky(sky); } catch (_) { /* style not ready */ } }
    if (!this.keepOverlayOnTop) {
      this.keepOverlayOnTop = () => {
        const order: string[] | undefined = this.map.getLayersOrder?.();
        if (!order || !this.map.getLayer(SHARED_FRAME_OVERLAY_ID)) return;
        if (order[order.length - 1] !== SHARED_FRAME_OVERLAY_ID) this.map.moveLayer(SHARED_FRAME_OVERLAY_ID);
      };
      this.map.on('styledata', this.keepOverlayOnTop);
    }
  }

  /** Host driver: adopt the host's renderer (first attach, or a new one after a context restore). */
  /**
   * Programs three.js failed to compile or link since the renderer attached. A failed program draws nothing and says
   * so only in the console: every facade chunk failed under ?engine=own for four hours while engine-own.spec passed
   * (#129). Counted in `debug.onShaderError`, not from `info.programs`: the failing fade clone's program is released
   * when the fade ends. Specs read it as `window.__canalPerf.shaderErrors()`.
   */
  shaderErrors(): number { return this.shaderErrorCount; }
  private shaderErrorCount = 0;

  private attachHost(): void {
    if (!this.coverWatch && typeof document !== 'undefined' && typeof this.map.getCanvas === 'function' && coverPauseFlag()) {
      const canvas = this.map.getCanvas();
      if (canvas?.getBoundingClientRect) this.coverWatch = new MapCoverWatch(canvas, covered => { if (!covered) { this.resumedAt = performance.now(); this.map.triggerRepaint?.(); } });
    }
    const renderer = this.host!.renderer();
    if (!renderer || renderer === this.renderer) return;
    this.renderer = renderer;
    this.viewport = [0, 0];
    this.rendererReady();
  }

  /**
   * Host driver: draw both passes (main, then the overlay) for one frame. `clipFromMercator` is what MapLibre hands a
   * custom layer as `mainMatrix` (engine/cameraMap.ts builds it from mapCamera.ts). The host clears the buffers.
   */
  drive(clipFromMercator: Mat4): void {
    const renderer = this.renderer;
    if (!renderer) return;
    const gl = renderer.getContext() as WebGL2RenderingContext;
    // One camera read and matrix solve for both passes: nothing between them moves the camera (`?frameViewCheck=1` verifies it).
    this.frameView = this.readView();
    this.driveMatrices = clipFromMercator?.length === 16 ? frameMatrices(clipFromMercator) : null;
    try {
      this.renderPass('main', gl, clipFromMercator);
      this.renderPass('overlay', gl, clipFromMercator);
    } finally { this.frameView = null; this.driveMatrices = null; }
  }

  private worldCameraRef: WorldCamera | null = null;
  private get worldCamera(): WorldCamera { return this.worldCameraRef ??= worldCameraOf(this.map); }
  /** The frame's camera read and solved matrices, shared by both passes while `drive` runs. */
  private frameView: FrameView | null = null;
  private driveMatrices: FrameMatrices | null = null;
  private readView(): FrameView {
    const cam = this.worldCamera;
    let center: LngLat | null = null, bounds: LngLatBounds | null = null;
    return {
      zoom: cam.zoom(),
      center: () => (center ??= cam.center()),
      bounds: () => (bounds ??= plainBounds(cam.bounds() as Parameters<typeof plainBounds>[0])),
    };
  }
  private checkView(view: FrameView, where: string): void {
    const check = frameViewCheckOf();
    if (!check) return;
    const cam = this.worldCamera, c = cam.center(), vc = view.center();
    const b = plainBounds(cam.bounds() as Parameters<typeof plainBounds>[0]), vb = view.bounds();
    check.checks++;
    if (cam.zoom() === view.zoom && c.lng === vc.lng && c.lat === vc.lat && b.west === vb.west && b.east === vb.east && b.south === vb.south && b.north === vb.north) return;
    check.misses++;
    if (check.samples.length < 20) check.samples.push(`${where}: zoom ${view.zoom}→${cam.zoom()} centre ${vc.lng},${vc.lat}→${c.lng},${c.lat}`);
  }

  /** Nodes whose world matrix the last pass refreshed (drawnWorld.ts), for diagnostics. */
  worldNodes = 0;
  private updateWorld(phases: ReturnType<typeof framePhases>): void {
    const t = phases ? performance.now() : 0;
    this.worldNodes = updateDrawnWorld(this.scene as unknown as WorldNode);
    if (phases) phases.add('world matrices', performance.now() - t);
  }

  private fadeMultiples: [number, number] | null = null;
  /** `?drawLimit` (engine/drawLimit.ts): read once, with the fog chunks. */
  private readonly drawLimitOn = depthFadeFlag() && drawLimitFlag();
  /** `?markingFade=1` (look/markingFade.ts): the ground's marking-fade range, set per frame like the fog's. */
  private readonly markingFade: MarkingFadeUniforms | null = markingFadeFlag() ? markingFadeUniforms() : null;
  /** The last frame's eye-to-centre distance, metres, while the depth or marking fade is on (diagnostics). */
  fadeEyeToCentreM = 0;
  private rangeFog(fm: FrameMatrices, view: FrameView): void {
    const c = view.center(), m = mercatorOfLngLat(c.lng, c.lat);
    const d = Math.hypot(fm.eye[0] - m[0], fm.eye[1] - m[1], fm.eye[2] - m[2]) / fm.unitsPerMetre;
    const multiples = this.fadeMultiples ??= depthFadeMultiples();
    this.fadeEyeToCentreM = d;
    if (this.scene.fog) {
      // The player's "Distance haze" switch off: the range out of reach, the same programs (no recompile).
      let r = distanceHazeOn() ? depthFadeRange(d, multiples) : DEPTH_FADE_OFF_RANGE;
      // `?drawLimit` (engine/drawLimit.ts, lane P2 #325): opaque haze at the draw limit, packed into fogFar. The limit
      // stays when the player's "Distance haze" is off (the gentle fade goes, the horizon stays: nothing past it draws).
      if (this.drawLimitOn) {
        let pitch = 0;
        try { pitch = (this.worldCamera as { pitch?: () => number }).pitch?.() ?? 0; } catch { /* a camera without pitch (tests): flat */ }
        const touch = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)')?.matches;
        const streetM = drawLimitStreetM(touch);
        const aerial = isAerialView(view.zoom, pitch, view.center().lat) || highView(d, streetM);
        const limit = drawLimitM(aerial, d, streetM);
        const rampFrom = activeDrawLimitRampFrom();
        r = distanceHazeOn() ? drawLimitFogRange(r, limit, aerial) : drawLimitClearRange(limit);
        publishDrawLimit({ from: Math.round(limit * rampFrom), to: limit, aerial, eyeToCentreM: Math.round(d) });
      }
      this.scene.fog.near = r.near;
      this.scene.fog.far = r.far;
    }
    if (this.markingFade) {
      const r = markingFadeRange(d, multiples);
      this.markingFade.ownMarkFrom.value = r.from;
      this.markingFade.ownMarkTo.value = r.to;
    }
  }

  /** Register a participant. Returns an unregister function. */
  register(id: string, participant: FrameParticipant, options: { order?: number; pass?: FramePass } = {}): () => void {
    const THREE = this.THREE;
    const wrapper = new THREE.Group();
    wrapper.name = `shared-frame/${id}`;
    wrapper.matrixAutoUpdate = false;
    // Group order: three sorts opaque draws by it first, preserving the old layer order.
    wrapper.renderOrder = options.order ?? 0;
    wrapper.visible = false;
    wrapper.add(participant.root);
    const handle: Handle = { wrapper, participant, attached: false };
    this.registry.add(id, handle, options);
    this.scene.add(wrapper);
    if (this.renderer) this.attachParticipant(handle);
    this.map.triggerRepaint?.();
    return () => this.unregister(id);
  }

  unregister(id: string): void {
    const entry = this.registry.remove(id);
    if (!entry) return;
    entry.participant.wrapper.remove(entry.participant.participant.root);
    this.scene.remove(entry.participant.wrapper);
    this.map.triggerRepaint?.();
  }

  private canCompileShadows(): boolean {
    return this.precompileShadows && this.shadowsOn && !!this.rig.options.shadows
      && typeof this.renderer?.compile === 'function'
      && typeof this.renderer?.setRenderTarget === 'function'
      && typeof this.renderer?.getRenderTarget === 'function';
  }

  private depthMaterialFor(mesh: any, material: any): any | null {
    if (!material || material.visible === false) return null;
    const THREE = this.THREE;
    const vsm = this.renderer?.shadowMap?.type === THREE.VSMShadowMap;
    const side = material.shadowSide != null ? material.shadowSide : vsm ? (material.side ?? THREE.FrontSide) : shadowSideOf(material);
    if (mesh.customDepthMaterial) {
      const custom = mesh.customDepthMaterial;
      custom.side = side;
      custom.wireframe = !!material.wireframe;
      return custom;
    }
    const hasSpecial = !!(
      (this.renderer?.localClippingEnabled && material.clipShadows === true && Array.isArray(material.clippingPlanes) && material.clippingPlanes.length > 0)
      || (material.displacementMap && material.displacementScale !== 0)
      || (material.alphaMap && material.alphaTest > 0)
      || (material.map && material.alphaTest > 0)
      || material.alphaToCoverage === true
      || material.wireframe
    );
    const kind = mesh.isInstancedMesh ? 'i' : mesh.isBatchedMesh ? 'b' : 'p';
    const hasNormal = mesh.geometry?.attributes?.normal ? 1 : 0;
    const key = hasSpecial ? `mat:${material.uuid}|${side}` : `std:${side}|${kind}|${hasNormal}`;
    let depth = this.shadowDepthMaterials.get(key);
    if (!depth) {
      depth = new THREE.MeshDepthMaterial();
      this.shadowDepthMaterials.set(key, depth);
      if (hasSpecial && typeof material.addEventListener === 'function') {
        const onDispose = () => {
          material.removeEventListener('dispose', onDispose);
          const cached = this.shadowDepthMaterials.get(key);
          if (cached) { this.shadowDepthMaterials.delete(key); cached.dispose?.(); }
        };
        material.addEventListener('dispose', onDispose);
      }
    }
    depth.visible = true;
    depth.side = side;
    depth.wireframe = !!material.wireframe;
    depth.alphaMap = material.alphaMap ?? null;
    depth.alphaTest = material.alphaToCoverage === true ? 0.5 : (material.alphaTest ?? 0);
    depth.map = material.map ?? null;
    depth.clipShadows = !!material.clipShadows;
    depth.clippingPlanes = material.clippingPlanes ?? null;
    depth.clipIntersection = !!material.clipIntersection;
    depth.displacementMap = material.displacementMap ?? null;
    depth.displacementScale = material.displacementScale ?? 1;
    depth.displacementBias = material.displacementBias ?? 0;
    return depth;
  }

  private compileWithShadows(object: any, pass: FramePass, targetScene: any, targetCamera: any): Set<any> {
    const renderer = this.renderer;
    const shadowOnly: Array<[any, any]> = [];
    if (typeof object?.traverse === 'function') {
      object.traverse((m: any) => {
        if (!(m.isMesh || m.isPoints || m.isLine || m.isSprite) || !m.material) return;
        // Only SHADOW_ONLY_LAYER stand-ins/primers skip the colour pass; TILE_OWNER_LAYER (31) owners share their
        // `.material` live with their tile children, so nulling an owner's material would hide its tiles from compile.
        if (m.layers?.mask === (1 << SHADOW_ONLY_LAYER)) {
          shadowOnly.push([m, m.material]);
          m.material = null;
        }
      });
    }
    const out = new Set<any>();
    const runColour = () => renderer.compile(object, targetCamera, targetScene);
    try {
      const compiled = (pass === 'overlay' ? runColour() : withDrawTone(this, runColour)) as Iterable<any> | undefined;
      if (compiled && typeof (compiled as any)[Symbol.iterator] === 'function') {
        for (const m of compiled) out.add(m);
      }
    } finally {
      for (const [m, mat] of shadowOnly) m.material = mat;
    }

    if (pass !== 'main' || targetScene !== this.scene || !this.canCompileShadows() || typeof object?.traverse !== 'function') {
      return out;
    }
    const savedMaterials: Array<[any, any]> = [];
    const hiddenColorMeshes: any[] = [];
    let anyCaster = false;
    object.traverse((m: any) => {
      if (!(m.isMesh || m.isLine || m.isPoints)) return;
      const orig = m.material;
      if (!orig) return;
      savedMaterials.push([m, orig]);
      if (!m.castShadow) { m.material = null; return; }
      if (Array.isArray(orig)) {
        const next = orig.map((gMat: any) => this.depthMaterialFor(m, gMat)).filter(Boolean);
        m.material = next.length ? next : null;
        if (next.length) anyCaster = true;
      } else {
        const next = this.depthMaterialFor(m, orig);
        m.material = next;
        if (next) anyCaster = true;
      }
      if (m.material && m.isInstancedMesh && m.instanceColor) {
        hideInstanceColor.call(m);
        hiddenColorMeshes.push(m);
      }
    });
    if (!anyCaster) {
      for (const [m, mat] of savedMaterials) m.material = mat;
      return out;
    }
    const prevTarget = renderer.getRenderTarget();
    const prevCubeFace = renderer.getActiveCubeFace?.() ?? 0;
    const prevMip = renderer.getActiveMipmapLevel?.() ?? 0;
    const prevFog = targetScene.fog;
    try {
      this.shadowCompileTarget ??= new this.THREE.WebGLRenderTarget(1, 1);
      targetScene.fog = null;
      renderer.setRenderTarget(this.shadowCompileTarget);
      const compiledDepth = renderer.compile(object, targetCamera, targetScene) as Iterable<any> | undefined;
      if (compiledDepth && typeof (compiledDepth as any)[Symbol.iterator] === 'function') {
        for (const m of compiledDepth) out.add(m);
      }
    } finally {
      for (const m of hiddenColorMeshes) restoreInstanceColor.call(m);
      for (const [m, mat] of savedMaterials) m.material = mat;
      targetScene.fog = prevFog;
      renderer.setRenderTarget(prevTarget, prevCubeFace, prevMip);
    }
    return out;
  }

  /**
   * Compile an object's programs against the shared lights (or an auxiliary HUD scene/camera), off the critical frame.
   * Behind a covering card (touch) the compile waits, and runs one object per warm-up step once the map shows (#109).
   */
  compile(object: any, pass: FramePass = 'main', targetScene: any = this.scene, targetCamera: any = this.camera): void {
    if (!this.renderer) return;
    if (this.coverPaused) {
      if (!this.deferredCompiles.some(d => d.object === object && d.pass === pass && d.scene === targetScene)) {
        this.deferredCompiles.push({ object, pass, scene: targetScene, camera: targetCamera });
      }
      return;
    }
    try { this.compileWithShadows(object, pass, targetScene, targetCamera); }
    catch (error) { console.warn('Shared frame: could not precompile', error); }
    this.renderer.resetState();
  }

  /**
   * Compile an object's programs before it joins the scene, without stalling a frame where the driver can
   * (`renderer.compileAsync`, KHR_parallel_shader_compile). Resolves when every program reports ready, or
   * after `timeoutMs` (a lost context never reports): a model may then show a little later, never not at
   * all. Behind a covering card, or without a renderer, it resolves at once and the first draw compiles.
   * The object's state that keys a program (receiveShadow, instancing) must already be final.
   */
  compileAsync(object: any, timeoutMs = 2000, pass: FramePass = 'main'): Promise<void> {
    const renderer = this.renderer;
    if (!renderer?.compile || this.coverPaused) return Promise.resolve();
    // three's own compileAsync polls `properties.get(material).currentProgram.isReady()` every 10 ms until all are
    // ready, with no way to stop: after a context loss the properties are reset, the program is undefined and the
    // poll throws in a timer ("Cannot read properties of undefined (reading 'isReady')", #129), and it keeps polling
    // after our timeout. The same poll here: a missing program counts as ready (its first draw compiles), and it ends
    // at the timeout.
    let materials: Set<any>;
    try { materials = this.compileWithShadows(object, pass, this.scene, this.camera); }
    catch (error) { console.warn('Shared frame: could not precompile', error); return Promise.resolve(); }
    finally { renderer.resetState(); }
    // Every shader of these materials, not `currentProgram`: a material shared by several meshes has one for each kind of
    // mesh, and `currentProgram` is whichever was drawn or built last. The parked bikes' second shader counted as ready
    // because their first was on screen, and the frame that drew it waited 0.07 s in Safari.
    const waiting = new Set<any>();
    for (const material of materials) {
      const held = renderer.properties?.get?.(material);
      if (held?.programs?.size) for (const program of held.programs.values()) waiting.add(program);
      else if (held?.currentProgram) waiting.add(held.currentProgram);
    }
    const parallel = (() => { try { return renderer.extensions?.get?.('KHR_parallel_shader_compile') != null; } catch { return false; } })();
    return new Promise<void>(resolve => {
      const until = Date.now() + timeoutMs;
      const check = () => {
        for (const program of waiting) {
          let ready = true;
          try { ready = program.isReady?.() ?? true; } catch { ready = true; }
          if (ready) waiting.delete(program);
        }
        // Another renderer: these shaders went with the lost context.
        if (!waiting.size || renderer !== this.renderer || Date.now() >= until) { resolve(); return; }
        setTimeout(check, Math.min(10, Math.max(0, until - Date.now())));
      };
      if (parallel) check(); else setTimeout(check, 10);
    });
  }

  /** Send a texture to the graphics chip now, while nobody rides, and not in the frame that first draws it. Without a renderer yet: as soon as there is one. */
  uploadTexture(texture: any): void { this.uploads.push(texture); this.sendTextures(); }
  private readonly uploads: any[] = [];
  private sendTextures(): void {
    const renderer = this.renderer;
    if (!renderer?.initTexture || renderer.getContext?.()?.isContextLost?.()) return;
    for (const texture of this.uploads.splice(0)) renderer.initTexture(texture);
  }

  /** Set cast/receive on every mesh under `object`. */
  static setShadows(object: any, cast: boolean, receive: boolean): void {
    object.traverse((child: any) => {
      if (!child.isMesh) return;
      // A mesh whose shadow a stand-in casts (shadowStandIns.ts) stays out of the shadow pass.
      child.castShadow = cast && !child.userData?.[SHADOW_STAND_IN_SOURCE];
      child.receiveShadow = receive;
      // Double-sided GLB materials would otherwise draw their light-facing
      // faces into the shadow map too. Measured on the surveyed Haparandaweg
      // models (2026-10-10): whole flat roofs fell into their own shadow and
      // only a ~30 m depth bias cleared it. Casting from the far faces is
      // three's default for single-sided materials and is right for the
      // closed shells our models are.
      for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
        if (material && material.side === 2 /* DoubleSide */ && material.shadowSide == null) material.shadowSide = 1 /* BackSide */;
      }
    });
  }

  /** Runtime toggle (console / tests): `canalRecallGame.vectorMap._sharedFrame.setShadows(false)`. */
  setShadows(on: boolean): void {
    this.shadowsOn = !!on;
    this.map.triggerRepaint?.();
  }

  private attachParticipant(handle: Handle): void {
    if (handle.attached) return;
    handle.attached = true;
    try { handle.participant.onAttach?.(this); }
    catch (error) { console.warn('Shared frame participant failed to attach', error); }
  }

  private makeLayer(id: string, pass: FramePass): any {
    return {
      id, type: 'custom', renderingMode: '3d',
      onAdd: (_map: any, gl: WebGL2RenderingContext) => {
        if (!this.renderer) {
          const THREE = this.THREE;
          this.renderer = new THREE.WebGLRenderer({ canvas: this.map.getCanvas(), context: gl, antialias: true });
          this.renderer.autoClear = false;
          this.renderer.setPixelRatio(1);
          this.renderer.shadowMap.enabled = true;
          const filter = new URLSearchParams((globalThis as { location?: { search?: string } }).location?.search ?? '').get('shadowFilter')?.toLowerCase();
          this.renderer.shadowMap.type = filter === 'basic' && THREE.BasicShadowMap != null ? THREE.BasicShadowMap
            : filter === 'pcfsoft' && THREE.PCFSoftShadowMap != null ? THREE.PCFSoftShadowMap
            : THREE.PCFShadowMap;
          // The shadow map is rendered once per frame, in the main pass; the
          // overlay pass samples the same map.
          this.renderer.shadowMap.autoUpdate = false;
          fullDepthRangeForShadowMap(this.renderer, gl, range => { this.shadowDepthRange = range; });
          this.rendererReady();
        }
        this.removedLayers = Math.max(0, this.removedLayers - 1);
      },
      onRemove: (_map: any, gl?: WebGL2RenderingContext) => {
        // A lost context's style.destroy() removes the layers too: contextLost/contextRestored handle that.
        if (gl?.isContextLost?.() || this.restorePending) return;
        this.removedLayers++;
        if (this.removedLayers >= 2) {
          this.renderer?.dispose();
          this.renderer = null;
          for (const entry of this.registry.all()) entry.participant.attached = false;
        }
      },
      render: (gl: WebGL2RenderingContext, args: any) => this.renderPass(pass, gl, args),
    };
  }

  /** Cheap fingerprint of what casts: which roots draw, their direct children and visibility, participant revisions. */
  private casterSignature(drawn: Handle[]): string {
    let sig = '';
    for (const handle of drawn) {
      let sum = 0;
      for (const child of handle.participant.root.children) sum += child.visible ? child.id : child.id * 3;
      sig += `${handle.wrapper.id}:${handle.participant.root.children.length}:${sum}:${handle.participant.revision?.() ?? ''};`;
    }
    return sig;
  }

  /** Landmark shadow stand-ins (shadowStandIns.ts); the quality tier turns them off where shadows are off anyway. */
  shadowStandIns = true;

  /** Too soon after the last redraw (`shadowGapMs`), and the view still where that map reaches. Books one frame for the end of the wait. */
  private inShadowGap(focus: Vec3, zoom: number): boolean {
    const h = this.shadowHeld, left = this.shadowAt + this.shadowGapMs - performance.now();
    if (!h || !this.shadowKey || left <= 0) return false;
    // A jump or another zoom is not a ride: the held box would not cover the view.
    if (shadowHalfSizeForZoom(zoom) !== shadowHalfSizeForZoom(h.zoom) || Math.hypot(focus[0] - h.focus[0], focus[1] - h.focus[1]) > SHADOW_GAP_REACH_M) return false;
    this.shadowTimer ??= setTimeout(() => { this.shadowTimer = null; this.map.triggerRepaint?.(); }, left + 1);
    return true;
  }

  /** Force the shadow map to be redrawn next frame. */
  invalidateShadows(): void { this.shadowKey = ''; this.map.triggerRepaint?.(); }

  // ---- frame budget (engine/frameBudget.ts, perf end-game lane 2) ----
  /** Notch 1+: shadow casters whose nearest point is beyond this from the eye skip the shadow pass; null: all cast. */
  private shadowCasterM: number | null = null;
  /** The last shadow redraw's own triangles and draws, and the main-pass frame it was in. */
  private lastShadow = { triangles: 0, calls: 0, frame: -1, hidden: 0 };
  private shadowBudgetWrapped = false;
  private readonly casterSpheres = new WeakMap<object, any>();
  private eyeScratch: { v4: any; eye: any; sph: any; box: any } | null = null;

  /** The notch's shadow-caster distance (frameBudget.ts NotchSettings.shadowCasterM); a change redraws the map. */
  getShadowCasterM(): number | null { return this.shadowCasterM; }
  setShadowCasterM(m: number | null): void {
    const next = m != null && m > 0 ? m : null;
    if (next === this.shadowCasterM) return;
    this.shadowCasterM = next;
    this.wrapShadowBudget();
    this.invalidateShadows();
  }

  /** Drawn Mercator [x, y] and height (m above z = 0) of a clip-space point (x, y, depth in -1..1): where a pick's surface stands. */
  mercatorAt(nx: number, ny: number, depth: number): { x: number; y: number; altitudeM: number } | null {
    const fm = this.lastFrame;
    if (!fm || !this.THREE) return null;
    const p = new this.THREE.Vector3(nx, ny, depth).applyMatrix4(this.camera.projectionMatrixInverse);
    if (![p.x, p.y, p.z].every(Number.isFinite)) return null;
    const u = fm.unitsPerMetre;
    return { x: fm.eye[0] + p.x * u, y: fm.eye[1] - p.y * u, altitudeM: fm.eye[2] / u + p.z };
  }

  /** The eye in the shared frame's world (metres), from the inverse of clipFromWorld (the eye maps to clip (0, 0, z, 0)). */
  private readEye(): any {
    const THREE = this.THREE;
    const e = this.eyeScratch ??= { v4: new THREE.Vector4(), eye: new THREE.Vector3(), sph: new THREE.Sphere(), box: new THREE.Box3() };
    e.v4.set(0, 0, 1, 0).applyMatrix4(this.camera.projectionMatrixInverse);
    if (Math.abs(e.v4.w) > 1e-12) e.eye.set(e.v4.x / e.v4.w, e.v4.y / e.v4.w, e.v4.z / e.v4.w);
    return e.eye;
  }

  /**
   * Wrap the shadow map's render once (only when the frame budget asks: notch 0 without a census never wraps): count the
   * redraw's own triangles and draws, and with a caster distance hide the casters beyond it for that pass only.
   */
  private wrapShadowBudget(): void {
    const renderer = this.renderer, sm = renderer?.shadowMap;
    if (this.shadowBudgetWrapped || !sm || typeof sm.render !== 'function') return;
    this.shadowBudgetWrapped = true;
    const tileCullOn = !/[?&]shadowTileCull=(0|false|off)\b/.test((globalThis as { location?: { search?: string } }).location?.search ?? '');
    const own = sm.render, frame = this;
    sm.render = function (this: any, ...args: unknown[]) {
      if (!this.enabled || (!this.autoUpdate && !this.needsUpdate)) return own.apply(this, args);
      const info = renderer.info.render, t0 = info.triangles, c0 = info.calls;
      const off: any[] = [], splitOwners: any[] = [];
      const limit = frame.shadowCasterM;
      if (limit != null) {
        const eye = frame.readEye(), sph = frame.eyeScratch!.sph;
        const horizDist = (c: { x: number; y: number }) => Math.hypot(c.x - eye.x, c.y - eye.y);
        // Whole-drawn merged chunks (chooseTileDraws) span hundreds of metres: split any owner that reaches past
        // `limit` into its sub-tiles for the shadow pass so distant sub-tiles leave the shadow map. Horizontal ground
        // distance is used so an overhead `above` camera (~230 m up) keeps shadows on buildings around the rider.
        if (tileCullOn) {
          for (const owner of tileRegistry().owners) {
            if (!owner.parent || !owner.visible || !owner.castShadow || owner.userData?.tilesDrawn || !owner.geometry) continue;
            let s = frame.casterSpheres.get(owner.geometry);
            if (!s) { if (!owner.geometry.boundingSphere) owner.geometry.computeBoundingSphere(); s = owner.geometry.boundingSphere; if (s) frame.casterSpheres.set(owner.geometry, s); }
            if (!s) continue;
            sph.copy(s).applyMatrix4(owner.matrixWorld);
            if (horizDist(sph.center) + sph.radius > limit) {
              setTilesDrawn(owner, true);
              if (owner.userData?.tilesDrawn) {
                // updateDrawnWorld already ran while the tiles were hidden: sync their world matrix from the owner.
                for (const t of owner.userData.tiles) {
                  if (t.visible) { t.matrixWorld.copy(owner.matrixWorld); t.matrixWorldNeedsUpdate = false; }
                }
                splitOwners.push(owner);
              }
            }
          }
        }
        frame.scene.traverseVisible((o: any) => {
          if (!o.isMesh || !o.castShadow || !o.geometry) return;
          if (o.isInstancedMesh) {
            if (!o.boundingSphere) return;
            sph.copy(o.boundingSphere).applyMatrix4(o.matrixWorld);
            if (horizDist(sph.center) - sph.radius > limit) { o.visible = false; off.push(o); }
            return;
          }
          let s = frame.casterSpheres.get(o.geometry);
          if (!s) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); s = o.geometry.boundingSphere; if (!s) return; frame.casterSpheres.set(o.geometry, s); }
          sph.copy(s).applyMatrix4(o.matrixWorld);
          if (horizDist(sph.center) - sph.radius > limit) { o.visible = false; off.push(o); }
        });
      }
      try { return own.apply(this, args); }
      finally {
        for (const o of off) o.visible = true;
        for (const owner of splitOwners) setTilesDrawn(owner, false);
        frame.lastShadow = { triangles: info.triangles - t0, calls: info.calls - c0, frame: frame.stats.main.frames, hidden: off.length };
      }
    };
  }

  /**
   * The frame's counts for the frame budget (frameBudget.ts FrameCensus): every triangle and draw of the last main and
   * overlay passes with the last shadow redraw in place of whatever redraw that frame did, and of those the far layers'
   * main-pass triangles (frustum-culled as drawStats). Walks the far participants' trees: call it a few times a second.
   */
  private censusFrustum: any = null;
  private censusInvMat: any = null;
  private cachedCensusFrame = -1;
  private cachedCensus: (FrameCensus & { shadowTriangles: number; shadowDraws: number; shadowHidden: number }) | null = null;
  private statsFrustum: any = null;
  private statsSphere: any = null;

  frameCensus(): (FrameCensus & { shadowTriangles: number; shadowDraws: number; shadowHidden: number }) | null {
    this.wrapShadowBudget();
    const main = this.stats.main, overlay = this.stats.overlay;
    if (!main.frames) return null;
    const fastCensus = !/[?&]fastCensus=(0|false|off)\b/.test((globalThis as { location?: { search?: string } }).location?.search ?? '');
    if (fastCensus && this.cachedCensusFrame === main.frames && this.cachedCensus) return this.cachedCensus;
    const shadowInMain = this.lastShadow.frame === main.frames - 1;
    const mainTris = main.triangles - (shadowInMain ? this.lastShadow.triangles : 0);
    const mainCalls = main.calls - (shadowInMain ? this.lastShadow.calls : 0);
    const THREE = this.THREE;
    const frustum = (this.censusFrustum ??= new THREE.Frustum()).setFromProjectionMatrix(this.camera.projectionMatrix);
    const eye = this.readEye(), sph = this.eyeScratch!.sph, box = this.eyeScratch!.box;
    const invMat = (this.censusInvMat ??= new THREE.Matrix4());
    const drawn = new Set(this.lastDrawn.main ?? []);
    let far = 0;
    const count = (object: any): number => {
      if (!object.isMesh || !object.geometry || !object.layers.test(this.camera.layers)) return 0;
      const g = object.geometry;
      if (object.frustumCulled && !object.isInstancedMesh) {
        if (!g.boundingSphere) g.computeBoundingSphere();
        if (!frustum.intersectsSphere(sph.copy(g.boundingSphere).applyMatrix4(object.matrixWorld))) return 0;
      }
      const vertices = Math.min(g.index ? g.index.count : g.attributes.position?.count ?? 0, g.drawRange.count);
      return Math.floor(vertices / 3) * (object.isInstancedMesh ? object.count : 1);
    };
    for (const entry of this.registry.all()) {
      const id = entry.id;
      if (!drawn.has(id) || (id !== 'engine-overview' && id !== 'facades' && id !== 'landmarks')) continue;
      const root = entry.participant.participant.root;
      if (id === 'engine-overview') { root.traverseVisible((o: any) => { far += count(o); }); continue; }
      if (id === 'facades') { root.traverseVisible((o: any) => { if (o.isMesh && isFarLayer(id, o.name || '', null)) far += count(o); }); continue; }
      for (const child of root.children) {
        if (!child.visible) continue;
        if (fastCensus && !child.isBatchedMesh) {
          const levelKey = child.children?.[0]?.children?.[0]?.id ?? child.children?.length ?? 0;
          let cached = child.userData?._censusSphere;
          if (!cached || cached.key !== levelKey) {
            box.setFromObject(child);
            if (box.isEmpty()) {
              (child.userData ??= {})._censusSphere = { key: levelKey, empty: true, local: null };
              continue;
            }
            box.getBoundingSphere(sph);
            const det = child.matrixWorld.determinant();
            const local = Math.abs(det) > 1e-30 ? sph.clone().applyMatrix4(invMat.copy(child.matrixWorld).invert()) : null;
            cached = (child.userData ??= {})._censusSphere = { key: levelKey, empty: false, local };
          } else if (cached.empty) {
            continue;
          } else if (cached.local) {
            sph.copy(cached.local).applyMatrix4(child.matrixWorld);
          } else {
            box.setFromObject(child);
            if (box.isEmpty()) continue;
            box.getBoundingSphere(sph);
          }
        } else {
          box.setFromObject(child);
          if (box.isEmpty()) continue;
          box.getBoundingSphere(sph);
        }
        const nearest = Math.max(0, sph.center.distanceTo(eye) - sph.radius);
        if (!isFarLayer(id, child.name || child.type, nearest) || nearest <= FAR_LANDMARK_M) continue;
        child.traverseVisible((o: any) => { far += count(o); });
      }
    }
    const result = {
      triangles: mainTris + this.lastShadow.triangles + overlay.triangles,
      farTriangles: Math.min(far, mainTris),
      draws: mainCalls + this.lastShadow.calls + overlay.calls,
      shadowTriangles: this.lastShadow.triangles, shadowDraws: this.lastShadow.calls, shadowHidden: this.lastShadow.hidden,
    };
    if (fastCensus) {
      this.cachedCensusFrame = main.frames;
      this.cachedCensus = result;
    }
    return result;
  }

  /** The sun's shadow-map size, or null for the tier's own. */
  setShadowMapSize(size: number | null): void {
    this.baseShadowMapSize ??= this.rig.options.shadowMapSize;
    if (this.rig.setShadowMapSize(size ?? this.baseShadowMapSize)) { this.shadowHeld = null; this.invalidateShadows(); }
  }

  /** A tier re-probe raised the quality tier (renderGovernor.ts retier): its shadow-map size is the new base. */
  setTierShadowMapSize(size: number): void {
    this.baseShadowMapSize = size;
    this.setShadowMapSize(null);
  }

  /** Absolute ENU metres (fixed anchor) of a Mercator point; the shadow snap frame. */
  private absOf(p: Vec3): Vec3 {
    if (!this.anchor) { this.anchor = [p[0], p[1], 0]; this.anchorUnits = mercatorUnitsPerMetre(p[1]); }
    const u = this.anchorUnits, a = this.anchor;
    return [(p[0] - a[0]) / u, -(p[1] - a[1]) / u, p[2] / u];
  }

  private mercatorOfAbs(abs: Vec3): Vec3 {
    const u = this.anchorUnits, a = this.anchor!;
    return [a[0] + abs[0] * u, a[1] - abs[1] * u, abs[2] * u];
  }

  /**
   * Triangles each participant drew in the last frame, frustum-culled like three (shadow passes not included).
   * Diagnostics for GPU load on phones and iPads (Sentry CANAL-RECALL-7); walks the scene, so call it on demand.
   */
  private readonly lastDrawn: Partial<Record<FramePass, string[]>> = {};

  drawStats(): Record<string, { meshes: number; triangles: number }> {
    const THREE = this.THREE;
    const frustum = (this.statsFrustum ??= new THREE.Frustum()).setFromProjectionMatrix(this.camera.projectionMatrix);
    const sphere = (this.statsSphere ??= new THREE.Sphere());
    const out: Record<string, { meshes: number; triangles: number }> = {};
    const drawn = new Set(Object.values(this.lastDrawn).flat());
    for (const entry of this.registry.all()) {
      if (!drawn.has(entry.id)) continue;
      const stats = { meshes: 0, triangles: 0 };
      entry.participant.participant.root.traverseVisible((object: any) => {
        if (!object.isMesh || !object.geometry) return;
        // A tiled owner (tiledGeometry.ts drawAsTiles) sits on a layer the camera skips; its tiles are counted instead.
        if (!object.layers.test(this.camera.layers)) return;
        const geometry = object.geometry;
        if (object.frustumCulled && !object.isInstancedMesh) {
          if (!geometry.boundingSphere) geometry.computeBoundingSphere();
          if (!frustum.intersectsSphere(sphere.copy(geometry.boundingSphere).applyMatrix4(object.matrixWorld))) return;
        }
        const vertices = Math.min(geometry.index ? geometry.index.count : geometry.attributes.position?.count ?? 0, geometry.drawRange.count);
        stats.meshes++;
        stats.triangles += Math.floor(vertices / 3) * (object.isInstancedMesh ? object.count : 1);
      });
      out[entry.id] = stats;
    }
    return out;
  }

  /** `?framePhases=1`: the shadow map's own render, inside 'three render main', as its own phase. */
  private shadowPhaseWrapped = false;
  private wrapShadowPhase(renderer: any, phases: NonNullable<ReturnType<typeof framePhases>>): void {
    this.shadowPhaseWrapped = true;
    const sm = renderer?.shadowMap;
    if (!sm || typeof sm.render !== 'function') return;
    const own = sm.render;
    sm.render = function (...args: unknown[]) { const t = performance.now(); try { return own.apply(this, args); } finally { phases.add('three shadow map (inside render main)', performance.now() - t); } };
  }

  /**
   * The flight recorder's shadow slot and `shadow-redraw` mark (hitchRecorder.ts): three's shadow map render, timed
   * only when it redraws (`needsUpdate`); a held map returns at once and is not a mark. Once per shadow map (a restored
   * context brings a new renderer).
   */
  private wrapShadowHitch(renderer: any): void {
    const sm = renderer?.shadowMap;
    if (!sm || typeof sm.render !== 'function' || sm.__hitchWrapped) return;
    sm.__hitchWrapped = true;
    const own = sm.render;
    // three's WebGLShadowMap.render(lights, scene, camera); fixed arity, no rest array per frame.
    sm.render = function (this: { needsUpdate: boolean }, lights: unknown, scene: unknown, camera: unknown) {
      const rec = hitchRecorder();
      if (!rec || !this.needsUpdate) return own.call(this, lights, scene, camera);
      rec.open(PH.shadow); rec.begin();
      try { return own.call(this, lights, scene, camera); } finally { rec.end('shadow-redraw'); rec.close(PH.shadow); }
    };
  }

  private renderPass(pass: FramePass, gl: WebGL2RenderingContext, args: any): void {
    const renderer = this.renderer;
    if (!renderer) return;
    // A lost context answers createShader with null and three throws from
    // every frame (Sentry CANAL-RECALL-5, Safari/Mac); MapLibre restores it.
    if (gl.isContextLost?.()) return;
    if (this.uploads.length) this.sendTextures();
    if (this.coverWatch?.check(performance.now())) {
      this.coverSkipped++;
      this.lastDrawn[pass] = [];
      const s = this.stats[pass];
      s.ms = 0; s.calls = 0; s.triangles = 0;
      return;
    }
    if (pass === 'main' && this.deferredCompiles.length) {
      // One deferred compile per warm-up step, after the first draw's own compiles.
      const now = performance.now();
      if (now - this.resumedAt >= RESUME_DEFERRED_COMPILE_MS && now - this.lastDeferredCompile >= PRECOMPILE_STEP_MS) { const next = this.deferredCompiles.shift()!; this.lastDeferredCompile = now; this.compile(next.object, next.pass, next.scene, next.camera); }
      if (this.deferredCompiles.length) this.map.triggerRepaint?.();
    }
    const main: Mat4 | undefined = args?.defaultProjectionData?.mainMatrix ?? args;
    if (!main || (main as any).length !== 16) return;
    const fm = this.driveMatrices ?? frameMatrices(main);
    if (!fm) return;
    if (this.lastFrame !== fm) {
      this.lastFrame = fm;
      this.camera.projectionMatrix.fromArray(fm.clipFromWorld);
      this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
      this.worldFromMercatorM.fromArray(fm.worldFromMercator);
    }
    if (this.skyGradient) {
      this.skyGradient.mesh.visible = pass === 'main';
      if (pass === 'main') this.skyGradient.update(this.camera.projectionMatrixInverse);
    }
    const phases = framePhases();
    if (phases && !this.shadowPhaseWrapped) this.wrapShadowPhase(renderer, phases);
    const rec = hitchRecorder();
    if (rec) this.wrapShadowHitch(renderer);
    const view = this.frameView ?? this.readView();
    if (this.scene.fog || this.markingFade) this.rangeFog(fm, view);
    const ctx: FrameContext = {
      pass, frame: fm, worldFromMercator: this.worldFromMercatorM, clipFromWorld: this.camera.projectionMatrix,
      zoom: view.zoom,
      bounds: view.bounds,
    };
    this.checkView(view, `${pass} start`);
    const drawn: Handle[] = [];
    const drawnIds: string[] = [];
    if (rec) rec.open(PH.beforeRender);
    for (const entry of this.registry.all()) {
      const handle = entry.participant;
      if (entry.pass !== pass) { handle.wrapper.visible = false; continue; }
      let ok = false;
      const b0 = phases ? performance.now() : 0;
      if (rec) rec.participantBegin();
      try { ok = handle.participant.beforeRender?.(ctx) !== false; }
      catch (error) { console.warn(`Shared frame participant ${entry.id} failed`, error); }
      if (rec) rec.participantEnd(rec.labelOf(entry.id));
      if (phases) phases.add(`beforeRender ${entry.id}`, performance.now() - b0);
      this.checkView(view, `after ${entry.id}`);
      handle.wrapper.visible = ok;
      if (!ok) continue;
      const late = this.late && handle.participant.lateRoot?.();
      if (late) this.late!.hold(late);
      const local = handle.participant.mercatorFromLocal?.(ctx);
      handle.wrapper.matrix.copy(this.worldFromMercatorM);
      if (local) handle.wrapper.matrix.multiply(this.tmp.fromArray(local));
      handle.wrapper.matrixWorldNeedsUpdate = true;
      drawn.push(handle);
      drawnIds.push(entry.id);
    }
    this.lastDrawn[pass] = drawnIds;
    if (rec) rec.close(PH.beforeRender);
    if (!drawn.length) return;
    const t0 = performance.now();
    renderer.resetState();
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    if (w !== this.viewport[0] || h !== this.viewport[1]) {
      this.viewport = [w, h];
      renderer.setViewport(0, 0, w, h);
    }
    renderer.info.autoReset = false;
    renderer.info.reset();
    if (pass === 'main') {
      // Tiled meshes (tiledGeometry.ts): whole or through their culled tiles, per mesh, from what is on screen.
      const t = chooseTileDraws(this.THREE, this.camera.projectionMatrix, this.tileWholeShare, this.tileScratch ??= { frustum: new this.THREE.Frustum(), sphere: new this.THREE.Sphere(), m: new this.THREE.Matrix4() });
      this.tileDraws = t;
      if (phases) phases.add('tile draws', performance.now() - t0);
      const s0 = phases ? performance.now() : 0;
      // castShadow stays constant (toggling it recompiles every lit program);
      // below the shadow zoom, or when switched off, the map is not redrawn and
      // its contribution is zeroed instead.
      const ramp = this.options.shadowRamp ? Math.max(0, Math.min(1, this.options.shadowRamp(ctx.zoom))) : ctx.zoom >= (this.options.shadowMinZoom ?? 15) ? 1 : 0;
      const shadows = this.rig.options.shadows && this.shadowsOn && ramp > 0;
      this.rig.sun.shadow.intensity = shadows ? this.rig.options.shadowIntensity * ramp : 0;
      let redraw = false;
      if (shadows) {
        const c = view.center();
        let focus = this.absOf(mercatorOfLngLat(c.lng, c.lat, 0)), zoom = ctx.zoom;
        // Held (shadowEvery > 1): the box of the last redraw, until the n-th pass since it.
        const every = this.shadowEvery > 1 && this.shadowHeld && this.shadowSince + 1 < this.shadowEvery;
        const held = every || this.inShadowGap(focus, zoom) ? this.shadowHeld : null;
        if (held) { focus = held.focus; zoom = held.zoom; }
        const fit = this.rig.follow(focus, zoom, abs => worldOfMercator(fm, this.mercatorOfAbs(abs)), this.options.shadowSnapM ?? 16);
        // The scene is static and the box moves in coarse steps, so the map is
        // redrawn only when the box, the casters or the age say so. Between
        // redraws only the shadow matrix follows the moving (eye-relative) world.
        const key = `${fit.targetAbs.map(v => v.toFixed(3)).join(',')}|${fit.right}|${this.casterSignature(drawn)}`;
        redraw = !held && (key !== this.shadowKey || ++this.shadowAge >= (this.options.shadowRefreshFrames ?? 120));
        if (redraw) { this.shadowKey = key; this.shadowAge = 0; this.shadowRedraws++; this.shadowHeld = { focus, zoom }; this.shadowSince = 0; this.shadowAt = performance.now(); }
        else {
          this.shadowSince++;
          this.rig.sun.updateMatrixWorld();
          this.rig.sun.shadow.updateMatrices(this.rig.sun);
        }
      } else this.shadowKey = '';
      renderer.shadowMap.needsUpdate = redraw;
      const r0 = phases ? performance.now() : 0;
      if (phases) phases.add('shadow fit', r0 - s0);
      // Behind a covering card a compile only waits its turn, so the primer is drawn below instead.
      if (redraw && !this.shadowPrimed && !this.coverPaused && this.canCompileShadows()) {
        const primer = shadowPrimer(this.THREE);
        this.compile(primer);
        disposeShadowPrimer(primer);
        this.shadowPrimed = true;
      }
      // The first redraw also links every depth-program variant (shadowPrimer.ts): zero-area casters, no pixels.
      const primer = redraw && !this.shadowPrimed ? shadowPrimer(this.THREE) : null;
      if (primer) this.scene.add(primer);
      // After the primer joins the scene: its casters need world matrices too (the scene does not auto-update).
      this.updateWorld(phases);
      const r1 = phases ? performance.now() : 0;
      let ok: boolean;
      // Submit without the shadow pass inside it (that is its own slot and a `shadow-redraw` mark).
      if (rec) rec.openExcept(PH.submit, PH.shadow);
      // The overlay pass (route ribbon, question street) keeps its exact colours: the curve is the main pass's only.
      try { ok = withDrawTone(this, () => renderLosingContext(renderer, this.scene, this.camera, gl)); }
      finally { if (primer) { disposeShadowPrimer(primer); this.shadowPrimed = true; } if (rec) rec.closeExcept(PH.submit, PH.shadow); }
      if (phases) phases.add('three render main', performance.now() - r1);
      if (!ok) return;
      if (this.lively && this.contactAo && ctx.zoom >= CONTACT_AO_MIN_ZOOM) {
        this.contactAo.draw(gl, fm.clipFromWorld, this.camera.projectionMatrixInverse.elements, { strength: this.lively.contact, reachM: this.lively.contactM, relief: this.wallRelief, ...(this.softEdges ? { near: this.lively.near, nearM: this.lively.nearM, proud: this.lively.proud } : null) });
        renderer.resetState();
      }
    } else {
      const r0 = phases ? performance.now() : 0;
      if (rec) rec.open(PH.submit);
      try {
      renderer.shadowMap.needsUpdate = false;
      this.updateWorld(phases);
      for (const handle of drawn) {
        const xray = handle.participant.xrayMaterial?.();
        if (!xray) continue;
        for (const other of drawn) other.wrapper.visible = other === handle;
        this.scene.overrideMaterial = xray;
        try { if (!renderLosingContext(renderer, this.scene, this.camera, gl)) return; }
        finally { this.scene.overrideMaterial = null; }
      }
      for (const handle of drawn) handle.wrapper.visible = true;
      const ok = renderLosingContext(renderer, this.scene, this.camera, gl);
      if (phases) phases.add('three render overlay', performance.now() - r0);
      if (!ok) return;
      } finally { if (rec) rec.close(PH.submit); }
    }
    const s = this.stats[pass];
    s.ms = performance.now() - t0; s.calls = renderer.info.render.calls; s.triangles = renderer.info.render.triangles; s.frames++;
  }
}

/**
 * Run `work` with the tone curve the main pass draws with. three.js keys a program by the renderer's tone mapping, so a
 * precompile outside this built a program no frame used, and the first draw compiled the real one inside the frame
 * (22 to 25 Dec 2026: every precompile was wasted, 20 of 101 programs at the Westerkerk were such leftovers).
 */
export function withDrawTone<T>(frame: { renderer: any; lively?: unknown; THREE?: any }, work: () => T): T {
  if (!frame.lively) return work();
  const { renderer, THREE } = frame, before = renderer.toneMapping;
  renderer.toneMapping = THREE.CustomToneMapping;
  try { return work(); } finally { renderer.toneMapping = before; }
}

/**
 * A context can die between `isContextLost()` and the shader compile inside
 * `render`: `createShader` then answers null and three's `shaderSource(null)`
 * throws a TypeError from the animation frame (Sentry CANAL-RECALL-5, Safari
 * on Mac, the same second as its CANAL-RECALL-7 context loss). That frame is
 * dropped quietly; `webglcontextlost` follows and contextLost() takes over.
 * Any error from a live context still throws. Returns whether it drew.
 */
/** `?shadowPrimer=0` (or `window.__canalRecallShadowPrimer = false`): no depth-program primer (A/B control). */
function shadowPrimerOff(): boolean {
  const g = globalThis as { __canalRecallShadowPrimer?: unknown; location?: { search?: string } };
  if (g.__canalRecallShadowPrimer === false) return true;
  try { return new URLSearchParams(g.location?.search ?? '').get('shadowPrimer') === '0'; } catch { return false; }
}

/** `?precompileShadows=0` (or `window.__canalRecallPrecompileShadows = false`): compile shadow depth programs on first draw, as before. */
export function precompileShadowsFlag(search?: string): boolean {
  const g = globalThis as { __canalRecallPrecompileShadows?: unknown; location?: { search?: string } };
  if (search === undefined && typeof g.__canalRecallPrecompileShadows === 'boolean') return g.__canalRecallPrecompileShadows;
  try {
    const v = new URLSearchParams(search ?? g.location?.search ?? '').get('precompileShadows');
    return !(v === '0' || v === 'false' || v === 'off');
  } catch { return true; }
}

export function renderLosingContext(renderer: { render(scene: any, camera: any): void }, scene: any, camera: any, gl: WebGL2RenderingContext): boolean {
  try {
    renderer.render(scene, camera);
    return true;
  } catch (error) {
    if (gl.isContextLost?.() || LOST_SHADER_ERROR.test(String((error as Error)?.message ?? error))) return false;
    throw error;
  }
}

/** A null shader handed to `shaderSource`/`compileShader`/`attachShader`, as WebKit, Chromium and Gecko word it. */
export const LOST_SHADER_ERROR = /\b(?:shaderSource|compileShader|attachShader)\b/;

/**
 * Draw the sun's shadow map at the full depth range.
 *
 * MapLibre renders a 3D custom layer with `gl.depthRange(0, k)`, where
 * k = 1 − (style layers + 2) · 2 / 2¹⁶ (its `depthRangeFor3D`, so 3D layers sit
 * under the 2D sublayers). The range is GL state, not framebuffer state, so
 * three's shadow pass inherited it: every depth written into the shadow map
 * was scaled by k, while the receivers compare against the unscaled
 * light-space depth. With ~300 style layers k ≈ 0.991, so a surface at light
 * depth z read an occluder (1 − k)·z closer to the sun than itself: metres in
 * a 600 m deep box. Every sun-facing surface beyond the first few metres of
 * the box shadowed itself (Royal Palace 95 % of its sun-side pixels, the
 * Nassaukade block 64 %), and no bias short of metres hid it, while a CPU ray
 * cast toward the sun found nothing in the way (docs/LOOK.md §Light).
 * The main pass keeps MapLibre's range: its depths must compare with
 * MapLibre's own extrusions.
 */
export function fullDepthRangeForShadowMap(renderer: any, gl: WebGL2RenderingContext, seen?: (range: [number, number]) => void): void {
  const shadowMap = renderer.shadowMap;
  if (!shadowMap || shadowMap.__fullDepthRange) return;
  const render = shadowMap.render;
  shadowMap.render = function (this: any, ...args: unknown[]) {
    if (!this.enabled || (!this.autoUpdate && !this.needsUpdate)) return render.apply(this, args);
    const range = gl.getParameter(gl.DEPTH_RANGE) as Float32Array;
    const lo = range[0], hi = range[1];
    seen?.([lo, hi]);
    // `renderer.shadowMap.fullDepthRange = false` restores the old behaviour (diagnostics, before/after shots).
    if ((lo === 0 && hi === 1) || this.fullDepthRange === false) return render.apply(this, args);
    gl.depthRange(0, 1);
    try { return render.apply(this, args); }
    finally { gl.depthRange(lo, hi); }
  };
  shadowMap.__fullDepthRange = true;
}
