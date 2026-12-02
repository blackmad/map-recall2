/**
 * Lean faces Round C 2-3: the roofline settled from the strip's skyline, so no author can lose it (Round B pilot:
 * heije-40-56's steep tall gables came out low and shallow, mieris-24-30 lost its corner tower, honthorst-42-50,
 * hooch-8-22 and bast-18-30 lost dormers the strip shows). Three settles, each on the skyline (the top of the solid
 * front per 0.1 m column, scripts/block-face/lean/skyline.ts) of the strip, the current render and, where the run has one,
 * the anchor (the face's previous accepted intent and its render):
 *
 *  1. `settleGableApex`: a gabled crown whose drawn apex stands more than `apexTolM` off the strip's apex over the
 *     crown's middle takes the crownRise that puts it there (per crown variant, the median over its plots, all off the
 *     same way). The author may change ornament; the apex is the strip's.
 *  2. `restoreAnchorCrowns`: a plot whose crown kind or structure (gable, crownAt, tower, halves, steps, necks) differs
 *     from the anchor's, where the anchor's drawn skyline matched the strip clearly better than the current one, takes
 *     the anchor's structural crown fields back (ornament stays the author's). A tower restored on an own design brings its
 *     storeys with it.
 *  3. `settleStripDormers`: on a plot whose roof the front read sees (or, without a read, whose anchor drew dormers),
 *     flat-topped bumps on the strip's skyline over the cornice are dormers: their count and spans are the strip's, the
 *     kind (style, body, size) the author's or else the anchor's. A plot drawing as many or more is left alone.
 *
 * Pure: mutates `fd`, returns receipts. Byte-identical where nothing is read or everything agrees.
 */
import type {FaceDesigns} from './designs.ts';

export interface Skyline { /** Top of the solid front (m over the strip foot) per column, null where unread. */ tops: (number | null)[]; stepM: number;
  /** Strip only: per column, the share of edge pixels in the band over the cornice (skyline.ts bandEdges). */ edges?: number[];
  /** Strip only: per column, the share of pixels in that band that are not blown white sky (skyline.ts bandFill). */ fill?: number[] }

export const CROWN_ANCHOR = {
  gables: ['point', 'step', 'neck', 'raised-neck', 'bell'] as readonly string[],
  /** Apex: the crown's middle (shares of its span each side left out), read at this quantile of the column tops. */
  apexInset: 0.3, apexQ: 0.9,
  /** The strip shows a gable when its apex stands this far over the drawn eaves; a drawn apex this far off is settled. */
  minApexM: 0.8, apexTolM: 0.4,
  /** Round D sweep (vermeer-35-53): a white gable against a blown sky reads as sky, so the strip's "apex" is the roof or
   *  the neighbour behind it. It is no apex where the strip at the crown's feet (the outer `footShare` of its span each
   *  side; a half crown's outer foot only) stands as high, nor, over a point gable (whose feet are its eaves), where it
   *  stands under `pointFootShare` of its rise over the feet (vermeer 121461: 0.30 m of 4.36 m, 0.07; the lowest kept,
   *  bellamy-127-141 099202, 0.27). */
  footShare: 0.15, pointFootShare: 0.2,
  /** Round D sweep (honthorst-30-40, miereveld-1-13): a gable whose strip feet stand this far (m) under the drawn eaves
   *  starts below the cornice the kit stands it on; its apex is lower than drawn but the gable is not, and lowering the
   *  apex to the strip only flattens it. No lowering then. */
  footBelowM: 0.5,
  /** The strip apex agrees with 3DBAG's roof max within this (m); a read within `clipM` of the strip's top is clipped. */
  roofMaxTolM: 1.0, clipM: 0.3,
  /** crownRise bounds (top-storey heights, fit.ts). */
  rise: [0.3, 2.5] as const,
  /** Anchor restore: the anchor's mean skyline miss beats the current one's by this, and is at most `restoreMaxM`. */
  restoreGain: 0.25, restoreMaxM: 0.6,
  /** Columns compared lie within this band over the drawn eaves (the crown zone; the body below is the storeys'). */
  zone: [-0.5, 6] as const,
  /** Tower restore (towerShown). */
  towerM: 1.0, towerWidthM: 1.5, towerStepM: 0.8, towerMaxShare: 0.5,
  /** Dormers: flat bumps standing `dormerM` over the eaves, `widthM` wide, their tops within `flatM`, clear of the
   *  plot's edges by `edgeM` and of a gable's span. */
  dormerM: [0.8, 3.2] as const, widthM: [0.9, 3.5] as const, flatM: 0.5, edgeM: 0.3,
  /** Anchor dormers: this share of each span's strip columns stands `dormerM[0]` over the cornice. */
  solidShare: 0.6,
  /** ... or the span's median band-edge share is at least `edgeMin` and `edgeOverQuiet` x the plot's quiet columns'. */
  edgeMin: 0.04, edgeOverQuiet: 3,
  /** ... or (Round D, hooch-8-22: a white dormer against a blown sky reads as sky on the skyline and has too few hard edges)
   *  the span's median band fill (off-white body, frame, panes, its shadow) is at least `fillMin` and `fillOverQuiet` x
   *  the plot's quiet columns' (the open sky over the cornice beside the dormers and gables). */
  fillMin: 0.12, fillOverQuiet: 2,
} as const;

