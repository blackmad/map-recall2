// Street-follow touch steering and the comfort camera (streetFollow.ts,
// cameraYaw.ts), unit cases plus rides through real Amsterdam junctions.
//
// The rides use the world exactly as the game builds it (the same widths and
// simplification as osm-loader.js, as check-canal-car.ts's plaza world does)
// and a toy integrator: speed = cruise × alignment slowdown, heading eased by
// STREET_TURN_RATE. No road guard runs, so "stays on the street" here means the
// controller itself keeps the bike inside a corridor, not the guard rescuing it.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  initialStreetFollowState, lookAheadHeading, queuedTurnChoice, stepStreetFollow,
  STREET_TURN_RATE, type FollowContact, type StreetFollowButtons,
} from '../src/canalRecall/streetFollow';
import { stepCameraYaw, CAMERA_YAW_DEFAULT } from '../src/canalRecall/cameraYaw';
import { bikeSpeed, keptOnRoad, offRoad, planRoadArrow, RoadArrow, type ArrowPoint } from '../src/canalRecall/roadArrow';
import { alignmentSpeedScale, normalizeAngle, turnToward, dpadLayout, isInsideDpad, streetPadButtonAt, CARD_STRIP } from '../src/canalRecall/touchControls';
import { buildRoadSpatialIndex, contactsAt, roadsNear } from '../src/canalRecall/routing/roadSurface';
import { buildRoadSegments, projectToWorld, type OsmWay } from '../src/canalRecall/osm/roadProjection';

const deg = (d: number) => (d * Math.PI) / 180;
const none: StreetFollowButtons = { left: false, right: false, back: false };
/** SF_NO_LOOKAHEAD=1 rides without the look-ahead heading, for comparison. */
const smooth = !process.env.SF_NO_LOOKAHEAD;
/** A state already riding (past the start-of-ride park). */
const riding = () => ({ ...initialStreetFollowState(), parked: false });
const street = (angle: number, dist = 0, width = 18, length?: number, along?: number): FollowContact => ({ angle, dist, width, length, along });

