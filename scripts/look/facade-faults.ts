/**
 * Three faults David saw on the Kalverstraat (2026-12-22), counted on the drawn meshes of a sample of central houses:
 *  - smeared: a plain wall whose brick is squeezed or stretched, over twice as wide as it should be for its height or the reverse (the
 *    pillars at Zeekr, no. 219: one cell drawn over 0.3 m of width and the whole height);
 *  - paintedPiers: a strip of ground-floor wall beside a shopfront in the shop's paint, not the wall's colour (the green
 *    strip at Van Holland, no. 11);
 *  - looseTrims: a sill or lintel on a wall with no window beside it (the white lines on brick at Timberland, no. 113). The
 *    grooves of a closed garage door lie on its leaf and do not count.
 * The counts may only fall: `facade-faults.known.json` holds them, `--update` writes lower ones.
 *
 *   npm run check:facade-faults                      the gate's sample
 *   npm run check:facade-faults -- --step=1 [--list]  every house of the tile, printed
 */
import '../world/useBrowserMath.ts';
import { readFileSync, writeFileSync } from 'node:fs';
import { PreviewSession } from '../house-preview/preview.ts';
import { shellProfiles, shellStreets } from '../world/shellBake.ts';
import { asPolygons, buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { BuildingContextIndex } from '../../src/canalRecall/buildingContextIndex.ts';
import { BAY_ENTRIES, BAY_LAYER_COUNT } from '../../src/canalRecall/bayLook.ts';
import { ExtraSink } from '../../src/canalRecall/facadeExtras.ts';
import { looseTrim, onPanel, paintedPier, smearedWall, type Strip, type Trim, type WallTri } from './facadeFaults.ts';

const ROOT = new URL('../../', import.meta.url).pathname, KNOWN = new URL('./facade-faults.known.json', import.meta.url);
const arg = (name: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.split('=')[1];
const TILE = arg('tile') ?? '8414/5384', STEP = Number(arg('step') ?? 12), list = process.argv.includes('--list');

const box = (f: { geometry: any }): any => {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of asPolygons(f.geometry).flat(2) as unknown as number[][]) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  return b;
};

// Every thin horizontal strip the extras draw is a sill, a lintel or a band.
let trims: Trim[] = [], strips: Strip[] = [];
const sink = ExtraSink.prototype as any, strip = sink.strip;
sink.strip = function (f: Trim['frame'], x0: number, x1: number, out: number, z0: number, z1: number, ...rest: unknown[]) {
  strips.push({ frame: f, x0, x1, z0, z1 });
  if (Math.abs(x1 - x0) > 0.5 && Math.abs(x1 - x0) < 4 && Math.abs(z1 - z0) <= 0.1) trims.push({ frame: f, x: (x0 + x1) / 2, z0, z1 });
  return strip.call(this, f, x0, x1, out, z0, z1, ...rest);
};

const kindOf = (layer: number): WallTri['kind'] => layer >= BAY_LAYER_COUNT ? 'other' : BAY_ENTRIES[layer].kind === 'plain' ? 'plain' : 'cell';
const session = new PreviewSession('photo'), profiles = shellProfiles(ROOT);
const houses = (await session.rows(TILE)).map(r => r.styled) as any[], index = new BuildingContextIndex(houses, box);
const counts = { smeared: 0, paintedPiers: 0, looseTrims: 0 };
let read = 0, skipped = 0;
for (let i = 0; i < houses.length; i += STEP) {
  const f = houses[i], id = String(f.properties.id), near = index.neighbors([f], (g: any) => g.properties.id === f.properties.id) as any, streets = shellStreets(ROOT, [f]);
  let ch: any;
  try {
    ch = buildFeatureChunk([f], 'photo', 'walls', streets, profiles, near);
    trims = []; strips = [];
    buildFeatureChunk([f], 'photo', 'extras', streets, profiles, near);
  } catch { skipped++; continue; }
  read++;
  const tris: WallTri[] = [];
  for (let k = 0; k < ch.indices.length; k += 3) {
    const v = [0, 1, 2].map(j => ch.indices[k + j]);
    tris.push({ kind: kindOf(ch.layers[v[0]]), p: v.map(a => [...ch.positions.subarray(a * 3, a * 3 + 3)]), uv: v.map(a => [...ch.uvs.subarray(a * 2, a * 2 + 2)]), tint: [...ch.tints.subarray(v[0] * 4, v[0] * 4 + 3)] });
  }
  const base = Math.min(...tris.flatMap(t => t.p.map(p => p[2])));
  const got = { smeared: tris.filter(t => smearedWall(t, base)).length, paintedPiers: tris.filter(t => paintedPier(t, tris, base)).length, looseTrims: trims.filter(t => looseTrim(t, tris) && !onPanel(t, strips)).length };
  for (const k of Object.keys(counts) as Array<keyof typeof counts>) counts[k] += got[k];
  if (list && (got.smeared || got.paintedPiers || got.looseTrims)) console.log(id, JSON.stringify(got));
}
console.log(`facade-faults ${TILE}, every ${STEP}th house: ${read} read, ${skipped} not drawn as houses; ${JSON.stringify(counts)}`);
if (!arg('tile') && !arg('step')) {
  const known = JSON.parse(readFileSync(KNOWN, 'utf8')) as typeof counts;
  const worse = (Object.keys(counts) as Array<keyof typeof counts>).filter(k => counts[k] > known[k]), better = (Object.keys(counts) as Array<keyof typeof counts>).some(k => counts[k] < known[k]);
  if (worse.length) { console.error(`more than facade-faults.known.json allows: ${worse.map(k => `${k} ${known[k]} -> ${counts[k]}`).join(', ')}; --list names the houses`); process.exit(1); }
  if (better && process.argv.includes('--update')) writeFileSync(KNOWN, `${JSON.stringify(counts, null, 2)}\n`);
  else if (better) { console.error('fewer than facade-faults.known.json: run with --update to keep it'); process.exit(1); }
}
