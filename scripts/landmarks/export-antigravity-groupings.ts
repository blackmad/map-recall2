/**
 * Antigravity Centrum ensembles as raw material (2026-12-17, plan https://claude.ai/artifact/KNKCx2CQrzC8bg7uaRYTrx B2).
 *
 * The Antigravity Centrum waves (lane-archive/lane/plan-centrum-generic-20261207, waves 1-6) and the interrupted wave 7
 * lanes (lane-archive/ah07|ah08-east|west-20261208) were held by David on 2026-12-09 and are not merged. Their builders
 * are not kept; their pand groupings are useful to the monument ensembles programme. This reads every
 * `scripts/landmarks/<slug>-inventory.json` and `-footprints.json` straight from those refs with `git show` (no checkout)
 * and writes one staging file: slug, source ref, pand ids, anchor, CBS buurt, monument pands, and a lane-size verdict.
 *
 *   node --import tsx scripts/landmarks/export-antigravity-groupings.ts [--out=artifacts/ensembles/antigravity-centrum-groupings.json]
 *
 * Needs the refs fetched (git fetch origin <ref>); after the branches are deleted the committed staging file is the
 * record, and REFS below keeps the commit ids. Skips a slug whose inventory is on origin/main (already in the game).
 * The address range is the slug's own (Antigravity named each ensemble by street and numbers); monument addresses come
 * from the committed monument register snapshot.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const REFS = [
  { ref: 'origin/lane-archive/lane/plan-centrum-generic-20261207', sha: '3bb6c5c8b497b08856763ae3db5764576961583c', wave: '1-6' },
  { ref: 'origin/lane-archive/ah07-east-20261208', sha: '618ce4e253fa0812d9720b084ce143671dca815d', wave: '7 (AH07 east)' },
  { ref: 'origin/lane-archive/ah07-west-20261208', sha: '3f30ffae0bb3a67cd4ca505c286b24c5264345c6', wave: '7 (AH07 west)' },
  { ref: 'origin/lane-archive/ah08-east-20261208', sha: '23425fb56753818c435470e51eb7d21252c39530', wave: '7 (AH08 east)' },
  { ref: 'origin/lane-archive/ah08-west-20261208', sha: '9b9927e22e7a814b4e4f38888ffbcd09456c7451', wave: '7 (AH08 west)' },
] as const;
/** The monument ensembles programme's lane size (TODO.md, "Monument ensembles programme"). */
const LANE_MIN = 6, LANE_MAX = 12;

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
const tryShow = (ref: string, file: string): string | null => { try { return git('show', `${ref}:${file}`); } catch { return null; } };
const listInventories = (ref: string) => git('ls-tree', '--name-only', ref, 'scripts/landmarks/').split('\n').filter(f => f.endsWith('-inventory.json'));

type Ring = [number, number][];
function inRing(p: [number, number], ring: Ring): boolean {
  let yes = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++)
    if ((ring[i][1] > p[1]) !== (ring[j][1] > p[1]) && p[0] < (ring[j][0] - ring[i][0]) * (p[1] - ring[i][1]) / (ring[j][1] - ring[i][1]) + ring[i][0]) yes = !yes;
  return yes;
}

/** "achtergracht-2-38-amstel-316" -> "Achtergracht 2-38 / Amstel 316". */
export function slugAddress(slug: string): string {
  const parts: string[] = [];
  let words: string[] = [];
  for (const t of slug.split('-')) {
    if (/^\d+[a-z]?$/.test(t)) {
      const last = parts.length && words.length === 0 ? parts.pop()! : `${words.map(w => w[0].toUpperCase() + w.slice(1)).join(' ')} `;
      parts.push(`${last}${last.endsWith(' ') ? '' : '-'}${t}`);
      words = [];
    } else words.push(t);
  }
  if (words.length) parts.push(words.map(w => w[0].toUpperCase() + w.slice(1)).join(' '));
  return parts.map(s => s.trim()).join(' / ');
}

