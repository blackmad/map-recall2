// Landmark front pick (landmark-front.ts) pinned on real data: PDOK BAG pand rings (CC0) within 75 m and the
// data.amsterdam.nl panorama capture points (CC-BY) around each landmark, frozen in fixtures/landmark-front/ on
// 2026-12-02. The expected walls were judged on the rectified crops (artifacts/landmark-r6/mont11 in lane
// landmark-r6-20261202); each comment says what the crop showed and what the old pick (front-auto) chose instead.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {lngLatToRd} from '../../src/canalRecall/facade/rdNew.ts';
import {exposedWalls, type Wall} from './select.ts';
import {applyFrontOverride, clearStandoff, pickLandmarkPand, rankFrontWalls, seesWall, sightBlocked, type PandCandidate, type PanoRecord, type Ring} from './landmark-front.ts';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures/landmark-front');
type Fixture = {id: string; centre: {x: number; y: number}; ring?: {x: number; y: number}[]; bagYear?: number; namedPand?: string; pands: {id: string; year: number; ring: number[][]}[]; panos: {timestamp: string; geometry: {coordinates: number[]}}[]};
const load = (id: string): Fixture => JSON.parse(fs.readFileSync(path.join(dir, `${id}.json`), 'utf8'));
const cands = (f: Fixture): PandCandidate[] => f.pands.map(p => ({id: p.id, year: p.year, ring: p.ring.map(([x, y]) => ({x, y}))}));

function front(id: string) {
  const f = load(id), cs = cands(f);
  const {pand} = pickLandmarkPand(cs, {centre: f.centre, ring: f.ring, bagYear: f.bagYear, namedPand: f.namedPand});
  assert.ok(pand, `${id}: a pand`);
  const panos: PanoRecord[] = f.panos.map((p, k) => ({pano_id: `${id}-${k}`, ...p}));
  const rd = panos.map(p => lngLatToRd(p.geometry.coordinates as [number, number]));
  const near = (w: Wall) => panos.filter((_, k) => Math.hypot(rd[k].x - w.mid.x, rd[k].y - w.mid.y) <= 50);
  return {pand: pand!, ranked: rankFrontWalls(pand!, cs, near, ll => lngLatToRd(ll))};
}
const angle = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

test('Zuiderkerk: the tower face on Zuiderkerkstraat (207.6 deg), not the nave behind the houses', () => {
  // old pick: 207.6 / 29.3 / 298.5 by length with no neighbours; the 29 deg and 298 deg walls are court and party walls
  const {pand, ranked} = front('zuiderkerk');
  assert.equal(pand.id, '0363100012171559');
  assert.ok(angle(ranked[0].bearing, 207.6) < 3, `got ${ranked[0].bearing}`);
  assert.ok(Math.abs(ranked[0].wall.len - 9.6) < 0.5);
});

test('Kleine Trippenhuis: the 2.4 m stone front on the Kloveniersburgwal survives the 2 m floor', () => {
  // old: exposedWalls dropped walls under 3 m, so the front (2.4 m) never reached the ranking
  const f = load('kleine-trippenhuis'), cs = cands(f);
  const pand = cs.find(c => c.id === '0363100012171633')!;
  const others = cs.filter(c => c !== pand).map(c => ({...c, height: 0}));
  assert.ok(!exposedWalls({id: pand.id, ring: pand.ring, height: 0}, others).some(w => w.len < 3));
  const {ranked} = front('kleine-trippenhuis');
  assert.ok(angle(ranked[0].bearing, 119.2) < 3, `got ${ranked[0].bearing}`);
  assert.ok(Math.abs(ranked[0].wall.len - 2.4) < 0.3);
  assert.equal(ranked[1]?.days ?? 0, 0, 'the back wall has no clear ground and no panorama');
});

test('Ronde Lutherse Kerk: the church face on the Singel (296 deg), not the hotel wing on the Kattengat', () => {
  // the BAG pand holds the church and the hotel houses; the 97 deg wall is 12 m of houses with the drum behind them
  const {ranked} = front('ronde-lutherse-kerk');
  assert.ok(angle(ranked[0].bearing, 296.3) < 3, `got ${ranked[0].bearing}`);
  const wing = ranked.filter(c => angle(c.bearing, 97) < 3);
  assert.ok(wing.length && wing.every(c => c.days < ranked[0].days && c.score < ranked[0].score));
});

