// Where the borrowed clutter and birds go (thread free models, 2026-12-25; David: "canal birds plus deck and quay clutter").
//
//   npx tsx scripts/city-life/place.ts [--out file]        writes public/data/extracts/amsterdam/city-life-v1.json
//   npx tsx scripts/city-life/place.ts --check             writes nothing; fails when the things on boats no longer fit the boats as drawn
//
// Nothing here claims to be what is really at an address: which boat has a gnome is a hash of its id. What is real is
// where such a thing can be: a free stretch of a drawn deck, the strip of quay beside a houseboat that is not road,
// cycle path or parking bay, the inside of a permitted terrace, open water, the paving of a square.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { BORROWED } from '../../src/canalRecall/cityLife/models.ts';
import { LEVELS, type CityLifeExtract, type Level } from '../../src/canalRecall/cityLife/extract.ts';
import { deckMap, floorUnder, wallSpots } from '../../src/canalRecall/cityLife/deckRoom.ts';
import { houseboatFrame, houseboatGeometry, type Houseboat } from '../../src/canalRecall/houseboats.ts';
import { withLooks } from '../../src/canalRecall/houseboatLook.ts';
import { seeded } from '../../src/canalRecall/parkedCars/extract.ts';
import { decodeGreens } from '../../src/canalRecall/frontGreens/extract.ts';
import { decodePosts } from '../../src/canalRecall/streetPosts/extract.ts';
import { decodeBins } from '../../src/canalRecall/streetBins/extract.ts';
import { ORIGIN, pointInRing, toLocal, fromLocal, segDist, type TerracesExtract } from '../../src/canalRecall/terraces/extract.ts';
import { CRUISE_MOORINGS } from '../../src/canalRecall/streetIcons/cruiseMooring.ts';
import { SLOOP_SPOTS } from '../../src/canalRecall/streetIcons/rentalSloops.ts';
import { surfaceAt, riddenNear, toRoad } from '../street-life/riddenGround.ts';
import { waterTests } from '../street-furniture/drop-over-water.ts';

type P2 = [number, number];
const AMS = 'public/data/extracts/amsterdam', has = new Set(BORROWED.map(m => m.id));
const json = (f: string) => { const b = readFileSync(`${AMS}/${f}`); return JSON.parse((f.endsWith('.gz') ? gunzipSync(b) : b).toString()); };
const items: { model: string; x: number; y: number; deg: number; level: Level; z: number; lean: number }[] = [], tally: Record<string, number> = {};
const put = (why: string, model: string, at: P2, yaw: number, level: Level, z = 0, lean = 0) => {
  if (!has.has(model)) return;
  items.push({ model, x: at[0], y: at[1], deg: yaw * 180 / Math.PI, level, z, lean: lean * 180 / Math.PI }); tally[`${why}: ${model}`] = (tally[`${why}: ${model}`] ?? 0) + 1; block(at, 0.4);
};

// ---------------------------------------------------------------- what already stands there
const GRID = 10, taken = new Map<string, [number, number, number][]>();
function block([x, y]: readonly [number, number], r: number): void { const k = `${Math.floor(x / GRID)},${Math.floor(y / GRID)}`; (taken.get(k) ?? taken.set(k, []).get(k)!).push([x, y, r]); }
const free = ([x, y]: P2, r: number): boolean => { const i = Math.floor(x / GRID), j = Math.floor(y / GRID); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const t of taken.get(`${a},${b}`) ?? []) if (Math.hypot(t[0] - x, t[1] - y) < t[2] + r) return false; return true; };
const tiles = (dir: string) => existsSync(`${AMS}/${dir}`) ? readdirSync(`${AMS}/${dir}`).filter(f => f !== 'index.json' && /\.json(\.gz)?$/.test(f)) : [];
/** A set's street tiles by key: a file each, or several in a pack (parkedCars/tilePacks.ts). */
const streetTiles = (dir: string): [string, any][] => tiles(dir).flatMap(f => (f.startsWith('pack-') ? Object.entries(json(`${dir}/${f}`).tiles) : [[f.slice(0, -5), json(`${dir}/${f}`)]]) as [string, any][]);
for (const f of tiles('municipal-trees/tiles')) for (const t of json(`municipal-trees/tiles/${f}`).trees) block(toLocal(t.lng, t.lat), 0.6);
for (const f of tiles('street-furniture/tiles')) for (const t of json(`street-furniture/tiles/${f}`).items) block(toLocal(t.lng, t.lat), t.kind === 'bench' ? 1.2 : 0.5);
for (const f of streetTiles('front-greens-v1')) for (const t of decodeGreens(f[0], f[1])) block(toLocal(t.lng, t.lat), 0.8);
for (const f of streetTiles('street-posts-v1')) for (const t of decodePosts(f[0], f[1])) block(toLocal(t.lng, t.lat), 0.3);
for (const f of streetTiles('street-bins-v1')) for (const t of decodeBins(f[0], f[1])) block(toLocal(t.lng, t.lat), 0.9);
for (const [lng, lat, bearing, places, pitch] of json('parked-bikes-v1.json').rows as number[][]) { const p = toLocal(lng, lat), a = bearing * Math.PI / 180, half = (places - 1) * pitch / 2; for (let s = -half; s <= half + 0.01; s += 1) block([p[0] + Math.sin(a) * s, p[1] + Math.cos(a) * s], 1.1); }
const terraces = json('terraces-v1/index.json') as TerracesExtract;
for (const t of terraces.terraces) { const [ax, ay] = toLocal(t.lng, t.lat); for (const u of t.units) block([ax + u[1] / 10, ay + u[2] / 10], 0.9); }

