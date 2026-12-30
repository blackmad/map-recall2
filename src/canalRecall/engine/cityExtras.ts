// The city's other 3D participants under `?engine=own`: signature landmarks,
// inventory trees, detailed (photogrammetry) buildings, pyramidal roofs and the
// ARTIS animals. They are the same legacy classes vector-map.js builds
// (signature-landmarks-source.js, inventory-trees-source.js,
// detailed-buildings-source.js, pyramidal-roofs-source.js, artis-animals.js), handed the engine's
// MapLibre-shaped CameraMap and the shared frame instead of a map, so they draw
// in the one three.js frame. The wiring mirrors vector-map.js:
//
//  - landmarks start suspended and resume when the start flight lands
//    (introFlat 0), like the streamed city; the residency budget is the
//    landmarks' own (landmarks/landmarkResidency.ts, read in the constructor);
//  - a shown model hides the streamed prisms it replaces (`setHidden('signature')`,
//    vector-map.js _refreshColoredBuildingFilter) and cuts host wall openings;
//  - picking asks the landmarks first and keeps the nearer surface
//    (vector-map.js inspectBuilding);
//  - detailed buildings, when on, replace the landmarks (vector-map.js
//    _syncDetailedBuildingLayers); off by default as in vector-map.js.

import type { Look, Vec2 } from '../deliveryScene/look';
import { DeliveryLayer, type DeliveryScene } from './deliveryLayer';
import { MarketLayer, marketsFlag } from './marketLayer';
import { TerraceLayer, terraceLayerFlag } from './terraceLayer';
import { FlagLayer, flagMastsOn } from './flagLayer';
import { TurbineLayer, windTurbinesOn } from './turbineLayer';
import { StreetIconLayer, cityLettersOn, cruiseMooringsOn, fishStallsOn, harbourCranesOn, lizardsOn, playPlacesOn, rentalSloopsOn } from './streetIconLayer';
import { ParkedBikeLayer, parkedBikesOn } from './parkedBikeLayer';
import { CityLifeLayer, cityLifeParts } from './cityLifeLayer';
import { FRONT_GREENS, FRONT_LEAVES, HANGING_LIGHTS, PARKED_CARS, ROAD_COVERS, STREET_BINS, STREET_POSTS, StreetLifeLayer, frontGreensOn, frontLeavesOn, hangingLightsOn, parkedCarsOn, roadCoversOn, streetBinsOn, streetPostsOn } from './streetLifeLayer';
import { PlantingLayer, plantingOn } from './plantingLayer';
import { chunkFrontsOn } from '../ownGround/chunkBases';
import { toLocal } from '../ownMap/frame';
import { segmentsOf, tilesPublishEnabled } from '../segmentedGrouping';

const W = () => globalThis as any;

/** Minimum interval between landmark ground re-bases (ms). */
export const LANDMARK_REBASE_MS = 1500;

export interface CityExtrasHost {
  readonly cameraMap: any;
  readonly sharedFrame: any;
  readonly mercator: unknown;
  extractPath(): string;
  threeBuildings(): any;
  completeCity(): any;
  measuredColoursOnly(): boolean;
  trees3d: boolean;
  /** The rider (lng/lat, the camera subject) or null: street furniture draws round it, not the led view centre. */
  rider?(): [number, number] | null;
  repaint(): void;
  /** A model landed or a detailed tile set got ready: re-apply the card's landmark. */
  relight(): void;
  fail(what: string, error: unknown): void;
}

export interface ScreenHit { depth: number; [k: string]: unknown }

