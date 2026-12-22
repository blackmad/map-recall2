/**
 * The delivery round in the ride, behind `?delivery=1` (design rethink
 * 2026-12-17; rules in delivery.ts). Installed onto the presentation runtime
 * by `installDelivery`, so `this` is the Game, as with chainedRunRuntime.ts.
 *
 * A round: the ticket card (the overlay's arrival card with the four orders as
 * its buttons) → ride an order (no questions, every street named on the
 * plaque, no needle beyond Apprentice, no route line until "Show me", the
 * door marked only from 40 m, enamel signs on the corners near the rider) →
 * the delivered card, whose buttons are the orders left → the round card.
 * Each order files its street into the review store (delivery.ts gradeFor).
 */
import {
  addressLine, assistFor, coolness, dealTicket, decodeCorners, deliveryEnabled, directions, DELIVERY_CORNERS_FILE,
  gradeFor, HELP_STEPS, metresBetween, nextHelp, nextTrend, pickStand, roundSummary, sayDirections, seededRandom, warmthOf,
  type Corner, type DeliveryCornersFile, type HelpStep, type Order, type OrderResult, type RouteSample, type Stand,
  type Trend, type TrendState, type Warmth,
} from './delivery';
import { inkMap, signStrip, type ArrivalAction, type ArrivalCardModel } from './arrivalCard';
import { drawEnamelSign, enamelSignLayout, signRevealPose } from '../enamelSign';
import { worldToLatLng } from '../runShareCard';
import { t as tr } from '../../i18n/index.ts';
import { rideHudOn, type RideHudGoal } from './rideHud';

/** The door shows from this close (the design's 40 m). */
export const CUSTOMER_VISIBLE_M = 40;
/** Corner signs show for junctions this close. */
const CORNER_SIGN_M = 70;
/** At most this many corner signs at once. */
const MAX_CORNER_SIGNS = 3;

type Point = { x: number; y: number };
type LatLngPoint = { lat: number; lng: number };
type RecallFeatureLike = { name: string; type: string; cityId: string; center: [number, number] };

export interface DeliveryRound {
  stand: Stand;
  ticket: Order[];
  results: OrderResult[];
  current: Order | null;
  /** 'ticket' before the first order, 'riding', 'delivered' on an order's card, 'done' on the round card. */
  phase: 'ticket' | 'riding' | 'delivered' | 'done';
  /** Where the next order starts (the stand, then the last door). */
  from: { id: string; name: string; lat: number; lng: number };
  help: HelpStep[];
  /** What the last help step said, shown under the help button. */
  said: string;
  /** Metres of the shortest way, measured once the leg's route is built; 0 until then. */
  shortestM: number;
  /** Warmer or colder (nextTrend), null until the leg's route is built. */
  trend?: TrendState | null;
  /** The ride odometer when the leg started, in px. */
  startPx: number;
  /** The round's ridden ways, as [lat, lng], for the round card's map. */
  trail: Array<[number, number]>;
  /** The result of the order just delivered, until the next starts. */
  last: OrderResult | null;
}

