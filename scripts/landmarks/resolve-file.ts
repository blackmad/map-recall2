/**
 * The face resolver on one GLB file, with its proof: the flicker left (geometryAudit.ts) and any hole that opened (resolve-proof.ts). The exports
 * call it on every model they write (build-manual-landmarks.ts, install-large.ts); resolve-models.ts runs it on shipped files.
 */
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {Logger, NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {prune, reorder} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptEncoder} from 'meshoptimizer';
import {auditZFight} from '../../src/canalRecall/landmarks/geometryAudit';
import type {MaterialSoup} from '../../src/canalRecall/landmarks/facadeCompare';
import {GATED, measureSoup, type Counts} from './check-glb-openings';
import {measureWindowGrid} from '../../src/canalRecall/landmarks/windowGridAudit';
import signatureModels from '../../public/canal-drive/models/signature-landmarks.json';
import {share, verdict} from './check-window-stickers';
import stickerBaseline from './window-sticker-baseline.json';
import {budgetOf} from './model-budget';
import {loadMaterialSoup} from './material-soup';
import {resolveDocument, type ResolveReport} from './resolve-document';
import {findHoles, type Holes} from './resolve-proof';

export interface FileReport extends ResolveReport {bytesBefore: number; bytesAfter: number; before: number; after: number; holes: Holes; /** Opening counts of check-glb-openings.ts that rose, such as `outside 0 -> 3`: the windows no longer read as standing on their wall. */ openingsWorse: string[]; /** Limits of other checks the result would break: size budget, sticker windows. */ overLimit: string[]}

/** Tried in turn until one passes: fronts of small parts moved out first (fewest triangles), the same with a cut behind those that stand only just clear, cuts alone, and the last two again with every slot closed and a thinner lip. */
const ATTEMPTS = [{sheets: true}, {sheets: true, recut: true}, {sheets: false, recut: true}, {sheets: true, recut: true, seal: true, lip: 0.002}, {sheets: false, recut: true, seal: true, lip: 0.002}];

/** Resolves one GLB, writes the best attempt to `dest` and returns its proof. */
export async function resolveFile(id: string, file: string, dest: string): Promise<FileReport> {
  await MeshoptDecoder.ready; await MeshoptEncoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder}).setLogger(new Logger(Logger.Verbosity.ERROR));
  const source = fs.readFileSync(file), whole = await loadMaterialSoup(file), before = flicker(whole), bytesBefore = source.length;
  let counts: Counts | undefined;
  let best: {report: FileReport; bytes: Uint8Array} | undefined;
  for (const attempt of ATTEMPTS) {
    const doc = (await io.readBinary(source)).setLogger(new Logger(Logger.Verbosity.ERROR)), report = resolveDocument(doc, attempt);
    let bytes: Uint8Array = source, after = before, holes: Holes = {pixels: 0, worstArea: 0, worstPixels: 0, paintedOver: 0, paintedPixels: 0}, openingsWorse: string[] = [], overLimit: string[] = [];
    if (report.cut || report.moved) {
      // Street chunks look their pands up by triangle range, so their order stays.
      const ranged = doc.getRoot().listMeshes().some(m => m.listPrimitives().some(p => (p.getExtras() as {pandRanges?: unknown} | null)?.pandRanges));
      await doc.transform(prune({keepAttributes: true, keepExtras: true, keepLeaves: true} as never), ...(ranged ? [] : [reorder({encoder: MeshoptEncoder, target: 'size'})]));
      bytes = await io.writeBinary(doc);
      const tmp = path.join(os.tmpdir(), `resolved-${process.pid}.glb`);
      fs.writeFileSync(tmp, bytes);
      const soup = await loadMaterialSoup(tmp);
      fs.rmSync(tmp);
      after = flicker(soup); holes = findHoles(whole, soup);
      // an export also keeps a result that only lowers the flicker, so its openings are counted too
      if (after < before && holds(holes)) {
        const next = measureSoup(id, soup).counts;
        if (GATED.some(k => next[k])) counts ??= measureSoup(id, whole).counts;
        openingsWorse = GATED.filter(k => next[k] > (counts?.[k] ?? 0)).map(k => `${k} ${counts?.[k] ?? 0} -> ${next[k]}`);
        overLimit = limitsBroken(id, soup, bytes.length, report.trianglesAfter);
      }
    }
    const next = {report: {...report, before, after, holes, openingsWorse, overLimit, bytesBefore, bytesAfter: bytes.length}, bytes};
    if (!best || score(next.report) < score(best.report)) best = next;
    if (proven(best.report)) break;
  }
  if (best!.bytes !== source || file !== dest) fs.writeFileSync(dest, best!.bytes);
  return best!.report;
}

