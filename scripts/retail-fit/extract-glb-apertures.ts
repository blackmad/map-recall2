/**
 * Storefronts 2.0: Offline ShopAperture Extractor (`scripts/retail-fit/extract-glb-apertures.ts`).
 *
 * Scans bespoke GLB models offline using `loadGlb` + `glassOpenings()`, eliminating main-thread
 * `imported.traverse` glass-soup scanning at runtime (0 ms main-thread scan!).
 *
 * Policy:
 *  - Block-face street chunks (`chunks/chunk-face-*.glb`) are skipped: they already bake their own
 *    shopfronts/signs and `attachRetailFit` skips them.
 *  - Bespoke GLBs are default OFF: only glass primitives explicitly tagged by the builder as tenant glass
 *    (`materialSlot === 'shop-glass'` or `canalhouseSurface === 'shop'`) are extracted, unless the model
 *    explicitly opts in with `retailApertures: true` in `signature-landmarks.json` or `allGlass: true` in allow.json.
 *  - All extracted apertures must pass `isShopApertureEligible` (1.5 m <= width <= 12 m, area <= 45 m2)
 *    so theatre foyers, curtain walls, and small sash windows are never treated as shop bays.
 *
 *  - Landmark safeguard (plan 2026-12-17, lane retail-bays-d): a model takes part only when scripts/retail-bays/allow.json
 *    names it in aperture mode and `modelVerdict` (retailBays/safeguard.ts) passes it; every other model is refused and
 *    reported, whatever its glass says.
 *  - Each aperture carries `pand`, the index into the model's `suppressOsmIds` of the pand it stands in (point in the
 *    BAG ring of scripts/landmarks/<id>-footprints.json, 0.5 m behind the glass; a model without a footprints file and
 *    one pand takes 0), so `matchLiveTenants` matches the opening's own pand: exact tenant or nothing.
 *
 * Writes to a staging path and reports models / apertures / matched tenants; `--publish` writes the public extract.
 *
 * Usage:
 *   node --import tsx scripts/retail-fit/extract-glb-apertures.ts [--only=id,id] [--dir=public/canal-drive/models]
 *     [--out=artifacts/retail-apertures/staging.json] [--publish (out = public/canal-drive/retail-apertures.json)] [--limit=50]
 *     [--check]  reads every model again and fails when the published openings are not where the models have their glass
 *                (npm run check:shop-openings; a rebuilt model leaves its shops hanging beside the windows otherwise)
 */
import fs from 'node:fs';
import path from 'node:path';
import { loadGlb } from '../../src/canalRecall/glbRaster/load.ts';
import { glassOpenings, OPENING_FIND } from '../../src/canalRecall/retailFit/openings.ts';
import { isShopApertureEligible, matchLiveTenants, type ApertureShopTemplateTable } from '../../src/canalRecall/retailFit/three.ts';
import { barsInFront } from '../../src/canalRecall/retailFit/barsInFront.ts';
import type { ShopAperture } from '../../src/canalRecall/retailFit/types.ts';
import { modelVerdict, type CatalogueEntry } from '../../src/canalRecall/retailBays/safeguard.ts';
import type { RetailBaysAllowList } from '../../src/canalRecall/retailBays/types.ts';
import { staleOpenings } from '../../src/canalRecall/retailFit/staleOpenings.ts';
import { apertureIndexOfPand, type PandRings } from '../../src/canalRecall/retailFit/aperturePand.ts';
import { curatedTenantProblems, stampCuratedTenants } from '../../src/canalRecall/retailFit/curatedTenants.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const MODELS_DIR = arg('dir') ?? 'public/canal-drive/models';
const CATALOG_FILE = arg('catalog') ?? path.join(MODELS_DIR, 'signature-landmarks.json');
const PUBLISH = process.argv.includes('--publish'), CHECK = process.argv.includes('--check');
const PUBLIC_FILE = 'public/canal-drive/retail-apertures.json';
const OUT_FILE = arg('out') ?? (PUBLISH ? PUBLIC_FILE : 'artifacts/retail-apertures/staging.json');
const LIMIT = arg('limit') ? Number(arg('limit')) : Infinity;
const ONLY = arg('only')?.split(',').filter(Boolean);
const ALLOW_FILE = arg('allow') ?? 'scripts/retail-bays/allow.json';
const TEMPLATES_FILE = arg('templates') ?? 'public/data/extracts/amsterdam/shop-templates.json';