interface DeliveryHost {
  state: number;
  viewport: { mode: string };
  canvas?: HTMLCanvasElement | null;
  ctx: CanvasRenderingContext2D;
  cityId?: string;
  player?: (Point & { angle: number; speed: number }) | null;
  routePath?: Point[] | null;
  _liveRoutePath?: Point[] | null;
  routeOptions: { line: boolean; arrow: boolean; minimap?: boolean; answerMode?: unknown };
  track: {
    getNearestRoad(x: number, y: number, angle?: number | null): { segIdx: number } | null;
    segments?: Array<{ name?: string }>;
    finishPoint?: Point;
    getDistanceToFinish(x: number, y: number): number;
  };
  osmLoader?: { latLngToWorld?(lat: number, lng: number): Point; _lastCenterLat?: number; _lastCenterLng?: number; _lastOffsetX?: number; _lastOffsetY?: number } | null;
  camera: { worldToScreen(x: number, y: number): (Point & { offView?: boolean }) | null; reducedMotion?: boolean };
  recall: {
    routeMastery?(cityId: string): Record<string, number>;
    routeReviewDue?(cityId: string): Record<string, true>;
    record?(feature: RecallFeatureLike, correct: boolean, timeSpentMs?: number, options?: { helped?: boolean }): unknown;
    expose?(feature: RecallFeatureLike): unknown;
  } | null;
  input: { wasPressed(code: string): boolean };
  _overlay?: { store: {
    setArrival?(model: ArrivalCardModel | null, compact?: boolean): void;
    setSetupOpen(open: boolean): void;
    setDelivery?(hud: DeliveryHudState | null): void;
  } } | null;
  _shareTrail?: { owner?: unknown; points: Point[] } | null;
  _skipNextIntro?: boolean;
  _arrivalKey?: string | null;
  _delivery?: DeliveryRound | null;
  _deliveryCorners?: Corner[] | null;
  _deliveryLoading?: Promise<Corner[]> | null;
  _deliveryHudKey?: string;
  _activeCity(): { extractPath?: string };
  _launchPoiRoute(from: object, to: object, options?: { explicitDestination?: boolean }): void;
  _playerDistancePx(): number;
  _recallFeatureAt(name: string, x: number, y: number, type?: string): RecallFeatureLike | null;
  _syncArrivalBounds?(): void;
  _clearArrivalCard?(): void;
  _runFinishAction(id: 'again' | 'route' | 'copy'): void;
}

/** What the overlay's help strip shows during an order. */
export interface DeliveryHudState {
  title: string;
  address?: { label: string; line: string };
  trend?: { state: Trend; label: string };
  /** The next help step, or null when all are spent. */
  next: { id: HelpStep; label: string; cost: string } | null;
  said: string;
  compact: boolean;
}

const say = {
  corner: (street: string, cross: string) => tr('delivery.address.corner', { street, cross }),
  inBuurt: (street: string, buurt: string) => tr('delivery.address.buurt', { street, buurt }),
};

class GameDeliveryRuntime {
  /** `?delivery=1` is on and a round may start. */
  _deliveryOn(this: DeliveryHost): boolean {
    return deliveryEnabled(globalThis.location?.search ?? '');
  }

  /** A round is being played (ticket, riding, or a card). */
  _deliveryActive(this: DeliveryHost): boolean {
    return !!this._delivery;
  }

  async _deliveryLoadCorners(this: DeliveryHost & GameDeliveryRuntime): Promise<Corner[]> {
    if (this._deliveryCorners) return this._deliveryCorners;
    const base = this._activeCity().extractPath || '/data/extracts/amsterdam';
    this._deliveryLoading ??= fetch(`${base}/${DELIVERY_CORNERS_FILE}`)
      .then(response => (response.ok ? response.json() : null))
      .then((file: DeliveryCornersFile | null) => decodeCorners(file))
      .catch(() => []);
    this._deliveryCorners = await this._deliveryLoading;
    return this._deliveryCorners;
  }

  /** Deal a ticket at a stand and show it. `near` picks the stand closest to the last door. */
  async _deliveryStart(this: DeliveryHost & GameDeliveryRuntime, near: LatLngPoint | null = null): Promise<void> {
    const corners = await this._deliveryLoadCorners();
    const seedParam = new URLSearchParams(globalThis.location?.search ?? '').get('deliverySeed');
    const rand = seededRandom(seedParam ? Number(seedParam) || 1 : (Date.now() & 0x7fffffff));
    const stand = pickStand(near, rand);
    const city = this.cityId || 'amsterdam';
    const knowledge = {
      mastery: this.recall?.routeMastery?.(city) ?? {},
      due: this.recall?.routeReviewDue?.(city) ?? {},
    };
    const ticket = dealTicket(corners, stand, knowledge, rand);
    this._delivery = {
      stand, ticket, results: [], current: null, phase: 'ticket',
      from: { id: stand.id, name: stand.name, lat: stand.lat, lng: stand.lng },
      help: [], said: '', shortestM: 0, startPx: 0, trail: [], last: null,
    };
    this._overlay?.store.setSetupOpen(false);
    this._deliveryShowCard();
  }

  /** Leave the round (End round, or a ride started some other way). */
  _deliveryStop(this: DeliveryHost & GameDeliveryRuntime): void {
    this._delivery = null;
    this._deliveryHudKey = '';
    this._overlay?.store.setDelivery?.(null);
  }

