/**
 * Step 2 of the rider's-eye sample: draws the ground of every view build-views.ts kept, as the rider's camera sees it, and
 * measures it (src/canalRecall/riderEye/measures.ts).
 *
 *   node --import tsx scripts/rider-eye/measure.ts --views=<dir> [--root=<checkout>] [--only=v0001,v0002] [--pictures=<dir>] [--jobs=4]
 *
 * Writes <views>/measured.json: per view and measure the marked share of the picture and its largest pieces, and with a
 * `click` in the pose how much is marked near it. --pictures draws each view with the marks on it, for looking at.
 */
import { fork } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CUT_CHANNEL, GROUND_LAYERS, maskChannelAt, type GroundLayer } from '../../src/canalRecall/ownGround/groundCell.js';
import { CLASS_COLOUR, LAYER_CLASS, SURVEY_CLASSES, type SurveyClass } from '../../src/canalRecall/ownGround/groundSurvey.js';
import { FPS_EYE_HEIGHT_M, FPS_FAR_CAP_M, FPS_FOV_DEG, FPS_LOOK_DOWN_DEG, FPS_NEAR_DIVISOR } from '../../src/canalRecall/engine/fpsCamera.js';
import { MEASURES, blobs, faultsOf, marksNear, measureView, shareOf, type Blob, type Marks, type Measure } from '../../src/canalRecall/riderEye/measures.js';
import { NOTHING, draw, viewOf, type Camera, type Drawable, type Seen } from '../../src/canalRecall/riderEye/raster.js';
import type { ViewPose } from '../../src/canalRecall/riderEye/poses.js';
import { FINE_M, buildingsRound, openGround, recall, type Around, type Ground, type Piece } from './cells.js';

const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (k: string): string | undefined => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
/** A pose of a note: its picture's shape, where David clicked, and for the older chase camera that camera. */
export interface NotePose extends ViewPose { aspect?: number; click?: { x: number; y: number }; chase?: { centre: [number, number]; distanceM: number; downDeg: number; vfovDeg: number } }
export interface Measured { name: string; build?: string; share: Record<Measure, number>; largest: Record<Measure, Blob[]>; /** The measures by which this view is faulty. */ faults: Measure[]; nearClick?: Record<Measure, number> }

export const HEIGHT = 600, CLICK_RADIUS = 0.09, BUILDING = 1000, OTHER = 999;
/** The game's polygon offsets (gameGround.ts RED_OFFSET and RAIL_OFFSET; measure.test.ts holds them equal). */
export const OFFSETS: Partial<Record<GroundLayer, number>> = { deckTop: 1, park: 1, wood: 1, square: 1, parking: 1, lawn: 1.2, garden: 1.2, bed: 1.4, shrub: 1.4, bark: 1.4, sand: 1.5, pond: 1.5, parkGravel: 1.7, parkPath: 1.7, bare: 1.3, klinker: 2, brick: 2, asphalt: 2, gravel: 3, cycle: 4, paving: 3, klinkerRun: 3, pavingTile: 3, pavingSett: 3, pavingSlab: 3, kerb: 3.5, quay: 3.5, paint: 5, tram: 6, turf: 3.5, clay: 3.5, ballast: 3, track: 3 };
const codeOf = (l: GroundLayer): number => { const i = GROUND_LAYERS.indexOf(l); return i < 0 ? OTHER : i + 1; };
const C = Object.fromEntries(SURVEY_CLASSES.map((c, i) => [c, i])) as Record<SurveyClass, number>;
const CLASS_OF = GROUND_LAYERS.map(l => (LAYER_CLASS[l] === undefined ? -1 : C[LAYER_CLASS[l]!]));
const STANDS: ReadonlySet<GroundLayer> = new Set<GroundLayer>(['hedge', 'furniture', 'bollard', 'quay', 'deckBody']);
/** Paving a rider goes over: it may not lean. */
const PAVED: ReadonlySet<GroundLayer> = new Set<GroundLayer>(['asphalt', 'klinker', 'brick', 'cycle', 'paving', 'square', 'parking', 'gravel', 'klinkerRun', 'pavingTile', 'pavingSett', 'pavingSlab', 'deckTop']);

