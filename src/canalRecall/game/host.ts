// The Game instance as its runtime subsystems see it.
//
// Each subsystem is authored as a standalone class whose methods are copied
// onto `Game.prototype` at load, so `this` inside them is the Game instance,
// not the subsystem. Declaration-merging each subsystem class with the host
// interface it needs is what gives those methods a typed `this` without
// pretending the legacy constructor is itself typed.
//
// Split by subsystem rather than kept as one giant interface, so a module
// declares the state it actually touches and the compiler can say when a
// subsystem starts reaching into a neighbour's state.

import type {
  Camera, Hud, InputManager, OsmLoader, ParticleSystem, Renderer, Track, VectorMap,
} from './collaborators';
import type { StreetKnowledgeEntry } from './extracts';
import type {
  AnswerMode, QuizPromptKind, RouteDifficulty, RoutePattern, TravelMode, ViewMode,
} from './modes';
import type { Exploration } from './progressStore';
import type { RibbonAid, RouteRibbon } from './routeRibbon';
import type { AnswerRecallStore } from '../answerPath';
import type { RecallFeature } from '../recallStore';
import type { NoticeHold, NoticeState } from './landmarkNotice';
import type { FactIndex } from '../facts/factStore';
import type { RotationState } from '../facts/factRotation';
import type { TourArrival } from './tourRoute';
import type { LatLon } from './recallRules';
import type { StreetLabelAnchor, StreetLabelCandidates } from './streetLabelCandidates';
import type { StreetLabelOcclusion } from '../labels/streetLabelOcclusion';
import type { StreetLabelPlacement } from '../labels/labelFade';
import type { StartTagLatch } from './vehicleScreenBox';
import type { PauseActionId } from './pauseCard';

export type { RecallFeature };
import type { Bridge, BridgeCrossing, Landmark, LandmarkNotice, Neighborhood, WorldPoint } from './worldTypes';

/** The player's boat or car. */
export interface Vehicle extends WorldPoint {
  ferryOrigin?: import('../ferry/network').Terminal | null;
  ferryVessel?: import('../ferry/network').VesselKind;
  ferryUnarmed?: string[];
  ferryDestinations?: string;
  /** The nearest dockable pier while aboard (ferry/travel.ts afterFerryMove). */
  ferryNearest?: { name: string; distance: number } | null;
  /** Post-docking camera/HUD handover state (ferry/handover.ts). */
  ferryHandover?: import('../ferry/handover').FerryHandoverState | null;
  angle: number;
  speed: number;
  vx: number;
  vy: number;
  /** Street following's queued turn and junction wait, for the HUD pad;
   *  null outside 'street' control. */
  readonly streetFollowView?: Omit<import('./collaborators').StreetPadView, 'buttons'> | null;
  /** Street following itself, for the painted arrow ahead (roadArrow.ts). */
  readonly streetFollowState?: import('../streetFollow').StreetFollowState | null;
  maxSpeed?: number;
}

/** Construction, canvas and per-frame state that every subsystem uses. */
export interface GameCoreHost {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  camera: Camera;
  renderer: Renderer;
  input: InputManager;
  vectorMap: VectorMap;
  osmLoader: OsmLoader;

  player: Vehicle | null;
  raceTime: number;
  /** Seconds of `raceTime` the ride stood still for an open question. */
  _heldTime?: number;
  currentNeighborhood: string;
  travelMode: TravelMode;
  /** 'street' (follow the street, choose at junctions), 'relative'
   *  (car-style) or 'absolute' (screen directions) steering. */
  controlMode: string;
  /** Active extract city — stamps recall keys and extract URLs. */
  cityId: string;
  /** True while a Free Ride runs: no route, no questions (freeRide.ts). */
  freeRide?: boolean;
  _cityDisplayName(): string;
  _activeCity(): { name: string; provinceCaption?: string; extractPath?: string; center?: { lat: number; lng: number } };