// ---------------------------------------------------------------- houseboats
const boats = withLooks(json('houseboats.json').boats as Houseboat[], json('houseboat-looks.json')), rings = new Map<string, P2[][]>();
for (const b of boats) if (!b.stale) { const r = b.ring.map(p => toLocal(p[0], p[1])); for (const k of new Set(r.map(p => `${Math.floor(p[0] / 100)},${Math.floor(p[1] / 100)}`))) (rings.get(k) ?? rings.set(k, []).get(k)!).push(r); }
const boatWithin = (p: P2, reach: number) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const r of rings.get(`${Math.floor(p[0] / 100) + a},${Math.floor(p[1] / 100) + b}`) ?? []) if (pointInRing(p, r) || r.some((q, i) => i > 0 && segDist(p, r[i - 1], q) < reach)) return true; return false; };
/** On foot or on grass, never where someone rides or parks. */
const standing = (p: P2, r: number) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([dx, dy]) => ['foot', 'pedestrian', 'verge', 'berm', 'square', 'island'].includes(surfaceAt(p[0] + dx, p[1] + dy)?.c ?? ''));
/** Mostly plants, as on real boats; a gnome is a find. */
const CLUTTER = [['planter_box_01', 0.6], ['watering_can_metal_01', 0.82], ['concrete_cat_statue', 0.91], ['garden_gnome', 1]] as const, clutter = (r: number) => CLUTTER.find(([, upTo]) => r < upTo)![0];
const ROOM: Record<string, number> = { garden_gnome: 0.22, concrete_cat_statue: 0.2, watering_can_metal_01: 0.28, planter_box_01: 0.52 };
const LEAN = 12 * Math.PI / 180, BUOY_R = 0.42, BUOY_THICK = 0.08;
for (const b of boats) {
  const rnd = (salt: number) => seeded(b.id, salt + 700), g = b.stale ? null : houseboatGeometry(b, ORIGIN, { tier: 'near' });
  if (!g) continue;
  const deck = deckMap(g.tris), used: P2[] = [], { ux, uy } = houseboatFrame(b)!, clear = (p: P2, r: number) => used.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > r + 0.5);
  if (rnd(1) < 0.4) {
    const spots = wallSpots(deck, 0.24, 0.36, 0.95), s = spots[Math.floor(rnd(2) * spots.length)];
    // Its foot stands out from the wall by the lean, its top touches it.
    if (s) { const off = BUOY_R * Math.sin(LEAN) + BUOY_THICK; const at: P2 = [s.at[0] + Math.cos(s.out) * off, s.at[1] + Math.sin(s.out) * off]; put('deck', 'lifebuoy', at, s.out, 'boat', s.floor + BUOY_R * Math.cos(LEAN), LEAN); used.push(at); }
  }
  const n = rnd(3) < 0.45 ? 0 : 1 + Math.floor(rnd(4) * 2.6);
  for (let k = 0; k < n; k++) {
    const model = clutter(rnd(10 + k)), box = model === 'planter_box_01', r = box ? 0.24 : ROOM[model], spots: [P2, number][] = [];
    for (let j = 0; j < deck.ny; j += 2) for (let i = 0; i < deck.nx; i += 2) { const p: P2 = [deck.x0 + (i + 0.5) * deck.cell, deck.y0 + (j + 0.5) * deck.cell], z = floorUnder(deck, p, r); if (z !== null && clear(p, ROOM[model]) && (!box || [-0.25, 0.25].every(d => Math.abs((floorUnder(deck, [p[0] + ux * d, p[1] + uy * d], r) ?? 9) - z) < 0.05))) spots.push([p, z]); }
    const s = spots[Math.floor(rnd(20 + k) * spots.length)];
    if (s) { put('deck', model, s[0], box ? Math.atan2(uy, ux) + Math.PI / 2 : rnd(30 + k) * 2 * Math.PI, 'boat', s[1]); used.push(s[0]); }
  }
  // A gull on the roof ridge or a flat roof, now and then.
  if (rnd(5) < 0.12) for (let k = 0; k < 12; k++) { const p: P2 = [deck.x0 + rnd(40 + k) * deck.nx * deck.cell, deck.y0 + rnd(60 + k) * deck.ny * deck.cell], z = floorUnder(deck, p, 0.2, [2, 9]); if (z !== null) { put('roof', 'gull', p, rnd(6) * 2 * Math.PI, 'boat', z); break; } }
  // The quay beside the boat.
  const edge = b.quay?.berth === 'alongside' && !b.quay.pier ? b.quay.edge : undefined;
  if (edge && edge.length > 2 && rnd(7) < 0.55) {
    const line = edge.map(e => toLocal(e[0], e[1])), c = b.ring.reduce((s, p) => { const q = toLocal(p[0], p[1]); return [s[0] + q[0] / b.ring.length, s[1] + q[1] / b.ring.length] as P2; }, [0, 0] as P2);
    const u: P2 = [line[line.length - 1][0] - line[0][0], line[line.length - 1][1] - line[0][1]], L = Math.hypot(...u); if (L < 3) continue;
    u[0] /= L; u[1] /= L; let nx: P2 = [-u[1], u[0]]; if ((line[0][0] - c[0]) * nx[0] + (line[0][1] - c[1]) * nx[1] < 0) nx = [-nx[0], -nx[1]];
    const table = rnd(8) < 0.16, wish = table ? ['wooden_picnic_table'] : Array.from({ length: 1 + Math.floor(rnd(9) * 2.5) }, (_, k) => clutter(rnd(80 + k)));
    for (const [k, model] of wish.entries()) for (let t = 0; t < 6; t++) {
      // Off the middle, where the gangway lands.
      const side = rnd(90 + k * 7 + t) < 0.5 ? -1 : 1, s = L / 2 + side * (1.3 + rnd(120 + k * 7 + t) * Math.max(0, L / 2 - 1.3)), i = Math.min(line.length - 2, Math.floor(s / L * (line.length - 1))), f = s / L * (line.length - 1) - i;
      const out = table ? 1.9 : 0.75, p: P2 = [line[i][0] + (line[i + 1][0] - line[i][0]) * f + nx[0] * out, line[i][1] + (line[i + 1][1] - line[i][1]) * f + nx[1] * out], r = table ? 1.5 : ROOM[model];
      if (!standing(p, r) || !free(p, r)) continue;
      const along = Math.atan2(u[1], u[0]); put('quay', model, p, model === 'planter_box_01' ? along + Math.PI / 2 : table ? along + Math.PI / 2 : rnd(150 + k) * 2 * Math.PI, 'ground'); break;
    }
  }
}

