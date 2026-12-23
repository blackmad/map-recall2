/**
 * One picture per placed model for a look-through of the whole city: up to two street photos (Gemeente Amsterdam panoramas, CC BY 4.0)
 * beside the model from the same spot in the same direction, and two views from above.
 *
 *   NODE_USE_ENV_PROXY=1 node --max-old-space-size=6144 --import tsx scripts/landmarks/triage-sheets.ts --dir=<out> [--ids=a,b] [--shard=0/4]
 *
 * Writes <dir>/<id>.jpg and <dir>/index-<shard>.json. The model is drawn by glbRaster: neighbours, street, live shop fronts, scanned
 * brick and shadows are missing, so those are not faults.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {allSpecs, buildingsIn, ROOT, touching} from '../lib/placedFootprints';
import {rasteriseModels} from '../../src/canalRecall/glbRaster/render';
import {placedSoup} from './blank-walls';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const API = 'https://api.data.amsterdam.nl/panorama', W = 640, H = 480, HORIZON = 0.72, EYE = 2.4, KY = 110_574;
type XY = [number, number];
interface Pano {id: string; date: string; x: number; y: number}
interface Sample {x: number; y: number; nx: number; ny: number}
interface View {pano: Pano; heading: number; fov: number; seen: Set<number>; score: number}

const area = (r: XY[]) => r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const inRing = (x: number, y: number, r: XY[]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };

async function retry<V>(f: () => Promise<V>): Promise<V> { for (let i = 0; ; i++) try { return await f(); } catch (e) { if (i === 3) throw e; await new Promise(r => setTimeout(r, 1500 * (i + 1))); } }
const get = (url: string) => retry(async () => { const r = await fetch(url, {signal: AbortSignal.timeout(30_000)}); if (!r.ok) throw new Error(`${r.status} ${url}`); return Buffer.from(await r.arrayBuffer()); });

function bestView(panos: Pano[], samples: Sample[], blocked: (x0: number, y0: number, x1: number, y1: number) => boolean, height: number, taken: Set<number>): View | null {
  let best: View | null = null; const want = Math.min(38, Math.max(9, height * 0.95));
  for (const p of panos) {
    const seen = new Set<number>(); let sx = 0, sy = 0, total = 0; const vis: [number, number][] = [];
    samples.forEach((s, i) => {
      const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy), front = (dx * s.nx + dy * s.ny) / d;
      if (d > 70 || d < 2.5 || front < 0.2 || blocked(p.x, p.y, s.x + s.nx * 0.5, s.y + s.ny * 0.5)) return;
      const w = front * Math.min(1, d / want) * Math.min(1, want * 1.6 / d) * (taken.has(i) ? 0.15 : 1);
      seen.add(i); total += w; sx -= dx / d * w; sy -= dy / d * w; vis.push([-dx / d, -dy / d]);
    });
    if (!seen.size) continue;
    const heading = (Math.round(Math.atan2(sx, -sy) * 180 / Math.PI) + 360) % 360, h = heading * Math.PI / 180;
    const spread = vis.map(([x, y]) => Math.abs(Math.atan2(x * Math.cos(h) + y * Math.sin(h), x * Math.sin(h) - y * Math.cos(h)) * 180 / Math.PI)).sort((a, b) => a - b);
    const fov = Math.round(Math.min(90, Math.max(60, 2 * spread[Math.floor(spread.length * 0.9)] + 12)));
    const score = total * (1 - 0.03 * Math.max(0, 2025 - Number(p.date.slice(0, 4))));
    if (!best || score > best.score) best = {pano: p, heading, fov, seen, score};
  }
  return best;
}

async function sheet(spec: ReturnType<typeof allSpecs>[number], dir: string) {
  const file = path.join(ROOT, 'public/canal-drive', spec.modelUrl.replace(/^\.\//, '').replace(/\?.*$/, ''));
  const {soup, anchor, place} = await placedSoup(spec, file), P = soup.positions, kx = 111_320 * Math.cos(anchor[1] * Math.PI / 180);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i++) { const a = i % 3; if (P[i] < lo[a]) lo[a] = P[i]; if (P[i] > hi[a]) hi[a] = P[i]; }
  const height = hi[1], cx = (lo[0] + hi[0]) / 2, cz = (lo[2] + hi[2]) / 2, half = Math.hypot(hi[0] - lo[0], hi[2] - lo[2]) / 2, reach = Math.min(200, half + Math.max(30, height));
  const at = (x: number, z: number) => [anchor[0] + x / kx, anchor[1] - z / KY], own = new Set(spec.suppressOsmIds ?? []);
  const [w, s] = at(cx - reach, cz + reach), [e, n] = at(cx + reach, cz - reach);
  const blocks = touching(buildingsIn({w, s, e, n}), {w, s, e, n}).map(b => ({own: own.has(b.id), rings: b.rings.map(r => r.map(v => [(v[0] - anchor[0]) * kx, (anchor[1] - v[1]) * KY] as XY))}));
  let rings = blocks.filter(b => b.own).flatMap(b => b.rings);
  const boxRing: XY[] = [[lo[0], lo[2]], [hi[0], lo[2]], [hi[0], hi[2]], [lo[0], hi[2]]];
  if (!rings.length) rings = [boxRing];
  const samples: Sample[] = [];
  for (const r of rings) { const sign = area(r) > 0 ? 1 : -1; r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.8) return; const nx = sign * (q[1] - p[1]) / l, ny = -sign * (q[0] - p[0]) / l, m = Math.max(1, Math.round(l / 3)); for (let k = 0; k < m; k++) { const f = (k + 0.5) / m, x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f; if (!blocks.some(b => b.rings.some(g => inRing(x + nx * 0.7, y + ny * 0.7, g)))) samples.push({x, y, nx, ny}); } }); }
  const walls = [...blocks.flatMap(b => b.rings), ...(blocks.some(b => b.own) ? [] : [])].map(r => ({r, b: [Math.min(...r.map(p => p[0])), Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[0])), Math.max(...r.map(p => p[1]))]}));
  const blocked = (x0: number, y0: number, x1: number, y1: number) => walls.some(({r, b}) => {
    if (Math.max(x0, x1) < b[0] || Math.min(x0, x1) > b[2] || Math.max(y0, y1) < b[1] || Math.min(y0, y1) > b[3]) return false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [ax, ay] = r[j], [bx, by] = r[i], d = (x1 - x0) * (by - ay) - (y1 - y0) * (bx - ax); if (Math.abs(d) < 1e-9) continue; const t = ((ax - x0) * (by - ay) - (ay - y0) * (bx - ax)) / d, u = ((ax - x0) * (y1 - y0) - (ay - y0) * (x1 - x0)) / d; if (t > 0 && t < 1 && u >= 0 && u <= 1) return true; }
    return false;
  });
  const [lng, lat] = at(cx, cz), panos: Pano[] = JSON.parse((await get(`${API}/panoramas/?near=${lng.toFixed(6)},${lat.toFixed(6)}&radius=${Math.round(reach)}&srid=4326&page_size=1000&newest_in_range=true&timestamp_after=2019-01-01`)).toString())._embedded.panoramas
    .map((q: {pano_id: string; timestamp: string; geometry: {coordinates: number[]}}) => ({id: q.pano_id, date: q.timestamp.slice(0, 10), x: (q.geometry.coordinates[0] - anchor[0]) * kx, y: (anchor[1] - q.geometry.coordinates[1]) * KY}));
  const v1 = bestView(panos, samples, blocked, height, new Set()), v2 = v1 && bestView(panos.filter(p => p.id !== v1.pano.id), samples, blocked, height, v1.seen);
  const views = [v1, v2 && [...v2.seen].filter(i => !v1!.seen.has(i)).length > 0.12 * samples.length ? v2 : null].filter((v): v is View => !!v);
  const r = (place?.deg ?? 0) * Math.PI / 180, k = place?.scale ?? 1, o = place?.origin ?? [0, 0, 0], sx = k * (place?.mirror ? -1 : 1);
  const spin = (x: number, y: number, z: number) => [Math.cos(r) * x - Math.sin(r) * z, y, Math.sin(r) * x + Math.cos(r) * z];
  const models = [{file, rotationY: -r, scale: [sx, k, k], position: spin(-o[0] * sx, -o[1] * k, -o[2] * k)}];
  const full = Math.round(2 * H * HORIZON), tiles: {input: Buffer; left: number; top: number}[] = [];
  const raw = (img: {rgba: Uint8ClampedArray | Uint8Array; width: number; height: number}) => sharp(Buffer.from(img.rgba.buffer, img.rgba.byteOffset, img.rgba.byteLength), {raw: {width: img.width, height: img.height, channels: 4}}).removeAlpha();
  for (const [i, v] of views.entries()) {
    const h = v.heading * Math.PI / 180, vf = 2 * Math.atan(Math.tan(v.fov * Math.PI / 360) * full / W) * 180 / Math.PI;
    const photo = await sharp(await get(`${API}/thumbnail/${v.pano.id}/?heading=${v.heading}&fov=${v.fov}&width=${W}&horizon=${(1 - HORIZON).toFixed(2)}`)).resize(W, H, {fit: 'cover', position: 'top'}).toBuffer();
    const [img] = await rasteriseModels(models, [{eye: [v.pano.x, EYE, v.pano.y], target: [v.pano.x + Math.sin(h), EYE, v.pano.y - Math.cos(h)], fov: vf, width: W, height: full, near: 0.3, far: 3000}] as never, {look: 'recipe', windowGrid: true, supersample: 1});
    tiles.push({input: photo, left: 0, top: 24 + i * H}, {input: await raw(img).extract({left: 0, top: 0, width: W, height: H}).jpeg({quality: 88}).toBuffer(), left: W, top: 24 + i * H});
  }
  const rad = Math.hypot(half, height / 2), OW = 480, OH = 480, base = (views[0]?.heading ?? 0) + 180;
  const orbits = (views.length === 2 ? [28, 208] : [28]).map(t => { const a = (base + t) * Math.PI / 180, d = rad / Math.sin(16 * Math.PI / 180); return {eye: [cx + Math.sin(a) * d * 0.88, height / 2 + d * 0.47, cz - Math.cos(a) * d * 0.88], target: [cx, height / 2, cz], fov: 32, width: OW, height: OH, near: 1, far: d * 3}; });
  if (!views.length) orbits.push(...[118, 208].map(t => { const a = t * Math.PI / 180, d = rad / Math.sin(16 * Math.PI / 180); return {...orbits[0], eye: [cx + Math.sin(a) * d * 0.88, height / 2 + d * 0.47, cz - Math.cos(a) * d * 0.88]}; }));
  for (const [i, img] of (await rasteriseModels(models, orbits as never, {look: 'recipe', windowGrid: true, supersample: 1})).entries()) tiles.push({input: await raw(img).jpeg({quality: 88}).toBuffer(), left: views.length ? 2 * W : i * OW, top: 24 + (views.length ? i * OH : 0)});
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;'), title = `${spec.id} | ${spec.name} | ${(hi[0] - lo[0]).toFixed(0)}x${(hi[2] - lo[2]).toFixed(0)} m, ${height.toFixed(1)} m high | photos ${views.map(v => v.pano.date).join(', ') || 'none'}`;
  tiles.push({input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1760" height="24"><text x="6" y="17" font-family="sans-serif" font-size="15" fill="#fff">${esc(title)}</text></svg>`), left: 0, top: 0});
  const out = path.join(dir, `${spec.id.replace(/[^\w-]/g, '_')}.jpg`);
  await sharp({create: {width: 2 * W + OW, height: 24 + H * Math.max(1, views.length), channels: 3, background: '#111'}}).composite(tiles).jpeg({quality: 80}).toFile(out);
  return {id: spec.id, name: spec.name, at: [+lng.toFixed(6), +lat.toFixed(6)], heightM: +height.toFixed(1), triangles: soup.indices.length / 3, file: path.basename(out), views: views.map(v => ({pano: v.pano.id, date: v.pano.date, heading: v.heading, fov: v.fov}))};
}

const dir = arg('dir')!, ids = arg('ids')?.split(','), [shard, of] = (arg('shard') ?? '0/1').split('/').map(Number), index: unknown[] = [];
fs.mkdirSync(dir, {recursive: true});
const todo = allSpecs().filter(s => ids ? ids.includes(s.id) : !(s as {held?: boolean}).held).filter((_, i) => i % of === shard);
for (const [i, spec] of todo.entries()) {
  try { index.push(await sheet(spec, dir)); } catch (e) { index.push({id: spec.id, name: spec.name, error: String(e).slice(0, 200)}); console.error(spec.id, String(e).slice(0, 200)); }
  if (i % 25 === 24) { console.log(`${i + 1}/${todo.length}`); fs.writeFileSync(path.join(dir, `index-${shard}.json`), JSON.stringify(index)); }
}
fs.writeFileSync(path.join(dir, `index-${shard}.json`), JSON.stringify(index));
console.log(`${index.length} sheets in ${dir}`);
