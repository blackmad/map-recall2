// Chains drawn in made-up colours, citywide (David 2026-12-22: "brand colours picked at random"). src/canalRecall/
// brandLooks.ts says what counts. check-brand-looks.known.json holds the shops still wrong per chain (scripts/lib/
// ratchet.ts: the list may only shrink; --update takes off what is fixed). `exceptions`: chain -> why no colour is right.
// To fix one: read its board on a panorama into EYE_READ_BOARDS (retailChainBoards.ts).
//
//   npm run check:brand-looks [-- --update]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { brandFaults, type BrandFault, type BrandFront } from '../../src/canalRecall/brandLooks.ts';
import { ratchet } from '../lib/ratchet.ts';

const root = new URL('../../', import.meta.url), read = (p: string) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
type Row = [number, number, number, string?, number?];

/** The shop fronts of the published extract, each with the word on its sign. */
export function brandFronts(): BrandFront[] {
  const t = read('public/data/extracts/amsterdam/shop-templates.json') as { buildings: Record<string, Row>; names?: Record<string, string> };
  return Object.entries(t.buildings).map(([pand, r]) => ({ pand, word: t.names?.[pand] ?? r[3] ?? '' }));
}
export function currentBrandFaults(): BrandFault[] {
  const o = read('data/retail-ground/chain-overrides.json') as Record<string, { fascia?: string }>;
  return brandFaults(brandFronts(), new Set(Object.keys(o).filter(k => o[k].fascia)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = new URL('scripts/retail-ground/check-brand-looks.known.json', root), known = JSON.parse(readFileSync(file, 'utf8'));
  const found = currentBrandFaults().filter(f => !(f.name in known.exceptions)), now = Object.fromEntries(found.map(f => [f.name, f.fronts]));
  const { fails, next } = ratchet(known.fronts, now);
  const total = found.reduce((n, f) => n + f.fronts, 0);
  console.log(`${found.length} chains, ${total} shops in made-up colours (${['unknown', 'trade'].map(k => `${found.filter(f => f.kind === k).length} ${k}`).join(', ')})`);
  if (process.argv.includes('--update')) { writeFileSync(file, `${JSON.stringify({ ...known, fronts: next }, null, 1)}\n`); console.log(`listed ${Object.keys(next).length}`); }
  const left = process.argv.includes('--update') ? fails.filter(f => f.kind !== 'fixed') : fails;
  for (const f of left) console.log(`FAIL ${f.key}: ${f.why}${found.find(x => x.name === f.key) ? ` (${found.find(x => x.name === f.key)!.detail})` : ''}`);
  if (left.length) process.exitCode = 1;
}
