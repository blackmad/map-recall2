/**
 * The delivery shift in the ride, behind `?delivery=1` (gameplay pass 3,
 * 2026-12-22; rules in delivery.ts). Installed onto the presentation runtime
 * by `installDelivery`, so `this` is the Game, as with chainedRunRuntime.ts.
 *
 * A shift: the ride opens at an oliebollen stand with the first bag already in
 * the basket and its directions on the ticket. Nothing is asked, no route line,
 * no needle until the last help step, the door marked only from 40 m, enamel
 * signs on the corners near the rider. At the door the ticket turns into the
 * customer's thanks for a few seconds while the bike keeps moving, then the
 * next bag starts from where the rider is: the ride never stops or reloads
 * between doors. After the last door the arrival card sums up the shift.
 */
import {
  dealOrder, decodeCorners, deliveryEnabled, directions, DELIVERY_CORNERS_FILE, gradeFor, localWay, metresBetween,
  nextHelp, pickStand, sayDirections, sayLocalWay, seededRandom, SHIFT_DOORS, shiftSummary, signPosts, streetWeights, warmthOf,
  type Corner, type DeliveryCornersFile, type HelpStep, type Order, type OrderResult, type RouteSample, type Stand,
} from './delivery';
import { inkMap, signStrip, type ArrivalCardModel } from './arrivalCard';
import { drawEnamelSign, enamelSignLayout, signRevealPose } from '../enamelSign';
import { worldToLatLng } from '../runShareCard';
import type { DeliveryScene, ScenePlace } from '../engine/deliveryLayer';
import type { RideHudGoal } from './rideHud';
import { t as tr } from '../../i18n/index.ts';

/** An unattended door is marked from this close (the design's 40 m). */
export const CUSTOMER_VISIBLE_M = 40;
/** Corner signs show for junctions this close. */
const CORNER_SIGN_M = 70;
/** At most this many corner signs at once. */
const MAX_CORNER_SIGNS = 3;
/** The customer steps out when the rider is this close; the stall stands at the first of these distances that has room. */
const CUSTOMER_OUT_M = 110;
const STALL_AHEAD_M = [13, 17, 22, 28];
/** The customer stands this far ahead of where the bag is handed over, the door itself first. */
const CUSTOMER_AHEAD_M = [13, 15, 17, 11, 20, 23];
/** Sideways per metre ahead that a portrait phone still shows. */
const IN_VIEW = 0.3;
/** The bag is handed over this close to the door: the ordinary finish ring (26 m) is across the street from it. */
const HAND_OVER_M = 12;
/** Seconds the customer's thanks stays on the ticket before the next bag. */
const DOOR_SECONDS = 5;
/** The lit area on the minimap: this wide, and its centre this far off the door so it does not point at it. */
const AREA_RADIUS_M = 170;
const AREA_OFFSET_M = 90;
/** Spacing of the samples the directions are read from. */
const SAMPLE_M = 8;

type Point = { x: number; y: number };
type LatLngPoint = { lat: number; lng: number };
type RecallFeatureLike = { name: string; type: string; cityId: string; center: [number, number] };

interface CornerSet { corners: Corner[]; weights: Map<string, number> }

export interface DeliveryRound {
  stand: Stand;
  rand: () => number;
  results: OrderResult[];
  /** The bag being ridden; at the door, the one just handed over. */
  current: Order;
  /** 'loading' until the ride starts, 'riding', 'door' while the customer speaks, 'done' on the shift's card. */
  phase: 'loading' | 'riding' | 'door' | 'done';
  help: HelpStep[];
  /** The stallholder's directions for this bag. */
  way: string;
  /** What the last help step said; it takes the directions' place. */
  answer: string;
  /** Metres of the planned way, measured once the leg's route is known; 0 until then. */
  shortestM: number;
  /** The ride odometer when the leg started, in px. */
  startPx: number;
  /** The customer has been put on the pavement (once the buildings there are loaded). */
  waiting: boolean;
  /** Someone stands there, so the door needs no other mark. */
  atDoor: boolean;
  stall: ScenePlace | null;
  /** Ride time at which the next bag starts. */
  doorUntil: number;
  /** The rider's own camera, given back when the shift ends. */
  camera: string | null;
}

