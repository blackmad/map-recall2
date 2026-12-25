import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fromLocal, toLocal } from '../../src/canalRecall/ownGround/gameFrame.ts';
import { fillRings, type Raster } from '../../src/canalRecall/ownGround/groundSurvey.ts';

const TILES = 'public/data/extracts/amsterdam/building-tiles/14', N = 2 ** 14;
const tileX = (lng: number) => Math.floor((lng + 180) / 360 * N), tileY = (lat: number) => Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * N);
/** A building that starts this far up has a passage under it, where the ground is seen. */
const OPEN_BELOW_M = 2;

/** The samples under a building or within half a metre of one: nobody sees the ground there. */
export function builtRaster(r: Raster): Uint8Array {
  const built = new Uint8Array(r.w * r.h), [w, s] = fromLocal(r.x0, r.y0), [e, n] = fromLocal(r.x0 + r.w * r.res, r.y0 + r.h * r.res);
  for (let x = tileX(w); x <= tileX(e); x++) for (let y = tileY(n); y <= tileY(s); y++) {
    const file = `${TILES}/${x}/${y}.geojson.gz`;
    if (!existsSync(file)) continue;
    for (const f of JSON.parse(gunzipSync(readFileSync(file)).toString()).features) {
      if (f.properties.minHeight > OPEN_BELOW_M) continue;
      const polygons = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) as [number, number][][][];
      for (const p of polygons) fillRings(r, p.map(g => g.map(c => toLocal(c[0], c[1]) as [number, number])), k => { built[k] = 1; });
    }
  }
  for (let t = 0; t < Math.round(0.5 / r.res); t++) {
    const was = built.slice();
    for (let j = 1; j < r.h - 1; j++) for (let i = 1; i < r.w - 1; i++) { const k = j * r.w + i; if (!was[k] && (was[k - 1] || was[k + 1] || was[k - r.w] || was[k + r.w])) built[k] = 1; }
  }
  return built;
}