export class CityExtras {
  signature: any = null;
  trees: any = null;
  detailed: any = null;
  roofs: any = null;
  artis: any = null;
  /** Street furniture from the open registers (street-furniture-source.js, lane #170). */
  furniture: any = null;
  /** The street markets' stalls (marketLayer.ts); on by default at every hour, `?markets=0` off (MARKETS_DEFAULT). */
  markets: MarketLayer | null = null;
  /** Café and restaurant terraces from the horeca permits (terraceLayer.ts); only under `?terraces=1` (TERRACES=0 kills it). */
  terraces: TerraceLayer | null = null;
  /** Free-standing flag masts from OSM, their flags waving (flagLayer.ts); `?flagMasts=0` never builds it. */
  flags: FlagLayer | null = null;
  /** The wind turbines, their rotors turning (turbineLayer.ts); `?windTurbines=0` never builds it. */
  turbines: TurbineLayer | null = null;
  /** The harbour cranes, herring stalls, cruise moorings, playgrounds and farms (streetIconLayer.ts); `?harbourCranes=0`, `?fishStalls=0`, `?cruiseMoorings=0`, `?playPlaces=0`. */
  icons: StreetIconLayer | null = null;
  /** The bikes in the city's racks (parkedBikeLayer.ts); `?parkedBikes=0` never builds it. */
  bikes: ParkedBikeLayer | null = null;
  /** Borrowed free models: scanned statues, and on computers clutter on decks and quays, birds (cityLifeLayer.ts). */
  cityLife: CityLifeLayer | null = null;
  /** Cars in the real parking bays, plants and benches along the fronts, posts along the kerbs, waste bins (streetLifeLayer.ts); the cars only with `?parkedCars=1`, the rest unless `?frontGreens=0` or `?frontLeaves=0`. */
  streetLife: StreetLifeLayer[] = [];
  /** Shrubs, flower beds and hedges from the city's green register (plantingLayer.ts); `?planting=0` never builds it. */
  planting: PlantingLayer | null = null;
  /** The delivery shift's stall and customer (deliveryLayer.ts), made the first time a shift places one. */
  delivery: DeliveryLayer | null = null;
  /** What really stands round the bike there (deliveryScene/look.ts); null while the houses are not drawn yet. */
  lookFrom(at: [number, number], heading: Vec2): Look | null { return this.delivery?.lookFrom(at, heading, this.host.sharedFrame) ?? null; }
  setDeliveryScene(scene: DeliveryScene | null): void {
    if (!this.delivery) {
      if (!scene || !W().CanalRecallThree?.THREE) return;
      this.delivery = new DeliveryLayer(this.host.cameraMap, this.host.mercator, { sharedFrame: this.host.sharedFrame });
      const ground: any = this.hookedGround ?? this.hookingGround;
      if (ground) this.delivery.setGroundBase((lngLat) => ground.surfaceBase?.(lngLat) ?? ground.pointBase(lngLat));
    }
    this.delivery.set(scene);
  }
  /** What the customer at the door does now (deliveryScene/door.ts); `from` is where the bag leaves the bike. */
  actDelivery(stage: import('../deliveryScene/door').DoorStage, from: { lng: number; lat: number } | null = null): { lng: number; lat: number } | null { return this.delivery?.act(stage, from) ?? null; }
  private roofFeatures: any[] = [];
  /** KIT_HIDE_IDS as strings, built once per list (it was rebuilt on every tile flush). */
  private kitIds: { of: readonly unknown[]; ids: Set<string> } | null = null;
  private readonly tilesPublish = tilesPublishEnabled();
  private readonly unkittedTiles = new WeakMap<readonly any[], { ids: Set<string>; list: any[] }>();
  private unkitted(tile: readonly any[], ids: Set<string>, keep: (f: any) => boolean): any[] {
    const held = this.unkittedTiles.get(tile);
    if (held && held.ids === ids) return held.list;
    const list = tile.filter(keep);
    this.unkittedTiles.set(tile, { ids, list });
    return list;
  }
  private treesVisible = false;
  private detailedVisible = false;
  private bagCovers: unknown = null;
  /** covers.json once loaded under ?bagTiles=1 (vector-map.js `_bagCovers`), else null. */
  get covers(): unknown { return this.bagCovers; }
  private hookedGround: unknown = null;
  private hookingGround: unknown = null;
  private hookStep = 0;

  constructor(private readonly host: CityExtrasHost) {}