  /** Non-empty while a recall question is open. The HUD must not cover it, and
   *  nothing may reveal a name while it is up. */
  quizPromptName: string;
  /** While a landmark question is open: all four choice names, withheld from
   *  every label surface with the asked name (G3, landmarkQuestionRuntime.ts). */
  quizWithheldNames?: string[];
  /** The approached landmark candidate's choices, withheld before its question opens (#281). */
  landmarkApproachWithheld?: string[];
  /** Subject of the open prompt (`line` / `stop` / `street` / …). Transit uses
   *  this so stop/street questions do not blank the sticky line plaque. */
  quizPromptSubject: string;
  /** Line display name kept on the plaque after the first transit line answer. */
  _activeTransitLine: string;
  /** Race time when `_activeTransitLine` became sticky (transfer pacing). */
  _transitLineStickyAt: number | null;
  /** True while a settings or debug panel is open over the canvas. */
  _utilityOpen: boolean;
  /** The live canal-prompt DOM card (display toggled while a question is open). */
  _prompt: HTMLElement;
  /** The expanded landmark card. Owned by the route/DOM half of the game. */
  _landmarkPanel: HTMLElement | null;
  _toggleUtilityPanel(panel: HTMLElement): void;
  _closeUtilityPanels(): void;
  _zoomBadgeTimer: number;
  /** The live logical drawing space; see `src/canalRecall/viewport.ts`. */
  viewport: import('../viewport.ts').Viewport;
  /** This frame's HUD geometry, computed once by the presentation runtime. */
  _hudLayoutCache?: import('../hudLayout.ts').HudLayout | null;
  /** True while a DOM overlay owns the screen — the recall question, a utility
   *  panel, or the expanded article. The d-pad is not drawn under any of them. */
  _overlayOpen(): boolean;
  /** Shared gate for quiz / feedback / cards / POI labels (overview stays up). */
  _teachingGate(): import('./teachingSurface.ts').TeachingGateInput;
  /** Tap targets for the arrival card's actions, on touch. */
  _finishButtonBounds?: Array<{ x: number; y: number; w: number; h: number; id: 'again' | 'route' | 'copy' | 'end' }>;
  /** Where the arrival card was last drawn, in canvas units; e2e checks it fits. */
  _finishCardBounds?: { x: number; y: number; w: number; h: number };
  /** Tap targets for the pause card (resume / new route / copy). */
  _runPauseAction?(id: PauseActionId): void;
  _openRouteSetup?(): void;

  /** Owned by the recall subsystem; landmarks needs it to join street names to
   *  the knowledge extract by the same normalisation the quiz uses. */
  _normaliseCanalName(value: string): string;
}

/** Landmarks, neighborhood postcards and the encyclopedia cards. */
export interface LandmarkHost extends GameCoreHost {
  /** The trivia card shares the bottom band with these, so placing it needs to
   *  know which of them are on screen. */
  quizFeedback: string;
  showMiniMap: boolean;
  landmarks: Landmark[];
  neighborhoods: Neighborhood[];
  bridges: Bridge[];
  streetKnowledge: Map<string, StreetKnowledgeEntry>;
  routePath: WorldPoint[] | null;
  /** Read-only street centreline index for corridor street quizzes. */
  _corridorStreetIndex: import('../transit/corridorStreets.ts').CorridorStreetIndex | null;

