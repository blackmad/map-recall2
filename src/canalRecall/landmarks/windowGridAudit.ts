/**
 * Window-grid audit: are a landmark's window panes laid out on one column grid per wall, and do they sit in a reveal?
 *
 * Measured on an exported GLB (a material soup), not on builder code. Two defects it exists to find (Stopera, 2026-12-05):
 *
 *  - column drift: a builder that lays out panes per OSM polygon edge gives every collinear edge of one straight wall its
 *    own grid, so the columns jump at every footprint vertex;
 *  - stickers: panes built as thin boxes standing proud of (or flush with) the wall face instead of set back in a reveal.
 *
 * Method. Wall triangles (vertical, not glass/frame/door, not roof, not cover) are clustered into planes by horizontal
 * normal and plane offset, so a straight wall split into several collinear OSM edges becomes ONE plane; each plane is split
 * into runs where its coverage has a gap wider than `gapSplit`. Glass components (welded, connected) become panes; a pane is
 * attached to the outermost run parallel to it whose wall surrounds it (the ring of cells around the pane is mostly
 * covered), so a pilaster face or a coping band does not capture it. Per run:
 *  - reveal (m): pane front face minus the wall plane along the outward normal (> 0 proud, 0 flush, < 0 inset);
 *  - drift: pane centres against one shared column grid (pitch = median neighbour gap within a storey row, phase fitted),
 *    as the mean absolute residual over the pitch: 0 is a perfect grid, 0.25 is uniformly random;
 *  - stack drift: per pane, the smallest column offset to a pane in the storey row above or below (only partners within
 *    half a pitch count), mean in metres.
 *
 * Coordinates: the landmark GLB frame (x east, y up, z south), metres.
 */
import type {MaterialSoup} from './facadeCompare';
import {isCoverMaterial, isOpeningMaterial, isRoofMaterial} from './geometryAudit';

export interface WindowGridOptions {
  /** Two walls (or a pane and a wall) are parallel within this angle (degrees). */
  normalTolDeg: number;
  /** Wall triangles within this distance (m) of a plane belong to it. */
  planeTol: number;
  /** A gap in a plane's coverage wider than this (m) starts a new run. */
  gapSplit: number;
  /** Larger glass components are curtain walls or roofs, not panes (m). */
  paneMaxWidth: number;
  paneMaxHeight: number;
  paneMin: number;
  /** Panes of one opening split by a mullion or transom closer than this (m) are merged. */
  mergeGap: number;
  /** Pane centres within this height (m) of the row's first pane share a storey row. */
  rowTol: number;
  /** Near-parallel planes within this distance (m) of each other, overlapping along the wall, are one facade. */
  facadeTol: number;
  /** Unused since the break/misstack measure; kept for option compatibility. */
  offGridFrac: number;
  /** Fewest merged panes for a run to report drift. */
  minPanes: number;
  /** Raster cell (m) of the per-run coverage used to test that a wall surrounds a pane. */
  cell: number;
  /** A pane whose front face is more than this (m) behind the wall plane is inset; otherwise it is a sticker. */
  insetBelow: number;
  /** Pane-to-wall search window along the normal (m). */
  revealSearch: [number, number];
  /** Read a pane set behind a wall with trim in front of it against that wall, not against the wall's inner face (`setBehindOtherFace`). */
  trimAware: boolean;
}

export const WINDOW_GRID_OPTIONS: WindowGridOptions = {
  normalTolDeg: 3, planeTol: 0.08, gapSplit: 3, paneMaxWidth: 5, paneMaxHeight: 6.5, paneMin: 0.25, mergeGap: 0.2, rowTol: 0.7,
  minPanes: 6, facadeTol: 0.6, offGridFrac: 0.1, cell: 0.25, insetBelow: -0.04, revealSearch: [-0.9, 0.6], trimAware: false,
};

export interface PaneMeasure { u: number; y: number; w: number; h: number; reveal: number }

