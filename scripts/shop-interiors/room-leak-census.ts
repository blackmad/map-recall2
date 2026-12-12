// Lane shop-glass-20261212 (round-48 regressions 2a6c7f00, 969841cf; shopCellRooms.ts roomClip): per tile, the shop
// rooms (template `rooms` and cell `cellRooms` chunks) whose vertices stand outside their pand's footprint, built alone
// through the runtime's default path. Run once with the flags as they are and once with `ROOM_CLIP=0`.
//
//   npx tsx scripts/shop-interiors/room-leak-census.ts [--tiles=8414/5384,...] [--near=lng,lat,m]
import '../world/useBrowserMath.js';
import { ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { buildFeatureChunk, ORIGIN } from '../../src/canalRecall/threeBuildingFeatures.js';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const tiles = (arg('tiles') ?? '8414/5384').split(',');
const near = arg('near')?.split(',').map(Number);
const kx = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180), ky = 110540;
const chain = gameChain(), profiles = shellProfiles(ROOT);
const rows: Array<{ id: string; mode: string; verts: number; out: number; worstM: number }> = [];
for (const tile of tiles) {
  const features = (await loadTile(tile, chain)).map(r => r.styled) as Feature[];
  const streets = shellStreets(ROOT, features);
  for (const f of features) {
    const p = f.properties as Record<string, unknown>;
    if (!p.shopTemplate) continue;
    const g = f.geometry as { type: string; coordinates: any };
    const outer: number[][] = g.type === 'MultiPolygon' ? g.coordinates[0][0] : g.coordinates[0];
    if (near && Math.min(...outer.map(([lng, lat]) => Math.hypot((lng - near[0]) * kx, (lat - near[1]) * ky))) > near[2]) continue;
    const rings: number[][][] = (g.type === 'MultiPolygon' ? g.coordinates.flat() : g.coordinates).map((r: number[][]) => r.map(([lng, lat]) => [(lng - ORIGIN.lng) * kx, (lat - ORIGIN.lat) * ky]));
    const dist = (x: number, y: number) => {
      let ins = false, d = Infinity;
      for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins;
        const ex = xj - xi, ey = yj - yi, t = Math.max(0, Math.min(1, ((x - xi) * ex + (y - yi) * ey) / (ex * ex + ey * ey || 1)));
        d = Math.min(d, Math.hypot(x - xi - t * ex, y - yi - t * ey));
      }
      return ins ? 0 : d;
    };
    for (const mode of ['rooms', 'cellRooms'] as const) {
      const c = buildFeatureChunk([f], 'photo', mode, streets, profiles, features);
      if (!c.vertexCount) continue;
      let out = 0, worst = 0;
      for (let v = 0; v < c.vertexCount; v++) { const d = dist(c.positions[v * 3], c.positions[v * 3 + 1]); if (d > 0.3) { out++; worst = Math.max(worst, d); } }
      rows.push({ id: String(p.id), mode, verts: c.vertexCount, out, worstM: +worst.toFixed(2) });
    }
  }
}
const leaking = rows.filter(r => r.out > 0).sort((a, b) => b.worstM - a.worstM);
console.log(JSON.stringify({ roomClip: process.env.ROOM_CLIP ?? '', rooms: rows.length, leaking: leaking.length, leakVerts: leaking.reduce((n, r) => n + r.out, 0), top: leaking.slice(0, 12) }, null, 1));
