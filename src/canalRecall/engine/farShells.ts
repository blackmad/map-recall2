/**
 * The far tier (lane R2-B, #229; `?farShells=0` off: nothing fetched or drawn). From the air the city used to end
 * where the resident building tiles end (12 z14 tiles desktop, 9 touch): beyond them the own ground's far ring drew
 * land, water and streets out to FAR_MAX_M, and no building. This layer draws the baked SHL1 prisms of every world
 * cell inside the far ring (`farRadiusM` from the own ground, the same FAR_STEP_M steps and FAR_KEEP_M hysteresis as
 * ownGround/farRing.ts), one mesh (one draw) per cell with the facade chunks' own material (one program: the city
 * tone, depth fade, fog and transition fade of the coarse shells, sampled at each layer's mean cell colour), and
 * hides a cell's z14-tile part (the per-vertex `hidden` attribute, as the coarse shells hide a building) while a
 * resident coarse shell draws that tile, so the two never stand in the same place.
 *
 * The world worker fetches, inflates, decodes and extrudes a cell (world/worldCells.ts `world-far`), so the main
 * thread only wraps transferred buffers. Cells arrive nearest first, at most FAR_SHELL_INFLIGHT at a time, and
 * dissolve in over FAR_SHELL_FADE_MS; the resident set is capped by cell count and triangles (farShellBudget).
 */
import { alignedAttribute } from '../rendererShared/alignedAttribute.js';
import { CELL_GRID, cellBounds, parseCellKey } from '../world/cellGrid.js';
export { farPartHidden, nearTileCells, tileBounds } from './farHandover.js';
import { shellOrigin } from '../world/shellMesh.js';
import { drawSpans, type IndexSpan } from '../rendererShared/tiledGeometry.js';
import { LeavingFades, farHandFadeFlag, popFadeFlag } from './popFade.js';
import { computeBoundingSphereFast, fastBoundsFlag } from '../geometryBounds.js';
import { hitchBegin, hitchEnd } from './hitchRecorder.js';
import { uploadCoordinator } from './uploadCoordinator.js';

/** A cell's SW corner in chunk metres (the far meshes' position). */
export function farCellOrigin(key: string): [number, number] { const [i, j] = parseCellKey(key); return shellOrigin(i, j); }

/** `?farShells=0` (or `window.__canalRecallFarShells = false`) turns the far tier off. */
export function farShellsEnabled(search: string = typeof location !== 'undefined' ? location.search : '', w: any = typeof window !== 'undefined' ? window : {}): boolean {
  try { const v = new URLSearchParams(search).get('farShells'); if (v !== null) return !(v === '0' || v === 'off' || v === 'false'); } catch { /* no location */ }
  return w.__canalRecallFarShells !== false;
}

/** The resident budget: cells and triangles (desktop; a touch device holds fewer). Budget rows `farShellCellsMax`, `farShellMBMax`. */
export function farShellBudget(touch: boolean): { cells: number; triangles: number } {
  return touch ? { cells: 48, triangles: 600_000 } : { cells: 160, triangles: 3_000_000 };
}
export const FAR_SHELL_INFLIGHT = 4;
export const FAR_SHELL_FADE_MS = 600;
/** Hysteresis: a cell is dropped once its nearest edge is this much farther than the far radius (farRing.ts FAR_KEEP_M). */
export const FAR_SHELL_KEEP_M = 2000;

/** A decoded, extruded cell (world/worldCells.ts FarCell): positions in decimetres from the cell origin, `parts` each z14 tile's vertex range. */
export type FarCellData = { key: string; positions: Int16Array; layers: Uint8Array; tints: Uint8Array; indices: Uint16Array | Uint32Array; parts: readonly { tile: string; start: number; count: number }[]; gzBytes: number; /** Runs of the index by place (worldCells.ts far). */ spans?: readonly IndexSpan[] };

