// Transformer, gas and pump houses: the small free-standing buildings that stand in public space instead of on a plot.
// They drew as blank brick cubes or as little houses (random ride of 2026-12-23, Mariotteplein and Petroleumhavenweg).
// No register names them, so three facts together do, checked on 100 street photos (about nine in ten of the ones in view):
//   - 5 to 60 m2, eaves 1.9 to 5.2 m, half a metre clear of every other building;
//   - the city's land map (BGT) has no plot (`erf`) round it: a garden shed has, a box on a square or in a verge has not;
//   - the building register gives it no address, or one without a stated use ('overige gebruiksfunctie'). This drops the
//     shops under the railway arches, kiosks and houses. Without an address it must also be flat, up to 35 m2 and 2.6 m
//     tall or more: lower and larger ones are bicycle sheds and boat houses.
// Pitched ones (roof 3) are left as they are: the kit draws a flat slab.
//
// A photo that shows something else goes in the list's `not`, with what it is; --fetch keeps it.
//
//   node --import tsx scripts/industrial/utility-houses.ts --fetch    # read BGT and BAG (2 minutes), write scripts/data/utility-houses.json
//   node --import tsx scripts/industrial/utility-houses.ts --write    # stamp them on the industrial table, then a world compile
// Run --write after a rebuild of the table; industrial.test.ts fails while one is missing.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { INDUSTRIAL_FILE, type IndustrialTable } from '../../src/canalRecall/industrial/industrialTable.ts';

const ROOT = path.resolve(import.meta.dirname, '../..'), EXTRACT = path.join(ROOT, 'public/data/extracts/amsterdam');
const TABLE = path.join(EXTRACT, INDUSTRIAL_FILE), LIST = path.join(ROOT, 'scripts/data/utility-houses.json'), CACHE = path.join(ROOT, '.cache/utility-houses');
const KX = 111_320 * Math.cos(52.37 * Math.PI / 180), KY = 111_200, CELL = 20, CLEAR_M = 0.5;
type P = [number, number];
type Pand = { id: string; ring: P[]; props: Record<string, unknown> };
const readJson = (f: string): unknown => { const b = fs.readFileSync(f); return JSON.parse((b[0] === 0x1f ? zlib.gunzipSync(b) : b).toString('utf8')); };
const outer = (g: { type: string; coordinates: unknown }): number[][] => g.type === 'Polygon' ? (g.coordinates as number[][][])[0] : (g.coordinates as number[][][][])[0][0];
const metres = (r: number[][]): P[] => r.map(([lng, lat]) => [(lng - 4.7) * KX, (lat - 52.2) * KY]);
const area = (r: P[]) => r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

function grid<T>(items: readonly T[], ring: (t: T) => P[]) {
  const cells = new Map<string, T[]>();
  for (const t of items) {
    const r = ring(t), xs = r.map(p => p[0]), ys = r.map(p => p[1]);
    for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++) for (let j = Math.floor(Math.min(...ys) / CELL); j <= Math.floor(Math.max(...ys) / CELL); j++) {
      const k = `${i},${j}`; (cells.get(k) ?? cells.set(k, []).get(k)!).push(t);
    }
  }
  return (x: number, y: number): readonly T[] => cells.get(`${Math.floor(x / CELL)},${Math.floor(y / CELL)}`) ?? [];
}
const segDist = (p: P, a: P, b: P) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
const ringDist = (r: P[], o: P[]) => { let m = Infinity; for (const [u, v] of [[r, o], [o, r]]) for (const p of u) for (let i = 0; i + 1 < v.length; i++) m = Math.min(m, segDist(p, v[i], v[i + 1])); return m; };
const inside = (p: P, rings: P[][]) => { let c = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

function pands(): Pand[] {
  const out = new Map<string, Pand>(), root = path.join(EXTRACT, 'bag-tiles/14');
  for (const f of fs.readdirSync(root, { recursive: true, encoding: 'utf8' })) {
    if (!/json/.test(f)) continue;
    for (const { properties, geometry } of (readJson(path.join(root, f)) as { features: { properties: Record<string, unknown>; geometry: { type: string; coordinates: unknown } }[] }).features)
      out.set(String(properties.id), { id: String(properties.id), ring: metres(outer(geometry)), props: properties });
  }
  return [...out.values()];
}
async function pool<T, R>(items: readonly T[], n: number, run: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = []; let next = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (next < items.length) { const i = next++; out[i] = await run(items[i]); } }));
  return out;
}
async function cached(name: string, get: () => Promise<Response>): Promise<{ features: { properties: Record<string, unknown>; geometry: { type: string; coordinates: unknown } }[] }> {
  const f = path.join(CACHE, name);
  if (!fs.existsSync(f)) {
    for (let k = 0; ; k++) {
      const text = await get().then(r => (r.ok ? r.text() : null)).catch(() => null);
      if (text && text.trimStart().startsWith('{')) { fs.writeFileSync(f, text); break; }
      if (k === 3) throw new Error(`${name}: no answer`);
      await new Promise(r => setTimeout(r, 2000 * (k + 1)));
    }
  }
  return readJson(f) as never;
}

