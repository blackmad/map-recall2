// Adds the register's work, school, sport and care buildings to the industrial table (src/canalRecall/industrial/
// publicUse.ts) and the halls outside the woonplaats Amsterdam that the first build never saw. Rows already in the
// table are kept as they are; the script only adds, and running it twice gives the same file.
//   npx tsx scripts/industrial/fetch-bag-uses.ts && npx tsx scripts/industrial/fetch-bag-pands.ts
//   npx tsx scripts/industrial/extend-from-bag.ts [--publish] [--uses=<file>] [--pands=<file>]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { classifyIndustrial, ringRoundness, type IndustrialKind } from '../../src/canalRecall/industrial/industrialClass.ts';
import { INDUSTRIAL_FILE, type IndustrialTable } from '../../src/canalRecall/industrial/industrialTable.ts';
import { isPublicUse } from '../../src/canalRecall/industrial/publicUse.ts';
import { BUILDING_TYPES, shortBuildingId } from '../../src/canalRecall/buildingFacts.ts';

const EXTRACT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../public/data/extracts/amsterdam');
const arg = (name: string, fallback: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const json = (file: string) => JSON.parse(fs.readFileSync(file, 'utf8'));
const gz = (file: string) => JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString());
const areas = json(arg('uses', '.cache/industrial/bag-uses.json')).pands as Record<string, { vbos: number; area: Record<string, number> }>;
const pands = json(arg('pands', '.cache/industrial/bag-pands.json')).pands as Record<string, { year: number; uses: string[]; units: number }>;
const table = json(path.join(EXTRACT, INDUSTRIAL_FILE)) as IndustrialTable;

const reserved = new Set<string>(Object.keys(json(path.join(EXTRACT, 'monument-facts.json')).buildings ?? {}));
for (const list of Object.values<string[]>(json(path.join(EXTRACT, 'landmark-buildings.json')).buildings ?? {})) for (const id of list) reserved.add(String(id));
for (const id of Object.keys(json(path.join(EXTRACT, 'kit-pands.json')).ids ?? {})) reserved.add(id);

const KX = 111_320 * Math.cos(52.37 * Math.PI / 180), KY = 110_540;
const added: Record<string, IndustrialKind> = {}, counts: Record<string, number> = {};
/** A pand drawn in pieces (`part:`, `passage:`, `tower:`), by pand: judged as one building below. */
const pieces = new Map<string, Map<string, { year: number | null; heightM: number; minHeightM: number; areaM2: number; osmBuilding?: string; uses: Record<string, number>; held: boolean }>>();
const tilesDir = path.join(EXTRACT, 'building-tiles/14');
for (const x of fs.readdirSync(tilesDir)) for (const file of fs.readdirSync(path.join(tilesDir, x))) {
  const factsFile = path.join(EXTRACT, 'building-facts/14', x, file.replace('.geojson.gz', '.json.gz'));
  const facts = fs.existsSync(factsFile) ? gz(factsFile).buildings ?? {} : {};
  for (const f of gz(path.join(tilesDir, x, file)).features ?? []) {
    const id = String(f.properties?.id ?? ''), pand = /NL\.IMBAG\.Pand\.(\d{16})/.exec(id)?.[1];
    if (!pand || !pands[pand] || added[id]) continue;
    if (table.ids[id] && !/^(part|passage|tower):/.test(id)) continue;
    const g = f.geometry, rings: number[][][] = g?.type === 'Polygon' ? [g.coordinates[0]] : g?.type === 'MultiPolygon' ? g.coordinates.map((p: number[][][]) => p[0]) : [];
    if (!rings.length) continue;
    const shapes = rings.map(r => ringRoundness(r.map(([lng, lat]) => [lng * KX, lat * KY]))), big = shapes.reduce((a, s) => (s.areaM2 > a.areaM2 ? s : a));
    const row = facts[shortBuildingId(id)] as number[] | undefined;
    // The pieces of a pand cut into parts (`part:…`) have no facts row: the register's own year then.
    const year = [row?.[0], pands[pand].year].find(y => y && y >= 1200 && y <= 2030) ?? null;
    const common = {
      heightM: Number(f.properties.height) || 0, minHeightM: Number(f.properties.minHeight) || 0, areaM2: shapes.reduce((s, r) => s + r.areaM2, 0), year,
      osmBuilding: row && row[1] >= 0 ? BUILDING_TYPES[row[1]] as string : undefined,
      uses: areas[pand]?.area ?? Object.fromEntries(pands[pand].uses.map(u => [u, 1])),
    };
    const held = reserved.has(id) || reserved.has(`NL.IMBAG.Pand.${pand}`);
    if (/^(part|passage|tower):/.test(id)) {
      (pieces.get(pand) ?? pieces.set(pand, new Map()).get(pand)!).set(id, { ...common, held });
      if (table.ids[id]) continue;
    }
    const hall = classifyIndustrial({ id, ...common, roundness: big.roundness, vertices: big.vertices, vbos: areas[pand]?.vbos ?? pands[pand].units, woonVbos: 0, landmark: held }).kind;
    const kind = hall ?? (isPublicUse({ ...common, dwelling: false, reserved: held }) ? 'office' : null);
    if (!kind) continue;
    added[id] = kind; counts[kind] = (counts[kind] ?? 0) + 1;
  }
}
// One use per building: a podium of 4 m or a wing that starts at 4.5 m fails the rule alone, and the offices on the
// Ankerweg (pand 0363100012255036, 210,000 m2) stood there as nine storeys of sash windows and front doors.
const kindOf = (id: string) => table.ids[id] ?? added[id];
for (const [pand, parts] of pieces) {
  const all = [...parts.values()], whole = kindOf(`NL.IMBAG.Pand.${pand}`);
  const one = { ...all[0], heightM: Math.max(...all.map(p => p.heightM)), minHeightM: Math.min(...all.map(p => p.minHeightM)), areaM2: all.reduce((s, p) => s + p.areaM2, 0), dwelling: false, reserved: all.some(p => p.held) };
  if (one.reserved || (whole ?? 'office') !== 'office') continue;
  if (whole !== 'office' && ![...parts.keys()].some(id => kindOf(id) === 'office') && !isPublicUse(one)) continue;
  for (const id of parts.keys()) if (!kindOf(id)) { added[id] = 'office'; counts.pieces = (counts.pieces ?? 0) + 1; }
}
console.log('added', counts, 'to', Object.keys(table.ids).length);
const note = ' + scripts/industrial/extend-from-bag.ts: BAG WFS pand gebruiksdoel';
const next: IndustrialTable = { version: 1, source: table.source.includes(note) ? table.source : table.source + note, ids: { ...table.ids, ...added } };
const out = process.argv.includes('--publish') ? path.join(EXTRACT, INDUSTRIAL_FILE) : 'artifacts/industrial/staging/industrial-buildings.json';
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(next));
console.log('wrote', out);