test('Jewish Museum: the Grote Synagoge front on the Nieuwe Amstelstraat (70 deg)', () => {
  // old pick: 321.5 / 234.9, which showed the plain back and the flats beside it
  const {pand, ranked} = front('jewish-museum');
  assert.equal(pand.id, '0363100012182037');
  assert.ok(angle(ranked[0].bearing, 69.6) < 3, `got ${ranked[0].bearing}`);
});

test('Walloon Church: the gable on the Walenpleintje (290 deg)', () => {
  // old pick: 293.0 / 72.8 / 204.1; the 72.8 deg wall is a party wall inside the block
  const {ranked} = front('walloon-church');
  assert.ok(angle(ranked[0].bearing, 290.4) < 3, `got ${ranked[0].bearing}`);
  assert.ok(ranked.every(c => angle(c.bearing, 72.8) > 10 || c.days === 0));
});

test('Montelbaanstoren: a tower face on the Oudeschans (282 or 207 deg); front-auto found no front', () => {
  const {ranked} = front('montelbaanstoren-amsterdam');
  assert.ok([282.2, 207.1].some(b => angle(ranked[0].bearing, b) < 3), `got ${ranked[0].bearing}`);
});

test('pand by outline and year: Amsterdam Museum and De Hallen take the built-year pand', () => {
  for (const [id, want, year] of [['amsterdam-museum', '0363100012168198', 1696], ['de-hallen', '0363100012236693', 1906]] as const) {
    const f = load(id);
    const {pand, note} = pickLandmarkPand(cands(f), {centre: f.centre, ring: f.ring, bagYear: f.bagYear, namedPand: f.namedPand});
    assert.equal(pand?.id, want, `${id}: ${note}`);
    assert.equal(pand?.year, year);
  }
});

test('geometry: a house between camera and wall blocks the view; clear standoff stops at it', () => {
  const house: Ring = [{x: 0, y: 8}, {x: 10, y: 8}, {x: 10, y: 14}, {x: 0, y: 14}];
  assert.ok(sightBlocked({x: 5, y: 0}, {x: 5, y: 20}, [house]));
  assert.ok(!sightBlocked({x: -5, y: 0}, {x: -5, y: 20}, [house]));
  // a 10 m wall along y = 0 facing north (normal +y), the house 8 m in front of it
  const w: Wall = {a: {x: 0, y: 0}, b: {x: 10, y: 0}, mid: {x: 5, y: 0}, len: 10, nx: 0, ny: 1} as Wall;
  assert.ok(Math.abs(clearStandoff(w, [house]) - 7.7) < 0.05);
  assert.ok(!seesWall({x: 5, y: 30}, w, [house]));
  assert.ok(seesWall({x: 5, y: 6}, w, [house]));
});

test('named overrides: Nassaukerk street front and De Hallen tram-hall gables, with a reason', () => {
  for (const [id, bearing, wrong] of [['nassaukerk', 314.4, 134.6], ['de-hallen', 336.9, 337.6]] as const) {
    const {ranked} = front(id);
    assert.ok(angle(ranked[0].bearing, wrong) < 2, `${id}: the ranking alone still picks the ${wrong} deg wall`);
    const {ranked: fixed, override} = applyFrontOverride(id, ranked);
    assert.ok(override && override.reason.length > 20, `${id}: override applied`);
    assert.ok(angle(fixed[0].bearing, bearing) < 2 && fixed[0].visible.length > 0, `${id}: got ${fixed[0].bearing}`);
    assert.ok(Math.hypot(fixed[0].wall.mid.x - override.mid.x, fixed[0].wall.mid.y - override.mid.y) <= 3);
    assert.equal(fixed.length, ranked.length);
  }
  const {ranked} = front('zuiderkerk');
  assert.equal(applyFrontOverride('zuiderkerk', ranked).ranked, ranked, 'no override: ranking unchanged');
});