  /** The orders not yet delivered. */
  _deliveryLeft(this: DeliveryHost): Order[] {
    const round = this._delivery;
    if (!round) return [];
    const done = new Set(round.results.map(r => r.order.id));
    return round.ticket.filter(order => !done.has(order.id) && order.id !== round.current?.id);
  }

  /** Ride one order from the current spot. */
  _deliveryRide(this: DeliveryHost & GameDeliveryRuntime, orderId: string): void {
    const round = this._delivery;
    const order = round?.ticket.find(o => o.id === orderId);
    if (!round || !order) return;
    round.current = order;
    round.phase = 'riding';
    round.help = [];
    round.said = '';
    round.shortestM = 0;
    round.trend = null;
    round.startPx = 0;
    round.last = null;
    this._arrivalKey = null;
    this._overlay?.store.setArrival?.(null);
    // The fly-over intro shows the whole route, door included: a round never plays it.
    this._skipNextIntro = true;
    const to = { id: `delivery-${order.id}`, name: addressLine(order, say), lat: order.lat, lng: order.lng };
    this._launchPoiRoute(round.from, to, { explicitDestination: true });
    this._deliveryApplyAssist();
  }

  /** The order's assist level on the ride: the needle at Apprentice, the route line once shown. */
  _deliveryApplyAssist(this: DeliveryHost & GameDeliveryRuntime): void {
    const round = this._delivery;
    if (!round?.current || !this.routeOptions) return;
    this.routeOptions = {
      ...this.routeOptions,
      arrow: assistFor(round.current) === 'apprentice',
      line: round.help.includes('show'),
    };
  }

  /** Every frame while a round is on: the leg's shortest way, help keys, the help strip. */
  _deliveryTick(this: DeliveryHost & GameDeliveryRuntime): void {
    const round = this._delivery;
    if (!round) return;
    if (round.phase === 'riding' && this.state === 4 /* RACING */) {
      // Prefs re-applied mid-ride (settings) would turn the line and needle back on.
      const wantLine = round.help.includes('show');
      const wantArrow = !!round.current && assistFor(round.current) === 'apprentice';
      if (this.routeOptions.line !== wantLine || this.routeOptions.arrow !== wantArrow) this._deliveryApplyAssist();
      if (!round.shortestM && (this.routePath?.length ?? 0) >= 2) {
        round.shortestM = pathLengthPx(this.routePath!) / PIXELS_PER_METER;
        round.startPx = this._playerDistancePx();
      }
      if (round.shortestM && this.track.finishPoint && this.player) {
        const distM = this.track.getDistanceToFinish(this.player.x, this.player.y) / PIXELS_PER_METER;
        round.trend = nextTrend(round.trend ?? null, distM, this._deliveryRiddenM());
      }
      if (this.input.wasPressed('KeyH')) this._deliveryHelp();
    }
    this._deliverySyncHud();
  }

  /** The order as the riding screen's goal card (rideHud.ts): the address, one sentence, one help button. */
  _deliveryGoal(this: DeliveryHost & GameDeliveryRuntime, needleDeg: number | null): RideHudGoal | null {
    const round = this._delivery;
    const order = round?.phase === 'riding' ? round.current : null;
    if (!round || !order) return null;
    const step = stepAfter(round);
    const inBuurt = order.form === 'buurt' && !!order.buurt;
    return {
      kind: 'delivery',
      label: tr('delivery.deliverTo'),
      sign: { name: order.street, sub: inBuurt ? order.buurt : tr('delivery.cornerOf', { cross: order.cross }) },
      needleDeg,
      line: round.said || undefined,
      help: step ? { id: step, label: tr(`delivery.help.${step}`) } : null,
    };
  }

