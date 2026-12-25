// The lamps that hang over the streets and their wires, from the city's lighting register, as the game's extract
// hanging-lights-v1 (lane street-realism, 2026-12-23):
//
//   curl -s 'https://api.data.amsterdam.nl/v1/leidingeninfrastructuur/amsterdam_ovl_lichtpunten?_format=csv' -o lamps.csv
//   curl -s 'https://api.data.amsterdam.nl/v1/leidingeninfrastructuur/amsterdam_ovl_bovengrondse_kabels?_format=csv' -o wires.csv
//   npx tsx scripts/street-life/build-hanging-lights.ts lamps.csv wires.csv [--out dir] [--list]
//
// Place and wires are the register's. Its heights are classes (6, 8 or 10 m); measured on panoramas a "10 m" lamp hangs at 8.1 to
// 9.7 m, an "8 m" one at 9.0 and a "6 m" one at 6.6, so HEIGHT_M is a guess to about a metre.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { rdToLngLat } from '../../src/canalRecall/rdCoordinates.ts';
import { encodeLights, type Lamp, type Wire } from '../../src/canalRecall/hangingLights/extract.ts';
import { toLocal } from '../../src/canalRecall/terraces/extract.ts';

type P2 = readonly [number, number];
const o = process.argv.indexOf('--out'), OUT = o > 0 ? process.argv[o + 1] : 'artifacts/street-life/staging/hanging-lights-v1';
const HEIGHT_M: Record<string, number> = { '1000.0': 9, '900.0': 8.8, '800.0': 8.6, '700.0': 7.4, '600.0': 6.6 }, USUAL_M = 7.6, AT_M = 0.6, CELL = 20, LONG_M = 45, APART_M = 1;
const rows = (f: string) => { const [head, ...rest] = readFileSync(f, 'utf8').trim().split(/\r?\n/), cells = (l: string) => [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(,|$)/g)].map(m => m[1].replace(/^"|"$/g, '')), names = cells(head); return rest.map(l => { const c = cells(l); return (k: string) => c[names.indexOf(k)] ?? ''; }); };
const points = (g: string): P2[] => g.split(',').flatMap(q => { const m = q.match(/([\d.]+) ([\d.]+)/); if (!m) return []; const [lng, lat] = rdToLngLat(+m[1], +m[2]); return [toLocal(lng, lat) as P2]; });
const count = { register: 0, lamps: 0, twice: 0, onWire: 0, onCable: 0, noWire: 0, wires: 0, level: 0 };
interface Piece { a: P2; b: P2; height: string; steel: boolean }
const pieces: Piece[] = [], grid = new Map<string, Piece[]>();
for (const r of rows(process.argv[3])) {
  if (r('zichtbaar') !== 'Ja' || r('bouwtype') !== 'Overspanning') continue;
  for (const m of r('geometry').matchAll(/\(([^()]+)\)/g)) { const l = points(m[1]); for (let i = 1; i < l.length; i++) if (Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) > 0.3) pieces.push({ a: l[i - 1], b: l[i], height: r('hoogte'), steel: r('kabeltype') === 'Spandraad' }); }
}
for (const s of pieces) { const n = Math.max(1, Math.ceil(Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) / (CELL / 2))), keys = new Set<string>(); for (let i = 0; i <= n; i++) keys.add(`${Math.floor((s.a[0] + (s.b[0] - s.a[0]) * i / n) / CELL)},${Math.floor((s.a[1] + (s.b[1] - s.a[1]) * i / n) / CELL)}`); for (const k of keys) (grid.get(k) ?? grid.set(k, []).get(k)!).push(s); }
const near = <T>(g: Map<string, T[]>, p: P2): T[] => { const out = new Set<T>(); for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) for (const s of g.get(`${Math.floor(p[0] / CELL) + u},${Math.floor(p[1] / CELL) + v}`) ?? []) out.add(s); return [...out]; };
const away = (p: P2, s: Piece) => { const ex = s.b[0] - s.a[0], ey = s.b[1] - s.a[1], t = Math.max(0, Math.min(1, ((p[0] - s.a[0]) * ex + (p[1] - s.a[1]) * ey) / (ex * ex + ey * ey))); return Math.hypot(s.a[0] + ex * t - p[0], s.a[1] + ey * t - p[1]); };
const lamps: (Lamp & { on: Piece[] })[] = [], byCell = new Map<string, (typeof lamps)[number][]>(), list: unknown[] = [];
for (const r of rows(process.argv[2])) {
  if (r('bouwtype') !== 'Overspanning') continue; count.register++;
  const [p] = points(r('geometry')); if (!p) continue;
  if (near(byCell, p).some(l => Math.hypot(l.x - p[0], l.y - p[1]) < APART_M)) { count.twice++; continue; }
  const all = near(grid, p).filter(s => away(p, s) < AT_M), steel = all.filter(s => s.steel), on = steel.length ? steel : all;
  if (!on.length) { count.noWire++; continue; }
  if (steel.length) count.onWire++; else count.onCable++;
  const z = HEIGHT_M[on.find(s => HEIGHT_M[s.height])?.height ?? all.find(s => HEIGHT_M[s.height])?.height ?? ''] ?? USUAL_M, lamp = { x: p[0], y: p[1], z, on }, k = `${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)}`;
  lamps.push(lamp); (byCell.get(k) ?? byCell.set(k, []).get(k)!).push(lamp); if (process.argv.includes('--list')) list.push([...rdBack(r('geometry')), z]);
}
function rdBack(g: string): number[] { const m = g.match(/([\d.]+) ([\d.]+)/)!; return rdToLngLat(+m[1], +m[2]) as unknown as number[]; }
// From each lamp along its wires both ways: to the next lamp, or to where the wire is fixed.
const wires: Wire[] = [];
for (const l of lamps) {
  const ways: { to: P2; level: boolean; d: number; a: number }[] = [];
  for (const s of l.on) for (const end of [s.a, s.b]) {
    const dx = end[0] - l.x, dy = end[1] - l.y, full = Math.hypot(dx, dy); if (full < AT_M || full > LONG_M) continue;
    let to: P2 = end, d = full, level = false;
    for (const q of new Set([...near(byCell, [l.x, l.y]), ...near(byCell, end), ...near(byCell, [l.x + dx / 2, l.y + dy / 2])])) { if (q === l) continue; const t = ((q.x - l.x) * dx + (q.y - l.y) * dy) / full; if (t < AT_M || t > d + AT_M) continue; if (Math.abs((q.x - l.x) * dy - (q.y - l.y) * dx) / full < AT_M) { to = [q.x, q.y]; d = t; level = Math.abs(q.z - l.z) < 0.3; } }
    const a = Math.atan2(dy, dx), same = ways.findIndex(w => Math.cos(w.a - a) > 0.995); if (same < 0) ways.push({ to, level, d, a }); else if (d > ways[same].d && !ways[same].level) ways[same] = { to, level, d, a };
  }
  // Between two lamps the wire is drawn once.
  for (const w of ways) { if (w.level && (w.to[0] < l.x || (w.to[0] === l.x && w.to[1] < l.y))) continue; wires.push({ x: l.x, y: l.y, z: l.z, to: w.to, level: w.level }); count.wires++; if (w.level) count.level++; }
}
count.lamps = lamps.length;
if (existsSync(OUT)) rmSync(OUT, { recursive: true });
mkdirSync(OUT, { recursive: true });
const tiles = encodeLights(lamps, wires); let bytes = 0;
for (const [k, t] of tiles) { const s = JSON.stringify(t); bytes += s.length; writeFileSync(`${OUT}/${k}.json`, s); }
writeFileSync(`${OUT}/index.json`, `${JSON.stringify({ version: 1, tiles: [...tiles.keys()].sort(), attribution: 'Openbare verlichting: lichtpunten en bovengrondse kabels, Gemeente Amsterdam' })}\n`);
if (list.length) writeFileSync('artifacts/street-life/lights-list.json', JSON.stringify(list));
console.log(count, { tiles: tiles.size, KB: Math.round(bytes / 1024) }, wires.reduce((h, w) => { const k = `${Math.floor(Math.hypot(w.to[0] - w.x, w.to[1] - w.y) / 10) * 10} m`; h[k] = (h[k] ?? 0) + 1; return h; }, {} as Record<string, number>));