/** Only the run of each far cell that is on screen is drawn: most of the prisms stand beside or behind the rider. `?farSpans=0` draws the cells whole (same picture). */
export const farSpansFlag = (search = (globalThis as { location?: { search?: string } }).location?.search ?? ''): boolean => !/[?&]farSpans=0/.test(search);

export interface FarShellHost {
  THREE: any;
  /** The facade scene (chunk metres), or null before it exists. */
  scene(): any | null;
  /** The chunk material, and a clone of it with its own `cityFade` (shares the program), or null. */
  material(): any | null;
  fadeMaterial(value: number): any | null;
  /** Whether the far part of cell `cell` in z14 tile `tile` hides (farPartHidden): a drawn baked coarse cell (R4-A #243), or the tile's drawn coarse / detail chunks (R2-B), per cell where the baked tier covers it (R4-K #255). */
  coarseDrawn(tile: string, cell?: string): boolean;
  /** The cell's SW corner in chunk metres (world/shellMesh.ts shellOrigin). */
  origin(key: string): [number, number];
  fetchFar(key: string, signal: AbortSignal): Promise<FarCellData>;
  /** Cells that have far prisms (tiles.json `far`), with their gzip bytes. */
  available(): ReadonlyMap<string, number>;
  repaint(): void;
}

/** Distance from (lng, lat) to a cell's nearest edge, metres (the cell grid's metres per degree). */
export function cellDistanceM(key: string, lng: number, lat: number): number {
  const [i, j] = parseCellKey(key), [w, s, e, n] = cellBounds(i, j), [mx, my] = CELL_GRID.metresPerDegree;
  const dx = Math.max(w - lng, 0, lng - e) * mx, dy = Math.max(s - lat, 0, lat - n) * my;
  return Math.hypot(dx, dy);
}

/**
 * Which cells the far tier wants (nearest first, inside `radiusM`, within the budget by the cells' triangle estimate)
 * and which it keeps (inside `radiusM + keepM`). Pure: `available` is the cell → gzip bytes map, `triangles` a
 * cell's known or estimated triangles.
 */
export function planFarCells(lng: number, lat: number, radiusM: number, available: ReadonlyMap<string, number>, budget: { cells: number; triangles: number }, triangles: (key: string) => number, keepM = FAR_SHELL_KEEP_M): { want: string[]; keep: Set<string> } {
  if (radiusM <= 0) return { want: [], keep: new Set() };
  const near: { key: string; d: number }[] = [];
  for (const key of available.keys()) { const d = cellDistanceM(key, lng, lat); if (d <= radiusM + keepM) near.push({ key, d }); }
  near.sort((a, b) => a.d - b.d || (a.key < b.key ? -1 : 1));
  const want: string[] = [], keep = new Set<string>();
  let tris = 0;
  for (const { key, d } of near) {
    if (want.length >= budget.cells) break;
    const t = triangles(key);
    if (tris + t > budget.triangles && want.length) break;
    tris += t; keep.add(key);
    if (d <= radiusM) want.push(key);
  }
  return { want, keep };
}

/** A part handing over (lane P4 #330): a ghost mesh drawing that part alone, fading out ('out') or in ('in'). */
type HandGhost = { mesh: any; clone: any; start: number; dir: 'in' | 'out' };
type Part = { tile: string; start: number; count: number; hidden: boolean; ghost?: HandGhost };
type Resident = { key: string; mesh: any; parts: Part[]; handFade?: number; triangles: number; bytes: number; gzBytes: number; fade?: { start: number; clone: any; source: any } };

export class FarShells {
  private readonly residents = new Map<string, Resident>();
  private readonly inflight = new Map<string, AbortController>();
  private readonly failed = new Set<string>();
  /** Triangles per cell once seen (the plan's budget estimate before: gzip bytes × TRIS_PER_GZ_BYTE). */
  private readonly knownTriangles = new Map<string, number>();
  private radiusM = 0;
  private at: [number, number] | null = null;
  private planned = '';
  private fetchedBytes = 0;
  private enabled = true;
  private readonly budget: { cells: number; triangles: number };
  /** `?popFade` (lane P2 #325): dropped cells dissolve out instead of vanishing. */
  private readonly leaving: LeavingFades | null = popFadeFlag() ? new LeavingFades() : null;
  /** `?farHandFade` (lane P4 #330): the per-tile hand-over dissolves (HandGhost) instead of toggling in one frame. */
  private readonly handFade = farHandFadeFlag();
  constructor(private readonly host: FarShellHost, options: { touch?: boolean; budget?: { cells: number; triangles: number } } = {}) {
    this.budget = options.budget ?? farShellBudget(!!options.touch);
  }