interface DeliveryHost {
  state: number;
  raceTime: number;
  loadingMessage?: string;
  viewport: { mode: string };
  ctx: CanvasRenderingContext2D;
  cityId?: string;
  player?: (Point & { angle: number; speed: number }) | null;
  routePath?: Point[] | null;
  _liveRoutePath?: Point[] | null;
  _liveRouteIndex?: number;
  routeOptions: { line: boolean; arrow: boolean; minimap?: boolean; answerMode?: unknown };
  track: {
    getNearestRoad(x: number, y: number, angle?: number | null): { segIdx: number; dist: number; width: number } | null;
    hideStartTag?: boolean;
    startPoint?: Point;
    segments?: Array<{ name?: string }>;
    finishPoint?: Point;
    getDistanceToFinish(x: number, y: number): number;
    setEndpoints(start: Point, finish: Point): void;
    clearFrameCache(): void;
    findRoute(from: Point, to: Point): Point[];
  };
  vectorMap: {
    setDeliveryScene?(scene: DeliveryScene | null): void;
    setDeliveryCargo?(bags: number | null): void;
    camViewNow?(): string;
    setCamView?(view: string, remember?: boolean): void;
    insideBuilding?(lngLat: [number, number], reachM?: number): boolean;
    isWater(x: number, y: number, loader: unknown): boolean;
  };
  _loadedWorld?: { lat: number; lng: number; segments: unknown[] } | null;
  osmLoader?: {
    latLngToWorld?(lat: number, lng: number): Point;
    latLngToGamePoint(lat: number, lng: number, centerLat: number, centerLng: number, segments: unknown[], limit: number): Point | null;
    _lastCenterLat?: number; _lastCenterLng?: number; _lastOffsetX?: number; _lastOffsetY?: number;
  } | null;
  camera: { worldToScreen(x: number, y: number): (Point & { offView?: boolean }) | null };
  recall: {
    routeMastery?(cityId: string): Record<string, number>;
    routeReviewDue?(cityId: string): Record<string, true>;
    record?(feature: RecallFeatureLike, correct: boolean, timeSpentMs?: number, options?: { helped?: boolean }): unknown;
    expose?(feature: RecallFeatureLike): unknown;
  } | null;
  input: { wasPressed(code: string): boolean };
  sound?: { silence(): void };
  _overlay?: { store: {
    setArrival?(model: ArrivalCardModel | null, compact?: boolean): void;
    setSetupOpen(open: boolean): void;
  } } | null;
  _shareTrail?: { owner?: unknown; points: Point[] } | null;
  _skipNextIntro?: boolean;
  _arrivalKey?: string | null;
  _delivery?: DeliveryRound | null;
  _deliveryCorners?: CornerSet | null;
  _deliveryLoading?: Promise<CornerSet> | null;
  _deliveryHudKey?: string;
  routeTo?: unknown;
  _activeCity(): { extractPath?: string };
  _launchPoiRoute(from: object, to: object, options?: { explicitDestination?: boolean }): void;
  _playerDistancePx(): number;
  _recallFeatureAt(name: string, x: number, y: number, type?: string): RecallFeatureLike | null;
  _syncArrivalBounds?(): void;
  _runFinishAction(id: 'again' | 'route' | 'copy'): void;
}

type Self = DeliveryHost & GameDeliveryRuntime;

class GameDeliveryRuntime {
  /** `?delivery=1` is on and a shift may start. */
  _deliveryOn(this: DeliveryHost): boolean {
    return deliveryEnabled(globalThis.location?.search ?? '');
  }

  async _deliveryLoadCorners(this: Self): Promise<CornerSet> {
    if (this._deliveryCorners) return this._deliveryCorners;
    const base = this._activeCity().extractPath || '/data/extracts/amsterdam';
    this._deliveryLoading ??= fetch(`${base}/${DELIVERY_CORNERS_FILE}`)
      .then(response => (response.ok ? response.json() : null))
      .then((file: DeliveryCornersFile | null) => decodeCorners(file))
      .catch(() => [])
      .then(corners => ({ corners, weights: streetWeights(corners) }));
    this._deliveryCorners = await this._deliveryLoading;
    return this._deliveryCorners;
  }

