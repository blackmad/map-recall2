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
import type {V3} from '../../src/canalRecall/landmarks/faceGeometry';
import type {MaterialSoup} from '../../src/canalRecall/landmarks/facadeCompare';
import {GATED, measureSoup, type Counts} from './check-glb-openings';
import {measureWindowGrid, WINDOW_GRID_OPTIONS} from '../../src/canalRecall/landmarks/windowGridAudit';
import signatureModels from '../../public/canal-drive/models/signature-landmarks.json';
import {share, verdict} from './check-window-stickers';
import stickerBaseline from './window-sticker-baseline.json';
import {budgetOf} from './model-budget';
import {loadMaterialSoup} from './material-soup';
import {resolveDocument, unburyDocument, type ResolveReport} from './resolve-document';
import {findHoles, type Holes} from './resolve-proof';

export interface FileReport extends ResolveReport {/** Hidden windows brought out through their wall first (m2). */ unburied: number; bytesBefore: number; bytesAfter: number; before: number; after: number; holes: Holes; /** Opening counts of check-glb-openings.ts that rose, such as `outside 0 -> 3`: the windows no longer read as standing on their wall. */ openingsWorse: string[]; /** Limits of other checks the result would break: size budget, sticker windows. */ overLimit: string[]}

/** Tried in turn until one passes: fronts of small parts moved out first (fewest triangles), the same with a cut behind those that stand only just clear, cuts alone, and the last two again with every slot closed and a thinner lip. */
const ATTEMPTS = [{sheets: true}, {sheets: true, recut: true}, {sheets: false, recut: true}, {sheets: true, recut: true, seal: true, lip: 0.002}, {sheets: false, recut: true, seal: true, lip: 0.002}];

const HOLD_ROUNDS = 4;

/** What the two window checks read on a model, and where: check-glb-openings.ts and the sticker windows of windowGridAudit.ts. */
interface Reading {counts: Counts; offenders: {kind: string; at: V3}[]; stickers: V3[]}
function readWindows(id: string, soup: MaterialSoup): Reading {
  const {counts, offenders} = measureSoup(id, soup), stickers: V3[] = [];
  for (const {normal: [nx, nz], d, panes} of measureWindowGrid(soup).runs) for (const {u, y, reveal} of panes) {
    if (reveal >= WINDOW_GRID_OPTIONS.insetBelow) stickers.push([nx * (d + reveal) - nz * u, y, nz * (d + reveal) + nx * u]);
  }
  return {counts, offenders, stickers};
}
const near = (a: V3, b: V3, m: number): boolean => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < m;
/** The windows that read wrongly now and did not before. */
function newPlaces(before: Reading | undefined, now: Reading): V3[] {
  const known = (l: V3[], q: V3) => l.some(p => near(p, q, 0.2));
  return [...now.offenders.filter(o => !known((before?.offenders ?? []).filter(b => b.kind === o.kind).map(b => b.at), o.at)).map(o => o.at), ...now.stickers.filter(q => !known(before?.stickers ?? [], q))];
}

