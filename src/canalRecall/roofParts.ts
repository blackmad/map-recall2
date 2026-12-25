/**
 * Buildings with more than one height.
 *
 * A pand is published with one height (3DBAG's 70th roof percentile), so a
 * block with a tall corner drew flat at the height of its long wing
 * (Daguerrestraat, NL.IMBAG.Pand.0363100012067441: 25.3 m over 250 m2, drawn
 * at 16.6 m), and a school with a gym drew the gym as high as the classrooms.
 *
 * 3DBAG's LoD1.3 cuts a roof wherever it steps by 3 m or more. This module
 * turns those faces into a few pieces that tile the published footprint: the
 * MAIN piece holds the most volume and keeps the pand's look and roof, every other piece
 * stands from the ground to its own top. They travel as one packed property (`roofParts`) on the pand's
 * tile feature, which stays whole: everything that looks a pand up by id or
 * outline (covers, shops, addresses, picking) sees the building it always saw.
 * Only the mesher takes it apart (threeBuildingFeatures.ts withRoofParts).
 *
 * The city's towers on podiums (towerPodium.ts, a `tower:` feature) are older
 * and stay as they are.
 */
import polygonClipping, { type MultiPolygon } from 'polygon-clipping';

/** Millionths of a degree, the tiles' own grid; [lng, lat]. */
type Unit = [number, number];
/** A piece in tile coordinates. The first is the main piece; `heightM` null is the pand's published height. */
export type RoofPiece = { heightM: number | null; polygons: number[][][][] };
/** One LoD1.3 roof face in WGS84, its flat top above the pand's ground. */
export type RoofFaceLngLat = { polygon: number[][][]; topM: number };

/** Two roofs closer than this are one height (LoD1.3 itself merges steps under 3 m). */
export const ROOF_STEP_M = 3;
/** A piece smaller than this is a lift house, a plant room or a porch: it stays in the main piece. */
export const PIECE_MIN_M2 = 30;
/** Twice the area over the perimeter: a thinner piece is an edge strip, not a wing. */
export const PIECE_MIN_WIDTH_M = 1.5;
/** Lower than this 3DBAG measured paving or planting, not a roof; it stays in the main piece. */
export const PIECE_MIN_HEIGHT_M = 1;
/** Smaller or thinner than this is rounding between two walls, not ground the cut left over. */
const CRUMB_MIN_M2 = 0.05, CRUMB_MIN_WIDTH_M = 0.05;
/** A main piece this close to the published height keeps it. */
export const MAIN_HEIGHT_M = 1.5;
/** A corner this close to a wall is on it. */
const SNAP_M = 0.15;
/** 3DBAG's walls run up to this far from the published outline in places; such a corner is the outline's. */
const SKIN_M = 0.6;
/** The pieces must add up to the outline within this share, or the pand keeps one height. */
const AREA_SLACK = 0.02;
const LAT_M = 111_320 * 1e-6;
const lngM = (lat: number): number => LAT_M * Math.cos(lat * Math.PI / 180);

const unit = (p: readonly number[]): Unit => [Math.round(p[0] * 1e6), Math.round(p[1] * 1e6)];
const openRing = <T extends readonly number[]>(ring: readonly T[]): T[] => {
  const a = ring[0], b = ring[ring.length - 1];
  return ring.length > 1 && a[0] === b[0] && a[1] === b[1] ? ring.slice(0, -1) : [...ring];
};

type Plane = { kx: number; ky: number };
const areaOf = (ring: readonly Unit[], m: Plane): number => {
  let s = 0;
  const [ox, oy] = ring[0];
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) s += (ring[j][0] - ox) * (ring[i][1] - oy) - (ring[i][0] - ox) * (ring[j][1] - oy);
  return Math.abs(s) / 2 * m.kx * m.ky;
};
const perimeterOf = (ring: readonly Unit[], m: Plane): number =>
  ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + Math.hypot((q[0] - p[0]) * m.kx, (q[1] - p[1]) * m.ky); }, 0);
