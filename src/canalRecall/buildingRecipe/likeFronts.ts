/**
 * Undescribed walls drawn like the building's own described fronts (`otherWalls: 'like-fronts'`, 2026-12-22).
 *
 * The triage of every custom model (22 December 2026) found the same fault on most large ordinary buildings: the walls
 * no `walls[]` group lists took the shader's window grid, one small square window per 3 m bay, in the house colour
 * instead of the front's. Next to a front with real windows that reads as a painted cardboard back, and it is often the
 * side street or the canal the rider sees.
 *
 * With `like-fronts` every free unlisted wall takes the facade of the described front it belongs with: the same system,
 * window shape, storey lines, bay pitch and colours, cut into the wall like the front's own. What a photo showed at one
 * place of the front only (entrance, signs, garage doors, features at numbered bays) is not repeated. The front is the
 * nearest one of about the same height (`frontFor`). A wall a neighbour touches, a narrow return and a box
 * on the roof stay plain, but take the front's colour too.
 *
 * A window cut into a wall costs about twenty triangles, and a closed courtyard can hold hundreds. The intent lists the
 * walls no street sees (`courtyardWalls`, written by scripts/building-recipes/courtyard-walls.ts): those keep the painted
 * grid, but in the colour, window size and frame of the front they belong with.
 *
 * It adds `walls[]` entries to a copy of the intent, so the whole large tier (fit, compose, gates) treats these walls as
 * any other group. The authored groups keep their index, so `measured.groups` and `alignWith` still point right.
 */
import type {Panel} from '../blockBuilding/panels.ts';
import type {LargeBuildingIntent, LargeWallIntent} from './intent.ts';
import {WINDOW_GRID_BAY_M, WINDOW_GRID_STOREY_M} from '../look/windowGridGlsl.ts';
import {isPartyPanel} from './otherWalls.ts';
import type {WindowWall} from '../landmarks/wallOpenings.ts';
import {lngLatToRd, NSGI_ALIGNMENT_M} from '../facade/rdNew.ts';

/** Narrower free walls stay plain: a return or a chimney flank has no room for a window. */
export const LIKE_MIN_WIDTH_M = 1.8;
/** Lower free walls (parapets, roof steps) stay plain. */
export const LIKE_MIN_RISE_M = 2.4;
/** A wall this low that starts on a roof belongs to a lift, plant or stair box. */
export const ROOF_BOX_M = 4;
/** A front described with storeys taller than this (a hall, a set-back glass storey) says nothing about its neighbours. */
export const LIKE_MAX_STOREY_M = 6;

/** The facts of one panel that the choice needs. */
export interface FrontPanel { panel: Panel; group: number; surfaces: number[] }
/** What the described group measured on its own main panel. */
export interface FrontMeasure { index: number; pitchM: number; storeyHeightsM: number[] }
/** The painted window of a courtyard wall: width over the grid's bay, height over its storey (windowGridGlsl.ts extras). */
export interface PaintedWindow { w: number; h: number }
/** What `likeFrontsIntent` added: `painted` maps an added group's index to its painted window. */
export interface LikeFronts { intent: LargeBuildingIntent; added: {panel: number; front: number}[]; painted: Map<number, PaintedWindow> }

/**
 * Per-wall features that repeat with the storeys and bays, copied as they are. Everything else (entrance, signage,
 * hoists, loggias, features at numbered bays, house splits) belongs to the photographed place.
 */
const REPEATED = ['system', 'windows', 'stringCourses', 'cornice', 'piers', 'windowGroup', 'storeyShapes', 'glazedStoreys', 'wallMaterial', 'palette', 'windowShape',
  'windowPattern', 'glazing', 'courses', 'arches', 'sills', 'frames', 'deepBars', 'stoneStoreys', 'brickStoreys', 'mansard', 'pilasters', 'spandrels', 'floorBands', 'windowHeads',
  'cladding', 'wallFamily'] as const satisfies readonly (keyof LargeWallIntent)[];

