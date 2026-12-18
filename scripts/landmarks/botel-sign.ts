/**
 * The Botel's rooftop sign (NDSM, Amsterdam-Noord): five chunky, rounded letter-rooms reading "bOTEL" that stand on
 * the top deck of the 110 m hotel ship. David (2026-12-17): "botel could do a better job capturing the look of the
 * sign"; it was drawn as thin box letters 3.8 m tall (`addBlockSign3D`, still in houseboat-kit.ts for its old shape).
 *
 * Read off the reference photos (hb-shots/botel/david-reference.png, three daytime and two night views):
 *  - each letter is a different deep block, about 2.5 decks tall: a bulbous lowercase b (narrow stem, round-ended
 *    bowl), a drum-like O, a T with a wide bar on a stem set right of centre, an E whose two arms are glazed slots,
 *    and a stylised L/ь (tall block with a lower foot to the right);
 *  - faces orange-red (#e8452c in sun, drawn #f8603a against the game's shading), sides a darker red; round dark portholes on the b, O, T and L;
 *  - letter widths 1.24 / 1.24 / 1.46 / 1.30 / 1.46 x height, gaps 0.12-0.26 x height, the run about 47 m long;
 *  - at night each front is outlined in neon of its own colour (b red, O yellow, T green, E blue, L magenta), the b, O
 *    and L also round their porthole.
 *
 * The game has no night mode and no emissive material path for landmarks, so the neon tubes are drawn the way the
 * Wallen builders draw theirs (casa-rosso, moulin-rouge): thin raised tubes on their own palette names, tagged `paint`
 * with the photo's colour in material-slot-tags.ts so the city look draws them as is.
 *
 * Geometry is lean on purpose: the Botel GLB sits near the 500 KB landmark budget (check-manual-landmarks.ts), so the
 * letters use plain extrusions with two-segment rounded corners and the tubes a flat band just proud of the face (2 triangles
 * per outline point). `botelSignParts` is pure (unit-tested in botel-sign.test.ts); `addBotelSign` places it on a boat.
 */
import * as T from 'three';
import type {BoatFrame, Colour} from './houseboat-kit';
import type {BuildingTools} from './cultural-builders';

type P2 = [number, number];
/** A corner of a glyph outline in letter-height units; `r` is how far the rounding starts along each edge. */
type Corner = [x: number, y: number, r?: number];

export interface BotelGlyph {
  readonly ch: string;
  /** Width in letter heights. */
  readonly width: number;
  /** Outline, counter-clockwise, in letter heights (x 0..width, y 0..1). */
  readonly outline: readonly Corner[];
  /** Round dark portholes on the front: centre and radius in letter heights. */
  readonly portholes: readonly [x: number, y: number, r: number][];
  /** Glazed slots recessed into the front (the E's arms): x0, y0, x1, y1 in letter heights; must be notches of `outline`. */
  readonly slots?: readonly [x0: number, y0: number, x1: number, y1: number][];
  /** Neon colour of the outline (a palette name tagged with the night colour in material-slot-tags.ts). */
  readonly neon: Colour;
  /** Whether the neon also rings the porthole (b, O and the L in the night photos). */
  readonly neonRing: boolean;
}

