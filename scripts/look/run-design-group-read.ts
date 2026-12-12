/**
 * One design per run, pass 2 (lane A2, 2026-12-12): a seeded sample of design groups (3+ members) and group boundaries
 * (party-wall neighbours of one run in two groups), each cut from the nearest city panorama (open data,
 * data.amsterdam.nl) for a read: is the group one design; is the boundary a change of design?
 *
 * A group cut is aimed at the middle of its members and wide enough to hold its two end members; a boundary cut is aimed
 * at the shared party wall, marked with a thin red line down the middle. Writes <out>/<kind>-<n>.jpg, a contact sheet
 * and targets.json (pand ids per cut).
 *
 *   node --import tsx scripts/look/run-design-group-read.ts <out dir> <tile>:<groups.json>:<census.json> [...] [--n 10] [--seed 7]
 */
import '../house-frames/env.ts';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { lngLatToRd } from '../pand-reference/core.ts';
import { cameraRd, listPanosNear, captureYear } from '../panoramas/pick.ts';
import { frameFor, gridConvergenceDeg, projectRd, PANO_EYE_HEIGHT_M, type FramePose } from '../house-frames/pose.ts';
import { cutPerspective, loadEquirect } from '../house-frames/photo.ts';
import { partyWallPairs } from '../../src/canalRecall/look/wallRows.ts';
import { PreviewSession } from '../house-preview/preview.ts';
import { asPolygons } from '../../src/canalRecall/threeBuildingFeatures.ts';

