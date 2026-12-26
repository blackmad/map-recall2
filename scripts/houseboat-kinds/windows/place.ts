// The windows read off the photos (read.py), put on their boats: written under `windows` in houseboat-looks.json.
//   npx tsx scripts/houseboat-kinds/windows/place.ts <windows.json | labels.json> [--dry]
// Needs .cache/houseboat-looks/waterpanos.json (looks/list.py), for where each photo was taken.
import fs from 'node:fs';
import { packWindows, placeOpenings, type ReadOpening } from '../../../src/canalRecall/houseboatWindows.ts';
import { unpackShape, volumesIn } from '../../../src/canalRecall/houseboatShape.ts';
import { placeVolumes } from '../../../src/canalRecall/houseboatVolumes.ts';
import { syntheticShipPlan } from '../../../src/canalRecall/houseboatShipPlan.ts';
import { withLooks } from '../../../src/canalRecall/houseboatLook.ts';
import { houseboatFrame, houseboatReceipt, type Houseboat } from '../../../src/canalRecall/houseboats.ts';

const LOOKS = 'public/data/extracts/amsterdam/houseboat-looks.json', HERE = 'scripts/houseboat-kinds/windows';
const json = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
type Answer = { openings: ReadOpening[]; sure: boolean; by: string };
/** The labelled boats as if a model had read them, to look at the drawing alone. */
const fromLabels = (list: { boat: string; openings?: [number, number][] }[]): Record<string, Answer> =>
  Object.fromEntries(list.filter(l => l.openings).map(l => [l.boat, { sure: true, by: 'eye', openings: l.openings!.map(([left, right], i, all) => ({ left, right, kind: 'window' as const, row: all.slice(0, i).some(([p, q]) => Math.min(q, right) - Math.max(p, left) > 1) ? 'upper' as const : 'lower' as const })) }]));

const input = json(process.argv[2]).boats, answers: Record<string, Answer> = Array.isArray(input) ? fromLabels(input) : input;
const looks = json(LOOKS), photos: Record<string, [string, number, number]> = json(`${HERE}/photos.json`).boats;
const cameras = new Map<string, [number, number]>(json('.cache/houseboat-looks/waterpanos.json').map((p: [string, string, number, number]) => [p[0], [p[2], p[3]]]));
const boats: Houseboat[] = withLooks(json('public/data/extracts/amsterdam/houseboats.json').boats, looks);

const out: Record<string, number[]> = {}, tally: Record<string, number> = {}, lost: string[] = [];
const count = (key: string, n = 1) => { tally[key] = (tally[key] ?? 0) + n; };
for (const boat of boats) {
  const answer = answers[boat.id];
  if (!answer) continue;
  const origin = { lng: boat.ring[0][0], lat: boat.ring[0][1] }, frame = boat.stale ? null : houseboatFrame(boat, origin), shape = unpackShape(boat.shape);
  const { draw, hull } = houseboatReceipt(boat, frame);
  if (!frame || !shape || draw === 'hidden' || draw === 'pontoon') { count('boats not drawn with cabins'); continue; }
  if (!answer.openings.length) { count('boats without a window read, left to the generator'); continue; }
  const { length: L, width: W, ux, uy, vx, vy } = frame, [pano, heading, fov] = photos[boat.id], [lng, lat] = cameras.get(pano)!;
  const cabins = placeVolumes({ kind: draw, L, W, hullTop: 0.6, plan: hull === 'synthetic' ? syntheticShipPlan(L, W, 1) : frame.local }, volumesIn(shape, ux, uy));
  const x = (lng - origin.lng) * 111_320 * Math.cos(origin.lat * Math.PI / 180) - frame.cx, y = (lat - origin.lat) * 110_540 - frame.cy, sin = Math.sin(heading * Math.PI / 180), cos = Math.cos(heading * Math.PI / 180);
  const placed = placeOpenings({ a: x * ux + y * uy, b: x * vx + y * vy, da: sin * ux + cos * uy, db: sin * vx + cos * vy, fov }, cabins, answer.openings);
  count('openings read', answer.openings.length);
  if (!placed?.windows.openings.length) { count('boats seen from an end, left to the generator'); count('openings read, not drawn', answer.openings.length); lost.push(boat.id); continue; }
  // Most of what was read has no place on this boat: the photo and the outline are not of one boat, or not of today's.
  if (placed.left > answer.openings.length / 2) { count('boats that do not fit their photo, left to the generator'); count('openings read, not drawn', answer.openings.length); lost.push(boat.id); continue; }
  // A wall half hidden behind branches or another boat: a window or two found on it are not all it has.
  if (!answer.sure && placed.windows.openings.length < 4) { count('boats half hidden, left to the generator'); count('openings read, not drawn', answer.openings.length); continue; }
  count('boats with their own windows'); count('openings placed', placed.windows.openings.length); count('openings read, not drawn', placed.left);
  out[boat.id] = packWindows((Math.atan2(ux, uy) * 180 / Math.PI + 360) % 360, placed.windows);
}
console.log(tally); console.log(`not placed: ${lost.length}`, lost.slice(0, 12).join(' '));
if (!process.argv.includes('--dry')) {
  const { looks: colours, shapes, forms, ...head } = looks, rows = (o: object) => `{\n${Object.entries(o).sort(([a], [b]) => a < b ? -1 : 1).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}`;
  delete head.windows;
  fs.writeFileSync(LOOKS, `${JSON.stringify(head).slice(0, -1)},\n"looks":${rows(colours)},\n"shapes":${rows(shapes)},\n"forms":${rows(forms)},\n"windows":${rows(out)}}\n`);
}
