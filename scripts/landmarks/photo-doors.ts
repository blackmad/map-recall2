/**
 * Doors a street photo shows on a landmark whose builder drew none, or only a strip of glass where the entrance is
 * (David's ride note aab767b6, De Ateliers, "doors look weird"; citywide pass 2026-12-23).
 *
 * `scripts/landmarks/<id>-doors.json` lists them, as `door-from-photo.ts` measured them on the cited panorama. build-manual-landmarks.ts adds
 * them to the finished parts just before the export, so a builder of any age takes them without being rewritten. The wall is cut open for each
 * door (cutOpening) and its leaves stand SET_BACK_M behind the outermost surface there; the block behind them reaches back to the deepest one.
 * seatGroup() keeps the door clear of the windows drawn beside it.
 */
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import {cast} from '../../src/canalRecall/landmarks/wallOpenings';
import type {SignatureModelSpec} from '../../src/canalRecall/landmarks/signaturePlacement';
import {modelFrame, type Part} from './wall-windows';

export type PhotoDoor = {
  /** Middle of the door at the foot of the wall (lng, lat), and the way the wall faces (degrees from north). */
  at: [number, number]; bearing: number;
  photo: string; date?: string; note?: string;
  /** The opening without its frame, in metres; `sill` is how high the doorstep lies above the model's foot. */
  w: number; h: number; sill?: number;
  /** Colour of the leaves, and of the frame round them. */
  leaf: string; frame?: string;
  leaves?: number;
  /** Share of each leaf that is glass, from the top: 0 a closed panelled door, 1 a glass door in a frame. */
  glazed?: number;
  /** Height of the window over the leaves, inside `h`. */
  light?: number;
  /** Half-round head, inside `h`. */
  arch?: boolean;
  /** The leaves fill the arch too: boards up to its top, no glass (a garage gate). */
  boarded?: boolean;
  /** Flat canopy over the door: how far it stands out. */
  canopy?: number;
  /** The doors stand in the middle of the window drawn there, which stays round them (a glazed arch with doors in it). */
  within?: boolean;
  /** Palette colour of the gate the builder drew here, when it is not one of the usual opening colours: the door goes onto it. */
  drawnAs?: string;
  /** Stay where it was measured, whatever is drawn there. */
  exact?: boolean;
  /** Stone steps up to the sill, as wide as the door and its frame (default when the sill lies over 0.12 m). */
  steps?: boolean;
};
type DoorPart = {g: T.BufferGeometry; name: 'door' | 'frame' | 'glass' | 'stone'; hex?: string};
/** How far the leaves stand behind the wall face, and what the frame shows in front of it. */
const SET_BACK_M = 0.24, PORCH_M = 0.25, PROUD_M = 0.04;
const FRAME = 0.13, REACH_M = 6, MAX_DEEP_M = 0.9, EVEN_M = 0.4, SLIDE_M = [0, 0.1, -0.1, 0.2, -0.2, 0.3, -0.3, 0.45, -0.45, 0.6, -0.6, 0.8, -0.8, 1, -1], KY = 110_574;

export const photoDoorsFile = (root: string, id: string) => path.join(root, 'scripts/landmarks', `${id}-doors.json`);