/** Fields that are a crown's structure (its kind and apex); everything else is ornament the author may change. */
export const CROWN_STRUCTURE = ['gable', 'crownAt', 'crownRise', 'crownHalf', 'crownGroups', 'crownSteps', 'crownStepCap', 'crownStepPointRise', 'crownStepNeck',
  'crownShoulder', 'crownNeckWidth', 'crownShoulderRise', 'crownCap', 'crownCapSpan', 'crownCapRise', 'crownCapRatio', 'crownCapWidth', 'crownCapCornice', 'crownBays',
  'crownEdge', 'shouldered', 'tower', 'towers', 'crownOutline'] as const;
const DORMER_KIND = ['dormerStyle', 'dormerBody', 'dormerSize', 'dormerCap', 'dormerWindow', 'dormerLights', 'dormerHoist'] as const;

type Obj = Record<string, any>;
const q = (v: number[], p: number) => { const s = [...v].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };
const median = (v: number[]) => q(v, 0.5);
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** A plot's crown as drawn: a type's crown variant, or an own design's front carrying it. */
export function plotCrown(fd: FaceDesigns, i: number): {c: Obj; variant?: string; own: boolean; shared: boolean} | null {
  const p = fd.plots[i], d = fd.designs.find(x => x.id === p?.design);
  if (!p || !d) return null;
  if (d.design) {
    const fronts = d.design.fronts as unknown as Obj[];
    const f = fronts.find(x => (x.gable && x.gable !== 'cornice' && x.gable !== 'flat') || x.tower) ?? fronts[0];
    return f ? {c: f, own: true, shared: fd.plots.filter(x => x.design === d.id).length > 1 || fronts.length > 1} : null;
  }
  const t = d.type, name = ((p.placement ?? {}) as Obj).crown ?? 'main', c = (t?.crowns as Record<string, Obj> | undefined)?.[name];
  return c ? {c, variant: name, own: false, shared: false} : null;
}