// --- unit cases ---------------------------------------------------------
{
  // A ride starts parked; the first press (or the up arrow) sets off.
  const parked = stepStreetFollow(initialStreetFollowState(), none, { heading: 0, speed: 0, contacts: [street(0)], dt: 1 / 60 });
  assert.equal(parked.command.speedFraction, 0, 'parked until the first press');
  const go = stepStreetFollow(parked.state, { ...none, forward: true }, { heading: 0, speed: 0, contacts: [street(0)], dt: 1 / 60 });
  assert.ok(!go.state.parked && go.command.speedFraction > 0, 'the up arrow sets off');
}
{
  // Straight on along the street, digitised in the opposite direction.
  const { command } = stepStreetFollow(riding(), none, { heading: 0, speed: 100, contacts: [street(Math.PI + deg(4))], dt: 1 / 60 });
  assert.ok(Math.abs(normalizeAngle(command.targetHeading! - deg(4))) < 1e-9, 'follows the street tangent, either digitisation');
  assert.ok(command.speedFraction > 0, 'cruises');
}
{
  // A queued right turn waits for the junction, then takes the cross street.
  let state = stepStreetFollow(riding(), { ...none, right: true }, { heading: 0, speed: 100, contacts: [street(0)], dt: 1 / 60 }).state;
  assert.equal(state.queuedTurn, 1, 'right is queued');
  let step = stepStreetFollow(state, none, { heading: 0, speed: 100, contacts: [street(0), street(Math.PI / 2, 30, 18)], dt: 1 / 60 });
  assert.equal(step.state.turning, null, 'a side street not yet reached is not taken');
  assert.equal(step.state.queuedTurn, 1, 'the queue survives the release');
  step = stepStreetFollow(step.state, none, { heading: 0, speed: 100, contacts: [street(0), street(Math.PI / 2, 5, 18)], dt: 1 / 60 });
  assert.ok(Math.abs(normalizeAngle(step.command.targetHeading! - Math.PI / 2)) < 1e-9, 'inside the cross corridor the turn commits (+y is right on screen)');
  assert.equal(step.state.queuedTurn, 0, 'the queue is spent');
  state = step.state;
  for (let i = 0; i < 300; i++) state = stepStreetFollow(state, none, { heading: 0, speed: 100, contacts: [street(0)], dt: 1 / 60 }).state;
  assert.equal(state.queuedTurn, 0);
}
{
  // One press, one turn: a left held through two left-hand openings takes
  // only the first (Utrechtsestraat by the Prinsengracht bridge, 2026-10-29
  // sim: a held left took a bridge kink and then looped back).
  const held = { ...none, left: true };
  let step = stepStreetFollow(riding(), held, { heading: 0, speed: 60, contacts: [street(0), street(Math.PI / 2, 2)], dt: 1 / 60 });
  assert.ok(step.state.turning != null, 'the first left is taken');
  let state = step.state;
  for (let i = 0; i < 120; i++) state = stepStreetFollow(state, held, { heading: -Math.PI / 2, speed: 60, contacts: [street(Math.PI / 2)], dt: 1 / 60 }).state;
  assert.equal(state.turning, null, 'the turn completes');
  step = stepStreetFollow(state, held, { heading: -Math.PI / 2, speed: 60, contacts: [street(Math.PI / 2), street(0, 2)], dt: 1 / 60 });
  assert.equal(step.state.turning, null, 'still holding: the next left is not taken');
  step = stepStreetFollow(step.state, none, { heading: -Math.PI / 2, speed: 60, contacts: [street(Math.PI / 2)], dt: 1 / 60 });
  step = stepStreetFollow(step.state, held, { heading: -Math.PI / 2, speed: 60, contacts: [street(Math.PI / 2), street(0, 2)], dt: 1 / 60 });
  assert.ok(step.state.turning != null, 'a fresh press takes it');
}
{
  // A slight kink is not a turn unless it is a fork.
  const kink = stepStreetFollow(riding(), { ...none, left: true }, { heading: 0, speed: 60, contacts: [street(-deg(28), 2, 18, 100, 50)], dt: 1 / 60 });
  assert.equal(kink.state.turning, null, 'a 28° kink with nothing else is just the street');
  const fork = stepStreetFollow(riding(), { ...none, left: true }, { heading: 0, speed: 60, contacts: [street(-deg(28), 2, 18, 100, 50), street(deg(20), 2, 18, 100, 50)], dt: 1 / 60 });
  assert.ok(fork.state.turning != null && fork.state.turning < 0, 'at a fork, left takes the left branch');
}
{
  // A way never branches: the way underfoot bending sharply is not a turn.
  const bend = stepStreetFollow(riding(), { ...none, left: true }, {
    heading: 0, speed: 60, dt: 1 / 60,
    contacts: [{ ...street(0, 0, 18, 100, 99), segIdx: 7 }, { ...street(-deg(60), 2, 18, 100, 0), segIdx: 7 }],
  });
  assert.equal(bend.state.turning, null, 'a 60° bend of the same way does not spend a queued left');
  // A gentle split between two ways of one name is that street, not a fork.
  const split = stepStreetFollow(riding(), { ...none, left: true }, {
    heading: 0, speed: 60, dt: 1 / 60,
    contacts: [{ ...street(0, 2, 18, 100, 50), segIdx: 1, name: 'Prinsengracht' }, { ...street(-deg(35), 2, 18, 100, 50), segIdx: 2, name: 'Prinsengracht' }],
  });
  assert.equal(split.state.turning, null, 'a 35° Prinsengracht split is not a fork');
}
{
  // A queue expires after QUEUE_HOLD_SECONDS when no junction comes.
  let state = stepStreetFollow(riding(), { ...none, left: true }, { heading: 0, speed: 100, contacts: [street(0)], dt: 1 / 60 }).state;
  for (let i = 0; i < 60 * 5; i++) state = stepStreetFollow(state, none, { heading: 0, speed: 100, contacts: [street(0)], dt: 1 / 60 }).state;
  assert.equal(state.queuedTurn, 0, 'an untaken turn expires');
}
{
  // T-junction, nothing queued: wait for a choice instead of picking a side.
  const contacts = [street(0, 20, 18), street(Math.PI / 2, 2, 18)];
  const { command } = stepStreetFollow(riding(), none, { heading: 0, speed: 10, contacts: [street(Math.PI / 2, 2, 18)], dt: 1 / 60 });
  assert.equal(command.speedFraction, 0, 'stops at a T');
  assert.ok(command.awaitingChoice, 'and asks');
  void contacts;
  // A bend (the span underfoot ends, the next one turns off) is simply
  // followed: the incoming span offers no way on past its end, and the new
  // span only away from the vertex.
  const bend = stepStreetFollow(riding(), none, {
    heading: 0, speed: 100, dt: 1 / 60,
    contacts: [street(0, 0, 18, 100, 98), street(deg(80), 2, 18, 100, 0)],
  }).command;
  assert.ok(bend.targetHeading != null && Math.abs(bend.targetHeading - deg(80)) < 1e-9 && bend.speedFraction > 0, 'a bend is followed without asking');
  // A dead end: nothing past the end of the span. Stop rather than ride on.
  const deadEnd = stepStreetFollow(riding(), none, { heading: 0, speed: 10, contacts: [street(0, 0, 18, 100, 98)], dt: 1 / 60 }).command;
  assert.equal(deadEnd.speedFraction, 0, 'a dead end stops the bike');
}
{
  // T-junction tap (L1's iPhone ride, 2026-10-31): stopped at a T, one frame
  // of a side button commits the turn and the bike goes. It used to only
  // queue it: stopped short of the cross street's centreline the bike never
  // came within COMMIT_MIN, so it waited until the side was held long enough
  // to pivot. A phone player taps.
  const stem = { ...street(0, 0, 18, 100, 99), segIdx: 1, name: 'Stem' };
  const cross = { ...street(Math.PI / 2, 12, 18), segIdx: 2, name: 'Cross' };
  const ctx = { heading: 0, speed: 0, contacts: [stem, cross], dt: 1 / 60 };
  const waiting = stepStreetFollow(riding(), none, ctx);
  assert.ok(waiting.command.awaitingChoice && waiting.command.speedFraction === 0, 'stopped at the T, waiting for a side');
  const tap = stepStreetFollow(waiting.state, { ...none, right: true }, ctx);
  assert.ok(tap.state.turning != null && Math.abs(normalizeAngle(tap.state.turning - Math.PI / 2)) < 1e-9, 'one frame of right commits the right turn');
  assert.ok(tap.command.speedFraction > 0 && !tap.command.awaitingChoice && tap.state.queuedTurn === 0, 'and rides: no longer waiting, nothing left queued');
  const after = stepStreetFollow(tap.state, none, { ...ctx, heading: deg(20) });
  assert.ok(after.state.turning != null && after.command.speedFraction > 0, 'released, the turn carries on');
  // A tap queued before stopping commits the moment the bike is slow.
  const early = stepStreetFollow(riding(), { ...none, left: true }, { ...ctx, speed: 120, contacts: [{ ...street(0, 0, 18, 200, 100), segIdx: 1 }] }).state;
  const arrive = stepStreetFollow(early, none, { ...ctx, speed: 20 });
  assert.ok(arrive.state.turning != null && Math.abs(normalizeAngle(arrive.state.turning + Math.PI / 2)) < 1e-9, 'a left tapped on the way in is taken once stopped at the T');
  // Standing across a street (a spawn): both ways along the way underfoot are
  // sides, and a tap picks one.
  const across = { ...street(Math.PI, 0, 16, 745, 452), segIdx: 9, name: 'Polonceau-kade' };
  const spawn = { heading: -Math.PI / 2, speed: 0, contacts: [across], dt: 1 / 60 };
  const asked = stepStreetFollow(riding(), none, spawn);
  assert.ok(asked.command.awaitingChoice, 'across a street: waiting for a side');
  const go = stepStreetFollow(asked.state, { ...none, right: true }, spawn);
  assert.ok(go.state.turning != null && Math.abs(normalizeAngle(go.state.turning - 0)) < 1e-9, 'a right tap rides along the street to the right');
  // Moving, the way underfoot bending is still never a queued turn.
  const bendMoving = stepStreetFollow(riding(), { ...none, left: true }, {
    heading: 0, speed: 60, dt: 1 / 60,
    contacts: [{ ...street(0, 0, 18, 100, 99), segIdx: 7 }, { ...street(-deg(60), 2, 18, 100, 0), segIdx: 7 }],
  });
  assert.equal(bendMoving.state.turning, null, 'at speed a same-way bend does not spend the queue');
  // A tap toward a side with no street at the T: nothing to take; still waits.
  const noStreet = stepStreetFollow(waiting.state, { ...none, left: true }, { ...ctx, contacts: [stem, { ...cross, angle: Math.PI / 2, length: 100, along: 0 }] });
  assert.equal(noStreet.state.turning, null, 'no street on the tapped side: no turn');
}
{
  // Back: a tap turns round once slow; a hold stops.
  let step = stepStreetFollow(riding(), { ...none, back: true }, { heading: 0, speed: 200, contacts: [street(0)], dt: 1 / 60 });
  step = stepStreetFollow(step.state, none, { heading: 0, speed: 200, contacts: [street(0)], dt: 1 / 60 });
  assert.ok(step.state.uTurnPending && step.command.brake === 1 && !step.command.turnAround, 'a tap brakes first');
  step = stepStreetFollow(step.state, none, { heading: 0, speed: 5, contacts: [street(0)], dt: 1 / 60 });
  assert.ok(step.command.turnAround, 'then swings round once slow');
  let hold = riding();
  let last = stepStreetFollow(hold, { ...none, back: true }, { heading: 0, speed: 100, contacts: [street(0)], dt: 1 / 60 });
  for (let i = 0; i < 30; i++) last = stepStreetFollow(last.state, { ...none, back: true }, { heading: 0, speed: 100, contacts: [street(0)], dt: 1 / 60 });
  assert.ok(last.command.brake === 1 && last.command.speedFraction === 0, 'held back stops');
  last = stepStreetFollow(last.state, none, { heading: 0, speed: 0, contacts: [street(0)], dt: 1 / 60 });
  assert.ok(!last.state.uTurnPending && last.command.speedFraction > 0, 'releasing a hold rides on, no turn-around');
  hold = last.state;
  void hold;
}
{
  // Off the network the buttons steer directly.
  const { command } = stepStreetFollow(riding(), { ...none, left: true }, { heading: 0, speed: 100, contacts: [street(0, 80, 18)], dt: 1 / 60 });
  assert.ok(command.steer < 0 && command.targetHeading == null, 'free steer off the network');
}
{
  // The turn buttons, upright and on its side: inside their box and the screen, apart from each other, a thumb's size, and
  // upright clear of the middle of the screen, where the bike and the road are.
  for (const [width, height, orientation] of [[390, 844, 'portrait'], [402, 681, 'portrait'], [320, 568, 'portrait'], [844, 390, 'landscape']] as const) {
    const layout = dpadLayout({ width, height, mode: 'compact', orientation, touch: true, safeBottom: 20, streetPad: true } as never)!;
    const { left, right, back } = layout.buttons!;
    const b = layout.bounds;
    const middle = (r: typeof left) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 });
    for (const rect of [left, right, back]) {
      assert.ok(rect.x >= b.x - 0.01 && rect.y >= b.y - 0.01 && rect.x + rect.width <= b.x + b.width + 0.01 && rect.y + rect.height <= b.y + b.height + 0.01, 'the buttons stay in their box');
      assert.ok(rect.width >= 44 && rect.y + rect.height <= height - 20, 'a thumb fits, above the home bar');
    }
    for (const [one, two] of [[left, right], [left, back], [right, back]]) {
      assert.ok(Math.hypot(middle(one).x - middle(two).x, middle(one).y - middle(two).y) >= (one.width + two.width) / 2 + 4, 'the buttons stand apart');
    }
    assert.equal(streetPadButtonAt(middle(left), layout), 'left');
    assert.equal(streetPadButtonAt(middle(right), layout), 'right');
    assert.equal(streetPadButtonAt(middle(back), layout), 'back');
    assert.equal(streetPadButtonAt({ x: right.x + right.width + 200, y: right.y }, layout), 'right', 'a wandering thumb keeps the nearest button');
    if (orientation === 'portrait') {
      // The place card lies along the bottom edge (CARD_STRIP), so the buttons stand above it, in the corners: the bike
      // and its road keep the middle.
      assert.ok(left.y + left.height <= height - CARD_STRIP && right.y + right.height <= height - CARD_STRIP, 'the buttons clear the card');
      assert.ok(left.x + left.width < width * 0.32 && Math.min(right.x, back.x) > width * 0.68, 'the road between the buttons stays free');
      assert.ok(!isInsideDpad({ x: (left.x + left.width + back.x) / 2, y: left.y + 5 }, layout), 'between the buttons the map can be tapped');
    }
  }
  const stick = dpadLayout({ width: 390, height: 844, mode: 'compact', orientation: 'portrait', touch: true, safeBottom: 20 } as never)!;
  assert.equal(stick.buttons, null);
  assert.equal(streetPadButtonAt({ x: 10, y: 10 }, stick), null);
}
{
  // Camera: small heading wobble does not yaw the view at all; a turn-around
  // pans no faster than the cap.
  const yaw = { following: false };
  let rotation = 0;
  let moved = 0;
  for (let i = 0; i < 600; i++) {
    const wobble = deg(6) * Math.sin(i / 7);
    const next = stepCameraYaw(rotation, wobble, 1 / 60, yaw);
    moved += Math.abs(next - rotation);
    rotation = next;
  }
  assert.equal(moved, 0, 'a ±6° steering wobble leaves the camera still');
  let maxRate = 0;
  for (let i = 0; i < 600; i++) {
    const next = stepCameraYaw(rotation, Math.PI, 1 / 60, yaw);
    maxRate = Math.max(maxRate, Math.abs(next - rotation) * 60);
    rotation = next;
  }
  assert.ok(maxRate <= CAMERA_YAW_DEFAULT.maxRate + 1e-9, `turn-around yaw capped (${(maxRate * 180 / Math.PI).toFixed(0)}°/s)`);
  assert.ok(Math.abs(normalizeAngle(rotation - Math.PI)) < deg(1.01), 'and it arrives');
}

