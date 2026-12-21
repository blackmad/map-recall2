// Investigation probe (worktree vibe/viaduct-investigation): city-wide census of OSM bridge=viaduct ways
// and which get a deck, with dryWayDecks off (default) vs on.
//
//   node --import tsx scripts/own-ground/probe-viaduct-census.ts
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { wayDeckWhy } from '../../src/canalRecall/ownGround/wayDecks.ts';

const ROOT = 'public/data/extracts/amsterdam';

// Collect every bridge way id from the OSM cells (bridge != no), not just bridge=viaduct: the Henk
// Sneevlietweg viaduct ways are tagged bridge=yes.
import { readdirSync } from 'node:fs';
const ids = new Set<number>();
const tags = new Map<number, any>();
for (const f of readdirSync(join(ROOT, 'own-ground-osm-v1/cells'))) {
  if (!f.endsWith('.json.gz')) continue;
  const d = JSON.parse(gunzipSync(readFileSync(join(ROOT, 'own-ground-osm-v1/cells', f))).toString());
  for (const w of d.ways ?? []) {
    if (w.tags?.bridge && w.tags.bridge !== 'no') { ids.add(w.id); tags.set(w.id, w.tags); }
  }
}
console.log(`bridge ways in extract: ${ids.size} (viaduct-tagged: ${[...tags.values()].filter(t => t.bridge === 'viaduct').length})`);

const deckedByMode = new Map<string, Set<string>>();
for (const mode of ['default', 'dry-old', 'dry-fixed'] as const) {
  const dry = mode !== 'default';
  const store = new GroundStore(async path => { const b = readFileSync(join(ROOT, path)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { roads: true, ...(dry ? { dryWayDecks: true, ...(mode === 'dry-old' ? { dryDeckUnder: false } : {}) } : {}) });
  await store.init();
  const why = new Map<string, string[]>();
  wayDeckWhy.fn = (id, reason) => { if (ids.has(Number(id.slice(3)))) (why.get(id) ?? why.set(id, []).get(id)!).push(reason); };
  const keys = [...store.osmCells].filter(k => store.covers(k)).sort();
  for (const k of keys) await store.prepareCell(k);
  wayDeckWhy.fn = null;
  const decked = new Set(store.surface.decks.map(d => d.profile.id));
  deckedByMode.set(mode, decked);
  const counts = new Map<string, number>();
  let has = 0;
  for (const id of ids) {
    const key = `OSM${id}`;
    if (decked.has(key)) { has++; continue; }
    const r = (why.get(key) ?? ['never considered']).join('; ');
    const short = r.replace(/\d+(\.\d+)?/g, 'N');
    counts.set(short, (counts.get(short) ?? 0) + 1);
  }
  console.log(`\n[${mode}] ${has}/${ids.size} bridge ways have a deck`);
  for (const [r, n] of [...counts].sort((a, b) => b[1] - a[1])) console.log(`  ${n}x ${r}`);
  // by highway class
  const byHw = new Map<string, { total: number; decked: number }>();
  for (const id of ids) {
    const hw = tags.get(id)?.highway ?? '?';
    const e = byHw.get(hw) ?? { total: 0, decked: 0 };
    e.total++; if (decked.has(`OSM${id}`)) e.decked++;
    byHw.set(hw, e);
  }
  console.log('  by highway:');
  for (const [hw, e] of [...byHw].sort((a, b) => b[1].total - a[1].total)) console.log(`    ${hw}: ${e.decked}/${e.total}`);
}

// The fix's incremental effect: viaduct ways decked with the relaxation but not with the old gate.
const oldGate = deckedByMode.get('dry-old') ?? new Set<string>(), fixed = deckedByMode.get('dry-fixed') ?? new Set<string>();
const gained = [...fixed].filter(id => !oldGate.has(id) && ids.has(Number(id.slice(3))));
console.log(`\nfix gains ${gained.length} bridge ways over the old dry gate:`);
for (const id of gained.sort()) {
  const t = tags.get(Number(id.slice(3)));
  console.log(`  ${id} ${t?.highway ?? '?'} ${t?.name ?? ''} L=${t?.layer ?? '-'}`);
}