export function cameraOf(p: NotePose, x: number, y: number, floorZ: number, toLocal: Ground['toLocal']): Camera {
  const width = Math.round(HEIGHT * (p.aspect ?? 1.6)), size = { width, height: HEIGHT, bearingDeg: p.heading };
  if (p.chase) {
    const [cx, cy] = toLocal(p.chase.centre[0], p.chase.centre[1]), d = p.chase.downDeg * Math.PI / 180, b = p.heading * Math.PI / 180, back = p.chase.distanceM * Math.cos(d);
    return { ...size, eye: [cx - Math.sin(b) * back, cy - Math.cos(b) * back, floorZ + p.chase.distanceM * Math.sin(d)], downDeg: p.chase.downDeg, vfovDeg: p.chase.vfovDeg, near: p.chase.distanceM / 50, far: FPS_FAR_CAP_M };
  }
  return { ...size, eye: [x, y, floorZ + FPS_EYE_HEIGHT_M], downDeg: FPS_LOOK_DOWN_DEG, vfovDeg: FPS_FOV_DEG, near: FPS_EYE_HEIGHT_M / Math.sin(FPS_LOOK_DOWN_DEG * Math.PI / 180) / FPS_NEAR_DIVISOR, far: FPS_FAR_CAP_M };
}

/** What the survey says about one view, as the measures ask it. */
export function factsOf(pieces: readonly Piece[], a: Around): Parameters<typeof measureView>[2] {
  const layerAt = (code: number): GroundLayer | undefined => GROUND_LAYERS[code - 1];
  const inside = (r: { x0: number; y0: number; res: number; w: number; h: number }, x: number, y: number): number => { const i = Math.floor((x - r.x0) / r.res), j = Math.floor((y - r.y0) / r.res); return i < 0 || j < 0 || i >= r.w || j >= r.h ? -1 : j * r.w + i; };
  const reach = Math.ceil(0.2 / FINE_M - 1e-9);
  return {
    floorZ: a.floorZ,
    ground: code => { const l = layerAt(code); return code <= GROUND_LAYERS.length && !!l && !STANDS.has(l) && l !== 'water'; },
    wrong: (code, x, y, z) => {
      const has = CLASS_OF[code - 1], k = inside(a.r, x, y);
      if (has < 0 || k < 0) return false;
      const want = a.cls[k];
      if (want === C.none || want === has || a.stack[k] || a.other[k] === 2 || (a.soft[k] && has !== C.none)) return false;
      // A cycle lane in the street's own colour, or the other way round, is a question of data, not a torn surface.
      if ((want === C.cycle && has === C.road) || (want === C.road && has === C.cycle)) return false;
      // Rail, bridges and viaducts come from other extracts than the street under them does.
      if (has === C.rail || has === C.deck || z - a.floorZ > 2) return false;
      const i = k % a.r.w, j = Math.floor(k / a.r.w);
      for (let v = Math.max(0, j - reach); v <= Math.min(a.r.h - 1, j + reach); v++) for (let u = Math.max(0, i - reach); u <= Math.min(a.r.w - 1, i + reach); u++) if (a.cls[v * a.r.w + u] === has) return false;
      return true;
    },
    level: (code, x, y) => { const l = layerAt(code); if (!l || !PAVED.has(l)) return false; for (const p of pieces) { const k = inside(p.raster, x, y); if (k >= 0) return !p.stairs[k]; } return true; },
    deckless: (x, y) => { for (const p of pieces) { const k = inside(p.raster, x, y); if (k >= 0) return !!p.deckless[k]; } return false; },
    covered: (x, y) => pieces.some(p => inside(p.raster, x, y) >= 0),
  };
}

const MARK: Record<Measure, [number, number, number]> = { wrong: [255, 0, 0], hole: [0, 255, 255], step: [255, 255, 0], tie: [255, 0, 255], steep: [255, 140, 0], deckless: [140, 0, 255] };
/** The view by survey class, a little darker with distance, the marks on top. */
export function pictureOf(s: Seen, marks: Marks, click?: { x: number; y: number }): Uint8Array {
  const rgb = new Uint8Array(s.width * s.height * 3);
  for (let k = 0; k < s.width * s.height; k++) {
    const c = s.code[k], cls = CLASS_OF[c - 1], base: readonly number[] = c === NOTHING ? [190, 215, 240] : c === BUILDING ? [150, 140, 135] : cls === undefined || cls < 0 ? [95, 95, 100] : CLASS_COLOUR[SURVEY_CLASSES[cls]];
    let col = base.map(v => v * (0.7 + 0.3 * Math.min(1, s.inv[k] * 8)));
    for (const m of MEASURES) if (marks[m][k]) col = MARK[m];
    if (click) { const d = Math.hypot(k % s.width - click.x * s.width, Math.floor(k / s.width) - click.y * s.height) - CLICK_RADIUS * s.width; if (Math.abs(d) < 1.5) col = [0, 0, 0]; }
    rgb.set(col, k * 3);
  }
  return rgb;
}