/** The five letters, left to right as read from the IJ side. */
export const BOTEL_GLYPHS: readonly BotelGlyph[] = [
  {ch: 'b', width: 1.24, neon: 'concrete', neonRing: true, portholes: [[0.34, 0.3, 0.13]],
    outline: [[0, 0, 0.06], [1.24, 0, 0.3], [1.24, 0.64, 0.3], [0.62, 0.64, 0.05], [0.62, 1, 0.16], [0, 1, 0.18]]},
  {ch: 'O', width: 1.24, neon: 'gold', neonRing: true, portholes: [[0.42, 0.47, 0.16]],
    outline: [[0, 0, 0.34], [1.24, 0, 0.4], [1.24, 1, 0.4], [0, 1, 0.34]]},
  {ch: 'T', width: 1.46, neon: 'green', neonRing: false, portholes: [[0.3, 0.8, 0.12]],
    outline: [[0.62, 0, 0.04], [1.12, 0, 0.04], [1.12, 0.58, 0.04], [1.46, 0.58, 0.12], [1.46, 1, 0.16], [0, 1, 0.16], [0, 0.58, 0.1], [0.62, 0.58, 0.04]]},
  {ch: 'E', width: 1.3, neon: 'blue', neonRing: false, portholes: [], slots: [[0.4, 0.2, 1.3, 0.38], [0.4, 0.57, 1.3, 0.75]],
    outline: [[0, 0, 0.08], [1.3, 0, 0.06], [1.3, 0.2, 0.03], [0.4, 0.2], [0.4, 0.38], [1.3, 0.38, 0.03], [1.3, 0.57, 0.03], [0.4, 0.57], [0.4, 0.75], [1.3, 0.75, 0.03], [1.3, 1, 0.14], [0, 1, 0.14]]},
  {ch: 'L', width: 1.46, neon: 'pink', neonRing: true, portholes: [[0.98, 0.3, 0.12]],
    outline: [[0, 0, 0.06], [1.46, 0, 0.1], [1.46, 0.6, 0.16], [1.12, 0.6, 0.05], [1.12, 1, 0.24], [0, 1, 0.2]]},
];
/** Gaps after each letter, in letter heights. */
export const BOTEL_GAPS = [0.12, 0.14, 0.14, 0.26] as const;
/** Sign run length in letter heights. */
export const BOTEL_SPAN_H = BOTEL_GLYPHS.reduce((sum, g) => sum + g.width, 0) + BOTEL_GAPS.reduce((sum, g) => sum + g, 0);

/** Corner rounding: a quadratic curve from `r` before the corner to `r` after it, with the corner as control point; big
 * rounds (r >= `bigR`) get one segment more. */
export function roundedOutline(corners: readonly Corner[], scale: number, segments = 2, bigR = 0.2): P2[] {
  const out: P2[] = [];
  const n = corners.length;
  for (let i = 0; i < n; i++) {
    const [px, py, r = 0] = corners[i];
    if (r <= 0) { out.push([px * scale, py * scale]); continue; }
    const [ax, ay] = corners[(i + n - 1) % n], [bx, by] = corners[(i + 1) % n];
    const la = Math.hypot(ax - px, ay - py), lb = Math.hypot(bx - px, by - py);
    const ra = Math.min(r, la * 0.5), rb = Math.min(r, lb * 0.5);
    const p0: P2 = [px + (ax - px) * ra / la, py + (ay - py) * ra / la], p2: P2 = [px + (bx - px) * rb / lb, py + (by - py) * rb / lb];
    const segs = r >= bigR ? segments + 1 : segments;
    for (let k = 0; k <= segs; k++) {
      const t = k / segs, u = 1 - t;
      out.push([(u * u * p0[0] + 2 * u * t * px + t * t * p2[0]) * scale, (u * u * p0[1] + 2 * u * t * py + t * t * p2[1]) * scale]);
    }
  }
  return out;
}

/** Signed area of a polygon (positive = counter-clockwise). */
const signedArea = (pts: readonly P2[]) => pts.reduce((a, [x, y], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; return a + x * y2 - x2 * y; }, 0) / 2;

/** Each point moved `d` inward (to the left of a counter-clockwise outline), mitred and capped at 3 d. */
export function insetOutline(pts: readonly P2[], d: number): P2[] {
  const n = pts.length;
  return pts.map(([x, y], i) => {
    const [ax, ay] = pts[(i + n - 1) % n], [bx, by] = pts[(i + 1) % n];
    const e1 = [x - ax, y - ay], e2 = [bx - x, by - y];
    const l1 = Math.hypot(e1[0], e1[1]) || 1, l2 = Math.hypot(e2[0], e2[1]) || 1;
    const n1 = [-e1[1] / l1, e1[0] / l1], n2 = [-e2[1] / l2, e2[0] / l2];
    const mx = n1[0] + n2[0], my = n1[1] + n2[1], len = Math.hypot(mx, my);
    if (len < 1e-6) return [x + n1[0] * d, y + n1[1] * d];
    // Mitre: the offset along the bisector is d / cos(half the turn), and cos(half the turn) = |n1 + n2| / 2.
    const k = Math.min(d / (len / 2), 3 * d);
    return [x + mx / len * k, y + my / len * k];
  });
}

