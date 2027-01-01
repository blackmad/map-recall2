/**
 * A small picture of every placed model for the building list (coverage.html), drawn from the model file itself, so no
 * model is ever listed without one. The site may hold only 20,000 files, so pictures share a sheet per district.
 *
 * Drawn pictures are kept in .cache/model-pictures by the model file's content; a sheet whose models did not change is
 * taken over from the published extract, so a rebuild draws only what is new. The first build of all takes some minutes.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import sharp from 'sharp';
import type { Thumb } from '../../src/canalRecall/coverage/contents';
import { CELL, PICTURE_VERSION, SHEET_CELLS, SHEET_COLUMNS, cellOf, frameModel, lightFrom, sidesOf, viewScore, type Side } from '../../src/canalRecall/coverage/modelPicture';
import { glbFile, rasteriseModels, type NodeRenderView } from '../../src/canalRecall/glbRaster/render';
import { GAME_RIG } from '../../src/canalRecall/glbRaster/look';
import { boxOf } from '../../src/canalRecall/glbRaster/views';

const BACKGROUND = '#e6e2d8';
const ROOT = path.resolve(import.meta.dirname, '../..');
const CACHE = path.join(ROOT, '.cache/model-pictures');

export type PicturedModel = { id: string; modelUrl: string; /** Neighbourhood code; its first two letters are the district. */ buurt: string };
type SheetIndex = { version: number; sheets: Record<string, [id: string, key: string][]> };

const fileOf = (modelUrl: string) => path.join(ROOT, 'public/canal-drive', modelUrl.split('?')[0]);
const keyOf = (file: string) => crypto.createHash('sha256').update(`v${PICTURE_VERSION}\n`).update(fs.readFileSync(file)).digest('hex').slice(0, 16);
const cached = (key: string) => path.join(CACHE, `${key}.png`);

/** One model from its best side, as a PNG in the cache. */
async function draw(file: string, key: string): Promise<void> {
  const glb = await glbFile(file), box = boxOf(glb.primitives.map(p => p.positions));
  const azimuthOf = new Map<NodeRenderView, number>();
  const view = (side: Side, size: { width: number; height: number }) => {
    const v: NodeRenderView = { ...frameModel(box, side, size), background: BACKGROUND };
    azimuthOf.set(v, side.azimuth);
    return v;
  };
  const options = { look: 'recipe' as const, ground: null, light: (v: NodeRenderView) => lightFrom(GAME_RIG, azimuthOf.get(v)!) };
  const small = { width: CELL.width / 2, height: CELL.height / 2 };
  const sides = sidesOf(glb.primitives.map(p => p.positions), box);
  const tries = await rasteriseModels([{ file }], sides.map(a => view(a, small)), { ...options, supersample: 1 });
  const scores = tries.map(t => viewScore(t.rgba, t.width, t.height));
  const [best] = await rasteriseModels([{ file }], [view(sides[scores.indexOf(Math.max(...scores))], CELL)], { ...options, supersample: 3 });
  const tmp = `${cached(key)}.${process.pid}`;
  await sharp(Buffer.from(best.rgba.buffer, best.rgba.byteOffset, best.rgba.byteLength), { raw: { ...CELL, channels: 4 } }).removeAlpha().png().toFile(tmp);
  fs.renameSync(tmp, cached(key));
}

/** Draw the missing ones in a few processes; each takes every n-th job. */
async function drawAll(jobs: [file: string, key: string][]): Promise<void> {
  if (!jobs.length) return;
  fs.mkdirSync(CACHE, { recursive: true });
  const n = Math.min(jobs.length, Math.max(1, Number(process.env.MODEL_PICTURE_JOBS) || Math.min(4, os.cpus().length)));
  console.log(`model pictures: drawing ${jobs.length} in ${n} processes`);
  await Promise.all(Array.from({ length: n }, (_, i) => new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, ['--import', 'tsx', import.meta.filename, '--draw'], { cwd: ROOT, stdio: ['pipe', 'inherit', 'inherit'] });
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolve() : reject(new Error(`a picture process stopped with ${code}`)));
    child.stdin.end(JSON.stringify(jobs.filter((_job, k) => k % n === i)));
  })));
}