  start(): void {
    const h = this.host;
    // Detailed buildings find the frame on `map._canalSharedFrame` (no options argument).
    h.cameraMap._canalSharedFrame = h.sharedFrame;
    const detailed = W().CanalRecallDetailed3D;
    if (detailed?.DetailedBuildings) {
      try {
        this.detailed = new detailed.DetailedBuildings(h.cameraMap, h.mercator, () => { this.syncEnabled(); h.relight(); });
        this.detailed.onLandmarkHighlighted = () => h.relight();
      } catch (error) { h.fail('detailed buildings', error); }
    }
    const signature = W().CanalRecallSignature3D;
    const lib = W().CanalRecallSignatureLandmarks;
    const models = lib?.GAME_BUILDING_MODELS || lib?.MANUAL_LANDMARKS;
    if (signature?.SignatureLandmarks && models) {
      try {
        this.signature = new signature.SignatureLandmarks(h.cameraMap, h.mercator, {
          camera: h.cameraMap.api,
          sharedFrame: h.sharedFrame,
          models,
          streetChunks: true,
          buildingTypes: true,
          loadVisibleOnly: true,
          suspended: true,
          // The streamed city always draws here (no basemap extrusion to bias against).
          depthBiasEnabled: false,
          manageBasemapFilter: false,
          onSuppressionChanged: () => this.refreshSuppression(),
          onHostWallOpeningsChanged: () => this.syncHostWallOpenings(),
          canShowModel: (spec: any) => !spec.hostWallOpenings?.length
            || (this.hostOpeningsActive() && !!h.threeBuildings()?.hostWallOpeningsVisible?.(spec.hostWallOpenings)),
          onModelShown: (spec: any, _placement: unknown, lit?: boolean) => { if (!lit || spec?.hostWallOpenings?.length) this.syncHostWallOpenings(); if (!lit) h.relight(); },
        });
      } catch (error) { h.fail('signature landmarks', error); }
      if (this.signature) this.signature.onArrivalYield = (entry: any) => this.arrivalYield(entry);
    }
    const artis = W().CanalRecallArtisAnimals;
    if (artis?.ArtisAnimals) {
      try { this.artis = new artis.ArtisAnimals(h.cameraMap, h.mercator, h.extractPath(), { sharedFrame: h.sharedFrame, camera: h.cameraMap.api }); } catch (error) { h.fail('artis', error); }
    }
    const trees = W().CanalRecallInventoryTrees;
    if (trees?.InventoryTrees && h.trees3d) {
      try {
        this.trees = new trees.InventoryTrees(h.cameraMap, h.mercator, () => {}, { sharedFrame: h.sharedFrame });
        this.trees.setEnabled(this.treesVisible);
        this.trees.load(h.extractPath());
      } catch (error) { h.fail('trees', error); }
    }
    const furniture = W().CanalRecallStreetFurniture;
    if (furniture?.StreetFurniture) {
      try {
        this.furniture = new furniture.StreetFurniture(h.cameraMap, h.mercator, { sharedFrame: h.sharedFrame, camera: h.cameraMap.api, rider: h.rider ? () => h.rider!() : undefined });
        W().__canalStreetFurniture = this.furniture;
        this.furniture.load(h.extractPath());
      } catch (error) { h.fail('street furniture', error); }
    }
    // Markets and terraces build on the shared three.js bundle; without it (tests, a failed load) they are
    // absent like the other extras, not a thrown error. Terraces are default-on since 2026-12-11.
    const three = !!W().CanalRecallThree?.THREE;
    if (marketsFlag() && three) {
      try {
        this.markets = new MarketLayer(h.cameraMap, h.mercator, { sharedFrame: h.sharedFrame, rider: h.rider ? () => h.rider!() : undefined });
        W().__canalMarkets = this.markets;
        void this.markets.load(h.extractPath());
      } catch (error) { h.fail('markets', error); }
    }
    if (terraceLayerFlag() && three) {
      try {
        this.terraces = new TerraceLayer(h.cameraMap, h.mercator, { sharedFrame: h.sharedFrame, camera: h.cameraMap.api, rider: h.rider ? () => h.rider!() : undefined });
        W().__canalTerraces = this.terraces;
        void this.terraces.load(h.extractPath());
      } catch (error) { h.fail('terraces', error); }
    }
    if (flagMastsOn() && three) {
      try {
        this.flags = new FlagLayer(h.cameraMap, h.mercator, { sharedFrame: h.sharedFrame, camera: h.cameraMap.api, rider: h.rider ? () => h.rider!() : undefined });
        W().__canalFlags = this.flags;
        void this.flags.load(h.extractPath());
      } catch (error) { h.fail('flags', error); }
    }
    if (windTurbinesOn() && three) {
      try {
        this.turbines = new TurbineLayer(h.cameraMap, h.mercator, { sharedFrame: h.sharedFrame });
        void this.turbines.load(h.extractPath());
      } catch (error) { h.fail('wind turbines', error); }
    }
    if (parkedBikesOn() && three) {
      try {
        this.bikes = new ParkedBikeLayer(h.cameraMap, h.mercator, { sharedFrame: h.sharedFrame, rider: h.rider ? () => h.rider!() : undefined });
        W().__canalParkedBikes = this.bikes;
        void this.bikes.load(h.extractPath());
      } catch (error) { h.fail('parked bikes', error); }
    }
    if (cityLifeParts().size && three) {
      try {
        this.cityLife = new CityLifeLayer(h.cameraMap, h.mercator, { sharedFrame: h.sharedFrame, rider: h.rider ? () => h.rider!() : undefined });
        W().__canalCityLife = this.cityLife;
        void this.cityLife.load(h.extractPath());
      } catch (error) { h.fail('city life', error); }
    }
    if ((harbourCranesOn() || fishStallsOn() || playPlacesOn() || cruiseMooringsOn() || cityLettersOn() || rentalSloopsOn() || lizardsOn()) && three) {
      try {
        this.icons = new StreetIconLayer(h.cameraMap, h.mercator, { sharedFrame: h.sharedFrame, rider: h.rider ? () => h.rider!() : undefined });
        W().__canalStreetIcons = this.icons;
        this.icons.load(h.extractPath());
      } catch (error) { h.fail('street icons', error); }
    }
    if (three) for (const set of [...(parkedCarsOn() ? [PARKED_CARS] : []), ...(frontGreensOn() ? [FRONT_GREENS] : []), ...(frontLeavesOn() ? [FRONT_LEAVES] : []), ...(streetPostsOn() ? [STREET_POSTS] : []), ...(streetBinsOn() ? [STREET_BINS] : []), ...(hangingLightsOn() ? [HANGING_LIGHTS] : []), ...(roadCoversOn() ? [ROAD_COVERS] : [])]) {
      try {
        const layer = new StreetLifeLayer(set, h.cameraMap, h.mercator, { sharedFrame: h.sharedFrame, camera: h.cameraMap.api, rider: h.rider ? () => h.rider!() : undefined });
        this.streetLife.push(layer); W().__canalStreetLife = this.streetLife;
        void layer.load(h.extractPath());
      } catch (error) { h.fail(set.name, error); }
    }
    if (plantingOn() && h.trees3d && three) {
      try {
        this.planting = new PlantingLayer(h.cameraMap, h.mercator, { sharedFrame: h.sharedFrame, camera: h.cameraMap.api, rider: h.rider ? () => h.rider!() : undefined });
        W().__canalPlanting = this.planting;
        void this.planting.load(h.extractPath());
      } catch (error) { h.fail('planting', error); }
    }
    this.syncEnabled();
  }

