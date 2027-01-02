/**
 * Puts every design on its houses: one GLB per design and ground storey, and a line per house in the building-types list.
 *
 *   node --import tsx scripts/twins/place.ts            what would change
 *   node --import tsx scripts/twins/place.ts --publish  writes public/canal-drive/building-types/
 *
 * The front stands on the house's own street wall (the wall photos.ts photographs), stretched to its length, and on the pavement
 * before it; the height is the design's.
 */
import fs from 'node:fs';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {findPands, neighbourhood, normId, rdToLngLat} from '../pand-reference/core.ts';
import {pickWall} from '../pand-reference/select.ts';
import {localFrame} from '../landmarks/frontPhoto.ts';
import {writeTypeGlb} from '../../src/canalRecall/buildingTypes/glb.ts';
import {areaAnchor, type RuntimeInstance} from '../../src/canalRecall/buildingTypes/runtime.ts';
import {GroundStore, toLocal} from '../../src/canalRecall/ownGround/groundStore.ts';
import {SIDEWALK_TOP} from '../../src/canalRecall/ownGround/roadSurfaces.ts';
import {MODEL_HEIGHTS_FILE} from '../../src/canalRecall/buildingTypes/modelHeights.ts';
import {made} from './designs/index.ts';
import {levels, type Standing} from './gutters.ts';
import {rows} from './rows.ts';