export interface RunMeasure {
  /** Outward horizontal normal (x, z) and plane offset n·p. */
  normal: [number, number];
  d: number;
  /** Wall planes (coplanar clusters) the facade gathers. */
  planes: number;
  u0: number; u1: number; y0: number; y1: number;
  /** Merged openings on the run. */
  panes: PaneMeasure[];
  rows: number;
  pitch?: number;
  /** Mean |residual| from the fitted column grid (m), and over the pitch. */
  drift?: number;
  driftFrac?: number;
  /** 90th percentile |residual| (m). */
  driftP90?: number;
  /** Share of panes next to a column break or pitch step, or misstacked over/under a same-width pane. */
  offGrid?: number;
  /** Gap positions whose width occurs nowhere else on the facade (columns jump there). */
  breaks?: number;
  /** Gap positions off the facade's commonest bay width by 2.5-15 % (per-edge grids). */
  pitchSteps?: number;
  misstacked?: number;
  stackDrift?: number;
  revealMedian: number;
  /** Panes proud of or flush with the wall (reveal >= insetBelow). */
  stickers: number;
}

export interface WindowGridReport {
  /** Glass components that look like panes, and how many of them were attached to a wall run. */
  glassPanes: number;
  attached: number;
  runs: RunMeasure[];
  /** Merged openings over all runs. */
  panes: number;
  /** Pane-weighted means over runs that report drift. */
  driftFrac: number;
  offGrid: number;
  drift: number;
  stackDrift: number;
  driftPanes: number;
  stickerFrac: number;
  revealMedian: number;
  /** 0 (a reveal and one grid everywhere) .. 1 (every pane a sticker and off its grid). */
  score: number;
}

type V3 = [number, number, number];

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const quantile = (xs: number[], q: number) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
};

export function isGlassMaterial(m: {name: string; slot?: string; materialSlot?: string; unlit?: boolean}): boolean {
  if (m.unlit) return false;
  const slot = m.materialSlot ?? m.slot;
  if (slot) return slot === 'glass';
  return /^(glass|pane|window)/i.test(m.name);
}

/** Fit one column grid of the given pitch to `us`: phase minimising the summed |residual|; returns the residuals. */
export function gridResiduals(us: number[], pitch: number, steps = 120): number[] {
  let best = Infinity, bestR: number[] = [];
  for (let k = 0; k < steps; k++) {
    const phi = (k / steps) * pitch;
    const r = us.map(u => { const m = ((u - phi) % pitch + pitch) % pitch; return m > pitch / 2 ? m - pitch : m; });
    const s = r.reduce((a, b) => a + Math.abs(b), 0);
    if (s < best) { best = s; bestR = r; }
  }
  return bestR;
}

/** Cluster sorted values into groups whose members are within `tol` of the group's first member. */
function groupsBy<T>(items: T[], key: (t: T) => number, tol: number): T[][] {
  const s = [...items].sort((a, b) => key(a) - key(b)), out: T[][] = [];
  for (const it of s) {
    const g = out[out.length - 1];
    if (g && key(it) - key(g[0]) <= tol) g.push(it); else out.push([it]);
  }
  return out;
}

