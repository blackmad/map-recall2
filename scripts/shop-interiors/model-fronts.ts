// Lane shop-interiors-20261211 (modelFronts.ts, `?modelFronts=1`): the template pands a bespoke model covers
// (models/covers.json; cityExtras hides the pand as 'signature' while the model shows, so no template front draws: note
// c7d09365, Giant under overtoom-197) get a sign-only front at the model's ground-storey top.
//
//   npx tsx scripts/shop-interiors/model-fronts.ts             # writes the staging copy and prints coverage
//   npx tsx scripts/shop-interiors/model-fronts.ts --publish   # also writes public/data/extracts/amsterdam/model-fronts.json
//
// Per pand: the board's foot (m above the model's ground) is the highest crown of the model's ground-storey openings
// (retail-apertures.json, sill under 1.6 m) within 8 m of the shop's point, plus BOARD_GAP_M; with none, the fallback.
// Skipped: block faces (chunk-face-*: the tenant-data lane letters their kit boards), and models that carry a sign of
// their own: a material slot tag naming a sign, letters or a logo (material-slot-tags.ts), or the shop's word in the
// model's builder source.
import fs from 'node:fs';
import path from 'node:path';
import { MATERIAL_SLOT_TAGS } from '../landmarks/material-slot-tags.ts';
import { MODEL_FRONT_FALLBACK_Z, type ModelFrontsExtract } from '../../src/canalRecall/modelFronts.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');
const STAGING = path.join(ROOT, 'artifacts/model-fronts/model-fronts.json');
const PUBLISH = path.join(ROOT, 'public/data/extracts/amsterdam/model-fronts.json');
/** Ground-storey openings: sill under this (m). */
const GROUND_SILL_M = 1.6;
/** Openings that count for a shop: within this of its point (m). */
const NEAR_M = 8;
/** The board's foot over the openings' crown (m). */
const BOARD_GAP_M = 0.1;
/** A board foot outside this range (m) is not a shop's (a portico, a two-storey hall): the fallback instead. */
const FOOT_RANGE: readonly [number, number] = [2.4, 4.4];
const SIGN_RE = /\b(sign|signs|signage|letters?|lettering|logo|neon|wordmark)\b/i;

type Aperture = { base: [number, number, number]; sillM: number; crownM: number; widthM: number };
type Landmark = { id: string; surveyed?: { anchor: [number, number]; northOffsetDegrees?: number }; facingOffsetDegrees?: number };

const read = (p: string) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const covers = read('public/canal-drive/models/covers.json').models as Record<string, { p?: string[] }>;
const landmarks = Object.values(read('public/canal-drive/models/signature-landmarks.json').models as Record<string, Landmark>);
const byModel = new Map(landmarks.map(l => [l.id, l]));
const apertures = read('public/canal-drive/retail-apertures.json').models as Record<string, Aperture[]>;
const templates = read('public/data/extracts/amsterdam/shop-templates.json') as { templates: string[]; buildings: Record<string, [number, number, number, string?]> };

const builderText = new Map<string, string>();
const builderOf = (model: string): string => {
  if (!builderText.has(model)) {
    const f = path.join(ROOT, 'scripts/landmarks', `${model}-builder.ts`);
    builderText.set(model, fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
  }
  return builderText.get(model)!;
};
const letters = (w: string) => w.replace(/[^\p{L}\p{N} ]/gu, '').trim();

const pands: ModelFrontsExtract['pands'] = {};
const tally = { covered: 0, face: 0, signTag: 0, signWord: 0, fromOpenings: 0, fallback: 0, unanchored: 0 };
const coverOf = new Map<string, string>();
for (const [m, v] of Object.entries(covers)) for (const p of v.p ?? []) if (!coverOf.has(p)) coverOf.set(p, m);

for (const [key, row] of Object.entries(templates.buildings)) {
  const pand = key.split('.').pop()!, model = coverOf.get(pand);
  if (!model) continue;
  tally.covered++;
  if (model.startsWith('chunk-')) { tally.face++; continue; }
  if (Object.values(MATERIAL_SLOT_TAGS[model] ?? {}).some(t => SIGN_RE.test(t.why))) { tally.signTag++; continue; }
  const word = typeof row[3] === 'string' ? letters(row[3]) : '';
  if (word.length >= 3 && builderOf(model).toLowerCase().includes(word.toLowerCase())) { tally.signWord++; continue; }
  // The shop's point in the model's native frame (east, south metres from the surveyed anchor), rotation 0 only.
  const lm = byModel.get(model), anchor = lm?.surveyed?.anchor;
  let foot: number | undefined;
  if (anchor && !lm!.surveyed!.northOffsetDegrees && !lm!.facingOffsetDegrees) {
    const kx = 111_320 * Math.cos(anchor[1] * Math.PI / 180), east = (row[1] - anchor[0]) * kx, south = -(row[2] - anchor[1]) * 110_540;
    const near = (apertures[model] ?? []).filter(a => a.sillM < GROUND_SILL_M && Math.hypot(a.base[0] - east, a.base[2] - south) <= NEAR_M);
    const crown = near.length ? Math.max(...near.map(a => a.crownM)) : undefined;
    if (crown !== undefined && crown + BOARD_GAP_M >= FOOT_RANGE[0] && crown + BOARD_GAP_M <= FOOT_RANGE[1]) foot = crown + BOARD_GAP_M;
  } else tally.unanchored++;
  if (foot !== undefined) tally.fromOpenings++; else tally.fallback++;
  pands[pand] = [Math.round((foot ?? MODEL_FRONT_FALLBACK_Z) * 100) / 100, model];
}

const out: ModelFrontsExtract = { version: 1, generated: new Date().toISOString().slice(0, 10), pands };
fs.mkdirSync(path.dirname(STAGING), { recursive: true });
fs.writeFileSync(STAGING, JSON.stringify(out));
console.log(JSON.stringify({ ...tally, drawn: Object.keys(pands).length, staging: path.relative(ROOT, STAGING) }, null, 1));
if (process.argv.includes('--publish')) { fs.writeFileSync(PUBLISH, JSON.stringify(out)); console.log('published', path.relative(ROOT, PUBLISH)); }