// ---------------------------------------------------------------- a blackboard at a café's terrace
const TABLES = new Set(terraces.models.flatMap((m, i) => (m.startsWith('set-') ? [i] : [])));
for (const t of terraces.terraces) {
  const rnd = (salt: number) => seeded(t.id, salt + 900), [ax, ay] = toLocal(t.lng, t.lat), sets = t.units.filter(u => TABLES.has(u[0]) && !u[5]);
  if (rnd(1) > 0.3 || !sets.length) continue;
  // Inside the permitted ground, a step from a table, off the way people ride.
  for (let k = 0; k < 14; k++) {
    const u = sets[Math.floor(rnd(k + 2) * sets.length)], a = rnd(k + 30) * 2 * Math.PI, p: P2 = [ax + u[1] / 10 + Math.cos(a) * 1.5, ay + u[2] / 10 + Math.sin(a) * 1.5];
    const inside = (t.poly as [number, number][][][]).some(poly => pointInRing(p, poly[0].map(q => [ax + q[0] / 10, ay + q[1] / 10] as P2)));
    if (!inside || !standing(p, 0.5) || !free(p, 0.5)) continue;
    const road = toRoad(p, riddenNear(...p, 25), 25); put('terrace', 'standing_chalkboard_01', p, road ? road.angle : a, 'ground'); break;
  }
}

