/**
 * Street photos of whole rows with every house numbered, to read wall colours by eye: one photo shows up to a dozen old houses
 * beside each other, so a black or white front is judged against its neighbours and not alone.
 *
 *   node --import tsx scripts/look/row-photos.ts --at=52.375785,4.881011 --radius=200 --ids=<file> --out=artifacts/row-photos/jordaan
 *
 * `--near=18` keeps to photos from across a canal or a square. `--offline` uses the panoramas that earlier searches on this machine listed.
 * Writes `<n>.jpg` with `<n>.txt` (number, pand and the outline's corners per line). Winter photos first: no leaves before the fronts. Each house is numbered
 * once, in the photo that shows it straightest. Readings go through scripts/look/front-walls.ts (codes in front-walls.md).
 * Photos: Gemeente Amsterdam panoramas, CC BY 4.0. They stay out of the repository.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { CACHE_DIR, cachedBytes, findPands, lngLatToRd, neighbourhood, panoTracker, purgeFiles, type Footprint, type Rd } from '../pand-reference/core.ts';
import { exposedWalls, type Wall } from '../pand-reference/select.ts';
import { cameraRd, listPanosNear } from '../panoramas/pick.ts';
import { cutPerspective, loadEquirect } from '../house-frames/photo.ts';
import { aimPose, frameFor, gridConvergenceDeg, wallOutline, type WallQuad } from '../house-frames/pose.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const OUT = arg('out') ?? 'artifacts/row-photos/out', [LAT, LNG] = (arg('at') ?? '').split(',').map(Number), RADIUS = Number(arg('radius') ?? 200);
const W = 1900, H = 900, CUT_H = 560, NEAR = Number(arg('near') ?? 7), FAR = 48, MAX_TURN = 42, PER_PHOTO_M = 46;
/** A photo of one or two houses is no row: those are read one by one (scripts/industrial/front-photos.ts). */
const MIN_WORTH = 1.8;
/** These panoramas stand beside their true place (found 2026-12-31). */
const MISPLACED = ['2021-03-22'];

type Front = { id: string; wall: Wall; height: number };
type Seen = { front: Front; score: number };
const cross = (a: Rd, b: Rd, c: Rd) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
/** A house and the box round it: most sight lines miss the box. */
type Boxed = { ring: Rd[]; x0: number; x1: number; y0: number; y1: number };
const boxed = (ring: Rd[]): Boxed => ({ ring, x0: Math.min(...ring.map(p => p.x)), x1: Math.max(...ring.map(p => p.x)), y0: Math.min(...ring.map(p => p.y)), y1: Math.max(...ring.map(p => p.y)) });
const inWay = (o: Boxed, a: Rd, b: Rd) => o.x1 > Math.min(a.x, b.x) && o.x0 < Math.max(a.x, b.x) && o.y1 > Math.min(a.y, b.y) && o.y0 < Math.max(a.y, b.y);
const crosses = (p: Rd, q: Rd, a: Rd, b: Rd) => cross(p, q, a) * cross(p, q, b) < 0 && cross(a, b, p) * cross(a, b, q) < 0;

const centre = lngLatToRd([LNG, LAT]) as Rd;
const wanted = fs.readFileSync(arg('ids')!, 'utf8').trim().split(/[\s,]+/);
const footprints = [...(await findPands(wanted)).values()].filter(f => Math.hypot(f.ring[0].x - centre.x, f.ring[0].y - centre.y) < RADIUS);
const near = (o: Footprint, at: Rd, metres: number) => Math.hypot(o.ring[0].x - at.x, o.ring[0].y - at.y) < metres;
const around = new Map<string, Footprint>();
for (const f of footprints) for (const o of await neighbourhood(f.ring[0])) if (near(o, f.ring[0], 90)) around.set(o.id, o);
const neighbours = [...around.values()], fronts: Front[] = footprints.flatMap(f => exposedWalls(f, neighbours.filter(o => near(o, f.ring[0], 90)), 2.5).map(wall => ({ id: f.id.slice(-16), wall, height: f.height })));