  /**
   * Hipped/pyramidal roofs over the streamed buildings (vector-map.js _syncPyramidalRoofs): fed each tile
   * update, minus the landmark kits that draw their own cones, and hidden under shown models.
   */
  setBuildingFeatures(features: any[]): void {
    const api = W().CanalRecallPyramidalRoofs;
    if (!api?.PyramidalRoofs) return;
    try {
      if (!this.roofs) this.roofs = new api.PyramidalRoofs(this.host.cameraMap, this.host.mercator, { sharedFrame: this.host.sharedFrame });
      this.roofFeatures = features || [];
      const kit = W().CanalRecallThreeBuildings?.KIT_HIDE_IDS;
      if (kit && this.kitIds?.of !== kit) this.kitIds = { of: kit, ids: new Set(kit.map(String)) };
      const kitIds = kit ? this.kitIds!.ids : null;
      const keep = (f: any) => !kitIds!.has(String(f?.properties?.id));
      // `?tilesPublish` (segmentedGrouping.ts): filtered once per streamed tile, not once per resident building per flush.
      const segments = kitIds && this.tilesPublish ? segmentsOf(this.roofFeatures) : null;
      const roofs = !kitIds ? this.roofFeatures : segments ? ([] as any[]).concat(...segments.map(s => this.unkitted(s, kitIds, keep))) : this.roofFeatures.filter(keep);
      this.roofs.setFeatures(roofs);
      this.roofs.setHidden(this.suppressedIds());
    } catch (error) { this.host.fail('pyramidal roofs', error); }
  }