  /** The help strip in the overlay, while an order is being ridden. */
  _deliverySyncHud(this: DeliveryHost & GameDeliveryRuntime): void {
    const round = this._delivery;
    const riding = !rideHudOn() && !!round && round.phase === 'riding' && this.state === 4;
    let hud: DeliveryHudState | null = null;
    if (riding) {
      const step = nextHelp(round!.help);
      hud = {
        title: tr('delivery.help.title'),
        address: round!.current ? { label: tr('delivery.deliverTo'), line: addressLine(round!.current, say) } : undefined,
        trend: round!.trend ? { state: round!.trend.trend, label: tr(`delivery.trend.${round!.trend.trend}`) } : undefined,
        next: step ? { id: step, label: tr(`delivery.help.${step}`), cost: helpCost(step, round!.help) } : null,
        said: round!.said || (step ? '' : tr('delivery.help.spent')),
        compact: this.viewport.mode === 'compact',
      };
    }
    const key = hud ? JSON.stringify(hud) : '';
    if (key === this._deliveryHudKey) return;
    this._deliveryHudKey = key;
    this._overlay?.store.setDelivery?.(hud);
  }

  /** The next help step: which buurt (free the first time), ask the way (a warmth step), show me (cold). */
  _deliveryHelp(this: DeliveryHost & GameDeliveryRuntime, want?: HelpStep): void {
    const round = this._delivery;
    if (!round?.current || round.phase !== 'riding') return;
    const step = stepAfter(round);
    if (!step || (want && want !== step)) return;
    round.help = [...round.help, step];
    if (step === 'buurt') {
      round.said = tr('delivery.help.inBuurt', { buurt: round.current.buurt || '?' });
    } else if (step === 'ask') {
      round.said = tr('delivery.help.passerBy', { words: this._deliveryDirections() });
    } else {
      round.said = '';
      this._deliveryApplyAssist();
    }
  }

  /** "Ask the way": the next turns along the planned route from the rider, in words. */
  _deliveryDirections(this: DeliveryHost): string {
    const path = this._liveRoutePath || this.routePath || [];
    const player = this.player;
    if (!player || path.length < 2) return tr('delivery.dir.arrive');
    // From the path point nearest the rider to the door, every 8 m.
    let nearest = 0, best = Infinity;
    for (let i = 0; i < path.length; i++) {
      const d = Math.hypot(path[i].x - player.x, path[i].y - player.y);
      if (d < best) { best = d; nearest = i; }
    }
    const stepPx = 8 * PIXELS_PER_METER;
    const samples: RouteSample[] = [];
    for (let i = nearest; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      for (let s = 0; s < len; s += stepPx) {
        const x = a.x + (b.x - a.x) * (s / len), y = a.y + (b.y - a.y) * (s / len);
        const road = this.track.getNearestRoad(x, y, Math.atan2(b.y - a.y, b.x - a.x));
        samples.push({ x, y, name: (road && this.track.segments?.[road.segIdx]?.name) || '' });
      }
      if (samples.length > 400) break;
    }
    return sayDirections(directions(samples, 8), {
      left: name => tr('delivery.dir.left', { name }),
      right: name => tr('delivery.dir.right', { name }),
      straight: name => tr('delivery.dir.straight', { name }),
      then: tr('delivery.dir.then'),
      arrive: tr('delivery.dir.arrive'),
    });
  }

  /** Metres ridden on this order so far. */
  _deliveryRiddenM(this: DeliveryHost): number {
    const round = this._delivery;
    if (!round) return 0;
    return Math.max(0, (this._playerDistancePx() - round.startPx) / PIXELS_PER_METER);
  }

  /** The bag's warmth right now. */
  _deliveryWarmth(this: DeliveryHost & GameDeliveryRuntime): { warmth: Warmth; cool: number } {
    const round = this._delivery;
    const input = {
      riddenM: this._deliveryRiddenM(),
      shortestM: round?.shortestM || 0,
      askedWay: !!round?.help.includes('ask'),
      shownRoute: !!round?.help.includes('show'),
    };
    return { warmth: warmthOf(input), cool: coolness(input) };
  }

  /** The destination readout's right-hand text: the bag, not the distance. */
  _deliveryDistanceText(this: DeliveryHost & GameDeliveryRuntime): string | null {
    if (!this._delivery || this._delivery.phase !== 'riding') return null;
    return `${tr('delivery.bag')} ${tr(`delivery.warmth.${this._deliveryWarmth().warmth}`)}`;
  }

