/**
 * Bespoke slots (the 2D sweep of 2026-12-18): hand a bespoke block-face front whose drawn brand logo is stale, or whose
 * photo shows a hoarding / empty shop over a named live tenant, to the live retail-bay layer; every other bespoke front
 * is kept as it is (src/canalRecall/blockFace/bespokeSlot.ts says which and why).
 *
 *   node --import tsx scripts/block-face/bespoke-slot-migrate.ts                       # dry run over every face: the plan
 *   node --import tsx scripts/block-face/bespoke-slot-migrate.ts --apply --faces=a,b   # write those faces' intents
 *
 * Live tenants: public/data/extracts/amsterdam/shop-templates.json (the pand's own word, its units' words, its
 * name; a chain unit by the chain's name, word and aliases). A template without a word names no one. Writes
 * artifacts/retail-bays/bespoke-slot-report.json. Recompiling and installing are separate steps (compile.ts --install).
 */
import fs from 'node:fs';
import path from 'node:path';
import {applyBespokeSlots, type BespokeDecision} from '../../src/canalRecall/blockFace/bespokeSlot.ts';
import {rewriteShopfrontObjects} from '../../src/canalRecall/blockFace/retailSlotMigrate.ts';
import {validateBlockFace} from '../../src/canalRecall/blockFace/intent.ts';
import {fileTypeLoader} from '../../src/canalRecall/blockFace/typeLibrary.ts';
import {RETAIL_CHAINS} from '../../src/canalRecall/retailChains.ts';

const FACES = 'scripts/block-face/faces', OUT = 'artifacts/retail-bays';
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const apply = process.argv.includes('--apply'), only = arg('faces')?.split(',').filter(Boolean);
if (apply && !only?.length) throw Error('--apply needs --faces=<face,...>');

const st = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8'));
const wordsOf = (w: unknown): string[] => {
  if (typeof w !== 'string' || !w.trim()) return [];
  if (!w.startsWith('@')) return [w];
  const c = RETAIL_CHAINS[w.slice(1)] as {name?: string; word?: string; names?: string[]} | undefined;
  return [w.slice(1).replace(/-/g, ' '), ...(c ? [c.name, c.word, ...(c.names ?? [])].filter((x): x is string => !!x) : [])];
};
const liveFor = (pandId: string): string[] => {
  const k = `NL.IMBAG.Pand.${pandId}`, out: string[] = [];
  const b = st.buildings?.[k];
  if (b) out.push(...wordsOf(b[3]));
  for (const u of st.units?.[k] ?? []) out.push(...wordsOf(u[5]));
  if (st.names?.[k]) out.push(st.names[k]);
  return [...new Set(out)];
};

/**
 * Slots held back, `<face>` -> `<pandId>/<where>` -> why (kept as they are). Each was converted, compiled and audited,
 * and the slot broke the face's install gate.
 */
const KEEPS: Record<string, Record<string, string>> = {
  'hooft-67-99': {
    '0363100012159753/design.fronts[0]': 'Celine logo, live KAREN MILLEN (PC Hooftstraat 71): as a slot the GLB audit reads a 0.018 m2 sliver of an upper window frame of No. 79 (166585, geometry unchanged) outside its wall, opening-outside-m2 0.01 -> 0.03 past the 0.02 slack; audit artefact, kept so the face installs with only its base failures',
  },
};

const loader = fileTypeLoader();
const faces = (only ?? fs.readdirSync(FACES).filter(f => fs.existsSync(path.join(FACES, f, 'intent.json')))).sort();
const report: Record<string, BespokeDecision[]> = {};
let written = 0, invalid = 0;
for (const face of faces) {
  const file = path.join(FACES, face, 'intent.json'), raw = fs.readFileSync(file, 'utf8');
  const r = applyBespokeSlots(JSON.parse(raw), liveFor, undefined, KEEPS[face]);
  if (!r.decisions.length) continue;
  report[face] = r.decisions;
  if (!r.edits.length) continue;
  try {
    const disc = path.join(FACES, face, 'discovery.json');
    validateBlockFace(structuredClone(r.intent), fs.existsSync(disc) ? JSON.parse(fs.readFileSync(disc, 'utf8')).members : undefined, loader);
  } catch (e) { invalid++; console.log(`  INVALID ${face}: ${(e as Error).message.split('\n').slice(0, 3).join(' | ').slice(0, 400)}`); continue; }
  if (apply) {
    const text = rewriteShopfrontObjects(raw, r.edits);
    if (JSON.stringify(JSON.parse(text)) !== JSON.stringify(r.intent)) throw Error(`${face}: the rewritten text does not parse to the migrated intent`);
    fs.writeFileSync(file, text); written++;
  }
}
const all = Object.values(report).flat(), by = (k: string) => all.filter(d => d.action.kind === k).length;
fs.mkdirSync(OUT, {recursive: true});
fs.writeFileSync(path.join(OUT, 'bespoke-slot-report.json'), JSON.stringify({about: 'Bespoke slots (bespoke-slot-migrate.ts): per bespoke block-face front, retail-slot / keep (with why) and the live names read.', generated: new Date().toISOString().slice(0, 10), faces: report}, null, 1) + '\n');
console.log(`${apply ? 'APPLY' : 'dry run'}: ${all.length} bespoke fronts on ${Object.keys(report).length} faces: retail-slot ${by('retail-slot')}, keep ${by('keep')}; ${invalid} faces do not validate${apply ? `; ${written} intents written` : ''}`);
for (const [face, list] of Object.entries(report)) for (const d of list) if (d.action.kind === 'retail-slot' || /live/.test(d.action.why)) console.log(`  ${d.action.kind} ${face} ${d.address ?? d.pandId}: ${d.action.why}`);
