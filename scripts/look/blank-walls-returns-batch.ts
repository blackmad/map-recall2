/**
 * Lane blank-walls (2026-12-12): what the batch re-export of the installed block faces will change with the painted
 * returns (blockFace/returnGrid.ts). Every installed `chunk-face-*` is compiled twice from its intent, with
 * `CHUNK_RETURNS` on and off (as scripts/block-face/compile.ts does, without kit retail and the GLB audit), and the
 * difference reported: returns painted, windows, triangles and bytes (staging GLB, uncompressed, and gzip).
 * Nothing is installed or staged.
 *   node --import tsx scripts/look/blank-walls-returns-batch.ts <out.json> [--only=face,face]
 */
import fs from 'node:fs';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import {compileBlockFace} from '../../src/canalRecall/blockFace/compile.ts';
import {validateBlockFace} from '../../src/canalRecall/blockFace/intent.ts';
import {fileTypeLoader} from '../../src/canalRecall/blockFace/typeLibrary.ts';
import type {BuildingFacts} from '../../src/canalRecall/buildingRecipe/facts.ts';
import {sharedTerrain} from '../lib/terrainField.ts';
import {photoReadings} from '../block-face/gable-from-photo.ts';
import {FACES} from '../block-face/intake.ts';

const out = process.argv[2], only = process.argv.find(a => a.startsWith('--only='))?.slice(7).split(',');
const chunks = (JSON.parse(fs.readFileSync('public/canal-drive/ordinary-buildings-data/chunks.json', 'utf8')).chunks as {id: string}[])
  .map(c => c.id.replace(/^chunk-face-/, '')).filter(id => !only || only.includes(id));
const g = globalThis as {__canalRecallChunkReturns?: boolean};
const rows: unknown[] = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : [];
const done = new Set(rows.map(r => (r as {face: string}).face));
for (const faceId of chunks) {
  if (done.has(faceId)) continue;
  const t0 = performance.now();
  try {
    const dir = path.join(FACES, faceId), members = JSON.parse(fs.readFileSync(path.join(dir, 'discovery.json'), 'utf8')).members;
    const face = validateBlockFace(JSON.parse(fs.readFileSync(path.join(dir, 'intent.json'), 'utf8')), members, fileTypeLoader());
    const facts = new Map(face.houses.map(h => [h.pandId, JSON.parse(fs.readFileSync(path.join(dir, 'pands', h.pandId, 'facts.json'), 'utf8')) as BuildingFacts]));
    let strip;
    if (face.continuity.measuredEaves?.length || face.continuity.crownFromPhoto?.length) { const s = JSON.parse(fs.readFileSync(path.join(dir, 'strip.json'), 'utf8')); strip = {heightPx: s.height, pixelsPerMetre: s.pixelsPerMetre, groundNAP: s.groundNAP}; }
    const photoGables = face.continuity.crownFromPhoto?.length ? await photoReadings(faceId) : undefined;
    const run = async (on: boolean) => { g.__canalRecallChunkReturns = on; const r = await compileBlockFace(face, facts, `face-${faceId}`, {inferRears: true, strip, photoGables, terrainAt: sharedTerrain()}); return {glb: r.chunk.glb, tris: r.chunk.report.triangles.chunk as number, returns: r.returns ?? []}; };
    const on = await run(true), off = await run(false);
    const painted = on.returns.flatMap(r => r.edges.filter(e => e.windows).map(e => ({pand: r.pandId, ...e})));
    rows.push({face: faceId, painted: painted.length, windows: painted.reduce((s, e) => s + e.windows, 0), paintedM: +painted.reduce((s, e) => s + e.spanM, 0).toFixed(1),
      trisOff: off.tris, trisOn: on.tris, bytesOff: off.glb.length, bytesOn: on.glb.length, gzipOff: gzipSync(off.glb).length, gzipOn: gzipSync(on.glb).length,
      edges: on.returns.flatMap(r => r.edges.map(e => ({pand: r.pandId.slice(-6), ...e}))), s: +((performance.now() - t0) / 1000).toFixed(1)});
  } catch (e) { rows.push({face: faceId, error: String((e as Error).message).slice(0, 300)}); }
  fs.writeFileSync(out, JSON.stringify(rows, null, 0));
  const last = rows[rows.length - 1] as Record<string, unknown>;
  console.log(`${rows.length}/${chunks.length} ${faceId} ${last.error ? 'ERROR ' + last.error : `${last.painted} returns, ${last.windows} windows, +${(last.trisOn as number) - (last.trisOff as number)} tris, +${(last.bytesOn as number) - (last.bytesOff as number)} B`}`);
}
delete g.__canalRecallChunkReturns;
