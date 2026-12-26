/**
 * The front door a delivery ends at (David, 2026-12-26, on a better ending for deliveries: "sure try it"): someone
 * opens it, takes the oliebollen and says a line about the street. Pure: which wall gets the door, the shapes of the
 * door and the hall behind it, and where everything is at each moment. engine/deliveryLayer.ts draws it,
 * game/deliveryRuntime.ts says when.
 *
 * The city's houses are solid and their own doors are part of their fronts, so the door is a front of its own, set a
 * hand's breadth proud of the wall. The hall is really behind it: engine/throughDoor.ts shows it through the opening.
 *
 * Local frame as kit.ts: x right, +y out of the wall toward the street, z up, the wall at y = 0.
 */
import { Soup } from '../markets/stallKit';
import type { SceneMesh } from './kit';

export interface Vec { x: number; y: number }
/** One straight piece of a building's outer wall. */
export interface Wall { a: Vec; b: Vec }

/** The opening, its frame, the step before it, and how far the frame stands off the wall. */
export const DOOR = { width: 1.04, height: 2.24, fanlight: 0.5, frame: 0.15, proud: 0.12, hall: 2.2, step: 0.13 } as const;
/** Width of wall the whole front takes. */
export const DOOR_FRONT_M = DOOR.width + 2 * DOOR.frame + 0.2;
/** Where the person stands, out from the wall. */
export const DOORSTEP_M = 1.0;

export interface DoorPick {
  /** On the drawn front, which a sill or a plinth can push out from the surveyed wall. */
  at: Vec;
  /** Unit vector out of the wall. */
  out: Vec;
}

export interface DoorSearch {
  walls: readonly Wall[];
  /** Where the bike will stand, and the way it faces (unit). */
  rider: Vec;
  facing: Vec;
  /** Whether someone can stand here (dry, off the road, outside every building). */
  free(at: Vec): boolean;
  /** Whether the rider sees `at` from where the bike stands: no building between. */
  clear(from: Vec, at: Vec): boolean;
  /** The street a house at `at` belongs to is the one on the ticket. */
  onStreet?(at: Vec): boolean;
  /**
   * What is really drawn there: how far the front stands out from the wall, at points over the door's size (null where
   * no wall shows). Missing: the wall is taken as surveyed.
   */
  front?(at: Vec, out: Vec): readonly (number | null)[];
  /** Whether nothing in the street (a lamp post, a parasol) stands between the bike and someone at `at`. */
  seen?(at: Vec): boolean;
}

/** A front this uneven has steps, a fence or a stall before it; one this far off is another building. */
const UNEVEN_M = 0.5, OFF_M = 0.9;

/** How far out the door must stand to clear everything seen; null when the front will not take one. */
export function frontOffset(points: readonly (number | null)[]): number | null {
  const hits = points.filter((v): v is number => v !== null);
  if (hits.length < points.length * 0.9) return null;
  const most = Math.max(...hits), least = Math.min(...hits);
  return most - least > UNEVEN_M || Math.abs(most) > OFF_M ? null : most;
}
/** Fronts tried before giving up. */
const TRIES = 60;

/** Nearest and farthest a door may be from the bike, metres, and how far the rider's head may turn to it. */
export const DOOR_REACH_M = [3, 15] as const;
const LIKED_M = 6.5;
const HEAD_TURN = Math.PI * 0.42;

/**
 * The wall place that reads best as "that is the door": near, facing the bike, not far off the way it looks, on the
 * ticket's street. Null when no wall here will do (a quay, a park, a wide square). Lengths in metres.
 */
