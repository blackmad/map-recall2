// The OpenStreetMap outlines the tiles draw in place of a register building (tier 2): those without a height take a
// measured one, lock walls and loose columns go, and a piece of a building looks like that building.
// The rule and its reasons: src/canalRecall/osmPieces.ts. What was decided is kept in scripts/data/osm-pieces.json,
// so the tiles can be put right offline after a rebuild (docs/buildings-pipeline.md has the order).
//
//   node --import tsx scripts/settle-osm-pieces.ts --survey   ask OpenStreetMap, AHN and the register again (5 minutes)
//   node --import tsx scripts/settle-osm-pieces.ts            check the tiles; exit 1 if one is off the list
//   node --import tsx scripts/settle-osm-pieces.ts --write    put the list into building-tiles and bag-tiles
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import type { MultiPolygon } from 'polygon-clipping';
import { multiPolygonAreaM2 } from '../src/canalRecall/buildingPassages';
import { AHN4_FLIGHT_YEAR, builtYear } from '../src/canalRecall/guessedHeights';
import { osmHeightGuessed } from '../src/canalRecall/bagGaps';
import { pointInRing, type Ring } from '../src/canalRecall/landmarks/osmUnderModels';
import { CARRIES_WITHIN_M, COLUMN_M2, STOREYS_MIN_M2, isPieceOf, settlePiece, type PieceFix } from '../src/canalRecall/osmPieces';
import { ahnForRings, bagPandUnder } from './lib/ahnFootprint';

const ROOT = path.resolve(import.meta.dirname, '..'), EXTRACT = path.join(ROOT, 'public/data/extracts/amsterdam');
const LIST = path.join(ROOT, 'scripts/data/osm-pieces.json'), DIRS = ['building-tiles', 'bag-tiles'] as const;
const has = (name: string) => process.argv.includes(`--${name}`);
/** What the tiles say of an outline: a fix, whose piece it is, that building's stated colour. */
type Row = Partial<Extract<PieceFix, { height: number }>> & { drop?: string; pieceOf?: string; colour?: string };
type List = { asOf: string; source: string; outlines: Record<string, Row> };
type Feature = { properties: Record<string, unknown>; geometry: { type: string; coordinates: any } };
type Collection = { features: Feature[] };

const tileFiles = (dir: string) => (fs.readdirSync(path.join(EXTRACT, dir, '14'), { recursive: true }) as string[]).filter(f => f.endsWith('.geojson.gz')).sort().map(f => path.join(EXTRACT, dir, '14', f));
const readTile = (f: string) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString('utf8')) as Collection;
const shapeOf = (g: Feature['geometry']): MultiPolygon => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
async function inLanes<T>(items: readonly T[], lanes: number, job: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  await Promise.all(Array.from({ length: lanes }, async () => { while (next < items.length) await job(items[next++]); }));
}

const KX = 111320 * Math.cos(52.36 * Math.PI / 180), KY = 111320;
interface Outline { id: string; f: Feature; rings: [number, number][][]; m2: number; box: [number, number, number, number]; mid: [number, number] }
function outlineOf(f: Feature): Outline {
  const shape = shapeOf(f.geometry), rings = shape.map(p => p[0].map(([x, y]) => [x * KX, y * KY] as [number, number]));
  const xs = rings.flat().map(p => p[0]), ys = rings.flat().map(p => p[1]);
  const box: Outline['box'] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  return { id: String(f.properties.id), f, rings, m2: multiPolygonAreaM2(shape), box, mid: [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2] };
}
const toSegment = (p: readonly number[], a: readonly number[], b: readonly number[]) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
};
const cornerGap = (a: Outline, b: Outline) => { let best = Infinity; for (const r of a.rings) for (const p of r) for (const s of b.rings) for (let k = 1; k < s.length; k++) best = Math.min(best, toSegment(p, s[k - 1], s[k])); return best; };
const holds = (o: Outline, p: readonly [number, number]) => o.rings.some(r => pointInRing(p, r as unknown as Ring));
/** Metres between two outlines; 0 when one's corner or middle lies in the other. */
const gap = (a: Outline, b: Outline) => holds(b, a.mid) ? 0 : Math.min(cornerGap(a, b), cornerGap(b, a));

