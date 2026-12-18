// Houseboat storeys from measured height (houseboat plan G7). The AHN4 0.5 m DSM (2020, CC0,
// PDOK WCS; ahn.ts) is sampled over each outline, 0.75 m in from its edge; the cabin top is
// the highest plateau that covers a fifth of the inset (a roof, not a tree branch or a stove
// pipe), measured above the water. Levels follow from the height bands in storeyLevels, set on
// the arks OSM tags (scripts/houseboat-kinds/storeys.ts --truth prints the confusion matrix).
// An outline the photo pass marked stale (an empty berth) is not measured; a boat absent in
// 2020 reads as water or deck and gets no level (too low to be a cabin).
//   npx tsx scripts/houseboat-kinds/storeys.ts          -> artifacts/houseboat-kinds/storeys.json (features, cached)
//   npx tsx scripts/houseboat-kinds/storeys.ts --truth  -> also the confusion matrix on the OSM-tagged boats
// It writes scripts/houseboat-kinds/storey-levels.json, the committed verdicts (id -> levels, every
// boat with a clear reading, OSM-tagged ones included), which enrich.ts writes into the extract as
// `levels` + `levelsFrom: 'ahn'` wherever OSM has no building:levels.
// Review sheet: npx tsx scripts/houseboat-kinds/storeySheet.ts <name> --band=2 (or ids).
import fs from 'node:fs';
import { lngLatToRd } from '../../src/canalRecall/facade/rdNew.ts';
import type { Houseboat } from '../../src/canalRecall/houseboats.ts';
import { AHN_TILE_M, ahnStats, ahnTile, dsmSampler } from './ahn.ts';
import { measureStoreys, storeyLevels, type StoreyFeatures } from './storeyLevels.ts';

const OUT = 'artifacts/houseboat-kinds/storeys.json';
const { boats }: { boats: Houseboat[] } = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/houseboats.json', 'utf8'));
const rdRing = (b: Houseboat) => b.ring.map(p => { const r = lngLatToRd([p[0], p[1]]); return [r.x, r.y] as [number, number]; });

const cached: Record<string, StoreyFeatures> = fs.existsSync(OUT) && !process.argv.includes('--refresh') ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
// Stale outlines are measured too (the cross-check below) but never get a level.
const todo = boats.filter(b => !cached[b.id]);
if (todo.length) {
  // Fetch every tile first, a few at a time.
  const need = new Set<string>();
  for (const b of todo) {
    const rd = rdRing(b), xs = rd.map(p => p[0]), ys = rd.map(p => p[1]);
    for (let tx = Math.floor((Math.min(...xs) - 8) / AHN_TILE_M); tx <= Math.floor((Math.max(...xs) + 8) / AHN_TILE_M); tx++)
      for (let ty = Math.floor((Math.min(...ys) - 8) / AHN_TILE_M); ty <= Math.floor((Math.max(...ys) + 8) / AHN_TILE_M); ty++) need.add(`${tx}:${ty}`);
  }
  console.log(`${todo.length} boats to measure over ${need.size} AHN tiles`);
  const queue = [...need];
  let done = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let k = queue.shift(); k; k = queue.shift()) {
      const [tx, ty] = k.split(':').map(Number);
      await ahnTile(tx, ty);
      if (++done % 100 === 0) console.log(`  tiles ${done}/${need.size} (${ahnStats.fetched} fetched, ${(ahnStats.fetchedBytes / 1e6).toFixed(0)} MB)`);
    }
  }));
  for (const b of todo) {
    const rd = rdRing(b), xs = rd.map(p => p[0]), ys = rd.map(p => p[1]);
    const at = await dsmSampler([Math.min(...xs) - 8, Math.min(...ys) - 8, Math.max(...xs) + 8, Math.max(...ys) + 8]);
    cached[b.id] = measureStoreys(rd, at);
  }
  fs.mkdirSync('artifacts/houseboat-kinds', { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(cached));
  console.log(`AHN tiles: ${ahnStats.fetched} fetched (${(ahnStats.fetchedBytes / 1e6).toFixed(0)} MB), ${ahnStats.cached} cached -> ${OUT}`);
}

const VERDICTS = 'scripts/houseboat-kinds/storey-levels.json';
const verdicts: Record<string, number> = {};
for (const b of boats) { const v = !b.stale && cached[b.id] ? storeyLevels(cached[b.id]).levels : null; if (v) verdicts[b.id] = v; }
fs.writeFileSync(VERDICTS, JSON.stringify({ source: 'AHN4 0.5 m DSM (PDOK WCS dsm_05m, CC0), cabin top above NAP -0.40 m; scripts/houseboat-kinds/storeys.ts', boats: verdicts }, null, 0).replace(/,"/g, ',\n"') + '\n');
console.log(`${Object.keys(verdicts).length} verdicts -> ${VERDICTS}`);

if (process.argv.includes('--truth')) {
  const rows = ['1', '2', '3'], cols = ['-', '1', '2', '3'];
  const m: Record<string, Record<string, number>> = {};
  const miss: string[] = [];
  for (const b of boats) {
    if (!b.levels || b.stale || !cached[b.id]) continue;
    const got = storeyLevels(cached[b.id]).levels, k = got ? String(got) : '-';
    ((m[String(b.levels)] ??= {})[k] = (m[String(b.levels)]?.[k] ?? 0) + 1);
    if (got && got !== b.levels || !got) miss.push(`${b.id} osm ${b.levels} -> ${k} (${b.form ?? 'unlabelled'}, top ${cached[b.id].top?.toFixed(2) ?? '-'} m, share ${cached[b.id].topShare.toFixed(2)})`);
  }
  console.log('confusion (rows OSM building:levels, cols measured; - = no level emitted)');
  console.log(['osm\\ahn', ...cols].map(s => s.padStart(8)).join(''));
  for (const r of rows) console.log([r, ...cols.map(c => String(m[r]?.[c] ?? 0))].map(s => s.padStart(8)).join(''));
  for (const s of miss) console.log('  ' + s);
}

// Coverage: what the pass says about every boat, by the form the photo pass read.
{
  const tally: Record<string, Record<string, number>> = {}, why: Record<string, number> = {};
  for (const b of boats) {
    const v = b.stale ? { levels: null, why: 'stale (photo pass)' } : cached[b.id] ? storeyLevels(cached[b.id]) : { levels: null, why: 'unmeasured' };
    const k = v.levels ? String(v.levels) : '-', form = b.form ?? 'unlabelled';
    (tally[form] ??= {})[k] = (tally[form][k] ?? 0) + 1;
    if (!v.levels) { const r = v.why.replace(/[\d.]+/g, 'n'); why[r] = (why[r] ?? 0) + 1; }
  }
  console.log('levels by form', tally);
  console.log('no level, why', why);
  // The photo pass (2026) against AHN (2020): an empty berth now where AHN saw a cabin is a boat that left.
  const stale = boats.filter(b => b.stale && cached[b.id]), sawCabin = stale.filter(b => storeyLevels(cached[b.id]).levels);
  console.log(`stale outlines: ${stale.length}, AHN saw a cabin on ${sawCabin.length} (left since 2020; no level written)`);
}