  /** Start a shift at a stand: straight into the loading screen, then the street. */
  async _deliveryStart(this: Self, near: LatLngPoint | null = null): Promise<void> {
    this._overlay?.store.setSetupOpen(false);
    this._overlay?.store.setArrival?.(null);
    this._arrivalKey = null;
    // The page behind the setup is the old dark title screen: never show it while the corners load.
    this.state = GameState.LOADING;
    this.loadingMessage = tr('delivery.loading');
    await this._deliveryLoadCorners();
    const seed = new URLSearchParams(globalThis.location?.search ?? '').get('deliverySeed');
    const rand = seededRandom(seed ? Number(seed) || 1 : (Date.now() & 0x7fffffff));
    const stand = pickStand(near, rand);
    const order = this._deliveryDeal(stand, 0, [], rand);
    if (!order) { this._runFinishAction('route'); return; }
    this._delivery = {
      stand, rand, results: [], current: order, phase: 'loading',
      help: [], way: '', answer: '', shortestM: 0, startPx: 0, waiting: false, atDoor: false, stall: null, doorUntil: 0, camera: null,
    };
    // The fly-over intro shows the whole route, door included: a shift never plays it.
    this._skipNextIntro = true;
    this._launchPoiRoute(stand, deliveryPlace(order), { explicitDestination: true });
  }

  _deliveryDeal(this: Self, at: LatLngPoint, index: number, results: readonly OrderResult[], rand: () => number): Order | null {
    const set = this._deliveryCorners;
    if (!set) return null;
    const city = this.cityId || 'amsterdam';
    return dealOrder({
      ...set, at, index, rand,
      knowledge: { mastery: this.recall?.routeMastery?.(city) ?? {}, due: this.recall?.routeReviewDue?.(city) ?? {} },
      used: new Set(results.flatMap(r => [r.order.street, r.order.cross])),
    });
  }

  /** Leave the shift (End, or a ride started some other way). */
  _deliveryStop(this: Self): void {
    if (this._delivery?.camera) this.vectorMap.setCamView?.(this._delivery.camera, false);
    this.vectorMap.setDeliveryScene?.(null);
    this.vectorMap.setDeliveryCargo?.(null);
    this.track.hideStartTag = false;
    this._delivery = null;
    this._deliveryHudKey = '';
  }

  /** Every frame while a shift is on. */
  _deliveryTick(this: Self): void {
    const round = this._delivery;
    if (!round) return;
    // Back at route setup (pause, Escape, a failed load): the shift is over.
    if (this.state === GameState.MENU) { this._deliveryStop(); this._overlay?.store.setSetupOpen(true); return; }
    if (this.state === GameState.RACING) {
      if (round.phase === 'loading') { this._deliveryOpen(); this._deliverySetOff(); }
      if (round.phase === 'riding') this._deliveryCustomer();
      if (round.phase === 'riding' && this.input.wasPressed('KeyH')) this._deliveryHelp();
      if (round.phase === 'door' && this.raceTime >= round.doorUntil) this._deliveryNext();
      // Prefs re-applied mid-ride (settings) would turn the line and needle back on.
      const needle = this._deliveryNeedle();
      if (this.routeOptions.line || this.routeOptions.arrow !== needle) this.routeOptions = { ...this.routeOptions, line: false, arrow: needle };
    }
  }

  _deliveryNeedle(this: DeliveryHost): boolean {
    return this._delivery?.phase === 'riding' && this._delivery.help.includes('needle');
  }

  /** The ride has just opened at the stand: through the rider's eyes, where the signs are read and the bags are seen. */
  _deliveryOpen(this: Self): void {
    const round = this._delivery!;
    this.track.hideStartTag = true;
    if (!new URLSearchParams(globalThis.location?.search ?? '').has('cam')) {
      round.camera = this.vectorMap.camViewNow?.() ?? null;
      this.vectorMap.setCamView?.('fps', false);
    }
    this.vectorMap.setDeliveryCargo?.(SHIFT_DOORS);
    // A narrow street has no room for a stall on its pavement: then half on the kerb, as a real one would be.
    round.stall = this._deliveryInView(this.player!, this.player!.angle, STALL_AHEAD_M, 3, [{ roadM: 1.6, wallM: 2.4 }, { roadM: 0, wallM: 1.2 }, { roadM: -1.5, wallM: 1 }]);
  }

