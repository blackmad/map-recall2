// The balcony and dormer reads the game draws (src/canalRecall/houseLine/readFronts.ts), from the describer's answers.
//   node --import tsx scripts/look/build-read-fronts.ts [--publish]
// Reads artifacts/describer-d1 (git-ignored on most machines; the published table is the durable copy) and writes
// artifacts/read-fronts/read-fronts.json; --publish copies it into the extract. A run that would lose reads the published
// table has keeps them, so a machine with only some of the answer folders cannot shrink it.
import fs from 'node:fs';
import path from 'node:path';
import { READ_FRONTS_FILE, isReadFrontsTable, type ReadFront, type ReadFrontsTable } from '../../src/canalRecall/houseLine/readFronts.ts';

const DIRS = ['answers-v43-crop', 'ring-20261114/answers'].map(d => path.join('artifacts/describer-d1', d));
const PUBLISHED = path.join('public/data/extracts/amsterdam', READ_FRONTS_FILE);
const old: unknown = fs.existsSync(PUBLISHED) ? JSON.parse(fs.readFileSync(PUBLISHED, 'utf8')) : null;
const ids: Record<string, ReadFront> = isReadFrontsTable(old) ? { ...old.ids } : {};
const before = Object.keys(ids).length;

for (const dir of DIRS) for (const file of fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')) : []) {
  const parsed: unknown = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  for (const a of (Array.isArray(parsed) ? parsed : [parsed]) as Array<Record<string, any>>) {
    if (!a?.pandId || a.readable !== true) continue;
    const b = Array.isArray(a.balconies) ? a.balconies.filter((r: unknown): r is number => Number.isInteger(r)) : null;
    const d = typeof a.dormers?.count === 'number' ? a.dormers.count > 0 : null;
    if (b || d !== null) ids[`NL.IMBAG.Pand.${a.pandId}`] = { b, d };
  }
}
// Post-war fronts read by eye (scripts/postwar-fronts/readings.json): where the photo shows no balcony, or only a rail on a
// window, the block's draw puts none (postwarKit/fronts.ts). The fronts with balconies keep the drawn stacks.
const postwar = JSON.parse(fs.readFileSync('scripts/postwar-fronts/readings.json', 'utf8')) as { fronts: { id: string; face?: string; balcony?: string }[]; alsoNone: { ids: string[] } };
for (const id of [...postwar.fronts.filter(f => f.face === 'front' && (f.balcony === 'none' || f.balcony === 'french')).map(f => f.id), ...postwar.alsoNone.ids]) ids[`NL.IMBAG.Pand.${id}`] ??= { b: [], d: null };
// The rows read by eye (prewar-fronts.ts) share the table and pass through.
const rows = isReadFrontsTable(old) ? old.rows : undefined;
const table: ReadFrontsTable = { version: 1, ...(rows ? { rows } : {}), source: 'scripts/look/build-read-fronts.ts: describer v4.3 (opus) on street panoramas; post-war fronts read by eye', ids: Object.fromEntries(Object.entries(ids).sort(([p], [q]) => (p < q ? -1 : 1))) };
const out = `artifacts/read-fronts/${READ_FRONTS_FILE}`;
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(table));
const all = Object.values(ids);
console.log(`${all.length} pands (${before} published before): ${all.filter(r => r.b?.length).length} with balconies, ${all.filter(r => r.b && !r.b.length).length} seen without, ${all.filter(r => r.d).length} with dormers, ${all.filter(r => r.d === false).length} without`);
if (process.argv.includes('--publish')) { fs.copyFileSync(out, PUBLISHED); console.log(`published ${PUBLISHED}`); }