const polygonArea = (rings: readonly Unit[][], m: Plane): number => rings.reduce((s, r, i) => s + (i ? -1 : 1) * areaOf(openRing(r), m), 0);
const widthOf = (rings: readonly Unit[][], m: Plane): number => 2 * polygonArea(rings, m) / rings.reduce((s, r) => s + perimeterOf(openRing(r), m), 0);

const wallsOf = (polygons: readonly Unit[][][], m: Plane): number => polygons.flat().reduce((s, r) => s + perimeterOf(openRing(r), m), 0);

/** The walls into and out of `b` run back along each other, less than `NEEDLE_M` apart: a sliver, not a corner. */
const NEEDLE_M = 0.6, NEEDLE_COS = 0.95;
function isNeedle(a: Unit, b: Unit, c: Unit, m: Plane, needleM = NEEDLE_M): boolean {
  const ax = (a[0] - b[0]) * m.kx, ay = (a[1] - b[1]) * m.ky, cx = (c[0] - b[0]) * m.kx, cy = (c[1] - b[1]) * m.ky;
  const la = Math.hypot(ax, ay), lc = Math.hypot(cx, cy);
  return !la || !lc || (ax * cx + ay * cy > NEEDLE_COS * la * lc && Math.abs(ax * cy - ay * cx) / Math.max(la, lc) < needleM);
}

/** A ring on the grid without repeated points, and without needles (a wall that runs out and straight back). */
function cleanRing(raw: readonly Unit[], m: Plane, needleM = NEEDLE_M): Unit[] {
  let ring = openRing(raw).filter((p, i, a) => { const q = a[(i + a.length - 1) % a.length]; return p[0] !== q[0] || p[1] !== q[1]; });
  for (let i = 0; i < ring.length && ring.length > 3;) if (isNeedle(ring[(i + ring.length - 1) % ring.length], ring[i], ring[(i + 1) % ring.length], m, needleM)) { ring = ring.filter((_, n) => n !== i); i = 0; } else i++;
  return ring;
}

/** A clipping result on the grid, without crumbs. */
const onGrid = (polygons: MultiPolygon, m: Plane, minM2 = 1, needleM = NEEDLE_M): Unit[][][] => polygons
  .map(polygon => polygon.map(ring => cleanRing(ring.map(([x, y]) => [Math.round(x), Math.round(y)] as Unit), m, needleM)))
  .filter(rings => rings[0].length >= 3 && areaOf(rings[0], m) >= minM2)
  .map(rings => rings.filter((ring, k) => k === 0 || (ring.length >= 3 && areaOf(ring, m) >= 1)));

/** Give every polygon the corners the others have on its edges, so a shared wall is the same edges on both sides. */
function shareCorners(pieces: Unit[][][][], m: Plane): Unit[][][][] {
  const corners = [...new Map(pieces.flat(2).flat().map(p => [`${p[0]},${p[1]}`, p])).values()];
  return pieces.map(polygons => polygons.map(rings => rings.map(ring => ring.flatMap((a, i) => {
    const b = ring[(i + 1) % ring.length], dx = (b[0] - a[0]) * m.kx, dy = (b[1] - a[1]) * m.ky, len = Math.hypot(dx, dy);
    const on = corners.map(p => ({ p, x: (p[0] - a[0]) * m.kx, y: (p[1] - a[1]) * m.ky }))
      .map(c => ({ p: c.p, t: (c.x * dx + c.y * dy) / len, d: Math.abs(c.x * dy - c.y * dx) / len }))
      .filter(c => c.d < SNAP_M && c.t > SNAP_M && c.t < len - SNAP_M).sort((p, q) => p.t - q.t);
    return [a, ...on.map(c => c.p)];
  }))));
}