  /**
   * The first place something can stand in view of a rider at `eye` looking along `heading`: at one of these distances
   * ahead, a little to the right or else the left, never further aside than a portrait phone shows. The first of
   * `rooms` that fits anywhere wins, so a narrow street gets a tighter place and not none.
   */
  _deliveryInView(this: Self, eye: Point, heading: number, aheads: readonly number[], fromSideM: number, rooms: ReadonlyArray<{ roadM: number; wallM: number }>): ScenePlace | null {
    for (const room of rooms) for (const aheadM of aheads) for (const hand of [1, -1]) {
      for (let sideM = fromSideM; sideM <= aheadM * IN_VIEW; sideM += 0.5) {
        const place = this._deliveryStand({
          x: eye.x + (Math.cos(heading) * aheadM - Math.sin(heading) * hand * sideM) * PIXELS_PER_METER,
          y: eye.y + (Math.sin(heading) * aheadM + Math.cos(heading) * hand * sideM) * PIXELS_PER_METER,
        }, { ...room, toward: eye });
        if (place) return place;
      }
    }
    return null;
  }

  /** The customer comes out once the rider is near: by then the buildings round the door are loaded. */
  _deliveryCustomer(this: Self): void {
    const round = this._delivery!;
    const finish = this.track.finishPoint;
    if (round.waiting || !finish || !this.player || this.track.getDistanceToFinish(this.player.x, this.player.y) > CUSTOMER_OUT_M * PIXELS_PER_METER) return;
    round.waiting = true;
    const path = this.routePath ?? [];
    // Where the bag changes hands, and the way the rider looks there: the customer stands in that view.
    const from = pointBefore(path, finish, HAND_OVER_M * PIXELS_PER_METER) ?? this.player;
    const heading = Math.atan2(finish.y - from.y, finish.x - from.x);
    // After a real pavement, the edge of the carriageway (a quay), then the side of a lane from wall to wall (the Jordaan).
    const lane = { roadM: -3, wallM: 0.2 };
    const spot = this._deliveryInView(from, heading, CUSTOMER_AHEAD_M, 1.2, [{ roadM: 0.4, wallM: 0.3 }, { roadM: -0.8, wallM: 0.2 }, lane])
      ?? this._deliverySpot(finish, { ...lane, side: heading + Math.PI / 5, toward: from });
    round.atDoor = !!spot;
    this.vectorMap.setDeliveryScene?.({ stall: round.stall, customer: spot && { ...spot, look: round.results.length } });
  }

  /** Whether something can stand at `at`: `roadM` clear of every carriageway, `wallM` of every building, and dry. */
  _deliveryStand(this: Self, at: Point, { roadM, wallM, toward }: { roadM: number; wallM: number; toward: Point }): ScenePlace | null {
    const road = this.track.getNearestRoad(at.x, at.y);
    if (!road || (road.dist - road.width) / PIXELS_PER_METER < roadM) return null;
    if (this.vectorMap.isWater(at.x, at.y, this.osmLoader)) return null;
    const ll = this._deliveryLatLng(at);
    if (!ll || this.vectorMap.insideBuilding?.([ll.lng, ll.lat], wallM)) return null;
    // World y points south; a model's front is north at yaw 0.
    return { ...ll, yaw: Math.atan2(at.y - toward.y, toward.x - at.x) - Math.PI / 2 };
  }

  /**
   * The nearest pavement to `near`, starting on the wanted `side` (a bearing) and fanning out, its
   * front turned `toward` the rider. Null when there is none.
   */
  _deliverySpot(this: Self, near: Point, { roadM, wallM, side, toward }: { roadM: number; wallM: number; side: number; toward: Point }): ScenePlace | null {
    for (let r = 2; r <= 14; r += 0.5) for (let k = 0; k < 16; k++) {
      // 0, +1, -1, +2 ... sixteenths of a turn.
      const a = side + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8;
      const at = { x: near.x + Math.cos(a) * r * PIXELS_PER_METER, y: near.y + Math.sin(a) * r * PIXELS_PER_METER };
      const place = this._deliveryStand(at, { roadM, wallM, toward });
      if (place) return place;
    }
    return null;
  }

