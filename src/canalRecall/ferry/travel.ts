import { BERTH_RADIUS, connectedTerminals, type FerryLink, type Point, type Segment, type Terminal, type VesselKind } from './network';
import { meanAngle, nearCluster, nearestBerth, onPierEdge, PIER_EDGE_WATER_AHEAD, pierClusters, pierEdge } from './pierEdge';
import { createFerryHandover, HANDOVER_REACH, handoverCameraDuration, handoverHolds, landingHoldsBoarding, rollOffSpeed, type FerryHandoverState, type FerryLanding } from './handover';
import { deckPoint, pathLength, rampPath } from './deck';
import { berthedPose, berthVessel, updateWaitingVessels, vesselAtHand, WAIT_REACH, type BerthedVessel, type VesselPose, type WaitingVessel } from './vesselScene';
import { landingHeading } from './landingHeading';

/**
 * Boarding, sailing and docking for the cycling IJ ferries. Cycling stays the
 * selected trip mode; only the vehicle changes at a pier. The legacy game loop
 * reaches this through the small `CanalRecallFerryTravel` adapter.
 *
 * Distances are game pixels (3 px per metre).
 */

/** The rider must reach the end of the terminal access (its half-width, 18 px = 6 m), not merely the ramp. */
export const BOARD_RADIUS = 18;
/**
 * GTFS ferry stops sit on the quay edge as often as over the rendered water,
 * and the access towards the nearest street can run along the quay (Centraal
 * F3 on 2026-10-09: water 5 m to the side, none within 50 m straight along
 * the access). Boarding therefore finds the nearest open water within this
 * radius of the pier and launches the vessel there.
 */
export const BOARD_WATER_RADIUS = 90;
/**
 * The rider must be heading this close to the shoreline normal (the direction
 * of that nearest water). A rider passing a quay-edge pier parallel to the
 * water (90 degrees off) keeps cycling; turning towards the water boards.
 */
export const BOARD_HEADING_TOLERANCE = (60 * Math.PI) / 180;
/** The vessel has left its own pier once it is this far from it. */
export const DEPART_RADIUS = BERTH_RADIUS;
/** Within this radius of a pier the vessel has not yet left, the quay is passable (launching, turning out). */
export const PIER_APPROACH_RADIUS = 48;
/**
 * Docking on water: within this radius of any armed pier, moving towards it.
 * Was 6 m (18 px). Buiksloterweg (feedback 50ea10bf, 2026-10-25): the vessel
 * lay against the pontoon 15 m from the GTFS stop and never docked. The OSM
 * pontoon (way 294911777) spans 11-23 m from that stop.
 */
export const DOCK_RADIUS = 60; // 20 m
/**
 * Docking on touching land (the hull's centre or bow) within this radius of
 * any armed pier. The OSM pier outlines reach 23 m (Buiksloterweg), 37 m
 * (NDSM, way 588710849) and 48-51 m (Centraal, way 26726075, two stops) from
 * their stops; a touch anywhere along a pier's own pontoon or quay docks.
 * NDSM-werf (feedback 1d632c41): the vessel stood on the quay 24.7 m from the
 * stop, past the old 20.5 m quay radius. Was 16 m + half a hull.
 */
export const QUAY_DOCK_RADIUS = 111; // 37 m
/**
 * Hysteresis: a pier the vessel was within this radius of when boarding (its
 * own pier, and Centraal's other stop 40 m along the same quay) can only be
 * docked at after the vessel has been farther than this from it. It is larger
 * than both dock radii, so a launch never docks straight back.
 */
export const REARM_RADIUS = 150; // 50 m
/** Half-width of the passable corridor along a terminal access. */
export const ACCESS_CORRIDOR = 20;
/** 2026-10-25 (user): "ferry should go a little faster": 135 -> 180 (bike top speed is 260). */
export const FERRY_MAX_SPEED = 180;
/** About 33 m long and 9 m wide, like the IJveer 60 model. */
export const FERRY_SIZE = { length: 96, width: 27 } as const;
/** Canalboat cruising cap when boarded from a bike at a canal dock. */
export const BOAT_MAX_SPEED = 165;
/** About 14 m long and 5 m wide, compact enough for Amsterdam's inner canals and bridges. */
export const BOAT_SIZE = { length: 42, width: 15 } as const;

type HullSize = { readonly length: number; readonly width: number };
const vesselSizeOf = (terminal: Pick<Terminal, 'kind'>): HullSize => (terminal.kind === 'boat' ? BOAT_SIZE : FERRY_SIZE);

