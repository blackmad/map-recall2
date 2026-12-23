/**
 * Letter outlines for solid lettering on landmark models: Archivo Black (OFL, public/canal-drive/fonts) as polygons with holes, curves cut into
 * three chords. For words the sign-label atlas cannot draw: free-standing roof letters and builders that collect triangles (tier-kit.ts Acc).
 */
import fs from 'node:fs';
import path from 'node:path';
import opentype from 'opentype.js';
import * as T from 'three';

type Pt = [number, number];
/** One letter part: its outer ring (counter-clockwise), its holes (clockwise) and the triangles of the face (counter-clockwise), in metres. */
export type LetterPart = {rings: Pt[][]; tris: [Pt, Pt, Pt][]};
type Cmd = {type: string; x?: number; y?: number; x1?: number; y1?: number; x2?: number; y2?: number};
type OtFont = {unitsPerEm: number; charToGlyph(c: string): {index: number; advanceWidth?: number; getPath(x: number, y: number, size: number): {commands: Cmd[]}}};

const FILE = path.resolve(import.meta.dirname, '..', '..', 'public', 'canal-drive', 'fonts', 'ArchivoBlack-Regular.ttf');
let font: OtFont | undefined;
const load = (): OtFont => {
  if (!font) { const f = fs.readFileSync(FILE); font = opentype.parse(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer) as unknown as OtFont; }
  return font;
};
const CHORDS = 3, NARROWEST = 0.84;

/** The closed rings of one glyph at `size` units an em, y up. */
function ringsOf(ch: string, size: number): Pt[][] {
  const out: Pt[][] = []; let ring: Pt[] = [], at: Pt = [0, 0];
  const close = () => {
    const r = ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6 * size; });
    if (r.length > 2) out.push(r); ring = [];
  };
  for (const c of load().charToGlyph(ch).getPath(0, 0, size).commands) {
    if (c.type === 'Z') { close(); continue; }
    const to: Pt = [c.x!, -c.y!];
    if (c.type === 'M') { close(); ring = [to]; }
    else if (c.type === 'L') ring.push(to);
    else for (let k = 1; k <= CHORDS; k++) {
      const u = k / CHORDS, v = 1 - u, a: Pt = [c.x1!, -c.y1!];
      if (c.type === 'Q') ring.push([v * v * at[0] + 2 * u * v * a[0] + u * u * to[0], v * v * at[1] + 2 * u * v * a[1] + u * u * to[1]]);
      else { const b: Pt = [c.x2!, -c.y2!]; ring.push([0, 1].map(i => v ** 3 * at[i] + 3 * v * v * u * a[i] + 3 * v * u * u * b[i] + u ** 3 * to[i]) as Pt); }
    }
    at = to;
  }
  close();
  return out;
}

/** A word `height` metres tall (capitals), at most `maxWidth` wide: first set narrower, then smaller. Centred on x = 0, foot at y = 0. */
export function wordOutlines(text: string, height: number, maxWidth: number): {parts: LetterPart[]; width: number; height: number} {
  const f = load(), capRing = ringsOf('H', 1).flat().map(p => p[1]), cap = Math.max(...capRing), size = height / cap;
  const chars = [...text].map(ch => ({ch, g: f.charToGlyph(ch)})).filter(c => c.ch === ' ' || c.g.index > 0);
  const advance = (g: {advanceWidth?: number}) => (g.advanceWidth ?? 0) / f.unitsPerEm * size;
  const natural = chars.reduce((s, c) => s + advance(c.g), 0);
  if (!(natural > 0)) return {parts: [], width: 0, height: 0};
  const fit = Math.min(1, maxWidth / natural), sx = Math.max(fit, NARROWEST), k = fit / sx === 1 ? 1 : fit / sx, X = sx * k;
  const parts: LetterPart[] = []; let u = -natural * X / 2;
  for (const {ch, g} of chars) {
    const rings = ch === ' ' ? [] : ringsOf(ch, size).map(r => r.map(([x, y]) => [u + x * X, y * k] as Pt));
    const area = (r: Pt[]) => T.ShapeUtils.area(r.map(p => new T.Vector2(...p)));
    const inside = (p: Pt, r: Pt[]) => { let c = false; r.forEach((a, i) => { const b = r[(i + 1) % r.length]; if (a[1] > p[1] !== b[1] > p[1] && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }); return c; };
    const depth = rings.map((r, i) => rings.filter((q, j) => j !== i && inside(r[0], q)).length);
    rings.forEach((r, i) => {
      if (depth[i] % 2) return;
      const outer = area(r) > 0 ? r : [...r].reverse(), holes = rings.filter((q, j) => depth[j] === depth[i] + 1 && inside(q[0], r)).map(q => area(q) < 0 ? q : [...q].reverse());
      const all = [outer, ...holes].flat(), v = (q: Pt[]) => q.map(p => new T.Vector2(...p));
      const tris = T.ShapeUtils.triangulateShape(v(outer), holes.map(v)).map(t => { const [a, b, c] = t.map(n => all[n]); return ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? [a, b, c] : [a, c, b]) as [Pt, Pt, Pt]; });
      parts.push({rings: [outer, ...holes], tris});
    });
    u += advance(g) * X;
  }
  return {parts, width: natural * X, height: height * k};
}