  /** ?bagTiles=1: shown models hide the pands covers.json lists (vector-map.js _signatureSuppressOsmIds). */
  async loadBagCovers(): Promise<void> {
    const runtime = W().CanalRecallBuildingTiles;
    if (!this.host.completeCity()?.usingBagTiles || !runtime?.loadBagCovers) return;
    try { this.bagCovers = await runtime.loadBagCovers('./models/covers.json'); this.refreshSuppression(); } catch (error) { this.host.fail('bag covers', error); }
  }

  /** The start flight holds what the driving view loaded; landing resumes (vector-map.js sync). */
  setSuspended(suspended: boolean): void {
    for (const s of [this.signature, this.trees, this.furniture, this.markets, this.terraces, this.flags, this.turbines, this.icons, this.bikes, this.cityLife, this.planting, ...this.streetLife]) s?.setSuspended?.(suspended);
  }

  /** Own ground: models and trees stand on the relief / decks (vector-map.js _syncOwnGroundConsumers). */
  hookGround(ground: any, staged = true): void {
    if (!ground?.ready || this.hookedGround === ground) return;
    if (this.hookingGround !== ground) { this.hookingGround = ground; this.hookStep = 0; }
    // Each consumer re-bases everything it holds when hooked (27-43 ms desktop, 74 ms iPhone 4x for the three at once,
    // the ride's first frame; lane E2 #215): staged, one consumer per call (per frame). `?stagedGroundHook=0`: all at once.
    const steps = [
      () => this.trees?.setGroundBase?.((lngLat: [number, number]) => ground.pointBase(lngLat)),
      () => this.furniture?.setGroundBase?.((lngLat: [number, number]) => ground.surfaceBase?.(lngLat) ?? ground.pointBase(lngLat)),
      () => this.markets?.setGroundBase((lngLat) => ground.surfaceBase?.(lngLat) ?? ground.pointBase(lngLat)),
      // Terraces only when the flag built them: off, the staging is exactly as before (four steps).
      ...(this.terraces ? [() => this.terraces!.setGroundBase((lngLat) => ground.surfaceBase?.(lngLat) ?? ground.pointBase(lngLat))] : []),
      ...(this.flags ? [() => this.flags!.setGroundBase((lngLat) => ground.surfaceBase?.(lngLat) ?? ground.pointBase(lngLat))] : []),
      ...(this.delivery ? [() => this.delivery!.setGroundBase((lngLat) => ground.surfaceBase?.(lngLat) ?? ground.pointBase(lngLat))] : []),
      ...(this.turbines ? [() => this.turbines!.setGroundBase((lngLat) => ground.pointBase(lngLat))] : []),
      ...(this.bikes ? [() => this.bikes!.setGroundBase((lngLat) => ground.surfaceBase?.(lngLat) ?? ground.pointBase(lngLat))] : []),
      ...(this.cityLife ? [() => this.cityLife!.setGroundBase((lngLat) => ground.surfaceBase?.(lngLat) ?? ground.pointBase(lngLat), (lngLat) => ground.waterLevelAt?.(lngLat))] : []),
      ...(this.icons ? [() => this.icons!.setGroundBase((lngLat) => ground.surfaceBase?.(lngLat) ?? ground.pointBase(lngLat), (lngLat) => ground.waterLevelAt?.(lngLat))] : []),
      ...this.streetLife.map(layer => () => layer.setGroundBase((lngLat) => ground.surfaceBase?.(lngLat) ?? ground.pointBase(lngLat))),
      ...(this.planting ? [() => this.planting!.setGroundBase((lngLat) => ground.pointBase(lngLat))] : []),
      () => this.signature?.setGroundBase?.((anchor: [number, number], halfM: number, id?: string) => (id && ground.modelBase ? ground.modelBase(id, anchor, halfM) : ground.pointBase(anchor, halfM)), (id: string) => ground.modelSlope?.(id) ?? null,
        // Street chunks stand on the street side's level, as the buildings and their live shops do (ownGround/chunkBases.ts).
        chunkFrontsOn() ? { base: (ring: [number, number][]) => ground.footprintBase(ring), foot: (lngLat: [number, number]) => ground.pointBase(lngLat) } : null,
        // The street in front of a wall, for the brick foot (landmarks/footDrape.ts).
        (lngLat: [number, number]) => ground.surfaceBase?.(lngLat) ?? ground.pointBase(lngLat),
        typeof ground.baseStamp === 'function' && typeof ground.baseChangedSince === 'function' ? {
          take: () => ground.baseStamp(),
          changed: (stamp: unknown, anchor: [number, number], radiusM: number) => {
            const [x, y] = toLocal(anchor[0], anchor[1]);
            return ground.baseChangedSince(stamp, x - radiusM, y - radiusM, x + radiusM, y + radiusM);
          },
        } : null),
    ];
    do steps[this.hookStep++](); while (!staged && this.hookStep < steps.length);
    if (this.hookStep >= steps.length) { this.hookedGround = ground; this.hookingGround = null; }
  }
  /**
   * New relief or decks arrived. Trees re-base at once (cheap: one height per tree). Other street-prop layers
   * re-base 2 layers per frame during live riding (`?sliceExtrasBases=0` runs all synchronously as before) so all ~13
   * layers never block a single frame for 31 ms. Landmarks re-base at most every LANDMARK_REBASE_MS from `tick`.
   */
  refreshGroundBases(now = performance.now()): void {
    this.trees?.refreshGroundBases?.();
    const steps: (() => void)[] = [
      ...(this.furniture ? [() => this.furniture.refreshGroundBases?.()] : []),
      ...(this.markets ? [() => this.markets!.refreshGroundBases()] : []),
      ...(this.terraces ? [() => this.terraces!.refreshGroundBases()] : []),
      ...(this.flags ? [() => this.flags!.refreshGroundBases()] : []),
      ...(this.turbines ? [() => this.turbines!.refreshGroundBases()] : []),
      ...(this.icons ? [() => this.icons!.refreshGroundBases()] : []),
      ...(this.bikes ? [() => this.bikes!.refreshGroundBases()] : []),
      ...(this.cityLife ? [() => this.cityLife!.refreshGroundBases()] : []),
      ...this.streetLife.map(layer => () => layer.refreshGroundBases()),
      ...(this.planting ? [() => this.planting!.refreshGroundBases()] : []),
      ...(this.delivery ? [() => this.delivery!.refreshGroundBases()] : []),
    ];
    const coord = W().__canalUploadCoordinator;
    const sliceOn = typeof requestAnimationFrame === 'function'
      && !/[?&]sliceExtrasBases=(0|false|off)\b/.test(W().location?.search ?? '')
      && coord && !coord.hurried?.();
    if (!sliceOn) {
      this.pendingBaseSteps.length = 0;
      for (const s of steps) s();
    } else {
      this.pendingBaseSteps = steps;
    }
    this.landmarkRebaseDue = true;
    this.tick(now);
  }
  /** Per frame: drains sliced prop-layer ground re-bases and runs a due landmark re-base once the throttle allows. */
  tick(now = performance.now()): void {
    if (this.pendingBaseSteps.length) {
      for (let k = 0; k < 2 && this.pendingBaseSteps.length; k++) this.pendingBaseSteps.shift()!();
      if (this.pendingBaseSteps.length) this.host.repaint();
    }
    this.markets?.update();
    if (!this.landmarkRebaseDue || now - this.landmarkRebasedAt < LANDMARK_REBASE_MS) return;
    this.landmarkRebaseDue = false;
    this.landmarkRebasedAt = now;
    this.signature?.refreshGroundBases?.();
    this.landmarkRebases++;
  }
  private pendingBaseSteps: (() => void)[] = [];
  private landmarkRebaseDue = false;
  private landmarkRebasedAt = -Infinity;
  /** Landmark re-bases run (perf probe). */
  landmarkRebases = 0;