/** One door in its own frame: x along the wall, y up from the sill, z out of the wall. `deep`: how far behind z 0 its block reaches. */
export function doorParts(d: PhotoDoor, deep: number): DoorPart[] {
  const out: DoorPart[] = [], back = SET_BACK_M, {w, h} = d, frame = d.frame ?? '#e6e2d6', light = d.arch ? w / 2 : d.light ?? 0, leafH = h - light, n = d.leaves ?? (w > 1.25 ? Math.max(2, Math.round(w / 0.95)) : 1), glazed = d.glazed ?? 0;
  const put = (g: T.BufferGeometry, name: DoorPart['name'], hex?: string) => out.push({g: g.index ? g.toNonIndexed() : g, name, hex});
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, name: DoorPart['name'], hex?: string) => put(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), name, hex);
  const round = (r: number, z0: number, z1: number, name: DoorPart['name'], hex?: string, inner = 0) => {
    const s = new T.Shape(); s.moveTo(-r, 0); if (inner) { s.lineTo(-r, 0); s.absarc(0, 0, r, Math.PI, 0, true); s.lineTo(inner, 0); s.absarc(0, 0, inner, 0, Math.PI, false); } else { s.absarc(0, 0, r, Math.PI, 0, true); } s.closePath();
    put(new T.ExtrudeGeometry(s, {depth: z1 - z0, bevelEnabled: false, curveSegments: 8}).translate(0, leafH, z0), name, hex);
  };
  // block behind, then jambs and head standing out of it
  if (d.arch) { box(-w / 2 - FRAME, w / 2 + FRAME, 0, leafH, -deep, -back, 'frame', frame); box(-w / 2, w / 2, 0, leafH, -back, 0.02 - back, 'frame', frame); round(w / 2 + FRAME, -deep, -back, 'frame', frame); round(w / 2, -back, 0.02 - back, 'frame', frame); round(w / 2 + FRAME, 0.02 - back, PROUD_M, 'frame', frame, w / 2); }
  else { box(-w / 2 - FRAME, w / 2 + FRAME, 0, h + FRAME, -deep, -back, 'frame', frame); box(-w / 2, w / 2, 0, h, -back, 0.02 - back, 'frame', frame); box(-w / 2 - FRAME, w / 2 + FRAME, h, h + FRAME, 0.02 - back, PROUD_M, 'frame', frame); }
  for (const s of [-1, 1]) box(s * (w / 2 + FRAME / 2) - FRAME / 2, s * (w / 2 + FRAME / 2) + FRAME / 2, 0, d.arch ? leafH : h, 0.02 - back, PROUD_M, 'frame', frame);
  // window over the leaves
  if (d.arch) d.boarded ? round(w / 2, 0.02 - back, 0.055 - back, 'door', d.leaf) : round(w / 2, 0.02 - back, 0.055 - back, 'glass'); else if (light) box(-w / 2, w / 2, leafH, h, 0.02 - back, 0.055 - back, 'glass');
  if (light && !d.boarded) { box(-w / 2, w / 2, leafH - 0.05, leafH + 0.05, 0.02 - back, 0.12 - back, 'frame', frame); for (let k = 1; k < n; k++) box(-w / 2 + k * w / n - 0.025, -w / 2 + k * w / n + 0.025, leafH, leafH + light * (d.arch ? 0.85 : 1), 0.02 - back, 0.09 - back, 'frame', frame); }
  // the leaves: stiles and rails round raised panels or panes, a handle at the meeting side
  const top = leafH - (light ? 0.05 : 0), lw = w / n;
  for (let k = 0; k < n; k++) {
    const a = -w / 2 + k * lw + 0.012, e = a + lw - 0.024, r = Math.min(0.13, lw * 0.17), split = glazed >= 0.95 ? 0.02 + r : top - glazed * (top - 0.1);
    box(a, e, 0.02, top - 0.012, 0.02 - back, 0.055 - back, 'door', d.leaf);
    if (glazed > 0.05) { box(a + r, e - r, split + (glazed >= 0.95 ? 0 : r / 2), top - r, 0.03 - back, 0.09 - back, 'glass'); if (glazed > 0.5 && glazed < 0.95) box(a + r, e - r, (split + top) / 2 - 0.02, (split + top) / 2 + 0.02, 0.09 - back, 0.115 - back, 'door', d.leaf); }
    if (glazed < 0.95) { const y1 = glazed > 0.05 ? split - r / 2 : top - r, mid = glazed > 0.05 ? 0 : 0.95; for (const [p, q] of mid ? [[0.2, mid - r / 2], [mid + r / 2, y1]] : [[0.2, y1]]) if (q - p > 0.15) box(a + r, e - r, p, q, 0.03 - back, 0.085 - back, 'door', d.leaf); }
    const at = n === 1 || k % 2 ? a + 0.07 : e - 0.07; box(at - 0.018, at + 0.018, 0.95, 1.2, 0.055 - back, 0.125 - back, 'frame', '#b9b6ab');
  }
  box(-w / 2 - FRAME, w / 2 + FRAME, -0.06, 0.07, 0.01 - back, PROUD_M - 0.01, 'stone', '#8f8c85'); // doorstep, over the strip of wall left under the opening
  if (d.canopy) box(-w / 2 - 0.35, w / 2 + 0.35, h + FRAME + 0.02, h + FRAME + 0.2, -Math.min(deep, 0.1), d.canopy, 'frame', frame);
  const sill = d.sill ?? 0; if (sill > 0.12 && d.steps !== false) { const m = Math.max(1, Math.round(sill / 0.18)); for (let i = 0; i < m; i++) box(-w / 2 - FRAME - 0.08, w / 2 + FRAME + 0.08, -sill, -sill * i / m, 0.02, 0.38 + i * 0.27, 'stone', '#8f8c85'); }
  return out;
}

