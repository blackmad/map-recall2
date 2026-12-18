/**
 * Lane shopdata-20261217: the staleness rank (src/canalRecall/shopStaleRank.ts) over every drawn shop row, top N to a
 * report. Answers David's 2d5109da ("how can we detect that in advance?") with a review order.
 *
 *   node --import tsx scripts/retail-ground/stale-rank.ts [--top=200] [--today=2026-12-17] [--out=docs/reports/shop-staleness-top200-20261217.md]
 *
 * Inputs: data/retail-ground/staleness.json (row scores, staleness.ts), unit-tenants.json (`stale`: BAG units whose
 * fused tenant is not OSM's business), public/data/extracts/amsterdam/shop-templates.json (the drawn rows).
 */
import fs from 'node:fs';
import { rankStaleness, type StalenessRow } from '../../src/canalRecall/shopStaleRank.ts';
import { STALE_NOTE_PINS } from '../../src/canalRecall/shopExtractPins.ts';


const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const read = <T>(f: string) => JSON.parse(fs.readFileSync(f, 'utf8')) as T;
const TOP = Number(arg('top') ?? 200), TODAY = arg('today') ?? '2026-12-17';
const OUT = arg('out') ?? `docs/reports/shop-staleness-top${TOP}-${TODAY.replace(/-/g, '')}.md`;

const st = read<{ today: string; rows: Record<string, StalenessRow>; staleSure: string[]; counts: Record<string, unknown> }>('data/retail-ground/staleness.json');
const ut = read<{ today: string; stale: Array<{ pand: string }> }>('data/retail-ground/unit-tenants.json');
const ext = read<{ buildings: Record<string, unknown> }>('public/data/extracts/amsterdam/shop-templates.json');
const ranked = rankStaleness(st.rows, { unitStale: new Set(ut.stale.map(u => u.pand)), sure: new Set(st.staleSure), today: TODAY, drawn: new Set(Object.keys(ext.buildings)) });
const pos = new Map(ranked.map((r, i) => [r.pand, i + 1]));
const notes = new Map<string, string>(STALE_NOTE_PINS.map(p => [p.pand, p.note] as const));
const cell = (s: string | undefined) => (s ?? '').replace(/\|/g, '/');
const lines = [
  `# Shop staleness rank, top ${TOP} (${TODAY})`,
  '',
  'How to detect a closed shop in advance (David, note 2d5109da): every drawn shop row gets one rank from signals the',
  'repo already has, so the likeliest out-of-date fronts are reviewed first. Rule: `src/canalRecall/shopStaleRank.ts`',
  '(row score from `retailStaleness.ts` scoreStaleness, plus the BAG-unit fusion of `unitTenants.ts`, a successor, the',
  'default tier and the OSM record\'s age). Script: `node --import tsx scripts/retail-ground/stale-rank.ts`.',
  '',
  `Sources: staleness.json of ${st.today} (OSM Overpass 2026-11-14, FSQ OS Places 2026-11-17, Overture 2026-10-21, horeca register`,
  `2026-11-28, panorama sign reads), unit-tenants.json of ${ut.today}. Ranked rows: ${ranked.length} (rows not listed by staleness.ts scored ok).`,
  '',
  '## Reported notes',
  '',
  '| note | pand | name | rank position | rank | signals |', '|---|---|---|---|---|---|',
  ...[...notes].map(([p, n]) => { const r = ranked.find(x => x.pand === p); return `| ${n} | ${p.slice(-8)} | ${cell(r?.name)} | ${pos.get(p) ?? 'not listed (ok)'} | ${r?.rank ?? '-'} | ${cell(r?.why.join(', '))} |`; }),
  '',
  `## Top ${TOP}`,
  '',
  '| # | rank | name | template | address | verdict | successor | signals |', '|---|---|---|---|---|---|---|---|',
  ...ranked.slice(0, TOP).map((r, i) => `| ${i + 1} | ${r.rank} | ${cell(r.name)}${notes.has(r.pand) ? ` (${notes.get(r.pand)})` : ''} | ${r.t} | ${cell(r.addr)} | ${r.verdict} | ${cell(r.successor)} | ${cell(r.why.join(', '))} |`),
  '',
];
fs.writeFileSync(OUT, lines.join('\n'));
console.log(`${ranked.length} ranked; top ${TOP} -> ${OUT}`);
for (const [p, n] of notes) console.log(n, p.slice(-8), pos.get(p) ?? 'not listed');
