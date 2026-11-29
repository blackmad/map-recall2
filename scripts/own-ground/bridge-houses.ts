// Houses on bridges (lane r24-c-20261129): census and named-pin check over the game's buildings (building-tiles z14)
// against the own ground's decks and water (ownGround/bridgeHouses.ts). See HELP.
import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { GroundStore, toLocal, fromLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { frontBase, type Vec2 } from '../../src/canalRecall/ownGround/placement.ts';
import { bridgeHouseSeat, footprintSamples, BRIDGE_HOUSE_BESIDE_M, type BridgeHouseSeat } from '../../src/canalRecall/ownGround/bridgeHouses.ts';
import { BRIDGE_HOUSE_SPOTS } from '../../src/canalRecall/ownGround/bridgeHouseRegressions.ts';

const HELP = `bridge-houses — buildings on or beside bridge decks (lane r24-c)

  node --import tsx scripts/own-ground/bridge-houses.ts [--box W,S,E,N] [--out artifacts/bridge-houses/census.json] [--check]

Every building whose footprint lies in the box is classed by ownGround/bridgeHouses.ts bridgeHouseSeat ('pier': over
the water beside a deck, a pier under it; 'deck': on the deck footprint) against the decks and water of the own ground.
Prints each bridge house with its class, base (and the relief rule's base it replaces) and the water under it.
--check: only the named spots (bridgeHouseRegressions.ts); exit 1 when one is not classed as pinned or its base is off.`;
if (process.argv.includes('--help')) { console.log(HELP); process.exit(0); }
const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : undefined; };
const CHECK = process.argv.includes('--check');
const OUT = arg('out') ?? 'artifacts/bridge-houses/census.json';
const ROOT = 'public/data/extracts/amsterdam';
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

const boxes: [number, number, number, number][] = CHECK
  ? BRIDGE_HOUSE_SPOTS.map(s => [s.lng - 0.0006, s.lat - 0.0004, s.lng + 0.0006, s.lat + 0.0004])
  : [(arg('box') ?? '4.855,52.352,4.925,52.385').split(',').map(Number) as [number, number, number, number]];
const inBoxes = (lng: number, lat: number) => boxes.some(([w, s, e, n]) => lng >= w && lng <= e && lat >= s && lat <= n);

type B = { id: string; ring: Vec2[]; lng: number; lat: number; height: number };
const buildings: B[] = [], seen = new Set<string>();
const zdir = join(ROOT, 'building-tiles/14');
// Only the z14 tiles under the boxes.
const tileOf = (lng: number, lat: number) => [Math.floor((lng + 180) / 360 * 16384), Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 16384)];
const wanted = new Set<string>();
for (const [w, s, e, n] of boxes) { const [tx0, ty0] = tileOf(w, n), [tx1, ty1] = tileOf(e, s); for (let x = tx0; x <= tx1; x++) for (let y = ty0; y <= ty1; y++) wanted.add(`${x}/${y}.geojson.gz`); }
for (const x of readdirSync(zdir).filter(n => /^\d+$/.test(n))) for (const f of readdirSync(join(zdir, x)).filter(n => wanted.has(`${x}/${n}`))) {
  const { features } = JSON.parse(gunzipSync(readFileSync(join(zdir, x, f))).toString()) as { features: { properties: Record<string, unknown>; geometry: { type: string; coordinates: any } }[] };
  for (const ft of features) {
    const id = String(ft.properties.id ?? ''); if (!id || seen.has(id)) continue;
    if (Number(ft.properties.minHeight ?? 0) >= 0.5) continue;
    const r = ft.geometry.type === 'Polygon' ? ft.geometry.coordinates[0] : ft.geometry.type === 'MultiPolygon' ? ft.geometry.coordinates[0][0] : null;
    if (!r || r.length < 4) continue;
    const lng = r.reduce((s: number, q: number[]) => s + q[0], 0) / r.length, lat = r.reduce((s: number, q: number[]) => s + q[1], 0) / r.length;
    if (!inBoxes(lng, lat)) continue;
    seen.add(id);
    const ring = (r as [number, number][]).map(q => toLocal(q[0], q[1]) as Vec2);
    if (ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]) ring.pop();
    buildings.push({ id: id.replace('NL.IMBAG.Pand.', ''), ring, lng, lat, height: Number(ft.properties.height ?? 0) });
  }
}

const store = new GroundStore(read, { parks: false, roads: true, rails: false });
await store.init();
const cells = new Set(buildings.map(b => store.cellAt(...footprintSamples(b.ring)[0])));
for (const k of [...cells].sort()) {
  if (!store.covers(k)) continue;
  await store.prepareCell(k);
  const [a, b] = k.split('_').map(Number);
  for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) await store.waterCell(`${a + dx}_${b + dy}`);
}
const env = { wet: (x: number, y: number) => store.wetAt(x, y) === true, decks: store.surface.decks, waterZ: (x: number, y: number) => store.waterZ(x, y) };

