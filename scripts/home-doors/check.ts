// Homes' street doors beside shop fronts: every door the data holds is drawn, whole, and nothing stands over it.
//
//   npm run check:home-doors                     # the sample tiles of max.json; exit 1 when a count rises, or can be lowered
//   npm run check:home-doors -- --list           # the pands behind each count
//   npm run check:home-doors -- --write          # lower the counts to today's
//   npm run check:home-doors -- --from=a.json,b.json   # the whole city, from home-door-census.ts runs (40 CPU minutes)
//
// The hand-made blocks draw their own doors (retail-bays) and are not counted here.
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../world/pipeline.ts';
import { probeFronts } from '../retail-ground/home-door-census.ts';
import { countDoors, type ProbedFront } from './count.ts';

const LEDGER = path.join(ROOT, 'scripts/home-doors/max.json');
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3), has = (k: string) => process.argv.includes(`--${k}`);
type Counts = { missing: number; covered: number; narrow: number };
const ledger = JSON.parse(fs.readFileSync(LEDGER, 'utf8')) as { tiles: string[]; max: Counts; city: Counts & { wanted: number; date: string } };
const doors = (JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/extracts/amsterdam/shop-templates.json'), 'utf8')) as { homeDoors: Record<string, unknown[]> }).homeDoors;

const from = arg('from');
const fronts = from ? from.split(',').flatMap(f => JSON.parse(fs.readFileSync(f, 'utf8')) as ProbedFront[]) : await probeFronts(ledger.tiles) as ProbedFront[];
// On the sample only the pands its tiles hold; citywide a pand no tile built is itself a fault.
const seen = new Set(fronts.map(f => f.id)), r = countDoors(fronts, from ? doors : Object.fromEntries(Object.entries(doors).filter(([id]) => seen.has(id))));
const now: Counts = { missing: r.missing.length + r.unseen.length, covered: r.covered.length, narrow: r.narrow.length }, max: Counts = from ? ledger.city : ledger.max;
console.log(`home doors, ${from ? 'whole city' : ledger.tiles.join(' ')}: ${r.wanted} wanted, ${r.drawn} drawn; missing ${now.missing} (max ${max.missing}), covered ${now.covered} (max ${max.covered}), narrow ${now.narrow} (max ${max.narrow})`);
if (has('list')) for (const k of ['missing', 'covered', 'narrow', 'unseen'] as const) for (const id of new Set(r[k])) console.log(`  ${k} ${id}`);
const keys = ['missing', 'covered', 'narrow'] as const, up = keys.filter(k => now[k] > max[k]), down = keys.filter(k => now[k] < max[k]);
if (has('write') && !up.length) {
  if (from) ledger.city = { ...now, wanted: r.wanted, date: new Date().toISOString().slice(0, 10) }; else ledger.max = now;
  fs.writeFileSync(LEDGER, `${JSON.stringify(ledger, null, 2)}\n`);
} else if (up.length || down.length) {
  console.error(up.length ? `more than before: ${up.join(', ')} (--list names them)` : `fewer than max.json holds: lower it with --write`);
  process.exitCode = 1;
}
