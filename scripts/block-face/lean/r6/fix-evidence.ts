/**
 * Lean round 6 evidence: the staged nassau-145-152 intent (round 5) with the three round-6 source fixes applied in code
 * (dark family neutral painted brick, accents through the strip white balance, the post-1850 frieze -> heavy and the
 * storey count BAG and the strip agree on), compiled and drawn beside the photo. No model calls.
 *
 *   node --import tsx scripts/block-face/lean/r6/fix-evidence.ts --intent=<staged intent.json> [--face=nassau-145-152] [--round=r6-fixed]
 */
import fs from 'node:fs';
import {faceFacts} from '../facts.ts';
import {selfCheck} from '../selfCheck.ts';
import {balanceAccents} from '../../../../src/canalRecall/blockFace/lean/white.ts';
import {MEASURED_FIXES} from '../../../../src/canalRecall/blockFace/lean/reconcile.ts';
import {labOfHex} from '../../../../src/canalRecall/blockFace/lean/frontRead.ts';
import {labToRgb} from '../../../../src/canalRecall/look/brickTone.ts';
import {toHex} from '../../../../src/canalRecall/blockFace/wallColour.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const face = arg('face') ?? 'nassau-145-152', intent = JSON.parse(fs.readFileSync(arg('intent')!, 'utf8'));
const ff = await faceFacts(face);
const plotOf = (pandId: string) => ff.plots.find(p => p.pandId === pandId)!;
const log: string[] = [];
// The front-read families of the staged run (lean.json), since faceFacts alone has no read.
const lean = JSON.parse(fs.readFileSync(`scripts/block-face/faces/${face}/lean.json`, 'utf8'));
const families: string[] = lean.stages.frontRead.plots.map((p: any) => p.family);
const fixFront = (f: any, pandIds: string[], at: string) => {
  const years = pandIds.map(id => plotOf(id).builtYear ?? 0);
  if (f.cornice === 'frieze' && years.every(y => y >= MEASURED_FIXES.friezeBeforeYear)) { f.cornice = 'heavy'; log.push(`${at}: cornice frieze -> heavy`); }
  for (const c of Object.values(f.crowns ?? {})) if ((c as any).cornice === 'frieze') (c as any).cornice = 'heavy';
  const agreed = pandIds.map(id => plotOf(id).storeys).filter(s => s.bag && s.bag === s.strip).map(s => s.bag!);
  if (agreed.length && agreed.every(v => v === agreed[0]) && typeof f.storeys === 'number' && f.storeys !== agreed[0] && !Array.isArray(f.bays) && !f.storeyHeights) { log.push(`${at}: storeys ${f.storeys} -> ${agreed[0]}`); f.storeys = agreed[0]; }
};
const fixPalette = (pal: any, dark: boolean, at: string) => {
  const before = JSON.stringify(pal);
  Object.assign(pal, balanceAccents(pal, pal.whitePoint));
  if (pal.cornice && pal.whitePoint && pal.frame) { /* cornice tone stays as staged */ }
  if (dark && pal.brick) { const L = labOfHex(pal.brick)[0]; pal.brick = toHex(labToRgb([L, 0, 0])); pal.wallMaterial = 'painted-brick'; }
  log.push(`${at}: palette ${before} -> ${JSON.stringify(pal)}`);
};
for (const t of intent.types ?? []) {
  const members = intent.houses.filter((h: any) => h.type?.type === t.id).map((h: any) => h.pandId as string);
  fixFront(t.body, members, t.id);
  for (const c of Object.values(t.crowns ?? {})) if ((c as any).cornice === 'frieze' && members.every((id: string) => (plotOf(id).builtYear ?? 0) >= 1850)) (c as any).cornice = 'heavy';
  const dark = members.every((id: string) => families[ff.plots.findIndex(p => p.pandId === id)] === 'dark');
  for (const [k, pal] of Object.entries(t.palettes ?? {})) fixPalette(pal, dark, `${t.id}.${k}`);
}
for (const h of intent.houses) {
  if (!h.design) continue;
  const i = ff.plots.findIndex(p => p.pandId === h.pandId);
  for (const f of h.design.fronts) fixFront(f, [h.pandId], h.address);
  fixPalette(h.design.palette, families[i] === 'dark', h.address);
}
const run = await selfCheck(ff, intent, new Map(), arg('round') ?? 'r6-fixed');
console.log(log.join('\n'));
console.log(run.sheet, run.checks.map(c => `${c.pass ? 'ok' : 'FAIL'} ${c.id}`).join(' | '));
