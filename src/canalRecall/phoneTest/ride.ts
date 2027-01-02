/**
 * The phone test's ride (model.ts says what it is for). index.html loads this only with `?phoneTest=<ride>`, after the
 * game's own scripts and before the page's `load`, when the game starts: a Free Ride from the Westerkerk that steers
 * itself through the centre for a minute, then goes back to phone-test.html with the figures.
 */
import { metresPerDegreeLng } from '../osm/roadProjection.ts';
import { STREET_CRUISE_FRACTION } from '../streetFollow.ts';
import { type FrameLike, type HostLike, measureParts } from './parts.ts';
import { hitchRecorder } from '../engine/hitchRecorder.ts';
import { WEAR_FROM_S, Wear, cityText } from './wear.ts';
import { WHY_MAX, whyStalled } from './why.ts';
import { RideWatch } from './watch.ts';
import { Ballast, ballastAsked } from './ballast.ts';
import { BEAT_MS, type Beat, type Held, RIDE_S, HOUSES, type HousesLike, STATE_KEY, type TestState, type XY, atRiderSpeed, frameFigures, housesText, loadedCode, nearestBare, nextRide, parseState, rail, railAt, settleUnfinished, trailText, variantOf, withOutcome, type Outcome } from './model.ts';

/** Westermarkt, Leidseplein, Rembrandtplein, Waterlooplein, Nieuwmarkt, Centraal, Dam, Westermarkt: squares, canals and shopping streets. */
const WAYPOINTS: ReadonlyArray<readonly [lat: number, lng: number]> = [
  [52.37437, 4.88373], [52.36413, 4.88262], [52.36626, 4.8966], [52.36752, 4.9025], [52.37272, 4.90032], [52.37791, 4.8995], [52.37306, 4.89263], [52.37466, 4.88382],
];
/** `round=1`: round one block of canal houses at the Westermarkt, so that after the first round nothing new comes in (can the phone stay fast at all? 2 Jan 2027). */
const BLOCK: typeof WAYPOINTS = [WAYPOINTS[0], [52.37392, 4.88655], [52.37583, 4.88712], [52.37622, 4.88497], WAYPOINTS[0]];
const LOAD_LIMIT_S = 180;
/** The game's own drawing of the world after the start; then the ride sets off. */
const STAND_STILL_S = 3;
const RACING = 4, PX_PER_M = 3;

interface Loader { _lastCenterLat: number; _lastCenterLng: number; _lastOffsetX: number; _lastOffsetY: number; latLngToWorld(lat: number, lng: number): XY }
interface Player extends XY { angle: number; speed: number; vx: number; vy: number; maxSpeed?: number; update(dt: number): void; handleInput(): void }
interface GameLike {
  state: number; freeRide?: boolean; travelMode?: string; player: Player; osmLoader: Loader; viewMode?: string; camera?: { introOverview?: unknown; viewMode?: string; northUp?: boolean };
  track: { findRoute(a: XY, b: XY): XY[] };
  hud?: { drawStreetPad?: unknown; drawStick?: unknown; drawTouchHint?: unknown };
  _quizFreezesRide(): boolean;
  vectorMap?: { host?: HostLike & { on(event: string, fn: () => void): void }; _sharedFrame?: FrameLike; setDetailedBuildingsVisible?(on: boolean): void; fpsSpeedScale?(): number; _threeBuildings?: HousesLike; _ownGround?: { startup?: { finishedGround?: string } } };
}
declare const Game: { prototype: Record<string, unknown> };
type W = Window & { canalRecallGame?: GameLike; __canalPerf?: { snapshot?(): { dpr: number | null; tier: string | null }; rendererInfo?(): { geometries: number; textures: number } | null }; __canalRecallLoadSteps?: Array<[string, number]> };
const w = window as W;

const read = (): TestState | null => parseState(localStorage.getItem(STATE_KEY));
const write = (s: TestState) => localStorage.setItem(STATE_KEY, JSON.stringify(s));
const testPage = location.pathname.includes('/canal-drive/') ? 'phone-test.html' : 'phone-test';
const back = () => location.replace(new URL(testPage, location.href).href);