/** 3DBAG's seams between two roofs zigzag along its height raster; a corner this close to the straight line is noise. */
const SEAM_SLACK_M = 1;
/** Straighten the runs of corners that are not on the outline (`fixed` says which are). */
function straightSeams(ring: readonly Unit[], fixed: (p: Unit) => boolean, m: Plane, slackM: number): Unit[] {
  const off = (p: Unit, a: Unit, b: Unit): number => {
    const dx = (b[0] - a[0]) * m.kx, dy = (b[1] - a[1]) * m.ky, px = (p[0] - a[0]) * m.kx, py = (p[1] - a[1]) * m.ky, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, (px * dx + py * dy) / l2)) : 0;
    return Math.hypot(px - dx * t, py - dy * t);
  };
  const thin = (run: Unit[]): Unit[] => {
    if (run.length < 3) return run;
    let far = 0, at = 0;
    for (let i = 1; i < run.length - 1; i++) { const d = off(run[i], run[0], run[run.length - 1]); if (d > far) { far = d; at = i; } }
    return far < slackM ? [run[0], run[run.length - 1]] : [...thin(run.slice(0, at + 1)).slice(0, -1), ...thin(run.slice(at))];
  };
  let first = ring.findIndex(fixed);
  const inner = first < 0;
  if (inner) first = 0;
  const turned = [...ring.slice(first), ...ring.slice(0, first), ring[first]], out: Unit[] = [];
  // A part that touches the outline nowhere is thinned between two opposite corners.
  const far = inner ? turned.reduce((best, p, i) => Math.hypot((p[0] - turned[0][0]) * m.kx, (p[1] - turned[0][1]) * m.ky) > Math.hypot((turned[best][0] - turned[0][0]) * m.kx, (turned[best][1] - turned[0][1]) * m.ky) ? i : best, 0) : -1;
  for (let i = 0, from = 0; i < turned.length; i++) if (i && (i === turned.length - 1 || i === far || (!inner && fixed(turned[i])))) { out.push(...thin(turned.slice(from, i + 1)).slice(0, -1)); from = i; }
  return out.length >= 3 ? out : [...ring];
}

/** The piece a leftover joins with the least new wall (its thin end is a corner of the outline, not a needle), and that piece's polygons with it; null when it touches none. */
function leanOn(crumb: Unit[][], pieces: readonly Unit[][][][], m: Plane): { piece: number; polygons: Unit[][][] } | null {
  let best: { piece: number; polygons: Unit[][][]; wallM: number } | null = null;
  pieces.forEach((piece, i) => {
    const polygons = onGrid(polygonClipping.union(piece as MultiPolygon, [crumb] as MultiPolygon), m, CRUMB_MIN_M2, CRUMB_MIN_WIDTH_M), wallM = wallsOf(polygons, m) - wallsOf(piece, m);
    if (polygons.length <= piece.length && (!best || wallM < best.wallM)) best = { piece: i, polygons, wallM };
  });
  return best;
}

/**
 * Stored pieces with the ground between them and the outline given back: a wedge along a wall that the cut once dropped
 * left a slit of up to half a metre beside the neighbour. Null when nothing was missing.
 */
export function closeCorners(outline: number[][][][], pieces: readonly RoofPiece[]): RoofPiece[] | null {
  const first = outline[0][0][0], m: Plane = { kx: lngM(first[1]), ky: LAT_M };
  const units = (polygons: number[][][][]): Unit[][][] => polygons.map(rings => rings.map(ring => openRing(ring.map(unit))));
  const own = pieces.map(p => units(p.polygons));
  const crumbs = onGrid(polygonClipping.difference(units(outline) as MultiPolygon, ...own as MultiPolygon[]), m, CRUMB_MIN_M2, CRUMB_MIN_WIDTH_M).filter(rings => widthOf(rings, m) >= CRUMB_MIN_WIDTH_M);
  let closed = 0;
  for (const crumb of crumbs) { const at = leanOn(crumb, own, m); if (at) { own[at.piece] = at.polygons; closed++; } }
  if (!closed) return null;
  const next = shareCorners(own, m).map((polygons, i) => ({ heightM: pieces[i].heightM, polygons: polygons.map(rings => rings.map(ring => [...ring, ring[0]].map(([x, y]) => [x / 1e6, y / 1e6]))) }));
  return isSound({ pieces: next } as RoofSplit) ? next : null;
}