export interface FerryPlayer extends Point {
  angle: number;
  speed: number;
  vx: number;
  vy: number;
  maxSpeed: number;
  length: number;
  width: number;
  isBoat?: boolean;
  ferryOrigin?: Terminal | null;
  /** Which vessel the rider is aboard (`'ferry'` for IJ ferries, `'boat'` for canalboats). */
  ferryVessel?: VesselKind;
  ferryDeparted?: boolean;
  /** Piers not yet dockable on this crossing (REARM_RADIUS hysteresis). Absent: all are. */
  ferryUnarmed?: string[];
  /** The nearest dockable pier and its distance in px, for the aboard notice. */
  ferryNearest?: { name: string; distance: number } | null;
  /** The side the hull is turning to while a touch blocks it, kept until it is free again. */
  ferryTurn?: -1 | 1;
  /** Free Ride: consecutive frames the hull has touched a bank (FREE_LAND_PRESS_FRAMES). */
  ferryPress?: number;
  /** Free Ride: frames since the hull last touched a bank. */
  ferryClear?: number;
  ferryDestinations?: string;
  /** Active camera/HUD handover state right after docking back onto the bike. */
  ferryHandover?: FerryHandoverState | null;
  /** Where the bike last came ashore, until it leaves the pier. */
  ferryLanding?: FerryLanding | null;
  /** The vessel the rider last got off, lying at the quay (vesselScene.ts). */
  ferryBerthed?: BerthedVessel | null;
  /** The vessels lying ready at the piers in sight. */
  ferryWaiting?: WaitingVessel[];
  _bikeMaxSpeed?: number;
  _bikeSize?: { length: number; width: number };
}

/** What `getNearestRoad` answers (road-network.js): the nearest corridor's point, tangent and distance. */
export type RoadContact = { segIdx: number; x?: number; y?: number; angle?: number; dist?: number };

export interface FerryTrack {
  segments: readonly Segment[];
  getNearestRoad(x: number, y: number, angle: number | null): RoadContact | null;
  getSurface?(x: number, y: number): string;
  /** Street following (streetFollow.ts) reads these; on water there are none. */
  getRoadContacts?(x: number, y: number): unknown[];
  _ferryLinks?: FerryLink[];
  _ferryAccesses?: Segment[];
  _ferryPiers?: Terminal[][];
  _ferryDocks?: Terminal[];
}

export interface FerryGame {
  travelMode: string;
  /**
   * Free Ride (freeRideRuntime.ts): the vessel is free on the water. It lands
   * at any quay with a street beside it (FREE_LAND_REACH), not only at a pier,
   * and shows no pier banner. Quiz modes keep the ferry a transit element.
   */
  freeRide?: boolean;
  /** The route's line (host.ts), for the way to face on landing. */
  routePath?: readonly Point[] | null;
  player: FerryPlayer;
  track: FerryTrack;
}

export type WaterTest = (x: number, y: number) => boolean;

export function ferryLinksOf(track: FerryTrack): FerryLink[] {
  return (track._ferryLinks ||= track.segments.flatMap(s => (s.ferryLink ? [s.ferryLink] : [])));
}

/** The terminal accesses (IJ ferry piers + canalboat docks), cached on the track like its links. */
export function ferryAccessesOf(track: FerryTrack): Segment[] {
  return (track._ferryAccesses ||= track.segments.filter(
    s => (s.type === 'ferry-access' || s.type === 'canal-dock') && s.ferryTerminal,
  ));
}

/** Every dockable terminal on the track (IJ ferry piers and canalboat docks), once each. */
export function allDockTerminalsOf(track: FerryTrack): Terminal[] {
  const found = new Map<string, Terminal>();
  for (const t of ferryTerminalsOf(ferryLinksOf(track))) found.set(t.id, t);
  for (const s of ferryAccessesOf(track)) if (s.ferryTerminal) found.set(s.ferryTerminal.id, s.ferryTerminal);
  return [...found.values()];
}

/** The terminals grouped by the quay they share, cached on the track. */
export function ferryPiersOf(track: FerryTrack): Terminal[][] {
  return (track._ferryPiers ||= pierClusters(ferryAccessesOf(track).map(s => s.ferryTerminal!)));
}

export type Shore = Point & { angle: number | null; distance: number };

const angleBetween = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/**
 * The nearest open water to `point` within `radius`, on rings of increasing
 * radius with 32 directions each. On the first ring that touches water the
 * direction is the circular mean of its wet directions, so it approximates
 * the shoreline normal rather than whichever direction was tried first.
 * `angle` is null when `point` itself is water.
 */
