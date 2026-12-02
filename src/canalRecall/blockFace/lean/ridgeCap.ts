/**
 * Lean faces Round D 1: the roof mass under a measured gable (Round C pilot, heije-40-56: the re-authored intent dropped
 * the type's low stated roof, the kit took the 3DBAG p95 attic, a red tile face 2.1 m over the eaves, and the six front
 * gables that stand clear against the sky in the photo sank into it; Round A's mieris-24-30 draws its twin neck gables
 * 0.5 m proud of a 2.5 m slate face where the strip shows sky beside them).
 *
 * Where the strip measures a gabled crown's apex (corroborated as crownAnchor.ts `settleGableApex` does: 3DBAG's roof
 * max agrees, not clipped at the strip's top, at least `minApexM` over the eaves) and the render's roof beside the crown
 * (the plot's columns outside the crown and its dormers: the shoulders) stands more than `tolM` over the strip's
 * shoulders, the roof's stated rise (`roof.rise`, share of the top storey; frontRoofSpecs.ts `riseM`) is capped so the
 * ridge stands at the strip's shoulders (at least the kit's low-roof rise `minRise`) and at least `proudM` under the
 * measured apex. Per roof (a type's or an own design's), every read plot over the same way and at least half its plots
 * read; the highest plot's target wins (no plot's roof is cut under what its strip shows). A roof that carries its
 * dormers (`dormerFloor`), a flat roof, or a stated rise already that low is left alone.
 *
 * Round E 1 (stripProjection.ts): the strip is the street camera's projection onto the frontage plane, not a plumb
 * elevation; a roof face set back over the cornice reads lower on it than drawn plumb on model-ortho (a 2.5 m attic at
 * 70 degrees reads 1.4 m from 10.8 m; mieris-24-30 was capped from 2.5 to 1.0 m on that mismatch). With the plot's
 * strip `camera`, the drawn shoulders are compared as the strip would show them (`projectedRise`, the kit's attic pitch
 * and dormer setback), the cap target is the plumb rise that reads at the strip's shoulders (`plumbRise`), and the
 * gable stands `proudM` clear of it as seen. Without a camera: plumb against the strip, as before.
 *
 * Pure: mutates `fd`, returns receipts. Byte-identical where nothing is read or the roof already sits under the line.
 */
import type {FaceDesigns} from './designs.ts';
import {CROWN_ANCHOR, plotCrown, type PlotSkylines} from './crownAnchor.ts';
import {plumbRise, projectedRise, STRIP_PROJECTION, type StripCamera} from './stripProjection.ts';

export const RIDGE_CAP = {
  /** The render's shoulders stand this far (m) over the strip's before the roof is capped. */
  tolM: 0.5,
  /** The gable stands at least this far (m) proud of the capped ridge. */
  proudM: 1.0,
  /** The lowest stated rise (share of the top storey; author.ts and comparePatch.ts' low roof). */
  minRise: 0.3,
  /** Shoulder columns lie this far (share of the plot) clear of the crown and dormer spans and of the plot edges. */
  clear: 0.05,
  /** At least this many shoulder columns, strip and render. */
  minCols: 5,
} as const;

type Obj = Record<string, any>;
const q = (v: number[], p: number) => { const s = [...v].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };
const median = (v: number[]) => q(v, 0.5);

export interface RidgeSkylines extends PlotSkylines {
  /** The drawn top storey (m): `roof.rise` is a share of it. */ topStoreyM?: number;
  /** The strip span's camera (stripProjection.ts spanCamera): compare in the strip's projection. Absent: plumb. */ camera?: StripCamera;
  /** The attic face pitch (degrees; default the kit's 70). */ pitchDeg?: number;
}
export interface RidgeCapped { pands: string[]; roof: string; receipt: string; drawn: boolean }

/** The roof a plot draws under: its own design's or its type's (`roof` object), with a key naming it. */
function roofOf(fd: FaceDesigns, i: number): {roof: Obj; key: string} | null {
  const d = fd.designs.find(x => x.id === fd.plots[i]?.design);
  const host = (d?.design ?? d?.type) as {roof?: Obj} | undefined;
  return d && host?.roof ? {roof: host.roof, key: d.id} : null;
}

/** The strip's apex over a gabled crown's middle (m over the strip foot), corroborated; null when unread. */
function measuredApex(s: PlotSkylines, c: Obj, r = CROWN_ANCHOR): number | null {
  const at = (c.crownAt ?? {from: 0, to: 1}) as {from: number; to: number}, w = at.to - at.from;
  const [a, b] = c.crownHalf === 'left' ? [at.to - 0.25 * w, at.to] : c.crownHalf === 'right' ? [at.from, at.from + 0.25 * w] : [at.from + r.apexInset * w, at.to - r.apexInset * w];
  const n = s.strip.tops.length, st = s.strip.tops.slice(Math.floor(a * n), Math.ceil(b * n)).filter((v): v is number => v !== null);
  if (st.length < 3) return null;
  const apex = q(st, r.apexQ);
  if (s.stripTopM !== undefined && apex >= s.stripTopM - r.clipM) return null;
  if (typeof s.roofMaxM !== 'number' || Math.abs(apex - s.roofMaxM) > r.roofMaxTolM) return null;
  return apex - s.eavesM >= r.minApexM ? apex : null;
}

/** Median tops (m) of a skyline over the shoulder columns: outside `spans`, clear of the plot edges. */
export function shoulders(tops: (number | null)[], spans: {from: number; to: number}[], r = RIDGE_CAP): number[] {
  const n = tops.length;
  return tops.filter((v, k) => { const u = (k + 0.5) / n; return v !== null && u >= r.clear && u <= 1 - r.clear && !spans.some(x => u >= x.from - r.clear && u <= x.to + r.clear); }) as number[];
}

