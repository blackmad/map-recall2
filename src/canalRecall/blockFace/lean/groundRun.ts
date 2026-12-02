/**
 * Lean faces, the ground run (David 2026-12-02 on hals-5-19: "first floors here are a little weird, missing some
 * continuity"). The photo's plots 1-4 share one cream ground storey under one fascia line (the old 4711 works); the author
 * drew each plot's ground on its own, so the ground storey tops stepped 3.90 / 3.90 / 4.29 / 4.30 m along the run.
 *
 * As `seriesFamily` keeps one brick and `seriesCell` one window cell, a run keeps one ground: neighbouring plots whose
 * fronts draw a ground front (`groundFront`) and whose strip ground bands read one finish (`otherFinish`: luminance
 * ratio and hue) form a run, and the run settles
 *  - one ground storey top: the strip's line where the painted ground band ends (the median over the run's plots, when
 *    they agree within `spread`), else the median of the drawn tops; a plot more than `tol` off moves its ground storey
 *    top there and takes the difference from the storey over it, so the eaves stay where they were;
 *  - one finish: the run's majority `groundFront.colour` on every member.
 * A design shared with plots outside the run, or a type's ground variant used outside it, is left alone (a receipt).
 * Pure: mutates `fd`, returns receipts.
 */
import type {FaceDesigns} from './designs.ts';

export const GROUND_RUN = {
  /** Two ground bands are one finish while their luminance ratio stays in `[1 / lum, lum]` (sun and shade on one stucco:
   *  hals-5-19 plots 2-3 read 303 / 418) and their hue (chromaticity distance) within `hue`. */
  lum: 1.5, hue: 0.06,
  /** Measured tops of a run that agree within this (m) are the photo's one line. */
  spread: 0.5,
  /** A plot's ground storey top this far (m) from the run's line moves. */
  tol: 0.15,
  /** The storey over the ground keeps at least this (m). */
  minUpper: 2.6,
} as const;

export type Rgb = [number, number, number];
/** One plot's strip read: its ground band colour and where that band ends (null when the wall over it reads the same). */
export interface GroundRead { colour: Rgb | null; topM: number | null }
/** One plot as drawn: its design and its front 0's storey heights in metres (facade-compare `storeyHeightsM`). */
export interface GroundPlot { pandId: string; design: string; storeyHeightsM: number[]; groundStoreys: number }

const lumOf = (c: Rgb) => c[0] + c[1] + c[2];
/** Another finish: a luminance ratio out of `[1 / lum, lum]` or another hue. */
export function otherFinish(c: Rgb, band: Rgb, r: {lum: number; hue: number; lo?: number} = GROUND_RUN): boolean {
  const lc = Math.max(1, lumOf(c)), lb = Math.max(1, lumOf(band)), k = lc / lb;
  const hue = Math.hypot(c[0] / lc - band[0] / lb, c[1] / lc - band[1] / lb, c[2] / lc - band[2] / lb);
  return k < (r.lo ?? 1 / r.lum) || k > r.lum || hue > r.hue;
}
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const r2 = (v: number) => Math.round(v * 100) / 100;

/** The ground front a plot draws, and where it is written (own design front 0, the plot's placement, or a type's ground variant). */
export function groundOf(fd: FaceDesigns, i: number): {g: Record<string, any>; where: 'design' | 'placement' | 'variant'; variant?: string} | null {
  const p = fd.plots[i], d = fd.designs.find(x => x.id === p.design);
  if (!d) return null;
  if (d.design) { const g = (d.design.fronts[0] as Record<string, any>)?.groundFront; return g ? {g, where: 'design'} : null; }
  const ground = (p.placement as {ground?: unknown} | undefined)?.ground;
  if (ground && typeof ground === 'object' && 'groundFront' in ground) return {g: (ground as {groundFront: Record<string, any>}).groundFront, where: 'placement'};
  const name = typeof ground === 'string' ? ground : Object.keys(d.type?.grounds ?? {})[0];
  const g = name ? ((d.type?.grounds ?? {}) as Record<string, Record<string, any>>)[name]?.groundFront : undefined;
  return g ? {g, where: 'variant', variant: name} : null;
}

/**
 * Runs of neighbouring plots (indices into `fd.plots`) with a ground front and one read finish.
 * Round B item 2: `joined[i]` is the front read's answer that plot i's ground storey belongs to one shop or stucco run
 * with its neighbour; two neighbouring joined plots stay one run when the strip's colour read is missing or differs
 * (sun and shade, a sign), and the eye's run is the evidence. Absent, the runs are the strip's alone (byte-identical).
 */
