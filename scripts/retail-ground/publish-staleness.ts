/**
 * Ship the staleness successors (src/canalRecall/stalePublish.ts) into the published shop-templates extract, then re-apply
 * the note fixes (a tenant read at the door beats any listing). Afterwards: world:compile + publish (worldV1Inputs.test.ts).
 *
 *   node --import tsx scripts/retail-ground/publish-staleness.ts [--extract=public/data/extracts/amsterdam/shop-templates.json] [--held=<json>]
 */
import fs from 'node:fs';
import { publishStaleness, type FsqPlace, type StalenessFile } from '../../src/canalRecall/stalePublish.ts';
import { applyNoteFixes } from '../../src/canalRecall/shopNoteFixesApply.ts';
import { NOTE_FIXES } from '../../src/canalRecall/shopNoteFixes.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const file = arg('extract') ?? 'public/data/extracts/amsterdam/shop-templates.json';
const ext = JSON.parse(fs.readFileSync(file, 'utf8'));
const st = JSON.parse(fs.readFileSync('data/retail-ground/staleness.json', 'utf8')) as StalenessFile;
const fsqFile = fs.readdirSync('data/retail-ground').filter(f => /^fsq-places-amsterdam-\d+\.json$/.test(f)).sort().pop()!;
const fsq = (JSON.parse(fs.readFileSync(`data/retail-ground/${fsqFile}`, 'utf8')) as { places: FsqPlace[] }).places;
const r = publishStaleness(ext, st, fsq);
const before = new Set(ext.staleSure ?? []);
applyNoteFixes(ext, NOTE_FIXES);
const fixed = [...before].filter(p => !(ext.staleSure ?? []).includes(p)).length;
fs.writeFileSync(file, JSON.stringify(ext));
console.log(`successors ${r.stale}, default tier ${ext.staleSure?.length ?? 0} stale + ${ext.gapSure?.length ?? 0} gap; held for review (old business seen later, ${fsqFile}): ${r.held.length}; taken by note fixes: ${fixed}`);
for (const h of r.held) console.log(`  held ${h.pand.slice(-10)} ${h.old} (seen ${h.seen}) over ${h.successor} (${h.since})`);
const held = arg('held'); if (held) fs.writeFileSync(held, JSON.stringify(r.held, null, 1));
