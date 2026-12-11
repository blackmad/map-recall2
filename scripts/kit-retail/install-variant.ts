/**
 * Install staged kit retail after-GLBs (scripts/kit-retail/kit-retail.ts --stage) as their chunks' `kitRetail` variant:
 * compressed like a face install (block-face/compile.ts installFace) to chunks/chunk-<name>.kr.glb, and the manifest
 * entry gains `kitRetail {modelUrl, sha256, bytes, triangles, asOf}`. The baked GLB and the rest of the entry are kept,
 * so `?kitRetail=0` draws exactly what it drew before.
 *
 *   node --import tsx scripts/kit-retail/install-variant.ts --stage-dir=staging/kit-retail --faces=hooft-29-63,... [--variant=kitDress]
 *
 * `--variant=kitDress` (lane shop-kit-dress-20261211): a stage made with kit-retail.ts `--dress` installs as the entry's
 * `kitDress` variant (chunk-<name>.kd.glb), drawn only with `?kitDress=1`; the `kitRetail` variant is left as it is.
 */
import {importManifest} from '../block-face/lean/install-entries.ts';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {compressGlb} from '../../src/canalRecall/glb/compressGlb.ts';
import {sourceDateOf} from '../../src/canalRecall/kitRetail/kitRetail.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const MODELS = 'public/canal-drive/models/ordinary-buildings/chunks', MANIFEST = 'public/canal-drive/ordinary-buildings-data/chunks.json';
const variant = arg('variant') === 'kitDress' ? 'kitDress' : 'kitRetail', suffix = variant === 'kitDress' ? 'kd' : 'kr';
const stageDir = arg('stage-dir') ?? 'staging/kit-retail', faces = (arg('faces') ?? '').split(',').filter(Boolean);
if (!faces.length) throw Error('--faces=<face,...>');
const asOf = sourceDateOf(JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8')).source) ?? 'unknown';
const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
for (const face of faces) {
  const entry = manifest.chunks.find((c: {name: string}) => c.name === `face-${face}`);
  if (!entry) throw Error(`${face}: no installed chunk`);
  const report = JSON.parse(fs.readFileSync(path.join(stageDir, face, 'after', 'report.json'), 'utf8'));
  const bytes = await compressGlb(new Uint8Array(fs.readFileSync(path.join(stageDir, face, 'after', 'chunk.glb'))));
  const file = `chunk-${entry.name}.${suffix}.glb`, sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
  fs.writeFileSync(path.join(MODELS, file), bytes);
  entry[variant] = {modelUrl: `./models/ordinary-buildings/chunks/${file}?asset=${sha256.slice(0, 16)}`, sha256, bytes: bytes.length, triangles: report.triangles.chunk, asOf};
  console.log(`${face}: ${variant} variant ${file} (${bytes.length} B, ${report.triangles.chunk} tris, asOf ${asOf})`);
}
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1) + '\n');
// The manifest is built from per-face shards (scripts/block-face/faces/<face>/install.json, faces-and-smoothness Phase 0):
// carry the new kitRetail fields into them so the shards and chunks.json stay byte-identical.
importManifest(manifest);