async function find(): Promise<string[]> {
  fs.mkdirSync(CACHE, { recursive: true });
  const all = pands(), near = grid(all, p => p.ring), num = (v: unknown) => (typeof v === 'number' && v > 0 ? v : null);
  // The land map covers the municipality only (0363).
  const free = all.filter(p => {
    const a = Math.abs(area(p.ring)), e = num(p.props.eaves) ?? num(p.props.height) ?? 9;
    if (!p.id.includes('.0363') || a < 5 || a > 60 || e < 1.9 || e > 5.2 || Number(p.props.minHeight) > 0.5) return false;
    const [x, y] = p.ring[0], others = new Set([-1, 0, 1].flatMap(i => [-1, 0, 1].flatMap(j => near(x + i * CELL, y + j * CELL))));
    others.delete(p);
    return [...others].every(o => ringDist(p.ring, o.ring) > CLEAR_M);
  });
  const LAT = 0.015, LNG = 0.025, boxes = new Set(free.map(p => `${Math.floor(p.ring[0][1] / KY / LAT)},${Math.floor(p.ring[0][0] / KX / LNG)}`));
  const plots: P[][][] = [], seen = new Set<string>();
  await pool([...boxes], 4, async box => {
    const [i, j] = box.split(',').map(Number), la = 52.2 + i * LAT, ln = 4.7 + j * LNG;
    const bbox = [la - 0.0002, ln - 0.0003, la + LAT + 0.0002, ln + LNG + 0.0003].map(v => v.toFixed(5)).join(',');
    const { features } = await cached(`bgt-${i}-${j}.json`, () => fetch(`https://api.data.amsterdam.nl/v1/wfs/bgt?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&OUTPUTFORMAT=geojson&SRSNAME=urn:ogc:def:crs:EPSG::4326&TYPENAMES=app:onbegroeideterreindelen&BBOX=${bbox},urn:ogc:def:crs:EPSG::4326&COUNT=30000`));
    for (const f of features) {
      if (f.properties.bgt_fysiek_voorkomen !== 'erf') continue;
      for (const poly of (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) as number[][][][]) {
        const key = `${poly[0][0]}|${poly[0].length}|${poly[0][1]}`;
        if (!seen.has(key)) { seen.add(key); plots.push(poly.map(metres)); }
      }
    }
  });
  const plotAt = grid(plots, p => p[0]);
  const publicSpace = free.filter(({ ring }) => {
    const side = area(ring) > 0 ? 1 : -1; let n = 0, on = 0;
    for (let i = 0; i + 1 < ring.length; i++) {
      const [a, b] = [ring[i], ring[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.floor(len));
      if (len < 0.3) continue;
      for (let s = 0; s < k; s++) { const t = (s + 0.5) / k, p: P = [a[0] + (b[0] - a[0]) * t + side * (b[1] - a[1]) / len, a[1] + (b[1] - a[1]) * t - side * (b[0] - a[0]) / len]; n++; if (plotAt(...p).some(q => inside(p, q))) on++; }
    }
    return n > 0 && on / n < 0.1;
  });
  const use = new Map<string, { units: number; use: string }>(), ids = publicSpace.map(p => p.id.slice(-16)).sort(), batches = Array.from({ length: Math.ceil(ids.length / 50) }, (_, k) => ids.slice(k * 50, k * 50 + 50));
  await pool(batches, 4, async batch => {
    const filter = `<fes:Filter xmlns:fes="http://www.opengis.net/fes/2.0"><fes:Or>${batch.map(id => `<fes:PropertyIsEqualTo><fes:ValueReference>identificatie</fes:ValueReference><fes:Literal>${id}</fes:Literal></fes:PropertyIsEqualTo>`).join('')}</fes:Or></fes:Filter>`;
    const { features } = await cached(`bag-${batch[0]}-${batch.at(-1)}.json`, () => fetch('https://service.pdok.nl/lv/bag/wfs/v2_0', { method: 'POST', body: new URLSearchParams({ service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: 'bag:pand', outputFormat: 'application/json', filter }) }));
    for (const { properties: q } of features) use.set(String(q.identificatie), { units: Number(q.aantal_verblijfsobjecten) || 0, use: String(q.gebruiksdoel ?? '') });
  });
  const kept = publicSpace.filter(p => {
    const u = use.get(p.id.slice(-16)), a = Math.abs(area(p.ring)), e = num(p.props.eaves) ?? num(p.props.height) ?? 0;
    if (!u || p.props.roof === 3) return false;
    return u.units ? u.use === 'overige gebruiksfunctie' : a <= 35 && e >= 2.6;
  });
  console.log(`${free.length} small free-standing buildings, ${publicSpace.length} in public space, ${kept.length} utility houses`);
  return kept.map(p => p.id).sort();
}

const table = JSON.parse(fs.readFileSync(TABLE, 'utf8')) as IndustrialTable;
if (process.argv.includes('--fetch')) {
  // A shop, a tank or a greenhouse is known better already.
  const shops = JSON.stringify(readJson(path.join(EXTRACT, 'shop-templates.json')));
  const not = fs.existsSync(LIST) ? (JSON.parse(fs.readFileSync(LIST, 'utf8')) as { not?: Record<string, string> }).not ?? {} : {};
  const ids = (await find()).filter(id => !not[id] && (table.ids[id] === undefined || table.ids[id] === 'utility') && !shops.includes(id.slice(-16)));
  fs.writeFileSync(LIST, `${JSON.stringify({ source: 'BAG (Kadaster) and BGT (Gemeente Amsterdam), read 2026-12-23', not, ids }, null, 1)}\n`);
}
const { ids } = JSON.parse(fs.readFileSync(LIST, 'utf8')) as { ids: string[] };
console.log(`${ids.length} listed, ${ids.filter(id => table.ids[id] !== 'utility').length} not in the table as one`);
if (process.argv.includes('--write')) {
  const listed = new Set(ids);
  for (const id of Object.keys(table.ids)) if (table.ids[id] === 'utility' && !listed.has(id)) delete table.ids[id];
  for (const id of ids) table.ids[id] = 'utility';
  fs.writeFileSync(TABLE, JSON.stringify(table));
}
