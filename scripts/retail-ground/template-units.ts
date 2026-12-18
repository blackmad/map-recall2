/**
 * Ground-floor units (lane shop-host-fit, R1 "one owner per ground floor"; src/canalRecall/groundFloor/units.ts says why).
 *
 *   node --import tsx scripts/retail-ground/template-units.ts [--staleness=<staleness.json>] [--base=published|staged]
 *     [--extra=<osm node id,...>]  (a review run; data/retail-ground/unit-extras.json holds the kept ones)
 *
 * The template extract keeps one row per pand, so every other business on it is lost (Maracuyá and Dolores del Dia on
 * corner pand 0363100012092757, note e5e8bbab; Johnny at the Spot on 154391, note 8d5fcc65). This step takes the
 * shop-tenant-data lane's `unseated` list (data/retail-ground/staleness.json: open, named, within 12 m of a row, but on
 * a pand whose row went to someone else) and multi-tenant.ts's list (data/retail-ground/multi-tenant.json), puts each business on its nearest templated pand within 12 m and on that
 * pand's nearest street-facing wall, and splits each wall among its tenants (splitFrontage, the pand's own row first).
 * Writes `units` (pand -> [[template index, lng0, lat0, lng1, lat1, word], ...], the pand's own row included, its
 * piece of wall) into the staged extract data/retail-ground/shop-templates.json; `--base=published` first copies the
 * published extract to the stage (the stage can be older than the published one). Never publishes: build-templates.ts
 * --publish (the integrator's) does. The mesher draws a front per unit by default (`shopHost`; `?shopHost=0` off).
 */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ringEdges } from '../../src/canalRecall/retailHosting.ts';
import { RETAIL_TEMPLATES, TEMPLATE_LOOKS, signWord, templateForTags, type RetailTemplate } from '../../src/canalRecall/retailTemplates.ts';
import { sameName } from '../../src/canalRecall/retailSources.ts';
import { splitFrontage, UNIT } from '../../src/canalRecall/groundFloor/units.ts';
import { facing, lngLatOf, local, near, type Building } from './city.ts';
import { fsqStretch } from '../../src/canalRecall/retailFsqUnits.ts';
import { clampStretch, maxFrontageM } from '../../src/canalRecall/shopExtent.ts';

export const STAGING = 'data/retail-ground/shop-templates.json', PUBLISHED = 'public/data/extracts/amsterdam/shop-templates.json';
export const REACH_M = 12;
/** Businesses named in ride notes that the unseated list misses (note id and check date per node). */
export const EXTRAS = 'data/retail-ground/unit-extras.json';
/** Multi-tenant pands (multi-tenant.ts). */
export const MULTI_FILE = 'data/retail-ground/multi-tenant.json';
/** `pand` pins the business to that pand (an FSQ add hosted by its own address); `fsq` marks a lowest-precedence
 *  tenant (lane fsq-units-20261212): seated only on a street wall no other unit uses, at most FSQ_UNIT_MAX_M wide. */
export type Unseated = { id: string; name: string; at: [number, number]; t: string; pand?: string; fsq?: true };
export type TemplatesIn = { templates: string[]; buildings: Record<string, [number, number, number, string?, (0 | 1)?, unknown?]>; spans?: Record<string, unknown> };
export type UnitRow = [number, number, number, number, number, string];
export type Seat = { pand: string; id: string; name: string; wallM: number; s0: number; s1: number };

type Edge = ReturnType<typeof ringEdges>[number];
const segDist = (x: number, y: number, e: Edge) => {
  const dx = e.x1 - e.x0, dy = e.y1 - e.y0, L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - e.x0) * dx + (y - e.y0) * dy) / L2));
  return { d: Math.hypot(x - (e.x0 + t * dx), y - (e.y0 + t * dy)), s: t * Math.sqrt(L2) };
};
const inside = (x: number, y: number, ring: [number, number][]) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const keyOf = (b: Building) => (b.id.startsWith('NL.') ? b.id : `NL.IMBAG.Pand.${b.id}`);
const wordFor = (t: string, name: string) => (TEMPLATE_LOOKS[t as RetailTemplate]?.word === 'name' ? signWord(name) ?? '' : '');

