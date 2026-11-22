/**
 * A rectified photo of one stretch of street front of any length (ring round 3 photo coverage, 2026-11-22).
 *
 * house:crops (scripts/house-crops/crops.ts) crops ONE BAG wall per pand: pand-reference/select.ts pickWall takes the
 * longest exposed edge on the nearest road. A design-unit slice is the pand's whole front on the unit's street, so a
 * corner pand's crop showed its other street (Amsteldijk 157451: a 3.3 m Tweede Jan Steenstraat wall for a 21.6 m slice)
 * and a jogged front showed one of its edges (Bilderdijkkade 113152: 6.4 of 14.9 m). This crops the slice itself.
 *
 * Route: the stretch is cut into ~5 m pieces; blockFace/strip.ts planStrip picks one capture day for all of them and up
 * to two panoramas per piece; every chosen panorama is rectified over the WHOLE stretch (facade/rectify.ts); each column
 * then shows its straightest view, feathered where the view changes. Open data only: the
 * data.amsterdam.nl panoramas through pand-reference/core.ts (cached, paced, repo URL as the User-Agent contact).
 */
import jpeg from 'jpeg-js';
import { listPanos } from '../pand-reference/select.ts';
import { loadPano } from '../pand-reference/rectify.ts';
import { lensFor } from '../da-costa-block/neighbourhood-core.ts';
import { AMSTERDAM_WORLD_ALIGNED, rectifyFacade } from '../../src/canalRecall/facade/rectify.ts';
import { planStrip, withoutDays, type FrontSpan, type PanoRecord } from '../../src/canalRecall/blockFace/strip.ts';
import { lngLatToRd } from '../../src/canalRecall/facade/rdNew.ts';
import type { PanoPick } from '../pand-reference/select.ts';
import type { Rd } from '../pand-reference/core.ts';

export type SpanCrop = {
  /** the crop as RGBA, alpha 0 where no panorama sees the wall (mid grey in the JPEG) */
  jpeg: Buffer; rgba: Buffer; width: number; height: number; ppm: number; wallWidthM: number; wallHeightM: number; groundNapM: number;
  /** true when the output runs b -> a (left to right as seen from the street) */
  reversed: boolean;
  date: string; panoramas: Array<{ panoId: string; timestamp: string; sourceUrl: string; cameraDistM: number; obliquityDeg: number }>;
  /** share of the crop no panorama saw (mid grey) */
  missing: number;
  /** share of columns whose best view is over 45 deg oblique */
  obliqueColumns: number;
};

const PIECE_M = 5, CAM_H = 2.44;
export type Occluder = { ring: Rd[]; height: number };

/** Lowest wall height (m above the street) the camera sees at p past `occ`: 0 when nothing is crossed. */
export function hiddenBelow(cam: Rd, p: Rd, n: Rd, occ: Occluder[]): number {
  const q = { x: p.x + n.x * 0.5, y: p.y + n.y * 0.5 }, x0 = Math.min(cam.x, q.x), x1 = Math.max(cam.x, q.x), y0 = Math.min(cam.y, q.y), y1 = Math.max(cam.y, q.y);
  let z = 0;
  for (const o of occ) {
    if (o.height <= CAM_H) continue;
    let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
    for (const r of o.ring) { bx0 = Math.min(bx0, r.x); bx1 = Math.max(bx1, r.x); by0 = Math.min(by0, r.y); by1 = Math.max(by1, r.y); }
    if (bx1 < x0 || bx0 > x1 || by1 < y0 || by0 > y1) continue;
    for (let i = 0; i + 1 < o.ring.length; i++) {
      const a = o.ring[i], b = o.ring[i + 1], dx = q.x - cam.x, dy = q.y - cam.y, ex = b.x - a.x, ey = b.y - a.y, den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const s = ((a.x - cam.x) * ey - (a.y - cam.y) * ex) / den, t = ((a.x - cam.x) * dy - (a.y - cam.y) * dx) / den;
      if (s > 0.01 && s < 1 && t >= 0 && t <= 1) z = Math.max(z, CAM_H + (o.height - CAM_H) / s);
    }
  }
  return z;
}
const panoCache = new Map<string, any[]>();
async function panosAlong(a: Rd, b: Rd): Promise<any[]> {
  const len = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(len / 20)), byId = new Map<string, any>();
  for (let i = 0; i <= n; i++) {
    const p = { x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n }, key = `${Math.round(p.x / 10)}/${Math.round(p.y / 10)}`;
    if (!panoCache.has(key)) panoCache.set(key, await listPanos(p, 35));
    for (const r of panoCache.get(key)!) byId.set(r.pano_id, r);
  }
  return [...byId.values()];
}

/**
 * Rectify the stretch a -> b (RD metres) whose outward normal is n, heightM tall above the street. `date` forces a capture
 * day (YYYY-MM-DD); `skipDays` drops days (scaffolding, a van); `others` (footprints with heights, not the stretch's own
 * pand) mask what a panorama cannot see past a building, in 2.5D: a wall point is hidden when the ray from the camera
 * (2.44 m up) to it passes under a crossed footprint's height (Amsteldijk 157451: its slice is a courtyard wall the
 * cross-street cameras saw only through the Amsteldijk row; Blasiusstraat 155375: a side gable seen above a 10 m
 * neighbour). Returns null when no panorama sees any piece.
 */
