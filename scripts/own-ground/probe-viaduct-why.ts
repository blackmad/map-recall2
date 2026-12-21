// Investigation probe: why the HSW bridge ways that cross the A10 main line do or don't get
// dry way decks with dryWayDecks on.
//
//   node --import tsx scripts/own-ground/probe-viaduct-why.ts
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { wayDeckWhy } from '../../src/canalRecall/ownGround/wayDecks.ts';

const ROOT = 'public/data/extracts/amsterdam';
// HSW ways crossing the A10 main line (x~+95) + the western sag ways + A10's own bridge ways
const IDS = [200183552, 32011082, 32011079, 1270857693, 7381627, 32011066, 32011117, 32011116, 7381814, 7381815, 7381747, 776821855, 7381743, 707002640, 707002643];
const ids = new Set(IDS.map(i => `OSM${i}`));
const why = new Map<string, string[]>();
wayDeckWhy.fn = (id, reason) => { if (ids.has(id)) (why.get(id) ?? why.set(id, []).get(id)!).push(reason); };

for (const dry of [false, true]) {
  why.clear();
  const noUnder = process.argv.includes('--no-under');
  const store = new GroundStore(async path => { const b = readFileSync(join(ROOT, path)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { roads: true, ...(dry ? { dryWayDecks: true, ...(noUnder ? { dryDeckUnder: false } : {}) } : {}) });
  await store.init();
  const keys = [...store.osmCells].filter(k => store.covers(k)).sort();
  for (const k of keys) await store.prepareCell(k);
  console.log(`\n=== dryWayDecks=${dry}${dry && noUnder ? ' (old gate, dryDeckUnder=false)' : dry ? ' (with under-pass relaxation)' : ''} ===`);
  for (const id of ids) {
    const has = store.surface.decks.some(d => d.profile.id === id);
    console.log(`${id}: ${has ? 'HAS DECK' : (why.get(id) ?? ['never considered']).join(' | ')}`);
  }
}
