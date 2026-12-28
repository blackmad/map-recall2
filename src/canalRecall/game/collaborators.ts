// The legacy canvas objects a runtime subsystem talks to, described by the
// surface it actually uses rather than by their whole implementations. These
// are structural: `camera.js`, `renderer.js`, `osm-loader.js` and
// `vector-map.js` stay untyped JavaScript, and satisfying these interfaces is
// what makes the typed subsystems safe to install onto them.

import type { StreetLabelPlacement } from '../labels/labelFade';
import type { LandmarkCardLayout, PostcardLayout } from '../noticeCards';
import type { BuildingHit, LandmarkNotice, WorldPoint } from './worldTypes';
import type { StreetLabelAnchor } from './streetLabelCandidates';
import type { RoadSpatialIndex } from '../routing/roadSurface';

export interface Camera {
  worldToScreen(worldX: number, worldY: number): WorldPoint;
  zoom: number;
  /** How far the player has dragged the view off the vehicle. */
  panX: number;
  panY: number;
  minZoom: number;
  maxZoom: number;
  pan(deltaX: number, deltaY: number): void;
  resetPan(): void;
  followPosition(target: { x: number; y: number; angle: number }): { x: number; y: number };
  followRotation(target: { angle: number }): number;
  /** True while the view is dragged off the vehicle. */
  detached: boolean;
  /** View centre in world px. The intro flight drives these directly. */
  x: number;
  y: number;
  rotation: number;
  northUp: boolean;
  holdHeading: boolean;
  bearingOffset: number;
  /** The view turns by its own rule (a phone's view from above), so a rider's twist would show nothing. */
  readonly turnsItself?: boolean;
  viewMode: string;
  reducedMotion: boolean;
  /** 1 while the start-of-ride overview is up, easing to 0 as it lands; the
   *  map flattens its tilt by this much. */
  introOverview?: number;
  /** Chase only: how far the camera has moved in while riding (drive/chaseCloseness.ts), 0..1. */
  closeness?: number;
}

/** What the street-follow pad draws (hud.js drawStreetPad). */
export type StreetPadView = {
  queuedTurn: number;
  /** Waiting for the first press of the ride. */
  parked: boolean;
  /** Where the queued turn will be taken (world px), for the map chevron. */
  turnMarker?: { x: number; y: number; heading: number; side: number } | null;
  turning: boolean;
  awaitingChoice: boolean;
  buttons: { left: boolean; right: boolean; back: boolean };
};

export interface InputManager {
  readonly isMobile: boolean;
  /** True while the one-line "hold here to drive" nudge is still showing. */
  readonly showTouchHint: boolean;
  /** The held thumbstick for drawing, or null when idle. */
  readonly stickView: import('../touchControls.ts').StickView | null;
  /** The street-follow pad's buttons held right now. */
  readonly streetButtons: { left: boolean; right: boolean; back: boolean };
  /** The stick's activation zone, or null on a pointer device. */
  readonly dpad: import('../touchControls.ts').DpadLayout | null;
  /** True once for the frame in which a key went down — the edge, not the
   *  level, so holding `1` does not answer every question in a row. */
  wasPressed(code: string): boolean;
  setViewport(viewport: import('../viewport.ts').Viewport): void;
  /** Lays the pad out again: something it stands clear of has changed (`viewport.cardHeight`). */
  layoutPad(): void;
  /** A tap on the map restarts a finished route; while driving it must not. */
  setTapRestartEnabled(enabled: boolean): void;
  /** Any key edge, a touch on the canvas, or a held stick this frame. */
  readonly anyInput: boolean;
}

/** One road segment of the loaded network, as `osm-loader.js` produces it. */
export interface RoadSegment {
  points: WorldPoint[];
  name?: string;
  type?: string;
  /** Physically separated cycle track beside this carriageway. */
  separatedCycleTrack?: boolean;
  /** Real-world bike ban on a still-playable corridor. */
  bicycleRestricted?: boolean;
  /** OSM bicycle tag when restricted. */
  bicycle?: string;
}

/** What the network knows about a name, beyond its geometry. */
export interface FeatureMeta {
  name?: string;
  type?: string;
  cityId?: string;
  /** Stable extract centre `[lat, lng]` when available. */
  center?: [number, number];
  ref?: string;
  mode?: string;
  color?: string | null;
}

