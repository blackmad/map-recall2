// The paved ground the survey marks as lying on a slope (BGT `op_talud`): the stone banks beside an overpass's abutments,
// drawn as facing, not as pavement (bankFacings.ts). The roads and squares caches do not keep that attribute.
//
//   npx tsx scripts/own-ground/fetch-bgt-slopes.ts [--concurrency 6] [--cells=<key>,…]
//
// Source: BGT via PDOK (CC0 1.0), the three collections below, paved ground at relative height 0 only. Resumable: one file
// per cell in artifacts/own-ground/raw/bgt-slopes/ (not committed). Writes src/canalRecall/ownGround/bankFacings.json,
// polygons deduped by lokaal_id.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { paddedBounds } from './fetch-bgt-roads.ts';

const API = 'https://api.pdok.nl/lv/bgt/ogc/v1/collections', RAW = 'artifacts/own-ground/raw/bgt-slopes', OUT = 'src/canalRecall/ownGround/bankFacings.json';
const COLLECTIONS = ['wegdeel', 'ondersteunendwegdeel', 'onbegroeidterreindeel'], PAVED = /^(gesloten verharding|open verharding|half verhard)$/;
interface Slope { id: string; c: string; f: string | null; fv: string; g: [number, number][][] }

async function getJson(url: string): Promise<any> {
  for (let n = 0; ; n++) {
    try { const r = await fetch(url, { headers: { 'User-Agent': 'map-recall-own-ground/1 (slopes build script)' } }); if (r.ok) return await r.json(); if (n > 6 || (r.status < 500 && r.status !== 429)) throw new Error(`${r.status} ${url}`); } catch (e) { if (n > 6) throw e; }
    await new Promise(r => setTimeout(r, 2000 * (n + 1)));
  }
}
async function cell(key: string, now: string): Promise<void> {
  const out: Slope[] = [], b = paddedBounds(key).map(v => v.toFixed(6)).join(',');
  for (const c of COLLECTIONS) for (let url: string | undefined = `${API}/${c}/items?f=json&limit=1000&datetime=${now}&bbox=${b}`; url;) {
    const j = await getJson(url);
    for (const f of j.features) {
      const p = f.properties; if (String(p.op_talud).toLowerCase() !== 'true' || !PAVED.test(p.fysiek_voorkomen ?? '') || Number(p.relatieve_hoogteligging ?? 0) !== 0) continue;
      for (const g of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) out.push({ id: p.lokaal_id, c, f: p.functie ?? null, fv: p.fysiek_voorkomen, g: g.map((r: number[][]) => r.map(q => [Math.round(q[0] * 1e6) / 1e6, Math.round(q[1] * 1e6) / 1e6])) });
    }
    url = j.links?.find((l: { rel: string }) => l.rel === 'next')?.href;
  }
  writeFileSync(`${RAW}/${key}.json`, JSON.stringify(out));
}
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), keys = arg('cells')?.split(',') ?? (JSON.parse(readFileSync('public/data/extracts/amsterdam/own-ground-osm-v1/cells.json', 'utf8')) as { cells: string[] }).cells;
mkdirSync(RAW, { recursive: true });
const now = `${new Date().toISOString().slice(0, 10)}T00:00:00Z`, todo = keys.filter(k => !existsSync(`${RAW}/${k}.json`)); console.log(`${keys.length} cells, ${todo.length} to fetch`);
let done = 0; await Promise.all(Array.from({ length: Math.min(6, Number(arg('concurrency') ?? 6)) }, async () => { for (let k; (k = todo.shift());) { await cell(k, now); if (++done % 50 === 0) console.log(done); } }));
/** Paths, stairs and roadways climb on purpose and keep their paving: only squares, verges and islands are banks. */
const BANK = (s: Slope) => s.c !== 'wegdeel';
/** Points nearer than this to the line without them go, metres (the survey draws its arcs with a point every few cm). */
const TOL_M = 0.12;
function thin(r: [number, number][]): [number, number][] {
  const far = (a: number[], b: number[], p: number[]) => { const ux = (b[0] - a[0]) * 68000, uy = (b[1] - a[1]) * 111000, px = (p[0] - a[0]) * 68000, py = (p[1] - a[1]) * 111000, t = Math.max(0, Math.min(1, (px * ux + py * uy) / (ux * ux + uy * uy || 1))); return Math.hypot(px - ux * t, py - uy * t); };
  const cut = (i: number, j: number): number[] => { let k = -1, d = TOL_M; for (let n = i + 1; n < j; n++) { const f = far(r[i], r[j], r[n]); if (f > d) { d = f; k = n; } } return k < 0 ? [i] : [...cut(i, k), ...cut(k, j)]; };
  const h = r.length >> 1; return [...cut(0, h), ...cut(h, r.length - 1), r.length - 1].map(i => r[i]);
}
const all = new Map<string, Slope>(); for (const k of keys) for (const s of JSON.parse(readFileSync(`${RAW}/${k}.json`, 'utf8')) as Slope[]) if (BANK(s)) all.set(`${s.id}/${s.g[0][0]}`, s);
writeFileSync(OUT, `[\n${[...all.values()].sort((a, b) => (a.id < b.id ? -1 : 1)).map(s => JSON.stringify({ id: s.id, g: s.g.map(thin).filter(r => r.length > 3) })).join(',\n')}\n]\n`); console.log(`${all.size} paved polygons on a slope`);