const OUT = 'public/canal-drive/building-types', publish = process.argv.includes('--publish'), STRETCH = 0.12, OURS = 'twins-';
const list = JSON.parse(fs.readFileSync(path.join(OUT, 'instances.json'), 'utf8')) as RuntimeInstance[], others = list.filter(i => !i.area?.startsWith(OURS)), taken = new Set(others.map(i => i.pand));
// a building type has no live shop: a house with one keeps its own front
/** houses that already stand in a hand-made model or a street face: a design on top of one is drawn twice, in the same place */
const modelled = new Map(Object.entries((JSON.parse(fs.readFileSync('public/canal-drive/models/covers.json', 'utf8')) as {models: Record<string, {p?: string[]}>}).models).flatMap(([id, m]) => (m.p ?? []).map((p): [string, string] => [p, id])));
const shops = new Set((JSON.stringify(JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-anchors.json', 'utf8'))).match(/0363100\d{9}/g)) ?? []);
const all = rows.flatMap(r => r.twins.map(t => ({...t, row: r}))), found = await findPands(all.map(t => normId(t.pand)));
const units = new Map<string, () => ReturnType<(typeof made)[number]['unit']>>(), placed: RuntimeInstance[] = [], feet = new Map<string, [number, number][]>(), fronts = new Map<string, {a: [number, number]; b: [number, number]; e: number}>(), wrong: string[] = [];
for (const t of all) {
  const d = made.find(x => x.id === t.row.design), fp = found.get(normId(t.pand)), name = `${t.row.design} ${t.no ?? t.pand}`;
  if (!d) throw new Error(`no design ${t.row.design}`);
  if (!fp) { wrong.push(`${name}: not in the building tiles`); continue; }
  if (shops.has(t.pand)) { wrong.push(`${name}: holds a live shop`); continue; }
  if (modelled.has(t.pand)) { wrong.push(`${name}: stands in the model ${modelled.get(t.pand)} already`); continue; }
  if (taken.has(t.pand)) { wrong.push(`${name}: placed already`); continue; }
  taken.add(t.pand);
  const mid = {x: fp.ring.reduce((s, p) => s + p.x, 0) / fp.ring.length, y: fp.ring.reduce((s, p) => s + p.y, 0) / fp.ring.length};
  const {wall, note} = await pickWall(fp, await neighbourhood(mid));
  if (!wall) { wrong.push(`${name}: ${note}`); continue; }
  const f = localFrame(rdToLngLat(mid));
  if (t.front) { const r = fp.ring, side = (q: {x: number; y: number}, n: {x: number; y: number}) => Math.sign((n.x - q.x) * (mid.y - q.y) - (n.y - q.y) * (mid.x - q.x)), edges = r.map((q, i) => [q, r[(i + 1) % r.length]] as const).map(([q, n]) => ({q, n, off: Math.abs(Math.hypot(n.x - q.x, n.y - q.y) - t.front!)})).sort((u, v) => u.off - v.off), {q, n, off} = edges[0]; if (off > 0.1) { wrong.push(`${name}: no wall of ${t.front} m`); continue; } [wall.a, wall.b] = side(q, n) === side(wall.a, wall.b) ? [q, n] : [n, q]; }
  let a = f.fromRd(wall.a), b = f.fromRd(wall.b), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len < d.W * (1 - STRETCH)) {
    // the register draws a small step in some fronts: then the whole width of the house along that wall counts
    const u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], o = a, along = fp.ring.map(p => f.fromRd(p)).map(([x, z]) => (x - o[0]) * u[0] + (z - o[1]) * u[1]), lo = Math.min(...along), hi = Math.max(...along);
    [a, b, len] = [[o[0] + u[0] * lo, o[1] + u[1] * lo], [o[0] + u[0] * hi, o[1] + u[1] * hi], hi - lo];
  }
  if (t.grow) { const [l, r] = t.grow, u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len]; [a, b, len] = [[a[0] - u[0] * l, a[1] - u[1] * l], [b[0] + u[0] * r, b[1] + u[1] * r], len + l + r]; }
  const sx = len / d.W;
  if (Math.abs(sx - 1) > STRETCH) { wrong.push(`${name}: front of ${len.toFixed(2)} m for a design of ${d.W} m`); continue; }
  // out of the wall towards the street, in east and south
  const n = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len], D = d.deep, ground = t.ground ?? d.grounds[0];
  const at = rdToLngLat(f.toRd([(a[0] + b[0]) / 2 - n[0] * D / 2, (a[1] + b[1]) / 2 - n[1] * D / 2])), bearing = Math.atan2(n[0], -n[1]) * 180 / Math.PI;
  const unit = ['twin', d.id, ground, ...(t.tint ? [t.tint.slice(1)] : []), ...(t.iron ? [`iron-${t.iron.slice(1)}`] : []), ...(t.leaf ? [`leaf-${t.leaf.slice(1)}`] : []), ...(t.mirror ? ['mirror'] : [])].join('__');
  units.set(unit, () => d.unit(ground, t.mirror, t));
  // where its pavement is measured: 0.6 m before the wall
  feet.set(t.pand, [0.15, 0.5, 0.85].map(u => { const q = rdToLngLat(f.toRd([a[0] + (b[0] - a[0]) * u + n[0] * 0.6, a[1] + (b[1] - a[1]) * u + n[1] * 0.6])); return [q[0], q[1]]; }));
  const [ra, rb] = [f.toRd(a), f.toRd(b)]; fronts.set(t.pand, {a: [ra.x, ra.y], b: [rb.x, rb.y], e: d.high()});
  placed.push({pand: t.pand, unit, anchor: [+at[0].toFixed(8), +at[1].toFixed(8)], northOffsetDegrees: +((bearing + 180) % 360).toFixed(3), scale: [+sx.toFixed(4), 1, 1], variant: 'brick', groundAltitudeMetres: 0, area: t.row.area, ...(t.hides ? {alsoSuppress: t.hides} : {})});
}
// short areas: the game draws an area as a whole, once the rider is near enough to its middle
for (const area of new Set(placed.map(i => i.area))) {
  const list = placed.filter(i => i.area === area), far = (p: RuntimeInstance, q: RuntimeInstance) => Math.hypot((p.anchor[0] - q.anchor[0]) * 67900, (p.anchor[1] - q.anchor[1]) * 111300);
  const end = list.reduce((m, i) => far(i, list[0]) > far(m, list[0]) ? i : m, list[0]), AREA_M = 70;
  for (const i of list) i.area = `${area}-${Math.floor(far(i, end) / AREA_M) + 1}`;
}
// the game stands an area on the lowest ground within 3 m of its middle (gameGround.ts pointBase), often a yard a metre under the
// street: every house is lifted from there to its own pavement, and joined houses to one gutter (gutters.ts)
const store = new GroundStore(async p => { const b = fs.readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, {parks: true, roads: true, rails: true}), lifts: number[] = [];
await store.init();
const bases = new Map<string, number>(), standing: Standing[] = [];
for (const area of new Set(placed.map(i => i.area))) {
  const list = placed.filter(i => i.area === area), [x, y] = toLocal(...areaAnchor(list)), at = list.map(i => feet.get(i.pand)!.map(q => toLocal(...q))), all = [[x, y], ...at.flat()];
  await store.ensureRelief([Math.min(...all.map(q => q[0])) - 20, Math.min(...all.map(q => q[1])) - 20, Math.max(...all.map(q => q[0])) + 20, Math.max(...all.map(q => q[1])) + 20]);
  let base = Infinity; for (const dx of [-3, 0, 3]) for (const dy of [-3, 0, 3]) base = Math.min(base, store.surface.ground(x + dx, y + dy));
  bases.set(area!, base);
  list.forEach((i, k) => { const g = at[k].map(q => store.surface.ground(q[0], q[1])).sort((p, q) => p - q)[1]; if (Number.isFinite(g)) standing.push({id: i.pand, ground: g + SIDEWALK_TOP, ...fronts.get(i.pand)!}); });
}
const level = levels(standing);
for (const i of placed) { const lift = +((level.get(i.pand) ?? NaN) - bases.get(i.area!)!).toFixed(2); if (Number.isFinite(lift)) i.groundAltitudeMetres = lift; lifts.push(lift); }
lifts.sort((p, q) => p - q);
console.log(`lift from the area's ground to the pavement: ${lifts[0]} to ${lifts[lifts.length - 1]} m, middle ${lifts[lifts.length >> 1]} m`);
let bytes = 0;
const walls = new Map<string, number>();
const old = fs.readdirSync(OUT).filter(x => x.startsWith('twin__'));
for (const [unit, make] of units) {
  const {mesh, nominal} = make(), glb = await writeTypeGlb(unit, mesh, {nominal});
  bytes += glb.bytes.length; walls.set(unit, nominal.E0);
  if (publish) fs.writeFileSync(path.join(OUT, `${unit}.glb`), glb.bytes);
}
if (publish) {
  for (const x of old) if (!units.has(x.slice(0, -4))) fs.unlinkSync(path.join(OUT, x));
  fs.writeFileSync(path.join(OUT, 'instances.json'), JSON.stringify([...others, ...placed]) + '\n');
  // the plain body under each model, as high as the model's own wall (src/canalRecall/buildingTypes/modelHeights.ts)
  fs.writeFileSync(`public/data/extracts/amsterdam/${MODEL_HEIGHTS_FILE}`, JSON.stringify({version: 1, walls: Object.fromEntries(placed.map(i => [i.pand, +walls.get(i.unit)!.toFixed(2)]).sort())}) + '\n');
}
for (const w of wrong) console.log(w);
console.log(`${placed.length} houses with ${units.size} models of ${new Set(placed.map(p => p.unit.split('__')[1])).size} designs, ${Math.round(bytes / 1024)} kB${publish ? ', published' : ''}`);
if (publish) console.log('now: npm run types:bundle (the game reads the packs)');
