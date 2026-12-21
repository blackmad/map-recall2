import * as T from 'three';
import type {BuildingTools} from './cultural-builders';

/**
 * Native 3D vector signage for Boom Chicago / Rozentheater (Rozengracht 117):
 * 1) Parapet signs: rounded BOOM logo on left black panel and bold sans CHICAGO on right black panel.
 * 2) Vertical tower banners: crisp white extruded vertical lettering on the two tall red hanging banners:
 *    - East (left) tower banner:  "BOOM CHICAGO"
 *    - West (right) tower banner: "COMEDY THEATER"
 * All glyphs are closed native extruded shapes (zero pixel grids, zero open boundary loops).
 */

function ring(rx: number, ry: number, t: number, start = 0, end = Math.PI * 2): T.Shape {
  const s = new T.Shape();
  s.absellipse(0, 0, rx, ry, start, end, false, 0);
  if (end - start > 6) {
    const p = new T.Path();
    p.absellipse(0, 0, rx - t, ry - t, 0, Math.PI * 2, true, 0);
    s.holes.push(p);
  } else {
    s.lineTo((rx - t) * Math.cos(end), (ry - t) * Math.sin(end));
    s.absellipse(0, 0, rx - t, ry - t, end, start, true, 0);
    s.closePath();
  }
  return s;
}

function polygon(p: number[][]): T.Shape {
  const s = new T.Shape();
  p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
}