/** Drift statistics of one run's openings (exported for tests). */
export function runDrift(panes: (Pick<PaneMeasure, 'u' | 'y'> & {w?: number})[], o: Pick<WindowGridOptions, 'rowTol' | 'minPanes' | 'offGridFrac'> = WINDOW_GRID_OPTIONS):
  {rows: number; pitch?: number; drift?: number; driftFrac?: number; driftP90?: number; offGrid?: number; breaks?: number; pitchSteps?: number; misstacked?: number; stackDrift?: number} {
  const rows = groupsBy(panes, p => p.y, o.rowTol).map(r => [...r].sort((a, b) => a.u - b.u));
  if (panes.length < o.minPanes) return {rows: rows.length};
  // gaps between neighbouring panes of a row; the same gap repeated in every storey is ONE gap position
  const gapAt = new Map<string, {u: number; g: number; at: [typeof panes[number], typeof panes[number]][]}>();
  for (const r of rows) for (let i = 1; i < r.length; i++) {
    const g = r[i].u - r[i - 1].u; if (g <= 0.3) continue;
    const k = `${Math.round(r[i - 1].u / 0.3)}:${Math.round(g / 0.1)}`;
    const e = gapAt.get(k) ?? {u: r[i - 1].u, g, at: []}; e.at.push([r[i - 1], r[i]]); gapAt.set(k, e);
  }
  const gaps = [...gapAt.values()];
  if (gaps.length < 2) return {rows: rows.length};
  const all: number[] = [];
  for (const e of gaps) for (let k = 0; k < e.at.length; k++) all.push(e.g);
  const pitch = median(all);
  const res = gridResiduals(panes.map(p => p.u), pitch).map(Math.abs);
  const drift = res.reduce((a, b) => a + b, 0) / res.length;
  // a break: a gap value found at no other position along the facade (a bay rhythm repeats; paired windows give two
  // repeating gaps; a mirror-symmetric centre bay gives two equal gaps). Needs enough positions to know the rhythm.
  const flagged = new Set<object>();
  let breaks = 0;
  if (gaps.length >= 5) for (const e of gaps) {
    const tol = Math.max(0.12, 0.04 * e.g);
    if (gaps.filter(q => Math.abs(q.g - e.g) <= tol).length >= 2) continue;
    breaks++;
    for (const [p, q] of e.at) { flagged.add(p); flagged.add(q); }
  }
  // pitch drift: a gap within 15 % of the facade's commonest bay width but off it by more than ~2.5 %: the signature of
  // a grid laid out per footprint edge (each collinear OSM edge centres its own count of bays, so the pitch wanders
  // 3.6 .. 3.9 m along one straight wall). Paired windows give two gap families far apart and are not flagged.
  let pitchSteps = 0;
  const weight = (e: typeof gaps[number]) => e.at.length;
  if (gaps.length >= 5) for (const e of gaps) {
    const fam = gaps.filter(q => Math.abs(q.g - e.g) <= 0.15 * e.g);
    let mode = e.g, modeW = -1;
    for (const c of fam) { const w = fam.filter(q => Math.abs(q.g - c.g) <= 0.06).reduce((a, q) => a + weight(q), 0); if (w > modeW) { modeW = w; mode = c.g; } }
    if (Math.abs(e.g - mode) <= Math.max(0.08, 0.025 * mode)) continue;
    pitchSteps++;
    for (const [p, q] of e.at) { flagged.add(p); flagged.add(q); }
  }
  // misstacked: a pane of the same width in the storey above or below sits a little (not a whole bay) to one side
  const stack: number[] = [];
  let misstacked = 0;
  rows.forEach((r, i) => {
    for (const p of r) {
      let best = Infinity;
      for (const j of [i - 1, i + 1]) for (const q of rows[j] ?? []) {
        if (p.w !== undefined && q.w !== undefined && Math.abs(p.w - q.w) > 0.25 * Math.max(p.w, q.w)) continue;
        best = Math.min(best, Math.abs(q.u - p.u));
      }
      if (best <= pitch / 2) stack.push(best);
      if (best > 0.12 && best < 0.45 * pitch) { misstacked++; flagged.add(p); }
    }
  });
  return {rows: rows.length, pitch, drift, driftFrac: drift / pitch, driftP90: quantile(res, 0.9), offGrid: flagged.size / panes.length, breaks, pitchSteps, misstacked,
    stackDrift: stack.length ? stack.reduce((a, b) => a + b, 0) / stack.length : undefined};
}

export interface WallPlane { nx: number; nz: number; d: number; tris: number[]; area: number }
/** A wall plane's stretch between coverage gaps, with its coverage raster (cells of `cell` m, u along -nz,nx; y up). */
export interface Run { plane: WallPlane; u0: number; u1: number; y0: number; y1: number; tris: number[]; nu: number; ny: number; cov: Uint8Array }

/** One glass component attached to the wall run it sits on (the audit's pane-to-wall association, shared with windowSetIn). */
export interface AttachedPane {
  run: Run;
  /** Glass triangles and their vertex indices. */
  tris: number[];
  verts: number[];
  /** Front face minus wall plane along the run's outward normal (m). */
  reveal: number;
  /** Extent in the run's frame (u along the wall, y up). */
  u0: number; u1: number; y0: number; y1: number;
  /** Mean vertex position (x, z). */
  x: number; z: number;
}

