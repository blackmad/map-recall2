/**
 * The film's rider, in the page: the game's own bike and physics, with the keyboard replaced by something that steers
 * along a path (or the game's planned route) at a set speed. Nothing else about the ride is changed, except that
 * places of war and mourning never get a card in a cheerful film.
 */
export interface RiderOptions { path: [number, number][] | null; speedKmh: number; boat: boolean; quiet: boolean; hud: boolean }

export function installRider(o: RiderOptions): void {
  const w = window as any, g = w.canalRecallGame, p = g.player, ppm = (0, eval)('PIXELS_PER_METER') as number;
  const SOMBRE = /holocaust|genocide|oorlog|\bwar\b|resistance|memorial|monument|gedenk|anne frank|joods|jewish|slavery|slavernij/i;
  const world = ([lat, lng]: [number, number]): { x: number; y: number } => g.osmLoader.latLngToWorld(lat, lng);
  const route = (): { x: number; y: number }[] => (o.path ? o.path.map(world) : g.routePath ?? []);
  const rider = { on: false, held: false, index: 0, go() { this.on = true; }, state: () => ({ question: g.quizPromptName || '', choices: g._choiceOrder || [], kmh: (p.speed / ppm) * 3.6, state: g.state }) };
  w.__rider = rider;

  const wrap = (name: string): void => { const real = g[name]; if (typeof real === 'function') g[name] = function (...a: unknown[]) { if (rider.held) return undefined; return real.apply(this, a); }; };
  wrap('_update'); wrap('_tickFixed');

  // A film without cards still gets asked: answered at once, or the bike stands still behind a blue line nobody explains.
  if (!o.hud) { const tick = g._tickFixed; g._tickFixed = function (...a: unknown[]) { const r = tick.apply(this, a); if (g.quizPromptName) g._submitCanalAnswer(g.quizPromptName); return r; }; }

  if (o.path) {
    if (o.boat) g.travelMode = 'boat';
    const [a, b] = route();
    Object.assign(p, { x: a.x, y: a.y, angle: Math.atan2(b.y - a.y, b.x - a.x), speed: 0, vx: 0, vy: 0 });
    g.camera.resetForRide?.(p);
  }
  p.handleInput = function () {
    // A phone's street-following waits for a tap and picks its own way: the film steers instead.
    p._streetButtons = null; p._streetCommand = null; p._headingTarget = null; p._cruiseFraction = null;
    const line = route(), top = (o.speedKmh / 3.6) * ppm;
    if (!rider.on || line.length < 2) { p.throttle = 0; p.steerInput = 0; return; }
    let best = Infinity, along = 0;
    for (let i = Math.max(0, rider.index - 2); i < Math.min(line.length - 1, rider.index + 40); i++) {
      const a = line[i], b = line[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const u = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (len * len)));
      const d = Math.hypot(a.x + (b.x - a.x) * u - p.x, a.y + (b.y - a.y) * u - p.y);
      if (d < best) { best = d; rider.index = i; along = u * len; }
    }
    let aim = line[line.length - 1], left = 7 * ppm + along;
    for (let i = rider.index; i < line.length - 1; i++) {
      const a = line[i], b = line[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y);
      if (left <= len) { aim = { x: a.x + ((b.x - a.x) * left) / (len || 1), y: a.y + ((b.y - a.y) * left) / (len || 1) }; break; }
      left -= len;
    }
    let turn = Math.atan2(aim.y - p.y, aim.x - p.x) - p.angle;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const want = Math.abs(turn) > 0.6 ? top * 0.5 : top;
    p.throttle = p.speed < want ? 1 : 0;
    p.brake = p.speed > want * 1.25 ? 0.4 : 0;
    p.steerInput = Math.max(-1, Math.min(1, turn * 2.2));
    p.handbrake = false;
  };

  const show = g._showLandmarkNotice?.bind(g);
  if (show) g._showLandmarkNotice = (notice: { name?: string; detail?: string } | null, ...rest: unknown[]) => (o.quiet || SOMBRE.test(`${notice?.name ?? ''} ${notice?.detail ?? ''}`) ? undefined : show(notice, ...rest));
  if (o.quiet) Object.defineProperty(g, '_neighborhoodNotice', { get: () => null, set: () => {}, configurable: true });
}
