// Lane faces-20261217: which facade extra (facadeExtras.ts wall component) drew what on one building, as the near tier's
// extras chunk builds it (scripts/world/pipeline.ts loadTile + buildFeatureChunk 'extras', the tile's own features as
// context, like extras-census.ts). Prints, per component, its triangle count, colours, and the size of each flat piece
// facing out of the wall (a floating white square shows as a small light rectangle with no depth).
//   npx tsx scripts/feedback/extras-of.ts <pandId>[,<pandId>...] [--tile=8414/5384] [--small]
// --small lists only components that drew a lone flat rectangle under 1.2 m on a side.
import '../world/useBrowserMath.js';
import { ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.js';
import { extraUsage, type FlatTri } from '../../src/canalRecall/facadeExtras.js';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const ids = (process.argv[2] ?? '').split(',').filter(Boolean).map(s => (s.startsWith('NL.') || s.startsWith('w') ? s : `NL.IMBAG.Pand.${s}`));
const tileOf = (lng: number, lat: number) => {
  const n = 2 ** 14, r = lat * Math.PI / 180;
  return `${Math.floor((lng + 180) / 360 * n)}/${Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n)}`;
};
type Built = { id: string; group?: string; tris: readonly FlatTri[] };
let pending: Built[] = [];
const byBuilding = new Map<string, Built[]>();
extraUsage.built = (id, group, tris) => { pending.push({ id, group, tris: tris.map(t => ({ ...t, p: t.p.map(v => [...v] as any) })) }); };
extraUsage.record = c => {
  if (pending.length) { const list = byBuilding.get(c.id) ?? []; list.push(...pending); byBuilding.set(c.id, list); pending = []; }
};
const chain = gameChain();
const tile = arg('tile');
const tiles = tile ? [tile] : [];
if (!tiles.length) {
  const ll = arg('at')?.split(',').map(Number);
  if (!ll) throw new Error('--tile=x/y or --at=lng,lat');
  tiles.push(tileOf(ll[0], ll[1]));
}
const centres = new Map<string, [number, number]>();
for (const t of tiles) {
  const rows = await loadTile(t, chain);
  const features = rows.map(r => r.styled) as Feature[];
  const mine = features.filter(f => ids.includes(String((f.properties as any)?.id)));
  console.log(`tile ${t}: ${features.length} features, ${mine.length} asked`);
  for (const f of features) { const g: any = f.geometry, ring = g?.type === 'Polygon' ? g.coordinates[0] : g?.type === 'MultiPolygon' ? g.coordinates[0][0] : null; if (ring) centres.set(String((f.properties as any)?.id), [ring.reduce((a: number, p: number[]) => a + p[0], 0) / ring.length, ring.reduce((a: number, p: number[]) => a + p[1], 0) / ring.length]); }
  buildFeatureChunk(features, 'photo', 'extras', shellStreets(ROOT, features), shellProfiles(ROOT), features);
}
// A flat piece: triangles sharing a plane, grouped by normal and offset; its extent in the plane.
const pieces = (tris: readonly FlatTri[]) => {
  const groups = new Map<string, FlatTri[]>();
  for (const t of tris) {
    const n = t.n, d = n[0] * t.p[0][0] + n[1] * t.p[0][1] + n[2] * t.p[0][2];
    const k = `${n.map(v => v.toFixed(2)).join(',')}|${d.toFixed(2)}|${t.hex}`;
    (groups.get(k) ?? groups.set(k, []).get(k)!).push(t);
  }
  return [...groups.entries()].map(([k, ts]) => {
    const pts = ts.flatMap(t => t.p);
    const ext = [0, 1, 2].map(i => Math.max(...pts.map(p => p[i])) - Math.min(...pts.map(p => p[i])));
    const horiz = Math.hypot(ext[0], ext[1]);
    return { k, n: ts.length, hex: ts[0].hex, w: +horiz.toFixed(2), h: +ext[2].toFixed(2), z: +Math.min(...pts.map(p => p[2])).toFixed(2), at: pts[0].map(v => +v.toFixed(1)) };
  });
};
const small = process.argv.includes('--small');
// Clusters of triangles sharing vertices (one box, one strip): their extent along the wall, out of it and up.
const clusters = (tris: readonly FlatTri[]) => {
  const key = (v: readonly number[]) => v.map(x => x.toFixed(3)).join(',');
  const parent = tris.map((_, i) => i), find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const seen = new Map<string, number>();
  tris.forEach((t, i) => { for (const v of t.p) { const k = key(v), j = seen.get(k); if (j === undefined) seen.set(k, i); else parent[find(i)] = find(j); } });
  const out = new Map<number, FlatTri[]>();
  tris.forEach((t, i) => { const r = find(i); (out.get(r) ?? out.set(r, []).get(r)!).push(t); });
  return [...out.values()].map(ts => {
    const pts = ts.flatMap(t => t.p), lo = [0, 1, 2].map(i => Math.min(...pts.map(p => p[i]))), hi = [0, 1, 2].map(i => Math.max(...pts.map(p => p[i])));
    return { tris: ts.length, hex: ts[0].hex, dx: hi[0] - lo[0], dy: hi[1] - lo[1], dz: hi[2] - lo[2], z: lo[2], c: [0, 1, 2].map(i => (lo[i] + hi[i]) / 2) };
  });
};
const lightHex = (hex: string) => { const v = parseInt(hex.slice(1), 16); return ((v >> 16) & 255) + ((v >> 8) & 255) + (v & 255) > 3 * 190; };
if (process.argv.includes('--squares')) {
  // Every small light lone box (under 1.2 m every way, above 2 m): by component, city tile wide.
  const tally = new Map<string, { n: number; buildings: Set<string> }>();
  for (const [bid, list] of byBuilding) for (const b of list) for (const c of clusters(b.tris)) {
    if (!lightHex(c.hex) || Math.max(c.dx, c.dy, c.dz) > 1.2 || c.z < 2) continue;
    const t = tally.get(b.id) ?? tally.set(b.id, { n: 0, buildings: new Set() }).get(b.id)!;
    t.n++; t.buildings.add(bid);
  }
  console.log(`\nsmall light lone boxes above 2 m, by component (${byBuilding.size} dressed buildings):`);
  for (const [id, t] of [...tally].sort((a, b) => b[1].buildings.size - a[1].buildings.size)) console.log(`  ${id}: ${t.n} boxes on ${t.buildings.size} buildings ${[...t.buildings].slice(0, 4).join(' ')}`);
}
if (process.argv.includes('--census')) {
  // Every component that drew a lone flat light piece under 1.2 m (a square floating on the wall): count by id.
  const tally = new Map<string, { pieces: number; buildings: Set<string> }>();
  const light = (hex: string) => { const v = parseInt(hex.slice(1), 16); return ((v >> 16) & 255) + ((v >> 8) & 255) + (v & 255) > 3 * 200; };
  for (const [bid, list] of byBuilding) for (const b of list) {
    const lone = pieces(b.tris).filter(p => Math.abs(Number(p.k.split('|')[0].split(',')[2])) < 0.3 && p.w < 1.2 && p.h < 1.2 && p.w > 0.1 && p.h > 0.1 && light(p.hex));
    if (!lone.length) continue;
    const t = tally.get(b.id) ?? tally.set(b.id, { pieces: 0, buildings: new Set() }).get(b.id)!;
    t.pieces += lone.length; t.buildings.add(bid);
  }
  console.log(`\nlone light pieces < 1.2 m, by component (${byBuilding.size} dressed buildings):`);
  for (const [id, t] of [...tally].sort((a, b) => b[1].buildings.size - a[1].buildings.size)) console.log(`  ${id}: ${t.pieces} pieces on ${t.buildings.size} buildings${process.argv.includes('--ids') ? ' ' + [...t.buildings].slice(0, 6).join(' ') : ''}`);
}
const withId = arg('with'), near = arg('near')?.split(',').map(Number);
if (withId && near) {
  // --with=<component> --near=lng,lat,radiusM: the buildings near a point that drew that component.
  const [lng, lat, r] = near;
  for (const [bid, list] of byBuilding) {
    const c = centres.get(bid); if (!c || !list.some(b => b.id === withId)) continue;
    const d = Math.hypot((c[0] - lng) * 111320 * Math.cos(lat * Math.PI / 180), (c[1] - lat) * 111320);
    if (d <= r) console.log(`  ${bid} ${d.toFixed(0)} m: ${list.filter(b => b.id === withId).length} walls`);
  }
}
for (const id of ids) {
  const list = byBuilding.get(id) ?? [];
  console.log(`\n${id}: ${list.length} components`);
  for (const b of list) {
    const ps = pieces(b.tris).filter(p => Math.abs(Number(p.k.split('|')[0].split(',')[2])) < 0.3);
    const lone = ps.filter(p => p.w < 1.2 && p.h < 1.2 && p.w > 0.1 && p.h > 0.1);
    if (small && !lone.length) continue;
    console.log(`  ${b.id}${b.group ? ` [${b.group}]` : ''}: ${b.tris.length} tris, colours ${[...new Set(b.tris.map(t => t.hex))].join(' ')}`);
    for (const p of (small ? lone : ps).slice(0, 12)) console.log(`     ${p.hex} ${p.w}×${p.h} m at z ${p.z} (${p.n} tris) ${p.at.join(',')}`);
  }
}
