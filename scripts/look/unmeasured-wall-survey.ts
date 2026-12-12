/**
 * Unmeasured street-chunk walls against their panoramas (lane row-palette-tone-20261212).
 *
 * For every installed block face (scripts/block-face/faces/<id>/install.json), each house's wall is put in one of:
 *   measured   palette.wallTint "measured" or wallMaterial "painted-brick": drawn as its own photo reading (the control);
 *   stucco     a rendered wall (left out: its own rule);
 *   strip-read the placement's `measuredPalette.brick` (auto-place's strip reading, drawn on the unmeasured path);
 *   type       the type palette's brick (`<type>/<palette>`), or a design house's own palette brick (`design:<face>`).
 * Per palette key up to `--per=4` fronts (spread over faces), plus every front of `--face=<id>` given, are measured:
 *   game   drawn head-on facing the light in the sunny look: look/drawnWall.ts drawnChunkWallLuma (palette brick ->
 *          cityTint -> the chunk's strip exposure, or the measured path) x the brick cell mean;
 *   photo  the front rectified out of one city panorama (return-wall-colour.ts `rectify`, recency first, 5-22 m out on
 *          the street side, at most 35 deg oblique), the median of its wall-class pixels 1-8 m up (`streetReading`, the
 *          returns' eye-level method); `white` is the rectified body's light-trim white (stripPalette `frame`), and
 *          `target` is that median brought to a sunlit white the way a measured wall is (sunny.ts sunlitMeasuredWall),
 *          i.e. what the measured path would draw from this reading.
 * Writes `--out=<json>` (per front) and prints the table by palette key. Network: the city panorama API (cached).
 *
 *   node --import tsx scripts/look/unmeasured-wall-survey.ts [--per=4] [--face=zaanhof-1-20] [--keys=a,b] [--out=file.json] [--dump=<dir>]
 * `--dump` writes each rectified front (25 px/m, ground at the bottom) as <face>-<pand6>.png.
 */
import '../house-frames/env.ts';
import fs from 'node:fs';
import sharp from 'sharp';
import path from 'node:path';
import { houseIntents, validateBlockFace } from '../../src/canalRecall/blockFace/intent.ts';
import { swatch } from '../../src/canalRecall/buildingRecipe/intent.ts';
import { drawnChunkWallHex, drawnChunkWallLuma, isMeasuredWall } from '../../src/canalRecall/look/drawnWall.ts';
import { chunkWallExposure } from '../../src/canalRecall/look/chunkWallExposure.ts';
import { hexToRgb, rgbToHsl } from '../../src/canalRecall/look/palette.ts';
import { sunlitMeasuredWall } from '../../src/canalRecall/look/sunny.ts';
import { measureStripPalette } from '../../src/canalRecall/blockFace/stripPalette.ts';
import { listPanosNear, cameraRd, pickRecencyFirst } from '../panoramas/pick.ts';
import { loadEquirect } from '../house-frames/photo.ts';
import { rectify, streetReading, RETURN_WALL_PPM } from '../block-face/return-wall-colour.ts';