  /** The door is drawn only from 40 m: no beacon across the city. */
  _deliveryHidesDoor(this: DeliveryHost): boolean {
    const round = this._delivery;
    if (!round || round.phase !== 'riding' || !this.player || !this.track.finishPoint) return false;
    return this.track.getDistanceToFinish(this.player.x, this.player.y) / PIXELS_PER_METER > CUSTOMER_VISIBLE_M;
  }

  /** On-screen enamel signs on the corners near the rider: the cross street, pinned to the junction. */
  _renderDeliveryCornerSigns(this: DeliveryHost & GameDeliveryRuntime): void {
    const round = this._delivery;
    const corners = this._deliveryCorners;
    const loader = this.osmLoader;
    const player = this.player;
    if (!round || round.phase !== 'riding' || !corners?.length || !loader?.latLngToWorld || !player) return;
    const here = this._deliveryLatLng(player);
    if (!here) return;
    const road = this.track.getNearestRoad(player.x, player.y, player.angle);
    const current = (road && this.track.segments?.[road.segIdx]?.name) || '';
    const near = corners
      .map(corner => ({ corner, d: metresBetween(corner, here) }))
      .filter(entry => entry.d <= CORNER_SIGN_M)
      .sort((x, y) => x.d - y.d)
      .slice(0, MAX_CORNER_SIGNS);
    const ctx = this.ctx;
    const height = this.viewport.mode === 'compact' ? 18 : 22;
    for (const { corner } of near) {
      const world = loader.latLngToWorld(corner.lat, corner.lng);
      const at = this.camera.worldToScreen(world.x, world.y);
      if (!at || at.offView || at.x < -40 || at.y < -40 || at.x > CANVAS_W + 40 || at.y > CANVAS_H + 40) continue;
      const names = corner.a === current ? [corner.b] : corner.b === current ? [corner.a] : [corner.a, corner.b];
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

  _deliveryLatLng(this: DeliveryHost, p: Point): LatLngPoint | null {
    const loader = this.osmLoader;
    if (!loader || !Number.isFinite(loader._lastCenterLat) || !Number.isFinite(loader._lastCenterLng)) return null;
    const ll = worldToLatLng(p, { centerLat: loader._lastCenterLat!, centerLng: loader._lastCenterLng!, offsetX: loader._lastOffsetX ?? 0, offsetY: loader._lastOffsetY ?? 0 });
    return ll ? { lat: ll[0], lng: ll[1] } : null;
  }

  /** The ride's trail as [lat, lng] (the share trail, else the plan). */
  _deliveryLegTrail(this: DeliveryHost & GameDeliveryRuntime): Array<[number, number]> {
    const trail = this._shareTrail && this._shareTrail.owner === this.player ? this._shareTrail.points : [];
    const world = trail.length >= 2 ? [...trail] : [...(this.routePath ?? [])];
    return world.map(p => this._deliveryLatLng(p)).filter((p): p is LatLngPoint => !!p).map(p => [p.lat, p.lng] as [number, number]);
  }

  /** Arrival at a door: grade the order once, then the delivered or round card. */
  _deliveryArrive(this: DeliveryHost & GameDeliveryRuntime): void {
    const round = this._delivery;
    if (!round?.current || round.phase !== 'riding') return;
    const order = round.current;
    const riddenM = this._deliveryRiddenM();
    const help = { askedWay: round.help.includes('ask'), shownRoute: round.help.includes('show') };
    const warmth = warmthOf({ riddenM, shortestM: round.shortestM, ...help });
    const grade = gradeFor(warmth, help, assistFor(order));
    const result: OrderResult = { order, warmth, grade, riddenM, shortestM: round.shortestM, help: [...round.help] };
    round.results.push(result);
    round.last = result;
    round.trail.push(...this._deliveryLegTrail());
    round.from = { id: `delivery-door-${order.id}`, name: addressLine(order, say), lat: order.lat, lng: order.lng };
    round.current = null;
    round.phase = this._deliveryLeft().length ? 'delivered' : 'done';
    this._deliveryGrade(result);
    this._deliverySyncHud();
  }

  /** The order's street into the review store; the cross street that marked the door is seen. */
  _deliveryGrade(this: DeliveryHost, result: OrderResult): void {
    const recall = this.recall;
    const at = this.player;
    if (!recall || !at) return;
    const street = this._recallFeatureAt(result.order.street, at.x, at.y)
      ?? { name: result.order.street, type: 'street', cityId: this.cityId || 'amsterdam', center: [result.order.lat, result.order.lng] as [number, number] };
    if (result.grade === 'clean') recall.record?.(street, true, 8000);
    else if (result.grade === 'hard') recall.record?.(street, true, 8000, { helped: true });
    else recall.expose?.(street);
    const cross = this._recallFeatureAt(result.order.cross, at.x, at.y);
    if (cross) recall.expose?.(cross);
  }

  /** The finish screen in a round: the card for the order just delivered, or the round's. */
  _renderDeliveryFinish(this: DeliveryHost & GameDeliveryRuntime): void {
    const round = this._delivery;
    if (!round) return;
    if (round.phase === 'riding') this._deliveryArrive();
    this._deliveryShowCard();
  }

  /** Push the card for the round's phase to the overlay. */
  _deliveryShowCard(this: DeliveryHost & GameDeliveryRuntime): void {
    const round = this._delivery;
    const store = this._overlay?.store;
    if (!round || !store?.setArrival) return;
    const compact = this.viewport.mode === 'compact';
    const model = this._deliveryCardModel(compact);
    const key = `delivery|${JSON.stringify(model)}|${compact ? 'c' : ''}`;
    if (key !== this._arrivalKey) {
      this._arrivalKey = key;
      store.setArrival(model, compact);
    }
    this._syncArrivalBounds?.();
  }

  _deliveryCardModel(this: DeliveryHost & GameDeliveryRuntime, compact: boolean): ArrivalCardModel {
    const round = this._delivery!;
    // The nearest order first: it is the copper one, the obvious next door.
    const left = this._deliveryLeft().sort((x, y) => metresBetween(x, round.from) - metresBetween(y, round.from));
    const orderActions = (prefix: 'order' | 'next'): ArrivalAction[] => left.map((order, index) => ({
      id: `delivery:ride:${order.id}`,
      key: compact ? '' : String(index + 1),
      caption: prefix === 'next' ? tr('delivery.next', { address: addressLine(order, say) }) : addressLine(order, say),
      primary: index === 0,
    }));
    const endAction: ArrivalAction = { id: 'delivery:end', key: compact ? '' : 'E', caption: tr('delivery.end'), primary: false };
    const summary = roundSummary(round.results);
    const total = round.ticket.length;
    const emptyDetails = { ribbon: null, run: null, visit: null, knowledge: [], best: null, settings: '' };

    if (round.phase === 'ticket') {
      return {
        header: tr('delivery.ticket.header'),
        place: round.stand.name,
        fromTo: '',
        story: { kicker: tr('delivery.ticket.kicker'), text: tr('delivery.ticket.story', { stand: round.stand.name }), photoUrl: null },
        signs: [], moreSigns: 0, ink: null, numbers: '',
        actions: [...orderActions('order'), endAction],
        details: emptyDetails, stamp: null, variant: 'delivery',
      };
    }

    const numbers = [
      tr('delivery.numbers.of', { done: summary.delivered, total }),
      tr('delivery.numbers.hot', { count: summary.hot }),
    ];
    if (round.phase === 'done') {
      const strip = signStrip(summary.signs, compact ? 4 : 6);
      const streets = round.results.map(r => r.order.street).join(', ');
      return {
        header: tr('delivery.round.header'),
        place: tr('delivery.round.place', { hot: summary.hot, total }),
        fromTo: '',
        story: { kicker: tr('delivery.round.kicker'), text: tr('delivery.round.story', { stand: round.stand.name, streets }), photoUrl: null },
        signs: strip.signs, moreSigns: strip.more,
        ink: inkMap(round.trail.map(([lat, lng]) => ({ x: lng * Math.cos(lat * Math.PI / 180), y: -lat }))),
        numbers: [...numbers, tr('delivery.numbers.detour', { ratio: summary.detour.toFixed(1) })].join('  ·  '),
        actions: [
          { id: 'delivery:again', key: compact ? '' : 'Enter', caption: tr('delivery.again'), primary: true },
          { ...endAction },
        ],
        details: emptyDetails, stamp: null, variant: 'delivery',
      };
    }

    // An order delivered, with orders left.
    const last = round.last!;
    const helped = last.help.map(step => tr(`delivery.help.${step}`)).join(', ');
    const story = assistFor(last.order) === 'apprentice' ? tr('delivery.story.apprentice')
      : helped ? tr('delivery.story.helped', { steps: helped }) : tr('delivery.story.clean');
    const earned = last.grade === 'clean' || last.grade === 'hard' ? [last.order.street] : [];
    const legTrail = round.trail.slice(-400);
    return {
      header: tr(`delivery.delivered.${last.warmth}`),
      place: last.order.street,
      fromTo: addressLine(last.order, say),
      story: { kicker: tr('delivery.story.kicker'), text: story, photoUrl: null },
      signs: earned, moreSigns: 0,
      ink: inkMap(legTrail.map(([lat, lng]) => ({ x: lng * Math.cos(lat * Math.PI / 180), y: -lat }))),
      numbers: [...numbers, tr('delivery.numbers.detour', { ratio: (last.shortestM > 0 ? Math.max(1, last.riddenM / last.shortestM) : 1).toFixed(1) })].join('  ·  '),
      actions: [...orderActions('next'), endAction],
      details: emptyDetails, stamp: null, variant: 'delivery',
    };
  }

  /** A card button or key in a round. Returns false for ids that are not the round's. */
  _deliveryAction(this: DeliveryHost & GameDeliveryRuntime, id: string): boolean {
    const round = this._delivery;
    if (!round || !id.startsWith('delivery:')) return false;
    if (id === 'delivery:end') {
      this._deliveryStop();
      this._runFinishAction('route');
      return true;
    }
    if (id === 'delivery:again') {
      const near = round.from;
      void this._deliveryStart({ lat: near.lat, lng: near.lng });
      return true;
    }
    if (id.startsWith('delivery:ride:')) {
      this._deliveryRide(id.slice('delivery:ride:'.length));
      return true;
    }
    if (id.startsWith('delivery:help:')) {
      this._deliveryHelp(id.slice('delivery:help:'.length) as HelpStep);
      return true;
    }
    return false;
  }

  /** Keys on a round's card: Enter is the copper button, 1–4 pick an order, E ends the round. */
  _deliveryCardKeys(this: DeliveryHost & GameDeliveryRuntime): boolean {
    const round = this._delivery;
    if (!round || round.phase === 'riding') return false;
    const left = this._deliveryLeft().sort((x, y) => metresBetween(x, round.from) - metresBetween(y, round.from));
    if (this.input.wasPressed('Enter') || this.input.wasPressed('Space')) {
      if (round.phase === 'done') this._deliveryAction('delivery:again');
      else if (left[0]) this._deliveryRide(left[0].id);
      return true;
    }
    for (let i = 0; i < left.length; i++) {
      if (this.input.wasPressed(`Digit${i + 1}`)) { this._deliveryRide(left[i].id); return true; }
    }
    if (this.input.wasPressed('KeyE')) { this._deliveryAction('delivery:end'); return true; }
    return true;
  }
}

/** The next help step. An address given by its neighbourhood already answers "which buurt", so that one is skipped. */
function stepAfter(round: DeliveryRound): HelpStep | null {
  const told = rideHudOn() && round.current?.form === 'buurt' && !!round.current.buurt;
  return nextHelp(told ? [...round.help, 'buurt'] : round.help);
}

function pathLengthPx(path: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i++) total += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
  return total;
}

function helpCost(step: HelpStep, used: readonly HelpStep[]): string {
  if (step === 'buurt') return used.length ? tr('delivery.help.step') : tr('delivery.help.free');
  return step === 'ask' ? tr('delivery.help.step') : tr('delivery.help.cold');
}

/** For the Storybook and specs: the help steps in order. */
export const DELIVERY_HELP_STEPS = HELP_STEPS;

export function installDelivery(target: { prototype: object }): void {
  for (const name of Object.getOwnPropertyNames(GameDeliveryRuntime.prototype)) {
    if (name === 'constructor') continue;
    Object.defineProperty(target.prototype, name, Object.getOwnPropertyDescriptor(GameDeliveryRuntime.prototype, name)!);
  }
}