/**
 * A pane that reads as standing in front of one face (`own`) is set into the wall when the face that looks the other way (`other`) lies in
 * front of it, no further off, round at least as much of the pane. Piers and boards before a shop front pushed that face's outermost
 * plane further off than the wall's own inner face, so a pane 20 cm deep in a wall read as stuck on it (Geldersekade 83, Singel 162-182).
 */
export function setBehindOtherFace(own: {reveal: number; ring: number}, other: {reveal: number; ring: number}, insetBelow: number): boolean {
  return own.reveal >= insetBelow && other.reveal < insetBelow && -other.reveal <= Math.abs(own.reveal) + 0.01 && other.ring >= own.ring - 0.01;
}

/** Wall planes, runs and glass panes of a material soup, each pane attached to the outermost wall run surrounding it. */
export function attachGlassPanes(soup: MaterialSoup, options: Partial<WindowGridOptions> = {}): {runs: Run[]; panes: AttachedPane[]; glassPanes: number} {
  const o = {...WINDOW_GRID_OPTIONS, ...options};
  const P = soup.positions, I = soup.indices, nTri = I.length / 3;
  const vtx = (i: number): V3 => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  const tri = (t: number): [V3, V3, V3] => [vtx(I[t * 3]), vtx(I[t * 3 + 1]), vtx(I[t * 3 + 2])];
  const glassMat = soup.materials.map(isGlassMaterial);
  const wallMat = soup.materials.map(m => !isOpeningMaterial(m) && !isRoofMaterial(m) && !isCoverMaterial(m) && !m.unlit && !isGlassMaterial(m));
  const cosTol = Math.cos(o.normalTolDeg * Math.PI / 180);

  // --- wall planes
  const planes: WallPlane[] = [];
  const bucket = new Map<number, WallPlane[]>();
  const wallTris: {t: number; nx: number; nz: number; area: number; c: V3}[] = [];
  for (let t = 0; t < nTri; t++) {
    if (!wallMat[soup.triMaterial[t]]) continue;
    const [a, b, c] = tri(t);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx, l = Math.hypot(cx, cy, cz);
    if (l < 1e-6) continue;
    if (Math.abs(cy / l) > 0.1) continue;
    const h = Math.hypot(cx, cz);
    wallTris.push({t, nx: cx / h, nz: cz / h, area: l / 2, c: [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3]});
  }
  wallTris.sort((p, q) => q.area - p.area);
  const BINS = 360;
  const binOf = (nx: number, nz: number) => Math.floor(((Math.atan2(nz, nx) / (2 * Math.PI) + 1) % 1) * BINS) % BINS;
  for (const w of wallTris) {
    const b = binOf(w.nx, w.nz);
    let hit: WallPlane | undefined;
    for (let k = -o.normalTolDeg - 1; k <= o.normalTolDeg + 1 && !hit; k++) {
      for (const pl of bucket.get((b + k + BINS) % BINS) ?? []) {
        if (pl.nx * w.nx + pl.nz * w.nz < cosTol) continue;
        if (Math.abs(pl.nx * w.c[0] + pl.nz * w.c[2] - pl.d) > o.planeTol) continue;
        hit = pl; break;
      }
    }
    if (!hit) { hit = {nx: w.nx, nz: w.nz, d: w.nx * w.c[0] + w.nz * w.c[2], tris: [], area: 0}; planes.push(hit); const arr = bucket.get(b) ?? []; arr.push(hit); bucket.set(b, arr); }
    hit.tris.push(w.t); hit.area += w.area;
  }

  // --- runs: split each plane where its coverage along the wall has a gap, then raster its coverage
  const runs: Run[] = [];
  for (const pl of planes) {
    if (pl.area < 4) continue;
    const tx = -pl.nz, tz = pl.nx;
    const spans = pl.tris.map(t => {
      const vs = tri(t), us = vs.map(v => v[0] * tx + v[2] * tz), ys = vs.map(v => v[1]);
      return {t, u0: Math.min(...us), u1: Math.max(...us), y0: Math.min(...ys), y1: Math.max(...ys)};
    }).sort((a, b) => a.u0 - b.u0);
    let cur: typeof spans = [];
    let reach = -Infinity;
    const flush = () => {
      if (!cur.length) return;
      const u0 = Math.min(...cur.map(s => s.u0)), u1 = Math.max(...cur.map(s => s.u1)), y0 = Math.min(...cur.map(s => s.y0)), y1 = Math.max(...cur.map(s => s.y1));
      const nu = Math.max(1, Math.ceil((u1 - u0) / o.cell)), ny = Math.max(1, Math.ceil((y1 - y0) / o.cell));
      if (nu * ny > 4e6) { cur = []; return; }
      const cov = new Uint8Array(nu * ny);
      for (const s of cur) {
        const [a, b, c] = tri(s.t).map(v => [v[0] * tx + v[2] * tz, v[1]] as [number, number]);
        const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
        if (Math.abs(den) < 1e-9) continue;
        const i0 = Math.max(0, Math.floor((s.u0 - u0) / o.cell)), i1 = Math.min(nu - 1, Math.floor((s.u1 - u0) / o.cell));
        const j0 = Math.max(0, Math.floor((s.y0 - y0) / o.cell)), j1 = Math.min(ny - 1, Math.floor((s.y1 - y0) / o.cell));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const pu = u0 + (i + 0.5) * o.cell, py = y0 + (j + 0.5) * o.cell;
          const l1 = ((b[1] - c[1]) * (pu - c[0]) + (c[0] - b[0]) * (py - c[1])) / den, l2 = ((c[1] - a[1]) * (pu - c[0]) + (a[0] - c[0]) * (py - c[1])) / den;
          if (l1 >= -0.02 && l2 >= -0.02 && 1 - l1 - l2 >= -0.02) cov[j * nu + i] = 1;
        }
      }
      runs.push({plane: pl, u0, u1, y0, y1, tris: cur.map(s => s.t), nu, ny, cov});
      cur = [];
    };
    for (const s of spans) {
      if (s.u0 > reach + o.gapSplit) { flush(); reach = -Infinity; }
      cur.push(s); reach = Math.max(reach, s.u1);
    }
    flush();
  }

  // --- glass components (welded) -> panes
  const parent = new Map<string, string>();
  const find = (a: string): string => { let r = a; while (parent.get(r) !== r) r = parent.get(r)!; let x = a; while (parent.get(x) !== r) { const n = parent.get(x)!; parent.set(x, r); x = n; } return r; };
  const key = (v: number) => `${Math.round(P[v * 3] * 500)},${Math.round(P[v * 3 + 1] * 500)},${Math.round(P[v * 3 + 2] * 500)}`;
  const glassTris: number[] = [];
  for (let t = 0; t < nTri; t++) {
    if (!glassMat[soup.triMaterial[t]]) continue;
    glassTris.push(t);
    const ks = [key(I[t * 3]), key(I[t * 3 + 1]), key(I[t * 3 + 2])];
    for (const k of ks) if (!parent.has(k)) parent.set(k, k);
    const r = find(ks[0]);
    parent.set(find(ks[1]), r); parent.set(find(ks[2]), find(r));
  }
  const comps = new Map<string, number[]>();
  for (const t of glassTris) { const r = find(key(I[t * 3])); const c = comps.get(r) ?? []; c.push(t); comps.set(r, c); }

  const attachedPanes: AttachedPane[] = [];
  let glassPanes = 0;
  const runAt = (r: Run, u: number, y: number) => {
    const i = Math.floor((u - r.u0) / o.cell), j = Math.floor((y - r.y0) / o.cell);
    return i >= 0 && j >= 0 && i < r.nu && j < r.ny && r.cov[j * r.nu + i] === 1;
  };
  for (const tris of comps.values()) {
    // dominant vertical face direction
    const dirs: {nx: number; nz: number; area: number}[] = [];
    for (const t of tris) {
      const [a, b, c] = tri(t);
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx, l = Math.hypot(cx, cy, cz);
      if (l < 1e-9 || Math.abs(cy / l) > 0.2) continue;
      let nx = cx / Math.hypot(cx, cz), nz = cz / Math.hypot(cx, cz);
      if (nx < -1e-6 || (Math.abs(nx) <= 1e-6 && nz < 0)) { nx = -nx; nz = -nz; } // axis, not direction
      const d = dirs.find(q => Math.abs(q.nx * nx + q.nz * nz) > 0.996);
      if (d) d.area += l / 2; else dirs.push({nx, nz, area: l / 2});
    }
    if (!dirs.length) continue;
    const ax = dirs.reduce((a, b) => (b.area > a.area ? b : a));
    const tx = -ax.nz, tz = ax.nx;
    let u0 = Infinity, u1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    const vs = new Set<number>();
    for (const t of tris) for (let k = 0; k < 3; k++) vs.add(I[t * 3 + k]);
    for (const v of vs) { const p = vtx(v), u = p[0] * tx + p[2] * tz; u0 = Math.min(u0, u); u1 = Math.max(u1, u); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    const w = u1 - u0, h = y1 - y0;
    if (w > o.paneMaxWidth || h > o.paneMaxHeight || w < o.paneMin || h < o.paneMin) continue;
    glassPanes++;
    const uc = (u0 + u1) / 2, yc = (y0 + y1) / 2;
    // candidate runs: parallel (either sign), pane inside the run, wall surrounding the pane
    const found: {run: Run; reveal: number; ua: number; side: number; hit: number}[] = [];
    /** per side the surrounding plane nearest the pane, and the share of the ring it covers */
    const nearest: ({reveal: number; ring: number} | undefined)[] = [undefined, undefined];
    for (const r of runs) {
      const dot = r.plane.nx * ax.nx + r.plane.nz * ax.nz;
      if (Math.abs(dot) < cosTol) continue;
      const rtx = -r.plane.nz, rtz = r.plane.nx;
      // pane extent in the run's frame
      let front = -Infinity, ru0 = Infinity, ru1 = -Infinity;
      for (const v of vs) { const p = vtx(v); front = Math.max(front, r.plane.nx * p[0] + r.plane.nz * p[2]); const u = p[0] * rtx + p[2] * rtz; ru0 = Math.min(ru0, u); ru1 = Math.max(ru1, u); }
      const reveal = front - r.plane.d;
      if (reveal < o.revealSearch[0] || reveal > o.revealSearch[1]) continue;
      const ruc = (ru0 + ru1) / 2;
      if (ruc < r.u0 || ruc > r.u1 || yc < r.y0 || yc > r.y1) continue;
      // ring of samples just outside the pane, 0.3 m out
      const m = 0.3; let hit = 0, n = 0;
      for (let k = 0; k <= 8; k++) {
        const fu = ru0 + (ru1 - ru0) * k / 8, fy = y0 + h * k / 8;
        for (const [su, sy] of [[fu, y0 - m], [fu, y1 + m], [ru0 - m, fy], [ru1 + m, fy]] as [number, number][]) { n++; if (runAt(r, su, sy)) hit++; }
      }
      if (hit / n < 0.5) continue;
      // per facing side the OUTERMOST surrounding plane is the facade (the mass behind a reveal also surrounds the pane);
      // between the two sides the nearer one wins (an inner face of a thick wall faces the other way and lies further off)
      const side = dot > 0 ? 0 : 1;
      if (!nearest[side] || Math.abs(reveal) < Math.abs(nearest[side]!.reveal)) nearest[side] = {reveal, ring: hit / n};
      found.push({run: r, reveal, ua: ruc, side, hit});
    }
    const bySide: (typeof found[number] | undefined)[] = [undefined, undefined];
    for (const c of found) if (!found.some(q => q.side !== c.side && isBackOf(c, q)) && !(bySide[c.side] && bySide[c.side]!.reveal <= c.reveal)) bySide[c.side] = c;
    let best = bySide[0] && bySide[1] ? (Math.abs(bySide[0].reveal) <= Math.abs(bySide[1].reveal) ? bySide[0] : bySide[1]) : bySide[0] ?? bySide[1];
    if (o.trimAware && best) {
      const own = best === bySide[0] ? 0 : 1, other = 1 - own;
      if (bySide[other] && setBehindOtherFace(nearest[own]!, nearest[other]!, o.insetBelow)) best = bySide[other];
    }
    if (!best) continue;
    const rtx = -best.run.plane.nz, rtz = best.run.plane.nx;
    let ru0 = Infinity, ru1 = -Infinity, sx = 0, sz = 0;
    for (const v of vs) { const p = vtx(v), u = p[0] * rtx + p[2] * rtz; ru0 = Math.min(ru0, u); ru1 = Math.max(ru1, u); sx += p[0]; sz += p[2]; }
    attachedPanes.push({run: best.run, tris, verts: [...vs], reveal: best.reveal, u0: ru0, u1: ru1, y0, y1, x: sx / vs.size, z: sz / vs.size});
  }
  return {runs, panes: attachedPanes, glassPanes};
}

