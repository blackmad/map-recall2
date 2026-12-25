/**
 * Cuts the shops the extract draws larger than the register allows (src/canalRecall/shopFit.ts): fronts over two houses
 * that hold one small shop, and empty shops invented beside a building's only tenant.
 *
 *   node --import tsx scripts/retail-ground/settle-extents.ts [--write]
 *
 * Run after any rebuild of shop-templates.json, then world:compile. Idempotent.
 */
import fs from 'node:fs';
import { shopReachM, soleTenant, spanFits } from '../../src/canalRecall/shopFit.ts';
import { NOTE_FIXES } from '../../src/canalRecall/shopNoteFixes.ts';
import { applyNoteFixes } from '../../src/canalRecall/shopNoteFixesApply.ts';
import { fullSignWord } from '../../src/canalRecall/shopTrades.ts';

const EXTRACT = 'public/data/extracts/amsterdam/shop-templates.json', SPANS = 'data/retail-ground/shop-spans.json', write = process.argv.includes('--write');
type Row = [number, number, number, string?, ...unknown[]]; type Unit = [number, number, number, number, number, string?];
type Ext = { templates: string[]; buildings: Record<string, Row>; spans: Record<string, [number, number, number, number]>; spanAdded: string[]; spanDoors: Record<string, unknown>; spanGround: Record<string, number>; spanBoards: Record<string, string>; units: Record<string, Unit[]>; names: Record<string, string>; fill: string[]; reach?: Record<string, number> };
const read = <T>(p: string): T => JSON.parse(fs.readFileSync(p, 'utf8')) as T, fid = (p: string): string => `NL.IMBAG.Pand.${p}`;
const ext = read<Ext>(EXTRACT), groups = read<{ rule: string; spans: Array<{ host: string; name: string; members: string[] }> }>(SPANS);
const bag = read<{ uses: string[]; units: Array<[number, number, string, string, number, number, number, number, string]> }>('data/retail-ground/bag-units.json');
const byPand = new Map<string, typeof bag.units>();
for (const u of bag.units) if (/winkel|bijeen|logies|sport/.test(bag.uses[u[4]])) (byPand.get(u[8]) ?? byPand.set(u[8], []).get(u[8])!).push(u);
const metres = (ax: number, ay: number, bx: number, by: number): number => Math.hypot((ax - bx) * 67_900, (ay - by) * 111_300);

const cut = groups.spans.filter(s => {
  const span = ext.spans[fid(s.host)], row = ext.buildings[fid(s.host)]; if (!span || !row) return false;
  const units = s.members.flatMap(m => byPand.get(m) ?? []), front = metres(...span), own = [...units].sort((a, b) => metres(a[6], a[7], row[1], row[2]) - metres(b[6], b[7], row[1], row[2]))[0];
  const addresses = new Set(units.map(u => u.slice(0, 4).join('/'))).size, ok = spanFits(front, own?.[5] ?? null, addresses);
  if (!ok) console.log(`one house, not ${s.members.length}: ${s.name}, ${front.toFixed(1)} m of front on ${own[5]} m2`);
  return !ok;
});
for (const s of cut) for (const m of s.members) {
  const id = fid(m); delete ext.spans[id]; delete ext.spanDoors[id]; delete ext.spanGround[id]; delete ext.spanBoards[id];
  if (ext.spanAdded.includes(id)) { ext.spanAdded = ext.spanAdded.filter(q => q !== id); delete ext.buildings[id]; delete ext.names[id]; }
}
let whole = 0;
for (const [id, us] of Object.entries(ext.units)) {
  const addresses = new Set((byPand.get(id.split('.').pop()!) ?? []).filter(u => /winkel|bijeen/.test(bag.uses[u[4]])).map(u => u.slice(0, 4).join('/'))).size;
  const i = soleTenant(us.map(u => ({ template: ext.templates[u[0]], name: u[5] ?? '' })), addresses); if (i === null) continue;
  const u = us[i], name = u[5]!; whole++; console.log(`the whole shop: ${name} (${id})`);
  let word = ''; for (const w of name.split(/\s+/)) { const next = `${word} ${w}`.trim(); if (!fullSignWord(next)) break; word = next; }
  ext.buildings[id] = [u[0], +((u[1] + u[3]) / 2).toFixed(6), +((u[2] + u[4]) / 2).toFixed(6), word || name.split(' ')[0]]; ext.names[id] = name; ext.fill = ext.fill.filter(f => f !== id); delete ext.units[id];
}
// A shop read off a photo stands over what the register left of the building (Ferdinand Bolstraat 90).
applyNoteFixes(ext as never, NOTE_FIXES);
// The one named shop of a building with other shop addresses fills its own width of wall, not all of them.
ext.reach = {};
for (const [id, row] of Object.entries(ext.buildings)) {
  if (ext.units[id] || ext.spans[id]) continue;
  const units = (byPand.get(id.split('.').pop()!) ?? []).filter(u => /winkel|bijeen/.test(bag.uses[u[4]])), own = [...units].sort((a, b) => metres(a[6], a[7], row[1], row[2]) - metres(b[6], b[7], row[1], row[2]))[0];
  const m = shopReachM(own?.[5] ?? null, new Set(units.map(u => u.slice(0, 4).join('/'))).size); if (m) ext.reach[id] = m;
}
console.log(`${Object.keys(ext.reach).length} shops share their building with other shop addresses`);
console.log(`${groups.spans.length} shops over several houses, ${cut.length} cut to one; ${whole} empty halves closed`);
if (write) { fs.writeFileSync(EXTRACT, JSON.stringify(ext)); fs.writeFileSync(SPANS, JSON.stringify({ ...groups, spans: groups.spans.filter(s => !cut.includes(s)) }, null, 1)); }
