// Junction calls in the ride (junctionCall.ts has the rules): finds the next turn on the route, opens the call,
// reads the answer from where the rider goes, and draws the signs on the arms. Mixed onto the recall runtime,
// so `this` is the Game. Only with teach first on, on Medium, not on transit; `?calls=1`.

import { t } from '../../i18n/index.ts';
import { drawEnamelSign, enamelSignLayout, signRevealPose } from '../enamelSign.ts';
import type { RecallHost } from './host';
import {
  ARM_PROBE_M, ARM_SIGN_M, armSigns, armsAhead, bend, callSigns, CLEAR_OF_FINISH_M, isRealChoice, CALL_THROUGH_M, judgeCall, junctionCallsEnabled, LIT_SECONDS, ON_ROUTE_M, placeSigns, planTurns,
  turnToCall, type ApproachPoint, type ArmProbe, type ArmSign, type RoutePointSample, type Turn,
} from './junctionCall';
import { isTransit } from './modes';
import { hidesOffView, type ScreenPointMaybeOff } from './offView';
import { nearestRouteIndex } from './routeSelection';
import type { WorldPoint } from './worldTypes';

/** Metres between route samples; three make a settled stretch. */
const SAMPLE_M = 8;
/** Directions probed round a junction for its arms. */
const PROBES = 24;
/** A probe is on an arm when the street runs its way, within this. */
const ARM_ALONG_RAD = 30 * Math.PI / 180;
/** Metres off the route before it is planned again, and seconds between tries. */
const OFF_ROUTE_M = 40;
/** Side streets this close to the rider are already being passed. */
const CLEAR_OF_RIDER_M = 20;
const REPLAN_SECONDS = 2;

export interface JunctionCallState extends Turn {
  signs: ArmSign[];
  /** Where the route line stops: the first side street, not the corner asked for. */
  lineEnd: { at: number; x: number; y: number };
  /** `raceTime` since when the rider is on a third street, or null. */
  offSince: number | null;
  reached: boolean;
  /** Set on a wrong turn: the right sign stays lit until this `raceTime`. */
  litUntil: number | null;
}

type CallHost = RecallHost & {
  _junctionCall?: JunctionCallState | null;
  _junctionTurns?: { path: WorldPoint[]; samples: RoutePointSample[]; turns: Turn[] } | null;
  _junctionCalled?: Set<string>;
  _junctionReplanAt?: number;
  _liveRouteIndex?: number;
  _teachesFirstMeeting(name: string): boolean;
  _hasMetName(name: string): boolean;
  _teachName(name: string): void;
  _revealName(name: string): void;
  _streetNamed(raw: string, at: WorldPoint, heading: number): string;
  _routeNamesAhead(stepM: number, max?: number): { names: string[]; at: number[]; points: WorldPoint[] };
  _routeQuestionRoadName(heading: number): string;
  _shownName(name: string): string;
  _recallFeatureAt(name: string, x: number, y: number): import('./host').RecallFeature | null;
};

const enabled = junctionCallsEnabled(globalThis.location?.search ?? '');

export class GameJunctionCallRuntime {
  /** Whether this ride calls its turns. */
  _junctionCallsOn(this: CallHost): boolean {
    return enabled && !!this._teachRide && this.routeDifficulty === 'medium' && !isTransit(this.travelMode);
  }

  /** Whether the route line is drawn: the rider's own setting, or a ride with calls, since a call is where it stops. */
  _routeLineShown(this: CallHost): boolean {
    return !!(this.routeOptions as { line?: boolean }).line || (this as unknown as GameJunctionCallRuntime)._junctionCallsOn.call(this);
  }

  /** A new ride: no call open, nothing called yet. */
  _beginJunctionCalls(this: CallHost): void {
    this._junctionCall = null;
    this._junctionTurns = null;
    this._junctionCalled = new Set();
    this._junctionReplanAt = 0;
  }

  /** The route vertex the line may be drawn to while a call is open, else null (game-route.js). */
  _junctionLineEnd(this: CallHost): { at: number; x: number; y: number } | null {
    const call = this._junctionCall;
    return call && call.litUntil === null ? call.lineEnd : null;
  }

