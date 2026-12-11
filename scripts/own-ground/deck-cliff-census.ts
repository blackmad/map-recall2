// Census of cliffs in the riding surface over the decks (lane street-fixes-20261211, feedback 0052abb2: torn slabs and a
// tilted red shard at the Ryckerbrug BRU0167, Rozengracht over the Lijnbaansgracht). Every placed deck (measured and
// way decks) is sampled on a station × lateral lattice at CLIFF_STEP_M across its riding width (rideEdges / edges /
// halfWidth, + the lateral blend; samples at the water's level skipped); a cliff is a pair of neighbouring samples whose riding heights differ by more than
// CLIFF_DZ_M at a grade over CLIFF_GRADE (a wall, not the end ease's ramp). A deck is torn with CLIFF_PAIRS_MIN pairs.
// No meshes are built: each sample takes the height its road polygon drapes on (roadSurfaces.ts: deck-level polygons on
// deckLevelHeight, ground polygons on the street surface); samples on no polygon, or at the water's level, are skipped.
//
//   npx tsx scripts/own-ground/deck-cliff-census.ts                  # the city, default trials
//   … --trials='{"deckBisect":true}'                                  # with a trial (groundFixes.ts GROUND_TRIALS)
//   … --box=W,S,E,N   … --ids=BRU0167   … --json=out.json   … --max=N (exit 1 over N torn decks)
//   … --way-decks     include the way decks (their underpasses read as cliffs: a lead list, not a count)
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, fromLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import type { DeckSurface } from '../../src/canalRecall/ownGround/surface.ts';
import { CLIFF_DZ_M, CLIFF_GRADE, CLIFF_PAIRS_MIN, deckCliffs, surveyDrape, type DeckCliffs } from '../../src/canalRecall/ownGround/deckCliffs.ts';
import { RoadIndex } from '../../src/canalRecall/ownGround/roadSurfaces.ts';

const ROOT = 'public/data/extracts/amsterdam';
const flag = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const read = async (path: string) => {
  const file = join(ROOT, path);
  if (!existsSync(file)) throw new Error(`${path}: missing`);
  const bytes = readFileSync(file);
  return new Uint8Array(bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes);
};

const p0 = (d: DeckSurface) => d.profile;

async function main(): Promise<void> {
  const trials = flag('trials') ? JSON.parse(flag('trials')!) : undefined;
  const store = new GroundStore(read, { roads: true, ...(trials ? { trials } : {}) });
  await store.init();
  const box = flag('box')?.split(',').map(Number);
  const only = flag('ids')?.split(',');
  const keys = [...store.osmCells].filter(k => store.covers(k)).filter(k => {
    if (!box) return true;
    const [x0, y0, x1, y1] = store.cellRect(k), [lng, lat] = fromLocal((x0 + x1) / 2, (y0 + y1) / 2);
    return lng >= box[0] && lng <= box[2] && lat >= box[1] && lat <= box[3];
  }).sort();
  const t0 = Date.now();
  for (const k of keys) await store.prepareCell(k);
  const rows: DeckCliffs[] = [];
  const seen = new Set<DeckSurface>();
  for (const deck of store.surface.decks) {
    if (seen.has(deck) || (only && !only.includes(deck.profile.id))) continue;
    // Way decks (viaducts, OSM bridge ways) carry a street passing under them at its own level: their survey polygons
    // under the deck are not on it, so a lattice across one reads the underpass as a cliff. Measured decks only, unless asked.
    if (!only && !process.argv.includes('--way-decks') && /way-deck$/.test(deck.profile.family)) continue;
    seen.add(deck);
    const [bx0, by0, bx1, by1] = p0(deck).bbox;
    const cellKeys = [...store.roadCells].filter(k => { const [x0, y0, x1, y1] = store.cellRect(k); return x1 >= bx0 - 5 && x0 <= bx1 + 5 && y1 >= by0 - 5 && y0 <= by1 + 5; });
    const index = new RoadIndex(await Promise.all(cellKeys.map(k => store.roadCell(k))));
    const drape = surveyDrape(store.surface, index, [bx0, by0, bx1, by1]);
    const r = deckCliffs(deck, drape, (x, y) => store.waterZ(x, y));
    const p = deck.profile, mid = p.x.length >> 1, [lng, lat] = fromLocal(...(r.at ?? [p.x[mid], p.y[mid]]));
    rows.push({ id: p.id, family: p.family, pairs: r.pairs, worst: +r.worst.toFixed(2), lng: +lng.toFixed(6), lat: +lat.toFixed(6) });
  }
  const torn = rows.filter(r => r.pairs >= CLIFF_PAIRS_MIN).sort((a, b) => b.pairs - a.pairs);
  console.log(`${keys.length} cells, ${rows.length} decks, ${torn.length} torn (≥${CLIFF_PAIRS_MIN} cliff pairs, >${CLIFF_DZ_M} m at grade >${CLIFF_GRADE}), ${rows.reduce((s, r) => s + r.pairs, 0)} pairs; ${((Date.now() - t0) / 1000).toFixed(0)} s${trials ? ` trials ${JSON.stringify(trials)}` : ''}`);
  for (const r of torn.slice(0, Number(flag('top') ?? 40))) console.log(`  ${r.id} ${r.family} ${r.pairs} pairs, worst ${r.worst} m @${r.lng},${r.lat}`);
  if (flag('json')) writeFileSync(flag('json')!, JSON.stringify({ trials: trials ?? null, decks: rows.length, torn }, null, 1));
  const max = flag('max');
  if (max !== undefined && torn.length > Number(max)) { console.log(`FAIL ${torn.length} torn decks, at most ${max}`); process.exitCode = 1; }
}

if (process.argv[1]?.endsWith('deck-cliff-census.ts')) main().catch(e => { console.error(e); process.exit(1); });