/** A sheet hall with one lit storey: most of the front is stated windowless, so its other walls are as well. */
const mostlyBlank = (w: LargeWallIntent) => (w.blankStoreys?.length ?? 0) * 2 > (w.storeys ?? Infinity);

/** The described front's facade without its one-off features. */
export function repeatedFacade(w: LargeWallIntent): Pick<LargeWallIntent, 'system'> & Partial<LargeWallIntent> {
  const out: Record<string, unknown> = {};
  for (const k of REPEATED) if (w[k] !== undefined) out[k] = structuredClone(w[k]);
  // a shopfront base is a street thing: the copy keeps the window system above it down to the ground
  if (out.system === 'plinth-shopfronts') out.system = 'brick-bay-grid';
  if (mostlyBlank(w)) out.blankStoreys = [...w.blankStoreys!];
  if (w.ribbonStoreys) {
    const all = w.ribbonStoreys.filter(r => !r.bays);
    if (all.length) out.ribbonStoreys = structuredClone(all);
  }
  return out as Pick<LargeWallIntent, 'system'> & Partial<LargeWallIntent>;
}

const ends = (p: Panel) => [p.uMin, p.uMax].map(u => [p.o[0] + p.r[0] * u, p.o[2] + p.r[2] * u]);
function pointToSegment(p: number[], a: number[], b: number[]): number {
  const dx = b[0] - a[0], dz = b[1] - a[1], len = dx * dx + dz * dz;
  const t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / len)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
}
/** Plan distance between two walls (0 when they share a corner). */
export function wallDistance(a: Panel, b: Panel): number {
  const [a0, a1] = ends(a), [b0, b1] = ends(b);
  return Math.min(pointToSegment(a0, b0, b1), pointToSegment(a1, b0, b1), pointToSegment(b0, a0, a1), pointToSegment(b1, a0, a1));
}

/** Metres of plan distance one metre of height difference is worth: a tower's side follows the tower's front, not the low wing beside it. */
const HEIGHT_WEIGHT = 2;

/** The described group a wall (in one or more facets) belongs with: near it and about as tall, or null when no group has windows to repeat. */
export function frontFor(facets: Panel[], listed: FrontPanel[], windowed: ReadonlySet<number>): number | null {
  let best: number | null = null, low = Infinity;
  for (const p of facets) for (const l of listed) {
    if (!windowed.has(l.group)) continue;
    // a narrow facet says little about which front the wall follows
    const cost = wallDistance(p, l.panel) + HEIGHT_WEIGHT * Math.abs(p.vMax - l.panel.vMax) + (p.uMax - p.uMin < LIKE_MIN_WIDTH_M ? 5 : 0);
    if (cost < low - 1e-6 || (Math.abs(cost - low) <= 1e-6 && best !== null && l.group < best)) { low = cost; best = l.group; }
  }
  return best;
}

/** Facets of one wall: linked end to end, turning less than about 35 degrees (`canted`: 50, so a canted bay counts as one wall) and about as tall. */
export function wallChains(panels: FrontPanel[], canted = false): FrontPanel[][] {
  const at = new Map(panels.map(f => [f.panel.index, f])), root = new Map(panels.map(f => [f.panel.index, f.panel.index]));
  const find = (i: number): number => root.get(i) === i ? i : find(root.get(i)!);
  for (const {panel: p} of panels) {
    const q = at.get(p.next)?.panel;
    if (q && p.n[0] * q.n[0] + p.n[2] * q.n[2] > (canted ? 0.64 : 0.82) && Math.abs(p.vMax - q.vMax) < 2.5) root.set(find(q.index), find(p.index));
  }
  const chains = new Map<number, FrontPanel[]>();
  for (const f of panels) { const r = find(f.panel.index); chains.set(r, [...(chains.get(r) ?? []), f]); }
  return [...chains.values()];
}