const rect = (x: number, y: number, w: number, h: number) =>
  polygon([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);

/** Build closed 2D glyph shapes in unit-height box [0..w] x [0..0.86] for uppercase sans letters. */
function sansGlyphShapes(ch: string): {shapes: T.Shape[]; width: number} {
  const t = 0.13;
  const h = 0.86;
  const w = ch === 'I' ? 0.22 : ch === 'M' || ch === 'W' ? 0.76 : 0.62;
  switch (ch) {
    case 'B': {
      const s = new T.Shape();
      s.moveTo(0, 0); s.lineTo(0.32, 0);
      s.bezierCurveTo(0.66, 0, 0.66, 0.43, 0.40, 0.44);
      s.bezierCurveTo(0.64, 0.46, 0.62, h, 0.30, h);
      s.lineTo(0, h); s.closePath();
      for (const yy of [0.21, 0.64]) {
        const p = new T.Path();
        p.absellipse(0.28, yy, 0.12, 0.11, 0, Math.PI * 2, true, 0);
        s.holes.push(p);
      }
      return {shapes: [s], width: 0.62};
    }
    case 'O': {
      const s = ring(0.32, 0.43, 0.12);
      return {shapes: [s], width: 0.66};
    }
    case 'C': {
      const s = ring(0.32, 0.43, 0.12, 0.25 * Math.PI, 1.75 * Math.PI);
      return {shapes: [s], width: 0.64};
    }
    case 'G': {
      const s = ring(0.32, 0.43, 0.12, 0.25 * Math.PI, 1.75 * Math.PI);
      return {shapes: [s, rect(0.0, -0.09, 0.30, 0.11), rect(0.20, -0.09, 0.11, 0.24)], width: 0.66};
    }
    case 'D': {
      const s = new T.Shape();
      s.moveTo(0, 0); s.lineTo(0.26, 0);
      s.bezierCurveTo(0.66, 0, 0.66, h, 0.26, h);
      s.lineTo(0, h); s.closePath();
      const hole = new T.Path();
      hole.moveTo(t, t); hole.lineTo(0.26, t);
      hole.bezierCurveTo(0.49, t, 0.49, h - t, 0.26, h - t);
      hole.lineTo(t, h - t); hole.closePath();
      s.holes.push(hole);
      return {shapes: [s], width: 0.62};
    }
    case 'E':
      return {shapes: [rect(0, 0, t, h), rect(0, 0, w * 0.9, t), rect(0, h * 0.44, w * 0.78, t), rect(0, h - t, w * 0.9, t)], width: w};
    case 'T':
      return {shapes: [rect(0, h - t, w, t), rect((w - t) / 2, 0, t, h)], width: w};
    case 'H':
      return {shapes: [rect(0, 0, t, h), rect(w - t, 0, t, h), rect(0, h * 0.44, w, t)], width: w};
    case 'I':
      return {shapes: [rect(0.04, 0, t, h)], width: 0.22};
    case 'M':
      return {shapes: [polygon([[0, 0], [0, h], [0.16, h], [0.38, 0.42], [0.60, h], [0.76, h], [0.76, 0], [0.61, 0], [0.61, 0.50], [0.38, 0.16], [0.15, 0.50], [0.15, 0]])], width: 0.76};
    case 'A': {
      const s = polygon([[0, 0], [0.24, h], [0.38, h], [0.62, 0], [0.48, 0], [0.42, 0.24], [0.20, 0.24], [0.14, 0]]);
      const hole = new T.Path();
      hole.moveTo(0.24, 0.36); hole.lineTo(0.38, 0.36); hole.lineTo(0.31, 0.64); hole.closePath();
      s.holes.push(hole);
      return {shapes: [s], width: 0.62};
    }
    case 'R': {
      const s = new T.Shape();
      s.moveTo(0, 0); s.lineTo(t, 0); s.lineTo(t, 0.38); s.lineTo(0.30, 0.38);
      s.lineTo(0.46, 0); s.lineTo(0.62, 0); s.lineTo(0.44, 0.40);
      s.bezierCurveTo(0.62, 0.45, 0.62, h, 0.30, h);
      s.lineTo(0, h); s.closePath();
      const hole = new T.Path();
      hole.moveTo(t, 0.50); hole.lineTo(0.29, 0.50);
      hole.bezierCurveTo(0.46, 0.50, 0.46, h - t, 0.29, h - t);
      hole.lineTo(t, h - t); hole.closePath();
      s.holes.push(hole);
      return {shapes: [s], width: 0.62};
    }
    case 'Y':
      return {shapes: [polygon([[0, h], [0.16, h], [0.31, 0.48], [0.46, h], [0.62, h], [0.38, 0.36], [0.38, 0], [0.24, 0], [0.24, 0.36]])], width: 0.62};
    default:
      return {shapes: [], width: 0.32};
  }
}

export function boomChicagoSignage(b: BuildingTools, cx: number, front: (x: number) => number, angle: number) {
  const emit = (s: T.Shape, x: number, y: number, scale: number) => {
    const g = new T.ExtrudeGeometry(s, {depth: 0.025, bevelEnabled: false, curveSegments: 10});
    g.scale(scale, scale, 1);
    g.rotateY(angle);
    g.userData.role = 'boom-real-sign';
    b.add(g, 'red', x, y, front(x) + 0.14);
  };
  const baseline = 4.14;
  // Rounded heavy BOOM logo on left black parapet panel
  const bx = cx - 3.69;
  const B = new T.Shape();
  B.moveTo(0, 0); B.lineTo(0.24, 0);
  B.bezierCurveTo(0.66, 0, 0.67, 0.47, 0.38, 0.49);
  B.bezierCurveTo(0.67, 0.52, 0.63, 0.94, 0.24, 0.94);
  B.lineTo(0, 0.94); B.closePath();
  for (const yy of [0.22, 0.65]) {
    const p = new T.Path();
    p.absellipse(0.24, yy, 0.09, 0.10, 0, Math.PI * 2, true, 0);
    B.holes.push(p);
  }
  emit(B, bx, baseline, 0.40);
  emit(ring(0.48, 0.47, 0.22), bx + 0.49, baseline + 0.188, 0.40);
  emit(ring(0.48, 0.47, 0.22), bx + 0.89, baseline + 0.188, 0.40);
  emit(polygon([[0, 0], [0, 0.94], [0.23, 0.94], [0.49, 0.54], [0.75, 0.94], [0.98, 0.94], [0.98, 0], [0.73, 0], [0.73, 0.49], [0.49, 0.16], [0.25, 0.49], [0.25, 0]]), bx + 1.11, baseline, 0.40);

  // Compact bold sans CHICAGO on right black parapet panel
  let x = cx + 1.52;
  const scale = 0.33;
  for (const ch of 'CHICAGO') {
    const {shapes, width} = sansGlyphShapes(ch);
    const centered = ch === 'C' || ch === 'G' || ch === 'O';
    for (const s of shapes) {
      emit(s, x + (centered ? 0.33 * scale : 0), baseline + 0.02 + (centered ? 0.43 * scale : 0), scale);
    }
    x += (width + 0.11) * scale;
  }
}

/**
 * Vertical white extruded lettering on one of the tall red hanging tower banners.
 * Letters are rotated -90 deg (reading top-to-bottom vertically, matching the Rozengracht panoramas)
 * and placed on the front (+Z) face of the banner, proud by 0.02 m (zero z-fighting).
 */
export function boomChicagoBannerText(
  b: BuildingTools,
  text: string,
  cx: number,
  yTop: number,
  yBot: number,
  zFront: number,
  angle: number,
) {
  const chars = [...text];
  const rawWidths = chars.map(ch => (ch === ' ' ? 0.42 : sansGlyphShapes(ch).width + 0.10));
  const totalUnits = rawWidths.reduce((a, v) => a + v, 0);
  const availH = yTop - yBot;
  const scale = Math.min(0.46, availH / totalUnits);
  const usedH = totalUnits * scale;
  let cursor = yTop - (availH - usedH) / 2;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const step = rawWidths[i] * scale;
    if (ch !== ' ') {
      const {shapes, width} = sansGlyphShapes(ch);
      const centered = ch === 'C' || ch === 'G' || ch === 'O';
      const yMid = cursor - step / 2;
      for (const s of shapes) {
        const g = new T.ExtrudeGeometry(s, {depth: 0.022, bevelEnabled: false, curveSegments: 8});
        // Center each glyph around (0, 0) in its local XY, then rotate -90 deg around Z so text reads top-to-bottom
        if (!centered) g.translate(-width / 2, -0.43, 0);
        g.scale(scale, scale, 1);
        g.rotateZ(-Math.PI / 2);
        g.rotateY(angle);
        g.userData.role = 'boom-banner-letter';
        b.add(g, 'white', cx, yMid, zFront);
      }
    }
    cursor -= step;
  }
}