/**
 * A closed neon tube on the plane z = `z`: a flat band between the outline and its `width` inset, `height` proud of the
 * face (2 triangles per outline point; a raised ridge cost twice that and put the Botel over its 40k triangle budget).
 */
export function neonBand(pts: readonly P2[], width: number, height: number, z: number): T.BufferGeometry {
  const ccw = signedArea(pts) > 0 ? pts : [...pts].reverse();
  const inner = insetOutline(ccw, width);
  const pos: number[] = [];
  const n = ccw.length, zz = z + height;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const o0 = [ccw[i][0], ccw[i][1], zz], o1 = [ccw[j][0], ccw[j][1], zz];
    const i0 = [inner[i][0], inner[i][1], zz], i1 = [inner[j][0], inner[j][1], zz];
    pos.push(...o0, ...o1, ...i1, ...o0, ...i1, ...i0);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** A circle as a counter-clockwise polygon. */
const circle = (cx: number, cy: number, r: number, n: number): P2[] =>
  Array.from({length: n}, (_, k) => [cx + r * Math.cos((2 * Math.PI * k) / n), cy + r * Math.sin((2 * Math.PI * k) / n)] as P2);

/** Split an extrusion (non-indexed) into its front cap (+z), back cap (-z) and side walls. */
export function splitExtrusion(g: T.BufferGeometry): {front: T.BufferGeometry; back: T.BufferGeometry; sides: T.BufferGeometry} {
  const src = (g.index ? g.toNonIndexed() : g).getAttribute('position');
  const buckets = {front: [] as number[], back: [] as number[], sides: [] as number[]};
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < src.count; i += 3) {
    a.fromBufferAttribute(src, i); b.fromBufferAttribute(src, i + 1); c.fromBufferAttribute(src, i + 2);
    const nz = new T.Vector3().subVectors(b, a).cross(new T.Vector3().subVectors(c, a)).normalize().z;
    const key = nz > 0.99 ? 'front' : nz < -0.99 ? 'back' : 'sides';
    for (const v of [a, b, c]) buckets[key].push(v.x, v.y, v.z);
  }
  const make = (arr: number[]) => { const out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(arr, 3)); out.computeVertexNormals(); return out; };
  return {front: make(buckets.front), back: make(buckets.back), sides: make(buckets.sides)};
}

/** One coloured piece of a letter, in the letter's own frame: x along the reading direction from the letter's centre, y up from the deck, z toward the viewer (front face at +depth/2). */
export interface BotelSignPart {
  readonly letter: number;
  readonly role: 'face' | 'side' | 'porthole' | 'glass' | 'neon';
  readonly colour: Colour;
  readonly geometry: T.BufferGeometry;
}

export interface BotelSignOptions {
  /** Letter height in metres. */
  readonly height: number;
  /** Letter depth (front to back) in metres. */
  readonly depth: number;
  /** Depth of the E's glazed slots behind its front face, metres. */
  readonly slotDepth?: number;
  /** Neon tube width and height proud of the face, metres. */
  readonly neonWidth?: number;
  readonly neonHeight?: number;
  readonly face?: Colour;
  readonly side?: Colour;
}

