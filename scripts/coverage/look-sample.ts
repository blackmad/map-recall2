/**
 * What share of the buildings riders see looks right? A random sample, each building drawn beside its street photo and judged.
 *
 *   npm run check:building-coverage -- --rides                                      # who is seen how much
 *   node --import tsx scripts/coverage/look-sample.ts draw [--count=120] [--seed=1] # picks them
 *   node --import tsx scripts/coverage/look-sample.ts pairs                         # draws them, about 40 minutes; run again for the rest
 *   node --import tsx scripts/coverage/look-sample.ts sheets                        # three pairs a sheet, target in the middle
 *   node --import tsx scripts/coverage/look-sample.ts score <verdicts.json> [--keep=2026-12-27]  # the share, with its margin
 *
 * Everything goes to artifacts/look. Judges get scripts/coverage/look-sample.md. A kept run is a file in data/look-sample/.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { drawSample, LOOKS, tallyLooks, type Judged, type SeenBuilding, type Share } from '../../src/canalRecall/coverage/lookSample.ts';

const OUT = 'artifacts/look', [step, file] = process.argv.slice(2);
const arg = (n: string, d: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const read = <V>(f: string) => JSON.parse(fs.readFileSync(f, 'utf8')) as V, short = (id: string) => id.replace('NL.IMBAG.Pand.', '');
type Building = SeenBuilding & { source: string; area: string; at: [number, number]; year: number };
const pairOf = (id: string) => `${OUT}/pairs/${id}/pair.node.jpg`;
const pct = (s: Share) => `${(100 * s.share).toFixed(0)} % ± ${(100 * s.margin).toFixed(0)} (of ${s.n})`;

if (step === 'draw') {
  const sample = drawSample(read<Building[]>('artifacts/coverage/ride-buildings.json'), Number(arg('count', '120')), Number(arg('seed', '1')));
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(`${OUT}/sample.json`, JSON.stringify(sample, null, 1));
  console.log(`${sample.length} buildings in ${OUT}/sample.json`);
} else if (step === 'pairs') {
  // Six buildings a process, two at once: a longer run keeps every place it drew in memory (three ran out of 16 GB).
  const todo = read<Building[]>(`${OUT}/sample.json`).map(b => short(b.id)).filter(id => !fs.existsSync(pairOf(id))), portions = Array.from({ length: Math.ceil(todo.length / 6) }, (_, k) => todo.slice(k * 6, k * 6 + 6));
  const one = (ids: string[]) => new Promise<void>(done => {
    spawn(process.execPath, ['--import', 'tsx', 'scripts/house-frames/node-frame.ts', '--pands', ids.join(','), '--max-dist', '60', '--out', `${OUT}/pairs`, '--dpr', '1', '--no-ground'], { stdio: 'ignore' })
      .on('exit', code => { console.log(`${ids.filter(id => fs.existsSync(pairOf(id))).length} of ${ids.length} drawn${code ? ` (exit ${code})` : ''}`); done(); });
  });
  await Promise.all([0, 1].map(async () => { for (let ids = portions.shift(); ids; ids = portions.shift()) await one(ids); }));
} else if (step === 'sheets') {
  const sample = read<Building[]>(`${OUT}/sample.json`), missing: string[] = [], W = 1500, GAP = 34;
  const pairs = sample.flatMap(b => {
    const at = pairOf(short(b.id));
    if (!fs.existsSync(at)) { missing.push(short(b.id)); return []; }
    return [{ id: short(b.id), at }];
  });
  fs.rmSync(`${OUT}/sheets`, { recursive: true, force: true }); fs.mkdirSync(`${OUT}/sheets`, { recursive: true });
  for (let s = 0; s * 3 < pairs.length; s++) {
    const rows = await Promise.all(pairs.slice(s * 3, s * 3 + 3).map(async p => ({ id: p.id, ...(await sharp(p.at).resize({ width: W }).toBuffer({ resolveWithObject: true })) })));
    let y = 0;
    const layers = rows.flatMap(r => {
      const label = Buffer.from(`<svg width="${W}" height="${GAP}"><rect width="100%" height="100%" fill="#fff"/><text x="8" y="25" font-size="24" font-family="sans-serif">${r.id}   photo | game</text></svg>`), at = y;
      y += GAP + r.info.height;
      return [{ input: label, left: 0, top: at }, { input: r.data, left: 0, top: at + GAP }];
    });
    await sharp({ create: { width: W, height: y, channels: 3, background: '#fff' } }).composite(layers).jpeg({ quality: 85 }).toFile(path.join(OUT, 'sheets', `${String(s + 1).padStart(2, '0')}.jpg`));
  }
  console.log(`${pairs.length} pairs in ${OUT}/sheets${missing.length ? `; no picture of ${missing.join(' ')}` : ''}`);
} else if (step === 'score' && file) {
  const evidence = new Map(read<Building[]>(`${OUT}/sample.json`).map(b => [short(b.id), b.evidence]));
  const judged = read<Omit<Judged, 'evidence'>[]>(file).map(j => ({ ...j, evidence: evidence.get(j.id) ?? 'unknown' }));
  const bad = judged.filter(j => !LOOKS.includes(j.look) || j.evidence === 'unknown');
  if (bad.length || new Set(judged.map(j => j.id)).size !== judged.length) throw Error(`not a verdict on this sample, or twice: ${bad.map(j => j.id).join(' ')}`);
  const t = tallyLooks(judged);
  console.log(`looks right: ${pct(t.right)}\nplainly wrong: ${pct(t.wrong)}\nnot to be judged: ${t.unseen}, not drawn: ${evidence.size - judged.length}`);
  for (const [k, v] of Object.entries(t.byEvidence)) console.log(`  ${k.padEnd(10)} right ${pct(v.right)}, wrong ${pct(v.wrong)}`);
  console.log(t.faults.map(([f, n]) => `  ${n} ${f}`).join('\n'));
  const day = arg('keep', '');
  if (day) { fs.mkdirSync('data/look-sample', { recursive: true }); fs.writeFileSync(`data/look-sample/${day}.json`, `${JSON.stringify({ share: t, judged }, null, 1)}\n`); }
} else { console.error('look-sample.ts draw | pairs | sheets | score <verdicts.json>'); process.exitCode = 2; }