  _landmarkNotice: LandmarkNotice | null;
  /** Why the current card is up, and how far through its life it is. */
  _landmarkNoticeHold: NoticeHold;
  /** Construction year, type and listing for clicked buildings, loaded
   *  around the rider (`buildingFacts.ts`). */
  /** The drawn pictures on the place cards (placePictures.ts). */
  _placePictures?: import('./placePictures').PlacePictures;
  /** The longer stories behind More, per language, fetched on the first ask. */
  _rideMore?: (language: import('../facts/rideText').RideLanguage) => Promise<import('../facts/rideMore').RideMore>;
  _buildingFacts?: import('../buildingFacts').BuildingFactStore;
  /** The businesses near the player, fetched on the first click on a shopfront (shopRuntime.ts). */
  _shopTiles?: import('../shopDirectory/tiles').ShopTiles | null;
  /** Card ids whose fact tile is being asked for (landmarkRuntime `_requestBuildingFacts`): one request per card, never a chain. */
  _factsInFlight?: Set<string>;
  _clickPoiInfo?: import('../clickPoiInfo').ClickPoiIndex | null;
  /** Street-side art and memorials a ground click can open (streetArt.ts). */
  _streetArt?: import('../streetArt').StreetArtIndex | null;
  /** World pixels to [lat, lng]; provided by the recall runtime. */
  _toLatLon?(x: number, y: number): [number, number] | null;
  /** What opened the current card, which decides whether a landmark about to
   *  be passed may replace it (`driveByTrigger.mayReplaceNotice`). */
  _landmarkNoticeSource: import('./driveByTrigger').NoticeSource | null;
  _landmarkNoticeState: NoticeState;
  /** Recomputed each frame by `_updateLandmarks`, so the renderer does not have
   *  to know the fade rules. */
  _landmarkNoticeAlpha: number;
  /** Where the card was last drawn, so a click on it can open the expanded
   *  panel. Null whenever no card is on screen. */
  _landmarkCardBounds: LinkBounds | null;
  /** The close "×" corner of that card; a tap there puts the card away. */
  _landmarkCloseBounds?: LinkBounds | null;
  _landmarkImages: Map<string, HTMLImageElement>;
  _landmarkImageRequests: Set<string>;
  _seenLandmarks: Set<string>;
  /** `raceTime` when the last drive-by card opened (see driveByGapElapsed). */
  _lastDriveByAt?: number | null;
  _seenLandmarkNames: Set<string>;
  /** Encyclopedia cards already shown this drive, keyed like landmark ids. */
  _seenStreetKnowledge: Set<string>;
  /** `GameState`: the ride's texts wait for the loading screen to go. */
  state: number;
  /** This load of the city's files; a newer one makes the older's late files void. */
  _landmarkLoad?: object;
  /** False while the ride's stories and name origins (facts/rideText.ts) are still on their way. */
  _rideTextReady?: boolean;
  /** Stops listening for a change of language, which fetches the other language's texts. */
  _rideTextLanguage?: (() => void) | null;
  /** The street card asked for before those texts arrived. */
  _waitingKnowledge?: { name: string; type: 'street' | 'water' | 'bridge'; id: string; at: number; originTold?: boolean } | null;
  _tellWaitingCard(): void;
  /** City whose start files were prefetched on the setup screen. */
  _prefetchedCityId?: string;

  /** Generated trivia by feature id, from the ride's copy of `facts.json`
   *  (facts/rideText.ts). Empty until it arrives; then cards fall back to the lede. */
  _facts: FactIndex;
  /** What the player has already been told, carried between sessions. */
  _factRotation: RotationState;

  _neighborhoodNotice: { name: string; kind?: string; imageArea?: string; stamped?: boolean } | null;
  _neighborhoodNoticeTimer: number;
  /** Free Ride's collection (freeRideRuntime.ts): the postcard's "3 of 9 places", '' when there is no list. */
  _freeRideChecklistCaption?(hood: string): string;
  /** Checklist places near a point, anchoring the plaque's buurt (placeBuurt.ts, #284). */
  _freeRidePlaceAnchors?(x: number, y: number): import('./placeBuurt').PlaceAnchor[];
  /** True while Free Ride's collection runs: the postcard then obeys the one-card rule. */
  _freeRideCollectionOn?(): boolean;
  /** Opens the origin of the street name on the sign (freeRideTrivia.ts). */
  _freeRideStreetOrigin?(): void;
  /** The line under the street sign this frame, or '' (streetStory.ts). */
  _streetStoryLine?: string;
  _streetStoryCue?: import('./streetStory').StreetStoryCue;
  /** Consumes a pending passport-stamp postcard for this neighbourhood. */
  _freeRideTakeStampPostcard?(hood: string): boolean;
  /** Whether this neighbourhood's stamped postcard waits: it shows on a phone too (#286). */
  _freeRideStampWaiting?(hood: string | null | undefined): boolean;
  /** The touch hint strip is drawn this frame (presentationRuntime), so phone cards stack above it (#286). */
  _touchHintShowing?(): boolean;
  _neighborhoodCandidate: string;
  _neighborhoodCandidateTimer: number;
  _previousNeighborhood: string;
  _visitedNeighborhoods: Set<string>;
  /** Postcard pacing (see `postcardPacing.ts`): the neighbourhood whose
   *  postcard waits for the band to be free, when the rider entered the
   *  current one, when a trivia card and a postcard last opened, and entries
   *  per neighbourhood remembered across rides. */
  _postcardPending?: string | null;
  _neighborhoodEnteredAt?: number;
  _lastTriviaAt?: number | null;
  _lastPostcardAt?: number | null;
  _neighborhoodEntries?: { cityId: string; counts: Map<string, number> };
  _neighborhoodImages: Map<string, HTMLImageElement>;
  _neighborhoodLetterArt: Map<string, unknown>;
  _neighborhoodImageRequests: Set<string>;
}

