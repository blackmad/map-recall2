import { readFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
const R = process.argv[2];
const { GroundStore, toLocal, fromLocal } = await import(join(R, 'src/canalRecall/ownGround/groundStore.ts'));
const ROOT = join(R, 'public/data/extracts/amsterdam');
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const ringF = JSON.parse(readFileSync(join(ROOT, 'coverage-v1/a10-ring.json'), 'utf8'));
const ring = (ringF.geometry.type === 'Polygon' ? ringF.geometry.coordinates[0] : ringF.geometry.coordinates[0][0]).map((p: number[]) => toLocal(p[0], p[1]));
const pip = (x: number, y: number, r: number[][]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const store = new GroundStore(read, { parks: true, roads: true, rails: true });
await store.init();
const keys = [...store.osmCells].filter((k: string) => { const r = store.cellRect(k); return [[(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], [r[0], r[1]], [r[2], r[3]], [r[0], r[3]], [r[2], r[1]]].some(p => pip(p[0], p[1], ring)); });
type W = { id: string; fam: string; name: string; br: boolean; tu: boolean; layer: number | null; pts: number[][]; tags: any };
const ways: W[] = [], seen = new Set<string>();
const famOf = (h: string) => ['motorway', 'motorway_link', 'trunk', 'trunk_link'].includes(h) ? 'motorway' : h === 'cycleway' ? 'cycle' : ['footway', 'path', 'steps', 'pedestrian', 'platform', 'corridor'].includes(h) ? 'foot' : 'road';
for (const k of keys) {
  const osm = await store.osmCell(k);
  for (const w of osm?.ways ?? []) { if (seen.has('w' + w.id) || !w.tags.highway || w.tags.area === 'yes' || ['construction', 'proposed', 'corridor', 'elevator'].includes(w.tags.highway)) continue; seen.add('w' + w.id); const pts = w.g.map((g: number[]) => toLocal(g[0], g[1])); if (pts.length < 2) continue; const l = Number(w.tags.layer ?? NaN); ways.push({ id: 'w' + w.id, fam: famOf(w.tags.highway), name: w.tags.name ?? w.tags.highway, br: !!w.tags.bridge && w.tags.bridge !== 'no', tu: (!!w.tags.tunnel && w.tags.tunnel !== 'no') || w.tags.covered === 'yes', layer: Number.isFinite(l) ? l : null, pts, tags: w.tags }); }
  for (const r of await store.railCell(k).catch(() => [])) { const id = `r${r.points[0].map((v: number) => v.toFixed(1)).join(',')}|${r.points[r.points.length - 1].map((v: number) => v.toFixed(1)).join(',')}`; if (seen.has(id)) continue; seen.add(id); ways.push({ id, fam: r.kind === 'tram' ? 'tram' : 'rail', name: r.kind, br: r.bridge, tu: false, layer: null, pts: r.points, tags: {} }); }
}
const G = 30, grid = new Map<string, [number, number][]>();
ways.forEach((w, wi) => { for (let i = 0; i + 1 < w.pts.length; i++) { const a = w.pts[i], b = w.pts[i + 1]; for (let gx = Math.floor(Math.min(a[0], b[0]) / G); gx <= Math.floor(Math.max(a[0], b[0]) / G); gx++) for (let gy = Math.floor(Math.min(a[1], b[1]) / G); gy <= Math.floor(Math.max(a[1], b[1]) / G); gy++) { const k = `${gx},${gy}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push([wi, i]); } } });
const X = (a: number[], b: number[], c: number[], d: number[]) => { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-9) return null; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den; if (t <= 0 || t >= 1 || u <= 0 || u >= 1) return null; return [a[0] + r[0] * t, a[1] + r[1] * t]; };
const nearV = (w: W, p: number[], tol: number) => w.pts.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < tol);
const out = new Map<string, { a: W; b: W; p: number[] }>();
for (const segs of grid.values()) for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
  const [wa, sa] = segs[i], [wb, sb] = segs[j]; if (wa === wb) continue; const A = ways[wa], B = ways[wb];
  const p = X(A.pts[sa], A.pts[sa + 1], B.pts[sb], B.pts[sb + 1]); if (!p || !pip(p[0], p[1], ring)) continue;
  if (nearV(A, p, 0.5) && nearV(B, p, 0.5)) continue; // shared node: a junction
  const k = wa < wb ? `${wa}|${wb}` : `${wb}|${wa}`; if (!out.has(k)) out.set(k, { a: A, b: B, p });
}
const lvl = (w: W) => w.tu ? -1 : w.br ? 1 : 0;
const tally: Record<string, number> = {}, miss: { a: W; b: W; p: number[] }[] = [];
for (const c of out.values()) {
  const rail = [c.a.fam, c.b.fam].filter(f => f === 'rail' || f === 'tram').length;
  const pair = [c.a.fam, c.b.fam].sort().join(' x ');
  const known = lvl(c.a) !== lvl(c.b) || (c.a.layer !== null && c.b.layer !== null && c.a.layer !== c.b.layer) || ((c.a.layer ?? 0) !== (c.b.layer ?? 0));
  const cls = known ? 'order known from tags' : (c.a.br && c.b.br) ? 'both bridge, same layer' : (c.a.tu && c.b.tu) ? 'both tunnel' : 'NO tag on either';
  tally[`${rail === 2 ? 'rail-rail' : rail ? 'rail-road' : 'road-road'} | ${cls}`] = (tally[`${rail === 2 ? 'rail-rail' : rail ? 'rail-road' : 'road-road'} | ${cls}`] ?? 0) + 1;
  if (cls === 'NO tag on either') { tally[`  untagged ${pair}`] = (tally[`  untagged ${pair}`] ?? 0) + 1; miss.push(c); }
}
console.log('ways', ways.length, 'plan crossings without a shared node', out.size);
for (const k of Object.keys(tally).sort()) console.log(k.padEnd(50), tally[k]);
const S = store.surface;
// height evidence at untagged crossings among motorway/road pairs: relief range within 25 m
const big = miss.filter(c => ['motorway', 'road', 'rail'].includes(c.a.fam) && ['motorway', 'road', 'rail', 'cycle'].includes(c.b.fam) || ['motorway', 'road', 'rail'].includes(c.b.fam) && ['motorway', 'road', 'rail', 'cycle'].includes(c.a.fam));
console.log('untagged crossings involving a road/motorway/rail:', big.length);
const prof = (w: W, p: number[]) => { // relief along w at 20-40 m from p
  const zs: number[] = []; let acc: number[][] = []; for (let i = 0; i + 1 < w.pts.length; i++) { const a = w.pts[i], b = w.pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 3)); for (let j = 0; j <= n; j++) acc.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); }
  for (const q of acc) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d >= 15 && d <= 40) { const z = S.relief(q[0], q[1]); if (Number.isFinite(z)) zs.push(z); } } zs.sort((x, y) => x - y); return zs.length ? zs[zs.length >> 1] : NaN; };
let sep = 0, done = 0; const ex: string[] = [];
for (const c of big) { await store.ensureRelief([c.p[0] - 60, c.p[1] - 60, c.p[0] + 60, c.p[1] + 60]); const za = prof(c.a, c.p), zb = prof(c.b, c.p); if (!Number.isFinite(za) || !Number.isFinite(zb)) continue; done++; if (Math.abs(za - zb) >= 2.5) { sep++; const ll = fromLocal(c.p[0], c.p[1]); if (ex.length < 25) ex.push(`${c.a.fam} ${c.a.name} (${za.toFixed(1)}) x ${c.b.fam} ${c.b.name} (${zb.toFixed(1)}) @ ${ll[1].toFixed(5)},${ll[0].toFixed(5)} ${c.a.id} ${c.b.id}`); } }
console.log('with approach heights', done, 'approach heights differ >= 2.5 m', sep); console.log(ex.join('\n'));
for (const [n, lat, lng] of [['08', 52.341237, 4.840942], ['14', 52.345213, 4.840889], ['01?', 0, 0]] as [string, number, number][]) { if (!lat) continue; const [px, py] = toLocal(lng, lat); const near = [...out.values()].filter(c => Math.hypot(c.p[0] - px, c.p[1] - py) < 120); console.log(`\nplace ${n}: plan crossings within 120 m: ${near.length}`); for (const c of near) console.log('  ', c.a.fam, c.a.name, `L${lvl(c.a)}`, 'x', c.b.fam, c.b.name, `L${lvl(c.b)}`, Math.round(Math.hypot(c.p[0] - px, c.p[1] - py)) + 'm'); }