  setTreesVisible(visible: boolean): void {
    this.treesVisible = !!visible;
    this.trees?.setEnabled(this.treesVisible);
    this.host.repaint();
  }
  setDetailedVisible(visible: boolean): void {
    this.detailedVisible = !!visible;
    this.syncEnabled();
  }
  setTheme(theme: string): void { this.trees?.setTheme?.(theme); }

  /** Detailed buildings replace the landmarks; measured-colours mode shows neither (vector-map.js 2169–2188). */
  syncEnabled(): void {
    const measured = this.host.measuredColoursOnly();
    this.detailed?.setEnabled(this.detailedVisible && !measured);
    const detailed = this.detailedActive();
    this.signature?.setEnabled(!detailed && !measured);
    this.refreshSuppression();
    this.host.repaint();
  }
  detailedActive(): boolean { return !this.host.measuredColoursOnly() && !!(this.detailedVisible && this.detailed?.ready); }

  private hostOpeningsActive(): boolean {
    return !!this.host.threeBuildings()?.setHostWallOpenings && !this.host.measuredColoursOnly();
  }
  syncHostWallOpenings(): void {
    const tb = this.host.threeBuildings();
    if (!tb?.setHostWallOpenings) return;
    tb.setHostWallOpenings(this.hostOpeningsActive() ? this.signature?.shownHostWallOpenings?.() || [] : []);
  }

