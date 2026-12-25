import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {P, addPolys, band, geom, slab, type Col, type FR} from './modern-front-kit';
import {put} from './nearbar-kit';
import {archOutline, type ArchOpening} from '../../src/canalRecall/landmarks/archOpeningWall';
import {gothicTracery, type TraceryOptions} from '../../src/canalRecall/landmarks/gothicTracery';

/**
 * Church walls with cut pointed windows, for walls of any outline: a gable whose great window reaches up between its slopes, a
 * plain aisle wall, a side of a polygonal choir. The holes are cut through one flat face, with a real reveal, glass at the back and
 * stone tracery in between (gothicTracery.ts). First used by the Oude Kerk (22 December 2026).
 */
export type GothicWindow = {t: number; w: number; y: number; top: number; arch?: number; depth?: number; back?: Col; tracery?: TraceryOptions | false; stone?: Col; surround?: Col | false; /** height of a segmental head, in place of `arch` */ rise?: number};

const holeOf = (w: GothicWindow): ArchOpening => ({t0: w.t - w.w / 2, t1: w.t + w.w / 2, y0: w.y, y1: w.top, depth: w.depth ?? 0.45, arch: w.arch ?? 0.8, segments: 8, ...(w.rise ? {rise: w.rise} : {})});

/** A strip of width `w` along a polyline in the wall plane, `d` deep, its front at `out`. */
function strip(b: BuildingTools, F: FR, pts: [number, number][], w: number, out: number, d: number, c: Col, sides = true) {
  const side = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], e = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1;
    return [-(e[1] - a[1]) / l * w / 2, (e[0] - a[0]) / l * w / 2];
  });
  const L = pts.map((p, i) => [p[0] + side[i][0], p[1] + side[i][1]]), R = pts.map((p, i) => [p[0] - side[i][0], p[1] - side[i][1]]);
  addPolys(b, F.f, pts.slice(1).flatMap((_, i) => [
    {pts: [[...R[i], out], [...R[i + 1], out], [...L[i + 1], out], [...L[i], out]] as [number, number, number][]},
    ...!sides ? [] : [{pts: [[...L[i], out], [...L[i + 1], out], [...L[i + 1], out - d], [...L[i], out - d]] as [number, number, number][]},
    {pts: [[...R[i + 1], out], [...R[i], out], [...R[i], out - d], [...R[i + 1], out - d]] as [number, number, number][]}],
  ]), c);
}

/** Thickness of the wall slab, metres; behind it a window's reveal goes on in dressed stone. */
const THICK = 0.12;

/**
 * A flat wall with the outline `pts` (t, y; counter-clockwise from outside) and windows cut through it. `sheet`: for a wall in front of a solid
 * building, the depth of a plain unpierced back behind the glass, which costs a third fewer triangles than a pierced slab.
 */