/** Resolves one GLB, writes the best attempt to `dest` and returns its proof. */
export async function resolveFile(id: string, file: string, dest: string): Promise<FileReport> {
  await MeshoptDecoder.ready; await MeshoptEncoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder}).setLogger(new Logger(Logger.Verbosity.ERROR));
  const shipped = fs.readFileSync(file), original = await loadMaterialSoup(file), before = flicker(original), bytesBefore = shipped.length, trianglesBefore = original.indices.length / 3;
  // Windows hidden behind their wall come out first. The proof then compares with that model: a window that shows again is not something painted over.
  let source: Uint8Array = shipped, whole = original;
  const turned = (await io.readBinary(shipped)).setLogger(new Logger(Logger.Verbosity.ERROR)), unburied = unburyDocument(turned);
  if (unburied) {
    await turned.transform(prune({keepAttributes: true, keepExtras: true, keepLeaves: true} as never));
    source = await io.writeBinary(turned);
    const tmp = path.join(os.tmpdir(), `unburied-${process.pid}.glb`);
    fs.writeFileSync(tmp, source);
    whole = await loadMaterialSoup(tmp);
    fs.rmSync(tmp);
  }
  let best: {report: FileReport; bytes: Uint8Array} | undefined;
  let reading: Reading | undefined;
  // An attempt that is sound but makes a window read worse is tried again with the fronts of those windows left in place.
  const queue: {attempt: (typeof ATTEMPTS)[number]; hold: {at: V3; reach: number}[]; round: number}[] = ATTEMPTS.map(attempt => ({attempt, hold: [], round: 0}));
  for (let next = queue.shift(); next; next = queue.shift()) {
    const {hold, round} = next, attempt = {...next.attempt, hold};
    const doc = (await io.readBinary(source)).setLogger(new Logger(Logger.Verbosity.ERROR)), report = resolveDocument(doc, attempt);
    let bytes: Uint8Array = source, after = unburied ? flicker(whole) : before, holes: Holes = {pixels: 0, worstArea: 0, worstPixels: 0, paintedOver: 0, paintedPixels: 0}, openingsWorse: string[] = [], overLimit: string[] = [];
    if (report.cut || report.moved) {
      // Street chunks look their pands up by triangle range, so their order stays.
      const ranged = doc.getRoot().listMeshes().some(m => m.listPrimitives().some(p => (p.getExtras() as {pandRanges?: unknown} | null)?.pandRanges));
      await doc.transform(prune({keepAttributes: true, keepExtras: true, keepLeaves: true} as never), ...(ranged ? [] : [reorder({encoder: MeshoptEncoder, target: 'size'})]));
      bytes = await io.writeBinary(doc);
      const tmp = path.join(os.tmpdir(), `resolved-${process.pid}.glb`);
      fs.writeFileSync(tmp, bytes);
      const soup = await loadMaterialSoup(tmp);
      fs.rmSync(tmp);
      after = flicker(soup);
      if (after <= FLICKER_LEFT_M2) {
        const now = readWindows(id, soup);
        if (GATED.some(k => now.counts[k]) || now.stickers.length) reading ??= readWindows(id, original);
        openingsWorse = GATED.filter(k => now.counts[k] > (reading?.counts[k] ?? 0)).map(k => `${k} ${reading?.counts[k] ?? 0} -> ${now.counts[k]}`);
        overLimit = limitsBroken(id, soup, bytes.length, report.trianglesAfter);
        if (attempt.sheets && round < HOLD_ROUNDS && (openingsWorse.length || overLimit.some(l => l.startsWith('sticker')))) {
          // A place that still reads wrongly holds what is around it as well.
          const wrong = newPlaces(reading, now), old = hold.filter(h => !wrong.some(q => near(h.at, q, 0.2)));
          if (wrong.length) {
            queue.unshift({attempt: next.attempt, hold: [...old, ...wrong.map(at => ({at, reach: Math.max(0.4, 3 * Math.max(0, ...hold.filter(h => near(h.at, at, 0.2)).map(h => h.reach)))}))], round: round + 1});
            continue; // the hole test is by far the slowest step (Valley: 3 minutes) and this result cannot be used
          }
        }
      }
      holes = findHoles(whole, soup);
    }
    const result = {report: {...report, trianglesBefore, unburied, before, after, holes, openingsWorse, overLimit, bytesBefore, bytesAfter: bytes.length}, bytes};
    if (!best || score(result.report) < score(best.report)) best = result;
    if (proven(best.report)) break;
  }
  if (best!.bytes !== shipped || file !== dest) fs.writeFileSync(dest, best!.bytes);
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
export const resolveLine = (id: string, r: FileReport): string => `${proven(r) ? 'ok  ' : 'FAIL'} ${id}: flicker ${r.before} -> ${r.after} m2, ${r.trianglesBefore} -> ${r.trianglesAfter} triangles, ${r.bytesBefore} -> ${r.bytesAfter} bytes, ${r.unburied ? `${r.unburied.toFixed(0)} m2 of hidden windows brought out, ` : ''}${r.moved} fronts moved, ${r.cut} faces cut (${r.removedArea.toFixed(0)} m2)${r.seeThroughPairs ? `, ${r.seeThroughPairs} see-through pairs left` : ''}${r.failed ? `, ${r.failed} faces not cut` : ''}, largest hole ${r.holes.worstArea.toFixed(2)} m2${r.holes.at ? ` at ${r.holes.at}` : ''}${r.holes.paintedOver > HOLE_M2 ? `, ${r.holes.paintedOver.toFixed(2)} m2 painted over` : ''}${r.openingsWorse.length ? `, openings ${r.openingsWorse.join(', ')}` : ''}${r.overLimit.length ? `, over a limit: ${r.overLimit.join(', ')}` : ''}`;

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