{
  // Look-ahead: a way digitised as short pieces zig-zagging ±15° about due
  // east is aimed along, not piece by piece; a real right-angle bend is
  // followed, not cut; and a queued side never takes the street back.
  const spansOf = (points: [number, number][], segIdx = 0) => points.slice(1).map((b, i) => ({
    a: { x: points[i][0], y: points[i][1] }, b: { x: b[0], y: b[1] }, segIdx: segIdx + i, ptIdx: 0, width: 30,
  }));
  const probeOf = (spans: ReturnType<typeof spansOf>) => (x: number, y: number) => contactsAt(spans, x, y).map(c => ({ ...c, name: 'Gracht' }));
  const zigzag: [number, number][] = [];
  for (let i = 0; i <= 12; i++) zigzag.push([i * 24, i % 2 ? 6.4 : 0]);
  const chord = lookAheadHeading(probeOf(spansOf(zigzag)), { x: 0, y: 0, heading: Math.atan2(6.4, 24), name: 'Gracht', segIdx: 0 });
  assert.ok(chord != null && Math.abs(chord) < deg(7), `aims down the zig-zag (${chord == null ? 'null' : (chord * 180 / Math.PI).toFixed(1)}°), not along its first 15° piece`);
  const corner = spansOf([[0, 0], [60, 0], [60, 200]]);
  const atCorner = lookAheadHeading(probeOf(corner), { x: 30, y: 0, heading: 0, name: 'Gracht', segIdx: 0 });
  assert.ok(atCorner == null || Math.abs(atCorner) < deg(12), `a right-angle bend is not cut (${atCorner == null ? 'local' : (atCorner * 180 / Math.PI).toFixed(1)}°)`);
  const back = { heading: Math.PI - deg(30), turn: -(Math.PI - deg(30)), dist: 0, width: 30, segIdx: 7, name: 'Gracht' };
  const side = { heading: -Math.PI / 2, turn: -Math.PI / 2, dist: 0, width: 30, segIdx: 8, name: 'Dwarsstraat' };
  assert.equal(queuedTurnChoice([back], -1, 0, 3, 'Gracht'), null, 'a queued left never runs back up the street underfoot');
  assert.equal(queuedTurnChoice([back, side], -1, 0, 3, 'Gracht'), side, 'the cross street is the left');
}