  /** The street an open call asks for, '' when none: labels and cards treat it as an open question. */
  _junctionAsked(this: CallHost): string {
    const call = this._junctionCall;
    return call && call.litUntil === null ? call.to : '';
  }

  /** Per frame. True while a call is open: nothing else may be asked. */
  _updateJunctionCall(this: CallHost): boolean {
    const self = this as CallHost & GameJunctionCallRuntime;
    const player = this.player;
    if (!player || !self._junctionCallsOn()) return false;
    const call = this._junctionCall;
    if (call) return self._judgeJunctionCall(call);

    const path = this.routePath;
    if (!path || path.length < 2) return false;
    const here = nearestRouteIndex(path, player);
    if (here.distance > OFF_ROUTE_M * PIXELS_PER_METER) { self._replanForCalls(); return false; }
    if (this._junctionTurns?.path !== path) {
      const ahead = this._routeNamesAhead(SAMPLE_M, 1500);
      const samples: RoutePointSample[] = ahead.names.map((name, i) => ({ name, at: ahead.at[i], x: ahead.points[i].x, y: ahead.points[i].y }));
      this._junctionTurns = { path, samples, turns: planTurns(samples) };
    }
    const next = turnToCall(
      this._junctionTurns.turns.filter(turn => turn.at >= here.index)
        .map(turn => ({ ...turn, metres: Math.hypot(turn.x - player.x, turn.y - player.y) / PIXELS_PER_METER })),
      name => self._junctionAskable(name),
    );
    if (!next || this._routeQuestionRoadName(player.angle) !== next.from) return false;
    const finish = this.track.finishPoint;
    const { signs, lineEnd } = self._junctionSigns(next, here.index);
    // The pin would answer it, or there is no other street to mistake it for.
    if (Math.hypot(finish.x - next.x, finish.y - next.y) < CLEAR_OF_FINISH_M * PIXELS_PER_METER || !lineEnd || !isRealChoice(signs, next.from, next.to)) {
      this._junctionCalled?.add(next.to);
      return false;
    }
    this._junctionCall = { from: next.from, to: next.to, x: next.x, y: next.y, at: next.at, signs, lineEnd, offSince: null, reached: false, litUntil: null };
    this._signReveal = { name: next.to, at: performance.now() };
    this._junctionCalled?.add(next.to);
    this._liveRouteIndex = -1; // redraw the line, cut at the corner
    // The candidate name is withheld on the map and its labels (labelPolicy.ts): only the signs give it.
    this.quizCandidateName = next.to;
    return true;
  }

  /** Met before this ride, not called yet, and not one the rider has already proved they know. */
  _junctionAskable(this: CallHost, name: string): boolean {
    if (this._junctionCalled?.has(name) || !this._hasMetName(name) || this._teachRide?.metNames.includes(name)) return false;
    return !this.learnedNames.has(name) && !this.revealedNames.has(name);
  }