/** The bundled spaced-repetition store, shared with the main Map Recall app so
 *  progress is one body of knowledge rather than two. `AnswerRecallStore` is
 *  the slice `answerPath` files answers through; this adds what the game needs
 *  to ask *whether* to pose a question at all. */
export interface RecallStore extends AnswerRecallStore {
  enabled: boolean;
  readonly available: boolean;
  readonly signedIn: boolean;
  readonly masteredCount: number;
  init(): Promise<unknown>;
  signIn(): Promise<unknown>;
  signOut(): Promise<unknown>;
  onUserChange(listener: (user: { label: string; photoURL?: string | null } | null) => void): void;
  knownPlaces(): Array<{ name: string; center: LatLon }>;
  dueReviews?(): Array<{
    name: string;
    type: string;
    cityId: string;
    center: [number, number];
    dueAt: number;
  }>;
  routeMastery(cityId: string): Record<string, number>;
  /** Ever met in the city (shown, passed, asked or answered). */
  hasMet?(name: string, cityId: string): boolean;
  /** Anything met in the city at all: false on a rider's first ride. */
  hasMetAny?(cityId: string): boolean;
  expose?(feature: RecallFeature): unknown;
  routeReviewDue?(cityId: string): Record<string, true>;
  historyReady?(timeoutMs?: number): Promise<void>;
  homeMasterySamples?(cityId: string): Array<{ lat: number; lng: number; mastery: number }>;
  /** Makes every place-local chunk for one named item due without logging a quiz result. */
  queueForPractice(itemKey: string): number;
  /** Erases every place-local chunk for one named item (local and cloud) so it
   *  schedules like a brand-new name; returns how many chunks were removed. */
  forgetItem(itemKey: string): number;
  isKnownHere(feature: RecallFeature): boolean;
  isSuppressedHere(feature: RecallFeature): boolean;
  /** Wipes local and signed-in review memory; returns how many were cleared. */
  clearKnowledge(): Promise<number>;
}

/** The crossing a prompt is currently about, held between opening the question
 *  and filing its answer. */
export interface PendingCrossing {
  bridge: Bridge;
  crossing: BridgeCrossing & { labelPoint?: WorldPoint };
  key: string;
  water: RecallFeature | null;
}

/** Quiz prompts, crossings, scoring and the spaced-repetition store. */
export interface RecallHost extends GameCoreHost {
  track: Track;
  bridges: Bridge[];
  recall: RecallStore | null;
  /** Cleared alongside review memory when the player resets knowledge, so the
   *  next drive does not re-tell the facts they just wiped. */
  _factRotation: RotationState;

  routeFrom: { id: string; name: string };
  routeTo: { id: string; name: string; landmarkId?: string; tourStop?: boolean; tourRevealName?: string };
  routeOptions: { answerMode: AnswerMode };
  routeDifficulty: RouteDifficulty;
  gameyFeatures: boolean;
  _routeMastery: Record<string, number>;
  /** Normalised names due for spaced review — overview warm tint. */
  _routeReviewDue: Record<string, true>;

  _updateRacing(dt: number): void;
  _liveRoutePath: WorldPoint[] | null;
  /** The planned route of this ride (second chance reads it; game-route.js sets it). */
  routePath?: WorldPoint[] | null;
  showMiniMap: boolean;
  /** A budget-declined name being withheld until its street is left
   *  (`silentPass.ts`); no question is open while it is set. */
  _silentPass?: import('./silentPass').SilentPassState | null;
  /** Route asks per rolling minute (default 2; Infinity = ask everything). */
  maxAsksPerMinute?: number;
  _questionBudget?: import('./questionBudget').QuestionBudgetState;
  /** The plaque feedback line being timed, and when it appeared. */
  _feedbackText?: string;
  _feedbackSince?: number | null;
  _promptLog?: Array<{
    at: number; name: string; kind: string;
    speedBefore?: number; speedAfter?: number; event?: string;
  }>;

