// Run: node --import tsx --test src/canalRecall/streetIcons/streetIcons.test.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { cityLetters } from './cityLetters';
import { CRUISE_DOCKS, dockModel } from './cruiseDocks';
import { DOCK_FACES } from '../engine/dockSigns';
import { BOAT, CRUISE_MOORINGS, cruiseBoat, cruiseBooth, cruiseJetty } from './cruiseMooring';
import { FISH_STALLS, signRect, stallModel } from './fishStalls';
import { HARBOUR_CRANES, craneAt, craneModel } from './harbourCranes';
import { LAWN_LIZARDS, LIZARDS, LIZARD_BED, RIM_INSIDE, RIM_LIZARDS, RIM_OUTSIDE, lizardBed, lizardGarden, lizardModel } from './lizards';
import { SLOOP, SLOOP_SPOTS, sloopFleet } from './rentalSloops';
import { PLAY_PLACES } from '../playPlaces';
import { IconSoup, yawOf, type IconArrays } from './soup';

const size = (a: IconArrays) => {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  a.positions.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); });
  return { lo, hi };
};

test('boxes, bars and drums face outward', () => {
  const b = new IconSoup();
  b.box(-1, -1, -1, 1, 1, 1, '#ffffff'); b.drum(0, 0, -1, 1, 1, '#ffffff'); b.bar([0, 0, -1], [0, 0, 1], 1, '#ffffff'); b.bar([-1, 0, 0], [1, 0, 0], 1, '#ffffff', 3);
  const a = b.done();
  for (let i = 0; i < a.triangles; i++) {
    const [p, q, r] = [0, 1, 2].map(k => new THREE.Vector3(...a.positions.subarray(i * 9 + k * 3, i * 9 + k * 3 + 3)));
    const n = q.clone().sub(p).cross(r.clone().sub(p)), mid = p.clone().add(q).add(r);
    assert.ok(n.dot(mid) > 0, `triangle ${i}`);
  }
});

test('every crane stands on the ground, reaches its height and stays light', () => {
  for (const c of HARBOUR_CRANES) {
    const m = craneModel(c), parts = [m.still, ...(m.moving ? [m.moving] : [])], z = parts.map(size);
    assert.ok(Math.abs(Math.min(...z.map(s => s.lo[2]))) < 0.6, `${c.id} foot`);
    assert.ok(Math.abs(Math.max(...z.map(s => s.hi[2])) - c.height) < 2.5, `${c.id} top ${Math.max(...z.map(s => s.hi[2]))}`);
    assert.ok(parts.every(p => p.positions.every(Number.isFinite)), c.id);
    assert.ok(parts.reduce((n, p) => n + p.triangles, 0) < 2000, `${c.id} triangles`);
    if (c.works) assert.ok(m.moving && m.motion, `${c.id} works, so something moves`);
  }
});

test('a working part keeps between its ends and moves smoothly', () => {
  for (const c of HARBOUR_CRANES) {
    const m = craneModel(c).motion; if (!m) continue;
    let last = craneAt(m, 0, 0.2);
    for (let t = 0.1; t < m.period; t += 0.1) {
      const now = craneAt(m, t, 0.2);
      assert.ok(Math.abs(now.turn) <= (m.turn ?? 0) + 1e-9);
      if (m.run) assert.ok(now.x >= m.run[0] - 1e-9 && now.x <= m.run[1] + 1e-9);
      assert.ok(Math.abs(now.x - last.x) < 1.2 && Math.abs(now.turn - last.turn) < 0.02, c.id);
      last = now;
    }
  }
});

