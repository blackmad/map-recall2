import { dirname } from 'node:path';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fromLocal } from '../../src/canalRecall/ownGround/gameFrame.ts';
import type { Raster } from '../../src/canalRecall/ownGround/groundSurvey.ts';

/** PDOK's spring photo over the raster, one pixel a sample, north up; kept in .cache. */
export const photoOf = (r: Raster, key: string) => photo(r, `rgb-${key}-${r.res}`);
/** The same for a small raster of its own, kept by its corner. */
export const closePhoto = (r: Raster) => photo(r, `close/${Math.round(r.x0 * 10)}_${Math.round(r.y0 * 10)}_${r.w}-${r.res}`);

async function photo(r: Raster, name: string): Promise<Uint8Array> {
  const { default: sharp } = await import('sharp'), file = `.cache/ground-survey/${name}.jpg`;
  if (!existsSync(file)) {
    const [w, s] = fromLocal(r.x0, r.y0), [e, n] = fromLocal(r.x0 + r.w * r.res, r.y0 + r.h * r.res);
    const url = `https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0?service=WMS&version=1.3.0&request=GetMap&layers=Actueel_orthoHR&styles=&crs=EPSG:4326&bbox=${s},${w},${n},${e}&width=${r.w}&height=${r.h}&format=image/jpeg`;
    const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!res.ok || !res.headers.get('content-type')?.startsWith('image/')) throw new Error(`photo ${name}: ${res.status} ${res.headers.get('content-type')}`);
    mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, new Uint8Array(await res.arrayBuffer()));
  }
  return new Uint8Array(await sharp(file).removeAlpha().raw().toBuffer());
}
