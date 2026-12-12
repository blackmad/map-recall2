/**
 * Node first-person frames at a depth pose with the facade extras (lane canal-stoops, 2026-12-12): the pands within
 * --radius of the rider built as the game builds them (walls + extras chunks on the generic streamed path), painted with the facade atlas in the ride's lit city look (house:preview's software
 * rasteriser), through the game's first-person lens (eye 1.8 m, 65 deg vertical, 5 deg look-down). For before/after
 * pairs of wall extras such as stoops; no landmarks, GLB models, street furniture or trees.
 *
 *   [STOOPS=1] [HOUSE_SPECS_DIR=staging/house-specs] node --import tsx scripts/kit-stoep/pose-frames.ts <out dir> <pose,...>
 *       [--radius 60] [--width 1440 --height 900] [--ss 2] [--name frame] [--source world|tiles]
 * Writes <out>/<pose>/<name>.png and <name>.json (pands, triangles, stoops drawn, the source).
 *
 * --source world (default): the game's default path. The pands are the published world-v1 cells' baked styled copies
 * (as buildingTilesBrowser.ts adopts them), with `?stoops=1`'s world overlay (stoopWorldOverlay.ts) over them, as the
 * page applies it. Round 4 rendered from building tiles through the live enricher, which only `?world=live` takes: the
 * browser frames then drew no stoop where the Node frames did.
 * --source tiles: the building tiles through the world pipeline's decorator chain (`?world=live`); it prints that it is
 * not the default game path.
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { PreviewSession, concatChunks, png, SKY } from '../house-preview/preview.ts';
import { shellStreets, shellProfiles } from '../world/shellBake.ts';
import type { Feature } from '../world/pipeline.ts';
import { buildFeatureChunk, asPolygons } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { chunkMetres } from '../../src/canalRecall/world/shellMesh.ts';
import { BuildingContextIndex } from '../../src/canalRecall/buildingContextIndex.ts';
import { KIT_HIDE_IDS } from '../../src/canalRecall/landmarkKits.ts';
import { rasterise, type Vec3 } from '../../src/canalRecall/houseSpec/softRaster.ts';
import { stoopExtraStats } from '../../src/canalRecall/stoopExtra.ts';
import { extraUsage } from '../../src/canalRecall/facadeExtras.ts';
import { DEPTH_POSES } from '../perf/framePoses.ts';
import { WorldCellReader } from '../../src/canalRecall/world/worldCells.ts';
import { rawFeature, styledFeature } from '../../src/canalRecall/world/cellFormat.ts';
import { cellsCovering } from '../../src/canalRecall/world/cellGrid.ts';
import { stoopWorldOverlay } from '../../src/canalRecall/stoopWorldOverlay.ts';
import { FPS_EYE_HEIGHT_M, FPS_FOV_DEG, FPS_LOOK_DOWN_DEG } from '../../src/canalRecall/engine/fpsCamera.ts';

const REPO_ROOT = new URL('../../', import.meta.url).pathname;
const argv = process.argv.slice(2), opt = (k: string, d: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const [out, names] = argv;
if (!out || !names) { console.error('usage: pose-frames.ts <out dir> <pose,pose,...> [--radius 60]'); process.exit(2); }
const radius = Number(opt('--radius', '60')), width = Number(opt('--width', '1440')), height = Number(opt('--height', '900'));
const ss = Number(opt('--ss', '2')), name = opt('--name', 'frame');
const KY = 110_540, KX = (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180);
const tileOf = (lng: number, lat: number) => { const n = 2 ** 14, r = lat * Math.PI / 180; return `${Math.floor(((lng + 180) / 360) * n)}/${Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)}`; };
const boxOf = (f: Feature): [number, number, number, number] => { const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, y] of asPolygons(f.geometry).flat(2)) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; };
const PAVEMENT: Vec3 = [150, 146, 138];

const session = new PreviewSession('photo');
const kitHide = new Set(KIT_HIDE_IDS);
const source = opt('--source', 'world');
if (source !== 'world' && source !== 'tiles') throw new Error(`--source world|tiles, not ${source}`);
if (source === 'tiles') console.warn('pose-frames: --source tiles is the live tile path (?world=live), not the game default (world-v1 cells)');
const EXTRACT_DIR = path.join(REPO_ROOT, 'public/data/extracts/amsterdam');
const fileFetch = (async (url: string) => { try { return new Response(fs.readFileSync(url)); } catch { return new Response(null, { status: 404 }); } }) as unknown as typeof fetch;
const cellReader = new WorldCellReader(EXTRACT_DIR, fileFetch, 64);
const worldOverlay = stoopWorldOverlay(EXTRACT_DIR, fileFetch, process.env.HOUSE_SPECS_DIR || undefined);

/** The world-v1 features about the pose: every building of the cells the box touches, styled as baked, the overlay over
 *  them per z14 tile (the page's order), and the cells' HIDE ids (landmark models) left out. */