export function nearestWater(point: Point, isWater: WaterTest, radius = BOARD_WATER_RADIUS): Shore | null {
  if (isWater(point.x, point.y)) return { x: point.x, y: point.y, angle: null, distance: 0 };
  for (let r = 3; r <= radius; r += 3) {
    let sx = 0, sy = 0, first: Shore | null = null;
    for (let k = 0; k < 32; k++) {
      const a = (k * Math.PI) / 16 - Math.PI;
      const x = point.x + Math.cos(a) * r, y = point.y + Math.sin(a) * r;
      if (!isWater(x, y)) continue;
      sx += Math.cos(a); sy += Math.sin(a);
      first ||= { x, y, angle: a, distance: r };
    }
    if (!first) continue;
    const mean = Math.atan2(sy, sx);
    const x = point.x + Math.cos(mean) * r, y = point.y + Math.sin(mean) * r;
    return isWater(x, y) ? { x, y, angle: mean, distance: r } : first;
  }
  return null;
}

/**
 * The water geometry is static but the mask is rendered, so it only exists
 * around the camera. Remember a found shore per pier; retry a miss only every
 * SHORE_RETRY_FRAMES so a rider waiting at a dry pier costs no hitch.
 */
const SHORE_RETRY_FRAMES = 30;
const shores = new WeakMap<Terminal, { water: Shore | null; wait: number }>();
export function pierShore(terminal: Terminal, isWater: WaterTest): Shore | null {
  const cached = shores.get(terminal);
  if (cached?.water) return cached.water;
  if (cached && cached.wait-- > 0) return null;
  const water = nearestWater(terminal, isWater);
  shores.set(terminal, { water, wait: SHORE_RETRY_FRAMES });
  return water;
}

export type Boarding = { terminal: Terminal; berth: Point & { angle: number } };

/** The terminal this rider boards at this frame, and where the vessel is launched. */
export function boardingTerminal(player: FerryPlayer, access: Segment | undefined, isWater: WaterTest): Boarding | null {
  const terminal = (access?.type === 'ferry-access' || access?.type === 'canal-dock') ? access.ferryTerminal : undefined;
  if (!terminal || player.speed < 1) return null;
  if (Math.hypot(player.x - terminal.x, player.y - terminal.y) > BOARD_RADIUS) return null;
  // Not when riding back off the pier towards the street.
  const dx = terminal.x - terminal.land.x, dy = terminal.y - terminal.land.y;
  const along = Math.hypot(dx, dy);
  if (along > BOARD_RADIUS && dx * Math.cos(player.angle) + dy * Math.sin(player.angle) < 0) return null;
  const water = pierShore(terminal, isWater);
  if (!water) return null;
  if (water.angle !== null && angleBetween(player.angle, water.angle) > BOARD_HEADING_TOLERANCE) return null;
  return { terminal, berth: launchBerth(water, player.angle, isWater, vesselSizeOf(terminal)) };
}

/**
 * The launch heading may swing this far either side of the boarding heading
 * towards open water. Wide: a GTFS stop over the water beside its pontoon
 * (Centraal's F2 landing by the NACO house) has its access pointing straight
 * into the pontoon, and the open IJ is 100° round from it.
 */
export const LAUNCH_SWEEP = (120 * Math.PI) / 180;
/** How far ahead open water is probed for when choosing the launch heading. */
export const LAUNCH_REACH = 240; // 80 m
/** Beyond this lead the whole hull width must be afloat along the launch line (the quay is beside the berth itself). */
export const LAUNCH_LEAD = 36; // 12 m

/**
 * The heading, within LAUNCH_SWEEP of `angle`, with the longest run of open
 * water ahead of `from` for the whole hull width beyond LAUNCH_LEAD (three
 * parallel lines, so a line skimming along a quay does not count); ties go to
 * the heading nearest `angle`. The shore normal (or the access direction at a stop over water)
 * points across the water at a quay-edge stop, but into the opposite quay of
 * an inlet at Zamenhofstraat (16 m) and along the quay itself at Pontsteiger,
 * where the vessel drove ashore (2026-10-31). A ferry leaves towards open water.
 */
export function openWaterHeading(from: Point, angle: number, isWater: WaterTest, size: HullSize = FERRY_SIZE): number {
  let best = angle, bestRun = -1;
  const steps = 6, half = size.width / 2 + 3;
  for (let i = 0; i <= 2 * steps; i++) {
    // 0, -1, 1, -2, 2, …: ties keep the heading nearest the boarding heading.
    const k = i === 0 ? 0 : (i % 2 ? -(i + 1) / 2 : i / 2);
    const a = angle + (k / steps) * LAUNCH_SWEEP;
    const hx = Math.cos(a), hy = Math.sin(a);
    let run = 0;
    for (let d = 12; d <= LAUNCH_REACH; d += 12) {
      const x = from.x + hx * d, y = from.y + hy * d;
      if (!isWater(x, y) || (d >= LAUNCH_LEAD && (!isWater(x - hy * half, y + hx * half) || !isWater(x + hy * half, y - hx * half)))) break;
      run = d;
    }
    if (run > bestRun) { bestRun = run; best = a; }
  }
  return best;
}