const GLASS_RE = /glass|glaz/i;

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

type CatalogueModel = CatalogueEntry & { suppressOsmIds?: string[]; surveyed?: { anchor: [number, number] }; placement?: { anchor: [number, number]; modelRotationDegrees?: number; scale?: number } };

/** The model's pands in native metres: its own BAG rings and its neighbours' (scripts/landmarks/<id>-footprints.json). */
function pandRingsOf(id: string): PandRings[] | null {
  const f = path.join('scripts/landmarks', `${id}-footprints.json`);
  if (!fs.existsSync(f)) return null;
  const fp = JSON.parse(fs.readFileSync(f, 'utf8')) as { bagId?: string; extraBagIds?: string[]; nativeRings?: number[][][]; rings?: number[][][]; neighbours?: Array<{ id: string; ring: number[][] }> };
  const out: PandRings[] = [];
  if (fp.bagId && fp.rings?.length) out.push({ pand: fp.bagId, rings: fp.rings });
  // a model of several panden (multi-pand-shell-prepare.ts): one ring each, the first pand's first
  if (fp.bagId && !fp.rings?.length && fp.nativeRings) [fp.bagId, ...(fp.extraBagIds ?? [])].forEach((pand, i) => { if (fp.nativeRings![i]) out.push({ pand, rings: [fp.nativeRings![i]] }); });
  for (const n of fp.neighbours ?? []) if (n.ring?.length) out.push({ pand: n.id, rings: [n.ring] });
  return out;
}

/** lng/lat -> the model's native metres (x east, z south from the surveyed anchor), for the tenant match report. */
function nativeOf(spec: CatalogueModel): ((lng: number, lat: number) => [number, number]) | null {
  const anchor = spec.surveyed?.anchor ?? spec.placement?.anchor;
  if (!anchor || (spec.placement?.modelRotationDegrees ?? 90) !== 90 || (spec.placement?.scale ?? 1) !== 1) return null;
  const R = 6371008.8, rad = Math.PI / 180, c = Math.cos(anchor[1] * rad);
  return (lng, lat) => [(lng - anchor[0]) * rad * R * c, -(lat - anchor[1]) * rad * R];
}

function loadOptInModels(catalogPath: string): Set<string> {
  if (!fs.existsSync(catalogPath)) return new Set();
  const cat = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as {
    models?: Record<string, { retailApertures?: boolean }>;
  };
  const out = new Set<string>();
  for (const [id, m] of Object.entries(cat.models ?? {})) {
    if (m?.retailApertures === true) out.add(id);
  }
  return out;
}

const barsField = (m: number) => m > 0 ? { barOutM: r4(m) } : {};