  /** A leg begins: its length, its odometer and the stallholder's directions, from the route as planned. */
  _deliverySetOff(this: Self): void {
    const round = this._delivery!;
    const path = this.routePath ?? [];
    round.phase = 'riding';
    round.help = [];
    round.answer = '';
    round.shortestM = pathLengthPx(path) / PIXELS_PER_METER;
    round.startPx = this._playerDistancePx();
    const loader = this.osmLoader;
    const corners = (this._deliveryCorners?.corners ?? [])
      .filter(corner => metresBetween(corner, round.current) < round.shortestM + 100)
      .map(({ a, b, lat, lng }) => ({ a, b, ...(loader?.latLngToWorld?.(lat, lng) ?? { x: Infinity, y: Infinity }) }));
    const way = localWay(this._deliverySamples(path), SAMPLE_M, PIXELS_PER_METER, corners, this._deliveryCorners?.weights ?? new Map(), round.current.street);
    round.way = sayLocalWay(way, {
      along: name => tr('delivery.way.along', { name }),
      over: name => tr('delivery.way.over', { name }),
      then: tr('delivery.dir.then'),
      off: name => tr('delivery.way.off', { name }),
      justOff: name => tr('delivery.way.justOff', { name }),
      here: tr('delivery.way.here'),
    });
    round.waiting = round.atDoor = false;
    this.vectorMap.setDeliveryScene?.({ stall: round.stall, customer: null });
  }

  /** The next bag, from where the rider is: only the route's ends move, so nothing reloads and the bike rolls on. */
  _deliveryNext(this: Self): void {
    const round = this._delivery;
    const player = this.player;
    const world = this._loadedWorld;
    if (!round || !player || !world || !this.osmLoader) return;
    const here = this._deliveryLatLng(player);
    if (round.results.length >= SHIFT_DOORS || !here) { this._deliveryFinish(); return; }
    // A corner the network cannot reach is passed over; a few tries, then the shift ends early.
    const skipped: OrderResult[] = [];
    for (let attempt = 0; attempt < 4; attempt++) {
      const order = this._deliveryDeal(here, round.results.length, [...round.results, ...skipped], round.rand);
      if (!order) break;
      const finish = this.osmLoader.latLngToGamePoint(order.lat, order.lng, world.lat, world.lng, world.segments, 60 * PIXELS_PER_METER);
      const start = { x: player.x, y: player.y };
      const path = finish ? this.track.findRoute(start, finish) : [];
      if (!finish || path.length < 2) {
        skipped.push({ order, warmth: 'cold', grade: 'exposure', riddenM: 0, shortestM: 0, help: [] });
        continue;
      }
      this.track.setEndpoints(start, finish);
      this.track.clearFrameCache();
      this.routePath = path;
      this._liveRoutePath = null;
      this._liveRouteIndex = -1;
      this.routeTo = deliveryPlace(order);
      round.current = order;
      this._deliverySetOff();
      return;
    }
    this._deliveryFinish();
  }

  /** The shift's card, on the ordinary finish state. */
  _deliveryFinish(this: Self): void {
    this._delivery!.phase = 'done';
    this.state = GameState.FINISHED;
    this.sound?.silence();
  }

  /**
   * The rider is inside the finish ring (game.js `_updateRacing`): hand the
   * bag over once, at the door. True always: a shift never ends on the ordinary arrival.
   */
  _deliveryDoor(this: Self): boolean {
    const round = this._delivery;
    if (round?.phase !== 'riding') return !!round;
    if (this.track.getDistanceToFinish(this.player!.x, this.player!.y) / PIXELS_PER_METER > HAND_OVER_M) return true;
    const riddenM = this._deliveryRiddenM();
    const warmth = warmthOf({ riddenM, shortestM: round.shortestM, help: round.help });
    const result: OrderResult = {
      order: round.current, warmth, grade: gradeFor(warmth, round.help, round.current.familiarity),
      riddenM, shortestM: round.shortestM, help: round.help,
    };
    round.results.push(result);
    round.phase = 'door';
    round.doorUntil = this.raceTime + DOOR_SECONDS;
    this.vectorMap.setDeliveryCargo?.(SHIFT_DOORS - round.results.length);
    this._deliveryGrade(result);
    return true;
  }