  /** ~1.1 far triangles per gzip byte of SHL1 (604 staged cells: 5.8 M triangles over 5.5 MB). */
  static readonly TRIS_PER_GZ_BYTE = 1.1;

  setEnabled(on: boolean): void { if (on === this.enabled) return; this.enabled = on; if (!on) this.clear(); }

  /** The rider (or camera anchor) and the own ground's far radius (0: the far ring is off at this view). */
  update(lng: number, lat: number, farRadiusM: number): void {
    if (!this.enabled) return;
    const moved = !this.at || Math.hypot((lng - this.at[0]) * CELL_GRID.metresPerDegree[0], (lat - this.at[1]) * CELL_GRID.metresPerDegree[1]) >= 80;
    if (!moved && farRadiusM === this.radiusM) return;
    this.radiusM = farRadiusM; this.at = [lng, lat];
    const available = this.host.available();
    const { want, keep } = planFarCells(lng, lat, farRadiusM, available, this.budget, key => this.knownTriangles.get(key) ?? (available.get(key) ?? 0) * FarShells.TRIS_PER_GZ_BYTE);
    for (const key of [...this.residents.keys()]) if (!keep.has(key)) this.drop(key);
    for (const [key, c] of [...this.inflight]) if (!keep.has(key)) { c.abort(); this.inflight.delete(key); }
    this.readyQueue = this.readyQueue.filter(d => keep.has(d.key));
    this.planned = want.join(',');
    this.pump(want);
  }

  private queue: string[] = [];
  private readyQueue: FarCellData[] = [];
  /** `?fastBounds` (geometryBounds.ts): the install's bounding sphere from the plain array. */
  private readonly fastBounds = fastBoundsFlag();
  /**
   * A cell that has arrived but waits for upload room (`readyQueue`) is not asked for again: a re-plan in between fetched
   * it twice, the second install replaced the first in `residents`, and the first mesh stood in front of the real houses,
   * never hidden, for the rest of the ride (Nieuwezijds Voorburgwal on a phone, 2026-12-23).
   */
  private pump(want?: string[]): void {
    const waiting = (key: string) => this.readyQueue.some(d => d.key === key);
    if (want) this.queue = want.filter(k => !this.residents.has(k) && !this.failed.has(k) && !waiting(k));
    while (this.inflight.size < FAR_SHELL_INFLIGHT && this.queue.length) {
      const key = this.queue.shift()!;
      if (this.residents.has(key) || this.inflight.has(key) || waiting(key)) continue;
      const controller = new AbortController();
      this.inflight.set(key, controller);
      this.host.fetchFar(key, controller.signal).then(data => {
        if (this.inflight.get(key) !== controller) return;
        this.inflight.delete(key);
        const bytes = data.positions.byteLength + data.layers.byteLength + data.tints.byteLength + data.indices.byteLength;
        if (uploadCoordinator().tryConsume(bytes)) this.install(data);
        else { this.readyQueue.push(data); this.host.repaint(); }
        this.pump();
      }, error => {
        if (this.inflight.get(key) !== controller) return;
        this.inflight.delete(key);
        // An abort (ours, or a worker that died) is retried on the next plan; anything else is not asked again.
        if (!controller.signal.aborted && (error as { name?: string })?.name !== 'AbortError') { this.failed.add(key); console.warn(`far shells ${key}:`, error); }
        if (!controller.signal.aborted) this.at = null;
        this.pump();
      });
    }
  }

