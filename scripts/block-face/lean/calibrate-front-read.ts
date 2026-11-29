/**
 * Calibrates the round-3 front read (front-read.ts) against the lane-authored faces' measured eaves (the lanes read the
 * cornice by eye; a pand with one measuredEaves entry is a truth row). Prints per plot: truth, skyline, 3DBAG, read,
 * the chosen eaves, and the read family; then the mean absolute error of each source.
 *
 *   node --import tsx scripts/block-face/lean/calibrate-front-read.ts [--model=claude-sonnet-5-5] [--faces=a,b]
 */
import fs from 'node:fs';
import {faceFacts} from './facts.ts';
import {applyFrontRead, frontRead} from './front-read.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const FACES = arg('faces')?.split(',') ?? ['schuyt-18-34', 'nassau-145-152', 'bilder-236022-167243', 'hooft-13-27', 'evertsen-145-155', 'evertsen-52-66', 'kinker-2-30'];
const model = arg('model') ?? 'claude-sonnet-5-5';
const err: Record<string, number[]> = {skyline: [], used: [], read: [], chosen: []};
const rows: unknown[] = [];
for (const face of FACES) {
  const strip = JSON.parse(fs.readFileSync(`scripts/block-face/faces/${face}/strip.json`, 'utf8'));
  const lane = JSON.parse(fs.readFileSync(`scripts/block-face/faces/${face}/intent.json`, 'utf8'));
  const ff = await faceFacts(face);
  const before = ff.plots.map(p => ({...p.eaves}));
  const r = await frontRead(ff, {model, ledgerFace: `cal-front-read:${face}`});
  if (!r.answer) { console.log(face, 'read failed', r.error); continue; }
  await applyFrontRead(ff, r.answer);
  console.log(`${face}: ${r.usage.total} tokens${r.cached ? ' (cached)' : ''}`);
  for (const [i, p] of ff.plots.entries()) {
    const me = (lane.continuity.measuredEaves ?? []).filter((m: any) => m.pand === p.pandId);
    const truth = me.length === 1 ? +((strip.height - me[0].stripRow) / strip.pixelsPerMetre).toFixed(2) : null;
    const rd = r.answer.plots.find(x => x.n === i + 1);
    if (truth !== null) {
      if (before[i].skylineM !== null) err.skyline.push(Math.abs(before[i].skylineM! - truth));
      err.used.push(Math.abs(before[i].useM - truth));
      if (rd) err.read.push(Math.abs(rd.corniceM - truth));
      err.chosen.push(Math.abs(p.eaves.useM - truth));
    }
    const row = {face, n: i + 1, pand: p.pandId.slice(-6), truth, skyline: before[i].skylineM, bag: +before[i].bagM.toFixed(2), r2: before[i].useM, read: rd?.corniceM, chosen: p.eaves.useM, family: rd?.family, wall: p.wall?.hex, how: p.wall?.family?.how, note: rd?.note};
    rows.push(row);
    console.log('  ' + JSON.stringify(row));
  }
}
const mae = (v: number[]) => v.length ? +(v.reduce((s, x) => s + x, 0) / v.length).toFixed(2) : NaN;
const within = (v: number[], t: number) => v.length ? +(v.filter(x => x <= t).length / v.length).toFixed(2) : NaN;
console.log(Object.fromEntries(Object.entries(err).map(([k, v]) => [k, {n: v.length, mae: mae(v), within03: within(v, 0.3), within06: within(v, 0.6)}])));
fs.mkdirSync('artifacts/lean-faces/calibration', {recursive: true});
fs.writeFileSync(`artifacts/lean-faces/calibration/front-read-${model}.json`, JSON.stringify({model, err, rows}, null, 1) + '\n');
