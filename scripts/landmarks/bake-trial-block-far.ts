/**
 * Offline CLI baker for Step 2 of the 1-block pre-baked canal house trial (far version).
 *
 * Reads the 7 full landmark GLBs of the 28-house Singel 364–388 / Herengracht 325–361 block,
 * computes each model's exact runtime `GroundStore` base (`pointBase(anchor, 3) + modelBaseOf(id).lift`),
 * bakes `public/canal-drive/models/trial-singel-herengracht-block.far.glb`, and enforces hard budgets:
 *   - `<= 140` triangles / house (`<= 3,900` triangles total)
 *   - `<= 6 KB` GPU memory / house (`<= 170 KB` = `174,080` bytes total)
 *
 * Usage:
 *   npx tsx scripts/landmarks/bake-trial-block-far.ts [--dry-run]
 */
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { cellKey } from '../../src/canalRecall/elevation/elevationData.ts';
import { MANUAL_LANDMARKS } from '../../src/canalRecall/landmarks/manualModels.ts';
import {
  bakeTrialBlockFar,
  TRIAL_BLOCK_ANCHOR,
  TRIAL_BLOCK_HOUSE_COUNT,
  TRIAL_BLOCK_MODEL_IDS,
  TRIAL_FAR_MAX_GPU_BYTES_PER_HOUSE,
  TRIAL_FAR_MAX_GPU_BYTES_TOTAL,
  TRIAL_FAR_MAX_TRIANGLES_PER_HOUSE,
  TRIAL_FAR_MAX_TRIANGLES_TOTAL,
  type SourceModelInput,
} from '../../src/canalRecall/landmarks/trialBlockFarBake.ts';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { modelBaseOf, modelRise } from '../../src/canalRecall/ownGround/modelBases.ts';

const ROOT = path.resolve(import.meta.dirname, '../..');
const EXTRACT_DIR = path.join(ROOT, 'public/data/extracts/amsterdam');
const MODELS_DIR = path.join(ROOT, 'public/canal-drive/models');
const OUT_FILE = path.join(MODELS_DIR, 'trial-singel-herengracht-block.far.glb');

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run');

  const store = new GroundStore(
    async (relPath: string) => {
      const full = path.join(EXTRACT_DIR, relPath);
      const buf = fs.readFileSync(full);
      return new Uint8Array(buf[0] === 0x1f && buf[1] === 0x8b ? gunzipSync(buf) : buf);
    },
    { parks: true, roads: true, rails: true },
  );
  await store.init();

  const [bx, by] = toLocal(TRIAL_BLOCK_ANCHOR[0], TRIAL_BLOCK_ANCHOR[1]);
  await store.prepareCell(cellKey(bx, by));

  const specMap = new Map(MANUAL_LANDMARKS.map(s => [s.id, s]));
  const inputs: SourceModelInput[] = [];

  for (const id of TRIAL_BLOCK_MODEL_IDS) {
    const spec = specMap.get(id);
    if (!spec) throw new Error(`Missing MANUAL_LANDMARKS entry for ${id}`);
    const anchor = spec.surveyed?.anchor ?? spec.footprint.centre;
    const [ax, ay] = toLocal(anchor[0], anchor[1]);
    await store.ensureRelief([ax - 20, ay - 20, ax + 20, ay + 20]);

    let pointBase = Infinity;
    for (const dx of [-3, 0, 3]) {
      for (const dy of [-3, 0, 3]) {
        pointBase = Math.min(pointBase, store.surface.ground(ax + dx, ay + dy));
      }
    }
    const mb = modelBaseOf(id);
    const groundBaseMetres = mb ? pointBase + modelRise(mb, 0, 0) : pointBase;
    const slope = mb && (mb.gx || mb.gy) ? ([mb.gx, mb.gy] as const) : null;

    const glbPath = path.join(MODELS_DIR, `${id}.glb`);
    const glbBytes = new Uint8Array(fs.readFileSync(glbPath));

    console.log(
      `[source] ${id.padEnd(22)} anchor=[${anchor[0].toFixed(6)}, ${anchor[1].toFixed(6)}] ` +
        `pointBase=${pointBase.toFixed(4)}m lift=${(mb ? modelRise(mb, 0, 0) : 0).toFixed(2)}m -> base=${groundBaseMetres.toFixed(4)}m`,
    );

    inputs.push({
      id,
      glbBytes,
      anchor,
      groundAltitudeMetres: spec.groundAltitudeMetres ?? 0,
      groundBaseMetres,
      slope,
    });
  }

  const { glbBytes, stats } = await bakeTrialBlockFar(inputs, TRIAL_BLOCK_ANCHOR);

  console.log('\n=== Trial Far Block Bake Stats ===');
  console.log(`Houses:             ${TRIAL_BLOCK_HOUSE_COUNT}`);
  console.log(`Triangles:          ${stats.triangles} total (${stats.trianglesPerHouse} / house, budget <= ${TRIAL_FAR_MAX_TRIANGLES_PER_HOUSE} / house, <= ${TRIAL_FAR_MAX_TRIANGLES_TOTAL} total)`);
  console.log(`  roofTris:         ${stats.byCategory.roofTris}`);
  console.log(`  wallAndGableTris: ${stats.byCategory.wallAndGableTris}`);
  console.log(`  trimAndStoopTris: ${stats.byCategory.trimAndStoopTris}`);
  console.log(`  windowAndDoorTris:${stats.byCategory.windowAndDoorTris}`);
  console.log(`Vertices (welded):  ${stats.vertices}`);
  console.log(`Primitives:         ${stats.primitives}`);
  console.log(`File size:          ${stats.glbBytes} B (${(stats.glbBytes / 1024).toFixed(1)} KiB)`);
  console.log(`Est. GPU memory:    ${stats.estimatedGpuBytes} B (${(stats.estimatedGpuBytes / 1024).toFixed(1)} KiB total, ${(stats.estimatedGpuBytesPerHouse / 1024).toFixed(2)} KiB / house; budget <= ${(TRIAL_FAR_MAX_GPU_BYTES_TOTAL / 1024).toFixed(0)} KiB total, <= ${(TRIAL_FAR_MAX_GPU_BYTES_PER_HOUSE / 1024).toFixed(1)} KiB / house)`);

  if (stats.triangles > TRIAL_FAR_MAX_TRIANGLES_TOTAL || stats.trianglesPerHouse > TRIAL_FAR_MAX_TRIANGLES_PER_HOUSE) {
    throw new Error(`Triangle budget exceeded: ${stats.triangles} tris (${stats.trianglesPerHouse}/house) > ${TRIAL_FAR_MAX_TRIANGLES_TOTAL} (${TRIAL_FAR_MAX_TRIANGLES_PER_HOUSE}/house)`);
  }
  if (stats.estimatedGpuBytes > TRIAL_FAR_MAX_GPU_BYTES_TOTAL || stats.estimatedGpuBytesPerHouse > TRIAL_FAR_MAX_GPU_BYTES_PER_HOUSE) {
    throw new Error(`GPU byte budget exceeded: ${stats.estimatedGpuBytes} B (${stats.estimatedGpuBytesPerHouse} B/house) > ${TRIAL_FAR_MAX_GPU_BYTES_TOTAL} B (${TRIAL_FAR_MAX_GPU_BYTES_PER_HOUSE} B/house)`);
  }

  if (!dryRun) {
    fs.writeFileSync(OUT_FILE, glbBytes);
    console.log(`\nWrote ${path.relative(ROOT, OUT_FILE)} (${glbBytes.byteLength} bytes).`);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
