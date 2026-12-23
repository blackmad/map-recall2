/**
 * Job C (mistral/house-fronts): fetch aimed street-panorama thumbnails for an explicit list of BAG pands.
 *
 *   node --import tsx scripts/postwar-fronts/fetch-photos.ts [--set=selftest|batch] [--limit=N]
 *
 * Reads scripts/postwar-fronts/id-list.json ([{id, address, year, heightM, set, cluster}]), picks each pand's
 * road-facing wall and best clear panorama with the shared pand-reference toolkit (same steps as
 * scripts/postwar-kit/sample-photos.ts), and writes:
 *   artifacts/postwar-fronts/photos/<id>.jpg   aimed thumbnail (Gemeente Amsterdam, CC BY 4.0)
 *   artifacts/postwar-fronts/photos.json       per-pand metadata (panoId, panoDate, obliquity, camera, wall ends)
 *
 * The panorama cache is the shared .cache/pand-reference (PAND_REFERENCE_CACHE); requests are rate-limited.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.PAND_REFERENCE_CACHE ??= path.join(os.homedir(), 'Code/map-recall2/.cache/pand-reference');
const core = await import('../pand-reference/core.ts');
const select = await import('../pand-reference/select.ts');
const { aimedThumbnail, wallHeight } = await import('../pand-reference/rectify.ts');
const { rayBlocked } = await import('../house-crops/flags.ts');
const { rdToLngLat } = await import('../../src/canalRecall/facade/rdNew.ts');
core.http.userAgent = 'MapRecall-PostwarFronts/1.0 (+https://github.com/blackmad/map-recall2)';
core.http.minGapMs = 400;

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'artifacts/postwar-fronts');
fs.mkdirSync(path.join(OUT, 'photos'), { recursive: true });

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const wantSet = arg('set');
const limit = arg('limit') ? Number(arg('limit')) : Infinity;

const list = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/postwar-fronts/id-list.json'), 'utf8')) as any[];
const META = path.join(OUT, 'photos.json');
const out: Record<string, any> = fs.existsSync(META) ? JSON.parse(fs.readFileSync(META, 'utf8')) : {};

let done = 0;
for (const r of list) {
  if (wantSet && r.set !== wantSet) continue;
  if (done >= limit) break;
  if (out[r.id]?.photo) { done++; continue; }
  try {
    const fp = (await core.findPands([r.id])).get(core.normId(r.id));
    if (!fp) { out[r.id] = { ...r, skip: 'not in tiles' }; continue; }
    const centre = { x: fp.ring.reduce((s, p) => s + p.x, 0) / fp.ring.length, y: fp.ring.reduce((s, p) => s + p.y, 0) / fp.ring.length };
    const others = await core.neighbourhood(centre);
    const picked = await select.pickWall(fp, others);
    const wall = [picked.wall, ...(picked.others ?? [])].filter((w): w is NonNullable<typeof w> => !!w && w.facing > 0.5 && w.roadDistM < 45).sort((p, q) => q.len - p.len)[0] ?? picked.wall;
    if (!wall) { out[r.id] = { ...r, skip: 'no wall' }; continue; }
    const ranked = select.rankPanos(wall, await select.listPanos(wall.mid));
    const rings = others.filter(o => o.id !== fp.id && Math.hypot(o.ring[0].x - wall.mid.x, o.ring[0].y - wall.mid.y) < 120).map(o => o.ring);
    const camRd = (rec: any) => core.lngLatToRd([rec.geometry.coordinates[0], rec.geometry.coordinates[1]]);
    const pick = ranked.find(p => !rayBlocked(camRd(p.record), wall.mid, [wall.nx, wall.ny], rings));
    const base = { ...r, bearingDeg: Math.round((Math.atan2(wall.nx, wall.ny) * 180 / Math.PI + 360) % 360), wallM: Math.round(wall.len) };
    if (!pick || pick.obliquityDeg > 35) { out[r.id] = { ...base, skip: pick ? `oblique ${Math.round(pick.obliquityDeg)}` : 'no clear panorama' }; continue; }
    const thumb = await aimedThumbnail(pick, wall, r.heightM, 40);
    const pitchDeg = Math.round(Math.atan((wallHeight(r.heightM, 40) / 2 - 2.4) / Math.max(pick.distM, 4)) * 180 / Math.PI);
    if (!thumb) { out[r.id] = { ...base, skip: 'thumbnail failed' }; continue; }
    fs.writeFileSync(path.join(OUT, 'photos', `${r.id}.jpg`), thumb.jpeg);
    const cam = pick.record.geometry.coordinates;
    out[r.id] = { ...base, photo: `photos/${r.id}.jpg`, panoId: pick.panoId, panoDate: pick.timestamp?.slice(0, 10), obliquityDeg: Math.round(pick.obliquityDeg), distM: Math.round(pick.distM),
      camera: [cam[0], cam[1]], headingDeg: thumb.headingDeg, fovDeg: thumb.fovDeg, pitchDeg,
      wallEnds: [rdToLngLat(wall.a), rdToLngLat(wall.b)], wallMid: rdToLngLat(wall.mid) };
    done++;
    console.log(`${done} ${r.id} ${r.address} pano=${pick.panoId} ${out[r.id].panoDate} obl=${out[r.id].obliquityDeg}`);
  } catch (e) { out[r.id] = { ...r, skip: String((e as Error).message).slice(0, 160) }; console.log(`ERR ${r.id} ${String((e as Error).message).slice(0, 100)}`); }
  fs.writeFileSync(META, JSON.stringify(out, null, 1));
}
fs.writeFileSync(META, JSON.stringify(out, null, 1));
const ok = Object.values(out).filter((r: any) => r.photo).length;
const skipped = Object.values(out).filter((r: any) => r.skip).length;
console.log(`photos: ${ok}, skipped: ${skipped}, requests: ${core.http.requests}`);