export type RoofSplit = { mainHeightM: number; pieces: RoofPiece[]; mainAreaM2: number; parts: { heightM: number; areaM2: number }[] };

/**
 * Cut a pand's published outline into its main piece and the pieces that stand
 * 3 m or more higher or lower. Null when it has one height. The main piece
 * keeps `publishedM` unless its own roof is `MAIN_HEIGHT_M` from it.
 */
export function splitRoofParts(outline: number[][][][], faces: readonly RoofFaceLngLat[], publishedM: number): RoofSplit | null {
  // A straightened seam can touch another wall. Such a building keeps its zigzags.
  const straight = cutParts(outline, faces, publishedM, SEAM_SLACK_M);
  return straight && !isSound(straight) ? cutParts(outline, faces, publishedM, 0) : straight;
}

/** Every polygon is one plain shape and no two of them overlap. */
function isSound(split: RoofSplit): boolean {
  const polygons = split.pieces.flatMap(p => p.polygons).map(rings => [rings.map(ring => ring.map(unit))] as MultiPolygon);
  const first = split.pieces[0].polygons[0][0][0], m: Plane = { kx: lngM(first[1]), ky: LAT_M };
  const area = (p: MultiPolygon): number => p.reduce((s, rings) => s + polygonArea(rings as Unit[][], m), 0);
  if (polygons.some(p => { const plain = polygonClipping.union(p); return plain.length !== 1 || plain[0].length !== p[0].length; })) return false;
  const [head, ...more] = polygons;
  return polygons.reduce((s, p) => s + area(p), 0) - area(polygonClipping.union(head, ...more)) < 0.1;
}

