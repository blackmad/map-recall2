/**
 * Install staged kit retail after-GLBs (scripts/kit-retail/kit-retail.ts --stage) as their chunks' `kitRetail` variant:
 * compressed like a face install (block-face/compile.ts installFace) to chunks/chunk-<name>.kr.glb, and the manifest
 * entry gains `kitRetail {modelUrl, sha256, bytes, triangles, asOf}`. The baked GLB and the rest of the entry are kept,
 * so `?kitRetail=0` draws exactly what it drew before.
 *
 *   node --import tsx scripts/kit-retail/install-variant.ts --stage-dir=staging/kit-retail --faces=hooft-29-63,... [--variant=kitDress] [--force=face,...]
 *
 * Audit gate (lane kitretail-gate-20261212): a variant installs only when its staged compile passed the face's own install
 * gate (block-face/compile.ts report.json `passed`: gates, interference and the GLB audit, geometryAudit + regressions
 * with the party-wall hole exemption). The variants had skipped it, and their corner shops drew 31-104 m2 of z-fight each.
 * A refused variant is not installed (a recompiled face has lost its old one: the chunk draws its plain face); the run
 * prints `REFUSED <variant> <face>: <why>` and goes on. `--force=face,...` (or FORCE_KR=face,...) installs those anyway,
 * as compile.ts --force-install does for a face.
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
import {variantRefusal} from './variantGate.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const MODELS = 'public/canal-drive/models/ordinary-buildings/chunks', MANIFEST = 'public/canal-drive/ordinary-buildings-data/chunks.json';
const variant = arg('variant') === 'kitDress' ? 'kitDress' : 'kitRetail', suffix = variant === 'kitDress' ? 'kd' : 'kr';
const stageDir = arg('stage-dir') ?? 'staging/kit-retail', faces = (arg('faces') ?? '').split(',').filter(Boolean);
if (!faces.length) throw Error('--faces=<face,...>');
const asOf = sourceDateOf(JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8')).source) ?? 'unknown';
const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
const force = new Set((arg('force') ?? process.env.FORCE_KR ?? '').split(',').filter(Boolean));
const refused: string[] = [];
for (const face of faces) {
  const entry = manifest.chunks.find((c: {name: string}) => c.name === `face-${face}`);
  if (!entry) throw Error(`${face}: no installed chunk`);
  // A face whose every shop is a retail slot (buildingRecipe/retailSlot.ts) has nothing for the kit unless a slot pand's
  // photo-read side took a corner shop (note 1965242d): the live retail-bay layer draws the fronts, and a variant with no
  // corner would only repeat the plain face.
  const report = JSON.parse(fs.readFileSync(path.join(stageDir, face, 'after', 'report.json'), 'utf8'));
  const intentFile = path.join('scripts/block-face/faces', face, 'intent.json');
  if (fs.existsSync(intentFile) && !report.kitRetail?.corners?.some((c: {panes?: number}) => (c.panes ?? 0) > 0)) {
    const text = fs.readFileSync(intentFile, 'utf8');
    if (text.includes('"retailSlot"') && !text.includes('"shopfront"')) { console.log(`SKIPPED ${variant} ${face}: every shop is a retail slot`); refused.push(face); continue; }
  }
  const why = variantRefusal(report);
  if (why && !force.has(face)) { console.log(`REFUSED ${variant} ${face}: ${why}`); refused.push(face); continue; }
  if (why) console.log(`FORCED ${variant} ${face}: ${why}`);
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
console.log(`install-variant ${variant}: ${faces.length - refused.length} installed, refused: ${refused.join(',') || 'none'}`);