/** Writes `patch` over plot `i`'s crown (type: a copy as variant `<name>-<tag>`; own: in place). A reason when it cannot. */
export function patchPlotCrown(fd: FaceDesigns, i: number, patch: Obj, tag: string, drop: readonly string[] = []): string | null {
  const pc = plotCrown(fd, i);
  if (!pc) return 'no crown';
  const p = fd.plots[i];
  if (pc.own) {
    if (pc.shared) return `${p.pandId.slice(-6)}: its own design is drawn on other plots or several fronts`;
    for (const k of drop) delete pc.c[k];
    Object.assign(pc.c, JSON.parse(JSON.stringify(patch)));
    return null;
  }
  if ((p.placement as Obj | undefined)?.mirror) return `${p.pandId.slice(-6)}: a mirrored type plot`;
  const t = fd.designs.find(x => x.id === p.design)!.type!, crowns = t.crowns as Record<string, Obj>;
  const next: Obj = JSON.parse(JSON.stringify(pc.c));
  for (const k of drop) delete next[k];
  Object.assign(next, JSON.parse(JSON.stringify(patch)));
  const base = (pc.variant ?? 'main').replace(new RegExp(`-${tag}(-\\d+)?$`), '');
  // One variant per distinct patched crown: plots of one variant settled alike share it.
  let nm = `${base}-${tag}`;
  for (let k = 2; crowns[nm] && !same(crowns[nm], next); k++) nm = `${base}-${tag}-${k}`;
  crowns[nm] = next;
  p.placement = {...(p.placement ?? {}), crown: nm} as typeof p.placement;
  return null;
}

const note = (fd: FaceDesigns, i: number, receipt: string, prefix: string) => {
  const d = fd.designs.find(x => x.id === fd.plots[i].design)!, h = (d.design ?? d.type) as {notes?: string[]};
  h.notes = [...(h.notes ?? []).filter(n => !(n.startsWith(prefix) && n.includes(fd.plots[i].pandId.slice(-6)))), receipt];
};

export interface PlotSkylines { pandId: string; /** Drawn eaves of the current render (m). */ eavesM: number; strip: Skyline; drawn: Skyline; anchor?: Skyline;
  /** 3DBAG's roof max over the plot (m), the corroboration a strip apex needs. */ roofMaxM?: number | null; /** The strip's top (m): a read there is clipped. */ stripTopM?: number }
export interface CrownSettled { pands: string[]; settle: 'apex' | 'anchor' | 'dormers' | 'count' | 'ridge'; receipt: string; drawn: boolean }

const within = (s: Skyline, from: number, to: number) => { const n = s.tops.length; return s.tops.slice(Math.floor(from * n), Math.ceil(to * n)).filter((v): v is number => v !== null); };
const keyOf = (fd: FaceDesigns, i: number) => { const pc = plotCrown(fd, i), p = fd.plots[i]; return `${p.design}|${pc?.own ? p.pandId : pc?.variant}`; };

