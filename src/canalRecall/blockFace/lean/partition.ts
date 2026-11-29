/**
 * Lean face pipeline, stage 2 (partition): plots -> designs, code first.
 *
 * Each plot is read as three fixed-size grey images cut from the rectified strip at its own scale: the upper BODY (from
 * the ground-storey top to just under the eaves; shops and doors differ inside one design, so the ground is apart), the
 * GROUND storey, and the CROWN (eaves to the top of the strip: dormer, gable, flat). Similarity is the normalised cross
 * correlation of the gradient images at the best small shift, also against the left-right mirror (a door-right twin of
 * a door-left house). Plots share a design when their bodies correlate at `sameBody` or better and their eaves, width
 * and build year agree; within a design, plots whose crowns correlate at `sameCrown` share a crown variant. A design
 * pair whose best body correlation falls between `unclearBody` and `sameBody` is UNCLEAR: the caller may ask a model.
 *
 * Pure: the script passes the grey images (scripts/block-face/lean/partition.ts).
 */

export interface Grey { w: number; h: number; v: Float32Array }
export interface PlotFeature {
  pandId: string;
  widthM: number;
  eavesM: number;
  year: number | null;
  body: Grey;
  ground: Grey;
  crown: Grey | null;
  /** Upper window storeys and columns the strip read (a disagreement here splits a design). */
  rows: number | null;
  cols: number | null;
}

export const PARTITION = {
  sameBody: 0.55, unclearBody: 0.3, sameCrown: 0.5, maxShift: 2,
  maxEavesM: 2.5, maxWidthM: 2.5, maxYears: 10,
} as const;

/** Horizontal gradient-magnitude image (window jambs and party lines carry the design). */
export function gradient(g: Grey): Grey {
  const v = new Float32Array(g.w * g.h);
  for (let y = 1; y < g.h - 1; y++) for (let x = 1; x < g.w - 1; x++) {
    const i = y * g.w + x, gx = g.v[i + 1] - g.v[i - 1], gy = g.v[i + g.w] - g.v[i - g.w];
    v[i] = Math.hypot(gx, gy);
  }
  return {w: g.w, h: g.h, v};
}

export function mirror(g: Grey): Grey {
  const v = new Float32Array(g.w * g.h);
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) v[y * g.w + x] = g.v[y * g.w + (g.w - 1 - x)];
  return {w: g.w, h: g.h, v};
}

/** NCC of two equal-size images at the best shift within ±maxShift (overlap only). */
export function bestNcc(a: Grey, b: Grey, maxShift: number = PARTITION.maxShift): number {
  if (a.w !== b.w || a.h !== b.h) throw Error('bestNcc: sizes differ');
  let best = -1;
  for (let dy = -maxShift; dy <= maxShift; dy++) for (let dx = -maxShift; dx <= maxShift; dx++) {
    let n = 0, sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
    for (let y = Math.max(0, -dy); y < Math.min(a.h, a.h - dy); y++) for (let x = Math.max(0, -dx); x < Math.min(a.w, a.w - dx); x++) {
      const p = a.v[y * a.w + x], q = b.v[(y + dy) * b.w + x + dx];
      n++; sa += p; sb += q; saa += p * p; sbb += q * q; sab += p * q;
    }
    if (n < 10) continue;
    const cov = sab - sa * sb / n, va = saa - sa * sa / n, vb = sbb - sb * sb / n;
    if (va <= 1e-9 || vb <= 1e-9) continue;
    best = Math.max(best, cov / Math.sqrt(va * vb));
  }
  return best;
}