/**
 * Launch towards open water (openWaterHeading), with the stern ramp at the
 * quay rather than half the hull ashore: move out along the heading by up to
 * half a hull length while still afloat.
 */
function launchBerth(water: Point, heading: number, isWater: WaterTest, size: HullSize = FERRY_SIZE): Point & { angle: number } {
  const angle = openWaterHeading(water, heading, isWater, size);
  let berth = { x: water.x, y: water.y, angle };
  for (let d = 6; d <= size.length / 2; d += 6) {
    const x = water.x + Math.cos(angle) * d, y = water.y + Math.sin(angle) * d;
    if (!isWater(x, y)) break;
    berth = { x, y, angle };
  }
  return berth;
}

/**
 * Boarding anywhere along a ferry pier's edge (pierEdge.ts), not only at its
 * stops: the rider stands on the quay line through the pier's stops, heads
 * towards the water, and open water lies just ahead. The vessel belongs to the
 * nearest stop along the quay. Geometry is checked before any water probe.
 */
export function edgeBoarding(player: FerryPlayer, track: FerryTrack, isWater: WaterTest): Boarding | null {
  if (player.speed < 1) return null;
  for (const pier of ferryPiersOf(track)) {
    if (!nearCluster(pier, player)) continue;
    const shoreAngle = (t: Terminal) => {
      const angle = pierShore(t, isWater)?.angle;
      if (angle != null) return angle;
      const dx = t.x - t.land.x, dy = t.y - t.land.y;
      return Math.hypot(dx, dy) > 1 ? Math.atan2(dy, dx) : null;
    };
    const edge = pierEdge(pier, meanAngle(pier.map(shoreAngle)));
    if (!edge || !onPierEdge(edge, player)) continue;
    if (angleBetween(player.angle, Math.atan2(edge.normal.y, edge.normal.x)) > BOARD_HEADING_TOLERANCE) continue;
    let water: Point | null = null;
    for (let d = 0; d <= PIER_EDGE_WATER_AHEAD && !water; d += 3) {
      const x = player.x + Math.cos(player.angle) * d, y = player.y + Math.sin(player.angle) * d;
      if (isWater(x, y)) water = { x, y };
    }
    if (!water) continue;
    const terminal = nearestBerth(edge, player);
    return { terminal, berth: launchBerth(water, player.angle, isWater, vesselSizeOf(terminal)) };
  }
  return null;
}

/** A vessel casts off at this speed at most (px/s, 10 m/s): it took the bike's, up to 87 m/s from the quay. */
export const CAST_OFF_SPEED = 30;

/** Where a vessel lies ready at `terminal`: the berth a rider heading straight for the water boards at. Null: no water known. */
export function waitingBerth(terminal: Terminal, isWater: WaterTest): VesselPose | null {
  const water = pierShore(terminal, isWater);
  if (!water) return null;
  const access = Math.atan2(terminal.y - terminal.land.y, terminal.x - terminal.land.x);
  return launchBerth(water, water.angle ?? access, isWater, vesselSizeOf(terminal));
}

/** Seconds a rider takes over the ramp of `vessel`; 0 when it is no crossing but a jump (HANDOVER_REACH). */
function rampSeconds(vessel: VesselPose, kind: VesselKind, ashore: Point): number {
  if (Math.hypot(ashore.x - vessel.x, ashore.y - vessel.y) > HANDOVER_REACH) return 0;
  return handoverCameraDuration(pathLength(rampPath(vessel, kind, ashore)));
}