export function settleRidgeCap(fd: FaceDesigns, sky: readonly RidgeSkylines[], r = RIDGE_CAP, a = CROWN_ANCHOR): RidgeCapped[] {
  const by = new Map<string, {i: number; target: number; stripM: number; drawnM: number; apexM: number; top: number; seenM?: number; seen?: (m: number) => number}[]>();
  const keep = new Map<string, number>();
  fd.plots.forEach((p, i) => {
    const s = sky.find(x => x.pandId === p.pandId), pc = plotCrown(fd, i), ro = roofOf(fd, i);
    if (!s || !pc || !ro || !a.gables.includes(pc.c.gable)) return;
    const apex = measuredApex(s, pc.c, a);
    if (apex === null) return;
    const spans = [(pc.c.crownAt ?? {from: 0, to: 1}) as {from: number; to: number}, ...((pc.c.dormerAt ?? []) as {from: number; to: number}[])];
    if (Array.isArray(pc.c.crownGroups)) return;
    const st = shoulders(s.strip.tops, spans, r), dr = shoulders(s.drawn.tops, spans, r);
    if (st.length < r.minCols || dr.length < r.minCols) return;
    const stripM = median(st) - s.eavesM, drawnM = median(dr) - s.eavesM, apexM = apex - s.eavesM, top = s.topStoreyM ?? 3;
    if (s.camera) {
      // In the strip's projection: the drawn shoulders as the street camera sees them; the cap in plumb metres.
      const cam = s.camera, pitch = s.pitchDeg ?? STRIP_PROJECTION.atticPitchDeg, set = Number(pc.c.dormers ?? 0) > 0 ? STRIP_PROJECTION.dormerSetbackM : 0;
      const seen = (m: number) => projectedRise(cam, s.eavesM, m, pitch, set), plumb = (m: number) => plumbRise(cam, s.eavesM, m, pitch, set);
      const drawnSeen = seen(drawnM), floor = r.minRise * top;
      const target = Math.min(Math.max(plumb(stripM), floor), plumb(apexM - r.proudM));
      // A read plot already at its strip still bounds its roof's cap from below (no plot cut under what its strip shows).
      if (drawnSeen - Math.max(stripM, seen(floor)) <= r.tolM) { keep.set(ro.key, Math.max(keep.get(ro.key) ?? 0, Math.min(target, drawnM))); return; }
      by.set(ro.key, [...(by.get(ro.key) ?? []), {i, target, stripM, drawnM, apexM, top, seenM: drawnSeen, seen}]);
      return;
    }
    if (drawnM - Math.max(stripM, r.minRise * top) <= r.tolM) return;
    const target = Math.min(Math.max(stripM, r.minRise * top), apexM - r.proudM);
    by.set(ro.key, [...(by.get(ro.key) ?? []), {i, target, stripM, drawnM, apexM, top}]);
  });
  const out: RidgeCapped[] = [];
  for (const [key, xs] of by) {
    const all = fd.plots.filter((_, i) => roofOf(fd, i)?.key === key).length, roof = roofOf(fd, xs[0].i)!.roof;
    const pands = xs.map(x => fd.plots[x.i].pandId), short = pands.map(x => x.slice(-6));
    const proj = xs.every(x => x.seen) ? `, as the strip sees it ${xs.map(x => x.seenM!.toFixed(2)).join(', ')} m (stripProjection.ts)` : '';
    const head = `lean ridge cap (ridgeCap.ts): ${key} roof stands ${xs.map(x => `${fd.plots[x.i].pandId.slice(-6)} ${x.drawnM.toFixed(2)} m`).join(', ')} over the eaves beside its gables${proj}, the strip ${xs.map(x => x.stripM.toFixed(2)).join(', ')} m (apex ${xs.map(x => x.apexM.toFixed(2)).join(', ')} m)`;
    if (xs.length * 2 < all) { out.push({pands, roof: key, drawn: false, receipt: `${head}; read, not drawn: ${xs.length} of the roof's ${all} plots read`}); continue; }
    if (roof.dormerFloor) { out.push({pands, roof: key, drawn: false, receipt: `${head}; read, not drawn: the roof carries its dormers (dormerFloor)`}); continue; }
    if (roof.form === 'flat') continue;
    const top = Math.min(...xs.map(x => x.top)), riseM = Math.max(...xs.map(x => x.target), keep.get(key) ?? 0);
    const rise = +Math.max(r.minRise, Math.min(1, riseM / top)).toFixed(2);
    if (typeof roof.rise === 'number' && roof.rise <= rise) continue;
    if (xs.every(x => x.seen) ? xs.some(x => x.seen!(rise * top) > x.apexM - 0.3) : rise * top > Math.min(...xs.map(x => x.apexM)) - 0.3) { out.push({pands, roof: key, drawn: false, receipt: `${head}; read, not drawn: the lowest roof (rise ${rise}) would not clear the apex`}); continue; }
    const had = roof.rise;
    roof.rise = rise;
    const receipt = `${head}: roof.rise ${had ?? 'unstated (3DBAG attic)'} -> ${rise} (${(rise * top).toFixed(2)} m), the gables on ${short.join(', ')} stand clear of it`;
    const d = fd.designs.find(x => x.id === key)!, host = (d.design ?? d.type) as {notes?: string[]};
    host.notes = [...(host.notes ?? []).filter(n => !n.startsWith('lean ridge cap')), receipt];
    out.push({pands, roof: key, drawn: true, receipt});
  }
  return out;
}