export async function cropSpan(a: Rd, b: Rd, n: Rd, heightM: number, o: { ppm?: number; date?: string; skipDays?: string[]; others?: Occluder[] } = {}): Promise<SpanCrop | null> {
  const len = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / len, uy = (b.y - a.y) / len, ppm = o.ppm ?? 50;
  // facade/rectify.ts wants the outward normal on the right of start -> end, which is also left to right as seen from the
  // street (as house:crops' wall crops run); `reversed` says the output runs b -> a.
  const right = { x: uy, y: -ux }, flip = right.x * n.x + right.y * n.y < 0;
  const start = flip ? b : a, end = flip ? a : b;
  const pieces = Math.max(1, Math.round(len / PIECE_M)), spans: FrontSpan[] = [];
  for (let i = 0; i < pieces; i++) {
    const p = { x: a.x + (b.x - a.x) * i / pieces, y: a.y + (b.y - a.y) * i / pieces }, q = { x: a.x + (b.x - a.x) * (i + 1) / pieces, y: a.y + (b.y - a.y) * (i + 1) / pieces };
    spans.push({ pandId: `piece-${i}`, a: [p.x, p.y], b: [q.x, q.y], normal: [n.x, n.y] });
  }
  const raw = await panosAlong(a, b);
  const records: PanoRecord[] = withoutDays(raw.map(r => { const rd = lngLatToRd([r.geometry.coordinates[0], r.geometry.coordinates[1]]); return { panoId: r.pano_id, timestamp: r.timestamp, rd: [rd.x, rd.y], record: r }; }), o.skipDays ?? []);
  // A panorama is kept when it sees some piece's middle above 40% of the wall height.
  const near = (o.others ?? []).filter(r => r.ring.some(q => Math.hypot(q.x - (a.x + b.x) / 2, q.y - (a.y + b.y) / 2) < len / 2 + 45));
  const mids = spans.map(sp => ({ x: (sp.a[0] + sp.b[0]) / 2, y: (sp.a[1] + sp.b[1]) / 2 }));
  const visible = records.filter(r => mids.some(m => hiddenBelow({ x: r.rd[0], y: r.rd[1] }, m, n, near) < heightM * 0.6));
  const plan = planStrip(spans, visible, { perSpan: 2, date: o.date });
  const chosen = new Map<string, { panoId: string; timestamp: string; distanceM: number; obliquityDeg: number }>();
  for (const s of plan.spans) for (const c of s.panos) if (!chosen.has(c.panoId)) chosen.set(c.panoId, c);
  if (!chosen.size) return null;
  const byId = new Map(records.map(r => [r.panoId, r]));
  const grounds = [...chosen.keys()].map(id => { const l = lensFor(byId.get(id)!.record, undefined); const g = l ? l.pose.z - 2.44 : NaN; return g > -2.5 && g < 3 ? g : 0.4; }).sort((x, y) => x - y);
  const ground = grounds[grounds.length >> 1];
  type View = { data: Uint8ClampedArray; cam: Rd; id: string };
  const views: View[] = [];
  let W = 0, H = 0, scale = ppm;
  for (const [id] of chosen) {
    const rec = byId.get(id)!.record as any, pano = await loadPano({ panoId: id, record: rec } as unknown as PanoPick);
    const lens = pano && lensFor(rec, ground);
    if (!pano || !lens) continue;
    const out = rectifyFacade(pano.img, { ...lens.pose, headingDeg: 0, pitchDeg: 0, rollDeg: 0 }, { start, end, baseZ: ground, topZ: ground + heightM }, { pixelsPerMetre: ppm, camera: AMSTERDAM_WORLD_ALIGNED, maxPixels: 4_000_000 });
    W = out.width; H = out.height; scale = out.pixelsPerMetre;
    views.push({ data: out.data, cam: { x: lens.pose.x, y: lens.pose.y }, id });
  }
  if (!views.length) return null;
  // Per column: the straightest view that samples it and sees it past other buildings (a single photo per stretch reads
  // cleaner than a per-column median, which banded where views disagreed on an occluder or the sky line), feathered over
  // FEATHER px where the view changes; rows the owner cannot see come from the next view that can, else mid grey.
  const out = new Uint8ClampedArray(W * H * 4), vx = end.x - start.x, vy = end.y - start.y, FEATHER = 16;
  const owner: number[] = [], hidden: number[][] = [], order: number[][] = [];
  let hid: number[] = [];
  let missing = 0, oblique = 0;
  for (let x = 0; x < W; x++) {
    const t = (x + 0.5) / W, p = { x: start.x + vx * t, y: start.y + vy * t };
    const obl = views.map(v => { const dx = v.cam.x - p.x, dy = v.cam.y - p.y, d = Math.hypot(dx, dy), so = dx * n.x + dy * n.y; return so <= 0.5 ? 90 : Math.acos(Math.min(1, so / d)) * 180 / Math.PI; });
    const seen = views.map(v => { let k = 0; for (let y = 0; y < H; y += 4) if (v.data[(y * W + x) * 4 + 3] === 255) k++; return k / Math.ceil(H / 4); });
    if (x % 6 === 0 || !hid.length) hid = views.map(v => hiddenBelow(v.cam, p, n, near));
    hidden.push(hid);
    // With three or more candidates, drop one whose column is far from the others' median brightness (a pole or tree
    // right in front of one camera; the sky where another camera sees the gable).
    const cand = views.map((_, i) => i).filter(i => seen[i] > 0.6 && hid[i] < heightM * 0.9);
    let pool = cand;
    if (cand.length >= 3) {
      const lum = cand.map(i => { let t = 0, k = 0; const d = views[i].data; for (let y = Math.floor(H * 0.25); y < Math.floor(H * 0.9); y += 3) { const j = (y * W + x) * 4; if (d[j + 3] === 255) { t += d[j] * 0.3 + d[j + 1] * 0.59 + d[j + 2] * 0.11; k++; } } return k ? t / k : 0; });
      const med = [...lum].sort((p, q) => p - q)[lum.length >> 1];
      const ok = cand.filter((_, k) => Math.abs(lum[k] - med) <= 30);
      if (ok.length) pool = ok;
    }
    // A view hidden below 1 m pays 30 deg: a full view beats a straighter partial one.
    const cost = (i: number) => obl[i] + (hid[i] > 1 ? 30 : 0);
    const ranked = [...pool].sort((p, q) => cost(p) - cost(q));
    order.push([...ranked, ...cand.filter(i => !ranked.includes(i)).sort((p, q) => cost(p) - cost(q))]);
    const best = ranked[0] ?? -1;
    if (best >= 0 && obl[best] > 45) oblique++;
    owner.push(best);
  }
  // Mode filter over 41 px, so the owner does not flicker column by column.
  const ownerRaw = [...owner];
  for (let x = 0; x < W; x++) {
    const count = new Map<number, number>();
    for (let k = Math.max(0, x - 20); k <= Math.min(W - 1, x + 20); k++) count.set(ownerRaw[k], (count.get(ownerRaw[k]) ?? 0) + 1);
    let top = ownerRaw[x], topN = count.get(ownerRaw[x]) ?? 0;
    for (const [v, c] of count) if (c > topN && (v < 0 || order[x].includes(v))) { top = v; topN = c; }
    owner[x] = top;
  }
  if (owner.every(v => v < 0)) return null;
  const zOf = (y: number) => heightM * (1 - (y + 0.5) / H);
  for (let x = 0; x < W; x++) {
    const w = new Map<number, number>(owner[x] >= 0 ? [[owner[x], 1]] : []);
    if (owner[x] >= 0) for (let d = 1; d <= FEATHER; d++) for (const xx of [x - d, x + d]) if (xx >= 0 && xx < W && owner[xx] >= 0 && owner[xx] !== owner[x] && !w.has(owner[xx]) && order[x].includes(owner[xx])) w.set(owner[xx], 0.5 * (1 - d / (FEATHER + 1)));
    const fallback = order[x].filter(i => i !== owner[x]);
    for (let y = 0; y < H; y++) {
      const i = (y * W + x) * 4, z = zOf(y), ok = (vi: number) => views[vi].data[i + 3] === 255 && z >= hidden[x][vi];
      let r = 0, g = 0, bl = 0, sum = 0;
      for (const [vi, wt] of w) { if (!ok(vi)) continue; const d = views[vi].data; r += d[i] * wt; g += d[i + 1] * wt; bl += d[i + 2] * wt; sum += wt; }
      if (!sum) for (const vi of fallback) if (ok(vi)) { const d = views[vi].data; r = d[i]; g = d[i + 1]; bl = d[i + 2]; sum = 1; break; }
      if (!sum) { out[i] = out[i + 1] = out[i + 2] = 128; out[i + 3] = 0; missing++; } else { out[i] = r / sum; out[i + 1] = g / sum; out[i + 2] = bl / sum; out[i + 3] = 255; }
    }
  }
  const rgba = Buffer.from(out.buffer), enc = jpeg.encode({ data: rgba, width: W, height: H }, 85);
  const used = [...chosen.values()].filter(c => views.some(v => v.id === c.panoId));
  return { jpeg: enc.data, rgba, width: W, height: H, ppm: +scale.toFixed(2), wallWidthM: +len.toFixed(2), wallHeightM: +heightM.toFixed(2), groundNapM: +ground.toFixed(3), reversed: flip,
    date: plan.date, panoramas: used.map(c => ({ panoId: c.panoId, timestamp: c.timestamp, sourceUrl: `https://api.data.amsterdam.nl/panorama/panoramas/${c.panoId}/`, cameraDistM: c.distanceM, obliquityDeg: c.obliquityDeg })),
    missing: +(missing / (W * H)).toFixed(3), obliqueColumns: +(oblique / W).toFixed(3) };
}