/** Seat the unseated businesses on per-unit fronts; `units` for the extract plus the counts and the seat list. */
export function templateUnits(unseated: readonly Unseated[], tpl: TemplatesIn) {
  type Tenant = { key: string; name: string; t: number; word: string; x: number; y: number; own: boolean; fsq?: true };
  const pands = new Map<string, { b: Building; tenants: Tenant[] }>();
  const skipped: Record<string, number> = {};
  const bump = (r: string) => { skipped[r] = (skipped[r] ?? 0) + 1; };
  for (const u of unseated) {
    const t = RETAIL_TEMPLATES.indexOf(u.t as RetailTemplate);
    if (t < 0 || tpl.templates[t] !== u.t) { bump('kind no template draws'); continue; }
    const [x, y] = local(u.at[0], u.at[1]);
    let best: { b: Building; d: number } | null = null;
    for (const b of near(x, y)) {
      if (!tpl.buildings[keyOf(b)] || (u.pand && keyOf(b) !== u.pand)) continue;
      const d = inside(x, y, b.ring) ? 0 : Math.min(...ringEdges(b.ring).map(e => segDist(x, y, e).d));
      if (d <= REACH_M && (!best || d < best.d)) best = { b, d };
    }
    if (!best) { bump('no templated pand within 12 m'); continue; }
    const k = keyOf(best.b), row = tpl.buildings[k];
    if (tpl.spans?.[k]) { bump('pand is in a span'); continue; }
    if (row[5]) { bump('red-light row'); continue; }
    let p = pands.get(k);
    if (!p) { const [rx, ry] = local(row[1], row[2]); pands.set(k, p = { b: best.b, tenants: [{ key: `row:${k}`, name: row[3] ?? '', t: row[0], word: row[3] ?? '', x: rx, y: ry, own: true }] }); }
    p.tenants.push({ key: u.id, name: u.name, t, word: wordFor(u.t, u.name), x, y, own: false, ...(u.fsq ? { fsq: true as const } : {}) });
  }
  const units: Record<string, UnitRow[]> = {}, seats: Seat[] = [], fsqUnits: Record<string, number[]> = {};
  let crowded = 0, noStreetWall = 0, fsqSeated = 0;
  for (const [k, p] of pands) {
    const walls = ringEdges(p.b.ring).filter(e => e.len >= UNIT.minM && facing(p.b, e));
    if (!walls.length) { noStreetWall += p.tenants.length - 1; continue; }
    const byWall = new Map<Edge, Tenant[]>();
    for (const t of p.tenants) {
      const w = walls.map(e => ({ e, ...segDist(t.x, t.y, e) })).sort((a, b) => a.d - b.d)[0].e;
      let list = byWall.get(w); if (!list) byWall.set(w, list = []);
      if (t.own) list.unshift(t); else list.push(t);
    }
    // Lane fsq-units-20261212: an FSQ tenant never shares a wall with another business's unit (that would move the
    // other's stretch); FSQ tenants alone on a wall split it among themselves.
    for (const [e, list] of byWall) if (list.some(t => t.fsq) && list.some(t => !t.fsq)) {
      for (const t of list.filter(t => t.fsq)) bump('fsq: its wall holds another unit');
      const keep = list.filter(t => !t.fsq); if (keep.length) byWall.set(e, keep); else byWall.delete(e);
    }
    const rows: UnitRow[] = [], fsqRows: number[] = [];
    for (const [e, list] of byWall) {
      const split = splitFrontage(e.len, list.map(t => ({ key: t.key, s: segDist(t.x, t.y, e).s })));
      for (const u of split) {
        const t = list.find(x => x.key === u.key)!, ux = (e.x1 - e.x0) / e.len, uy = (e.y1 - e.y0) / e.len;
        const pos = segDist(t.x, t.y, e).s;
        const capM = maxFrontageM(tpl.templates[t.t] ?? '');
        const [s0, s1] = t.fsq ? fsqStretch(u.s0, u.s1, pos) : clampStretch(u.s0, u.s1, pos, capM);
        const a = lngLatOf(e.x0 + ux * s0, e.y0 + uy * s0), b = lngLatOf(e.x0 + ux * s1, e.y0 + uy * s1);
        if (t.fsq) { fsqRows.push(rows.length); fsqSeated++; }
        rows.push([t.t, +a[0].toFixed(7), +a[1].toFixed(7), +b[0].toFixed(7), +b[1].toFixed(7), t.word]);
        if (!t.own) seats.push({ pand: k, id: t.key, name: t.name, wallM: +e.len.toFixed(1), s0: +s0.toFixed(1), s1: +s1.toFixed(1) });
      }
      crowded += list.filter(t => !t.own && !split.some(u => u.key === t.key)).length;
    }
    // Only pands where a second business got a unit: a pand with its own row alone keeps today's front.
    if (rows.length > 1 && seats.some(s => s.pand === k)) { units[k] = rows; if (fsqRows.length) fsqUnits[k] = fsqRows; }
  }
  const stats = { unseated: unseated.length, seated: seats.length, pands: Object.keys(units).length, crowded, noStreetWall, skipped, minUnitM: UNIT.minM, fsqSeated, fsqPands: Object.keys(fsqUnits).length };
  const sorted = <T>(m: Record<string, T>) => Object.fromEntries(Object.entries(m).sort((a, b) => (a[0] < b[0] ? -1 : 1)));
  return { units: sorted(units), fsqUnits: sorted(fsqUnits), seats, stats };
}