export function groundRuns(fd: FaceDesigns, reads: (GroundRead | null)[], r = GROUND_RUN, joined?: readonly boolean[]): number[][] {
  const runs: number[][] = [];
  let cur: number[] = [];
  const close = () => { if (cur.length >= 2) runs.push(cur); cur = []; };
  fd.plots.forEach((_, i) => {
    const g = groundOf(fd, i), c = reads[i]?.colour ?? null, eye = !!joined?.[i] && (cur.length > 0 ? !!joined[cur.at(-1)!] : !!joined[i + 1] && !!groundOf(fd, i + 1));
    if (!g || (!c && !eye)) { close(); return; }
    const prev = cur.length ? reads[cur.at(-1)!]?.colour : null;
    if (prev && c && otherFinish(c, prev, r) && !eye) close();
    cur.push(i);
  });
  close();
  return runs;
}

export interface GroundRunSettled { pands: string[]; topM: number; source: 'strip' | 'drawn'; moved: string[]; colour?: string; receipt: string }

export function settleGroundRuns(fd: FaceDesigns, plots: GroundPlot[], reads: (GroundRead | null)[], r = GROUND_RUN, joined?: readonly boolean[]): GroundRunSettled[] {
  const out: GroundRunSettled[] = [];
  for (const run of groundRuns(fd, reads, r, joined)) {
    const usable = run.filter(i => plots[i] && plots[i].groundStoreys === 1 && plots[i].storeyHeightsM.length >= 2);
    if (usable.length < 2) continue;
    const pands = run.map(i => fd.plots[i].pandId), short = (i: number) => fd.plots[i].pandId.slice(-6);
    // The strip's line: the measured tops near their median (a plot whose scan ran into a sunlit patch or a sign is an
    // outlier), when they are at least half the run.
    const all = usable.map(i => reads[i]?.topM).filter((v): v is number => typeof v === 'number');
    const mid = all.length ? median(all) : 0, tops = all.filter(v => Math.abs(v - mid) <= r.spread / 2);
    const drawn = usable.map(i => plots[i].storeyHeightsM[0]);
    const measured = tops.length >= 2 && tops.length * 2 >= usable.length;
    const top = r2(measured ? median(tops) : median(drawn)), notes: string[] = [], moved: string[] = [];
    for (const i of usable) {
      const p = fd.plots[i], h = plots[i].storeyHeightsM, delta = top - h[0];
      if (Math.abs(delta) <= r.tol) continue;
      if (h[1] - delta < r.minUpper) { notes.push(`${short(i)} keeps ${r2(h[0])} m (the storey over it would fall under ${r.minUpper} m)`); continue; }
      const d = fd.designs.find(x => x.id === p.design)!;
      if (d.design) {
        if (fd.plots.some(q => q.design === d.id && !run.includes(fd.plots.indexOf(q)))) { notes.push(`${short(i)} keeps ${r2(h[0])} m (its design is drawn outside the run)`); continue; }
        const f = d.design.fronts[0] as Record<string, any>, rel: number[] = f.storeyHeights ?? h, k = rel[0] / h[0];
        f.storeyHeights = rel.map((v, j) => j === 0 ? r2(top * k) : j === 1 ? r2(v - delta * k) : v);
      } else if (d.type?.body) {
        const pl = (p.placement ??= {} as NonNullable<typeof p.placement>), o = (pl.overrides ??= {}) as Record<string, any>;
        const rel: number[] = o.storeyHeights ?? (d.type.body as Record<string, any>).storeyHeights ?? h, k = rel[0] / h[0];
        o.storeyHeights = rel.map((v, j) => j === 0 ? r2(top * k) : j === 1 ? r2(v - delta * k) : v);
      } else continue;
      moved.push(`${short(i)} ${r2(h[0])} -> ${top} m`);
    }
    // One finish: the run's majority ground colour.
    const gs = run.map(i => ({i, ...groundOf(fd, i)!}));
    const count = new Map<string, number>(), kindOf = new Map<string, Set<string>>();
    for (const x of gs) if (typeof x.g.colour === 'string') { count.set(x.g.colour, (count.get(x.g.colour) ?? 0) + 1); kindOf.set(x.g.colour, (kindOf.get(x.g.colour) ?? new Set()).add(x.g.kind)); }
    const colour = [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const recoloured: string[] = [];
    if (colour && count.get(colour)! * 2 > gs.length) for (const x of gs) {
      if (x.g.colour === colour) continue;
      // Round D 5 (honthorst-42-50): a shopfront's finish is no house ground's: a plain or walled ground never takes the
      // colour of a pui or arcade it shares a run with (a white plinth the photo lacks).
      if ([...kindOf.get(colour)!].every(k => SHOPFRONT_KINDS.has(k)) && !SHOPFRONT_KINDS.has(x.g.kind)) { notes.push(`${short(x.i)} keeps its ground colour (a ${x.g.kind ?? 'house'} ground does not take a shopfront's finish)`); continue; }
      if (x.where === 'variant' && fd.plots.some((q, j) => !run.includes(j) && q.design === fd.plots[x.i].design && groundOf(fd, j)?.g === x.g)) { notes.push(`${short(x.i)} keeps its ground colour (its type's ground variant is drawn outside the run)`); continue; }
      x.g.colour = colour; recoloured.push(short(x.i));
    }
    const receipt = `lean ground run (groundRun.ts): plots ${run.map(short).join(', ')} read one ground finish ${joined && run.some(i => joined[i]) ? 'by eye (front read groundRun) and on the strip' : 'on the strip'}; one ground storey top at ${top} m (${measured ? `the strip's band line over ${tops.length} plot(s)` : 'the median drawn top'})${moved.length ? `: ${moved.join(', ')}` : ', all within ' + r.tol + ' m'}${recoloured.length ? `; ground colour ${colour} on ${recoloured.join(', ')}` : ''}${notes.length ? `; ${notes.join('; ')}` : ''}`;
    for (const i of run) {
      const d = fd.designs.find(x => x.id === fd.plots[i].design)!;
      const host = (d.design ?? d.type) as {notes?: string[]} | undefined;
      if (host) host.notes = [...(host.notes ?? []).filter(n => !n.startsWith('lean ground run')), receipt];
    }
    out.push({pands, topM: top, source: measured ? 'strip' : 'drawn', moved, ...(recoloured.length ? {colour} : {}), receipt});
  }
  return out;
}

/** Ground front kinds that draw a shopfront (a glazed pui or an arcade), against a house ground (`wall`). */
export const SHOPFRONT_KINDS: ReadonlySet<string> = new Set(['pui', 'arcade']);

/** Whether plot `i` draws a shopfront ground. */
export function drawsShopfront(fd: FaceDesigns, i: number): boolean {
  const g = groundOf(fd, i);
  return !!g && SHOPFRONT_KINDS.has(g.g.kind);
}

/**
 * Round D 5 (honthorst-42-50: Round C drew a white shopfront plinth under three plots whose photo shows house doors and
 * brick ground windows): no settle introduces a shopfront ground. After the settles, a plot that draws a shopfront it did
 * not draw before (`before`, a copy taken first) takes its ground back, unless the front read says shop (`saysShop`:
 * ground `shop-window` or groundRun `shop-run`; undefined, no read, is no). The ground goes back where it was written: an
 * own design's front 0, the plot's placement ground, or the type (whose ground variants are restored whole). Pure:
 * mutates `fd`, returns receipts; byte-identical where no settle made a shopfront.
 */
export function guardShopfronts(before: FaceDesigns, fd: FaceDesigns, saysShop: (pandId: string) => boolean | undefined = () => undefined): string[] {
  const out: string[] = [];
  fd.plots.forEach((p, i) => {
    const j = before.plots.findIndex(x => x.pandId === p.pandId);
    if (j < 0 || !drawsShopfront(fd, i) || drawsShopfront(before, j) || saysShop(p.pandId) === true) return;
    const d = fd.designs.find(x => x.id === p.design), b = before.designs.find(x => x.id === before.plots[j].design);
    if (!d || !b || d.id !== b.id) return;
    const was = groundOf(before, j)?.g;
    if (d.design && b.design) {
      const f = d.design.fronts[0] as Record<string, any>, bf = b.design.fronts[0] as Record<string, any>;
      if (bf.groundFront === undefined) delete f.groundFront; else f.groundFront = JSON.parse(JSON.stringify(bf.groundFront));
    } else if (d.type && b.type) {
      p.placement = before.plots[j].placement === undefined ? undefined : JSON.parse(JSON.stringify(before.plots[j].placement));
      if (p.placement === undefined) delete p.placement;
      if (drawsShopfront(fd, i)) d.type.grounds = JSON.parse(JSON.stringify(b.type.grounds ?? {}));
    } else return;
    out.push(`lean shopfront guard (groundRun.ts): plot ${p.pandId.slice(-6)} came out of the settles with a shopfront ground the front read does not show; its ground is back to ${was ? `a ${was.kind} ground` : 'the plain house ground'}`);
  });
  return out;
}