/** The sign as parts in letter frames, plus each letter's centre along the run (metres from the run's start). */
export function botelSignParts(opts: BotelSignOptions): {parts: BotelSignPart[]; centres: number[]; span: number} {
  const H = opts.height, D = opts.depth, slotDepth = opts.slotDepth ?? 0.9;
  const neonW = opts.neonWidth ?? 0.16, neonH = opts.neonHeight ?? 0.05;
  const face = opts.face ?? 'brick', side = opts.side ?? 'copper';
  const parts: BotelSignPart[] = [];
  const centres: number[] = [];
  let cursor = 0;
  BOTEL_GLYPHS.forEach((glyph, letter) => {
    const w = glyph.width * H;
    centres.push(cursor + w / 2);
    cursor += w + (BOTEL_GAPS[letter] ?? 0) * H;
    const outline = roundedOutline(glyph.outline, H).map(([x, y]) => [x - w / 2, y] as P2);
    const extrude = (pts: P2[], depth: number, z0: number) => {
      const g = new T.ExtrudeGeometry(new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y))), {depth, bevelEnabled: false, steps: 1, curveSegments: 1});
      g.translate(0, 0, z0);
      return splitExtrusion(g);
    };
    const push = (role: BotelSignPart['role'], colour: Colour, geometry: T.BufferGeometry) => {
      if (geometry.getAttribute('position').count) parts.push({letter, role, colour, geometry});
    };
    if (glyph.slots?.length) {
      // The E: its notched outline for the first `slotDepth`, then the full block behind; glass at the back of each slot.
      const front = extrude(outline, slotDepth, D / 2 - slotDepth);
      push('face', face, front.front); push('side', side, front.sides);
      const full = roundedOutline([[0, 0, 0.08], [glyph.width, 0, 0.06], [glyph.width, 1, 0.14], [0, 1, 0.14]], H).map(([x, y]) => [x - w / 2, y] as P2);
      const block = extrude(full, D - slotDepth, -D / 2);
      // The block's front cap is the slots' back wall (elsewhere it lies against the notched piece, which has no back cap).
      push('face', face, block.front); push('side', side, block.sides); push('face', face, block.back);
      for (const [x0, y0, x1, y1] of glyph.slots) {
        const pane = new T.PlaneGeometry((x1 - x0) * H - 0.1, (y1 - y0) * H - 0.1);
        pane.translate(((x0 + x1) / 2) * H - w / 2 - 0.05, ((y0 + y1) / 2) * H, D / 2 - slotDepth + 0.03);
        push('glass', 'glass', pane.toNonIndexed());
      }
    } else {
      const body = extrude(outline, D, -D / 2);
      push('face', face, body.front); push('face', face, body.back); push('side', side, body.sides);
    }
    for (const [px, py, pr] of glyph.portholes) {
      const puck = new T.CylinderGeometry(pr * H, pr * H, 0.14, 8);
      puck.rotateX(Math.PI / 2);
      puck.translate(px * H - w / 2, py * H, D / 2 + 0.03);
      push('porthole', 'dark', puck.toNonIndexed());
      if (glyph.neonRing) push('neon', glyph.neon, neonBand(circle(px * H - w / 2, py * H, pr * H + 0.22, 12), neonW, neonH, D / 2));
    }
    push('neon', glyph.neon, neonBand(insetOutline(outline, 0.08), neonW, neonH, D / 2));
  });
  return {parts, centres, span: cursor};
}

export const triangleCount = (parts: readonly BotelSignPart[]) =>
  parts.reduce((sum, p) => sum + (p.geometry.index ? p.geometry.index.count : p.geometry.getAttribute('position').count) / 3, 0);

/**
 * Stand the sign on a boat deck. `sMid` is the run's centre along the boat, `yBase` the deck top, `tMid` the letters'
 * centre line across the beam; the fronts face `facingSide * t` and read left to right for a viewer standing there.
 * `stagger` shifts each letter across the beam (metres, toward the viewer) for the photos' slightly uneven line.
 */
export function addBotelSign(
  f: BoatFrame, b: BuildingTools, sMid: number, yBase: number, tMid: number, opts: BotelSignOptions & {facingSide?: -1 | 1; stagger?: readonly number[]},
): {span: number; triangles: number} {
  const facing = opts.facingSide ?? 1;
  const {parts, centres, span} = botelSignParts(opts);
  // Viewer on +t looking toward -t reads along -s (houseboat-kit addBlockSign3D): letter x maps to -facing * s.
  const dirS = -facing;
  for (const part of parts) {
    const g = part.geometry.clone();
    g.rotateY(facing * Math.PI / 2);
    const s = sMid + dirS * (centres[part.letter] - span / 2);
    const [x, z] = f.at(s, tMid + facing * (opts.stagger?.[part.letter] ?? 0));
    b.add(g, part.colour, x, yBase, z, f.ang);
  }
  return {span, triangles: triangleCount(parts)};
}
