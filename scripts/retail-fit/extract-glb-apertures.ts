/**
 * Storefronts 2.0: Offline ShopAperture Extractor (`scripts/retail-fit/extract-glb-apertures.ts`).
 *
 * Scans GLB models (SignatureLandmarks, streetChunks, buildingRecipe) offline using `loadGlb` + `glassOpenings()`,
 * eliminating main-thread `imported.traverse` glass-soup scanning at runtime (0 ms main-thread scan!).
 *
 * Usage:
 *   node --import tsx scripts/retail-fit/extract-glb-apertures.ts [--dir=public/canal-drive/models] [--out=public/canal-drive/retail-apertures.json] [--limit=50]
 */
import fs from 'node:fs';
import path from 'node:path';
import { loadGlb } from '../../src/canalRecall/glbRaster/load.ts';
import { glassOpenings, OPENING_FIND } from '../../src/canalRecall/retailFit/openings.ts';
import type { ShopAperture } from '../../src/canalRecall/retailFit/types.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const MODELS_DIR = arg('dir') ?? 'public/canal-drive/models';
const CHUNKS_DIR = arg('chunksDir') ?? 'public/canal-drive/models/ordinary-buildings/chunks';
const OUT_FILE = arg('out') ?? 'public/canal-drive/retail-apertures.json';
const LIMIT = arg('limit') ? Number(arg('limit')) : Infinity;
const GLASS_RE = /glass|glaz/i;

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

async function extractModelApertures(glbPath: string): Promise<ShopAperture[]> {
  const buf = new Uint8Array(fs.readFileSync(glbPath));
  const g = await loadGlb(buf);
  const glass = g.primitives.filter(p => {
    const m = g.materials[p.material];
    return m && (m.extras?.materialSlot === 'glass' || GLASS_RE.test(m.name ?? ''));
  });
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
  );
  if (!ops.length) return [];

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
  }));
}

async function main() {
  const sources: Array<{ id: string; glbPath: string }> = [];
  if (fs.existsSync(MODELS_DIR)) {
    for (const f of fs.readdirSync(MODELS_DIR).filter(f => f.endsWith('.glb') && !f.includes('.lod')).sort()) {
      sources.push({ id: f.replace(/\.glb$/, ''), glbPath: path.join(MODELS_DIR, f) });
    }
  }
  if (fs.existsSync(CHUNKS_DIR)) {
    for (const f of fs.readdirSync(CHUNKS_DIR).filter(f => f.endsWith('.glb') && !f.includes('.lod')).sort()) {
      sources.push({ id: f.replace(/\.glb$/, ''), glbPath: path.join(CHUNKS_DIR, f) });
    }
  }
  const files = sources.slice(0, LIMIT);

  const models: Record<string, ShopAperture[]> = {};
  let totalOpenings = 0;
  let scanned = 0;

  for (const { id, glbPath } of files) {
    try {
      const ops = await extractModelApertures(glbPath);
      if (ops.length) {
        models[id] = ops;
        totalOpenings += ops.length;
      }
      scanned++;
    } catch {
      // Skip malformed/non-standard GLBs
    }
  }

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify({ version: 1, models }, null, 1) + '\n');
  console.log(`extract-glb-apertures: scanned ${scanned} GLBs -> ${Object.keys(models).length} models with ${totalOpenings} ground apertures -> ${OUT_FILE}`);
}

main();