const FACES = 'scripts/block-face/faces';
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const PER = Number(arg('per') ?? 4), ONLY_FACE = arg('face'), KEYS = arg('keys')?.split(','), OUT = arg('out'), DUMP = arg('dump');
const luma = (h: string) => { const [r, g, b] = hexToRgb(h); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const hue = (h: string) => rgbToHsl(hexToRgb(h))[0];

type Front = { face: string; pandId: string; address?: string; key: string; kind: string; brick: string; drawnHex: string; game: number;
  pano?: string; capturedAt?: string; photo?: string; photoLuma?: number; white?: string | null; target?: number; targetHex?: string; px?: number; skipped?: string };

// 1. Every installed face's houses and their wall path.
const faces = fs.readdirSync(FACES).filter(f => fs.existsSync(path.join(FACES, f, 'install.json')));
const all: Front[] = [];
for (const face of faces) {
  const dir = path.join(FACES, face), raw = JSON.parse(fs.readFileSync(path.join(dir, 'intent.json'), 'utf8'));
  let intents;
  try { intents = houseIntents(validateBlockFace(raw, JSON.parse(fs.readFileSync(path.join(dir, 'discovery.json'), 'utf8')).members)); } catch (e) { console.warn(`${face}: ${(e as Error).message.slice(0, 120)}`); continue; }
  const exposure = chunkWallExposure(`face-${face}`);
  for (const h of raw.houses as any[]) {
    const intent = intents.find(i => i.pandId === h.pandId); if (!intent) continue;
    const p = { ...intent.palette, brick: swatch(intent.palette.brick) } as any;
    let kind: string, key: string;
    if (p.wallMaterial === 'stucco') { kind = 'stucco'; key = 'stucco'; }
    else if (isMeasuredWall(p)) { kind = 'measured'; key = 'measured'; }
    else if (h.type?.measuredPalette?.brick && !h.type?.paletteOverrides?.brick) { kind = 'strip-read'; key = `strip-read:${h.type.type}`; }
    else if (h.type) { kind = 'type'; key = `${h.type.type}/${h.type.palette ?? 'first'}`; }
    else { kind = 'design'; key = `design:${face}`; }
    if (kind === 'stucco') continue;
    all.push({ face, pandId: h.pandId, address: h.address, key, kind, brick: p.brick, drawnHex: drawnChunkWallHex(p, exposure), game: +drawnChunkWallLuma(p, exposure).toFixed(1) });
  }
}

// 2. Pick fronts: up to PER per key (one per face first), plus the named face, plus the keys asked for.
const byKey = new Map<string, Front[]>();
for (const f of all) byKey.set(f.key, [...(byKey.get(f.key) ?? []), f]);
const picked: Front[] = [];
for (const [key, fs_] of byKey) {
  if (KEYS && !KEYS.includes(key)) continue;
  const seen = new Set<string>(), first = fs_.filter(f => !seen.has(f.face) && seen.add(f.face)), rest = fs_.filter(f => !first.includes(f));
  picked.push(...[...first, ...rest].slice(0, key === 'measured' ? PER * 3 : PER));
}
if (ONLY_FACE) for (const f of all) if (f.face === ONLY_FACE && !picked.includes(f)) picked.push(f);

// 3. Read each picked front off a panorama.
for (const f of picked) {
  const facts = path.join(FACES, f.face, 'pands', f.pandId, 'facts.json');
  if (!fs.existsSync(facts)) { f.skipped = 'no facts'; continue; }
  const fr = JSON.parse(fs.readFileSync(facts, 'utf8')).fronts?.[0];
  if (!fr?.endpointsRD || !fr.outwardNormalRD) { f.skipped = 'no front'; continue; }
  const a = { x: fr.endpointsRD[0][0], y: fr.endpointsRD[0][1] }, b = { x: fr.endpointsRD[1][0], y: fr.endpointsRD[1][1] }, mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const [nx, ny] = fr.outwardNormalRD, eavesM = Math.max(8.5, fr.eavesM ?? 0);
  let recs: any[] = [];
  try { recs = await listPanosNear(mid, 24); } catch (e) { f.skipped = `pano list: ${(e as Error).message}`; continue; }
  const usable = (r: any) => { const c = cameraRd(r), dx = c.x - mid.x, dy = c.y - mid.y, d = Math.hypot(dx, dy), cos = (dx * nx + dy * ny) / (d || 1);
    return d >= 5 && d <= 22 && cos >= Math.cos(35 * Math.PI / 180) ? true : 'off axis'; };
  const ordered = pickRecencyFirst(recs, { usable }).ordered;
  for (const rec of ordered.slice(0, 4)) {
    const img = await loadEquirect(rec, 'medium'); if (!img) continue;
    const cam = rec.geometry.coordinates as [number, number];
    const wall = rectify(img, [cam[0], cam[1]], a, b, eavesM);
    const s = streetReading(wall);
    if (!s || s.pixels < 1500) continue;
    const body = measureStripPalette({ rgb: wall.rgb, width: wall.width, height: wall.height, x0: 0, x1: wall.width, pixelsPerMetre: RETURN_WALL_PPM, eavesM, bodyFromM: 1 });
    f.pano = rec.pano_id; f.capturedAt = String(rec.timestamp).slice(0, 10); f.photo = s.colour; f.photoLuma = s.luma; f.px = s.pixels; f.white = body.frame;
    if (DUMP) { fs.mkdirSync(DUMP, { recursive: true }); await sharp(Buffer.from(wall.rgb), { raw: { width: wall.width, height: wall.height, channels: 3 } }).png().toFile(path.join(DUMP, `${f.face}-${f.pandId.slice(-6)}.png`)); }
    f.targetHex = sunlitMeasuredWall(s.colour, body.frame ?? null); f.target = +luma(f.targetHex).toFixed(1);
    break;
  }
  if (!f.photo) f.skipped ??= 'no usable panorama';
  console.error(`${f.face} ${f.address ?? f.pandId} [${f.key}] game ${f.game} photo ${f.photoLuma ?? '-'} target ${f.target ?? '-'} ${f.pano ?? f.skipped}`);
}

// 4. The table.
const med = (v: number[]) => { const s = [...v].sort((p, q) => p - q); return s.length ? s[s.length >> 1] : NaN; };
const rows = [...new Set(picked.map(f => f.key))].map(key => {
  const fs_ = picked.filter(f => f.key === key && f.target !== undefined);
  const hueShift = med(fs_.map(f => { const d = hue(f.drawnHex) - hue(f.targetHex!); return ((d + 540) % 360) - 180; }));
  return { key, inUse: byKey.get(key)!.length, n: fs_.length, game: +med(fs_.map(f => f.game)).toFixed(0), photo: +med(fs_.map(f => f.photoLuma!)).toFixed(0), target: +med(fs_.map(f => f.target!)).toFixed(0),
    delta: +med(fs_.map(f => f.game - f.target!)).toFixed(0), ratio: +med(fs_.map(f => f.game / f.target!)).toFixed(2), hueShift: +hueShift.toFixed(0), faces: [...new Set(fs_.map(f => f.face))].join(' ') };
}).sort((p, q) => (q.delta || 0) - (p.delta || 0));
console.log('| palette | fronts in use | n read | game | photo raw | photo sunlit (target) | delta | game/target | hue shift | faces |');
console.log('|---|---|---|---|---|---|---|---|---|---|');
for (const r of rows) console.log(`| ${r.key} | ${r.inUse} | ${r.n} | ${r.game} | ${r.photo} | ${r.target} | ${r.delta} | ${r.ratio} | ${r.hueShift} | ${r.faces} |`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ rows, fronts: picked }, null, 1));
