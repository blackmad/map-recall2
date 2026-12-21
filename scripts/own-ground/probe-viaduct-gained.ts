// Investigation probe: the decks the under-pass relaxation gained/lost city-wide — span, grade, ends.
//
//   node --import tsx scripts/own-ground/probe-viaduct-gained.ts
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, dryDeckGrade, DRY_DECK_MAX_GRADE, fromLocal } from '../../src/canalRecall/ownGround/groundStore.ts';

const ROOT = 'public/data/extracts/amsterdam';
const GAINED = [1161226565, 1221605945, 1565876968, 200183552, 32011079, 322903998, 604753323, 608090444, 7376365];

async function deckedIds(dryDeckUnder: boolean): Promise<Set<string>> {
  const store = new GroundStore(async path => { const b = readFileSync(join(ROOT, path)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { roads: true, dryWayDecks: true, dryDeckUnder });
  await store.init();
  for (const k of [...store.osmCells].filter(k => store.covers(k)).sort()) await store.prepareCell(k);
  const ids = new Set(store.surface.decks.map(d => d.profile.id));
  // also report the gained ways' deck details
  if (dryDeckUnder) {
    for (const d of store.surface.decks) {
      const num = Number(d.profile.id.slice(3));
      if (!GAINED.includes(num)) continue;
      const p = d.profile, m = p.x.length >> 1;
      const [lng, lat] = fromLocal(p.x[m], p.y[m]);
      const grade = dryDeckGrade(p, store.deckGround ?? (() => 0));
      console.log(`${p.id} family=${p.family} at ${lng.toFixed(5)},${lat.toFixed(5)} deck=${p.deck.map(v => v.toFixed(1))} len=${(p.deck[1] - p.deck[0]).toFixed(1)}m grade=${grade.toFixed(3)} (max ${DRY_DECK_MAX_GRADE}) hw=${p.halfWidth[m].toFixed(1)} under=${p.under ? JSON.stringify(p.under.map(r => r.map(v => +v.toFixed(1)))) : null}`);
    }
  }
  return ids;
}

const oldGate = await deckedIds(false);
const fixed = await deckedIds(true);
const lost = [...oldGate].filter(id => !fixed.has(id));
console.log(`\nlost with the fix: ${lost.length}`);
for (const id of lost) console.log(`  ${id}`);