async function extractModelApertures(glbPath: string, allowAllGlass: boolean): Promise<ShopAperture[]> {
  const buf = new Uint8Array(fs.readFileSync(glbPath));
  const g = await loadGlb(buf);
  const shopGlass = g.primitives.filter(p => {
    const m = g.materials[p.material];
    const ex = m?.extras as { materialSlot?: string; canalhouseSurface?: string } | undefined;
    return !!m && (ex?.materialSlot === 'shop-glass' || (ex?.canalhouseSurface === 'shop' && (ex?.materialSlot === 'glass' || GLASS_RE.test(m.name ?? ''))));
  });
  // allGlass (allow.json): every glass pane counts, builder-tagged or not, and so do the flat 'dark' panels many builders
  // drew for a shop window (hidden shops plan, 2026-12-25). Size, sill and the pand's live tenant still decide.
  const glass = allowAllGlass
    ? g.primitives.filter(p => {
        const m = g.materials[p.material];
        const ex = m?.extras as { materialSlot?: string } | undefined;
        return m && (ex?.materialSlot === 'shop-glass' || ex?.materialSlot === 'glass' || GLASS_RE.test(m.name ?? '') || m.name === 'dark');
      })
    : shopGlass;
  if (!glass.length) return [];

  let sx = 0, sz = 0, n = 0;
  for (const p of g.primitives) {
    for (let i = 0; i < p.positions.length; i += 3) {
      sx += p.positions[i];
      sz += p.positions[i + 2];
      n++;
    }
  }
  if (!n) return [];

  const ops = glassOpenings(
    glass.map(p => ({ positions: p.positions, indices: p.indices })),
    [sx / n, sz / n],
    OPENING_FIND,
  ).filter(isShopApertureEligible);
  if (!ops.length) return [];
  // allGlass takes untagged panes and dark panels, so a narrow, tall pane down to the model's lowest sill is a door,
  // not a shop window (Plein '40-'45's side door, blind review 2026-12-25)
  if (allowAllGlass) {
    const floor = Math.min(...ops.map(o => o.sillM));
    const isDoor = (o: (typeof ops)[number]) => o.sillM - floor < 0.25 && o.widthM < 2 && (o.springM - o.sillM) / o.widthM > 1.6;
    for (let i = ops.length - 1; i >= 0; i--) if (isDoor(ops[i])) ops.splice(i, 1);
    if (!ops.length) return [];
  }

  const solid = g.primitives.filter(p => !glass.includes(p));
  return ops.map(o => ({
    ...o,
    base: o.base.map(r4) as [number, number, number],
    n: o.n.map(r4) as [number, number],
    t: o.t.map(r4) as [number, number],
    widthM: r4(o.widthM),
    sillM: r4(o.sillM),
    springM: r4(o.springM),
    crownM: r4(o.crownM),
    bearing: r4(o.bearing),
    areaM2: r4(o.areaM2),
    hasHostMullions: true,
    ...barsField(barsInFront(o, solid)),
    // tagged by the builder, or opted in by the allow list (allGlass): tenant glass at runtime either way
    isShopGlass: true,
  }));
}