  _judgeJunctionCall(this: CallHost, call: JunctionCallState): boolean {
    const self = this as CallHost & GameJunctionCallRuntime;
    const player = this.player!;
    const metres = Math.hypot(call.x - player.x, call.y - player.y) / PIXELS_PER_METER;
    if (metres < CALL_THROUGH_M) call.reached = true;
    const street = this._routeQuestionRoadName(player.angle);
    if (call.litUntil !== null) {
      // After a wrong turn: the right sign stays lit a while, or until the rider finds it.
      if (street === call.to || this.raceTime > call.litUntil) self._closeJunctionCall();
      return false;
    }
    const metresFromRoute = this.routePath?.length ? nearestRouteIndex(this.routePath, player).distance / PIXELS_PER_METER : Infinity;
    if (!street || street === call.from || street === call.to || metresFromRoute <= ON_ROUTE_M) call.offSince = null;
    else call.offSince ??= this.raceTime;
    const verdict = judgeCall({ call, street, metresFromCorner: metres, reached: call.reached, metresFromRoute,
      offFor: call.offSince === null ? 0 : this.raceTime - call.offSince });
    if (verdict === 'open') {
      this.quizFeedback = t('ride.call.next', { name: this._shownName(call.to) });
      return true;
    }
    if (verdict === 'dropped') { self._closeJunctionCall(); this.quizCandidateName = ''; this.quizFeedback = ''; return false; }
    // Either way the street under the wheels is settled: no card asks for it now.
    this.quizCandidateName = '';
    if (street && this._teachesFirstMeeting(street)) this._teachName(street);
    else if (street) { this.quizCurrentName = street; this._revealName(street); }
    if (verdict === 'right') {
      // The signs were up, so this is another meeting, not a name recalled: it earns the sign, not mastery.
      const feature = this._recallFeatureAt(call.to, player.x, player.y);
      if (feature) this.recall?.expose?.(feature);
      if (this._rideNamedNames && !this._rideNamedNames.includes(call.to)) this._rideNamedNames.push(call.to);
      this._signReveal = { name: call.to, at: performance.now() };
      this.quizFeedback = t('ride.call.right', { name: this._shownName(call.to) });
      self._closeJunctionCall();
      return false;
    }
    call.litUntil = this.raceTime + LIT_SECONDS;
    this._revealName(call.to);
    this.quizFeedback = t(!street || street === call.from ? 'ride.call.passed' : 'ride.call.wrong', { name: this._shownName(call.to), street: this._shownName(street) });
    this._junctionReplanAt = 0;
    self._replanForCalls();
    return false;
  }

  _closeJunctionCall(this: CallHost): void {
    this._junctionCall = null;
    this._liveRouteIndex = -1;
  }

  /** Bend the route back to the rider, at most every two seconds. */
  _replanForCalls(this: CallHost): void {
    const player = this.player;
    if (!player || this.raceTime < (this._junctionReplanAt ?? 0)) return;
    this._junctionReplanAt = this.raceTime + REPLAN_SECONDS;
    const fresh = (this.track as unknown as { findRoute(from: WorldPoint, to: WorldPoint): WorldPoint[] | null })
      .findRoute({ x: player.x, y: player.y }, this.track.finishPoint);
    if (!fresh || fresh.length < 2) return;
    this.routePath = fresh;
    this._liveRouteIndex = -1;
  }

  /** The signs of a call: every side street from the rider to the corner, and what lies beyond the corner. */
  _junctionSigns(this: CallHost, turn: Turn, hereIndex: number): { signs: ArmSign[]; lineEnd: ApproachPoint | null } {
    const self = this as CallHost & GameJunctionCallRuntime;
    const player = this.player!;
    const clear = CLEAR_OF_RIDER_M * PIXELS_PER_METER;
    const approach = (this._junctionTurns?.samples ?? []).filter(sample => sample.at >= hereIndex && sample.at <= turn.at
      && sample.name === turn.from && Math.hypot(sample.x - player.x, sample.y - player.y) > clear
      && Math.hypot(sample.x - player.x, sample.y - player.y) < Math.hypot(turn.x - player.x, turn.y - player.y));
    const corner = armsAhead(self._junctionArms(turn), turn, player, turn.from);
    return callSigns(
      [...approach.map(sample => ({ x: sample.x, y: sample.y, at: sample.at, arms: self._junctionArms(sample) })), { x: turn.x, y: turn.y, at: turn.at, arms: corner }],
      turn.from, corner.filter(sign => sign.name === turn.from));
  }

