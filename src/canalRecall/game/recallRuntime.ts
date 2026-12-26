// Recall questions: the prompt card, the spaced-repetition store, and the
// bridge/street crossings that trigger a question.
//
// The browser-facing half. Every rule about *what* to ask, *where* it is filed
// and *when* a name has settled lives in `recallRules.ts`, tested without a
// DOM. Adding a rule here rather than there makes it unreachable by tests.
//
// Methods are copied onto `Game.prototype` by `game.js`, so `this` is the Game
// instance. The interface merged into the class below is what types it.

import { hidesOffView, type ScreenPointMaybeOff } from './offView';
import { t } from '../../i18n/index.ts';
import {
  advanceRouteQuiz,
  ROUTE_QUIZ_RETEST_METRES,
  ROUTE_QUIZ_SETTLE_METRES,
  routeQuizContext,
  bridgeGate,
  crossingQuestionKind,
  findBridgeRouteAt,
  findCrossedBridge,
  findGateCrossing,
  findWaterCrossing,
  TrackTrail,
  CROSSING_DECK_METRES,
  CROSSING_TRAIL_METRES,
  headingAlongRoad,
  headingOffRoad,
  isPlaceKnown,
  pickDistractors,
  toLatLon,
  toWorld,
  type LatLon,
  type RouteQuizRecallStatus,
  type WorldOrigin,
} from './recallRules';
import type { PendingCrossing, RecallFeature, RecallHost } from './host';
import { isBoat, isCar, isTransit, type QuizPromptKind, type QuizSubject } from './modes';
import { travelProfile } from './travelProfile';
import type { Bridge, BridgeCrossing, WorldPoint } from './worldTypes';
import { CYCLE_TRACK_ANSWER_MULTIPLIER } from '../routing/cycleTrack';
import { clearPreferences } from './preferences';
import {
  clearBestTimes,
  clearExploration,
  clearHomeGeocodeCache,
  emptyExploration,
} from './progressStore';
import { clearPlaceStreak } from './placeStreak';
import { clearPassport } from './neighborhoodPassport';
import {
  COLD_OPEN_ENABLED,
  COLD_OPEN_MIN_S,
  COLD_OPEN_WINDOW_S,
  pickColdOpenReview,
} from './coldOpenReview';
import { knowThisCornerFeedback } from './finishStory';
import { ROTATION_STORAGE_KEY } from '../facts/factStore';
import { ANSWERED_STREET_SECONDS } from '../streetOverlayStyle';
import { feedbackExpired, gapElapsed, streetClearOfStop } from './teachingPacer';
import { decideQuestion, EMPTY_BUDGET, recordAsk, type BudgetDecision, type NameEvent } from './questionBudget';
import { advanceSilentPass, answerHoldMayHide, beginSilentPass, questionFreezesRide } from './silentPass';
import { bridgeNameAskable } from './notableBridges';
import { bridgeWayNetwork, carriedStreetName, isBridgeWayName, routeQuestionRoadName } from './bridgeStreetName';
import { nearestRouteIndex } from './routeSelection';
import { findSecondMeeting } from './secondChance';
import { installJunctionCalls, type JunctionCallMethods } from './junctionCallRuntime';
import { TEACH_ASKS_PER_MINUTE, teachFirstBriefKey, teachFirstEnabled } from './teachFirst';
import { acceptedBridgeAnswers, bridgeDisplayNamesOf, displayBridgeName } from '../bridgeDisplayNames';
import { clearLandmarkReviews } from './landmarkReview';

/** Metres: how close another way must come to a deck end to continue it. */
const BRIDGE_END_TOUCH_METRES = 3;
/** How many wrong answers a multiple-choice question offers. */
const DISTRACTOR_COUNT = 3;
/** px — a street within this of the planned route is one the ride is teaching. */
const BUDGET_ON_ROUTE_PX = 90;
/** px — how far from the vehicle a nearby name may be and still be offered as
 *  a plausible wrong answer. */
const CHOICE_POOL_RADIUS = 1500;

function shuffle<T>(items: T[]): T[] {
  return items.sort(() => Math.random() - 0.5);
}

export interface GameRecallRuntime extends RecallHost, JunctionCallMethods {}


/** The quiz chip's words, by subject; the icon and kind stay in `QUIZ_SUBJECTS`. */
const SUBJECT_I18N = {
  street: { label: 'prompt.label.street', placeholder: 'prompt.placeholder.street' },
  waterway: { label: 'prompt.label.waterway', placeholder: 'prompt.placeholder.waterway' },
  water: { label: 'prompt.label.water', placeholder: 'prompt.placeholder.water' },
  bridge: { label: 'prompt.label.bridge', placeholder: 'prompt.placeholder.bridge' },
  line: { label: 'prompt.label.line', placeholder: 'prompt.placeholder.line' },
  stop: { label: 'prompt.label.stop', placeholder: 'prompt.placeholder.stop' },
  landmark: { label: 'prompt.label.landmark', placeholder: 'prompt.placeholder.landmark' },
} as const;

/** Read once per page: route setup drops the query from the address (teachFirst.ts). */
let teachOnFlag: boolean | undefined;
function teachOn(): boolean {
  if (teachOnFlag === undefined) {
    let tab: Storage | null = null;
    try { tab = globalThis.sessionStorage ?? null; } catch { /* private mode */ }
    teachOnFlag = teachFirstEnabled(globalThis.location?.search ?? '', tab);
  }
  return teachOnFlag;
}

export class GameRecallRuntime {
  // ---- Store and account row ----

  _setupRecallStore(): void {
    this.recall = window.CanalRecallStoreModule ? window.CanalRecallStoreModule.store : null;
    this._skipMastered = document.getElementById('skip-mastered') as HTMLInputElement;
    const overlay = window.CanalRecallOverlay?.getOverlay?.() ?? this._overlay;
    const skip = overlay?.store.getState().prefs.skipMastered
      ?? (typeof this._pendingSkipMastered === 'boolean' ? this._pendingSkipMastered : true);
    if (this.recall) this.recall.enabled = skip;
    this._pendingSkipMastered = undefined;
    if (!this.recall) return;
    const recall = this.recall;
    if (overlay) {
      overlay.callbacks.onSkipMastered = (enabled: boolean) => {
        recall.enabled = enabled;
        this._refreshMasteredLabels();
        this._savePreferences();
      };
      overlay.callbacks.onPracticeAgain = (itemKey: string) => {
        recall.queueForPractice(itemKey);
        this._refreshMasteredLabels();
      };
      overlay.callbacks.onForgetItem = (itemKey: string, name: string) => {
        const cloud = recall.signedIn ? ', here and in your signed-in cloud copy' : '';
        const ok = window.confirm(
          `Forget ${name}${cloud}?\n\n`
          + 'Its review history starts over as if you had never answered it. '
          + 'This cannot be undone.',
        );
        if (!ok) return;
        recall.forgetItem(itemKey);
        this._refreshMasteredLabels();
      };
      overlay.callbacks.onAccountClick = async () => {
        overlay.store.setAccount({ busy: true });
        try {
          if (recall.signedIn) await recall.signOut();
          else await recall.signIn();
        } catch (error) {
          this._setRouteError((error as Error).message || 'Could not sign in.');
        } finally {
          overlay.store.setAccount({ busy: false });
        }
      };
      overlay.callbacks.onClearKnowledge = async () => {
        const cloud = recall.signedIn ? ' and your signed-in cloud copy' : '';
        const ok = window.confirm(
          `Clear every street, canal, line and stop name you have learned on this device${cloud}?\n\n`
          + 'Sign-in and your route settings stay. This cannot be undone.',
        );
        if (!ok) return;
        overlay.store.setAccount({ busy: true });
        try {
          const cleared = await recall.clearKnowledge();
          try { localStorage.removeItem(ROTATION_STORAGE_KEY); } catch { /* private mode */ }
          this._factRotation = { history: {}, shown: 0, recentKinds: [] };
          this._refreshMasteredLabels();
          this._setRouteError(
            cleared > 0
              ? `Cleared ${cleared} learned name${cleared === 1 ? '' : 's'}.`
              : 'No learned names to clear.',
          );
        } catch (error) {
          this._setRouteError((error as Error).message || 'Could not clear knowledge.');
        } finally {
          overlay.store.setAccount({ busy: false });
        }
      };
      overlay.callbacks.onClearAllData = async () => {
        const cloud = recall.signedIn ? ' and your signed-in cloud copy' : '';
        const ok = window.confirm(
          `Clear everything Ride Amsterdam stores on this device${cloud}?\n\n`
          + 'Learned names, exploration collection, personal bests, route settings '
          + 'and the home-address cache all go. Sign-in stays. This cannot be undone.',
        );
        if (!ok) return;
        overlay.store.setAccount({ busy: true });
        try {
          await recall.clearKnowledge();
          clearExploration(localStorage);
          clearBestTimes(localStorage);
          clearHomeGeocodeCache(localStorage);
          clearPlaceStreak(localStorage);
          clearPassport(localStorage);
          clearLandmarkReviews(localStorage);
          try { localStorage.removeItem(ROTATION_STORAGE_KEY); } catch { /* private mode */ }
          this._factRotation = { history: {}, shown: 0, recentKinds: [] };
          this._explorationSnapshot = emptyExploration();
          const defaults = clearPreferences(localStorage, overlay.callbacks.zoom);
          overlay.store.replacePrefs(defaults);
          recall.enabled = defaults.skipMastered;
          this._refreshMasteredLabels();
          overlay.callbacks.onLiveChange();
          this._setRouteError('Cleared all local Ride Amsterdam data.');
        } catch (error) {
          this._setRouteError((error as Error).message || 'Could not clear data.');
        } finally {
          overlay.store.setAccount({ busy: false });
        }
      };
    }
    recall.onUserChange((user) => {
      if (!overlay) return;
      if (user) {
        overlay.store.setAccount({
          visible: true,
          label: user.label,
          note: '#account.masteredSynced',
          noteCount: recall.masteredCount,
          buttonLabel: '#account.signOut',
          signedIn: true,
          photoURL: user.photoURL,
        });
      } else {
        overlay.store.setAccount({
          visible: true,
          label: '#account.guest',
          note: '#account.guestNote',
          buttonLabel: '#account.signIn',
          signedIn: false,
          photoURL: null,
        });
      }
    });
    recall.init().then(() => {
      if (overlay) overlay.store.setAccount({ visible: true, available: recall.available });
      this._refreshMasteredLabels();
    });
  }