// --- rides through real junctions ---------------------------------------
type RoutingStreet = { name: string; highway?: string; type?: string; path?: [number, number][]; paths?: [number, number][][] };
const routing = JSON.parse(await readFile('public/data/extracts/amsterdam/streets-routing.json', 'utf8')) as RoutingStreet[];
// The boat's network, as osm-loader.js builds it from water.json: canals are
// `canal`, everything else `river`, with constants.js's widths.
const water = JSON.parse(await readFile('public/data/extracts/amsterdam/water.json', 'utf8')) as RoutingStreet[];
const WATER_WIDTHS: Record<string, number> = { canal: 32, river: 46, dock: 50 };
const ROAD_WIDTHS: Record<string, number> = {
  primary: 30, secondary: 26, tertiary: 21, residential: 18, unclassified: 17, living_street: 16,
  service: 13, busway: 18, cycleway: 9, pedestrian: 14, footway: 7, path: 8,
};
const pathsOf = (street: RoutingStreet) => street.paths ?? (street.path ? [street.path] : []);
const metres = (a: [number, number], b: [number, number]) => Math.hypot((a[0] - b[0]) * 111_320, (a[1] - b[1]) * 111_320 * Math.cos(a[0] * Math.PI / 180));

/** The junction of two named streets: their closest pair of vertices. */
function junctionOf(a: string, b: string, features: RoutingStreet[] = routing): [number, number] {
  let best: { d: number; p: [number, number] } = { d: Infinity, p: [0, 0] };
  const pa = features.filter(s => s.name === a).flatMap(pathsOf).flat();
  const pb = features.filter(s => s.name === b).flatMap(pathsOf).flat();
  for (const p of pa) for (const q of pb) { const d = metres(p, q); if (d < best.d) best = { d, p }; }
  assert.ok(best.d < 15, `${a} meets ${b} (${best.d.toFixed(1)} m)`);
  return best.p;
}