/** The room a door takes out of the wall (`over`: how far things stand out in front of it), as planes `n·p <= d` in the door's own frame; a little inside its frame, which covers the cut. */
export function openingPlanes(d: PhotoDoor, over = 0): [number, number, number, number][] {
  const x = d.w / 2 + FRAME - 0.012, planes: [number, number, number, number][] = [[1, 0, 0, x], [-1, 0, 0, x], [0, -1, 0, -0.06], [0, 0, 1, over + 0.25], [0, 0, -1, SET_BACK_M - 0.01]];
  if (!d.arch) return [...planes, [0, 1, 0, d.h + FRAME - 0.012]];
  const N = 8, spring = d.h - d.w / 2;
  for (let i = 0; i < N; i++) { const t = (i + 0.5) / N * Math.PI, c = Math.cos(t), s = Math.sin(t); planes.push([c, s, 0, x * Math.cos(Math.PI / 2 / N) + s * spring]); }
  return planes;
}

/** `g` without what lies inside the planes; `toDoor` takes a point of `g` into the door's frame. Null when nothing was inside. */
export function cutOpening(g: T.BufferGeometry, toDoor: T.Matrix4, planes: [number, number, number, number][]): T.BufferGeometry | null {
  const src = g.index ? g.toNonIndexed() : g, names = Object.keys(src.attributes), sizes = names.map(n => src.attributes[n].itemSize), pos = src.getAttribute('position'), v = new T.Vector3(), data: number[] = [];
  let cut = false;
  type Corner = {p: number[]; a: number[]};
  const corner = (i: number): Corner => { v.fromBufferAttribute(pos, i).applyMatrix4(toDoor); return {p: v.toArray(), a: names.flatMap((n, k) => Array.from({length: sizes[k]}, (_, j) => src.attributes[n].array[i * sizes[k] + j]))}; };
  const dist = (c: Corner, [x, y, z, d]: number[]) => c.p[0] * x + c.p[1] * y + c.p[2] * z - d;
  const mix = (a: Corner, b: Corner, t: number): Corner => ({p: a.p.map((q, i) => q + (b.p[i] - q) * t), a: a.a.map((q, i) => q + (b.a[i] - q) * t)});
  const side = (poly: Corner[], plane: number[], inside: boolean) => { const out: Corner[] = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], s = inside ? 1 : -1, da = s * dist(a, plane), db = s * dist(b, plane); if (da <= 0) out.push(a); if (da < 0 && db > 0 || da > 0 && db < 0) out.push(mix(a, b, da / (da - db))); }); return out; };
  const area = (q: Corner[]) => { const n = new T.Vector3(); for (let i = 1; i + 1 < q.length; i++) n.add(new T.Vector3(...q[i].p).sub(v.fromArray(q[0].p)).cross(new T.Vector3(...q[i + 1].p).sub(v.fromArray(q[0].p)))); return n.length() / 2; };
  const add = (q: Corner[]) => { for (let i = 1; i + 1 < q.length; i++) if (area([q[0], q[i], q[i + 1]]) > 1e-6) data.push(...q[0].a, ...q[i].a, ...q[i + 1].a); };
  for (let i = 0; i < pos.count; i += 3) {
    const tri = [corner(i), corner(i + 1), corner(i + 2)];
    if (planes.some(p => tri.every(c => dist(c, p) >= -1e-4))) { data.push(...tri.flatMap(c => c.a)); continue; }
    let rest = tri; const kept: Corner[][] = [];
    for (const p of planes) { const away = side(rest, p, false); if (away.length > 2) kept.push(away); rest = side(rest, p, true); if (rest.length < 3) break; }
    if (rest.length < 3 || area(rest) < 1e-5) { data.push(...tri.flatMap(c => c.a)); continue; }
    cut = true; kept.forEach(add);
  }
  if (!cut) return null;
  const step = sizes.reduce((a, b) => a + b, 0), out = new T.BufferGeometry(); let at = 0;
  for (const [k, n] of names.entries()) { const from = at, arr: number[] = []; for (let i = 0; i < data.length; i += step) for (let j = 0; j < sizes[k]; j++) arr.push(data[i + from + j]); out.setAttribute(n, new T.Float32BufferAttribute(arr, sizes[k])); at += sizes[k]; }
  return out;
}

