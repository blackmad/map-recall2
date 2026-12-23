/**
 * Review the walk-the-bike links against today's access tags (TODO "ways with no access tag at all are treated as
 * walkable and need a review pass"). The v2 links came from an extract whose `access`, `foot` and `indoor` tags were
 * trimmed, so a garden behind a ticket desk looked like a park. This reads the tags of every way in the links from
 * openstreetmap.org, takes the closed ways out, and drops a link whose bridge is closed.
 *
 *   node --import tsx scripts/routing/review-walk-access.ts [--write]
 *
 * --write rewrites the published extract and its staged copy and `walk-access-review.json` (the closed ways and why),
 * which walkAccessReview.test.ts holds the extract against. Run it again after the links are rebuilt.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { closedToPeople } from '../../src/canalRecall/routing/walkBridgeLinks.ts';
import { withoutClosedWays, type ClosedWay } from '../../src/canalRecall/routing/walkAccessReview.ts';
import { WALK_BRIDGES_EXTRACT, type LatLon, type WalkBridgeExtract } from '../../src/canalRecall/routing/walkBridges.ts';

const BASE = 'public/data/extracts/amsterdam', OUT = 'scripts/routing/walk-access-review.json';
const API = 'https://api.openstreetmap.org/api/0.6';
type Element = { id: number; lat?: number; lon?: number; nodes?: number[]; tags?: Record<string, string>; visible?: boolean };
const chunks = <T>(list: T[], n: number): T[][] => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, (i + 1) * n));
const load = async (kind: 'ways' | 'nodes', ids: number[]): Promise<Element[]> => {
  const out: Element[] = [];
  for (const part of chunks(ids, 200)) {
    const r = await fetch(`${API}/${kind}.json?${kind}=${part.join(',')}`, { headers: { 'User-Agent': 'path-access-review/1.0' } });
    if (!r.ok) throw new Error(`${kind}: ${r.status}`);
    out.push(...(await r.json() as { elements: Element[] }).elements);
  }
  return out;
};

const file = `${BASE}/${WALK_BRIDGES_EXTRACT}`, extract = JSON.parse(readFileSync(file, 'utf8')) as WalkBridgeExtract;
const ids = [...new Set(extract.links.flatMap(l => [...l.bridges, ...l.approaches]))].map(id => Number(id.slice(1)));
const shut = (await load('ways', ids)).filter(w => w.tags && closedToPeople(w.tags));
const at = new Map((await load('nodes', [...new Set(shut.flatMap(w => w.nodes ?? []))])).map(n => [n.id, [n.lat, n.lon] as LatLon]));
const closed: ClosedWay[] = shut.map(w => ({ id: `w${w.id}`, why: ['access', 'foot'].filter(k => w.tags![k]).map(k => `${k}=${w.tags![k]}`).join(' '), line: (w.nodes ?? []).flatMap(n => at.get(n) ?? []) }));
const { links, dropped, trimmed } = withoutClosedWays(extract.links, closed);
console.log(`${ids.length} ways read, ${closed.length} closed to the public; ${dropped.length} links dropped (${dropped.map(l => `${l.id} ${l.lengthMetres} m`).join(', ')}), ${trimmed.length} trimmed (${trimmed.join(', ')}); ${links.length} left`);
if (process.argv.includes('--write')) {
  const text = `${JSON.stringify({ ...extract, links })}\n`;
  writeFileSync(file, text); writeFileSync(`${BASE}/staging/walk-bridges-v1/${WALK_BRIDGES_EXTRACT}`, text);
  const old = JSON.parse(readFileSync(OUT, 'utf8').trim() || '{}') as { closed?: Record<string, string> };
  writeFileSync(OUT, `${JSON.stringify({ source: 'openstreetmap.org way tags', reviewed: new Date().toISOString().slice(0, 10), ways: ids.length, closed: { ...old.closed, ...Object.fromEntries(closed.map(c => [c.id, c.why])) } }, null, 1)}\n`);
}