  // ---- Route-relative coordinates ----

  /** `null` until a road network has been loaded, because there is no
   *  projection origin to convert against yet. */
  _worldOrigin(): WorldOrigin | null {
    const loader = this.osmLoader;
    if (!loader || loader._lastCenterLat === undefined || loader._lastCenterLng === undefined) return null;
    return {
      centerLat: loader._lastCenterLat,
      centerLng: loader._lastCenterLng,
      offsetX: loader._lastOffsetX,
      offsetY: loader._lastOffsetY,
      pixelsPerMeter: PIXELS_PER_METER,
    };
  }

  _toLatLon(x: number, y: number): LatLon | null {
    const origin = this._worldOrigin();
    return origin ? toLatLon(origin, x, y) : null;
  }

  _toWorld(lat: number, lon: number): WorldPoint | null {
    const origin = this._worldOrigin();
    return origin ? toWorld(origin, lat, lon) : null;
  }

  // ---- Recall identity ----

  _recallFeatureAt(name: string, x: number, y: number, type = ''): RecallFeature | null {
    if (!name) return null;
    const meta = this.osmLoader && this.osmLoader.featureMeta && this.osmLoader.featureMeta.get(name);
    const profile = travelProfile(this.travelMode);
    const defaultType = profile.learnedKind === 'street'
      ? 'street'
      : profile.learnedKind === 'transit'
        ? 'line'
        : 'canal';
    const resolvedType = type || (meta && meta.type) || defaultType;
    // Transit lines/stops keep the extract centre so SRS keys stay stable.
    // Streets and canals must use the local stretch — otherwise one answer at
    // Damrak's south end also suppresses (and labels) the far north end.
    const useMetaCenter = !!(meta && meta.center) && (
      resolvedType === 'line'
      || resolvedType === 'stop'
      || profile.learnedKind === 'transit'
    );
    const center = useMetaCenter
      ? meta!.center as LatLon
      : this._toLatLon(x, y);
    if (!center) return null;
    return {
      name,
      type: resolvedType,
      cityId: (meta && meta.cityId) || this.cityId || 'amsterdam',
      center,
    };
  }

  /** The spelling to show for a name the game matched by its raw OSM name:
   *  a bridge's official spelling ("Katten brug" is shown as Kattenbrug),
   *  anything else unchanged. Every key, match and record keeps the raw name. */
  _shownName(name: string): string {
    return displayBridgeName(bridgeDisplayNamesOf(this.bridges), name);
  }

  /**
   * A street the rider has never met anywhere in the city (no shown, passed,
   * asked or answered record) is taught, not asked: its sign shows on the plaque
   * and it is filed as exposure. It is asked from the second meeting on, once
   * the exposure's first interval has passed. Behind `?teach=1` (teachFirst.ts).
   * Not in a delivery round, which asks nothing, nor without a review store.
   */
  _teachesFirstMeeting(name: string): boolean {
    if (!name || !this._teachRide) return false;
    if (this.learnedNames.has(name) || this.revealedNames.has(name)) return false;
    return !this._hasMetName(name);
  }

  /** Whether the plaque prints this street from the first frame on it: never met, or met with no card to spare for it. */
  _showsNameUnasked(name: string): boolean {
    if (!name || !this._teachRide || name === this.quizPromptName) return false;
    return this._teachesFirstMeeting(name) || this._junctionCallsOn() || this._budgetForRouteName(name).action !== 'ask';
  }

  /** `recall.hasMet`, remembered for the ride: the plaque asks on every frame and the store walks every name. */
  _hasMetName(name: string): boolean {
    const memo = (this._metMemo ||= new Map<string, boolean>());
    let met = memo.get(name);
    if (met === undefined) memo.set(name, met = !!this.recall?.hasMet?.(name, this.cityId || 'amsterdam'));
    return met;
  }

  /** Whether the teach-first rules are on for this page (game-route.js reads it when it picks a ride). */
  _teachFirstOn(): boolean {
    return teachOn();
  }

  /**
   * Set up teach first for the ride about to start; the last question state `_setupRace` touches. Decides
   * whether this is the rider's first ride, puts up the sign of the street they start on, and says what the
   * way holds (the destination card says where it goes). Free Ride, delivery rounds and transit keep their own rules.
   */
  _beginTeachFirstRide(): void {
    this._teachRide = null;
    this._metMemo = null;
    this._junctionCall = null;
    if (!teachOn() || !this.recall?.hasMet || !this.player || isTransit(this.travelMode)) return;
    if ((this as { routePattern?: string }).routePattern === 'free' || (this as { _delivery?: unknown })._delivery) return;
    const firstRide = this.recall.hasMetAny ? !this.recall.hasMetAny(this.cityId || 'amsterdam') : false;
    this._teachRide = { firstRide, metNames: [] };
    const metOnRoute = firstRide ? 0
      : new Set(this._routeNamesAhead(20).names.filter(name => name && this._hasMetName(name))).size;
    this.quizFeedback = t(teachFirstBriefKey({ firstRide, metOnRoute }), { count: metOnRoute });
    const start = this.quizCurrentName;
    if (start && this._teachesFirstMeeting(start)) this._teachName(start);
    this._beginJunctionCalls();
  }

  /** The plaque's tally: streets met on a first ride, then names given and streets new. Null: the usual score. */
  _teachTally(): string | null {
    const ride = this._teachRide;
    if (!ride) return null;
    if (this._junctionAsked()) return t('ride.call.tally');
    const count = ride.metNames.length;
    if (this.quizAttempts > 0) return t('hud.namedAndMet', { named: this.quizCorrect, count });
    // Nothing to count yet: an empty line, not a nought.
    return count === 0 ? '' : t(count === 1 ? 'hud.met.one' : 'hud.met.other', { count });
  }

  /** Name a crossing instead of asking about it: the rider has never met it, or it is their first ride. */
  _teachesCrossing(kind: 'water' | 'bridge', feature: RecallFeature): boolean {
    if (!this._teachRide) return false;
    if (!this._teachRide.firstRide && this._hasMetName(feature.name)) return false;
    this._revealName(feature.name);
    this._metMemo?.set(feature.name, true);
    this.recall?.expose?.(feature);
    this.quizFeedback = t(kind === 'bridge' ? 'ride.teach.bridge' : isBoat(this.travelMode) ? 'ride.teach.waterUnder' : 'ride.teach.waterCrossed',
      { name: this._shownName(feature.name) });
    return true;
  }

  /** Name the street now (the sign goes up as it would after a right answer) and file the meeting as exposure. */
  _teachName(name: string): void {
    this._showSign(name);
    if (this._teachRide && !this._teachRide.metNames.includes(name)) this._teachRide.metNames.push(name);
  }

  /** Put a street's sign up unasked: revealed for the ride, and filed as exposure. */
  _showSign(name: string): void {
    this.quizCurrentName = name;
    this._revealName(name);
    this._signReveal = { name, at: performance.now() };
    const feature = this.player ? this._recallFeatureAt(name, this.player.x, this.player.y) : null;
    if (feature) this.recall?.expose?.(feature);
    this._metMemo?.set(name, true);
  }

  /** A way's name as the street a rider would say: a deck named after its bridge gives the street it carries, or ''. */
  _streetNamed(raw: string, at: WorldPoint, heading: number): string {
    return isCar(this.travelMode) && isBridgeWayName(raw) ? this._carriedStreetAt(at.x, at.y, heading) : raw;
  }