export interface OsmLoader {
  /** World-space origin of the current route's projection. `_lastCenterLat` is
   *  `undefined` until a network has been loaded, which is the signal that no
   *  world-to-lat/lon conversion is possible yet. */
  _lastOffsetX: number;
  _lastOffsetY: number;
  _lastCenterLat?: number;
  _lastCenterLng?: number;
  featureMeta?: Map<string, FeatureMeta>;
  /** Sidecar from `CanalRecallTransit.adaptTransitNetwork` when travelMode is transit. */
  transitLoad?: import('../transit/segments').TransitPlayLoad | null;
  /** Hub graph from Phase E transfer extract, when published. */
  transitTransfers?: import('../transit/transfers').TransitTransfers | null;
  /**
   * Project a lat/lng and snap it to the nearest loaded road point. Pass
   * `false` for `maxSnapDist` to mean "no limit" — the landmark pass wants a
   * position for every landmark, not only for ones standing on a road.
   */
  latLngToGamePoint(
    lat: number,
    lng: number,
    centerLat: number,
    centerLng: number,
    segments: RoadSegment[],
    maxSnapDist?: number | false,
  ): (WorldPoint & { snapDistance: number }) | null;
}

/** The nearest mapped way to a point, with enough identity to anchor a
 *  question to the exact stretch that was driven. */
export interface NearestRoad {
  angle: number;
  segIdx: number;
  ptIdx: number;
  /** Distance from the query point to the centreline, world px. */
  dist?: number;
  /** The way's half width, world px. */
  width?: number;
}

export interface Track {
  /** Street-name anchors along the network, in draw order. */
  labels?: StreetLabelAnchor[];
  segments: RoadSegment[];
  /** Every way within street following's reach of a point, named. */
  getRoadContacts?(x: number, y: number): import('../streetFollow').FollowContact[];
  /** The surface spatial index over `segments` (road-network.js). */
  roadIndex?: RoadSpatialIndex | null;
  startPoint: WorldPoint;
  finishPoint: WorldPoint;
  /** Free Ride: no START tag among the street labels. */
  hideStartTag?: boolean;
  /** The START tag's run is over: the rider is ~50 m on or a question was asked (StartTagLatch, d18eca). */
  startTagGone?: boolean;
  /** Set per frame by the presentation: the START pill's centre y, kept off the vehicle (vehicleScreenBox.ts). */
  placeStartTag?: ((centreX: number, defaultCentreY: number, pill: { width: number; height: number }) => number) | null;
  /** The name of the way under a point, or '' where nothing is mapped. */
  /** Prefer `preferredAngle` at junctions so the cross street is not named. */
  getRoadName(x: number, y: number, preferredAngle?: number | null): string;
  getNearestRoad(x: number, y: number, preferredAngle?: number | null): NearestRoad | null;
  /** Closest centreline carrying an already-settled quiz name. */
  getNearestRoadForName(x: number, y: number, name: string): NearestRoad | null;
  getDistanceToFinish(x: number, y: number): number;
  /**
   * `isKnown` decides per label *and per place*, not per name: knowing the
   * Overtoom at the Vondelpark must not write it across the Kinkerbuurt end
   * that has never been asked. `withheld` is the name currently under question,
   * which the map must never answer.
   */
  drawLabels(
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    isKnown: (text: string, x: number, y: number) => boolean,
    withheld: string,
    player: WorldPoint | null,
    /** Anchors that could pass the reach box and `isKnown`, in label order. */
    candidatesFor?: (labels: StreetLabelAnchor[] | undefined, cx: number, cy: number, reach: number) => readonly StreetLabelAnchor[],
    /** The text printed for a raw way name (a bridge's official spelling);
     *  every test above still runs on the raw name. */
    shownText?: (text: string) => string,
    /** True when a building hides the label's anchor from the camera (labels/streetLabelOcclusion.ts). */
    hiddenBy?: ((label: StreetLabelAnchor, ends?: readonly WorldPoint[]) => boolean) | null,
    /** Fade, placement hysteresis and on-screen angle per name (labels/labelFade.ts, #122). */
    placement?: StreetLabelPlacement | null,
  ): void;
}

export interface ParticleSystem {
  update(dt: number): void;
  emit(x: number, y: number, vx: number, vy: number, kind?: string): void;
  addSkidMark(x: number, y: number, alpha?: number): void;
}

export interface LoadingScreen {
  /** `quip`: the SimCity-style line under the bar (loadQuips.ts), with its fade. */
  draw(ctx: CanvasRenderingContext2D, message: string, progress: number, quip?: { text: string; alpha: number } | null): void;
}