export function board(
  player: FerryPlayer,
  boarding: Boarding,
  links: readonly FerryLink[],
  dockTerminals?: readonly Terminal[],
): void {
  const { terminal } = boarding;
  const isBoat = terminal.kind === 'boat', kind: VesselKind = isBoat ? 'boat' : 'ferry';
  const from = { x: player.x, y: player.y, angle: player.angle }, entrySpeed = player.speed;
  // The vessel that lies there is the one boarded; the one just left turns to its berth as the rider comes aboard.
  const near = (p: Point) => Math.hypot(p.x - from.x, p.y - from.y) <= WAIT_REACH;
  const lying = vesselAtHand(player, kind, from);
  const berth = lying ? lying.berth : boarding.berth;
  player.ferryWaiting = player.ferryWaiting?.filter(w => w !== lying);
  const left = player.ferryBerthed?.kind === kind ? berthedPose(player.ferryBerthed, nowS()) : null;
  if (left && near(left)) player.ferryBerthed = null;
  player.speed = Math.min(player.speed, CAST_OFF_SPEED);
  const size = vesselSizeOf(terminal);
  player.ferryOrigin = terminal;
  player.ferryVessel = isBoat ? 'boat' : 'ferry';
  player.ferryDeparted = false;
  player.isBoat = true;
  player._bikeMaxSpeed = player.maxSpeed;
  player.maxSpeed = Math.min(player.maxSpeed, isBoat ? BOAT_MAX_SPEED : FERRY_MAX_SPEED);
  player._bikeSize = { length: player.length, width: player.width };
  player.length = size.length;
  player.width = size.width;
  player.x = berth.x;
  player.y = berth.y;
  player.angle = berth.angle;
  player.vx = Math.cos(berth.angle) * player.speed;
  player.vy = Math.sin(berth.angle) * player.speed;
  player.ferryDestinations = isBoat ? '' : connectedTerminals(terminal.id, links).map(t => t.name).join(' or ');
  const all = dockTerminals ?? ferryTerminalsOf(links);
  player.ferryUnarmed = all
    .filter(t => t.id === terminal.id || Math.hypot(berth.x - t.x, berth.y - t.y) <= REARM_RADIUS).map(t => t.id);
  if (!player.ferryUnarmed.includes(terminal.id)) player.ferryUnarmed.push(terminal.id);
  player.ferryNearest = null;
  const cameraDuration = rampSeconds(berth, kind, from);
  player.ferryHandover = cameraDuration > 0 ? createFerryHandover(from, {
    kind: 'board', pierId: terminal.id, pierName: terminal.name, vessel: kind, entrySpeed, rollSpeed: player.speed,
    vesselFrom: left && near(left) ? left : berth, cameraDuration, noticeDuration: cameraDuration,
  }) : null;
}

/** Every pier on the ferry network, once each. */
export function ferryTerminalsOf(links: readonly FerryLink[]): Terminal[] {
  const found = new Map<string, Terminal>();
  for (const link of links) { found.set(link.from.id, link.from); found.set(link.to.id, link.to); }
  return [...found.values()];
}

const nowS = () => performance.now() / 1000;

/** Set the bike down at `at` and leave the vessel at the quay; the drawn rider rides off the deck to it (handover.ts). */
function comeAshore(player: FerryPlayer, at: VesselPose, pier: { pierId?: string; pierName: string }, isWater?: WaterTest): void {
  const vessel = { x: player.x, y: player.y, angle: player.angle };
  const kind = player.ferryVessel ?? 'ferry', entrySpeed = player.speed;
  const berthed = berthVessel(vessel, kind, entrySpeed, player.length / 2, nowS(), isWater, at);
  leaveVessel(player);
  player.x = at.x;
  player.y = at.y;
  player.angle = at.angle;
  const rollSpeed = rollOffSpeed(entrySpeed, player.maxSpeed);
  player.speed = rollSpeed;
  player.vx = Math.cos(player.angle) * rollSpeed;
  player.vy = Math.sin(player.angle) * rollSpeed;
  const berth = { x: berthed.toX, y: berthed.toY, angle: vessel.angle }, deck = deckPoint(vessel, kind);
  player.ferryHandover = createFerryHandover({ ...deck, angle: vessel.angle }, {
    ...pier, vessel: kind, entrySpeed, rollSpeed, berth, cameraDuration: rampSeconds(berth, kind, at),
  });
  player.ferryLanding = { x: player.x, y: player.y, atS: nowS() };
  player.ferryBerthed = berthed;
}

/** Back on the bike at the pier's land access (GTFS stops can be offshore), facing `heading` (landingHeading.ts) or along the access. */
export function disembark(player: FerryPlayer, pier: Terminal, heading: number | null = null, isWater?: WaterTest): void {
  const angle = heading ?? Math.atan2(pier.land.y - pier.y, pier.land.x - pier.x);
  comeAshore(player, { ...pier.land, angle }, { pierId: pier.id, pierName: pier.name }, isWater);
}

/**
 * Free Ride: a vessel touching the bank lands there when a rideable street
 * runs this close to the touch (12 m). User 2026-11-09, Free Ride on the IJ
 * off De Ruijterkade 61 m from the Centraal pier: "ferry still getting stuck,
 * should let me free ride and not force me along an invisible path". Outside
 * Free Ride the bank still blocks and only a pier docks.
 */
export const FREE_LAND_REACH = 36;
/**
 * Touching frames (0.2 s) a bow corner must press on a street-side bank
 * before a Free Ride vessel lands there. Held into the De Ruijterkade bank
 * the vessel touches, turns away, is steered back and touches again every
 * second or two (crawling at about 2.4 m/s), so touches count until the hull
 * has been clear of every bank for FREE_LAND_PRESS_CLEAR frames.
 */