  /** The named arms of a junction, each with the point its sign stands at. */
  _junctionArms(this: CallHost, at: WorldPoint): ArmSign[] {
    const probes: ArmProbe[] = [];
    const reach = ARM_PROBE_M * PIXELS_PER_METER, stand = ARM_SIGN_M * PIXELS_PER_METER;
    for (let k = 0; k < PROBES; k++) {
      const heading = (k / PROBES) * Math.PI * 2;
      const x = at.x + Math.cos(heading) * reach, y = at.y + Math.sin(heading) * reach;
      const road = this.track.getNearestRoad(x, y, heading);
      const along = !!road && Math.min(bend(road.angle, heading), bend(road.angle + Math.PI, heading)) <= ARM_ALONG_RAD;
      const on = !!road && along && (road.dist ?? Infinity) <= Math.max(road.width ?? 0, 3 * PIXELS_PER_METER);
      probes.push({ heading, x: at.x + Math.cos(heading) * stand, y: at.y + Math.sin(heading) * stand, name: on ? this._streetNamed(this.track.segments?.[road.segIdx]?.name || '', { x, y }, heading) : '' });
    }
    return armSigns(probes);
  }

  /** The signs on the junction's arms while a call is open; after a wrong turn only the right one, lit. */
  _renderJunctionSigns(this: CallHost): void {
    const call = this._junctionCall;
    if (!call) return;
    const ctx = this.ctx;
    const compact = (this as unknown as { viewport?: { mode?: string } }).viewport?.mode === 'compact';
    const lit = call.litUntil !== null;
    const height = (compact ? 20 : 26) + (lit ? 6 : 0);
    const corner = this.camera.worldToScreen(call.x, call.y);
    const shown = call.signs.filter(sign => !lit || sign.name === call.to)
      .map(sign => ({ sign, at: this.camera.worldToScreen(sign.x, sign.y) as ScreenPointMaybeOff }))
      .filter(({ at }) => !(hidesOffView(at) || at.x < -60 || at.y < -40 || at.x > CANVAS_W + 60 || at.y > CANVAS_H + 40))
      .map(({ sign, at }) => ({ at, layout: enamelSignLayout(
        (text, font) => { ctx.font = font; return ctx.measureText(text).width; },
        { x: 0, top: 0, height, maxWidth: 240, text: this._shownName(sign.name) },
      ) }));
    const places = placeSigns(shown.map(({ at, layout }) => ({ x: at.x, y: at.y, width: layout.width })), corner.x, height, 26, CANVAS_W);
    // Posts first, so that no post crosses a plate.
    ctx.save();
    // A pale post with a foot at the corner: it says which side street the plate belongs to.
    shown.forEach(({ at }, i) => {
      for (const [style, width] of [['rgba(31,28,23,.75)', 6], ['#f4f1e8', 3]] as const) {
        ctx.strokeStyle = ctx.fillStyle = style;
        ctx.lineWidth = width;
        ctx.beginPath(); ctx.moveTo(at.x, places[i].top + height); ctx.lineTo(at.x, at.y); ctx.stroke();
        ctx.beginPath(); ctx.arc(at.x, at.y, width + 1, 0, Math.PI * 2); ctx.fill();
      }
    });
    ctx.restore();
    shown.forEach(({ layout }, i) => {
      const { left, top } = places[i];
      if (lit) {
        ctx.save();
        ctx.shadowColor = 'rgba(255,214,120,.95)'; ctx.shadowBlur = 26; ctx.fillStyle = '#ffd678';
        ctx.fillRect(left - 3, top - 3, layout.width + 6, height + 6);
        ctx.restore();
      }
      ctx.save();
      ctx.translate(left, top);
      drawEnamelSign(ctx, layout, signRevealPose(null));
      ctx.restore();
    });
  }
}

/** What the recall runtime sees of the mixin, `this` left out. */
export interface JunctionCallMethods {
  _junctionCall?: JunctionCallState | null;
  _junctionCallsOn(): boolean;
  _beginJunctionCalls(): void;
  _updateJunctionCall(): boolean;
  _junctionLineEnd(): { at: number; x: number; y: number } | null;
  _junctionAsked(): string;
}

/** Mix the calls onto a runtime class (recallRuntime.ts). */
export function installJunctionCalls(target: { prototype: object }): void {
  for (const name of Object.getOwnPropertyNames(GameJunctionCallRuntime.prototype)) {
    if (name === 'constructor') continue;
    Object.defineProperty(target.prototype, name, Object.getOwnPropertyDescriptor(GameJunctionCallRuntime.prototype, name)!);
  }
}
