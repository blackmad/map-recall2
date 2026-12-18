/**
 * Cmd-K search aliases from consistent sources (David 2026-12-18: "is there a consistent alias source we can use?", after the
 * LJG synagogue, named only "LJG" in the extract, could not be found as "Liberaal Joodse Gemeente" or "reform synagogue").
 *
 * For every landmark in landmarks.json with a Wikidata id:
 *   - OSM: the name tags of every OSM object in the Amsterdam bbox carrying that `wikidata` tag (name, alt_name, official_name,
 *     short_name, old_name, name:en, name:nl; `;`-separated values split), one Overpass query;
 *   - Wikidata: the nl and en labels and aliases (wbgetentities, 50 ids a call). www.wikidata.org is not reachable from every
 *     environment: unreachable, the Wikidata half keeps what the previous file had and says so.
 * Writes public/data/extracts/amsterdam/search-aliases.json: {generated, sources, aliases: {landmarkId: string[]}}, each list
 * without the landmark's own name. Cmd-K (game/placeJump.ts) loads it when the palette first opens; hand aliases
 * (manual-poi-data.json `aliases`) stay for gaps.
 *
 *   NODE_USE_ENV_PROXY=1 node --import tsx scripts/search/build-search-aliases.ts [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { mergeAliasLists } from '../../src/canalRecall/game/searchAliases';

const ROOT = path.resolve(import.meta.dirname, '../..');
const LANDMARKS = path.join(ROOT, 'public/data/extracts/amsterdam/landmarks.json');
const OUT = path.join(ROOT, 'public/data/extracts/amsterdam/search-aliases.json');
const BBOX = '52.27,4.72,52.43,5.08';
const OSM_KEYS = ['name', 'alt_name', 'official_name', 'short_name', 'old_name', 'name:en', 'name:nl'];
const OVERPASS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const UA = { 'User-Agent': 'map-recall2 search-aliases build (github.com/blackmad/map-recall2)' };

type Landmark = { id: string; name: string; wikidata?: string };
type AliasFile = { generated: string; sources: Record<string, string>; aliases: Record<string, string[]>; wikidata?: Record<string, string[]> };

async function osmNamesByQid(qids: Set<string>): Promise<Map<string, string[]>> {
  const q = `[out:json][timeout:180][bbox:${BBOX}];nwr["wikidata"~"^(${[...qids].join('|')})$"];out tags;`;
  let lastErr: unknown;
  for (const url of OVERPASS) {
    try {
      const res = await fetch(url, { method: 'POST', body: new URLSearchParams({ data: q }), headers: UA });
      if (!res.ok) throw new Error(`${url} ${res.status}`);
      const text = await res.text();
      if (!text.startsWith('{')) throw new Error(`${url}: ${text.slice(0, 120)}`);
      const json = JSON.parse(text) as { elements: { tags?: Record<string, string> }[] };
      const out = new Map<string, string[]>();
      for (const el of json.elements) {
        const qid = el.tags?.wikidata;
        if (!qid || !qids.has(qid)) continue;
        const names = OSM_KEYS.flatMap(k => (el.tags?.[k] ?? '').split(';')).map(s => s.trim()).filter(Boolean);
        out.set(qid, [...(out.get(qid) ?? []), ...names]);
      }
      return out;
    } catch (e) { lastErr = e; console.warn(String(e).slice(0, 300)); }
  }
  throw new Error(`Overpass unreachable: ${String(lastErr)}`);
}

async function wikidataNames(qids: string[]): Promise<Map<string, string[]> | null> {
  const out = new Map<string, string[]>();
  for (let i = 0; i < qids.length; i += 50) {
    const ids = qids.slice(i, i + 50).join('|');
    const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids}&props=labels|aliases&languages=nl|en&format=json`;
    let json: { entities?: Record<string, { labels?: Record<string, { value: string }>; aliases?: Record<string, { value: string }[]> }> };
    try {
      const res = await fetch(url, { headers: UA });
      if (!res.ok) throw new Error(String(res.status));
      json = await res.json();
    } catch (e) {
      console.warn(`wikidata unreachable (${String(e)}): keeping the previous file's Wikidata names`);
      return null;
    }
    for (const [qid, ent] of Object.entries(json.entities ?? {})) {
      const names = [...Object.values(ent.labels ?? {}).map(l => l.value), ...Object.values(ent.aliases ?? {}).flat().map(a => a.value)];
      out.set(qid, names);
    }
  }
  return out;
}

async function main() {
  const landmarks = JSON.parse(fs.readFileSync(LANDMARKS, 'utf8')) as Landmark[];
  const withQid = landmarks.filter(l => l.wikidata);
  const qids = new Set(withQid.map(l => l.wikidata as string));
  const prev: AliasFile | null = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : null;
  const osm = await osmNamesByQid(qids);
  const wd = await wikidataNames([...qids].sort());
  const wdByQid: Record<string, string[]> = wd ? Object.fromEntries([...wd].sort(([a], [b]) => a.localeCompare(b))) : (prev?.wikidata ?? {});
  const aliases: Record<string, string[]> = {};
  for (const l of [...withQid].sort((a, b) => a.id.localeCompare(b.id))) {
    const q = l.wikidata as string;
    const list = mergeAliasLists(l.name, [...(osm.get(q) ?? []), ...(wdByQid[q] ?? [])]);
    if (list.length) aliases[l.id] = list;
  }
  const file: AliasFile = {
    generated: new Date().toISOString().slice(0, 10),
    sources: {
      osm: `Overpass nwr[wikidata] in ${BBOX}: ${OSM_KEYS.join(', ')} (ODbL)`,
      wikidata: wd ? 'wbgetentities labels+aliases nl,en (CC0)' : `not reachable on this run; kept from ${prev?.generated ?? 'nothing'}`,
    },
    aliases,
    wikidata: wdByQid,
  };
  const text = `${JSON.stringify(file, null, 1)}\n`;
  if (process.argv.includes('--check')) {
    const same = prev && JSON.stringify(prev.aliases) === JSON.stringify(aliases);
    console.log(same ? 'search aliases up to date' : 'search aliases differ from the sources');
    if (!same) process.exitCode = 1;
    return;
  }
  fs.writeFileSync(OUT, text);
  console.log(`wrote ${path.relative(ROOT, OUT)}: ${Object.keys(aliases).length} of ${withQid.length} landmarks with aliases (OSM ${osm.size} items, Wikidata ${wd ? wd.size : 'kept'})`);
}

await main();
