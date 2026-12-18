// heights.streetsUnder for the register's hand-reviewed records (named, ring-rail, a10, tunnels, viaducts): every BGT
// ground polygon at hoogteligging 0 under each record's decks at its own AHN level (streetsUnder.ts). The bulk records
// (viaducts-auto) get theirs from auto.ts. A record's review stands: streetsUnder is an added field, drafted from open
// data with its source per entry, and `streetUnder` stays as the fallback for consumers that read one level.
//
//   node --import tsx scripts/crossings/streets-under.ts [--areas named,ring-rail,…] [--only id,…] [--write]
//
// Without --write it prints per record what it would set. Records without a deck or a deck top, and level, none and
// tunnel-only records, are skipped.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateFile, type CrossingFile } from '../../src/canalRecall/ownGround/crossings.ts';
import { lngLatToRd, rdToLngLat } from '../../src/canalRecall/facade/rdNew.ts';
import { ahn } from './sources.ts';
import { featurePolys, groundAt, streetsUnder } from './streetsUnder.ts';

type P = [number, number];
const args = process.argv.slice(2);
const argOf = (k: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const areas = (argOf('--areas') ?? 'named,ring-rail,a10,tunnels,viaducts').split(',');
const only = argOf('--only')?.split(',');
const toRd = (lng: number, lat: number): P => { const r = lngLatToRd([lng, lat]); return [r.x, r.y]; };
const fromRd = (x: number, y: number) => rdToLngLat({ x, y }) as [number, number];

let set = 0, none = 0, skipped = 0;
for (const area of areas) {
  const path = join('data/crossings', `${area}.json`);
  const file = JSON.parse(readFileSync(path, 'utf8')) as CrossingFile;
  for (const r of file.records) {
    if (only && !only.includes(r.id)) continue;
    const top = r.heights.deckTop;
    if (!r.plan.decks.length || top === undefined || r.kind === 'level' || r.kind === 'none') { skipped++; continue; }
    const pts = r.plan.decks.flatMap(d => d.ring);
    const pad = 0.0004, bb = [Math.min(...pts.map(p => p[0])) - pad, Math.min(...pts.map(p => p[1])) - pad * 0.6, Math.max(...pts.map(p => p[0])) + pad, Math.max(...pts.map(p => p[1])) + pad * 0.6];
    const [ground, dtm] = await Promise.all([groundAt(bb), ahn('dtm_05m', bb)]);
    const decks = r.plan.decks.map(d => d.ring.map(p => toRd(p[0], p[1])));
    const su = streetsUnder(decks, ground.map(f => ({ id: f.id, collection: f.collection, polys: featurePolys(f, toRd) })), p => dtm.at(p), top, fromRd);
    const keep = su.entries.filter(e => r.heights.soffit === undefined || e.nap < r.heights.soffit);
    console.log(`${area} ${r.id}: ${keep.length ? keep.map(e => `${e.nap} (${e.source.split(' ')[1]} ${e.source.split(' ')[2]})`).join(', ') : 'none'}${su.dropped.length ? `; dropped ${su.dropped.map(d => `${d.id} ${d.why.split(':')[1]?.trim() ?? d.why}`).join('; ')}` : ''}`);
    if (keep.length) { r.heights.streetsUnder = keep; set++; } else { delete r.heights.streetsUnder; none++; }
  }
  const errors = validateFile(file);
  for (const e of errors) console.log(`  INVALID ${e}`);
  if (args.includes('--write') && !errors.length) writeFileSync(path, JSON.stringify(file, null, 1) + '\n');
}
console.log(`streetsUnder set on ${set} records, none found on ${none}, ${skipped} skipped${args.includes('--write') ? '' : ' (dry run: --write to write)'}`);
