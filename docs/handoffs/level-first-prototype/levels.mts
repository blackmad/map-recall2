import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
const R = process.argv[2];
const { GroundStore, toLocal } = await import(join(R, 'src/canalRecall/ownGround/groundStore.ts'));
const { decodeRoadCell } = await import(join(R, 'src/canalRecall/ownGround/roadCells.ts'));
const ROOT = join(R, 'public/data/extracts/amsterdam');
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const ringF = JSON.parse(readFileSync(join(ROOT, 'coverage-v1/a10-ring.json'), 'utf8'));
const ringLL: number[][] = ringF.geometry.type === 'Polygon' ? ringF.geometry.coordinates[0] : ringF.geometry.coordinates[0][0];
const ring = ringLL.map(p => toLocal(p[0], p[1]));
const pip = (x: number, y: number, r: number[][]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const store = new GroundStore(read, { parks: true, roads: true, rails: true });
await store.init();
const keys = [...store.osmCells].filter((k: string) => { const r = store.cellRect(k); const cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2; return [[cx, cy], [r[0], r[1]], [r[2], r[3]], [r[0], r[3]], [r[2], r[1]]].some(p => pip(p[0], p[1], ring)); });
console.log('cells touching ring', keys.length);
// index BGT surfaces, 25 m grid
type Surf = { c: string; h: number; rings: number[][][]; bb: number[] };
const G = 25, grid = new Map<string, Surf[]>(); const seenS = new Set<string>();
let hCount: Record<string, number> = {};
for (const k of keys) {
  const rc = await store.roadCell(k); if (!rc) continue;
  for (const s of decodeRoadCell(rc).surfaces) {
    const o = s.rings[0]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of o) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const id = `${k}|${x0}|${y0}|${x1}|${y1}|${s.h}|${s.c}`; if (seenS.has(id)) continue; seenS.add(id);
    hCount[s.h] = (hCount[s.h] ?? 0) + 1;
    const sf: Surf = { c: s.c, h: s.h, rings: s.rings, bb: [x0, y0, x1, y1] };
    for (let gx = Math.floor(x0 / G); gx <= Math.floor(x1 / G); gx++) for (let gy = Math.floor(y0 / G); gy <= Math.floor(y1 / G); gy++) { const key = `${gx},${gy}`; (grid.get(key) ?? grid.set(key, []).get(key)!).push(sf); }
  }
}
console.log('BGT surfaces by h', hCount);
const hsAt = (x: number, y: number): number[] => { const out: number[] = []; for (const s of grid.get(`${Math.floor(x / G)},${Math.floor(y / G)}`) ?? []) { if (x < s.bb[0] || x > s.bb[2] || y < s.bb[1] || y > s.bb[3]) continue; if (pip(x, y, s.rings[0]) && !s.rings.slice(1).some(h => pip(x, y, h))) out.push(s.h); } return out; };
const osmLevel = (t: Record<string, string>) => { const l = Number(t.layer ?? NaN); const br = !!t.bridge && t.bridge !== 'no', tu = (!!t.tunnel && t.tunnel !== 'no'); if (tu) return Number.isFinite(l) && l < 0 ? l : -1; if (br) return Number.isFinite(l) && l > 0 ? l : 1; return Number.isFinite(l) ? l : 0; };
const stations = (pts: number[][], step = 4) => { const out: number[][] = []; for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / step)); for (let j = 0; j < n; j++) out.push([a[0] + (b[0] - a[0]) * (j + 0.5) / n, a[1] + (b[1] - a[1]) * (j + 0.5) / n]); } return out; };
const lenOf = (pts: number[][]) => { let l = 0; for (let i = 0; i + 1 < pts.length; i++) l += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); return l; };
type W = { id: string; name: string; kind: string; tags: Record<string, string>; L: number; pts: number[][]; len: number; bgt: Record<string, number>; mode: string };
const ways: W[] = []; const seen = new Set<string>();
const conf: Record<string, number> = {}, confN: Record<string, number> = {};
for (const k of keys) {
  const osm = await store.osmCell(k);
  for (const w of osm?.ways ?? []) {
    if (seen.has('w' + w.id) || !w.tags.highway || w.tags.area === 'yes') continue; seen.add('w' + w.id);
    const pts = w.g.map((g: number[]) => toLocal(g[0], g[1])); if (pts.length < 2) continue;
    const st = stations(pts).filter(p => pip(p[0], p[1], ring)); if (!st.length) continue;
    const L = osmLevel(w.tags), bgt: Record<string, number> = {};
    for (const p of st) { const hs = hsAt(p[0], p[1]); const key = !hs.length ? 'none' : Math.max(...hs) >= 1 ? (hs.includes(0) ? '>=1 over 0' : '>=1') : '0'; bgt[key] = (bgt[key] ?? 0) + 1; }
    const withPoly = st.length - (bgt.none ?? 0), up = (bgt['>=1'] ?? 0) + (bgt['>=1 over 0'] ?? 0);
    const mode = withPoly < st.length * 0.3 ? 'none' : up >= withPoly * 0.5 ? '>=1' : '0';
    const cls = L < 0 ? 'osm<0' : L === 0 ? 'osm0' : 'osm>=1';
    const fam = ['motorway', 'motorway_link', 'trunk', 'trunk_link'].includes(w.tags.highway) ? 'motorway' : ['cycleway'].includes(w.tags.highway) ? 'cycle' : ['footway', 'path', 'steps', 'pedestrian'].includes(w.tags.highway) ? 'foot' : 'road';
    const len = st.length * 4 / 1000;
    conf[`${cls}|bgt ${mode}`] = (conf[`${cls}|bgt ${mode}`] ?? 0) + len; confN[`${cls}|bgt ${mode}`] = (confN[`${cls}|bgt ${mode}`] ?? 0) + 1;
    conf[`${fam}|${cls}|bgt ${mode}`] = (conf[`${fam}|${cls}|bgt ${mode}`] ?? 0) + len;
    ways.push({ id: 'w' + w.id, name: w.tags.name ?? '', kind: w.tags.highway, tags: w.tags, L, pts, len: lenOf(pts), bgt, mode });
  }
  for (const r of await store.railCell(k).catch(() => [])) {
    const id = `r${r.points[0].map((v: number) => v.toFixed(1)).join(',')}|${r.points[r.points.length - 1].map((v: number) => v.toFixed(1)).join(',')}`; if (seen.has(id)) continue; seen.add(id);
    ways.push({ id, name: '', kind: 'rail:' + r.kind, tags: r.bridge ? { bridge: 'yes' } : {}, L: r.bridge ? 1 : 0, pts: r.points, len: lenOf(r.points), bgt: {}, mode: '-' });
  }
}
console.log('highway ways in ring', ways.filter(w => !w.kind.startsWith('rail')).length);
console.log('km (count):'); for (const k of Object.keys(conf).sort()) console.log(' ', k.padEnd(34), conf[k].toFixed(1), confN[k] ?? '');
// disagreement samples
const dis = ways.filter(w => !w.kind.startsWith('rail') && ((w.L === 0 && w.mode === '>=1') || (w.L >= 1 && w.mode === '0')) && w.len > 25).sort((a, b) => b.len - a.len);
console.log('top disagreements (len>25m):', dis.length);
for (const w of dis.slice(0, 25)) console.log(' ', w.id, w.kind, w.name, 'osmL', w.L, 'bgt', JSON.stringify(w.bgt), Math.round(w.len) + 'm', JSON.stringify(w.tags.covered ? { covered: w.tags.covered } : {}));
const byKind: Record<string, number> = {}; for (const w of dis) { const k = `${w.L === 0 ? 'OSM ground, BGT raised' : 'OSM bridge, BGT ground'} ${w.kind}`; byKind[k] = (byKind[k] ?? 0) + 1; } console.log(byKind);
// places
const places: [string, number, number][] = [['08 A10 deck missing', 52.341237, 4.840942], ['14', 52.345213, 4.840889], ['43 JvG', 52.372119, 4.841295], ['15', 52.346913, 4.841067], ['18', 52.389433, 4.843457], ['20 tunnel', 52.341810, 4.920675], ['22', 52.382924, 4.888138], ['23', 52.384711, 4.884862], ['24', 52.385189, 4.883842], ['25', 52.386453, 4.883138], ['39 Muiderpoort', 52.361260, 4.932529], ['26 Centraal truss', 52.377054, 4.903666], ['Overschiestraat', 52.3433, 4.8411], ['Haarlemmer Houttuinen', 52.38222, 4.89033]];
const S = store.surface;
for (const [name, lat, lng] of places) {
  const [px, py] = toLocal(lng, lat), RAD = 60;
  await store.ensureRelief([px - 150, py - 150, px + 150, py + 150]);
  const rel: number[] = []; for (let dx = -RAD; dx <= RAD; dx += 6) for (let dy = -RAD; dy <= RAD; dy += 6) if (S.reliefCovered ? true : true) { const z = S.relief(px + dx, py + dy); if (Number.isFinite(z)) rel.push(z); }
  rel.sort((a, b) => a - b);
  const hs: Record<string, number> = {}; for (let dx = -RAD; dx <= RAD; dx += 3) for (let dy = -RAD; dy <= RAD; dy += 3) { const v = hsAt(px + dx, py + dy); const key = v.length ? [...new Set(v)].sort().join('+') : 'none'; hs[key] = (hs[key] ?? 0) + 1; }
  console.log(`\n## ${name} (${lat},${lng}) relief(DTM, scene z) p5/p50/p95 ${rel[Math.floor(rel.length * .05)]?.toFixed(1)}/${rel[rel.length >> 1]?.toFixed(1)}/${rel[Math.floor(rel.length * .95)]?.toFixed(1)}  BGT h cover (9 m2 samples): ${JSON.stringify(hs)}`);
  const near = new Map<string, { n: number; len: number; bgt: Record<string, number>; rel: number[] }>();
  for (const w of ways) {
    const st = stations(w.pts, 3).filter(p => Math.hypot(p[0] - px, p[1] - py) <= RAD); if (!st.length) continue;
    const key = `${w.kind} ${w.name || '-'} L${w.L}${w.tags.bridge ? ' bridge=' + w.tags.bridge : ''}${w.tags.tunnel ? ' tunnel=' + w.tags.tunnel : ''}${w.tags.layer ? ' layer=' + w.tags.layer : ''}${w.tags.covered ? ' covered=' + w.tags.covered : ''}`;
    const e = near.get(key) ?? near.set(key, { n: 0, len: 0, bgt: {}, rel: [] }).get(key)!; e.n++; e.len += st.length * 3;
    for (const p of st) { const v = hsAt(p[0], p[1]); const kk = v.length ? [...new Set(v)].sort().join('+') : 'none'; e.bgt[kk] = (e.bgt[kk] ?? 0) + 1; const z = S.relief(p[0], p[1]); if (Number.isFinite(z)) e.rel.push(z); }
  }
  for (const [k, e] of [...near].sort((a, b) => b[1].len - a[1].len).slice(0, 14)) { e.rel.sort((a, b) => a - b); console.log(`  ${k.padEnd(60)} ways ${e.n} ${e.len}m bgt h ${JSON.stringify(e.bgt)} relief min/med/max ${e.rel[0]?.toFixed(1)}/${e.rel[e.rel.length >> 1]?.toFixed(1)}/${e.rel[e.rel.length - 1]?.toFixed(1)}`); }
}
