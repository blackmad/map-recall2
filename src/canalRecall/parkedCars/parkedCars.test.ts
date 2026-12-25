import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { FRONT_GREENS, PARKED_CARS, frontGreensOn, itemsRound, parkedCarsOn } from '../engine/streetLifeLayer.js';
import { FRONT_GREENS_EXTRACT, castWall, decodeGreens, encodeGreens, type FrontGreen } from '../frontGreens/extract.js';
import { GREEN_MODEL_IDS, GREEN_SHADE, greenModel } from '../frontGreens/models.js';
import { GroundWait } from '../rendererShared/knownGround.js';
import { CAR_MODEL_IDS, CAR_SHAPES, carModel } from './carModels.js';
import { PARKED_CARS_DEFAULT, PARKED_CARS_EXTRACT, bodyFor, decodeTile, encodeTiles, paintFor, readBay, type BayLook, type ParkedCar } from './extract.js';

type Row = [number, BayLook['mid'], BayLook['bright'], number, BayLook['road'], BayLook['far']];
const EXTRACTS = 'public/data/extracts/amsterdam';

test('the 50 bays of Van Houweningenstraat read as a person labelled them', () => {
  const rows = JSON.parse(readFileSync(new URL('./bays-van-houweningenstraat.json', import.meta.url), 'utf8'));
  const list: Row[] = Array.isArray(rows) ? rows : rows.bays;
  assert.equal(list.length, 50);
  const wrong = list.flatMap(([full, mid, bright, sd, road, far], i) => (readBay({ mid, bright, sd, road, far }).car === !!full ? [] : [i]));
  assert.deepEqual(wrong, []);
});

test('no cars in the game until David asks for them (2026-12-22)', () => {
  assert.equal(PARKED_CARS_DEFAULT, false); assert.equal(parkedCarsOn(), false); assert.equal(frontGreensOn(), true);
});

test('paint: a dark roof that mirrors the sky is not a blue car', () => {
  assert.equal(paintFor([70, 78, 92]), 'black');
  assert.equal(paintFor([225, 228, 230]), 'white');
  assert.equal(paintFor([170, 50, 45]), 'red');
  assert.equal(paintFor([60, 100, 160]), 'blue');
});

test('a body never outgrows its bay', () => {
  for (let i = 0; i < 200; i++) assert.ok(CAR_SHAPES[bodyFor(`bay${i}`, 4.4)].length <= 4.55);
});

const bounds = (p: Float32Array, k: number) => { let lo = Infinity, hi = -Infinity; for (let i = k; i < p.length; i += 3) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); } return [lo, hi]; };
test('every car stands on its wheels, keeps its length and has a light twin', () => {
  for (const id of CAR_MODEL_IDS) {
    const near = carModel(id), far = carModel(id, true);
    for (const m of [near, far]) {
      assert.ok(m.positions.every(Number.isFinite) && m.normals.every(Number.isFinite));
      const [z0] = bounds(m.positions, 2), [x0, x1] = bounds(m.positions, 0);
      assert.ok(Math.abs(z0) < 0.03, `${id} stands at ${z0}`);
      assert.ok(Math.abs(x1 - x0 - CAR_SHAPES[id].length) < 0.15, `${id} is ${x1 - x0} m long`);
    }
    assert.ok(near.triangles <= 1000 && far.triangles <= 600, `${id}: ${near.triangles} / ${far.triangles}`);
  }
});

test('nothing in front of a house grows into it, and every model has its patch', () => {
  const free = new Set(['shrub-big', 'bed', 'picnic', 'scooter', 'hedge']);
  for (const id of GREEN_MODEL_IDS) for (const lo of [false, true]) {
    const m = greenModel(id, lo), [y0] = bounds(m.positions, 1), [z0] = bounds(m.positions, 2);
    assert.ok(m.positions.every(Number.isFinite) && m.normals.every(Number.isFinite));
    // The lowest leaves dip under the paving, out of sight.
    assert.ok(z0 > -0.2, `${id} starts at ${z0}`);
    // A leaf's tip may touch the wall.
    if (!free.has(id)) assert.ok(y0 > -0.3, `${id} reaches ${y0} into the wall`);
    assert.ok(m.triangles <= (lo ? 600 : 2100), `${id}: ${m.triangles}`);
    assert.equal(GREEN_SHADE[id].length, 3);
  }
});

