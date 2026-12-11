/**
 * Placing and proving depth poses (lane depth-poses2, 2026-12-11).
 *   node --import tsx scripts/look/depth-pose-footprint.ts snap "<street>" <lng> <lat>      nearest centre-line point + bearings
 *   node --import tsx scripts/look/depth-pose-footprint.ts house "<street>" <nr> <lng> <lat> BAG address point near a guess
 *   node --import tsx scripts/look/depth-pose-footprint.ts check <lng> <lat> <headingDeg>    inside a footprint? nearest left/right
 * Reads streets-routing.json and building-tiles of the published Amsterdam extract; no writes.
 */
import fs from 'node:fs';
import zlib from 'node:zlib';
import { vbosNear } from '../retail-ground/bag-vbo.ts';

const ROOT = 'public/data/extracts/amsterdam';
const tileOf = (lng: number, lat: number) => { const n = 2 ** 14, r = lat * Math.PI / 180; return [Math.floor(((lng + 180) / 360) * n), Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)] as const; };
const mk = (lng0: number, lat0: number) => { const kx = 111_320 * Math.cos(lat0 * Math.PI / 180), ky = 110_540; return { p: (lng: number, lat: number): [number, number] => [(lng - lng0) * kx, (lat - lat0) * ky], kx, ky }; };
const inPoly = (x: number, y: number, r: number[][]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const segNear = (x: number, y: number, a: number[], b: number[]) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); const qx = a[0] + t * dx, qy = a[1] + t * dy; return { d: Math.hypot(x - qx, y - qy), q: [qx, qy] as [number, number] }; };
const [cmd, ...a] = process.argv.slice(2);

if (cmd === 'snap') {
  const [name, lng, lat] = [a[0], +a[1], +a[2]], m = mk(lng, lat);
  const routing: Array<{ name: string; highway: string; path: [number, number][] }> = JSON.parse(fs.readFileSync(`${ROOT}/streets-routing.json`, 'utf8'));
  let best: { d: number; q: [number, number]; brg: number; hw: string } | null = null;
  for (const s of routing.filter(s => s.name === name)) for (let i = 0; i + 1 < s.path.length; i++) {
    const p0 = m.p(s.path[i][1], s.path[i][0]), p1 = m.p(s.path[i + 1][1], s.path[i + 1][0]), r = segNear(0, 0, p0, p1);
    if (!best || r.d < best.d) best = { d: r.d, q: r.q, brg: (Math.atan2(p1[0] - p0[0], p1[1] - p0[1]) * 180 / Math.PI + 360) % 360, hw: s.highway };
  }
  if (!best) throw new Error('no such street');
  console.log(JSON.stringify({ offsetM: +best.d.toFixed(1), lng: +(lng + best.q[0] / m.kx).toFixed(6), lat: +(lat + best.q[1] / m.ky).toFixed(6), bearingFwd: Math.round(best.brg), bearingBack: Math.round((best.brg + 180) % 360), highway: best.hw }));
} else if (cmd === 'house') {
  const [name, nr, lng, lat] = [a[0], +a[1], +a[2], +a[3]];
  const v = (await vbosNear(`depthpose-${lat.toFixed(4)}_${lng.toFixed(4)}`, lng, lat) ?? []).filter(x => x.street === name && x.nr === nr);
  console.log(JSON.stringify(v.map(x => ({ nr: x.nr, letter: x.letter, at: x.at }))));
} else if (cmd === 'check') {
  const [lng, lat, hd] = [+a[0], +a[1], +a[2]], m = mk(lng, lat), b = hd * Math.PI / 180, fx = Math.sin(b), fy = Math.cos(b);
  const [tx, ty] = tileOf(lng, lat);
  let inside: string | null = null; let L = Infinity, R = Infinity, Lid = '', Rid = '';
  const seen = new Set<string>();
  for (const x of [tx - 1, tx, tx + 1]) for (const y of [ty - 1, ty, ty + 1]) {
    const f = `${ROOT}/building-tiles/14/${x}/${y}.geojson.gz`; if (!fs.existsSync(f)) continue;
    for (const ft of JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString()).features) {
      if (seen.has(ft.properties.id)) continue; seen.add(ft.properties.id);
      const g = ft.geometry, rings: number[][][] = g.type === 'Polygon' ? [g.coordinates[0]] : g.coordinates.map((p: number[][][]) => p[0]);
      for (const ring of rings) {
        const r = ring.map(c => m.p(c[0], c[1]));
        if (inPoly(0, 0, r)) inside = ft.properties.id;
        for (let i = 0; i + 1 < r.length; i++) { const s = segNear(0, 0, r[i], r[i + 1]); const side = fx * s.q[1] - fy * s.q[0]; /* >0 = left of heading */
          if (side >= 0) { if (s.d < L) { L = s.d; Lid = ft.properties.id; } } else if (s.d < R) { R = s.d; Rid = ft.properties.id; } }
      }
    }
  }
  console.log(JSON.stringify({ insideBuilding: inside, nearestLeftM: +L.toFixed(1), leftId: Lid, nearestRightM: +R.toFixed(1), rightId: Rid }));
}
