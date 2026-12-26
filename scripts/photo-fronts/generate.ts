/**
 * Photo fronts, staging run: the readings of a district's street photos as the renderer's front records.
 *
 *   node --import tsx scripts/photo-fronts/generate.ts --district=museumkwartier [--stage-data] [--import=<folder of set-NN/answers-*.json>]
 *
 * --import copies the raw answers into data/photo-fronts/<district>/readings.json (merged per pand), the committed source.
 * --measure prints the command that reads the fronts' heights into data/photo-fronts/<district>/heights.json; run it after new
 * readings, then this script again.
 * Writes artifacts/photo-fronts/<district>/{row-front,report}.json; --stage-data also data/photo-fronts/<district>/row-front.json,
 * from which the integrator publishes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describedPands, districtPands, namedStreets } from '../buurt-generators/generate.ts';
import { districtRows } from '../../src/canalRecall/buurtGenerator/rows.ts';
import { isPhotoFront, mergeReadings, photoFronts, type PhotoReading } from '../../src/canalRecall/photoFronts/generate.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
/** The buurten a district's readings lie in. */
const DISTRICTS: Readonly<Record<string, readonly string[]>> = {
  museumkwartier: ['ET02', 'EV01', 'EV02', 'KB01', 'KB02', 'KC01', 'KC02', 'KC03', 'KC04', 'KD01', 'KD02', 'KD03', 'KD04', 'KD05', 'KD06', 'KD07', 'KD08', 'KD09', 'KD10'],
};
const FIELDS = ['shows_front', 'fronts', 'storeys', 'bays', 'top', 'cornice', 'roof', 'wall', 'wall_colour', 'windows', 'balconies', 'bay_windows', 'bands', 'unsure'] as const;

const district = arg('district') ?? 'museumkwartier', data = `data/photo-fronts/${district}`, file = path.join(data, 'readings.json');
if (!DISTRICTS[district]) throw new Error(`unknown district ${district}`);
const from = arg('import');
if (from) {
  const byPand = new Map<string, PhotoReading[]>();
  for (const set of fs.readdirSync(from).sort()) {
    const answers = path.join(from, set, 'answers-agy.json');
    if (!fs.existsSync(answers)) continue;
    for (const [photo, r] of Object.entries(JSON.parse(fs.readFileSync(answers, 'utf8')) as Record<string, Record<string, unknown>>)) {
      const id = photo.slice(0, 16);
      (byPand.get(id) ?? byPand.set(id, []).get(id)!).push(Object.fromEntries(FIELDS.map(k => [k, r[k] ?? null])) as unknown as PhotoReading);
    }
  }
  const merged = [...byPand].sort().flatMap(([id, rs]) => { const r = mergeReadings(rs); return r ? [`${JSON.stringify(id)}: ${JSON.stringify(r)}`] : []; });
  fs.mkdirSync(data, { recursive: true });
  fs.writeFileSync(file, `{\n${merged.join(',\n')}\n}\n`);
  console.log(`${file}: ${merged.length} pands read of ${byPand.size} photographed`);
}
const readings = new Map(Object.entries(JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, PhotoReading>));
const pands = districtPands({ buurten: [...DISTRICTS[district]] } as never), described = describedPands(isPhotoFront);
// 3DBAG's eaves is the lowest roof edge: a rear wing's on many of these houses, which would make a shed of them (rows.ts minor).
const whole = pands.map(p => p.heightM && p.eavesM !== null && p.eavesM < 0.75 * p.heightM ? { ...p, eavesM: p.heightM } : p);
const all = whole.flatMap(p => p.ring), box = [Math.min(...all.map(c => c[0])), Math.min(...all.map(c => c[1])), Math.max(...all.map(c => c[0])), Math.max(...all.map(c => c[1]))];
const streets = namedStreets().filter(s => s.path.some(([x, y]) => x > box[0] - 0.002 && x < box[2] + 0.002 && y > box[1] - 0.002 && y < box[3] + 0.002));
const byId = new Map(pands.map(p => [p.id, p]));
const rows = districtRows(whole, streets, { singles: true }).rows.map(r => ({ ...r, members: r.members.map(m => ({ ...m, pand: byId.get(m.pand.id)! })) }));
const heightFile = path.join(data, 'heights.json');
const heights = fs.existsSync(heightFile) ? JSON.parse(fs.readFileSync(heightFile, 'utf8')).roofs : {};
const { records, skipped } = photoFronts(rows, readings, described, heights);
const placed = new Set([...records.map(r => r.pandId), ...skipped.map(s => s.id)]);
for (const id of readings.keys()) if (!placed.has(id) && !described.has(id)) skipped.push({ id, reason: 'no-front' });
const count: Record<string, number> = {};
for (const s of skipped) count[s.reason] = (count[s.reason] ?? 0) + 1;
const out = `artifacts/photo-fronts/${district}`, at = new Date().toISOString().slice(0, 10);
fs.mkdirSync(out, { recursive: true });
// For the height survey: the read pands' front lines.
const wanted = rows.flatMap(r => r.members.flatMap(m => { const id = m.pand.id.replace(/^NL\.IMBAG\.Pand\./, ''); return readings.has(id) && !described.has(id) ? [{ id, m, row: r.id }] : []; }));
fs.writeFileSync(path.join(out, 'rows.json'), JSON.stringify({ rows: wanted.map(x => ({ id: x.id, members: [{ pandId: x.id }] })) }));
fs.writeFileSync(path.join(out, 'fronts.json'), JSON.stringify({ fronts: Object.fromEntries(wanted.map(x => [x.id, { street: x.m.front.street, a: x.m.front.lineA, b: x.m.front.lineB }])) }));
fs.writeFileSync(path.join(out, 'row-front.json'), JSON.stringify({ version: 1, district, generatedAt: at, records }));
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify({ district, at, read: readings.size, drawn: records.length, skipped: count, list: skipped }, null, 1));
if (process.argv.includes('--stage-data')) fs.copyFileSync(path.join(out, 'row-front.json'), path.join(data, 'row-front.json'));
console.log(`${readings.size} read, ${[...readings.keys()].filter(id => described.has(id)).length} already described, ${records.length} drawn; not drawn: ${JSON.stringify(count)}`);
if (process.argv.includes('--measure')) console.log(`node --import tsx scripts/buurt-generators/measure-roofs.ts --stage=${out} --out=${heightFile} --buurten=${DISTRICTS[district].join(',')}`);