export function pickDoor({ walls, rider, facing, free, clear, onStreet, front, seen }: DoorSearch): DoorPick | null {
  const found: Array<{ cost: number; pick: DoorPick }> = [];
  for (const { a, b } of walls) {
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len < DOOR_FRONT_M + 0.6) continue;
    const u = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
    // The street side is the side the bike is on; `free` turns down the inside of a house.
    const side = (rider.x - a.x) * -u.y + (rider.y - a.y) * u.x > 0 ? 1 : -1;
    const out = { x: -u.y * side, y: u.x * side };
    const margin = DOOR_FRONT_M / 2 + 0.3, steps = Math.max(1, Math.round((len - 2 * margin) / 0.7));
    for (let i = 0; i <= steps; i++) {
      const t = len - 2 * margin <= 0 ? len / 2 : margin + (len - 2 * margin) * i / steps;
      const at = { x: a.x + u.x * t, y: a.y + u.y * t };
      const to = { x: at.x - rider.x, y: at.y - rider.y }, d = Math.hypot(to.x, to.y);
      if (d < DOOR_REACH_M[0] || d > DOOR_REACH_M[1]) continue;
      const square = -(to.x * out.x + to.y * out.y) / d;
      const turn = Math.acos(Math.max(-1, Math.min(1, (to.x * facing.x + to.y * facing.y) / d)));
      if (square < 0.42 || turn > HEAD_TURN) continue;
      found.push({ cost: Math.abs(d - LIKED_M) / 5 + (1 - square) * 1.6 + turn * 0.7 + (onStreet && !onStreet(at) ? 0.8 : 0), pick: { at, out } });
    }
  }
  found.sort((p, q) => p.cost - q.cost);
  // The free-standing tests look at the city: only on the best few.
  let tries = 0, second: DoorPick | null = null;
  for (const { pick } of found.slice(0, 80)) {
    const { at, out } = pick, across = { x: -out.y, y: out.x };
    const stand = (along: number, off: number) => ({ x: at.x + across.x * along + out.x * off, y: at.y + across.y * along + out.y * off });
    if (![[0, DOORSTEP_M], [-DOOR_FRONT_M / 2, 0.45], [DOOR_FRONT_M / 2, 0.45], [0, 0.45]].every(([s, o]) => free(stand(s, o)))) continue;
    if (!clear(rider, stand(0, 0.5))) continue;
    if (front && ++tries > TRIES) break;
    const off = front ? frontOffset(front(at, out)) : 0;
    if (off === null) continue;
    const door = { at: { x: at.x + out.x * off, y: at.y + out.y * off }, out };
    if (!seen || seen({ x: door.at.x + out.x * DOORSTEP_M, y: door.at.y + out.y * DOORSTEP_M })) return door;
    second ??= door;
  }
  return second;
}

/** The customer comes this close to the bike: past the crate, and near enough to see their face. */
const MEET_M = 3.4;
/** They come a little to the street side of the straight line, radians, so that the open door shows beside them. */
const ASIDE = 0.26;
/** Where they meet the bike, coming from `home` (the step, whose wall faces `out`, or a place on the pavement). Metres. */
export function meetPlace(bike: Vec, home: Vec, out: Vec | null): Vec {
  const to = { x: home.x - bike.x, y: home.y - bike.y }, d = Math.hypot(to.x, to.y);
  if (d <= MEET_M) return home;
  const u = { x: to.x / d, y: to.y / d }, side = out && -u.y * out.x + u.x * out.y < 0 ? -1 : 1, a = out ? ASIDE * side : 0;
  return { x: bike.x + (u.x * Math.cos(a) - u.y * Math.sin(a)) * MEET_M, y: bike.y + (u.x * Math.sin(a) + u.y * Math.cos(a)) * MEET_M };
}

/** What the scene is doing: shut until the rider is near, then someone comes out and walks up, takes the bag, and goes back in. */
export type DoorStage = 'shut' | 'open' | 'took' | 'bye';

export interface DoorPose {
  /** Radians the leaf has swung in. */
  leaf: number;
  /** Metres along their way: out of the hall (below 0), over the step (up to DOORSTEP_M), then to the bike. Null while nobody is to be seen. */
  along: number | null;
  /** Rise of a step, metres. */
  bob: number;
  /** Which way they face: along their walk, or the bike. */
  face: 'way' | 'bike' | 'home';
  /** The raised arm: 0 straight up in greeting, 1 reaching forward for the bag. Null hangs down. */
  reach: number | null;
  /** The bag on its way from the bike to the hand, 0 to 1; null when there is none. */
  bag: number | null;
}

const ease = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const OPEN_ANGLE = 1.75, INSIDE = -1.25;
/** Metres a second: out of the door and up to the bike, once the bike already stands there, and home again. */
const WALK = 1.9, HURRY = 3.4, HOME = 2;
/** A moment on the step, waving, before they walk up. */
const GREETING_S = 0.9;
/** Seconds from the bag leaving the bike to it being in the hand. */
export const BAG_SECONDS = 1.1;

