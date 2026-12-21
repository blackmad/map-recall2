// Investigation probe (worktree vibe/viaduct-investigation): the A10 / Henk Sneevlietweg viaduct.
// What decks exist near the crossing, how the riding surface drapes along the bridge ways,
// and what changes with dryWayDecks on.
//
//   node --import tsx scripts/own-ground/probe-viaduct-investigation.ts [--dry]
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, toLocal, fromLocal } from '../../src/canalRecall/ownGround/groundStore.ts';

const ROOT = 'public/data/extracts/amsterdam';
const dry = process.argv.includes('--dry');
const store = new GroundStore(async path => { const b = readFileSync(join(ROOT, path)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { roads: true, ...(dry ? { dryWayDecks: true } : {}) });
await store.init();

// Henk Sneevlietweg / A10 (Ringweg-West) crossing area
const CX = 4.8384, CY = 52.3458;
const [cx, cy] = toLocal(CX, CY);
console.log(`centre local ${cx.toFixed(1)},${cy.toFixed(1)} dryWayDecks=${dry}`);

// Prepare a 3x3 of cells around the centre
const keys = new Set<string>();
for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) keys.add(store.cellAt(cx + dx * 100, cy + dy * 100));
for (const k of [...keys].sort()) await store.prepareCell(k);

// Decks placed near the centre
const near = store.surface.decks.filter(d => {
  const p = d.profile, m = p.x.length >> 1;
  return Math.hypot(p.x[m] - cx, p.y[m] - cy) < 250;
});
console.log(`decks within 250 m: ${near.length}`);
for (const d of near) {
  const p = d.profile, m = p.x.length >> 1;
  const [lng, lat] = fromLocal(p.x[m], p.y[m]);
  console.log(`  ${p.id} "${p.name}" family=${p.family} at ${lng.toFixed(5)},${lat.toFixed(5)} deck=${p.deck.map(v => v.toFixed(1))} water=${p.water ? p.water.map(v => v.toFixed(1)) : null} under=${p.under ? JSON.stringify(p.under) : null} wayEnds=${p.wayEnds ? JSON.stringify(p.wayEnds) : null} core=${p.core ? JSON.stringify(p.core) : null} banks=${p.banks ? JSON.stringify(p.banks) : null}`);
}

// The Henk Sneevlietweg bridge ways and the A10 ways: sample ground vs surface height along them
const WAY_IDS = [7381627, 32011066, 707002640, 707002643, 1270857693, 200183552, 32011079, 32011082, 32011117, 32011116, 7381747, 7381814, 7381815, 776821855, 7381743];
for (const key of [...keys].sort()) {
  const input = await store.cellInput(key, 0).catch(() => null);
  if (!input) continue;
  for (const e of [input.osm, ...(input.osmAround ?? [])]) {
    if (!e) continue;
    for (const w of e.ways) {
      if (!WAY_IDS.includes(w.id)) continue;
      const pts = w.g.map((q: number[]) => toLocal(q[0], q[1]));
      console.log(`\nway ${w.id} ${w.tags.highway} bridge=${w.tags.bridge} layer=${w.tags.layer} name=${w.tags.name ?? ''} (${pts.length} pts)`);
      // sample every ~10 m along the way
      let acc = 0;
      for (let i = 0; i + 1 < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
        const l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(l / 10));
        for (let j = i === 0 ? 0 : 1; j <= n; j++) {
          const t = j / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
          const g = store.surface.ground(x, y), h = store.surface.height(x, y);
          const [lng, lat] = fromLocal(x, y);
          console.log(`  ${lng.toFixed(5)},${lat.toFixed(5)} ground=${g.toFixed(2)} surface=${h.toFixed(2)} lift=${(h - g).toFixed(2)}`);
        }
      }
    }
  }
}
