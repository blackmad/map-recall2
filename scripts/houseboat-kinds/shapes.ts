// Every houseboat's shape above its deck, from the national height model (AHN4 surface, 0.5 m cells):
// src/canalRecall/houseboatShape.ts readShape over each outline, written under `shapes` in houseboat-looks.json.
//   npx tsx scripts/houseboat-kinds/shapes.ts [--dry]
// About a minute with the tiles in .cache/bag-gaps-ahn, some 500 MB of range reads without. A boat the model cannot
// read (a tree over it, a berth filled since the flight) takes the shape of a read boat of its kind and size.
// The heights alone put floors where branches hang over a roof, so water-read.json (looks/tops.py) settles what stands
// on each boat (settleVolumes), and the hull its photo shows goes to `forms` where it differs from the extract's.
import fs from 'node:fs';
import { lngLatToRd } from '../../src/canalRecall/facade/rdNew.ts';
import { packShape, readShape, settleVolumes, type BoatReading, type BoatShape, type BoatTop, type BoatVolume } from '../../src/canalRecall/houseboatShape.ts';
import { houseboatFrame, houseboatReceipt, type Houseboat, type HouseboatKind } from '../../src/canalRecall/houseboats.ts';
import { ahnTile, dsmSampler } from './ahn.ts';

const LOOKS = 'public/data/extracts/amsterdam/houseboat-looks.json';
/** Canal water lies about 0.4 m under NAP. */
const WATER_NAP = -0.4;
const boats: Houseboat[] = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/houseboats.json', 'utf8')).boats;
const hash = (s: string) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };

const WATER: Record<string, { hull?: 'ship' | 'flat'; top?: BoatTop; at?: number | 'middle' }> = JSON.parse(fs.readFileSync('scripts/houseboat-kinds/water-read.json', 'utf8')).boats;
const LEVELS: Record<string, number> = JSON.parse(fs.readFileSync('scripts/houseboat-kinds/storey-levels.json', 'utf8')).boats;
const forms = new Map<string, HouseboatKind>();
/** The kind the photo from the water shows, where it is another than the one drawn. A wide or squat outline read as a ship had one moored in front. */
const kindOf = (id: string, draw: HouseboatKind, L: number, W: number): HouseboatKind => {
  const { hull, top } = WATER[id] ?? {};
  if (hull === 'flat' && draw !== 'ark') return 'ark';
  if (hull === 'ship' && draw === 'ark' && L / W >= 2.8 && W <= 7) return L >= 18 && (top === 'open' || top === 'wheelhouse') ? 'barge' : 'hullbox';
  return draw;
};

const jobs = boats.flatMap(boat => {
  const origin = { lng: boat.ring[0][0], lat: boat.ring[0][1] }, frame = boat.stale ? null : houseboatFrame(boat, origin);
  if (!frame) return [];
  const { draw: before, form } = houseboatReceipt(boat, frame);
  if (before === 'hidden' || before === 'pontoon') return [];
  const draw = form === 'override' ? before : kindOf(boat.id, before, frame.length, frame.width);
  if (draw !== before) forms.set(boat.id, draw);
  const kx = 111_320 * Math.cos(origin.lat * Math.PI / 180), ky = 110_540;
  const rd = (a: number, b: number) => { const p = lngLatToRd([origin.lng + (frame.cx + frame.ux * a + frame.vx * b) / kx, origin.lat + (frame.cy + frame.uy * a + frame.vy * b) / ky]); return [p.x, p.y] as const; };
  const ring = boat.ring.map(p => lngLatToRd(p)), xs = ring.map(p => p.x), ys = ring.map(p => p.y);
  return [{ boat, frame, draw, rd, box: [Math.min(...xs) - 4, Math.min(...ys) - 4, Math.max(...xs) + 4, Math.max(...ys) + 4] as [number, number, number, number] }];
});

const tiles = new Set<string>();
for (const { box: [x0, y0, x1, y1] } of jobs) for (let i = Math.floor(x0 / 200); i <= Math.floor(x1 / 200); i++) for (let j = Math.floor(y0 / 200); j <= Math.floor(y1 / 200); j++) tiles.add(`${i}:${j}`);
const queue = [...tiles];
await Promise.all(Array.from({ length: 8 }, async () => { for (let k = queue.shift(); k; k = queue.shift()) { const [i, j] = k.split(':').map(Number); await ahnTile(i, j); } }));

