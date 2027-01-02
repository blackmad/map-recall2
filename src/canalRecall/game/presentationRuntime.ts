// Frame composition, the menu, the pause overlay and the arrival card.
//
// The browser-facing half. What the trip is *graded* on lives in
// `routeRibbon.ts` and what the player has collected lives in
// `progressStore.ts`, both tested without a canvas. This file decides where
// things sit on screen and paints them.
//
// Methods are copied onto `Game.prototype` by `game.js`, so `this` is the Game
// instance. The interface merged into the class below is what types it.

import { hasWorldCamera } from '../engine/worldViewApi';
import { HOLD_FROM, holdProgress } from './loadProgress';
import { clearCanvas2d } from '../clearCanvas2d';
import { fpsLabelCapsFromQuery, type FpsLabelCaps } from '../engine/fpsCamera';
import { hidesOffView } from './offView';
import { RoadArrow, roadArrowOn, type RoadArrowView } from '../roadArrow';
import {
  computeRouteRibbon,
  idealRouteLength,
  type RouteRibbon,
} from './routeRibbon';
import {
  explorationGain,
  getBestTime,
  mergeExploration,
  pixelsToMiles,
  readExploration,
  recordBestTime,
  saveExploration,
  type Exploration,
  type ExplorationGain,
} from './progressStore';
import { notePlaceDay, placeStreakLabel, readPlaceStreak } from './placeStreak';
import {
  readPassport,
  savePassport,
  stampNewNeighborhoods,
} from './neighborhoodPassport';
import { drawArrivalStamp, ARRIVAL_STAMP_HEIGHT } from '../stampArrival';
import { loadStampArt } from '../stampArtLoader';
import { stampCount } from '../stampAlbum';
import { finishStory } from './finishStory';
import { missionBrief } from './missionBrief';
import { introFrame, introOverview, introPlan, playerZoom } from './introFlight';
import { loadQuipAlpha, loadQuipKey, loadQuipOffset } from './loadQuips';
import { neighborhoodAt } from './landmarkData';
import { nextLoadFact } from './loadFacts';
import { drawLoadRow, releaseLoadRow, startLoadRow, stepLoadRow } from './loadRow';
import { introHoldCapMs, revealDissolveAlpha, startHoldCapMs, startHoldEnabled, startHoldMessageKey, startHoldTickDue, startHoldTicks } from '../engine/startHold';
import { boatZoomScale, ferryZoomScale, transitZoomScale, vehicleZoomScale } from './vehicleZoomScale';
import { drawVehicleGlyph, glyphLengthPx, glyphTransform } from './vehicleGlyph';
import { glyphBox, StartTagLatch, startTagCentreY, type ScreenBox } from './vehicleScreenBox';
import { COLD_OPEN_ENABLED } from './coldOpenReview';
import { isCar, isBoat, isTransit, isPitchedView } from './modes';
// Free Ride's methods ride in this bundle (they draw over this frame).
import { installFreeRide } from './freeRideRuntime';
import { installChainedRun } from './chainedRunRuntime';
import { installDelivery, type DeliveryRound } from './deliveryRuntime';
import { installPlaceJump } from './placeJump';
import { readSightings, sightingCredit } from './landmarkQuestion';
import { withheldNames } from '../ownMap/labelPolicy';
import { cardWithheldNames, textSpoils } from './cardSpoilers';
import type { LandmarkHost } from './host';
import { StreetStoryCue, streetStoryLine } from './streetStory';
import { routeKnowledgeFor } from './routeKnowledge';
import { LEAVE_SECONDS } from './landmarkNotice';
import { zoomBadgeShouldFlash, zoomBadgeText } from '../hudCopy';
import { travelProfile } from './travelProfile';
import { routePlaqueName } from './recallRules';
import { freeRidePlaqueName, HOLD_METRES, namedWayBeside, PlaqueNameHold, unnamedWayKey } from './freeRidePlaque';
import { walkNoticeKey, type WalkKind } from '../routing/walkBridges';
import { bridgeDisplayNamesOf, displayBridgeName } from '../bridgeDisplayNames';
import { buurtFinishBlurb, finishBlurb } from './finishBlurb';
import { fitFinishTitle, type FinishTitleLayout } from './finishTitle';
import { commitShownFact } from '../facts/factStore';
import { StreetLabelCandidates } from './streetLabelCandidates';
import { bikeDockBeacons, waterDockBeacons, type HorizonBeacon, type OffscreenDockHint } from '../ferry/horizonBeacons';
import { handoverNoticeState, isHandoverCameraActive } from '../ferry/handover';
import { ferryLinksOf, ferryPiersOf, type FerryTrack } from '../ferry/travel';
import { occlusionWanted, StreetLabelOcclusion } from '../labels/streetLabelOcclusion';
import { StreetLabelPlacement } from '../labels/labelFade';
import { steepLineCapFromQuery } from '../labels/labelSteep';
import type { PresentationHost, Vehicle } from './host';
import type { Landmark } from './worldTypes';
import { canShowMiniMap, canShowPoiLabels, type TeachingGateInput } from './teachingSurface';
import { bicycleRestrictionNotice } from '../routing/bikeAccess';
import { mapLabelSpoils, maskSpoiledName } from '../orientationPois';
import { bearingAfterTwist, startTwist, twistStep, wheelTwistDegrees, WHEEL_PINCH_GRACE_MS } from './trackpadTwist';
import { easeSightline, landmarkSightline, relativeTo, NO_SIGHTLINE, type SightlineView } from './landmarkSightline';
import { nearestRouteIndex, RADAR_RADIUS_M, radarLocal, radarRadiusForSpeed, RadarMap } from './radar';
import { gameWorldToLngLat, type GameLoaderFrame } from '../ownMap/frame';
import { revealOnEnter, utilityBlockedByCards, utilityVisibility } from './utilityTuck';
import { CATALOGS, language, t as tr, type MessageKey } from '../../i18n/index.ts';
import { placeName } from './landmarkNamesNl.ts';
import { kindLabel } from '../cardKindLabel.ts';
import { extendShareTrail } from '../shareCard';
import { fitFooterItems, type FooterItem } from './footerFit';
import { drawKeycapAction } from './keycapAction';
import { formatRideDistance } from './rideDistance';
import { remainingRouteDistance } from './routeRemaining';
import { bendAhead, chaseCloseEnabled, closenessTarget, stepCloseness } from '../drive/chaseCloseness';
import { arrivalActions, domToCanvasBounds, inkMap, numbersLine, signStrip, type ArrivalCardModel } from './arrivalCard';
import { drawMapTag } from './mapMarker';
import { measureRideCards, needleDegrees, rideHudModel, rideHudOn, type RideCards, type RideHudGoal } from './rideHud';
import { pauseStatsText, type PauseAction, type PauseCardModel } from './pauseCard';
import { urlParams } from '../urlParams';

let steepCapCache: { cap: number | null } | null = null;
/** `?labelSteep` once per page (labels/labelSteep.ts). */
const steepCap = (): number | null => (steepCapCache ??= { cap: (() => { try { return steepLineCapFromQuery(globalThis.location?.search ?? ''); } catch { return steepLineCapFromQuery(''); } })() }).cap;

/** How near a boat dock has to be to show on a ride that is going somewhere else. */
const RIDE_DOCK_M = 40;

/** Safari's trackpad / multi-touch gesture event (not in lib.dom). */
interface SafariGestureEvent extends UIEvent { rotation: number; scale: number }

/** One measured band of the arrival card. Each block reports its own height so
 *  the card measures itself, instead of keeping a stack of hand-tuned offsets
 *  in step with the layout below. */
interface CardBlock {
  height: number;
  /** Draw a divider above this block, and give it a wider lead. */
  rule?: boolean;
  draw(top: number): void;
}

// Arrival-card type on the daylight paper plate (ink / copper). Card fill
// itself comes from `hud.paperCard` → `hudSurface`.
const INK = '#1f1c17';
const MUTED = '#5f584d';
const BODY = '#2e2a23';
const ACCENT = '#8a4a18';
const GOOD = '#8a4a18';
// Button fill under ink text: copper-mid, 5.6:1 with INK (the darker accent was 4.0:1).
const COPPER = '#c9844a';
const RULE = 'rgba(31,28,23,0.16)';
/** How long a tap or mouse move keeps the settings/help buttons up mid-ride. */
const UTILITY_REVEAL_MS = 3000;
/** Within 150 m (3 px/m) of a dockable pier the aboard notice names it and its distance. */
const FERRY_DOCK_HINT_PX = 150 * 3;
/** The own-map overview extract the riding radar draws from (Amsterdam only). */
const RADAR_OVERVIEW_URL = '../data/extracts/amsterdam/own-map-v1/overview.json.gz';
/** Steering keys never wake the utilities; every other key does. */
const STEERING_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D', ' ', 'Shift']);

export interface GamePresentationRuntime extends PresentationHost {}

/** `?fpsZoom=0`: zoom inside the first-person view moves the game zoom (and a plain wheel pans), as before. */
let chaseCloseOn: boolean | undefined;

/** `?arrivalCard=canvas` keeps the old canvas-drawn arrival card (design rethink 2026-12-17 moved it to the overlay). */
function arrivalCardOnCanvas(): boolean {
  try { return urlParams(globalThis.location?.search ?? '').get('arrivalCard') === 'canvas'; } catch { return false; }
}

function fpsZoomOn(): boolean {
  try { return urlParams(globalThis.location?.search ?? '').get('fpsZoom') !== '0'; } catch { return true; }
}
/** `?fpsRiderFx=0`: the rider's canvas puffs, skid marks and glyph are drawn in first person too, as before. */
function fpsRiderFxHidden(): boolean {
  try { return urlParams(globalThis.location?.search ?? '').get('fpsRiderFx') !== '0'; } catch { return true; }
}
/** `?fpsDrag=0`: a drag in first person pans the camera off the rider (leaving first person), as before. */
function fpsDragOn(): boolean {
  try { return urlParams(globalThis.location?.search ?? '').get('fpsDrag') !== '0'; } catch { return true; }
}
let hudLabelCaps: FpsLabelCaps | null | undefined;
/** The first-person label caps for the canvas street names (read once; `?fpsLabels=0`: none). */
function fpsHudLabelCaps(): FpsLabelCaps | null {
  if (hudLabelCaps === undefined) { try { hudLabelCaps = fpsLabelCapsFromQuery(globalThis.location?.search ?? ''); } catch { hudLabelCaps = null; } }
  return hudLabelCaps;
}
/** A wheel event's vertical delta in CSS px (line mode x40, page mode x800). */
function wheelDeltaPx(event: WheelEvent): number {
  return event.deltaMode === 1 ? event.deltaY * 40 : event.deltaMode === 2 ? event.deltaY * 800 : event.deltaY;
}

