// Live retail in custom buildings (plan 2026-12-17, `?retailBays=1`): gathers the bays every builder declared into one
// extract, under the landmark safeguard (src/canalRecall/retailBays/safeguard.ts).
//
//   node --import tsx scripts/retail-bays/build.ts             # writes artifacts/retail-bays/retail-bays.json, prints coverage
//   node --import tsx scripts/retail-bays/build.ts --publish   # integrator: also public/data/extracts/amsterdam/retail-bays.json
//
// Sources (RetailBaySidecar, schema retail-bays-sidecar-v1):
//   scripts/landmarks/<model>-retail-bays.json          hand-built blocks (hand-block-kit retailBay())
//   scripts/block-face/faces/<face>/retail-bays.json     block-face chunks (buildingRecipe retailSlot)
// A model not on scripts/retail-bays/allow.json is refused, with its reason; so is any protected building.
import fs from 'node:fs';
import path from 'node:path';
import { bayProblems, modelVerdict, type CatalogueEntry } from '../../src/canalRecall/retailBays/safeguard.ts';
import { RETAIL_BAY_DEFAULT_DEPTH_M, type RetailBay, type RetailBaySidecar, type RetailBaysAllowList, type RetailBaysExtract } from '../../src/canalRecall/retailBays/types.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');
const STAGING = path.join(ROOT, 'artifacts/retail-bays/retail-bays.json');
const PUBLISH = path.join(ROOT, 'public/data/extracts/amsterdam/retail-bays.json');
const read = (p: string) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

export function sidecarPaths(root = ROOT): string[] {
  const out: string[] = [];
  const lm = path.join(root, 'scripts/landmarks');
  for (const f of fs.readdirSync(lm)) if (f.endsWith('-retail-bays.json')) out.push(path.join(lm, f));
  const faces = path.join(root, 'scripts/block-face/faces');
  for (const d of fs.readdirSync(faces)) { const f = path.join(faces, d, 'retail-bays.json'); if (fs.existsSync(f)) out.push(f); }
  return out.sort();
}

export function buildRetailBays(sidecars: RetailBaySidecar[], allow: RetailBaysAllowList, catalogue: Map<string, CatalogueEntry>, generated: string) {
  const out: RetailBaysExtract = { version: 1, generated, models: {}, bays: {} };
  const refused: Record<string, string> = {}, problems: string[] = [];
  for (const sc of sidecars) {
    const open = sc.bays.some(b => (b.mode ?? 'open') === 'open');
    const v = modelVerdict(sc.model, allow, catalogue.get(sc.model) ?? { id: sc.model }, open);
    if (!v.ok) { refused[sc.model] = v.why; continue; }
    // A hand-built landmark stands on its anchor's base (types.ts anchors); a block-face chunk pand by pand.
    const entry = catalogue.get(sc.model), anchor = entry?.chunkPands ? undefined : entry?.placement?.anchor;
    if (anchor && sc.bays.length) (out.anchors ??= {})[sc.model] = [anchor[0], anchor[1]];
    for (const b0 of sc.bays) {
      const bay: RetailBay = { ...b0, model: sc.model, mode: v.mode, depthM: b0.depthM ?? RETAIL_BAY_DEFAULT_DEPTH_M };
      const p = bayProblems(bay);
      if (p.length) { problems.push(...p); continue; }
      (out.bays[bay.pandId] ??= []).push(bay);
      out.models[sc.model] = v.mode;
    }
  }
  return { extract: out, refused, problems };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const allow = read('scripts/retail-bays/allow.json') as RetailBaysAllowList;
  const lms = read('public/canal-drive/models/signature-landmarks.json').models as Record<string, CatalogueEntry>;
  const catalogue = new Map(Object.entries(lms));
  const sidecars = sidecarPaths().map(f => JSON.parse(fs.readFileSync(f, 'utf8')) as RetailBaySidecar);
  const { extract, refused, problems } = buildRetailBays(sidecars, allow, catalogue, new Date().toISOString().slice(0, 10));
  // Coverage: live shops (shop-templates.json) under each model's pands, with and without a bay.
  const templates = read('public/data/extracts/amsterdam/shop-templates.json') as { buildings: Record<string, unknown> };
  const live = new Set(Object.keys(templates.buildings).map(k => k.split('.').pop()!));
  const perModel: Record<string, { bays: number; pands: number; liveShops: number; shopsWithoutBay?: string[] }> = {};
  const covers = read('public/canal-drive/models/covers.json').models as Record<string, { p?: string[] }>;
  for (const model of Object.keys(extract.models)) {
    const pands = Object.entries(extract.bays).filter(([, bs]) => bs.some(b => b.model === model)).map(([p]) => p);
    const face = model.startsWith('chunk-face-') ? path.join(ROOT, 'scripts/block-face/faces', model.slice('chunk-face-'.length), 'install.json') : '';
    const suppressed = face && fs.existsSync(face) ? (JSON.parse(fs.readFileSync(face, 'utf8')).chunks as Array<{ entry: { suppress?: string[] } }>).flatMap(c => (c.entry.suppress ?? []).map(id => id.split('.').pop()!)) : [];
    const under = [...new Set([...(covers[model]?.p ?? []), ...suppressed])].filter(p => live.has(p));
    const without = under.filter(p => !pands.includes(p));
    perModel[model] = { bays: pands.reduce((n, p) => n + extract.bays[p].filter(b => b.model === model).length, 0), pands: pands.length, liveShops: under.length, ...(without.length ? { shopsWithoutBay: without } : {}) };
  }
  fs.mkdirSync(path.dirname(STAGING), { recursive: true });
  fs.writeFileSync(STAGING, JSON.stringify(extract));
  console.log(JSON.stringify({ sidecars: sidecars.length, models: perModel, refused, problems, staging: path.relative(ROOT, STAGING) }, null, 1));
  if (problems.length) process.exitCode = 1;
  if (process.argv.includes('--publish')) {
    if (problems.length) throw new Error('not publishing with problems');
    fs.writeFileSync(PUBLISH, JSON.stringify(extract));
    console.log('published', path.relative(ROOT, PUBLISH));
  }
}
