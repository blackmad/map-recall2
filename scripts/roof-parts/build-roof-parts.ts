/**
 * Give buildings with more than one height their separate parts
 * (src/canalRecall/roofParts.ts).
 *
 *   node --import tsx scripts/roof-parts/build-roof-parts.ts --faces=<faces.json.gz>   # cut: writes scripts/data/roof-parts/parts.json.gz and a report
 *   node --import tsx scripts/roof-parts/build-roof-parts.ts --write                   # stamp the parts on building-tiles and bag-tiles
 *   node --import tsx scripts/roof-parts/build-roof-parts.ts --check                   # exit 1 unless both tile sets carry exactly these parts
 *   node --import tsx scripts/roof-parts/build-roof-parts.ts --prune                   # drop the parts of pands whose outline changed since, then --write
 *   node --import tsx scripts/roof-parts/build-roof-parts.ts --close                   # give the parts the wedges between them and the outline, then --write
 *
 * `--faces` comes from read-3dbag.ts. The committed parts file is enough to
 * stamp the tiles again after a tile rebuild. Left with one height, and listed
 * in the report: a pand whose tower is already a feature of its own
 * (towerPodium.ts), and one whose published height is no longer 3DBAG's (hand
 * set, or corrected from another source).
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { closeCorners, packRoofParts, splitRoofParts, unpackRoofParts } from '../../src/canalRecall/roofParts.ts';
import { rdToLngLat } from '../../src/canalRecall/rdCoordinates.ts';

const flag = (name: string): string | undefined => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const facesFile = flag('faces'), write = process.argv.includes('--write'), check = process.argv.includes('--check');
const ROOT = path.join('public', 'data', 'extracts', 'amsterdam');
const PARTS = path.join('scripts', 'data', 'roof-parts', 'parts.json.gz');
const REPORT = path.join('artifacts', 'roof-parts', 'report.json');
/** The published height is 3DBAG's percentile when it is this close to it. */
const SAME_HEIGHT_M = 0.6;

type Feature = { type: 'Feature'; properties: Record<string, any>; geometry: { type: string; coordinates: any } };
/** `at`: the outline's first corner the parts are packed from. */
type Part = { at: [number, number]; p: string };
type PartsFile = { source: string; pands: Record<string, Part> };
type Faces = { source: string; pands: Record<string, { at: [number, number]; y: number | null; area: number; h70: number | null; max: number | null; faces: [number, number[][]][] }> };

const readGz = <T>(file: string): T => JSON.parse(gunzipSync(readFileSync(file)).toString('utf8')) as T;
const tilesOf = function* (dir: string): Generator<string> {
  const base = path.join(ROOT, dir, '14');
  for (const x of readdirSync(base).sort()) for (const y of readdirSync(path.join(base, x)).sort()) if (y.endsWith('.geojson.gz')) yield path.join(base, x, y);
};
const polygonsOf = (g: Feature['geometry']): number[][][][] => g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];

if (facesFile) {
  const { source, pands } = readGz<Faces>(facesFile);
  const outlines = new Map<string, Feature>(), towers = new Set<string>();
  for (const file of tilesOf('building-tiles')) for (const f of readGz<{ features: Feature[] }>(file).features) {
    const id = String(f.properties.id ?? '');
    if (id.startsWith('tower:')) towers.add(String(f.properties.pand));
    else if (pands[id]) outlines.set(id, f);
  }
  const out: PartsFile = { source, pands: {} };
  const rows: { id: string; year: number | null; areaM2: number; drawnM: number; mainM: number; parts: { heightM: number; areaM2: number }[] }[] = [];
  const left: Record<string, string[]> = { tower: [], height: [], failed: [], absent: [] };
  for (const [id, entry] of Object.entries(pands)) {
    const f = outlines.get(id);
    if (!f) { left.absent.push(id); continue; }
    if (towers.has(id)) { left.tower.push(id); continue; }
    const drawn = Number(f.properties.height), outline = polygonsOf(f.geometry);
    const faces = entry.faces.map(([topM, rings]) => ({ topM, polygon: rings.map(flat => { const ring: number[][] = []; for (let i = 0; i < flat.length; i += 2) { ring.push(rdToLngLat(entry.at[0] + flat[i] / 100, entry.at[1] + flat[i + 1] / 100)); } return ring; }) }));
    let split: ReturnType<typeof splitRoofParts>;
    try { split = splitRoofParts(outline, faces, drawn); } catch { left.failed.push(id); continue; }
    if (!split) continue;
    if (entry.h70 === null || Math.abs(drawn - entry.h70) > SAME_HEIGHT_M) { left.height.push(id); continue; }
    const at = outline[0][0][0] as [number, number];
    out.pands[id] = { at, p: packRoofParts(split.pieces, at) };
    rows.push({ id, year: entry.y, areaM2: entry.area, drawnM: drawn, mainM: split.mainHeightM, parts: split.parts.map(p => ({ heightM: p.heightM, areaM2: Math.round(p.areaM2) })) });
  }
  const bytes = gzipSync(JSON.stringify(out), { level: 9 });
  mkdirSync(path.dirname(PARTS), { recursive: true }); mkdirSync(path.dirname(REPORT), { recursive: true });
  writeFileSync(PARTS, bytes);
  writeFileSync(REPORT, JSON.stringify({ source, left, rows }));
  console.log(`${Object.keys(pands).length} pands read, ${rows.length} cut into parts (${(bytes.length / 1024).toFixed(0)} KB); left as one height: ${Object.entries(left).map(([k, v]) => `${k} ${v.length}`).join(', ')}`);
}