async function osmTags(ids: string[]): Promise<Map<string, Record<string, unknown>>> {
  const out = new Map<string, Record<string, unknown>>(), batches: { kind: 'way' | 'relation'; ids: string[] }[] = [];
  for (const kind of ['way', 'relation'] as const) { const own = ids.filter(i => i[0] === kind[0]); for (let i = 0; i < own.length; i += 300) batches.push({ kind, ids: own.slice(i, i + 300) }); }
  await inLanes(batches, 2, async b => {
    for (let attempt = 1; ; attempt++) {
      const r = await fetch(`https://api.openstreetmap.org/api/0.6/${b.kind}s.json?${b.kind}s=${b.ids.map(i => i.slice(1)).join(',')}`, { headers: { 'user-agent': 'map-check' }, signal: AbortSignal.timeout(90_000) }).catch(() => null);
      if (r?.ok) { for (const e of ((await r.json()) as { elements: { id: number; tags?: Record<string, unknown> }[] }).elements) out.set(`${b.kind[0]}${e.id}`, e.tags ?? {}); return; }
      if (attempt >= 5) throw new Error(`OpenStreetMap: ${r?.status ?? 'no answer'}`);
      await new Promise(done => setTimeout(done, 3000 * attempt));
    }
  });
  return out;
}

/** 3DBAG's 70th percentile roof over its ground; null when it has no model of the building (a permit, a site). */
async function bag3dHeight(ref: string): Promise<number | null> {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const r = await fetch(`https://api.3dbag.nl/collections/pand/items/NL.IMBAG.Pand.${ref}`, { headers: { 'user-agent': 'map-check' }, signal: AbortSignal.timeout(30_000) }).catch(() => null);
    if (r?.status === 404) return null;
    const body = r?.ok ? await r.json().catch(() => null) as { feature?: { CityObjects: Record<string, { attributes?: Record<string, number> }> } } | null : null;
    if (body?.feature) { const a = Object.values(body.feature.CityObjects).find(c => c.attributes?.b3_h_dak_70p !== undefined)?.attributes; return a ? a.b3_h_dak_70p - a.b3_h_maaiveld : null; }
    await new Promise(done => setTimeout(done, 1500 * attempt));
  }
  console.log(`3DBAG did not answer for ${ref}`);
  return null;
}