/** 1. The drawn gable apex to the strip's. */
export function settleGableApex(fd: FaceDesigns, sky: readonly PlotSkylines[], r = CROWN_ANCHOR): CrownSettled[] {
  const by = new Map<string, {i: number; ratio: number; strip: number; drawn: number}[]>(), out: CrownSettled[] = [];
  fd.plots.forEach((p, i) => {
    const s = sky.find(x => x.pandId === p.pandId), pc = plotCrown(fd, i);
    if (!s || !pc || !r.gables.includes(pc.c.gable) || typeof pc.c.crownRise !== 'number' || pc.c.crownGroups) return;
    const at = (pc.c.crownAt ?? {from: 0, to: 1}) as {from: number; to: number}, w = at.to - at.from;
    // A half crown stands on its party wall: its apex is at the shared edge.
    const [a, b] = pc.c.crownHalf === 'left' ? [at.to - 0.25 * w, at.to] : pc.c.crownHalf === 'right' ? [at.from, at.from + 0.25 * w] : [at.from + r.apexInset * w, at.to - r.apexInset * w];
    const st = within(s.strip, a, b), dr = within(s.drawn, a, b);
    if (st.length < 3 || dr.length < 3) return;
    const strip = q(st, r.apexQ), drawn = q(dr, r.apexQ);
    // A strip apex needs 3DBAG's roof max to agree (a branch or the strip's own top edge reads as an apex: bree-152-192
    // read 20.00 m, the strip's top, on nine plots), and is no apex at the strip's top.
    if (s.stripTopM !== undefined && strip >= s.stripTopM - r.clipM) return;
    if (typeof s.roofMaxM !== 'number' || Math.abs(strip - s.roofMaxM) > r.roofMaxTolM) return;
    if (strip - s.eavesM < r.minApexM || drawn - s.eavesM < 0.3 || Math.abs(strip - drawn) <= r.apexTolM) return;
    // Round D sweep (vermeer-35-53): an apex stands over its feet, and a point gable peaks over its middle.
    const feet = [pc.c.crownHalf === 'left' ? null : within(s.strip, at.from, at.from + r.footShare * w), pc.c.crownHalf === 'right' ? null : within(s.strip, at.to - r.footShare * w, at.to)]
      .filter((v): v is number[] => !!v && v.length > 0).map(median);
    const why = feet.length && strip <= Math.max(...feet) ? `the strip at the crown's feet stands ${Math.max(...feet).toFixed(2)} m, as high as the apex (a pale gable read as sky)`
      : feet.length && strip < drawn && Math.max(...feet) < s.eavesM - r.footBelowM ? `the gable's feet stand ${(s.eavesM - Math.max(...feet)).toFixed(2)} m under the drawn eaves: it starts below the cornice the kit stands it on, so a lower apex would only flatten it`
      : pc.c.gable === 'point' && feet.length && strip - Math.max(...feet) < r.pointFootShare * (strip - s.eavesM) ? `the point stands ${(strip - Math.max(...feet)).toFixed(2)} m over its feet, under ${r.pointFootShare} of its ${(strip - s.eavesM).toFixed(2)} m rise: no point peaks there (a pale gable read as sky)` : null;
    if (why) {
      out.push({pands: [p.pandId], settle: 'apex', drawn: false, receipt: `lean gable apex (crownAnchor.ts): ${p.pandId.slice(-6)} strip apex ${strip.toFixed(2)} m (drawn ${drawn.toFixed(2)}); read, not drawn: ${why}`});
      return;
    }
    const key = keyOf(fd, i);
    by.set(key, [...(by.get(key) ?? []), {i, ratio: (strip - s.eavesM) / (drawn - s.eavesM), strip, drawn}]);
  });
  const props: {key: string; xs: {i: number; ratio: number; strip: number; drawn: number}[]; had: number; rise: number; up: boolean; head: string}[] = [];
  for (const [key, xs] of by) {
    // Every plot of the variant that reads must be off the same way, and at least half of them read (a branch over one
    // apex is no reading).
    const all = fd.plots.filter((_, i) => keyOf(fd, i) === key).length;
    if (!(xs.every(x => x.ratio > 1) || xs.every(x => x.ratio < 1)) || xs.length * 2 < all) continue;
    const pc = plotCrown(fd, xs[0].i)!, had = pc.c.crownRise as number, ratio = median(xs.map(x => x.ratio));
    const rise = +Math.max(r.rise[0], Math.min(r.rise[1], had * ratio)).toFixed(2);
    const head = `lean gable apex (crownAnchor.ts): ${key.split('|')[1]} ${pc.c.gable} crownRise ${had} -> ${rise}: the strip's apex over the crown's middle stands ${xs.map(x => `${fd.plots[x.i].pandId.slice(-6)} ${x.strip.toFixed(2)} m`).join(', ')}, drawn ${xs.map(x => x.drawn.toFixed(2)).join(', ')} m`;
    if (rise === had) continue;
    props.push({key, xs, had, rise, up: ratio > 1, head});
  }
  for (const {key, xs, had, rise, up, head} of props) {
    const pc = plotCrown(fd, xs[0].i)!;
    // Round D (bellamy-113-121): one crown variant's apexes read more than `apexTolM` apart (17.07 and 16.55 m over two
    // identical step necks, the pale neck window reading as sky on one) are no reading of the variant's apex.
    const spread = Math.max(...xs.map(x => x.strip)) - Math.min(...xs.map(x => x.strip));
    if (spread > r.apexTolM) { out.push({pands: xs.map(x => fd.plots[x.i].pandId), settle: 'apex', drawn: false, receipt: `${head}; read, not drawn: the plots' apexes read ${spread.toFixed(2)} m apart`}); continue; }
    if (pc.own && pc.shared) { out.push({pands: xs.map(x => fd.plots[x.i].pandId), settle: 'apex', drawn: false, receipt: `${head}; read, not drawn: its own design is drawn on other plots or several fronts`}); continue; }
    // Round D sweep (honthorst-30-40, heije-41-53): a neighbour drawing the same gable at the same rise is the same
    // series; unless it settles the same way, settling this one alone breaks the row's apex line (row coherence).
    const twin = xs.flatMap(x => [x.i - 1, x.i + 1]).find(j => {
      const nc = j >= 0 && j < fd.plots.length ? plotCrown(fd, j) : null;
      if (!nc || keyOf(fd, j) === key || nc.c.gable !== pc.c.gable || nc.c.crownRise !== had) return false;
      return !props.some(o => o.key === keyOf(fd, j) && o.up === up && o.had === had);
    });
    if (twin !== undefined) { out.push({pands: xs.map(x => fd.plots[x.i].pandId), settle: 'apex', drawn: false, receipt: `${head}; read, not drawn: its neighbour ${fd.plots[twin].pandId.slice(-6)} draws the same ${pc.c.gable} gable at crownRise ${had} and does not settle with it (one series, one apex line)`}); continue; }
    pc.c.crownRise = rise; // a type's variant itself: every plot of it reads the same way
    for (const x of xs) note(fd, x.i, head, 'lean gable apex');
    out.push({pands: xs.map(x => fd.plots[x.i].pandId), settle: 'apex', drawn: true, receipt: head});
  }
  return out;
}

