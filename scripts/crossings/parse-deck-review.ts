// Apply a blind sheet's key to a reviewer's answer (Lane L, the looks gate): per place, win / tie / loss for the after.
// A loss is the before winning, or the after broken where the before is not. Exit 0 only when every place of the key
// has a valid line and none is a loss; an answer out of format or missing places is invalid (exit 2), never a pass.
//
//   node --import tsx scripts/crossings/parse-deck-review.ts <answer.txt> [--dir=artifacts/viaducts/blind] [--places=01,02,…]
//     [--verdicts=artifacts/ground-sheet/verdicts]   also write one verdict record per place (with its frame hashes)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Key, Manifest } from '../ground-sheet/compose.ts';

export type Pick = '1' | '2' | 'tie';
export type Broken = 'none' | '1' | '2' | 'both';
export interface Line { n: number; pick: Pick; broken: Broken; reason: string }
export type Outcome = 'win' | 'tie' | 'loss';
export interface PlaceVerdict { n: number; id: string; outcome: Outcome; why: string; line: Line }
export interface Review { valid: boolean; problems: string[]; places: PlaceVerdict[]; losses: number }

const LINE = /^\s*`?\s*(\d{1,3})\s+(1|2|tie)\s+broken:\s*(none|1|2|both)\s+(.+?)\s*`?\s*$/i;

export function parseLines(text: string): { lines: Line[]; problems: string[] } {
  const lines: Line[] = [], problems: string[] = [];
  for (const raw of text.split('\n')) {
    const s = raw.trim();
    if (!s) continue;
    const m = LINE.exec(s);
    if (!m) { problems.push(`not in the format: ${s.slice(0, 120)}`); continue; }
    lines.push({ n: Number(m[1]), pick: m[2].toLowerCase() as Pick, broken: m[3].toLowerCase() as Broken, reason: m[4] });
  }
  return { lines, problems };
}

/** The after's outcome for one line, given which panel was the after. */
export function outcomeOf(l: Line, after: 1 | 2): { outcome: Outcome; why: string } {
  const a = String(after), b = a === '1' ? '2' : '1';
  const afterBroken = l.broken === 'both' || l.broken === a, beforeBroken = l.broken === 'both' || l.broken === b;
  if (afterBroken && !beforeBroken) return { outcome: 'loss', why: 'after broken, before not' };
  if (l.pick === b) return { outcome: 'loss', why: 'before looks more like the reference' };
  if (l.pick === 'tie') return { outcome: 'tie', why: afterBroken ? 'tie, both broken' : 'tie' };
  return { outcome: 'win', why: afterBroken ? 'after closer, both broken' : 'after closer' };
}

export function review(text: string, key: Key, manifest: Manifest, places?: number[]): Review {
  const { lines, problems } = parseLines(text);
  const want = places ?? Object.keys(key).map(Number).sort((a, b) => a - b), seen = new Map<number, Line>();
  for (const l of lines) {
    if (!key[l.n]) problems.push(`place ${l.n}: not on any sheet`);
    else if (seen.has(l.n)) problems.push(`place ${l.n}: answered twice`);
    else seen.set(l.n, l);
  }
  for (const n of want) if (!seen.has(n)) problems.push(`place ${String(n).padStart(2, '0')}: no answer`);
  const out: PlaceVerdict[] = [];
  for (const n of want) {
    const l = seen.get(n);
    if (!l) continue;
    const o = outcomeOf(l, key[n].after);
    out.push({ n, id: manifest[n]?.id ?? '?', ...o, line: l });
  }
  return { valid: !problems.length, problems, places: out, losses: out.filter(p => p.outcome === 'loss').length };
}

async function main(): Promise<void> {
  const file = process.argv[2];
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  if (!file) { console.error('usage: parse-deck-review.ts <answer.txt> [--dir=artifacts/viaducts/blind] [--places=01,02] [--verdicts=dir]'); process.exit(2); }
  const dir = arg('dir') ?? 'artifacts/viaducts/blind';
  const key = JSON.parse(readFileSync(join(dir, 'key.json'), 'utf8')) as Key, manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')) as Manifest;
  const r = review(readFileSync(file, 'utf8'), key, manifest, arg('places')?.split(',').map(Number));
  for (const p of r.places) console.log(`${String(p.n).padStart(2, '0')} ${p.id}: ${p.outcome.toUpperCase()} (${p.why}) — ${p.line.reason}`);
  const count = (o: Outcome) => r.places.filter(p => p.outcome === o).length;
  console.log(`\n${count('win')} win, ${count('tie')} tie, ${count('loss')} loss of ${r.places.length}`);
  const vdir = arg('verdicts');
  if (vdir) {
    mkdirSync(vdir, { recursive: true });
    for (const p of r.places) writeFileSync(join(vdir, `${p.id}.json`), JSON.stringify({ pair: p.id, sheet: dir, n: p.n, outcome: p.outcome, why: p.why, reason: p.line.reason, valid: r.valid, after: key[p.n].after, pairs: Object.entries(key[p.n].hashes).map(([row, h]) => ({ row, before: h[key[p.n].after === 1 ? 1 : 0], after: h[key[p.n].after - 1] })), answer: file }, null, 1) + '\n');
  }
  if (!r.valid) { console.log(`INVALID answer (ask the same reviewer to redo it in the format):\n  ${r.problems.join('\n  ')}`); process.exit(2); }
  process.exit(r.losses ? 1 : 0);
}

if (process.argv[1]?.endsWith('parse-deck-review.ts')) await main();
