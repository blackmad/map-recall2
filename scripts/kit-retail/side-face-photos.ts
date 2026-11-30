/**
 * Side-face photo cuts (lane r25-l): for each kit-retail side street face (scripts/kit-retail/kit-retail.ts inventory
 * `sides[]`), the ground and first storeys cut from the newest usable facing open-data Amsterdam panorama
 * (data.amsterdam.nl, CC BY 4.0), so a reader can say whether the shop really wraps the corner on that face
 * (data/kit-retail/side-face-reads.json).
 *
 * A pand's side segments on one bearing (within 4 deg) are one side: the cut spans all of them plus CONTEXT_M either
 * side (the corner with the front street shows), with thin uprights at the side's own ends (magenta: the corner with the front). Panoramas are ranked by
 * the shared recency-first picker (pand-reference rankPanos -> scripts/panoramas/pick.ts); the first PER usable picks
 * are cut. Panoramas this run downloads are purged afterwards.
 *
 *   node --import tsx scripts/kit-retail/side-face-photos.ts --inventory=<inventory.json> --out=<dir>
 *        [--why=bag-shop-corner] [--keys=<pand:bearing,...>] [--per=2]
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { http, lngLatToRd, panoTracker, purgeFiles, CACHE_DIR } from '../pand-reference/core.ts';
import { listPanos, rankPanos, type RankWindow, type Wall } from '../pand-reference/select.ts';
import { aimPose, frameFor, gridConvergenceDeg, projectRd, type WallQuad } from '../house-frames/pose.ts';
import { cutPerspective, loadEquirect } from '../house-frames/photo.ts';
import { sideFaceKey } from '../../src/canalRecall/kitRetail/sideFaceReads.ts';
import { segDistance, type P2 } from '../../src/canalRecall/kitRetail/kitRetail.ts';

http.userAgent = 'MapRecall/1.0 (+https://github.com/blackmad/map-recall2)';
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const OUT = arg('out')!, PER = Number(arg('per') ?? 2), WHY = (arg('why') ?? 'bag-shop-corner').split(','), KEYS = arg('keys')?.split(',');
const CONTEXT_M = 2.5, HEIGHT_M = 7.5;
const WINDOW: RankWindow = { minD: 3.5, maxD: 28, strict: [5, 18], maxObliquityDeg: 55, usableObliquityDeg: 45 };
fs.mkdirSync(OUT, { recursive: true });

type Side = { lengthM: number; why: string; bearingDeg: number; mid: number[] };
type Row = { source: string; pandId: string; address?: string; sides: Side[] };
const inv = JSON.parse(fs.readFileSync(arg('inventory')!, 'utf8')) as { rows: Row[] };

// One entry per pand side (segments on one bearing merged).
type Group = { key: string; source: string; pandId: string; address?: string; bearingDeg: number; whys: Set<string>; segs: Side[] };
const groups: Group[] = [];
for (const r of inv.rows) for (const s of r.sides) {
  const g = groups.find(x => x.pandId === r.pandId && Math.abs(((x.bearingDeg - s.bearingDeg + 540) % 360) - 180) <= 4);
  if (g) { g.segs.push(s); g.whys.add(s.why); } else groups.push({ key: sideFaceKey(r.pandId, s.bearingDeg), source: r.source, pandId: r.pandId, address: r.address, bearingDeg: s.bearingDeg, whys: new Set([s.why]), segs: [s] });
}
const want = groups.filter(g => KEYS ? KEYS.includes(g.key) : [...g.whys].some(w => WHY.includes(w)));

const before = new Set(fs.existsSync(CACHE_DIR) ? fs.readdirSync(CACHE_DIR).filter(f => f.endsWith('.jpg')) : []);
panoTracker.touched = new Set();
const receipts: Record<string, unknown> = {};
for (const g of want) {
  const b = g.bearingDeg * Math.PI / 180, n = { x: Math.sin(b), y: Math.cos(b) }, t = { x: n.y, y: -n.x };
  const mids = g.segs.map(s => lngLatToRd([s.mid[0], s.mid[1]]));
  const o = mids[0], along = (p: { x: number; y: number }) => (p.x - o.x) * t.x + (p.y - o.y) * t.y, off = (p: { x: number; y: number }) => (p.x - o.x) * n.x + (p.y - o.y) * n.y;
  const s0 = Math.min(...g.segs.map((s, i) => along(mids[i]) - s.lengthM / 2)), s1 = Math.max(...g.segs.map((s, i) => along(mids[i]) + s.lengthM / 2));
  const d0 = mids.reduce((s, p) => s + off(p), 0) / mids.length;
  const at = (s: number) => ({ x: o.x + t.x * s + n.x * d0, y: o.y + t.y * s + n.y * d0 });
  const a = at(s0), bb = at(s1), len = s1 - s0, mid = at((s0 + s1) / 2);
  // The side's corner with the front (the end nearest the pand's front wall) is drawn magenta, the other end cyan.
  const factsFile = path.join('scripts/block-face/faces', g.source, 'pands', g.pandId, 'facts.json');
  const front = fs.existsSync(factsFile) ? (JSON.parse(fs.readFileSync(factsFile, 'utf8')).fronts?.[0]?.endpointsRD as number[][] | undefined) : undefined;
  const fd = (p: { x: number; y: number }) => front ? segDistance([p.x, p.y], front[0] as P2, front[1] as P2) : 0;
  const cornerEnd = front ? (fd(a) <= fd(bb) ? a : bb) : null;
  const wall: Wall = { a, b: bb, len, nx: n.x, ny: n.y, mid, roadDistM: 0, facing: 1 };
  const quad: WallQuad = { a: at(s0 - CONTEXT_M), b: at(s1 + CONTEXT_M), heightM: HEIGHT_M };
  const cuts: unknown[] = [];
  try {
    const ranked = rankPanos(wall, await listPanos(mid, 30), WINDOW);
    for (const pick of ranked.slice(0, PER)) {
      const img = await loadEquirect(pick.record, 'medium'); if (!img) continue;
      const ll: [number, number] = [pick.record.geometry.coordinates[0], pick.record.geometry.coordinates[1]], published = Number(pick.record.geometry.coordinates[2]);
      const pose = aimPose({ lngLat: ll, cameraNap: published > 0 ? published - 43.5 : null }, quad, { width: 1100, height: 700 }), frame = frameFor(pose);
      const cut = cutPerspective(img, frame, gridConvergenceDeg(ll));
      for (const end of [a, bb]) {
        const corner = end === cornerEnd, col = corner ? [255, 0, 200] : [0, 230, 255];
        const p0 = projectRd(frame, pose, end, 0), p1 = projectRd(frame, pose, end, HEIGHT_M);
        if (p0.depth <= 0) continue;
        for (let y = Math.max(0, Math.round(Math.min(p0.y, p1.y))); y < Math.min(cut.height, Math.round(Math.max(p0.y, p1.y))); y++) {
          const k = (y - p0.y) / ((p1.y - p0.y) || 1), x0 = Math.round(p0.x + (p1.x - p0.x) * k);
          for (let x = x0 - 1; x <= x0; x++) if (x >= 0 && x < cut.width) { const q = (y * cut.width + x) * 3; cut.data[q] = col[0]; cut.data[q + 1] = col[1]; cut.data[q + 2] = col[2]; }
        }
      }
      const file = path.join(OUT, `${g.key.replace(':', '-')}-${pick.panoId}.jpg`);
      await sharp(Buffer.from(cut.data), { raw: { width: cut.width, height: cut.height, channels: 3 } }).jpeg({ quality: 85 }).toFile(file);
      cuts.push({ pano: pick.panoId, date: String(pick.timestamp).slice(0, 10), year: pick.missionYear, distM: +pick.distM.toFixed(1), obliquityDeg: +pick.obliquityDeg.toFixed(1), clipped: pose.clipped, file });
    }
    receipts[g.key] = { source: g.source, pandId: g.pandId, address: g.address, bearingDeg: g.bearingDeg, why: [...g.whys], lengthM: +len.toFixed(2), segments: g.segs.length, candidates: ranked.length, cuts };
  } catch (err) { receipts[g.key] = { source: g.source, pandId: g.pandId, address: g.address, bearingDeg: g.bearingDeg, why: [...g.whys], skip: (err as Error).message }; }
  console.log(`${g.key} ${g.address} ${[...g.whys]}: ${cuts.length} cuts`);
  const mine = [...panoTracker.touched].filter(f => !before.has(path.basename(f))); panoTracker.touched.clear(); await purgeFiles(mine);
  fs.writeFileSync(path.join(OUT, 'receipts.json'), JSON.stringify(receipts, null, 1));
}
console.log(`${want.length} sides -> ${OUT}; ${http.requests} requests, ${(http.bytes / 1048576).toFixed(1)} MB (purged)`);