/**
 * Is this wall one of those read off a photo (`facts.photoWindows`)? It faces the same way (20 degrees), stands within 1.5 m of the
 * photographed wall, is mostly covered by it, and the windows read there span half its face or more. Its own windows follow from the
 * photo, so it takes no copy of a front. Where a tree or a neighbour hid most of the wall, the copy fills the rest.
 */
export function photographed(p: Panel, walls: readonly WindowWall[], anchorRD: readonly number[]): boolean {
  return walls.some(w => {
    const b = w.bearing * Math.PI / 180;
    if (p.n[0] * Math.sin(b) - p.n[2] * Math.cos(b) < 0.94) return false;
    const rd = lngLatToRd(w.at as [number, number]), dx = rd.x - NSGI_ALIGNMENT_M.east - anchorRD[0] - p.o[0], dz = anchorRD[1] - (rd.y - NSGI_ALIGNMENT_M.north) - p.o[2];
    if (Math.abs(dx * p.n[0] + dz * p.n[2]) > 1.5) return false;
    const u = dx * p.r[0] + dz * p.r[2], shared = Math.min(p.uMax, u + w.width / 2) - Math.max(p.uMin, u - w.width / 2);
    const read = w.rows.reduce((sum, r) => sum + ((r.to ?? 1) - (r.from ?? 0)) * (r.h + ((r.storeys ?? 1) - 1) * (r.storey ?? 3)), 0); // metres of height read, over the wall's width
    return shared > 0.5 * (p.uMax - p.uMin) && read > 0.5 * (p.vMax - Math.max(0, p.vMin));
  });
}

/** How a free wall is drawn: its front's windows, the painted grid, or plain in its front's colour. `width`: of the whole bent wall the facet belongs to. */
export type LikeKind = 'windows' | 'painted' | 'plain';
export function likeKind(p: Panel, hidden: boolean, width = p.uMax - p.uMin, minWidth = LIKE_MIN_WIDTH_M): LikeKind {
  const rise = p.vMax - Math.max(0, p.vMin);
  if (isPartyPanel(p) || width < minWidth || rise < LIKE_MIN_RISE_M) return 'plain';
  // a low box high on the roof is a lift or a plant room, not a storey
  if (p.vMin > 6 && rise < ROOF_BOX_M) return 'plain';
  return hidden ? 'painted' : 'windows';
}

/** The front's own window at its real size, as the share of the painted grid's cell it fills. */
export function paintedWindow(w: LargeWallIntent, fit: FrontMeasure): PaintedWindow {
  const shape = w.windowShape ?? {w: w.system === 'brick-bay-grid' ? 0.42 : 0.8, h: 0.6};
  const storey = fit.storeyHeightsM[1] ?? fit.storeyHeightsM[0], clamp = (v: number) => +Math.max(0.2, Math.min(0.85, v)).toFixed(3);
  return {w: clamp(shape.w * fit.pitchM / WINDOW_GRID_BAY_M), h: clamp(shape.h * storey / WINDOW_GRID_STOREY_M)};
}

/**
 * The intent with one extra group per described front whose facade free unlisted walls take, and one more for its
 * courtyard walls. `seen`: a wall whose windows were read off a photo stays plain (`photographed`). `shell`: the 3DBAG shell of a panel, only for pands whose shells number their surfaces from 1 each.
 */