const shapes = new Map<string, BoatShape>();
const headingOf = (f: { ux: number; uy: number }) => (Math.atan2(f.ux, f.uy) * 180 / Math.PI + 360) % 360;
for (const { boat, frame, rd, box } of jobs) {
  const at = await dsmSampler(box), nu = Math.max(4, Math.round(frame.length / 0.5)), nv = Math.max(4, Math.round(frame.width / 0.5));
  const grid = Array.from({ length: nv }, (_, j) => Array.from({ length: nu }, (_, i) => {
    const [x, y] = rd((i + 0.5) / nu * frame.length - frame.length / 2, (j + 0.5) / nv * frame.width - frame.width / 2), h = at(x, y);
    return Number.isFinite(h) ? h - WATER_NAP : null;
  }));
  const volumes = readShape(grid, frame.length, frame.width);
  if (volumes) shapes.set(boat.id, { heading: headingOf(frame), from: 'height', volumes });
}
const read = jobs.filter(j => shapes.has(j.boat.id)), borrowed = new Map<string, string>();
for (const job of jobs) {
  if (shapes.has(job.boat.id)) continue;
  const { length: L, width: W } = job.frame, gable = job.boat.roofShape === 'gable' || job.boat.roof === 'gabled';
  const near = read.filter(r => r.draw === job.draw && (!gable || shapes.get(r.boat.id)!.volumes.some(v => v.roof === 'gable')))
    .map(r => ({ r, d: Math.abs(Math.log(r.frame.length / L)) + Math.abs(Math.log(r.frame.width / W)) })).sort((a, b) => a.d - b.d).slice(0, 12);
  const { r } = near[Math.floor(hash(`shape:${job.boat.id}`) * near.length)], ka = L / r.frame.length, kb = W / r.frame.width;
  borrowed.set(job.boat.id, r.boat.id);
  shapes.set(job.boat.id, { heading: headingOf(job.frame), from: 'like', volumes: shapes.get(r.boat.id)!.volumes.map(v => ({ ...v, a0: v.a0 * ka, a1: v.a1 * ka, b0: v.b0 * kb, b1: v.b1 * kb })) });
}

// What stands on the boat, by its photo; a borrowed shape comes with what its own boat's photo shows.
const tally: Record<string, number> = {};
for (const { boat, frame, draw } of jobs) {
  const shape = shapes.get(boat.id)!, own = WATER[boat.id], like = borrowed.get(boat.id), seen = own?.top ? own : like ? WATER[like] : undefined;
  const heading = like && seen !== own ? shapes.get(like)!.heading : shape.heading, turn = typeof seen?.at === 'number' ? Math.cos((seen.at - heading) * Math.PI / 180) : 0;
  const top = draw === 'ark' && (seen?.top === 'wheelhouse' || seen?.top === 'open') ? 'none' : seen?.top ?? null;
  const reading: BoatReading = { hull: draw === 'ark' ? 'flat' : 'ship', top, end: seen?.at === 'middle' ? 0 : turn ? (Math.sign(turn) as 1 | -1) : null, levels: LEVELS[boat.id] ?? boat.levels };
  shape.volumes = settleVolumes(shape.volumes, frame.length, frame.width, reading);
  const stands = (role: BoatVolume['role']) => shape.volumes.some(v => v.role === role);
  const key = `${draw} ${own?.top ? 'photo' : 'no photo'}: ${stands('upper') ? 'two floors' : stands('wheelhouse') ? 'wheelhouse' : 'one roof'}`;
  tally[key] = (tally[key] ?? 0) + 1;
}
console.log(tally, `${forms.size} hulls changed`);

const count = (test: (s: BoatShape) => boolean) => [...shapes.values()].filter(test).length;
console.log(`${jobs.length} boats: ${count(s => s.from === 'height')} measured, ${count(s => s.from === 'like')} like another; ${count(s => s.volumes.length > 1)} with more than one roof; ${count(s => s.volumes.some(v => v.roof === 'gable'))} pitched, ${count(s => s.volumes.some(v => v.roof === 'lean'))} sloping`);
if (!process.argv.includes('--dry')) {
  const { version, source, looks, windows } = JSON.parse(fs.readFileSync(LOOKS, 'utf8'));
  const lines = (o: object) => `{\n${Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}`;
  fs.writeFileSync(LOOKS, `{"version":${version},"source":${JSON.stringify(source)},\n"looks":${lines(looks)},\n"shapes":${lines(Object.fromEntries([...shapes].sort(([a], [b]) => a < b ? -1 : 1).map(([id, s]) => [id, packShape(s)])))},\n"forms":${lines(Object.fromEntries([...forms].sort(([a], [b]) => a < b ? -1 : 1)))}${windows ? `,\n"windows":${lines(windows)}` : ''}}\n`);
}
