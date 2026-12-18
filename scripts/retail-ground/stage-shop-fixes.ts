/**
 * Lane shopdata-20261217: stage the shop-templates extract with the join rules of src/canalRecall/shopExtractStage.ts
 * (staleness maps restored, chain duplicates, primary by BAG unit area, missing tenants seated, Foursquare trades, lone
 * letters joined), from the published extract and the committed source files. Never publishes.
 *
 *   node --import tsx scripts/retail-ground/stage-shop-fixes.ts [--out=public/data/extracts/amsterdam/staging/shop-templates.json]
 *     [--report=docs/reports/shop-extract-stage-20261217.md]
 *
 * Inputs: public/data/extracts/amsterdam/shop-templates.json (published), data/retail-ground/staleness.json,
 * fsq-places-amsterdam-*.json (newest), bag-units.json, unit-tenants.json (`missing`).
 * Output: the staged extract (default under the gitignored staging/ folder) and a coverage diff report: counts per
 * template before and after, every change with its receipt, and the reported notes' pands before and after.
 * Publishing is the integrator's: copy the staged file over the published one and recompile the world cells
 * (scripts/world/pipeline.ts stamps shopTemplate at compile time).
 */
import fs from 'node:fs';
import path from 'node:path';
import { stageShopExtract, rowWord, type FsqFile, type BagUnits, type MissingTenant, type StaleMaps } from '../../src/canalRecall/shopExtractStage.ts';
import type { ShopTemplateExtract } from '../../src/canalRecall/shopfronts.ts';
import { NOTE_PINS } from '../../src/canalRecall/shopExtractPins.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const read = <T>(f: string) => JSON.parse(fs.readFileSync(f, 'utf8')) as T;
const OUT = arg('out') ?? 'public/data/extracts/amsterdam/staging/shop-templates.json';
const REPORT = arg('report') ?? 'docs/reports/shop-extract-stage-20261217.md';
const PUBLISHED = 'public/data/extracts/amsterdam/shop-templates.json';
const fsqFile = fs.readdirSync('data/retail-ground').filter(f => /^fsq-places-amsterdam-\d+\.json$/.test(f)).sort().pop()!;

const published = read<ShopTemplateExtract>(PUBLISHED);
const { ext, log, counts } = stageShopExtract(published, {
  staleness: read<StaleMaps>('data/retail-ground/staleness.json'),
  fsq: read<FsqFile>(`data/retail-ground/${fsqFile}`),
  bag: read<BagUnits>('data/retail-ground/bag-units.json'),
  missing: read<{ missing: MissingTenant[] }>('data/retail-ground/unit-tenants.json').missing,
});
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(ext));

// Coverage: drawn template per row (refine, then trade, then the row's own) before and after.
const drawn = (e: ShopTemplateExtract, p: string) => { const r = e.buildings[p]; return r ? e.refine?.[p] ?? e.trade?.[p] ?? e.templates[r[0]] : '-'; };
const tally = (e: ShopTemplateExtract) => { const c: Record<string, number> = {}; for (const p of Object.keys(e.buildings)) { const t = drawn(e, p); c[t] = (c[t] ?? 0) + 1; } return c; };
const before = tally(published), after = tally(ext);
const changed = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(t => before[t] !== after[t]).sort();
const describe = (e: ShopTemplateExtract, p: string) => e.buildings[p] ? `${drawn(e, p)} ${rowWord(e, p) || '(no word)'}${e.stale?.[p] ? ` -> stale: ${e.stale[p][0]} ${e.stale[p][3]}${e.staleSure?.includes(p) || e.gapSure?.includes(p) ? ' (default tier)' : ' (all tier)'}` : ''}` : '(no row)';

const lines = [
  '# Shop extract stage, 2026-12-17 (lane shopdata)',
  '',
  `Script: \`node --import tsx scripts/retail-ground/stage-shop-fixes.ts\`; rules in \`src/canalRecall/shopExtractStage.ts\`. Staged to \`${OUT}\` (gitignored); not published.`,
  `Inputs: ${PUBLISHED}, data/retail-ground/staleness.json, ${fsqFile}, bag-units.json, unit-tenants.json.`,
  '',
  '## Counts',
  '',
  `Rows: ${Object.keys(published.buildings).length} published -> ${Object.keys(ext.buildings).length} staged.`,
  '',
  '| step | n |', '|---|---|',
  ...Object.entries(counts).map(([k, v]) => `| ${k} | ${v} |`),
  '',
  '## Drawn template per row, before -> after (changed only)',
  '',
  '| template | published | staged |', '|---|---|---|',
  ...changed.map(t => `| ${t} | ${before[t] ?? 0} | ${after[t] ?? 0} |`),
  '',
  '## Reported notes (named regressions, src/canalRecall/shopExtractPins.ts)',
  '',
  '| note | place | pand | published | staged |', '|---|---|---|---|---|',
  ...NOTE_PINS.map(n => `| ${n.note} | ${n.place} | ${n.pand.slice(-8)} | ${describe(published, n.pand)} | ${describe(ext, n.pand)} |`),
  '',
  '## Every change',
  '',
  '| step | pand | was | now | why |', '|---|---|---|---|---|',
  ...log.map(l => `| ${l.step} | ${l.pand.slice(-12)} | ${l.was.replace(/\|/g, '/')} | ${l.now.replace(/\|/g, '/')} | ${l.why.replace(/\|/g, '/')} |`),
  '',
];
fs.mkdirSync(path.dirname(REPORT), { recursive: true });
fs.writeFileSync(REPORT, lines.join('\n'));
console.log(JSON.stringify(counts));
console.log(`rows ${Object.keys(published.buildings).length} -> ${Object.keys(ext.buildings).length}; staged -> ${OUT}; report -> ${REPORT}`);
