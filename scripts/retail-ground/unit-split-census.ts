// Lane shop-host-fit: how many "unseated" businesses (data/retail-ground/staleness.json `unseated`: open, named,
// within 12 m of a template row, but on a pand whose single row went to someone else) a per-unit split of the
// ground floor would seat. Each business goes to the nearest templated pand within 12 m, onto that pand's nearest
// street-facing wall; every wall is split among its tenants by groundFloor/units.ts splitFrontage, the pand's own row
// first. Read-only: prints counts and writes the seat list to --out (default: stdout only).
//   node --import tsx scripts/retail-ground/unit-split-census.ts --staleness=<staleness.json> [--out=seats.json]
//     [--extra=<osm node id,...>]  (businesses the staleness list does not carry, e.g. Maracuyá 1687467626, note e5e8bbab)
import fs from 'node:fs';
import { ringEdges } from '../../src/canalRecall/retailHosting.ts';
import { splitFrontage, UNIT } from '../../src/canalRecall/groundFloor/units.ts';
import { facing, local, near, type Building } from './city.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const stale = JSON.parse(fs.readFileSync(arg('staleness') ?? 'data/retail-ground/staleness.json', 'utf8')) as { unseated: Array<{ id: string; name: string; at: [number, number]; t: string }> };
const tpl = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8')) as { buildings: Record<string, [number, number, number, string, number?]>; spans: Record<string, unknown> };
const REACH_M = 12;
const extra = (arg('extra') ?? '').split(',').filter(Boolean).map(Number);
if (extra.length) {
  const osm = (JSON.parse(fs.readFileSync('.cache/retail-ground/overpass.json', 'utf8')) as { elements: Array<{ id: number; lat: number; lon: number; tags?: Record<string, string> }> }).elements;
  for (const id of extra) { const n = osm.find(e => e.id === id); if (n) stale.unseated.push({ id: `node/${id}`, name: n.tags?.name ?? '', at: [n.lon, n.lat], t: n.tags?.amenity ?? n.tags?.shop ?? '' }); }
}

type Edge = ReturnType<typeof ringEdges>[number];
const segDist = (x: number, y: number, e: Edge) => {
  const dx = e.x1 - e.x0, dy = e.y1 - e.y0, L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - e.x0) * dx + (y - e.y0) * dy) / L2));
  return { d: Math.hypot(x - (e.x0 + t * dx), y - (e.y0 + t * dy)), s: t * Math.sqrt(L2) };
};
const inside = (x: number, y: number, ring: [number, number][]) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const keyOf = (b: Building) => (b.id.startsWith('NL.') ? b.id : `NL.IMBAG.Pand.${b.id}`);

type Tenant = { key: string; name: string; x: number; y: number; own: boolean };
const pands = new Map<string, { b: Building; tenants: Tenant[] }>();
const reasons: Record<string, number> = {};
const bump = (r: string) => { reasons[r] = (reasons[r] ?? 0) + 1; };
for (const u of stale.unseated) {
  const [x, y] = local(u.at[0], u.at[1]);
  let best: { b: Building; d: number } | null = null;
  for (const b of near(x, y)) {
    if (!tpl.buildings[keyOf(b)]) continue;
    const d = inside(x, y, b.ring) ? 0 : Math.min(...ringEdges(b.ring).map(e => segDist(x, y, e).d));
    if (d <= REACH_M && (!best || d < best.d)) best = { b, d };
  }
  if (!best) { bump('no templated pand within 12 m'); continue; }
  const k = keyOf(best.b);
  if (tpl.spans[k]) { bump('pand is in a span (one business over several pands)'); continue; }
  let p = pands.get(k);
  if (!p) { const row = tpl.buildings[k], [rx, ry] = local(row[1], row[2]); pands.set(k, p = { b: best.b, tenants: [{ key: `row:${k}`, name: row[3] || '(row)', x: rx, y: ry, own: true }] }); }
  p.tenants.push({ key: u.id, name: u.name, x, y, own: false });
}

const seats: Array<{ pand: string; id: string; name: string; wallM: number; s0: number; s1: number }> = [];
let crowded = 0, noWall = 0, pandsSplit = 0;
for (const [k, p] of pands) {
  const walls = ringEdges(p.b.ring).filter(e => e.len >= UNIT.minM && facing(p.b, e));
  if (!walls.length) { noWall += p.tenants.length - 1; continue; }
  const byWall = new Map<Edge, Array<{ key: string; s: number; t: Tenant }>>();
  for (const t of p.tenants) {
    const near1 = walls.map(e => ({ e, ...segDist(t.x, t.y, e) })).sort((a, b) => a.d - b.d)[0];
    let list = byWall.get(near1.e); if (!list) byWall.set(near1.e, list = []);
    if (t.own) list.unshift({ key: t.key, s: near1.s, t }); else list.push({ key: t.key, s: near1.s, t });
  }
  let any = false;
  for (const [e, list] of byWall) {
    const units = splitFrontage(e.len, list.map(({ key, s }) => ({ key, s })));
    const seated = new Set(units.map(u => u.key));
    for (const { key, t } of list) {
      if (t.own) continue;
      if (!seated.has(key)) { crowded++; continue; }
      const u = units.find(x => x.key === key)!;
      seats.push({ pand: k, id: key, name: t.name, wallM: +e.len.toFixed(1), s0: +u.s0.toFixed(1), s1: +u.s1.toFixed(1) }); any = true;
    }
  }
  if (any) pandsSplit++;
}
const out = { unseated: stale.unseated.length, onTemplatedPands: [...pands.values()].reduce((s, p) => s + p.tenants.length - 1, 0), seated: seats.length, pandsSplit, crowded, noStreetWall: noWall, skipped: reasons, minUnitM: UNIT.minM };
console.log(JSON.stringify(out, null, 1));
if (arg('out')) fs.writeFileSync(arg('out')!, JSON.stringify({ ...out, seats }, null, 1));