/** Pearson correlation of two profiles at the best shift within ±maxShift. */
export function profileCorr(a: Float32Array, b: Float32Array, maxShift = 1): number {
  let best = -1;
  for (let d = -maxShift; d <= maxShift; d++) {
    let n = 0, sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
    for (let i = Math.max(0, -d); i < Math.min(a.length, b.length - d); i++) { const p = a[i], q = b[i + d]; n++; sa += p; sb += q; saa += p * p; sbb += q * q; sab += p * q; }
    const cov = sab - sa * sb / n, va = saa - sa * sa / n, vb = sbb - sb * sb / n;
    if (n > 3 && va > 1e-9 && vb > 1e-9) best = Math.max(best, cov / Math.sqrt(va * vb));
  }
  return best;
}
/** Row means (storey lines) and column means (window axes) of a grey image. */
export function profiles(g: Grey): {rows: Float32Array; cols: Float32Array} {
  const rows = new Float32Array(g.h), cols = new Float32Array(g.w);
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { rows[y] += g.v[y * g.w + x] / g.w; cols[x] += g.v[y * g.w + x] / g.h; }
  return {rows, cols};
}
/** Body similarity: the mean of the gradient-image NCC, the storey-line profile and the window-axis profile. */
export function bodySimilarity(p: Grey, q: Grey, maxShift: number): {direct: number; mirrored: number} {
  const gp = gradient(p), gq = gradient(q), pp = profiles(p), pq = profiles(q), mq = profiles(mirror(q));
  const rows = profileCorr(pp.rows, pq.rows, 2);
  return {direct: (bestNcc(gp, gq, maxShift) + rows + profileCorr(pp.cols, pq.cols, 1)) / 3,
    mirrored: (bestNcc(gp, mirror(gq), maxShift) + rows + profileCorr(pp.cols, mq.cols, 1)) / 3};
}

export interface PairScore { a: number; b: number; body: number; mirrored: boolean; crown: number | null; compatible: boolean; why?: string }

export function pairScore(p: PlotFeature, q: PlotFeature, i: number, j: number, o = PARTITION): PairScore {
  const {direct, mirrored} = bodySimilarity(p.body, q.body, o.maxShift);
  const crown = p.crown && q.crown ? Math.max(bestNcc(gradient(p.crown), gradient(q.crown), o.maxShift), bestNcc(gradient(p.crown), mirror(gradient(q.crown)), o.maxShift)) : null;
  const why: string[] = [];
  if (Math.abs(p.eavesM - q.eavesM) > o.maxEavesM) why.push(`eaves ${p.eavesM} vs ${q.eavesM}`);
  if (Math.abs(p.widthM - q.widthM) > o.maxWidthM) why.push(`width ${p.widthM} vs ${q.widthM}`);
  if (p.year !== null && q.year !== null && Math.abs(p.year - q.year) > o.maxYears) why.push(`built ${p.year} vs ${q.year}`);
  return {a: i, b: j, body: +Math.max(direct, mirrored).toFixed(3), mirrored: mirrored > direct + 0.02, crown: crown === null ? null : +crown.toFixed(3), compatible: !why.length, ...(why.length ? {why: why.join(', ')} : {})};
}

export interface PartitionDesign {
  id: string;
  plots: string[];
  /** Crown variants within the design (plots whose crowns correlate). */
  crowns: string[][];
  /** Plots drawn as the mirror image of the design's first plot. */
  mirrored: string[];
}
export interface Partition {
  designs: PartitionDesign[];
  /** Design pairs whose best body correlation is between `unclearBody` and `sameBody`. */
  unclear: {designs: [string, string]; body: number}[];
  scores: PairScore[];
  method: 'code' | 'code+model';
}