test('tiles round-trip to the decimetre and the centimetre', () => {
  const car: ParkedCar = { model: 'suv', paint: 'navy', lng: 4.87104, lat: 52.37342, yaw: 1 }, [[key, tile]] = [...encodeTiles([car])], [back] = decodeTile(key, tile);
  assert.equal(back.model, 'suv'); assert.equal(back.paint, 'navy');
  assert.ok(Math.abs(back.lng - car.lng) * 68000 < 0.06 && Math.abs(back.lat - car.lat) * 110540 < 0.06 && Math.abs(back.yaw - 1) < 0.01);
  const pot: FrontGreen = { model: 'pot-tree', paint: 'black', lng: 4.87104, lat: 52.37342, yaw: -2, scale: 0.85 }, [[k2, t2]] = [...encodeGreens([pot])], [b2] = decodeGreens(k2, t2);
  assert.equal(b2.model, 'pot-tree'); assert.equal(b2.scale, 0.85);
  assert.ok(Math.abs(b2.lng - pot.lng) * 68000 < 0.006);
});

test('castWall finds the nearest wall and turns its normal to the viewer', () => {
  const hit = castWall([0, 0], [1, 0], [[[9, -5], [9, 5], [12, 5], [12, -5], [9, -5]]])!;
  assert.ok(Math.abs(hit.dist - 9) < 1e-9);
  assert.ok(Math.abs(hit.normal[0] + 1) < 1e-9 && Math.abs(hit.normal[1]) < 1e-9);
  assert.equal(castWall([0, 0], [0, 1], [[[9, -5], [9, 5], [12, 5], [9, -5]]]), null);
});

test('near items take the full shape, those past the radius are left out', () => {
  assert.deepEqual(itemsRound([{ x: 10, y: 0 }, { x: 60, y: 0 }, { x: 500, y: 0 }], 0, 0, { radius: 100, near: 30 }), { near: [0], far: [1] });
  for (const s of [PARKED_CARS, FRONT_GREENS]) for (const r of [s.range.desktop, s.range.touch]) assert.ok(r.near < r.fade && r.fade < r.radius);
});

test('the published tiles decode, and their index lists them', () => {
  for (const [dir, decode] of [[PARKED_CARS_EXTRACT, decodeTile], [FRONT_GREENS_EXTRACT, decodeGreens]] as const) {
    const index = JSON.parse(readFileSync(`${EXTRACTS}/${dir}/index.json`, 'utf8'));
    let n = 0;
    for (const k of index.tiles) { assert.ok(existsSync(`${EXTRACTS}/${dir}/${k}.json`)); const items = decode(k, JSON.parse(readFileSync(`${EXTRACTS}/${dir}/${k}.json`, 'utf8'))); n += items.length; assert.ok(items.every(i => i.model && i.paint && Number.isFinite(i.lng + i.lat + i.yaw))); }
    assert.equal(n, index.cars ?? index.items);
  }
});

test('things left out for want of ground are asked for again once it is there', async () => {
  let known = false, asked = 0;
  const wait = new GroundWait(() => { asked++; }, 5), things = [{ lng: 4.87, lat: 52.37 }], base = () => () => (known ? 1 : null);
  wait.check(things, base);
  await new Promise(r => setTimeout(r, 25)); assert.equal(asked, 0);
  known = true;
  await new Promise(r => setTimeout(r, 25)); assert.equal(asked, 1);
  wait.check(things, base);
  await new Promise(r => setTimeout(r, 25)); assert.equal(asked, 1);
});
