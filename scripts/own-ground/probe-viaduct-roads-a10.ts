// Investigation probe (worktree vibe/viaduct-investigation): the BGT roads-v1 polygons around the
// A10 / Henk Sneevlietweg crossing — class, mesh, level h, area — and how many deck-level (h>=1)
// polygons there have no deck surface to draw on (skippedHigh mechanism, roadSurfaces.ts).
//
//   node --import tsx scripts/own-ground/probe-viaduct-roads.ts
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, toLocal, fromLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { decodeRoadLine } from '../../src/canalRecall/ownGround/roadCells.ts';

const ROOT = 'public/data/extracts/amsterdam';
const store = new GroundStore(async path => { const b = readFileSync(join(ROOT, path)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { roads: true });
await store.init();

const [cx, cy] = toLocal(4.8409, 52.34556); // the crossing
const R = 120;
const key = store.cellAt(cx, cy);
const seen = new Set<string>();
let deckPolys = 0, deckOnSurface = 0, groundPolys = 0;
const byClass = new Map<string, { n: number; area: number; h1: number }>();
for (const c of [key, ...GroundStore.neighbours(key)]) {
  const rc = await store.roadCell(c);
  for (const sf of rc?.surfaces ?? []) {
    const ring = decodeRoadLine(sf.r[0]);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, area = 0;
    for (let i = 0; i < ring.length; i++) {
      const [x, y] = ring[i], [x2, y2] = ring[(i + 1) % ring.length];
      area += x * y2 - x2 * y;
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    if (Math.hypot(mx - cx, my - cy) > R) continue;
    const id = `${c}:${sf.c}/${sf.k}/${sf.h}/${ring.length}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const a = Math.abs(area / 2);
    const e = byClass.get(`${sf.c}/${sf.k}`) ?? { n: 0, area: 0, h1: 0 };
    e.n++; e.area += a; if (sf.h >= 1) e.h1++;
    byClass.set(`${sf.c}/${sf.k}`, e);
    if (sf.h >= 1) {
      deckPolys++;
      // is there a deck surface at the polygon's interior point?
      const ix = ring[0][0], iy = ring[0][1];
      const h = store.surface.height(ix, iy), g = store.surface.ground(ix, iy);
      if (h - g > 0.05) deckOnSurface++;
    } else groundPolys++;
  }
}
console.log(`within ${R} m of the crossing: ${deckPolys} deck-level (h>=1) polygons, ${deckOnSurface} with a lifted surface under them; ${groundPolys} ground-level polygons`);
console.log('by class/mesh:');
for (const [k, e] of [...byClass].sort((a, b) => b[1].area - a[1].area)) {
  console.log(`  ${k}: n=${e.n} area=${e.area.toFixed(0)} m2 (h>=1: ${e.h1})`);
}