const args = process.argv.slice(2), opt = (k: string, d: string) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const out = args[0], inputs = args.slice(1).filter(a => a.includes(':') && !a.startsWith('--'));
const N = Number(opt('--n', '10')), SEED = Number(opt('--seed', '7'));
fs.mkdirSync(out, { recursive: true });
const short = (id: unknown) => String(id).replace(/^.*\./, '');
let s = SEED >>> 0; const rnd = () => { s = (Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return s / 2 ** 32; };
const shuffle = <T>(xs: T[]) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

type Member = { id: string; group: string; described: string | null; widthM: number | null; rule: string };
/** --segments: sample only segment groups and boundaries between two Ordekaart segments (the segments-only fallback). */
const SEGMENTS_ONLY = args.includes('--segments');
type Target = { kind: 'group' | 'boundary' | 'row'; tile: string; run: string; ids: string[]; groups: string[] };
const session = new PreviewSession('photo');
const ringOf = new Map<string, [number, number][]>();
const groupTargets: Target[] = [], boundaryTargets: Target[] = [];
for (const inp of inputs) {
  const [tile, gFile] = inp.split(':');
  const groups = JSON.parse(fs.readFileSync(gFile, 'utf8')) as Record<string, { members: Member[] }>;
  for (const r of await session.rows(tile)) ringOf.set(short(r.styled.properties.id), (asPolygons(r.styled.geometry)[0]?.[0] ?? []) as [number, number][]);
  for (const [run, { members }] of Object.entries(groups)) {
    const gen = members.filter(m => !m.described && ringOf.has(m.id));
    const byGroup = new Map<string, string[]>(); for (const m of gen) byGroup.set(m.group, [...byGroup.get(m.group) ?? [], m.id]);
    for (const [g, ids] of byGroup) if (ids.length >= 3 && (!SEGMENTS_ONLY || gen.find(m => m.id === ids[0])!.rule === 'segment')) groupTargets.push({ kind: 'group', tile, run, ids, groups: [g] });
    const pairs = partyWallPairs(gen.map(m => ({ id: m.id, ring: ringOf.get(m.id)!, year: null })));
    for (const [i, j] of pairs) if (gen[i].group !== gen[j].group && gen[i].widthM && gen[j].widthM && (!SEGMENTS_ONLY || (gen[i].rule === 'segment' && gen[j].rule === 'segment'))) boundaryTargets.push({ kind: 'boundary', tile, run, ids: [gen[i].id, gen[j].id], groups: [gen[i].group, gen[j].group] });
  }
}
const kx = 111320 * Math.cos(52.37 * Math.PI / 180), ky = 110540;
const centroid = (id: string) => { const r = ringOf.get(id)!; return [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length] as [number, number]; };
/** The shared party wall's midpoint of two pands (nearest vertex pair midpoint, a good enough aim point). */
const sharedPoint = (a: string, b: string): [number, number] => {
  let best: [number, number] = centroid(a), d = Infinity;
  for (const p of ringOf.get(a)!) for (const q of ringOf.get(b)!) { const e = Math.hypot((p[0] - q[0]) * kx, (p[1] - q[1]) * ky); if (e < d) { d = e; best = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; } }
  // Two shared vertices make the wall: the midpoint of the two closest coincident ones on each end. Use the mean of the
  // coincident vertices (within 0.6 m).
  const co = ringOf.get(a)!.filter(p => ringOf.get(b)!.some(q => Math.hypot((p[0] - q[0]) * kx, (p[1] - q[1]) * ky) < 0.6));
  return co.length ? [co.reduce((x, p) => x + p[0], 0) / co.length, co.reduce((x, p) => x + p[1], 0) / co.length] : best;
};
const bearing = (from: { x: number; y: number }, to: { x: number; y: number }) => (Math.atan2(to.x - from.x, to.y - from.y) * 180 / Math.PI + 360) % 360;

const ROW_COLOURS = [[40, 255, 60], [255, 40, 255], [255, 230, 0], [0, 230, 255], [255, 140, 0], [255, 255, 255]];
async function cut(t: Target, name: string): Promise<{ file: string; panoId: string; distM: number } | null> {
  const aimLL = t.kind === 'boundary' ? sharedPoint(t.ids[0], t.ids[1]) : centroid(t.ids[Math.floor(t.ids.length / 2)]);
  const aim = lngLatToRd(aimLL);
  const panos = (await listPanosNear(aimLL, 35)).map(p => { const r = cameraRd(p); return { p, r, d: Math.hypot(r.x - aim.x, r.y - aim.y), year: captureYear(p) }; })
    .filter(c => c.d >= 9 && c.d <= 30).sort((a, b) => Math.abs(a.d - 18) - Math.abs(b.d - 18));
  if (!panos.length) return null;
  const pick = panos[0], img = await loadEquirect(pick.p, 'medium');
  if (!img) return null;
  const pll: [number, number] = [pick.p.geometry.coordinates[0], pick.p.geometry.coordinates[1]];
  const hd = bearing(pick.r, aim);
  let hfov = Number(process.env.HFOV ?? 80);
  if (t.kind !== 'boundary') { const ends = [t.ids[0], t.ids[t.ids.length - 1]].map(id => bearing(pick.r, lngLatToRd(centroid(id)))); const span = Math.max(...ends.map(e => Math.abs(((e - hd + 540) % 360) - 180))); hfov = Math.min(110, Math.max(hfov, 2 * span + 25)); }
  // The pose clamps the pitch to look 5 deg down at least (pose.ts LENS), so look up by cutting a tall frame and keeping its top.
  const W = 1200, H = 1700, KEEP = 1050, vfov = 2 * Math.atan(Math.tan(hfov * Math.PI / 360) * H / W) * 180 / Math.PI;
  const fp: FramePose = { rd: lngLatToRd(pll), lngLat: pll, eyeHeightM: PANO_EYE_HEIGHT_M, cameraNap: null, headingDeg: hd, lookDownDeg: 5, vfovDeg: vfov, width: W, height: H, clipped: [] };
  const c = cutPerspective(img, frameFor(fp), gridConvergenceDeg(pll));
  // Footprints at 0.3 m over the ground, with short ticks up each corner: a group's members green; a boundary's two
  // pands yellow (first) and cyan (second).
  const frame = frameFor(fp), dot = (x: number, y: number, rgb: number[]) => { for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const px = Math.round(x) + dx, py = Math.round(y) + dy; if (px < 0 || py < 0 || px >= W || py >= H) continue; const k = (py * W + px) * 3; c.data[k] = rgb[0]; c.data[k + 1] = rgb[1]; c.data[k + 2] = rgb[2]; } };
  const line = (a: { x: number; y: number; depth: number }, b: { x: number; y: number; depth: number }, rgb: number[]) => { if (a.depth <= 0 || b.depth <= 0) return; const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)); if (n > 4000) return; for (let i = 0; i <= n; i++) dot(a.x + (b.x - a.x) * i / Math.max(n, 1), a.y + (b.y - a.y) * i / Math.max(n, 1), rgb); };
  t.ids.forEach((id, n) => {
    // A row (named targets, step C): consecutive pands in street order, one colour each from a fixed cycle.
    const rgb = t.kind === 'row' ? ROW_COLOURS[n % ROW_COLOURS.length] : t.kind === 'group' ? [40, 255, 60] : n === 0 ? [255, 230, 0] : [0, 230, 255], ring = ringOf.get(id)!.map(p => lngLatToRd(p));
    for (let i = 0; i + 1 < ring.length; i++) line(projectRd(frame, fp, ring[i], 0.3), projectRd(frame, fp, ring[i + 1], 0.3), rgb);
    for (const p of ring) line(projectRd(frame, fp, p, 0.3), projectRd(frame, fp, p, 3.5), rgb);
  });
  const file = path.join(out, `${name}.jpg`);
  await sharp(Buffer.from(c.data), { raw: { width: W, height: H, channels: 3 } }).extract({ left: 0, top: 0, width: W, height: KEEP }).jpeg({ quality: 78 }).toFile(file);
  return { file, panoId: pick.p.pano_id, distM: +pick.d.toFixed(1) };
}