function world(centre: [number, number], radius = 400, onWater = false) {
  const ways: OsmWay[] = [];
  (onWater ? water : routing).forEach((s, si) => pathsOf(s).forEach((p, pi) => {
    if (p.length < 2) return;
    if (p.length > 3 && p[0][0] === p.at(-1)![0] && p[0][1] === p.at(-1)![1]) return;
    if (!p.some(q => metres(q, centre) < radius)) return;
    const highway = onWater ? (s.type === 'canal' ? 'canal' : 'river') : s.highway || 'residential';
    ways.push({ id: `${si}:${pi}`, nodes: p.map(([lat, lon]) => ({ lat, lon })), tags: { name: s.name, highway }, highway } as unknown as OsmWay);
  }));
  const centreLL = { lat: centre[0], lon: centre[1] };
  const built = buildRoadSegments(ways, centreLL, { simplificationToleranceDegrees: 0.00003, roadWidths: onWater ? WATER_WIDTHS : ROAD_WIDTHS, defaultRoadWidth: 32 });
  const index = buildRoadSpatialIndex(built.segments, 100);
  const toWorld = (lat: number, lon: number) => {
    const p = projectToWorld({ lat, lon }, centreLL);
    return { x: p.x + built.offset.x, y: p.y + built.offset.y };
  };
  // Named, as road-network.js getRoadContacts gives them to the player.
  const contacts = (x: number, y: number) => contactsAt(roadsNear(index, x, y, 2), x, y)
    .map(c => ({ ...c, name: built.segments[c.segIdx]?.name || '' }));
  const nameAt = (x: number, y: number, heading: number) => {
    let best: { name: string; score: number } = { name: '', score: Infinity };
    for (const c of contacts(x, y)) {
      if (c.dist > c.width) continue;
      const off = Math.abs(normalizeAngle(2 * (c.angle - heading))) / 2;
      const score = c.dist + off * 40;
      if (score < best.score) best = { name: built.segments[c.segIdx].name || '', score };
    }
    return best.name;
  };
  const nameOf = (segIdx: number) => built.segments[segIdx]?.name || '';
  return { toWorld, contacts, nameAt, nameOf };
}

/** rad — the smallest turn whose undoing counts as a heading reversal. */
const WOBBLE_LEG = (0.5 * Math.PI) / 180;

type Ride = { finalName: string; maxExcess: number; seconds: number; headingReversals: number; maxCameraRate: number; cameraTravel: number; moved: number; waitedBeforePress: boolean };
/** `pressFrom`: when the press starts (s); `keepHeading`: start facing `toward` exactly (a spawn across the street). */
type RideOptions = { pressFrom?: number; keepHeading?: boolean };

/** Ride from `from` toward `toward` along `startStreet`, pressing `press`
 *  for the first `pressSeconds`, for `seconds`. */
function ride(w: ReturnType<typeof world>, from: [number, number], toward: [number, number], press: Partial<StreetFollowButtons>, seconds: number, pressSeconds = 0.4, startName = '', options: RideOptions = {}): Ride {
  const pressFrom = options.pressFrom ?? 0;
  const a = w.toWorld(from[0], from[1]);
  const b = w.toWorld(toward[0], toward[1]);
  let x = a.x, y = a.y, heading = Math.atan2(b.y - a.y, b.x - a.x);
  // Start on the street's own tangent, as the game does.
  // On the named street, as a route start is.
  const start = w.contacts(x, y).filter(c => !startName || w.nameOf(c.segIdx) === startName).sort((p, q) => p.dist - q.dist)[0];
  if (start && !options.keepHeading) {
    const along = [start.angle, start.angle + Math.PI].sort((p, q) => Math.abs(normalizeAngle(p - heading)) - Math.abs(normalizeAngle(q - heading)))[0];
    heading = along;
  }
  let state = riding();
  const yaw = { following: false };
  let camera = heading;
  let waitedBeforePress = false;
  let speed = 0, maxExcess = 0, maxCameraRate = 0, cameraTravel = 0, legSign = 0, leg = 0, reversals = 0;
  const dt = 1 / 60, maxSpeed = 260;
  for (let t = 0; t < seconds; t += dt) {
    const buttons = { ...none, ...(t >= pressFrom && t < pressFrom + pressSeconds ? press : {}) };
    const contacts = w.contacts(x, y);
    const step = stepStreetFollow(state, buttons, { heading, speed, contacts, dt, probe: smooth ? w.contacts : undefined });
    state = step.state;
    const c = step.command;
    if (t < pressFrom && c.awaitingChoice && Math.abs(speed) < 1) waitedBeforePress = true;
    let cruise = c.brake > 0 ? 0 : c.speedFraction;
    if (c.targetHeading != null) {
      cruise *= alignmentSpeedScale(c.targetHeading - heading);
      const next = turnToward(heading, c.targetHeading, STREET_TURN_RATE * dt);
      // A reversal is a swing back after a turn of at least half a degree;
      // sub-degree flicker is not a wobble anyone could see.
      const turned = normalizeAngle(next - heading);
      const sign = Math.sign(turned);
      if (sign && sign !== legSign) {
        if (legSign && Math.abs(leg) >= WOBBLE_LEG) reversals++;
        legSign = sign; leg = 0;
      }
      leg += turned;
      heading = next;
    }
    speed += (maxSpeed * cruise - speed) * Math.min(1, dt * 4);
    x += Math.cos(heading) * speed * dt;
    y += Math.sin(heading) * speed * dt;
    let excess = Infinity;
    for (const k of w.contacts(x, y)) excess = Math.min(excess, k.dist - k.width);
    if (process.env.SF_DEBUG && Math.round(t * 60) % 6 === 0) {
      console.log(t.toFixed(2), x.toFixed(0), y.toFixed(0), (heading * 180 / Math.PI).toFixed(0), speed.toFixed(0), excess.toFixed(1), state.queuedTurn, state.turning == null ? '-' : (state.turning * 180 / Math.PI).toFixed(0), c.awaitingChoice ? 'WAIT' : '', w.nameAt(x, y, heading));
    }
    maxExcess = Math.max(maxExcess, excess);
    const nextCamera = stepCameraYaw(camera, heading, dt, yaw);
    maxCameraRate = Math.max(maxCameraRate, Math.abs(normalizeAngle(nextCamera - camera)) / dt);
    cameraTravel += Math.abs(normalizeAngle(nextCamera - camera));
    camera = nextCamera;
  }
  return { finalName: w.nameAt(x, y, heading), maxExcess, seconds, headingReversals: reversals, maxCameraRate, cameraTravel, moved: Math.hypot(x - a.x, y - a.y), waitedBeforePress };
}

