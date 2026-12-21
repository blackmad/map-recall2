// Investigation probe: ASCII ground-height map around the Henk Sneevlietweg sag,
// plus the A10 main-line geometry nearby.
//
//   node --import tsx scripts/own-ground/probe-viaduct-terrain.ts
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, toLocal, fromLocal } from '../../src/canalRecall/ownGround/groundStore.ts';

const ROOT = 'public/data/extracts/amsterdam';
const store = new GroundStore(async path => { const b = readFileSync(join(ROOT, path)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { roads: true });
await store.init();

const [cx, cy] = toLocal(4.8395, 52.3456);
const keys = new Set<string>();
for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) keys.add(store.cellAt(cx + dx * 100, cy + dy * 100));
for (const k of [...keys].sort()) await store.prepareCell(k);

// ASCII height map: 300 m x 300 m around the sag, 10 m cells. North up (+y = north).
const R = 150, STEP = 10;
console.log('ground z (scene m), 10 m cells, centre 4.8395,52.3456; rows north->south, cols west->east');
const chars = ' .:-=+*#%@';
let header = '      ';
for (let x = -R; x <= R; x += STEP * 5) header += String(Math.round(x)).padStart(6);
console.log(header);
for (let y = R; y >= -R; y -= STEP) {
  let row = String(Math.round(y)).padStart(5) + ' ';
  for (let x = -R; x <= R; x += STEP) {
    const g = store.surface.ground(cx + x, cy + y);
    // map -3..+7 to chars
    const t = Math.max(0, Math.min(9, Math.round((g + 3) / 10 * 9)));
    row += chars[t] + ' ';
  }
  console.log(row);
}
// legend: ' '=<-2.9, '.'=-2..-1, ':'=-1..0, '-'=0..1, '='=1..2, '+'=2..3, '*'=3..4, '#'=4..5, '%'=5..6, '@'=>6
