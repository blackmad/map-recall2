// Investigation probe: why the Johan van Hasseltweg sibling ways lost/gained decks with the relaxation.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { wayDeckWhy } from '../../src/canalRecall/ownGround/wayDecks.ts';

const ROOT = 'public/data/extracts/amsterdam';
const IDS = [604753323, 604753328, 604753332, 604753334];
const ids = new Set(IDS.map(i => `OSM${i}`));
for (const under of [false, true]) {
  const why = new Map<string, string[]>();
  wayDeckWhy.fn = (id, reason) => { if (ids.has(id)) (why.get(id) ?? why.set(id, []).get(id)!).push(reason); };
  const store = new GroundStore(async path => { const b = readFileSync(join(ROOT, path)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { roads: true, dryWayDecks: true, dryDeckUnder: under });
  await store.init();
  for (const k of [...store.osmCells].filter(k => store.covers(k)).sort()) await store.prepareCell(k);
  wayDeckWhy.fn = null;
  console.log(`\n=== dryDeckUnder=${under} ===`);
  for (const id of ids) {
    const has = store.surface.decks.some(d => d.profile.id === id);
    console.log(`${id}: ${has ? 'HAS DECK' : (why.get(id) ?? ['never considered']).join(' | ')}`);
  }
}