export const FREE_LAND_PRESS_FRAMES = 12;
export const FREE_LAND_PRESS_CLEAR = 180;

/** The street a Free Ride vessel lands on at this touch, or null (no street beside it, or a ferry line/access). */
export function freeLanding(game: FerryGame, touches: readonly Point[]): (Point & { angle: number }) | null {
  const p = game.player;
  for (const touch of touches) {
    const road = game.track.getNearestRoad(touch.x, touch.y, p.angle);
    if (!road || !Number.isFinite(road.x) || !Number.isFinite(road.y)) continue;
    const type = game.track.segments[road.segIdx]?.type;
    if (type === 'ferry' || type === 'ferry-access' || type === 'canal-dock') continue;
    if (Math.hypot(road.x! - touch.x, road.y! - touch.y) > FREE_LAND_REACH) continue;
    // Ride on along the street in the direction nearer the vessel's heading.
    let angle = Number.isFinite(road.angle) ? road.angle! : p.angle;
    if (Math.cos(angle - p.angle) < 0) angle += Math.PI;
    return { x: road.x!, y: road.y!, angle: Math.atan2(Math.sin(angle), Math.cos(angle)) };
  }
  return null;
}

/** Back on the bike on the street a Free Ride vessel landed beside. */
export function landAshore(player: FerryPlayer, at: Point & { angle: number }, isWater?: WaterTest): void {
  comeAshore(player, at, { pierName: '' }, isWater);
}

/** Whether the ride waits this step while the rider crosses the ramp (handover.ts handoverHolds). */
export function ferryHolds(player: FerryPlayer): boolean {
  return handoverHolds(player.ferryHandover, nowS());
}

/** Keep up the vessels lying at the piers in sight of a cyclist (vesselScene.ts); once a drawn frame. */
export function updateFerryScene(game: FerryGame, isWater: WaterTest): void {
  updateWaitingVessels(game.player, (game.track._ferryDocks ||= allDockTerminalsOf(game.track)), t => waitingBerth(t, isWater));
}

function leaveVessel(player: FerryPlayer): void {
  player.ferryOrigin = null;
  player.ferryVessel = undefined;
  player.ferryTurn = undefined;
  player.ferryPress = undefined;
  player.ferryClear = undefined;
  player.ferryDeparted = false;
  player.ferryUnarmed = undefined;
  player.ferryNearest = null;
  player.isBoat = false;
  if (player._bikeMaxSpeed !== undefined) player.maxSpeed = player._bikeMaxSpeed;
  if (player._bikeSize) Object.assign(player, player._bikeSize);
  player.ferryDestinations = '';
  player.speed = 0; player.vx = 0; player.vy = 0;
}

/** Called before the vehicle moves. Returns true while the rider is aboard. */
export function beginFerryFrame(game: FerryGame, isWater: WaterTest): boolean {
  const player = game.player;
  if (game.travelMode !== 'car') return false;
  if (player.ferryOrigin) return true;
  // Only the pier just left holds the rider ashore: while the landing glide ran, every pier in the city did.
  if (landingHoldsBoarding(player.ferryLanding, player, nowS())) return false;
  player.ferryLanding = null;
  const links = ferryLinksOf(game.track);
  const accesses = ferryAccessesOf(game.track);
  if (!links.length && !accesses.length) return false;
  const all = allDockTerminalsOf(game.track);
  // Every pier/dock in reach, not only the nearest road's: at Centraal F3 a quay
  // cycleway passes 1.6 m from the stop, and the heading-aware nearest-road
  // lookup chose it over the 3 m access, so a rider 0.9 m from the stop and
  // facing the water stayed on the bike (feedback 05a7d02a, 2026-10-23).
  for (const access of accesses) {
    const boarding = boardingTerminal(player, access, isWater);
    if (!boarding) continue;
    board(player, boarding, links, all);
    return true;
  }
  const boarding = edgeBoarding(player, game.track, isWater);
  if (!boarding) return false;
  board(player, boarding, links, all);
  return true;
}

/**
 * Free steering on water: no street-heading assistance towards the nearest
 * bank, and no street contacts. Street following (the phone default since
 * 2026-10-29) read the terminal access underfoot as a dead end and held the
 * vessel at the pier with its speed at zero; off the network it steers by
 * the buttons and cruises.
 */
export function ferryMotionTrack<T extends FerryTrack>(track: T): T {
  const water = Object.create(track) as T;
  water.getSurface = () => 'asphalt';
  water.getNearestRoad = () => null;
  water.getRoadContacts = () => [];
  return water;
}