type Run = {u0: number; u1: number; low: number; top: number; /** No glass in it: a leaf the builder drew. */ solid?: boolean};
const STEP_M = 0.06, LOOK_M = 5, OPENING = new Set(['glass', 'glassShop', 'dark', 'door']);

/**
 * Where a group of doors goes among the openings the builder drew on that wall, as a shift along it. A model's windows are often laid out by rule,
 * so a door measured to 0.6 m can land half across one, which looks worse than no door. In order: onto the opening that was meant as this
 * door; where it was measured, if that is wall; the nearest free wall; the near end of a wide window, which then stands beside the door; and else
 * the middle of the window, which is walled up round the door (`fill`). Openings over GLASS_WALL_M are glass fronts: a door stands anywhere in them.
 */
export function seatGroup(g0: number, g1: number, runs: Run[], taken: [number, number][], within = false): {shift: number; fill?: Run} | null {
  const GLASS_WALL_M = 4.6, w = g1 - g0, mid = (g0 + g1) / 2, hits = (s: number, r: {u0: number; u1: number}) => g0 + s < r.u1 - 0.02 && g1 + s > r.u0 + 0.02, free = (s: number) => !taken.some(([u0, u1]) => hits(s, {u0, u1}));
  const near = (r: Run) => Math.abs((r.u0 + r.u1) / 2 - mid), width = (r: Run) => r.u1 - r.u0, to = (r: Run) => (r.u0 + r.u1) / 2 - mid;
  const meant = runs.filter(r => r.low < 0.45 && width(r) > 0.6 && width(r) < w + 0.5 && near(r) < (r.solid ? 2.4 : 1.4) && free(to(r))).sort((a, b) => +!!b.solid - +!!a.solid || near(a) - near(b))[0];
  if (meant) return {shift: to(meant), ...(width(meant) > w + 0.04 ? {fill: meant} : {})};
  const walls = runs.filter(r => width(r) < GLASS_WALL_M), over = (s: number) => walls.filter(r => hits(s, r));
  if (!over(0).length && free(0)) return {shift: 0};
  if (within) { const r = over(0).sort((a, b) => near(a) - near(b))[0]; if (r && free(to(r))) return {shift: to(r)}; }
  for (let s = 0.05; s <= 1.15; s += 0.05) for (const t of [s, -s]) if (!over(t).length && free(t)) return {shift: t};
  const r = over(0).sort((a, b) => near(a) - near(b))[0]; if (!r) return null;
  if (width(r) - w >= 0.8) for (const t of [r.u0 - 0.06 - g0, r.u1 + 0.06 - g1].sort((a, b) => Math.abs(a) - Math.abs(b))) if (Math.abs(t) < 2 && free(t) && over(t).length === 1) return {shift: t};
  return free(to(r)) ? {shift: to(r), fill: r} : null;
}