export class GamePresentationRuntime {
  /** Return focus to the canvas after a card action so keyboard driving resumes. */
  _reclaimKeyboardFocus(): void {
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== this.canvas) active.blur();
    try { this.canvas.focus({ preventScroll: true }); }
    catch { this.canvas.focus(); }
  }

  /** Logical canvas coordinates shared by mouse, pointer, and touch input. */
  _eventPoint(event: MouseEvent | PointerEvent | Touch): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    return { x: (event.clientX - rect.left) * CANVAS_W / rect.width, y: (event.clientY - rect.top) * CANVAS_H / rect.height };
  }

  // ---- Start-of-ride orientation flight ----

  /** Open the ride on an overview of start and destination, then fly down.
   *  Automated browsers skip it — dozens of specs inspect the driving camera
   *  straight after spawning — unless they set `__canalRecallForceIntro`. */
  _beginIntro(): void {
    const prepared = this._introPrepared;
    this._introPrepared = null;
    this._intro = null;
    // A ride on from the finish card skips the overview (user 2026-10-16).
    const skip = this._skipNextIntro;
    this._skipNextIntro = false;
    const planned = skip ? null : prepared || this._planIntro();
    if (!planned) {
      this.camera.introOverview = 0;
      return;
    }
    this._intro = { plan: planned.plan, elapsed: 0, playZoom: planned.playZoom, overview: 1 };
    this.camera.resetPan();
    this.camera.rotation = 0;
    this.camera.introOverview = 1;
    this._applyIntroCamera(planned.plan.from.x, planned.plan.from.y, planned.plan.from.zoom);
  }

  /** The overview framing for this ride, or null when there is no flight. */
  _planIntro(): { plan: import('./introFlight').IntroPlan; playZoom: number } | null {
    const player = this.player;
    const finish = this.track?.finishPoint;
    if (!player || !finish) return null;
    const forced = (window as unknown as { __canalRecallForceIntro?: boolean }).__canalRecallForceIntro;
    if (navigator.webdriver && !forced) return null;
    this._syncHudLayout();
    const layout = this._hudRects();
    const top = layout.destinationInRecall
      ? layout.recall.y + layout.recall.height
      : Math.max(layout.recall.y + layout.recall.height, layout.destination.y + layout.destination.height);
    const bottom = layout.dpad ? CANVAS_H - layout.dpad.bounds.y : 40;
    const playZoom = this.camera.zoom;
    const start = { x: player.x, y: player.y };
    const box = { width: CANVAS_W, height: CANVAS_H, top: top + 8, bottom: bottom + 8 };
    let from = introOverview(start, finish, box, playZoom);
    // Fit through the projection actually drawn, not the flat maths: aim,
    // measure where the two pins land, refit with the measured scale. Two
    // rounds converge; the flat guess alone was ~2× off on a retina desktop.
    const previous = { introOverview: this.camera.introOverview, rotation: this.camera.rotation };
    this.camera.introOverview = 1;
    this.camera.rotation = 0;
    for (let round = 0; round < 2; round++) {
      this._applyIntroCamera(from.x, from.y, from.zoom);
      this.vectorMap.sync(this.camera, this.osmLoader, this.canvas);
    this.vectorMap.setFerryTerminals?.(this.track, this.osmLoader);
      const a = this.camera.worldToScreen(start.x, start.y);
      const b = this.camera.worldToScreen(finish.x, finish.y);
      const worldSpan = Math.hypot(finish.x - start.x, finish.y - start.y) * from.zoom;
      const scale = Math.hypot(b.x - a.x, b.y - a.y) / worldSpan;
      if (!Number.isFinite(scale) || scale <= 0.05 || scale > 20) break;
      from = introOverview(start, finish, box, playZoom, scale);
    }
    this.camera.introOverview = previous.introOverview;
    this.camera.rotation = previous.rotation;
    return { plan: introPlan(from, this.camera.reducedMotion), playZoom };
  }

  /** Aim the map at the overview while the loading screen is still up, so
   *  the city-scale tiles load there instead of in the flight's first frame
   *  (a ~2 s hitch at 4× CPU throttle). True when the caller should wait for
   *  the map to settle before racing. */
  _prepareIntro(): boolean {
    const planned = this._skipNextIntro ? null : this._planIntro();
    this._introPrepared = planned;
    if (!planned) return false;
    this.camera.resetPan();
    this.camera.rotation = 0;
    this.camera.introOverview = 1;
    this._applyIntroCamera(planned.plan.from.x, planned.plan.from.y, planned.plan.from.zoom);
    this.vectorMap.sync(this.camera, this.osmLoader, this.canvas);
    this.vectorMap.setFerryTerminals?.(this.track, this.osmLoader);
    return true;
  }

  /**
   * The start's loading holds (lane S1 #313): the ride-pose hold and the intro hold share one cap (10 s,
   * `?startHoldCap=` for the sweep; the intro keeps at least 1.8 s); after 1.5 s the loading line says the city is
   * being built; a hold that ends on its cap arms the reveal's dissolve. `?startHold=0` is today's 4 s / 1.8 s.
   * game-route.js calls it in place of `_waitForMapSettle(4000)` and `_waitForMapSettle(1800)`.
   */
  async _startHoldWait(kind: 'ride' | 'intro'): Promise<void> {
    if (!this._waitForMapSettle) return;
    const search = urlParams(window.location.search);
    const w = window as unknown as { __canalRecallStartHold?: unknown };
    if (!startHoldEnabled(w.__canalRecallStartHold ?? search.get('startHold'))) { await this._waitForMapSettle(kind === 'ride' ? 4000 : 1800); return; }
    if (kind === 'ride' || !this._startHold) this._startHold = { spentMs: 0, capped: false, holds: [] };
    const hold = this._startHold;
    const cap = startHoldCapMs(search.get('startHoldCap'));
    const capMs = kind === 'ride' ? cap : introHoldCapMs(hold.spentMs, cap);
    const base = kind === 'ride' ? 'ride.load.settling' : 'ride.load.findingWay';
    const started = performance.now();
    // The bar moves through the hold on an eased clock (loadProgress.ts): the hold is most of a load.
    // Only this load's hold writes the bar: a restarted load takes a new _loadToken (the progress-bar regression).
    const token = (this as unknown as { _loadToken?: unknown })._loadToken;
    const mine = () => (this as unknown as { _loadToken?: unknown })._loadToken === token;
    if (this.state === GameState.LOADING) this.loadingProgress = Math.max(this.loadingProgress ?? 0, holdProgress(kind, 0));
    const timer = setInterval(() => {
      if (this.state !== GameState.LOADING) return;
      const elapsed = performance.now() - started;
      if (mine()) this.loadingProgress = Math.max(this.loadingProgress ?? 0, holdProgress(kind, elapsed));
      const key = startHoldMessageKey(elapsed, base);
      if (key !== base) this.loadingMessage = tr(key as MessageKey);
    }, 250);
    // While this hold waits, the loading frame ticks the world (_tickHeldWorld): the hold ends when the city is built.
    this._startHoldTicking = true;
    try { await this._waitForMapSettle(capMs); } finally { clearInterval(timer); this._startHoldTicking = false; }
    const out = this._lastMapSettle;
    const ms = out?.ms ?? Math.round(performance.now() - started);
    hold.spentMs += ms;
    hold.capped = !!out?.timedOut;
    hold.holds.push({ kind, ms, capMs, timedOut: !!out?.timedOut, pending: out?.pending ?? [] });
    // The dissolve follows the last hold before racing: armed when it ended on its cap.
    this._revealDissolve = hold.capped ? { at: -1, capped: true } : null;
  }

  /**
   * Under the loading screen, while a start hold waits (lane S1 #313): run the world's settle tick (ground, far and
   * baked tiers at the held camera) at 10 Hz desktop / 4 Hz touch. The game never synced the world while loading, so
   * the baked cells the aim planned stayed undrawn and far prisms stood in for them until the reveal.
   */
  /**
   * The quip under the loading bar (loadQuips.ts): its clock starts with each load (_loadToken), so the lines change
   * at a steady pace from the first frame instead of arriving in a rush during the start hold.
   */
  _loadQuipNow(): { text: string; alpha: number } | null {
    const token = (this as unknown as { _loadToken?: unknown })._loadToken;
    const now = performance.now();
    if (!this._loadQuip || this._loadQuip.token !== token) this._loadQuip = { token, startedAt: now, offset: loadQuipOffset(Math.random()) };
    const elapsed = now - this._loadQuip.startedAt;
    const text = tr(loadQuipKey(elapsed, this._loadQuip.offset) as MessageKey);
    this._loadingQuipText = text;
    return { text, alpha: loadQuipAlpha(elapsed) };
  }

  /** The canal row built while the game loads (loadRow.ts), with one fact for the whole load. */
  _drawLoadingScreen(ctx: CanvasRenderingContext2D, progress: number, say: { text: string; alpha: number } | null = null): void {
    const now = performance.now();
    if (!this._loadRow) {
      let store: Storage | null = null;
      try { store = window.localStorage; } catch { /* storage unavailable */ }
      // The facts are about Amsterdam; another city builds its row without one.
      this._loadRow = startLoadRow((this.cityId || 'amsterdam') === 'amsterdam' ? nextLoadFact(store)[language()] : '', progress, now);
      this._loadRowStill = !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      // Canvas text never asks for a web font by itself.
      for (const face of ['600 20px Cabin', '500 condensed 40px Cabin', '700 condensed 20px Cabin']) void document.fonts?.load(face).catch(() => {});
    }
    const row = this._loadRow;
    // The bike stands at the start once the race is set up (HOLD_FROM); before that `player` is the last ride's.
    const here = !row.place && !row.stale && progress >= HOLD_FROM && this.player ? neighborhoodAt((this as unknown as LandmarkHost).neighborhoods ?? [], this.player.x, this.player.y)?.name : '';
    stepLoadRow(row, progress, now, here || '');
    const { safeTop = 0, safeBottom = 0 } = this.viewport ?? {};
    drawLoadRow(ctx, { width: CANVAS_W, height: CANVAS_H, safeTop, safeBottom }, row, {
      title: tr('ride.load.didYouKnow'), credit: tr('ride.load.credit'), say, failure: this._loadFailed ? this.loadingMessage : null,
    }, this._loadRowStill);
  }

  _tickHeldWorld(): void {
    if (!this._startHoldTicking) return;
    const view = this.vectorMap as unknown as { settleTick?(): void } | null;
    if (!view?.settleTick) return;
    const now = performance.now();
    let touch = false;
    try { touch = !!window.matchMedia?.('(pointer: coarse)')?.matches; } catch { /* fine pointer */ }
    if (!startHoldTicks(touch) || !startHoldTickDue(now, this._startHoldTickAt, touch)) return;
    this._startHoldTickAt = now;
    try { view.settleTick(); } catch (error) { console.warn('start hold tick', error); this._startHoldTicking = false; }
  }

  /** Paint the loading screen over the first ~600 ms of the ride after a capped hold (startHold.ts revealDissolveAlpha). */
  _drawRevealDissolve(ctx: CanvasRenderingContext2D): void {
    const d = this._revealDissolve;
    if (!d || this.state === GameState.LOADING) return;
    const now = performance.now();
    if (d.at < 0) d.at = now;
    const alpha = revealDissolveAlpha(now - d.at, d.capped);
    if (alpha <= 0) { this._revealDissolve = null; return; }
    ctx.save();
    ctx.globalAlpha = alpha;
    this._drawLoadingScreen(ctx, 1);
    ctx.restore();
  }

  /** The zoom to save as the player's: the flight's landing zoom while one owns the camera (introFlight.ts playerZoom). */
  _playerZoom(): number {
    // A prepared flight holds the camera only on the loading screen; one left by an abandoned load does not.
    return playerZoom(this.camera.zoom, this._intro, this.state === GameState.LOADING ? this._introPrepared : null);
  }

  /** Apply a saved zoom. A flight in progress keeps the camera and lands on it instead. */
  _setPlayerZoom(zoom: number): void {
    if (this._intro) { this._intro.playZoom = zoom; return; }
    if (this._introPrepared) this._introPrepared.playZoom = zoom;
    this.camera.zoom = zoom;
  }

  _applyIntroCamera(x: number, y: number, zoom: number): void {
    this.camera.x = x;
    this.camera.y = y;
    this.camera.zoom = zoom;
  }

  /** Advance the flight. True while it still owns the frame. Any input skips
   *  it: the flight is orientation, never a gate in front of the controls. */
  _updateIntro(dt: number): boolean {
    const intro = this._intro;
    const player = this.player;
    if (!intro || !player) return false;
    const to = { ...this.camera.followPosition(player), zoom: intro.playZoom };
    intro.elapsed += dt;
    const frame = this.input.anyInput
      ? { ...to, overview: 0, done: true }
      : introFrame(intro.plan, to, intro.elapsed);
    this._applyIntroCamera(frame.x, frame.y, frame.zoom);
    intro.overview = frame.overview;
    this.camera.introOverview = frame.overview;
    // North-up on the overview, easing into the driving orientation, so a
    // heading-up camera does not snap round at the landing.
    const cam = this.camera;
    const wanted = cam.followRotation(player);
    const delta = Math.atan2(Math.sin(wanted), Math.cos(wanted));
    cam.rotation = delta * (1 - frame.overview);
    if (frame.done) {
      cam.zoom = intro.playZoom;
      cam.introOverview = 0;
      this._intro = null;
      return false;
    }
    return true;
  }

  /** "You" and the way to the destination, while the overview is up. The
   *  destination pin itself is the renderer's; it is screen-sized, so it
   *  already reads at city scale. No street or canal names are drawn. */
  _renderIntroOverlay(): void {
    const intro = this._intro;
    const player = this.player;
    if (!intro || !player || intro.overview <= 0.02) return;
    const ctx = this.ctx;
    const surface = window.CanalRecallUi.hudSurface;
    const alpha = Math.min(1, intro.overview * 1.4);
    const here = this.camera.worldToScreen(player.x, player.y);
    const finish = this.camera.worldToScreen(this.track.finishPoint.x, this.track.finishPoint.y);
    ctx.save();
    ctx.globalAlpha = alpha;

    // A faint straight bearing between the two, not the route: the flight
    // says which way, the ride teaches how.
    ctx.strokeStyle = surface.arrow;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 7]);
    ctx.beginPath();
    ctx.moveTo(here.x, here.y);
    ctx.lineTo(finish.x, finish.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Pulsing ring on the vehicle, which is a speck at this scale.
    const pulse = (intro.elapsed % 1.2) / 1.2;
    ctx.strokeStyle = surface.arrow;
    ctx.lineWidth = 3;
    ctx.globalAlpha = alpha * (1 - pulse);
    ctx.beginPath();
    ctx.arc(here.x, here.y, 10 + pulse * 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = surface.arrow;
    ctx.strokeStyle = '#fbf8f2';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(here.x, here.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawMapTag(ctx, { x: here.x, y: here.y - 32, text: tr('ride.you'), maxWidth: 120, within: CANVAS_W });

    // Skip affordance where the stick will be (it is not drawn yet), or in
    // the desktop controls-hint slot, which yields to it.
    const layout = this._hudRects();
    const hintY = layout.dpad ? layout.dpad.cy : CANVAS_H - 28;
    const hint = tr(layout.mode === 'compact' ? 'ride.tapToStart' : 'ride.keyToStart');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `500 14px ${surface.fontUi}`;
    const hintWidth = ctx.measureText(hint).width + 24;
    this.hud.paperCard(ctx, { x: Math.round(CANVAS_W / 2 - hintWidth / 2), y: hintY - 16, width: hintWidth, height: 32 }, { radius: 6 });
    ctx.fillStyle = surface.inkMuted;
    ctx.fillText(hint, CANVAS_W / 2, hintY + 1);
    ctx.restore();
  }

  /** Canvas camera controls and card hit targets belong with the presentation layer. */
  _setupCameraGestures(): void {
    let dragging = false, moved = false, lastX = 0, lastY = 0, downX = 0, downY = 0, pinchDistance = 0;
    let detachedBeforeDrag = false;
    let looking = false;
    const livePinch = new Map<number, { x: number; y: number }>();
    // `_cameraZoom` / `_liveZoom` were never assigned once settings moved into
    // the React overlay, so this threw on every pinch step before the step
    // was recorded, and each step multiplied by the distance since the pinch
    // began: a 1.1x pinch zoomed 1.7x (user report 2026-09-28, "zoom in out
    // on mobile is way too sensitive"). Look the sliders up, and tolerate
    // their absence.
    const syncZoom = () => {
      for (const id of ['camera-zoom', 'live-zoom']) {
        const input = document.getElementById(id) as HTMLInputElement | null;
        if (input) input.value = String(this.camera.zoom);
      }
    };
    // Twist orbits chase/cockpit (see trackpadTwist.ts). The bearing is
    // persisted once the gesture settles, not on every event.
    // Not in a view that turns by itself: the twist would show nothing there, and turn the next view it is saved for.
    const twistable = () => this.state !== GameState.MENU && isPitchedView(this.viewMode) && !this.camera.turnsItself;
    let persistTwistTimer = 0;
    const twist = (clockwiseDeg: number) => {
      if (!clockwiseDeg) return;
      const cam = this.camera;
      const before = Number.isFinite(cam.bearingOffset) ? cam.bearingOffset * 180 / Math.PI : 0;
      const after = bearingAfterTwist(before, clockwiseDeg);
      cam.bearingOffset = after * Math.PI / 180;
      // A dragged-off camera holds its rotation; turn it too so the twist shows.
      if (cam.detached) cam.rotation -= clockwiseDeg * Math.PI / 180;
      window.clearTimeout(persistTwistTimer);
      persistTwistTimer = window.setTimeout(() => this._nudgeCameraBearing?.(0), 300);
    };
    let lastCtrlWheel = -Infinity;
    this.canvas.addEventListener('wheel', event => {
      if (this.state === GameState.MENU) return;
      event.preventDefault();
      const twistDeg = wheelTwistDegrees(event);
      if (twistDeg !== null) { if (twistable()) twist(twistDeg); return; }
      // First person: the wheel (ctrl+wheel = a trackpad pinch, and a plain mouse wheel or two-finger scroll, which
      // panned the camera off the rider and dropped the view to an aerial chase) zooms the lens; the view stays first
      // person (lane fps-view-20261128; `?fpsZoom=0`: as before).
      if (fpsZoomOn() && this.vectorMap.fpsActive?.() && this.vectorMap.fpsZoomBy) {
        if (event.ctrlKey) lastCtrlWheel = performance.now();
        if (event.ctrlKey || Math.abs(event.deltaY) >= Math.abs(event.deltaX)) this.vectorMap.fpsZoomBy(Math.exp(-wheelDeltaPx(event) * .002));
        return;
      }
      if (event.ctrlKey) { lastCtrlWheel = performance.now(); this.camera.zoom = Math.min(this.camera.maxZoom, Math.max(this.camera.minZoom, this.camera.zoom * Math.exp(-event.deltaY * .002))); this._zoomTouchedByPlayer = true; this._playerZoomPending = true; }
      else this.camera.pan(event.deltaX, event.deltaY);
      syncZoom();
    }, { passive: false });
    // Safari: trackpad pinch/twist arrive as gesture events. Swallow them so
    // the page itself never zooms, turn the camera on a twist, and zoom on a
    // pinch only when no touch pinch or ctrl+wheel is already zooming.
    let twistState = startTwist();
    let gestureScale = 1;
    this.canvas.addEventListener('gesturestart', (event: Event) => {
      event.preventDefault();
      twistState = startTwist();
      gestureScale = 1;
    });
    this.canvas.addEventListener('gesturechange', (event: Event) => {
      event.preventDefault();
      const gesture = event as SafariGestureEvent;
      if (twistable()) twist(twistStep(twistState, gesture.rotation));
      const scale = Number.isFinite(gesture.scale) && gesture.scale > 0 ? gesture.scale : 1;
      const wheelZooming = performance.now() - lastCtrlWheel < WHEEL_PINCH_GRACE_MS;
      if (this.state !== GameState.MENU && livePinch.size < 2 && !wheelZooming && scale !== gestureScale) {
        this.camera.zoom = Math.min(this.camera.maxZoom, Math.max(this.camera.minZoom, this.camera.zoom * scale / gestureScale));
        this._zoomTouchedByPlayer = true;
        this._playerZoomPending = true;
        syncZoom();
      }
      gestureScale = scale;
    });
    this.canvas.addEventListener('gestureend', (event: Event) => { event.preventDefault(); });
    this.canvas.addEventListener('touchstart', event => {
      for (const touch of event.changedTouches) {
        const point = this._eventPoint(touch);
        if (!window.CanalRecallUi.isInsideDpad(point, this.input.dpad)) livePinch.set(touch.identifier, point);
      }
      const points = [...livePinch.values()];
      if (points.length === 2) {
        pinchDistance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
        // The first finger of a pinch lands alone and starts a drag. A pinch
        // is not a pan: drop the drag and whatever it moved, or every pinch
        // detached the camera and left the bike off screen (user report
        // 2026-09-28).
        if (dragging) {
          dragging = false;
          if (looking) { looking = false; this.vectorMap.fpsLookRelease?.(); }
          if (!detachedBeforeDrag) this.camera.resetPan();
        }
      }
    }, { passive: true });
    this.canvas.addEventListener('touchmove', event => {
      let changed = false;
      for (const touch of event.changedTouches) if (livePinch.has(touch.identifier)) { livePinch.set(touch.identifier, this._eventPoint(touch)); changed = true; }
      const points = [...livePinch.values()];
      if (!changed || points.length !== 2) return;
      event.preventDefault();
      const distance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      if (pinchDistance > 0 && distance > 0) { this.camera.zoom = Math.min(this.camera.maxZoom, Math.max(this.camera.minZoom, this.camera.zoom * distance / pinchDistance)); this._zoomTouchedByPlayer = true; this._playerZoomPending = true; syncZoom(); }
      pinchDistance = distance;
    }, { passive: false });
    const endPinch = (event: TouchEvent) => { for (const touch of event.changedTouches) livePinch.delete(touch.identifier); if (livePinch.size < 2) pinchDistance = 0; };
    this.canvas.addEventListener('touchend', endPinch, { passive: true });
    this.canvas.addEventListener('touchcancel', endPinch, { passive: true });
    const revealUtility = () => { this._utilityRevealUntil = performance.now() + UTILITY_REVEAL_MS; };
    this.canvas.addEventListener('pointerdown', event => {
      if (!window.CanalRecallUi.isInsideDpad(this._eventPoint(event), this.input.dpad)) revealUtility();
    });
    // Desktop wiggle: any mouse movement (window-wide, so the corner buttons
    // themselves count) or a non-steering key wakes the utilities for 3 s.
    let lastMouse = { x: 0, y: 0 };
    window.addEventListener('mousemove', event => {
      this._utilityPointer = { x: event.clientX, y: event.clientY };
      if (Math.hypot(event.clientX - lastMouse.x, event.clientY - lastMouse.y) > 2) revealUtility();
      lastMouse = { x: event.clientX, y: event.clientY };
      this.hud.hoverPoint = this._eventPoint(event);
      // The arrival and pause cards' keycaps are click targets too (#278): say so with the cursor. game.js's canvas
      // mousemove has already set the cursor for this event; this window listener runs after it and only adds.
      if (event.target === this.canvas && this._overCardAction(this.hud.hoverPoint)) this.canvas.style.cursor = 'pointer';
    }, { passive: true });
    window.addEventListener('keydown', event => {
      if (!STEERING_KEYS.has(event.key)) revealUtility();
    }, { passive: true });
    this.canvas.addEventListener('pointerdown', event => {
      if (event.button !== 0 || this.state === GameState.MENU || livePinch.size >= 2 || window.CanalRecallUi.isInsideDpad(this._eventPoint(event), this.input.dpad)) return;
      // A debug-overlay tool link owns the tap: don't start a camera drag, so
      // the pointerup below cannot fall through and open a landmark card.
      if (this._debugMode && this._debugLinkBounds) {
        const point = this._eventPoint(event);
        if (this._debugLinkBounds.some(b => point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h)) return;
      }
      dragging = true; moved = false; detachedBeforeDrag = !!this.camera.detached;
      downX = lastX = event.clientX; downY = lastY = event.clientY; this.canvas.setPointerCapture(event.pointerId);
    });
    this.canvas.addEventListener('pointermove', event => {
      if (!dragging || livePinch.size >= 2) return;
      if (Math.hypot(event.clientX - downX, event.clientY - downY) > 6) moved = true;
      // A tap wobbles a few pixels; only a real drag detaches the camera.
      if (!moved) return;
      // First person: a drag looks around (bounded) instead of panning the camera off the rider, which dropped the
      // view to an aerial chase; release eases the head back (lane fps-view-20261128; `?fpsDrag=0`: pans as before).
      if (fpsDragOn() && this.vectorMap.fpsActive?.() && this.vectorMap.fpsLookBy) {
        this.vectorMap.fpsLookBy(event.clientX - lastX, event.clientY - lastY);
        looking = true;
      } else this.camera.pan(lastX - event.clientX, lastY - event.clientY);
      lastX = event.clientX; lastY = event.clientY;
    });
    this.canvas.addEventListener('pointercancel', () => { dragging = false; if (looking) { looking = false; this.vectorMap.fpsLookRelease?.(); } });
    this.canvas.addEventListener('pointerup', event => {
      if (looking) { looking = false; this.vectorMap.fpsLookRelease?.(); }
      if (dragging && !moved) {
        const { x, y } = this._eventPoint(event);
        const hit = (bounds: { x: number; y: number; w: number; h: number }) => x >= bounds.x && x <= bounds.x + bounds.w && y >= bounds.y && y <= bounds.y + bounds.h;
        const finish = this.state === GameState.FINISHED && this._finishButtonBounds?.find(hit);
        if (finish) this._runFinishTap(finish.id);
        else if (this._recenterBtnBounds && hit(this._recenterBtnBounds)) this._recenterCamera();
        else if (this._landmarkCloseBounds && hit(this._landmarkCloseBounds)) this._clearLandmarkNotice();
        else if (this._landmarkActionBounds && hit(this._landmarkActionBounds)) this._noticeLandmark();
        else if (this._landmarkCardBounds && hit(this._landmarkCardBounds)) this._expandLandmarkNotice();
        else if (this.freeRide && this.state === GameState.RACING) this._freeRideClick(x, y, event.clientX, event.clientY);
        else this._inspectBuildingAt(event.clientX, event.clientY);
      }
      dragging = false;
    });
  }

  /** The canvas arrival card's action under a canvas point (logical units, as `_eventPoint` returns), or null. */
  _overCardAction(point: { x: number; y: number } | null | undefined): string | null {
    if (!point) return null;
    const bounds = this.state === GameState.FINISHED ? this._finishButtonBounds : null;
    const hit = bounds?.find(b => point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h);
    return hit ? hit.id : null;
  }

  /** True while a DOM overlay owns the screen — quiz, utility, or article. */
  _overlayOpen(): boolean {
    if (this._utilityOpen) return true;
    if (this._prompt && this._prompt.style.display !== 'none' && this._prompt.style.display !== '') {
      return true;
    }
    const panel = document.getElementById('landmark-panel');
    return !!panel && getComputedStyle(panel).display !== 'none';
  }

  /** One teaching surface at a time — see `teachingSurface.ts`. */
  _teachingGate(): TeachingGateInput {
    const promptVisible = !!(this._prompt
      && this._prompt.style.display !== 'none'
      && this._prompt.style.display !== '');
    const panel = document.getElementById('landmark-panel');
    const landmarkPanelOpen = !!panel && getComputedStyle(panel).display !== 'none';
    return {
      // A silent pass has no card; only its name is withheld. A junction call has no card either, but it is a question.
      quizOpen: (!!this.quizPromptName && !this._silentPass) || !!this._junctionAsked(),
      feedbackVisible: !!this.quizFeedback,
      promptVisible,
      utilityOpen: !!this._utilityOpen || landmarkPanelOpen,
    };
  }

  /** Active city catalog entry (extract path, centre, geocode bounds). */
  _activeCity() {
    const Prefs = window.CanalRecallPreferences;
    const id = this.cityId || (Prefs && Prefs.DEFAULT_CITY_ID) || 'amsterdam';
    return Prefs && Prefs.cityById ? Prefs.cityById(id) : {
      id,
      name: id,
      extractPath: `../data/extracts/${id}`,
      center: { lat: 52.372851, lng: 4.8936 },
      geocodeSuffix: `, ${id}`,
      geocodeViewbox: [4.72, 52.43, 5.12, 52.27] as [number, number, number, number],
      provinceCaption: '',
      curatedPois: [],
    };
  }

  _curatedRoutePois() {
    const curated = this._activeCity().curatedPois || [];
    return curated.map(poi => ({ ...poi }));
  }

  _cityDisplayName(): string {
    return this._activeCity().name || 'Amsterdam';
  }

  /** The destination as the ride may show it: with any street or water name
   *  from this track hidden, so "Keizersgrachtkerk" cannot answer the
   *  Keizersgracht question. The arrival card still shows the real name. */
  /**
   * What the destination readout says is left (R2-10, #302): the planned route from the rider to the finish
   * (routeRemaining.ts), so the start says the route's length, as the landing's Today's ride card does, and not
   * the straight line. With no planned path, the straight line as before.
   */
  _hudDistanceToFinishPx(): number {
    if (this.hud && !this.hud.formatKm) this.hud.formatKm = km => formatRideDistance(km, { routed: true });
    const player = this.player;
    if (!player) return 0;
    const { distance, cache } = remainingRouteDistance(this.routePath, player, this.track.finishPoint, this._routeRemainingCache);
    this._routeRemainingCache = cache;
    return distance;
  }

  _destinationLabel(): string {
    const name = placeName(this.routeTo?.name || '');
    // Mask only the answer of the question open right now. Masking every
    // street in the ride cut most destinations to "…kerk" for the whole ride
    // (user report 2026-09-28, "this should not cut off my destination");
    // the spoiler only matters while that street is being asked.
    const asking = this.quizPromptName || this._junctionAsked();
    const key = `${name}|${asking}`;
    if (this._destinationLabelKey !== key) {
      this._destinationLabelKey = key;
      this._destinationLabelText = asking ? maskSpoiledName(name, [asking]) : name;
    }
    return this._destinationLabelText || name;
  }

  /** Re-layout when the window no longer matches the last layout. Phones can
   *  settle their width after load (980 → 390 in iPhone emulation) without a
   *  resize event reaching the game, which left the whole HUD drawn at ~47%
   *  scale with 5 px text (UI review 2026-09-26). One comparison per frame. */
  _syncViewportSize(): void {
    const key = `${window.innerWidth}x${window.innerHeight}@${window.devicePixelRatio || 1}`;
    if (key === this._viewportKey) return;
    this._viewportKey = key;
    if (typeof this._resize === 'function') this._resize();
  }

  _placeNameCache?: { key: string; spoils: Map<string, boolean> };

  /** A pier, dock or neighbourhood as the ride may say it now: named, unless the name gives a question away (the stop
   *  "Buiksloterweg" while the Buiksloterweg is asked, 2026-12-22). `fallback` is the plain word for it. */
  _placeNameNow(name: string, fallback: string): string {
    const names = cardWithheldNames(this);
    if (!name || !names.length) return name;
    const key = names.join('\u0000');
    if (this._placeNameCache?.key !== key) this._placeNameCache = { key, spoils: new Map() };
    const known = this._placeNameCache.spoils;
    if (!known.has(name)) known.set(name, textSpoils(name, names));
    return known.get(name) ? fallback : name;
  }

  /**
   * The aboard notice: departure pier and allowed destination(s). On a phone it
   * sits below the plaque and minimap; on desktop between the top cards.
   */
  _renderFerryNotice(player: Pick<Vehicle, 'ferryOrigin' | 'ferryVessel' | 'ferryDestinations' | 'ferryNearest' | 'ferryHandover'>, showMiniMap: boolean): void {
    // Free Ride: the vessel is free on the water and lands at any street-side
    // quay (ferry/travel.ts freeLanding), so there is no pier to steer for
    // (user 2026-11-09, "not force me along an invisible path").
    this._ferryNoticeBottom = 0;
    if (this.freeRide) return;
    const handoverNotice = !player.ferryOrigin ? handoverNoticeState(player.ferryHandover) : null;
    if (!player.ferryOrigin && !handoverNotice) return;
    const ctx = this.ctx;
    const layout = this._hudRects();
    const top = layout.mode === 'compact'
      ? Math.max(layout.recall.y + layout.recall.height, showMiniMap ? layout.minimap.y + layout.minimap.height : 0) + 10
      : this.camera.detached ? 118 : rideHudOn() ? 16 : 72;
    let title: string;
    let line: string;
    let alpha = 1;
    if (handoverNotice) {
      title = this._placeNameNow(handoverNotice.title, tr('ferry.docked'));
      line = handoverNotice.subtitle;
      alpha = handoverNotice.alpha;
    } else {
      const origin = player.ferryOrigin!;
      const isCanalBoat = player.ferryVessel === 'boat';
      title = tr(isCanalBoat ? 'ferry.boatFrom' : 'ferry.ferryFrom', { name: this._placeNameNow(origin.name, tr('ferry.pier')) });
      // The vessel docks at any pier or canal dock (ferry/travel.ts): near one, say how.
      const near = player.ferryNearest && player.ferryNearest.distance <= FERRY_DOCK_HINT_PX ? player.ferryNearest : null;
      line = near
        ? tr('ferry.steerIn', { name: this._placeNameNow(near.name, tr('ferry.pier')), metres: Math.max(1, Math.round(near.distance / PIXELS_PER_METER)) })
        : isCanalBoat
          ? tr('ferry.anyDock')
          : tr('ferry.dockAt', { name: this._placeNameNow(player.ferryDestinations || tr('ferry.otherSide'), tr('ferry.otherSide')) });
    }
    const surface = window.CanalRecallUi.hudSurface;
    const titleFont = `700 18px ${surface.fontPlaque}`, lineFont = `500 14px ${surface.fontUi}`;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = titleFont;
    const titleWidth = ctx.measureText(title).width;
    ctx.font = lineFont;
    const room = CANVAS_W - 24 - 28;
    const lines = wrapText(ctx, line, Math.min(room, 420), 2);
    const width = Math.min(room, Math.max(titleWidth, ...lines.map(text => ctx.measureText(text).width))) + 28;
    const height = 38 + lines.length * 19;
    const x = Math.round((CANVAS_W - width) / 2);
    this.hud.paperCard(ctx, { x, y: top, width, height }, { solid: true, radius: 10 });
    this._ferryNoticeBottom = top + height;
    ctx.fillStyle = surface.ink;
    ctx.font = titleFont;
    ctx.fillText(title, x + 14, top + 25, width - 28);
    ctx.font = lineFont;
    ctx.fillStyle = surface.inkMuted;
    lines.forEach((text, i) => ctx.fillText(text, x + 14, top + 45 + i * 19, width - 28));
    ctx.restore();
  }

  _ferryNoticeBottom?: number;

  /**
   * Horizon & shoreline docking beacons:
   * - Aboard a ferry or canalboat (both routed and Free Ride): clear shoreline
   *   markers on the horizon showing where you can dock and turn back into a bike,
   *   plus an edge chevron when the landing pier is off-axis.
   * - On a bike: nearby canalboat dock markers within ~260 m so riders can spot
   *   where to switch into a canalboat.
   */
  _renderWaterDockBeacons(player: Vehicle, showMiniMap: boolean): void {
    const track = this.track as unknown as FerryTrack | null;
    if (!track || !Array.isArray(track.segments)) return;
    const piers = ferryPiersOf(track);
    if (!piers.length) return;

    const layout = this._hudRects();
    const hudBottom = layout.mode === 'compact'
      ? Math.max(layout.recall.y + layout.recall.height, showMiniMap ? layout.minimap.y + layout.minimap.height : 0) + 14
      : 78;
    const topMargin = Math.max(hudBottom, this._ferryNoticeBottom || 0) + 12;
    const viewport = {
      width: CANVAS_W,
      height: CANVAS_H,
      topMargin,
      sideMargin: 54,
      horizonBandY: Math.round(CANVAS_H * 0.34),
    };
    const project = (x: number, y: number) => this.camera.worldToScreen(x, y) as { x: number; y: number; offView?: boolean };

    let beacons: HorizonBeacon[] = [];
    let edgeHint: OffscreenDockHint | null = null;
    if (player.ferryOrigin) {
      const result = waterDockBeacons(player, piers, ferryLinksOf(track), project, viewport);
      beacons = result.beacons;
      edgeHint = result.edgeHint;
    } else if (isHandoverCameraActive(player.ferryHandover)) {
      return;
    } else if (isCar(this.travelMode)) {
      beacons = bikeDockBeacons(player, piers, project, viewport);
      // On a ride to somewhere a dock is news only when you are at it; on an oliebollen order it is not news at all.
      if (rideHudOn() && !this.freeRide) beacons = this._delivery ? [] : beacons.filter(b => b.distanceM <= RIDE_DOCK_M);
    } else {
      return;
    }
    if (!beacons.length && !edgeHint) return;

    const formatDist = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${m} m`);
    for (const b of beacons) {
      const isBoard = b.action === 'board-boat';
      drawMapTag(this.ctx, {
        x: b.anchorX, y: b.badgeY, anchor: { x: b.anchorX, y: b.anchorY }, strong: b.primary || b.close,
        lead: isBoard ? tr('ferry.boat') : tr('ferry.bike'),
        text: `${this._placeNameNow(b.name, isBoard ? tr('ferry.boatDock') : tr('ferry.pier'))}  ·  ${formatDist(b.distanceM)}`,
        maxWidth: 260, within: CANVAS_W,
      });
    }
    if (edgeHint) {
      const left = edgeHint.side === 'left';
      const name = `${this._placeNameNow(edgeHint.name, tr('ferry.pier'))}  ·  ${formatDist(edgeHint.distanceM)}`;
      drawMapTag(this.ctx, {
        x: left ? 0 : CANVAS_W, y: Math.max(topMargin + 26, Math.min(CANVAS_H * 0.42, CANVAS_H - 120)),
        text: left ? `←  ${name}` : `${name}  →`, strong: true, maxWidth: 260, within: CANVAS_W,
      });
    }
  }

  /**
   * Chase view: look up at a tall highlighted landmark ahead (game/landmarkSightline.ts, ride review J3). Desktop
   * first: not in the compact (phone) layout, not while panned away or during the start flight.
   */
  _updateLandmarkSightline(): void {
    const vm = this.vectorMap, l = this.osmLoader, player = this.player;
    if (!vm.setLandmarkView) return;
    const now = performance.now(), dt = this._sightlineAt ? (now - this._sightlineAt) / 1000 : 1 / 60;
    this._sightlineAt = now;
    let target: { distanceM: number; offAxisDeg: number; heightM: number } | null = null;
    const enabled = this.viewMode === 'chase' && this.viewport?.mode !== 'compact' && !this.camera.detached && !this._intro;
    const lit = enabled ? vm.highlightTarget?.() ?? null : null;
    if (lit && player && l && l._lastCenterLat != null && l._lastCenterLng != null) {
      const lat0 = l._lastCenterLat;
      const at: [number, number] = [l._lastCenterLng + (player.x - l._lastOffsetX) / (111320 * Math.cos(lat0 * Math.PI / 180) * PIXELS_PER_METER),
        lat0 - (player.y - l._lastOffsetY) / (111320 * PIXELS_PER_METER)];
      // Game angle: +x east, +y south; the heading clockwise from north.
      const heading = Math.atan2(Math.cos(player.angle), -Math.sin(player.angle)) * 180 / Math.PI;
      target = { ...relativeTo(at, heading, lit.lngLat), heightM: lit.heightM };
    }
    const next = landmarkSightline(target, !!this._sightlineEngaged, enabled);
    this._sightlineEngaged = next.engaged;
    this._sightline = easeSightline(this._sightline ?? NO_SIGHTLINE, next.view, dt, !!this.camera.reducedMotion);
    vm.setLandmarkView(this._sightline);
  }

  _sightline?: SightlineView;
  _sightlineAt?: number;

  /** The painted arrow before the next crossing: which way the bike goes unless a turn is pressed (roadArrow.ts). `?roadArrow=0`: none. */
  _layRoadArrow(player: Vehicle, riding: boolean): void {
    if (!this.vectorMap.setRoadArrow) return;
    const now = performance.now(), dt = Math.min(0.1, (now - (this._roadArrowAt ?? now)) / 1000);
    this._roadArrowAt = now;
    const { track } = this, follow = riding && this.controlMode === 'street' && this.state === GameState.RACING && roadArrowOn() ? player.streetFollowState : null;
    const arrow = this._roadArrow ??= new RoadArrow();
    if (!follow || !track?.getRoadContacts) { arrow.clear(); this._roadArrowView = null; }
    else {
      this._roadArrowView = arrow.step({ x: player.x, y: player.y, heading: player.angle, speed: player.speed, maxSpeed: player.maxSpeed ?? 260 },
        follow, (x, y) => track.getRoadContacts!(x, y), dt);
    }
    this.vectorMap.setRoadArrow(this._roadArrowView, this.osmLoader);
  }
  _roadArrow?: RoadArrow;
  _roadArrowView?: RoadArrowView | null;
  _roadArrowAt?: number;
  // deliveryRuntime.ts (installDelivery)
  _delivery?: DeliveryRound | null;
  declare _deliveryTick: () => void;
  declare _deliveryNeedle: () => boolean;
  declare _deliveryArea: () => { lat: number; lng: number; radiusM: number } | null;
  declare _deliveryHidesDoor: () => boolean;
  declare _deliveryGoal: (needleDeg: number | null) => RideHudGoal | null;
  declare _renderDeliveryCornerSigns: () => void;
  // junctionCallRuntime.ts (mixed onto the recall runtime)
  declare _renderJunctionSigns: () => void;
  declare _routeLineShown: () => boolean;
  declare _junctionAsked: () => string;
  declare _renderDeliveryFinish: () => void;
  _sightlineEngaged?: boolean;

  // ---- The frame ----

  _render(): void {
    this._renderFrame();
    // Lane S1 (#313): after a capped start hold the loading screen dissolves over the ride's first ~600 ms.
    if (this._revealDissolve) this._drawRevealDissolve(this.ctx);
  }

  _renderFrame(): void {
    if (this.state !== GameState.FINISHED && this._arrivalKey) this._clearArrivalCard();
    if (this._delivery) this._deliveryTick();
    // The riding cards belong to a ride on screen, not to the menu, the loader, the start flight or the arrival card.
    if ((this.state !== GameState.RACING && this.state !== GameState.PAUSED) || this._intro) this._clearRideHud();
    if (this.state !== GameState.PAUSED) this._clearPauseCard();
    this._syncViewportSize();
    const ctx = this.ctx;
    const backingScale = this.viewport?.backingScale || 1;
    const backingW = this.canvas?.width || Math.round(CANVAS_W * backingScale);
    const backingH = this.canvas?.height || Math.round(CANVAS_H * backingScale);
    const trackedCtx = ctx as CanvasRenderingContext2D & {
      __canalDirtyHooked?: boolean;
      __canalDirty?: boolean;
      __canalClearedW?: number;
      __canalClearedH?: number;
    };
    let skipEmptyClear = true;
    try { skipEmptyClear = urlParams(globalThis.location?.search ?? '').get('skipEmptyHudClear') !== '0'; } catch { /* default true */ }
    if (skipEmptyClear && trackedCtx && !trackedCtx.__canalDirtyHooked) {
      trackedCtx.__canalDirtyHooked = true;
      trackedCtx.__canalDirty = true;
      for (const method of ['fillRect', 'strokeRect', 'fill', 'stroke', 'fillText', 'strokeText', 'drawImage', 'putImageData'] as const) {
        const orig = (trackedCtx as any)[method];
        if (typeof orig === 'function') {
          (trackedCtx as any)[method] = function (this: any, ...args: unknown[]) {
            trackedCtx.__canalDirty = true;
            return orig.apply(this, args);
          };
        }
      }
    }
    if (!skipEmptyClear || trackedCtx.__canalDirty !== false || trackedCtx.__canalClearedW !== backingW || trackedCtx.__canalClearedH !== backingH) {
      clearCanvas2d(ctx, backingW, backingH, backingScale);
      if (trackedCtx) {
        trackedCtx.__canalDirty = false;
        trackedCtx.__canalClearedW = backingW;
        trackedCtx.__canalClearedH = backingH;
      }
    } else {
      ctx.setTransform(backingScale, 0, 0, backingScale, 0, 0);
      ctx.globalAlpha = 1;
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.globalCompositeOperation = 'source-over';
    }
    this.hud.beginFrame?.();
    // Chained stops (chainedRunRuntime.ts): the run's clock, idle end, E key.
    this._runTick();

    const parked = this.controlMode === 'street' && !!this.player?.streetFollowView?.parked;
    if (!!this.viewport.parked !== parked) {
      this.viewport.parked = parked;
      this.input.layoutPad?.();
    }

    // The arrival card is a full-screen modal; on a phone the settings and help
    // buttons sat on top of its actions in the bottom-right corner.
    const utility = document.getElementById('utility-buttons');
    // Nor while loading: there is nothing yet to configure or explain.
    if (utility) {
      // Whenever the map is the content (riding, the overview flight) they
      // stay out of the way until asked for: a tap on the
      // map (not the stick), a mouse move or a non-steering key brings them up
      // for a moment. Keys G and ? work regardless (utilityTuck.ts).
      const visibility = utilityVisibility({ state: this.state, utilityOpen: !!this._utilityOpen, phone: this.viewport.mode === 'compact' });
      const display = visibility === 'none' ? 'none' : '';
      const domCache = (utility as HTMLElement & { __canalUtilityDom?: { display?: string; rideTop?: string; beside?: boolean; pauseOnly?: boolean; tuckedAll?: boolean; tucked?: boolean } });
      const prevDom = (domCache.__canalUtilityDom ||= {});
      if (prevDom.display !== display) {
        utility.style.display = display;
        prevDom.display = display;
      }
      const pauseOnly = visibility === 'pause-button';
      const riding = visibility === 'tuckable' || pauseOnly;
      if (prevDom.pauseOnly !== pauseOnly) {
        utility.classList.toggle('pause-only', pauseOnly);
        prevDom.pauseOnly = pauseOnly;
      }
      const now = performance.now();
      // On an upright phone the lower corners belong to the thumbs, so on a ride the pause button stands under
      // the minimap, or under the compass where that is drawn there.
      const beside = riding && this.state === GameState.RACING && this.viewport.mode === 'compact' && this.viewport.orientation === 'portrait'
        ? this._hudRects() : null;
      if (beside) {
        // Under the map it keeps its place when a text opens under the sign beside it.
        const { compass, minimap } = beside, underMap = this.showMiniMap && !this._compassDrawn() && minimap.x > this.viewport.width / 2;
        const rideTop = `${Math.round((underMap ? minimap.y + minimap.height + 8 : compass.y + (this._compassDrawn() ? compass.height + 8 : 0)) * this.viewport.scale)}px`;
        if (prevDom.rideTop !== rideTop) {
          utility.style.setProperty('--ride-top', rideTop);
          prevDom.rideTop = rideTop;
        }
      }
      const besideOn = !!beside;
      if (prevDom.beside !== besideOn) {
        utility.classList.toggle('beside-map', besideOn);
        prevDom.beside = besideOn;
      }
      // A ride's first seconds count as a reveal, so they fade out 3 s in;
      // not over the overview flight, which they used to sit on.
      // Entering the flight also drops a reveal left over from the setup
      // screen (the mouse travelling to "Go" counted as a wiggle).
      if (riding && !this._wasRiding) this._utilityRevealUntil = revealOnEnter(true, !!this._intro) ? now + UTILITY_REVEAL_MS : 0;
      this._wasRiding = riding;
      // Hover keeps them: while the pointer rests on the corner cluster the
      // timer is held open. Skip getBoundingClientRect() when there is no hover pointer (touch rides),
      // avoiding a forced synchronous style/layout flush every animation frame.
      const pointer = this._utilityPointer;
      if (pointer) {
        const box = utility.getBoundingClientRect();
        if (pointer.x >= box.left - 8 && pointer.x <= box.right + 8 && pointer.y >= box.top - 8 && pointer.y <= box.bottom + 8) {
          this._utilityRevealUntil = Math.max(this._utilityRevealUntil || 0, now + 600);
        }
      }
      // The pause button stays up; only the flight over the city goes without it.
      let revealed = pauseOnly ? !this._intro : !riding || now < (this._utilityRevealUntil || 0);
      // An open question card wins over any reveal when the cluster would
      // sit on it: on a phone it covered the fourth answer and "No idea"
      // (teaser 2026-10-22). Keys G and ? still open settings and help.
      if (revealed && riding && this._prompt && this._prompt.style.display !== 'none' && this._prompt.style.display !== '') {
        const card = document.getElementById('canal-card');
        const buttons = [...utility.children].map(child => child.getBoundingClientRect());
        if (card && utilityBlockedByCards(buttons, [card.getBoundingClientRect()])) revealed = false;
      }
      // The same for the canvas's bottom card (a drive-by or tapped place card):
      // on a phone "Report a problem" and settings crowded its edge (#286).
      if (revealed && riding && this._landmarkCardBounds) {
        const b = this._landmarkCardBounds;
        const canvas = this.canvas.getBoundingClientRect();
        const kx = canvas.width / CANVAS_W, ky = canvas.height / CANVAS_H;
        const card = { left: canvas.left + b.x * kx, top: canvas.top + b.y * ky, right: canvas.left + (b.x + b.w) * kx, bottom: canvas.top + (b.y + b.h) * ky };
        const buttons = [...utility.children].map(child => child.getBoundingClientRect());
        if (utilityBlockedByCards(buttons, [card])) revealed = false;
      }
      // The whole cluster tucks (feedback, build stamp too). A phone used to
      // keep Feedback up, and it sat on a quiz answer ("Plantage Kerklaan",
      // 390×844 frame 2026-10-16); a tap on the map brings it back.
      if (!prevDom.tuckedAll) {
        utility.classList.toggle('tucked-all', true);
        prevDom.tuckedAll = true;
      }
      const tucked = !revealed;
      if (prevDom.tucked !== tucked) {
        utility.classList.toggle('tucked', tucked);
        prevDom.tucked = tucked;
      }
    }

    // The next load builds a new row, with the next fact.
    if (this._loadRow && this.state !== GameState.LOADING && !this._revealDissolve) { releaseLoadRow(this._loadRow); this._loadRow = null; }
    if (this.state === GameState.MENU) { this._renderMenu(); return; }
    if (this.state === GameState.MAP_SELECT) {
      // Paper, like the setup it sits between; it flashed black before.
      ctx.fillStyle = '#f4efe5';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      return;
    }
    if (this.state === GameState.LOADING) {
      this._drawLoadingScreen(ctx, this.loadingProgress, this._loadQuipNow());
      this._tickHeldWorld();
      return;
    }
    if (!this.player) return;
    const player = this.player;
    // The ridden path for the share card (G6, src/canalRecall/shareCard.ts).
    if (this.state === GameState.RACING) this._shareTrail = extendShareTrail(this._shareTrail, player, player, this._playerDistancePx());
    this._updateChaseCloseness(player);

    this.hud.setTime(this.raceTime);
    // Only the player's own zoom flashes the badge. The intro flight and the
    // camera settling after it changed zoom too, and the badge fired right
    // after every start (clarity review finding 10).
    // Inside the first-person view a player zoom (keys, pinch, ctrl+wheel) changes the lens and holds the game zoom,
    // so leaving first person stays the explicit V / camera control (lane fps-view-20261128: "zooming out in FPS mode
    // bounces you to third-person view"). `?fpsZoom=0`: the game zoom moves as in chase.
    const shownZoom = this._lastZoomShown;
    if (this._playerZoomPending && fpsZoomOn() && this.vectorMap.fpsActive?.() && this.vectorMap.fpsZoomBy
      && shownZoom != null && Number.isFinite(shownZoom) && shownZoom > 0 && this.camera.zoom !== shownZoom) {
      this.vectorMap.fpsZoomBy(this.camera.zoom / shownZoom);
      this.camera.zoom = shownZoom;
      this._playerZoomPending = false;
    }
    if (zoomBadgeShouldFlash(this._lastZoomShown, this.camera.zoom, this._playerZoomPending)) this._zoomBadgeTimer = ZOOM_BADGE_DURATION;
    this._lastZoomShown = this.camera.zoom;
    this._playerZoomPending = false;

    // Transparent game world over the live MapLibre vector basemap.
    this._updateLandmarkSightline();
    this.vectorMap.sync(this.camera, this.osmLoader, this.canvas);
    this.vectorMap.setFerryTerminals?.(this.track, this.osmLoader);
    // Both travel modes have a real model now; the canvas glyph stays only as
    // the loading fallback, and is not painted over a mesh that is ready.
    const pitched = isPitchedView(this.viewMode);
    const byWaterCraft = !!player.ferryOrigin;
    const byCanalBoat = byWaterCraft && player.ferryVessel === 'boat';
    const byFerry = byWaterCraft && !byCanalBoat;
    const boatMode = isBoat(this.travelMode);
    const byBoat = boatMode || byCanalBoat;
    const byTransit = isTransit(this.travelMode);
    const showBike = !byBoat && !byTransit && !byFerry;
    this.vectorMap.setPlayerBike(player, this.osmLoader, pitched && showBike,
      vehicleZoomScale(this.camera.zoom, this._defaultZoom ?? this.camera.zoom));
    // Grows as the camera zooms out, so a zoomed-out chase still shows the boat (vehicleZoomScale.ts boatZoomScale).
    this.vectorMap.setPlayerBoat(player, this.osmLoader, pitched && byBoat, boatZoomScale(this.camera.zoom));
    this.vectorMap.setPlayerFerry?.(player, this.osmLoader, pitched && byFerry, ferryZoomScale(this.camera.zoom));
    if (typeof this.vectorMap.setPlayerTransit === 'function') {
      let underground = false;
      if (byTransit && this.track && typeof this.track.getNearestRoad === 'function') {
        const contact = this.track.getNearestRoad(player.x, player.y, player.angle);
        const seg = contact && this.track.segments ? this.track.segments[contact.segIdx] : null;
        underground = !!(seg && seg.type === 'metro');
      }
      this.vectorMap.setPlayerTransit(player, this.osmLoader, pitched && byTransit, underground, transitZoomScale(this.camera.zoom));
    }
    // Free Ride has no route: its finish point is plumbing (freeRide.ts).
    const free = !!this.freeRide;
    this.vectorMap.setRoute(free ? null : this._liveRoutePath || this.routePath, this.osmLoader, !free && this._routeLineShown());
    this._layRoadArrow(player, pitched && showBike);
    // While a question is open this is the feature being asked about; for the
    // answer hold it is the feature just answered, so a miss shows where the
    // right one runs.
    const reveal = this.quizPromptName ? null : this._answerReveal;
    const litName = this.quizPromptName || reveal?.name || '';
    const litSegment = this.quizPromptName ? this.quizPromptSegmentIndex : (reveal?.segmentIndex ?? -1);
    const litPoint = this.quizPromptName ? this.quizPromptPointIndex : (reveal?.pointIndex ?? 0);
    // Under own ground the highlight is one draped band in every travel mode, and the boat's flat canvas copy stays off.
    const draped = !!this.vectorMap.ownGroundDrapesOverlays?.();
    // A delivery round marks the door only from 40 m (deliveryRuntime.ts).
    const doorHidden = !!this._delivery && this._deliveryHidesDoor();
    if (!free && (!boatMode || draped)) {
      this.vectorMap.setStreetHighlights(
        this.track, this.osmLoader, this.learnedNames,
        litName, litSegment,
        this._routeLineShown() ? (this._liveRoutePath || this.routePath) : null,
        !doorHidden);
    }
    if (!boatMode) {
      const stamp = this._answerStamp && this.raceTime < this._answerStamp.until ? this._answerStamp : null;
      this.vectorMap.setAnsweredStreetName?.(this.track, this.osmLoader, stamp, player);
    }

    if (!free && !doorHidden) this.renderer.drawTrack(this.camera, this.track);
    if (this._delivery) this._renderDeliveryCornerSigns();
    this._renderJunctionSigns();
    if (boatMode && !draped) {
      this.renderer.drawQuestionFeature(
        this.camera, this.track, litName,
        litSegment, litPoint, this.raceTime);
    }
    // First person: the canvas projects the rider's puffs and skid marks with the game camera, not the eye, so a
    // puff emitted behind the rider was drawn above him in the sky; at eye level they are behind the eye anyway
    // (lane fps-view-20261128; `?fpsRiderFx=0` draws them as before). The canvas vehicle glyph likewise.
    const fpsHidesRiderFx = fpsRiderFxHidden() && !!this.vectorMap.fpsActive?.();
    (window as unknown as { __canalRecallFpsRiderFxHidden?: boolean }).__canalRecallFpsRiderFxHidden = fpsHidesRiderFx;
    if (!fpsHidesRiderFx) this.renderer.drawSkidMarks(this.particles, this.camera);

    this._renderBridgeLabels();
    const meshReady = pitched && (
      byFerry ? this.vectorMap.isPlayerFerryReady?.()
        : byBoat ? this.vectorMap.isPlayerBoatReady()
        : byTransit
          ? (typeof this.vectorMap.isPlayerTransitReady === 'function' && this.vectorMap.isPlayerTransitReady())
          : this.vectorMap.isPlayerBikeReady()
    );
    const kind = byFerry ? 'ferry' : byBoat ? 'boat' : byTransit ? 'transit' : 'bike';
    const glyphPx = glyphLengthPx(kind, this.camera.zoom, pitched, (player as { length?: number }).length);
    if (!meshReady && !fpsHidesRiderFx) {
      const cos = Math.cos(player.angle), sin = Math.sin(player.angle), sample = 24;
      const on = (dx: number, dy: number) => this.camera.worldToScreen(player.x + dx * sample, player.y + dy * sample);
      drawVehicleGlyph(this.ctx, kind, glyphTransform(this.camera.worldToScreen(player.x, player.y), on(cos, sin), on(-sin, cos),
        glyphPx));
    }
    if (!fpsHidesRiderFx) this.renderer.drawParticles(this.particles, this.camera);
    // The START tag keeps off the vehicle at every zoom: the mesh's own screen box, or the canvas glyph's.
    let vehicleBox: ScreenBox | null = null;
    const meshBox = meshReady ? this.vectorMap.playerScreenBox?.(kind) ?? null : null;
    const rect = meshBox ? this.canvas.getBoundingClientRect() : null;
    if (meshBox && rect && rect.width > 0 && rect.height > 0) {
      // The mesh box is in CSS pixels; the canvas draws in its logical space (CANVAS_W × CANVAS_H).
      const sx = CANVAS_W / rect.width, sy = CANVAS_H / rect.height;
      vehicleBox = { left: meshBox.left * sx, right: meshBox.right * sx, top: meshBox.top * sy, bottom: meshBox.bottom * sy };
    }
    if (!vehicleBox) {
      const at = this.camera.worldToScreen(player.x, player.y);
      vehicleBox = glyphBox(at.x, at.y, glyphPx / 2 + 3);
    }
    this.track.placeStartTag = (centreX, defaultCentreY, pill) => startTagCentreY(centreX, defaultCentreY, pill, vehicleBox);
    // The tag marks where the ride begins; once under way it only floats (d18eca).
    // The start flight says "You" at the same spot.
    this.track.startTagGone = !!this._intro || this.viewport.mode === 'compact' || !(this._startTagLatch ||= new StartTagLatch()).visible(this.track.startPoint, player, this.quizAttempts > 0 || !!this.quizPromptName, PIXELS_PER_METER);


    // Streets stay named on the map once you have been told the name, in the
    // car as well as the boat — that is how the name sticks while you drive
    // along it. The one being asked about is withheld, or the map would be
    // answering the question for you. A label is earned per place, not per
    // name: knowing the Overtoom at the Vondelpark must not write it across
    // the Kinkerbuurt end that has never been asked.
    // Withheld in every form, not only the exact way name: a compound, a stem
    // or a bridge's printed official name that says it (mapLabelSpoils).
    const asked = this.quizPromptName || this.quizCandidateName || '';
    // A landmark question withholds every choice, not only the answer (G3).
    const withheld = withheldNames(this);
    const shownText = (text: string) => displayBridgeName(bridgeDisplayNamesOf(this.bridges), text);
    const spoilKey = withheld.length ? `${asked}\u0000${withheld.join('\u0000')}` : asked;
    if (!this._labelSpoilCache || this._labelSpoilCache.asked !== spoilKey) this._labelSpoilCache = { asked: spoilKey, spoils: new Map() };
    const spoilCache = this._labelSpoilCache.spoils;
    const spoils = (text: string) => {
      let hit = spoilCache.get(text);
      if (hit === undefined) {
        hit = (!!asked && mapLabelSpoils(text, shownText(text), asked))
          || withheld.some(name => mapLabelSpoils(text, shownText(text), name));
        spoilCache.set(text, hit);
      }
      return hit;
    };
    // A name whose street a building hides is not drawn: the canvas paints
    // over every map layer (user 2026-10-25, Oude Doelenstraat). Pitched views only.
    // Any tilted map, not only the pitched views: north- and heading-up tilt 14° (#122).
    const tilted = occlusionWanted(pitched, hasWorldCamera(this.vectorMap) ? this.vectorMap.camera.pitch() : null);
    const hiddenBy = (this._streetLabelOcclusion ||= new StreetLabelOcclusion()).frame(this.vectorMap, this.osmLoader, tilted);
    // Free Ride asks nothing, so every street and canal is named.
    // Names fade and follow their street on screen (labels/labelFade.ts, #122).
    const placement = (this._streetLabelPlacement ||= new StreetLabelPlacement());
    // Pitched views: a name standing on end along a receding street is not drawn (labels/labelSteep.ts, `?labelSteep=0`).
    placement.maxTiltDeg = pitched ? steepCap() : null;
    // First person: only the names of streets about to be reached (engine/fpsCamera.ts FPS_LABEL_CAPS lineDepthM; the
    // user on Valkenburgerstraat: "the street names in the distance are super distracting"; `?fpsLabels=0` off).
    const fpsCaps = this.vectorMap.fpsActive?.() ? fpsHudLabelCaps() : null;
    const near = (x: number, y: number) => !fpsCaps || Math.hypot(x - player.x, y - player.y) / PIXELS_PER_METER <= fpsCaps.lineDepthM;
    if (free) this.track.drawLabels(ctx, this.camera, (text, x, y) => !(withheld.length && spoils(text)) && near(x, y), '', player, this._freeRideLabelCandidates(), shownText, hiddenBy, placement);
    else this.track.drawLabels(ctx, this.camera,
      (text, x, y) => (this._mapLabelNames.has(text) || this._isPlaceKnown(text, x, y)) && !(asked && spoils(text)) && near(x, y),
      asked, player,
      (labels, cx, cy, reach) => (this._streetLabelCandidates ||= new StreetLabelCandidates())
        .candidates(labels, { mapLabelNames: this._mapLabelNames, knownPlaces: this._knownPlaces }, cx, cy, reach),
      shownText, hiddenBy, placement);

    // Results replace the live HUD rather than competing with it.
    if (this.state === GameState.FINISHED) { this._renderFinish(); return; }

    this._syncHudLayout();
    const teaching = this._teachingGate();
    const showMiniMap = canShowMiniMap(this.showMiniMap, teaching);
    if (byWaterCraft || player.ferryHandover) this._renderFerryNotice(player, showMiniMap);
    this._renderWaterDockBeacons(player, showMiniMap);
    // Hide a new route name from the first candidate frame, not only after the
    // delayed question opens. Otherwise the HUD reveals the answer during the
    // turn-confirmation window. Transit keeps a sticky line plaque after the
    // first answer — stop/street quizzes must not blank it.
    // The plaque names the same street the question settles on: a deck OSM
    // maps under the bridge's name ("Niek Engelschmanbrug" carrying the
    // Raadhuisstraat) reads as the carried street, so the corridor plaque
    // does not blank for the length of a bridge. The ordinary withholding
    // rule below still applies to it, so the carried street shows only once it
    // is the settled corridor, or answered or shown (bridgeStreetName.ts).
    const roadName = isTransit(this.travelMode)
      ? this.track.getRoadName(player.x, player.y, player.angle)
      : this._routeQuestionRoadName(player.angle);
    let visibleRouteName = '';
    let routeAnswerHidden = false;
    if (isTransit(this.travelMode) && window.CanalRecallTransit?.transitPlaqueRouteName) {
      const plaque = window.CanalRecallTransit.transitPlaqueRouteName({
        activeLine: this._activeTransitLine || '',
        roadName: roadName || '',
        quizPromptName: this.quizPromptName || '',
        quizPromptSubject: this.quizPromptSubject || '',
        quizCandidateName: this.quizCandidateName || '',
        quizCurrentName: this.quizCurrentName || '',
        transitLegIndex: this._transitLegIndex || 0,
      });
      visibleRouteName = plaque.routeName;
      routeAnswerHidden = plaque.answerHidden;
    } else if (free || this._delivery) {
      // Nothing is asked (Free Ride, a delivery round: the question is where, not what), so the street is simply named: a transparent deck by its own (bridge) name, an unnamed cycle
      // track by the named way it runs beside, a short unnamed stretch by the last name (freeRidePlaque.ts).
      const track = this.track;
      const named = freeRidePlaqueName({
        questionName: roadName || '',
        rawName: track.getRoadName(player.x, player.y, player.angle) || '',
        besideName: () => {
          const under = track.getNearestRoad(player.x, player.y, player.angle);
          return under && track.roadIndex ? namedWayBeside(track.roadIndex, player.x, player.y, under.angle, PIXELS_PER_METER) : '';
        },
        wayKind: () => {
          const under = track.getNearestRoad(player.x, player.y, player.angle);
          const key = under ? unnamedWayKey(track.segments[under.segIdx] as { type?: string; walkBike?: boolean; walkKind?: string }) : null;
          return key ? tr(key) : '';
        },
      });
      const self = this as unknown as { _freeRidePlaqueHold?: PlaqueNameHold };
      const held = (self._freeRidePlaqueHold ||= new PlaqueNameHold(HOLD_METRES * PIXELS_PER_METER)).update(named, player.x, player.y);
      visibleRouteName = held ? displayBridgeName(bridgeDisplayNamesOf(this.bridges), held) : '';
    } else {
      const plaque = routePlaqueName({
        roadName: roadName || '',
        currentName: this.quizCurrentName || '',
        promptName: this.quizPromptName || '',
        candidateName: this.quizCandidateName || '',
        revealed: !!roadName && this.revealedNames.has(roadName),
        learned: !!roadName && this.learnedNames.has(roadName),
        // A bridge deck prints under its official spelling once it may show.
        shownName: roadName ? displayBridgeName(bridgeDisplayNamesOf(this.bridges), roadName) : '',
        teaches: !!roadName && !!(this as unknown as { _showsNameUnasked?(name: string): boolean })._showsNameUnasked?.(roadName),
      });
      visibleRouteName = plaque.routeName;
      routeAnswerHidden = plaque.answerHidden;
    }
    // What the plaque prints this frame (specs read it: riding-feedback-20261217.spec.ts).
    (this as unknown as { _lastPlaqueName?: string })._lastPlaqueName = routeAnswerHidden ? '' : visibleRouteName;
    this._streetStoryLine = isTransit(this.travelMode) ? '' : this._streetStory(routeAnswerHidden ? '' : visibleRouteName, teaching);
    // One plaque: street, neighbourhood + trip, score. Speed and odometer live
    // here on every viewport; there is no separate trip pill any more.
    const { feedback, restrictionNote } = this._plaqueNotes();
    // The finish arrow sits inside the destination card, so the heading and
    // the distance are one readout instead of two boxes saying "955 m". On a
    // portrait phone that card is folded into the plaque itself.
    const finishAngle = this.routeOptions.arrow && !free
      ? this.hud.finishDirection(player.x, player.y,
        this.track.finishPoint.x, this.track.finishPoint.y, this.camera)
      : null;
    const destinationLabel = this._destinationLabel();
    const distanceToFinish = this._hudDistanceToFinishPx();
    const merged = this._hudRects().destinationInRecall;
    // While a junction call is open the sign holds the street to find, not the one underneath (junctionCallRuntime.ts).
    const called = this._junctionAsked();
    const calledName = called ? displayBridgeName(bridgeDisplayNamesOf(this.bridges), called) : '';
    // The canvas plaque has no room above its name, so "Next" stands on it; the overlay says so above the sign.
    const signName = !called ? visibleRouteName : rideHudOn() ? calledName : tr('ride.call.plaque', { name: calledName });
    const signHidden = !called && routeAnswerHidden;
    const signRevealed = !!this._signReveal && !routeAnswerHidden
      && (this._signReveal.name === (called || roadName) || (!called && this._signReveal.name === visibleRouteName));
    const neighborhood = called ? '' : this.currentNeighborhood;
    const teachTally = free ? null : (this as unknown as { _teachTally?(): string | null })._teachTally?.() ?? null;
    // A delivery shift has only the goal card, also with the older canvas readouts asked for.
    if (rideHudOn() || this._delivery) {
      this._syncRideHud({
        routeName: signName, answerHidden: signHidden, signRevealed, neighborhood, story: this._streetStoryLine, tally: called ? '' : teachTally, lead: called ? tr('ride.call.tally') : '',
        feedback: free ? '' : feedback, restrictionNote, finishAngle, destinationLabel, distanceToFinish,
      });
    } else this.hud.drawPlaque(ctx, {
      routeName: signName,
      neighborhood,
      answerHidden: signHidden,
      correct: this.quizCorrect,
      attempts: this.quizAttempts,
      points: this.quizPoints,
      streak: this.quizStreak,
      gamey: this.gameyFeatures,
      trip: this.hud.tripText(player.speed, this._playerDistancePx()),
      feedback: free ? '' : feedback,
      restrictionNote,
      tally: free ? this._freeRideTally() : teachTally,
      // The sign goes up once, for the street just named; the plaque shows it by its shown spelling.
      signRevealMs: signRevealed ? performance.now() - this._signReveal!.at : null,
      destination: merged && !free ? {
        // "to your destination" says nothing; only a real name earns room.
        name: destinationLabel && destinationLabel !== 'your destination' ? destinationLabel : '',
        distancePx: distanceToFinish,
        arrowAngle: finishAngle,
      } : null,
    });
    if (!merged && !free && !this._delivery && !rideHudOn()) {
      this.hud.drawDestination(ctx, destinationLabel, distanceToFinish,
        this._routeLearningPlan?.expectedNovelty ?? null, finishAngle);
    }

    // The radar carries its own N. The rose is for the rides without it.
    if (this._compassDrawn()) this.hud.drawCompass(ctx, this.camera);
    if (showMiniMap) this._renderMinimap();
    this.vectorMap.setQuizQuietMap(!canShowPoiLabels(true, teaching));
    if (free) this._renderFreeRideMarkers();
    this._renderLandmarkNotice();
    this._renderNeighborhoodNotice();
    this._renderZoomBadge();
    this._renderRecenterButton();
    if (this._debugMode) this._renderDebug();
    this._renderControlsHint();
    this._renderIntroOverlay();

    if (this.state === GameState.RACING && !this._overlayOpen() && !this._intro) {
      // Last, so nothing can be drawn over the only way to steer — but not at
      // all while a question or panel owns the screen: the vehicle is stopped,
      // the card covers the stick, and a stick drawn under a card is dead controls.
      if (this.controlMode === 'street') {
        const follow = this.player?.streetFollowView ?? null;
        const marker = follow?.turnMarker;
        // The painted arrow already bends into the street to be taken.
        if (marker && !this._roadArrowView) {
          // Pointing down the street to be taken, in screen terms (the map may
          // be turned and tilted). No label: the street may be the question.
          const at = this.camera.worldToScreen(marker.x, marker.y);
          const ahead = this.camera.worldToScreen(marker.x + Math.cos(marker.heading) * 30, marker.y + Math.sin(marker.heading) * 30);
          if (at && ahead && !hidesOffView(at)) this.hud.drawTurnMarker(ctx, at, Math.atan2(ahead.y - at.y, ahead.x - at.x));
        }
        this.hud.drawStreetPad(ctx, follow && { ...follow, buttons: this.input.streetButtons });
      } else {
        this.hud.drawStick(ctx, this.input.stickView);
      }
      if (this._touchHintShowing()) this.hud.drawTouchHint(ctx, this.controlMode, !!this.player?.streetFollowView?.parked);
    }
    if (this.state === GameState.PAUSED) this._renderPaused();
    if (this.state === GameState.FINISHED) this._renderFinish();
  }

  _streetStoryCue?: StreetStoryCue;
  declare _streetStoryLine?: string;
  declare _landmarkNotice: LandmarkHost['_landmarkNotice'];
  declare _landmarkNoticeSource: LandmarkHost['_landmarkNoticeSource'];
  declare _landmarkNoticeState: LandmarkHost['_landmarkNoticeState'];
  declare _neighborhoodNoticeTimer: number;
  declare streetKnowledge: LandmarkHost['streetKnowledge'];
  _streetStoryKnown?: { from: unknown; name: string; line: string };

  /** Why the street on the sign is called that, for the line under it, or '' (streetStory.ts). */
  _streetStory(name: string, teaching: TeachingGateInput): string {
    const compact = this.viewport.mode === 'compact';
    // A phone shows one text at a time. A card nobody asked for makes way once it has had its time.
    if (compact && this._landmarkNotice && this._landmarkNoticeSource !== 'click' && this._landmarkNoticeSource !== 'arrival'
      && this._landmarkNoticeState.elapsed >= LEAVE_SECONDS && this._streetStoryCue?.waiting(name)) this._clearLandmarkNotice();
    return (this._streetStoryCue ||= new StreetStoryCue()).update({
      // Before the bike has set off a phone shows where you are and how to go, and no more.
      name: compact && this.viewport.parked ? '' : name, now: this.raceTime,
      busy: teaching.quizOpen || teaching.promptVisible || teaching.utilityOpen
        || compact && (!!this._landmarkNotice || this._neighborhoodNoticeTimer > 0),
      lineOf: street => {
        const from = this.streetKnowledge;
        if (this._streetStoryKnown?.name !== street || this._streetStoryKnown.from !== from) {
          const find = (type: 'street' | 'water' | 'bridge') => routeKnowledgeFor(from, street, type, value => this._normaliseCanalName(value));
          this._streetStoryKnown = { from, name: street, line: streetStoryLine(find(isBoat(this.travelMode) ? 'water' : 'street') ?? find('bridge')) };
        }
        const line = this._streetStoryKnown.line;
        // It may name the street that is asked next.
        return textSpoils(line, cardWithheldNames(this)) ? '' : line;
      },
    });
  }

  _rideCards?: RideCards | null;
  _rideHudKey?: string;
  _rideHudWords?: string;
  _rideMeasureAt?: number;
  _rideMeasureChecksLeft?: number;
  _rideMeasureVpKey?: string;
  _fastHudMeasure?: boolean;
  _canvasCssCache?: { vpKey: string; width: number; height: number };

  _canvasCssWidth(): number {
    const vpKey = `${this.viewport?.width ?? 0}x${this.viewport?.height ?? 0}|${typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : ''}`;
    if (this._canvasCssCache?.vpKey === vpKey && this._canvasCssCache.width > 0) return this._canvasCssCache.width;
    const rect = this.canvas?.getBoundingClientRect?.();
    const width = rect?.width || 0, height = rect?.height || 0;
    if (width > 0) this._canvasCssCache = { vpKey, width, height };
    return width;
  }

  /** What the riding screen says this frame, to the overlay (overlay/RideHud.tsx), and where its cards are, to the canvas. */
  _syncRideHud(view: {
    routeName: string; answerHidden: boolean; signRevealed: boolean; neighborhood: string; story: string; tally: string | null; lead: string; feedback: string; restrictionNote: string;
    finishAngle: number | null; destinationLabel: string; distanceToFinish: number;
  }): void {
    const store = this._overlay?.store;
    if (!store?.setRide) return;
    if (this._fastHudMeasure === undefined) {
      try { this._fastHudMeasure = new URLSearchParams(window.location?.search ?? '').get('fastHudMeasure') !== '0'; } catch { this._fastHudMeasure = true; }
    }
    const now = performance.now();
    const vpKey = `${this.viewport?.width ?? 0}x${this.viewport?.height ?? 0}|${typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : ''}`;
    if (this._fastHudMeasure) {
      if (vpKey !== this._rideMeasureVpKey) {
        this._rideMeasureVpKey = vpKey;
        this._canvasCssCache = undefined;
        this._rideMeasureChecksLeft = 2;
        this._rideMeasureAt = now;
      }
      // Read clean layout from prior frame BEFORE mutating DOM via store.setRide (eliminates 57 ms forced synchronous reflow).
      if ((this._rideMeasureChecksLeft ?? 0) > 0 && now >= (this._rideMeasureAt ?? 0)) {
        this._rideCards = measureRideCards(this.canvas, CANVAS_W, CANVAS_H);
        this._rideMeasureChecksLeft = (this._rideMeasureChecksLeft ?? 1) - 1;
        this._rideMeasureAt = now + 300;
      }
    }
    const compact = this.viewport.mode === 'compact';
    const free = !!this.freeRide;
    const goal: RideHudGoal | null = free ? null : this._delivery ? this._deliveryGoal(needleDegrees(view.finishAngle)) : {
      kind: 'ride',
      label: tr('hud.rideTo'),
      sign: { name: view.destinationLabel },
      distance: this.hud._destinationDistance?.(view.distanceToFinish) ?? '',
      needleDeg: needleDegrees(view.finishAngle),
    };
    const streak = this.gameyFeatures && this.quizStreak >= 2 ? `  ·  ${tr('hud.streakCompact', { streak: this.quizStreak })}` : '';
    const model = rideHudModel({
      compact, stacked: this._hudRects().destinationInRecall,
      street: view.routeName, hidden: view.answerHidden, neighborhood: this._placeNameNow(view.neighborhood || '', ''), lead: view.lead, reveal: view.signRevealed, story: view.story,
      // On a ride that teaches, the streets met; it has nothing to say before the first one.
      score: free || this._delivery || compact && this.viewport.parked ? null : view.tally !== null ? view.tally
        : window.CanalRecallUi.scoreTally({ correct: this.quizCorrect, attempts: this.quizAttempts, points: this.quizPoints, gamey: this.gameyFeatures }) + streak,
      attempts: view.tally !== null ? 1 : this.quizAttempts, rule: view.restrictionNote,
      // The start's "Ride toward X" repeats the goal card beside it; a delivery says it all on its ticket.
      // While the question card is up it says the result itself.
      feedback: this._delivery || this._prompt?.style.display === 'flex' ? '' : this.quizAttempts === 0 && view.destinationLabel && view.feedback.includes(view.destinationLabel) ? '' : view.feedback,
      goal,
    });
    const key = JSON.stringify(model);
    if (key !== this._rideHudKey) {
      this._rideHudKey = key;
      store.setRide(model);
      // The metres and the needle change several times a second and move no card by more than a figure.
      const words = JSON.stringify(model, (name, value) => (name === 'distance' ? String(value).length : name === 'needleDeg' ? 0 : value));
      if (words !== this._rideHudWords) {
        this._rideHudWords = words;
        if (this._fastHudMeasure) {
          this._rideMeasureChecksLeft = 2;
          this._rideMeasureAt = this._rideCards ? now + 16 : now + 16;
        } else {
          this._rideMeasureAt = 0;
        }
      }
    }
    if (!this._fastHudMeasure) {
      // Reading the page's layout costs a reflow: when the words change, and twice a second for a late font or a resize.
      if (now >= (this._rideMeasureAt ?? 0)) {
        this._rideMeasureAt = this._rideMeasureAt === 0 ? now + 60 : now + 500;
        this._rideCards = measureRideCards(this.canvas, CANVAS_W, CANVAS_H);
      }
    }
    // Map labels keep out from under the cards, as they do for the canvas's own.
    for (const rect of this._rideCards?.rects ?? []) this.hud.noteCard?.(rect);
  }

  _clearRideHud(): void {
    this._syncNotice(null);
    if (!this._rideHudKey) return;
    this._rideHudKey = this._rideHudWords = '';
    this._rideCards = null;
    this._rideMeasureChecksLeft = 0;
    this._overlay?.store.setRide?.(null);
  }

  /** Whether the touch hint strip is drawn over the d-pad. Parked at the
   *  start of a street-follow ride it stays up: it is the only thing saying a
   *  press sets off. The phone's bottom cards stack above it (#286). */
  _touchHintShowing(): boolean {
    if (!this._hudRects().dpad || this.state !== GameState.RACING || this._overlayOpen() || this._intro) return false;
    // A bottom card up on the phone takes the hint's place for as long as it
    // is open: the strip ran over the card's Noticed pill, and stacking the
    // card above it pushed the card over the bike (#286). The pad's arrows
    // still pulse while parked.
    const cards = this as unknown as { _landmarkNotice?: unknown; _landmarkNoticeAlpha?: number; _neighborhoodNotice?: unknown; _neighborhoodNoticeTimer?: number };
    if (this.viewport?.mode === 'compact' && ((cards._landmarkNotice && (cards._landmarkNoticeAlpha ?? 0) > 0)
      || (cards._neighborhoodNotice && (cards._neighborhoodNoticeTimer ?? 0) > 0))) return false;
    const parked = this.controlMode === 'street' && !!this.player?.streetFollowView?.parked;
    return !!this.input.showTouchHint || parked;
  }

  /** The plaque's optional lines: quiz feedback (or the home-ring note) and a
   *  real-world cycling ban on this corridor — which never names the street,
   *  since the headline may still be hidden under a quiz. */
  _plaqueNotes(): { feedback: string; restrictionNote: string } {
    let restrictionNote = '';
    const player = this.player;
    if (isCar(this.travelMode) && player && (player as unknown as { walkingBike?: boolean }).walkingBike) {
      // On a walk-the-bike link (walkBridges.ts): the bike is at walking pace, and the plaque says why: a footbridge,
      // steps it is carried up, or a park path that bans bikes.
      const road = this.track.getNearestRoad(player.x, player.y, player.angle);
      const segment = road && this.track.segments?.[road.segIdx] as { walkBike?: boolean; walkKind?: WalkKind } | undefined;
      restrictionNote = tr(walkNoticeKey(segment?.walkBike ? segment.walkKind : null));
    } else if (isCar(this.travelMode) && player) {
      const road = this.track.getNearestRoad(player.x, player.y, player.angle);
      const segment = road && this.track.segments?.[road.segIdx];
      if (segment?.bicycleRestricted) {
        restrictionNote = bicycleRestrictionNotice({
          bicycleRestricted: 'yes',
          bicycle: segment.bicycle || 'no',
        }) || tr('ride.noCycling');
      }
    }
    // The home radius is fixed for the ride and the setup screen already says
    // it, so on desktop the plaque's fourth line is left to quiz feedback.
    // Read the viewport, not _hudRects(): _syncHudLayout calls this to size
    // the plaque, so asking for the layout here recursed without end.
    const homeLearningNote = this.routePattern === 'home'
      && this.viewport.mode === 'compact'
      && Number.isFinite(this._homeLearningRadiusKm)
      && this._homeLearningRadiusKm > 0
      ? `Learning near home · ${formatRideDistance(this._homeLearningRadiusKm, { aboutWord: tr('ride.distance.about') })}`
      : '';
    return { feedback: this.quizFeedback || homeLearningNote, restrictionNote };
  }

  /** Place the whole HUD for this frame. One call, so every card agrees about
   *  where the others are and the phone layout stays collision-free. */
  _syncHudLayout(): void {
    const ui = window.CanalRecallUi;
    const teaching = this._teachingGate();
    const minimapVisible = canShowMiniMap(this.showMiniMap, teaching);
    this._hudLayoutCache = ui.hudLayout({
      viewport: this.viewport,
      tripWidth: 180,
      landmarkHeight: 130,
      feedbackVisible: !!this.quizFeedback,
      plaqueExtraLines: (() => {
        const notes = this._plaqueNotes();
        return (notes.feedback ? 1 : 0) + (notes.restrictionNote ? 1 : 0);
      })(),
      neighborhoodVisible: !!this.currentNeighborhood,
      minimapVisible,
      minimapShape: this._radarAvailable() ? 'radar' : 'city',
      zoomVisible: this._zoomBadgeTimer > 0,
      controlsVisible: !rideHudOn() && !this.input.isMobile && this.raceTime < CONTROLS_HINT_DURATION,
      rideCards: this._rideCards ? { here: this._rideCards.here, goal: this._rideCards.goal } : undefined,
    });
    this.hud.setLayout(this._hudLayoutCache);
  }

  /** The frame's layout, computing it if a caller runs before _syncHudLayout. */
  _hudRects(): ReturnType<typeof window.CanalRecallUi.hudLayout> {
    if (!this._hudLayoutCache) this._syncHudLayout();
    return this._hudLayoutCache!;
  }

  /** The player's odometer, in world px. Not on the shared vehicle type
   *  because only the presentation layer reads it. */
  _playerDistancePx(): number {
    return (this.player as unknown as { distancePx?: number })?.distancePx ?? 0;
  }

  /** Shown briefly after a change rather than permanently: a standing "35%"
   *  reads as a mystery statistic. */
  _renderZoomBadge(): void {
    if (this._zoomBadgeTimer <= 0) return;
    const ctx = this.ctx;
    const rect = this._hudRects().zoomBadge;
    const surface = window.CanalRecallUi.hudSurface;
    this.hud.paperCard(ctx, rect, { radius: 9 });
    ctx.fillStyle = surface.inkMuted;
    ctx.font = `700 11px ${surface.fontMono}`;
    ctx.textAlign = 'center';
    ctx.fillText(zoomBadgeText(this.camera.zoom), rect.x + rect.width / 2, rect.y + 15);
  }

  _renderRecenterButton(): void {
    if (Math.hypot(this.camera.panX, this.camera.panY) <= 40) {
      this._recenterBtnBounds = null;
      return;
    }
    const ctx = this.ctx;
    const layout = this._hudRects();
    const compact = layout.mode === 'compact';
    // 44 px is the smallest reliable touch target; the desktop button was 28.
    const width = compact ? 132 : 116, height = compact ? 44 : 36;
    const x = Math.round(CANVAS_W / 2 - width / 2);
    // Below the top card stack, which is taller on a phone than on desktop.
    const y = Math.round(compact ? layout.destination.y + layout.destination.height + 10 : 70);
    const surface = window.CanalRecallUi.hudSurface;
    this.hud.paperCard(ctx, { x, y, width, height }, { solid: true, radius: 6 });
    ctx.save();
    ctx.fillStyle = surface.ink;
    ctx.font = `600 14px ${surface.fontUi}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const label = tr('ride.recenter');
    const metrics = ctx.measureText(label);
    const textY = y + height / 2 + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
    ctx.fillText(label, CANVAS_W / 2, textY);
    ctx.restore();
    this._recenterBtnBounds = { x, y, w: width, h: height };
  }

  // ---- Minimap ----

  /** The minimap shows north too, so the compass is only there without it. */
  _compassDrawn(): boolean {
    return !rideHudOn() || !this.showMiniMap || !this._radarAvailable();
  }

  /** The radar needs the own-map extract, which exists for Amsterdam only;
   *  the M key's whole-city sheet is the other choice. */
  _radarAvailable(): boolean {
    return this.minimapMode !== 'city' && (this.cityId || 'amsterdam') === 'amsterdam';
  }

  /** M / Tab: radar → whole city → off → radar. */
  _cycleMinimap(): void {
    if (!this.showMiniMap) { this.showMiniMap = true; this.minimapMode = 'radar'; }
    else if (this.minimapMode !== 'city') this.minimapMode = 'city';
    else { this.showMiniMap = false; this.minimapMode = 'radar'; }
  }

  _renderMinimap(): void {
    if (this._radarAvailable()) this._renderRadar();
    else this.hud.drawCityOverview(this.ctx, this);
    const rect = this._hudRects().minimap;
    if (rect) this.hud.noteCard?.(rect);
  }

  /** The riding radar: centred on the rider, turning with the main view. */
  _renderRadar(): void {
    const player = this.player;
    const loader = this.osmLoader;
    if (!player || !this.track || loader?._lastCenterLat == null || loader._lastCenterLng == null) return;
    const frame = loader as GameLoaderFrame;
    const radar = (this._radar ||= new RadarMap());
    void radar.load(RADAR_OVERVIEW_URL);
    const local = (x: number, y: number) => { const [lng, lat] = gameWorldToLngLat(x, y, frame, PIXELS_PER_METER); return radarLocal(lng, lat); };
    const layout = this._hudRects();
    const range = RADAR_RADIUS_M[layout.mode === 'compact' ? 'compact' : 'desktop'];
    const maxSpeed = (player as unknown as { maxSpeed?: number }).maxSpeed;
    const speedRatio = maxSpeed ? Math.abs(player.speed) / maxSpeed : 0;
    const at = local(player.x, player.y);
    // A delivery's lit area (deliveryRuntime.ts): the radar opens up until all of it is on the map.
    const lit = this._delivery ? this._deliveryArea() : null;
    const area = lit ? { at: radarLocal(lit.lng, lit.lat), radiusM: lit.radiusM } : null;
    const target = Math.max(radarRadiusForSpeed(speedRatio, range),
      area ? Math.hypot(area.at[0] - at[0], area.at[1] - at[1]) + area.radiusM * 1.1 : 0);
    // Eased, so the radar breathes with speed instead of pumping with the throttle.
    const now = performance.now();
    const dt = Math.min(0.1, Math.max(0, (now - (this._radarAt ?? now)) / 1000));
    this._radarAt = now;
    this._radarRadiusM = this._radarRadiusM == null ? target : this._radarRadiusM + (target - this._radarRadiusM) * Math.min(1, dt * 1.5);
    // The route in local metres, once per route (and per projection origin).
    const source = this._liveRoutePath || this.routePath;
    let cached = this._radarRoute;
    if (source && (!cached || cached.source !== source || cached.offsetX !== loader._lastOffsetX || cached.offsetY !== loader._lastOffsetY)) {
      const flat = new Float32Array(source.length * 2);
      source.forEach((p, i) => { const [x, y] = local(p.x, p.y); flat[i * 2] = x; flat[i * 2 + 1] = y; });
      cached = this._radarRoute = { source, offsetX: loader._lastOffsetX, offsetY: loader._lastOffsetY, local: flat };
      this._radarRouteIndex = 0;
    }
    const route = this.routeOptions?.line !== false && source && cached ? cached.local : null;
    if (route) this._radarRouteIndex = nearestRouteIndex(route, at, this._radarRouteIndex ?? 0);
    const finish = this.track.finishPoint;
    radar.draw(this.ctx, layout.minimap, {
      at,
      rotation: this.camera.rotation || 0,
      angle: player.angle,
      radiusM: this._radarRadiusM,
      destination: finish && !this.freeRide && (!this._delivery || this._deliveryNeedle()) ? local(finish.x, finish.y) : null,
      route,
      routeIndex: this._radarRouteIndex ?? 0,
      area,
      places: this.freeRide ? this._freeRideRadarPlaces().map(p => local(p.x, p.y)) : null,
    }, range[0]);
  }

  _radarAt?: number;
  /** The arrival title as last laid out (size and lines), read by tests. */
  _finishTitleLayout?: FinishTitleLayout;

  /** Only while the player is settling in. It used to sit permanently on top
   *  of the recall panel. */
  _renderControlsHint(): void {
    // The keys are in the help panel (?); six of them across every start explained none.
    if (rideHudOn() || this.input.isMobile || this.raceTime >= CONTROLS_HINT_DURATION || this._intro) return;
    const ctx = this.ctx;
    const rect = this._hudRects().controlsHint;
    const surface = window.CanalRecallUi.hudSurface;
    // Bare text over the map was unreadable on white streets; this is the same
    // navy plate as every other readout, sized to the line.
    const text = tr('ride.controlsHint');
    ctx.save();
    ctx.globalAlpha = Math.min(1, CONTROLS_HINT_DURATION - this.raceTime);
    ctx.font = `600 11px ${surface.fontMono}`;
    const width = Math.min(ctx.measureText(text).width + 24, CANVAS_W - 16);
    const plate = { x: Math.round(rect.x + rect.width / 2 - width / 2), y: rect.y - 6, width, height: 22 };
    this.hud.paperCard(ctx, plate, { radius: 9 });
    ctx.fillStyle = surface.inkMuted;
    ctx.textAlign = 'center';
    // Centre the ink, not a guessed baseline: a fixed alphabetic offset sat
    // the line low in the plate (user report 2026-10-03).
    ctx.textBaseline = 'alphabetic';
    const ink = ctx.measureText(text);
    const ascent = ink.actualBoundingBoxAscent || 8;
    const descent = ink.actualBoundingBoxDescent || 2;
    ctx.fillText(text, plate.x + plate.width / 2, plate.y + plate.height / 2 + (ascent - descent) / 2);
    ctx.restore();
  }

  /** Seconds spent riding: a question stops the bike, so reading it does not count against the ride (2026-12-22). */
  _rideSeconds(): number {
    return Math.max(0, this.raceTime - (this._heldTime || 0));
  }

  // ---- Menu ----

  /** What is behind the start screen, the delivery ticket and the loader's first frame: plain paper. The overlay owns the words. */
  _renderMenu(): void {
    this.ctx.fillStyle = '#f4efe5';
    this.ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  // ---- Pause ----

  _pauseKey?: string;

  _renderPaused(): void {
    const actions: PauseAction[] = [
      { id: 'resume', key: 'P', caption: tr('ride.resume'), primary: true },
      { id: 'route', key: 'M', caption: tr('ride.routeSetup') },
    ];
    const copied = this._copiedTimer > 0;
    if (this._shareUrl) actions.push({ id: 'copy', key: 'C', caption: copied ? tr('ride.linkCopied') : tr('ride.shareRoute') });
    const free = !!this.freeRide;
    const name = free ? '' : this._destinationLabel();
    const build = (window as { CanalRecallBuild?: { short?: string } }).CanalRecallBuild?.short;
    const model: PauseCardModel = {
      title: tr('ride.paused'),
      destination: name ? { label: tr('hud.rideTo'), name } : null,
      subtitle: free ? [tr('freeRide.badge'), this.currentNeighborhood].filter(Boolean).join('  ·  ') : '',
      stats: pauseStatsText((key, vars) => tr(key, vars), {
        timeS: this._rideSeconds(),
        km: this._playerDistancePx() / PIXELS_PER_METER / 1000,
        correct: this.quizCorrect,
        attempts: this.quizAttempts,
        freeRide: free || !!this._delivery,
      }),
      actions,
      ...(this.viewport.mode === 'compact' ? {
        more: [
          { id: 'settings', key: 'G', caption: tr('utility.settings') },
          { id: 'help', key: '?', caption: tr('utility.help') },
          { id: 'report', key: '', caption: tr('ride.reportProblem') },
        ],
        build: build ? tr('ride.version', { build }) : '',
      } satisfies Partial<PauseCardModel> : {}),
      compact: this.viewport.mode === 'compact',
    };
    const key = JSON.stringify(model);
    if (key === this._pauseKey) return;
    this._pauseKey = key;
    this._overlay?.store.setPause?.(model);
  }

  _clearPauseCard(): void {
    if (!this._pauseKey) return;
    this._pauseKey = '';
    this._overlay?.store.setPause?.(null);
  }

  // ---- The arrival card ----

  /**
   * One surface, one type system, and a running list of blocks that report
   * their own height, so the card measures itself instead of keeping a stack
   * of hand-tuned offsets in step with the layout below.
   *
   * Time is a stat here, not the headline: the game does not reward speed, and
   * a 38 px stopwatch said it did.
   */
  _renderFinish(): void {
    if (this._delivery && this._overlay?.store?.setArrival) {
      // The card's own scrim dims the city (arrival-card.css, .delivery).
      this._renderDeliveryFinish();
      return;
    }
    // Chained stops: the arrival joins the run once; an ended run shows its card instead.
    this._recordRunStop();
    if (this._runCard) { this._clearArrivalCard(); this._renderRunCard(this._runCard); return; }
    const store = this._overlay?.store;
    if (!store?.setArrival || arrivalCardOnCanvas()) { this._renderFinishCanvas(); return; }
    // The card itself is the overlay's (overlay/ArrivalCard.tsx); the canvas only dims the city under it.
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(28,24,18,.34)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    const compact = this.viewport.mode === 'compact';
    const model = this._arrivalCardModel(compact);
    const key = JSON.stringify(model) + (compact ? '|c' : '');
    if (key !== this._arrivalKey) {
      this._arrivalKey = key;
      store.setArrival(model, compact);
    }
    this._syncArrivalBounds();
  }

  /** The chase camera moves in along a street and pulls back at rest and before a bend (drive/chaseCloseness.ts). */
  _updateChaseCloseness(player: Vehicle): void {
    const now = performance.now();
    const dt = this._closenessAt ? (now - this._closenessAt) / 1000 : 0;
    this._closenessAt = now;
    let target = 0;
    const camView = (this.vectorMap as { camViewNow?: () => string }).camViewNow?.() ?? 'chase';
    if (this.state === GameState.RACING && this.camera.viewMode === 'chase' && camView === 'chase' && isCar(this.travelMode)
      && !this.camera.detached && (chaseCloseOn ??= chaseCloseEnabled(globalThis.location?.search ?? ''))) {
      const maxSpeed = (player as Vehicle & { maxSpeed?: number }).maxSpeed || 1;
      const bend = bendAhead(this._liveRoutePath || this.routePath, player, PIXELS_PER_METER, this._closenessHint ?? 0);
      this._closenessHint = bend.index;
      target = closenessTarget(Math.abs(player.speed) / maxSpeed, bend.distanceM);
    }
    this.camera.closeness = stepCloseness(this.camera.closeness ?? 0, target, dt, !!this.camera.reducedMotion);
  }

  /** Takes the overlay's arrival card down (a new ride, the run card, route setup). */
  _clearArrivalCard(): void {
    if (!this._arrivalKey) return;
    this._arrivalKey = null;
    this._overlay?.store.setArrival?.(null);
  }

  /** The overlay card's buttons and box in canvas units, where the specs and the canvas hit tests read them. */
  _syncArrivalBounds(): void {
    const card = typeof document === 'undefined' ? null : document.getElementById('arrival-card');
    if (!card || !this.canvas) return;
    const canvasRect = this.canvas.getBoundingClientRect();
    const toCanvas = (rect: DOMRect) => domToCanvasBounds(rect, canvasRect, CANVAS_W, CANVAS_H);
    this._finishCardBounds = toCanvas(card.getBoundingClientRect());
    const buttons: NonNullable<typeof this._finishButtonBounds> = [];
    card.querySelectorAll<HTMLElement>('[data-arrival-action]').forEach(button => {
      const id = button.dataset.arrivalAction as 'again' | 'route' | 'copy' | 'end';
      buttons.push({ ...toCanvas(button.getBoundingClientRect()), id });
    });
    this._finishButtonBounds = buttons;
  }

  /** What the overlay's arrival card shows (arrivalCard.ts), gathered from this ride. */
  _arrivalCardModel(compact: boolean): ArrivalCardModel {
    const gamey = this.gameyFeatures;
    const tour = this._tourArrival || null;
    const buurt = buurtFinishBlurb(this.routeTo as { name?: string; buurtPlace?: boolean } | null, (this as unknown as { neighborhoods?: Array<{ name: string; wikipediaExtract?: string }> }).neighborhoods);
    const landmark = buurt ? null : this._finishLandmark();
    const image = landmark ? this._landmarkImages?.get(landmark.id) : undefined;
    const photoUrl = image && image.complete && image.naturalWidth > 0 ? image.src : null;
    let story: ArrivalCardModel['story'] = null;
    if (tour) {
      const where = tr('ride.arrival.tourStop', { title: tour.title, stop: tour.stopIndex + 1, count: tour.stopCount });
      story = { kicker: where, text: tour.why, photoUrl: null };
    } else if (buurt?.text) {
      story = { kicker: tr('ride.arrival.neighborhoodWiki'), text: buurt.text, photoUrl: null };
    } else if (landmark) {
      const kind = kindLabel(String(landmark.type || 'landmark'));
      story = { kicker: landmark.wikipediaUrl ? `${kind}  ·  ${tr('card.wikipedia')}` : kind, text: this._finishBlurbText(landmark), photoUrl };
    }

    // The signs: every street named right this ride, by its shown spelling.
    const shown = (name: string) => displayBridgeName(bridgeDisplayNamesOf(this.bridges), name) || name;
    const strip = signStrip((this._rideNamedNames || []).map(shown), compact ? 4 : 6);
    // Teach first: what the ride showed for the first time, and no grade (teachFirst.ts).
    const taught = this._teachRide || null;
    const metStrip = taught ? signStrip(taught.metNames.map(shown), compact ? 4 : 6) : null;

    const profile = travelProfile(this.travelMode);
    const stats = [];
    if (!taught && this.quizAttempts > 0) stats.push({ label: profile.recallNoun.toLowerCase(), value: `${this.quizCorrect}/${this.quizAttempts}` });
    if (!taught && gamey && this.quizAttempts > 0) stats.push({ label: tr('ride.stat.points').toLowerCase(), value: String(this._runArrivalPoints() ?? this.quizPoints) });
    // No stopwatch on a ride that teaches: a time is a grade too.
    if (!taught) stats.push({ label: '', value: this.hud.formatTime(this._rideSeconds()).slice(0, -2) });
    stats.push({ label: '', value: `${(this._playerDistancePx() / PIXELS_PER_METER / 1000).toFixed(2)} km` });

    const trail = this._shareTrail?.points && this._shareTrail.points.length >= 2 ? this._shareTrail.points : this.routePath;
    const runText = this._runArrivalLine();
    const actions = arrivalActions({
      compact,
      nextStop: !!(tour && !tour.completed),
      inRun: !!runText,
      canShare: !!this._shareUrl,
      copied: this._copiedTimer > 0,
      say: {
        nextStop: tr('ride.nextStop'), nextRoute: tr('ride.nextRoute'), routeSetup: tr('ride.routeSetup'),
        share: tr('ride.shareRoute'), copied: tr('ride.linkCopied'), endRun: tr('ride.endRun'),
      },
    });

    // Details: what the old card spread over seven blocks.
    const ribbon = !taught && gamey && this._ribbon ? {
      label: tr(`ribbon.${this._ribbon.id}` as MessageKey),
      score: this._ribbon.score,
      color: this._ribbon.color,
      axes: this._ribbon.axes.map(axis => ({ label: tr(`ribbon.axis.${axis.id}` as MessageKey), value: axis.score })),
    } : null;
    const stamp = this._finishStamp || null;
    const visit = stamp
      ? `${stamp.kind === 'tour' ? tr(stamp.isNew ? 'ride.arrival.tourDone' : 'ride.arrival.tourAgain') : tr(stamp.isNew ? 'ride.arrival.placeNew' : 'ride.arrival.placeAgain')}  ·  ${placeName(stamp.name)}${stamp.kind === 'poi' && stamp.total > 0 ? `  ·  ${tr('ride.arrival.placeTally', { earned: stamp.earned, total: stamp.total })}` : ''}`
      : null;
    const knowledge: string[] = [];
    const exploration = this._explorationSnapshot && this._explorationSnapshot.totalRoutes > 0 ? this._explorationSnapshot : null;
    if (exploration) {
      const count = (key: 'count.names' | 'count.neighborhoods' | 'count.landmarks', n: number): string => tr(`${key}.${n === 1 ? 'one' : 'other'}`, { count: n });
      const known = exploration.learnedWaterways.length + exploration.learnedStreets.length
        + exploration.learnedTransitLines.length + exploration.learnedTransitStops.length;
      const totals: string[] = [];
      if (known > 0) totals.push(count('count.names', known));
      if (exploration.visitedNeighborhoods.length > 0) totals.push(count('count.neighborhoods', exploration.visitedNeighborhoods.length));
      if (exploration.seenLandmarks.length > 0) totals.push(count('count.landmarks', exploration.seenLandmarks.length));
      if (totals.length) knowledge.push(`${tr('ride.arrival.cityKnowledge')}  ·  ${totals.join('  ·  ')}`);
      const gain = this._explorationRouteGain;
      const fresh: string[] = [];
      if (gain && gain.newNames > 0) fresh.push(count('count.names', gain.newNames));
      if (gain && gain.newNeighborhoods > 0) fresh.push(count('count.neighborhoods', gain.newNeighborhoods));
      if (gain && gain.newLandmarks > 0) fresh.push(count('count.landmarks', gain.newLandmarks));
      if (fresh.length) knowledge.push(tr('ride.arrival.firstTime', { bits: fresh.join(', +') }));
      if (this._finishPlaceStreakLabel) knowledge.push(this._finishPlaceStreakLabel);
    }
    let best: string | null = null;
    if (!taught && this._raceKey) {
      const stored = getBestTime(localStorage, this._raceKey);
      if (stored && (this._bestJustSet || this._rideSeconds() <= stored.time)) best = tr('ride.personalBest.new');
      else if (stored) best = tr('ride.personalBest.old', { time: this.hud.formatTime(stored.time) });
    }
    const difficultyKey = `setup.difficulty.${this.routeDifficulty}`;
    const viewKey = `setup.view.${String(this.viewMode).replace(/-up$/, '')}`;
    const known = (key: string): key is MessageKey => key in CATALOGS.en;
    const settings = [
      known(difficultyKey) ? tr(difficultyKey) : String(this.routeDifficulty || ''),
      profile.label,
      known(viewKey) ? tr(viewKey) : String(this.viewMode || ''),
      !taught && gamey && this.quizBestStreak >= 2 ? tr('ride.bestStreak', { count: this.quizBestStreak }) : '',
    ].filter(Boolean).join('  ·  ');
    const passportFresh = this._finishPassportFresh || [];

    return {
      header: tour?.completed ? tr('ride.arrival.tourDone') : tr('ride.arrival.header'),
      place: placeName(this.routeTo?.name || ''),
      fromTo: `${placeName(this.routeFrom?.name || '')}  →  ${placeName(this.routeTo?.name || '')}`,
      story,
      signs: strip.signs,
      moreSigns: strip.more,
      met: metStrip?.signs.length ? { signs: metStrip.signs, more: metStrip.more } : null,
      ink: inkMap(trail),
      numbers: numbersLine(stats),
      actions,
      details: { ribbon, run: taught ? null : runText, visit, knowledge, best, settings },
      stamp: passportFresh.length ? { name: passportFresh[0], more: passportFresh.length - 1 } : null,
    };
  }

  /** The arrival card as the canvas drew it until 2026-12-17; `?arrivalCard=canvas`, and pages with no overlay. */
  _renderFinishCanvas(): void {
    const runText = this._runArrivalLine();
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(28,24,18,.34)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const cx = CANVAS_W / 2;
    const compact = this.viewport.mode === 'compact';
    // 600 is wider than a phone screen, which put the card's left edge at
    // x = -105 and its actions off the side.
    const cardW = Math.min(600, CANVAS_W - 24);
    const padX = compact ? 18 : 30;
    const cardX = cx - cardW / 2;
    const innerW = cardW - padX * 2;
    const gamey = this.gameyFeatures;
    const exploration = this._explorationSnapshot && this._explorationSnapshot.totalRoutes > 0
      ? this._explorationSnapshot : null;
    const ribbon = gamey ? this._ribbon : null;
    // A daily-ride buurt finish tells the neighbourhood, not the nearest landmark (#279).
    const buurt = buurtFinishBlurb(this.routeTo as { name?: string; buurtPlace?: boolean } | null, (this as unknown as { neighborhoods?: Array<{ name: string; wikipediaExtract?: string }> }).neighborhoods);
    const landmark = buurt ? null : this._finishLandmark();
    const tour = this._tourArrival || null;
    const stamp = this._finishStamp || null;
    const image = landmark ? this._landmarkImages?.get(landmark.id) : undefined;
    const hasImage = !!image && image.complete && image.naturalWidth > 0;

    const rule = (y: number): void => {
      ctx.strokeStyle = RULE;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cardX + padX, y + 0.5);
      ctx.lineTo(cardX + cardW - padX, y + 0.5);
      ctx.stroke();
    };

    let bestText = '';
    if (this._raceKey) {
      const stored = getBestTime(localStorage, this._raceKey);
      // The timer ticks a few frames past the save (measured +0.05 s on 2026-11-09),
      // so a best set this ride read as an old one; the save records whether it wrote.
      if (stored && (this._bestJustSet || this._rideSeconds() <= stored.time)) bestText = tr('ride.personalBest.new');
      else if (stored) bestText = tr('ride.personalBest.old', { time: this.hud.formatTime(stored.time) });
    }

    // The card has to fit the screen (user report 2026-10-02: on a laptop
    // the actions ran off the bottom). It is built at the roomiest density
    // first; each further level tightens spacing and shortens the prose, and
    // only if the tightest still overflows is the whole card scaled down.
    // The phone buttons' drawn height in card units. A card that still overflows
    // at the tightest spacing is shrunk whole (below), which drew the 44 px
    // buttons at 42.8 CSS px on a 390×664 phone (#286); they grow by the inverse
    // of that shrink so the drawn target stays ≥ 44 px.
    let touchButtonH = 44;
    const buildBlocks = (level: number): CardBlock[] => {
      const blocks: CardBlock[] = [];

      // A long destination was cut to "Vondelpark Open Air…" on a 414-wide
      // phone (G7, #277): step the size down, then take a second line.
      const title = fitFinishTitle(ctx, placeName(this.routeTo.name), innerW);
      this._finishTitleLayout = title;
      const titleExtra = (title.lines.length - 1) * title.lineHeight;
      blocks.push({ height: 74 + titleExtra, draw: (top) => {
        ctx.textAlign = 'left';
        ctx.fillStyle = ACCENT; ctx.font = `700 11px ${window.CanalRecallUi.hudSurface.fontMono}`;
        ctx.fillText(tour?.completed ? tr('ride.arrival.tourDone') : tr('ride.arrival.header'), cardX + padX, top + 11);
        ctx.fillStyle = INK; ctx.font = `800 ${title.size}px system-ui, sans-serif`;
        title.lines.forEach((line, index) => ctx.fillText(line, cardX + padX, top + 42 + index * title.lineHeight));
        ctx.fillStyle = MUTED; ctx.font = '13px system-ui, sans-serif';
        // Long tour stop names ran off a phone card.
        ctx.fillText(wrapText(ctx, `${placeName(this.routeFrom.name)}  →  ${placeName(this.routeTo.name)}`, innerW, 1)[0], cardX + padX, top + 64 + titleExtra);
      } });

      // The tightest level drops the encyclopedia blurb: the heading already
      // names the place, and scaling the card would shrink the touch targets.
      // A tour stop keeps its sourced "why" line at every level, shortened.
      if (((landmark || buurt?.text) && level < 3) || tour) {
        const photo = hasImage ? (level >= 2 ? 64 : 88) : 0;
        const textX = cardX + padX + (hasImage ? photo + 16 : 0);
        const textW = cardX + cardW - padX - textX;
        ctx.font = '12px system-ui, sans-serif';
        const blurb = wrapText(ctx, tour ? tour.why : buurt ? buurt.text : this._finishBlurbText(landmark!), textW,
          tour ? [4, 3, 3, 3][level] : [hasImage ? 4 : 3, 3, 2, 2][level]);
        const height = Math.max(photo, 20 + blurb.length * 17) + 14;
        blocks.push({ height, draw: (top) => {
          if (hasImage && image) {
            ctx.save();
            ctx.beginPath();
            roundRect(ctx, cardX + padX, top, photo, photo, 8);
            ctx.clip();
            const side = Math.min(image.naturalWidth, image.naturalHeight);
            ctx.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2,
              side, side, cardX + padX, top, photo, photo);
            ctx.restore();
          }
          ctx.textAlign = 'left';
          ctx.fillStyle = MUTED; ctx.font = `700 11px ${window.CanalRecallUi.hudSurface.fontMono}`;
          if (tour) {
            const where = tr('ride.arrival.tourStop', { title: tour.title, stop: tour.stopIndex + 1, count: tour.stopCount });
            const credit = [tour.sourceHost, tour.checked].filter(Boolean).join('  ·  ');
            ctx.fillText(wrapText(ctx, credit ? `${where}  ·  ${credit}` : where, textW, 1)[0], textX, top + 10);
          } else if (buurt) {
            ctx.fillText(tr('ride.arrival.neighborhoodWiki'), textX, top + 10);
          } else {
            const kind = kindLabel(String(landmark!.type || 'landmark'));
            ctx.fillText(landmark!.wikipediaUrl ? `${kind}  ·  ${tr('card.wikipedia')}` : kind, textX, top + 10);
          }
          ctx.fillStyle = BODY; ctx.font = '12px system-ui, sans-serif';
          blurb.forEach((line, index) => ctx.fillText(line, textX, top + 30 + index * 17));
        } });
      }

      // One stat row instead of four differently coloured boxes.
      const profile = travelProfile(this.travelMode);
      const recallNoun = profile.recallNoun;
      // A ride with no questions ends on what was covered, not on "0% recall".
      // The tally alone: "1/2 Canals" beside "50% Recall" said one fact twice
      // (clarity review 14).
      const stats = this.quizAttempts > 0 ? [
        { label: recallNoun, value: `${this.quizCorrect}/${this.quizAttempts}` },
      ] : [];
      stats.push(
        { label: tr('ride.stat.time'), value: this.hud.formatTime(this._rideSeconds()).slice(0, -2) },
        { label: tr('ride.stat.distance'), value: `${(this._playerDistancePx() / PIXELS_PER_METER / 1000).toFixed(2)} km` },
      );
      // The run's scoring rule (chainedRun.ts scoreStop, #282): the bonus this stop earned is in its Points.
      if (gamey && this.quizAttempts > 0) stats.splice(1, 0, { label: tr('ride.stat.points'), value: String(this._runArrivalPoints() ?? this.quizPoints) });

      // The setup screen's own words for difficulty and view (#283), so the
      // Dutch card does not read "Medium · Chase".
      const difficultyKey = `setup.difficulty.${this.routeDifficulty}`;
      const viewKey = `setup.view.${String(this.viewMode).replace(/-up$/, '')}`;
      const known = (key: string): key is MessageKey => key in CATALOGS.en;
      // Ranks decide what goes first when the line is wider than the card
      // (footerFit.ts): the view, then the difficulty, then the streak.
      const footerBits: FooterItem[] = [
        { text: known(difficultyKey) ? tr(difficultyKey) : this.routeDifficulty.charAt(0).toUpperCase() + this.routeDifficulty.slice(1), rank: 1 },
        { text: profile.label, rank: 3 },
        { text: known(viewKey) ? tr(viewKey) : this.viewMode.replace('-', ' ').replace(/^./, c => c.toUpperCase()), rank: 0 },
      ];
      if (gamey && this.quizBestStreak >= 2) footerBits.push({ text: tr('ride.bestStreak', { count: this.quizBestStreak }), rank: 2 });
      // Tighter levels fold the personal best into this line rather than give
      // it a row of its own.
      const bestInFooter = level >= 1 && !!bestText;
      if (bestInFooter) footerBits.unshift({ text: bestText.replace(/^★  /, '★ '), rank: 9 });

      // Five stats across a 600 px card is four columns of comfortable space; the
      // same five across a 366 px phone card ran "420", "03:33" and "0.00 km"
      // into each other. On a phone they wrap into rows of at most three,
      // balanced: four stats are two rows of two, not three and an orphan.
      const statsPerRow = compact ? Math.ceil(stats.length / Math.ceil(stats.length / 3)) : stats.length;
      const statRows = Math.ceil(stats.length / statsPerRow);
      const ROW_H = level >= 2 ? 42 : 48;
      blocks.push({ height: 30 + statRows * ROW_H, rule: true, draw: (top) => {
        ctx.textAlign = 'center';
        stats.forEach((stat, index) => {
          const row = Math.floor(index / statsPerRow);
          // The last row is centred rather than left-packed, so a trailing pair
          // does not sit under the first two columns with a gap beside it.
          const inRow = Math.min(statsPerRow, stats.length - row * statsPerRow);
          const column = innerW / inRow;
          const sx = cardX + padX + column * ((index % statsPerRow) + 0.5);
          const sy = top + row * ROW_H;
          ctx.fillStyle = INK; ctx.font = `700 ${compact ? 19 : 21}px ${window.CanalRecallUi.hudSurface.fontMono}`;
          ctx.fillText(stat.value, sx, sy + 24);
          ctx.fillStyle = MUTED; ctx.font = '11px system-ui, sans-serif';
          ctx.fillText(stat.label, sx, sy + 42);
        });
        ctx.fillStyle = MUTED; ctx.font = '11px system-ui, sans-serif';
        ctx.fillText(fitFooterItems(footerBits, innerW, text => ctx.measureText(text).width), cx, top + statRows * ROW_H + 18);
      } });

      if (ribbon) {
        blocks.push({ height: 86, rule: true, draw: (top) => {
          this._renderRouteRibbon(ctx, cardX + padX, top + 6, innerW, 74);
        } });
      }

      if (exploration) {
        const known = exploration.learnedWaterways.length + exploration.learnedStreets.length
          + exploration.learnedTransitLines.length + exploration.learnedTransitStops.length;
        const totals: string[] = [];
        const count = (key: 'count.names' | 'count.neighborhoods' | 'count.landmarks', n: number): string => tr(`${key}.${n === 1 ? 'one' : 'other'}`, { count: n });
        if (known > 0) totals.push(count('count.names', known));
        if (exploration.visitedNeighborhoods.length > 0) totals.push(count('count.neighborhoods', exploration.visitedNeighborhoods.length));
        if (exploration.seenLandmarks.length > 0) totals.push(count('count.landmarks', exploration.seenLandmarks.length));
        const gain = this._explorationRouteGain;
        const story = finishStory({
          gain: gain || { newNames: 0, newNeighborhoods: 0, newLandmarks: 0 },
          destinationName: placeName(this.routeTo?.name || ''),
          cityName: this._cityDisplayName(),
          newPassportStamps: this._finishPassportFresh || [],
          placeStreak: { days: [], current: 0, best: 0 },
          signedIn: !!(this.recall && this.recall.signedIn),
          recallAvailable: !!(this.recall && this.recall.available),
        });
        // Prefer live streak label computed at save time.
        if (this._finishPlaceStreakLabel) story.streak = this._finishPlaceStreakLabel;
        const fresh: string[] = [];
        if (gain && gain.newNames > 0) fresh.push(count('count.names', gain.newNames));
        if (gain && gain.newNeighborhoods > 0) fresh.push(count('count.neighborhoods', gain.newNeighborhoods));
        if (gain && gain.newLandmarks > 0) fresh.push(count('count.landmarks', gain.newLandmarks));
        const knowledgeStacked = compact;
        // Wrapped to the card: on a phone "You made it to … · 2 new names, 1
        // landmark" ran past the right edge. Tighter levels keep fewer lines.
        ctx.font = '12px system-ui, sans-serif';
        // Whole sentences only: cutting a wrapped one after its first line
        // left "… · 2" hanging.
        // At the tightest level a run's line takes the story's last line, so the card does not grow.
        const lineBudget = [Infinity, 4, 2, runText ? 0 : 1][level];
        const storyLines: string[] = [];
        // G5: the passport stamp is drawn as a stamp (below), not a sentence.
        const passportFresh = this._finishPassportFresh || [];
        const stampCard = passportFresh.length > 0;
        for (const sentence of [story.headline, story.detail, stampCard ? null : story.passport, story.streak, story.guestTease]) {
          if (!sentence) continue;
          const room = lineBudget - storyLines.length;
          // A first sentence too long for the budget keeps its lead clause
          // ("You made it to …"); the gains are on the line above it.
          if (!storyLines.length && wrapText(ctx, sentence, innerW, 2).length > room && sentence.includes(' · ')) {
            storyLines.push(...wrapText(ctx, sentence.split(' · ')[0], innerW, room));
            if (storyLines.length >= lineBudget) break;
            continue;
          }
          const wrapped = wrapText(ctx, sentence, innerW, Math.min(2, room));
          if (!storyLines.length || wrapText(ctx, sentence, innerW, 2).length <= room) storyLines.push(...wrapped);
          if (storyLines.length >= lineBudget) break;
        }
        const knowledgeH = (knowledgeStacked ? 34 : 18)
          + (fresh.length ? 18 : 0)
          + storyLines.length * 16
          + 10;
        blocks.push({ height: knowledgeH, rule: true, draw: (top) => {
          ctx.textAlign = 'left';
          ctx.fillStyle = MUTED; ctx.font = `700 11px ${window.CanalRecallUi.hudSurface.fontMono}`;
          ctx.fillText(tr('ride.arrival.cityKnowledge'), cardX + padX, top + 12);
          ctx.fillStyle = BODY; ctx.font = '12px system-ui, sans-serif';
          if (knowledgeStacked) {
            ctx.fillText(totals.join('  ·  ') || tr('ride.startExploring'), cardX + padX, top + 30);
          } else {
            ctx.textAlign = 'right';
            ctx.fillText(totals.join('  ·  ') || tr('ride.startExploring'), cardX + cardW - padX, top + 12);
          }
          let y = top + (knowledgeStacked ? 48 : 30);
          if (fresh.length) {
            ctx.textAlign = 'left';
            ctx.fillStyle = ACCENT;
            ctx.font = '11px system-ui, sans-serif';
            ctx.fillText(tr('ride.arrival.firstTime', { bits: fresh.join(', +') }), cardX + padX, y);
            y += 16;
          }
          ctx.textAlign = 'left';
          ctx.fillStyle = BODY;
          ctx.font = '12px system-ui, sans-serif';
          for (const line of storyLines) {
            ctx.fillText(line, cardX + padX, y);
            y += 16;
          }
        } });
        if (stampCard) {
          // The one stamp count (stampAlbum.ts stampCount, #283): the landing
          // and the album read the same number.
          let held = { earned: 0, total: 0 };
          try { held = stampCount(localStorage); } catch { /* private mode */ }
          blocks.push({ height: ARRIVAL_STAMP_HEIGHT + 12, rule: true, draw: (top) => {
            drawArrivalStamp(ctx, {
              name: passportFresh[0],
              isNew: true,
              x: cardX + padX,
              y: top + 4,
              width: innerW,
              fontMono: window.CanalRecallUi.hudSurface.fontMono,
              more: passportFresh.length - 1,
              held: held.earned,
              total: held.total,
            });
          } });
        }
      }

      if (bestText && !bestInFooter) {
        blocks.push({ height: 26, draw: (top) => {
          ctx.textAlign = 'left';
          ctx.fillStyle = bestText.startsWith('★') ? GOOD : MUTED;
          ctx.font = 'bold 13px system-ui, sans-serif';
          ctx.fillText(bestText, cardX + padX, top + 14);
        } });
      }

      // The run so far (chainedRun.ts): one line, above the stamp and actions.
      const drawRun = (top: number): void => {
        if (!runText) return;
        ctx.textAlign = 'left';
        ctx.font = `700 11px ${window.CanalRecallUi.hudSurface.fontMono}`;
        ctx.fillStyle = ACCENT;
        const runLabel = tr('ride.arrival.run');
        ctx.fillText(runLabel, cardX + padX, top + 13);
        const textX = cardX + padX + ctx.measureText(runLabel).width + 12;
        const lineW = cardX + cardW - padX - textX;
        ctx.fillStyle = INK; ctx.font = '700 13px system-ui, sans-serif';
        // A phone fits the whole line a size smaller rather than cut the bonus off.
        if (ctx.measureText(runText).width > lineW) ctx.font = '600 12px system-ui, sans-serif';
        ctx.fillText(wrapText(ctx, runText, lineW, 1)[0], textX, top + 13);
      };
      // At the tightest level the run line and the stamp share one block, 16 px apart.
      const foldRun = !!runText && !!stamp && level >= 3;
      if (runText && !foldRun) blocks.push({ height: 20, rule: level < 3, draw: drawRun });

      // The stamp this arrival earned: one line just above the actions, so the
      // moment sits low on the card and never covers the road.
      if (stamp) {
        blocks.push({ height: foldRun ? 34 : 20, draw: (blockTop) => {
          if (foldRun) drawRun(blockTop - 2);
          const top = foldRun ? blockTop + 14 : blockTop;
          ctx.textAlign = 'left';
          // A stamp is a buurt (#283): the buurt stamp is drawn above
          // (drawArrivalStamp); a destination or a tour is a visit, never a stamp.
          const label = stamp.kind === 'tour'
            ? tr(stamp.isNew ? 'ride.arrival.tourDone' : 'ride.arrival.tourAgain')
            : tr(stamp.isNew ? 'ride.arrival.placeNew' : 'ride.arrival.placeAgain');
          ctx.font = `700 11px ${window.CanalRecallUi.hudSurface.fontMono}`;
          const labelW = ctx.measureText(label).width;
          ctx.fillStyle = ACCENT;
          ctx.beginPath();
          ctx.arc(cardX + padX + 6, top + 9, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillText(label, cardX + padX + 18, top + 13);
          ctx.fillStyle = INK; ctx.font = '700 13px system-ui, sans-serif';
          const tally = stamp.kind === 'poi' && stamp.total > 0 ? `  ·  ${tr('ride.arrival.placeTally', { earned: stamp.earned, total: stamp.total })}` : '';
          const textX = cardX + padX + 18 + labelW + 10;
          const lineRoom = cardX + cardW - padX - textX;
          // R2-5 (#304): drop whole items rather than cut one mid-word. The tally goes first, then the name
          // steps down a size; only a name that still overflows is ellipsised. The name is the display
          // name for the language (#303).
          const stampName = placeName(stamp.name);
          let lineText = `${stampName}${tally}`;
          if (ctx.measureText(lineText).width > lineRoom) lineText = stampName;
          if (ctx.measureText(lineText).width > lineRoom) ctx.font = '700 12px system-ui, sans-serif';
          ctx.fillText(wrapText(ctx, lineText, lineRoom, 1)[0], textX, top + 13);
        } });
      }

      // A phone has no ENTER, ESC or C, so the keycaps that document the actions
      // on a keyboard are the actions themselves on touch: full-width buttons
      // with 44 px targets, hit-tested against `_finishButtonBounds`.
      type FinishAction = { id: 'again' | 'route' | 'copy' | 'end'; key: string; caption: string };
      const actions: FinishAction[] = [
        // Say what happens: 'again' deals another route with these settings,
        // 'route' goes back to setup. "Continue" / "Finish" said neither.
        // In a run the next ride is the run's next stop.
        { id: 'again', key: 'ENTER', caption: (tour && !tour.completed) || runText ? tr('ride.nextStop') : tr('ride.nextRoute') },
      ];
      // A run's one extra action. On a phone it shares the primary row, so
      // the card gains no row of buttons.
      const endRun: FinishAction | null = runText ? { id: 'end', key: 'E', caption: tr('ride.endRun') } : null;
      // Route setup on both layouts: a tap target on the phone, M on desktop,
      // the same key as the pause menu. Escape stays unbound here (user
      // request 2026-09-28); desktop lacked the action (clarity review 14).
      actions.push({ id: 'route', key: compact ? '' : 'M', caption: tr('ride.routeSetup') });
      if (this._shareUrl) {
        actions.push({ id: 'copy', key: 'C', caption: this._copiedTimer > 0 ? tr('ride.linkCopied') : tr('ride.shareRoute') });
      }
      if (endRun && !compact) actions.push(endRun);
      const BUTTON_H = touchButtonH, BUTTON_GAP = 8;
      // A short phone pairs the secondary actions on one row rather than
      // shrinking the whole card, so every target stays 44 px tall.
      const pairSecondary = compact && level >= 2 && actions.length === 3;
      const buttonRows = pairSecondary ? 2 : actions.length;
      const finishButtons: NonNullable<typeof this._finishButtonBounds> = [];
      this._finishButtonBounds = finishButtons;
      blocks.push({
        height: compact ? buttonRows * BUTTON_H + (buttonRows - 1) * BUTTON_GAP : 34,
        rule: true,
        draw: (top) => {
          if (compact) {
            let by = top;
            const fullW = cardW - padX * 2;
            actions.forEach((action, index) => {
              const primary = action.id === 'again';
              const paired = pairSecondary && index > 0;
              const halfW = (fullW - BUTTON_GAP) / 2;
              // End run takes the primary row's right third.
              const endW = primary && endRun ? Math.round(fullW * 0.36) : 0;
              const bounds = paired
                ? { x: cardX + padX + (index - 1) * (halfW + BUTTON_GAP), y: by, w: halfW, h: BUTTON_H }
                : { x: cardX + padX, y: by, w: endW ? fullW - endW - BUTTON_GAP : fullW, h: BUTTON_H };
              if (endW && endRun) {
                const endBounds = { x: cardX + padX + fullW - endW, y: by, w: endW, h: BUTTON_H };
                ctx.fillStyle = 'rgba(31,28,23,.05)';
                roundRect(ctx, endBounds.x, endBounds.y, endBounds.w, endBounds.h, 12);
                ctx.fill();
                ctx.strokeStyle = RULE; ctx.lineWidth = 1; ctx.stroke();
                ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.font = '700 14px system-ui, sans-serif';
                // R2-5 (#304): a caption keeps 8 px each side; when the long one does not, the short form is used.
                const endCaption = ctx.measureText(endRun.caption).width + 16 <= endBounds.w ? endRun.caption : tr('ride.endRunShort');
                ctx.fillText(endCaption, endBounds.x + endBounds.w / 2, by + BUTTON_H / 2 + 6);
                finishButtons.push({ ...endBounds, id: endRun.id });
              }
              ctx.fillStyle = primary ? COPPER : 'rgba(31,28,23,.05)';
              roundRect(ctx, bounds.x, bounds.y, bounds.w, bounds.h, 12);
              ctx.fill();
              if (!primary) {
                ctx.strokeStyle = RULE; ctx.lineWidth = 1; ctx.stroke();
              }
              ctx.textAlign = 'center';
              ctx.fillStyle = primary ? '#1f1c17' : (action.caption === 'Link copied' ? GOOD : INK);
              ctx.font = '700 14px system-ui, sans-serif';
              ctx.fillText(action.caption, bounds.x + bounds.w / 2, by + BUTTON_H / 2 + 6);
              finishButtons.push({ ...bounds, id: action.id });
              if (!paired || index === actions.length - 1) by += BUTTON_H + BUTTON_GAP;
            });
            ctx.textAlign = 'left';
            return;
          }
          ctx.textAlign = 'left';
          let ax = cardX + padX;
          const mouse = this.hud.hoverPoint;
          for (const action of actions) {
            // The action under the mouse (#278): unscaled cards only, where the drawn box is the hit box.
            const drawn = drawKeycapAction(ctx, roundRect, { x: ax, top }, action, {
              ink: INK, muted: MUTED, fontMono: window.CanalRecallUi.hudSurface.fontMono,
              captionColour: action.caption === 'Link copied' ? GOOD : undefined,
            }, scale === 1 ? mouse : null);
            finishButtons.push({ ...drawn.bounds, id: action.id });
            ax = drawn.endX + 22;
          }
        },
      });

      return blocks;
    };

    // Measurement and drawing share one formula for the space above a block,
    // so the card cannot end up with a band of dead space at the bottom.
    const MARGIN = 16;
    // A phone keeps its settings and help buttons in the bottom corner; the
    // card's own buttons must end above them, not under them.
    const bottomReserve = compact ? 76 : MARGIN;
    const room = CANVAS_H - MARGIN - bottomReserve;
    const spacing = (level: number) => ({
      GAP: [16, 12, 10, 8][level], PAD_TOP: [30, 24, 20, 18][level], PAD_BOTTOM: [26, 20, 18, 16][level],
    });
    let level = 0;
    let blocks = buildBlocks(0);
    const measureCard = (lv: number, list: CardBlock[]): number => {
      const { GAP, PAD_TOP, PAD_BOTTOM } = spacing(lv);
      let height = PAD_TOP + PAD_BOTTOM;
      list.forEach((block, index) => { height += (index === 0 ? 0 : block.rule ? GAP * 2 : GAP) + block.height; });
      return height;
    };
    let cardH = measureCard(0, blocks);
    while (cardH > room && level < 3) {
      level += 1;
      blocks = buildBlocks(level);
      cardH = measureCard(level, blocks);
    }
    const { GAP, PAD_TOP } = spacing(level);
    const leadFor = (block: CardBlock, index: number): number =>
      (index === 0 ? 0 : block.rule ? GAP * 2 : GAP);
    // Last resort: shrink the whole card about its top centre. The touch
    // buttons' hit boxes are mapped through the same transform below.
    let scale = Math.min(1, room / cardH);
    for (let pass = 0; compact && scale < 1 && touchButtonH * scale < 44 && pass < 4; pass++) {
      touchButtonH = Math.ceil((44 / scale) * 4) / 4;
      blocks = buildBlocks(level);
      cardH = measureCard(level, blocks);
      scale = Math.min(1, room / cardH);
    }
    const cardY = scale < 1 ? MARGIN : Math.max(MARGIN, Math.min(
      Math.round((CANVAS_H - cardH) / 2), CANVAS_H - cardH - bottomReserve));
    ctx.save();
    if (scale < 1) {
      ctx.translate(cx, cardY);
      ctx.scale(scale, scale);
      ctx.translate(-cx, -cardY);
    }

    this.hud.paperCard(ctx, { x: cardX, y: cardY, width: cardW, height: cardH },
      { solid: true, radius: 16 });

    ctx.textBaseline = 'alphabetic';
    let y = cardY + PAD_TOP;
    blocks.forEach((block, index) => {
      const lead = leadFor(block, index);
      if (block.rule && lead) rule(y + lead / 2);
      y += lead;
      block.draw(y);
      y += block.height;
    });
    ctx.restore();
    this._finishCardBounds = { x: cx - (cardW / 2) * scale, y: cardY, w: cardW * scale, h: cardH * scale };
    if (scale < 1 && this._finishButtonBounds) {
      for (const bounds of this._finishButtonBounds) {
        bounds.x = cx + (bounds.x - cx) * scale;
        bounds.y = cardY + (bounds.y - cardY) * scale;
        bounds.w *= scale;
        bounds.h *= scale;
      }
    }
    ctx.textAlign = 'center';
  }

  /** The ARRIVED card's text for this arrival (finishBlurb.ts): chosen once per route, since the card redraws every
   *  frame, and the chosen fact committed then so the next card tells another. */
  _finishBlurbText(landmark: Landmark): string {
    const cached = this._finishBlurb;
    if (cached && cached.route === this.routeTo && cached.id === landmark.id) return cached.text;
    const chosen = finishBlurb(landmark, this._facts, this._factRotation, `A place to remember on your ${this._cityDisplayName()} map.`);
    if (chosen.choice) this._factRotation = commitShownFact(typeof localStorage === 'undefined' ? null : localStorage, this._factRotation, chosen.choice);
    this._finishBlurb = {route: this.routeTo, id: landmark.id, text: chosen.text};
    return chosen.text;
  }

  /** The landmark that stands for the destination: the one that shares its
   *  name, or failing that the nearest one to the finish point. */
  _finishLandmark(): Landmark | null {
    if (!this.routeTo || this.routeTo.id === 'home' || !this.landmarks) return null;
    const exactId = this.routeTo.landmarkId || (this.routeTo.id.startsWith('lm-') ? this.routeTo.id.slice(3) : '');
    if (exactId) return this.landmarks.find(landmark => landmark.id === exactId) ?? null;
    // A tour stop without a landmark has its own card (the stop's "why");
    // a nearby landmark's would misname it.
    if (this.routeTo.tourStop) return null;
    const wanted = this._normaliseCanalName(this.routeTo.name);
    const byName = this.landmarks.find(
      landmark => this._normaliseCanalName(landmark.name) === wanted);
    if (byName) return byName;
    if (!this.track) return null;

    let nearest: Landmark | null = null;
    let nearestDistance = 220;
    for (const landmark of this.landmarks) {
      const distance = Math.hypot(
        landmark.x - this.track.finishPoint.x, landmark.y - this.track.finishPoint.y);
      if (distance < nearestDistance) { nearest = landmark; nearestDistance = distance; }
    }
    return nearest;
  }

  /** A medal, the tier, and the per-axis breakdown, so the grade explains
   *  itself rather than reading as a black box. */
  _renderRouteRibbon(
    ctx: CanvasRenderingContext2D, boxX: number, boxY: number, boxW: number, boxH: number,
  ): void {
    const ribbon = this._ribbon;
    if (!ribbon) return;

    ctx.fillStyle = ribbon.dim;
    roundRect(ctx, boxX, boxY, boxW, boxH, 10);
    ctx.fill();
    ctx.strokeStyle = ribbon.color;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.45;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Rosette: two tails under a struck medal.
    const ribbonLabel = tr(`ribbon.${ribbon.id}` as MessageKey);
    const medalX = boxX + 42, medalY = boxY + 32, medalR = 20;
    ctx.fillStyle = ribbon.color;
    ctx.globalAlpha = 0.75;
    for (const tailDx of [-9, 9]) {
      ctx.beginPath();
      ctx.moveTo(medalX + tailDx - 6, medalY + 10);
      ctx.lineTo(medalX + tailDx + 6, medalY + 10);
      ctx.lineTo(medalX + tailDx + 3, medalY + 34);
      ctx.lineTo(medalX + tailDx, medalY + 27);
      ctx.lineTo(medalX + tailDx - 3, medalY + 34);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(medalX, medalY, medalR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3,18,28,.9)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = ribbon.color;
    ctx.stroke();
    ctx.fillStyle = ribbon.color;
    ctx.font = `700 18px ${window.CanalRecallUi.hudSurface.fontMono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ribbon.id === 'none' ? '·' : ribbonLabel[0], medalX, medalY + 1);
    ctx.textBaseline = 'alphabetic';

    const textX = boxX + 76;
    ctx.textAlign = 'left';
    ctx.fillStyle = ribbon.color;
    ctx.font = `700 19px ${window.CanalRecallUi.hudSurface.fontMono}`;
    ctx.fillText(ribbonLabel, textX, boxY + 26);
    const labelWidth = ctx.measureText(ribbonLabel).width;
    ctx.fillStyle = '#94A3B8';
    ctx.font = `11px ${window.CanalRecallUi.hudSurface.fontMono}`;
    ctx.fillText(`${Math.round(ribbon.score * 100)}%`, textX + labelWidth + 12, boxY + 26);

    const axes = ribbon.axes;
    const trackW = (boxX + boxW - 18 - textX) / axes.length;
    axes.forEach((axis, index) => {
      const x = textX + index * trackW;
      const w = trackW - 14;
      ctx.fillStyle = '#94A3B8';
      ctx.font = `11px ${window.CanalRecallUi.hudSurface.fontMono}`;
      // On a phone "Efficiency 100%" ran past the box; the bar already shows
      // the share, so a narrow column keeps the name and drops the number.
      const axisLabel = tr(`ribbon.axis.${axis.id}` as MessageKey);
      let axisText = `${axisLabel} ${Math.round(axis.score * 100)}%`;
      if (ctx.measureText(axisText).width > w) {
        ctx.font = `10px ${window.CanalRecallUi.hudSurface.fontMono}`;
        axisText = axisLabel;
      }
      ctx.fillText(axisText, x, boxY + 45);
      ctx.fillStyle = 'rgba(148,163,184,.25)';
      roundRect(ctx, x, boxY + 52, w, 7, 3.5);
      ctx.fill();
      if (axis.score > 0) {
        ctx.fillStyle = ribbon.color;
        const fillW = Math.max(4, w * axis.score);
        roundRect(ctx, x, boxY + 52, fillW, 7, Math.min(3.5, fillW / 2));
        ctx.fill();
      }
    });
    ctx.textAlign = 'center';
  }

  // ---- Grading and persistence ----
  //
  // Thin adapters: the rules are in routeRibbon.ts and progressStore.ts.

  _idealRouteLength(): number {
    return idealRouteLength(this._plannedRouteLengthPx, this.routePath);
  }

  _computeRouteRibbon(): RouteRibbon {
    return computeRouteRibbon({
      correct: this.quizCorrect,
      attempts: this.quizAttempts,
      aidsUsed: this._assistUsage || {},
      typedAnswers: this.routeOptions.answerMode === 'typing',
      idealPx: this._idealRouteLength(),
      actualPx: this._playerDistancePx(),
    });
  }

  _getBestTime(key: string | null) {
    return getBestTime(localStorage, key);
  }

  _saveBestTime(): void {
    try {
      this._bestJustSet = recordBestTime(localStorage, this._raceKey, {
        time: this._rideSeconds(),
        date: new Date().toISOString(),
        distance: pixelsToMiles(this._playerDistancePx(), PIXELS_PER_METER),
      });
    } catch (error) {
      console.warn('Could not save best time:', error);
    }
  }

  _loadExploration(): Exploration {
    return readExploration(localStorage);
  }

  /**
   * Punchline for race open / briefing. Names the destination only — never the
   * start corridor under the wheels.
   */
  _composeMissionBrief() {
    const due = this.recall && typeof this.recall.dueReviews === 'function'
      ? this.recall.dueReviews()
      : [];
    const hasCold = due.some((place) => place.cityId === (this.cityId || 'amsterdam')
      && place.dueAt <= Date.now());
    return missionBrief({
      destinationName: this._destinationLabel(),
      travelMode: isBoat(this.travelMode) ? 'boat'
        : isTransit(this.travelMode) ? 'transit' : 'car',
      routePattern: this.routePattern === 'home' ? 'home'
        : this.routePattern === 'here' ? 'here' : 'surprise',
      cityName: this._cityDisplayName(),
      homeLearningRadiusKm: this._homeLearningRadiusKm || 0,
      hasColdOpenReview: COLD_OPEN_ENABLED && hasCold,
      // What the planned path rides, once planned; the straight-line corridor
      // count before that.
      reviewDueNearRoute: this._reviewRoute ? (this._reviewRoute.dueOnPath ?? this._reviewRoute.dueNear).length : 0,
    });
  }

  /** Returns the merged collection so the finish card can show both the totals
   *  and what this route added. */
  _saveExploration(): Exploration | null {
    try {
      const before = readExploration(localStorage);
      const after = mergeExploration(before, {
        learnedKind: travelProfile(this.travelMode).learnedKind,
        learnedNames: this.learnedNames,
        learnedStopNames: this.learnedStopNames || [],
        visitedNeighborhoods: this._visitedNeighborhoods,
        seenLandmarkNames: this._seenLandmarkNames,
        correct: this.quizCorrect,
        attempts: this.quizAttempts,
      });
      saveExploration(localStorage, after);
      const gain = explorationGain(before, after);
      this._explorationRouteGain = gain;
      if (gain.newNames > 0) {
        const streak = notePlaceDay(localStorage);
        this._finishPlaceStreakLabel = placeStreakLabel(streak);
      } else {
        this._finishPlaceStreakLabel = placeStreakLabel(readPlaceStreak(localStorage));
      }
      const stamped = stampNewNeighborhoods(
        after,
        this._visitedNeighborhoods,
        readPassport(localStorage),
        undefined,
        // Landmarks noticed on a drive-by card or named in a question (G3).
        sightingCredit(readSightings(localStorage)),
      );
      if (stamped.fresh.length) {
        savePassport(localStorage, stamped.passport);
        // The arrival card draws the stamp; fetch its postcard art now.
        void loadStampArt();
      }
      this._finishPassportFresh = stamped.fresh;
      return after;
    } catch (error) {
      console.warn('Could not save exploration:', error);
      return null;
    }
  }

  /** Interpolate visual pose by StepClock alpha for smooth 60/120 Hz rendering; returns prior pose to restore after render. */
  _applyRenderPose(riding: boolean): { x: number; y: number; angle: number } | null {
    if (this._frameAlpha == null || !this._prevPose || !riding || !this.player) return null;
    const a = this._frameAlpha, p = this.player, prev = this._prevPose;
    const dx = p.x - prev.x, dy = p.y - prev.y;
    if (dx * dx + dy * dy >= 6400) return null;
    const saved = { x: p.x, y: p.y, angle: p.angle };
    const da = Math.atan2(Math.sin(p.angle - prev.angle), Math.cos(p.angle - prev.angle));
    p.x = prev.x + dx * a;
    p.y = prev.y + dy * a;
    p.angle = prev.angle + da * a;
    return saved;
  }

  /** Emit tyre smoke, exhaust, and dirt particles for ambient traffic cars. */
  _emitCarParticles(): void {
    for (const car of this.cars || []) {
      const cos = Math.cos(car.angle), sin = Math.sin(car.angle);
      if (car.isDrifting) {
        const rx = -sin, ry = cos;
        for (const s of [-1, 1]) {
          const wx = car.x - cos * car.length * 0.35 + rx * s * car.width * 0.4;
          const wy = car.y - sin * car.length * 0.35 + ry * s * car.width * 0.4;
          this.particles.emit(wx, wy, (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20 - 10, 'smoke');
          this.particles.addSkidMark(wx, wy, 0.6);
        }
      }
      if (car.throttle > 0.5 && Math.abs(car.speed) > 50) {
        this.particles.emit(car.x - cos * car.length * 0.5, car.y - sin * car.length * 0.5, -cos * 15 + (Math.random() - 0.5) * 5, -sin * 15 + (Math.random() - 0.5) * 5, 'exhaust');
      }
      if (car.surfaceType === 'grass' && Math.abs(car.speed) > 30) {
        this.particles.emit(car.x, car.y, (Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30, 'dirt');
      }
    }
  }

  /** What this route added, for the finish card. */
  _explorationGain(before: Exploration, after: Exploration): ExplorationGain {
    return explorationGain(before, after);
  }
}

// For Storybook's radar states, which draw a fixed view without a ride.
(window as unknown as { CanalRecallRadar?: unknown }).CanalRecallRadar = { RadarMap, radarLocal, RADAR_RADIUS_M };

installFreeRide(GamePresentationRuntime);
installChainedRun(GamePresentationRuntime);
// The delivery round behind ?delivery=1 (deliveryRuntime.ts, design rethink 2026-12-17).
installDelivery(GamePresentationRuntime);
// Cmd/Ctrl-K jump to a place (placeJump.ts); starts a Free Ride there through game-route.js `_jumpToPlace`.
installPlaceJump();
window.CanalRecallGameModules = window.CanalRecallGameModules || [];
window.CanalRecallGameModules.push(GamePresentationRuntime);