async function main(): Promise<void> {
  const root = path.resolve(arg('root') ?? HERE), dir = path.resolve(arg('views') ?? 'artifacts/rider-eye/views'), pictures = arg('pictures');
  const all = JSON.parse(fs.readFileSync(path.join(dir, 'poses.json'), 'utf8')) as NotePose[], only = arg('only')?.split(','), poses = only ? all.filter(p => only.includes(p.name)) : all;
  const share = arg('share')?.split('/').map(Number);
  if (!share) {
    const jobs = Math.min(Number(arg('jobs') ?? 4), poses.length), t0 = Date.now();
    await Promise.all(Array.from({ length: jobs }, (_, i) => new Promise<void>((ok, no) => fork(fileURLToPath(import.meta.url), [...process.argv.slice(2), `--share=${i}/${jobs}`], { execArgv: ['--import', 'tsx'] }).on('exit', c => (c ? no(new Error(`exited ${c}`)) : ok())))));
    const rows = Array.from({ length: jobs }, (_, i) => { const f = path.join(dir, `measured-${i}.json`), r = JSON.parse(fs.readFileSync(f, 'utf8')) as Measured[]; fs.unlinkSync(f); return r; }).flat().sort((a, b) => (a.name < b.name ? -1 : 1));
    fs.writeFileSync(path.join(dir, only ? 'measured-only.json' : 'measured.json'), JSON.stringify(rows));
    const line = (what: string, n: number): string => { const r = shareOf(n, rows.length), pc = (v: number) => `${(v * 100).toFixed(1)} %`; return `${what.padEnd(9)} ${String(n).padStart(4)} of ${rows.length}  ${pc(r.share)} (${pc(r.low)} to ${pc(r.high)})`; };
    console.log(`${rows.length} views in ${Math.round((Date.now() - t0) / 1000)} s\n${[line('faulty', rows.filter(r => r.faults.length).length), ...MEASURES.filter(m => rows.some(r => r.faults.includes(m))).map(m => line(m, rows.filter(r => r.faults.includes(m)).length))].join('\n')}`);
    return;
  }
  const { toLocal } = await openGround(root), tiles = new Map<string, unknown[]>(), rows: Measured[] = [];
  const own = poses.filter((_, i) => Math.floor(i * share[1] / poses.length) === share[0]);
  for (const p of own) {
    const at = path.join(dir, p.name);
    if (!fs.existsSync(path.join(at, 'around'))) { console.error(`${p.name}: not built`); continue; }
    const a = recall<Around>(path.join(at, 'around')), pieces = fs.readdirSync(at).filter(f => f.endsWith('.piece')).map(f => recall<Piece>(path.join(at, f)));
    const [x, y] = toLocal(p.lng, p.lat), v = viewOf(cameraOf(p, x, y, a.floorZ, toLocal));
    const meshes: Drawable[] = pieces.flatMap(q => q.layers.map(m => {
      const ch = CUT_CHANNEL[m.layer], mask = q.mask;
      return { code: codeOf(m.layer), positions: m.positions, indices: m.indices, offset: OFFSETS[m.layer] ?? 0, doubleSided: m.layer === 'hedge' || m.layer === 'furniture', ...(ch !== undefined && mask ? { kept: (px: number, py: number) => maskChannelAt(mask, px, py, ch) >= 0.5 } : {}) };
    }));
    meshes.push({ code: BUILDING, ...buildingsRound(root, p.lat, p.lng, v.eye[0], v.eye[1], a.floorZ, toLocal, tiles), offset: 0, doubleSided: true });
    const seen = draw(v, meshes), marks = measureView(v, seen, factsOf(pieces, a)), n = seen.width * seen.height;
    const each = <T>(f: (m: Uint8Array) => T) => Object.fromEntries(MEASURES.map(m => [m, f(marks[m])])) as Record<Measure, T>;
    const largest = each(m => blobs(m, seen.width, seen.height, 6).slice(0, 3));
    rows.push({ name: p.name, share: each(m => +(m.reduce((t, q) => t + q, 0) / n).toFixed(6)), largest, faults: faultsOf(largest), ...(p.click ? { nearClick: each(m => marksNear(m, seen.width, seen.height, p.click!, CLICK_RADIUS)) } : {}) });
    if (pictures) { const { default: sharp } = await import('sharp'); fs.mkdirSync(pictures, { recursive: true }); await sharp(pictureOf(seen, marks, p.click), { raw: { width: seen.width, height: seen.height, channels: 3 } }).jpeg({ quality: 85 }).toFile(path.join(pictures, `${p.name}.jpg`)); }
  }
  fs.writeFileSync(path.join(dir, `measured-${share[0]}.json`), JSON.stringify(rows));
}
if (process.argv[1]?.endsWith('measure.ts')) await main();