function cutParts(outline: number[][][][], faces: readonly RoofFaceLngLat[], publishedM: number, slackM: number): RoofSplit | null {
  const first = outline[0]?.[0]?.[0];
  if (!first || faces.length < 2) return null;
  const m: Plane = { kx: lngM(first[1]), ky: LAT_M };
  const footprint = outline.map(polygon => polygon.map(ring => openRing(ring.map(unit))));
  const walls = footprint.flat().flatMap(ring => ring.map((p, i) => [p, ring[(i + 1) % ring.length]] as const));
  const snapped = (p: readonly number[]): Unit => {
    const u = unit(p);
    let best = u, bestD = SKIN_M;
    for (const [c] of walls) { const d = Math.hypot((c[0] - u[0]) * m.kx, (c[1] - u[1]) * m.ky); if (d < bestD) { bestD = d; best = c; } }
    if (best !== u) return best;
    for (const [a, b] of walls) {
      const dx = (b[0] - a[0]) * m.kx, dy = (b[1] - a[1]) * m.ky, l2 = dx * dx + dy * dy;
      const t = l2 ? ((u[0] - a[0]) * m.kx * dx + (u[1] - a[1]) * m.ky * dy) / l2 : 0;
      if (t <= 0 || t >= 1) continue;
      const q: Unit = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], d = Math.hypot((q[0] - u[0]) * m.kx, (q[1] - u[1]) * m.ky);
      if (d < bestD) { bestD = d; best = [Math.round(q[0]), Math.round(q[1])]; }
    }
    return best;
  };
  // One set of corners for the outline and every face; twice, because a wall moves a little when it gains a corner.
  const flat = faces.map(face => face.polygon.map(ring => cleanRing(ring.map(snapped), m)).filter((ring, k) => ring.length >= 3 && (k === 0 || areaOf(ring, m) >= 1)));
  const usable = flat.map((rings, i) => ({ rings, topM: faces[i].topM })).filter(f => f.rings.length && areaOf(f.rings[0], m) >= 1);
  const [cover, ...cut] = shareCorners(shareCorners([footprint, ...usable.map(f => [f.rings])], m), m);
  // Heights, merged from the closest pair up until every two are a step apart.
  const levels = usable.map((face, i) => ({ top: face.topM, area: Math.max(0, polygonArea(cut[i][0], m)), polygons: cut[i] }))
    .filter(level => level.area > 0).sort((a, b) => a.top - b.top);
  for (;;) {
    let at = -1, gap = ROOF_STEP_M;
    for (let i = 1; i < levels.length; i++) if (levels[i].top - levels[i - 1].top < gap) { gap = levels[i].top - levels[i - 1].top; at = i; }
    if (at < 0) break;
    const a = levels[at - 1], b = levels[at], area = a.area + b.area;
    levels.splice(at - 1, 2, { top: (a.top * a.area + b.top * b.area) / area, area, polygons: [...a.polygons, ...b.polygons] });
  }
  if (levels.length < 2) return null;
  // The most building, not the most ground: a low yard behind a tall front is not the main piece.
  const main = levels.reduce((a, b) => b.area * b.top > a.area * a.top ? b : a);
  const parts: { heightM: number; areaM2: number; polygons: Unit[][][] }[] = [];
  const edges = cover.flat().flatMap(ring => ring.map((p, i) => [p, ring[(i + 1) % ring.length]] as const));
  const onOutline = (p: Unit): boolean => edges.some(([a, b]) => {
    const dx = (b[0] - a[0]) * m.kx, dy = (b[1] - a[1]) * m.ky, px = (p[0] - a[0]) * m.kx, py = (p[1] - a[1]) * m.ky, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, (px * dx + py * dy) / l2)) : 0;
    return Math.hypot(px - dx * t, py - dy * t) < SNAP_M;
  });
  for (const level of levels) {
    if (level === main || level.top < PIECE_MIN_HEIGHT_M) continue;
    const [head, ...more] = level.polygons.map(p => [p] as MultiPolygon);
    const whole = onGrid(polygonClipping.union(head, ...more), m).map(rings => rings.map(ring => straightSeams(ring, onOutline, m, slackM)));
    if (!whole.length) continue;
    const within = polygonClipping.intersection(whole as MultiPolygon, cover as MultiPolygon), taken = parts.map(p => p.polygons as MultiPolygon);
    const inside = onGrid(taken.length ? polygonClipping.difference(within, ...taken) : within, m).filter(rings => polygonArea(rings, m) >= PIECE_MIN_M2 && widthOf(rings, m) >= PIECE_MIN_WIDTH_M);
    if (inside.length) parts.push({ heightM: Math.round(level.top * 100) / 100, areaM2: inside.reduce((s, r) => s + polygonArea(r, m), 0), polygons: inside });
  }
  if (!parts.length) return null;
  const left = onGrid(polygonClipping.difference(cover as MultiPolygon, ...parts.map(p => p.polygons as MultiPolygon)), m, CRUMB_MIN_M2, CRUMB_MIN_WIDTH_M).filter(rings => widthOf(rings, m) >= CRUMB_MIN_WIDTH_M);
  const wing = (rings: Unit[][]): boolean => polygonArea(rings, m) >= PIECE_MIN_M2 && widthOf(rings, m) >= PIECE_MIN_WIDTH_M;
  const rest = left.filter(wing);
  if (!rest.length) return null;
  // What the cut leaves of the main piece in a corner would stand there as a pillar: it goes to the part it leans on. A
  // wedge counts too: dropped, it left the part's wall up to half a metre short of the corner and a slit beside the neighbour.
  for (const crumb of left.filter(rings => !wing(rings))) {
    const at = leanOn(crumb, parts.map(p => p.polygons), m);
    if (at) { parts[at.piece].polygons = at.polygons; parts[at.piece].areaM2 += polygonArea(crumb, m); } else if (widthOf(crumb, m) >= 0.3 && polygonArea(crumb, m) >= 1) rest.push(crumb);
  }
  const whole = cover.reduce((s, r) => s + polygonArea(r, m), 0), sum = [...rest, ...parts.flatMap(p => p.polygons)].reduce((s, r) => s + polygonArea(r, m), 0);
  if (Math.abs(whole - sum) > whole * AREA_SLACK) return null;
  const pieces = shareCorners([rest, ...parts.map(p => p.polygons)], m);
  const degrees = (polygons: Unit[][][]): number[][][][] => polygons.map(rings => rings.map(ring => [...ring, ring[0]].map(([x, y]) => [x / 1e6, y / 1e6])));
  const mainM = Math.round((Math.abs(main.top - publishedM) > MAIN_HEIGHT_M ? main.top : publishedM) * 100) / 100;
  return {
    mainHeightM: mainM,
    mainAreaM2: rest.reduce((s, r) => s + polygonArea(r, m), 0),
    parts: parts.map(({ heightM, areaM2 }) => ({ heightM, areaM2 })),
    pieces: pieces.map((polygons, i) => ({ heightM: i ? parts[i - 1].heightM : mainM === publishedM ? null : mainM, polygons: degrees(polygons) })),
  };
}