export function gothicWall(b: BuildingTools, F: FR, pts: [number, number][], windows: GothicWindow[], c: Col, sheet?: number) {
  const shape = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))), holes = windows.map(holeOf);
  for (const o of holes) shape.holes.push(new T.Path(archOutline(o).map(p => new T.Vector2(p[0], p[1])).reverse()));
  const thick = sheet === undefined ? THICK : 0;
  if (sheet !== undefined) {
    put(b, F.f, new T.ShapeGeometry(shape), 0, 0, 0, c);
    // mitred at both ends, or two walls would share a strip of plane at every corner
    const end = Math.max(...pts.map(p => p[0])), back = pts.map((p): [number, number] => [Math.min(end - sheet, Math.max(sheet, p[0])), p[1]]);
    addPolys(b, F.f, pts.map((p, i) => { const j = (i + 1) % pts.length, q = pts[j]; return {pts: [[p[0], p[1], 0], [...back[i], -sheet], [...back[j], -sheet], [q[0], q[1], 0]] as [number, number, number][]}; }), c);
    put(b, F.f, new T.ShapeGeometry(new T.Shape(back.map(p => new T.Vector2(-p[0], p[1])).reverse())).rotateY(Math.PI), 0, 0, -sheet, c);
  } else {
  // a closed slab, so no wall ends in a bare edge; its ends are mitred, or two walls would share a strip of plane at every corner
  const slabbed = new T.ExtrudeGeometry(shape, {depth: THICK, bevelEnabled: false}), at = slabbed.getAttribute('position'), end = Math.max(...pts.map(p => p[0]));
  for (let i = 0; i < at.count; i++) if (at.getZ(i) < THICK / 2) at.setX(i, Math.min(end - THICK, Math.max(THICK, at.getX(i))));
  slabbed.computeVertexNormals();
  put(b, F.f, slabbed, 0, 0, -THICK, c);
  }
  windows.forEach((w, i) => {
    const o = holes[i], ring = archOutline(o), stone = w.stone ?? 'sandstone', pos: number[] = [];
    const tri = (...q: [number, number, number][]) => { for (const p of q) pos.push(...P(F.f, p)); };
    ring.forEach((p, k) => {
      const q = ring[(k + 1) % ring.length], d = -o.depth;
      tri([p[0], p[1], -thick], [q[0], q[1], d], [p[0], p[1], d]); tri([p[0], p[1], -thick], [q[0], q[1], -thick], [q[0], q[1], d]);
    });
    b.add(geom(pos), stone);
    put(b, F.f, new T.ShapeGeometry(new T.Shape(ring.map(p => new T.Vector2(p[0], p[1])))), 0, 0, -o.depth, w.back ?? 'glass');
    // the dressed stones round the opening stand 6 cm proud of the wall
    if (w.surround !== false) {
      const up = ring.filter(p => p[1] > o.y0 + 1e-6), foot: [number, number][] = [[o.t1, o.y0], ...up, [o.t0, o.y0]], th = Math.min(0.34, 0.1 + w.w * 0.05);
      const mid = (o.t0 + o.t1) / 2, wider = foot.map((p): [number, number] => [p[0] + Math.sign(Math.round((p[0] - mid) * 100)) * th, p[1] + (p[1] > o.y0 + 1e-6 ? th * Math.max(0, (p[1] - o.y0) / (o.y1 - o.y0) - 0.4) * 1.6 : 0)]);
      addPolys(b, F.f, foot.slice(1).flatMap((_, k) => [
        {pts: [[...foot[k], 0.06], [...wider[k], 0.06], [...wider[k + 1], 0.06], [...foot[k + 1], 0.06]] as [number, number, number][]},
        {pts: [[...wider[k], 0.06], [...wider[k], 0], [...wider[k + 1], 0], [...wider[k + 1], 0.06]] as [number, number, number][]},
        {pts: [[...foot[k + 1], 0.06], [...foot[k + 1], 0], [...foot[k], 0], [...foot[k], 0.06]] as [number, number, number][]},
      ]), w.surround ?? stone);
      slab(b, F.f, w.t, o.y0 - 0.16, w.w + 2 * th, 0.16, 0.2, w.surround ?? stone);
    }
    if (w.tracery !== false) for (const l of gothicTracery(o, w.tracery ?? {})) {
      const front = l.kind === 'main' ? 0.18 : l.kind === 'bar' ? 0.07 : 0.13;
      strip(b, F, l.pts, l.w, -o.depth + front, front, l.kind === 'bar' ? 'dark' : stone, l.kind === 'main'); // the thin ones are flat: 13 cm of side is not seen from the street
    }
  });
}

export type GothicGable = {y0: number; shoulder: number; apex: number; at?: number; windows?: GothicWindow[]; wall: Col; coping: Col; crockets?: number; finial?: boolean; niche?: boolean; courses?: {c: Col; ys: number[]}};

