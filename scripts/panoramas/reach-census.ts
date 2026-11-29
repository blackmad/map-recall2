/**
 * Reach of the recency rule (lane r25-e): how many STORED panorama choices (pins, eyeball poses, intents, strips,
 * references) took a capture from an older year when a usable capture at least `--gap` (default 2) years newer stands
 * in the same pand's facade window. Read-only: it re-picks and rewrites nothing.
 *
 *   PAND_REFERENCE_OFFLINE=1 PAND_REFERENCE_CACHE=~/Code/map-recall2/.cache/pand-reference \
 *     node --import tsx scripts/panoramas/reach-census.ts [--gap 2] [--out census.json] [--max-pands N] [roots...]
 *
 * Every JSON file under the roots (default scripts docs public/data src) is walked for a pano id (keys pano, panoId,
 * panoramaId, pano_id, or a panoramas/<id>/ URL) with a pand id in scope (a pandId / bagPandId / pand / id value, an
 * object key, or the file path). Per pand: pickWall's street wall, rankPanosWithYears in the facade window (5-35 m,
 * the 40 deg recency gate) for the newest usable year; the stored capture's year from its record (looked up in the
 * 35 m, then 60 m listing), its sibling date, or its id. Offline, a pand whose listing is not cached is 'unknown'.
 */
import fs from 'node:fs';
import path from 'node:path';
import { captureYear } from './pick.ts';

const arg = (n: string, d?: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const GAP = Number(arg('gap', '2')), OUT = arg('out'), MAX = Number(arg('max-pands', '0')) || Infinity;
const roots = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !all[i - 1]?.startsWith('--'));
const ROOTS = roots.length ? roots : ['scripts', 'docs', 'public/data', 'src'];

const PANO_KEYS = new Set(['pano', 'panoId', 'panoramaId', 'pano_id', 'panoramaID']);
const PAND_KEYS = new Set(['pandId', 'bagPandId', 'pand', 'id', 'pandID', 'bag']);
const PANO_RE = /(_pano_\d+_\d+|^recording_\d{4}-\d{2}-\d{2}_|^b_20\d{6}_)/;
const PAND_RE = /0363100\d{9}/;
const URL_RE = /panorama\/panoramas\/([A-Za-z0-9_.-]+)\//g;
const DATE_KEYS = ['timestamp', 'capturedAt', 'captureDate', 'date', 'panoDate', 'panoTime', 'taken'];

export type StoredPick = { dataset: string; file: string; pandId: string | null; panoId: string; year: number | null };

const datasetOf = (file: string) => {
  const parts = file.split('/');
  // A directory of per-item folders (faces/<id>/strip.json, houses/<id>/intent.json) is one dataset; else the file.
  return parts.length > 4 ? parts.slice(0, 3).join('/') : file;
};
const idYear = (id: string) => { const m = /^recording_(\d{4})-|^b_(\d{4})\d{4}_/.exec(id); return m ? Number(m[1] ?? m[2]) : null; };

export function extract(file: string, json: unknown): StoredPick[] {
  const out: StoredPick[] = [], fileId = PAND_RE.exec(file)?.[0] ?? null, ds = datasetOf(file);
  const walk = (v: unknown, pand: string | null, parentKey?: string) => {
    if (typeof v === 'string') { for (const m of v.matchAll(URL_RE)) if (PANO_RE.test(m[1])) out.push({ dataset: ds, file, pandId: pand, panoId: m[1], year: idYear(m[1]) }); return; }
    if (Array.isArray(v)) { for (const x of v) walk(x, pand); return; }
    if (!v || typeof v !== 'object') return;
    const o = v as Record<string, unknown>;
    let here = pand;
    if (parentKey && PAND_RE.test(parentKey)) here = PAND_RE.exec(parentKey)![0];
    for (const k of PAND_KEYS) { const x = o[k]; if (typeof x === 'string' && PAND_RE.test(x)) { here = PAND_RE.exec(x)![0]; break; } }
    for (const k of PANO_KEYS) {
      const x = o[k];
      if (typeof x !== 'string' || !PANO_RE.test(x)) continue;
      const d = DATE_KEYS.map(dk => o[dk]).find(t => typeof t === 'string' && /^\d{4}-\d{2}/.test(t)) as string | undefined;
      const my = typeof o.missionYear === 'number' ? o.missionYear : typeof o.year === 'number' ? o.year : null;
      out.push({ dataset: ds, file, pandId: here, panoId: x, year: my ?? (d ? captureYear({ timestamp: d }) : idYear(x)) });
    }
    for (const [k, x] of Object.entries(o)) if (!PANO_KEYS.has(k)) walk(x, here, k);
  };
  walk(json, fileId);
  return out;
}

function jsonFiles(dir: string, acc: string[]) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) jsonFiles(p, acc);
    else if (e.name.endsWith('.json') && fs.statSync(p).size < 40e6) acc.push(p.split(path.sep).join('/'));
  }
}