function main() {
  const out = process.argv.find(a => a.startsWith('--out='))?.slice(6) ?? 'artifacts/ensembles/antigravity-centrum-groupings.json';
  const onMain = new Set(listInventories('origin/main'));
  const buurten = (JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/coverage-v1/buurten.json', 'utf8')).features as any[])
    .map(f => ({ code: f.properties.code as string, name: f.properties.name as string, polys: (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) as Ring[][] }));
  const buurtAt = (p: [number, number]) => buurten.find(b => b.polys.some(poly => inRing(p, poly[0]))) ?? null;
  const register = JSON.parse(zlib.gunzipSync(fs.readFileSync('scripts/data/amsterdam-monument-register/records.json.gz')).toString('utf8'));
  const monumentOf = new Map<string, { status: string; number: string; title: string }>();
  for (const r of register.municipal as any[]) {
    if (r.withdrawnAt) continue;
    for (const id of r.bagPandIds ?? []) if (!monumentOf.has(id) || r.status === 'Rijksmonument') monumentOf.set(id, { status: r.status, number: r.monumentNumber, title: r.metadata?._links?.self?.title ?? '' });
  }

  const seen = new Map<string, any>();
  const skippedOnMain: string[] = [];
  for (const { ref, sha, wave } of REFS) {
    for (const file of listInventories(ref)) {
      const slug = path.basename(file).replace(/-inventory\.json$/, '');
      if (onMain.has(file)) { if (!skippedOnMain.includes(slug)) skippedOnMain.push(slug); continue; }
      if (seen.has(slug)) { seen.get(slug).alsoOn.push(ref.replace('origin/', '')); continue; }
      const inv = JSON.parse(tryShow(ref, file)!);
      const fpText = tryShow(ref, `scripts/landmarks/${slug}-footprints.json`);
      const fp = fpText ? JSON.parse(fpText) : null;
      const pands: string[] = [...new Set<string>([fp?.bagId ?? inv.pand, ...(fp?.extraBagIds ?? [])].filter(Boolean))].sort();
      const anchor: [number, number] | null = fp?.anchor ?? inv.walls?.[0]?.centre ?? null;
      const buurt = anchor ? buurtAt(anchor) : null;
      const monuments = pands.filter(id => monumentOf.has(id)).map(id => ({ pand: id, ...monumentOf.get(id)! }));
      const n = pands.length;
      seen.set(slug, {
        slug, source: { ref: ref.replace('origin/', ''), commit: sha, wave }, alsoOn: [] as string[],
        buurt: buurt?.code ?? null, buurtName: buurt?.name ?? null,
        addressRange: slugAddress(slug), addressSource: 'slug',
        pandCount: n, pands, anchor,
        monumentPands: monuments.length, rijksmonumentPands: monuments.filter(m => m.status === 'Rijksmonument').length, monuments,
        laneSize: n < LANE_MIN ? 'under' : n > LANE_MAX ? 'split' : 'fits',
        files: { brief: tryShow(ref, `scripts/landmarks/${slug}-brief.md`) !== null, footprints: fp !== null, spec: tryShow(ref, `scripts/landmarks/${slug}-spec.json`) !== null },
        walls: (inv.walls ?? []).map((w: any) => ({ tag: w.tag, bearing: w.bearing, lengthM: w.lengthM, evidence: w.evidence, panoId: w.panoId ?? null })),
      });
    }
  }
  const ensembles = [...seen.values()].sort((a, b) => (a.buurt ?? '~').localeCompare(b.buurt ?? '~') || a.slug.localeCompare(b.slug));
  const count = (f: (e: any) => boolean) => ensembles.filter(f).length;
  const summary = {
    ensembles: ensembles.length, pands: new Set(ensembles.flatMap(e => e.pands)).size,
    withMonument: count(e => e.monumentPands > 0), laneFits: count(e => e.laneSize === 'fits'), laneSplit: count(e => e.laneSize === 'split'), laneUnder: count(e => e.laneSize === 'under'),
    byBuurt: Object.fromEntries(Object.entries(ensembles.reduce((m: Record<string, number>, e) => (m[e.buurt ?? '?'] = (m[e.buurt ?? '?'] ?? 0) + 1, m), {})).sort()),
    skippedOnMain: skippedOnMain.length,
  };
  const doc = {
    version: 1, generated: new Date().toISOString().slice(0, 10),
    what: 'Antigravity Centrum ensemble pand groupings, raw material for the monument ensembles programme. Builders not kept; not installed. Lane size 6-12 pands.',
    plan: 'https://claude.ai/artifact/KNKCx2CQrzC8bg7uaRYTrx', generator: 'scripts/landmarks/export-antigravity-groupings.ts', refs: REFS, summary, skippedOnMain, ensembles,
  };
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(doc, null, 1) + '\n');
  console.log(JSON.stringify(summary, null, 1));
  console.log(`wrote ${out}`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
