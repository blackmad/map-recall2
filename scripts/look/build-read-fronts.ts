// The balcony and dormer reads the game draws (src/canalRecall/houseLine/readFronts.ts), from the describer's answers.
//   node --import tsx scripts/look/build-read-fronts.ts [--publish]
// Reads artifacts/describer-d1 (git-ignored on most machines; the published table is the durable copy) and writes
// artifacts/read-fronts/read-fronts.json; --publish copies it into the extract. A run that would lose reads the published
// table has keeps them, so a machine with only some of the answer folders cannot shrink it.
import fs from 'node:fs';
import path from 'node:path';
import { packIds } from '../../src/canalRecall/look/packedIds.ts';
import { PANE_CELLS, paneCellsOf, statedPanes } from '../../src/canalRecall/look/smallPanes.ts';
import { READ_FRONTS_FILE, READ_GABLES, isReadFrontsTable, type ReadFront, type ReadFrontsTable } from '../../src/canalRecall/houseLine/readFronts.ts';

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
// The panes: every read that says, and the measured specs over them (look/smallPanes.ts statedPanes).
const SPEC_DIRS = fs.readdirSync('scripts/house-specs').map(d => path.join('scripts/house-specs', d, 'specs')).filter(d => fs.existsSync(d));
const panes = (pand: string, windows: unknown) => {
  const w = typeof windows === 'string' ? statedPanes(windows) : null, id = `NL.IMBAG.Pand.${pand}`;
  if (w) ids[id] = { ...(ids[id] ?? { b: null, d: null }), w };
};
for (const dir of ['answers-ah07', 'answers-v43-crop', 'answers'].map(d => path.join('artifacts/describer-d1', d))) for (const file of fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')) : []) {
  const a = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')) as { pandId?: string; readable?: boolean; windows?: string };
  if (a.pandId && a.readable === true) panes(a.pandId.slice(-16), a.windows);
}
for (const dir of SPEC_DIRS) for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const s = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')) as { pandId?: string; design?: { fronts?: Array<{ windows?: string }> } };
  if (s.pandId) panes(s.pandId.slice(-16), s.design?.fronts?.[0]?.windows);
}
// Carving: houses with a neck or bell gable whose register text names it, and the attics seen on a photo.
const facts = (JSON.parse(fs.readFileSync(path.join('public/data/extracts/amsterdam', 'monument-facts.json'), 'utf8')) as { buildings: Record<string, { gable?: string; elements?: Array<{ key: string }> }> }).buildings;
const CARVED = new Set(['sculpture', 'claws', 'festoons', 'crownCornice']);
const seen = JSON.parse(fs.readFileSync('scripts/look/gables-seen.json', 'utf8')) as { gables: Record<string, string>; rich: string[]; crest: string[] };
/** Prinsengracht 126: David's photo of 25 December 2026. */
const CREST_SEEN = ['0363100012174969', ...seen.crest];
const rich = Object.entries(facts).filter(([, f]) => ['neck', 'bell', 'raisedNeck'].includes(f.gable ?? '') && f.elements?.some(e => CARVED.has(e.key))).map(([id]) => id.slice(-16)).filter(id => id.startsWith('0363'));
/** Neck and bell gables whose crest a photo shows and the register leaves out: Prinsengracht 122. */
const RICH_SEEN = ['0363100012174776', ...seen.rich];
const gables = Object.fromEntries(READ_GABLES.map(shape => [shape, packIds(Object.keys(seen.gables).filter(id => seen.gables[id] === shape))]));
const carving = { rich: packIds([...new Set([...rich, ...RICH_SEEN])]), crest: packIds(CREST_SEEN) };
// Panes counted on a photo (pane-counts.json), by the cell that shows them.
const counts = Object.entries((JSON.parse(fs.readFileSync('scripts/look/pane-counts.json', 'utf8')) as { panes: Record<string, number[]> }).panes);
const counted = Object.fromEntries(PANE_CELLS.map(c => [c, counts.filter(([, [across, rows]]) => paneCellsOf(across, rows) === c).map(([id]) => id)]));
const high: Record<string, string[]> = {};
for (const [id, [, , across, rows, from]] of counts) if (from) (high[`${paneCellsOf(across, rows)}${from}`] ??= []).push(id);
const panesHigh = Object.fromEntries(Object.entries(high).map(([key, l]) => [key, packIds(l)]));
const panesTable = Object.fromEntries(Object.entries(counted).filter(([, l]) => l.length).map(([c, l]) => [c, packIds(l)]));
console.log(`panes counted: ${Object.entries(counted).map(([c, l]) => `${c} ${l.length}`).join(', ')}`);
// The rows read by eye (prewar-fronts.ts) share the table and pass through.
const rows = isReadFrontsTable(old) ? old.rows : undefined;
// So do the end walls read by scripts/postwar-fronts/end-wall-reads.ts.
const ends = isReadFrontsTable(old) ? old.ends : undefined;
const table: ReadFrontsTable = { version: 1, ...(rows ? { rows } : {}), ...(ends ? { ends } : {}), carving, gables, panes: panesTable, panesHigh, source: 'scripts/look/build-read-fronts.ts: describer v4.3 (opus) on street panoramas; post-war fronts read by eye', ids: Object.fromEntries(Object.entries(ids).sort(([p], [q]) => (p < q ? -1 : 1))) };
const out = `artifacts/read-fronts/${READ_FRONTS_FILE}`;
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(table));
const all = Object.values(ids);
console.log(`${all.length} pands (${before} published before): ${all.filter(r => r.b?.length).length} with balconies, ${all.filter(r => r.b && !r.b.length).length} seen without, ${all.filter(r => r.d).length} with dormers, ${all.filter(r => r.d === false).length} without`);
if (process.argv.includes('--publish')) { fs.copyFileSync(out, PUBLISHED); console.log(`published ${PUBLISHED}`); }