/** One customer, from behind the door to back behind it. Times in seconds; `far` is the walk from the step to the bike. */
export class CustomerWalk {
  stage: DoorStage;
  private at = 0; private last = 0;
  private along: number;
  private greeted: number | null = null;
  private tookAt: number | null = null;
  private homeAt: number | null = null;
  constructor(private readonly door: boolean, private far: number, now = 0) {
    this.stage = door ? 'shut' : 'open';
    this.along = door ? INSIDE : 0;
    this.at = this.last = now;
  }
  /** Where the walk up ends. Without a door it starts on the pavement, at 0. */
  private get end(): number { return (this.door ? DOORSTEP_M : 0) + this.far; }
  act(stage: DoorStage, now: number): void { this.stage = stage; this.at = now; }
  /** Outside, a new way to walk: `far` metres long, `done` of them behind them already. */
  aim(far: number, done: number): void { this.far = far; this.along = this.end - far + done; }
  get outside(): boolean { return this.along >= this.end - this.far; }

  pose(now: number): DoorPose {
    // A tab that slept does not throw them down the street.
    const dt = Math.max(0, Math.min(0.1, now - this.last)), s = now - this.at;
    this.last = now;
    const from = this.along;
    const go = (to: number, speed: number) => { const d = to - this.along; this.along += Math.sign(d) * Math.min(Math.abs(d), speed * dt); };
    let leaf = this.door ? OPEN_ANGLE : 0;
    if (this.stage === 'shut') return { leaf: 0, along: null, bob: 0, face: 'way', reach: null, bag: null };
    if (this.stage === 'open') {
      if (this.door) leaf *= ease(s / 0.8);
      if (this.door && this.along < DOORSTEP_M) { if (s > 0.45) go(DOORSTEP_M, WALK); }
      else { this.greeted ??= now; if (now - this.greeted > GREETING_S) go(this.end, WALK); }
    } else if (this.stage === 'took') {
      go(this.end, HURRY);
      if (this.along >= this.end) this.tookAt ??= now;
    } else if (this.door) {
      if (s > 0.35) go(INSIDE, HOME);
      if (this.along <= INSIDE + 0.05) this.homeAt ??= now;
      if (this.homeAt !== null) leaf *= 1 - ease((now - this.homeAt) / 0.7);
    }
    const walking = Math.abs(this.along - from) > 1e-6, bob = walking ? Math.abs(Math.sin(this.along * Math.PI / 0.72)) * 0.035 : 0;
    const bag = this.tookAt === null ? null : ease((now - this.tookAt - 0.2) / (BAG_SECONDS - 0.2));
    const home = this.door && this.stage === 'bye';
    return {
      leaf, bob, bag: this.homeAt !== null ? null : bag, along: this.homeAt !== null || (this.stage === 'open' && this.door && s < 0.3) ? null : this.along,
      face: home ? 'home' : walking ? 'way' : 'bike',
      reach: bag !== null ? ease((now - this.tookAt!) / 0.35) : walking && this.along < DOORSTEP_M && this.door ? null : 0,
    };
  }
}

/** Door colours of the old town: Amsterdam green, near black, dark blue, oxblood. */
const LEAVES = ['#24503c', '#25282b', '#27456b', '#6e2a2a'] as const;
const FRAME = '#f1ece0', STONE = '#8f8d86', BRASS = '#d9b04a';

const done = (s: Soup): SceneMesh => ({ positions: Float32Array.from(s.p), colours: Float32Array.from(s.c), triangles: s.p.length / 9 });

export interface DoorModel { front: SceneMesh; leaf: SceneMesh; hall: SceneMesh }

