/**
 * Bespoke rooms (lane 2d-m): the furnishing of every bespoke block-face front's room (src/canalRecall/blockFace/
 * bespokeRoomPlan.ts says which and why; the runtime is src/canalRecall/kitRetail/bespokeRooms.ts).
 *
 *   node --import tsx scripts/block-face/bespoke-rooms.ts            # stage: artifacts/retail-bays/bespoke-rooms.json + report
 *   node --import tsx scripts/block-face/bespoke-rooms.ts --publish  # also write public/data/extracts/amsterdam/bespoke-rooms.json
 *
 * Fronts: those the bespoke-slot sweep keeps baked (bespokeSlot.ts bespokeReasons). Live tenants: shop-templates.json,
 * read as bespoke-slot-migrate.ts reads them (names) and as the kit dress does (template, kitShop.ts).
 */
import fs from 'node:fs';
import path from 'node:path';
import {applyBespokeSlots} from '../../src/canalRecall/blockFace/bespokeSlot.ts';
import {decideBespokeRoom} from '../../src/canalRecall/blockFace/bespokeRoomPlan.ts';
import {kitShopOf, type KitShopTable} from '../../src/canalRecall/kitRetail/kitShop.ts';
import {liveShopOf} from '../../src/canalRecall/kitRetail/kitRetail.ts';
import {RETAIL_CHAINS} from '../../src/canalRecall/retailChains.ts';
import type {BespokeRoomShop, BespokeRoomsExtract} from '../../src/canalRecall/kitRetail/bespokeRooms.ts';

const FACES = 'scripts/block-face/faces', STAGE = 'artifacts/retail-bays', OUT = 'public/data/extracts/amsterdam/bespoke-rooms.json';
const publish = process.argv.includes('--publish');
const st = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8')) as KitShopTable & {units?: Record<string, unknown[][]>; names?: Record<string, string>};
const wordsOf = (w: unknown): string[] => {
  if (typeof w !== 'string' || !w.trim()) return [];
  if (!w.startsWith('@')) return [w];
  const c = RETAIL_CHAINS[w.slice(1)] as {name?: string; word?: string; names?: string[]} | undefined;
  return [w.slice(1).replace(/-/g, ' '), ...(c ? [c.name, c.word, ...(c.names ?? [])].filter((x): x is string => !!x) : [])];
};
const liveNames = (pandId: string): string[] => {
  const k = `NL.IMBAG.Pand.${pandId}`, out: string[] = [];
  const b = st.buildings?.[k] as unknown[] | undefined;
  if (b) out.push(...wordsOf(b[3]));
  for (const u of st.units?.[k] ?? []) out.push(...wordsOf(u[5]));
  if (st.names?.[k]) out.push(st.names[k]);
  return [...new Set(out)];
};
const pathGet = (o: any, where: string) => where.split('.').reduce((a, part) => { const m = /^(\w+)(?:\[(\d+)\])?$/.exec(part)!; const v = a?.[m[1]]; return m[2] !== undefined ? v?.[+m[2]] : v; }, o);

const pands: Record<string, BespokeRoomShop> = {};
const report: {face: string; pandId: string; address?: string; where: string; reasons: string[]; room: BespokeRoomShop | null; why: string}[] = [];
for (const face of fs.readdirSync(FACES).filter(f => fs.existsSync(path.join(FACES, f, 'intent.json'))).sort()) {
  const intent = JSON.parse(fs.readFileSync(path.join(FACES, face, 'intent.json'), 'utf8'));
  const r = applyBespokeSlots(intent, liveNames);
  for (const d of r.decisions) {
    if (d.action.kind !== 'keep') continue;
    const house = intent.houses.find((h: any) => h.pandId === d.pandId), holder = pathGet(house, d.where);
    const kit = kitShopOf(st, d.pandId), word = liveShopOf(st, d.pandId, k => RETAIL_CHAINS[k]?.word)?.word;
    const dec = decideBespokeRoom({
      shopfront: holder.shopfront, groundFloor: house.groundFloor, bakedRooms: !!intent.continuity?.shopRooms,
      live: kit ? {template: kit.template, ...(word ? {word} : {})} : null, liveNames: liveNames(d.pandId),
      names: [face, house.address ?? '', house.name ?? '', house.groundFloor?.name ?? ''].filter(Boolean),
    });
    report.push({face, pandId: d.pandId, ...(d.address ? {address: d.address} : {}), where: d.where, reasons: d.reasons, room: dec.room, why: dec.why});
    // One room record per pand: the first kept front's (a pand's fronts share their shop).
    if (dec.room && !pands[d.pandId]) pands[d.pandId] = dec.room;
  }
}
const generated = new Date().toISOString().slice(0, 10);
const extract: BespokeRoomsExtract = {version: 1, generated, about: 'Bespoke rooms (scripts/block-face/bespoke-rooms.ts, src/canalRecall/kitRetail/bespokeRooms.ts): per pand with a bespoke block-face shopfront, the archetype, name and display colour of the furnished room behind its opened glass.', pands};
fs.mkdirSync(STAGE, {recursive: true});
fs.writeFileSync(path.join(STAGE, 'bespoke-rooms.json'), JSON.stringify(extract) + '\n');
fs.writeFileSync(path.join(STAGE, 'bespoke-rooms-report.json'), JSON.stringify({generated, fronts: report}, null, 1) + '\n');
const by = (k: string) => report.filter(x => x.room?.source === k).length;
console.log(`${report.length} bespoke fronts: room ${report.filter(x => x.room).length} (baked ${by('baked')}, live ${by('live')}, alias ${by('alias')}, brand ${by('brand')}, category ${by('category')}), none ${report.filter(x => !x.room).length}; ${Object.keys(pands).length} pands`);
for (const x of report) if (!x.room) console.log(`  none ${x.face} ${x.address ?? x.pandId}: ${x.why}`);
if (publish) {
  const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) as BespokeRoomsExtract : null;
  const same = prev && JSON.stringify(prev.pands) === JSON.stringify(pands);
  if (!same) fs.writeFileSync(OUT, JSON.stringify(extract) + '\n');
  console.log(same ? `${OUT}: unchanged` : `${OUT}: published (${Object.keys(pands).length} pands)`);
}
