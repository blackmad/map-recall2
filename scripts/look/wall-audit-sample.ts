/**
 * Wall-family audit sampler (lane wall-audit-20261211). The survey kept only the shares plus the 869 measured pands
 * (src/canalRecall/look/wall-families.json `pands`: pand -> [hex, family]); per-crop readings (survey.json) are not kept.
 * This draws a seeded sample from those 869 (those with archived crops) per stratum and copies each pand's crops to --out.
 *   node --import tsx scripts/look/wall-audit-sample.ts --out=<dir> [--seed=20261211]
 * Strata: ring19 pre1900 grey-render 30, ring19 1900-1944 grey-render 30, dark-paint 20, light-paint 20, red/brown brick 20
 * (the paint and brick strata are drawn from ring19 first, topped up from any area).
 */
import fs from 'node:fs';
import path from 'node:path';
import { loadCity, inRing } from './cityIndex.ts';
import TABLE from '../../src/canalRecall/look/wall-families.json' with { type: 'json' };
/** ring19 buurten, copied from wall-family-survey.ts AREAS (importing that file runs the whole survey). */
const RING19 = ['Kinkerbuurt', 'Da Costabuurt', 'Van Lennepbuurt', 'Helmersbuurt', 'Frederik Hendrikbuurt', 'Staatsliedenbuurt', 'Spaarndammerbuurt', 'Oost', 'Kadijken'];

const ROOT = path.resolve(import.meta.dirname, '../..');
const arg = (n: string, d?: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const OUT = arg('out')!, SEED = Number(arg('seed', '20261211'));
const SRC = path.join(process.env.MAP_RECALL_SOURCE_DATA ?? '/Users/blackmad/Code/map-recall2-source-data', 'pand-reference-walls');
let s = SEED >>> 0; const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32; };
const shuffle = <T,>(a: T[]) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/extracts/amsterdam/boundaries.json'), 'utf8')) as { name: string; geometry: number[][][][] }[];
const ring19 = raw.filter(r => RING19.includes(r.name)).flatMap(r => r.geometry.map(p => p[0].map(([lat, lng]) => [lng, lat] as [number, number])));
const city = new Map(loadCity().map(b => [b.id.slice(14), b]));
type P = { pand: string; family: string; year: number | null; ring19: boolean; period: string; centre?: [number, number] };
const pands: P[] = Object.entries(TABLE.pands as Record<string, [string, string]>).filter(([p]) => fs.existsSync(path.join(SRC, p, 'walls.json'))).map(([p, [, family]]) => {
  const b = city.get(p), year = b?.year ?? null;
  return { pand: p, family, year, ring19: !!b && ring19.some(r => inRing(b.centre, r)), period: year === null ? '?' : year < 1900 ? 'pre1900' : year < 1945 ? '1900-1944' : 'postwar', centre: b?.centre };
});
console.log(`measured pands with archived crops: ${pands.length} of ${Object.keys(TABLE.pands).length}`);
const tab: Record<string, number> = {}; for (const p of pands) { const k = `${p.ring19 ? 'ring19' : 'other'}|${p.period}|${p.family}`; tab[k] = (tab[k] ?? 0) + 1; }
console.log(JSON.stringify(tab, null, 1));
const used = new Set<string>(), pick = (label: string, pool: P[], n: number, fallback: P[] = []) => {
  const a = shuffle(pool.filter(p => !used.has(p.pand))).slice(0, n); const rest = n - a.length;
  const b = rest > 0 ? shuffle(fallback.filter(p => !used.has(p.pand) && !a.includes(p))).slice(0, rest) : [];
  const all = [...a, ...b]; all.forEach(p => used.add(p.pand)); console.log(label, 'wanted', n, 'got', all.length, '(ring19', all.filter(p => p.ring19).length + ')'); return all.map(p => ({ ...p, stratum: label }));
};
const f = (fam: string[], r19 = true, per?: string) => pands.filter(p => fam.includes(p.family) && (!r19 || p.ring19) && (!per || p.period === per));
const sample = [
  ...pick('grey-pre1900', f(['grey-render'], true, 'pre1900'), 30, f(['grey-render'], false, 'pre1900')),
  ...pick('grey-1900-1944', f(['grey-render'], true, '1900-1944'), 30, f(['grey-render'], false, '1900-1944')),
  ...pick('dark-paint', f(['dark-paint']), 20, f(['dark-paint'], false)),
  ...pick('light-paint', f(['light-paint']), 20, f(['light-paint'], false)),
  ...pick('brick-control', f(['red-brick', 'brown-brick']), 20, f(['red-brick', 'brown-brick'], false)),
  // The 1900-1944 and pre1900 ring strata hold only a handful of measured grey pands with archived crops; postwar grey widens the precision check.
  ...pick('grey-postwar', f(['grey-render'], true, 'postwar'), 20, f(['grey-render'], false, 'postwar')),
];
fs.mkdirSync(OUT, { recursive: true });
for (const p of sample) {
  const d = path.join(OUT, p.pand); fs.mkdirSync(d, { recursive: true });
  for (const fl of fs.readdirSync(path.join(SRC, p.pand)).filter(x => /^w\d+-\d+L?\.jpg$/.test(x))) fs.copyFileSync(path.join(SRC, p.pand, fl), path.join(d, fl));
}
fs.writeFileSync(path.join(OUT, 'sample.json'), JSON.stringify(sample, null, 1));
console.log('wrote', sample.length, 'to', OUT);