async function worldFeatures(lng: number, lat: number, kx: number): Promise<{ all: Feature[]; hide: Set<string> }> {
  const d = (radius + 200) / kx, e = (radius + 200) / KY;
  const all: Feature[] = [], hide = new Set<string>();
  for (const key of cellsCovering(lng - d, lat - e, lng + d, lat + e)) {
    let cell; try { cell = await cellReader.cell(key); } catch { continue; }
    for (const h of cell.hide) hide.add(h.id);
    for (const b of cell.buildings) all.push(styledFeature(b, rawFeature(b)) as unknown as Feature);
  }
  if (!worldOverlay) return { all, hide };
  const byTile = new Map<string, Feature[]>();
  for (const f of all) { const [x0, y0, x1, y1] = boxOf(f), t = tileOf((x0 + x1) / 2, (y0 + y1) / 2); (byTile.get(t) ?? byTile.set(t, []).get(t)!).push(f); }
  const out: Feature[] = [];
  for (const [t, list] of byTile) {
    const [x, y] = t.split('/').map(Number), apply = await worldOverlay({ z: 14, x, y });
    for (const f of list) out.push((apply?.(f as never) as unknown as Feature | undefined) ?? f);
  }
  return { all: out, hide };
}
for (const poseName of names.split(',')) {
  const pose = DEPTH_POSES.find(p => p.name === poseName);
  if (!pose) throw new Error(`no depth pose ${poseName}`);
  const [lng, lat] = pose.rider, kx = KX(lat);
  let all: Feature[] = [], cellHide = new Set<string>();
  if (source === 'world') ({ all, hide: cellHide } = await worldFeatures(lng, lat, kx));
  else {
    const tiles = new Set<string>();
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) tiles.add(tileOf(lng + dx * radius / kx, lat + dy * radius / KY));
    for (const t of tiles) all.push(...(await session.rows(t)).map(r => r.styled as Feature).filter(f => f?.geometry));
  }
  const near = all.filter(f => { if (kitHide.has(String(f.properties.id)) || cellHide.has(String(f.properties.id))) return false; const [x0, y0, x1, y1] = boxOf(f); const cx = Math.max(x0, Math.min(lng, x1)), cy = Math.max(y0, Math.min(lat, y1)); return Math.hypot((cx - lng) * kx, (cy - lat) * KY) < radius; });
  const ids = new Set(near.map(f => f.properties.id));
  const context = new BuildingContextIndex(all, boxOf).neighbors(near, g => ids.has(g.properties.id) || kitHide.has(String(g.properties.id)));
  const streets = shellStreets(REPO_ROOT, near as never), profiles = shellProfiles(REPO_ROOT);
  const before = { ...stoopExtraStats };
  const walls = buildFeatureChunk(near as never, 'photo', 'walls', streets, profiles, context as never);
  // EXTRAS_OF=<pand,...>: print the parts each street wall of these pands drew.
  const watch = new Set((process.env.EXTRAS_OF ?? '').split(',').filter(Boolean));
  if (watch.size) extraUsage.record = (c, used) => { const id = String(c.id).replace('NL.IMBAG.Pand.', ''); if (watch.has(id)) console.log(`  ${id} ${c.wallKey}: ${used.join(' ')}`); };
  const extras = buildFeatureChunk(near as never, 'photo', 'extras', streets, profiles, context as never);
  extraUsage.record = undefined;
  const stoops = Object.fromEntries(Object.entries(stoopExtraStats).map(([k, v]) => [k, v - before[k as keyof typeof before]]));
  const mesh = concatChunks([walls as never, extras as never]);
  const lows = new Map<string, number>();
  for (const r of mesh.ranges) for (let v = r.start; v < r.start + r.count; v++) lows.set(r.id, Math.min(lows.get(r.id) ?? Infinity, mesh.positions[v * 3 + 2]));
  const zs = [...lows.values()].sort((a, b) => a - b), groundZ = zs.length ? zs[Math.floor(zs.length / 2)] : 0;
  const [ex, ny] = chunkMetres(lng, lat), b = pose.bearing * Math.PI / 180, down = FPS_LOOK_DOWN_DEG * Math.PI / 180;
  const eye: Vec3 = [ex, ny, groundZ + FPS_EYE_HEIGHT_M];
  const target: Vec3 = [ex + Math.sin(b) * Math.cos(down) * 10, ny + Math.cos(b) * Math.cos(down) * 10, eye[2] - Math.sin(down) * 10];
  const atlas = (await session.ensureAtlas()).atlas;
  const img = rasterise(mesh, atlas, { kind: 'perspective', eye, target, fovDeg: FPS_FOV_DEG, width, height, near: 0.2 }, { supersample: ss, background: SKY, lit: session.light, ground: { z: groundZ, rgb: PAVEMENT } });
  const dir = path.join(out, poseName);
  fs.mkdirSync(dir, { recursive: true });
  await png(img, path.join(dir, `${name}.png`));
  const stoopPands = near.filter(f => f.properties.specStoop).map(f => String(f.properties.id).replace('NL.IMBAG.Pand.', ''));
  const hash = createHash('sha1');
  for (const c of [walls, extras] as unknown as { positions: Float32Array; indices: Uint32Array; tints: Uint8Array; layers: Uint8Array }[]) for (const a of [c.positions, c.indices, c.tints, c.layers]) hash.update(Buffer.from(a.buffer, a.byteOffset, a.byteLength));
  const info = { pose: poseName, meshSha1: hash.digest('hex'), pands: near.length, triangles: { walls: walls.indices.length / 3, extras: extras.indices.length / 3 }, stoops, stoopPands, source: source === 'world' ? 'world-v1 (game default)' : 'building tiles (world=live only)', env: { STOOPS: process.env.STOOPS ?? null, HOUSE_SPECS_DIR: process.env.HOUSE_SPECS_DIR ?? null } };
  fs.writeFileSync(path.join(dir, `${name}.json`), JSON.stringify(info, null, 1));
  console.log(`${poseName} [${source}]: ${near.length} pands, ${info.triangles.walls}+${info.triangles.extras} triangles, stoops ${JSON.stringify(stoops)} -> ${path.join(dir, `${name}.png`)}`);
}
