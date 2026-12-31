/**
 * Street photos of the city's offices, halls and works, twenty to a sheet with the building outlined, to be read by eye.
 *
 *   node --import tsx scripts/industrial/front-photos.ts [--class=office] [--limit=n] [--ids=a,b] [--shard=i/n] [--out=artifacts/industrial-fronts/office] [--straight]
 *
 * David Ricardostraat, 2026-12-22: a sand-coloured stone office drew as a pale grey glass one. The measured post-war walls
 * (buurtProfiles/modern-pand-walls.json) hold 232 of the 3,575 offices. A pixel reader was tried here first and dropped:
 * concrete in open shade is as blue as glass, and only the eye tells them apart. The readings go in
 * src/canalRecall/industrial/office-fronts.json, one code per building (officeFronts.ts).
 *
 * Resumable: buildings already photographed (index.json) are skipped. Panoramas are deleted once cut.
 * Photos: Gemeente Amsterdam panoramas, CC BY 4.0.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { findPands, neighbourhood, normId, panoTracker, purgeFiles, type Footprint } from '../pand-reference/core.ts';
import { listPanosNear } from '../panoramas/pick.ts';
import { exposedWalls, rankPanos, type PanoPick, type RankWindow, type Wall } from '../pand-reference/select.ts';
import { cutPerspective, loadEquirect } from '../house-frames/photo.ts';
import { aimPose, frameFor, gridConvergenceDeg, wallOutline } from '../house-frames/pose.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const CLASS = arg('class') ?? 'office', OUT = arg('out') ?? `artifacts/industrial-fronts/${CLASS}`, INDEX = path.join(OUT, 'index.json');
/** Offices stand back behind lawns and car parks: further off than a house front's 35 m. */
/** `--straight`: only from right in front, so a narrow house's outline never lands on the house next door. */
const WINDOW: RankWindow = process.argv.includes('--straight') ? { minD: 4, maxD: 60, strict: [6, 30], maxObliquityDeg: 32, usableObliquityDeg: 22 } : { minD: 6, maxD: 75, strict: [10, 45], maxObliquityDeg: 55, usableObliquityDeg: 45 };
/** The middle of a long front: enough bays to read, and a lens that keeps its pixels. */
const WALL_MAX_M = 34;
/** A kiosk or a pump house says nothing about a street. */
const MIN_HEIGHT_M = 4.5;
const [SHARD, SHARDS] = (arg('shard') ?? '0/1').split('/').map(Number);
const W = 960, H = 600, CELL_W = 480, CELL_H = 250, COLS = 4, ROWS = 5;
type Row = { pand: string; pano?: string; captured?: string; distM?: number; skipped?: string };

