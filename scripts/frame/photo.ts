/** The street panorama nearest a pose, cut to the direction the rider looks (data.amsterdam.nl, open data). */
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import type { Pose } from './options.ts';

export interface Photo { image: Buffer; year: number; distM: number }

/** Horizontal field of view of a lens `vfovDeg` high on a `width` x `height` screen. */
export const horizontalFov = (vfovDeg: number, width: number, height: number): number => 2 * Math.atan(Math.tan(vfovDeg * Math.PI / 360) * width / height) * 180 / Math.PI;

const RADII_M = [12, 30];
/**
 * Newest capture first, then the nearest; null when no camera came within 30 m. `fromWater` takes the city's boat
 * missions (tag surface-water) instead of the camera car, which stands on the quay.
 */
export async function streetPhoto(p: Pose, vfovDeg: number, aspect: number, fromWater = false): Promise<Photo | null> {
  // Imported late: these modules fetch, and the proxy settings below must be in place first.
  const { listPanosNear, captureYear, panoramaThumbnailUrl } = await import('../panoramas/pick.ts');
  const { cachedBytes } = await import('../pand-reference/core.ts');
  for (const radius of RADII_M) {
    const near = (await listPanosNear([p.lng, p.lat], radius, { tags: fromWater ? 'surface-water' : undefined })).map(c => {
      const [lng, lat] = c.geometry.coordinates;
      return { id: String(c.pano_id), year: captureYear(c), distM: Math.hypot((lng - p.lng) * 111_320 * Math.cos(p.lat * Math.PI / 180), (lat - p.lat) * 111_320) };
    }).sort((a, b) => b.year - a.year || a.distM - b.distM);
    if (!near.length) continue;
    // The service cuts no portrait pictures: ask for a landscape one with the lens' height, and crop its middle.
    const cut = Math.max(aspect, 1.5), fov = Math.round(Math.min(120, horizontalFov(vfovDeg, cut, 1)));
    const url = panoramaThumbnailUrl(near[0].id, { heading: Math.round(p.heading) % 360, width: 1200, aspect: cut.toFixed(2), fov });
    const wide = await cachedBytes(url, '.jpg'), { width, height } = await sharp(wide).metadata();
    const w = Math.min(width!, Math.round(height! * aspect));
    const image = w < width! ? await sharp(wide).extract({ left: Math.round((width! - w) / 2), top: 0, width: w, height: height! }).jpeg({ quality: 92 }).toBuffer() : wide;
    return { image, year: near[0].year, distM: near[0].distM };
  }
  return null;
}

/** Node's fetch reads the proxy variables only when told to at start-up: run the script again with it on, once. */
export function restartBehindProxy(): void {
  if (!process.env.HTTPS_PROXY || process.env.NODE_USE_ENV_PROXY) return;
  try { execFileSync(process.execPath, [...process.execArgv, ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' } }); process.exit(0); }
  catch (e) { process.exit((e as { status?: number }).status ?? 1); }
}