  /** The streamed prisms a shown model replaces. */
  suppressedIds(): string[] {
    const s = this.signature;
    if (!s || this.host.measuredColoursOnly()) return [];
    const tiles = W().CanalRecallBuildingTiles;
    const ids = this.bagCovers && tiles?.hiddenIdsFor && s.shownSuppressModels
      ? tiles.hiddenIdsFor(this.bagCovers, s.shownSuppressModels())
      : s.shownSuppressOsmIds?.() || [];
    return [...new Set<string>(ids)];
  }
  /**
   * Lane popin-colour (`?landmarkYield`, levelDissolve.ts): while one landmark dissolves in, the prisms it replaces (the
   * ids suppressedIds gives that model) discard where it draws, instead of staying solid and going in one frame at the
   * end. Null keeps the hold-then-cut.
   */
  arrivalYield(entry: any): { set(t: number): void; release(): void } | null {
    const s = this.signature, tb = this.host.threeBuildings() as any;
    if (!s || !entry?.spec || this.host.measuredColoursOnly() || !s.enabled || !s.suppressing || typeof tb?.beginYield !== 'function') return null;
    const tiles = W().CanalRecallBuildingTiles, spec = entry.spec;
    const ids: string[] = this.bagCovers && tiles?.hiddenIdsFor
      ? tiles.hiddenIdsFor(this.bagCovers, [{ id: spec.id, suppressOsmIds: [...(spec.suppressOsmIds ?? [])] }])
      : [...(spec.suppressOsmIds ?? [])];
    return ids.length ? tb.beginYield(new Set<string>(ids)) : null;
  }
  refreshSuppression(): void {
    this.syncHostWallOpenings();
    const hide = this.suppressedIds();
    this.host.threeBuildings()?.setHidden?.('signature', hide);
    if (this.icons) this.host.threeBuildings()?.setHidden?.('street-icons', this.icons.hiddenPands());
    this.roofs?.setHidden?.(hide);
    this.host.repaint();
  }

  /** The card's landmark on the models / detailed tiles; true when a model lights it (no marker hull needed). */
  setActiveLandmark(landmark: any): { modelLit: boolean; detailed: boolean } {
    const detailed = this.detailedActive();
    this.detailed?.setActiveLandmark(detailed ? landmark : null);
    this.signature?.setActiveLandmark(detailed ? null : landmark);
    const modelLit = !detailed && !!(landmark && this.signature?.highlights?.(landmark));
    return { modelLit, detailed };
  }

  /** The nearer of a landmark model's surface and `generic` under the pixel. */
  pick(x: number, y: number, width: number, height: number, generic: ScreenHit | null): ScreenHit | null {
    const hit = this.signature?.inspectAtScreen?.(x, y, width, height) as ScreenHit | null | undefined;
    return hit && (!generic || hit.depth < generic.depth) ? hit : generic;
  }
}
