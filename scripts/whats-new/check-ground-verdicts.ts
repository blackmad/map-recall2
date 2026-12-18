/**
 * What's New ground guard (Lane L, the looks gate, 2026-12-18), beside check:whats-new-images (which it does not
 * change). A note about the ground or viaducts (GROUND_TOPIC over its title and text) that shows a before/after pair
 * (images named or captioned before / after) is refused unless a blind verdict record says the after is better: a file
 * in artifacts/ground-sheet/verdicts/ (scripts/crossings/parse-deck-review.ts --verdicts) whose outcome is `win` and
 * whose `pairs` hold this pair's before and after image hashes (sha1 of the published bytes, so the note must publish
 * the very frames the reviewer judged). Notes that existed when the guard landed are exempt by an explicit list
 * (scripts/whats-new/ground-verdict-exempt.json); --write-exempt rewrites that list from today's notes (once, by the integrator).
 *
 *   node --import tsx scripts/whats-new/check-ground-verdicts.ts [--notes file.json] [--verdicts dir] [--offline] [--write-exempt]
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defaultSource } from './check-images.ts';

export const GROUND_TOPIC = /\b(ground(?![\s-]*floors?)|terrain|viaducts?|road decks?|underpass(es)?|embankments?|abutments?|covered passages?|pavements?|road surfaces?)\b/i;
const EXEMPT_FILE = 'scripts/whats-new/ground-verdict-exempt.json';

interface Img { src: string; caption?: string; alt?: string }
interface Note { date: string; title: string; text?: string; images?: Array<Img | string> }
export interface Verdict { outcome: string; pairs?: { row: string; before: string; after: string }[] }

export const noteKey = (n: Note) => `${n.date} ${n.title}`;
const imgOf = (i: Img | string): Img => (typeof i === 'string' ? { src: i } : i);
/** The note's before/after pair, by caption or file name; null when it has none. */
export function pairOf(n: Note): { before: string; after: string } | null {
  const imgs = (n.images ?? []).map(imgOf), find = (w: string) => imgs.find(i => new RegExp(`\\b${w}\\b`, 'i').test(i.caption ?? '') || new RegExp(`[-_]${w}\\.`, 'i').test(i.src));
  const b = find('before'), a = find('after');
  return b && a ? { before: b.src, after: a.src } : null;
}
export const isGround = (n: Note) => GROUND_TOPIC.test(`${n.title} ${n.text ?? ''}`);
/** Does a recorded verdict say this pair's after is better? */
export function approved(verdicts: Verdict[], before: string, after: string): boolean {
  return verdicts.some(v => v.outcome === 'win' && (v.pairs ?? []).some(p => p.before === before && p.after === after));
}

async function main(): Promise<void> {
  const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : undefined; };
  const notes = (JSON.parse(readFileSync(arg('notes') ?? 'public/canal-drive/whats-new-notes.json', 'utf8')) as { notes: Note[] }).notes;
  const candidates = notes.filter(n => isGround(n) && pairOf(n));
  if (process.argv.includes('--write-exempt')) {
    writeFileSync(EXEMPT_FILE, JSON.stringify({ why: 'Ground/viaduct notes with a before/after pair published before the blind verdict guard (Lane L, 2026-12-18).', notes: candidates.map(noteKey) }, null, 1) + '\n');
    console.log(`${candidates.length} notes written to ${EXEMPT_FILE}`);
    return;
  }
  const exempt = new Set(existsSync(EXEMPT_FILE) ? (JSON.parse(readFileSync(EXEMPT_FILE, 'utf8')) as { notes: string[] }).notes : []);
  const dir = arg('verdicts') ?? 'artifacts/ground-sheet/verdicts';
  const verdicts = existsSync(dir) ? readdirSync(dir).filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(join(dir, f), 'utf8')) as Verdict) : [];
  const source = defaultSource({ network: !process.argv.includes('--offline') });
  const problems: string[] = [];
  let checked = 0;
  for (const n of candidates) {
    if (exempt.has(noteKey(n))) continue;
    checked++;
    const p = pairOf(n)!, [b, a] = await Promise.all([source.get(p.before), source.get(p.after)]);
    if (!Buffer.isBuffer(b) || !Buffer.isBuffer(a)) { problems.push(`${noteKey(n)}: pair not readable (${p.before}: ${Buffer.isBuffer(b) ? 'ok' : b}, ${p.after}: ${Buffer.isBuffer(a) ? 'ok' : a})`); continue; }
    const hb = createHash('sha1').update(b).digest('hex'), ha = createHash('sha1').update(a).digest('hex');
    if (!approved(verdicts, hb, ha)) problems.push(`${noteKey(n)}: no blind verdict says the after is better (before ${hb.slice(0, 10)}, after ${ha.slice(0, 10)}; scripts/ground-sheet/sheet.ts, then parse-deck-review.ts --verdicts)`);
  }
  console.log(`ground verdict guard: ${candidates.length} ground notes with a pair, ${candidates.length - checked} exempt, ${checked} checked, ${verdicts.length} verdicts`);
  if (problems.length) { console.log(`refused:\n  ${problems.join('\n  ')}`); process.exit(1); }
}

if (process.argv[1]?.endsWith('check-ground-verdicts.ts')) await main();