  /** Street names along the planned route from the rider on, one every `stepM` metres, with the route index of each. */
  _routeNamesAhead(stepM: number, max = 600): { names: string[]; at: number[]; points: WorldPoint[] } {
    const names: string[] = [], at: number[] = [], points: WorldPoint[] = [];
    const path = this.routePath;
    if (!path || path.length < 2 || !this.player) return { names, at, points };
    const stepPx = stepM * PIXELS_PER_METER;
    for (let i = nearestRouteIndex(path, this.player).index; i < path.length - 1 && names.length < max; i++) {
      const a = path[i], b = path[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const heading = Math.atan2(b.y - a.y, b.x - a.x);
      for (let d = 0; d < len; d += stepPx) {
        const point = { x: a.x + (b.x - a.x) * (d / len), y: a.y + (b.y - a.y) * (d / len) };
        const road = this.track.getNearestRoad(point.x, point.y, heading);
        names.push(this._streetNamed((road && this.track.segments?.[road.segIdx]?.name) || '', point, heading));
        at.push(i);
        points.push(point);
      }
    }
    return { names, at, points };
  }

  /** Find where the planned route meets `name` again after leaving it; remember it for this route. */
  _planSecondChance(name: string): boolean {
    const path = this.routePath;
    this._secondChance = null;
    if (!name || !path || path.length < 2 || !this.player) return false;
    const { names, at } = this._routeNamesAhead(8);
    const hit = findSecondMeeting(names, name, 8);
    if (hit < 0) return false;
    this._secondChance = { name, afterIndex: at[hit], path };
    return true;
  }

  /** The destination as the comeback line names it; a held-back review stop is "the end of the ride". */
  _secondChancePlace(): string {
    const to = this.routeTo as { name?: string; reviewStop?: string } | null;
    return to?.name && !to.reviewStop ? to.name : t('ride.secondChance.end');
  }

  /** On the planned route past the second meeting's start, on the missed street: ask it again. */
  _armSecondChance(name: string): void {
    const chance = this._secondChance;
    if (!chance || chance.name !== name || !this.player) return;
    if (chance.path !== this.routePath) { this._secondChance = null; return; }
    if (nearestRouteIndex(chance.path, this.player).index < chance.afterIndex - 1) return;
    this._secondChance = null;
    this._secondChanceArmed = name;
    this.revealedNames.delete(name);
    this._mapLabelNames.delete(name);
  }

  _revealName(name: string): void {
    if (!name) return;
    this.revealedNames.add(name);
    this._mapLabelNames.add(name);
  }

  /**
   * Seed the map labels with everywhere the store already considers known, so
   * a learned street is named from the first frame rather than only after the
   * player happens to drive onto it. Places, not names: labelling the whole of
   * a long street because one junction was answered would hand the player the
   * answer to the far end before it was ever asked.
   */
  _refreshMasteredLabels(): void {
    this._mapLabelNames = new Set(this.revealedNames);
    this._knownPlaces = new Map();
    if (!this.recall || !this.recall.enabled) return;
    for (const place of this.recall.knownPlaces()) {
      this._rememberKnownPlace(place.name, place.center);
    }
  }

  _rememberKnownPlace(name: string, center: LatLon | null | undefined): void {
    const point = center && this._toWorld(center[0], center[1]);
    if (!point) return;
    const points = this._knownPlaces.get(name);
    if (points) points.push(point); else this._knownPlaces.set(name, [point]);
  }

  /** Is this label close enough to somewhere the player has proved they know it? */
  _isPlaceKnown(name: string, x: number, y: number): boolean {
    if (!window.CanalRecallStoreModule) return false;
    const radius = window.CanalRecallStoreModule.RECALL_LOCAL_RADIUS_METERS * PIXELS_PER_METER;
    return isPlaceKnown(this._knownPlaces.get(name), x, y, radius);
  }

  /** Distinguish proved knowledge from a recent miss. Both suppress an
   *  immediate repeat, but only the former may earn mastery treatment. */
  _recallStatusHere(name: string): RouteQuizRecallStatus {
    if (name && name === this._secondChanceArmed) return 'none';
    if (!this.recall || !this.recall.enabled || !this.player) return 'none';
    const feature = this._recallFeatureAt(name, this.player.x, this.player.y);
    if (!feature) return 'none';
    if (this.recall.isKnownHere(feature)) return 'known';
    return this.recall.isSuppressedHere(feature) ? 'learning' : 'none';
  }

  // ---- Bridge labels ----

  _bridgeGate(a: WorldPoint, b: WorldPoint): [WorldPoint, WorldPoint] {
    return bridgeGate(a, b, BRIDGE_GATE_HALF_WIDTH);
  }

  /**
   * A bridge named correctly keeps its label, the same way a learned waterway
   * does. It is map annotation, not HUD: drawn under the vehicle, kept faint,
   * and suppressed entirely near the vehicle, because a label sitting on top
   * of the boat hides the one thing the player is steering.
   */
  _renderBridgeLabels(): void {
    if (!this._learnedBridges || this._learnedBridges.size === 0 || !this.player) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (const bridge of this._learnedBridges.values()) {
      const point = bridge.labelPoint;
      if (!point) continue;
      const range = Math.hypot(point.x - this.player.x, point.y - this.player.y);
      if (range > BRIDGE_LABEL_RANGE) continue;
      const screen = this.camera.worldToScreen(point.x, point.y) as ScreenPointMaybeOff;
      if (hidesOffView(screen) || screen.x < 0 || screen.x > CANVAS_W || screen.y < 0 || screen.y > CANVAS_H) continue;
      // Fade in with distance from the vehicle: invisible where it would
      // overlap the boat or car, settled at a background weight beyond that.
      const clearance = Math.max(0, Math.min(1,
        (range - BRIDGE_LABEL_CLEARANCE) / BRIDGE_LABEL_CLEARANCE));
      if (clearance <= 0) continue;
      ctx.globalAlpha = 0.55 * clearance;
      const label = this._shownName(bridge.name);
      const width = ctx.measureText(label).width + 12;
      ctx.fillStyle = 'rgba(3,18,28,0.55)';
      roundRect(ctx, screen.x - width / 2, screen.y - 24, width, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#E7D5A3';
      ctx.fillText(label, screen.x, screen.y - 12);
    }
    ctx.restore();
  }

  // ---- The route question ----

  /**
   * The part of the question loop that must run on every racing frame, ferry
   * or not. `game.js` skips `_updateCanalQuiz` while the rider is aboard an IJ
   * ferry (nothing new may be asked mid-crossing), which also stopped the
   * clocks of a question opened just before boarding: its 12 s never counted,
   * and the "Passed" reveal waited for the ferry to end. A ferry frame now
   * ticks only what is already open.
   */
  _updateQuizOnFerry(dt: number): void {
    if (!this.player) return;
    this._tickFeedbackTimeout();
    if (this.quizPromptName && this._silentPass) this._updateSilentPass(dt);
  }

  _updateCanalQuiz(dt: number): void {
    if (!this.player) return;
    this._tickFeedbackTimeout();
    if (!this.quizPromptName && this._silentPass) this._silentPass = null;
    if (this.quizPromptName) {
      // A question is open (or a name is being withheld on a silent pass):
      // nothing else may ask until it is settled.
      this._updateSilentPass(dt);
      return;
    }
    // An open junction call is the question: the rider answers it by steering (junctionCallRuntime.ts).
    if (this._updateJunctionCall()) return;
    if (this._tryColdOpenReview()) return;
    const transitReady = !isTransit(this.travelMode) || this._transitQuizzesReady();
    if (isTransit(this.travelMode) && transitReady) {
      this._updateTransitStopQuiz();
      this._updateTransitTransferQuiz();
      this._updateTransitStreetQuiz();
    }
    const heading = this.player.angle;
    // On a bridge-named way this is the street the deck carries, or '' (the
    // deck is transparent): "which street?" never answers with a bridge name.
    const name = this._routeQuestionRoadName(heading);
    // Remember the street's line while still on the settled corridor, so the
    // question can tell a real turn from a name change straight ahead. The
    // name came from this same lookup, so it is answered from the frame cache.
    if (name && name === this.quizCurrentName) {
      this._quizCorridorHeading = headingAlongRoad(heading, this.track.getNearestRoad(this.player.x, this.player.y, heading)?.angle);
    }
    // Only worth a spatial query once there is a name that could become a
    // question; on most frames there is not.
    // A second chance (secondChance.ts): the missed street, met again further along the route, is asked again.
    if (name && name !== this.quizCurrentName) this._armSecondChance(name);
    const interesting = !!name && name !== this.quizCurrentName;
    const nearestRoad = interesting
      ? this.track.getNearestRoad(this.player.x, this.player.y, heading)
      : null;
    const transit = isTransit(this.travelMode);
    const decision = advanceRouteQuiz({
      candidateName: this.quizCandidateName,
      candidateSeconds: this.quizCandidateTimer,
      candidateMetres: this.quizCandidateMetres || 0,
    }, {
      roadName: name,
      currentName: this.quizCurrentName,
      headingOffRoad: nearestRoad ? headingOffRoad(this.player.angle, nearestRoad.angle) : null,
      speed: this.player.speed,
      alreadyRevealed: this.revealedNames.has(name),
      settleSeconds: transit ? Math.max(QUIZ_CANDIDATE_DELAY, 2.4) : QUIZ_CANDIDATE_DELAY,
      retestSeconds: QUIZ_RETEST_DELAY,
      // Street and water asks also settle on distance, so a fast rider is
      // asked a few metres into the street rather than at its far end. Transit
      // keeps its deliberate time-only pacing between line questions.
      movedMetres: Math.abs(this.player.speed) * dt / PIXELS_PER_METER,
      settleMetres: transit ? Infinity : ROUTE_QUIZ_SETTLE_METRES,
      retestMetres: transit ? Infinity : ROUTE_QUIZ_RETEST_METRES,
    }, dt, interesting ? this._recallStatusHere(name) : 'none');

    this.quizCandidateName = decision.state.candidateName;
    this.quizCandidateTimer = decision.state.candidateSeconds;
    this.quizCandidateMetres = decision.state.candidateMetres ?? 0;
    if (decision.action === 'idle') return;

    const profile = travelProfile(this.travelMode);
    if (decision.action === 'defer') {
      // A miss is suppressed briefly so the correction is not immediately
      // re-tested. Treat the corridor as handled without calling it learned.
      this.quizCurrentName = decision.name;
      if (isTransit(this.travelMode)) this._stickTransitLine(decision.name);
      return;
    }
    if (decision.action === 'adopt') {
      // A name the player has already proved they know is adopted with a quiet
      // wink instead of a full quiz. Encyclopedia stays closed here — the
      // postcard should feel earned from a real answer, not a drive-through.
      this.quizCurrentName = decision.name;
      this.learnedNames.add(decision.name);
      this._revealName(decision.name);
      if (isTransit(this.travelMode)) this._stickTransitLine(decision.name);
      this.quizFeedback = knowThisCornerFeedback(this._shownName(decision.name));
      return;
    }

    // Let the player get bearings before the first corridor ask.
    if (isTransit(this.travelMode) && !transitReady) return;

    // Transit line quizzes are spaced further apart than street settle asks.
    if (isTransit(this.travelMode)) {
      if (!gapElapsed('transit-line-quiz', this._lastTransitLineQuizAt, this.raceTime,
        window.CanalRecallTransit?.TRANSIT_LINE_QUIZ_COOLDOWN_S)) {
        this.quizCurrentName = decision.name;
        this._stickTransitLine(decision.name);
        return;
      }
      this._lastTransitLineQuizAt = this.raceTime;
    }

    // Name adoption above is heading-aware so a crossing cannot steal the
    // question. For the answer overlay, seed from the closest centreline with
    // that settled name so parallel OSM ways do not put the blue line beside
    // the road the rider is visibly on.
    const quizRoad = this.track.getNearestRoadForName(
      this.player.x, this.player.y, decision.name);
    const lineChoices = isTransit(this.travelMode)
      ? this._transitLineChoices(decision.name)
      : null;
    const routeBridge = isCar(this.travelMode)
      ? findBridgeRouteAt(
        this.bridges,
        decision.name,
        this.player,
        BRIDGE_GATE_HALF_WIDTH,
      )
      : null;
    const bridgeAlternatives = routeBridge
      ? pickDistractors(
        [...routeBridge.distractors, ...this.bridges.map(bridge => bridge.name)],
        decision.name,
        DISTRACTOR_COUNT,
        shuffle,
      )
      : [];
    // Below hard, a bridge's name is only asked when the bridge is famous
    // (notableBridges.ts); otherwise the name simply shows as the road.
    if (routeBridge && !bridgeNameAskable(this.routeDifficulty, decision.name, this.routeOptions.answerMode)) {
      this.quizCurrentName = decision.name;
      return;
    }
    // Route questions are rationed (questionBudget.ts) in every answer mode;
    // transit keeps its own stop and line cooldowns. A declined new name is
    // ridden past silently and said once the street is left.
    if (lineChoices === null) {
      // Teach, then test (design rethink change 1): a street met for the first time is named, not asked.
      if (this._teachesFirstMeeting(decision.name)) {
        this._teachName(decision.name);
        return;
      }
      // With junction calls a met street is asked at the turn onto it or not at all: no card stops the bike for it.
      if (this._junctionCallsOn()) { this._showSign(decision.name); return; }
      const verdict = this._budgetForRouteName(decision.name);
      if (verdict.action !== 'ask') {
        // Teach first: a met street that is not asked shows its sign at once, not "???" and its name afterwards.
        if (this._teachRide) { this._showSign(decision.name); return; }
        this.quizCurrentName = decision.name;
        if (verdict.action === 'reveal-after-pass') this._beginSilentPass(decision.name);
        return;
      }
      this._questionBudget = recordAsk(this._questionBudget || EMPTY_BUDGET, this.raceTime);
    }
    this._openQuizPrompt({
      kind: 'route',
      name: decision.name,
      subject: routeBridge ? 'bridge' : profile.quizRouteSubject,
      question: routeBridge ? t('ride.question.bridge') : profile.quizRouteQuestion,
      context: routeQuizContext({
        onBridge: !!routeBridge,
        transit: isTransit(this.travelMode),
        hadCorridor: !!this.quizCurrentName,
        corridorHeading: this._quizCorridorHeading ?? null,
        heading: headingAlongRoad(heading, nearestRoad?.angle),
      }),
      choices: routeBridge && bridgeAlternatives.length >= 2
        ? [decision.name, ...bridgeAlternatives]
        : lineChoices,
      segmentIndex: quizRoad ? quizRoad.segIdx : -1,
      pointIndex: quizRoad ? quizRoad.ptIdx : 0,
    });
  }

  /**
   * The name the route question settles on at the rider's position.
   * `getRoadName` is the OSM way's own name, and OSM names many decks after
   * the bridge (the Raadhuisstraat over the Keizersgracht is "Niek
   * Engelschmanbrug"). The deliberate bridge question ("Which bridge are you
   * on?") keeps the bridge's name; otherwise the deck answers with the street
   * it carries, or with no name so the street beyond is asked once the rider
   * is off it (bridgeStreetName.ts; user report 2026-10-16).
   */
  _routeQuestionRoadName(heading: number): string {
    if (!this.player) return '';
    const raw = this.track.getRoadName(this.player.x, this.player.y, heading) || '';
    if (!isCar(this.travelMode) || !isBridgeWayName(raw)) return raw;
    const player = this.player;
    return routeQuestionRoadName({
      rawName: raw,
      deliberateBridge: !!findBridgeRouteAt(this.bridges, raw, player, BRIDGE_GATE_HALF_WIDTH)
        && bridgeNameAskable(this.routeDifficulty, raw, this.routeOptions.answerMode),
      carriedStreet: () => this._carriedStreetAt(player.x, player.y, heading),
    });
  }

  /** The street the bridge-named way under a point carries, cached per way. */
  _carriedStreetAt(x: number, y: number, heading: number): string {
    const contact = this.track.getNearestRoad(x, y, heading);
    const index = this.track.roadIndex;
    if (!contact || !index) return '';
    if (!this._bridgeCarriedStreets || this._bridgeCarriedStreets.track !== this.track) {
      this._bridgeCarriedStreets = { track: this.track, bySegment: new Map() };
    }
    const cache = this._bridgeCarriedStreets.bySegment;
    let carried = cache.get(contact.segIdx);
    if (carried === undefined) {
      carried = carriedStreetName(bridgeWayNetwork(this.track.segments, index), contact.segIdx,
        { touchRadius: BRIDGE_END_TOUCH_METRES * PIXELS_PER_METER });
      cache.set(contact.segIdx, carried);
    }
    return carried;
  }

  /**
   * One overdue SRS name in the first minute — gated until the due place is
   * on the route or shown. Asking the name of an unseen place teaches false.
   */
  _tryColdOpenReview(): boolean {
    if ((this as { _delivery?: unknown })._delivery) return false;
    if (!COLD_OPEN_ENABLED) {
      this._coldOpenDone = true;
      return false;
    }
    if (this.quizPromptName || this._coldOpenDone) return false;
    if (this.raceTime < COLD_OPEN_MIN_S || this.raceTime > COLD_OPEN_WINDOW_S) return false;
    if (!this.recall || typeof this.recall.dueReviews !== 'function') {
      this._coldOpenDone = true;
      return false;
    }
    const profile = travelProfile(this.travelMode);
    const preferTypes = profile.learnedKind === 'water' ? ['canal', 'waterway', 'river']
      : profile.learnedKind === 'transit' ? ['line', 'stop', 'tram', 'subway']
        : ['street', 'road'];
    const pick = pickColdOpenReview({
      due: this.recall.dueReviews(),
      cityId: this.cityId || 'amsterdam',
      preferTypes,
    });
    this._coldOpenDone = true;
    if (!pick) return false;
    const world = this._toWorld(pick.center[0], pick.center[1]);
    const subject = pick.type === 'stop' ? 'stop'
      : (profile.learnedKind === 'transit' ? 'line' : profile.quizRouteSubject);
    this._openQuizPrompt({
      kind: 'route',
      name: pick.name,
      subject,
      question: 'Review — what is this place called?',
      context: 'Warm-up from your spaced list',
      choices: null,
      segmentIndex: -1,
      pointIndex: 0,
    });
    if (world) {
      // Keep the player moving; do not teleport. The question is the review.
    }
    return true;
  }

  _transitQuizzesReady(): boolean {
    const grace = window.CanalRecallTransit?.TRANSIT_ORIENTATION_GRACE_S ?? 18;
    return this.raceTime >= grace;
  }

  _stickTransitLine(name: string): void {
    if (!name) return;
    if (this._activeTransitLine !== name) {
      this._transitLineStickyAt = this.raceTime;
    } else if (this._transitLineStickyAt == null) {
      this._transitLineStickyAt = this.raceTime;
    }
    this._activeTransitLine = name;
  }

  _transitLineChoices(answer: string): string[] | null {
    const Transit = window.CanalRecallTransit;
    const load = this.osmLoader && this.osmLoader.transitLoad;
    const pool = (load && load.lineDistractors) || [];
    if (!Transit || !load) {
      const alternatives = pickDistractors(pool, answer, DISTRACTOR_COUNT, shuffle);
      return alternatives.length >= 2 ? [answer, ...alternatives] : null;
    }

    let nearStopId: string | null = null;
    if (this.player && load.stops && load.stops.length) {
      const radiusPx = (Transit.TRANSIT_STOP_QUIZ_RADIUS_M ?? 45) * PIXELS_PER_METER * 1.8;
      let bestDist = Infinity;
      for (const stop of load.stops) {
        const world = this._toWorld(stop.center[0], stop.center[1]);
        if (!world) continue;
        const dist = Math.hypot(world.x - this.player.x, world.y - this.player.y);
        if (dist > radiusPx || dist >= bestDist) continue;
        bestDist = dist;
        nearStopId = stop.stopId;
      }
    }

    const alternatives = Transit.lineQuizDistractorsAtHub
      ? Transit.lineQuizDistractorsAtHub(
        load,
        this.osmLoader.transitTransfers || null,
        answer,
        nearStopId,
        DISTRACTOR_COUNT,
        shuffle,
      )
      : (() => {
        const siblings = Transit.siblingLineNames
          ? Transit.siblingLineNames(load, answer)
          : [];
        return Transit.preferSiblingDistractors
          ? Transit.preferSiblingDistractors(answer, siblings, pool, DISTRACTOR_COUNT, shuffle)
          : pickDistractors(pool, answer, DISTRACTOR_COUNT, shuffle);
      })();
    return alternatives.length >= 2 ? [answer, ...alternatives] : null;
  }

  _updateTransitStopQuiz(): void {
    if (this.quizPromptName || !this.player) return;
    const Transit = window.CanalRecallTransit;
    const load = this.osmLoader && this.osmLoader.transitLoad;
    if (!Transit || !load || !load.stops || !load.stops.length) return;
    if (!gapElapsed('transit-stop-quiz', this._lastTransitStopQuizAt, this.raceTime,
      Transit.TRANSIT_STOP_QUIZ_COOLDOWN_S)) return;
    if (Math.abs(this.player.speed) > 80) return;

    const allowedIds = this._transitDestinationStopIds();
    if (allowedIds && allowedIds.size === 0) return;
    // Line first: stop quizzes wait until the corridor identity is sticky.
    if (!this._activeTransitLine) return;

    const radiusM = Transit.TRANSIT_STOP_QUIZ_RADIUS_M ?? 45;
    const radiusPx = radiusM * PIXELS_PER_METER;
    const playerDistToFinish = this.track.getDistanceToFinish(this.player.x, this.player.y);
    let best: { stop: { stopId: string; name: string; center: LatLon }; dist: number } | null = null;
    for (const stop of load.stops) {
      if (allowedIds && !allowedIds.has(stop.stopId)) continue;
      if (this._quizzedTransitStops && this._quizzedTransitStops.has(stop.stopId)) continue;
      if (this.revealedNames.has(stop.name)) continue;
      const world = this._toWorld(stop.center[0], stop.center[1]);
      if (!world) continue;
      const stopDistToFinish = this.track.getDistanceToFinish(world.x, world.y);
      if (Transit.isStopAheadTowardFinish
        && !Transit.isStopAheadTowardFinish(playerDistToFinish, stopDistToFinish)) {
        continue;
      }
      const dist = Math.hypot(world.x - this.player.x, world.y - this.player.y);
      if (dist > radiusPx) continue;
      if (!best || dist < best.dist) best = { stop, dist };
    }
    if (!best) return;

    const feature = {
      name: best.stop.name,
      type: 'stop',
      cityId: this.cityId || 'amsterdam',
      center: best.stop.center,
    };
    if (this.recall && this.recall.isSuppressedHere(feature)) return;

    this._quizzedTransitStops = this._quizzedTransitStops || new Set();
    this._quizzedTransitStops.add(best.stop.stopId);
    this._lastTransitStopQuizAt = this.raceTime;
    const pool = load.stopDistractors || [];
    const alternatives = pickDistractors(pool, best.stop.name, DISTRACTOR_COUNT, shuffle);
    this._openQuizPrompt({
      kind: 'route',
      name: best.stop.name,
      subject: 'stop',
      question: 'Which stop is this?',
      context: 'Approaching a stop',
      choices: alternatives.length >= 2 ? [best.stop.name, ...alternatives] : null,
    });
  }

  /**
   * Phase E: at a hub (or planned transfer stop), ask which other line you can
   * change to — still on a single-leg ride until the multi-leg path is driven.
   */
  _updateTransitTransferQuiz(): void {
    if (this.quizPromptName || !this.player) return;
    const Transit = window.CanalRecallTransit;
    const load = this.osmLoader && this.osmLoader.transitLoad;
    if (!Transit || !load || !this._activeTransitLine) return;
    if (!gapElapsed('transit-transfer-quiz', this._lastTransitTransferQuizAt, this.raceTime,
      Transit.TRANSIT_TRANSFER_QUIZ_COOLDOWN_S)) return;
    const afterLine = Transit.TRANSIT_TRANSFER_AFTER_LINE_S ?? 32;
    const stickyAt = this._transitLineStickyAt ?? -Infinity;
    if (this.raceTime - stickyAt < afterLine) return;
    if (Math.abs(this.player.speed) > 70) return;

    const plan = this._transitConnectionPlan;
    const radiusM = (Transit.TRANSIT_STOP_QUIZ_RADIUS_M ?? 45) * 1.15;
    const radiusPx = radiusM * PIXELS_PER_METER;
    const transfers = this.osmLoader.transitTransfers || null;

    let best: {
      stopId: string;
      stopName: string;
      answer: string;
      pool: string[];
      dist: number;
    } | null = null;

    for (const stop of load.stops) {
      if (this._quizzedTransitTransfers && this._quizzedTransitTransfers.has(stop.stopId)) continue;
      const world = this._toWorld(stop.center[0], stop.center[1]);
      if (!world) continue;
      const dist = Math.hypot(world.x - this.player.x, world.y - this.player.y);
      if (dist > radiusPx) continue;

      let answer: string | null = null;
      let pool: string[] = [];
      if (plan && plan.transferStopId === stop.stopId && plan.nextLineName) {
        const nextLine = plan.nextLineName;
        answer = nextLine;
        pool = Transit.transferTargetLines
          ? Transit.transferTargetLines(load, transfers, stop.stopId, this._activeTransitLine)
          : (load.lineDistractors || []);
        if (!pool.includes(nextLine)) pool = [...pool, nextLine];
      } else {
        const others = Transit.transferTargetLines
          ? Transit.transferTargetLines(load, transfers, stop.stopId, this._activeTransitLine)
          : (Transit.otherLinesAtStop
            ? Transit.otherLinesAtStop(load, stop.stopId, this._activeTransitLine)
            : []);
        if (others.length < 1) continue;
        // Prefer hubs with ≥2 other lines so the question is meaningful.
        if (others.length < 2 && !(plan && plan.transferStopId === stop.stopId)) continue;
        answer = others[Math.floor(Math.random() * others.length)]!;
        pool = others;
      }
      if (!answer) continue;
      if (!best || dist < best.dist) {
        best = { stopId: stop.stopId, stopName: stop.name, answer, pool, dist };
      }
    }
    if (!best) return;

    this._quizzedTransitTransfers = this._quizzedTransitTransfers || new Set();
    this._quizzedTransitTransfers.add(best.stopId);
    this._lastTransitTransferQuizAt = this.raceTime;
    const alternatives = Transit.preferSiblingDistractors
      ? Transit.preferSiblingDistractors(
        best.answer,
        best.pool.filter((name) => name !== best!.answer),
        load.lineDistractors || [],
        DISTRACTOR_COUNT,
        shuffle,
      )
      : pickDistractors(best.pool, best.answer, DISTRACTOR_COUNT, shuffle);
    this._openQuizPrompt({
      kind: 'route',
      name: best.answer,
      subject: 'line',
      question: 'Which line can you change to here?',
      context: `Transfer at ${best.stopName}`,
      choices: alternatives.length >= 2 ? [best.answer, ...alternatives] : null,
    });
  }

  /** Stop ids between origin and destination on the active corridor. */
  _transitDestinationStopIds(): Set<string> | null {
    const Transit = window.CanalRecallTransit;
    const load = this.osmLoader && this.osmLoader.transitLoad;
    if (!Transit || !load || !load.lines || !load.lines.length) return null;
    const plan = this._transitConnectionPlan;
    const leg = Transit.currentTransitLeg
      ? Transit.currentTransitLeg(plan, this._transitLegIndex || 0)
      : null;
    const fromId = leg?.fromStopId
      || Transit.resolveRouteStopId(load.stops, this.routeFrom);
    const toId = leg?.toStopId
      || Transit.resolveRouteStopId(load.stops, this.routeTo);
    const line = Transit.resolveActiveLine
      ? Transit.resolveActiveLine(
        load.lines,
        leg?.lineName || this._activeTransitLine || null,
        fromId,
        toId,
      )
      : load.lines.find((entry: { name: string }) => entry.name === (leg?.lineName || this._activeTransitLine))
        || load.lines[0];
    if (!line || !line.stopIds || !line.stopIds.length) return null;
    if (!fromId || !toId) return null;
    const ids = Transit.intermediateStopIds(line.stopIds, fromId, toId);
    return new Set(ids);
  }

  _updateTransitStreetQuiz(): void {
    if (this.quizPromptName || !this.player) return;
    const Transit = window.CanalRecallTransit;
    const index = this._corridorStreetIndex;
    if (!Transit || !index) return;
    if (!gapElapsed('transit-street-quiz', this._lastTransitStreetQuizAt, this.raceTime,
      Transit.TRANSIT_STREET_QUIZ_COOLDOWN_S)) return;
  // Prefer stop quizzes when both could fire; also wait until the line has
  // been asked/adopted so street questions do not race the first line ask.
  if (!this._activeTransitLine) return;
  if (!streetClearOfStop(this._lastTransitStopQuizAt, this.raceTime,
    Transit.TRANSIT_STOP_QUIZ_COOLDOWN_S)) return;
    if (Math.abs(this.player.speed) > 90) return;

    const radiusM = Transit.TRANSIT_STREET_QUIZ_RADIUS_M ?? 35;
    const radiusPx = radiusM * PIXELS_PER_METER;
    const nearest = Transit.nearestCorridorStreet(
      index, this.player.x, this.player.y, radiusPx,
    );
    if (!nearest) return;
    if (this._quizzedTransitStreets && this._quizzedTransitStreets.has(nearest.name)) return;
    if (this.revealedNames.has(nearest.name)) return;
    if (this.recall && this.recall.isSuppressedHere({
      name: nearest.name,
      type: 'street',
      cityId: this.cityId || 'amsterdam',
      center: this._toLatLon(this.player.x, this.player.y) || [52.37, 4.89],
    })) return;

    this._quizzedTransitStreets = this._quizzedTransitStreets || new Set();
    this._quizzedTransitStreets.add(nearest.name);
    this._lastTransitStreetQuizAt = this.raceTime;
    const pool = index.distractorsByName.get(nearest.name) || index.names;
    const alternatives = pickDistractors(pool, nearest.name, DISTRACTOR_COUNT, shuffle);
    this._openQuizPrompt({
      kind: 'route',
      name: nearest.name,
      subject: 'street',
      question: 'Which street is the tram on?',
      context: 'Along the corridor',
      choices: alternatives.length >= 2 ? [nearest.name, ...alternatives] : null,
    });
  }

  /**
   * Shared prompt plumbing for every kind of recall question.
   *
   * `subject` is what the answer *is* — a street, a bridge, or the waterway
   * you are crossing. It is the chip at the top of the card, because
   * "Crossing a bridge" as the headline above a water question used to read
   * as a question about the bridge. The question is the headline now and the
   * situation is the caption under it.
   */
  _openQuizPrompt({ kind, name, subject, question, context, choices = null, segmentIndex = -1, pointIndex = 0 }: {
    kind: QuizPromptKind;
    name: string;
    subject: QuizSubject;
    question: string;
    context: string;
    choices?: string[] | null;
    segmentIndex?: number;
    pointIndex?: number;
  }): void {
    // A delivery asks nothing, whichever kind of question comes by: a card would freeze the bike on every bridge.
    if (!this.player || (this as { _delivery?: unknown })._delivery) return;
    // A new question outlives the last answer's hold: its timer must not hide
    // this card (see the token in _submitCanalAnswer).
    this._answerHoldToken = (this._answerHoldToken || 0) + 1;
    this._pendingCrossing = null;
    this.quizPromptKind = kind;
    this.quizPromptName = name;
    this.quizPromptSubject = subject;
    this.quizPromptSegmentIndex = segmentIndex;
    this.quizPromptPointIndex = pointIndex;
    // Quiz owns the teaching band: drop stale feedback and any card still up.
    this.quizFeedback = '';
    this._answerReveal = null;
    document.getElementById('canal-card')?.classList.remove('answered');
    if (this._promptFeedback) this._promptFeedback.textContent = '';
    this._clearLandmarkNotice();
    this._neighborhoodNotice = null;
    this._neighborhoodNoticeTimer = 0;
    const speedBefore = this.player.speed;
    // Every question holds the vehicle until it is answered (user decision
    // 2026-10-13); the budget, not a moving card, keeps the ride flowing.
    this._silentPass = null;
    this.player.speed = 0;
    this.player.vx = 0;
    this.player.vy = 0;
    this._logPrompt({ name, kind, speedBefore });
    const chip = QUIZ_SUBJECTS[subject] || QUIZ_SUBJECTS.water;
    this._promptKind.dataset.kind = chip.kind;
    (this._promptKind.firstElementChild as HTMLElement).innerHTML = chip.icon;
    // The chip's own label and placeholder are read at ask time, so a question
    // asked after a language switch speaks the new language; a question already
    // on screen keeps the words it was asked in.
    const subjectKey = (SUBJECT_I18N[subject] ? subject : 'water') as keyof typeof SUBJECT_I18N;
    this._promptKindLabel.textContent = t(SUBJECT_I18N[subjectKey].label);
    this._promptHeading.textContent = question;
    this._promptQuestion.textContent = context;
    this._promptInput.setAttribute('aria-label', t(SUBJECT_I18N[subjectKey].placeholder));
    this._promptInput.placeholder = t(SUBJECT_I18N[subjectKey].placeholder);
    this._prompt.style.display = 'flex';
    const playerScreen = this.camera.worldToScreen(this.player.x, this.player.y);
    this._prompt.classList.toggle('dock-left', playerScreen.x > CANVAS_W / 2);
    this._promptInput.value = '';
    this._promptFeedback.textContent = '';
    const submit = document.getElementById('canal-submit');
    if (this.routeOptions.answerMode === 'multiple') {
      this._promptInput.style.display = 'none';
      if (submit) submit.style.display = 'none';
      this._promptChoices.style.display = 'grid';
      this._renderCanalChoices(name, choices);
    } else {
      this._promptChoices.style.display = 'none';
      this._promptInput.style.display = 'block';
      if (submit) submit.style.display = 'block';
      requestAnimationFrame(() => this._promptInput.focus());
    }
  }

  // ---- The question budget and the silent pass ----

  /** The frame-loop hook (`game.js` `_updateRacing`): every open question
   *  holds the vehicle; a silent pass only withholds a name. */
  _quizFreezesRide(): boolean {
    return questionFreezesRide(!!this.quizPromptName, !!this._silentPass);
  }

  /** Route questions per minute: an explicit `game.maxAsksPerMinute` (tests,
   *  experiments) wins, then the rider's setting, then the default. */
  _askBudgetPerMinute(): number | undefined {
    // A delivery round asks nothing on the way: its question is where, not what (deliveryRuntime.ts).
    if ((this as { _delivery?: unknown })._delivery) return 0;
    // Nor does a rider's first ride (teachFirst.ts).
    if (this._teachRide?.firstRide) return 0;
    if (typeof this.maxAsksPerMinute === 'number') return this.maxAsksPerMinute;
    const prefs = (this._overlay ?? window.CanalRecallOverlay?.getOverlay?.())?.store.getState().prefs;
    if (this._teachRide) return Math.min(TEACH_ASKS_PER_MINUTE, prefs?.maxAsksPerMinute ?? TEACH_ASKS_PER_MINUTE);
    return prefs?.maxAsksPerMinute;
  }

  /** Classify the name under the vehicle for the question budget. */
  _budgetForRouteName(name: string): BudgetDecision {
    // A promised second chance is kept whatever the budget.
    if (name && name === this._secondChanceArmed) return { action: 'ask', priority: 'review' };
    const key = this._normaliseCanalName(name);
    const due = !!this._routeReviewDue?.[key];
    const route = this._liveRoutePath;
    const onRoute = !route || route.length < 2 || !this.player
      || nearestRouteIndex(route, this.player).distance <= BUDGET_ON_ROUTE_PX;
    const event: NameEvent = {
      name,
      kind: due ? 'due-review' : 'new-unlearned',
      teachingStreet: onRoute,
    };
    return decideQuestion(this._questionBudget || EMPTY_BUDGET, event, this.raceTime, {
      maxAsksPerMinute: this._askBudgetPerMinute(),
    });
  }

  /** A new name the budget will not ask about: keep it hidden while the rider
   *  is on the street and say it in one line once they have left. */
  _beginSilentPass(name: string): void {
    this.quizPromptName = name;
    this.quizPromptKind = 'route';
    this._silentPass = beginSilentPass(name);
  }

  /** Per frame while a name is withheld: notice the street being left. */
  _updateSilentPass(dt: number): void {
    const state = this._silentPass;
    if (!state || !this.player) return;
    // The same name the question settled on, so riding onto a deck that
    // carries the withheld street does not count as leaving it.
    const roadName = this._routeQuestionRoadName(this.player.angle);
    const step = advanceSilentPass(state, { dt, roadName });
    this._silentPass = step.state;
    if (step.left) this._finishSilentPass();
  }

  /** The rider left the withheld street: grade `passed` (exposure), reveal. */
  _finishSilentPass(): void {
    const state = this._silentPass;
    if (!state || !this.player) return;
    const name = state.name;
    const recallFeature = this._recallFeatureAt(name, this.player.x, this.player.y, this.quizPromptSubject === 'bridge' ? 'bridge' : '');
    const result = CanalRecallAnswerPath.submitAnswer({
      correctName: name,
      displayName: this._shownName(name),
      answer: '',
      passed: true,
      score: {
        attempts: this.quizAttempts, correct: this.quizCorrect, points: this.quizPoints,
        streak: this.quizStreak, bestStreak: this.quizBestStreak,
      },
      difficultyMultiplier: 1,
      gameyFeatures: this.gameyFeatures,
      recallFeature,
      recallStore: this.recall,
      revealName: (revealed: string) => this._revealName(revealed),
      say: t,
    });
    void result;
    this.quizFeedback = t('answer.silentPass', { name: this._shownName(name) });
    this._silentPass = null;
    this.quizCurrentName = name;
    this.quizCandidateName = '';
    this.quizCandidateTimer = 0;
    this.quizCandidateMetres = 0;
    this.quizPromptName = '';
    this.quizPromptSubject = '';
    this.quizPromptSegmentIndex = -1;
    this.quizPromptPointIndex = 0;
    this._prompt.style.display = 'none';
    this._logPrompt({ name, kind: 'route', event: 'revealed' });
  }

  /** Plaque feedback is a line, not a state: it goes after FEEDBACK_TIMEOUT_SECONDS. */
  _tickFeedbackTimeout(): void {
    if (!this.quizFeedback || this.quizPromptName) {
      this._feedbackSince = null;
      this._feedbackText = '';
      return;
    }
    if (this._feedbackText !== this.quizFeedback) {
      this._feedbackText = this.quizFeedback;
      this._feedbackSince = this.raceTime;
      return;
    }
    if (feedbackExpired(this._feedbackSince, this.raceTime)) {
      this.quizFeedback = '';
      this._feedbackText = '';
      this._feedbackSince = null;
    }
  }

  /** What was asked, when, and whether the vehicle was stopped for it. Kept for
   *  the pacing e2e and for diagnosing "it keeps asking me" reports. */
  _logPrompt(entry: { name: string; kind: string; speedBefore?: number; event?: string }): void {
    const log = this._promptLog || (this._promptLog = []);
    log.push({
      at: this.raceTime, ...entry,
      speedAfter: entry.event ? undefined : this.player?.speed,
    });
    if (log.length > 200) log.shift();
  }

  // ---- The crossing question ----

  /**
   * Ask about the crossing the player just made — the water first, then the
   * bridge over it. Both travel modes are the same test: the hull or chassis
   * crosses the bridge's mapped centreline.
   */
  _updateBridgeQuiz(previousPosition: WorldPoint | null): void {
    if ((this as { _delivery?: unknown })._delivery) return;
    if (isTransit(this.travelMode)) return;
    // The recent track, kept every frame (questions or not), so a crossing is
    // judged on how the rider moved over the last CROSSING_TRAIL_METRES.
    const trail = this._crossingTrail || (this._crossingTrail = new TrackTrail(CROSSING_TRAIL_METRES * PIXELS_PER_METER * 1.5));
    if (previousPosition && this.player) {
      // A respawn or a new ride is a jump, not a track.
      if (Math.hypot(this.player.x - previousPosition.x, this.player.y - previousPosition.y) > 40 * PIXELS_PER_METER) trail.reset();
      trail.push(previousPosition);
    }
    if (this.quizPromptName || this._junctionLineEnd() || !this.bridges.length || !previousPosition || !this.player) return;
    if (Math.abs(this.player.speed) < 5) return;
    // Bridge questions are rationed. Crossing five bridges in a minute along a
    // canal ring produced five prompts, each one stopping the vehicle dead,
    // which is neither good teaching nor good driving.
    if (!gapElapsed('bridge-quiz', this._lastBridgeQuizAt, this.raceTime)) return;
    const movedBy = Math.hypot(this.player.x - previousPosition.x, this.player.y - previousPosition.y);
    if (movedBy <= 0) return;

    const byBoat = isBoat(this.travelMode);
    let closest: Bridge | null;
    let crossing: BridgeCrossing | null;
    if (byBoat) {
      closest = findCrossedBridge(this.bridges, previousPosition, this.player, true, BRIDGE_GATE_HALF_WIDTH);
      if (!closest) return;
      // Which of this bridge's crossings was it? "IJburglaan" is 66 mapped ways
      // making five separate bridges kilometres apart, and being asked for it
      // once taught one of them.
      crossing = CanalRecallBridges.nearestCrossing(
        closest.crossings, this.player.x, this.player.y, CROSSING_MATCH_RANGE) as BridgeCrossing | null;
    } else {
      // On the street a crossing must cross the water: riding along a canal
      // over a junction deck is not crossing it (Prinsengracht at the
      // Nieuwe-Wercksbrug, teaser 2026-10-22; recallRules.findWaterCrossing).
      const trailStart = trail.pointBack(this.player, CROSSING_TRAIL_METRES * PIXELS_PER_METER);
      const water = findWaterCrossing(this.bridges, previousPosition, this.player, {
        trailStart, deckRangePx: CROSSING_DECK_METRES * PIXELS_PER_METER, searchPx: CROSSING_MATCH_RANGE,
      });
      if (water) {
        closest = water.bridge;
        crossing = water.crossing;
      } else {
        closest = findGateCrossing(this.bridges, previousPosition, this.player, trailStart, BRIDGE_GATE_HALF_WIDTH);
        if (!closest) return;
        crossing = CanalRecallBridges.nearestCrossing(
          closest.crossings, this.player.x, this.player.y, CROSSING_MATCH_RANGE) as BridgeCrossing | null;
        // Where the water is mapped, only the water test may ask.
        if (crossing && crossing.waterLines && crossing.waterLines.length) return;
      }
    }
    if (!closest || !crossing) return;
    const key = `${closest.id}#${crossing.index}`;

    const water: RecallFeature | null = crossing.waterway ? {
      name: crossing.waterway,
      type: crossing.waterwayType || 'canal',
      cityId: this.cityId || 'amsterdam',
      center: crossing.center as LatLon,
    } : null;
    const bridgeFeature: RecallFeature = {
      name: closest.name, type: 'bridge', cityId: this.cityId || 'amsterdam', center: crossing.center as LatLon,
    };

    const kind = crossingQuestionKind({
      bridgeName: closest.name,
      hasWater: !!water,
      alreadyAsked: this._quizzedCrossings.get(key),
      byBoat,
      waterKnownHere: !!water && !!this.recall && this.recall.isKnownHere(water),
      waterSuppressedHere: !!water && !!this.recall && this.recall.isSuppressedHere(water),
      bridgeSuppressedHere: !!this.recall && this.recall.isSuppressedHere(bridgeFeature),
      bridgeAskable: bridgeNameAskable(this.routeDifficulty, closest.name, this.routeOptions.answerMode),
      currentRoadName: this.track.getRoadName(this.player.x, this.player.y, this.player.angle),
      quizCurrentName: this.quizCurrentName,
    });
    if (!kind) return;

    this._quizzedCrossings.set(key, kind);
    this._lastBridgeQuizAt = this.raceTime;
    const labelled = crossing as BridgeCrossing & { labelPoint?: WorldPoint };
    labelled.labelPoint = { x: this.player.x, y: this.player.y };

    const answer = kind === 'water' && water ? water.name : closest.name;
    if (this._teachesCrossing(kind, kind === 'water' && water ? water : bridgeFeature)) return;
    const pool = kind === 'water' ? crossing.waterDistractors : closest.distractors;
    const alternatives = pickDistractors(pool, answer, DISTRACTOR_COUNT, shuffle);
    this._openQuizPrompt({
      kind: kind === 'water' ? 'crossing-water' : 'bridge',
      name: answer,
      subject: kind === 'water' ? 'water' : 'bridge',
      question: kind === 'water'
        ? (byBoat ? 'Which water are you on?' : 'Which waterway are you crossing?')
        : 'Which bridge is this?',
      context: byBoat ? 'Passing under a bridge' : 'Crossing a bridge',
      choices: alternatives.length >= 2 ? [answer, ...alternatives] : null,
    });
    this._pendingCrossing = { bridge: closest as Bridge, crossing: labelled, key, water };
  }

  // ---- Answer choices ----

  _renderCanalChoices(correctName: string, explicitChoices: string[] | null = null): void {
    if (explicitChoices) {
      this._renderChoiceButtons(shuffle([...explicitChoices]));
      return;
    }
    if (!this.player) return;
    const player = this.player;
    const nearbyNames = this.track.segments
      .filter(segment => segment.points.some(point =>
        Math.hypot(point.x - player.x, point.y - player.y) < CHOICE_POOL_RADIUS))
      .map(segment => segment.name)
      .filter((name): name is string => !!name);
    const alternatives = pickDistractors(nearbyNames, correctName, DISTRACTOR_COUNT, shuffle);
    this._renderChoiceButtons(shuffle([correctName, ...alternatives]));
  }

  _renderChoiceButtons(choices: string[]): void {
    this._choiceOrder = choices;
    this._promptChoices.replaceChildren(...choices.map((name, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'canal-choice';
      // The number is the keyboard shortcut, so show it on the button.
      const key = document.createElement('span');
      key.className = 'canal-choice-key';
      key.textContent = String(index + 1);
      button.dataset.name = name;
      button.append(key, document.createTextNode(this._shownName(name)));
      button.addEventListener('click', () => this._submitCanalAnswer(name));
      return button;
    }));
  }

  /** Turn the choice buttons into the correction: the right one marked, a
   *  wrong pick struck through, and every button inert for the hold. */
  _markAnsweredChoices(correctName: string, answer: string | null, correct: boolean): void {
    const card = document.getElementById('canal-card');
    if (card) {
      // The "Riding on" bar drains over the same hold that closes the card.
      card.style.setProperty('--answer-hold', `${correct ? ANSWER_HOLD_CORRECT : ANSWER_HOLD_WRONG}ms`);
      card.classList.add('answered');
    }
    if (!this._promptChoices) return;
    const normalise = (value: string | null | undefined) => (value || '').trim().toLowerCase();
    for (const node of Array.from(this._promptChoices.children)) {
      const button = node as HTMLButtonElement;
      const name = button.dataset.name || '';
      button.disabled = true;
      button.classList.toggle('is-correct', name === correctName);
      button.classList.toggle('is-wrong', !correct && !!answer && normalise(name) === normalise(answer) && name !== correctName);
    }
  }

  /** 1-4 answer the open multiple-choice question without reaching for the
   *  mouse; 0 says so when you do not know it, which is a real answer of its
   *  own. */
  _handleChoiceShortcut(): void {
    // A silent pass has no card: its keys are free.
    if (!this.quizPromptName || this._silentPass) return;
    if (this.input.wasPressed('Digit0') || this.input.wasPressed('Numpad0')) {
      this._submitCanalAnswer(null, true);
      return;
    }
    if (this.routeOptions.answerMode !== 'multiple') return;
    if (!this._choiceOrder || this._choiceOrder.length === 0) return;
    for (let index = 0; index < Math.min(this._choiceOrder.length, 4); index++) {
      if (this.input.wasPressed(`Digit${index + 1}`) || this.input.wasPressed(`Numpad${index + 1}`)) {
        this._submitCanalAnswer(this._choiceOrder[index]);
        return;
      }
    }
  }

  _normaliseCanalName(value: string): string {
    return CanalRecallAnswerPath.normaliseAnswer(value);
  }

  // ---- Filing the answer ----

  /**
   * `noIdea` is the player saying they do not know, which is different from
   * answering wrong. A four-option question is guessable one time in four, and
   * a lucky guess used to retire the street outright — it counted as
   * knowledge, stopped being asked, and put its name on the map. So the honest
   * answer has to be strictly better than guessing or nobody will ever press
   * it: it costs no accuracy, because you did not answer, and it schedules the
   * name to come back in ten minutes. Guessing wrong costs accuracy and the
   * streak; guessing right when you did not know quietly poisons the whole
   * review schedule.
   */
  _submitCanalAnswer(selectedAnswer: string | null, noIdea = false): void {
    if (!this.quizPromptName || !this.player || this._silentPass) return;
    // "Which building is this?" files a stamp, not a street (landmarkQuestionRuntime.ts).
    if (this.quizPromptKind === 'landmark') { this._submitLandmarkAnswer(selectedAnswer, noIdea); return; }
    this._silentPass = null;
    const correctName = this.quizPromptName;
    const answer = selectedAnswer == null ? this._promptInput.value : selectedAnswer;
    // A crossing answer belongs to the crossing, not to wherever the vehicle
    // rolled to a stop; everything else belongs to where the player was.
    const pending: PendingCrossing | null = this._pendingCrossing;
    const isStopQuiz = this._promptKind?.dataset?.kind === 'stop'
      || this.quizPromptSubject === 'stop';
    const isStreetQuiz = this._promptKind?.dataset?.kind === 'street'
      || this.quizPromptSubject === 'street';
    const isLineQuiz = this.quizPromptSubject === 'line'
      || (!isStopQuiz && !isStreetQuiz && isTransit(this.travelMode)
        && this._promptKind?.dataset?.kind === 'line');
    let recallFeature: RecallFeature | null;
    if (pending && this.quizPromptKind === 'crossing-water') {
      recallFeature = pending.water;
    } else if (pending && this.quizPromptKind === 'bridge') {
      recallFeature = {
        name: correctName, type: 'bridge', cityId: this.cityId || 'amsterdam',
        center: pending.crossing.center as LatLon,
      };
    } else if (isStopQuiz) {
      const load = this.osmLoader && this.osmLoader.transitLoad;
      const stop = load && load.stops && load.stops.find((s: { name: string }) => s.name === correctName);
      recallFeature = {
        name: correctName,
        type: 'stop',
        cityId: this.cityId || 'amsterdam',
        center: (stop && stop.center) || this._toLatLon(this.player.x, this.player.y) || [52.37, 4.89],
      };
    } else {
      recallFeature = this._recallFeatureAt(
        correctName,
        this.player.x,
        this.player.y,
        this.quizPromptSubject === 'bridge' ? 'bridge' : '',
      );
    }
    const result = CanalRecallAnswerPath.submitAnswer({
      correctName,
      // A bridge is asked under its official spelling and typed either way.
      displayName: this._shownName(correctName),
      acceptedAnswers: acceptedBridgeAnswers(bridgeDisplayNamesOf(this.bridges), correctName),
      say: t,
      answer,
      noIdea,
      score: {
        attempts: this.quizAttempts,
        correct: this.quizCorrect,
        points: this.quizPoints,
        streak: this.quizStreak,
        bestStreak: this.quizBestStreak,
      },
      difficultyMultiplier: DIFFICULTY_SCORE_MULTIPLIERS[this.routeDifficulty] || 0.85,
      noveltyMultiplier: (this._routeMastery[this._normaliseCanalName(correctName)] || 0) < 0.5 ? 1.15 : 1,
      cycleTrackMultiplier: (() => {
        if (!isCar(this.travelMode) || !this.player) return 1;
        const road = this.track.getNearestRoad(this.player.x, this.player.y, this.player.angle);
        const segment = road && this.track.segments?.[road.segIdx];
        return segment?.separatedCycleTrack ? CYCLE_TRACK_ANSWER_MULTIPLIER : 1;
      })(),
      gameyFeatures: this.gameyFeatures,
      recallFeature,
      recallStore: this.recall,
      revealName: (name: string) => this._revealName(name),
      markLearned: (name: string) => {
        if (this._rideNamedNames && !this._rideNamedNames.includes(name)) this._rideNamedNames.push(name);
        if (isStopQuiz) {
          this.learnedStopNames = this.learnedStopNames || new Set();
          this.learnedStopNames.add(name);
        } else {
          this.learnedNames.add(name);
        }
      },
      rememberKnownPlace: (name: string, center: LatLon) => this._rememberKnownPlace(name, center),
    });
    const correct = result.wasCorrect;
    // A right answer screws the street's sign onto the plaque (enamelSign.ts).
    if (correct) this._signReveal = { name: correctName, at: performance.now() };
    if (correctName === this._secondChanceArmed) this._secondChanceArmed = null;
    // A miss says when the street will be back, when the route meets it again (secondChance.ts).
    const comeback = !correct && !isStopQuiz && this.quizPromptKind === 'route' && this.quizPromptSubject !== 'bridge'
      ? this._planSecondChance(correctName) : false;
    window.CanalRecallAnalytics?.answer(this, correct, noIdea);
    this.quizAttempts = result.attempts;
    this.quizCorrect = result.correct;
    this.quizPoints = result.points;
    this.quizStreak = result.streak;
    this.quizBestStreak = result.bestStreak;
    this.quizFeedback = comeback ? `${result.feedback} ${t('ride.secondChance', { place: this._secondChancePlace() })}` : result.feedback;
    this._promptFeedback.textContent = this.quizFeedback;
    this._promptFeedback.style.color = result.feedbackColor;
    this._markAnsweredChoices(correctName, answer, correct);
    // Keep the answered feature lit through the hold, so a miss shows *where*
    // the right canal/street runs, not only its name. Safe: it is answered.
    this._answerReveal = {
      name: correctName,
      segmentIndex: this.quizPromptSegmentIndex,
      pointIndex: this.quizPromptPointIndex,
    };
    // And paint its name on the road for a few seconds, right or wrong.
    this._answerStamp = this.quizPromptSegmentIndex >= 0 ? {
      name: correctName,
      label: this._shownName(correctName),
      segmentIndex: this.quizPromptSegmentIndex,
      correct,
      until: this.raceTime + ANSWERED_STREET_SECONDS,
    } : null;
    // Feedback owns the band for the hold; do not leave a museum card waiting
    // to reappear the moment the prompt hides.
    this._clearLandmarkNotice();
    this._neighborhoodNotice = null;
    this._neighborhoodNoticeTimer = 0;
    // Neither a bridge nor the water beneath it is what the wheels are on:
    // keep the waterway/street the player is actually travelling, or the route
    // quiz re-fires the moment the prompt closes. Stop/street overlays on a
    // transit hop likewise must not displace the corridor line identity.
    const atCrossing = this.quizPromptKind === 'bridge' || this.quizPromptKind === 'crossing-water';
    // A bridge named correctly earns its own story: why it is called that
    // (203 of the 300 quiz bridges have one, from the municipal register).
    const learnedBridge = this.quizPromptKind === 'bridge' && correct ? correctName : '';
    // So is the water under it. On a bike this is the only moment a canal's
    // name is learned, and it used to earn no card at all (2026-09-30).
    const learnedWater = this.quizPromptKind === 'crossing-water' && correct ? correctName : '';
    if (!atCrossing && !isStopQuiz && !isStreetQuiz) {
      this.quizCurrentName = correctName;
      if (isTransit(this.travelMode) || isLineQuiz) {
        this._stickTransitLine(correctName);
      }
    } else if (this.quizPromptKind === 'bridge' && correct && pending) {
      this._learnedBridges.set(pending.key, {
        name: correctName, labelPoint: pending.crossing.labelPoint,
      });
      // If the bridge carries the name of the road under the wheels, that name
      // is now answered — otherwise the street quiz asks for it again on the
      // very next frame.
      if (this.track.getRoadName(this.player.x, this.player.y, this.player.angle) === correctName) {
        this.quizCurrentName = correctName;
      }
    }
    this._pendingCrossing = null;
    this.quizPromptKind = 'route';
    this.quizCandidateName = '';
    this.quizCandidateTimer = 0;
    this.quizCandidateMetres = 0;
    this.quizPromptName = '';
    this.quizPromptSubject = '';
    this.quizPromptSegmentIndex = -1;
    this.quizPromptPointIndex = 0;
    // "Not quite — this is Lijnbaansgracht" is the single most useful sentence
    // in the game, and it used to vanish in 650 ms. A correction now stays up
    // long enough to actually read the name that was missed.
    const learnedRoute = !atCrossing && !isStopQuiz ? correctName : '';
    const profile = travelProfile(this.travelMode);
    const learnedRouteType = isStreetQuiz ? 'street'
      : profile.learnedKind === 'street' ? 'street'
        : profile.learnedKind === 'transit' ? 'line' : 'water';
    // The hold ends by hiding the card, unless another question opened since:
    // crossing a bridge during the hold opened the bridge question, which
    // freezes the bike, and this timer then hid its card. The bike stood on
    // the bridge behind a question nobody could see (user reports 2026-10-01,
    // "stuck on this bridge", Sint Antoniessluis and others).
    const holdToken = this._answerHoldToken = (this._answerHoldToken || 0) + 1;
    setTimeout(() => {
      if (!answerHoldMayHide(holdToken === this._answerHoldToken, !!this.quizPromptName, !!this._silentPass)) return;
      this._prompt.style.display = 'none';
      document.getElementById('canal-card')?.classList.remove('answered');
      this._answerReveal = null;
      this.quizFeedback = '';
      if (typeof this._reclaimKeyboardFocus === 'function') this._reclaimKeyboardFocus();
      else this.canvas.focus();
      if (learnedRoute && correct) this._showStreetKnowledge(learnedRoute, learnedRouteType, true);
      else if (learnedBridge) this._showStreetKnowledge(learnedBridge, 'bridge', true);
      else if (learnedWater) this._showStreetKnowledge(learnedWater, 'water', true);
    }, correct ? ANSWER_HOLD_CORRECT : ANSWER_HOLD_WRONG);
  }
}

installJunctionCalls(GameRecallRuntime);

window.CanalRecallGameModules = window.CanalRecallGameModules || [];
window.CanalRecallGameModules.push(GameRecallRuntime);