/** The mean miss (m) of a skyline against the strip's over the crown zone; NaN on under 5 columns. */
export function skylineMiss(s: PlotSkylines, other: Skyline, r = CROWN_ANCHOR): number {
  const d: number[] = [];
  s.strip.tops.forEach((t, k) => {
    const o = other.tops[k];
    if (t === null || o === null || o === undefined) return;
    if (Math.max(t, o) < s.eavesM + r.zone[0] || Math.min(t, o) > s.eavesM + r.zone[1]) return;
    d.push(Math.abs(t - o));
  });
  return d.length >= 5 ? d.reduce((a, b) => a + b, 0) / d.length : NaN;
}

/**
 * A raised block (a tower) the strip shows on a plot: a run of columns at least `towerWidthM` wide standing `towerM`
 * over the eaves, the rest of the plot's median top `towerStepM` lower. The anchor's render cannot place it (Round A's
 * mieris-24-30 109538 tower stands 0.3 m over its own roof mass), nor can the current one: a roof slope drawn over the
 * whole plot is no block (Round B's slate 2.5 m over the cornice there).
 *
 * Round D (ruysdael-59-99): a rooftop canopy or awning is no tower and no floor to measure one from. The columns that
 * may be a tower stand `towerStepM` over the plot's median top (not only over the eaves: a canopy 2.8 m over the eaves
 * along the whole plot made every column "up", so the 6.3 m stair tower in it was one run with nothing beside it), and a
 * run wider than `towerMaxShare` of the plot is a canopy, a raised roof or a storey, never a tower.
 */
export function towerShown(s: PlotSkylines, r = CROWN_ANCHOR): boolean {
  const t = s.strip.tops, read = t.filter((v): v is number => v !== null);
  if (!read.length) return false;
  const floor = median(read), up = t.map(v => v !== null && v - s.eavesM >= r.towerM && v - floor >= r.towerStepM);
  let best: [number, number] | null = null;
  for (let k = 0; k < t.length;) { if (!up[k]) { k++; continue; } let e = k; while (e < t.length && up[e]) e++; if (!best || e - k > best[1] - best[0]) best = [k, e]; k = e; }
  if (!best || (best[1] - best[0]) * s.strip.stepM < r.towerWidthM || best[1] - best[0] > r.towerMaxShare * t.length) return false;
  const over = t.slice(best[0], best[1]) as number[], beside = t.filter((v, k) => v !== null && (k < best![0] || k >= best![1])) as number[];
  return beside.length >= 5 && median(over) - median(beside) >= r.towerStepM;
}

