/**
 * Apply src/canalRecall/shopNoteFixes.ts to the published shop-templates extract (idempotent; run again after any
 * rebuild of the extract). Afterwards the world cells need `npm run world:compile -- --shell --against=none` + publish
 * (src/canalRecall/world/worldV1Inputs.test.ts fails until then).
 *
 *   node --import tsx scripts/retail-ground/apply-note-fixes.ts [--extract=public/data/extracts/amsterdam/shop-templates.json]
 */
import fs from 'node:fs';
import { applyNoteFixes } from '../../src/canalRecall/shopNoteFixesApply.ts';
import { NOTE_FIXES } from '../../src/canalRecall/shopNoteFixes.ts';

const file = process.argv.find(a => a.startsWith('--extract='))?.slice(10) ?? 'public/data/extracts/amsterdam/shop-templates.json';
const ext = JSON.parse(fs.readFileSync(file, 'utf8'));
const log = applyNoteFixes(ext, NOTE_FIXES);
fs.writeFileSync(file, JSON.stringify(ext));
for (const l of log) console.log(l);
