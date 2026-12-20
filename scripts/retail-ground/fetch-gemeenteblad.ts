/**
 * Wave 3A (fresher shop tenants, TODO "Fresher shop tenants" #1):
 * Fetch Amsterdam Gemeenteblad "(Nieuw)" exploitatievergunning horecabedrijf notices
 * from repository.overheid.nl/sru (public domain: names may be drawn).
 *
 *   node --import tsx scripts/retail-ground/fetch-gemeenteblad.ts [--since=2025-07-01] [--out=data/retail-ground/gemeenteblad-horeca-<date>.json] [--concurrency=8]
 *
 * Caches individual notice XML files under .cache/retail-ground/gemeenteblad/<id>.xml
 * so monthly re-runs only fetch new notices. Resolves Aanvraag -> Besluit Verleend /
 * Ingetrokken lifecycles via resolveGemeentebladNotices.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  parseGemeentebladNoticeXml,
  parseGemeentebladSru,
  resolveGemeentebladNotices,
  type GemeentebladNotice,
  type GemeentebladSruEntry,
} from '../../src/canalRecall/gemeentebladHoreca.ts';

const UA = 'map-recall2 retail-ground (https://github.com/blackmad/map-recall2)';
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const todayIso = new Date().toISOString().slice(0, 10);
const todayCompact = todayIso.replace(/-/g, '');
const since = arg('since') ?? '2025-07-01';
const out = arg('out') ?? `data/retail-ground/gemeenteblad-horeca-${todayCompact}.json`;
const concurrency = Math.max(1, Math.min(16, Number(arg('concurrency') ?? 8)));
const cacheDir = '.cache/retail-ground/gemeenteblad';
fs.mkdirSync(cacheDir, { recursive: true });
fs.mkdirSync(path.dirname(out), { recursive: true });

async function fetchText(url: string, retries = 3): Promise<string | null> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA } });
      if (r.ok) return await r.text();
      if (r.status === 404) return null;
      if (attempt < retries) await new Promise(res => setTimeout(res, 500 * (attempt + 1)));
    } catch {
      if (attempt < retries) await new Promise(res => setTimeout(res, 500 * (attempt + 1)));
    }
  }
  return null;
}

const query = `c.product-area==officielepublicaties AND w.publicatienaam=="Gemeenteblad" AND dt.creator=="Amsterdam" AND dt.type=="exploitatievergunning" AND dt.title="Nieuw" AND dt.modified>=${since} sortBy dt.modified/sort.descending`;
const pageSize = 100;
const entries: GemeentebladSruEntry[] = [];
let start = 1;
let total = Infinity;

while (start <= total) {
  const url = `https://repository.overheid.nl/sru?operation=searchRetrieve&version=2.0&startRecord=${start}&maximumRecords=${pageSize}&query=${encodeURIComponent(query)}`;
  const xml = await fetchText(url);
  if (!xml) throw new Error(`SRU fetch failed at startRecord=${start}`);
  const page = parseGemeentebladSru(xml);
  total = page.total;
  if (!page.entries.length) break;
  entries.push(...page.entries.filter(e => e.nieuw));
  process.stdout.write(`\rSRU: ${Math.min(start + pageSize - 1, total)}/${total} (${entries.length} Nieuw)`);
  start += pageSize;
}
console.log();

let cachedHits = 0, fetched = 0, failed = 0;
const parsed: GemeentebladNotice[] = [];
let idx = 0;

async function worker(): Promise<void> {
  while (idx < entries.length) {
    const e = entries[idx++];
    const cacheFile = path.join(cacheDir, `${e.id}.xml`);
    let xml: string | null = null;
    if (fs.existsSync(cacheFile)) {
      xml = fs.readFileSync(cacheFile, 'utf8');
      cachedHits++;
    } else {
      xml = await fetchText(e.xmlUrl);
      if (xml) {
        fs.writeFileSync(cacheFile, xml);
        fetched++;
      } else {
        failed++;
      }
    }
    if (!xml) continue;
    const n = parseGemeentebladNoticeXml(xml, {
      id: e.id,
      date: e.date,
      at: e.at,
      title: e.title,
      kind: e.kind,
      status: e.status,
    });
    if (n) parsed.push(n);
    if ((cachedHits + fetched + failed) % 100 === 0) {
      process.stdout.write(`\rXML: ${cachedHits + fetched + failed}/${entries.length} (cached ${cachedHits}, fetched ${fetched}, parsed ${parsed.length})`);
    }
  }
}

await Promise.all(Array.from({ length: concurrency }, () => worker()));
console.log(`\rXML: ${entries.length}/${entries.length} (cached ${cachedHits}, fetched ${fetched}, failed ${failed}, parsed ${parsed.length})`);

const resolved = resolveGemeentebladNotices(parsed);
fs.writeFileSync(out, JSON.stringify({
  source: 'https://repository.overheid.nl/sru (Gemeenteblad Amsterdam, exploitatievergunning "(Nieuw)")',
  licence: 'Public domain (officielepublicaties.overheid.nl, Auteurswet art. 11)',
  fetched: todayIso,
  since,
  counts: { sru: entries.length, parsed: parsed.length, active: resolved.length, failed },
  rows: resolved,
}));
console.log(`${resolved.length} active (Nieuw) notices -> ${out}`);