/**
 * The packed property: whole numbers, comma separated, which the world cells
 * store as varints (cellFormat.ts intList). Per piece: height in cm (0 for the
 * published height), polygon count; per polygon its ring count; per ring its point
 * count, then each point as a step from the one before, the first from `origin`
 * (the outline's first corner), in millionths of a degree.
 */
export function packRoofParts(pieces: readonly RoofPiece[], origin: readonly number[]): string {
  const out: number[] = [];
  let [x, y] = unit(origin);
  for (const piece of pieces) {
    out.push(piece.heightM === null ? 0 : Math.round(piece.heightM * 100), piece.polygons.length);
    for (const polygon of piece.polygons) {
      out.push(polygon.length);
      for (const ring of polygon) {
        const points = openRing(ring).map(unit);
        out.push(points.length);
        for (const [px, py] of points) { out.push(px - x, py - y); x = px; y = py; }
      }
    }
  }
  return out.join(',');
}

/** The pieces of `packRoofParts`, or null for anything that is not one. */
export function unpackRoofParts(packed: unknown, origin: readonly number[] | undefined): RoofPiece[] | null {
  if (typeof packed !== 'string' || !packed || !origin) return null;
  const n = packed.split(',').map(Number);
  if (!n.every(Number.isInteger)) return null;
  let at = 0, [x, y] = unit(origin);
  const pieces: RoofPiece[] = [];
  while (at < n.length) {
    const height = n[at++], polygons: number[][][][] = [];
    for (let p = n[at++]; p > 0; p--) {
      const rings: number[][][] = [];
      for (let r = n[at++]; r > 0; r--) {
        const ring: number[][] = [];
        for (let k = n[at++]; k > 0; k--) { x += n[at++]; y += n[at++]; ring.push([x / 1e6, y / 1e6]); }
        if (!(ring.length >= 3) || at > n.length) return null;
        ring.push(ring[0]);
        rings.push(ring);
      }
      if (!rings.length) return null;
      polygons.push(rings);
    }
    if (!polygons.length) return null;
    pieces.push({ heightM: height ? height / 100 : null, polygons });
  }
  return pieces.length > 1 ? pieces : null;
}

let cached: boolean | undefined;
/** On by default; `?roofParts=0` (ROOF_PARTS=0 in Node) draws one height per building, as before. */
export function roofPartsOn(): boolean {
  const g = globalThis as { __canalRecallRoofParts?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallRoofParts === 'boolean') return g.__canalRecallRoofParts;
  return (cached ??= (/[?&]roofParts=([01])\b/.exec(g.location?.search ?? '')?.[1] ?? g.process?.env?.ROOF_PARTS) !== '0');
}