  quizCurrentName: string;
  quizCandidateName: string;
  quizCandidateTimer: number;
  /** Metres along the settling candidate; undefined reads as 0. */
  quizCandidateMetres?: number;
  /** Heading on the last frame spent on the settled corridor. */
  _quizCorridorHeading?: number | null;
  quizPromptKind: QuizPromptKind;
  quizPromptSegmentIndex: number;
  quizPromptPointIndex: number;
  /** The just-answered feature, kept lit on the map through the answer hold. */
  _answerReveal?: { name: string; segmentIndex: number; pointIndex: number } | null;
  /** The answered street, painted on the road for a few seconds (see answeredStreetNameLayer). */
  _answerStamp?: { name: string; label?: string; segmentIndex: number; correct: boolean; until: number } | null;
  /** The street sign a right answer just screwed onto the plaque (enamelSign.ts); `at` is performance.now(). */
  _signReveal?: { name: string; at: number } | null;
  /** A missed street the planned route meets again (secondChance.ts), and the one armed to be asked again. */
  _secondChance?: { name: string; afterIndex: number; path: readonly { x: number; y: number }[] } | null;
  _secondChanceArmed?: string | null;
  /** Bumped by each answer hold and each new question; a stale hold timer does nothing. */
  _answerHoldToken?: number;
  quizCorrect: number;
  quizAttempts: number;
  quizPoints: number;
  quizStreak: number;
  quizBestStreak: number;
  quizFeedback: string;

  learnedNames: Set<string>;
  /** Stop names answered on a transit run. */
  learnedStopNames: Set<string>;
  /** Names answered right on the current ride, for its history record
   *  (routeHistoryBrowser.ts); reset when a ride is set up. */
  _rideNamedNames?: string[];
  /** Teach first (teachFirst.ts): this ride asks nothing, and the streets whose signs it showed for the first time. */
  _teachRide?: { firstRide: boolean; metNames: string[] } | null;
  /** `recall.hasMet` per name, for this ride. */
  _metMemo?: Map<string, boolean> | null;
  revealedNames: Set<string>;
  _mapLabelNames: Set<string>;
  /** name -> world points where the store says this name is already known.
   *  Rebuilt per race so the label test stays a short local loop. */
  _knownPlaces: Map<string, WorldPoint[]>;

  /** Keyed per crossing, not per bridge: one OSM feature named "Zuiderzeeweg"
   *  is four separate bridges over three different waters. */
  _quizzedCrossings: Map<string, 'water' | 'bridge'>;
  /** The rider's recent track, for judging bridge crossings (recallRules.TrackTrail). */
  _crossingTrail?: import('./recallRules').TrackTrail;
  _learnedBridges: Map<string, { name: string; labelPoint?: WorldPoint }>;
  _pendingCrossing: PendingCrossing | null;
  _lastBridgeQuizAt: number;
  /** Per track: the street each bridge-named way carries ('' = none), so a
   *  street question never answers with a bridge's name (bridgeStreetName.ts).
   *  Optional: built lazily, `game.js` need not initialise it. */
  _bridgeCarriedStreets?: { track: Track; bySegment: Map<number, string> };
  _lastTransitStopQuizAt: number;
  _lastTransitLineQuizAt: number;
  _lastTransitStreetQuizAt: number;
  _lastTransitTransferQuizAt: number;
  _quizzedTransitStops: Set<string>;
  _quizzedTransitStreets: Set<string>;
  _quizzedTransitTransfers: Set<string>;
  /** True after the cold-open window has been considered this race. */
  _coldOpenDone: boolean;
  /** Multi-leg surprise plan when the hop changes lines at a hub. */
  _transitConnectionPlan: import('../transit/transfers').TransitConnectionPlan | null;
  /** 0-based leg on `_transitConnectionPlan` while driving a transfer hop. */
  _transitLegIndex: number;
  /** Read-only street centreline index for corridor street quizzes. */
  _corridorStreetIndex: import('../transit/corridorStreets.ts').CorridorStreetIndex | null;
  _choiceOrder?: string[];
  _pendingSkipMastered?: boolean;

  _promptInput: HTMLInputElement;
  _promptFeedback: HTMLElement;
  _promptChoices: HTMLElement;
  _promptKind: HTMLElement;
  _promptKindLabel: HTMLElement;
  _promptHeading: HTMLElement;
  _promptQuestion: HTMLElement;
  _routeError?: HTMLElement;
  _skipMastered: HTMLInputElement | null;
  _overlay?: import('../overlay/mount.ts').CanalOverlayHandle;
  /** "Which building is this?" answers land here (landmarkQuestionRuntime.ts). */
  _submitLandmarkAnswer(selectedAnswer: string | null, noIdea?: boolean): void;

