/**
 * The street photo of one house front, laid flat: which panorama shows it best, how high its camera stood over the pavement, and
 * the picture itself under a metre grid. Used by `front-pair.ts` (photo beside model) and `front-photo.ts` (photos of houses that
 * have no model yet). Everything is in metres true east (x) and south (z) of an anchor, as in the models.
 *
 * Panoramas: Gemeente Amsterdam, CC BY 4.0.
 */
import sharp from 'sharp';
import {directionToPixel, sampleEquirectangular} from '../../src/canalRecall/facade/rectify.ts';
import {lngLatToRd, neighbourhood, pointInRing, rdToLngLat, type Rd} from '../pand-reference/core.ts';
import {listPanos, type PanoPick} from '../pand-reference/select.ts';
import {loadPano} from '../pand-reference/rectify.ts';

export type XZ = [number, number];
/** Metres true east and south of `anchor`, and back to RD (whose grid north is turned from true north by a fraction of a degree here). */
export function localFrame(anchor: [number, number]) {
  const o = lngLatToRd(anchor), north = rdToLngLat({x: o.x, y: o.y + 100});
  const turn = Math.atan2((north[0] - anchor[0]) * Math.cos(north[1] * Math.PI / 180), north[1] - anchor[1]), c = Math.cos(turn), s = Math.sin(turn);
  return {
    fromRd: (p: Rd): XZ => { const e = p.x - o.x, m = p.y - o.y; return [e * c + m * s, -(m * c - e * s)]; },
    toRd: ([x, z]: XZ): Rd => ({x: o.x + x * c + z * s, y: o.y + x * s - z * c}),
  };
}
export type LocalFrame = ReturnType<typeof localFrame>;

/** A front line, the viewer's left end first. */
export interface FrontLine {a: XZ; b: XZ}
const axes = ({a, b}: FrontLine) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return {l, u, n: [-u[1], u[0]]}; };

export interface FrontPano {
  record: any; id: string; date: string; at: XZ;
  /** metres in front of the wall, and along the wall from the middle of the part asked for */
  out: number; aside: number;
  /** taken from a boat: the camera is level with the quay, not 2.44 m over the street */
  boat: boolean;
  /** the camera's published height (NAP, metres), null where the city gives none */
  nap: number | null;
  score: number;
}
/** The published heights are above the ellipsoid; this much less is NAP. Missions still differ by up to a metre. */
const GEOID_M = 43.55;
export const CAR_CAMERA_M = 2.44;
/**
 * How good a view of the front is, lower is better: square on, some 19 m off (a gable is seen flat, and still sharp), bare trees
 * (December to March), a published height. A canal house is seen best from a boat or from the far quay.
 */
export function panoScore(p: {out: number; aside: number; date: string; nap: number | null}): number {
  const month = Number(p.date.slice(5, 7)), bare = month === 12 || month <= 3;
  return Math.abs(p.aside) + Math.abs(p.out - 19) * 0.35 + (bare ? 0 : 8) + (p.nap === null ? 1.5 : 0) + (p.date < '2018' ? 2.5 : 0) + (p.out < 7 ? 4 : 0);
}
/** Does a house stand between the two points? The last metre before `wall` is left out: the front itself. */
export function hidden(from: Rd, wall: Rd, rings: Rd[][]): boolean {
  const d = Math.hypot(wall.x - from.x, wall.y - from.y), n = Math.ceil(d / 0.5);
  for (let k = 0; k <= n; k++) { const t = k / n; if (d * (1 - t) < 1) break; const p = {x: from.x + (wall.x - from.x) * t, y: from.y + (wall.y - from.y) * t}; if (rings.some(r => pointInRing(p, r))) return true; }
  return false;
}
/** The panoramas that see the front, best first; `s` is the middle of the part to look at, `nearest` how close a camera may stand (m). */
export async function panosOfFront(f: LocalFrame, line: FrontLine, s: number, radius = 60, nearest = 4): Promise<FrontPano[]> {
  const {u, n} = axes(line), mid: XZ = [line.a[0] + u[0] * s, line.a[1] + u[1] * s];
  const wall = f.toRd(mid), rings = (await neighbourhood(wall)).filter(o => o.ring.some(p => Math.hypot(p.x - wall.x, p.y - wall.y) < radius + 40)).map(o => o.ring);
  return (await listPanos(wall, radius)).map(record => {
    const [lng, lat, z] = record.geometry.coordinates as number[], at = f.fromRd(lngLatToRd([lng, lat])), dx = at[0] - mid[0], dz = at[1] - mid[1];
    const p = {record, id: record.pano_id as string, date: String(record.timestamp).slice(0, 10), at, out: dx * n[0] + dz * n[1], aside: dx * u[0] + dz * u[1],
      boat: record.surface_type === 'W' || (record.tags ?? []).includes('surface-water'), nap: z > 0 ? z - GEOID_M : null};
    return {...p, score: panoScore(p)};
  }).filter(p => p.out > nearest).sort((p, q) => p.score - q.score).filter(p => !hidden(f.toRd(p.at), wall, rings));
}
/** Cars right in front, squarest first: the view under trees, over boats or behind market stalls, and the best one of doors and shops. */
export const fromTheStreet = (panos: FrontPano[]): FrontPano[] =>
  panos.filter(p => !p.boat && p.out < 16).sort((p, q) => Math.abs(p.aside) - Math.abs(q.aside) + (Math.max(0, 5 - p.out) - Math.max(0, 5 - q.out)) * 0.5);