  private shared: { size: number; accent: any; uv: any } | null = null;
  /** The white-accent and zero-UV attributes every far mesh shares; a bigger cell grows them and re-binds the residents. */
  private sharedAttributes(n: number): { accent: any; uv: any } {
    if (this.shared && this.shared.size >= n) return this.shared;
    const THREE = this.host.THREE, size = Math.max(n, (this.shared?.size ?? 0) * 2, 65536);
    this.shared = { size, accent: new THREE.BufferAttribute(new Uint8Array(size * 4).fill(255), 4, true), uv: new THREE.BufferAttribute(new Uint8Array(size * 2), 2, true) };
    for (const r of this.residents.values()) { r.mesh.geometry.setAttribute('accent', this.shared.accent); r.mesh.geometry.setAttribute('uv', this.shared.uv); }
    return this.shared;
  }

  /** One far-shell install, as a flight-recorder mark (hitchRecorder.ts) with its bytes. */
  private install(data: FarCellData): void {
    hitchBegin();
    try { this.installNow(data); } finally { hitchEnd('far-install', data.positions.byteLength + data.layers.byteLength + data.tints.byteLength + data.indices.byteLength, data.key); }
  }

  private installNow(data: FarCellData): void {
    const scene = this.host.scene(), material = this.host.material(), THREE = this.host.THREE;
    if (!scene || !material || !data.indices.length) { this.knownTriangles.set(data.key, 0); return; }
    const [ox, oy] = this.host.origin(data.key), n = data.layers.length;
    const g = new THREE.BufferGeometry();
    // Released once uploaded (~1.2 MB a cell; nothing reads them again, a lost context fetches the cell anew: contextLost).
    // `?alignVertices=1`: on 4-byte steps (rendererShared/alignedAttribute.ts).
    g.setAttribute('position', alignedAttribute(THREE, data.positions, 3, false, true));
    g.setAttribute('layer', alignedAttribute(THREE, data.layers, 1, false, true));
    g.setAttribute('tint', alignedAttribute(THREE, data.tints, 4, true, true));
    // The chunk shader's other inputs: white accents, UV 0 (far cells sample each layer's mean: depth fade), drawn.
    // Constant per vertex: one shared pair for every far mesh (uploaded once, grown for a bigger cell).
    const shared = this.sharedAttributes(n);
    g.setAttribute('accent', shared.accent);
    g.setAttribute('uv', shared.uv);
    const hidden = new Uint8Array(n);
    g.setAttribute('hidden', new THREE.BufferAttribute(hidden, 1, false));
    g.setIndex(alignedAttribute(THREE, data.indices, 1, false, true, false));
    computeBoundingSphereFast(THREE, g, this.fastBounds);
    const clone = this.host.fadeMaterial(0);
    const mesh = new THREE.Mesh(g, clone ?? material);
    mesh.name = `far-shells/${data.key}`;
    mesh.position.set(ox, oy, 0);
    mesh.scale.set(0.1, 0.1, 0.1); // decimetres
    mesh.castShadow = false; mesh.receiveShadow = false;
    mesh.userData.farShell = true;
    if (data.spans?.length && farSpansFlag()) drawSpans(THREE, mesh, data.spans);
    const r: Resident = { key: data.key, mesh, parts: data.parts.map(p => ({ ...p, hidden: false })), triangles: data.indices.length / 3, bytes: data.positions.byteLength + data.layers.byteLength + data.tints.byteLength + data.indices.byteLength + n, gzBytes: data.gzBytes, ...(clone ? { fade: { start: performance.now(), clone, source: material } } : {}) };
    this.applyHidden(r, true);
    scene.add(mesh);
    this.knownTriangles.set(data.key, r.triangles);
    this.fetchedBytes += data.gzBytes;
    this.residents.set(data.key, r);
    this.host.repaint();
  }