export function likeFrontsIntent(intent: LargeBuildingIntent, panels: FrontPanel[], fits: FrontMeasure[], shell?: (panel: number) => number, seen: (p: Panel) => boolean = () => false): LikeFronts {
  const glazed = intent.walls.flatMap((w, i) => (w.system === 'blank' || w.system === 'glazed-hall' || w.hall) && !w.ribbonStoreys ? [] : [i]);
  const usual = glazed.filter(i => Math.min(...fits[i].storeyHeightsM) <= LIKE_MAX_STOREY_M), // a hall described without any window keeps its other walls plain as well
    windowed = new Set(usual.length ? usual : glazed.length ? glazed : intent.walls.keys()), windowless = !glazed.length;
  const listed = panels.filter(p => p.group >= 0), added: LikeFronts['added'] = [], hidden = new Set(intent.courtyardWalls ?? []);
  const groups = new Map<string, {front: number; kind: LikeKind; shell?: number; members: FrontPanel[]}>();
  const unlisted = panels.filter(p => p.group < 0), hiddenWall = (f: FrontPanel) => f.surfaces.every(s => hidden.has(s));
  for (const chain of wallChains(unlisted, intent.likeFronts?.minWidth !== undefined)) {
    // a wall in several facets is one wall: every facet follows the front that suits the chain best
    const front = frontFor(chain.map(f => f.panel), listed, windowed);
    if (front === null) continue;
    const width = chain.reduce((sum, f) => sum + f.panel.uMax - f.panel.uMin, 0);
    for (const f of chain) {
      const kind = windowless || seen(f.panel) || (hiddenWall(f) && mostlyBlank(intent.walls[front])) ? 'plain' : likeKind(f.panel, hiddenWall(f), width, intent.likeFronts?.minWidth), sh = shell?.(f.panel.index), key = `${front}|${kind}|${sh ?? ''}`;
      if (!groups.has(key)) groups.set(key, {front, kind, ...(sh !== undefined ? {shell: sh} : {}), members: []});
      groups.get(key)!.members.push(f);
      if (kind !== 'plain') added.push({panel: f.panel.index, front});
    }
  }
  const painted: LikeFronts['painted'] = new Map();
  const walls = [...groups.values()].map(({front, kind, shell: sh, members}, k): LargeWallIntent => {
    const w = intent.walls[front], place = {wallSurfaces: [...new Set(members.flatMap(m => m.surfaces))], ...(sh !== undefined ? {shell: sh} : {})};
    if (kind !== 'windows') {
      if (kind === 'painted') painted.set(intent.walls.length + k, paintedWindow(w, fits[front]));
      return {...place, system: 'blank', ground: 'system', alignWith: w.alignWith ?? front, palette: {...w.palette, brick: w.palette?.brick ?? intent.palette.brick, frame: w.palette?.frame ?? intent.palette.frame},
        ...(w.wallMaterial ? {wallMaterial: w.wallMaterial} : {})};
    }
    const widest = members.reduce((a, b) => mainWidth(b.panel) > mainWidth(a.panel) ? b : a), pitch = fits[front].pitchM;
    // a bent wall in narrow facets keeps one bay rhythm along the bend, as an authored `curve` front does
    const bent = !!w.curve || intent.likeFronts?.minWidth !== undefined || members.filter(m => m.panel.uMax - m.panel.uMin < 1.5 * pitch).length >= 3;
    return {...repeatedFacade(w), ...place, ...(bent ? {curve: true} : {}), ground: 'system', alignWith: w.alignWith ?? front, baysPerStorey: Math.max(1, Math.round((widest.panel.uMax - widest.panel.uMin) / pitch))};
  });
  // a copied wall takes a measured front's colour as measured, or the city look would shift one wall of two to its palette
  const m = intent.measured, own = new Set(m?.groups), copied = [...groups.values()].flatMap(({front}, k) => own.has(front) ? [intent.walls.length + k] : []);
  return {intent: {...intent, walls: [...intent.walls, ...walls], otherWalls: 'window-grid', ...(m && copied.length ? {measured: {...m, groups: [...m.groups, ...copied]}} : {})}, added, painted};
}
/** The fit measures a group's pitch on its widest panel that reaches the ground: rank the members the same way. */
const mainWidth = (p: Panel) => (p.vMin < 0.6 ? 1000 : 0) + p.uMax - p.uMin;