/**
 * The painted arrow (roadArrow.ts) against the ride itself: ride on from a spot and hold every arrow to its word, i.e. the
 * bike passes over the arrow's far end. With `turns` a side is pressed at every other arrow. Returns the arrows kept and broken.
 */
function arrowsKept(w: ReturnType<typeof world>, from: { x: number; y: number }, heading: number, seconds: number, turns: boolean): { kept: number; broken: string[]; ms: number; plans: number } {
  let { x, y } = from, state = riding(), speed = 160, press = 0, pressSide = 1, n = 0, ms = 0, plans = 0;
  const arrow = new RoadArrow(), dt = 1 / 60, maxSpeed = 351;
  let promise: { x: number; y: number; at: ArrowPoint; best: number } | null = null;
  const out = { kept: 0, broken: [] as string[] };
  const settle = () => { if (promise) { if (promise.best < 14) out.kept++; else out.broken.push(`from ${promise.x.toFixed(0)},${promise.y.toFixed(0)} to ${promise.at.x.toFixed(0)},${promise.at.y.toFixed(0)}: missed by ${promise.best.toFixed(0)} px`); promise = null; } };
  for (let t = 0; t < seconds; t += dt) {
    const buttons = { ...none, left: press > 0 && pressSide < 0, right: press > 0 && pressSide > 0 };
    press -= dt;
    const step = stepStreetFollow(state, buttons, { heading, speed, contacts: w.contacts(x, y), dt, probe: w.contacts });
    state = step.state;
    const c = step.command;
    const t0 = performance.now();
    const view = arrow.step({ x, y, heading, speed, maxSpeed }, state, w.contacts, dt);
    ms += performance.now() - t0; plans++;
    // The first sight of an arrow is its promise; one that the rider changes by pressing is a new one.
    const end = view && view.paths.length === 1 && view.opacity > 0.9 ? view.paths[0][view.paths[0].length - 1] : null;
    if (end && !promise) {
      n++;
      if (turns && n % 2 && !state.queuedTurn && state.turning == null) { press = 0.2; pressSide = -pressSide; }
      else if (press < -0.5) promise = { x, y, at: end, best: Infinity };
    }
    if (promise) {
      promise.best = Math.min(promise.best, Math.hypot(x - promise.at.x, y - promise.at.y));
      if (promise.best < 14 || Math.hypot(x - promise.x, y - promise.y) > 300) settle();
    }
    if (c.awaitingChoice && Math.abs(speed) < 1 && press < -0.5) { press = 0.2; pressSide = -pressSide; promise = null; }
    else if (c.speedFraction === 0 && Math.abs(speed) < 1) break;
    let cruise = c.speedFraction;
    if (c.targetHeading != null) { cruise *= alignmentSpeedScale(c.targetHeading - heading); heading = turnToward(heading, c.targetHeading, STREET_TURN_RATE * dt); }
    speed = c.awaitingChoice && offRoad(w.contacts(x, y)) ? 0 : bikeSpeed(speed, maxSpeed * cruise, c.brake, dt);
    x += Math.cos(heading) * speed * dt; y += Math.sin(heading) * speed * dt;
    ({ x, y } = keptOnRoad(w.contacts(x, y), x, y));
  }
  return { ...out, ms, plans };
}

const summary: string[] = [];
const report = (label: string, r: Ride) => summary.push(`${label}: on ${r.finalName}, max excess ${r.maxExcess.toFixed(1)} px, camera ≤${(r.maxCameraRate * 180 / Math.PI).toFixed(0)}°/s travel ${(r.cameraTravel * 180 / Math.PI).toFixed(0)}°, heading reversals ${r.headingReversals}`);

