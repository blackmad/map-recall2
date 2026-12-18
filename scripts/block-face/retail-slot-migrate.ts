/**
 * Shopfront -> retail slot migration over the block-face intents (src/canalRecall/blockFace/retailSlotMigrate.ts; live
 * retail in custom buildings, plan 2026-12-17). Dry run by default: nothing under scripts/ is written.
 *
 *   node --import tsx scripts/block-face/retail-slot-migrate.ts                       # dry run over every face: counts, bespoke list
 *   node --import tsx scripts/block-face/retail-slot-migrate.ts --faces=a,b           # dry run over these faces
 *   node --import tsx scripts/block-face/retail-slot-migrate.ts --faces=a,b --apply   # rewrite those faces' intent.json
 *
 * Every run writes artifacts/retail-bays/face-hints.json (what the tenant owned: sign text and colours, fascia, riser and
 * fabric awning colours, the name, each with its strip date) and artifacts/retail-bays/migrate-report.json (per face:
 * converted, proposed bespoke, and whether the migrated intent validates). `--apply` writes only faces whose migrated
 * intent validates, and refuses without `--faces` (pilot faces first; recompiling is a separate step).
 */
import fs from 'node:fs';
import path from 'node:path';
import {migrateFaceIntent, rewriteShopfrontText, type BespokeFront, type FaceHint} from '../../src/canalRecall/blockFace/retailSlotMigrate.ts';
import {validateBlockFace} from '../../src/canalRecall/blockFace/intent.ts';
import {fileTypeLoader} from '../../src/canalRecall/blockFace/typeLibrary.ts';

const FACES = 'scripts/block-face/faces', OUT = 'artifacts/retail-bays';
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const apply = process.argv.includes('--apply'), only = arg('faces')?.split(',').filter(Boolean);
if (apply && !only?.length) throw Error('--apply needs --faces=<face,...>');
const loader = fileTypeLoader();
const faces = (only ?? fs.readdirSync(FACES).filter(f => fs.existsSync(path.join(FACES, f, 'intent.json')))).sort();

// Hints already lifted off a migrated face stay: its intent has no shopfront left to read them from again.
const hintsFile = path.join(OUT, 'face-hints.json');
const prior: Record<string, FaceHint[]> = fs.existsSync(hintsFile) ? JSON.parse(fs.readFileSync(hintsFile, 'utf8')).faces ?? {} : {};
const hints: Record<string, FaceHint[]> = {}, bespoke: Record<string, BespokeFront[]> = {}, report: Record<string, {converted: number; bespoke: number; valid: boolean; problem?: string}> = {};
let converted = 0, facesTouched = 0, invalid = 0, written = 0;
for (const face of faces) {
  const file = path.join(FACES, face, 'intent.json');
  const raw = fs.readFileSync(file, 'utf8'), input = JSON.parse(raw);
  const r = migrateFaceIntent(input);
  if (r.bespoke.length) bespoke[face] = r.bespoke;
  if (!r.changed && prior[face] && raw.includes('"retailSlot"')) hints[face] = prior[face];
  if (!r.changed) { if (r.bespoke.length) report[face] = {converted: 0, bespoke: r.bespoke.length, valid: true}; continue; }
  facesTouched++; converted += r.converted.length; hints[face] = r.converted;
  let problem: string | undefined;
  try {
    const disc = path.join(FACES, face, 'discovery.json');
    validateBlockFace(structuredClone(r.intent), fs.existsSync(disc) ? JSON.parse(fs.readFileSync(disc, 'utf8')).members : undefined, loader);
  } catch (e) { problem = (e as Error).message.split('\n').slice(0, 3).join(' | ').slice(0, 400); invalid++; }
  report[face] = {converted: r.converted.length, bespoke: r.bespoke.length, valid: !problem, ...(problem ? {problem} : {})};
  if (apply && !problem) {
    // Only the shopfront values change on disk (the file's own formatting kept); the text must parse back to the migrated intent.
    const text = rewriteShopfrontText(raw, r.pairs);
    if (JSON.stringify(JSON.parse(text)) !== JSON.stringify(r.intent)) throw Error(`${face}: the rewritten text does not parse to the migrated intent`);
    fs.writeFileSync(file, text); written++;
  }
}
fs.mkdirSync(OUT, {recursive: true});
fs.writeFileSync(hintsFile, JSON.stringify({about: 'Tenant details lifted off block-face shopfronts by retail-slot-migrate.ts: the live shop layer owns them now; stripDate is the photo they were read from.', generated: new Date().toISOString().slice(0, 10), faces: {...(only ? prior : {}), ...hints}}, null, 1) + '\n');
fs.writeFileSync(path.join(OUT, 'migrate-report.json'), JSON.stringify({faces: report, bespoke}, null, 1) + '\n');
const bespokeFronts = Object.values(bespoke).flat();
console.log(`${apply ? 'APPLY' : 'dry run'}: ${faces.length} faces read; ${converted} shopfronts -> retailSlot on ${facesTouched} faces; ${bespokeFronts.length} fronts proposed bespoke (left baked) on ${Object.keys(bespoke).length} faces; ${invalid} migrated faces do not validate${apply ? `; ${written} intents written` : ''}`);
const byWhy = new Map<string, number>();
for (const b of bespokeFronts) for (const w of b.why) { const k = w.replace(/ \(.*\)$/, ''); byWhy.set(k, (byWhy.get(k) ?? 0) + 1); }
console.log(`bespoke by reason: ${[...byWhy].map(([k, n]) => `${k} ${n}`).join(', ') || 'none'}`);
for (const [face, list] of Object.entries(bespoke)) for (const b of list) console.log(`  bespoke ${face} ${b.address ?? b.pandId} ${b.where}: ${b.why.join('; ')}`);
for (const [face, r] of Object.entries(report)) if (!r.valid) console.log(`  INVALID ${face}: ${r.problem}`);
console.log(`hints: ${path.join(OUT, 'face-hints.json')}; report: ${path.join(OUT, 'migrate-report.json')}`);
