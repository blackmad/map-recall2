// Lane shop-host-fit: how many "unseated" businesses (data/retail-ground/staleness.json `unseated`) a per-unit split of
// the ground floor seats (template-units.ts templateUnits on the published extract). Read-only.
//   node --import tsx scripts/retail-ground/unit-split-census.ts --staleness=<staleness.json> [--out=seats.json]
//     [--extra=<osm node id,...>]  (businesses the staleness list does not carry, e.g. Maracuyá 1687467626, note e5e8bbab)
import fs from 'node:fs';
import { PUBLISHED, extraNodes, templateUnits, type TemplatesIn, type Unseated } from './template-units.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const unseated = (JSON.parse(fs.readFileSync(arg('staleness') ?? 'data/retail-ground/staleness.json', 'utf8')) as { unseated: Unseated[] }).unseated;
unseated.push(...extraNodes((arg('extra') ?? '').split(',').filter(Boolean).map(Number)));
const r = templateUnits(unseated, JSON.parse(fs.readFileSync(PUBLISHED, 'utf8')) as TemplatesIn);
console.log(JSON.stringify(r.stats, null, 1));
if (arg('out')) fs.writeFileSync(arg('out')!, JSON.stringify({ ...r.stats, seats: r.seats, units: r.units }, null, 1));