/** The canvas HUD. Everything here draws; nothing here decides. */
export interface Hud {
  /** Pointer in canvas coordinates; desktop-only hover details read it. */
  hoverPoint?: { x: number; y: number } | null;
  setTime(seconds: number): void;
  formatTime(seconds: number): string;
  /** Speed and odometer as one string; drawn on the plaque's second line. */
  tripText(speed: number, distancePx: number): string;
  /** This frame's HUD geometry, from the typed layout module. */
  setLayout(layout: import('../hudLayout.ts').HudLayout): void;
  /** One paper card: fill, hairline and shadow, drawn the same way everywhere. */
  paperCard(
    ctx: CanvasRenderingContext2D,
    rect: import('../hudLayout.ts').Rect,
    options?: { solid?: boolean; radius?: number },
  ): void;
  /** The single left-hand plaque: street, neighbourhood + trip, score, feedback. */
  drawPlaque(ctx: CanvasRenderingContext2D, plaque: {
    routeName?: string; neighborhood?: string; answerHidden?: boolean;
    correct?: number; attempts?: number; points?: number; streak?: number; gamey?: boolean;
    trip?: string; feedback?: string;
    /** Real-world bike ban on this corridor (no street name). */
    restrictionNote?: string;
    /** Drawn inside the plaque when the layout sets `destinationInRecall`. */
    destination?: { name: string; distancePx: number; arrowAngle: number | null; distanceText?: string | null } | null;
    /** Replaces the score line (Free Ride has no score). */
    tally?: string | null;
    /** Ms since a right answer screwed this street's sign on (enamelSign.ts), or null at rest. */
    signRevealMs?: number | null;
  }): void;
  /** km → text for the destination readout (rideDistance.ts formatRideDistance, set by the presentation runtime). */
  formatKm?: (km: number) => string;
  /** Metres or km left, as the destination readout prints it. */
  _destinationDistance?(distancePx: number): string;
  /** Destination card; the finish arrow draws inside it when `arrowAngle` is set. */
  drawDestination(
    ctx: CanvasRenderingContext2D, name: string, distancePx: number,
    expectedNovelty?: number | null, arrowAngle?: number | null,
    /** Replaces the distance (the delivery round shows the bag's warmth instead). */
    distanceText?: string | null,
  ): void;
  /** Screen-space heading to the finish, or null when already there. */
  finishDirection(
    playerX: number, playerY: number, finishX: number, finishY: number, camera: Camera,
  ): number | null;
  /** Always-on north rose that tracks camera rotation. */
  drawCompass(ctx: CanvasRenderingContext2D, camera: Camera): void;
  drawCityOverview(ctx: CanvasRenderingContext2D, game: unknown): void;
  /** Every card drawn this frame and the last (canvas px), so map labels keep clear of them. */
  frameCards?: Array<{ x: number; y: number; width: number; height: number }>;
  cardRects?(): Array<{ x: number; y: number; width: number; height: number }>;
  beginFrame?(): void;
  noteCard?(rect: { x: number; y: number; width: number; height: number }): void;
  drawTouchHint(ctx: CanvasRenderingContext2D, controlMode: string, parked?: boolean): void;
  drawStick(ctx: CanvasRenderingContext2D, view: import('../touchControls.ts').StickView | null): void;
  drawStreetPad(ctx: CanvasRenderingContext2D, view: StreetPadView | null): void;
  /** A chevron on the map where a queued turn will be taken. */
  drawTurnMarker(ctx: CanvasRenderingContext2D, point: { x: number; y: number }, screenAngle: number): void;
}

export interface Renderer {
  drawLandmarkCard(
    ctx: CanvasRenderingContext2D,
    card: LandmarkCardLayout,
    x: number,
    y: number,
    image: CanvasImageSource | null,
  ): void;
  drawPostcard(
    ctx: CanvasRenderingContext2D,
    card: PostcardLayout,
    x: number,
    y: number,
    image: CanvasImageSource | null,
  ): void;
  drawTrack(camera: Camera, track: Track): void;
  drawQuestionFeature(
    camera: Camera, track: Track, featureName: string,
    segmentIndex: number, pointIndex: number, time: number,
  ): void;
  drawSkidMarks(particles: ParticleSystem, camera: Camera): void;
  drawParticles(particles: ParticleSystem, camera: Camera): void;
}