  /** Hide the parts whose tile a resident coarse shell draws; true when something changed. */
  private applyHidden(r: Resident, force = false): boolean {
    const attribute = r.mesh.geometry.getAttribute('hidden');
    let changed = false, shown = 0;
    for (const p of r.parts) {
      const h = this.host.coarseDrawn(p.tile, r.key);
      if (!h) shown++;
      if (h === p.hidden && !force) continue;
      p.hidden = h; changed = true;
      // A drawn cell (not itself dissolving in) hands the part over through a ghost: the cell's own copy of the part
      // hides now either way, and an 'in' ghost gives it back when its dissolve ends.
      const ghost = !force && this.handFade && r.mesh.parent && !r.fade ? this.startGhost(r, p, h ? 'out' : 'in') : false;
      attribute.array.fill(h || ghost ? 1 : 0, p.start, p.start + p.count);
    }
    r.mesh.visible = shown > 0;
    if (changed) attribute.needsUpdate = true;
    r.handFade = r.parts.reduce((n, p) => n + (p.ghost ? 1 : 0), 0);
    return changed;
  }

  /** A ghost of part `p` of `r` (shares every buffer but `hidden`), fading `dir`; false when no fade clone exists. */
  private startGhost(r: Resident, p: Part, dir: 'in' | 'out', now = performance.now()): boolean {
    this.endGhost(r, p, false);
    const clone = this.host.fadeMaterial(dir === 'out' ? 1 : 0);
    if (!clone) return false;
    const THREE = this.host.THREE, src = r.mesh.geometry, g = new THREE.BufferGeometry();
    for (const name of Object.keys(src.attributes)) if (name !== 'hidden') g.setAttribute(name, src.attributes[name]);
    g.setIndex(src.index);
    const n = src.getAttribute('position').count, hidden = new Uint8Array(n).fill(1);
    hidden.fill(0, p.start, p.start + p.count);
    g.setAttribute('hidden', new THREE.BufferAttribute(hidden, 1, false));
    g.boundingSphere = src.boundingSphere;
    const mesh = new THREE.Mesh(g, clone);
    mesh.name = `${r.mesh.name}/hand`;
    mesh.position.copy(r.mesh.position); mesh.scale.copy(r.mesh.scale);
    mesh.castShadow = false; mesh.receiveShadow = false;
    mesh.userData.farShell = true;
    r.mesh.parent.add(mesh);
    p.ghost = { mesh, clone, start: now, dir };
    return true;
  }

  /** End part `p`'s ghost: an 'in' ghost that ran its course gives the part back to the cell (`complete`). */
  private endGhost(r: Resident, p: Part, complete: boolean): void {
    const gh = p.ghost;
    if (!gh) return;
    delete p.ghost;
    gh.mesh.parent?.remove(gh.mesh);
    // Only the ghost's own `hidden` buffer is freed: detach the shared attributes and index first.
    const g = gh.mesh.geometry;
    for (const name of Object.keys(g.attributes)) if (name !== 'hidden') g.deleteAttribute(name);
    g.setIndex(null); g.boundingSphere = null;
    g.dispose(); gh.clone.dispose?.();
    if (complete && gh.dir === 'in' && !p.hidden) {
      const attribute = r.mesh.geometry.getAttribute('hidden');
      attribute.array.fill(0, p.start, p.start + p.count); attribute.needsUpdate = true;
    }
  }

  /** Advance the hand-over ghosts of `r`; true while any runs. */
  private stepGhosts(r: Resident, now: number, global: number): boolean {
    if (!r.handFade) return false;
    let running = 0;
    for (const p of r.parts) {
      const gh = p.ghost;
      if (!gh) continue;
      const t = (now - gh.start) / FAR_SHELL_FADE_MS;
      if (t < 1) { gh.clone.uniforms.cityFade.value = (gh.dir === 'out' ? 1 - t : t) * global; running++; continue; }
      this.endGhost(r, p, true);
    }
    r.handFade = running;
    return true;
  }

  /** Whether a cell's prisms are installed and done dissolving in (the baked tier may release its mesh there, lane R4-I #253). */
  ready(key: string): boolean { const r = this.residents.get(key); return !!r && !r.fade; }

