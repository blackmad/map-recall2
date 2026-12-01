// Municipal trees on the water in the data (lane point-frame-20261201; src/canalRecall/trees/wetTrees.ts).
// Tests every municipal-trees record against the own ground's water (GroundStore.wetAt, in the building / ground frame
// the tree layer now draws in) and keeps the ones on a bridge deck (municipal outline or footprint ring, + DECK_MARGIN_M):
// a tree on a deck stands on the deck. Writes the ids by tile key to a staging file and prints the counts; --publish
// writes public/data/extracts/amsterdam/municipal-trees/wet-trees.json, which the tree layer reads.
//   npx tsx scripts/trees/build-wet-trees.ts [--out=artifacts/point-frame/wet-trees.json] [--publish]
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { WET_TREES_FILE, WET_TREES_VERSION, type WetTreesFile } from '../../src/canalRecall/trees/wetTrees.ts';

const ROOT = 'public/data/extracts/amsterdam';
const flag = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const OUT = flag('out') ?? 'artifacts/point-frame/wet-trees.json';
const PUBLISH = process.argv.includes('--publish');
const DECK_MARGIN_M = 1.0;

type V2 = [number, number];
const store = new GroundStore(async path => { const file = join(ROOT, path); if (!existsSync(file)) throw new Error(path); const b = readFileSync(file); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); });
await store.init();

// Bridge decks in the ground frame, with their boxes.
const bridges = (store as any).bridges as { measured: { id: string; outline: number[] }[]; fallback: { id: string; ring: number[] }[] };
const decks: { id: string; ring: V2[]; box: [number, number, number, number] }[] = [];
const addDeck = (id: string, flat: number[]) => {
  if (!flat || flat.length < 6) return;
  const ring: V2[] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) ring.push(store.toScene(flat[i] / 10, flat[i + 1] / 10));
  const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
  decks.push({ id, ring, box: [Math.min(...xs) - DECK_MARGIN_M, Math.min(...ys) - DECK_MARGIN_M, Math.max(...xs) + DECK_MARGIN_M, Math.max(...ys) + DECK_MARGIN_M] });
};
for (const b of bridges.measured) addDeck(b.id, b.outline);
for (const b of bridges.fallback) addDeck(b.id, b.ring);

const inRing = (r: V2[], x: number, y: number) => {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
const nearRing = (r: V2[], x: number, y: number, d: number) => {
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, ay] = r[j], [bx, by] = r[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
    if (Math.hypot(ax + t * dx - x, ay + t * dy - y) <= d) return true;
  }
  return false;
};
const deckAt = (x: number, y: number) => decks.find(d => x >= d.box[0] && x <= d.box[2] && y >= d.box[1] && y <= d.box[3] && (inRing(d.ring, x, y) || nearRing(d.ring, x, y, DECK_MARGIN_M)))?.id ?? null;

const dir = join(ROOT, 'municipal-trees', 'tiles');
const tiles: Record<string, string[]> = {};
let tested = 0, noWaterCell = 0, wet = 0, onDeck = 0;
const deckSample: { id: string; deck: string }[] = [], sample: { id: string; lng: number; lat: number }[] = [];
for (const f of readdirSync(dir).sort()) {
  const data = JSON.parse(gunzipSync(readFileSync(join(dir, f))).toString()) as { key: string; trees: { id: string; lng: number; lat: number }[] };
  for (const t of data.trees ?? []) {
    const [x, y] = toLocal(t.lng, t.lat);
    await store.waterCell(store.cellAt(x, y));
    const w = store.wetAt(x, y);
    if (w === undefined) { noWaterCell++; continue; }
    tested++;
    if (!w) continue;
    const deck = deckAt(x, y);
    if (deck) { onDeck++; if (deckSample.length < 20) deckSample.push({ id: t.id, deck }); continue; }
    wet++;
    (tiles[data.key] ??= []).push(String(t.id));
    if (sample.length < 20) sample.push({ id: t.id, lng: t.lng, lat: t.lat });
  }
}

const file: WetTreesFile = {
  version: WET_TREES_VERSION,
  source: `scripts/trees/build-wet-trees.ts: municipal-trees records whose trunk GroundStore.wetAt (own ground water, building frame), not within ${DECK_MARGIN_M} m of a bridge deck; ${wet} of ${tested} tested (${onDeck} on decks kept, ${noWaterCell} outside the water cells)`,
  tiles: Object.fromEntries(Object.entries(tiles).sort(([a], [b]) => a.localeCompare(b))),
};
mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify(file));
console.log(JSON.stringify({ tested, noWaterCell, wetDropped: wet, wetOnDeckKept: onDeck, tiles: Object.keys(tiles).length, out: OUT, sample: sample.slice(0, 6), deckSample: deckSample.slice(0, 6) }));
if (PUBLISH) {
  const target = join(ROOT, 'municipal-trees', WET_TREES_FILE);
  writeFileSync(target, JSON.stringify(file));
  console.log(`published ${target}`);
}