/** The fixed front, the leaf (hinge at its local origin, swinging about z) and the hall, which lights itself. */
export function doorModel(look: number): DoorModel {
  const { width, height, fanlight, frame, proud, hall: deep, step } = DOOR, w = width / 2, colour = LEAVES[look % LEAVES.length];
  const top = step + height, lid = top + 0.09 + fanlight;
  const front = new Soup(), leaf = new Soup(), hall = new Soup();
  // Behind the frame it runs back to wherever the wall is.
  const back = -UNEVEN_M;
  // Posts and head, a cornice over them, and the bar between door and fanlight.
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -w - frame : w;
    front.box(x0, back, 0, x0 + frame, proud, lid, FRAME, true, true);
    front.box(x0 - 0.02, 0, 0, x0 + frame + 0.02, proud + 0.03, step + 0.22, STONE, true, true);
  }
  front.box(-w - frame, back, lid, w + frame, proud, lid + 0.16, FRAME, true, true);
  front.box(-w - frame - 0.1, 0, lid + 0.16, w + frame + 0.1, proud + 0.12, lid + 0.24, FRAME, true, true);
  front.box(-w, 0.03, top, w, proud - 0.02, top + 0.09, FRAME, true, true);
  // The fanlight's glazing bars, a sunburst.
  for (const k of [-0.32, 0, 0.32]) front.box(k * width - 0.014, 0.06, top + 0.09, k * width + 0.014, 0.1, lid, FRAME, true, true);
  // Doorstep.
  front.box(-w - frame - 0.05, 0, 0, w + frame + 0.05, proud + 0.3, step, STONE, true, false);

  // The leaf: hinged on the left (seen from the street), four panels, letterbox and knob.
  const T = 0.05, L = width - 0.02;
  leaf.box(0, -T, 0, L, 0, height - 0.01, colour, true, true);
  const lighter = shade(colour, 1.22), darker = shade(colour, 0.72);
  for (const [z0, z1] of [[0.16, 0.86], [1.12, 2.06]]) for (const x of [0.12, L / 2 + 0.05]) {
    const x1 = x + L / 2 - 0.17;
    for (const y of [0, -T]) {
      const o = y === 0 ? 1 : -1;
      leaf.box(x, y - 0.006, z0, x1, y + 0.006, z1, darker, true, true);
      leaf.box(x + 0.035, Math.min(y, y + o * 0.014), z0 + 0.035, x1 - 0.035, Math.max(y, y + o * 0.014), z1 - 0.035, lighter, true, true);
    }
  }
  leaf.box(L / 2 - 0.13, -0.002, 0.95, L / 2 + 0.13, 0.016, 1.02, BRASS, true, true);
  for (const y of [0.0, -T - 0.05]) leaf.box(L - 0.11, y, 0.98, L - 0.05, y + 0.05, 1.04, BRASS, true, true);

  // The hall: a warm wall each side, a tiled floor, a stair going up, coats on hooks and a lamp.
  const x0 = -w - 0.22, x1 = w + 0.22, y0 = -deep, z0 = step, z1 = lid + 0.05, WALL = ['#f0d6a2', '#e6c58b', '#d3a968'];
  hall.quad2([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], WALL[1]);
  hall.quad2([x0, 0, z0], [x0, y0, z0], [x0, y0, z1], [x0, 0, z1], WALL[2]);
  hall.quad2([x1, 0, z0], [x1, y0, z0], [x1, y0, z1], [x1, 0, z1], WALL[0]);
  hall.quad2([x0, 0, z1], [x1, 0, z1], [x1, y0, z1], [x0, y0, z1], '#f7e7c4');
  const n = 5, tx = (x1 - x0) / n, rows = Math.round(deep / tx);
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
    const a = x0 + i * tx, y = -j * deep / rows, yb = y - deep / rows;
    hall.quad2([a, y, z0], [a + tx, y, z0], [a + tx, yb, z0], [a, yb, z0], (i + j) % 2 ? '#4b443c' : '#e8dcc3');
  }
  for (let i = 0; i < 9; i++) {
    const y = -deep + 1.0 - i * 0.1, z = z0 + 0.2 * (i + 1);
    hall.box(0.12, y0 + 0.01, z - 0.2, x1 - 0.01, y, z, i % 2 ? '#a8683a' : '#95582f', true, false, '#c07d48');
  }
  for (const [k, hex] of [[0, '#7a3b52'], [1, '#35506b'], [2, '#5c6b3e']] as const) hall.box(-0.6 + k * 0.2, y0 + 0.01, 1.05 + step, -0.46 + k * 0.2, y0 + 0.13, 1.72 + step, hex, true, true);
  hall.box(-0.66, y0 + 0.005, 1.74 + step, 0.02, y0 + 0.05, 1.8 + step, '#6b4527', true, true);
  hall.box(-0.12, -1.0, z1 - 0.3, 0.12, -0.76, z1 - 0.06, '#fff6d8', true, true);
  return { front: done(front), leaf: done(leaf), hall: done(hall) };
}

/** A paper bag of oliebollen with its top folded over, standing on its own origin. */
export function bagModel(): SceneMesh {
  const s = new Soup();
  s.box(-0.1, -0.06, 0, 0.1, 0.06, 0.25, '#e9dcc0', true, true);
  s.box(-0.1, -0.067, 0.2, 0.1, 0.067, 0.27, '#d8c7a3', true, true);
  s.box(-0.06, 0.058, 0.06, 0.06, 0.064, 0.16, '#b8322a', true, true);
  return done(s);
}

function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map(v => Math.min(255, Math.round(v * k)).toString(16).padStart(2, '0')).join('')}`;
}