/** Average-linkage clustering of the plots by body correlation, with the compatibility constraints as hard cuts. */
export function partitionPlots(f: PlotFeature[], o = PARTITION, scores: PairScore[] = allScores(f, o)): Partition {
  const S = (i: number, j: number) => scores.find(s => (s.a === i && s.b === j) || (s.a === j && s.b === i))!;
  let groups = f.map((_, i) => [i]);
  const link = (g: number[], h: number[]) => {
    let s = 0;
    for (const i of g) for (const j of h) { const p = S(i, j); if (!p.compatible) return -1; s += p.body; }
    return s / (g.length * h.length);
  };
  for (;;) {
    let best = -1, bi = -1, bj = -1;
    for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) { const l = link(groups[i], groups[j]); if (l > best) { best = l; bi = i; bj = j; } }
    if (best < o.sameBody) break;
    groups[bi] = [...groups[bi], ...groups[bj]].sort((a, b) => a - b);
    groups = groups.filter((_, k) => k !== bj);
  }
  groups.sort((a, b) => a[0] - b[0]);
  const designs = groups.map((g, k): PartitionDesign => {
    // Crown variants: greedy by crown correlation to each variant's first plot.
    const crowns: number[][] = [];
    for (const i of g) {
      const v = crowns.find(c => { const s = S(c[0], i); return s.crown === null ? !f[c[0]].crown && !f[i].crown : s.crown >= o.sameCrown; });
      if (v) v.push(i); else crowns.push([i]);
    }
    const ref = g[0];
    return {id: `d${k + 1}`, plots: g.map(i => f[i].pandId), crowns: crowns.map(c => c.map(i => f[i].pandId)), mirrored: g.slice(1).filter(i => S(ref, i).mirrored).map(i => f[i].pandId)};
  });
  const unclear: Partition['unclear'] = [];
  for (let a = 0; a < groups.length; a++) for (let b = a + 1; b < groups.length; b++) {
    const l = link(groups[a], groups[b]);
    if (l >= o.unclearBody) unclear.push({designs: [designs[a].id, designs[b].id], body: +l.toFixed(3)});
  }
  return {designs, unclear, scores, method: 'code'};
}

export function allScores(f: PlotFeature[], o = PARTITION): PairScore[] {
  const out: PairScore[] = [];
  for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) out.push(pairScore(f[i], f[j], i, j, o));
  return out;
}

/** Merge two designs (a model said they are one). */
export function mergeDesigns(p: Partition, a: string, b: string): Partition {
  const da = p.designs.find(d => d.id === a), db = p.designs.find(d => d.id === b);
  if (!da || !db) return p;
  const merged: PartitionDesign = {id: da.id, plots: [...da.plots, ...db.plots], crowns: [...da.crowns, ...db.crowns], mirrored: [...da.mirrored, ...db.mirrored]};
  return {...p, designs: p.designs.filter(d => d !== db).map(d => d === da ? merged : d), unclear: p.unclear.filter(u => !(u.designs.includes(a) && u.designs.includes(b))), method: 'code+model'};
}

/** A partition regrouped (a model's whole-face grouping): crowns and mirrors kept from the code where a group keeps them. */
export function regroup(p: Partition, groups: string[][]): Partition {
  const designs = groups.map((g, k): PartitionDesign => {
    const code = p.designs.find(d => d.plots.length === g.length && d.plots.every(x => g.includes(x)));
    return code ? {...code, id: `d${k + 1}`} : {id: `d${k + 1}`, plots: g, crowns: [g], mirrored: []};
  });
  return {designs, unclear: [], scores: p.scores, method: 'code+model'};
}

/**
 * Pairwise agreement of two groupings of the same plots (Rand index over plot pairs) and the share of the answer key's
 * same-design pairs the candidate also put together (recall) and of its own pairs that are right (precision).
 */
export function groupingAgreement(candidate: string[][], key: string[][]): {rand: number; recall: number; precision: number; pairs: number} {
  const gid = (gs: string[][]) => new Map(gs.flatMap((g, k) => g.map(p => [p, k] as const)));
  const c = gid(candidate), k = gid(key), plots = [...k.keys()].filter(p => c.has(p));
  let agree = 0, n = 0, tp = 0, keyPairs = 0, candPairs = 0;
  for (let i = 0; i < plots.length; i++) for (let j = i + 1; j < plots.length; j++) {
    const sameC = c.get(plots[i]) === c.get(plots[j]), sameK = k.get(plots[i]) === k.get(plots[j]);
    n++; if (sameC === sameK) agree++;
    if (sameK) keyPairs++; if (sameC) candPairs++; if (sameC && sameK) tp++;
  }
  return {rand: n ? +(agree / n).toFixed(3) : 1, recall: keyPairs ? +(tp / keyPairs).toFixed(3) : 1, precision: candPairs ? +(tp / candPairs).toFixed(3) : 1, pairs: n};
}