/** Adds a model's photographed doors to its parts; null when it has none. */
export function addPhotoDoors<C extends string>(root: string, spec: SignatureModelSpec, parts: Part<C>[]): {placed: number; skipped: string[]; /** Foot and outward direction of each door in the model's own frame, `[x, y, z, dx, dz, row]`. */ at: number[][]} | null {
  const file = photoDoorsFile(root, spec.id);
  if (!fs.existsSync(file)) return null;
  const {doors} = JSON.parse(fs.readFileSync(file, 'utf8')) as {doors: PhotoDoor[]}, {tris, colours, toLocal, anchor, k, c} = modelFrame(spec, parts), kx = 111_320 * Math.cos(anchor[1] * Math.PI / 180), skipped: string[] = [], at: number[][] = [];
  const east = (d: PhotoDoor) => (d.at[0] - anchor[0]) * kx, south = (d: PhotoDoor) => (anchor[1] - d.at[1]) * KY, half = (d: PhotoDoor) => d.w / 2 + FRAME;
  // doors side by side on one wall move together
  const groups: {rows: number[]; lead: PhotoDoor}[] = [];
  const along = (lead: PhotoDoor, d: PhotoDoor) => { const b = lead.bearing * Math.PI / 180, de = east(d) - east(lead), ds = south(d) - south(lead); return {u: -de * Math.cos(b) - ds * Math.sin(b), off: de * Math.sin(b) - ds * Math.cos(b)}; };
  for (const [i, d] of doors.entries()) {
    const g = groups.find(({rows, lead}) => Math.abs((lead.bearing - d.bearing + 540) % 360 - 180) < 6 && Math.abs(along(lead, d).off) < 0.6 && rows.some(r => Math.abs(along(lead, d).u - along(lead, doors[r]).u) - half(d) - half(doors[r]) < 0.5));
    if (g) g.rows.push(i); else groups.push({rows: [i], lead: d});
  }
  const takenAt: {out: T.Vector3; a: T.Vector3; b: T.Vector3}[] = [];
  let placed = 0;
  for (const {rows, lead} of groups) {
    const b = lead.bearing * Math.PI / 180, [cx, cz] = toLocal(east(lead), south(lead)), vec = (e: number, s: number) => { const [x, z] = toLocal(e, s); return new T.Vector3(x, 0, z).normalize(); };
    const out = vec(Math.sin(b), -Math.cos(b)), right = vec(-Math.cos(b), -Math.sin(b)), inward = out.clone().negate(), origin = new T.Vector3(cx + c[0], c[1], cz + c[2]);
    const from = (u: number, y: number) => origin.clone().addScaledVector(right, u / k).addScaledVector(out, REACH_M / k).setY(c[1] + y / k), hit = (u: number, y: number) => cast(tris, colours, from(u, y), inward, 2 * REACH_M / k);
    // doors of the group in order, never overlapping
    const list = rows.map(i => ({i, d: doors[i], u: along(lead, doors[i]).u})).sort((x, y) => x.u - y.u);
    for (let n = 1; n < list.length; n++) list[n].u = Math.max(list[n].u, list[n - 1].u + half(list[n - 1].d) + half(list[n].d) - FRAME);
    const g0 = list[0].u - half(list[0].d), last = list[list.length - 1], g1 = last.u + half(last.d), sill = lead.sill ?? 0;
    // the openings drawn on this wall, column by column
    const plane = (hit((g0 + g1) / 2, 1) ?? hit(0, 1))?.d, runs: Run[] = [];
    if (plane === undefined) { skipped.push(...list.map(x => `${x.i}: past the edge of the wall`)); continue; }
    for (let u = g0 - LOOK_M; u <= g1 + LOOK_M; u += STEP_M) {
      let low = Infinity, top = -Infinity, solid = true; for (const y of [0.3, 0.7, 1.1, 1.5, 1.9, 2.3, 2.8]) { const h = hit(u, sill + y); if (h && Math.abs(h.d - plane) * k < 0.8 && (OPENING.has(h.colour) || h.colour === lead.drawnAs)) { low = Math.min(low, y); top = Math.max(top, y); if (h.colour.startsWith('glass')) solid = false; } }
      if (top < 0) continue;
      const r = runs[runs.length - 1]; if (r && u - r.u1 < 0.22) { r.u1 = u; r.low = Math.min(r.low, low); r.top = Math.max(r.top, top); r.solid &&= solid; } else runs.push({u0: u, u1: u, low, top, solid});
    }
    for (const r of runs) { r.u0 -= 0.1; r.u1 += 0.1; }
    const taken = takenAt.filter(t => t.out.dot(out) > 0.99 && Math.abs(t.a.clone().sub(origin).dot(out) * k) < 1.5).map(t => [t.a, t.b].map(p => p.clone().sub(origin).dot(right) * k).sort((x, y) => x - y) as [number, number]);
    // the surface a door stands in: the outermost one, or in a porch or under a jutting lintel the one most of it stands against
    const even = (shift: number) => { let near = Infinity, far = -Infinity; const all: number[] = []; for (const x of list) for (let n = 0, m = Math.ceil(half(x.d) * 2 / 0.16); n <= m; n++) for (const v of [0.03, 0.09, 0.16, 0.35, 0.65, 0.95, 1.04]) { const e = (n / m * 2 - 1) * (half(x.d) + 0.03), h = hit(x.u + shift + e, (x.d.sill ?? 0) + v * x.d.h); if (!h) return null; near = Math.min(near, h.d); far = Math.max(far, h.d); all.push(h.d); } all.sort((p, q) => p - q); const out = far - near; if (out * k > PORCH_M) near = all[all.length >> 1]; return {near, deep: (far - near) * k, over: (near - all[0]) * k, uneven: out * k}; };
    const blocked = (at0: number) => runs.some(r => r.u1 - r.u0 < 4.6 && g0 + at0 < r.u1 - 0.02 && g1 + at0 > r.u0 + 0.02);
    const seat = lead.exact ? {shift: 0, fill: undefined} : seatGroup(g0, g1, runs, taken, lead.within); let shift = seat?.shift ?? 0, place = seat && even(shift);
    // a corner or a pier under the door: along to the even wall beside it
    if (!lead.exact && (!place || place.uneven > EVEN_M)) for (const s of [...SLIDE_M].sort((x, y) => Number(blocked(shift + x)) - Number(blocked(shift + y)))) { const t = even(shift + s); if (t && t.uneven <= EVEN_M && !taken.some(([p, q]) => g0 + shift + s < q && g1 + shift + s > p)) { place = t; shift += s; break; } }
    if (!seat || !place || place.uneven > MAX_DEEP_M) { skipped.push(...list.map(x => `${x.i}: ${!seat ? 'no room among the openings' : !place ? 'past the edge of the wall' : `the wall steps ${place.uneven.toFixed(1)} m behind it`}`)); continue; }
    if (seat.fill) wallUp(seat.fill);
    for (const x of list) {
      const foot = from(x.u + shift, x.d.sill ?? 0).addScaledVector(inward, place.near - 0.02 / k), m = new T.Matrix4().makeBasis(right.clone().multiplyScalar(1 / k), new T.Vector3(0, 1 / k, 0), out.clone().multiplyScalar(1 / k)).setPosition(foot), flip = m.determinant() < 0;
      const toDoor = m.clone().invert(), planes = openingPlanes(x.d, place.over); for (const p of parts) if (!p.named) p.g = cutOpening(p.g, toDoor, planes) ?? p.g;
      for (const p of doorParts(x.d, Math.max(place.deep, SET_BACK_M) + 0.05)) { seatPart(p.g, m, flip); parts.push(p.hex ? {g: p.g, c: 'dark' as C, hex: p.hex, named: p.name} : {g: p.g, c: p.name as C}); }
      placed++; at.push([foot.x, foot.y, foot.z, out.x, out.z, x.i].map(v => +v.toFixed(2)));
    }
    for (let n = parts.length - 1; n >= 0; n--) if (!parts[n].g.getAttribute('position')?.count) parts.splice(n, 1);
    takenAt.push({out, a: from(g0 + shift, 0).addScaledVector(inward, place.near), b: from(g1 + shift, 0).addScaledVector(inward, place.near)});

    /** Takes the glass, bars and frame of one window off the wall, and closes the hole with the wall beside it. */
    function wallUp(r: Run) {
      const beside = [r.u0 - 0.25, r.u1 + 0.25].flatMap(u => [1, 1.6].map(y => hit(u, sill + y))).find(h => h && !OPENING.has(h.colour)); if (!beside) return;
      let y1 = sill + r.top; while (y1 < sill + 4.5 && [0.3, 0.5, 0.7].some(t => { const h = hit(r.u0 + (r.u1 - r.u0) * t, y1); return h && (OPENING.has(h.colour) || h.colour === lead.drawnAs); })) y1 += 0.1;
      const y0 = sill + (r.low > 0.31 ? Math.max(0, r.low - 0.45) : 0), wall = parts.find(p => !p.hex && p.c === beside.colour), lo = r.u0 - 0.12, hi = r.u1 + 0.12, v = new T.Vector3();
      for (const p of parts) {
        if (p.hex && !p.named || p.c === beside.colour) continue;
        const g = p.g.index ? p.g.toNonIndexed() : p.g, a = g.getAttribute('position'), keep: number[] = [];
        for (let t = 0; t < a.count; t += 3) { let inside = true; for (let j = 0; j < 3 && inside; j++) { v.fromBufferAttribute(a, t + j).sub(origin); const u = v.dot(right) * k, y = v.y * k, z = (REACH_M / k - v.dot(out) - beside.d) * k; inside = u > lo && u < hi && y > y0 - 0.15 && y < y1 + 0.2 && Math.abs(z) < 0.6; } if (!inside) keep.push(t, t + 1, t + 2); }
        if (keep.length === a.count) continue;
        const n = new T.BufferGeometry(); for (const [name, at2] of Object.entries(g.attributes)) n.setAttribute(name, new T.Float32BufferAttribute(keep.flatMap(q => Array.from({length: at2.itemSize}, (_, w) => at2.array[q * at2.itemSize + w])), at2.itemSize)); p.g = n;
      }
      for (let n = parts.length - 1; n >= 0; n--) if (!parts[n].g.getAttribute('position')?.count) parts.splice(n, 1);
      const now = modelFrame(spec, parts), left = cast(now.tris, now.colours, from((r.u0 + r.u1) / 2, (y0 + y1) / 2), inward, 2 * REACH_M / k); if (left && Math.abs(left.d - beside.d) * k < 0.05 || !wall) return;
      const deep = left ? Math.min(0.5, Math.max(0.1, (left.d - beside.d) * k + 0.04)) : 0.4, box = new T.BoxGeometry(r.u1 - r.u0 + 0.1, y1 - y0 + 0.1, deep).translate((r.u0 + r.u1) / 2, (y0 + y1) / 2, -deep / 2 + 0.004).toNonIndexed(), m = new T.Matrix4().makeBasis(right.clone().multiplyScalar(1 / k), new T.Vector3(0, 1 / k, 0), out.clone().multiplyScalar(1 / k)).setPosition(from(0, 0).addScaledVector(inward, beside.d));
      seatPart(box, m, m.determinant() < 0); parts.push({g: box, c: wall.c});
    }
  }
  return {placed, skipped, at};
}

function seatPart(g: T.BufferGeometry, m: T.Matrix4, flip: boolean) {
  g.applyMatrix4(m);
  if (flip) { const a = g.getAttribute('position').array as Float32Array; for (let v = 0; v < a.length; v += 9) for (let j = 0; j < 3; j++) { const t = a[v + 3 + j]; a[v + 3 + j] = a[v + 6 + j]; a[v + 6 + j] = t; } }
  g.computeVertexNormals(); g.deleteAttribute('uv');
}
