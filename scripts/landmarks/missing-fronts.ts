/**
 * Street fronts missing from the hand-made models (2026-12-25: eight holes in the Overtoom's rows).
 *
 * A model takes every building of its list off the map. Along each of those buildings' registered outlines this looks for
 * pieces of 3 m or more where neither that model nor another stands (src/canalRecall/landmarks/missingFronts.ts), and
 * counts the ones a rider sees: at least SEEN_MIN metres of street look at them over the roofs between, and no neighbour stands against
 * them (blank-walls.ts `seen`, the same rule). The known list holds the metres per model and may only shrink. Parts that
 * photos show were taken down are no hole: missing-fronts.gone.json names each spot with its evidence (goneFronts.ts).
 *
 *   npm run check:missing-fronts                    # every model against missing-fronts.known.json
 *   npm run check:missing-fronts -- --id=a,b        # some models, with every place
 *   npm run check:missing-fronts -- --out=<json>    # every place, most seen first
 *   npm run check:missing-fronts -- --update        # lower the known list; it never grows
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {goneFront, type GoneFront} from '../../src/canalRecall/landmarks/goneFronts';
import {cellReader, lowCells, openRuns, type LowCells, type OpenRun} from '../../src/canalRecall/landmarks/missingFronts';
import {pointInRing} from '../../src/canalRecall/landmarks/signaturePlacement';
import {codeKey, Derived, fileKey} from '../gate/derived';
import {allSpecs, buildingsIn, readJson, ROOT, touching} from '../lib/placedFootprints';
import {ratchet} from '../lib/ratchet';
import {placedSoup, SEEN_MIN, seen, type SeenPatch} from './blank-walls';

const KNOWN = path.join(import.meta.dirname, 'missing-fronts.known.json'), GONE_LIST = path.join(import.meta.dirname, 'missing-fronts.gone.json'), SLACK_M = 0.5, KY = 110_574, kx = (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180);
const CODE = {files: ['scripts/landmarks/blank-walls.ts'], closures: ['src/canalRecall/landmarks/missingFronts.ts', 'src/canalRecall/landmarks/signaturePlacement.ts', 'scripts/landmarks/material-soup.ts']};
type LngLat = readonly [number, number];
export interface MissingFront extends SeenPatch {pand: string}

export async function missingFronts(ids?: readonly string[]): Promise<{models: number; places: MissingFront[]}> {
  const memo = new Derived<{anchor: LngLat; cells: LowCells}>('missing-fronts', codeKey(CODE).key), specs = allSpecs();
  const covers = (readJson(`${ROOT}/public/canal-drive/models/covers.json`) as {models: Record<string, {p?: string[]}>}).models;
  // Every model's ground floor, so that a building one model hides and another draws is not a hole.
  const all: {id: string; anchor: LngLat; box: [number, number, number, number]; at: (x: number, z: number) => boolean}[] = [];
  for (const s of specs) {
    const file = path.join(ROOT, 'public/canal-drive', s.modelUrl.replace(/^\.\//, '').replace(/\?.*$/, ''));
    if (!fs.existsSync(file)) continue;
    const {anchor, cells: c} = await memo.through([s, fileKey(path.relative(ROOT, file))], async () => { const {soup, anchor} = await placedSoup(s, file); return {anchor, cells: lowCells(soup.positions, soup.indices)}; }, s.id);
    all.push({id: s.id, anchor, box: [c.x0 / 2 - 5, c.z0 / 2 - 5, (c.x0 + c.w) / 2 + 5, (c.z0 + c.h) / 2 + 5], at: cellReader(c)});
  }
  const byId = new Map(specs.map(s => [s.id, s])), places: MissingFront[] = [], gone = readJson(GONE_LIST) as GoneFront[];
  for (const m of all) {
    if (ids && !ids.includes(m.id)) continue;
    const spec = byId.get(m.id)!, own = new Set([...(spec.suppressOsmIds ?? []), ...(covers[m.id]?.p ?? []).map(p => p.startsWith('NL.') ? p : `NL.IMBAG.Pand.${p}`)]), K = kx(m.anchor[1]);
    const window = {w: m.anchor[0] + (m.box[0] - 60) / K, e: m.anchor[0] + (m.box[2] + 60) / K, n: m.anchor[1] - (m.box[1] - 60) / KY, s: m.anchor[1] - (m.box[3] + 60) / KY};
    const near = all.map(o => ({o, dx: (o.anchor[0] - m.anchor[0]) * K, dz: (m.anchor[1] - o.anchor[1]) * KY})).filter(({o, dx, dz}) => o.box[0] + dx < m.box[2] + 60 && o.box[2] + dx > m.box[0] - 60 && o.box[1] + dz < m.box[3] + 60 && o.box[3] + dz > m.box[1] - 60);
    const built = (x: number, z: number) => near.some(({o, dx, dz}) => o.at(x - dx, z - dz));
    const around = touching(buildingsIn(window), window), lng = (x: number) => m.anchor[0] + x / K, lat = (z: number) => m.anchor[1] - z / KY;
    // A line between two houses is no street front, whoever draws the other one.
    const inside = (b: (typeof around)[number], x: number, z: number) => b.rings.some(r => pointInRing([lng(x), lat(z)], r));
    const joined = (self: string, {a, b, out}: OpenRun) => [0.2, 0.5, 0.8].filter(t => around.some(o => o.id !== self && inside(o, a[0] + (b[0] - a[0]) * t + out[0], a[1] + (b[1] - a[1]) * t + out[1]))).length >= 2;
    const found = around.filter(b => own.has(b.id)).flatMap(b => b.rings.flatMap(r => openRuns(r.map(p => [(p[0] - m.anchor[0]) * K, (m.anchor[1] - p[1]) * KY] as const), built)).filter(run => !joined(b.id, run)).map(run => ({b, run})));
    if (!found.length) continue;
    const patches = found.map(({run: {a, b, out, widthM}}) => ({bearingDeg: +((Math.atan2(out[0], -out[1]) * 180 / Math.PI + 360) % 360).toFixed(1), widthM, heightM: 3, areaM2: widthM * 3, bottomM: 0, centre: [(a[0] + b[0]) / 2, 2, (a[1] + b[1]) / 2] as [number, number, number]}));
    seen(spec, m.anchor, patches, true).forEach((p, i) => { const place = {...p, pand: found[i].b.id}; if (!p.party && !p.far && p.seenM >= SEEN_MIN && !goneFront(place, gone)) places.push(place); });
  }
  return {models: all.length, places: places.sort((a, b) => b.seenM * b.widthM - a.seenM * a.widthM)};
}

async function main() {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), ids = arg('id')?.split(','), update = process.argv.includes('--update');
  const {models, places} = await missingFronts(ids), now: Record<string, number> = {};
  for (const p of places) now[p.id] = +((now[p.id] ?? 0) + p.widthM).toFixed(1);
  if (arg('out')) fs.writeFileSync(arg('out')!, JSON.stringify(places));
  const line = (p: MissingFront) => `${p.id}: ${p.widthM} m of ${p.pand.replace('NL.IMBAG.Pand.', '')} without a wall, faces ${p.bearingDeg}, seen from ${p.seenM} m of ${p.street || 'a path'} @ ${p.at[1]},${p.at[0]}`;
  if (ids) { for (const p of places) console.log(line(p)); return; }
  const known = fs.existsSync(KNOWN) ? readJson(KNOWN) as {note: string; models: Record<string, number>} : null, {fails, next} = ratchet(known?.models ?? null, now, SLACK_M);
  if (update || !known) {
    const note = known?.note ?? 'Metres of street front per model where a building it hides has no wall (missing-fronts.ts). The list may only shrink.';
    fs.writeFileSync(KNOWN, `{\n "note": ${JSON.stringify(note)},\n "models": {\n${Object.entries(next).sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, m]) => `  ${JSON.stringify(id)}: ${m}`).join(',\n')}\n }\n}\n`);
  }
  for (const f of fails) if (!(update && f.kind === 'fixed')) { console.error(`FAIL ${f.key}: missing front ${f.why}`); for (const p of places.filter(q => q.id === f.key).slice(0, 4)) console.error(`     ${line(p)}`); process.exitCode = 1; }
  console.log(`missing fronts: ${places.length} pieces, ${Object.values(now).reduce((a, b) => a + b, 0).toFixed(0)} m, on ${Object.keys(now).length} of ${models} models`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