  /** Owned by other subsystems. */
  _savePreferences(): void;
  _setRouteError(message: string): void;
  _showStreetKnowledge(name: string, type?: 'street' | 'water' | 'bridge' | 'line', replaceOpenCard?: boolean, originTold?: boolean): void;
  _clearLandmarkNotice(): void;
  _neighborhoodNotice: { name: string; kind?: string; imageArea?: string; stamped?: boolean } | null;
  _neighborhoodNoticeTimer: number;
  _explorationSnapshot?: Exploration | null;
  _reclaimKeyboardFocus?(): void;
}

/** Frame composition, the menu, the pause overlay and the finish card. */
export interface PresentationHost extends GameCoreHost {
  /** Chained stops (chainedRunRuntime.ts): per-frame clock, arrival record, run line and card. */
  _runTick(): void;
  _recordRunStop(): void;
  _runArrivalLine(): string | null;
  _runArrivalPoints(): number | null;
  _runCard?: import('./chainedRun').OpenRun | null;
  _renderRunCard(run: import('./chainedRun').OpenRun): void;
  _runFinishTap(id: 'again' | 'route' | 'copy' | 'end'): void;
  /** Free Ride (freeRideRuntime.ts): the plaque line, markers, bar and taps. */
  _freeRideTally(): string;
  /** The current neighbourhood's unopened checklist places, for the radar. */
  _freeRideRadarPlaces(): WorldPoint[];
  _renderFreeRideMarkers(): void;
  _freeRideClick(x: number, y: number, clientX: number, clientY: number): boolean;
  _freeRideLabelCandidates(): (labels: import('./streetLabelCandidates').StreetLabelAnchor[] | undefined, cx: number, cy: number, reach: number) => readonly import('./streetLabelCandidates').StreetLabelAnchor[];
  /** For the plaque's bridge spellings (bridgeDisplayNames.ts). */
  bridges: Bridge[];
  /** Published trivia and what has been told (LandmarkHost owns them); the ARRIVED card draws from the same rotation. */
  _facts: FactIndex;
  _factRotation: RotationState;
  /** The stamp this arrival earned (game.js, collection/browser.ts), for the card's stamp line. */
  _finishStamp?: { kind: 'poi' | 'tour'; name: string; isNew: boolean; earned: number; total: number } | null;
  /** A tour stop's arrival (tourRoute.tourArrival): its "why" line replaces the encyclopedia blurb. */
  _tourArrival?: TourArrival | null;
  /** The ARRIVED card's text, chosen once per arrival (finishBlurb.ts). */
  _finishBlurb?: { route: unknown; id: string; text: string } | null;
  /** Orbit chase/cockpit by `delta` degrees and persist it (game-route.js). */
  _nudgeCameraBearing?(delta: number): void;
  _recenterCamera(): void;
  _routeLearningPlan: { expectedNovelty: number } | null;
  /** The start-of-ride orientation flight while it runs; see introFlight.ts. */
  /** performance.now() until which the settings/help buttons show mid-ride. */
  _utilityRevealUntil?: number;
  _utilityPointer?: { x: number; y: number };
  _wasRiding?: boolean;
  /** The riding radar (radar.ts) and its per-route caches. */
  _radar?: import('./radar.ts').RadarMap;
  _radarRadiusM?: number;
  _radarRoute?: { source: WorldPoint[]; offsetX: number; offsetY: number; local: Float32Array } | null;
  _radarRouteIndex?: number;
  /** The always-on minimap: the riding radar (default) or the whole-city sheet (M key). */
  minimapMode?: 'radar' | 'city';
  /** An overview planned and pre-loaded behind the loading screen. */
  /** Set by the finish card's ride-on action: the next ride starts on the bike, no overview. */
  _skipNextIntro?: boolean;
  _introPrepared?: { plan: import('./introFlight.ts').IntroPlan; playZoom: number } | null;
  _intro?: { plan: import('./introFlight.ts').IntroPlan; elapsed: number; playZoom: number; overview: number } | null;
  state: number;
  track: Track;
  hud: Hud;
  particles: ParticleSystem;
  recall: RecallStore | null;

