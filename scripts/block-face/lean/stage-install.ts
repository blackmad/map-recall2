/**
 * Round 16: stage a lean face's judged draw for the integrator's install, without installing anything.
 *
 *   node --import tsx scripts/block-face/lean/stage-install.ts --face=<id>[,<id>...]
 *
 * For each face: the newest judged draw (artifacts/lean-faces/<face>/judged*, its intent.json) is recompiled with
 * compile.ts compileFace into staging/block-face/<face>/ (chunk.glb, report.json, manifest-entry.json: what
 * `compile.ts --install` would copy), next to intent.json (the exact intent) and stage-receipt.json (verdict, source dir,
 * sha256 of the staged and the judged GLB, gates). A face whose judged verdict is not `stage`, whose compile fails its
 * gates, or whose staged GLB differs from the judged one is refused (exit 1 at the end, the others still staged).
 * Never writes public/, chunks.json or scripts/block-face/faces/<face>/install.json.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {compileFace} from '../compile.ts';
import {judgedDir} from './never-worse.ts';
import {LEAN_OUT, STAGING} from './facts.ts';

const faces = (process.argv.find(a => a.startsWith('--face='))?.slice(7) ?? '').split(',').filter(Boolean);
if (!faces.length) throw Error('--face=<id>[,<id>...]');
const sha = (f: string) => fs.existsSync(f) ? crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') : null;
let refused = 0;
for (const face of faces) {
  const out = path.join(LEAN_OUT, face), j = judgedDir(out);
  const refuse = (why: string) => { refused++; console.log(`${face}: REFUSED (${why})`); };
  if (!j) { refuse('no judged draw'); continue; }
  const verdict = JSON.parse(fs.readFileSync(path.join(j, 'verdict.json'), 'utf8'));
  if (verdict.verdict !== 'stage') { refuse(`judged verdict ${verdict.verdict}: ${(verdict.holds ?? []).map((h: any) => h.id).join(', ')}`); continue; }
  const intent = JSON.parse(fs.readFileSync(path.join(j, 'intent.json'), 'utf8'));
  let r;
  try { r = await compileFace(face, {intent}); } catch (e) { refuse(`compile: ${(e as Error).message.split('\n')[0]}`); continue; }
  const dir = path.join(STAGING, face);
  fs.writeFileSync(path.join(dir, 'intent.json'), JSON.stringify(intent, null, 1) + '\n');
  const staged = sha(r.glbPath), judged = sha(path.join(j, 'chunk.glb'));
  const receipt = {face, from: j, verdict: verdict.verdict, repairs: (verdict.repairs ?? []).map((x: any) => `${x.id}: ${x.what}`), passed: r.report.passed, stagedGlbSha256: staged, judgedGlbSha256: judged, identical: staged === judged, entry: r.entry?.id ?? r.entry?.name, stagedAt: new Date().toISOString(), installed: false};
  fs.writeFileSync(path.join(dir, 'stage-receipt.json'), JSON.stringify(receipt, null, 1) + '\n');
  if (!r.report.passed) { refuse('compile gates, interference or GLB audit failed (report.json)'); continue; }
  if (staged !== judged) { refuse('the staged GLB differs from the judged draw\'s'); continue; }
  console.log(`${face}: staged ${dir} (chunk.glb, manifest-entry.json, report.json, intent.json, stage-receipt.json); GLB identical to the judged draw`);
}
if (refused) process.exitCode = 1;