/** OSM nodes by id from the Overpass cache, as unseated entries (a review run's hand list). */
export function extraNodes(ids: readonly number[]): Unseated[] {
  if (!ids.length) return [];
  const osm = (JSON.parse(fs.readFileSync('.cache/retail-ground/overpass.json', 'utf8')) as { elements: Array<{ id: number; lat: number; lon: number; tags?: Record<string, string> }> }).elements;
  return ids.flatMap(id => { const n = osm.find(e => e.id === id), t = n && templateForTags(n.tags ?? {}); return n && t ? [{ id: `node/${id}`, name: n.tags?.name ?? '', at: [n.lon, n.lat] as [number, number], t }] : []; });
}

/** Write `units` into the staged extract (replacing any old ones). */
export function patchUnits(opts: { staleness?: string; base?: 'published' | 'staged'; extra?: number[]; /** FSQ adds on a held pand at another address unit (build-templates.ts). */ fsq?: Unseated[] } = {}) {
  const file = opts.staleness ?? 'data/retail-ground/staleness.json';
  if (!fs.existsSync(file)) { console.log(`template units: no ${file}, skipped`); return null; }
  const unseated = (JSON.parse(fs.readFileSync(file, 'utf8')) as { unseated?: Unseated[] }).unseated ?? [];
  // The multi-tenant list (multi-tenant.ts): businesses OSM, Foursquare or the horeca register put along a long street
  // wall whose row names one tenant. The row's own business is not seated twice.
  if (fs.existsSync(MULTI_FILE)) {
    const ext = JSON.parse(fs.readFileSync(opts.base === 'published' ? PUBLISHED : STAGING, 'utf8')) as TemplatesIn;
    const word = (n: string) => signWord(n) ?? '';
    for (const p of (JSON.parse(fs.readFileSync(MULTI_FILE, 'utf8')) as { pands: Array<{ pand: string; row: string; businesses: Array<{ id: string; name: string; t: string; at: [number, number] }> }> }).pands) {
      const rowWord = String(ext.buildings[p.pand]?.[3] ?? p.row);
      for (const b of p.businesses) {
        const id = b.id.replace(/^osm:/, '');
        if (word(b.name) === rowWord || sameName(rowWord, b.name) || unseated.some(u => u.id === id || (word(u.name) === word(b.name) && Math.hypot((u.at[0] - b.at[0]) * 68_000, (u.at[1] - b.at[1]) * 111_000) <= 25))) continue;
        unseated.push({ id, name: b.name, at: b.at, t: b.t });
      }
    }
  }
  const listed = fs.existsSync(EXTRAS) ? (JSON.parse(fs.readFileSync(EXTRAS, 'utf8')) as { nodes: Array<{ id: number }> }).nodes.map(n => n.id) : [];
  const have = new Set(unseated.map(u => u.id));
  unseated.push(...extraNodes([...new Set([...listed, ...(opts.extra ?? [])])]).filter(u => !have.has(u.id)));
  // Lane fsq-units-20261212: last, so every other tenant is placed as before; one the lists above already hold (by id,
  // or the same sign word within 25 m) is not seated twice.
  for (const f of opts.fsq ?? []) if (!unseated.some(u => u.id === f.id || u.id === f.id.replace(/^fsq:/, '') || (sameName(u.name, f.name) && Math.hypot((u.at[0] - f.at[0]) * 68_000, (u.at[1] - f.at[1]) * 111_000) <= 25))) unseated.push(f);
  if (opts.base === 'published') fs.copyFileSync(PUBLISHED, STAGING);
  const staged = JSON.parse(fs.readFileSync(STAGING, 'utf8')) as TemplatesIn & Record<string, unknown>;
  delete staged.units; delete staged.fsqUnits;
  const r = templateUnits(unseated, staged);
  if (Object.keys(r.units).length) staged.units = r.units;
  // The units each pand owes to FSQ (indices into units[pand]); `?retailFsq=0` draws the pand without them.
  if (Object.keys(r.fsqUnits).length) staged.fsqUnits = r.fsqUnits;
  fs.writeFileSync(STAGING, JSON.stringify(staged));
  console.log(`template units: ${JSON.stringify(r.stats)} -> ${STAGING} units`);
  return r;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  patchUnits({ staleness: arg('staleness'), base: arg('base') === 'published' ? 'published' : 'staged', extra: (arg('extra') ?? '').split(',').filter(Boolean).map(Number) });
}