/** 2. The anchor's crown structure back where its skyline matched the strip clearly better. */
export function restoreAnchorCrowns(fd: FaceDesigns, anchor: FaceDesigns, sky: readonly PlotSkylines[], r = CROWN_ANCHOR): CrownSettled[] {
  const out: CrownSettled[] = [];
  fd.plots.forEach((p, i) => {
    const s = sky.find(x => x.pandId === p.pandId), j = anchor.plots.findIndex(x => x.pandId === p.pandId);
    if (!s?.anchor || j < 0) return;
    const cur = plotCrown(fd, i), anc = plotCrown(anchor, j);
    if (!cur || !anc) return;
    const struct = (c: Obj) => Object.fromEntries(CROWN_STRUCTURE.filter(k => c[k] !== undefined).map(k => [k, c[k]]));
    const a = struct(anc.c), c = struct(cur.c);
    if (same(a, c)) return;
    const missCur = skylineMiss(s, s.drawn, r), missAnc = skylineMiss(s, s.anchor, r);
    const tower = !!(anc.c.tower || anc.c.towers) && !(cur.c.tower || cur.c.towers) && towerShown(s, r);
    if (!tower && (!(missAnc + r.restoreGain < missCur) || !(missAnc <= r.restoreMaxM))) return;
    const changed = CROWN_STRUCTURE.filter(k => !same(a[k], c[k]));
    const head = `lean crown anchor (crownAnchor.ts): plot ${p.pandId.slice(-6)} drew ${String(cur.c.gable)}${cur.c.tower ? ' with a tower' : ''}, the anchor ${String(anc.c.gable)}${anc.c.tower ? ' with a tower' : ''}; ${tower ? 'the strip shows a raised block over part of the plot' : `skyline miss against the strip ${missCur.toFixed(2)} m drawn, ${missAnc.toFixed(2)} m anchor`}`;
    const why = patchPlotCrown(fd, i, a, 'anchor', CROWN_STRUCTURE.filter(k => a[k] === undefined));
    if (why) { out.push({pands: [p.pandId], settle: 'anchor', drawn: false, receipt: `${head}; read, not drawn: ${why}`}); return; }
    // A tower is counted in storeys: an own design takes the anchor's storeys with it.
    const extra: string[] = [];
    const ad = anchor.designs.find(x => x.id === anchor.plots[j].design), cd = fd.designs.find(x => x.id === p.design);
    if (anc.c.tower && cur.own && ad?.design && cd?.design) {
      const af = ad.design.fronts as unknown as Obj[], cf = cd.design.fronts as unknown as Obj[];
      if (af.length === cf.length) af.forEach((f, k) => { for (const key of ['storeys', 'storeyHeights']) if (!same(f[key], cf[k][key])) { extra.push(`${key} ${JSON.stringify(cf[k][key])} -> ${JSON.stringify(f[key])}`); if (f[key] === undefined) delete cf[k][key]; else cf[k][key] = JSON.parse(JSON.stringify(f[key])); } });
    }
    const receipt = `${head}: the anchor's ${changed.join(', ')}${extra.length ? `; ${extra.join(', ')}` : ''}`;
    note(fd, i, receipt, 'lean crown anchor');
    out.push({pands: [p.pandId], settle: 'anchor', drawn: true, receipt});
  });
  return out;
}