{
  // Named junction: Leidsestraat × Keizersgracht, riding north-east up
  // Leidsestraat from the Prinsengracht. Straight on stays on Leidsestraat;
  // a right queued well before the corner ends on Keizersgracht.
  const junction = junctionOf('Leidsestraat', 'Keizersgracht');
  const w = world(junction);
  const leidse = routing.filter(s => s.name === 'Leidsestraat').flatMap(pathsOf).flat();
  // A Leidsestraat vertex ~60 m before the junction, on the Prinsengracht side.
  const prinsen = junctionOf('Leidsestraat', 'Prinsengracht');
  const before = leidse
    .filter(p => metres(p, junction) > 40 && metres(p, junction) < 90 && metres(p, prinsen) < metres(junction, prinsen))
    .sort((p, q) => metres(p, prinsen) - metres(q, prinsen))[0];
  assert.ok(before, 'a start on Leidsestraat before the Keizersgracht');
  const straight = ride(w, before, junction, {}, 3);
  report('Leidsestraat straight', straight);
  assert.equal(straight.finalName, 'Leidsestraat', 'nothing queued: straight across the Keizersgracht');
  assert.equal(straight.cameraTravel, 0, 'riding a straight street never yaws the camera');
  if (process.env.SF_DEBUG) console.log('--- right');
  const right = ride(w, before, junction, { right: true }, 4);
  report('Leidsestraat → right', right);
  const left = ride(w, before, junction, { left: true }, 4);
  report('Leidsestraat → left', left);
  assert.equal(right.finalName, 'Keizersgracht', 'right queued: onto the Keizersgracht');
  assert.equal(left.finalName, 'Keizersgracht', 'left queued: onto the Keizersgracht the other way');
  for (const r of [straight, right, left]) {
    assert.ok(r.maxExcess < 6, `the bike stays inside a corridor without the guard (${r.maxExcess.toFixed(1)} px)`);
    assert.ok(r.maxCameraRate <= CAMERA_YAW_DEFAULT.maxRate + 1e-6, 'camera yaw stays under the cap');
    assert.ok(r.headingReversals <= 2, `no heading wobble (${r.headingReversals} reversals)`);
  }
}

{
  // Named ride: along the Keizersgracht's curve east of the Leidsestraat with
  // nothing pressed. The ring bends gently at every bridge; the bike must
  // keep to it (straight on wins at each cross street) and the camera must
  // turn in a few calm steps, not a continuous wobble.
  const start = junctionOf('Leidsestraat', 'Keizersgracht');
  const w = world(start, 700);
  const kg = routing.filter(s => s.name === 'Keizersgracht').flatMap(pathsOf).flat();
  const east = kg.filter(p => metres(p, start) > 30 && metres(p, start) < 160 && p[1] > start[1])
    .sort((p, q) => metres(p, start) - metres(q, start));
  assert.ok(east.length >= 2, 'Keizersgracht vertices east of the Leidsestraat');
  if (process.env.SF_DEBUG) console.log('--- ring');
  const r = ride(w, east[0], east.at(-1)!, {}, 8, 0.4, 'Keizersgracht');
  report('Keizersgracht ring, hands off', r);
  assert.equal(r.finalName, 'Keizersgracht', 'hands off, the bike stays on the canal ring');
  assert.ok(r.maxExcess < 6, `inside the corridor (${r.maxExcess.toFixed(1)} px)`);
  assert.ok(r.maxCameraRate <= CAMERA_YAW_DEFAULT.maxRate + 1e-6, 'camera yaw capped');
}

{
  // Named junction: Utrechtsestraat × Prinsengracht, riding south from the
  // Keizersgracht. Left and right both reach the Prinsengracht.
  const junction = junctionOf('Utrechtsestraat', 'Prinsengracht');
  const w = world(junction);
  const kj = junctionOf('Utrechtsestraat', 'Keizersgracht');
  // Kerkstraat crosses between the two canals: a turn queued before it is
  // taken there ("the next corner"), so start between Kerkstraat and the
  // Prinsengracht for the Prinsengracht turns.
  const kerk = junctionOf('Utrechtsestraat', 'Kerkstraat');
  const lerp = (f: number): [number, number] => [kerk[0] + (junction[0] - kerk[0]) * f, kerk[1] + (junction[1] - kerk[1]) * f];
  const before = lerp(0.3);
  assert.ok(metres(before, junction) > 20, `room to slow before the Prinsengracht (${metres(before, junction).toFixed(0)} m)`);
  for (const side of ['left', 'right'] as const) {
    if (process.env.SF_DEBUG) console.log('--- utrecht', side, before, kerk, junction);
    const r = ride(w, before, junction, { [side]: true }, 4, 0.4, 'Utrechtsestraat');
    report(`Utrechtsestraat → ${side}`, r);
    assert.equal(r.finalName, 'Prinsengracht', `${side} queued: onto the Prinsengracht`);
    assert.ok(r.maxExcess < 6, `inside the corridor (${r.maxExcess.toFixed(1)} px)`);
  }
  const straight = ride(w, before, junction, {}, 1.5, 0.4, 'Utrechtsestraat');
  report('Utrechtsestraat straight', straight);
  assert.equal(straight.finalName, 'Utrechtsestraat', 'nothing queued: straight across');
}