async function survey(): Promise<void> {
  const all = new Map<string, Outline>(), cells = new Map<string, Outline[]>(), CELL = 60;
  for (const f of tileFiles('building-tiles')) for (const x of readTile(f).features) {
    const o = outlineOf(x);
    if (all.has(o.id)) continue;
    all.set(o.id, o);
    for (let cx = Math.floor(o.box[0] / CELL); cx <= Math.floor(o.box[2] / CELL); cx++) for (let cy = Math.floor(o.box[1] / CELL); cy <= Math.floor(o.box[3] / CELL); cy++) cells.set(`${cx},${cy}`, [...(cells.get(`${cx},${cy}`) ?? []), o]);
  }
  const near = (o: Outline, pad: number) => {
    const found = new Set<Outline>();
    for (let cx = Math.floor((o.box[0] - pad) / CELL); cx <= Math.floor((o.box[2] + pad) / CELL); cx++) for (let cy = Math.floor((o.box[1] - pad) / CELL); cy <= Math.floor((o.box[3] + pad) / CELL); cy++)
      for (const n of cells.get(`${cx},${cy}`) ?? []) if (n !== o && n.box[0] <= o.box[2] + pad && n.box[2] >= o.box[0] - pad && n.box[1] <= o.box[3] + pad && n.box[3] >= o.box[1] - pad) found.add(n);
    return [...found];
  };
  const old = fs.existsSync(LIST) ? (JSON.parse(fs.readFileSync(LIST, 'utf8')) as List).outlines : {};
  const mapped = [...all.values()].filter(o => /^[wr]\d/.test(o.id) && o.f.properties.tier === 2), tags = await osmTags(mapped.map(o => o.id));
  const refOf = (o: Outline) => { const t = tags.get(o.id)?.['ref:bag']; return /^NL\.IMBAG\.Pand\.(\d+)$/.exec(o.id)?.[1] ?? (t ? String(t).padStart(16, '0') : null); };
  const outlines: Record<string, Row> = {}, tally: Record<string, number> = {}, kept: string[] = [];
  // Largest first: a piece takes the height its building was just given.
  const settledTop = (o: Outline) => outlines[o.id]?.height ?? Number(o.f.properties.height);
  const todo = mapped.filter(o => tags.has(o.id)).sort((a, b) => b.m2 - a.m2), hosts = new Map<string, Outline>(), facts = new Map<string, { ahn4: Awaited<ReturnType<typeof ahnForRings>>; built: number; bag3d: number | null }>();
  const guessed = (o: Outline) => osmHeightGuessed(tags.get(o.id)!) && (o.f.properties.height === 9 || !!old[o.id]?.height);
  // Storeys but no height, on the street, alone on its plot: 3 m a storey is checked against the laser.
  const byStoreys = new Map<string, number>();
  for (const o of todo) {
    const t = tags.get(o.id)!, n = Number(t['building:levels']);
    if (!(n > 0) || (t.height !== undefined && t.height !== '') || o.m2 < STOREYS_MIN_M2 || Number(o.f.properties.minHeight) > 0 || /roof/.test(`${t.building} ${t['building:part']}`)) continue;
    if (!old[o.id]?.height && Math.abs(Number(o.f.properties.height) - 3 * n) > 0.6) continue;
    const by = near(o, 0);
    if (by.some(b => b.m2 >= o.m2 && holds(b, o.mid)) || by.filter(b => b.m2 < o.m2 && holds(o, b.mid)).reduce((sum, b) => sum + b.m2, 0) > 0.08 * o.m2) continue;
    byStoreys.set(o.id, 3 * n);
  }
  await inLanes(todo.filter(o => guessed(o) || byStoreys.has(o.id)), 8, async o => {
    const t = tags.get(o.id)!, rings = shapeOf(o.f.geometry).map(p => p[0]) as unknown as Ring[];
    const ahn4 = o.m2 < COLUMN_M2 ? null : await ahnForRings(rings);
    const bag = !Number.isFinite(Number.parseInt(String(t.start_date ?? ''), 10)) && !(ahn4 && ahn4.height >= 2) && o.m2 >= COLUMN_M2 ? await bagPandUnder(rings) : null;
    const built = builtYear(t, bag), ref = refOf(o);
    facts.set(o.id, { ahn4, built, bag3d: built >= AHN4_FLIGHT_YEAR && ref && o.m2 >= COLUMN_M2 ? await bag3dHeight(ref) : null });
  });
  for (const o of todo) {
    const t = tags.get(o.id)!, by = near(o, CARRIES_WITHIN_M), touching = by.filter(n => n.m2 > o.m2 && isPieceOf(t, o.m2, refOf(n), n.m2) && gap(o, n) < 0.3).sort((a, b) => b.m2 - a.m2);
    const host = touching[0];
    if (host) hosts.set(o.id, host);
    const row: Row = {};
    if (guessed(o) || byStoreys.has(o.id) || t.building === 'lock_wall') {
      const raised = o.m2 < COLUMN_M2 ? by.filter(n => Number(n.f.properties.minHeight) >= 2 && gap(o, n) <= CARRIES_WITHIN_M).map(n => Number(n.f.properties.minHeight)) : [];
      const over = o.m2 < COLUMN_M2 ? by.filter(n => Number(n.f.properties.minHeight) >= 2 && holds(n, o.mid)).map(n => Number(n.f.properties.minHeight)) : [];
      const inside = o.m2 < COLUMN_M2 ? 0 : by.filter(n => n.m2 < o.m2 && holds(o, n.mid)).reduce((s, n) => s + n.m2, 0) / o.m2;
      const fix = settlePiece({ tags: t, areaM2: o.m2, built: facts.get(o.id)?.built ?? Number.NaN, ahn4: facts.get(o.id)?.ahn4 ?? null, bag3d: facts.get(o.id)?.bag3d ?? null, host: host ? { id: host.id, height: settledTop(host) } : null, storeysM: byStoreys.get(o.id) ?? null, overM: over.length ? Math.min(...over) : null, raisedM: raised.length ? Math.min(...raised) : null, partsShare: inside });
      if (fix) Object.assign(row, fix);
      const kind = byStoreys.has(o.id) ? (fix ? 'storeys too low' : 'storeys fit') : !fix ? 'kept at 9 m' : 'drop' in fix ? fix.drop : `${fix.heightSource}${fix.minHeight ? ', raised' : ''}`;
      tally[kind] = (tally[kind] ?? 0) + 1;
      if (!fix && o.m2 >= 40 && !byStoreys.has(o.id)) kept.push(`${o.id} ${Math.round(o.m2)} m2 ${t.building ?? t['building:part']} ${t.start_date ?? ''} parts ${inside.toFixed(1)}`);
    }
    if (host && !row.drop && (!o.f.properties.colour || old[o.id]?.colour)) {
      row.pieceOf = outlines[host.id]?.pieceOf ?? host.id;
      const colour = all.get(row.pieceOf)?.f.properties.colour;
      if (colour) row.colour = String(colour);
      tally['piece of its building'] = (tally['piece of its building'] ?? 0) + 1;
    }
    if (Object.keys(row).length) outlines[o.id] = row;
  }
  // What an earlier survey took out is no longer in the tiles to be found again.
  for (const [id, row] of Object.entries(old)) if (row.drop && !all.has(id)) outlines[id] = row;
  const rows = Object.entries(outlines).sort(([a], [b]) => a.localeCompare(b));
  fs.writeFileSync(LIST, `{"asOf":"${new Date().toISOString().slice(0, 10)}","source":"OpenStreetMap contributors (ODbL); AHN4 surface heights, PDOK (CC0); BAG, PDOK (public domain)","outlines":{\n${rows.map(([id, r]) => `${JSON.stringify(id)}:${JSON.stringify(r)}`).join(',\n')}\n}}\n`);
  console.log(`${mapped.length} mapped outlines, ${facts.size} judged: ${JSON.stringify(tally)}`);
  for (const k of kept) console.log(`  kept at 9 m: ${k}`);
}