/**
 * Write the sheets and their index to `out`, taking unchanged sheets from `published`; returns each model's thumbnail
 * with paths under `base` (relative to public/canal-drive).
 */
export async function buildModelPictures(models: readonly PicturedModel[], out: string, published: string, base: string): Promise<Map<string, Thumb>> {
  const byDistrict = new Map<string, PicturedModel[]>();
  for (const m of [...models].sort((a, b) => a.id < b.id ? -1 : 1)) {
    const d = m.buurt.slice(0, 2);
    byDistrict.set(d, [...(byDistrict.get(d) ?? []), m]);
  }
  const files = new Map(models.map(m => [m.id, fileOf(m.modelUrl)])), keys = new Map([...files].map(([id, f]) => [id, keyOf(f)]));
  const sheets: SheetIndex['sheets'] = {};
  for (const d of [...byDistrict.keys()].sort()) {
    const list = byDistrict.get(d)!;
    for (let i = 0; i < list.length; i += SHEET_CELLS) sheets[`${d}-${i / SHEET_CELLS + 1}`] = list.slice(i, i + SHEET_CELLS).map(m => [m.id, keys.get(m.id)!]);
  }
  const beforeFile = path.join(published, 'sheets.json');
  const before: SheetIndex = fs.existsSync(beforeFile) ? JSON.parse(fs.readFileSync(beforeFile, 'utf8')) : { version: 1, sheets: {} };
  const same = (name: string) => JSON.stringify(before.sheets[name]) === JSON.stringify(sheets[name]) && fs.existsSync(path.join(published, `${name}.webp`));
  const changed = Object.keys(sheets).filter(name => !same(name));
  const wanted = new Map<string, string>();
  for (const name of changed) for (const [id, key] of sheets[name]) if (!fs.existsSync(cached(key))) wanted.set(key, files.get(id)!);
  await drawAll([...wanted].map(([key, file]) => [file, key]));

  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const thumbs = new Map<string, Thumb>();
  let bytes = 0;
  for (const [name, list] of Object.entries(sheets)) {
    const file = path.join(out, `${name}.webp`), rows = Math.ceil(list.length / SHEET_COLUMNS);
    if (same(name)) fs.copyFileSync(path.join(published, `${name}.webp`), file);
    else await sharp({ create: { width: SHEET_COLUMNS * CELL.width, height: rows * CELL.height, channels: 3, background: BACKGROUND } })
      .composite(list.map(([, key], i) => ({ input: cached(key), left: (i % SHEET_COLUMNS) * CELL.width, top: Math.floor(i / SHEET_COLUMNS) * CELL.height })))
      .webp({ quality: 72, effort: 6 }).toFile(file);
    const data = fs.readFileSync(file), hash = crypto.createHash('sha256').update(data).digest('hex').slice(0, 8);
    bytes += data.length;
    list.forEach(([id], i) => thumbs.set(id, { src: `${base}${name}.webp?v=${hash}`, label: 'The model in the game', cell: cellOf(i, list.length) }));
  }
  fs.writeFileSync(path.join(out, 'sheets.json'), JSON.stringify({ version: 1, sheets } satisfies SheetIndex));
  console.log(`model pictures: ${thumbs.size} on ${Object.keys(sheets).length} sheets (${changed.length} new), ${(bytes / 1024 / 1024).toFixed(1)} MB`);
  return thumbs;
}

if (process.argv[2] === '--draw') {
  const jobs = JSON.parse(fs.readFileSync(0, 'utf8')) as [string, string][];
  for (const [file, key] of jobs) await draw(file, key);
}