{
  // Named canal junction (boats follow the water the same way): along the
  // Prinsengracht to the Leidsegracht. Straight on stays on the Prinsengracht;
  // a queued turn takes the Leidsegracht, whose mouth is on one side only.
  const junction = junctionOf('Prinsengracht', 'Leidsegracht', water);
  const w = world(junction, 600, true);
  const prinsen = water.filter(s => s.name === 'Prinsengracht').flatMap(pathsOf).flat();
  const leidse = water.filter(s => s.name === 'Leidsegracht').flatMap(pathsOf).flat();
  const mouth = leidse.filter(p => metres(p, junction) > 30).sort((p, q) => metres(p, junction) - metres(q, junction))[0];
  const approaches = prinsen.filter(p => metres(p, junction) > 60 && metres(p, junction) < 140);
  assert.ok(approaches.length && mouth, 'Prinsengracht approaches and a Leidsegracht mouth');
  if (process.env.SF_DEBUG) console.log('boat junction', junction, w.toWorld(junction[0], junction[1]), 'mouth', w.toWorld(mouth[0], mouth[1]), 'from', approaches.map(a => w.toWorld(a[0], a[1])));
  const straightOn = ride(w, approaches[0], junction, {}, 3, 0.4, 'Prinsengracht');
  report('Prinsengracht by boat, hands off', straightOn);
  assert.equal(straightOn.finalName, 'Prinsengracht', 'hands off, the boat keeps to the canal ring');
  assert.ok(straightOn.maxExcess < 6, `inside the water (${straightOn.maxExcess.toFixed(1)} px)`);
  // The Leidsegracht crosses here: left is its north-east arm, right its
  // south-west arm. Before the same-way and same-name rules, a queued left was
  // spent on a 35° bend of the Prinsengracht itself (2026-10-29).
  for (const side of ['left', 'right'] as const) {
    if (process.env.SF_DEBUG) console.log('--- boat', side);
    const r = ride(w, approaches[0], junction, { [side]: true }, 6, 0.4, 'Prinsengracht');
    report(`Prinsengracht → ${side} by boat`, r);
    assert.equal(r.finalName, 'Leidsegracht', `${side} queued: into the Leidsegracht`);
    assert.ok(r.maxExcess < 6, `inside the water through the turn (${r.maxExcess.toFixed(1)} px)`);
    assert.ok(r.maxCameraRate <= CAMERA_YAW_DEFAULT.maxRate + 1e-6, 'camera yaw capped');
  }
}

{
  // L1's iPhone spawn (engine-own.spec ride(), seeded route, 2026-10-31): the
  // bike starts across Polonceaukade facing north, so street following waits
  // for a side. A single tap of right now rides east along it; nothing pressed
  // still waits; holding right (the old way out) still goes.
  const spawn: [number, number] = [52.385753, 4.872158];
  const north: [number, number] = [spawn[0] + 0.001, spawn[1]];
  const w = world(spawn, 300);
  const opts = { pressFrom: 1, keepHeading: true };
  const tap = ride(w, spawn, north, { right: true }, 4, 1 / 60, '', opts);
  report('Polonceaukade spawn, one-frame right tap', tap);
  assert.ok(tap.waitedBeforePress, 'the spawn waits for a side');
  assert.ok(tap.moved > 150, `one tap and the bike rides (${tap.moved.toFixed(0)} px)`);
  assert.equal(tap.finalName, 'Polonceau-kade', 'along Polonceaukade');
  const still = ride(w, spawn, north, {}, 4, 0, '', opts);
  assert.ok(still.moved < 1, `hands off it keeps waiting (${still.moved.toFixed(1)} px)`);
  const hold = ride(w, spawn, north, { right: true }, 4, 1.2, '', opts);
  report('Polonceaukade spawn, right held 1.2 s', hold);
  assert.ok(hold.moved > 150 && hold.finalName === 'Polonceau-kade', `holding right still goes (${hold.moved.toFixed(0)} px)`);
}

{
  // Reguliersgracht at the Keizersgracht, at a phone's own speed: the quay ends there, so the arrow points both ways. It ran
  // straight on over the water (first film of the arrow, 27 Dec 2026), because the bike was thought to roll on past the cross street.
  const spot: [number, number] = [52.36302, 4.89581], w = world(spot), at = w.toWorld(spot[0], spot[1]);
  for (const ridden of [0, 20, 40]) {
    const plan = planRoadArrow({ x: at.x, y: at.y - ridden, heading: -Math.PI / 2, speed: 206, maxSpeed: 332 }, riding(), w.contacts);
    assert.equal(plan?.paths.length, 2, `both ways on the Reguliersgracht, ${ridden} px on`);
  }
}

{
  // The painted arrow keeps its word: rides on from spots all over the city, nothing pressed and with turns pressed.
  const spots: [number, number][] = [[52.37368, 4.88333], [52.36640, 4.88830], [52.35780, 4.88930], [52.36130, 4.90780], [52.37900, 4.88300],
    [52.36800, 4.86500], [52.35400, 4.85300], [52.38800, 4.87300], [52.36300, 4.93200], [52.33900, 4.89000], [52.38100, 4.63000 + 0.21], [52.31500, 4.95500]];
  let kept = 0, plans = 0, ms = 0;
  const broken: string[] = [];
  for (const spot of spots) {
    const w = world(spot, 500), at = w.toWorld(spot[0], spot[1]);
    for (let k = 0; k < 6; k++) {
      const x = at.x + Math.cos(k * 2.1) * (k * 90), y = at.y + Math.sin(k * 2.1) * (k * 90);
      const under = w.contacts(x, y).sort((p, q) => p.dist - q.dist)[0];
      if (!under || under.dist > under.width) continue;
      for (const turns of [false, true]) {
        const r = arrowsKept(w, { x, y }, under.angle + (k % 2 ? Math.PI : 0), 25, turns);
        kept += r.kept; plans += r.plans; ms += r.ms;
        broken.push(...r.broken.map(b => `${spot.join(',')} spot ${k}${turns ? ' with turns' : ''}: ${b}`));
      }
    }
  }
  summary.push(`painted arrow: ${kept} kept, ${broken.length} broken, ${(ms / plans).toFixed(3)} ms a frame`);
  if (process.env.SF_ARROWS) console.log(broken.join('\n'));
  assert.ok(kept > 150, `enough arrows ridden (${kept})`);
  assert.ok(broken.length <= 0.03 * kept, `arrows not kept: ${broken.length} of ${kept + broken.length}\n${broken.join('\n')}`);
}

console.log(summary.join('\n'));
console.log('street follow: checks passed');