  /**
   * The bag's ticket, as the riding screen's goal card (rideHud.ts): the address on its sign, one sentence, one quiet
   * help button. At the door the same card says what the customer says, and that the sign is yours.
   */
  _deliveryGoal(this: Self, needleDeg: number | null): RideHudGoal | null {
    const round = this._delivery;
    if (!round || (round.phase !== 'riding' && round.phase !== 'door')) return null;
    const last = round.phase === 'door' ? round.results[round.results.length - 1] : null;
    const number = last ? round.results.length : round.results.length + 1;
    const earned = !!last && last.grade !== 'exposure';
    const step = nextHelp(round.help);
    return {
      kind: 'delivery',
      label: last ? tr(`delivery.tip.${last.warmth}`) : tr('delivery.bagOf', { number, total: SHIFT_DOORS }),
      sign: {
        name: round.current.street,
        sub: earned ? `✓ ${tr('delivery.door.sign')}` : tr('delivery.corner', { cross: round.current.cross }),
        reveal: earned || undefined,
      },
      needleDeg: this._deliveryNeedle() ? needleDeg : null,
      line: last ? tr(`delivery.door.${((number - 1) % 4) + 1}` as 'delivery.door.1') : round.answer || round.way,
      // Once the steps are spent H gives the way from here again, so nobody is ever stuck.
      help: last ? null : { id: step ?? 'again', label: tr(`delivery.help.${step ?? 'ask'}`) },
    };
  }

  /** The next help step: the way from here in words, the area lit on the minimap, the needle; then the words again. */
  _deliveryHelp(this: Self): void {
    const round = this._delivery;
    if (round?.phase !== 'riding') return;
    const step = nextHelp(round.help);
    if (step) round.help = [...round.help, step];
    round.answer = step === 'area' ? tr('delivery.said.area')
      : step === 'needle' ? tr('delivery.said.needle')
      : this._deliveryDirections();
  }

  /** The next turns from where the rider is now, in words. */
  _deliveryDirections(this: Self): string {
    const player = this.player, finish = this.track.finishPoint;
    const path = player && finish ? this.track.findRoute({ x: player.x, y: player.y }, finish) : [];
    return sayDirections(directions(this._deliverySamples(path), SAMPLE_M), {
      left: name => tr('delivery.dir.left', { name }),
      right: name => tr('delivery.dir.right', { name }),
      straight: name => tr('delivery.dir.straight', { name }),
      then: tr('delivery.dir.then'),
      arrive: tr('delivery.dir.arrive'),
    });
  }