const boxes = neighbours.map(o => boxed(o.ring));
const winter = (p: { timestamp: string }) => [11, 12, 1, 2, 3, 4].includes(Number(p.timestamp.slice(5, 7)));
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const panos = new Map<string, any>();
const spots = [-1, 0, 1].flatMap(dx => [-1, 0, 1].map(dy => ({ x: centre.x + dx * RADIUS * 0.66, y: centre.y + dy * RADIUS * 0.66 })));
/** Every panorama any earlier search on this machine returned (`--offline`): the city's search is down for hours at a time, its pictures are not. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function listedBefore(): any[] {
  return fs.readdirSync(CACHE_DIR).filter(f => f.endsWith('.json')).flatMap(f => {
    try { return JSON.parse(fs.readFileSync(path.join(CACHE_DIR, f), 'utf8'))?._embedded?.panoramas ?? []; } catch { return []; }
  }).filter(p => { const c = cameraRd(p); return p.timestamp >= '2017' && Math.hypot(c.x - centre.x, c.y - centre.y) < RADIUS * 1.5; });
}
const listed = process.argv.includes('--offline') ? listedBefore() : (await Promise.all(spots.map(at => listPanosNear(at, RADIUS * 0.5, { timestampAfter: '2017-01-01', pageSize: 1000 })))).flat();
for (const p of listed)
  if (winter(p) && !MISPLACED.includes(p.timestamp.slice(0, 10))) {
    // The newest photo on every 4 metres of street.
    const c = cameraRd(p), spot = `${Math.round(c.x / 4)},${Math.round(c.y / 4)}`;
    if (!panos.has(spot) || panos.get(spot).timestamp < p.timestamp) panos.set(spot, p);
  }
console.log(`${footprints.length} houses, ${panos.size} winter panoramas`);

function visible(cam: Rd): Seen[] {
  const reach = fronts.filter(f => Math.hypot(cam.x - f.wall.mid.x, cam.y - f.wall.mid.y) < FAR);
  if (reach.length < 2) return [];
  const close = boxes.filter(o => Math.hypot(o.ring[0].x - cam.x, o.ring[0].y - cam.y) < FAR + 25);
  return reach.flatMap(front => {
    const { mid, nx, ny } = front.wall, d = Math.hypot(cam.x - mid.x, cam.y - mid.y);
    if (d < NEAR || d > FAR) return [];
    const turn = Math.acos(Math.min(1, Math.abs((cam.x - mid.x) * nx + (cam.y - mid.y) * ny) / d)) * 180 / Math.PI;
    if (turn > MAX_TURN) return [];
    const short = { x: mid.x + (cam.x - mid.x) * 0.06, y: mid.y + (cam.y - mid.y) * 0.06 };
    if (close.some(o => inWay(o, cam, short) && o.ring.some((a, i) => crosses(cam, short, a, o.ring[(i + 1) % o.ring.length])))) return [];
    return [{ front, score: Math.cos(turn * Math.PI / 180) * Math.min(1, d / 16) }];
  });
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const available = (pano: any) => cachedBytes(pano._links.equirectangular_medium.href, '.jpg').then(() => true, () => false);
/** The stretch of one row a photo can hold: fronts that look the same way, within PER_PHOTO_M. */
function stretches(seen: Seen[]): Seen[][] {
  return seen.map(s => seen.filter(o => s.front.wall.nx * o.front.wall.nx + s.front.wall.ny * o.front.wall.ny > 0.93 && Math.hypot(s.front.wall.mid.x - o.front.wall.mid.x, s.front.wall.mid.y - o.front.wall.mid.y) < PER_PHOTO_M / 2
    && Math.abs((o.front.wall.mid.x - s.front.wall.mid.x) * s.front.wall.nx + (o.front.wall.mid.y - s.front.wall.mid.y) * s.front.wall.ny) < 5));
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let shots: { pano: any; seen: Seen[] }[] = [...panos.values()].flatMap(pano => stretches(visible(cameraRd(pano))).map(seen => ({ pano, seen })));
const chosen: typeof shots = [], planned = new Set<string>();
for (;;) {
  const worth = (s: { seen: Seen[] }) => s.seen.reduce((n, o) => n + (planned.has(o.front.id) ? 0 : o.score), 0);
  let best = shots[0], top = 0;
  for (const s of shots) { const w = worth(s); if (w > top) { top = w; best = s; } }
  if (top < MIN_WORTH) break;
  // The search still lists photos whose picture is gone (April 2023): take the next best place instead.
  if (!(await available(best.pano))) { shots = shots.filter(s => s.pano !== best.pano); continue; }
  chosen.push({ pano: best.pano, seen: best.seen.filter(o => !planned.has(o.front.id)) });
  for (const o of best.seen) planned.add(o.front.id);
}
console.log(`${planned.size} houses on ${chosen.length} photos`);
fs.mkdirSync(OUT, { recursive: true }); panoTracker.touched = new Set();
let houses = 0, next = 0;
async function draw(n: number): Promise<void> {
  const { pano, seen } = chosen[n], image = await loadEquirect(pano, 'medium').catch(() => null);
  if (!image) { console.log(`${n}: no image`); return; }
  const lngLat = pano.geometry.coordinates.slice(0, 2) as [number, number];
  const w0 = seen[0].front.wall, ux = (w0.b.x - w0.a.x) / w0.len, uy = (w0.b.y - w0.a.y) / w0.len;
  const along = (p: Rd) => (p.x - w0.a.x) * ux + (p.y - w0.a.y) * uy, ends = seen.flatMap(o => [along(o.front.wall.a), along(o.front.wall.b)]);
  const lo = Math.min(...ends), hi = Math.max(...ends), at = (t: number) => ({ x: w0.a.x + ux * t, y: w0.a.y + uy * t });
  const pose = aimPose({ lngLat }, { a: at(lo), b: at(hi), heightM: Math.max(...seen.map(o => o.front.height)) }, { width: W, height: H }), frame = frameFor(pose);
  const photo = cutPerspective(image, frame, gridConvergenceDeg(lngLat)), lines: string[] = [], marks: string[] = [];
  for (const { front } of [...seen].sort((a, b) => along(a.front.wall.mid) - along(b.front.wall.mid))) {
    const quad: WallQuad = { a: front.wall.a, b: front.wall.b, heightM: front.height }, line = wallOutline(frame, pose, quad).filter(p => p !== null);
    if (line.length < 4 || lines.some(l => l.includes(front.id))) continue;
    const corners = line.map(p => `${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(' ');
    lines.push(`${lines.length + 1} ${front.id} ${corners}`);
    const x = line.reduce((s, p) => s + p.x, 0) / line.length, y = Math.max(26, Math.min(...line.map(p => p.y)) - 4);
    marks.push(`<polygon points="${corners}" fill="none" stroke="#ff00c8" stroke-width="2"/><rect x="${x - 17}" y="${y - 24}" width="34" height="28" fill="#000"/><text x="${x}" y="${y - 3}" font-size="22" fill="#fff" text-anchor="middle" font-family="sans-serif">${lines.length}</text>`);
  }
  const name = String(n).padStart(3, '0'); houses += lines.length;
  const marked = await sharp(Buffer.from(photo.data), { raw: { width: W, height: H, channels: 3 } }).composite([{ input: Buffer.from(`<svg width="${W}" height="${H}">${marks.join('')}</svg>`) }]).png().toBuffer();
  await sharp(marked).extract({ left: 0, top: 0, width: W, height: CUT_H }).jpeg({ quality: 86 }).toFile(path.join(OUT, `${name}.jpg`));
  fs.writeFileSync(path.join(OUT, `${name}.txt`), `${lines.join('\n')}\n`);
}
await Promise.all(Array.from({ length: 4 }, async () => { while (next < chosen.length) await draw(next++); }));
await purgeFiles(panoTracker.touched);
console.log(`${houses} of ${footprints.length} houses on ${chosen.length} photos in ${OUT}`);