/** The longest wall with a straight, recent view of it: length counts most, so a side wall never stands in for the front. */
async function viewOf(fp: Footprint): Promise<{ wall: Wall; pano: PanoPick } | null> {
  const centre = { x: fp.ring.reduce((s, p) => s + p.x, 0) / fp.ring.length, y: fp.ring.reduce((s, p) => s + p.y, 0) / fp.ring.length };
  const walls = exposedWalls(fp, await neighbourhood(centre)).sort((a, b) => b.len - a.len).slice(0, 5);
  const reach = Math.max(...fp.ring.map(p => Math.hypot(p.x - centre.x, p.y - centre.y))) + 60;
  // One question per building, recent captures first; the whole archive only when they show nothing.
  for (const timestampAfter of ['2023-01-01', undefined]) {
    const view = best(walls, await listPanosNear(centre, Math.min(reach, 160), { timestampAfter }));
    if (view) return view;
  }
  return null;
}
function best(walls: Wall[], panos: unknown[]): { wall: Wall; pano: PanoPick } | null {
  let best: { wall: Wall; pano: PanoPick; score: number } | null = null;
  for (const wall of walls) {
    const pano = rankPanos(wall, panos, WINDOW)[0];
    if (!pano) continue;
    const score = Math.min(wall.len, 40) - pano.distM * 0.4 - pano.obliquityDeg * 0.3;
    if (!best || score > best.score) best = { wall, pano, score };
  }
  return best;
}
async function photograph(pand: string, fp: Footprint | undefined): Promise<Row> {
  if (!fp) return { pand, skipped: 'not in the tiles' };
  const view = await viewOf(fp);
  if (!view) return { pand, skipped: 'no view from a street' };
  const { wall: w, pano } = view, image = await loadEquirect(pano.record, 'small');
  if (!image) return { pand, skipped: 'no image' };
  const half = Math.min(WALL_MAX_M, w.len) / 2, ux = (w.b.x - w.a.x) / w.len, uy = (w.b.y - w.a.y) / w.len;
  const quad = { a: { x: w.mid.x - ux * half, y: w.mid.y - uy * half }, b: { x: w.mid.x + ux * half, y: w.mid.y + uy * half }, heightM: Math.min(fp.height, 40) };
  const lngLat = pano.record.geometry.coordinates.slice(0, 2) as [number, number];
  const pose = aimPose({ lngLat }, quad, { width: W, height: H }), frame = frameFor(pose), photo = cutPerspective(image, frame, gridConvergenceDeg(lngLat));
  const line = wallOutline(frame, pose, quad).filter(p => p !== null).map(p => `${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(' ');
  const svg = Buffer.from(`<svg width="${W}" height="${H}"><polygon points="${line}" fill="none" stroke="#ff00c8" stroke-width="3"/></svg>`);
  const cut = await sharp(Buffer.from(photo.data), { raw: { width: W, height: H, channels: 3 } }).composite([{ input: svg }]).png().toBuffer();
  // The car roof and the road fill the foot of every cut.
  await sharp(cut).extract({ left: 0, top: 0, width: W, height: Math.round(W * CELL_H / CELL_W) }).resize(CELL_W, CELL_H).jpeg({ quality: 86 }).toFile(path.join(OUT, `${pand}.jpg`));
  return { pand, pano: pano.panoId, captured: pano.timestamp.slice(0, 10), distM: +pano.distM.toFixed(1) };
}
async function sheets(rows: Row[]): Promise<number> {
  const shown = rows.filter(r => !r.skipped), per = COLS * ROWS, dir = path.join(OUT, 'sheets');
  fs.mkdirSync(dir, { recursive: true });
  for (let s = 0; s * per < shown.length; s++) {
    if (fs.existsSync(path.join(dir, `${String(s).padStart(3, '0')}.txt`)) && fs.readFileSync(path.join(dir, `${String(s).padStart(3, '0')}.txt`), 'utf8').split('\n').length === per) continue;
    const cells = shown.slice(s * per, (s + 1) * per);
    const label = (n: number) => Buffer.from(`<svg width="52" height="30"><rect width="52" height="30" fill="#000"/><text x="5" y="23" font-size="22" fill="#fff" font-family="sans-serif">${n + 1}</text></svg>`);
    await sharp({ create: { width: COLS * (CELL_W + 6), height: ROWS * (CELL_H + 6), channels: 3, background: '#fff' } })
      .composite(cells.flatMap((r, i) => { const left = i % COLS * (CELL_W + 6), top = Math.floor(i / COLS) * (CELL_H + 6); return [{ input: path.join(OUT, `${r.pand}.jpg`), left, top }, { input: label(i), left, top }]; }))
      .jpeg({ quality: 84 }).toFile(path.join(dir, `${String(s).padStart(3, '0')}.jpg`));
    fs.writeFileSync(path.join(dir, `${String(s).padStart(3, '0')}.txt`), cells.map(r => r.pand).join('\n'));
  }
  return Math.ceil(shown.length / per);
}

fs.mkdirSync(OUT, { recursive: true });
const table = (JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/industrial-buildings.json', 'utf8')) as { ids: Record<string, string> }).ids;
const rows = new Map<string, Row>((fs.existsSync(INDEX) ? JSON.parse(fs.readFileSync(INDEX, 'utf8')) as Row[] : []).map(r => [r.pand, r]));
const known = arg('ids')?.split(',') ?? Object.keys(table).filter(k => table[k] === CLASS).map(k => k.slice(-16));
const footprints = await findPands(known), save = () => fs.writeFileSync(INDEX, JSON.stringify([...rows.values()]));
/** Biggest front first: what a rider sees most of is read first. */
const frontM2 = (fp: Footprint) => fp.height * Math.max(...fp.ring.map((p, i) => { const q = fp.ring[(i + 1) % fp.ring.length]; return Math.hypot(q.x - p.x, q.y - p.y); }));
const ids = known.flatMap(id => { const fp = footprints.get(normId(id)); return fp && (arg('ids') || fp.height >= MIN_HEIGHT_M) ? [{ id, m2: frontM2(fp) }] : []; })
  .sort((a, b) => b.m2 - a.m2 || a.id.localeCompare(b.id)).map(r => r.id).filter((id, i) => i % SHARDS === SHARD && !rows.has(id)).slice(0, Number(arg('limit') ?? Infinity));
let next = 0; panoTracker.touched = new Set();
await Promise.all(Array.from({ length: 6 }, async () => {
  while (next < ids.length) {
    const id = ids[next++];
    try { rows.set(id, await photograph(id, footprints.get(normId(id)))); } catch (e) { console.error(id, (e as Error).message.slice(0, 120)); }
    if (next % 100 === 0) { save(); await sheets([...rows.values()]); console.log(`${next} of ${ids.length}`); const old = panoTracker.touched!; panoTracker.touched = new Set(); setTimeout(() => void purgeFiles(old), 60_000).unref(); }
  }
}));
save(); await purgeFiles(panoTracker.touched);
const all = [...rows.values()];
console.log(`${all.filter(r => !r.skipped).length} photographed, ${all.filter(r => r.skipped).length} without a view, ${await sheets(all)} sheets in ${OUT}/sheets`);
