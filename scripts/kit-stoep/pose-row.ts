/**
 * The pands a depth pose looks along (lane canal-stoops, 2026-12-12): every generic-path pand whose footprint comes within
 * --lateral m of the rider's heading line, --ahead m in front, with its stoop evidence (HouseSpec view stoop and source,
 * the register's raw stoop words) and the address the municipal monument record gives. For choosing the pands to read.
 *
 *   node --import tsx scripts/kit-stoep/pose-row.ts <pose,pose,...> [--ahead 70] [--lateral 22] [--json out.json]
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { PreviewSession } from '../house-preview/preview.ts';
import { asPolygons } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { DEPTH_POSES } from '../perf/framePoses.ts';
import { registerStoopWords } from '../../src/canalRecall/stoopEvidence.ts';

const argv = process.argv.slice(2), opt = (k: string, d: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const ahead = Number(opt('--ahead', '70')), lateral = Number(opt('--lateral', '22')), jsonOut = argv.includes('--json') ? opt('--json', '') : '';
const KX = (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180), KY = 110_540;
const tileOf = (lng: number, lat: number) => { const n = 2 ** 14, r = lat * Math.PI / 180; return `${Math.floor(((lng + 180) / 360) * n)}/${Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)}`; };

const register = JSON.parse(zlib.gunzipSync(fs.readFileSync('scripts/data/amsterdam-monument-register/records.json.gz')).toString('utf8'));
const addressOf = new Map<string, string>(), textOf = new Map<string, string>();
const byNr = new Map<string, string>();
for (const m of register.municipal) { const t = m.metadata?._links?.self?.title; if (t) byNr.set(m.monumentNumber, t); for (const id of m.bagPandIds ?? []) if (t && !addressOf.has(id)) addressOf.set(id, t); }
for (const r of register.rce) { const t = r.descriptions.map((d: { text: string }) => d.text).join(' '); for (const id of r.bagPandIds ?? []) { textOf.set(id, t); if (!addressOf.has(id) && byNr.has(r.monumentNumber)) addressOf.set(id, byNr.get(r.monumentNumber)!); } }

const session = new PreviewSession('photo');
const out: Record<string, unknown[]> = {};
for (const name of argv[0].split(',')) {
  const pose = DEPTH_POSES.find(p => p.name === name);
  if (!pose) throw new Error(`no depth pose ${name}`);
  const [lng, lat] = pose.rider, kx = KX(lat), b = pose.bearing * Math.PI / 180, fx = Math.sin(b), fy = Math.cos(b);
  const tiles = new Set<string>();
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) tiles.add(tileOf(lng + dx * ahead / kx, lat + dy * ahead / KY));
  const rows = [];
  for (const t of tiles) for (const r of await session.rows(t)) {
    const f = r.styled, p = f?.properties as Record<string, unknown> | undefined;
    if (!f?.geometry || !p) continue;
    let best: { along: number; side: number } | null = null;
    for (const [x0, y0] of asPolygons(f.geometry).flat(2) as number[][]) {
      const x = (x0 - lng) * kx, y = (y0 - lat) * KY, along = x * fx + y * fy, side = x * fy - y * fx;
      if (along < -5 || along > ahead || Math.abs(side) > lateral) continue;
      if (!best || Math.abs(side) < Math.abs(best.side)) best = { along, side };
    }
    if (!best) continue;
    const id = String(p.id).replace('NL.IMBAG.Pand.', ''), hs = p.houseSpec as { src?: Record<string, string>; stoop?: unknown } | undefined;
    rows.push({ pand: id, address: addressOf.get(id) ?? null, along: +best.along.toFixed(1), side: best.side > 0 ? 'right' : 'left', lateralM: +Math.abs(best.side).toFixed(1),
      specStoop: p.specStoop ?? null, specStoopSrc: hs?.src?.stoop ?? null, registerWords: registerStoopWords(textOf.get(id) ?? ''), rowFront: typeof p.rowFront === 'string' ? p.rowFront : null, rowSeries: typeof p.rowSeries === 'string' ? p.rowSeries : null, facade: p.facade ?? null });
  }
  rows.sort((a, b) => a.along - b.along);
  out[name] = rows;
  console.log(`\n${name} (${pose.rider.join(',')} heading ${pose.bearing}): ${rows.length} pands`);
  for (const r of rows) console.log(`  ${r.pand} ${String(r.address ?? '-').padEnd(28)} ${r.side.padEnd(5)} ${String(r.along).padStart(5)} m ahead, ${String(r.lateralM).padStart(4)} m off  spec ${r.specStoop ? `stoop(${r.specStoopSrc})` : '-'}  register ${r.registerWords.join('/') || '-'}  ${r.rowFront ? `rowFront ${r.rowFront}` : ''}${r.rowSeries ? ` series ${r.rowSeries}` : ''}`);
}
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(out, null, 1));