if (process.argv[1]?.endsWith('reach-census.ts')) {
  const { findPands, neighbourhood, normId } = await import('../pand-reference/core.ts');
  const { pickWall, listPanos, rankPanosWithYears } = await import('../pand-reference/select.ts');
  const files: string[] = [];
  for (const r of ROOTS) jsonFiles(r, files);
  const picks: StoredPick[] = [];
  for (const f of files.filter(f => !f.startsWith('scripts/panoramas/'))) {
    let txt: string; try { txt = fs.readFileSync(f, 'utf8'); } catch { continue; }
    if (!/_pano_|recording_20|"b_20/.test(txt)) continue;
    try { picks.push(...extract(f, JSON.parse(txt))); } catch { /* not JSON */ }
  }
  // Dedupe per dataset, pand and capture.
  const uniq = [...new Map(picks.map(p => [`${p.dataset}|${p.pandId}|${p.panoId}`, p])).values()];
  const pands = [...new Set(uniq.flatMap(p => p.pandId ? [p.pandId] : []))].slice(0, MAX);
  console.error(`${files.length} json files, ${picks.length} stored picks (${uniq.length} unique), ${pands.length} pands`);
  type PandInfo = { newestUsableYear: number | null; newestYear: number | null; yearOf: Map<string, number>; why?: string };
  const info = new Map<string, PandInfo>();
  const found = await findPands(pands);
  let n = 0;
  for (const id of pands) {
    if (++n % 100 === 0) console.error(`  ${n}/${pands.length} pands`);
    const fp = found.get(normId(id));
    if (!fp) { info.set(id, { newestUsableYear: null, newestYear: null, yearOf: new Map(), why: 'pand not in the building tiles' }); continue; }
    try {
      const centre = { x: fp.ring.reduce((s, p) => s + p.x, 0) / fp.ring.length, y: fp.ring.reduce((s, p) => s + p.y, 0) / fp.ring.length };
      const { wall } = await pickWall(fp, await neighbourhood(centre));
      if (!wall) { info.set(id, { newestUsableYear: null, newestYear: null, yearOf: new Map(), why: 'no exposed wall' }); continue; }
      const list = await listPanos(wall.mid);
      const r = rankPanosWithYears(wall, list);
      const yearOf = new Map<string, number>(list.map((p: any) => [p.pano_id, captureYear(p)]));
      info.set(id, { newestUsableYear: r.newestUsableYear, newestYear: r.newestYear, yearOf, why: undefined });
      // Far-quay picks stand beyond 35 m: their records come from the 60 m listing (when cached).
      try { for (const p of await listPanos(wall.mid, 60)) if (!yearOf.has(p.pano_id)) yearOf.set(p.pano_id, captureYear(p)); } catch { /* not cached */ }
    } catch (e) { info.set(id, { newestUsableYear: null, newestYear: null, yearOf: new Map(), why: `unknown: ${(e as Error).message.slice(0, 80)}` }); }
  }
  type Row = StoredPick & { newestUsableYear: number | null; verdict: 'stale' | 'ok' | 'unknown'; why?: string };
  const rows: Row[] = uniq.map(p => {
    const i = p.pandId ? info.get(p.pandId) : undefined;
    if (!i) return { ...p, newestUsableYear: null, verdict: 'unknown', why: p.pandId ? 'pand beyond --max-pands' : 'no pand id in scope' };
    const year = p.year ?? i.yearOf.get(p.panoId) ?? null;
    if (i.newestUsableYear === null || year === null) return { ...p, year, newestUsableYear: i.newestUsableYear, verdict: 'unknown', why: i.why ?? (year === null ? 'capture year unknown (record not in the cached 35/60 m listings)' : 'no usable capture in the window') };
    return { ...p, year, newestUsableYear: i.newestUsableYear, verdict: i.newestUsableYear - year >= GAP ? 'stale' : 'ok' };
  });
  const byDs = new Map<string, Row[]>();
  for (const r of rows) byDs.set(r.dataset, [...(byDs.get(r.dataset) ?? []), r]);
  const summary = [...byDs.entries()].map(([dataset, rs]) => ({
    dataset, picks: rs.length, evaluated: rs.filter(r => r.verdict !== 'unknown').length, stale: rs.filter(r => r.verdict === 'stale').length, unknown: rs.filter(r => r.verdict === 'unknown').length,
    staleFiles: [...new Set(rs.filter(r => r.verdict === 'stale').map(r => r.file))],
  })).sort((a, b) => b.stale - a.stale || b.picks - a.picks);
  const total = { picks: rows.length, evaluated: rows.filter(r => r.verdict !== 'unknown').length, stale: rows.filter(r => r.verdict === 'stale').length, unknown: rows.filter(r => r.verdict === 'unknown').length, gapYears: GAP };
  for (const s of summary) console.log(`${String(s.stale).padStart(5)} stale / ${String(s.evaluated).padStart(5)} evaluated / ${String(s.picks).padStart(5)} picks  (${s.unknown} unknown, ${s.staleFiles.length} files)  ${s.dataset}`);
  console.log(`TOTAL ${total.stale} stale of ${total.evaluated} evaluated (${total.picks} stored picks, ${total.unknown} unknown), gap >= ${GAP} years`);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ date: new Date().toISOString().slice(0, 10), total, summary, rows: rows.map(({ dataset, file, pandId, panoId, year, newestUsableYear, verdict, why }) => ({ dataset, file, pandId, panoId, year, newestUsableYear, verdict, ...(why ? { why } : {}) })) }, null, 1) + '\n');
}