  /** A route as evenly spaced points with the street each is on. */
  _deliverySamples(this: DeliveryHost, path: readonly Point[]): RouteSample[] {
    const stepPx = SAMPLE_M * PIXELS_PER_METER;
    const samples: RouteSample[] = [];
    let carry = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      let s = carry;
      for (; s < len; s += stepPx) {
        const x = a.x + (b.x - a.x) * (s / len), y = a.y + (b.y - a.y) * (s / len);
        const road = this.track.getNearestRoad(x, y, Math.atan2(b.y - a.y, b.x - a.x));
        samples.push({ x, y, name: (road && this.track.segments?.[road.segIdx]?.name) || '' });
      }
      carry = s - len;
    }
    return samples;
  }

  /** Metres ridden on this order so far. */
  _deliveryRiddenM(this: DeliveryHost): number {
    return Math.max(0, (this._playerDistancePx() - (this._delivery?.startPx ?? 0)) / PIXELS_PER_METER);
  }

  /** The customer marks the door. Where nobody could be placed the finish does, from 40 m or once the needle is on. */
  _deliveryHidesDoor(this: Self): boolean {
    const round = this._delivery;
    if (!round || !this.player || !this.track.finishPoint) return false;
    if (round.phase !== 'riding' || round.atDoor) return true;
    return !this._deliveryNeedle() && this.track.getDistanceToFinish(this.player.x, this.player.y) / PIXELS_PER_METER > CUSTOMER_VISIBLE_M;
  }

  /** The lit area for the minimap once that help step is used: a circle the door is somewhere in. */
  _deliveryArea(this: DeliveryHost): (LatLngPoint & { radiusM: number }) | null {
    const round = this._delivery;
    if (round?.phase !== 'riding' || !round.help.includes('area')) return null;
    const { lat, lng, id } = round.current;
    // The offset's bearing is the address's own, so it holds still and gives nothing away.
    const bearing = [...id].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 360, 7) * Math.PI / 180;
    return {
      lat: lat + (Math.cos(bearing) * AREA_OFFSET_M) / 111_320,
      lng: lng + (Math.sin(bearing) * AREA_OFFSET_M) / (111_320 * Math.cos(lat * Math.PI / 180)),
      radiusM: AREA_RADIUS_M,
    };
  }

  /** On-screen enamel signs on the corners near the rider: the cross street, pinned to the junction. */
  _renderDeliveryCornerSigns(this: DeliveryHost & GameDeliveryRuntime): void {
    const round = this._delivery;
    const corners = this._deliveryCorners?.corners;
    const loader = this.osmLoader;
    const player = this.player;
    if (!round || round.phase === 'loading' || !corners?.length || !loader?.latLngToWorld || !player) return;
    const here = this._deliveryLatLng(player);
    if (!here) return;
    const road = this.track.getNearestRoad(player.x, player.y, player.angle);
    const current = (road && this.track.segments?.[road.segIdx]?.name) || '';
    const near = signPosts(corners, here, CORNER_SIGN_M).slice(0, MAX_CORNER_SIGNS);
    const ctx = this.ctx;
    const height = this.viewport.mode === 'compact' ? 18 : 22;
    for (const post of near) {
      const world = loader.latLngToWorld(post.lat, post.lng);
      const at = this.camera.worldToScreen(world.x, world.y);
      if (!at || at.offView || at.x < -40 || at.y < -40 || at.x > CANVAS_W + 40 || at.y > CANVAS_H + 40) continue;
      const names = post.names.filter(name => name !== current);
      let top = at.y - height * names.length - 14;
      for (const name of names) {
        const layout = enamelSignLayout(
          (text, font) => { ctx.font = font; return ctx.measureText(text).width; },
          { x: 0, top, height, maxWidth: 220, text: name },
        );
        layout.x = Math.round(at.x - layout.width / 2);
        // The sign is a plate on a post: a thin dark stem to the corner.
        ctx.save();
        ctx.strokeStyle = 'rgba(31,28,23,.55)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(at.x, top + height); ctx.lineTo(at.x, at.y); ctx.stroke();
        ctx.restore();
        drawEnamelSign(ctx, layout, signRevealPose(null));
        top += height + 2;
      }
    }
  }

  /** The order's street into the review store; the cross street that marked the door is seen. */
  _deliveryGrade(this: DeliveryHost, result: OrderResult): void {
    const recall = this.recall;
    const at = this.player;
    if (!recall || !at) return;
    const { street: name, cross: crossName, lat, lng } = result.order;
    const street = this._recallFeatureAt(name, at.x, at.y)
      ?? { name, type: 'street', cityId: this.cityId || 'amsterdam', center: [lat, lng] as [number, number] };
    if (result.grade === 'clean') recall.record?.(street, true, 8000);
    else if (result.grade === 'hard') recall.record?.(street, true, 8000, { helped: true });
    else recall.expose?.(street);
    const cross = this._recallFeatureAt(crossName, at.x, at.y);
    if (cross) recall.expose?.(cross);
  }

  /** The finish screen in a shift: its card. */
  _renderDeliveryFinish(this: Self): void {
    const store = this._overlay?.store;
    if (!this._delivery || !store?.setArrival) return;
    const compact = this.viewport.mode === 'compact';
    const key = `delivery|${this._delivery.results.length}|${compact ? 'c' : ''}`;
    if (key !== this._arrivalKey) {
      this._arrivalKey = key;
      store.setArrival(this._deliveryCardModel(compact), compact);
    }
    this._syncArrivalBounds?.();
  }

  _deliveryCardModel(this: Self, compact: boolean): ArrivalCardModel {
    const round = this._delivery!;
    const summary = shiftSummary(round.results);
    const strip = signStrip(summary.signs, compact ? 4 : 6);
    const trail = this._shareTrail && this._shareTrail.owner === this.player ? this._shareTrail.points : [];
    return {
      header: tr('delivery.shift.header'),
      place: tr('delivery.shift.place'),
      fromTo: '',
      story: { kicker: tr('delivery.shift.kicker'), text: tr('delivery.shift.story', { stand: round.stand.name, streets: round.results.map(r => r.order.street).join(', ') }), photoUrl: null },
      signs: strip.signs, moreSigns: strip.more,
      ink: inkMap(trail),
      numbers: tr('delivery.shift.numbers', { doors: summary.doors, km: (summary.riddenM / 1000).toFixed(1) }),
      actions: [
        { id: 'delivery:again', key: compact ? '' : 'Enter', caption: tr('delivery.again'), primary: true },
        { id: 'delivery:end', key: compact ? '' : 'E', caption: tr('delivery.end'), primary: false },
      ],
      details: { ribbon: null, run: null, visit: null, knowledge: [], best: null, settings: '' },
      stamp: null, variant: 'delivery',
    };
  }

  /** A button on the shift's card. Returns false for ids that are not the shift's. */
  _deliveryAction(this: Self, id: string): boolean {
    const round = this._delivery;
    if (!round || !id.startsWith('delivery:')) return false;
    if (id === 'delivery:end') {
      this._deliveryStop();
      this._runFinishAction('route');
    } else if (id === 'delivery:again') {
      // Back to the stand nearest the last door for four more bags.
      void this._deliveryStart(round.current);
    }
    return true;
  }

  /** Keys on the shift's card: Enter is the copper button, E ends the shift. */
  _deliveryCardKeys(this: Self): boolean {
    if (this._delivery?.phase !== 'done') return false;
    if (this.input.wasPressed('Enter') || this.input.wasPressed('Space')) this._deliveryAction('delivery:again');
    else if (this.input.wasPressed('KeyE')) this._deliveryAction('delivery:end');
    return true;
  }

  _deliveryLatLng(this: DeliveryHost, p: Point): LatLngPoint | null {
    const loader = this.osmLoader;
    if (!loader || !Number.isFinite(loader._lastCenterLat) || !Number.isFinite(loader._lastCenterLng)) return null;
    const ll = worldToLatLng(p, { centerLat: loader._lastCenterLat!, centerLng: loader._lastCenterLng!, offsetX: loader._lastOffsetX ?? 0, offsetY: loader._lastOffsetY ?? 0 });
    return ll ? { lat: ll[0], lng: ll[1] } : null;
  }
}

function deliveryPlace(order: Order): { id: string; name: string; lat: number; lng: number } {
  return { id: `delivery-${order.id}`, name: order.street, lat: order.lat, lng: order.lng };
}

/** Where a route is still `gapPx` (straight) from `end`: its own points can be a whole block apart. */
function pointBefore(path: readonly Point[], end: Point, gapPx: number): Point | null {
  for (let i = path.length - 1; i > 0; i--) {
    const near = path[i], far = path[i - 1];
    const a = Math.hypot(near.x - end.x, near.y - end.y), b = Math.hypot(far.x - end.x, far.y - end.y);
    if (a < gapPx && b >= gapPx) { const t = (gapPx - a) / (b - a); return { x: near.x + (far.x - near.x) * t, y: near.y + (far.y - near.y) * t }; }
  }
  return null;
}

function pathLengthPx(path: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i++) total += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
  return total;
}

export function installDelivery(target: { prototype: object }): void {
  for (const name of Object.getOwnPropertyNames(GameDeliveryRuntime.prototype)) {
    if (name === 'constructor') continue;
    Object.defineProperty(target.prototype, name, Object.getOwnPropertyDescriptor(GameDeliveryRuntime.prototype, name)!);
  }
}