export interface VectorMap {
  ready?: boolean;
  /** Point building/tile fetches at the active city's extract root. */
  setExtractRoot?(path: string): void;
  sync(camera: Camera, loader: OsmLoader, canvas: HTMLCanvasElement): void;
  /** The highlighted landmark's anchor and roof height (look/highlightMarker.ts `target`), for the chase sightline. */
  highlightTarget?(): { lngLat: [number, number]; heightM: number } | null;
  /** Chase-view pitch lift and forward lead toward a tall landmark (game/landmarkSightline.ts, ride review J3). */
  setLandmarkView?(view: { pitchDeg: number; leadM: number }): void;
  /** The first-person view is drawn this frame (engine/ownWorldView.ts). */
  fpsActive?(): boolean;
  /** A player zoom inside the first-person view: the lens changes (bounded) and the view stays first-person. */
  fpsZoomBy?(zoomRatio: number): number;
  /** A drag inside the first-person view turns the head (bounded); release eases it back. */
  fpsLookBy?(dxPx: number, dyPx: number): unknown;
  fpsLookRelease?(): void;
  setPlayerBike(player: unknown, loader: OsmLoader, visible: boolean, zoomScale?: number): void;
  setFerryTerminals?(track: Track, loader: OsmLoader): void;
  setPlayerFerry?(player: unknown, loader: OsmLoader, visible: boolean, zoomScale?: number): void;
  isPlayerFerryReady?(): boolean;
  setPlayerBoat(player: unknown, loader: OsmLoader, visible: boolean, zoomScale?: number): void;
  setPlayerTransit?(player: unknown, loader: OsmLoader, visible: boolean, underground?: boolean, zoomScale?: number): void;
  /** CSS-pixel box of the drawn chase mesh of this kind, or null when it is not on screen. */
  playerScreenBox?(kind: 'bike' | 'boat' | 'ferry' | 'transit'): import('./vehicleScreenBox').ScreenBox | null;
  isPlayerBikeReady(): boolean;
  isPlayerBoatReady(): boolean;
  isPlayerTransitReady?(): boolean;
  setRoute(routePath: readonly WorldPoint[] | null, loader: OsmLoader, visible: boolean): void;
  /** The painted arrow before the next crossing (roadArrow.ts), or null. */
  setRoadArrow?(view: import('../roadArrow').RoadArrowView | null, loader: OsmLoader): void;
  setStreetHighlights(
    track: Track, loader: OsmLoader, learnedNames: Set<string>,
    activeName: string, activeSegmentIndex: number,
    /** The route line, when shown: the highlight follows its same-name way. */
    routePath?: readonly WorldPoint[] | null,
    /** False in Free Ride: the track's finishPoint is plumbing and must not draw the destination disc. */
    showDestination?: boolean,
  ): void;
  /** Paint the just-answered street's name on the road; null clears it. */
  setAnsweredStreetName?(track: Track, loader: OsmLoader, stamp: { name: string; segmentIndex: number; correct: boolean } | null, rider?: Readonly<{ x: number; y: number; angle: number }>): void;
  /** The own ground drapes the route and question highlight; the canvas must not draw flat copies. */
  ownGroundDrapesOverlays?(): boolean;
  isWater(x: number, y: number, loader: OsmLoader): boolean;
  /** A world point inside a resident building footprint (own engine only). */
  isFootprint?(x: number, y: number, loader: OsmLoader): boolean;
  /** A nearer building hides this pin's place from the eye (own engine; game/fpsPinCull.ts). Null: not known yet. */
  pinSightBlocked?(key: string, x: number, y: number, loader: OsmLoader): boolean | null;
  inspectBuilding(cssX: number, cssY: number, canvasRect: DOMRect): BuildingHit | null;
  setActiveLandmark(landmark: LandmarkNotice | null): void;
  setPlaces(landmarks: unknown, boundaries: unknown): void;
  setBrandedPois(pois: unknown): void;
  /** Quiz-eligible names; orientation labels that say one are dropped. */
  setSpoilerNames(names: string[], source?: string): void;
  /** Hide dense place labels while a quiz owns the corridor. */
  setQuizQuietMap(quiet: boolean): void;
  /** Free Ride: stop screening labels for quiz answers, and back again. */
  setSpoilersSuspended?(suspended: boolean): void;
  /** Show or hide the basemap's street, water and place labels. */
  setLabelsVisible?(visible: boolean): void;
  _labelsVisible?: boolean;
  /** The ground point under a CSS pixel of the game canvas, in world px. */
  screenToWorld?(cssX: number, cssY: number, canvasRect: DOMRect, loader: OsmLoader): WorldPoint | null;
}
