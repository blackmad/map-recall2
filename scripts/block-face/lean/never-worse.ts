/**
 * Round 13 (src/canalRecall/blockFace/lean/neverWorse.ts): the file side of "never worse than the last judged". A face's
 * judged result is its root files (intent.json, manifest-entry.json, chunk.glb, review/) plus the restage dir holding the
 * newest verdict.json (judged, judged-g, judged-ws ...).
 */
import fs from 'node:fs';
import path from 'node:path';
import {keepJudged, type JudgedVerdict} from '../../../src/canalRecall/blockFace/lean/neverWorse.ts';

const ROOT_FILES = ['intent.json', 'manifest-entry.json', 'chunk.glb', 'review'];

/** The restage dir of `outDir` holding the newest verdict.json, or null. */
export function judgedDir(outDir: string): string | null {
  if (!fs.existsSync(outDir)) return null;
  const dirs = fs.readdirSync(outDir).filter(d => /^judged/.test(d) && fs.existsSync(path.join(outDir, d, 'verdict.json')));
  dirs.sort((a, b) => fs.statSync(path.join(outDir, b, 'verdict.json')).mtimeMs - fs.statSync(path.join(outDir, a, 'verdict.json')).mtimeMs);
  return dirs.length ? path.join(outDir, dirs[0]) : null;
}

/** Copies the face's judged result to `snapDir` (replacing it) when there is one. */
export function snapshotJudged(outDir: string, snapDir: string): boolean {
  const j = judgedDir(outDir);
  if (!j) return false;
  fs.rmSync(snapDir, {recursive: true, force: true});
  fs.mkdirSync(snapDir, {recursive: true});
  for (const f of ROOT_FILES) if (fs.existsSync(path.join(outDir, f))) fs.cpSync(path.join(outDir, f), path.join(snapDir, f), {recursive: true});
  fs.cpSync(j, path.join(snapDir, 'judged'), {recursive: true});
  return true;
}

/**
 * After a restage wrote `runDir/verdict.json`: compares it with the snapshot and, when the snapshot judges better, puts the
 * snapshot back (its judged dir into `runDir`, its root files into `outDir`) and notes it in the verdict. Returns the choice.
 */
export function keepBetterJudged(outDir: string, runDir: string, snapDir: string): {keep: 'prev' | 'next'; why: string} {
  const prevFile = path.join(snapDir, 'judged', 'verdict.json'), next = JSON.parse(fs.readFileSync(path.join(runDir, 'verdict.json'), 'utf8')) as JudgedVerdict;
  const prev = fs.existsSync(prevFile) ? JSON.parse(fs.readFileSync(prevFile, 'utf8')) as JudgedVerdict : null;
  const k = keepJudged(prev, next);
  if (k.keep === 'prev') {
    const rejected = path.join(outDir, 'rejected-draw');
    fs.rmSync(rejected, {recursive: true, force: true});
    fs.cpSync(runDir, path.join(rejected, 'judged'), {recursive: true});
    for (const f of ROOT_FILES) if (fs.existsSync(path.join(outDir, f))) fs.cpSync(path.join(outDir, f), path.join(rejected, f), {recursive: true});
    fs.rmSync(runDir, {recursive: true, force: true});
    fs.cpSync(path.join(snapDir, 'judged'), runDir, {recursive: true});
    for (const f of ROOT_FILES) if (fs.existsSync(path.join(snapDir, f))) { fs.rmSync(path.join(outDir, f), {recursive: true, force: true}); fs.cpSync(path.join(snapDir, f), path.join(outDir, f), {recursive: true}); }
    const v = JSON.parse(fs.readFileSync(path.join(runDir, 'verdict.json'), 'utf8'));
    fs.writeFileSync(path.join(runDir, 'verdict.json'), JSON.stringify({...v, keptPrevious: {why: k.why, rejected: 'rejected-draw/', rejectedVerdict: next.verdict}}, null, 1) + '\n');
  }
  return k;
}