if (process.argv.includes('--prune')) {
  const file = readGz<PartsFile>(PARTS), gone = new Set<string>();
  for (const dir of ['building-tiles', 'bag-tiles']) {
    const seen = new Set<string>();
    for (const tile of tilesOf(dir)) for (const f of readGz<{ features: Feature[] }>(tile).features) {
      const id = String(f.properties.id), part = file.pands[id], at = polygonsOf(f.geometry)[0]?.[0]?.[0];
      if (!part) continue;
      seen.add(id);
      if (!at || at[0] !== part.at[0] || at[1] !== part.at[1]) gone.add(id);
    }
    for (const id of Object.keys(file.pands)) if (!seen.has(id)) gone.add(id);
  }
  for (const id of gone) delete file.pands[id];
  writeFileSync(PARTS, gzipSync(JSON.stringify(file), { level: 9 }));
  console.log(`${gone.size} pands back to one height: ${[...gone].join(', ')}`);
}

if (process.argv.includes('--close')) {
  const file = readGz<PartsFile>(PARTS), done = new Set<string>();
  let closed = 0;
  const failed: string[] = [];
  for (const tile of tilesOf('building-tiles')) for (const f of readGz<{ features: Feature[] }>(tile).features) {
    const id = String(f.properties.id), part = file.pands[id], outline = polygonsOf(f.geometry), pieces = part && !done.has(id) ? unpackRoofParts(part.p, part.at) : null;
    if (!pieces) continue;
    done.add(id);
    let next: ReturnType<typeof closeCorners> = null;
    try { next = closeCorners(outline, pieces); } catch { failed.push(id); }
    if (next) { part.p = packRoofParts(next, part.at); closed++; }
  }
  writeFileSync(PARTS, gzipSync(JSON.stringify(file), { level: 9 }));
  console.log(`${closed} of ${done.size} pands had ground between their parts and their outline${failed.length ? `; could not read ${failed.join(', ')}` : ''}`);
}

if (write || check) {
  const { pands } = readGz<PartsFile>(PARTS);
  const problems: string[] = [];
  for (const dir of ['building-tiles', 'bag-tiles']) {
    const seen = new Set<string>();
    let before = 0, after = 0, tiles = 0;
    for (const file of tilesOf(dir)) {
      const raw = readFileSync(file), text = gunzipSync(raw).toString('utf8'), lines = text.split('\n'), perLine = lines.some(l => l.startsWith('{"type":"Feature"'));
      const stamp = (f: Feature): boolean => {
        const p = f.properties, part = pands[String(p.id)];
        if (!part) { if (p.roofParts === undefined) return false; problems.push(`${p.id}: parts nobody cut`); delete p.roofParts; return true; }
        const at = polygonsOf(f.geometry)[0]?.[0]?.[0];
        if (!at || at[0] !== part.at[0] || at[1] !== part.at[1]) { problems.push(`${p.id}: its outline changed since the parts were cut`); return false; }
        seen.add(String(p.id));
        if (p.roofParts === part.p) return false;
        problems.push(`${p.id}: ${dir} does not carry its parts`);
        p.roofParts = part.p;
        return true;
      };
      let dirty = false, next: string;
      if (perLine) next = lines.map(line => {
        if (!line.startsWith('{"type":"Feature"')) return line;
        const comma = line.endsWith(','), f = JSON.parse(comma ? line.slice(0, -1) : line) as Feature;
        if (!stamp(f)) return line;
        dirty = true;
        return JSON.stringify(f) + (comma ? ',' : '');
      }).join('\n');
      else {
        const collection = JSON.parse(text) as { features: Feature[] };
        for (const f of collection.features) if (stamp(f)) dirty = true;
        next = JSON.stringify(collection) + (text.endsWith('\n') ? '\n' : '');
      }
      if (!dirty || !write) continue;
      const gz = gzipSync(next, { level: 9 });
      before += gzipSync(text, { level: 9 }).length; after += gz.length; tiles++;
      writeFileSync(file, gz);
    }
    for (const id of Object.keys(pands)) if (!seen.has(id)) problems.push(`${id}: not in ${dir}`);
    if (write) console.log(`${dir}: ${seen.size} pands with parts, ${tiles} tiles rewritten, ${((after - before) / 1024).toFixed(0)} KB gzip more`);
  }
  if (check && write) console.log('stamped; run --check on its own to verify');
  else if (check) {
    for (const [id, part] of Object.entries(pands)) if (!unpackRoofParts(part.p, part.at)) problems.push(`${id}: unreadable parts`);
    if (problems.length) { console.error(`${problems.length} problems:\n${problems.slice(0, 20).join('\n')}`); process.exit(1); }
    console.log(`roof parts: ${Object.keys(pands).length} pands, both tile sets carry them`);
  }
}