/** Dormer-like bumps on a skyline over the eaves: spans as shares of the plot, clear of `skip` spans. */
export function dormerRuns(s: Skyline, eavesM: number, skip: {from: number; to: number}[] = [], r = CROWN_ANCHOR): {from: number; to: number; topM: number}[] {
  const n = s.tops.length, out: {from: number; to: number; topM: number}[] = [];
  const up = s.tops.map((t, k) => { const u = (k + 0.5) / n; return t !== null && t - eavesM >= r.dormerM[0] && t - eavesM <= r.dormerM[1] && !skip.some(x => u >= x.from - 0.05 && u <= x.to + 0.05); });
  for (let k = 0; k < n;) {
    if (!up[k]) { k++; continue; }
    let e = k;
    while (e < n && up[e]) e++;
    const tops = s.tops.slice(k, e) as number[], w = (e - k) * s.stepM;
    const clear = k * s.stepM >= r.edgeM && (n - e) * s.stepM >= r.edgeM;
    if (w >= r.widthM[0] && w <= r.widthM[1] && clear && q(tops, 0.9) - q(tops, 0.1) <= r.flatM) out.push({from: +(k / n).toFixed(2), to: +(e / n).toFixed(2), topM: +median(tops).toFixed(2)});
    k = e;
  }
  return out.filter(x => x.to - x.from >= 0.1);
}

/** The band fill of a plot's open-sky columns: the lower quartile outside its gable and dormer spans (NaN under 5). */
function paleQuiet(s: PlotSkylines, skip: {from: number; to: number}[], spans: {from: number; to: number}[] = []): number {
  const f = s.strip.fill;
  if (!f?.length) return NaN;
  const n = f.length, v = f.filter((_, k) => { const u = (k + 0.5) / n; return ![...skip, ...spans].some(x => u >= x.from - 0.03 && u <= x.to + 0.03); });
  return v.length >= 5 ? q(v, 0.25) : NaN;
}

/** Dormer runs read on the band fill alone (pale dormers against a blown sky), clear of `skip` spans and the plot edges. */
export function paleDormerRuns(s: PlotSkylines, skip: {from: number; to: number}[] = [], r = CROWN_ANCHOR): {from: number; to: number; topM: number}[] {
  const f = s.strip.fill;
  if (!f?.length) return [];
  const quiet = paleQuiet(s, skip);
  if (!Number.isFinite(quiet)) return [];
  const n = f.length, step = s.strip.stepM, on = f.map((v, k) => { const u = (k + 0.5) / n; return v >= Math.max(r.fillMin, r.fillOverQuiet * quiet) && !skip.some(x => u >= x.from - 0.05 && u <= x.to + 0.05); });
  const out: {from: number; to: number; topM: number}[] = [];
  for (let k = 0; k < n;) {
    if (!on[k]) { k++; continue; }
    let e = k;
    while (e < n && on[e]) e++;
    const w = (e - k) * step;
    if (w >= r.widthM[0] && w <= r.widthM[1] && k * step >= r.edgeM && (n - e) * step >= r.edgeM) out.push({from: +(k / n).toFixed(2), to: +(e / n).toFixed(2), topM: NaN});
    k = e;
  }
  return out;
}