// ---------------------------------------------------------------- birds on the water and on the squares
if (has.has('mallard')) {
  const t = waterTests(), still = [...CRUISE_MOORINGS.map(m => m.at), ...SLOOP_SPOTS.map(s => s.at)].map(p => toLocal(p[0], p[1])), STEP = 60, [w, s] = toLocal(4.75, 52.29), [e, n] = toLocal(5.03, 52.43);
  for (let gx = Math.floor(w / STEP); gx * STEP < e; gx++) for (let gy = Math.floor(s / STEP); gy * STEP < n; gy++) {
    const key = `${gx},${gy}`; if (seeded(key, 1) > 0.5) continue;
    for (let k = 0; k < 6; k++) {
      const p: P2 = [(gx + seeded(key, 10 + k)) * STEP, (gy + seeded(key, 20 + k)) * STEP], at = fromLocal(...p);
      if (!t.wet(...at)) continue;
      const shore = t.shoreDistance(...at); if (shore < 3 || shore > 14 || boatWithin(p, 2.6) || still.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 14) || t.onPier(...at) || t.bridgeDistance(...at) < 7) continue;
      const r = seeded(key, 2), kind = r < 0.5 ? 'mallard' : 'coot', count = kind === 'coot' ? 1 + Math.floor(seeded(key, 3) * 2) : 1 + Math.floor(seeded(key, 3) * 3), way = seeded(key, 4) * 2 * Math.PI;
      for (let i = 0; i < count; i++) put('water', kind, [p[0] + Math.cos(way + i * 2.4) * 0.8 * Math.min(1, i), p[1] + Math.sin(way + i * 2.4) * 0.8 * Math.min(1, i)], way + (seeded(key, 40 + i) - 0.5), 'water');
      break;
    }
  }
  for (const sq of json('squares.json') as { id: string; name: string; center: [number, number] }[]) {
    const c = toLocal(sq.center[1], sq.center[0]), rnd = (salt: number) => seeded(sq.id, salt);
    let flocks = 0;
    for (let k = 0; k < 40 && flocks < 2; k++) {
      const a = rnd(k) * 2 * Math.PI, d = rnd(k + 50) * 30, p: P2 = [c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d];
      if (!['foot', 'pedestrian', 'square'].includes(surfaceAt(...p)?.c ?? '') || !free(p, 2.2) || !standing(p, 2)) continue;
      flocks++;
      for (let i = 0, m = 4 + Math.floor(rnd(k + 90) * 6); i < m; i++) { const q: P2 = [p[0] + (rnd(200 + k * 20 + i) - 0.5) * 3.6, p[1] + (rnd(400 + k * 20 + i) - 0.5) * 3.6]; if (standing(q, 0.15) && items.slice(-m).every(o => Math.hypot(o.x - q[0], o.y - q[1]) > 0.35)) put('square', 'pigeon', q, rnd(600 + k * 20 + i) * 2 * Math.PI, 'ground'); }
    }
  }
  // Gulls circling over the water, above the trees.
  const AIR = 220;
  for (let gx = Math.floor(w / AIR); gx * AIR < e; gx++) for (let gy = Math.floor(s / AIR); gy * AIR < n; gy++) {
    const key = `air ${gx},${gy}`; if (seeded(key, 1) > 0.6) continue;
    for (let k = 0; k < 8; k++) {
      const p: P2 = [(gx + seeded(key, 10 + k)) * AIR, (gy + seeded(key, 20 + k)) * AIR], at = fromLocal(...p);
      if (!t.wet(...at) || t.shoreDistance(...at) < 6) continue;
      for (let i = 0, count = 1 + Math.floor(seeded(key, 3) * 2.4); i < count; i++) put('air', 'gull_flying', [p[0] + i * 7, p[1] - i * 5], 0, 'air', 17 + seeded(key, 30 + i) * 9);
      break;
    }
  }
}

const models = BORROWED.map(m => m.id), ex: CityLifeExtract = { version: 1, models, items: items.sort((a, b) => a.x - b.x || a.y - b.y).map(i => {
  const row: number[] = [models.indexOf(i.model), Math.round(i.x * 100), Math.round(i.y * 100), ((Math.round(i.deg) % 360) + 360) % 360, LEVELS.indexOf(i.level)];
  if (i.z || i.lean) row.push(Math.round(i.z * 100)); if (i.lean) row.push(Math.round(i.lean));
  return row as CityLifeExtract['items'][number];
}) };
/** New houseboat shapes left the things at their old spots, some in the air or inside a cabin (2026-12-25): one in fifty may be off. */
const boatThings = (e: CityLifeExtract) => new Set(e.items.filter(i => LEVELS[i[4]] === 'boat').map(i => `${e.models[i[0]]} ${i[1]} ${i[2]} ${Math.round((i[5] ?? 0) / 10)}`));
if (process.argv.includes('--check')) {
  const shipped = boatThings(json('city-life-v1.json')), fresh = boatThings(ex), off = [...shipped].filter(k => !fresh.has(k)).length;
  console.log(`${off} of ${shipped.size} things on houseboats no longer fit the boats as drawn`);
  if (off > shipped.size / 50) { console.error('run `npm run city-life:place` and commit city-life-v1.json'); process.exit(1); }
} else {
  const out = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : `${AMS}/city-life-v1.json`, text = JSON.stringify(ex);
  writeFileSync(out, text);
  console.log(tally, `${ex.items.length} things, ${(text.length / 1024).toFixed(0)} kB -> ${out}`);
}