export function measureWindowGrid(soup: MaterialSoup, options: Partial<WindowGridOptions> = {}): WindowGridReport {
  const o = {...WINDOW_GRID_OPTIONS, trimAware: true, ...options};
  const cosTol = Math.cos(o.normalTolDeg * Math.PI / 180);
  const {panes: attachedPanes, glassPanes} = attachGlassPanes(soup, o);
  const attached = attachedPanes.length;
  const attachedByRun = new Map<Run, (PaneMeasure & {x: number; z: number})[]>();
  for (const a of attachedPanes) {
    const list = attachedByRun.get(a.run) ?? [];
    list.push({u: (a.u0 + a.u1) / 2, y: (a.y0 + a.y1) / 2, w: a.u1 - a.u0, h: a.y1 - a.y0, reveal: a.reveal, x: a.x, z: a.z});
    attachedByRun.set(a.run, list);
  }

  // --- facades: runs of near-coincident planes (two building parts' skins a few cm apart, a wall split by a notch shallower
  //     than `facadeTol`) that overlap or nearly touch along the wall share ONE column grid
  const runList = [...attachedByRun.keys()].sort((a, b) => b.plane.area - a.plane.area);
  const groups: Run[][] = [];
  for (const r of runList) {
    let g = -1;
    for (let k = 0; k < groups.length && g < 0; k++) {
      const lead = groups[k][0], pl = lead.plane;
      if (pl.nx * r.plane.nx + pl.nz * r.plane.nz < cosTol) continue;
      const tx = -pl.nz, tz = pl.nx;
      // r's extent in the leader's frame, via its pane centres (planes are near parallel)
      const ps = attachedByRun.get(r)!;
      const dOff = median(ps.map(p => pl.nx * p.x + pl.nz * p.z - p.reveal)) - pl.d;
      if (Math.abs(dOff) > o.facadeTol) continue;
      const us = ps.map(p => p.x * tx + p.z * tz);
      const lo = Math.min(...us), hi = Math.max(...us);
      if (groups[k].some(q => { const qs = attachedByRun.get(q)!.map(p => p.x * tx + p.z * tz); return lo <= Math.max(...qs) + o.gapSplit + 4 && hi >= Math.min(...qs) - o.gapSplit - 4; })) g = k;
    }
    if (g < 0) { g = groups.length; groups.push([]); }
    groups[g].push(r);
  }
  const out: RunMeasure[] = [];
  for (const rs of groups) {
    const lead = rs[0], tx = -lead.plane.nz, tz = lead.plane.nx;
    const raw = rs.flatMap(r => attachedByRun.get(r)!.map(p => ({...p, u: p.x * tx + p.z * tz})));
    let panes = raw.map(p => ({...p, a0: p.u - p.w / 2, a1: p.u + p.w / 2, b0: p.y - p.h / 2, b1: p.y + p.h / 2}));
    let merged = true;
    while (merged) {
      merged = false;
      outer: for (let i = 0; i < panes.length; i++) for (let j = i + 1; j < panes.length; j++) {
        const p = panes[i], q = panes[j];
        const uGap = Math.max(p.a0, q.a0) - Math.min(p.a1, q.a1), yGap = Math.max(p.b0, q.b0) - Math.min(p.b1, q.b1);
        const yOver = -yGap / Math.min(p.b1 - p.b0, q.b1 - q.b0), uOver = -uGap / Math.min(p.a1 - p.a0, q.a1 - q.a0);
        if ((uGap < o.mergeGap && yOver > 0.5) || (yGap < o.mergeGap && uOver > 0.5)) {
          const a0 = Math.min(p.a0, q.a0), a1 = Math.max(p.a1, q.a1), b0 = Math.min(p.b0, q.b0), b1 = Math.max(p.b1, q.b1);
          panes[i] = {...p, u: (a0 + a1) / 2, y: (b0 + b1) / 2, w: a1 - a0, h: b1 - b0, reveal: Math.max(p.reveal, q.reveal), a0, a1, b0, b1};
          panes.splice(j, 1); merged = true; break outer;
        }
      }
    }
    const pm: PaneMeasure[] = panes.map(({u, y, w, h, reveal}) => ({u, y, w, h, reveal}));
    const dr = runDrift(pm, o);
    out.push({normal: [lead.plane.nx, lead.plane.nz], d: lead.plane.d, planes: rs.length, u0: Math.min(...pm.map(p => p.u - p.w / 2)), u1: Math.max(...pm.map(p => p.u + p.w / 2)),
      y0: Math.min(...rs.map(r => r.y0)), y1: Math.max(...rs.map(r => r.y1)), panes: pm, ...dr,
      revealMedian: median(pm.map(p => p.reveal)), stickers: pm.filter(p => p.reveal >= o.insetBelow).length});
  }
  out.sort((a, b) => b.panes.length - a.panes.length);
  const panesN = out.reduce((s, r) => s + r.panes.length, 0);
  const withDrift = out.filter(r => r.driftFrac !== undefined);
  const dN = withDrift.reduce((s, r) => s + r.panes.length, 0);
  const wmean = (f: (r: RunMeasure) => number | undefined, rs: RunMeasure[]) => {
    let s = 0, n = 0; for (const r of rs) { const v = f(r); if (v === undefined) continue; s += v * r.panes.length; n += r.panes.length; } return n ? s / n : 0;
  };
  const driftFrac = wmean(r => r.driftFrac, withDrift), offGrid = wmean(r => r.offGrid, withDrift);
  const stickerFrac = panesN ? out.reduce((s, r) => s + r.stickers, 0) / panesN : 0;
  return {glassPanes, attached, runs: out, panes: panesN, driftFrac, offGrid, drift: wmean(r => r.drift, withDrift), stackDrift: wmean(r => r.stackDrift, withDrift), driftPanes: dN,
    stickerFrac, revealMedian: median(out.flatMap(r => r.panes.map(p => p.reveal))), score: windowGridScore(offGrid, stickerFrac)};
}

/**
 * Is `c` only the back of the wall `q` a pane is set into? A wall with both facings in one plane shows the pane as recessed from the one
 * and as far proud of the other, and a few millimetres of 16-bit rounding (or a cornice over the front) then made a set-in window read as
 * one standing 0.16 m proud. The planes must coincide (a thin wall has a front and a back apart), the front must surround the pane at
 * least as well, and glass stuck on a wall stands a few centimetres proud, never `DEEP_TIE`, so it cannot hide here.
 */
export function isBackOf(c: {reveal: number; hit: number; run: {plane: {d: number}}}, q: {reveal: number; hit: number; run: {plane: {d: number}}}): boolean {
  return c.reveal >= DEEP_TIE && q.reveal <= -DEEP_TIE && Math.abs(c.run.plane.d + q.run.plane.d) < 0.06 && q.hit >= c.hit;
}
const DEEP_TIE = 0.1;

/** Combined score: half the share of sticker panes, half the share of panes off their column grid (saturating at 50 %:
 *  one column break on a ten-bay wall already flags a fifth of its panes and reads as wrong). */
export function windowGridScore(offGrid: number, stickerFrac: number): number {
  return 0.5 * stickerFrac + 0.5 * Math.min(1, 2 * offGrid);
}