/** A pointed gable over a wall `F.len` wide: shoulders, stone coping with crockets, a cross on top, a statue niche between two dark lights. */
export function gothicGable(b: BuildingTools, F: FR, g: GothicGable) {
  const at = g.at ?? F.len / 2, L = F.len, foot = 0.5;
  gothicWall(b, F, [[0, g.y0], [L, g.y0], [L, g.shoulder], [L - foot, g.shoulder], [at, g.apex], [foot, g.shoulder], [0, g.shoulder]], g.windows ?? [], g.wall);
  for (const [s, t] of [[1, foot], [-1, L - foot]] as const) {
    const run = Math.abs(at - t), rise = g.apex - g.shoulder, len = Math.hypot(run, rise), a = Math.atan2(rise, run) * s;
    put(b, F.f, new T.BoxGeometry(len + 0.15, 0.24, 0.6).rotateZ(a), (t + at) / 2, (g.shoulder + g.apex) / 2 + 0.06, -0.16, g.coping);
    slab(b, F.f, s > 0 ? foot / 2 : L - foot / 2, g.shoulder - 0.05, foot + 0.3, 0.26, 0.6, g.coping, -0.4);
    const n = g.crockets ?? 10;
    for (let i = 1; i <= n; i++) {
      const f = (i - 0.35) / n * 0.97;
      put(b, F.f, new T.BoxGeometry(0.26, 0.3, 0.26).rotateZ(a * 0.6), t + (at - t) * f - s * 0.16, g.shoulder + rise * f + 0.24, -0.1, g.coping);
    }
  }
  if (g.finial !== false) {
    slab(b, F.f, at, g.apex, 0.16, 1.5, 0.16, g.coping, -0.18);
    slab(b, F.f, at, g.apex + 0.75, 0.72, 0.18, 0.18, g.coping, -0.18);
    slab(b, F.f, at, g.apex + 0.1, 0.42, 0.24, 0.42, g.coping, -0.3);
  }
  if (g.niche !== false) {
    const y = g.shoulder + (g.apex - g.shoulder) * 0.52;
    for (const s of [-1, 1]) slab(b, F.f, at + s * 0.85, y + 0.55, 0.24, 0.55, 0.05, 'dark');
    slab(b, F.f, at, y - 0.35, 0.5, 0.22, 0.32, g.coping);
    slab(b, F.f, at, y - 0.13, 0.26, 1.0, 0.22, g.coping);
    put(b, F.f, new T.ConeGeometry(0.3, 0.75, 4).rotateY(Math.PI / 4), at, y + 1.5, 0.14, g.coping);
  }
  if (g.courses) for (const y of g.courses.ys) {
    // pale courses stop at the slopes and at the windows
    const half = (yy: number): [number, number] => yy <= g.shoulder ? [0, L] : [foot + (at - foot) * (yy - g.shoulder) / (g.apex - g.shoulder), L - foot - (L - foot - at) * (yy - g.shoulder) / (g.apex - g.shoulder)];
    const [a, c] = half(y + 0.2), cuts = (g.windows ?? []).filter(w => y + 0.2 > w.y - 0.2 && y < w.top + 0.5).map(w => [w.t - w.w / 2 - 0.4, w.t + w.w / 2 + 0.4]);
    let t = a + 0.05;
    for (const [p, q] of [...cuts.sort((m, n) => m[0] - n[0]), [c - 0.05, c]]) { if (p - t > 0.3) band(b, F, t, p, y, y + 0.17, 0.045, g.courses.c); t = Math.max(t, q); }
  }
}

/** A buttress of `w` by `d` metres against the wall at `t`, stepping back half way up, under a sloping cap and a small pinnacle. */
export function buttress(b: BuildingTools, F: FR, t: number, w: number, d: number, h: number, wall: Col, cap: Col, pinnacle = 1.6) {
  const lo = h * 0.45;
  slab(b, F.f, t, 0, w, lo, d, wall, -0.05);
  slab(b, F.f, t, lo, w + 0.08, 0.2, d + 0.06, cap, -0.05);
  slab(b, F.f, t, lo + 0.2, w - 0.12, h - lo - 0.2, d * 0.78, wall, -0.05);
  put(b, F.f, new T.CylinderGeometry(0.001, w * 0.72, Math.max(0.5, pinnacle), 4).rotateY(Math.PI / 4), t, h + Math.max(0.5, pinnacle) / 2, d * 0.36, cap);
  slab(b, F.f, t, h - 0.12, w + 0.1, 0.2, d * 0.84, cap, -0.05);
}
