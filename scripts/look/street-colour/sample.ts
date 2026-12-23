/**
 * The street-colour sample: which houses the citywide wall-colour number is read on (docs/street-colour.md).
 *
 *   node --import tsx scripts/look/street-colour/sample.ts > scripts/look/street-colour/candidates.json
 *
 * Ordinary houses only: 8-18 m high, 40-400 m2, no landmark or block-face model (models/covers.json). Drawn by a hash of
 * the pand id per building period, so the draw does not depend on tile order; at most one house per 300 m cell. The
 * list holds more than the target, because some houses have no clear capture; compare.ts keeps the readable ones.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { EXTRACT, loadCity, reportPeriod, type ReportPeriod } from '../cityIndex.ts';

/** Houses per period in the candidate list: about the share a rider sees inside the ring. */
export const QUOTA: Record<ReportPeriod, number> = { canal: 10, c19: 22, school: 18, postwar: 8, modern: 4 };
/** The three views David compared on 2026-12-22 (De Clercqstraat 34 row, Bestseller corner, Van Houweningenstraat). */
export const NAMED = [
  { pandId: '0363100012237236', key: 'named-declercq-42' },
  { pandId: '0363100012159268', key: 'named-declercq-46' },
];

const covers = JSON.parse(fs.readFileSync(path.join(EXTRACT, '../../../canal-drive/models/covers.json'), 'utf8')) as { models?: Record<string, { p?: string[] }> };
const modelled = new Set(Object.values(covers.models ?? {}).flatMap(m => m.p ?? []).map(p => p.replace(/^NL\.IMBAG\.Pand\./, '')));
const rank = (id: string) => createHash('sha256').update(`street-colour:${id}`).digest('hex');

const city = loadCity().map(b => ({ ...b, bare: b.id.replace(/^NL\.IMBAG\.Pand\./, '') }))
  .filter(b => /^\d{16}$/.test(b.bare) && b.year && b.heightM >= 8 && b.heightM <= 18 && b.areaM2 >= 40 && b.areaM2 <= 400 && !modelled.has(b.bare))
  .sort((a, b) => (rank(a.bare) < rank(b.bare) ? -1 : 1));
const cells = new Set<string>(), left = { ...QUOTA }, out: { pandId: string; key: string }[] = [];
for (const b of city) {
  const p = reportPeriod(b.year!), cell = `${Math.floor(b.centre[0] / 0.0044)},${Math.floor(b.centre[1] / 0.0027)}`;
  if (!left[p] || cells.has(cell)) continue;
  left[p]--; cells.add(cell);
  // The quota counts the whole extract; the neighbouring towns in it (Zaandam, Amstelveen, Weesp) are not listed.
  if (b.bare.startsWith('0363')) out.push({ pandId: b.bare, key: `${p}-${b.bare.slice(-6)}` });
}
process.stdout.write(`${JSON.stringify([...NAMED, ...out], null, 1)}\n`);
