/**
 * No business baked into a block-face model (src/canalRecall/blockFace/tenantStrip.ts): every shopfront a retail slot
 * cannot express (retailSlotMigrate.ts `bespokeReasons`: a measured display, a historic ground front, `bespoke`) loses its
 * name, non-logo sign and fabric awning; the architecture stays. Ordinary shopfronts are retail-slot-migrate.ts's.
 * Dry run by default.
 *
 *   node --import tsx scripts/block-face/tenant-strip.ts                       # dry run over every face: what would go
 *   node --import tsx scripts/block-face/tenant-strip.ts --faces=a,b --apply   # rewrite those faces' intent.json
 *
 * Writes artifacts/retail-bays/strip-hints.json (what each stripped front carried, with its strip date: the photo's read
 * is kept, as retail-slot-migrate.ts keeps its face hints). Recompiling is a separate step (compile.ts --install).
 */
import fs from 'node:fs';
import path from 'node:path';
import {bespokeReasons, hintOfShopfront, rewriteShopfrontObjects, type FaceHint, type ShopfrontEdit} from '../../src/canalRecall/blockFace/retailSlotMigrate.ts';
import {bakedTenant, stripTenant} from '../../src/canalRecall/blockFace/tenantStrip.ts';
import {validateBlockFace} from '../../src/canalRecall/blockFace/intent.ts';
import {fileTypeLoader} from '../../src/canalRecall/blockFace/typeLibrary.ts';

const FACES = 'scripts/block-face/faces', OUT = 'artifacts/retail-bays';
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const apply = process.argv.includes('--apply'), only = arg('faces')?.split(',').filter(Boolean);
if (apply && !only?.length) throw Error('--apply needs --faces=<face,...>');
const loader = fileTypeLoader();
const faces = (only ?? fs.readdirSync(FACES).filter(f => fs.existsSync(path.join(FACES, f, 'intent.json')))).sort();
const hintsFile = path.join(OUT, 'strip-hints.json');
const prior: Record<string, FaceHint[]> = fs.existsSync(hintsFile) ? JSON.parse(fs.readFileSync(hintsFile, 'utf8')).faces ?? {} : {};
const hints: Record<string, FaceHint[]> = {}, slotable: string[] = [];
let stripped = 0, written = 0;
for (const face of faces) {
  const file = path.join(FACES, face, 'intent.json'), raw = fs.readFileSync(file, 'utf8'), intent = JSON.parse(raw);
  const faceDate: string | undefined = intent.sources?.find((s: any) => s.capturedAt)?.capturedAt;
  const edits: ShopfrontEdit[] = [], list: FaceHint[] = [];
  for (const h of intent.houses ?? []) {
    const gf = !!(h.design?.fronts?.some((f: any) => f.groundFront) || h.overrides?.fronts?.some((f: any) => f?.groundFront)
      || (h.type?.ground && typeof h.type.ground === 'object' && 'groundFront' in h.type.ground) || h.type?.modules?.some((m: any) => m.ground && typeof m.ground === 'object' && 'groundFront' in m.ground));
    const holders: {obj: any; where: string}[] = [];
    (h.design?.fronts ?? []).forEach((f: any, i: number) => { if (f?.shopfront && typeof f.shopfront === 'object') holders.push({obj: f, where: `design.fronts[${i}]`}); });
    (h.overrides?.fronts ?? []).forEach((f: any, i: number) => { if (f?.shopfront && typeof f.shopfront === 'object') holders.push({obj: f, where: `overrides.fronts[${i}]`}); });
    if (h.type?.ground?.shopfront && typeof h.type.ground === 'object') holders.push({obj: h.type.ground, where: 'type.ground'});
    (h.type?.modules ?? []).forEach((m: any, i: number) => { if (m.ground?.shopfront) holders.push({obj: m.ground, where: `type.modules[${i}].ground`}); });
    for (const {obj, where} of holders) {
      const sf = obj.shopfront, why = bakedTenant(sf);
      if (!why.length) continue;
      if (!bespokeReasons(sf, gf).length) { slotable.push(`${face} ${h.address ?? h.pandId} ${where}: ${why.join(', ')}`); continue; }
      const at = {pandId: h.pandId, ...(h.address ? {address: h.address} : {}), where, ...(h.groundFloor?.photoDate ?? faceDate ? {stripDate: h.groundFloor?.photoDate ?? faceDate} : {})};
      list.push(hintOfShopfront(sf, at));
      const out = stripTenant(sf);
      edits.push({shopfront: sf, key: 'shopfront', value: out});
      obj.shopfront = out;
      console.log(`  strip ${face} ${h.address ?? h.pandId} ${where}: ${why.join(', ')}`);
    }
  }
  if (!edits.length) { if (prior[face]) hints[face] = prior[face]; continue; }
  stripped += edits.length; hints[face] = list;
  const disc = path.join(FACES, face, 'discovery.json');
  validateBlockFace(structuredClone(intent), fs.existsSync(disc) ? JSON.parse(fs.readFileSync(disc, 'utf8')).members : undefined, loader);
  if (apply) {
    const text = rewriteShopfrontObjects(raw, edits);
    if (JSON.stringify(JSON.parse(text)) !== JSON.stringify(intent)) throw Error(`${face}: the rewritten text does not parse to the stripped intent`);
    fs.writeFileSync(file, text); written++;
  }
}
fs.mkdirSync(OUT, {recursive: true});
fs.writeFileSync(hintsFile, JSON.stringify({about: 'Tenants lifted off block-face shopfronts a retail slot cannot express (tenant-strip.ts): the live layer owns them; stripDate is the photo they were read from.', faces: {...(only ? prior : {}), ...hints}}, null, 1) + '\n');
console.log(`${apply ? 'APPLY' : 'dry run'}: ${stripped} fronts stripped on ${Object.keys(hints).filter(f => !prior[f] || hints[f] !== prior[f]).length} faces${apply ? `; ${written} intents written` : ''}`);
if (slotable.length) console.log(`${slotable.length} baked tenants on ordinary shopfronts (retail-slot-migrate.ts converts them):\n  ${slotable.join('\n  ')}`);