function nearAccess(point: Point, t: Terminal): boolean {
  const dx = t.x - t.land.x, dy = t.y - t.land.y;
  const u = Math.max(0, Math.min(1, ((point.x - t.land.x) * dx + (point.y - t.land.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(point.x - t.land.x - u * dx, point.y - t.land.y - u * dy) <= ACCESS_CORRIDOR;
}

export type FerryMoveResult = 'sailing' | 'blocked' | 'docked' | 'landed' | 'ashore';

/**
 * The hull's leading edge in the direction it just moved: the bow centre and
 * its two corners (inset a little, the IJveer bow is rounded), or the stern
 * when reversing. Null when the vessel did not move.
 */
export function leadingEdge(p: FerryPlayer, previous: Point): Point[] | null {
  const mx = p.x - previous.x, my = p.y - previous.y;
  if (Math.abs(mx) + Math.abs(my) < 1e-6) return null;
  return hullEdge(p, mx * Math.cos(p.angle) + my * Math.sin(p.angle) >= 0 ? 1 : -1);
}

/** The bow (forward 1) or stern (-1) end of the hull: its centre and two corners. */
function hullEdge(p: FerryPlayer, forward: 1 | -1): Point[] {
  const hx = Math.cos(p.angle), hy = Math.sin(p.angle);
  const ahead = forward * (p.length || FERRY_SIZE.length) / 2;
  const side = 0.8 * (p.width || FERRY_SIZE.width) / 2;
  const bx = p.x + hx * ahead, by = p.y + hy * ahead;
  return [{ x: bx, y: by }, { x: bx - hy * side, y: by + hx * side }, { x: bx + hy * side, y: by - hx * side }];
}

/** Degrees the heading eases away from the shore on each frame it touches. */
const GRAZE_TURN = (4 * Math.PI) / 180;

const countWet = (wet: readonly boolean[]) => wet.reduce((n, w) => n + (w ? 1 : 0), 0);

/**
 * Which side of the leading end has more water: +1 for corner 1 (starboard
 * when moving ahead; screen space has y down), -1 for corner 2. The corners
 * decide when they differ; otherwise wider probes beside the leading end and
 * the hull's centre, one and two hull widths out, decide; a tie (head-on
 * against a flat bank, or the tip of a point with water both sides) turns
 * to starboard, so that a touch never holds the vessel still.
 */
export function wetterSide(p: FerryPlayer, forward: 1 | -1, edgeWet: readonly boolean[], isWater: WaterTest): -1 | 1 {
  if (edgeWet[1] !== edgeWet[2]) return edgeWet[1] ? 1 : -1;
  const hx = Math.cos(p.angle), hy = Math.sin(p.angle);
  const ahead = forward * (p.length || FERRY_SIZE.length) / 2;
  const width = p.width || FERRY_SIZE.width;
  let score = 0;
  for (const along of [ahead, 0]) {
    for (const out of [width, 2 * width]) {
      const x = p.x + hx * along, y = p.y + hy * along;
      if (isWater(x - hy * out, y + hx * out)) score++;
      if (isWater(x + hy * out, y - hx * out)) score--;
    }
  }
  return score < 0 ? -1 : 1;
}

/**
 * Called after the vehicle moved: dock, or keep the hull on water.
 *
 * The vessel docks at any ferry pier, not only its line's destinations
 * (feedback 50ea10bf, 2026-10-25: "we should be more lenient with the
 * ferry"): within DOCK_RADIUS on water while heading in, or on touching land
 * within QUAY_DOCK_RADIUS. Piers close to the boarding point re-arm only past
 * REARM_RADIUS. Elsewhere the hull's centre and leading edge must stay on
 * water (feedback f80d47da, "boat tears through the ground"). A touch never
 * strands the vessel (2026-10-31: dead-stopped 16 m out at Zamenhofstraat and
 * Pontsteiger and against the Buiksloterweg point, with no way free): the
 * heading eases towards the wetter side and keeps way on, a move that puts
 * more of the hull on water is always allowed, and the pier exemption lets
 * the quay be passable but never lets the centre go ashore from the water.
 */
export function afterFerryMove(game: FerryGame, previous: Point, isWater: WaterTest): FerryMoveResult {
  const p = game.player, origin = p.ferryOrigin;
  if (!origin) return 'ashore';
  const links = ferryLinksOf(game.track);
  if (Math.hypot(p.x - origin.x, p.y - origin.y) > DEPART_RADIUS) p.ferryDeparted = true;
  const terminals = allDockTerminalsOf(game.track);
  if (!terminals.some(t => t.id === origin.id)) terminals.push(origin);
  const distance = (t: Terminal) => Math.hypot(p.x - t.x, p.y - t.y);
  if (p.ferryUnarmed?.length) p.ferryUnarmed = p.ferryUnarmed.filter(id => {
    const t = terminals.find(u => u.id === id);
    return !!t && distance(t) <= REARM_RADIUS;
  });
  const unarmed = new Set(p.ferryUnarmed || []);
  // Legacy callers (and the e2e) mark only ferryDeparted.
  if (p.ferryDeparted && p.ferryUnarmed === undefined) unarmed.delete(origin.id);
  else if (!p.ferryDeparted && p.ferryUnarmed === undefined) unarmed.add(origin.id);
  const armed = terminals.filter(t => !unarmed.has(t.id));
  const nearest = armed.reduce<Terminal | null>((best, t) => (!best || distance(t) < distance(best) ? t : best), null);
  p.ferryNearest = nearest ? { name: nearest.name, distance: distance(nearest) } : null;

  const centreWet = isWater(p.x, p.y);
  const edge = leadingEdge(p, previous);
  const edgeWet = edge ? edge.map(q => isWater(q.x, q.y)) : [true, true, true];
  const touching = !centreWet || edgeWet.some(w => !w);
  if (nearest) {
    const d = distance(nearest);
    const mx = p.x - previous.x, my = p.y - previous.y;
    const towards = mx * (nearest.x - previous.x) + my * (nearest.y - previous.y)
      + mx * (nearest.land.x - previous.x) + my * (nearest.land.y - previous.y);
    if ((touching && d <= QUAY_DOCK_RADIUS) || (d <= DOCK_RADIUS && towards > 0)) {
      disembark(p, nearest, landingHeading(nearest.land, nearest, game.track.segments, game.routePath), isWater);
      return 'docked';
    }
  }
  if (!touching) {
    p.ferryTurn = undefined;
    // Free Ride: the press on a bank lasts while touches keep coming.
    if (p.ferryPress && (p.ferryClear = (p.ferryClear ?? 0) + 1) > FREE_LAND_PRESS_CLEAR) p.ferryPress = p.ferryClear = undefined;
    return 'sailing';
  }
  const previousCentreWet = isWater(previous.x, previous.y);
  // Leaving a pier not yet re-armed (launching, turning out): the quay is
  // passable, but the centre does not go ashore from the water.
  const leaving = terminals.some(t => unarmed.has(t.id) && (distance(t) < PIER_APPROACH_RADIUS || nearAccess(p, t)));
  if (leaving && (centreWet || !previousCentreWet)) return 'sailing';
  // Free Ride: any bank with a street beside it is a landing, once clear of
  // the pier the vessel left (so a launch never lands straight back). The
  // bow (or the centre) on it lands at once; a bow corner only once the
  // rider has held the vessel against it (FREE_LAND_PRESS_FRAMES), so a
  // glancing touch while sailing along a quay turns away as before.
  if (game.freeRide && p.ferryDeparted && !leaving) {
    const pressed = (p.ferryPress ?? 0) >= FREE_LAND_PRESS_FRAMES;
    const dry = [...(edge ?? []).filter((_, i) => !edgeWet[i] && (i === 0 || pressed)), ...(centreWet ? [] : [{ x: p.x, y: p.y }])];
    const at = freeLanding(game, dry);
    if (at) { landAshore(p, at, isWater); return 'landed'; }
    p.ferryPress = (p.ferryPress ?? 0) + 1;
    p.ferryClear = 0;
  }
  const forward = (p.x - previous.x) * Math.cos(p.angle) + (p.y - previous.y) * Math.sin(p.angle) >= 0 ? 1 : -1;
  // Getting free: more of the hull on water than before (backing off a
  // bank, turning out of a corner) is always allowed.
  if (edge) {
    const beforeEdge = hullEdge({ ...p, x: previous.x, y: previous.y }, forward);
    const wetBefore = countWet([previousCentreWet, ...beforeEdge.map(q => isWater(q.x, q.y))]);
    if (countWet([centreWet, ...edgeWet]) > wetBefore) return 'sailing';
  }
  // Judged at the touching pose, before the move is undone. Screen space has
  // y down, so corner 1 is to starboard and a growing angle turns the bow to
  // starboard (and swings the stern to port). Turn the leading end towards
  // the wetter side and keep way on; keep turning the same way while the
  // touch lasts (a bow corner straddling a pontoon's edge flipped the pick
  // every frame and the vessel rocked in place).
  const side = p.ferryTurn ?? wetterSide(p, forward, edgeWet, isWater);
  p.ferryTurn = side;
  p.x = previous.x; p.y = previous.y;
  p.angle += side * forward * GRAZE_TURN;
  p.speed *= 0.6;
  p.vx = Math.cos(p.angle) * p.speed; p.vy = Math.sin(p.angle) * p.speed;
  return 'blocked';
}
