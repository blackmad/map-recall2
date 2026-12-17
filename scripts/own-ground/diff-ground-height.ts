// Diff two ground-height extracts tile by tile (lane viaduct-decks-20261217: the crossing register's floor caps staged
// against the build without them). Per tile: samples that changed, lowered and raised; per record (the sample's centre
// in one of the record's deck rings, crossings.ts floorCaps): samples lowered, the largest and median drop.
//
//   npx tsx scripts/own-ground/diff-ground-height.ts <before dir> <after dir> [--json out.json]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { readGroundTile, type GroundIndex } from '../../src/canalRecall/ownGround/heightField.ts';
import { CROSSINGS, floorCaps, insideRing } from '../../src/canalRecall/ownGround/crossings.ts';
import { lngLatToRd } from '../../src/canalRecall/facade/rdNew.ts';

const [A, B] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const jsonAt = process.argv.indexOf('--json');
const load = (dir: string) => JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')) as GroundIndex;
const ia = load(A), ib = load(B);
const caps = floorCaps(CROSSINGS, ll => { const p = lngLatToRd(ll); return [p.x, p.y]; });
const tiles: { tile: string; changed: number; lowered: number; raised: number; maxDropM: number }[] = [];
const per = new Map<string, number[]>();
let raisedOutside = 0, loweredOutside = 0;
for (const eb of ib.tiles) {
  const key = `${eb[0]}_${eb[1]}`, ea = ia.tiles.find(t => t[0] === eb[0] && t[1] === eb[1]);
  const fa = join(A, 'tiles', `${key}.bin`), fb = join(B, 'tiles', `${key}.bin`);
  if (!ea || !existsSync(fa)) continue;
  const ha = readGroundTile(ia, ea, new Uint8Array(gunzipSync(readFileSync(fa)))), hb = readGroundTile(ib, eb, new Uint8Array(gunzipSync(readFileSync(fb))));
  const n = ib.samples, step = ib.tileSizeM / n;
  let changed = 0, lowered = 0, raised = 0, maxDrop = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, a = ha[k], b = hb[k];
    if (a === b || (a !== a && b !== b) || Math.abs(a - b) < 0.005) continue;
    changed++;
    const x = eb[0] * ib.tileSizeM + (i + 0.5) * step, y = eb[1] * ib.tileSizeM + (j + 0.5) * step;
    const rec = caps.find(c => c.rings.some(r => insideRing(r, x, y)));
    if (b < a) { lowered++; maxDrop = Math.max(maxDrop, a - b); if (rec) (per.get(rec.id) ?? per.set(rec.id, []).get(rec.id)!).push(a - b); else loweredOutside++; }
    else { raised++; if (!rec) raisedOutside++; }
  }
  tiles.push({ tile: key, changed, lowered, raised, maxDropM: +maxDrop.toFixed(2) });
}
const records = [...per].map(([id, d]) => { d.sort((p, q) => p - q); return { id, lowered: d.length, maxDropM: +d[d.length - 1].toFixed(2), medianDropM: +d[d.length >> 1].toFixed(2) }; }).sort((a, b) => b.maxDropM - a.maxDropM);
const out = { before: A, after: B, tilesCompared: tiles.length, tilesChanged: tiles.filter(t => t.changed).length, samplesLowered: tiles.reduce((s, t) => s + t.lowered, 0), samplesRaised: tiles.reduce((s, t) => s + t.raised, 0), loweredOutsideRecords: loweredOutside, raisedOutsideRecords: raisedOutside, records, tiles };
console.log(JSON.stringify(out, null, 1));
if (jsonAt > 0) writeFileSync(process.argv[jsonAt + 1], JSON.stringify(out, null, 1) + '\n');