/** The street's height (NAP) in front of the house: the middle one of the cars' published heights, less the camera's mast. */
export function streetNap(panos: FrontPano[]): number | null {
  const z = panos.filter(p => !p.boat && p.nap !== null).map(p => p.nap! - CAR_CAMERA_M).sort((a, b) => a - b);
  return z.length ? z[z.length >> 1] : null;
}
/**
 * The camera's height over the pavement. A boat lies below the quay, so its published height counts, over `ground` (NAP). A car's
 * is its mast, but its street may lie higher than the pavement at the house, and the published heights are off by up to a metre
 * from one year to the next: halfway between the two came within some 0.2 m on three fronts whose eaves are known. Set `--lift` by the
 * eaves or the pavement when the grid stands off.
 */
export function eyeOver(p: Pick<FrontPano, 'boat' | 'nap'>, ground: number): number {
  const own = p.nap === null ? CAR_CAMERA_M : p.nap - ground;
  if (p.boat) return p.nap === null ? 0 : own;
  return Math.abs(own - CAR_CAMERA_M) > 2 ? CAR_CAMERA_M : (own + CAR_CAMERA_M) / 2;
}

/** The front from s0 to s1 and y0 to y1 as `p` saw it, `px` pixels a metre, under a metre grid. Null when the picture is gone. */
export async function photoOfFront(line: FrontLine, p: FrontPano, eye: number, [s0, s1]: XZ, [y0, y1]: XZ, px: number, grid = true): Promise<{png: Buffer; width: number; height: number} | null> {
  const pano = await loadPano({panoId: p.id, record: p.record} as PanoPick);
  if (!pano) return null;
  const {u} = axes(line), W = Math.round((s1 - s0) * px), H = Math.round((y1 - y0) * px), rgb = Buffer.alloc(W * H * 3), c = [0, 0, 0];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const s = s0 + (i + 0.5) / px, y = y1 - (j + 0.5) / px;
    sampleEquirectangular(pano.img, ...directionToPixel([line.a[0] + u[0] * s - p.at[0], -(line.a[1] + u[1] * s - p.at[1]), y - eye], pano.img, 'centre'), c);
    for (let k = 0; k < 3; k++) rgb[(j * W + i) * 3 + k] = c[k];
  }
  return {png: await sharp(rgb, {raw: {width: W, height: H, channels: 3}}).composite(grid ? [{input: Buffer.from(gridSvg([s0, s1], [y0, y1], px))}] : []).png().toBuffer(), width: W, height: H};
}
/** Lines at every whole metre along the front (blue, named at the foot) and up it (red, named on the left, every fifth heavier). */
export function gridSvg([s0, s1]: XZ, [y0, y1]: XZ, px: number): string {
  const W = Math.round((s1 - s0) * px), H = Math.round((y1 - y0) * px), out: string[] = [];
  for (let s = Math.ceil(s0); s < s1; s++) { const x = (s - s0) * px; out.push(`<path d="M${x} 0V${H}" stroke="#5a8cff" stroke-width="1"/><text x="${x + 2}" y="${H - 3}" fill="#00f">${s}</text>`); }
  for (let y = Math.ceil(y0); y < y1; y++) { const v = (y1 - y) * px; out.push(`<path d="M0 ${v}H${W}" stroke="${y % 5 ? '#ff7878' : '#e00'}" stroke-width="${y % 5 ? 1 : 2}"/><text x="2" y="${v - 2}" fill="#c00">${y}</text>`); }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="sans-serif" font-size="13" font-weight="bold">${out.join('')}</svg>`;
}
/** A strip of white with words, to lay over the top of a picture. */
export const labelSvg = (text: string, width: number) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="20"><rect width="100%" height="100%" fill="#fff"/><text x="3" y="15" font-family="sans-serif" font-size="12">${text}</text></svg>`);