  /** Per frame: the dissolve and the per-tile hand-over to the resident coarse shells. */
  frame(now = performance.now()): void {
    let repaint = false;
    while (this.readyQueue.length) {
      const next = this.readyQueue[0];
      const bytes = next.positions.byteLength + next.layers.byteLength + next.tints.byteLength + next.indices.byteLength;
      if (!uploadCoordinator().tryConsume(bytes)) { repaint = true; break; }
      this.readyQueue.shift();
      this.install(next);
      repaint = true;
    }
    const material = this.host.material();
    for (const r of this.residents.values()) {
      if (r.fade) {
        const t = (now - r.fade.start) / FAR_SHELL_FADE_MS;
        if (t < 1 && material && r.fade.source === material) { r.fade.clone.uniforms.cityFade.value = t * (material.uniforms?.cityFade?.value ?? 1); repaint = true; }
        else { if (material) r.mesh.material = material; r.fade.clone.dispose?.(); delete r.fade; }
      } else if (material && r.mesh.material !== material) r.mesh.material = material; // a new look's material
      if (this.applyHidden(r)) repaint = true;
      if (this.stepGhosts(r, now, material?.uniforms?.cityFade?.value ?? 1)) repaint = true;
    }
    if (this.leaving?.step(now, material?.uniforms?.cityFade?.value ?? 1)) repaint = true;
    if (repaint) this.host.repaint();
  }

  private drop(key: string, now = false): void {
    const r = this.residents.get(key);
    if (!r) return;
    this.residents.delete(key);
    for (const p of r.parts) this.endGhost(r, p, false);
    const release = () => {
      r.mesh.parent?.remove(r.mesh);
      // Detach the shared pair first: three frees the GL buffers of the attributes a disposed geometry holds.
      r.mesh.geometry.deleteAttribute?.('accent'); r.mesh.geometry.deleteAttribute?.('uv');
      r.mesh.geometry.dispose();
    };
    // A drawn cell dissolves out (from wherever its own arrival dissolve had got to).
    const from = r.fade ? r.fade.clone.uniforms.cityFade.value : 1;
    r.fade?.clone.dispose?.();
    if (!now && this.leaving && r.mesh.visible && from > 0.05 && this.leaving.leave(r.mesh, this.host.fadeMaterial(from), release)) { this.host.repaint(); return; }
    release();
  }

  clear(): void {
    this.leaving?.flush();
    for (const key of [...this.residents.keys()]) this.drop(key, true);
    for (const c of this.inflight.values()) c.abort();
    this.inflight.clear(); this.queue = []; this.readyQueue = [];
    this.at = null; this.radiusM = 0;
  }

  /** The GL context was lost: every mesh goes (its arrays were released after upload) and the next update fetches them again. */
  contextLost(): void { this.clear(); this.shared = null; this.host.repaint(); }

  stats(): { radiusM: number; cells: number; parts: number; partsShown: number; triangles: number; gpuMB: number; fetchedMB: number; pending: number; failed: number; planned: number } {
    let parts = 0, shown = 0, triangles = 0, bytes = 0;
    for (const r of this.residents.values()) { parts += r.parts.length; shown += r.parts.filter(p => !p.hidden).length; triangles += r.triangles; bytes += r.bytes; }
    bytes += (this.shared?.size ?? 0) * 6;
    return { radiusM: this.radiusM, cells: this.residents.size, parts, partsShown: shown, triangles, gpuMB: +(bytes / 1048576).toFixed(1), fetchedMB: +(this.fetchedBytes / 1048576).toFixed(2), pending: this.inflight.size + this.queue.length, failed: this.failed.size, planned: this.planned ? this.planned.split(',').length : 0 };
  }

  /** The z14 tiles whose far part draws now (diagnostics: the aerial probe compares them with the resident coarse tiles). */
  shownTiles(): string[] { const out: string[] = []; for (const r of this.residents.values()) for (const p of r.parts) if (!p.hidden) out.push(p.tile); return out; }

  dispose(): void { this.clear(); }
}