/** What the player has saved, put back when the ride ends: the test's streets, stops and settings are not theirs. */
const saved = new Map<string, string>();
function keepSaves(): void { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k !== STATE_KEY) saved.set(k, localStorage.getItem(k) ?? ''); } }
function restoreSaves(): void {
  for (const k of Object.keys(localStorage)) if (k !== STATE_KEY && !saved.has(k)) localStorage.removeItem(k);
  for (const [k, v] of saved) if (localStorage.getItem(k) !== v) localStorage.setItem(k, v);
}

function run(state: TestState, variant: string): void {
  keepSaves();
  const t0 = performance.now(), clock = () => performance.now();
  let phase: Beat['phase'] = 'loading', over = false, gone = false, setOff = 0, startedAt = 0, hidden = document.hidden;
  const held: Held[] = [], code = () => loadedCode(document.scripts) || undefined;
  const extra = ballastAsked(location.search), ballast = extra && new Ballast(extra);
  if (ballast) (w as { __phoneTestBallast?: Ballast }).__phoneTestBallast = ballast; // kept until the page goes
  const beat = () => {
    if (over || gone) return;
    const steps = w.__canalRecallLoadSteps ?? [], step = steps.at(-1)?.[0], map = w.canalRecallGame?.vectorMap, gl = w.__canalPerf?.rendererInfo?.();
    held.push({ s: Math.round(clock() / 1000), blocks: map?._threeBuildings?.chunks?.size, shapes: gl?.geometries, pictures: gl?.textures });
    const trail = trailText(map?._ownGround?.startup?.finishedGround, steps, held);
    state = { ...state, beat: { at: Date.now(), phase, step, s: Math.round((clock() - (phase === 'loading' ? 0 : setOff)) / 1000), trail, code: code() }, left: document.hidden || undefined };
    write(state);
  };
  const finish = (o: Outcome) => { if (over) return; over = true; clearInterval(timer); restoreSaves(); write(withOutcome(state, { ...o, code: code() })); back(); };
  const timer = setInterval(() => {
    beat();
    if (phase === 'loading') ballast?.add(100_000);
    if (phase === 'loading' && clock() - t0 > LOAD_LIMIT_S * 1000) finish({ variant, kind: 'failed', why: `not ready after ${LOAD_LIMIT_S} s (${state.beat?.step ?? 'no step'})` });
    if (phase === 'loading' && w.canalRecallGame) tryStart(w.canalRecallGame);
  }, BEAT_MS);
  beat();
  addEventListener('pagehide', () => { if (!over) { restoreSaves(); gone = true; write({ ...state, left: true }); } });
  addEventListener('pageshow', () => { gone = false; });
  // Another app or a locked screen stops the frames: the figures would be wrong, not slow, and a page the phone drops then did not crash.
  document.addEventListener('visibilitychange', () => { if (document.hidden) hidden = true; beat(); });
  document.addEventListener('webglcontextlost', () => finish({ variant, kind: 'crashed', phase, s: state.beat?.s ?? 0, step: 'the graphics were taken away' }), true);

  // The welcome cards of a first visit would cover half of the screen for the whole ride.
  (window as Window & { __canalRecallOnboarding?: boolean }).__canalRecallOnboarding = false;
  // One start for every ride, whatever the rider's location or the last start was; the ride page asks for no location.
  Game.prototype._freeRideStart = async () => ({ id: 'phone-test', name: 'Westerkerk', lat: WAYPOINTS[0][0], lng: WAYPOINTS[0][1] });
  const say = banner();
  keepAwake(() => say('Speed test'));

  function tryStart(g: GameLike): void {
    if (g.state !== RACING || !g.freeRide || !g.player || g.camera?.introOverview) return;
    // A phone that never opened the game started on the boat, and the canals say nothing about the shopping streets (2026-12-25).
    if (g.travelMode !== 'car') { finish({ variant, kind: 'failed', why: `started on the ${g.travelMode ?? 'wrong vehicle'}, not the bike` }); return; }
    // The rider's eyes need the 3D view; a player who rides with the flat map keeps that choice.
    const flags = new URLSearchParams(location.search);
    const askedRideS = Number(flags.get('rideS'));
    const targetRideS = Number.isFinite(askedRideS) && askedRideS > 0 ? askedRideS : (variantOf(variant)?.rideS ?? RIDE_S);
    const loopRail = Number.isFinite(askedRideS) && askedRideS > 0;
    if (flags.get('view') === 'north' && g.camera) { g.viewMode = g.camera.viewMode = 'north'; g.camera.northUp = true; }
    if (flags.has('cam') && g.camera && g.viewMode !== 'chase') { g.viewMode = g.camera.viewMode = 'chase'; g.camera.northUp = false; g.vectorMap?.setDetailedBuildingsVisible?.(true); }
    ballast?.finish();
    phase = 'riding'; startedAt = clock();
    const loadS = Math.round((startedAt) / 100) / 10;
    setOff = startedAt + STAND_STILL_S * 1000;
    const l = g.osmLoader, p = g.player;
    const frame = () => [l._lastCenterLat, l._lastCenterLng, l._lastOffsetX, l._lastOffsetY] as const;
    // The road loader may move its world's centre under way, so the rail is kept in degrees.
    const degrees = (q: XY): [number, number] => { const [lat, lng, ox, oy] = frame(); return [lat - (q.y - oy) / (111320 * PX_PER_M), lng + (q.x - ox) / (metresPerDegreeLng(lat) * PX_PER_M)]; };
    const ends = [{ x: p.x, y: p.y }, ...(flags.get('round') === '1' ? BLOCK : WAYPOINTS).slice(1).map(([lat, lng]) => l.latLngToWorld(lat, lng))];
    const path: XY[] = [];
    for (let i = 0; i + 1 < ends.length; i++) { const leg = g.track.findRoute(ends[i], ends[i + 1]); path.push(...(leg.length > 1 ? leg : [ends[i], ends[i + 1]])); }
    const line = path.map(degrees);
    let built = '', r = rail(path);
    const cruise = (p.maxSpeed || 260) * (atRiderSpeed(variant) ? STREET_CRUISE_FRACTION : 1);
    // Through the rider's eyes the bike is slower (engine/fpsCamera.ts): 40 m/s, not the 73 these rides had until 31 Dec 2026.
    const speedNow = () => cruise * (atRiderSpeed(variant) ? g.vectorMap?.fpsSpeedScale?.() ?? 1 : 1);
    let along = 0, last = 0, measuring = false;
    g._quizFreezesRide = () => false;
    p.handleInput = () => {};
    // It steers itself, so the steering buttons would only cover the street.
    if (g.hud) g.hud.drawStreetPad = g.hud.drawStick = g.hud.drawTouchHint = () => {};
    p.update = function (this: Player) {
      const now = clock(), key = frame().join(), v = speedNow();
      if (key !== built) { r = rail(line.map(([lat, lng]) => l.latLngToWorld(lat, lng))); built = key; }
      // By the clock, not by the game's step (it holds back after a slow frame): every ride passes the same places in the same time.
      if (now >= setOff && !measuring) along += v * Math.min(0.5, last ? (now - last) / 1000 : 0);
      last = now;
      // Closed-loop soak (?rideS=300): wrap around the Westermarkt -> Westermarkt ring until targetRideS elapses.
      const total = r.cum[r.cum.length - 1] ?? 0;
      if (loopRail && total > 0 && along >= total && now - setOff < targetRideS * 1000) along %= total;
      const at = railAt(r, along);
      let d = at.angle - this.angle; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.x = at.x; this.y = at.y; this.angle += d * 0.1;
      const moving = now >= setOff && !at.done && !measuring ? v : 0;
      this.speed = moving; this.vx = Math.cos(this.angle) * moving; this.vy = Math.sin(this.angle) * moving;
      if (at.done) end();
    };
    // From before it sets off, so that a program first drawn on the ride is told from those of the start.
    const watch = new RideWatch();
    watch.start(g.vectorMap?.host?.renderer?.getContext());
    const city = () => cityText(g.vectorMap?._threeBuildings?.chunks, g.vectorMap?._sharedFrame?.renderer?.info?.render?.triangles);
    const wear = targetRideS >= WEAR_FROM_S ? new Wear(setOff) : null;
    const intervals: number[] = [], houses = HOUSES.some(v => v.id === variant) || flags.has('finishedHouses') ? [] as (number | null)[] : null;
    const look = houses && setInterval(() => { const map = g.vectorMap?._threeBuildings; if (over) clearInterval(look!); else if (map && clock() >= setOff) houses.push(nearestBare(degrees(p), map)); }, 1000);
    let prev = 0;
    const snap = () => { try { return w.__canalPerf?.snapshot?.() ?? null; } catch { return null; } };
    const first = snap();
    const drawn = () => {
      const now = clock();
      if (now < setOff || measuring) return;
      if (prev) { intervals.push(now - prev); watch.drawn(now, now - prev); wear?.drawn(now, now - prev, hitchRecorder() ?? undefined, city); } else watch.calls.take(now);
      prev = now;
      if (now - setOff > targetRideS * 1000) end();
    };
    const host = g.vectorMap?.host;
    if (host) host.on('render', drawn);
    else { const tick = () => { drawn(); if (!over) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
    const end = () => {
      if (over) return;
      if (hidden) { finish({ variant, kind: 'interrupted' }); return; }
      const s = snap(), seconds = Math.max(1, (clock() - setOff) / 1000);
      const done = (why?: string) => finish(hidden ? { variant, kind: 'interrupted' } : { variant, kind: 'done', figures: { loadS, ...frameFigures(intervals), dprStart: first?.dpr ?? null, dprEnd: s?.dpr ?? null, tier: s?.tier ?? null, ...(why && { why }), ...(!variantOf(variant)?.parts && { each: watch.text(setOff) || 'no hitch' }) } });
      const world = g.vectorMap;
      if (!variantOf(variant)?.parts || !world?.host || !world._sharedFrame) { const why = whyStalled(seconds, setOff, watch.cleanUpText(setOff)); done([wear?.text(), houses && housesText(houses, world?._threeBuildings?.finishedHouses, flags.get('finishedHouses') === 'all'), why].filter(Boolean).join(' | ').slice(0, WHY_MAX) || undefined); return; }
      if (measuring) return;
      measuring = true;
      say('Speed test: standing still to measure');
      measureParts(world.host, world._sharedFrame).then(t => done(t.slice(0, WHY_MAX)), e => done(`not measured: ${String(e).slice(0, 120)}`));
    };
  }
}

/** Phones lock their screen after half a minute without a touch. Safari lets a page prevent that only after a tap on it. */
function keepAwake(held: () => void): void {
  const ask = () => { void navigator.wakeLock?.request('screen').then(held, () => { /* asks again on the next tap */ }); };
  ask();
  for (const type of ['touchend', 'pointerup']) addEventListener(type, ask, { passive: true, capture: true });
}

function banner(): (text: string) => void {
  const el = document.createElement('div');
  el.id = 'phone-test-banner';
  el.textContent = 'Speed test. Tap to keep the screen on';
  el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(20px + env(safe-area-inset-bottom));z-index:10000;white-space:nowrap;padding:3px 9px;border-radius:8px;'
    + 'background:#123f6b;color:#fff;font:600 12px/1.3 system-ui,sans-serif;text-align:center;pointer-events:none';
  document.body.appendChild(el);
  return text => { el.textContent = text; };
}

const asked = new URLSearchParams(location.search).get('phoneTest');
const found = read();
if (!found) back();
else {
  // This address again with a ride under way: the browser reloaded a page that died.
  const state = settleUnfinished(found), ride = nextRide(state);
  write(state);
  if (state.results.length !== found.results.length || ride !== asked) back();
  else if (ride) {
    // Safari opens the address of a page that died again by itself, and gives up on the tab when that dies too (David's
    // iPhone, 2026-12-26). Under the test page's name it opens the test page, which counts the crash. The flags stay readable.
    history.replaceState(null, '', testPage + location.search);
    run(state, ride);
  }
}