if (process.argv.includes('--near')) {
  // Diagnostic: every building within BRIDGE_HOUSE_BESIDE_M of a deck footprint, its wet share and water just outside it.
  const { GroundSurface } = await import('../../src/canalRecall/ownGround/surface.ts');
  for (const b of buildings) {
    const smp = footprintSamples(b.ring);
    let gap = Infinity, deck = '';
    for (const d of store.surface.decks) {
      if (d.profile.family === 'dry-way-deck') continue;
      const [x0, y0, x1, y1] = d.profile.bbox;
      if (smp[0][0] < x0 - 40 || smp[0][0] > x1 + 40 || smp[0][1] < y0 - 40 || smp[0][1] > y1 + 40) continue;
      for (const [x, y] of smp) {
        const at = GroundSurface.locate(d, x, y), lat = Math.max(0, at.lateral - at.halfWidth), along = at.s < d.span[0] ? d.span[0] - at.s : at.s > d.span[1] ? at.s - d.span[1] : 0;
        const g = Math.hypot(lat, along); if (g < gap) { gap = g; deck = d.profile.id; }
      }
    }
    if (gap > BRIDGE_HOUSE_BESIDE_M) continue;
    const wet = smp.filter(([x, y]) => env.wet(x, y)).length / smp.length;
    // Water within 2 m outside the walls: share of wall midpoints.
    let area = 0; for (let i = 0; i < b.ring.length; i++) { const p = b.ring[i], q = b.ring[(i + 1) % b.ring.length]; area += p[0] * q[1] - q[0] * p[1]; }
    const o = area > 0 ? 1 : -1; let near = 0, walls = 0;
    for (let i = 0; i < b.ring.length; i++) { const p = b.ring[i], q = b.ring[(i + 1) % b.ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.5) continue; walls++; const nx = (q[1] - p[1]) / l * o, ny = -(q[0] - p[0]) / l * o; if ([0.5, 1, 2].some(d => env.wet((p[0] + q[0]) / 2 + nx * d, (p[1] + q[1]) / 2 + ny * d))) near++; }
    console.log(`near ${b.id} ${b.lat},${b.lng} h ${b.height.toFixed(1)} area~ ${(Math.abs(area) / 2).toFixed(0)} deck ${deck} gap ${gap.toFixed(1)} wet ${wet.toFixed(2)} wallsByWater ${near}/${walls}`);
  }
}
type Row = { id: string; lng: number; lat: number; height: number; seat: BridgeHouseSeat; reliefBase: number };
const rows: Row[] = [];
for (const b of buildings) {
  const relief = frontBase(b.ring, store.surface.ground).base;
  const seat = bridgeHouseSeat(b.ring, env, relief);
  if (!seat) continue;
  rows.push({ id: b.id, lng: +b.lng.toFixed(6), lat: +b.lat.toFixed(6), height: b.height, seat, reliefBase: +relief.toFixed(2) });
}
rows.sort((p, q) => p.seat.kind.localeCompare(q.seat.kind) || p.seat.deck.localeCompare(q.seat.deck) || p.id.localeCompare(q.id));
for (const r of rows) console.log(`${r.seat.kind.padEnd(4)} ${r.id} ${r.lat},${r.lng} h ${r.height.toFixed(1)} deck ${r.seat.deck} base ${r.seat.base.toFixed(2)} (relief rule ${r.reliefBase}) water ${r.seat.waterZ.toFixed(2)} wet ${r.seat.wet.toFixed(2)} onDeck ${r.seat.onDeck.toFixed(2)} gap ${r.seat.gapM.toFixed(1)} ${r.seat.material}`);
const counts = { buildings: buildings.length, pier: rows.filter(r => r.seat.kind === 'pier').length, deck: rows.filter(r => r.seat.kind === 'deck').length, besideM: BRIDGE_HOUSE_BESIDE_M };
console.log(JSON.stringify(counts));

if (CHECK) {
  let bad = 0;
  for (const spot of BRIDGE_HOUSE_SPOTS) {
    const r = rows.find(q => q.id === spot.pand);
    const why = !r ? 'not a bridge house' : r.seat.kind !== spot.kind ? `classed ${r.seat.kind}` : Math.abs(r.seat.base - spot.baseM) > spot.tolM ? `base ${r.seat.base.toFixed(2)} vs pinned ${spot.baseM}` : '';
    console.log(`${why ? 'FAIL' : 'ok  '} ${spot.id} (${spot.pand}, ${spot.kind}): ${why || `base ${r!.seat.base.toFixed(2)} on ${r!.seat.deck}, water ${r!.seat.waterZ.toFixed(2)}`}`);
    if (why) bad++;
    if (r && spot.kind === 'pier' && r.seat.base - r.seat.waterZ < 1) { console.log(`FAIL ${spot.id}: the pier is ${(r.seat.base - r.seat.waterZ).toFixed(2)} m tall`); bad++; }
  }
  process.exit(bad ? 1 : 0);
}
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ boxes, counts, rows }, null, 1));
console.log(`wrote ${OUT}`);
void fromLocal;
