/**
 * Puts back the '&' and the apostrophe that signWord used to drop (MAMAS TAPAS, FRODA S) in the published shop extract,
 * without a rebuild (the build's Overpass cache is not in every checkout). The sign alphabet has both glyphs
 * (retailLogos.ts GLYPH_CHARS); signWord keeps them from 2026-12-22 (`?signPunct=0` off).
 *
 *  - Apostrophes: a lone S after a word is a dropped possessive (CAREL S CAFETARIA -> CAREL'S CAFETARIA). Applied to row
 *    words, unit words and the full-name map.
 *  - Ampersands: there is no trace of a dropped '&' in a word, so each FSQ place whose name has one names the rows within
 *    AMP_NEAR_M whose word is that name's old sign word.
 *
 *  - Cut names (2026-12-22): a word that ends on a joining word (BOEKHANDEL VAN) is finished from the pand's full name
 *    (`names`; for a unit word, a FSQ place within 40 m whose old sign word it was) within SIGN_STRETCH letters, else loses the joining word (signPunctuation.ts finishCut).
 *
 * Idempotent. Usage: node --import tsx scripts/retail-ground/sign-punctuation.ts [--dry]
 */
import fs from 'node:fs';
import { possessive, ampersandWords, cutWords, finishCut, type Place } from '../../src/canalRecall/signPunctuation.ts';

const EXTRACT = 'public/data/extracts/amsterdam/shop-templates.json';
const FSQ = 'data/retail-ground/fsq-places-amsterdam-20261117.json';
const dry = process.argv.includes('--dry');

const ext = JSON.parse(fs.readFileSync(EXTRACT, 'utf8'));
const fsq = JSON.parse(fs.readFileSync(FSQ, 'utf8'));
const col = (n: string) => fsq.columns.indexOf(n);
const allPlaces: Place[] = fsq.places.map((r: unknown[]) => ({ name: String(r[col('name')] ?? ''), at: [Number(r[col('lng')]), Number(r[col('lat')])] as [number, number] }));
const places = allPlaces.filter(p => p.name.includes('&'));
const cut = cutWords(allPlaces);

const changed: string[] = [];
const amp = ampersandWords(places);
const fix = (word: string, at: [number, number] | null, where: string, full?: string | null, unit = false): string => {
  if (!word || word.startsWith('@')) return word;
  let out = possessive(word);
  if (full !== undefined) {
    // A unit has no full name of its own: a near place whose old sign word this was finishes it, else the pand's name.
    const near = unit && at ? cut(out.replace(/'/g, ' ').replace(/\s+/g, ' '), at) : null;
    out = near ? possessive(near) : finishCut(out, full ? possessive(full) : null);
  }
  if (at) out = amp(out, at);
  if (out !== word) changed.push(`${where}: ${word} -> ${out}`);
  return out;
};
for (const [id, row] of Object.entries(ext.buildings as Record<string, unknown[]>))
  if (typeof row[3] === 'string') row[3] = fix(row[3], [row[1] as number, row[2] as number], id, (ext.names as Record<string, string>)[id] ?? null);
for (const [id, units] of Object.entries(ext.units as Record<string, unknown[][]>))
  for (const u of units) if (typeof u[5] === 'string') u[5] = fix(u[5], [((u[1] as number) + (u[3] as number)) / 2, ((u[2] as number) + (u[4] as number)) / 2], `${id} unit`, (ext.names as Record<string, string>)[id] ?? null, true);
for (const [id, name] of Object.entries(ext.names as Record<string, string>)) {
  const row = (ext.buildings as Record<string, unknown[]>)[id];
  ext.names[id] = fix(name, row ? [row[1] as number, row[2] as number] : null, `${id} name`);
}
console.log(changed.join('\n'));
console.log(`${changed.length} words changed`);
if (!dry) fs.writeFileSync(EXTRACT, JSON.stringify(ext));