/** 3. Dormers where the strip shows them over a roof the front read sees. */
export function settleStripDormers(fd: FaceDesigns, sky: readonly PlotSkylines[], a: {roofSeen: (pandId: string) => boolean | undefined; anchor?: FaceDesigns}, r = CROWN_ANCHOR): CrownSettled[] {
  const out: CrownSettled[] = [];
  fd.plots.forEach((p, i) => {
    const s = sky.find(x => x.pandId === p.pandId), cur = plotCrown(fd, i);
    if (!s || !cur) return;
    const j = a.anchor ? a.anchor.plots.findIndex(x => x.pandId === p.pandId) : -1, anc = j >= 0 ? plotCrown(a.anchor!, j) : null;
    const seen = a.roofSeen(p.pandId);
    if (seen === false || (seen === undefined && !anc?.c.dormers)) return;
    const gabled = r.gables.includes(cur.c.gable) || cur.c.tower ? [(cur.c.crownAt ?? {from: 0, to: 1}) as {from: number; to: number}] : [];
    let runs = dormerRuns(s.strip, s.eavesM, gabled, r).filter(x => (s.stripTopM === undefined || x.topM < s.stripTopM - r.clipM) && (typeof s.roofMaxM !== 'number' || x.topM <= s.roofMaxM + 0.3));
    let from = 'the strip\'s skyline (bumps over the cornice)';
    // Round D (hooch-8-22): where the front read sees the roof and the skyline shows no bump, pale dormers against a blown
    // sky still fill the band over the cornice (their off-white body, frame and panes): runs of filled columns.
    if (!runs.length && seen === true && !anc?.c.dormers) {
      const pale = paleDormerRuns(s, gabled, r);
      if (pale.length) { runs = pale; from = 'the band over the cornice (pale dormers against a blown sky: body, frame and panes)'; }
    }
    // Dormers in front of a roof the strip shows are no bumps on its skyline (honthorst-42-50: a red tile roof 2.3 m over
    // the cornice behind them): the anchor's dormers stand where the strip is solid over the cornice over each span.
    const ad = (anc?.c.dormerAt ?? []) as {from: number; to: number}[];
    if (runs.length < ad.length && ad.length === anc?.c.dormers) {
      const n = s.strip.tops.length;
      // Solid on the skyline, or (a pale dormer against a blown sky) edges or fill in the band over the cornice well over
      // the plot's quietest columns.
      const ed = s.strip.edges, quiet = ed?.length ? q(ed, 0.25) : NaN, quietFill = paleQuiet(s, gabled, ad);
      const solid = ad.every(x => {
        const a0 = Math.floor(x.from * n), a1 = Math.ceil(x.to * n), t = s.strip.tops.slice(a0, a1);
        if (t.length > 0 && t.filter(v => v !== null && v - s.eavesM >= r.dormerM[0]).length >= r.solidShare * t.length) return true;
        const e = ed?.slice(a0, a1) ?? [];
        if (e.length > 0 && median(e) >= Math.max(r.edgeMin, r.edgeOverQuiet * quiet)) return true;
        const f = s.strip.fill?.slice(a0, a1) ?? [];
        return f.length > 0 && Number.isFinite(quietFill) && median(f) >= Math.max(r.fillMin, r.fillOverQuiet * quietFill);
      });
      if (solid) { runs = ad.map(x => ({from: x.from, to: x.to, topM: NaN})); from = 'the anchor\'s spans, where the strip stands solid or filled over the cornice'; }
    }
    // Only dormers the draw lost: a strip run can join two dormers close together, so a drawn count is never lowered.
    if (!runs.length || (cur.c.dormers ?? 0) >= runs.length) return;
    const kind: Obj = {};
    for (const k of DORMER_KIND) { const v = cur.c[k] ?? anc?.c[k]; if (v !== undefined) kind[k] = JSON.parse(JSON.stringify(v)); }
    if (!kind.dormerStyle) kind.dormerStyle = 'flat';
    const patch = {...kind, dormers: runs.length, dormerAt: runs.map(x => ({from: x.from, to: x.to}))};
    const receipt = `lean strip dormers (crownAnchor.ts): plot ${p.pandId.slice(-6)} drew ${cur.c.dormers ?? 0} dormer(s), ${from} shows ${runs.length} (${runs.map(x => `${x.from}-${x.to}${Number.isFinite(x.topM) ? ` top ${(x.topM - s.eavesM).toFixed(1)} m` : ''}`).join(', ')}); kind ${kind.dormerStyle} from ${cur.c.dormerStyle ? 'the author' : anc?.c.dormerStyle ? 'the anchor' : 'the period default'}`;
    const why = patchPlotCrown(fd, i, patch, 'dormers', ['dormerParty']);
    if (why) { out.push({pands: [p.pandId], settle: 'dormers', drawn: false, receipt: `${receipt}; read, not drawn: ${why}`}); return; }
    note(fd, i, receipt, 'lean strip dormers');
    out.push({pands: [p.pandId], settle: 'dormers', drawn: true, receipt});
  });
  return out;
}