  loadingMessage: string;
  loadingProgress: number;
  /** game-route.js: hold the loading screen until the world view settles or maxMs passes; outcome on `_lastMapSettle`. */
  _waitForMapSettle?(maxMs?: number): Promise<void>;
  _lastMapSettle?: { ms: number; timedOut: boolean; engine?: string; pending?: string[] } | null;
  /** Lane S1 (#313, presentationRuntime.ts _startHoldWait): the start holds so far, and the reveal's dissolve. */
  _startHold?: { spentMs: number; capped: boolean; holds: Array<{ kind: 'ride' | 'intro'; ms: number; capMs: number; timedOut: boolean; pending: string[] }> } | null;
  _revealDissolve?: { at: number; capped: boolean } | null;
  /** The loading quip's clock for the current load (presentationRuntime._loadQuipNow, loadQuips.ts). */
  _loadQuip?: { token: unknown; startedAt: number; offset: number } | null;
  /** The row the loading screen is building, one per load (loadRow.ts). */
  _loadRow?: import('./loadRow').LoadRowState | null;
  _loadRowStill?: boolean;
  /** `loadingMessage` says what went wrong; game-route.js sets both. */
  _loadFailed?: boolean;
  /** The quip on screen now, for probes. */
  _loadingQuipText?: string;
  /** True while a start hold waits: the loading frame ticks the held world (presentationRuntime._tickHeldWorld). */
  _startHoldTicking?: boolean;
  _startHoldTickAt?: number | null;
  showMiniMap: boolean;
  gameyFeatures: boolean;
  viewMode: ViewMode;
  routeDifficulty: RouteDifficulty;
  routePattern: RoutePattern;
  /** Expanding home-base learning ring, km; 0 when not on a home route. */
  _homeLearningRadiusKm: number;
  /** Set when the current route is a review ride (see routeSelection.pickReviewRoute).
   *  `dueNear`: due names near the straight line, at pick time; `dueOnPath`:
   *  the due names the planned path rides, once planned. */
  _reviewRoute: { dueNear: string[]; dueOnPath?: string[] } | null;
  /** 0-based leg while driving a multi-line transit hop. */
  _transitLegIndex: number;
  routeOptions: { answerMode: AnswerMode; line: boolean; arrow: boolean; minimap: boolean };

  routeFrom: { id: string; name: string };
  routeTo: { id: string; name: string; landmarkId?: string; tourStop?: boolean; tourRevealName?: string };
  routePath: WorldPoint[] | null;
  _liveRoutePath: WorldPoint[] | null;
  /** routeRemaining.ts suffix sums for the destination readout, per routePath. */
  _routeRemainingCache?: import('./routeRemaining.ts').RemainingCache | null;
  /** Length of the route planned at the start — the efficiency reference,
   *  because the live line is consumed as the player advances. */
  _plannedRouteLengthPx: number;

  landmarks: Landmark[];
  _landmarkImages: Map<string, HTMLImageElement>;

  quizCorrect: number;
  quizAttempts: number;
  quizPoints: number;
  quizStreak: number;
  quizBestStreak: number;
  quizFeedback: string;
  quizCurrentName: string;
  quizCandidateName: string;
  quizPromptSubject: string;
  _silentPass?: import('./silentPass').SilentPassState | null;
  /** The name the route question settles on under the rider: the way's own
   *  name, except that a bridge-named deck answers with the street it carries
   *  (or '' when transparent). RecallHost implements it (recallRuntime.ts). */
  _routeQuestionRoadName(heading: number): string;
  _activeTransitLine: string;
  _transitLineStickyAt: number | null;
  quizPromptSegmentIndex: number;
  quizPromptPointIndex: number;
  _answerReveal?: { name: string; segmentIndex: number; pointIndex: number } | null;
  /** The answered street, painted on the road for a few seconds (see answeredStreetNameLayer). */
  _answerStamp?: { name: string; label?: string; segmentIndex: number; correct: boolean; until: number } | null;
  /** The street sign a right answer just screwed onto the plaque (enamelSign.ts); `at` is performance.now(). */
  _signReveal?: { name: string; at: number } | null;
  /** The overlay arrival card last pushed (presentationRuntime `_renderFinish`), as a change key; null when none is up. */
  _arrivalKey?: string | null;
  /** Chase closeness bookkeeping (presentationRuntime `_updateChaseCloseness`): last frame time and route index. */
  _closenessAt?: number;
  _closenessHint?: number;
  /** The overlay (overlay/mount.tsx): setup, settings, knowledge and the arrival card. */
  _overlay?: import('../overlay/mount.ts').CanalOverlayHandle;
  /** Names answered right this ride (recallRuntime markLearned); the arrival card's signs. */
  _rideNamedNames?: string[];
  /** Teach first (teachFirst.ts): this ride asks nothing, and the streets whose signs it showed for the first time. */
  _teachRide?: { firstRide: boolean; metNames: string[] } | null;
  /** Bumped by each answer hold and each new question; a stale hold timer does nothing. */
  _answerHoldToken?: number;
  /** Window size the HUD was last laid out for; see `_syncViewportSize`. */
  _viewportKey?: string;
  /** Cache for `_destinationLabel`: the masked name and what it was built from. */
  _destinationLabelKey?: string;
  _destinationLabelText?: string;
  /** Per asked name: which raw street-label texts would spell it (see `mapLabelSpoils`). */
  _labelSpoilCache?: { asked: string; spoils: Map<string, boolean> };
  _resize?(): void;

