/**
 * Centrum look cost probe (lane centrum-generic-20261211): coarse (shell) triangles of one z14 tile's buildings as the
 * world bakes them (pipeline.ts gameChain + shellBake.ts bakeGroupChunk), without the look and with it, and with each
 * of the look's parts taken out in turn, so the triangle increase can be put on a part.
 *
 *   node --max-old-space-size=8000 --import tsx scripts/centrum-generic/cost.ts <look row-front.json> [--tile 8415/5384]
 *        [--near lng,lat,radiusM] [--variants all|base,full,...] [--mode walls]
 */
import fs from 'node:fs';
import { gameChain, loadTile, ROOT, type Feature } from '../world/pipeline.ts';
import { bakeGroupChunk, SHELL_LOOK, shellProfiles, shellStreets } from '../world/shellBake.ts';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { addRowFrontRecords, rowFrontsFromFile, setRowFrontRecords, ROW_FRONT_BROWSER_PATH, type RowFrontRecord } from '../../src/canalRecall/houseLine/rowFront.ts';

const args = process.argv.slice(2);
const opt = (n: string, d?: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const lookFile = args.find(a => a.endsWith('.json'))!;
const tile = opt('tile', '8415/5384')!;
const near = opt('near')?.split(',').map(Number);
const published = rowFrontsFromFile(JSON.parse(fs.readFileSync(`${ROOT}/public/${ROW_FRONT_BROWSER_PATH}`, 'utf8')));
const look = rowFrontsFromFile(JSON.parse(fs.readFileSync(lookFile, 'utf8')));
const lookIds = new Set(look.map(r => r.pandId.replace(/^NL\.IMBAG\.Pand\./, '')));

type Variant = (r: RowFrontRecord) => RowFrontRecord;
const S = (r: RowFrontRecord, s: Partial<NonNullable<RowFrontRecord['series']>>) => ({ ...r, series: { ...r.series!, ...s } });
const VARIANTS: Record<string, Variant | null> = {
  base: null,
  full: r => r,
  noRoof: r => S(r, { roofStorey: { kind: 'none', riseM: 0, dormers: [] } }),
  noDormers: r => r.series?.roofStorey ? S(r, { roofStorey: { ...r.series.roofStorey, dormers: [] } }) : r,
  noSubFronts: r => ({ ...r, subFronts: undefined }),
  noGables: r => ({ ...r, crown: { family: 'cornice' }, topM: r.eavesM, subFronts: r.subFronts?.map(f => ({ ...f, crown: undefined, topM: f.eavesM })) }),
  plainGlazing: r => S(r, { glazing: { kind: 'tall-upper', frameM: 0.09, barM: 0.035 }, look: { ...r.series!.look!, sash: undefined } as never }),
  noWhite: r => S(r, { look: { ...r.series!.look!, whiteFrames: false } as never }),
  noCornice: r => S(r, { cornice: 'none', corniceDress: undefined }),
  gablePlain: r => ({ ...r, crown: r.crown.family === 'cornice' ? r.crown : { family: r.crown.family, riseM: r.crown.riseM } }),
  gableMin: r => ({ ...r, crown: r.crown.family === 'cornice' ? r.crown : { family: r.crown.family, riseM: r.crown.riseM, atticWindows: 0 } }),
  gableMinPoint: r => ({ ...r, crown: r.crown.family === 'cornice' ? r.crown : { family: 'point', riseM: r.crown.riseM, atticWindows: 0 } }),
  gNoDress: r => ({ ...r, crown: r.crown.family === 'cornice' ? r.crown : { ...r.crown, dress: undefined } }),
  gNoAttic: r => ({ ...r, crown: r.crown.family === 'cornice' ? r.crown : { ...r.crown, atticWindows: 0 } }),
  gNoStone: r => ({ ...r, crown: r.crown.family === 'cornice' ? r.crown : { ...r.crown, stone: undefined, finials: undefined } }),
  gableAsRoof: r => r.crown.family === 'cornice' ? r : ({ ...r, crown: { family: 'cornice' }, topM: r.eavesM, series: { ...r.series!, roofStorey: { kind: 'pitched', riseM: +((r.topM ?? 0) - (r.eavesM ?? 0)).toFixed(2), material: 'tile', dormers: [] } } }),
  noExtras: r => S(r, { extras: [], omitExtras: ['window-sills', 'white-window-frames', 'door-surround', 'wall-anchors', 'plinth', 'downpipe'] }),
};
const want = (opt('variants', 'all') === 'all' ? Object.keys(VARIANTS) : opt('variants')!.split(','));

const chain = gameChain();
const centroid = (f: Feature): [number, number] => {
  const ring = (f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0]) as number[][];
  return [ring.reduce((s, c) => s + c[0], 0) / ring.length, ring.reduce((s, c) => s + c[1], 0) / ring.length];
};
const inNear = (f: Feature) => {
  if (!near) return true;
  const [x, y] = centroid(f), kx = 111_320 * Math.cos((near[1] * Math.PI) / 180);
  return Math.hypot((x - near[0]) * kx, (y - near[1]) * 110_540) <= near[2];
};
const out: Record<string, { triangles: number; lookTriangles: number; buildings: number; lookBuildings: number }> = {};
for (const name of want) {
  const v = VARIANTS[name];
  setRowFrontRecords(published);
  if (v) addRowFrontRecords(look.map(v));
  const rows = await loadTile(tile, chain);
  const source = rows.map(r => r.styled).filter(inNear);
  // --mode walls: the detail tier's chunk (near the rider) instead of the shell's coarse chunk.
  const chunk = opt('mode') === 'walls' ? buildFeatureChunk(source as never, SHELL_LOOK, 'walls', shellStreets(ROOT, source), shellProfiles(ROOT), [], [], new Map(), {}) : bakeGroupChunk(source, [], ROOT);
  // Per-building triangle ranges: the chunk's building ranges (ids in order) when present; else the whole only.
  const ranges = (chunk as unknown as { ranges?: Array<{ id: string; start: number; count: number }> }).ranges;
  const lookTris = ranges ? ranges.filter(g => lookIds.has(String(g.id).replace(/^NL\.IMBAG\.Pand\./, ''))).reduce((s, g) => s + g.count / 3, 0) : NaN;
  out[name] = { triangles: chunk.indices.length / 3, lookTriangles: lookTris, buildings: source.length, lookBuildings: source.filter(f => lookIds.has(String(f.properties.id).replace(/^NL\.IMBAG\.Pand\./, ''))).length };
  console.log(name, JSON.stringify(out[name]));
  if (name === 'full' && ranges) {
    const gabled = new Set(look.filter(r => r.crown.family !== 'cornice').map(r => r.pandId.replace(/^NL\.IMBAG\.Pand\./, '')));
    const per = (pred: (id: string) => boolean) => { const g = ranges.filter(x => pred(String(x.id).replace(/^NL\.IMBAG\.Pand\./, ''))); return g.length ? `${g.length} buildings, ${(g.reduce((s, x) => s + x.count / 3, 0) / g.length).toFixed(0)} tris each` : '-'; };
    console.log('  gabled look:', per(id => gabled.has(id)), '| cornice look:', per(id => lookIds.has(id) && !gabled.has(id)), '| other:', per(id => !lookIds.has(id)));
  }
}
const base = out.base?.triangles;
if (base) for (const [k, o] of Object.entries(out)) console.log(`${k.padEnd(14)} ${o.triangles}  ${((o.triangles / base - 1) * 100).toFixed(1)} %`);