test('stalls: street furniture in size and weight, the sign over the counter, ids once', () => {
  for (const s of FISH_STALLS) {
    const a = stallModel(s), { lo, hi } = size(a), r = signRect(s);
    assert.ok(lo[2] >= -0.01 && hi[2] < 5, s.id); assert.ok(a.triangles < 2400, `${s.id} ${a.triangles}`);
    assert.ok(r.width < s.width && r.y > s.depth / 2, s.id);
  }
  const ids = [...HARBOUR_CRANES, ...FISH_STALLS].map(i => i.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('a cruise mooring: the boat floats clear of the jetty, the jetty clear of the booth, letters read from outside', () => {
  const boat = cruiseBoat(), b = size(boat.solid);
  assert.ok(b.lo[2] < 0 && b.hi[2] < 2.4 && b.hi[1] <= BOAT.width / 2 + 0.2 && b.hi[0] - b.lo[0] < BOAT.length + 0.6);
  assert.ok(boat.solid.triangles + boat.glass!.triangles < 3000, `${boat.solid.triangles}`);
  for (const m of CRUISE_MOORINGS) {
    const j = size(cruiseJetty(m).solid), t = size(cruiseBooth().solid);
    assert.ok(j.hi[1] < b.lo[1] + 0.05, 'jetty and boat'); assert.ok(-m.booth[1] + t.hi[1] < -m.jetty.quay, 'booth on the quay');
    assert.ok(cruiseJetty(m).solid.triangles < 5000);
  }
  const normal = (c: readonly (readonly number[])[]) => { const [p, q, r] = c.map(v => new THREE.Vector3(...v as [number, number, number])); return q.sub(p).cross(r.sub(p)); };
  for (const l of boat.lettering) assert.ok(normal(l.corners).y * l.corners[0][1] > 0, 'hull side');
  const [front, back, poster] = cruiseBooth().lettering; assert.ok(normal(front.corners).x < 0 && normal(back.corners).x > 0 && normal(poster.corners).x < 0);
});

test('the cruise landings: boats lie clear of each other, every sign has its lettering, each stays light', () => {
  // Every boat in metres east and north of the Dam, so neighbours of another company count too.
  const boats = CRUISE_DOCKS.flatMap(d => d.boats.map((b, i) => {
    const e = (d.at[0] - 4.893) * 111320 * Math.cos(d.at[1] * Math.PI / 180), n = (d.at[1] - 52.373) * 111250, l = Math.hypot(b.bow[0] - b.stern[0], b.bow[1] - b.stern[1]);
    return { id: `${d.id} ${i}`, l, w: b.width ?? 4, x: e + (b.bow[0] + b.stern[0]) / 2, y: n + (b.bow[1] + b.stern[1]) / 2, u: [(b.bow[0] - b.stern[0]) / l, (b.bow[1] - b.stern[1]) / l] };
  }));
  boats.forEach((a, i) => boats.slice(i + 1).forEach(b => {
    // Apart along some side of either boat (bows are pointed: their last tenth may pass).
    const clear = [a, b].some(o => [o.u, [-o.u[1], o.u[0]]].some(ax => {
      const reach = (p: typeof a): number => Math.abs(p.u[0] * ax[0] + p.u[1] * ax[1]) * p.l * 0.45 + Math.abs(p.u[1] * ax[0] - p.u[0] * ax[1]) * p.w / 2;
      return Math.abs((b.x - a.x) * ax[0] + (b.y - a.y) * ax[1]) > reach(a) + reach(b) - 0.25;
    }));
    assert.ok(clear, `${a.id} lies in ${b.id}`);
  }));
  for (const b of boats) assert.ok(b.l > 9 && b.l < 24, `${b.id} ${b.l}`);
  for (const d of CRUISE_DOCKS) {
    const m = dockModel(d), { lo, hi } = size(m.solid); assert.ok(m.solid.triangles < 8500, `${d.id} ${m.solid.triangles}`); assert.ok(lo[2] >= -0.61 && hi[2] < 11, `${d.id} ${lo[2]} ${hi[2]}`);
    assert.ok(m.signs.length); for (const f of m.signs) assert.ok(DOCK_FACES[d.operator][f.face], `${d.id} ${f.face}`);
    for (const p of d.pands) assert.match(p, /^NL\.IMBAG\.Pand\.\d{16}$/);
  }
});

test('rental sloops: no two lie in each other, all float, a fleet stays light', () => {
  for (const s of SLOOP_SPOTS) {
    const hulls = s.boats.map(([e, n, own]) => { const a = (own ?? s.bearing) * Math.PI / 180; return { e, n, u: [Math.sin(a), Math.cos(a)] }; });
    hulls.forEach((a, i) => hulls.slice(i + 1).forEach((b, j) => {
      const dx = b.e - a.e, dy = b.n - a.n, along = Math.abs(dx * a.u[0] + dy * a.u[1]), across = Math.abs(dx * a.u[1] - dy * a.u[0]);
      const turned = Math.abs(a.u[0] * b.u[1] - a.u[1] * b.u[0]) > 0.5; assert.ok(turned || along > SLOOP.length * 0.92 || across > SLOOP.width * 0.8, `${s.id} ${i} ${i + 1 + j}: ${along.toFixed(1)} ${across.toFixed(1)}`);
    }));
    const m = sloopFleet(s), { lo, hi } = size(m); assert.ok(lo[2] < 0 && hi[2] < 1.3); assert.ok(m.triangles / s.boats.length < 320, `${m.triangles / s.boats.length}`);
  }
});

test('the city letters: as wide as on the aerial, taller than a rider, light', () => {
  const a = cityLetters(), { lo, hi } = size(a);
  assert.ok(hi[0] - lo[0] > 29 && hi[0] - lo[0] < 34, `${hi[0] - lo[0]}`); assert.ok(lo[2] >= -0.31 && hi[2] > 2.2 && hi[2] < 3); assert.ok(a.triangles < 4000, `${a.triangles}`);
});

test('the lizards of the Leidseplein: feet on the bed, life-size, inside its outline, rounded and light', () => {
  assert.equal(LIZARDS.length, 35);
  for (const z of LIZARDS) {
    const m = lizardModel(z).done(), { lo, hi } = size(m), id = `${z.kind} at ${z.at}`;
    assert.ok(lo[2] > -0.02 && lo[2] < 0.02, `${id} stands at ${lo[2]}`); assert.ok(hi[2] > 0.12 && hi[2] < 0.5, `${id} is ${hi[2]} high`);
    assert.ok(hi[0] - lo[0] > 0.7 && hi[0] - lo[0] < 1.6, `${id} is ${hi[0] - lo[0]} long`); assert.ok(m.triangles < 1500);
  }
  const within = ([x, y]: readonly [number, number], shape: readonly (readonly [number, number])[]): boolean => shape.reduce((odd, a, i) => { const b = shape[(i + 1) % shape.length]; return (a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] ? !odd : odd; }, false);
  for (const z of RIM_LIZARDS) assert.ok(within(z.at, RIM_OUTSIDE) && !within(z.at, RIM_INSIDE), `on the granite: ${z.at}`);
  for (const z of LAWN_LIZARDS) assert.ok(within(z.at, [...RIM_INSIDE, [8, -4.2], [5.5, -6.8], [3, -8.7], [0, -10]]), `on the lawn: ${z.at}`);
  const bed = size(lizardBed().done()); assert.ok(bed.hi[2] > LIZARD_BED.rim && bed.hi[2] < 1.1); assert.ok(bed.hi[0] - bed.lo[0] < 21);
  const all = lizardGarden(); assert.ok(all.triangles < 56000, `${all.triangles}`); assert.equal(all.normals!.length, all.positions.length);
  for (let i = 0; i < all.normals!.length; i += 3) assert.ok(Math.abs(Math.hypot(...all.normals!.subarray(i, i + 3)) - 1) < 1e-3);
});

test('the layer builds what is near one a frame, turns it to its bearing, stands it on known ground and drops it when far', async () => {
  const g = globalThis as any;
  g.window ??= g; g.window.CanalRecallThree = { THREE }; g.location ??= { href: 'http://localhost/canal-drive/', search: '' };
  const { StreetIconLayer } = await import('../engine/streetIconLayer');
  const mercator = { MercatorCoordinate: { fromLngLat: ([lng, lat]: [number, number]) => ({ x: lng * 68000, y: -lat * 111320, z: 0, meterInMercatorCoordinateUnits: () => 1 }) } };
  let rider: [number, number] = HARBOUR_CRANES[0].at;
  const layer: any = new StreetIconLayer({ triggerRepaint() {} }, mercator, { rider: () => rider });
  layer.load('/data/extracts/amsterdam');
  assert.equal(layer.debug.icons, HARBOUR_CRANES.length + FISH_STALLS.length + CRUISE_MOORINGS.length * 3 + CRUISE_DOCKS.length + SLOOP_SPOTS.length + 2 + PLAY_PLACES.reduce((n, p) => n + p.parts.length, 0));
  assert.equal(layer.hiddenPands().length, 3 + PLAY_PLACES.flatMap(p => p.pands).length + CRUISE_DOCKS.flatMap(d => d.pands).length);
  assert.equal(layer.update(0), 1);
  for (let i = 0; i < 40; i++) layer.update(i);
  const crane = layer.icons[0].built.group;
  assert.ok(crane.visible); assert.ok(Math.abs(crane.rotation.z - yawOf(HARBOUR_CRANES[0].bearing)) < 1e-9);
  let height: number | undefined = 3; layer.setGroundBase(() => height);
  const stood = crane.position.z; assert.ok(stood >= 3 && stood < 3.5);
  height = undefined; layer.refreshGroundBases(); assert.equal(crane.position.z, stood);
  // Finer relief that nobody announced: read again within a moment.
  height = 3.5; layer.update(40); assert.ok(Math.abs(crane.position.z - stood - 0.5) < 1e-9);
  rider = [4.70, 52.30]; assert.equal(layer.update(41), 0); assert.equal(crane.visible, false);
  layer.remove(); assert.equal(layer.scene.children.length, 0);
});

test('nothing shows at a guessed height while its ground is still loading', async () => {
  const { StreetIconLayer } = await import('../engine/streetIconLayer');
  const mercator = { MercatorCoordinate: { fromLngLat: ([lng, lat]: [number, number]) => ({ x: lng * 68000, y: -lat * 111320, z: 0, meterInMercatorCoordinateUnits: () => 1 }) } };
  const layer: any = new StreetIconLayer({ triggerRepaint() {} }, mercator, { rider: () => HARBOUR_CRANES[0].at });
  layer.load('/data/extracts/amsterdam');
  let height: number | undefined; layer.setGroundBase(() => height);
  assert.equal(layer.update(0), 0); assert.equal(layer.icons[0].built.group.visible, false);
  height = 1.2; assert.ok(layer.update(1) > 0); assert.equal(layer.icons[0].built.group.visible, true);
  layer.remove();
});

test('stepped street-icon builds yield across frames when a step exceeds STEP_MS', async () => {
  const { StreetIconLayer } = await import('../engine/streetIconLayer');
  const mercator = { MercatorCoordinate: { fromLngLat: ([lng, lat]: [number, number]) => ({ x: lng * 68000, y: -lat * 111320, z: 0, meterInMercatorCoordinateUnits: () => 1 }) } };
  const dock = CRUISE_DOCKS[0];
  const layer: any = new StreetIconLayer({ triggerRepaint() {} }, mercator, { rider: () => [dock.at[0], dock.at[1]] });
  layer.load('/data/extracts/amsterdam');
  const target = layer.icons.find((i: any) => i.id === dock.id);
  assert.ok(target?.makeSteps, 'dock builds through stepped generator');
  const realNow = performance.now.bind(performance);
  let clock = 1000;
  performance.now = () => { clock += 5; return clock; };
  try {
    layer.update(0);
    assert.equal(target.built, null, 'yields after first step when budget expires');
    for (let k = 1; k < 20 && !target.built; k++) layer.update(k);
    assert.ok(target.built?.group, 'completes across subsequent frames');
  } finally {
    performance.now = realNow;
    layer.remove();
  }
});
