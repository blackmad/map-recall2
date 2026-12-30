// Draws the curated landmark models, and hides the extrusions they replace.
//
// The city-wide building layer is honest about where every building is and
// says nothing about what any of them looks like. This layer is the opposite,
// for a handful of buildings, and the two must never be visible at once — a
// textured Palace standing inside a grey box is worse than either alone.
//
// The ordering is deliberate and is the whole reason this is a class rather
// than a style rule: the extrusion is hidden only after the GLB has decoded
// and been added to the scene. A player on a slow connection, or one whose
// download fails, keeps the grey box. There is never a hole on the Dam.
//
// three.js is shared across the 3D bundles — see three-runtime-source.js.
import { createRecipeLook, RECIPE_LOOK_SHARED } from '../../../src/canalRecall/buildingRecipe/recipeLook.ts';
import { plainBounds, withinView } from '../../../src/canalRecall/engine/worldStreamer.ts';
import { normaliseLandmarkMaterials } from '../../../src/canalRecall/landmarks/landmarkShading.ts';
import { attachRetailFit, installRetailApertures, installRetailApertureTemplates, retailAperturesReady } from '../../../src/canalRecall/retailFit/three.ts';
import { ApertureBatch } from '../../../src/canalRecall/retailFit/apertureBatch.ts';
import { shopRoomLayers } from '../../../src/canalRecall/look/shopRoomAtlas.ts';
import { shopRoomBase } from '../../../src/canalRecall/retailPages.ts';
import { retailLogoLayer } from '../../../src/canalRecall/retailLogos.ts';
import { kitDressOn } from '../../../src/canalRecall/kitRetail/kitDress.ts';
import { dressKitChunk, dressKitChunkSteps, kitDressTable, scanKitChunk } from '../../../src/canalRecall/kitRetail/kitDressThree.ts';
import { bespokeRoomsOn, installBespokeRooms } from '../../../src/canalRecall/kitRetail/bespokeRooms.ts';
import { dressBespokeRooms } from '../../../src/canalRecall/kitRetail/bespokeRoomsThree.ts';
import { softenBakedGlare } from '../../../src/canalRecall/glassGlareThree.ts';
import { depthFadeFlag, depthFadeOptOut } from '../../../src/canalRecall/look/depthFade.ts';
import { countsAsLandmark } from '../../../src/canalRecall/buildingCategory.ts';
import { readBrickOf } from '../../../src/canalRecall/look/stockBrickRead.ts';
import { cityLookEnabled } from '../../../src/canalRecall/look/cityLook.ts';
import { INFERRED_SLOT_SOURCE } from '../../../src/canalRecall/look/materialSlotInference.ts';
import { arrivalPlan } from '../../../src/canalRecall/landmarks/arrivalPlan.ts';
import { landmarkHighlightStates } from '../../../src/canalRecall/look/highlightLandmarks.ts';
import { buildPickBvhs, nearestVisibleHit } from '../../../src/canalRecall/landmarks/pickBvh.ts';
import { anchorDistanceM, coolingDown, landmarkLowReachM, modelReachM, keepReachM, keepSpareLevels, LANDMARK_SCREEN_KEEP_MARGIN, LANDMARK_SCREEN_LOAD_MARGIN, landmarkScreenWalkMs, landmarkScreenMinPx, tooSmallOnScreen, landmarkCooldownMs, landmarkReachM, landmarkResidencyPolicy, landmarkScreenNearM, screenWanted, pastMinDwell, pickEvictions, pickEvictionsByBytes, residentBytes, sphereOnScreen, withinReach } from '../../../src/canalRecall/landmarks/landmarkResidency.ts';
import { levelGpuBytes, textureGpuBytes } from '../../../src/canalRecall/landmarks/residentBytes.ts';
import { popFadeFlag } from '../../../src/canalRecall/engine/popFade.ts';
// Lane P3 (#328, `?landmarkDissolve`): a level swap dissolves (screen-door, complementary) instead of switching in one frame.
import { DissolveWarmth, LevelDissolves, NO_LEVEL, landmarkArriveFlag, landmarkDissolveFlag, landmarkHoldFlag, landmarkYieldFlag } from '../../../src/canalRecall/engine/levelDissolve.ts';
import { freezeStaticMatrices } from '../../../src/canalRecall/landmarks/staticMatrices.ts';
import { hasReleasedVertexData, releaseGeometryOnUpload, releaseShapeOnUpload, releaseVertexDataOnUpload } from '../../../src/canalRecall/landmarks/releaseVertexData.ts';
import { withVertexData } from '../../../src/canalRecall/rendererShared/vertexReadBack.ts';
import { SHADOW_STAND_IN_PENDING, disposeShadowStandIn, pageStandInCache, shadowStandInFor, shadowStandInSteps } from '../../../src/canalRecall/rendererShared/shadowStandIns.ts';
import { ensureBounds, ensureGeometryBounds, pageFastBounds } from '../../../src/canalRecall/rendererShared/fastBounds.ts';
import { levelDwellMs, levelSwapDue } from '../../../src/canalRecall/landmarks/levelDwell.ts';
// The page's worker pool (engine/workerPool.ts; started by the building and ground layers) welds the shadow stand-ins off the main thread (#129).
import { existingWorkerPool } from '../../../src/canalRecall/engine/workerPool.ts';
// The view comes from the WorldCamera (engine/worldCameraOf.ts, P5 B6), not the MapLibre-shaped map.
import { onViewChange, worldCameraOf } from '../../../src/canalRecall/engine/worldCameraOf.ts';
import { canSkipWalk, outsideSlack } from '../../../src/canalRecall/engine/viewSlack.ts';
import { applyMeshHighlight, highlightRecipe, LANDMARK_WORLD_UP } from '../../../src/canalRecall/look/highlight.ts';
// Landmarks from the air (lane R4-B #244): lod2 stand-ins and one batched draw for them.
import { CHUNK_LOD2_DOWNGRADE_PX, chooseLandmarkLevel, farLodDefaultM, farLodLevel, landmarkFarLodM, initialLandmarkLevel, lod2IsCurrent, lod2Url, nearestRadiusPx, ordinaryLod1DowngradePx, projectedRadiusPx } from '../../../src/canalRecall/landmarks/landmarkLod.ts';
import { FrameBudget, groundBudgetGate, pageFrameBudget } from '../../../src/canalRecall/ownGround/frameBudget.ts';
import { inTurns } from '../../../src/canalRecall/landmarks/arrivalTurns.ts';
import { drapeFoot, prepareFoot, prepareFootSteps, remapFoot } from '../../../src/canalRecall/landmarks/footDrape.ts';
import { preparePanes, preparePanesSteps } from '../../../src/canalRecall/landmarks/modelPanes.ts';
import { LandmarkBatch, batchingMaterial, isNearBatchEligibleMesh, mergeLevelByLook, mergeLevelByMaterial, mergeSiblingsByMaterial, mergeSiblingsByMaterialSteps, nearBatchKeyOf } from '../../../src/canalRecall/landmarks/landmarkBatch.ts';
import { LandmarkSpatialIndex } from '../../../src/canalRecall/landmarks/landmarkSpatialIndex.ts';
import { isAerialView } from '../../../src/canalRecall/rendererShared/aerialView.ts';
import { lowestPandBase } from '../../../src/canalRecall/streetChunks/mergeRanges.ts';
import { isDepthFadeOptOut, optOutFog } from '../../../src/canalRecall/look/depthFade.ts';
// Lane R4-G (#250): a textured model's images resident at a capped size while they stay finer than the screen.
import { cappedSize, landmarkTexCapFlag, nearestPixelsPerMetre, texelDensity, wantsCap } from '../../../src/canalRecall/landmarks/landmarkTexCap.ts';
import { sinkFoot, sinkFootSteps, standingMinY } from '../../../src/canalRecall/landmarks/modelFoot.ts';
import { hitchBegin, hitchEnd } from '../../../src/canalRecall/engine/hitchRecorder.ts';
import { ModelPlants } from '../../../src/canalRecall/freePlants/modelPlants.ts';
import modelPlants from '../../../src/canalRecall/landmarks/modelPlants.json';
import { urlParams } from '../../../src/canalRecall/urlParams.ts';
const { THREE, GLTFLoader, MeshoptDecoder } = window.CanalRecallThree;
const { SIGNATURE_MODELS, placementFor, basemapBuildingFilter } = window.CanalRecallSignatureLandmarks;

const lodApi = () => window.CanalRecallSignatureLandmarks;

const assetUrl = (path, id) => {
  const url = new URL(path, window.location.href);
  const version = window.CanalRecallSignatureLandmarks.MODEL_ASSET_VERSIONS?.[id];
  if (version && !url.searchParams.has('asset')) url.searchParams.set('asset', version);
  return url.href;
};

/** URL of one level of a model that has a lod1 (or lod2) sibling. Each level is versioned by its own fingerprint. */
const levelUrl = (spec, level) => {
  if (level === 'lod2') {
    const url = new URL(lod2Url(spec.modelUrl), window.location.href);
    // A street chunk's lod2 record rides on its spec (chunks.json row, lane R4-C #245); a landmark's is in modelLods.json.
    const record = spec.chunkLod2 ?? lodApi().MODEL_LODS[spec.id].lod2;
    url.searchParams.set('asset', `${record.sourceHash}-${record.buildVersion}`);
    return url.href;
  }
  if (level !== 'lod1') return assetUrl(spec.modelUrl, spec.id);
  const url = new URL(lodApi().lod1Url(spec.modelUrl), window.location.href);
  url.searchParams.set('asset', lodApi().MODEL_LODS[spec.id].sourceHash);
  return url.href;
};

/** The highlight the rest of the game already uses for the building being
 *  asked about. Matching it exactly matters more than picking a nicer colour:
 *  a player learns "yellow means this one". */
const HIGHLIGHT_COLOUR = 0xffd21f;
/** Main-thread milliseconds one slice of the ground re-base pass may take before yielding to a frame (#129). */
const GROUND_BASE_SLICE_MS = 4;

/** A URL flag: `?name=0` (or `window.__canalRecall<Name>` false) turns a default-on feature off. */
/** Concurrent level loads when the level wanted is lod2 (the others keep two). */
const LOD2_LOADS = 8;
const flagOn = (name, fallback = true) => {
  const global = window[`__canalRecall${name[0].toUpperCase()}${name.slice(1)}`];
  if (typeof global === 'boolean') return global;
  try {
    const value = urlParams(window.location.search).get(name);
    if (value === '0' || value === 'false') return false;
    if (value === '1' || value === 'true') return true;
  } catch { /* no location */ }
  return fallback;
};
const numberFlag = name => {
  try { const v = Number(urlParams(window.location.search).get(name)); return Number.isFinite(v) && v > 0 ? v : undefined; } catch { return undefined; }
};

/**
 * Rotation about the vertical axis, in radians, that points the model's wide
 * side along a given compass bearing.
 *
 * The custom-layer transform is `translate · scale(u, −u, u) · rotZ(a) ·
 * rotX(π/2)`. Working a unit vector through it, the model's +X axis comes out
 * at compass bearing `90° − a`, because the negated Y in that scale flips
 * handedness and Mercator's +Y runs south. So the rotation needed for a
 * bearing is its complement, and getting this backwards puts the Palace's
 * facade against Nieuwezijds Voorburgwal instead of the Dam.
 */
function rotationForBearing(bearingDegrees) {
  return ((90 - bearingDegrees) * Math.PI) / 180;
}