  learnedNames: Set<string>;
  learnedStopNames: Set<string>;
  /** Names already shown to the player; the HUD may print them. */
  revealedNames: Set<string>;
  _mapLabelNames: Set<string>;
  _knownPlaces: Map<string, WorldPoint[]>;
  /** Per-cell street-name candidates for `drawLabels`, made on first use. */
  _streetLabelCandidates?: StreetLabelCandidates<StreetLabelAnchor>;
  /** Street names a building hides are not drawn (pitched views), made on first use. */
  _streetLabelOcclusion?: StreetLabelOcclusion;
  _streetLabelPlacement?: StreetLabelPlacement;
  /** Whether the START tag's run is over (d18eca), made on first use. */
  _startTagLatch?: StartTagLatch;
  _visitedNeighborhoods: Set<string>;
  _seenLandmarkNames: Set<string>;

  _ribbon: RouteRibbon | null;
  _explorationSnapshot: Exploration | null;
  /** First-ever gains from the route that just finished. */
  _explorationRouteGain: import('./progressStore').ExplorationGain | null;
  _finishPassportFresh: string[];
  _finishPlaceStreakLabel: string | null;
  _assistUsage: Partial<Record<RibbonAid, boolean>>;

  _raceKey: string | null;
  /** Set by `_saveBestTime`: this ride's time was written as the route's best. */
  _bestJustSet?: boolean;
  _shareUrl: string | null;
  _copiedTimer: number;
  /** The ridden path, sampled for the share card (shareCard.ts). */
  _shareTrail?: import('../shareCard').ShareTrail | null;
  _debugMode: boolean;
  /** Hit targets for the debug overlay's tool links, recomputed as it draws. */
  _debugLinkBounds: DebugLinkBounds[] | null;
  _lastZoomShown: number | null;
  _zoomTouchedByPlayer: boolean;
  /** Set by a player zoom (keys, ctrl+wheel, pinch); the next zoom change flashes the badge. */
  _playerZoomPending: boolean;
  /** The window's starting zoom, which the chase bike's size is tuned at. */
  _defaultZoom?: number;
  _prevPose?: { x: number; y: number; angle: number } | null;
  _frameAlpha?: number | null;
  cars?: Array<{ x: number; y: number; angle: number; width: number; length: number; isDrifting: boolean; throttle: number; speed: number; surfaceType: string }>;

  /** Canvas hit targets, recomputed as they are drawn. */
  _recenterBtnBounds: LinkBounds | null;
  _landmarkCardBounds: LinkBounds | null;
  _landmarkCloseBounds?: LinkBounds | null;
  /** The drive-by card's "Noticed" pill (G3); a tap counts the landmark toward its buurt's passport. */
  _landmarkActionBounds?: LinkBounds | null;
  _noticeLandmark(): boolean;
  _clearLandmarkNotice(): void;
  _runFinishAction(id: 'again' | 'route' | 'copy'): void;
  _expandLandmarkNotice(): void;
  _inspectBuildingAt(clientX: number, clientY: number): void;

  /** Owned by other subsystems. */
  _renderBridgeLabels(): void;
  _renderLandmarkNotice(): void;
  _renderNeighborhoodNotice(): void;
  _syncNotice(model: import('./noticeCard').NoticeCardModel | null): void;
  _renderDebug(): void;
  _isPlaceKnown(name: string, x: number, y: number): boolean;
}

export interface LinkBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A debug-overlay tool link: a hit target plus the page it opens. */
export interface DebugLinkBounds extends LinkBounds {
  href: string;
}