async function main() {
  const optInModels = loadOptInModels(CATALOG_FILE);
  const catalogue = (fs.existsSync(CATALOG_FILE) ? JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8')).models : {}) as Record<string, CatalogueModel>;
  const allow = JSON.parse(fs.readFileSync(ALLOW_FILE, 'utf8')) as RetailBaysAllowList;
  // An allow-list entry may opt a model's plain glass in (`allGlass`), so no builder needs editing to open its shops.
  for (const [id, m] of Object.entries(allow.models)) if (m.mode === 'aperture' && m.allGlass) optInModels.add(id);
  const table = fs.existsSync(TEMPLATES_FILE) ? JSON.parse(fs.readFileSync(TEMPLATES_FILE, 'utf8')) as ApertureShopTemplateTable : null;
  const sources: Array<{ id: string; glbPath: string }> = [];
  if (fs.existsSync(MODELS_DIR)) {
    for (const f of fs.readdirSync(MODELS_DIR).filter(f => f.endsWith('.glb') && !f.includes('.lod')).sort()) {
      const id = f.replace(/\.glb$/, '');
      if (!ONLY || ONLY.includes(id)) sources.push({ id, glbPath: path.join(MODELS_DIR, f) });
    }
  }
  const files = sources.slice(0, LIMIT);

  const models: Record<string, ShopAperture[]> = {};
  const refused: Array<{ id: string; why: string; apertures: number }> = [];
  const report: string[] = [];
  let totalOpenings = 0, totalMatched = 0;
  let scanned = 0;

  for (const { id, glbPath } of files) {
    let ops: ShopAperture[];
    try {
      ops = await extractModelApertures(glbPath, optInModels.has(id));
      scanned++;
      const skip = allow.models[id]?.skipApertures;
      if (skip) ops = ops.filter(o => !(o.id in skip));
    } catch {
      continue; // Skip malformed/non-standard GLBs
    }
    if (!ops.length) continue;
    const spec = catalogue[id] ?? { id };
    // Landmark safeguard: allow-listed aperture models only, whatever the glass says.
    const v = modelVerdict(id, allow, spec, false);
    if (!v.ok || v.mode !== 'aperture') { refused.push({ id, why: v.ok ? `allow list says ${v.mode} mode` : v.why, apertures: ops.length }); continue; }
    const ids = spec.suppressOsmIds ?? [];
    const rings = pandRingsOf(id);
    const a = allow.models[id];
    const toNative = nativeOf(spec);
    // Hand-named tenants (curatedTenants.ts) and the pilot mark (no `approved`): absent on every approved model without
    // `tenants`, whose apertures come out as before.
    const bad = curatedTenantProblems(id, a?.tenants, table?.templates ?? []);
    if (bad.length) { refused.push({ id, why: bad.join('; '), apertures: ops.length }); continue; }
    if (a?.tenants?.length && !toNative) { refused.push({ id, why: 'tenants named but no surveyed placement to place them', apertures: ops.length }); continue; }
    const pandOf = ops.map(o => { const pand = apertureIndexOfPand(o, ids, rings); return { ...o, ...(pand === undefined ? {} : { pand }), ...(a?.hostSigns ? { hostSign: true } : {}) }; });
    const placed = (toNative ? stampCuratedTenants(pandOf, a?.tenants, toNative) : pandOf).map(o => (a?.approved ? o : { ...o, pilot: true }));
    models[id] = placed;
    totalOpenings += placed.length;
    const items = table && toNative ? matchLiveTenants(placed, ids, toNative, table) : [];
    totalMatched += items.length;
    const tenants = new Map<string, number>();
    for (const it of items) { const k = `${it.template}${it.sign?.name ? ` "${it.sign.name}"` : ''}`; tenants.set(k, (tenants.get(k) ?? 0) + 1); }
    report.push(`  ${id}${a?.approved ? '' : ' (pilot: ?retailPilot=1 only)'}: ${placed.length} apertures (${placed.filter(o => o.pand !== undefined).length} in a pand of their own), ${items.length} matched${tenants.size ? `: ${[...tenants].map(([k, n]) => `${k} x${n}`).join(', ')}` : ''}${toNative ? '' : ' (no surveyed placement: match not checked)'}`);
  }

  if (CHECK) {
    const published = (JSON.parse(fs.readFileSync(PUBLIC_FILE, 'utf8')) as { models: Record<string, ShopAperture[]> }).models;
    const stale = staleOpenings(ONLY ? Object.fromEntries(Object.entries(published).filter(([id]) => ONLY.includes(id))) : published, models);
    for (const s of stale) console.log(`  ${s.id}: ${s.why}`);
    if (stale.length) {
      console.log(`${stale.length} model(s) whose shop openings no longer match the model. Look, then: node --import tsx scripts/retail-fit/extract-glb-apertures.ts --publish --only=${stale.map(s => s.id).join(',')}`);
      process.exitCode = 1;
    } else console.log(`shop openings: ${Object.keys(models).length} models with ${totalOpenings} openings, all where the model has its glass`);
    return;
  }
  // publishing a few models keeps the others as they are; a model without shop glass any more leaves the file
  if (PUBLISH && ONLY) {
    const kept = (JSON.parse(fs.readFileSync(PUBLIC_FILE, 'utf8')) as { models: Record<string, ShopAperture[]> }).models;
    const fresh = { ...models };
    for (const id of Object.keys(models)) delete models[id];
    for (const id of Object.keys(kept)) if (!ONLY.includes(id) || fresh[id]) models[id] = fresh[id] ?? kept[id];
    Object.assign(models, fresh);
  }
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify({ version: 1, models }, null, 1) + '\n');
  console.log(`extract-glb-apertures: scanned ${scanned} bespoke GLBs (${optInModels.size} opted-in) -> ${Object.keys(models).length} models with ${totalOpenings} eligible shop apertures, ${totalMatched} matched to a live tenant -> ${OUT_FILE}`);
  for (const l of report) console.log(l);
  for (const r of refused) console.log(`  refused ${r.id} (${r.apertures} tagged apertures): ${r.why}`);
  if (!PUBLISH && OUT_FILE !== PUBLIC_FILE) console.log(`staged; review, then re-run with --publish${ONLY ? ` --only=${ONLY.join(',')}` : ''} to write ${PUBLIC_FILE}`);
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('extract-glb-apertures.ts')) main();