export class SignatureLandmarks {
  /**
   * @param map            a MapLibre map
   * @param maplibregl     the MapLibre module, for MercatorCoordinate
   * @param onModelShown   called with a spec once its model is actually drawn,
   *                       so the caller can hide the matching extrusion; third argument true: the
   *                       model already carries its own highlight, and no other model's changed
   * @param onSuppressionChanged called when the loaded-only replacement mask
   *                       changes, including disable, removal and rollback
   */
  constructor(map, maplibregl, options = {}) {
    this.map = map;
    this.camera = options.camera || worldCameraOf(map);
    this.maplibregl = maplibregl;
    this.onModelShown = options.onModelShown || (() => {});
    this.onSuppressionChanged = options.onSuppressionChanged || (() => {});
    this.onHostWallOpeningsChanged = options.onHostWallOpeningsChanged || (() => {});
    this.canShowModel = options.canShowModel || (spec => !spec.hostWallOpenings?.length);
    /** Which specs to draw. Defaults to the whole curated list; the demo passes
     *  a single candidate so an asset can be judged before it is committed. */
    this.models = options.models || SIGNATURE_MODELS;
    // The demo owns `building-3d` alone. The game already filters that layer for
    // the coloured extract, so it opts out and composes suppression itself.
    this.manageBasemapFilter = options.manageBasemapFilter !== false;
    this.getBasemapBaseFilter = options.getBasemapBaseFilter || null;
    this.loadVisibleOnly = options.loadVisibleOnly === true;
    /** Start with loading held (see setSuspended); the game resumes it when a ride's camera takes over. */
    this._suspended = options.suspended === true;
    this.depthBiasEnabled = options.depthBiasEnabled !== false;
    this.streetChunks = options.streetChunks === true;
    this.buildingTypes = options.buildingTypes !== false;
    /**
     * Bumped by every change to what `_requestModels` reads besides the view (pending, failed, shown, the model list,
     * the generation): a walk that found nothing to load is skipped only while this and the view's margin hold.
     */
    const coarseTouch = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)')?.matches;
    if (coarseTouch && flagOn('touchTurnBudget') && typeof document !== 'undefined' && typeof requestAnimationFrame === 'function'
      && !/[?&]groundFrameBudget=/.test(window.location?.search ?? '') && globalThis.__canalRecallGroundFrameBudget === undefined) {
      const raf = requestAnimationFrame.bind(globalThis);
      let ticking = false, lastUse = 0;
      const tick = () => {
        budget.onFrame();
        if (performance.now() - lastUse < 1000) raf(tick); else ticking = false;
      };
      const touch = () => { lastUse = performance.now(); if (!ticking) { ticking = true; raf(tick); } };
      const budget = new FrameBudget({
        now: () => { touch(); return performance.now(); },
        nextFrame: () => new Promise(resolve => raf(() => setTimeout(resolve, 0))),
        yieldTask: () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise(resolve => setTimeout(resolve, 0))),
      }, 4, groundBudgetGate(window.location?.search ?? ''));
      globalThis.__canalRecallGroundFrameBudget = budget;
    }
    this._requestRev = 0;
    this._pending = this._tracked(new Map());
    this._installQueue = [];
    this._gltfParseChain = Promise.resolve();
    this._maxFetchPending = coarseTouch ? 4 : 8;
    this._failed = this._tracked(new Set());
    /** One decoded GLB per shared-mesh URL (recipe-pipeline houses); instances clone it and share geometry and materials. */
    this._sharedAssets = new window.CanalRecallSignatureLandmarks.SharedAssetCache();
    this._generation = 0;
    this._removed = false;
    this._lastLevelMoveAt = -Infinity;
    this._lastLevelMoveZoom = NaN;
    this._moveStepTimer = 0;
    this._runMoveLevels = () => {
      if (this._removed) return;
      if (flagOn('levelMoveThrottle') && !(this._suspended && this._reveal)) {
        const now = performance.now(), z = this.camera.zoom();
        if (now - this._lastLevelMoveAt < 120 && Math.abs(z - this._lastLevelMoveZoom) < 0.05) return;
        this._lastLevelMoveAt = now;
        this._lastLevelMoveZoom = z;
      }
      this._updateLevels();
    };
    this._onMove = () => {
      if (this.sharedFrame && !this._suspended && !(globalThis.__canalUploadCoordinator?.hurried?.() ?? false)
        && !window.__canalRecallLandmarkGateCheck && !window.__canalRecallLandmarkRequests
        && flagOn('splitLandmarkMove') && typeof setTimeout === 'function') {
        if (this._moveStepTimer) return;
        this._moveStepTimer = setTimeout(() => {
          this._moveStepTimer = 0;
          if (this._removed) return;
          this._evictFar();
          this._requestModels();
          setTimeout(this._runMoveLevels, 0);
        }, 0);
        return;
      }
      this._evictFar();
      this._requestModels();
      this._runMoveLevels();
    };
    /**
     * Residency (landmarks/landmarkResidency.ts): by GPU bytes of the resident levels with a keep radius (lane
     * landmark-residency 2026-11-27), or the fixed model count before (`?landmarkBudgetMB=0`, `?landmarkBudget=N`, or a
     * host's `options.residencyBudget`). `residencyBudget` is the model count in count mode, the model ceiling in bytes mode.
     */
    this.residency = options.residencyBudget != null
      ? { mode: 'count', models: options.residencyBudget, budgetBytes: Infinity, keepM: 0, airModels: options.residencyBudget }
      : landmarkResidencyPolicy(window.location?.search ?? '', !!window.matchMedia?.('(pointer: coarse)')?.matches);
    this.residencyBudget = this.residency.models;
    this._lastEvictCheck = 0;
    /**
     * Landmark reach (landmarks/landmarkResidency.ts, lane R1-C #225): metres from the view centre within which a
     * model loads and counts as in view for eviction; a pitched view's bounds reach the horizon. 2000 m desktop,
     * 1000 m touch; `?landmarkReach=0` is the horizon-deep reach before (Infinity).
     */
    this.reachM = options.reachM ?? landmarkReachM(window.location?.search ?? '', !!window.matchMedia?.('(pointer: coarse)')?.matches);
    /** Phones: only models on the screen or this close (metres) load and count as in view (landmarkResidency.ts); null: all in the bounds. */
    this.screenNearM = landmarkScreenNearM(window.location?.search ?? '', !!window.matchMedia?.('(pointer: coarse)')?.matches);
    this.screenMinPx = landmarkScreenMinPx(window.location?.search ?? '', !!window.matchMedia?.('(pointer: coarse)')?.matches);
    this.screenWalkMs = landmarkScreenWalkMs(window.location?.search ?? '');
    /**
     * No model loads below this zoom (2026-10-23). The overview raster draws the
     * city to z15.6; below z15 "visible" is every landmark in Amsterdam, which is
     * how the setup screen, route previews and zoomed-out views pulled in dozens
     * of GLBs nobody could see (a Safari session lost its GPU after 30 in 30 s).
     * The start flight also suspends loading (setSuspended); this covers the rest.
     */
    this.minLoadZoom = options.minLoadZoom ?? 15;
    /** Models given back to their extrusion because they were far off-view over budget. */
    this.evictions = 0;
    // The view's bounds, computed once per camera change (see _viewBounds).
    this._viewBoundsCache = null;
    this._dropViewBounds = () => { this._viewBoundsCache = null; };
    this.enabled = true;
    this.suppressing = true;
    /** Specs whose model has loaded and is in the scene. */
    this.shown = this._tracked(new Set());
    this.activeLandmarkId = null;
    /** The page's one three.js frame (no own layer, renderer or lights). */
    this.sharedFrame = options.sharedFrame || null;
    this._entries = [];
    this._sharedRoot = new THREE.Group();
    this._sharedRoot.name = 'signature-landmarks';
    if (this.sharedFrame) this._attachShared(options.sharedOrder ?? 20);
    this._loadStreetChunks();
    this._loadBuildingTypes();
    // No frame (headless checks): load and place as usual into a root nobody draws.
    if (!this.sharedFrame) this._setup(map);
  }

  /**
   * Street surveys (hosts opt in with `options.streetChunks`, so review pages that pass a single candidate model are
   * untouched; ordinaryChunks.ts `streetSurveyMode`). Chunks by default since 2026-10-16 (`?streetChunks=retired`: the block-face chunks and the
   * per-house recipe models leave the model list, so their pands draw as generic extrusions (or recipe tiles) like
   * their neighbours. `?streetChunks=0` keeps the per-house models. `?streetChunks=1` draws each block face as ONE
   * chunk model (one mesh, per-pand ranges in glTF extras; see streetChunks/manifest.ts) instead of its houses: the
   * houses a chunk replaces leave the model list, and any already drawn are dropped, so nothing is drawn twice.
   */
  _loadStreetChunks() {
    const { streetChunksEnabled, heldStreetChunks, streetSurveyMode, withoutStreetSurveys, applyStreetChunks, rowWallChunks, rowFrontFlagNow } = window.CanalRecallSignatureLandmarks;
    if (this.streetChunks !== true) return;
    if (streetSurveyMode?.(window.location.search) === 'retired') {
      this.models = withoutStreetSurveys(this.models);
      this._dropEntries(new Set((this._entries || []).filter(e => e.spec.buildingCategory === 'street-survey').map(e => e.spec.id)));
      return;
    }
    if (!streetChunksEnabled?.(window.location.search)) return;
    // House rows (houseLine/rowFront.ts): a chunk swaps to its variant without the walls a row draws only when a loaded
    // row-front record states that wall (`wallOnly`); no records, or the flag off (`?rowFront=0`), keep every chunk whole.
    const walls = rowWallChunks && rowFrontFlagNow?.()
      ? fetch(new URL('../data/front-records/row-front.json', window.location.href)).then(r => r.ok ? r.json() : null).then(rowWallChunks).catch(() => new Set())
      : Promise.resolve(new Set());
    Promise.all([fetch(new URL('./ordinary-buildings-data/chunks.json', window.location.href), { cache: 'no-cache' })
      .then(response => response.ok ? response.json() : Promise.reject(new Error(`chunks.json ${response.status}`))), walls])
      .then(([manifest, wallChunks]) => {
        if (this._removed) return;
        const { models, replaced } = applyStreetChunks(this.models, manifest, heldStreetChunks?.(window.location.search), wallChunks);
        this.models = models;
        this._dropEntries(replaced);
        this._requestModels();
      })
      .catch(error => console.warn('Street chunks unavailable; keeping per-house models.', error));
  }

  /**
   * Building types (default ON since 2026-10-16; game host only): shared unit meshes drawn with THREE.InstancedMesh
   * for the Nieuw-West areas (src/canalRecall/buildingTypes/runtime.ts, bundled as js/building-types.bundle.js).
   * One spec per area; its scene is built by `spec.sceneFactory`, and its `suppressOsmIds` are the BAG panden it
   * replaces, so the OSM/BAG extrusion is suppressed exactly like a street chunk's. The host passes
   * `buildingTypes: false` under `?recipeTiles=1`, whose tiles carry the types.
   */
  _loadBuildingTypes() {
    if (!this._aperturesRequested && typeof window !== 'undefined' && typeof fetch === 'function') {
      this._aperturesRequested = true;
      const base = document.baseURI || window.location.href;
      Promise.all([
        fetch(new URL('./retail-apertures.json', base)).then(r => (r.ok ? r.json() : null)).catch(() => null),
        fetch(new URL('../data/extracts/amsterdam/shop-templates.json', base)).then(r => (r.ok ? r.json() : null)).catch(() => null),
      ]).then(([ap, st]) => {
        if (this._removed) return;
        if (ap) installRetailApertures(ap);
        if (st) installRetailApertureTemplates(st);
        if (retailAperturesReady()) this._attachPendingApertures();
      });
    }
    if (this.streetChunks !== true || !this.buildingTypes) return;
    const script = document.createElement('script');
    script.src = new URL('./js/building-types.bundle.js', window.location.href).href;
    const loaded = new Promise((resolve, reject) => { script.onload = resolve; script.onerror = () => reject(new Error('building-types.bundle.js')); });
    document.head.appendChild(script);
    Promise.all([loaded, fetch(new URL('./building-types/instances.json', window.location.href), { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject(new Error(`instances.json ${r.status}`)))])
      .then(([, instances]) => {
        if (this._removed) return;
        const api = window.CanalRecallBuildingTypes, specs = [], packs = new api.TypePackReader(new URL('./building-types/', window.location.href).href);
        for (const [area, list] of api.groupByArea(instances)) {
          const anchor = api.areaAnchor(list), radius = api.areaRadiusMetres(list);
          const instAnchors = list.map(i => i.anchor), cosArea = Math.cos(anchor[1] * Math.PI / 180);
          const btCullM = (api.CULL_METRES || 700) + 50;
          let built = null;
          specs.push({
            id: `building-types-${area}`, assetKind: 'ordinary-building', buildingCategory: 'street-survey', name: `Building types: ${area}`, landmarkId: '',
            modelUrl: '', suppressOsmIds: api.suppressionIds(list), spatialSuppression: false, heightMetres: 17, heightToleranceMetres: 1, groundAltitudeMetres: 0, facingOffsetDegrees: 0,
            footprint: { centre: anchor, headingDegrees: 90, lengthMetres: radius * 2, widthMetres: radius * 2 },
            areaRadiusM: radius,
            btCullM,
            minInstanceDistM: centre => {
              let min2 = Infinity;
              const cx = centre.lng, cy = centre.lat;
              for (let k = 0; k < instAnchors.length; k++) {
                const a = instAnchors[k], dx = (a[0] - cx) * 111320 * cosArea, dy = (a[1] - cy) * 110574;
                const d2 = dx * dx + dy * dy;
                if (d2 < min2) min2 = d2;
              }
              return Math.sqrt(min2);
            },
            disposeScene: () => {
              if (built) {
                built.dispose?.();
                built = null;
                if (window.__canalRecallBuildingTypes) delete window.__canalRecallBuildingTypes[area];
              }
            },
            surveyed: { anchor, northOffsetDegrees: 0, source: 'Building types: one shared unit mesh per design, instance list from BAG footprints and 3DBAG roofs.' },
            attribution: { title: `Building types: ${area}`, author: 'Ride Amsterdam', sourceUrl: 'https://data.amsterdam.nl/', licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/', modifications: 'Parametric facade types fitted to BAG footprints; photo-confirmed per building.' },
            sceneFactory: async () => {
              const loader = this._loader;
              const loadUnit = async unit => {
                const gltf = await loader.parseAsync(await packs.glb(unit), '');
                const dressed = await (this._dress(gltf) ?? gltf);
                return this._shade(dressed).scene;
              };
              built = await api.createBuildingTypes({ THREE, loadUnit, getCentre: () => this.camera.center() }, list);
              built.group.userData.recipeLook = true;
              window.__canalRecallBuildingTypes = Object.assign(window.__canalRecallBuildingTypes || {}, { [area]: built });
              return built.group;
            },
            pandForHit: (object, instanceId) => built?.pandForHit(object, instanceId) ?? null,
          });
        }
        this.models = [...this.models, ...specs];
        this._requestModels();
      })
      .catch(error => console.warn('Building types unavailable; keeping the OSM/BAG extrusions.', error));
  }

  /** Remove drawn models by spec id, freeing their resources and giving back their extrusions. */
  _dropEntries(ids) {
    const dropped = (this._entries || []).filter(entry => ids.has(entry.spec.id));
    if (!dropped.length) return;
    this._entries = this._entries.filter(entry => !ids.has(entry.spec.id));
    for (const entry of dropped) { this._levelFades?.finish(entry); this.shown.delete(entry.spec.id); this._unbatch(entry); this._apertureBatch?.remove(entry.spec.id); entry.holder?.parent?.remove(entry.holder); this._modelPlants?.drop(entry.plants); this._disposeModel(entry.group, entry.spec, entry.url); this._disposeSpare(entry); }
    this._applySuppression();
    this.map.triggerRepaint();
  }

  /**
   * Shared-frame registration. Each model keeps the Mercator transform it was
   * placed with, as a holder matrix under a root whose local space *is*
   * Mercator; the frame maps that to its world, lights it with the one rig
   * and draws every landmark in one render instead of one per model.
   */
  _attachShared(order) {
    this._unregister = this.sharedFrame.register('landmarks', {
      root: this._sharedRoot,
      onAttach: () => this._setup(this.map),
      // A context loss empties MapLibre's style until the restored one loads; models that landed in that gap
      // failed on its calls (`getLayer` of a null style) and would keep their extrusions for the session.
      // Models whose vertex arrays were freed after upload (_releaseVertexData) cannot be uploaded again: drop them
      // before the restored renderer draws, and load them afresh below.
      onContextRestored: () => {
        for (const e of this._entries || []) this._unbatch(e);
        this._nearBatch?.dispose(); this._nearBatch = null; this._nearBatchMeta = null;
        this._dropEntries(new Set((this._entries || []).filter(e => hasReleasedVertexData(e.imported) || hasReleasedVertexData(e.spare)).map(e => e.spec.id)));
        this._rebuildShadowStandIns();
        for (const e of this._entries || []) this._syncBatch(e);
        this._failed.clear(); this._applyBasemapFilter(); this._requestModels();
      },
      beforeRender: ctx => {
        if (this._removed || !this.enabled) return false;
        // Current camera matrices first so freshly installed models and per-frame near-batch culling judge this frame.
        this._clipFromWorld = ctx.clipFromWorld;
        this._worldFromMercator = ctx.worldFromMercator;
        (this._nearFrustum ??= new THREE.Frustum()).setFromProjectionMatrix(ctx.clipFromWorld);
        if (this._installQueue?.length) {
          const coord = globalThis.__canalUploadCoordinator;
          const next = this._installQueue[0];
          if (!coord || coord.tryConsume(next.bytes ?? 512 * 1024)) {
            this._installQueue.shift();
            next.run();
          }
          if (this._installQueue.length) this.map.triggerRepaint();
        }
        if (!this._entries.length) return false;
        const nearOn = this._nearBatchOn();
        let any = false;
        for (const entry of this._entries) {
          const show = this._nearby(entry.spec, entry.placement.anchor, ctx.bounds()) && this.canShowModel(entry.spec);
          entry.holder.visible = show;
          if (entry.batched) for (const id of entry.batchIds) this._batch.setVisible(id, show);
          if (entry.nearBatched) {
            if (!show || !this._canJoinNearBatch(entry) || !this._entryOnScreen(entry, 1.05)) {
              this._unbatchNear(entry);
            } else {
              for (const id of entry.nearBatchIds) this._nearBatch.setVisible(id, show);
            }
          } else if (nearOn && show && this._canJoinNearBatch(entry) && this._entryOnScreen(entry, 1.0)) {
            this._syncBatch(entry);
          }
          if (this._apertureBatch?.has(entry.spec.id)) this._apertureBatch.setVisible(entry.spec.id, show && entry.level === 'full');
          // Picking: world-space ray, against matrixWorld (which now includes the frame).
          entry.pickProjection = show ? ctx.clipFromWorld : null;
          if (show) any = true;
        }
        // Level dissolves (lane P3): advance; keep frames coming while one runs.
        if (this._levelFades?.size && this._levelFades.step(undefined, flagOn('paceDissolveEnd') ? 1 : Infinity)) this.map.triggerRepaint();
        if (this._texCapSide()) this._updateTexCaps(ctx.clipFromWorld);
        // The frame's world is already east/north/up metres.
        if (any && this._recipeLook) this._recipeLook.enuFromWorld.value.identity();
        return any;
      },
    }, { order });
  }

  /** Leave the frame and give every model back to its extrusion (what the legacy layer's onRemove did). */
  remove() {
    this._unregister?.();
    this._unregister = null;
    this._removed = true;
    this._generation++;
    this._hostOpeningRevision = '[]';
    this.onHostWallOpeningsChanged();
    this._offView?.(); this._offView = null;
    if (this._moveStepTimer) { clearTimeout(this._moveStepTimer); this._moveStepTimer = 0; }
    this._pending.clear();
    if (this._installQueue) this._installQueue.length = 0;
    this._levelFades?.flush();
    for (const entry of this._entries) { entry.holder?.parent?.remove(entry.holder); this._modelPlants?.drop(entry.plants); this._disposeModel(entry.group, entry.spec, entry.url); this._disposeSpare(entry); }
    this._batch?.dispose(); this._batch = null;
    this._nearBatch?.dispose(); this._nearBatch = null; this._nearBatchMeta = null;
    this._apertureBatch?.dispose(); this._apertureBatch = null;
    this._entries = [];
    this.shown.clear();
    this._loader = null;
    this._applySuppression();
  }

  /** Loader set-up, once the frame attaches. */
  _setup(map) {
    this._removed = false;
    this._generation++;
    const loader = new GLTFLoader();
    // The runtime GLBs are EXT_meshopt_compression; without this the load
    // fails and every landmark silently falls back to its grey box.
    if (MeshoptDecoder) loader.setMeshoptDecoder(MeshoptDecoder);
    this._loader = loader;
    // moveend on WorldCamera; the view-bounds cache also lasts one frame (it is keyed by the view besides).
    this._offView?.();
    const offMove = onViewChange(this.camera, this._onMove), offFrame = this.camera.onFrame(this._dropViewBounds);
    this._offView = () => { offMove(); offFrame(); };
    this._requestModels();
  }

  /**
   * Hold model loading while the camera sweeps (the start-of-ride flight).
   * Its overview frames the whole city, so "visible" became every landmark in
   * Amsterdam: ~70 GLBs parsed and placed during the overview and flight on
   * the measured route, each one also restyling the map. Models already shown
   * stay; loading resumes for wherever the camera lands.
   */
  setSuspended(suspended) {
    if (this._suspended === !!suspended) return;
    this._suspended = !!suspended;
    if (!this._suspended && this._reveal) { this._reveal = null; this._requestIdle = null; }
    if (!this._suspended) this._requestModels();
  }

  /**
   * Reveal hand-over (engine/revealLandmarks.ts, #268): while loading is suspended under the loading screen, the models
   * nearest the first racing frame load at that frame's pose (`camera`, a read-only pose camera) and pick their level
   * there, at most `budget` of them. Resuming drops it; null clears it. Never called with `?revealSwap=0`.
   */
  setRevealPose(camera, budget = 0) {
    this._reveal = camera && budget > 0 ? { camera, left: budget } : null;
    this._requestIdle = null;
    if (this._reveal && this._suspended) this._requestModels();
  }

  /** Runs `fn` with the reveal pose as the camera (the walk, the level choice and the view bounds read it). */
  _atRevealPose(fn) {
    const camera = this.camera;
    this.camera = this._reveal.camera;
    this._viewBoundsCache = null;
    try { return fn(); } finally { this.camera = camera; this._viewBoundsCache = null; }
  }

  setEnabled(enabled) {
    this.enabled = !!enabled;
    // A hidden model must give its extrusion back, or the Dam has a hole in it.
    this._applySuppression();
    if (this.enabled) this._requestModels();
    this.map.triggerRepaint();
  }

  /** Pick the actual visible surface, using the same projection as drawing.
   * Ground-centroid proximity cannot identify a roof or facade at pitch. */
  inspectAtScreen(x, y, width, height) {
    if (!this.enabled || !width || !height) return null;
    const nx = x / width * 2 - 1, ny = 1 - y / height * 2;
    let result = null;
    const local = new THREE.Ray(), toLocal = new THREE.Matrix4(), view = this._viewBounds();
    for (const entry of this._entries || []) {
      if (!this.canShowModel(entry.spec) || !entry.pickProjection || !this._nearby(entry.spec, entry.placement.anchor, view)) continue;
      const inverse = entry.pickProjection.clone().invert();
      const near = new THREE.Vector3(nx, ny, -1).applyMatrix4(inverse);
      const far = new THREE.Vector3(nx, ny, 1).applyMatrix4(inverse);
      // Bounding-box pre-test in the group's own space (matrixWorld as last drawn, like pickProjection):
      // a model the ray misses costs one box test instead of a matrix walk and a mesh-by-mesh raycast.
      const box = this._pickBox(entry);
      if (box) {
        local.origin.copy(near); local.direction.copy(far).sub(near);
        local.applyMatrix4(toLocal.copy(entry.group.matrixWorld).invert());
        if (!local.intersectsBox(box)) continue;
      }
      entry.group.updateWorldMatrix(true, true);
      const ray = new THREE.Raycaster(near, far.sub(near).normalize());
      // Same hit as `ray.intersectObject(entry.group, true).find(hit => hit.object.visible)`, through a per-mesh
      // BVH once one is built; the first pick that reaches a model queues its build for idle time.
      const unbuilt = { count: 0 };
      // A batched lod2 model's own mesh is hidden (the batch draws it); it is what is on screen, so it is picked.
      if (entry.batched) for (const mesh of entry.batched) mesh.visible = true;
      let hit;
      try { hit = nearestVisibleHit(entry.group, ray, unbuilt); } finally { if (entry.batched) for (const mesh of entry.batched) mesh.visible = false; }
      if (unbuilt.count) this._queuePickBvh(entry);
      if (!hit) continue;
      const depth = hit.point.clone().applyMatrix4(entry.pickProjection).z;
      if (depth < -1 || depth > 1 || result && depth >= result.depth) continue;
      // A street chunk is one mesh for several panden: the face under the cursor says which one.
      const pand = entry.spec.chunkPands?.[window.CanalRecallSignatureLandmarks.pandIndexForFace(hit.object.geometry?.userData?.pandRanges, hit.faceIndex)];
      const typePand = entry.spec.pandForHit?.(hit.object, hit.instanceId);
      result = { id: pand?.buildingId || (typePand ? `NL.IMBAG.Pand.${typePand}` : entry.spec.suppressOsmIds?.[0]) || entry.spec.landmarkId,
        landmarkId: entry.spec.landmarkId, name: pand?.address || entry.spec.name,
        lngLat: entry.placement.anchor, depth, featureTarget: null,
        ...(pand?.footprint ? { footprint: { type: 'Polygon', coordinates: pand.footprint }, height: entry.spec.heightMetres }
          : entry.spec.buildingFootprint ? { footprint: entry.spec.buildingFootprint, height: entry.spec.heightMetres } : {}) };
    }
    return result;
  }

  /** Build the pick BVHs of a model that picks reach, in idle time, a mesh at a time. */
  _queuePickBvh(entry) {
    (this._pickBvhQueue ||= new Set()).add(entry);
    if (this._pickBvhIdle) return;
    const idle = window.requestIdleCallback || (fn => setTimeout(() => fn({ timeRemaining: () => 4, didTimeout: false }), 100));
    // Idle time when there is some; an uncapped or busy frame loop leaves none, so after 250 ms a
    // callback runs anyway and builds for up to 3 ms (a mesh is built whole: ~1-2 ms per 5k triangles).
    const step = deadline => {
      this._pickBvhIdle = null;
      const start = performance.now();
      const left = () => deadline.didTimeout ? 3 - (performance.now() - start) : deadline.timeRemaining() - 2;
      for (const queued of this._pickBvhQueue) {
        if (this._removed || !this._entries.includes(queued)) { this._pickBvhQueue.delete(queued); continue; }
        if (buildPickBvhs(queued.group, Math.max(0, left()))) this._pickBvhQueue.delete(queued);
        if (left() <= 0) break;
      }
      if (this._pickBvhQueue.size) this._pickBvhIdle = idle(step, { timeout: 250 });
    };
    this._pickBvhIdle = idle(step, { timeout: 250 });
  }

  /** The drawn level's bounds in `entry.group`'s own space, padded; cached until the level or its geometry changes. */
  _pickBox(entry) {
    if (entry.pickBox !== undefined && entry.pickBox !== null) return entry.pickBox || null;
    const group = entry.group, box = new THREE.Box3(), part = new THREE.Box3(), m = new THREE.Matrix4();
    group.updateWorldMatrix(true, true);
    const inverse = new THREE.Matrix4().copy(group.matrixWorld).invert();
    // Lines, points and sprites are picked with a distance threshold, not their bounds: no pre-test then.
    let thresholded = false;
    group.traverse(object => {
      if (object.isLine || object.isPoints || object.isSprite) thresholded = true;
      if (!object.isMesh || !object.geometry) return;
      let bounds;
      if (object.isInstancedMesh) { if (!object.boundingBox) object.computeBoundingBox(); bounds = object.boundingBox; }
      else { if (!object.geometry.boundingBox) object.geometry.computeBoundingBox(); bounds = object.geometry.boundingBox; }
      if (bounds && !bounds.isEmpty()) box.union(part.copy(bounds).applyMatrix4(m.multiplyMatrices(inverse, object.matrixWorld)));
    });
    if (thresholded || box.isEmpty()) { entry.pickBox = false; return null; }
    // Pad by 1 % of the diagonal plus a hair: the pre-test must never reject what the raycast would hit.
    return (entry.pickBox = box.expandByScalar(box.getSize(part.min).length() * 0.01 + 1e-6));
  }

  /** Hosts drawing the complete city already remove basemap geometry. The
   * legacy offset otherwise pulls intersecting roof faces through one another. */
  setDepthBiasEnabled(enabled) {
    const next = !!enabled;
    if (this.depthBiasEnabled === next) return;
    this.depthBiasEnabled = next;
    this._applySuppression();
    this.map.triggerRepaint();
  }

  /** Turns footprint suppression on or off without unloading anything. */
  setSuppressing(suppressing) {
    this.suppressing = !!suppressing;
    this._applySuppression();
    this.map.triggerRepaint();
  }

  /** Re-sync batching if the city/building look or `?landmarkNearBatch` flag changes at runtime. */
  setBuildingLook() {
    for (const entry of this._entries || []) this._syncBatch(entry);
    this.map?.triggerRepaint?.();
  }

  /** Whether a loaded, visible model lights up for this landmark — in which
   *  case the map needs no locator dot beside it (user report 2026-09-29,
   *  "why do I get both the yellow dot and the yellow building?"). */
  highlights(landmark) {
    if (!this.enabled || !landmark || !landmark.id) return false;
    return (this._entries || []).some(entry => (entry.spec.landmarkId === landmark.id || (entry.spec.relatedLandmarkIds || []).includes(landmark.id)));
  }

  /** Mirrors the extrusion layer's highlight onto the models, so a landmark
   *  question looks the same whichever representation is on screen. */
  setActiveLandmark(landmark) {
    this.activeLandmarkId = landmark && landmark.id ? landmark.id : null;
    this._highlightLandmark = landmark || null;
    // `?highlight=a|b|c` (look/highlight.ts): materials kept, passes, dimmed neighbours, building types per pand.
    if (highlightRecipe().keepMaterials) return this._applyHighlightStyle(landmark);
    for (const entry of this._entries || []) {
      const highlighted = (entry.spec.landmarkId === this.activeLandmarkId || (entry.spec.relatedLandmarkIds || []).includes(this.activeLandmarkId));
      if (entry.highlighted === highlighted) continue;
      entry.highlighted = highlighted;
      entry.group.traverse(child => {
        if (!child.isMesh || !child.material) return;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        // City look (`?cityLook=1`): one material per variant is shared by every building; swap to its highlight variant.
        if (!Array.isArray(child.material) && child.material.userData?.cityLook && this._recipeLook?.city) {
          child.material = this._recipeLook.city.highlighted(child.material, highlighted);
          return;
        }
        for (const material of materials) {
          // Recipe-look materials are shared by every house with that slot and tint; tinting one would light them all.
          if (!material.emissive || material.userData?.[RECIPE_LOOK_SHARED]) continue;
          if (!material.userData.canalRecallBaseEmissive) {
            material.userData.canalRecallBaseEmissive = material.emissive.clone();
          }
          if (highlighted) material.emissive.setHex(HIGHLIGHT_COLOUR).multiplyScalar(0.5);
          else material.emissive.copy(material.userData.canalRecallBaseEmissive);
          material.needsUpdate = true;
        }
      });
      // A lit landmark leaves the batch (its own lod2 mesh carries the highlight) and climbs to its own level.
      this._syncBatch(entry);
    }
    if (this._lod2On()) this._updateLevels();
    this.map.triggerRepaint();
  }

  /** One model's highlight state: its materials and passes, and in or out of the batch. */
  _lightEntry(entry, state) {
    if (entry.highlightState === state) return;
    const city = this._recipeLook?.city;
    entry.highlightState = state;
    entry.highlighted = state === 'highlight';
    this._syncBatch(entry);
    // Highlight passes are new children: give them world matrices (legacy scenes no longer auto-update).
    applyMeshHighlight(THREE, entry.group, state, { cityVariant: (m, s) => city ? city.dimmed(m, s === 'dim') : m, up: this.sharedFrame ? LANDMARK_WORLD_UP.shared : LANDMARK_WORLD_UP.legacy });
  }

  _applyHighlightStyle(landmark) {
    const { states, ids, focus } = landmarkHighlightStates(this._entries || [], landmark);
    for (const entry of this._entries || []) {
      this._lightEntry(entry, states.get(entry) || 'plain');
    }
    if (this._lod2On()) this._updateLevels();
    for (const area of Object.values(window.__canalRecallBuildingTypes || {})) area.setHighlighted?.(ids, focus);
    this.map.triggerRepaint();
  }

  /**
   * Removes the extrusion a model replaces, and biases the model forward for
   * whatever the removal cannot catch.
   *
   * Two mechanisms, because neither is sufficient alone.
   *
   * The id filter is `basemapBuildingFilter`, the same one `vector-map.js`
   * uses to stop the basemap redrawing buildings the game draws itself. I had
   * concluded this was impossible — the tiles batch buildings and expose no
   * OSM id in their properties — and was wrong: the vector-tile *feature id*
   * encodes it as `osmId * 10 + type`, which `encodeBasemapBuildingId` undoes.
   * It does not catch everything, and main's own note records why: pairing the
   * extract against the basemap leaves a remainder no id can match.
   *
   * So the depth bias stays for that remainder. The extrusion's front wall and
   * the model's facade are near-coplanar, and a depth tie is what put the grey
   * in front; a polygon offset settles it in the model's favour without
   * disabling the depth test, so a building genuinely between the player and
   * the Palace still occludes it properly.
   */
  _applySuppression() {
    this._applyBasemapFilter();
    const openingRevision = JSON.stringify(this.shownHostWallOpenings());
    if (openingRevision !== this._hostOpeningRevision) {
      this._hostOpeningRevision = openingRevision;
      this.onHostWallOpeningsChanged();
    }
    const bias = this._currentDepthBias();
    this._batch?.setDepthBias(bias);
    this._nearBatch?.setDepthBias(bias);
    for (const entry of this._entries || []) this._biasEntry(entry, bias);
    // Hosts also draw ordinary shells/roofs outside the basemap. Notify on
    // disable, rollback and removal as well as successful insertion, so an
    // unavailable replacement immediately restores every fallback layer.
    const suppressing = this.enabled && this.suppressing ? this._suppressingEntries() : [];
    const suppressionToken = suppressing.map(e => e.spec.id).join('\n');
    if (suppressionToken !== this._suppressionToken) {
      this._suppressionToken = suppressionToken;
      this._suppressionRevision = suppressionToken;
      this.onSuppressionChanged();
    }
  }

  _currentDepthBias() { return this._depthBias = this.enabled && this.suppressing && this.depthBiasEnabled ? -1 : 0; }

  /** One model's materials biased towards the viewer, once per level it draws. */
  _biasEntry(entry, bias) {
    if (entry.depthBias === bias) return;
    entry.depthBias = bias;
    entry.group.traverse(child => {
      if (!child.isMesh || !child.material) return;
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      for (const material of materials) {
        material.polygonOffset = bias !== 0;
        // Constant offset only: a slope-scaled factor reorders the model's own faces at grazing angles
        // (striped slab tops through the Rijksmuseum entrance and H'ART portico, 2026-10-10 audit).
        material.polygonOffsetFactor = 0;
        material.polygonOffsetUnits = bias * 4096;
        material.needsUpdate = true;
      }
    });
  }

  /** Optional explicit attachment metadata, available only for loaded/shown models.
   * Missing, failed, removed or disabled models never carve their host shell. */
  shownHostWallOpenings() {
    if (!this.enabled || this._removed) return [];
    return (this._entries || []).filter(entry => this.shown.has(entry.spec.id))
      .flatMap(entry => (entry.spec.hostWallOpenings || []).map(config => ({
        ...config, enabled: config.enabled !== false, additiveModelAvailable: true,
      })));
  }

  /** OSM ids of every footprint a currently drawn model replaces. */
  shownSuppressOsmIds() {
    if (!this.enabled || !this.suppressing) return [];
    return this._suppressingEntries().flatMap(entry => [...entry.spec.suppressOsmIds]);
  }

  /** Entries whose replaced buildings are hidden: all but those still dissolving in under `?landmarkHold` (lane P5). */
  _suppressingEntries() {
    return (this._entries || []).filter(entry => !entry.arriving);
  }

  /** The same models as shownSuppressOsmIds, with their ids: `?bagTiles=1` swaps each
   *  model's suppress list for the pands covers.json says it stands on. */
  shownSuppressModels() {
    if (!this.enabled || !this.suppressing) return [];
    return this._suppressingEntries().map(entry => ({ id: entry.spec.id, suppressOsmIds: [...entry.spec.suppressOsmIds] }));
  }

  /** Footprints of every currently drawn model, for spatial suppression of the
   *  coloured extract (which names buildings the landmark id does not). */
  shownFootprints() {
    if (!this.enabled || !this.suppressing) return [];
    return this._suppressingEntries()
      .filter(entry => entry.spec.spatialSuppression !== false)
      .map(entry => entry.spec.footprint)
      .filter(Boolean);
  }

  /** Hides the basemap's own copy of every building a shown model replaces. */
  _applyBasemapFilter() {
    if (!this.manageBasemapFilter) return;
    if (!basemapBuildingFilter || !this.map.getLayer('building-3d')) return;
    const active = this.enabled && this.suppressing;
    // Prefer a live base filter from the host (the game's extract-wide hide)
    // so we compose with it. Fall back to capturing whatever the style had.
    let base;
    if (this.getBasemapBaseFilter) {
      base = this.getBasemapBaseFilter();
    } else {
      if (this._baseBuildingFilter === undefined) {
        this._baseBuildingFilter = this.map.getFilter('building-3d') || null;
      }
      base = this._baseBuildingFilter;
    }
    const osmIds = active
      ? this._suppressingEntries().flatMap(entry => [...entry.spec.suppressOsmIds])
      : [];
    this.map.setFilter('building-3d', basemapBuildingFilter(osmIds, base));
  }

  /** `collection` with its add/set/delete/clear bumping `_requestRev` (see the request gate in `_requestModels`). */
  _tracked(collection) {
    for (const name of ['add', 'set', 'delete', 'clear']) {
      const f = collection[name];
      if (typeof f === 'function') collection[name] = (...args) => { this._requestRev++; return f.apply(collection, args); };
    }
    return collection;
  }

  /** How far from the view's centre this model loads: low buildings from nearer by (landmarks/landmarkResidency.ts). */
  _reachM(spec) { return modelReachM(spec.heightMetres, this.reachM, this._lowReach ?? Infinity); }
  /** From the air, where nothing hides the rows further off, low buildings keep the full reach. Once a walk. */
  _setLowReach() { this._lowReach = this._aerialNow() ? Infinity : this._lowReachAsked ??= landmarkLowReachM(window.location?.search ?? ''); }
  /** A model's half-diagonal, metres (what `_nearby` pads the view by). */
  _radiusM(spec) {
    if (spec.areaRadiusM != null && flagOn('lazyBuildingTypes')) return spec.areaRadiusM;
    return Math.hypot(spec.footprint?.lengthMetres || 0, spec.footprint?.widthMetres || 0) / 2;
  }

  _specWithinReach(spec, centre, reachOverrideM = this._reachM(spec)) {
    if (spec.minInstanceDistM && flagOn('lazyBuildingTypes')) {
      const btLim = spec.btCullM || 750;
      const cap = Number.isFinite(reachOverrideM) ? Math.min(reachOverrideM, btLim) : btLim;
      return spec.minInstanceDistM(centre) <= cap;
    }
    if (!Number.isFinite(reachOverrideM)) return true;
    return withinReach(spec.surveyed?.anchor || spec.footprint?.centre, centre, reachOverrideM, this._radiusM(spec));
  }

  /**
   * Whether a model inside the view's bounds is wanted: always without `screenNearM` and from the air, otherwise when it
   * is close by or its sphere is within `margin` half screens of the screen.
   */
  _screenWanted(spec, anchor, centre, margin) {
    if (this.screenNearM === null || !anchor) return true;
    const distM = anchorDistanceM(anchor, centre) - this._radiusM(spec);
    let nearM = this.screenNearM;
    if (margin <= LANDMARK_SCREEN_LOAD_MARGIN && nearM > 100 && flagOn('rearLandmarkCull')) {
      try {
        const b = typeof this.camera.bearing === 'function' ? this.camera.bearing() : NaN;
        if (Number.isFinite(b)) {
          const rad = b * Math.PI / 180, cosLat = Math.cos(centre.lat * Math.PI / 180);
          const dxM = (anchor[0] - centre.lng) * 111320 * cosLat, dyM = (anchor[1] - centre.lat) * 110574;
          const rawD = Math.hypot(dxM, dyM);
          if (rawD > 1 && (dxM * Math.sin(rad) + dyM * Math.cos(rad)) / rawD < -0.25) nearM = 100;
        }
      } catch { /* keep full nearM */ }
    }
    return screenWanted(distM, nearM, () => this._onScreen(spec, margin) && !this._tooSmall(spec, anchor, margin));
  }

  /** Too small on the screen to hold as a model (`landmarkScreenMinPx`); never the building the ride asks about or lights up. */
  _tooSmall(spec, anchor, margin) {
    if (!this.screenMinPx || this._isLit({ spec })) return false;
    const px = this._chunkRadiusPx(anchor, Math.max(this._radiusM(spec), spec.heightMetres || 0));
    return tooSmallOnScreen(px, this.screenMinPx, margin > LANDMARK_SCREEN_LOAD_MARGIN);
  }

  /** Keep loading and render culling aligned, including large footprint edges. */
  _nearby(spec, anchor = spec.surveyed?.anchor || spec.footprint?.centre, bounds = null) {
    if (!anchor) return !this.loadVisibleOnly;
    const radius = Math.hypot(spec.footprint?.lengthMetres || 0, spec.footprint?.widthMetres || 0) / 2;
    return withinView(bounds || this._viewBounds(), anchor, radius);
  }

  /**
   * `map.getBounds()` unprojects the four screen corners; `_nearby` asked for
   * it once per model on every `moveend` (each frame of a ride: the game jumps
   * the camera every frame) and once per entry in render, levels and picking.
   * Kept until the camera moves, the map resizes or a frame has drawn.
   */
  _viewBounds() {
    // Kept while the view (camera and window size) is the one it was measured for, and at most until a frame has drawn.
    // Compared as numbers: this runs once per model per frame, and formatting a key string cost 1.5 s a minute at 4x.
    const cam = this.camera, c = cam.center(), k = this._viewBoundsKey ??= new Float64Array(7);
    const z = cam.zoom(), b = cam.bearing(), p = cam.pitch(), w = window.innerWidth, h = window.innerHeight;
    if (this._viewBoundsCache && k[0] === z && k[1] === c.lng && k[2] === c.lat && k[3] === b && k[4] === p && k[5] === w && k[6] === h) return this._viewBoundsCache;
    k[0] = z; k[1] = c.lng; k[2] = c.lat; k[3] = b; k[4] = p; k[5] = w; k[6] = h;
    return this._viewBoundsCache = plainBounds(cam.bounds());
  }

  /**
   * Give back far, off-view models once more than `residencyBudget` are drawn
   * (at most twice a second). Without it residency grew with the ride until
   * the GPU gave up (landmarks/landmarkResidency.ts). Only with
   * `loadVisibleOnly`: the demo pages draw their whole list on purpose.
   */
  _evictFar() {
    if (!this.loadVisibleOnly || this._removed || !this._entries) return;
    // Bytes at street level; from the air the count budget before (landmarkResidency.ts ResidencyPolicy.airModels).
    let bytesMode = this.residency.mode === 'bytes', countBudget = this.residencyBudget;
    if (bytesMode && this._aerialNow()) { bytesMode = false; countBudget = this.residency.airModels; }
    if (!bytesMode && this._entries.length <= countBudget) return;
    const now = performance.now();
    if (now - this._lastEvictCheck < 500) return;
    this._lastEvictCheck = now;
    const center = this.camera.center(), cos = Math.cos(center.lat * Math.PI / 180);
    const view = this._viewBounds();
    // Desktop-perf 2026-11-27: the heading, so models the ride is leaving go first (landmarkResidency.ts pickEvictions).
    // `?landmarkCooldown=0` restores the plain furthest-first order along with no cool-down.
    const ahead = !(window.__canalRecallLandmarkCooldown === false || (this._cooldownUrl ??= landmarkCooldownMs(window.location.search)) === 0);
    const heading = this.camera.bearing() * Math.PI / 180, fx = Math.sin(heading), fy = Math.cos(heading);
    // Lane P2 (#325, `?popFade`): kept while within 1.25 x the reach, and never given back in its first 10 s.
    this._setLowReach();
    const hysteresis = this._popFade ??= popFadeFlag();
    const screenRule = this.screenNearM !== null && !this._aerialNow();
    const models = this._entries.map(entry => {
      const anchor = entry.placement?.anchor || entry.spec.surveyed?.anchor || entry.spec.footprint?.centre;
      const highlighted = entry.highlighted || (this.activeLandmarkId && entry.spec.landmarkId === this.activeLandmarkId);
      const lazyBt = !!(entry.spec.minInstanceDistM && entry.spec.disposeScene && flagOn('lazyBuildingTypes'));
      return {
        id: entry.spec.id,
        distanceSq: anchor ? ((anchor[0] - center.lng) * cos) ** 2 + (anchor[1] - center.lat) ** 2 : 0,
        behind: ahead && !!anchor && ((anchor[0] - center.lng) * cos * fx + (anchor[1] - center.lat) * fy) < 0,
        inView: !anchor || (lazyBt
          ? entry.spec.minInstanceDistM(center) <= (entry.spec.btCullM || 750) + 200
          : (this._nearby(entry.spec, anchor, view) && withinReach(anchor, center, keepReachM(this._reachM(entry.spec), hysteresis), this._radiusM(entry.spec))
            && (!screenRule || this._screenWanted(entry.spec, anchor, center, LANDMARK_SCREEN_KEEP_MARGIN)))),
        // Procedural building types rebuild a whole instanced scene unless lazyBuildingTypes disposes them far out; a level swap in flight owns its entry.
        evictable: !!anchor && (!entry.spec.sceneFactory || lazyBt) && !entry.levelLoading && !highlighted && pastMinDwell(this._arrivedAt?.get(entry.spec.id), now, hysteresis),
      };
    });
    let ids;
    if (bytesMode) {
      // Lane landmark-residency: GPU bytes of each model's levels (drawn + spare), a shared master once.
      for (let i = 0; i < models.length; i++) { const entry = this._entries[i]; models[i].bytes = this._entryBytes(entry); models[i].sharedKey = entry.spec.sharedModel ? entry.url : null; }
      const keep = this.residency.keepM / 111_320;
      ids = new Set(pickEvictionsByBytes(models, { budgetBytes: this.residency.budgetBytes, maxModels: this.residency.models, keepDistanceSq: keep * keep }));
    } else ids = new Set(pickEvictions(models, { budget: countBudget }));
    if (!ids.size) return;
    this.evictions += ids.size;
    // Desktop-perf 2026-11-27: a model given back cools down before it is asked for again (unless on screen).
    const evicted = this._evictedAt ??= new Map();
    for (const id of ids) evicted.set(id, now);
    this._dropEntries(ids);
  }

  /** From the air (rendererShared/aerialView.ts), as the level rule judges it. */
  _aerialNow() {
    const cam = this.camera, centre = cam.center();
    return isAerialView(cam.zoom(), cam.pitch(), centre.lat);
  }

  /** GPU bytes a drawn model holds: its drawn level and a kept spare level (landmarks/residentBytes.ts). */
  _entryBytes(entry) {
    const skip = material => !!material.userData?.[RECIPE_LOOK_SHARED];
    return levelGpuBytes(entry.imported, skip) + (entry.spare && entry.spare !== entry.imported ? levelGpuBytes(entry.spare, skip) : 0);
  }

  /** Probe: resident models and their GPU bytes (a shared master once), the policy, evictions so far (harness / specs). */
  residencyStats() {
    const models = (this._entries || []).map(entry => ({ bytes: this._entryBytes(entry), sharedKey: entry.spec.sharedModel ? entry.url : null }));
    return { mode: this.residency.mode, aerial: this._aerialNow(), models: models.length, bytes: residentBytes(models), budgetBytes: this.residency.budgetBytes, maxModels: this.residency.models, keepM: this.residency.keepM, evictions: this.evictions };
  }

  _spatialIndex() {
    if (!flagOn('landmarkSpatialIndex')) return null;
    const lazyBt = flagOn('lazyBuildingTypes');
    if (!this._spatialIndexCache || this._spatialIndexModels !== this.models || this._spatialIndexLazyBt !== lazyBt) {
      this._spatialIndexModels = this.models;
      this._spatialIndexLazyBt = lazyBt;
      this._spatialIndexCache = new LandmarkSpatialIndex(this.models, { lazyBuildingTypes: lazyBt });
    }
    return this._spatialIndexCache;
  }

  /**
   * The smallest outsideSlack (engine/viewSlack.ts) over the models a walk could request, all outside `view` or beyond
   * the reach. A model needs both shortfalls covered to load, so its slack is the larger; the reach's is in degrees of
   * latitude (the smaller unit, so the skip stays conservative when the centre moves east-west).
   */
  _loadableSlack(view) {
    const reach = Number.isFinite(this.reachM) ? this.reachM : null;
    const lazyBt = flagOn('lazyBuildingTypes');
    const centre = (reach != null || lazyBt) ? this.camera.center() : null;
    const index = this._spatialIndex();
    if (index) {
      return index.minLoadableSlack({
        view,
        centre,
        localReachM: Math.min(this.reachM, this._lowReach ?? Infinity),
        isExcluded: spec => this.shown.has(spec.id) || this._pending.has(spec.id) || this._failed.has(spec.id),
        reachOf: spec => this._reachM(spec),
        radiusOf: spec => this._radiusM(spec),
      });
    }
    let slack = Infinity;
    for (const spec of this.models) {
      if (this.shown.has(spec.id) || this._pending.has(spec.id) || this._failed.has(spec.id)) continue;
      const anchor = spec.surveyed?.anchor || spec.footprint?.centre, radius = this._radiusM(spec);
      let s = outsideSlack(view, anchor, radius);
      const specReach = this._reachM(spec);
      if (centre && spec.minInstanceDistM && lazyBt) {
        const btLim = spec.btCullM || 750;
        const cap = Number.isFinite(specReach) ? Math.min(specReach, btLim) : btLim;
        s = Math.max(s, (spec.minInstanceDistM(centre) - cap) / 111_320);
      } else if (centre && Number.isFinite(specReach) && anchor) {
        s = Math.max(s, (anchorDistanceM(anchor, centre) - radius - specReach) / 111_320);
      }
      if (s < slack) slack = s;
    }
    return slack;
  }

  /**
   * The gate's pin, on the page only when asked (`window.__canalRecallLandmarkGateCheck = {}`): each skipped walk is
   * run anyway, and any model it would have requested is recorded (`misses`; must stay empty).
   */
  _gateCheck(view) {
    const check = window.__canalRecallLandmarkGateCheck;
    if (!check) return;
    check.skips = (check.skips || 0) + 1;
    const centre = (Number.isFinite(this.reachM) || flagOn('lazyBuildingTypes')) ? this.camera.center() : null;
    const found = this.models.filter(spec => !this.shown.has(spec.id) && !this._pending.has(spec.id) && !this._failed.has(spec.id) && this._nearby(spec, undefined, view)
      && (!centre || this._specWithinReach(spec, centre)));
    if (found.length) (check.misses ||= []).push({ t: performance.now(), ids: found.map(spec => spec.id) });
  }

  /** Requests in order, when asked (`window.__canalRecallLandmarkRequests = []`): id and time (the gate's A/B). */
  _logRequest(spec) {
    const log = window.__canalRecallLandmarkRequests;
    if (Array.isArray(log)) log.push({ id: spec.id, t: performance.now() });
  }

  _requestModels() {
    if (this._suspended && this._reveal) { this._atRevealPose(() => this._requestModelsPass(this._reveal)); return; }
    this._requestModelsPass(null);
  }

  /**
   * The walk judges the screen by the last drawn camera, and skips while its clock runs, so a camera that stops may leave
   * models on the screen unasked. Looks again after the clock, until the camera it judged is the one that is drawn.
   */
  _walkAgainOnceDrawn() {
    if (this._screenWalkTimer) return;
    const judged = this._clipFromWorld?.elements.slice() ?? null;
    this._screenWalkTimer = setTimeout(() => {
      this._screenWalkTimer = 0;
      const now = this._clipFromWorld?.elements;
      if (this._removed || !now || (judged && now.every((v, i) => v === judged[i]))) return;
      this._requestModels();
    }, this.screenWalkMs);
  }

  /** One request walk; `reveal` (the reveal hand-over) lets it run while suspended, for its remaining budget. */
  _requestModelsPass(reveal) {
    const maxPending = this._maxFetchPending || 8;
    if (this._removed || !this.enabled || (this._suspended && !reveal) || !this._loader || this._pending.size >= maxPending) return;
    if (reveal && reveal.left <= 0) return;
    if (this.loadVisibleOnly && this.camera.zoom() < this.minLoadZoom) return;
    // One view for the whole list (the camera cannot move inside this loop).
    const view = this.loadVisibleOnly ? this._viewBounds() : null;
    this._setLowReach();
    // The request gate (#129): the last walk found nothing to load, nothing it read has changed since, and the view's
    // edges have moved less than half the margin of the nearest loadable model outside it, so this walk would find
    // nothing too. A walk ran on every frame that moved the view, ~0.8 s a minute at 4x.
    const idle = this._requestIdle;
    if (view && idle && !reveal && idle.rev === this._requestRev && idle.models === this.models && idle.generation === this._generation && canSkipWalk(idle.view, view, idle.slack)) {
      this._gateCheck(view);
      return;
    }
    // Models beside the screen wait (`screenNearM`); a turn brings them in without moving the bounds much, so the walk is
    // repeated on a clock while any wait.
    const screenRule = this.loadVisibleOnly && !reveal && this.screenNearM !== null && !this._aerialNow();
    if (screenRule && this._screenWalk && this._screenWalk.rev === this._requestRev && performance.now() - this._screenWalk.at < this.screenWalkMs) return;
    const reachFrom = this.loadVisibleOnly && (Number.isFinite(this.reachM) || flagOn('lazyBuildingTypes')) ? this.camera.center() : null;
    const index = this.loadVisibleOnly ? this._spatialIndex() : null;
    const pool = index ? index.queryCandidates(view, reachFrom, Math.min(this.reachM, this._lowReach ?? Infinity)) : this.models;
    let candidates = pool.filter(spec => !this.shown.has(spec.id) && !this._pending.has(spec.id) &&
      !this._failed.has(spec.id) && (!this.loadVisibleOnly || (this._nearby(spec, undefined, view)
        && (!reachFrom || this._specWithinReach(spec, reachFrom)))));
    let beside = 0;
    if (screenRule) {
      const from = this.camera.center();
      candidates = candidates.filter(spec => {
        const wanted = this._screenWanted(spec, spec.surveyed?.anchor || spec.footprint?.centre, from, LANDMARK_SCREEN_LOAD_MARGIN);
        if (!wanted) beside++;
        return wanted;
      });
    }
    this._screenWalk = beside && !candidates.length ? { at: performance.now(), rev: this._requestRev } : null;
    if (beside) this._walkAgainOnceDrawn();
    // Desktop-perf 2026-11-27 (landmarkResidency.ts, `?landmarkCooldown=0` off): one given back lately waits, unless on
    // screen. While any waits the gate stays open, so it is asked for the walk after its wait ends.
    let cooling = 0;
    const evicted = this._evictedAt;
    if (evicted?.size) {
      const now = performance.now(), cooldown = window.__canalRecallLandmarkCooldown === false ? 0 : (this._cooldownUrl ??= landmarkCooldownMs(window.location.search));
      for (const [id, at] of evicted) if (now - at >= cooldown) evicted.delete(id);
      if (cooldown > 0 && evicted.size) candidates = candidates.filter(spec => {
        const wait = coolingDown(evicted.get(spec.id), now, cooldown, this._onScreen(spec));
        if (wait) cooling++;
        return !wait;
      });
    }
    this.cooldownSkips = (this.cooldownSkips || 0) + cooling;
    this._requestIdle = view && !reveal && !candidates.length && !cooling && !beside ? { rev: this._requestRev, models: this.models, generation: this._generation, view: { ...view }, slack: this._loadableSlack(view) } : null;
    const center = this.camera.center();
    const cosLat = Math.cos(center.lat * Math.PI / 180);
    let fwdX = 0, fwdY = 0, hasFwd = false;
    try {
      const b = typeof this.camera.bearing === 'function' ? this.camera.bearing() : null;
      if (Number.isFinite(b)) { const rad = b * Math.PI / 180; fwdX = Math.sin(rad); fwdY = Math.cos(rad); hasFwd = true; }
    } catch (_) { /* no bearing */ }
    const rankScore = spec => {
      const anchor = spec.surveyed?.anchor || spec.footprint?.centre;
      if (!anchor) return Infinity;
      const dxM = (anchor[0] - center.lng) * 111320 * cosLat;
      const dyM = (anchor[1] - center.lat) * 110574;
      const d = Math.hypot(dxM, dyM);
      // Forward +-60 deg cone within 600 m jumps ahead of behind-camera or peripheral loads.
      if (hasFwd && d > 1 && d <= 600 && (dxM * fwdX + dyM * fwdY) / d >= 0.5) return d * 0.35;
      return d;
    };
    if (this.loadVisibleOnly) candidates.sort((a, b) => rankScore(a) - rankScore(b));
    while (this._pending.size < maxPending && candidates.length && (!reveal || reveal.left > 0)) {
      const spec = candidates.shift(), generation = this._generation;
      if (this._pending.has(spec.id) || this.shown.has(spec.id)) continue;
      this._pending.set(spec.id, generation);
      if (reveal) reveal.left--;
      this._logRequest(spec);
      const finish = () => {
        if (this._removed || generation !== this._generation) return;
        this._pending.delete(spec.id);
        this._requestModels();
      };
      const level = spec.sceneFactory ? 'full' : this._startLevel(spec);
      const url = spec.sceneFactory ? spec.id : levelUrl(spec, level), loader = this._loader;
      const onLoaded = gltf => {
        if (gltf.animations?.length && gltf.scene) gltf.scene.userData.animated = true;
        if (level === 'lod1' && gltf.scene) this._mergeLevel(gltf.scene);
        if (this._removed || generation !== this._generation) {
          this._disposeModel(gltf.scene, spec, url);
          return;
        }
        // Replaced by a street chunk while it was loading.
        if (!this.models.includes(spec)) { this._disposeModel(gltf.scene, spec, url); finish(); return; }
        const place = () => {
          try { hitchBegin(); try { this._add(spec, gltf.scene, this.map, url, level); } finally { hitchEnd('landmark-add', 0, spec.id); } }
          catch (error) {
            this._failed.add(spec.id);
            // Placement or the host callback can fail after insertion. Give the
            // extrusion back before freeing its model so no hidden shell remains.
            for (const entry of this._entries) if (entry.spec.id === spec.id) entry.holder?.parent?.remove(entry.holder);
            this._entries = this._entries.filter(entry => entry.spec.id !== spec.id);
            this.shown.delete(spec.id);
            this._applySuppression();
            this._disposeModel(gltf.scene, spec, url);
            console.warn(`Signature model for ${spec.name} could not be placed; keeping the OSM extrusion.`, error);
          }
          finally { finish(); }
        };
        // Compile its programs before it joins the scene (off the frame where the driver allows): a landmark
        // that streams in mid-ride no longer links its shaders inside a draw.
        this._inTurns(spec, [
          () => this._fadeOptOut(spec, gltf.scene),
          ...this._levelSteps(spec, gltf.scene, level, !spec.sharedModel),
          () => this._preparePlacementBounds(gltf.scene),
          () => this._prepareChunkInstallSteps(spec, gltf.scene, level),
          () => this._prewarmShadowStandInSteps(spec, gltf.scene, level),
        ], reveal)
          .then(() => (this._texCapSide() ? Promise.all([this._precompile(gltf.scene), this._texCapPrepare(spec, gltf.scene)]) : this._precompile(gltf.scene)))
          .then(() => this._prewarmTextures(spec, gltf.scene, reveal))
          .then(() => {
          if (this._removed || generation !== this._generation) { this._disposeModel(gltf.scene, spec, url); return; }
          if (!this.models.includes(spec)) { this._disposeModel(gltf.scene, spec, url); finish(); return; }
          if (reveal || !this._installQueue) { place(); return; }
          let estBytes = 0;
          gltf.scene?.traverse?.(o => {
            if (!o.isMesh || !o.geometry) return;
            for (const a of Object.values(o.geometry.attributes || {})) estBytes += a?.array?.byteLength || 0;
            estBytes += o.geometry.index?.array?.byteLength || 0;
          });
          this._installQueue.push({ bytes: estBytes || 512 * 1024, run: () => {
            if (this._removed || generation !== this._generation) { this._disposeModel(gltf.scene, spec, url); return; }
            if (!this.models.includes(spec)) { this._disposeModel(gltf.scene, spec, url); finish(); return; }
            place();
          } });
          this.map.triggerRepaint();
        }).catch(onError);
      };
      // The flight recorder (hitchRecorder.ts): the main-thread work after the GLB arrives (dress, shade, merge, LOD
      // prep) as one `landmark-parse` mark. GLTFLoader's own parse runs in its promise chain before this and is not in it.
      const onLoadedTimed = gltf => { hitchBegin(); try { onLoaded(gltf); } finally { hitchEnd('landmark-parse', 0, spec.id); } };
      const onError = error => {
        if (this._removed || generation !== this._generation) return;
        this._failed.add(spec.id);
        console.warn(`Signature model for ${spec.name} unavailable; keeping the OSM extrusion.`, error);
        finish();
      };
      if (spec.sceneFactory) {
        // Building types: the spec builds its own instanced scene (see _loadBuildingTypes).
        spec.sceneFactory().then(scene => onLoadedTimed({ scene }), onError);
      } else if (spec.sharedModel) {
        // Shared mesh: decode once, then clone per instance (geometry and materials stay shared).
        this._sharedAssets.acquire(url, () => loader.loadAsync(url).then(gltf => this._dress(gltf, spec) ?? gltf).then(gltf => this._mergeSharedMaster(this._shade(gltf))))
          .then(gltf => onLoadedTimed({ scene: gltf.scene.clone(true) }), onError);
      } else loader.load(url, gltf => {
        const runDress = () => {
          if (this._removed || generation !== this._generation) { this._disposeModel(gltf.scene, spec, url); return; }
          hitchBegin();
          let dressing = null;
          try { dressing = this._dress(gltf, spec); } finally { hitchEnd('landmark-parse', 0, spec.id); }
          const finishPrep = target => this._inTurns(spec, this._shadeSteps(target, spec), reveal).then(() => onLoadedTimed(target), onError).catch(onError);
          if (dressing) return dressing.then(finishPrep, onError).catch(onError);
          return finishPrep(gltf);
        };
        if (!reveal && !this._suspended && !(globalThis.__canalUploadCoordinator?.hurried?.() ?? true) && flagOn('gltfPace')) {
          this._gltfParseChain = (this._gltfParseChain || Promise.resolve()).then(() => this._turn()).then(runDress, runDress);
        } else {
          runDress();
        }
      }, undefined, onError);
    }
  }

  /** `?landmarkTexCap=1024|512` (lane R4-G #250): the capped side, shared frame only; null when off. */
  _texCapSide() {
    if (this._texCapValue === undefined) this._texCapValue = this.sharedFrame ? landmarkTexCapFlag() : null;
    return this._texCapValue;
  }

  /**
   * Before a decoded model is placed (cap on): each image larger than the cap gets a downscaled ImageBitmap and the
   * texture's least dense texels per metre over the triangles that sample it (landmarks/landmarkTexCap.ts). Shared
   * meshes and scene factories are left alone (their textures are shared between instances). Never fails the load.
   */
  async _texCapPrepare(spec, scene) {
    if (!scene || spec.sharedModel || spec.sceneFactory || typeof createImageBitmap !== 'function') return;
    const cap = this._texCapSide(), uses = new Map();
    try {
      scene.updateMatrixWorld(true);
      scene.traverse(mesh => {
        if (!mesh.isMesh || !mesh.geometry?.attributes?.position || !mesh.geometry.attributes.uv) return;
        for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          for (const value of Object.values(material || {})) {
            if (!value?.isTexture || !value.image || value.isDataTexture || value.isCompressedTexture) continue;
            const size = cappedSize(value.image.width, value.image.height, cap);
            if (!size) continue;
            const use = uses.get(value) || { size, meshes: new Set() };
            use.meshes.add(mesh); uses.set(value, use);
          }
        }
      });
      const records = [];
      const shouldYield = !this._suspended && !(globalThis.__canalUploadCoordinator?.hurried?.() ?? true) && flagOn('landmarkShadeSlice');
      for (const [texture, { size, meshes }] of uses) {
        if (shouldYield) await this._turn();
        let density = Infinity;
        for (const mesh of meshes) {
          const g = mesh.geometry, pos = g.attributes.position, uv = g.attributes.uv, world = new Float32Array(pos.count * 3), v = new THREE.Vector3();
          for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld); world[i * 3] = v.x; world[i * 3 + 1] = v.y; world[i * 3 + 2] = v.z; }
          const uvs = new Float32Array(uv.count * 2);
          for (let i = 0; i < uv.count; i++) { uvs[i * 2] = uv.getX(i); uvs[i * 2 + 1] = uv.getY(i); }
          const d = texelDensity(world, uvs, g.index ? g.index.array : null, texture.image.width, texture.image.height);
          if (d != null) density = Math.min(density, d);
        }
        if (!Number.isFinite(density)) continue;
        const small = await createImageBitmap(texture.image, { resizeWidth: size.width, resizeHeight: size.height, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
        records.push({ texture, full: texture.image, small, factor: size.factor, density, capped: false });
      }
      if (records.length) {
        const anchor = spec.surveyed?.anchor || spec.footprint?.centre, height = spec.heightMetres || 20;
        const radius = Math.hypot(spec.footprint?.lengthMetres || 0, spec.footprint?.widthMetres || 0) / 2;
        scene.userData.texCap = { id: spec.id, records, anchor, height, radius: Math.hypot(radius, height / 2), checked: 0 };
        // Decided now, before the first draw uploads anything: from the air the full images never go up.
        if (this._clipFromWorld) this._applyTexCap(scene.userData.texCap, this._clipFromWorld);
      }
    } catch (error) { console.warn(`Texture cap for ${spec.name} skipped`, error); }
  }

  /** Every resident capped-capable model, at most every 250 ms (models not yet decided: every frame). */
  _updateTexCaps(clip) {
    const now = performance.now(), sweep = now - (this._texCapAt || 0) >= 250;
    if (sweep) this._texCapAt = now;
    for (const entry of this._entries) {
      const state = entry.imported?.userData?.texCap;
      if (state && (sweep || !state.checked)) this._applyTexCap(state, clip);
    }
  }

  /** One model: each texture to its capped or full image as `wantsCap` says (hysteresis), re-uploaded on change. */
  _applyTexCap(state, clip) {
    const canvas = this.map?.getCanvas?.();
    if (!clip || !canvas || !this._sharedRoot || !state.anchor) return;
    state.checked = performance.now();
    const m = this.maplibregl.MercatorCoordinate.fromLngLat(state.anchor, state.height / 2);
    const p = (this._texCapV ??= new THREE.Vector3()).set(m.x, m.y, m.z).applyMatrix4(this._sharedRoot.matrixWorld);
    // Device pixels: the canvas backing store over its CSS size.
    const ratio = canvas.clientWidth > 0 ? canvas.width / canvas.clientWidth : 1;
    const cssPpm = nearestPixelsPerMetre(clip.elements, [p.x, p.y, p.z], state.radius, canvas.clientWidth, canvas.clientHeight);
    const pixelsPerMetre = cssPpm * ratio;
    state.pixelsPerMetre = pixelsPerMetre;
    for (const r of state.records) {
      const want = wantsCap({ density: r.density, pixelsPerMetre, factor: r.factor, capped: r.capped });
      if (want === r.capped) continue;
      r.capped = want;
      r.texture.image = want ? r.small : r.full;
      // A new size needs new storage: free the old one; the next draw uploads the other image.
      r.texture.dispose();
      r.texture.needsUpdate = true;
      this._texCapSwaps = (this._texCapSwaps || 0) + 1;
    }
  }

  /** Probe: textures under the cap now and what they hold (harness / specs). */
  texCapStats(detail = false) {
    let textures = 0, capped = 0, fullMB = 0, residentMB = 0;
    const rows = [];
    for (const entry of this._entries || []) for (const r of entry.imported?.userData?.texCap?.records || []) {
      const state = entry.imported.userData.texCap;
      if (detail) rows.push({ id: state.id, size: `${r.full.width}x${r.full.height}`, factor: r.factor, density: Math.round(r.density * 10) / 10, texelsPerPx: Math.round(r.density / state.pixelsPerMetre * 100) / 100, capped: r.capped });
      const full = r.full.width * r.full.height * 4 * 4 / 3 / 1048576, small = r.small.width * r.small.height * 4 * 4 / 3 / 1048576;
      textures++; fullMB += full; if (r.capped) { capped++; residentMB += small; } else residentMB += full;
    }
    return { side: this._texCapSide(), textures, capped, fullMB: Math.round(fullMB * 10) / 10, residentMB: Math.round(residentMB * 10) / 10, swaps: this._texCapSwaps || 0, ...(detail ? { rows } : {}) };
  }

  /**
   * Pre-uploads unique uninitialized textures on `scene` via `renderer.initTexture(tex)` one texture per budgeted frame
   * (gated by UploadCoordinator) before `_installQueue` adds `scene` to `_sharedRoot`, eliminating 137–138 ms
   * `three render main` stalls when multi-texture landmarks and block faces draw for the first time.
   */
  async _prewarmTextures(spec, scene, reveal = null) {
    if (!scene || !this.sharedFrame || !flagOn('prewarmLandmarkTextures')) return;
    const renderer = this.sharedFrame.renderer;
    if (typeof renderer?.initTexture !== 'function') return;
    const props = renderer.properties;
    const textures = [];
    const seen = new Set();
    scene.traverse(o => {
      if (!o.isMesh || !o.material) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (!m || m.userData?.[RECIPE_LOOK_SHARED]) continue;
        for (const v of Object.values(m)) {
          if (!v?.isTexture || seen.has(v)) continue;
          seen.add(v);
          if (props?.get?.(v)?.__webglTexture) continue;
          textures.push(v);
        }
      }
    });
    if (!textures.length) return;
    const hurried = !!reveal || this._suspended || (globalThis.__canalUploadCoordinator?.hurried?.() ?? false);
    if (hurried) {
      for (const tex of textures) {
        if (this._removed) return;
        try { renderer.initTexture(tex); } catch { /* context lost */ }
      }
      return;
    }
    const coord = globalThis.__canalUploadCoordinator;
    for (const tex of textures) {
      if (this._removed) return;
      if (props?.get?.(tex)?.__webglTexture) continue;
      const bytes = Math.max(64 * 1024, textureGpuBytes(tex) || 512 * 1024);
      let spins = 0;
      while (coord && !coord.tryConsume(bytes) && spins++ < 24) {
        await this._turn();
        if (this._removed) return;
      }
      if (props?.get?.(tex)?.__webglTexture) continue;
      hitchBegin();
      try { renderer.initTexture(tex); } catch { /* context lost */ }
      finally { hitchEnd('landmark-tex-init', bytes, spec?.id); }
      await this._turn();
    }
  }

  /** Shared frame: compile a decoded model's programs (as it will draw: receiving shadows) before it is placed. */
  _precompile(scene) {
    // Desktop-perf 2026-11-27 (`?fastBounds=0` off): bounds as three computes them, from the typed arrays, before the
    // placement's Box3 and the first frustum test box every coordinate of a quantised GLB (rendererShared/fastBounds.ts).
    if (scene && pageFastBounds()) ensureBounds(THREE, scene);
    if (!this.sharedFrame?.compileAsync) return Promise.resolve();
    this.sharedFrame.constructor.setShadows(scene, true, true);
    return this.sharedFrame.compileAsync(scene).then(() => {
      if (!scene || !flagOn('prewarmDissolve')) return;
      if (this._arriveOn === undefined) this._arriveOn = landmarkArriveFlag();
      if (this._dissolveOn === undefined) this._dissolveOn = landmarkDissolveFlag();
      if (!this._arriveOn && !this._dissolveOn) return;
      return this._prewarmDissolveAsync([scene]);
    });
  }

  _prewarmDissolveAsync(roots) {
    this._levelFades ||= new LevelDissolves();
    this._dissolveWarmth ||= new DissolveWarmth();
    const cold = this._dissolveWarmth.cold(roots);
    if (!cold.size) return Promise.resolve();
    const frame = this.sharedFrame;
    return this._dissolveWarmth.warmUp(cold, items => {
      const group = new THREE.Group();
      for (const item of items) { const mesh = new THREE.Mesh(item.geometry, item.material); mesh.receiveShadow = item.receiveShadow; group.add(mesh); }
      return group;
    }, group => frame?.compileAsync ? frame.compileAsync(group) : Promise.resolve());
  }

  /**
   * Shared frame with the depth fade on (look/depthFade.ts): a catalogue landmark's materials draw without the fade,
   * so the towers and bridges players steer by stay crisp against the faded field. Keyed on the landmark path, not
   * on model kind: shared models (kiosks, street furniture), building types and street chunks fade like the city.
   */
  _fadeOptOut(spec, scene) {
    if (!this.sharedFrame || !scene || spec.sharedModel || spec.sceneFactory || spec.chunkPands || !countsAsLandmark(spec)) return;
    const city = this._recipeLook?.city;
    if (depthFadeFlag()) depthFadeOptOut(scene, city ? m => city.material({ ...m.userData.cityVariant, noFade: true }) : undefined);
  }

  /**
   * Diffuse-only shading for every landmark (see landmarks/landmarkShading.ts):
   * the legacy layer's camera sits at the model origin, so any specular term
   * was a hotspot computed for an eye inside the building. Runs once per
   * decoded GLB (a shared mesh's master, before it is cloned).
   */
  /** `spec`: a hand-built model of its own (not a street chunk, whose houses are placed one by one): its walls run on into the ground (modelFoot.ts). */
  _shade(gltf, spec) {
    normaliseLandmarkMaterials(THREE, gltf.scene);
    if (spec && !spec.chunkPands && !spec.sharedModel && !spec.sceneFactory) sinkFoot(THREE, gltf.scene);
    return gltf;
  }

  _shadeSteps(gltf, spec) {
    if (!flagOn('landmarkShadeSlice')) return [() => this._shade(gltf, spec)];
    const steps = [() => { normaliseLandmarkMaterials(THREE, gltf.scene); }];
    if (spec && !spec.chunkPands && !spec.sharedModel && !spec.sceneFactory) {
      steps.push(() => sinkFootSteps(THREE, gltf.scene));
    }
    return steps;
  }

  /**
   * Recipe-pipeline GLBs tag materials with a `materialSlot`; they get the
   * city's look (shared brick/glass/roof textures, palette mapping, fixed-light
   * shade; see buildingRecipe/recipeLook.ts) so they sit with the procedural
   * facades around them. In the shared frame the same slots are lit by its
   * one rig instead of the baked shade. Other models pass through untouched (returns null:
   * they keep the synchronous load path).
   */
  _dress(gltf, spec = null) {
    // `?cityLook=1`: every model takes the city look (look/cityLook.ts); untagged landmark materials take the slot
    // their name and colour say. Flag off, slots inferred into a GLB (`materialSlotSource: 'inferred'`) are ignored.
    const city = cityLookEnabled();
    let tagged = false;
    gltf.scene.traverse(child => { if (child.isMesh && child.material?.userData?.materialSlot && (city || child.material.userData.materialSlotSource !== INFERRED_SLOT_SOURCE)) tagged = true; });
    if (!tagged && !city) return null;
    if (!this._recipeLookReady) {
      const image = new Image();
      image.src = new URL('materials/ambientcg/Bricks057/colour.jpg', document.baseURI).href;
      this._recipeLookReady = image.decode().then(() => image, () => null)
        // `?sharedFrame=1`: lit by the one rig like the facades and landmarks around them (docs/LOOK.md); otherwise the baked city shade.
        .then(brick => { this._recipeLook = createRecipeLook(THREE, { brick, anisotropy: window.matchMedia?.('(pointer: coarse)').matches ? 1 : 4, lit: !!this.sharedFrame, cityLook: city, inferSlots: city }); return this._recipeLook; })
        .then(look => (look.ready ? look.ready.then(() => look) : look));
    }
    // `bagYear` (BAG construction year, published into the placement catalogue from scripts/landmarks/landmark-bag-years.ts)
    // picks the city look's era brick; without it the model keeps the canal brick.
    // `wallExposure` (street chunks, look/chunkWallExposure.ts): the walls were matched to a photo strip; the sunny look
    // draws them at that colour normalised to sunlight.
    // `?kitDress=1` (kitRetail/kitDress.ts): the live tenant's room behind a street chunk's own shop glass.
    const sliceDress = flagOn('landmarkShadeSlice');
    const wantKitDress = city && spec?.chunkPands && kitDressOn();
    let kitDress = wantKitDress && !sliceDress ? scanKitChunk(gltf.scene) : null;
    const ready = wantKitDress ? Promise.all([this._recipeLookReady, kitDressTable(new URL('../data/extracts/amsterdam/shop-templates.json', window.location.href).href)]).then(([look]) => look) : this._recipeLookReady;
    // `?bespokeRooms=0` off (kitRetail/bespokeRooms.ts): a bespoke front's glass opens onto a furnished room, before the look.
    const bespoke = spec?.chunkPands && bespokeRoomsOn();
    if (bespoke && !this._bespokeRoomsReady) {
      this._bespokeRoomsReady = fetch(new URL('../data/extracts/amsterdam/bespoke-rooms.json', window.location.href).href)
        .then(r => (r.ok ? r.json() : null)).then(installBespokeRooms, () => installBespokeRooms(null));
    }
    // The rooms are furnished a slice at a time (a frame back between rooms); the chunk changes once they are all ready.
    const dressed = bespoke
      ? Promise.all([ready, this._bespokeRoomsReady]).then(([look]) => dressBespokeRooms(THREE, gltf.scene, spec.chunkPands, window.CanalRecallThreeBuildings?.bespokeRoomLocalTris, () => this._turn())
        .then(report => { gltf.scene.userData.bespokeRooms = report; return look; }))
      : ready;
    if (sliceDress) {
      return dressed.then(look => {
        const dressSteps = [];
        if (wantKitDress) dressSteps.push(() => { kitDress = scanKitChunk(gltf.scene); });
        if (spec?.chunkPands) dressSteps.push(() => {
          gltf.scene.userData.softGlare = softenBakedGlare(THREE, gltf.scene);
          window.__canalRecallSoftGlareLog?.push([spec.id, gltf.scene.userData.softGlare]);
        });
        const applyOpts = { year: spec?.bagYear ?? null, wallExposure: spec?.wallExposure ?? null, readBrick: readBrickOf(spec?.id) };
        const meshes = [];
        gltf.scene.updateWorldMatrix(true, true);
        gltf.scene.traverse(o => { if (o.isMesh) meshes.push(o); });
        if (meshes.length > 8) {
          for (let i = 0; i < meshes.length; i += 8) {
            const batch = meshes.slice(i, i + 8);
            dressSteps.push(() => {
              const proxy = { matrixWorld: gltf.scene.matrixWorld, updateWorldMatrix() {}, traverse(fn) { for (const m of batch) fn(m); } };
              look.apply(proxy, applyOpts);
            });
          }
          dressSteps.push(() => { gltf.scene.userData.recipeLook = true; });
        } else {
          dressSteps.push(() => {
            look.apply(gltf.scene, applyOpts);
            gltf.scene.userData.recipeLook = true;
          });
        }
        if (wantKitDress) dressSteps.push(() => kitDress ? dressKitChunkSteps(THREE, gltf.scene, kitDress, spec.chunkPands, retailLogoLayer() + shopRoomBase(), look.city?.uniforms, r => { gltf.scene.userData.kitDress = r; }) : undefined);
        return this._inTurns(spec, dressSteps).then(() => gltf);
      });
    }
    return dressed.then(look => this._turn().then(() => look)).then(look => {
      // `?softGlare=0` off (glassGlare.ts): a baked room's two opaque glare bars become a thin glint at the pane's top.
      if (spec?.chunkPands) {
        gltf.scene.userData.softGlare = softenBakedGlare(THREE, gltf.scene);
        // When asked (`window.__canalRecallSoftGlareLog = []`): which chunks softened how many triangles.
        window.__canalRecallSoftGlareLog?.push([spec.id, gltf.scene.userData.softGlare]);
      }
      look.apply(gltf.scene, { year: spec?.bagYear ?? null, wallExposure: spec?.wallExposure ?? null, readBrick: readBrickOf(spec?.id) }); gltf.scene.userData.recipeLook = true;
      if (kitDress) gltf.scene.userData.kitDress = dressKitChunk(THREE, gltf.scene, kitDress, spec.chunkPands, retailLogoLayer() + shopRoomBase(), look.city?.uniforms);
      return gltf;
    });
  }

  /** LOD levels load synchronously into place: dress them too once the city look exists (`?cityLook=1` only). */
  _dressLevel(gltf, spec = null) {
    if (this._recipeLook?.city) { this._recipeLook.apply(gltf.scene, { year: spec?.bagYear ?? null, wallExposure: spec?.wallExposure ?? null, readBrick: readBrickOf(spec?.id) }); gltf.scene.userData.recipeLook = true; }
    return gltf;
  }

  /** Free a model's GPU resources. A shared-mesh clone only drops its reference; the master is freed with the last instance. */
  _disposeModel(group, spec, url) {
    if (spec?.sharedModel) {
      const master = this._sharedAssets.release(url);
      if (master) this._disposeResources(master.scene);
      return;
    }
    this._disposeResources(group);
    spec?.disposeScene?.();
  }

  _disposeResources(group) {
    const geometries = new Set(), materials = new Set(), textures = new Set();
    group.traverse(child => {
      if (child.userData?.shadowStandIn) { disposeShadowStandIn(child.userData.shadowStandIn); child.userData.shadowStandIn = null; }
      if (child.userData?.[SHADOW_STAND_IN_PENDING]) delete child.userData[SHADOW_STAND_IN_PENDING];
      if (!child.isMesh) return;
      if (child.geometry) geometries.add(child.geometry);
      for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
        // The recipe look's materials and textures are shared by every recipe house.
        if (!material || material.userData?.[RECIPE_LOOK_SHARED]) continue;
        materials.add(material);
        for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
      }
    });
    for (const geometry of geometries) geometry.dispose();
    for (const texture of textures) texture.dispose();
    for (const material of materials) material.dispose();
  }

  /**
   * Own ground (`?ownGround=1`, shared frame only): stand each model on the
   * relief — the lowest ground in a 6 m square round its anchor (the
   * prototype's rule). `fn(anchor, halfM)` → metres, undefined while that
   * relief is not resident; models wait at street level until it is.
   */
  setGroundBase(fn, slope, front, street, baseStamp) {
    // `street(lngLat)`: the drawn street at a point, for the darker foot of brick walls (footDrape.ts).
    this._streetHeight = street || null;
    this._groundBase = fn || null;
    // `slope(id)` → [up per metre east, up per metre north] or null: a row of houses on a climbing street (modelBases.ts).
    this._groundSlope = slope || null;
    // `front` {base(ring), foot(lngLat)}: a street chunk's pands on the street side's level, feet down to the relief.
    this._groundFront = front || null;
    this._groundStamp = baseStamp || null;
    for (const e of this._entries || []) e._baseStamp = null;
    this.refreshGroundBases();
  }

  /**
   * Re-stand every model on the relief, a few milliseconds per task (#129 stutter: street chunks sample the relief
   * under every ground vertex, and one pass over all of them ran 80-130 ms in a single task while riding). A new
   * call restarts the pass. Returns the models moved in its first slice.
   */
  refreshGroundBases() {
    this._groundPass = { list: [...(this._entries || [])], i: 0 };
    return this._continueGroundBases(this._groundPass);
  }

  /**
   * Stand the models that were here before their relief, now that more of it has come. The whole pass above runs when a
   * ground cell is finished, long after its heights are known: the fire station of Driemond hung 2.6 m up for over a minute.
   */
  standArrived() {
    if (this._groundPass) return 0;
    const list = (this._entries || []).filter(entry => entry.waitsForGround);
    if (!list.length) return 0;
    this._groundPass = { list, i: 0 };
    return this._continueGroundBases(this._groundPass);
  }

  _continueGroundBases(pass) {
    if (this._groundPass !== pass || this._removed) return 0;
    const end = performance.now() + GROUND_BASE_SLICE_MS;
    let changed = 0;
    while (pass.i < pass.list.length) {
      if (this._applyGroundBase(pass.list[pass.i++])) changed++;
      if (pass.i < pass.list.length && performance.now() > end) { setTimeout(() => this._continueGroundBases(pass), 0); break; }
    }
    if (pass.i >= pass.list.length) this._groundPass = null;
    if (changed) this.map.triggerRepaint();
    return changed;
  }

  _applyGroundBase(entry) {
    const stampApi = this._groundStamp;
    if (stampApi && entry._baseStamp && !entry.waitsForGround && entry.placement?.anchor && flagOn('landmarkBasesSkip')) {
      const padM = Math.max(25, (entry.radiusMetres || 20) + 15);
      if (!stampApi.changed(entry._baseStamp, entry.placement.anchor, padM)) {
        entry._baseStamp = stampApi.take();
        return false;
      }
    }
    const wasWaiting = !!entry.waitsForGround;
    const moved = this._standOnGround(entry), draped = this._drapeFoot(entry);
    if (entry.nearBatched) {
      if (moved && entry.spec.chunkPands) {
        entry.nearBatched.forEach((mesh, i) => this._nearBatch.updateGeometry(entry.nearBatchIds[i], mesh.geometry));
      } else if (draped) {
        entry.nearBatched.forEach((mesh, i) => {
          if (mesh.geometry?.userData?.foot) this._nearBatch.updateGeometry(entry.nearBatchIds[i], mesh.geometry);
        });
      }
    } else if (wasWaiting && !entry.waitsForGround) {
      this._syncBatch(entry);
    }
    if (stampApi && !entry.waitsForGround) entry._baseStamp = stampApi.take();
    return moved || draped;
  }

  /** The brick foot follows the street: measured again whenever the relief under the wall changed. */
  _drapeFoot(entry) {
    if (!this._streetHeight || !entry.holder || entry.spec.sharedModel || !entry.imported?.userData.brickFoot) return false;
    entry.group.updateMatrixWorld(true);
    const inverse = new THREE.Matrix4().copy(entry.group.matrixWorld).invert(), toMercator = new THREE.Matrix4();
    const ground = (x, y) => { const at = new this.maplibregl.MercatorCoordinate(x, y, 0).toLngLat(); return this._streetHeight([at.lng, at.lat]); };
    let changed = false;
    entry.imported.traverse(o => {
      if (!o.isMesh || !o.geometry?.userData.foot) return;
      toMercator.copy(entry.holder.matrix).multiply(entry.group.matrix).multiply(inverse).multiply(o.matrixWorld);
      const before = o.geometry.attributes.foot.version;
      drapeFoot(THREE, o.geometry, toMercator, entry.units, ground);
      if (o.geometry.attributes.foot.version !== before) changed = true;
    });
    return changed;
  }

  _standOnGround(entry) {
    // Own ground is a shared-frame feature; a legacy holder maps Mercator to the anchor world instead.
    if (!entry.holder || !entry.units) return false;
    // Street chunks: each pand on its own relief (own-ground bundle helpers, src/canalRecall/ownGround/chunkBases.ts).
    if (entry.spec.chunkPands && this._groundBase && window.CanalRecallOwnGround?.separatePands) return this._applyChunkPandBases(entry);
    const base = this._groundBase ? this._groundBase(entry.placement.anchor, 3, entry.spec.id) : 0;
    entry.waitsForGround = base === undefined;
    if (base === undefined || base === entry.groundBase) return false;
    entry.groundBase = base;
    const slope = this._groundBase && this._groundSlope ? this._groundSlope(entry.spec.id) : null;
    if (slope) {
      // A shear about the anchor: walls stay upright, floors follow the street. The frame's y runs south.
      const [gx, gy] = slope, ax = entry.transform.elements[12], ay = entry.transform.elements[13];
      entry.holder.matrix.set(1, 0, 0, 0, 0, 1, 0, 0, gx, -gy, 1, base * entry.units - gx * ax + gy * ay, 0, 0, 0, 1).multiply(entry.transform);
    } else entry.holder.matrix.makeTranslation(0, 0, base * entry.units).multiply(entry.transform);
    entry.holder.matrixWorldNeedsUpdate = true;
    if (entry.batched) entry.batched.forEach((mesh, i) => this._batch.setMatrix(entry.batchIds[i], this._batchMatrix(entry, mesh)));
    if (entry.nearBatched) entry.nearBatched.forEach((mesh, i) => this._nearBatch.setMatrix(entry.nearBatchIds[i], this._batchMatrix(entry, mesh)));
    if (this._apertureBatch?.has(entry.spec.id) && entry.group && entry.imported) {
      this._apertureBatch.setMatrix(entry.spec.id, new THREE.Matrix4().copy(entry.holder.matrix).multiply(entry.group.matrix).multiply(entry.imported.matrix));
    }
    return true;
  }

  /**
   * A street chunk on the own ground: the holder stays at street level and
   * every pand's triangle range is lifted to the lowest relief under its own
   * ground-level vertices. Returns true when anything moved; waits (false)
   * until the relief under every pand is resident.
   */
  _releaseChunkShapesOn() {
    if (this._nearBatchOn()) return false;
    if (this._releaseChunkShapes === undefined) {
      this._releaseShapes ??= !!window.matchMedia?.('(pointer: coarse)')?.matches && urlParams(window.location?.search ?? '').get('landmarkShapes') !== '1';
      this._releaseChunkShapes = this._releaseOn() && this._releaseShapes && !!this.sharedFrame && urlParams(window.location?.search ?? '').get('chunkShapes') !== '1';
    }
    return this._releaseChunkShapes;
  }

  _recoverChunkMeshBase(m) {
    const posAttr = m.geometry?.attributes?.position;
    if (!posAttr) return null;
    const cur = posAttr.array?.length ? posAttr.array.slice() : withVertexData(m.geometry, () => posAttr.array.slice());
    if (!cur?.length) return null;
    if (m.appliedFootDelta && m.feet) {
      for (let k = 0; k < m.feet.length; k++) {
        const d = m.appliedFootDelta[k];
        if (!d) continue;
        const i3 = m.feet[k] * 3;
        cur[i3] -= m.dir[0] * d; cur[i3 + 1] -= m.dir[1] * d; cur[i3 + 2] -= m.dir[2] * d;
      }
    }
    if (m.appliedPandDelta && m.owner) {
      for (let i = 0; i < m.owner.length; i++) {
        const p = m.owner[i];
        if (p < 0 || p >= m.appliedPandDelta.length) continue;
        const d = m.appliedPandDelta[p];
        if (!d) continue;
        cur[i * 3] -= m.dir[0] * d; cur[i * 3 + 1] -= m.dir[1] * d; cur[i * 3 + 2] -= m.dir[2] * d;
      }
    }
    return cur;
  }

  _applyChunkPandBases(entry) {
    const api = window.CanalRecallOwnGround;
    // A chunk drawn at its lod2 (lane R4-C #245) is not split: it measures its pands (from the full level once that has
    // been separated, else from its own geometry, read only) and the holder takes the lowest pand base, one matrix.
    const lod2 = entry.level === 'lod2';
    if (!lod2 && entry.chunkPands?.level !== entry.imported) {
      entry.chunkPands = { level: entry.imported, meshes: this._chunkPandMeshes(entry, api, true), bases: null };
      // Its pands got their own vertices: the level's GPU bytes are worked out again (landmarks/residentBytes.ts).
      if (entry.imported?.userData) delete entry.imported.userData.gpuParts;
    }
    let state = entry.chunkPands;
    if (lod2 && !state) {
      if (entry.chunkPandsLod2?.level !== entry.imported) entry.chunkPandsLod2 = { level: entry.imported, meshes: this._chunkPandMeshes(entry, api, false), bases: null };
      state = entry.chunkPandsLod2;
    }
    // Lowest relief under each pand's ground-level vertices, across all its primitives.
    const bases = new Map();
    for (const m of state.meshes) {
      // A bespoke room (kitRetail/bespokeRoomsThree.ts) is lifted with its pand but never measured: its floor stands inside.
      if (m.liftOnly) continue;
      for (const [pand, lngLat] of m.groundPoints) {
        const z = this._groundBase(lngLat, 0);
        if (z === undefined) { entry.waitsForGround = true; return false; }
        bases.set(pand, Math.min(bases.has(pand) ? bases.get(pand) : Infinity, z ?? 0));
      }
    }
    const front = this._groundFront && api.drapeFeet ? this._groundFront : null;
    if (front) for (const [pand, low] of bases) {
      const ring = entry.spec.chunkPands[pand]?.footprint?.[0];
      if (!ring) continue;
      const z = front.base(ring);
      if (z === undefined) { entry.waitsForGround = true; return false; }
      if (z !== null && z > low) bases.set(pand, z);
    }
    entry.waitsForGround = false;
    let changed = false;
    const key = [...bases].map(([k, z]) => `${k}:${z.toFixed(3)}`).join(',');
    if (key !== state.bases) {
      if (state === entry.chunkPands) {
        let maxPand = -1;
        for (const k of bases.keys()) if (k > maxPand) maxPand = k;
        const pandDelta = new Float64Array(maxPand + 1);
        for (const [k, z] of bases) if (k >= 0) pandDelta[k] = z ?? 0;
        for (const m of state.meshes) {
          const base = m.base ?? this._recoverChunkMeshBase(m);
          if (!base) return false;
          const lifted = api.liftPands(base, m.owner, m.dir, pand => (pand >= 0 && pand < pandDelta.length ? pandDelta[pand] : 0));
          let footDelta = null;
          if (front && m.feet?.length) {
            footDelta = new Float32Array(m.feet.length);
            const before = new Float32Array(m.feet.length * 3);
            for (let k = 0; k < m.feet.length; k++) {
              const i3 = m.feet[k] * 3;
              before[k * 3] = lifted[i3]; before[k * 3 + 1] = lifted[i3 + 1]; before[k * 3 + 2] = lifted[i3 + 2];
            }
            api.drapeFeet(lifted, m.feet, m.owner, m.dir, pand => (pand >= 0 && pand < pandDelta.length ? pandDelta[pand] : 0), k => front.foot(m.feetAt[k]) ?? NaN);
            const dirLen2 = m.dir[0] * m.dir[0] + m.dir[1] * m.dir[1] + m.dir[2] * m.dir[2] || 1;
            for (let k = 0; k < m.feet.length; k++) {
              const i3 = m.feet[k] * 3;
              const dx = lifted[i3] - before[k * 3], dy = lifted[i3 + 1] - before[k * 3 + 1], dz = lifted[i3 + 2] - before[k * 3 + 2];
              footDelta[k] = (dx * m.dir[0] + dy * m.dir[1] + dz * m.dir[2]) / dirLen2;
            }
          }
          m.appliedPandDelta = pandDelta;
          m.appliedFootDelta = footDelta;
          m.liftedOnce = true;
          const posAttr = m.geometry.attributes.position;
          if (posAttr.array.length === lifted.length) posAttr.array.set(lifted);
          else { posAttr.array = lifted; if (this._releaseChunkShapesOn()) m.base = null; }
          posAttr.needsUpdate = true;
          m.geometry.boundingSphere = m.geometry.boundingBox = null;
          if (!pageFastBounds() || !ensureGeometryBounds(THREE, m.geometry)) { m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); }
        }
      }
      state.bases = key;
      entry.pandBases = Object.fromEntries(bases);
      entry.pickBox = null;
      entry._mercSphere = null;
      changed = true;
    }
    // The holder: street level under the per-pand lifted full level, the lowest pand base under the lod2.
    const lift = lod2 ? lowestPandBase(bases) : 0;
    if (lift !== entry.groundBase) {
      entry.groundBase = lift;
      if (lift) entry.holder.matrix.makeTranslation(0, 0, lift * entry.units).multiply(entry.transform);
      else entry.holder.matrix.copy(entry.transform);
      entry.holder.matrixWorldNeedsUpdate = true;
      if (entry.batched) entry.batched.forEach((mesh, i) => this._batch.setMatrix(entry.batchIds[i], this._batchMatrix(entry, mesh)));
    if (entry.nearBatched) entry.nearBatched.forEach((mesh, i) => this._nearBatch.setMatrix(entry.nearBatchIds[i], this._batchMatrix(entry, mesh)));
      entry.pickBox = null;
      changed = true;
    }
    return changed;
  }

  /** Sliced version of `_separateChunkMesh` for `_inTurns`: yields after `separatePands`, after each vertex attribute remap, and after index/foot finalisation. */
  _separateChunkMeshSteps(object, api) {
    const g = object.isMesh ? object.geometry : null, ranges = g?.userData?.pandRanges;
    if (!ranges || !g.index || g.userData.separated) return [];
    let sep = null;
    const getters = ['getX', 'getY', 'getZ', 'getW'], typed = typeof api.compactIndex === 'function';
    const names = Object.keys(g.attributes);
    return [
      () => { sep = api.separatePands(g.index.array, g.attributes.position.count, ranges); },
      ...names.map(name => () => {
        const a = g.attributes[name];
        if (!a || !sep) return;
        const size = a.itemSize;
        if (typed && name !== 'position') {
          const array = a.isInterleavedBufferAttribute ? a.data.array : a.array;
          const out = api.remapAttribute(array, size, sep.source, a.isInterleavedBufferAttribute ? a.data.stride : size, a.isInterleavedBufferAttribute ? a.offset : 0);
          g.setAttribute(name, new THREE.BufferAttribute(out, size, a.normalized));
          return;
        }
        const plain = typed && a.array instanceof Float32Array && !a.isInterleavedBufferAttribute;
        const out = plain ? api.remapAttribute(a.array, size, sep.source) : new Float32Array(sep.source.length * size);
        if (!plain) for (let v = 0; v < sep.source.length; v++) for (let c = 0; c < size; c++) out[v * size + c] = a[getters[c]](sep.source[v]);
        g.setAttribute(name, new THREE.BufferAttribute(out, size, false));
      }),
      () => {
        if (!sep) return;
        remapFoot(g, sep.source);
        g.setIndex(new THREE.BufferAttribute(typed ? api.compactIndex(sep.index, sep.source.length) : sep.index, 1));
        if (this._releaseOn() && !this._nearBatchOn()) releaseGeometryOnUpload(g);
        const owner = typeof api.compactOwner === 'function' ? api.compactOwner(sep.owner) : sep.owner;
        g.userData.separated = { owner };
      },
    ];
  }

  /** Gives every pand of a chunk mesh its own vertices, once; { source, owner } per separated vertex, null for a mesh without pands. */
  _separateChunkMesh(object, api) {
    const g = object.isMesh ? object.geometry : null, ranges = g?.userData?.pandRanges;
    if (!ranges || !g.index) return null;
    if (g.userData.separated) return g.userData.separated;
    const sep = api.separatePands(g.index.array, g.attributes.position.count, ranges);
    // Position through the accessors as plain floats (the lift writes floats into it; glTF positions may be
    // interleaved or quantized). Every other attribute keeps its stored type and normalized flag when the
    // bundle has the strided remap (compactIndex ships with it): a Uint8 tint widened to float was 4x the
    // bytes, 16 MB of CPU copies on a 60 s desktop ride (heap gate, #130). Same values through the accessors.
    const getters = ['getX', 'getY', 'getZ', 'getW'], typed = typeof api.compactIndex === 'function';
    for (const name of Object.keys(g.attributes)) {
      const a = g.attributes[name], size = a.itemSize;
      if (typed && name !== 'position') {
        const array = a.isInterleavedBufferAttribute ? a.data.array : a.array;
        const out = api.remapAttribute(array, size, sep.source, a.isInterleavedBufferAttribute ? a.data.stride : size, a.isInterleavedBufferAttribute ? a.offset : 0);
        g.setAttribute(name, new THREE.BufferAttribute(out, size, a.normalized));
        continue;
      }
      // Plain floats (every chunk so far): the array itself, without three calls a vertex.
      const plain = typed && a.array instanceof Float32Array && !a.isInterleavedBufferAttribute;
      const out = plain ? api.remapAttribute(a.array, size, sep.source) : new Float32Array(sep.source.length * size);
      if (!plain) for (let v = 0; v < sep.source.length; v++) for (let c = 0; c < size; c++) out[v * size + c] = a[getters[c]](sep.source[v]);
      g.setAttribute(name, new THREE.BufferAttribute(out, size, false));
    }
    remapFoot(g, sep.source);
    g.setIndex(new THREE.BufferAttribute(typed ? api.compactIndex(sep.index, sep.source.length) : sep.index, 1));
    // The split attributes are final now: free their CPU copies once uploaded (unless kept for NearLandmarkBatch).
    if (this._releaseOn() && !this._nearBatchOn()) releaseGeometryOnUpload(g);
    const owner = typeof api.compactOwner === 'function' ? api.compactOwner(sep.owner) : sep.owner;
    return g.userData.separated = { owner };
  }

  _mercatorXYToLngLat(mx, my) {
    return [
      mx * 360 - 180,
      Math.atan(Math.exp(Math.PI * (1 - 2 * my))) * (360 / Math.PI) - 90,
    ];
  }

  _buildChunkMeshState(object, api, entry, groupInverse, separate, v) {
    const ranges = object.isMesh && object.geometry?.userData?.pandRanges;
    if (!ranges || !object.geometry.index) return null;
    const g = object.geometry;
    const sep = separate ? this._separateChunkMesh(object, api) : api.separatePands(g.index.array, g.attributes.position.count, ranges);
    const fastProj = flagOn('chunkInstallSlice');
    const buildGroundPoints = (p, owner, toMercator, heights) => {
      const out = [];
      const h = heights ?? api.vertexHeights(p, toMercator.elements, entry.units);
      const ground = api.groundVertices(owner, i => h[i]);
      if (fastProj) {
        const seenNum = new Set();
        for (const [pand, list] of ground) {
          seenNum.clear();
          for (const i of list) {
            v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]).applyMatrix4(toMercator);
            const [lng, lat] = this._mercatorXYToLngLat(v.x, v.y);
            const qLng = Math.round(lng * 1e7), qLat = Math.round(lat * 1e7);
            const key = (qLng - 35000000) * 33554432 + (qLat - 51000000);
            if (seenNum.has(key)) continue;
            seenNum.add(key);
            out.push([pand, [lng, lat]]);
          }
        }
        return out;
      }
      const seen = new Set();
      for (const [pand, list] of ground) for (const i of list) {
        v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]).applyMatrix4(toMercator);
        const lngLat = new this.maplibregl.MercatorCoordinate(v.x, v.y, 0).toLngLat();
        const key = `${pand}|${lngLat.lng.toFixed(7)}|${lngLat.lat.toFixed(7)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push([pand, [lngLat.lng, lngLat.lat]]);
      }
      return out;
    };
    if (!separate) {
      // Measure only (a lod2, lane R4-C #245): project ground sample points once and discard the temporary arrays.
      const p = g.attributes.position, base = new Float32Array(sep.source.length * 3);
      for (let vIdx = 0; vIdx < sep.source.length; vIdx++) { base[vIdx * 3] = p.getX(sep.source[vIdx]); base[vIdx * 3 + 1] = p.getY(sep.source[vIdx]); base[vIdx * 3 + 2] = p.getZ(sep.source[vIdx]); }
      const toMercator = new THREE.Matrix4().copy(entry.transform).multiply(entry.group.matrix).multiply(groupInverse).multiply(object.matrixWorld);
      const liftOnly = !!g.userData?.liftOnly;
      const groundPoints = liftOnly ? [] : buildGroundPoints(base, sep.owner, toMercator, null);
      return { geometry: null, liftOnly, groundPoints };
    }
    // mesh-local → Mercator (holder space = Mercator; the holder's own lift stays 0 for chunks).
    const toMercator = new THREE.Matrix4().copy(entry.transform).multiply(entry.group.matrix).multiply(groupInverse).multiply(object.matrixWorld);
    const up = new THREE.Vector3(0, 0, entry.units).applyMatrix4(new THREE.Matrix4().copy(toMercator).invert().setPosition(0, 0, 0));
    const base = g.attributes.position.array.slice();
    const liftOnly = !!g.userData?.liftOnly;
    let feet = null, feetAt = null, heights = null;
    if (this._groundFront && api.footVertices && !liftOnly && g.attributes.normal) {
      // Read before the split attributes are released: which vertices are wall feet (ownGround/chunkBases.ts).
      const n = g.attributes.normal, L = Math.hypot(up.x, up.y, up.z) || 1;
      heights = api.vertexHeights(base, toMercator.elements, entry.units);
      feet = api.footVertices(sep.owner, i => heights[i], i => (n.getX(i) * up.x + n.getY(i) * up.y + n.getZ(i) * up.z) / L);
      if (feet?.length) feetAt = feet.map(i => {
        v.set(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]).applyMatrix4(toMercator);
        if (fastProj) return this._mercatorXYToLngLat(v.x, v.y);
        const at = new this.maplibregl.MercatorCoordinate(v.x, v.y, 0).toLngLat();
        return [at.lng, at.lat];
      });
    }
    const groundPoints = liftOnly ? [] : buildGroundPoints(base, sep.owner, toMercator, heights);
    const meshState = { geometry: g, owner: sep.owner, base, dir: [up.x, up.y, up.z], liftOnly, feet, feetAt, groundPoints, liftedOnce: false, appliedPandDelta: null, appliedFootDelta: null };
    if (this._releaseChunkShapesOn()) {
      releaseShapeOnUpload(g, () => this.sharedFrame?.renderer?.getContext?.() ?? null, () => { if (meshState.liftedOnce) meshState.base = null; });
    }
    return meshState;
  }

  /**
   * A chunk level's meshes with pand ranges, each as { geometry, owner, base, toMercator, dir }. `separate`: give every
   * pand its own vertices in the geometry (the full level, lifted per pand); otherwise only measure (geometry null).
   */
  _chunkPandMeshes(entry, api, separate) {
    const meshes = [];
    const v = new THREE.Vector3();
    entry.group.updateMatrixWorld(true);
    const groupInverse = new THREE.Matrix4().copy(entry.group.matrixWorld).invert();
    entry.group.traverse(object => {
      const m = this._buildChunkMeshState(object, api, entry, groupInverse, separate, v);
      if (m) meshes.push(m);
    });
    return meshes;
  }

  _placementTransform(placement) {
    const coordinate = this.maplibregl.MercatorCoordinate.fromLngLat(
      placement.anchor,
      placement.altitudeMetres,
    );
    const units = coordinate.meterInMercatorCoordinateUnits();
    let transform;
    if (placement.horizontalBasis) {
      const { x, y } = placement.horizontalBasis;
      transform = new THREE.Matrix4().set(
        units * x[0], 0, -units * y[0], coordinate.x,
        units * x[1], 0, -units * y[1], coordinate.y,
        0, units, 0, coordinate.z,
        0, 0, 0, 1,
      );
    } else {
      transform = new THREE.Matrix4()
        .makeTranslation(coordinate.x, coordinate.y, coordinate.z)
        .scale(new THREE.Vector3(units, -units, units))
        .multiply(new THREE.Matrix4().makeRotationZ(rotationForBearing(placement.modelRotationDegrees)))
        .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
    }
    return { units, transform };
  }

  /** Pre-compute street-chunk pand meshes (`feetAt`, `groundPoints`) and initial relief lift/drape in `_inTurns` before `beforeRender` `_add`. */
  _prepareChunkInstallSteps(spec, imported, level) {
    if (!imported || !spec?.chunkPands || level !== 'full' || !this._groundBase || !flagOn('chunkInstallSlice')) return undefined;
    const api = window.CanalRecallOwnGround;
    if (!api?.separatePands) return undefined;
    const bounds = imported.userData?._placementBounds;
    if (!bounds) return undefined;
    const min = bounds.min, max = bounds.max;
    const placement = placementFor(spec, { min: [min.x, min.y, min.z], max: [max.x, max.y, max.z] });
    if (spec.surveyed) imported.position.set(0, -min.y, 0);
    else {
      const centre = bounds.getCenter(new THREE.Vector3());
      imported.position.set(-centre.x, -min.y, -centre.z);
    }
    const tempGroup = new THREE.Group();
    tempGroup.add(imported);
    tempGroup.scale.setScalar(placement.scale);
    if (placement.mirror) tempGroup.scale.x = -tempGroup.scale.x;
    tempGroup.updateMatrixWorld(true);
    const groupInverse = new THREE.Matrix4().copy(tempGroup.matrixWorld).invert();
    const { units, transform } = this._placementTransform(placement);
    const tempEntry = { spec, imported, group: tempGroup, holder: { matrix: transform.clone(), matrixWorldNeedsUpdate: false }, transform, units, groundBase: 0, level: 'full', chunkPands: null, waitsForGround: false };
    const targets = [];
    imported.traverse(object => {
      if (object.isMesh && object.geometry?.userData?.pandRanges && object.geometry.index) targets.push(object);
    });
    const meshes = [];
    const v = new THREE.Vector3();
    return [
      ...targets.map(object => () => {
        const m = this._buildChunkMeshState(object, api, tempEntry, groupInverse, true, v);
        if (m) meshes.push(m);
      }),
      () => {
        tempGroup.remove(imported);
        tempEntry.chunkPands = { level: imported, meshes, bases: null };
        this._applyChunkPandBases(tempEntry);
        imported.userData._prebakedChunkPands = {
          meshes,
          bases: tempEntry.chunkPands.bases,
          pandBases: tempEntry.pandBases || null,
          waitsForGround: !!tempEntry.waitsForGround,
        };
      },
    ];
  }

  /** Normalises a loaded model onto its anchor and builds its fixed transform.
   *  Buildings do not move, so the matrix is computed once here rather than
   *  every frame. */
  _preparePlacementBounds(imported) {
    if (!imported || !flagOn('landmarkPrewarm')) return;
    if (pageFastBounds()) ensureBounds(THREE, imported);
    const bounds = new THREE.Box3().setFromObject(imported);
    bounds.min.y = standingMinY(imported, bounds.min.y);
    imported.userData._placementBounds = bounds;
  }

  _prewarmShadowStandInSteps(spec, imported, level) {
    if (!imported || !flagOn('landmarkPrewarm')) return undefined;
    if (!this.sharedFrame || this.sharedFrame.shadowStandIns === false || spec?.sharedModel || spec?.chunkPands || level === 'lod2') return undefined;
    this.sharedFrame.constructor.setShadows(imported, true, true);
    const store = pageStandInCache();
    const ready = () => {
      if (this._removed) return;
      const entry = this._entries?.find(e => e.imported === imported);
      if (entry) { this._attachShadowStandIn(entry); this.map?.triggerRepaint?.(); }
    };
    const cache = store ? { store, key: `${spec.id}|${level}` } : null;
    if (!flagOn('landmarkShadeSlice')) { shadowStandInFor(THREE, imported, existingWorkerPool(), ready, cache); return undefined; }
    return shadowStandInSteps(THREE, imported, existingWorkerPool(), ready, cache);
  }

  _prewarmShadowStandIn(spec, imported, level) {
    if (!imported || !flagOn('landmarkPrewarm')) return;
    if (!this.sharedFrame || this.sharedFrame.shadowStandIns === false || spec?.sharedModel || spec?.chunkPands || level === 'lod2') return;
    this.sharedFrame.constructor.setShadows(imported, true, true);
    const store = pageStandInCache();
    shadowStandInFor(THREE, imported, existingWorkerPool(), () => {
      if (this._removed) return;
      const entry = this._entries?.find(e => e.imported === imported);
      if (entry) { this._attachShadowStandIn(entry); this.map?.triggerRepaint?.(); }
    }, store ? { store, key: `${spec.id}|${level}` } : null);
  }

  _add(spec, imported, map, url, level = 'full') {
    (this._arrivedAt ??= new Map()).set(spec.id, performance.now());
    const bounds = imported?.userData?._placementBounds || (() => {
      const b = new THREE.Box3().setFromObject(imported);
      // It stands by its floor, not by the end of the foot that runs on into the ground (modelFoot.ts).
      b.min.y = standingMinY(imported, b.min.y);
      return b;
    })();
    if (imported?.userData) delete imported.userData._placementBounds;
    const min = bounds.min;
    const max = bounds.max;
    const placement = placementFor(spec, {
      min: [min.x, min.y, min.z],
      max: [max.x, max.y, max.z],
    });

    if (spec.surveyed) {
      // A surveyed model's own origin *is* the anchor, so moving it sideways is
      // the one thing that would break it. Only the vertical is touched, and
      // only to sit it on the basemap's flat ground rather than its own datum.
      imported.position.set(0, -min.y, 0);
    } else {
      const centre = bounds.getCenter(new THREE.Vector3());
      // Centre on the anchor horizontally and stand it on the ground plane.
      imported.position.set(-centre.x, -min.y, -centre.z);
    }
    const group = new THREE.Group();
    group.add(imported);
    group.scale.setScalar(placement.scale);
    // Mirrored shared-mesh instance: negating X gives the group a negative determinant, which three.js answers by flipping the front face, so winding stays correct.
    if (placement.mirror) group.scale.x = -group.scale.x;

    // The transform is the matrix of a holder in a Mercator-space root, and the frame's one light rig lights it.
    const holder = new THREE.Group();
    holder.matrixAutoUpdate = false;
    holder.add(group);
    this.sharedFrame?.constructor.setShadows(group, true, true);

    const { units, transform } = this._placementTransform(placement);

    // Recipe look: world → east/north/up for its fixed-light shade. Mercator +Y runs south.
    let enuFromWorld = null;
    if (imported.userData.recipeLook) {
      enuFromWorld = new THREE.Matrix3().setFromMatrix4(transform);
      enuFromWorld.premultiply(new THREE.Matrix3().set(1, 0, 0, 0, -1, 0, 0, 0, 1)).multiplyScalar(1 / units);
    }
    if (level === 'full') {
      this._attachEntryApertures(spec, group, imported, transform);
    }
    holder.matrix.copy(transform);
    holder.matrixWorldNeedsUpdate = true;
    this._sharedRoot.add(holder);
    // Placed models never move: compose their local matrices once instead of every frame.
    freezeStaticMatrices(group);
    const size = bounds.getSize(new THREE.Vector3());
    const entry = { spec, group, holder, transform, units, groundBase: 0, highlighted: false, placement, url, enuFromWorld,
      // Level of detail: `level` is what `group` holds now; `spare` is the other level once loaded (detached, kept for reuse).
      level, imported, spare: null, spareLevel: null, levelLoading: false, levelSince: performance.now(),
      radiusMetres: Math.hypot(size.x, size.z) / 2 * placement.scale };
    this._entries.push(entry);
    if (imported?.userData?._prebakedChunkPands) {
      const pre = imported.userData._prebakedChunkPands;
      delete imported.userData._prebakedChunkPands;
      entry.chunkPands = { level: imported, meshes: pre.meshes, bases: pre.bases };
      if (pre.pandBases) entry.pandBases = pre.pandBases;
      entry.waitsForGround = pre.waitsForGround;
      if (imported.userData) delete imported.userData.gpuParts;
    }
    this._plant(entry);
    this._attachShadowStandIn(entry);
    if (this._groundBase) this._applyGroundBase(entry);
    this._releaseVertexData(spec, imported);
    // Lane P4 (#330): the first appearance dissolves in (out of the batch until it ends, as a level dissolve).
    this._startArrivalDissolve(entry);
    this._syncBatch(entry);
    this.shown.add(spec.id);
    // Only now is it safe to take the grey box away.
    this.onModelShown(spec, placement, this._settleArrival(entry));
    map.triggerRepaint();
  }

  /**
   * The newcomer's own suppression, depth bias and highlight (landmarks/arrivalPlan.ts). True: nothing else changed, so
   * the host need not light every model again. `?landmarkArrivalAll=1` goes over all of them, as before 2026-12-26.
   */
  _settleArrival(entry) {
    if (this._arrivalAll === undefined) this._arrivalAll = flagOn('landmarkArrivalAll', false);
    const plan = this._arrivalAll ? { suppression: 'all', light: null }
      : arrivalPlan({ entry, landmark: this._highlightLandmark, keepMaterials: highlightRecipe().keepMaterials, managesBasemap: this.manageBasemapFilter });
    if (plan.suppression === 'all') this._applySuppression();
    else this._biasEntry(entry, this._currentDepthBias());
    if (!plan.light) return false;
    if (highlightRecipe().keepMaterials) this._lightEntry(entry, plan.light);
    // Levels follow the camera; standing still, one pass a little later serves every model that arrived meanwhile.
    if (this._lod2On() && !this._levelsSoon) this._levelsSoon = setTimeout(() => { this._levelsSoon = 0; this._updateLevels(); }, 250);
    return true;
  }

  /** Flowers and pots the builder only marked (freePlants/modelPlants.ts): beside the model in its holder, in the model's own metres. */
  _plant(entry) {
    const plants = (this._modelPlants ??= new ModelPlants(THREE, window.__canalRecallExtractPath ?? '../data/extracts/amsterdam', modelPlants, () => this.map?.triggerRepaint())).group(entry.spec.id);
    if (!plants) return;
    entry.group.updateMatrix();
    plants.matrix.copy(entry.group.matrix).multiply(new THREE.Matrix4().makeTranslation(entry.imported.position));
    plants.matrixWorldNeedsUpdate = true; plants.visible = entry.level !== 'lod2';
    entry.plants = plants; entry.holder.add(plants);
  }

  /** `?landmarkRelease=0` keeps every landmark vertex array on the CPU (A/B for the heap row). */
  _releaseOn() {
    if (this._releaseFlag === undefined) {
      let off = false;
      try { off = urlParams(window.location.search).get('landmarkRelease') === '0'; } catch { /* no location */ }
      this._releaseFlag = !off;
    }
    return this._releaseFlag;
  }

  /**
   * Frees a placed level's non-position vertex arrays once the GPU has them (landmarks/releaseVertexData.ts).
   * Shared-mesh masters (one GLB behind many clones, refcounted across loads) and building-type scenes (kit
   * geometry other layers may hold) keep theirs; street-chunk pands are split after placement and are released
   * in _applyChunkPandBases instead.
   */
  _releaseVertexData(spec, level) {
    // lod2 keeps its arrays: the batch copies them in whenever the model (re)joins it.
    if (!this._releaseOn() || spec.sharedModel || level?.userData?.landmarkLod2) return;
    if (spec.sceneFactory && urlParams(window.location?.search ?? '').get('buildingTypeShapes') === '1') return;
    let nearGeometries = null;
    if (this._nearBatchOn() && !spec.sceneFactory && !spec.animated && !level?.userData?.animated) {
      nearGeometries = new Set();
      level?.traverse?.(o => { if (isNearBatchEligibleMesh(o, level)) nearGeometries.add(o.geometry); });
    }
    // Touch screens let positions and indices go too (`?landmarkShapes=1` keeps them; vertexReadBack.ts).
    this._releaseShapes ??= !!window.matchMedia?.('(pointer: coarse)')?.matches && urlParams(window.location?.search ?? '').get('landmarkShapes') !== '1';
    releaseVertexDataOnUpload(level, geometry => !!geometry.userData?.pandRanges || !!nearGeometries?.has(geometry), this._releaseShapes && this.sharedFrame ? () => this.sharedFrame.renderer?.getContext?.() ?? null : null);
  }

  /** Whether this spec has a lod1 sibling the loader may use. */
  _hasLod(spec) {
    const api = lodApi();
    if (this._ordinaryLod(spec) && !this._ordinaryLodOn()) return false;
    // Only a lod1 built from the GLB that is deployed now; a stale one would show old geometry.
    return !spec.sharedModel && api.lod1IsCurrent(api.MODEL_LODS?.[spec.id], api.MODEL_ASSET_VERSIONS?.[spec.id]);
  }

  /**
   * An ordinary install with lod records (lane R4-H #252, modelLods.json rows marked `ordinary`): its level follows
   * the camera at the model itself, from the air only, and lod1 only while its atlas stays finer than the screen
   * (landmarkLod.ts ordinaryLod1DowngradePx). `?ordinaryLod=0` keeps every install at its full GLB.
   */
  _ordinaryLod(spec) {
    const row = lodApi().MODEL_LODS?.[spec.id];
    return !!(row?.ordinary || row?.lod2?.ordinary);
  }

  _ordinaryLodOn() {
    if (this._ordinaryLodFlag === undefined) this._ordinaryLodFlag = flagOn('ordinaryLod');
    return this._ordinaryLodFlag;
  }

  /**
   * lod2 in play (lane R4-B #244; `?landmarkLod2=0` restores the lod1/full choice): the shared frame only, landmark
   * GLBs only (not shared meshes, building types or street chunks), and only a lod2 built from the GLB deployed now.
   * Under the city look a lod2 keeps its source materials' slots (one primitive per material), so the look dresses it.
   */
  _lod2On() {
    if (this._lod2Flag === undefined) this._lod2Flag = !!this.sharedFrame && flagOn('landmarkLod2');
    return this._lod2Flag;
  }

  _hasLod2(spec) {
    // Street chunks (lane R4-C #245, `?chunkLod2=0` restores): a lod2 built from the GLB drawn now (chunkSpecFor checks the hash).
    if (spec.chunkPands) return this._chunkLod2On() && !!spec.chunkLod2;
    if (!this._lod2On() || spec.sharedModel || spec.sceneFactory) return false;
    if (this._ordinaryLod(spec) && !this._ordinaryLodOn()) return false;
    const api = lodApi();
    return lod2IsCurrent(api.MODEL_LODS?.[spec.id]?.lod2, api.MODEL_ASSET_VERSIONS?.[spec.id]);
  }

  /** `?chunkLod2=0` (lane R4-C #245): street chunks keep their full GLB from the air (no stand-in, no batch). */
  _chunkLod2On() {
    if (this._chunkLod2Flag === undefined) this._chunkLod2Flag = this._lod2On() && flagOn('chunkLod2');
    return this._chunkLod2Flag;
  }

  /** `?landmarkBatch=0`: lod2 models draw as their own mesh (one draw each) instead of joining the batch. */
  _batchOn() {
    if (this._batchFlag === undefined) this._batchFlag = this._lod2On() && flagOn('landmarkBatch');
    return this._batchFlag;
  }

  /** `?landmarkNearBatch=0`: full and lod1 city-look models draw as their own per-model meshes instead of multi-draw batches. */
  _nearBatchOn() {
    return !!this.sharedFrame && cityLookEnabled() && flagOn('landmarkNearBatch');
  }

  _shadowsActive() {
    if (!this.sharedFrame) return false;
    return typeof this.sharedFrame.shadowsEnabled === 'function'
      ? this.sharedFrame.shadowsEnabled()
      : this.sharedFrame.shadowStandIns !== false;
  }

  /** Exact Mercator-space bounding sphere of `entry.imported`, cached until its level or ground lift changes. */
  _entryMercatorSphere(entry) {
    if (entry._mercSphere && entry._mercSphereLevel === entry.imported && entry._mercSphereBase === entry.groundBase) {
      return entry._mercSphere;
    }
    const union = new THREE.Sphere(), tmp = new THREE.Sphere(), mat = new THREE.Matrix4();
    let any = false;
    entry.imported?.traverse?.(child => {
      if (!child.isMesh || !child.geometry) return;
      const g = child.geometry;
      if (!g.boundingSphere) {
        if (!pageFastBounds() || !ensureGeometryBounds(THREE, g)) g.computeBoundingSphere?.();
      }
      if (!g.boundingSphere) return;
      mat.identity();
      for (let o = child; o && o !== this._sharedRoot; o = o.parent) mat.premultiply(o.matrix);
      tmp.copy(g.boundingSphere).applyMatrix4(mat);
      if (!any) { union.copy(tmp); any = true; } else union.union(tmp);
    });
    if (!any) return null;
    entry._mercSphere = union;
    entry._mercSphereLevel = entry.imported;
    entry._mercSphereBase = entry.groundBase;
    return union;
  }

  /** 6-plane Three.js frustum test (including near and drawLimit far planes) matching WebGLRenderer frustum culling. */
  _entryOnScreen(entry, radiusScale = 1) {
    const wfm = this._worldFromMercator || this._sharedRoot?.matrixWorld;
    if (!this._clipFromWorld || !wfm) return false;
    const frustum = this._nearFrustum || ((this._nearFrustum = new THREE.Frustum()).setFromProjectionMatrix(this._clipFromWorld), this._nearFrustum);
    const merc = this._entryMercatorSphere(entry);
    if (!merc) return false;
    const s = (this._onScreenSphere ??= new THREE.Sphere()).copy(merc).applyMatrix4(wfm);
    s.radius *= radiusScale;
    return frustum.intersectsSphere(s);
  }

  _canJoinNearBatch(entry) {
    if (this._levelFades?.has(entry)) return false;
    if (entry.level !== 'full' && entry.level !== 'lod1') return false;
    if (!this._nearBatchOn() || this._isLit(entry) || (entry.highlightState && entry.highlightState !== 'plain')) return false;
    if (entry.spec.sceneFactory || entry.spec.animated || entry.imported?.userData?.animated) return false;
    if (entry.spec.chunkPands && entry.waitsForGround) return false;
    if (this._shadowsActive() && entry.imported?.userData?.[SHADOW_STAND_IN_PENDING]) return false;
    return true;
  }

  _sharedModelDrawnUnbatched(entry) {
    if (!entry.url) return false;
    for (const other of this._entries || []) {
      if (other === entry || other.url !== entry.url || other.nearBatched) continue;
      if (other.holder?.visible !== false && this._entryOnScreen(other, 1.05)) return true;
    }
    return false;
  }

  /** The view facts the level choice needs, once per pass: the centre while the view is aerial, else null. */
  _levelView() {
    const cam = this.camera, zoom = cam.zoom(), centre = cam.center();
    const aerial = this._lod2On() && isAerialView(zoom, cam.pitch(), centre.lat);
    if (this._lod2Px === undefined) { this._lod2Px = numberFlag('landmarkLod2Px'); this._lod2M = numberFlag('landmarkLod2M'); }
    return { aerialCentre: aerial ? centre : null };
  }

  _levelInputs(spec, radiusMetres, anchor, view, highlighted = false) {
    // A street chunk (lane R4-C #245): lod2 only from the air and only while small on screen through the camera, at
    // the chunk itself (landmarkLod.ts CHUNK_LOD2_DOWNGRADE_PX); no view-centre distance rule. Null: not measurable.
    if (spec.chunkPands) {
      if (!view.aerialCentre) return { radiusPixels: Infinity, hasLod1: false, hasLod2: false, aerialDistanceM: null, highlighted };
      // Behind the camera (or before the first frame) counts as small: nothing of it is on screen.
      const px = this._chunkRadiusPx(anchor, radiusMetres) ?? 0;
      if (this._chunkLod2Px === undefined) this._chunkLod2Px = numberFlag('chunkLod2Px') ?? CHUNK_LOD2_DOWNGRADE_PX;
      return { radiusPixels: px, hasLod1: false, hasLod2: this._hasLod2(spec), aerialDistanceM: null, highlighted, lod2DowngradePx: this._chunkLod2Px };
    }
    // An ordinary install (lane R4-H #252): the same through-the-camera size from the air (street views stay full),
    // lod2 under the chunks' radius, lod1 while the lod1 atlas gives ORDINARY_LOD1_TEXELS_PER_DEVICE_PX at the model.
    if (this._ordinaryLod(spec)) {
      const hasLod1 = this._hasLod(spec), hasLod2 = this._hasLod2(spec);
      if (!view?.aerialCentre) return { radiusPixels: Infinity, hasLod1, hasLod2: false, aerialDistanceM: null, highlighted };
      // Before the first frame: stay full rather than guess small. Behind the camera counts as small (as a chunk).
      if (!this._clipFromWorld || !this._sharedRoot) return { radiusPixels: Infinity, hasLod1, hasLod2: false, aerialDistanceM: null, highlighted };
      const centrePx = this._chunkRadiusPx(anchor, radiusMetres) ?? 0;
      if (this._chunkLod2Px === undefined) this._chunkLod2Px = numberFlag('chunkLod2Px') ?? CHUNK_LOD2_DOWNGRADE_PX;
      const canvas = this.map?.getCanvas?.(), dpr = canvas?.clientWidth ? canvas.width / canvas.clientWidth : (window.devicePixelRatio || 1);
      const texels = lodApi().MODEL_LODS[spec.id]?.texelsPerMetre ?? 0;
      // Judged at the model's nearest point (the camera's focal length in CSS px from the projection's y scale).
      const focal = this._clipFromWorld.elements[5] * (canvas?.clientHeight || 0) / 2;
      const px = focal > 0 ? nearestRadiusPx(centrePx, focal) : centrePx;
      return {
        radiusPixels: px, hasLod1, hasLod2, aerialDistanceM: null, highlighted, lod2DowngradePx: this._chunkLod2Px,
        lod1DowngradePx: ordinaryLod1DowngradePx(radiusMetres, texels, dpr),
      };
    }
    return {
      radiusPixels: this._radiusPixels(radiusMetres, anchor),
      hasLod1: this._hasLod(spec), hasLod2: this._hasLod2(spec),
      aerialDistanceM: view.aerialCentre ? anchorDistanceM(anchor, view.aerialCentre) : null,
      highlighted, lod2DowngradePx: this._lod2Px, lod2AerialM: this._lod2M,
    };
  }

  /** Whether a model's footprint sphere is on screen through the last drawn camera (true before a frame: unknown). */
  _onScreen(spec, margin = 0.1) {
    const clip = this._clipFromWorld, anchor = spec.surveyed?.anchor || spec.footprint?.centre;
    if (!clip || !this._sharedRoot || !anchor) return true;
    const h = spec.heightMetres || 20, m = this.maplibregl.MercatorCoordinate.fromLngLat(anchor, h / 2);
    const p = (this._onScreenV ??= new THREE.Vector3()).set(m.x, m.y, m.z).applyMatrix4(this._sharedRoot.matrixWorld);
    return sphereOnScreen(clip.elements, [p.x, p.y, p.z], Math.hypot(this._radiusM(spec), h / 2), margin);
  }

  /** A footprint radius at `anchor` in CSS pixels through the last drawn camera (null before a frame or behind it). */
  _chunkRadiusPx(anchor, radiusMetres) {
    const clip = this._clipFromWorld, canvas = this.map?.getCanvas?.();
    if (!clip || !canvas || !this._sharedRoot) return null;
    const m = this.maplibregl.MercatorCoordinate.fromLngLat(anchor, 0);
    // Mercator (the landmark root) to the frame's world (east/north/up metres): the root's matrix as last drawn.
    const p = (this._chunkV ??= new THREE.Vector3()).set(m.x, m.y, m.z).applyMatrix4(this._sharedRoot.matrixWorld);
    return projectedRadiusPx(clip.elements, [p.x, p.y, p.z], radiusMetres, canvas.clientWidth, canvas.clientHeight);
  }

  /** Footprint radius of a model in screen pixels at the current zoom. */
  _radiusPixels(radiusMetres, anchor) {
    return lodApi().footprintRadiusPixels(radiusMetres, this.camera.zoom(), anchor[1]);
  }

  /** `?landmarkFarLod=<m>`, read once (null: off, the default). */
  _farLodM() {
    if (this._farLodValue === undefined) this._farLodValue = this.sharedFrame ? landmarkFarLodM(window.location?.search ?? '') : null;
    return this._farLodNotch ?? this._farLodValue;
  }

  /**
   * Frame budget notch 4 (src/canalRecall/engine/frameBudget.ts NotchSettings.farLandmarkM): street-level models beyond
   * `m` metres on their lod1 (the far-lod rule above; lane 3's mid level replaces lod1 here). Null gives the URL's
   * `?landmarkFarLod=` (off by default) back. The swaps dissolve (levelDissolve.ts).
   */
  setFarLodM(m) {
    const next = this.sharedFrame && m > 0 ? Math.max(50, m) : null;
    if ((this._farLodNotch ?? null) === next) return;
    this._farLodNotch = next;
    this._updateLevels();
    this.map?.triggerRepaint?.();
  }

  /**
   * The far switch for one model: the URL's or the budget notch's (every model with a lod1), else the default for a
   * far-form lod1 (landmarkLod.ts farLodDefaultM: heavy models, windows and gables kept) and, on a touch device, for
   * a large facade image, else null.
   */
  _farLodFor(spec) {
    const m = this._farLodM();
    if (m != null || !this.sharedFrame) return m;
    return farLodDefaultM(lodApi().MODEL_LODS?.[spec.id], window.location?.search ?? '', this._coarsePointer ??= !!window.matchMedia?.('(pointer: coarse)')?.matches);
  }

  /**
   * Whether the far rule stands aside because the view is aerial: for the URL's / notch's switch (every lod1, the plain
   * ones too) yes, as before; a far-form lod1 keeps its windows and gables, so its default switch holds from the air too
   * (by eye distance; a wanted lod2 still wins, farLodLevel).
   */
  _farAerialOff(spec, aerial = this._aerialNow()) {
    return aerial && this._farLodM() != null;
  }

  /** Metres from the eye to a model's mid-height (the shared frame's world has the eye at its origin); the view centre before a frame. */
  _eyeDistanceM(spec, anchor) {
    if (!anchor) return null;
    if (!this._sharedRoot || !this._clipFromWorld) return anchorDistanceM(anchor, this.camera.center());
    const m = this.maplibregl.MercatorCoordinate.fromLngLat(anchor, (spec.heightMetres || 20) / 2);
    const p = (this._eyeV ??= new THREE.Vector3()).set(m.x, m.y, m.z).applyMatrix4(this._sharedRoot.matrixWorld);
    return Math.hypot(p.x, p.y, p.z);
  }

  /** Level to load first: lod1 for models that are small on screen (lod2 from the air). Unknown size or no lower level means full. */
  _startLevel(spec) {
    const lod2 = this._hasLod2(spec);
    if (!this._hasLod(spec) && !lod2) return 'full';
    const farM = this._farLodFor(spec), farAnchor = spec.surveyed?.anchor || spec.footprint?.centre;
    if (farM != null && this._hasLod(spec) && farLodLevel('full', 'full', this._eyeDistanceM(spec, farAnchor), farM, true, this._farAerialOff(spec)) === 'lod1') return 'lod1';
    const anchor = spec.surveyed?.anchor || spec.footprint?.centre;
    const radius = Math.hypot(spec.footprint?.lengthMetres || 0, spec.footprint?.widthMetres || 0) / 2;
    if (!anchor || !radius) return 'full';
    if (!lod2 && !this._ordinaryLod(spec)) return lodApi().initialLevel(this._radiusPixels(radius, anchor));
    const highlighted = !!this.activeLandmarkId && (spec.landmarkId === this.activeLandmarkId || (spec.relatedLandmarkIds || []).includes(this.activeLandmarkId));
    return initialLandmarkLevel(this._levelInputs(spec, radius, anchor, this._lod2On() ? this._levelView() : null, highlighted));
  }

  /**
   * Swaps drawn models between lod1 and the full GLB as their on-screen size
   * crosses the (hysteretic) thresholds, and to lod2 when tiny or far off from
   * the air. The other level is loaded first and only then swapped in, in one
   * step, so a model is never missing or doubled.
   */
  _updateLevels() {
    if (this._removed || !this.enabled || !this._loader || this._updatingLevels) return;
    // A swap re-applies the highlight, which asks for levels again: one pass at a time.
    this._updatingLevels = true;
    // Under the reveal hand-over the levels are judged at the first racing frame's pose, not the hold's (#268).
    try { if (this._suspended && this._reveal) this._atRevealPose(() => this._updateLevelsPass()); else this._updateLevelsPass(); } finally { this._updatingLevels = false; }
  }

  _updateLevelsPass() {
    const view = this._viewBounds(), levelView = this._lod2On() ? this._levelView() : null;
    const now = performance.now(), dwell = window.__canalRecallLevelDwell === false ? 0 : (this._levelDwellUrl ??= levelDwellMs(window.location.search, undefined));
    // `?landmarkFarLod=<m>` (landmarkLod.ts farLodLevel): street-level models beyond <m> on their lod1; without it the
    // far-form models (farLodDefaultM) beyond FAR_LOD_DEFAULT_M.
    let aerial;
    for (const entry of this._entries) {
      if (entry.levelLoading || entry.lodFailed) continue;
      const lod2 = this._hasLod2(entry.spec);
      if (!lod2 && !this._hasLod(entry.spec)) continue;
      if (!this._nearby(entry.spec, entry.placement.anchor, view)) continue;
      let wanted = lod2 || this._ordinaryLod(entry.spec)
        ? chooseLandmarkLevel(entry.level, this._levelInputs(entry.spec, entry.radiusMetres, entry.placement.anchor, levelView, this._isLit(entry)))
        : lodApi().chooseLevel(entry.level, this._radiusPixels(entry.radiusMetres, entry.placement.anchor));
      const farM = this._farLodFor(entry.spec);
      if (farM != null && !this._isLit(entry)) wanted = farLodLevel(entry.level, wanted, this._eyeDistanceM(entry.spec, entry.placement.anchor), farM, this._hasLod(entry.spec), this._farAerialOff(entry.spec, aerial ??= this._aerialNow()));
      if (wanted === entry.level) continue;
      // Desktop-perf 2026-11-27 (landmarks/levelDwell.ts, `?levelDwell=0` off): a downgrade waits until the level has
      // been on screen LEVEL_DWELL_MS, so a weaving ride does not flip models (a load, a compile and a weld each time).
      if (!levelSwapDue(entry.level, wanted, entry.levelSince, now, dwell)) continue;
      if (entry.spare && entry.spareLevel === wanted) { this._swapLevel(entry, entry.spare, wanted); continue; }
      // A lod2 is ~10 kB: from the air the pan outruns two loads at a time and models it left behind stay at full
      // (measured: the west leg peaked at 1,059 landmark draws). lod2 downgrades take their own, wider limit.
      if (wanted === 'lod2' ? this._lodLoads >= LOD2_LOADS : this._lodLoads >= 2) continue;
      this._loadLevel(entry, wanted);
    }
  }

  /** Whether the card's highlight lights this model (it then keeps off lod2 and out of the batch). */
  _isLit(entry) {
    return !!entry.highlighted || entry.highlightState === 'highlight'
      || (!!this.activeLandmarkId && (entry.spec.landmarkId === this.activeLandmarkId || (entry.spec.relatedLandmarkIds || []).includes(this.activeLandmarkId)));
  }

  /** `?landmarkMergeLod1=1` (prototype, off by default): a lod1's meshes merged into one per look (landmarkBatch.ts mergeLevelByLook). */
  _mergeLevel(scene) {
    if (this._mergeLod1Flag === undefined) this._mergeLod1Flag = !!this.sharedFrame && flagOn('landmarkMergeLod1', false) && !cityLookEnabled();
    if (this._mergeLod1Flag && !scene.userData.recipeLook) mergeLevelByLook(THREE, scene);
  }

  /**
   * A lod2 after the look, shading and fade opt-out: its per-material meshes merged into one mesh per drawn material
   * (city look: per shared city material, mergeLevelByMaterial; GLB look: one vertex-coloured Lambert, mergeLevelByLook).
   */
  _prepareLod2(scene) {
    scene.userData.landmarkLod2 = true;
    // Materials the look left alone (a translucent pane, a sign) are plain Lambert: those merge by look, vertex-coloured.
    mergeLevelByLook(THREE, scene, { single: true });
    if (scene.userData.recipeLook) mergeLevelByMaterial(THREE, scene);
  }

  /**
   * Full and lod1 under the city look: sibling meshes sharing a city material merge into one draw
   * (landmarkBatch.ts mergeSiblingsByMaterial: same vertices, matrix and program, so the same pixels).
   * Catalogue landmark GLBs in the shared frame only; `?landmarkMergeShared=0` restores a draw per primitive.
   */
  _mergeShared(spec, scene) {
    if (this._mergeSharedFlag === undefined) this._mergeSharedFlag = !!this.sharedFrame && flagOn('landmarkMergeShared');
    if (!this._mergeSharedFlag || !scene.userData.recipeLook || spec.sharedModel || spec.sceneFactory) return;
    // Street chunks (lane R4-C #245, `?chunkMerge=0` restores a draw per primitive): ~20 primitives share 2-4 city
    // materials; the merge carries their pand ranges, so the per-pand lift and the hover pick read the merged mesh.
    if (spec.chunkPands && !this._chunkMergeOn()) return;
    mergeSiblingsByMaterial(scene, THREE);
  }

  _chunkMergeOn() {
    if (this._chunkMergeFlag === undefined) this._chunkMergeFlag = flagOn('chunkMerge');
    return this._chunkMergeFlag;
  }

  /** A shared mesh's master (decoded once, cloned per instance): the same sibling merge, before any clone exists. */
  _mergeSharedMaster(gltf) {
    if (this._mergeSharedFlag === undefined) this._mergeSharedFlag = !!this.sharedFrame && flagOn('landmarkMergeShared');
    if (this._mergeSharedFlag && gltf.scene?.userData.recipeLook) mergeSiblingsByMaterial(gltf.scene, THREE);
    // One geometry for every instance: the foot keeps the model's own floor (no street to follow).
    if (gltf.scene) {
      prepareFoot(THREE, gltf.scene); preparePanes(THREE, gltf.scene);
      if (this._releaseOn() && !this._nearBatchOn() && urlParams(window.location?.search ?? '').get('sharedModelShapes') !== '1') {
        this._releaseShapes ??= !!window.matchMedia?.('(pointer: coarse)')?.matches && urlParams(window.location?.search ?? '').get('landmarkShapes') !== '1';
        releaseVertexDataOnUpload(gltf.scene, undefined, this._releaseShapes && this.sharedFrame ? () => this.sharedFrame.renderer?.getContext?.() ?? null : null);
      }
    }
    return gltf;
  }

  /** The drawn lod2's meshes (one per material; empty at other levels). */
  _lod2Meshes(entry) {
    if (entry.level !== 'lod2') return [];
    const meshes = [];
    entry.imported.traverse(child => { if (child.isMesh && child.geometry && !Array.isArray(child.material)) meshes.push(child); });
    return meshes;
  }

  /** `mesh`'s matrix in the landmark root's (Mercator) space, composed from the frozen local matrices, in float64. */
  _batchMatrix(entry, mesh) {
    const m = new THREE.Matrix4();
    for (let object = mesh; object && object !== this._sharedRoot; object = object.parent) m.premultiply(object.matrix);
    return m;
  }

  /**
   * The batch key of a lod2 mesh's material: a shared city-look material is its own key (the batch draws a
   * batching-aware copy of it); a GLB-look lod2 is vertex-coloured Lambert, with or without the depth fade.
   */
  _batchKey(material) {
    if (material.userData?.cityLook) {
      const key = `city ${material.name}`;
      (this._batchSources ||= new Map()).set(key, material);
      return key;
    }
    if (!material.vertexColors || material.type !== 'MeshLambertMaterial' || material.map) return null;
    return isDepthFadeOptOut(material) ? 'noFade' : 'fade';
  }

  _ensureApertureBatch(transform) {
    if (this._apertureBatch) return this._apertureBatch;
    const city = this._recipeLook?.city;
    if (!this._sharedRoot || !city) return null;
    const t = transform.elements;
    const lo = retailLogoLayer() + shopRoomBase();
    if (city.uniforms?.shopRoomRange) city.uniforms.shopRoomRange.value = [lo, lo + shopRoomLayers()];
    this._apertureBatch = new ApertureBatch(THREE, {
      parent: this._sharedRoot,
      origin: [t[12], t[13], t[14]],
      material: () => batchingMaterial(THREE, city.material({ lit: !!this.sharedFrame, kind: 'slot', side: THREE.DoubleSide })),
      configure: mesh => { this.sharedFrame?.compileAsync?.(mesh); },
    });
    return this._apertureBatch;
  }

  _attachEntryApertures(spec, group, imported, holderMatrix) {
    if (spec.chunkPands || spec.id?.startsWith('chunk-face-')) return 0;
    if (this._apertureBatch?.has(spec.id)) {
      this._apertureBatch.setVisible(spec.id, true);
      return 0;
    }
    group.updateMatrix();
    const apBatch = this._ensureApertureBatch(holderMatrix);
    return attachRetailFit(
      THREE,
      spec,
      imported,
      new THREE.Matrix4().copy(holderMatrix).multiply(group.matrix),
      (lng, lat) => this.maplibregl.MercatorCoordinate.fromLngLat([lng, lat], 0),
      apBatch,
    );
  }

  _attachPendingApertures() {
    if (!this._entries?.length) return;
    let added = 0;
    for (const entry of this._entries) {
      if (entry.level !== 'full' || !entry.imported) continue;
      if (this._apertureBatch?.has(entry.spec.id)) continue;
      added += this._attachEntryApertures(entry.spec, entry.group, entry.imported, entry.holder?.matrix || entry.transform);
    }
    if (added > 0) this.map?.triggerRepaint();
  }

  _landmarkBatch(entry) {
    if (this._batch) return this._batch;
    const t = entry.transform.elements, api = lodApi();
    const lod2s = Object.values(api.MODEL_LODS || {}).map(e => e.lod2?.triangles).filter(Boolean);
    const mean = lod2s.length ? lod2s.reduce((a, b) => a + b, 0) / lod2s.length : 1000;
    const coarseTouch = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)')?.matches;
    const aerial = this._aerialNow();
    const cap = aerial ? (coarseTouch && !flagOn('landmarkBatchFullCap', false) ? 72 : 128) : 8;
    this._batch = new LandmarkBatch(THREE, {
      parent: this._sharedRoot,
      origin: [t[12], t[13], t[14]],
      flipY: true,
      disposeEmpty: true,
      shrinkOnRemove: true,
      initialInstances: cap, initialVertices: Math.ceil(mean * 1.6 * cap), initialIndices: Math.ceil(mean * 3 * cap),
      material: key => {
        const source = this._batchSources?.get(key);
        if (source) return batchingMaterial(THREE, source);
        // The per-model path's material after _shade, _fadeOptOut and the merge: Lambert, double-sided GLB faces, colour per vertex.
        const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
        material.name = `landmark-batch ${key}`;
        if (key === 'noFade') optOutFog(material);
        return material;
      },
      configure: mesh => {
        this.sharedFrame.constructor.setShadows(mesh, true, true);
        this.sharedFrame.compileAsync?.(mesh);
      },
    });
    this._batch.setDepthBias(this._depthBias ?? 0);
    return this._batch;
  }

  _nearBatchQuantOn() {
    return flagOn('landmarkNearQuant');
  }

  _nearLandmarkBatch(entry) {
    if (this._nearBatch) return this._nearBatch;
    const t = entry.transform.elements;
    this._nearBatchMeta ||= new Map();
    this._nearBatch = new LandmarkBatch(THREE, {
      parent: this._sharedRoot,
      origin: [t[12], t[13], t[14]],
      flipY: true,
      disposeEmpty: true,
      shrinkOnRemove: true,
      quantizePositions: this._nearBatchQuantOn(),
      initialInstances: 8,
      initialVertices: 1024,
      initialIndices: 2048,
      growthFactor: 1.03,
      material: key => {
        const meta = this._nearBatchMeta.get(key);
        return batchingMaterial(THREE, meta.material);
      },
      configure: (mesh, key) => {
        const meta = this._nearBatchMeta.get(key);
        mesh.castShadow = !!meta?.castShadow;
        mesh.receiveShadow = meta ? !!meta.receiveShadow : true;
        mesh.renderOrder = meta?.renderOrder ?? 0;
        for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          if (mat && mat.side === 2 && mat.shadowSide == null) mat.shadowSide = 1;
        }
        this.sharedFrame?.compileAsync?.(mesh);
      },
    });
    this._nearBatch.setDepthBias(this._depthBias ?? 0);
    return this._nearBatch;
  }

  nearBatchStats() {
    return this._nearBatch?.stats() ?? null;
  }

  _unbatchLod2(entry) {
    for (const mesh of entry.batched || []) mesh.visible = true;
    for (const id of entry.batchIds || []) this._batch?.remove(id);
    entry.batched = null; entry.batchIds = null;
  }

  _unbatchNear(entry) {
    for (const mesh of entry.nearBatched || []) {
      if (mesh.userData) mesh.userData.batchedInNear = false;
      mesh.visible = true;
    }
    for (const id of entry.nearBatchIds || []) this._nearBatch?.remove(id);
    entry.nearBatched = null; entry.nearBatchIds = null;
  }

  /**
   * Puts a model drawn at lod2 into `this._batch`, or a `full` / `lod1` city-look model's eligible opaque meshes into
   * `this._nearBatch` (their individual meshes are hidden with `userData.batchedInNear = true`; `pickBvh` still raycasts
   * them for hover and clicks), or takes them out on dissolve, highlight, eviction, context restore or flag off.
   */
  _syncBatch(entry) {
    // Mid-dissolve both levels draw their own meshes (the batch has no dissolve); the batch takes it at the end.
    if (this._levelFades?.has(entry)) { this._unbatch(entry); return; }
    if (entry.level === 'lod2') {
      if (entry.nearBatched) this._unbatchNear(entry);
      const meshes = this._lod2Meshes(entry);
      // A dimmed neighbour (`?highlight=c`) keeps its level but draws its own dimmed meshes.
      const want = meshes.length > 0 && this._batchOn() && !this._isLit(entry) && (!entry.highlightState || entry.highlightState === 'plain') && !entry.placement.mirror;
      if (want) {
        const keys = meshes.map(mesh => this._batchKey(mesh.material));
        if (keys.every(Boolean)) {
          const batch = this._landmarkBatch(entry), ids = meshes.map((_, i) => `${entry.spec.id}#${i}`);
          const added = meshes.every((mesh, i) => batch.add(ids[i], keys[i], mesh.geometry, this._batchMatrix(entry, mesh)));
          if (added) {
            for (const id of entry.batchIds || []) if (!ids.includes(id)) batch.remove(id);
            for (const mesh of entry.batched || []) if (!meshes.includes(mesh)) mesh.visible = true;
            for (const mesh of meshes) mesh.visible = false;
            entry.batched = meshes; entry.batchIds = ids;
            for (const id of ids) batch.setVisible(id, entry.holder.visible);
            return;
          }
          for (const id of ids) batch.remove(id);
        }
      }
      this._unbatchLod2(entry);
      return;
    }

    if (entry.batched) this._unbatchLod2(entry);
    const wantNear = this._canJoinNearBatch(entry)
      && entry.holder?.visible !== false
      && this._entryOnScreen(entry, entry.nearBatched ? 1.05 : 1.0);
    if (!wantNear) { this._unbatchNear(entry); return; }

    const shadowsOn = this._shadowsActive();
    const quantOn = this._nearBatchQuantOn();
    const eligible = [];
    let ordinal = 0;
    entry.imported?.traverse?.(child => {
      if (!child.isMesh) return;
      const idx = ordinal++;
      const info = nearBatchKeyOf(child, entry.imported, shadowsOn, quantOn);
      if (!info) return;
      const matrix = this._batchMatrix(entry, child);
      // Only unmirrored Mercator placements (det < 0, paired with flipY on the batch so world det > 0).
      if (!(matrix.determinant() < 0)) return;
      eligible.push({ mesh: child, id: `${entry.spec.id}@${entry.level}#${idx}`, info, matrix });
    });
    if (!eligible.length) { this._unbatchNear(entry); return; }

    const batch = this._nearLandmarkBatch(entry);
    const enrolledMeshes = [], enrolledIds = [];
    for (const item of eligible) {
      this._nearBatchMeta.set(item.info.key, item.info);
      if (batch.add(item.id, item.info.key, item.mesh.geometry, item.matrix)) {
        enrolledMeshes.push(item.mesh);
        enrolledIds.push(item.id);
      }
    }
    if (!enrolledMeshes.length) { this._unbatchNear(entry); return; }

    for (const id of entry.nearBatchIds || []) if (!enrolledIds.includes(id)) batch.remove(id);
    for (const mesh of entry.nearBatched || []) {
      if (!enrolledMeshes.includes(mesh)) {
        if (mesh.userData) mesh.userData.batchedInNear = false;
        mesh.visible = true;
      }
    }
    const disposeShared = !entry.spec.sharedModel || !this._sharedModelDrawnUnbatched(entry);
    for (let i = 0; i < enrolledMeshes.length; i++) {
      const mesh = enrolledMeshes[i];
      (mesh.userData ||= {}).batchedInNear = true;
      mesh.visible = false;
      batch.setVisible(enrolledIds[i], entry.holder.visible);
      // Release any duplicate per-mesh GPU VBOs/EBOs uploaded during arrival dissolve; CPU TypedArrays stay intact.
      if (disposeShared) mesh.geometry.dispose();
    }
    entry.nearBatched = enrolledMeshes;
    entry.nearBatchIds = enrolledIds;
  }

  /** Out of the batch: its own meshes draw again. */
  _unbatch(entry) {
    this._unbatchLod2(entry);
    this._unbatchNear(entry);
  }

  _loadLevel(entry, level) {
    entry.levelLoading = true;
    this._lodLoads = (this._lodLoads || 0) + 1;
    const generation = this._generation, spec = entry.spec, url = levelUrl(spec, level);
    const done = () => { if (generation === this._generation) { entry.levelLoading = false; this._lodLoads--; } };
    const failed = error => {
      // Keep what is drawn; never retry a level that will not load.
      entry.lodFailed = true; done();
      console.warn(`LOD ${level} for ${spec.name} unavailable; keeping ${entry.level}.`, error);
    };
    this._loader.load(url, gltf => {
      if (this._removed || generation !== this._generation || !this._entries.includes(entry)) { this._disposeResources(gltf.scene); done(); return; }
      const scene = gltf.scene;
      this._inTurns(spec, [
        () => this._dressLevel(gltf, spec), ...this._shadeSteps(gltf, spec),
        () => { if (level === 'lod1') this._mergeLevel(scene); this._fadeOptOut(spec, scene); },
        ...this._levelSteps(spec, scene, level, true),
        () => this._prewarmShadowStandInSteps(spec, scene, level),
      // As for a first load: its programs compile and textures upload before the swap, not inside the frame that shows it.
      ]).then(() => this._precompile(scene)).then(() => this._prewarmTextures(spec, scene)).then(() => {
        if (this._removed || generation !== this._generation || !this._entries.includes(entry)) { this._disposeResources(scene); done(); return; }
        const commitSwap = () => {
          if (this._removed || generation !== this._generation || !this._entries.includes(entry)) { this._disposeResources(scene); done(); return; }
          this._swapLevel(entry, scene, level);
          done();
          this._updateLevels();
        };
        if (!this._suspended && this._installQueue && flagOn('landmarkSwapQueue')) {
          let estBytes = 0;
          scene?.traverse?.(o => {
            if (!o.isMesh || !o.geometry) return;
            for (const a of Object.values(o.geometry.attributes || {})) estBytes += a?.array?.byteLength || 0;
            estBytes += o.geometry.index?.array?.byteLength || 0;
          });
          this._installQueue.push({ bytes: estBytes || 256 * 1024, run: commitSwap });
          this.map.triggerRepaint();
        } else commitSwap();
      }).catch(failed);
    }, undefined, failed);
  }

  /** What a decoded level still needs before it is compiled and drawn, one piece of work each (see `_inTurns`). */
  _levelSteps(spec, scene, level, own) {
    if (!scene) return [];
    if (level === 'lod2') return [() => this._prepareLod2(scene)];
    const sliceChunkParse = flagOn('chunkParseSlice');
    const steps = [() => {
      if (!sliceChunkParse) { this._mergeShared(spec, scene); return undefined; }
      if (this._mergeSharedFlag === undefined) this._mergeSharedFlag = !!this.sharedFrame && flagOn('landmarkMergeShared');
      if (!this._mergeSharedFlag || !scene.userData.recipeLook || spec.sharedModel || spec.sceneFactory) return undefined;
      if (spec.chunkPands && !this._chunkMergeOn()) return undefined;
      return mergeSiblingsByMaterialSteps(scene, THREE);
    }];
    if (own) {
      if (flagOn('landmarkShadeSlice')) {
        steps.push(() => prepareFootSteps(THREE, scene), () => preparePanesSteps(THREE, scene));
      } else {
        steps.push(() => prepareFoot(THREE, scene), () => preparePanes(THREE, scene));
      }
    }
    const api = window.CanalRecallOwnGround;
    // Every pand its own vertices: done here, not inside the frame that adds the chunk.
    if (spec.chunkPands && this._groundBase && api?.separatePands) steps.push(() => {
      const parts = [];
      scene.traverse(object => {
        if (!object.isMesh) return;
        if (sliceChunkParse) parts.push(() => this._separateChunkMeshSteps(object, api));
        else parts.push(() => { this._separateChunkMesh(object, api); });
      });
      return parts;
    });
    return steps;
  }

  /**
   * A model that arrives while someone rides is made ready a piece at a time, within the page's work budget for a frame
   * (ownGround/frameBudget.ts); all at once a model held a frame for up to 50 ms (Singel at phone size, 2026-12-27). Behind the
   * loading screen nothing waits.
   */
  _inTurns(spec, steps, reveal = null) {
    const label = spec?.id ?? 'building-type';
    const marked = step => () => { hitchBegin(); try { const parts = step(); return Array.isArray(parts) ? parts.map(marked) : undefined; } finally { hitchEnd('landmark-parse', 0, label); } };
    return inTurns(steps.map(marked), this._turnBudget(reveal));
  }
  _turnBudget(reveal = null) { return reveal || this._suspended || (globalThis.__canalUploadCoordinator?.hurried?.() ?? true) ? null : pageFrameBudget(); }
  /** The frame back between two pieces of work. */
  _turn() { const budget = this._turnBudget(); return budget ? budget.yield(performance.now(), 'landmark') : Promise.resolve(); }

  /** Puts `incoming` (already loaded) in place of the drawn level in one step, aligned with it. */
  _swapLevel(entry, incoming, level) {
    hitchBegin();
    try { return this._swapLevelNow(entry, incoming, level); } finally { hitchEnd('landmark-level', 0, entry?.spec?.id); }
  }

  _swapLevelNow(entry, incoming, level) {
    // Coming back to the level still dissolving out: it is no spare any more, or the end of that dissolve frees it on
    // touch (_giveBackSpare). Its arrays went after the first upload, so it then drew from empty buffers: one flat blue shape.
    if (entry.spare === incoming) { entry.spare = null; entry.spareLevel = null; }
    // A dissolve still running on this model ends first (its outgoing level leaves now).
    this._levelFades?.finish(entry);
    const outgoing = entry.imported;
    // Same normalisation as the first level, so the two overlay exactly.
    incoming.position.copy(outgoing.position);
    // A spare level was frozen when it was first drawn: recompose it at its (re)placed position.
    incoming.updateMatrix();
    freezeStaticMatrices(incoming);
    entry.group.add(incoming);
    // Lane P3 (#328): on screen, the two levels dissolve into each other (the outgoing leaves at the end).
    const dissolving = this._startLevelDissolve(entry, incoming, outgoing);
    if (!dissolving) entry.group.remove(outgoing);
    this._releaseVertexData(entry.spec, incoming);
    entry.imported = incoming;
    entry.pickBox = null;
    entry._baseStamp = null;
    // Three levels: a spare that is neither level of this swap would be dropped on the floor; free it.
    if (entry.spare && entry.spare !== incoming) this._disposeResources(entry.spare);
    entry.spare = outgoing; entry.spareLevel = entry.level;
    entry.level = level;
    if (entry.plants) entry.plants.visible = level !== 'lod2';
    entry.levelSince = performance.now();
    // Highlight, depth bias and shadows are per material: reapply to the new level.
    const active = entry.highlighted || !!entry.highlightState;
    entry.highlighted = false; entry.highlightState = null; entry.depthBias = null;
    this._applySuppression();
    if (active) this.setActiveLandmark(this._highlightLandmark || { id: this.activeLandmarkId });
    if (this.sharedFrame) this.sharedFrame.constructor.setShadows(entry.group, true, true);
    // A street chunk changes how it stands on the relief with its level (lane R4-C #245): per pand at full, one lift at lod2.
    if (entry.spec.chunkPands && this._groundBase && window.CanalRecallOwnGround?.separatePands) this._applyChunkPandBases(entry);
    this._drapeFoot(entry);
    this._attachShadowStandIn(entry);
    this._syncBatch(entry);
    if (entry.level === 'full') this._attachEntryApertures(entry.spec, entry.group, entry.imported, entry.holder?.matrix || entry.transform);
    else this._apertureBatch?.setVisible(entry.spec.id, false);
    if (!dissolving) {
      if (outgoing && !entry.spec.sharedModel && this._nearBatchOn()) {
        outgoing.traverse?.(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
      }
      this._giveBackSpare(entry, outgoing);
    }
    this.map.triggerRepaint();
  }

  /**
   * Whether the dissolve programs of `roots` are compiled (the fade state is created on the way). Cold variants are
   * compiled off the frame and the caller goes in one step this time (no program links inside a frame).
   */
  _dissolveWarm(roots) {
    this._levelFades ||= new LevelDissolves();
    this._dissolveWarmth ||= new DissolveWarmth();
    const cold = this._dissolveWarmth.cold(roots);
    if (!cold.size) return true;
    const frame = this.sharedFrame;
    this._dissolveWarmth.warmUp(cold, items => {
      const group = new THREE.Group();
      for (const item of items) { const mesh = new THREE.Mesh(item.geometry, item.material); mesh.receiveShadow = item.receiveShadow; group.add(mesh); }
      return group;
    }, group => frame.compileAsync ? frame.compileAsync(group) : Promise.resolve());
    return false;
  }

  /**
   * Lane P4 (#330, `?landmarkArrive=0` restores the one-frame arrival): a model's first appearance dissolves in over
   * LEVEL_DISSOLVE_MS, a level dissolve with no outgoing level; it joins the batch at the end. False: drawn at once.
   */
  _startArrivalDissolve(entry) {
    if (!this.sharedFrame || !entry.holder?.visible) return false;
    if (this._arriveOn === undefined) this._arriveOn = landmarkArriveFlag();
    if (!this._arriveOn || !this._dissolveWarm([entry.imported])) return false;
    // Lane P5 (#332): the building it replaces stays until the dissolve ends (`?landmarkHold=0`: it leaves at once).
    if (this._holdOn === undefined) this._holdOn = landmarkHoldFlag();
    entry.arriving = this._holdOn;
    // Lane popin-colour (`?landmarkYield=0`: hold, then cut): the held building yields where the landmark draws.
    if (this._yieldOn === undefined) this._yieldOn = landmarkYieldFlag();
    const yielding = this._holdOn && this._yieldOn ? this.onArrivalYield?.(entry) ?? null : null;
    this._levelFades.start(entry, entry.imported, NO_LEVEL, () => {
      const held = entry.arriving; entry.arriving = false;
      if (this._entries?.includes(entry)) { this._syncBatch(entry); if (held) this._applySuppression(); this.map.triggerRepaint(); }
      // After the suppression hid it (it yielded every pixel by now): the slot goes back.
      yielding?.release();
    }, undefined, yielding ? t => yielding.set(t) : undefined);
    return true;
  }

  /**
   * Lane P3 (#328, `?landmarkDissolve=0` restores the one-step swap): a swap of a model on screen dissolves, the
   * incoming level drawing where the screen-door hash < t and the outgoing where it is >= t (engine/levelDissolve.ts),
   * over LEVEL_DISSOLVE_MS. A swap whose dissolve programs are not compiled yet goes in one step and has them compiled
   * off the frame, so no swap links a program inside a frame. False: the caller removes the outgoing level now.
   */
  _startLevelDissolve(entry, incoming, outgoing) {
    if (!this.sharedFrame || !outgoing || !entry.holder?.visible) return false;
    if (this._dissolveOn === undefined) this._dissolveOn = landmarkDissolveFlag();
    if (!this._dissolveOn) return false;
    if (!this._dissolveWarm([incoming, outgoing])) return false;
    this._levelFades.start(entry, incoming, outgoing, () => {
      entry.group.remove(outgoing);
      if (outgoing && entry.imported !== outgoing && !entry.spec.sharedModel && this._nearBatchOn()) {
        outgoing.traverse?.(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
      }
      if (this._entries?.includes(entry)) { this._syncBatch(entry); this.map.triggerRepaint(); }
      this._giveBackSpare(entry, outgoing);
    });
    return true;
  }

  /**
   * On a touch device the level a model just left is freed instead of kept for the way back: seven office-size
   * buildings 400 to 750 m off held 90 MB of full-size facade images nobody could see (2026-12-26, landmarkResidency.ts
   * keepSpareLevels). Coming near again loads the file from the browser's cache. Shared-mesh clones own nothing to free.
   */
  _giveBackSpare(entry, outgoing) {
    if (this._keepSpares ??= keepSpareLevels(window.location?.search ?? '', !!window.matchMedia?.('(pointer: coarse)')?.matches)) return;
    if (entry.spare === outgoing && entry.imported !== outgoing && !entry.spec.sharedModel) this._disposeSpare(entry);
  }

  /**
   * Shared frame: the drawn level casts its shadow through one merged,
   * position-only stand-in (rendererShared/shadowStandIns.ts) instead of a draw
   * per mesh. Built once per level and kept with it (a spare level keeps its
   * own). Shared-mesh clones and street chunks (whose pands are lifted in
   * place) keep casting per mesh.
   */
  _attachShadowStandIn(entry) {
    if (entry.standIn) { entry.holder.remove(entry.standIn.object); entry.standIn = null; }
    if (!this.sharedFrame || this.sharedFrame.shadowStandIns === false || entry.spec.sharedModel || entry.spec.chunkPands) return;
    // lod2 is one mesh already (and in the batch, the batch casts): a stand-in would save nothing.
    if (entry.level === 'lod2') return;
    const imported = entry.imported;
    // Welded in the worker pool: until it arrives the level's meshes cast their own (same) shadow.
    // Desktop-perf 2026-11-27: a level welded before (given back and streamed in again) takes its kept weld at once.
    const store = pageStandInCache();
    const standIn = shadowStandInFor(THREE, imported, existingWorkerPool(), () => {
      if (this._removed || entry.imported !== imported || !this._entries?.includes(entry)) return;
      this._attachShadowStandIn(entry);
      this.map.triggerRepaint();
    }, store ? { store, key: `${entry.spec.id}|${entry.level}` } : null);
    if (!standIn) return;
    standIn.object.matrix.multiplyMatrices(entry.group.matrix, imported.matrix);
    standIn.object.matrixWorldNeedsUpdate = true;
    this.sharedFrame?.compileAsync?.(standIn.object);
    entry.holder.add(standIn.object);
    entry.standIn = standIn;
    if (this.shown?.has(entry.spec.id) && (entry.nearBatched || (this._nearBatchOn() && !this._levelFades?.has(entry)))) {
      this._syncBatch(entry);
      this.sharedFrame?.invalidateShadows?.();
    }
  }

  /** After a context restore: stand-in buffers were freed from the CPU on upload, so build them again from their sources. */
  _rebuildShadowStandIns() {
    for (const entry of this._entries || []) {
      for (const level of [entry.imported, entry.spare]) {
        const standIn = level?.userData.shadowStandIn;
        if (standIn) disposeShadowStandIn(standIn, true);
        if (level) { delete level.userData.shadowStandIn; delete level.userData[SHADOW_STAND_IN_PENDING]; }
      }
      entry.standIn = null;
      if (this.sharedFrame) this.sharedFrame.constructor.setShadows(entry.group, true, true);
      this._attachShadowStandIn(entry);
    }
  }

  _disposeSpare(entry) {
    if (entry.spare) {
      if (entry.chunkPands?.level === entry.spare) entry.chunkPands = null;
      if (entry.chunkPandsLod2?.level === entry.spare) entry.chunkPandsLod2 = null;
      this._disposeResources(entry.spare);
      entry.spare = null;
    }
  }

  /** What is actually on screen, for tests and for the demo readout. */
  describe() {
    return (this._entries || []).map(entry => ({
      id: entry.spec.id,
      name: entry.spec.name,
      placement: entry.placement,
      level: entry.level,
      attribution: entry.spec.attribution,
    }));
  }
}
