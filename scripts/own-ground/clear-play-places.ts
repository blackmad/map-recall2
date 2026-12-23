// Take the generic play pieces and the double fence out of parks-v1 where a real playground or farm is built
// (src/canalRecall/playPlaces), and give the trees there the heights the register lacks. Run after adding a place: node --import tsx scripts/own-ground/clear-play-places.ts
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { PLAY_PLACES } from '../../src/canalRecall/playPlaces';
import { clearGeneric, clearWalls } from '../../src/canalRecall/playPlaces/clearGeneric';

const DIR = 'public/data/extracts/amsterdam/parks-v1/cells';
for (const f of readdirSync(DIR)) {
  const r = clearGeneric(JSON.parse(gunzipSync(readFileSync(`${DIR}/${f}`)).toString()));
  if (!r.points && !r.lines && !r.hedge) continue;
  writeFileSync(`${DIR}/${f}`, gzipSync(Buffer.from(JSON.stringify(r.cell)), { level: 9 }));
  console.log(`${f}: ${r.points} generic pieces and ${r.lines} fence lines removed, ${r.hedge} hedge corners`);
}

const EXTRAS = 'public/data/extracts/amsterdam/ground-extras-v1/cells';
for (const f of readdirSync(EXTRAS)) {
  const cell = JSON.parse(gunzipSync(readFileSync(`${EXTRAS}/${f}`)).toString()), r = clearWalls(cell.lines);
  if (!r.removed) continue;
  writeFileSync(`${EXTRAS}/${f}`, gzipSync(Buffer.from(JSON.stringify({ ...cell, lines: r.lines })), { level: 9 }));
  console.log(`${f}: ${r.removed} plaza walls removed or cut`);
}

const TREES = 'public/data/extracts/amsterdam/municipal-trees/tiles', Z = 15;
for (const p of PLAY_PLACES) if (p.trees) {
  const la = p.origin[0] * Math.PI / 180, x = Math.floor((p.origin[1] + 180) / 360 * 2 ** Z), y = Math.floor((1 - Math.asinh(Math.tan(la)) / Math.PI) / 2 * 2 ** Z), f = `${TREES}/${Z}-${x}-${y}.json.gz`;
  const tile = JSON.parse(gunzipSync(readFileSync(f)).toString()) as { trees: { id: string; height: number | null }[] };
  let n = 0;
  for (const t of tile.trees) { const h = p.trees[t.id]; if (h && t.height !== h) { t.height = h; n++; } }
  if (n) { writeFileSync(f, gzipSync(Buffer.from(JSON.stringify(tile)), { level: 9 })); console.log(`${f}: ${n} tree heights set`); }
}