if (has('survey')) await survey();
else {
  const { outlines } = JSON.parse(fs.readFileSync(LIST, 'utf8')) as List;
  let left = 0;
  for (const dir of DIRS) {
    let gone = 0, set = 0;
    for (const f of tileFiles(dir)) {
      const fc = readTile(f), keep = fc.features.filter(x => !outlines[String(x.properties.id)]?.drop);
      let dirty = keep.length !== fc.features.length;
      gone += fc.features.length - keep.length;
      for (const x of keep) {
        const row = outlines[String(x.properties.id)];
        if (!row) continue;
        const { eaves, ridge, ...common } = row, want: Record<string, unknown> = dir === 'bag-tiles' ? { ...common, ...(row.height ? { eaves, ridge } : {}) } : common;
        if (Object.entries(want).every(([k, v]) => x.properties[k] === v)) continue;
        Object.assign(x.properties, want); set++; dirty = true;
      }
      if (dirty && has('write')) fs.writeFileSync(f, zlib.gzipSync(`${JSON.stringify({ ...fc, features: keep })}\n`));
    }
    if (gone && has('write')) {
      const index = path.join(EXTRACT, dir, 'index-z14.json');
      fs.writeFileSync(index, fs.readFileSync(index, 'utf8').replace(/"features": (\d+),/, (_, n) => `"features": ${Number(n) - gone},`));
    }
    console.log(`${dir}: ${gone} outlines that are no building, ${set} off the list${has('write') ? ', put right' : ''}`);
    left += gone + set;
  }
  if (left && !has('write')) { console.log('FAIL run node --import tsx scripts/settle-osm-pieces.ts --write, then compile the world'); process.exitCode = 1; }
}