/** The bar a resolved model has to pass before it replaces the shipped one. */
export const FLICKER_LEFT_M2 = 0.5, HOLE_M2 = 0.1, HOLE_PX = 5;
const holds = (h: Holes): boolean => (h.worstArea <= HOLE_M2 || h.worstPixels <= HOLE_PX) && (h.paintedOver <= HOLE_M2 || h.paintedPixels <= HOLE_PX);
export const proven = (r: Pick<FileReport, 'after' | 'holes' | 'openingsWorse' | 'overLimit'>): boolean => r.after <= FLICKER_LEFT_M2 && kept(r);
/** Nothing lost and no other check made worse. */
const kept = (r: Pick<FileReport, 'holes' | 'openingsWorse' | 'overLimit'>): boolean => holds(r.holes) && !r.openingsWorse.length && !r.overLimit.length;

/** An installed landmark keeps to its size budget (check-manual-landmarks.ts) and to its share of sticker windows (check-window-stickers.ts). */
function limitsBroken(id: string, soup: MaterialSoup, bytes: number, triangles: number): string[] {
  if (!(id in signatureModels.models)) return [];
  const out: string[] = [], budget = budgetOf(id), entry = (stickerBaseline.models as Record<string, number>)[id], stickers = share(measureWindowGrid(soup).stickerFrac);
  if (bytes >= budget.bytes || triangles >= budget.triangles) out.push(`size ${bytes} bytes, ${triangles} triangles`);
  if (verdict(stickers, entry) !== 'ok' && verdict(stickers, entry) !== 'stale') out.push(`sticker windows ${entry ?? 0} -> ${stickers}`);
  return out;
}

/** Lower is better: a pass, then no hole, then the least flicker. */
const score = (r: FileReport): number => (proven(r) ? 0 : holds(r.holes) ? 1e6 + r.openingsWorse.length + r.overLimit.length : 2e6 + (r.holes.worstArea + r.holes.paintedOver) * 1e3) + r.after;

/** m2 of visible overlap under 3 cm apart. */
export function flicker(s: MaterialSoup): number { const z = auditZFight(s, undefined, undefined, true); return +(z.area + z.tightArea).toFixed(2); }

/** One line for a build log. */
export const resolveLine = (id: string, r: FileReport): string => `${proven(r) ? 'ok  ' : 'FAIL'} ${id}: flicker ${r.before} -> ${r.after} m2, ${r.trianglesBefore} -> ${r.trianglesAfter} triangles, ${r.bytesBefore} -> ${r.bytesAfter} bytes, ${r.moved} fronts moved, ${r.cut} faces cut (${r.removedArea.toFixed(0)} m2)${r.seeThroughPairs ? `, ${r.seeThroughPairs} see-through pairs left` : ''}${r.failed ? `, ${r.failed} faces not cut` : ''}, largest hole ${r.holes.worstArea.toFixed(2)} m2${r.holes.at ? ` at ${r.holes.at}` : ''}${r.holes.paintedOver > HOLE_M2 ? `, ${r.holes.paintedOver.toFixed(2)} m2 painted over` : ''}${r.openingsWorse.length ? `, openings ${r.openingsWorse.join(', ')}` : ''}${r.overLimit.length ? `, over a limit: ${r.overLimit.join(', ')}` : ''}`;

/**
 * The last step of an export: resolves the GLB just written, in place, and prints what it did. A file that already holds is not touched. A result
 * that opens a hole is not kept; check:model-flicker then refuses the model, so its builder has to be fixed. Returns the new triangle count, or null
 * when the file stayed as it was.
 */
export async function resolveExport(id: string, file: string): Promise<number | null> {
  if (flicker(await loadMaterialSoup(file)) === 0) return null;
  const staged = path.join(os.tmpdir(), `export-${process.pid}-${path.basename(file)}`);
  try {
    const report = await resolveFile(id, file, staged), keep = report.after < report.before && kept(report);
    if (keep) fs.copyFileSync(staged, file);
    console.log(resolveLine(id, report));
    return keep ? report.trianglesAfter : null;
  } finally { fs.rmSync(staged, {force: true}); }
}

/** The same for bytes on their way to an installed file: what to write and, for the catalogue entry, the fields that describe it. */
export async function resolveInstall(id: string, bytes: Uint8Array, triangles: number): Promise<{bytes: Uint8Array; entry: {hash: string; sha256: string; bytes: number; triangles: number}}> {
  const file = path.join(os.tmpdir(), `install-${process.pid}-${id}.glb`);
  try {
    fs.writeFileSync(file, bytes);
    const after = await resolveExport(id, file), out = new Uint8Array(fs.readFileSync(file)), sha256 = createHash('sha256').update(out).digest('hex');
    return {bytes: out, entry: {hash: sha256, sha256, bytes: out.length, triangles: after ?? triangles}};
  } finally { fs.rmSync(file, {force: true}); }
}