const done: Array<Target & { name: string; panoId: string; distM: number }> = [];
// --targets <json>: cut these named targets ([{kind, tile, run, ids, groups, name?}]) instead of the seeded sample.
const named = args.includes('--targets') ? JSON.parse(fs.readFileSync(opt('--targets', ''), 'utf8')) as Array<Target & { name?: string }> : null;
if (named) for (const [k, t] of named.entries()) {
  const name = t.name ?? `${t.kind}-${k + 1}`, r = await cut(t, name);
  if (r) { done.push({ ...t, name, panoId: r.panoId, distM: r.distM }); console.log(name, t.ids.join(','), r.panoId, r.distM); }
}
else for (const [list, kind] of [[shuffle(groupTargets), 'group'], [shuffle(boundaryTargets), 'boundary']] as const) {
  let k = 0;
  for (const t of list) {
    if (k >= N) break;
    const name = `${kind}-${String(k + 1).padStart(2, '0')}`;
    const r = await cut(t, name);
    if (!r) continue;
    done.push({ ...t, name, panoId: r.panoId, distM: r.distM }); k++;
    console.log(name, t.tile, t.run, t.ids.join(','), r.panoId, r.distM);
  }
}
fs.writeFileSync(path.join(out, 'targets.json'), JSON.stringify(done, null, 1));
// Contact sheet: 4 a row, 480 x 360 each, labelled by file name order.
const tiles = await Promise.all(done.map(d => sharp(path.join(out, `${d.name}.jpg`)).resize(480, 360).toBuffer()));
const cols = 4, rows = Math.ceil(tiles.length / cols);
await sharp({ create: { width: cols * 480, height: rows * 360, channels: 3, background: '#000' } })
  .composite(tiles.map((b, i) => ({ input: b, left: (i % cols) * 480, top: Math.floor(i / cols) * 360 }))).jpeg({ quality: 75 }).toFile(path.join(out, 'contact.jpg'));
console.log(`${groupTargets.length} groups of 3+ and ${boundaryTargets.length} boundaries in the pool; wrote ${done.length} cuts`);
