import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {memorialFrame} from './memorial-frame';

/**
 * De Schreeuw (The Scream, Jeroen Henneman, 2007) in the Oosterpark: the memorial to Theo van Gogh, murdered at the Linnaeusstraat in 2004.
 * Six flat steel ribs stand side by side in one upright plane, a finger's width apart. Together they draw a head in profile: neck, chin,
 * mouth open in a cry, nose and brow, and the hair streaming away to the west, 4.4 m up, where all six are cut off along one line.
 *
 * The seven lines between and beside the ribs were traced on panorama TMX7316010203-001184_pano_0000_004112 (May 2019, CC BY 4.0) and laid
 * on the plane of the work; that plane, the foot and the height were sighted from four panoramas at once (2019, 2022, 2025). The thickness
 * of the ribs is read off the side that catches the light. Local frame: `s` runs from the face (east) to the hair (west).
 */
const HEADING = 21 * Math.PI / 180, THICK = 0.15, GAP = 0.022;

/** [s, y] from the foot to the cut end: the front of the face, the five gaps, the back of the neck. */
const LINES: [number, number][][] = [
  [[-0.38, 0.00], [-0.29, 0.39], [-0.15, 0.86], [-0.03, 1.21], [0.00, 1.47], [-0.03, 1.73], [-0.15, 2.04], [-0.29, 2.25], [-0.47, 2.42], [-0.56, 2.56], [-0.54, 2.69], [-0.43, 2.78], [-0.42, 2.88], [-0.10, 2.93], [-0.09, 3.12], [-0.08, 3.34], [0.09, 3.42], [0.00, 3.52], [-0.08, 3.67], [-0.03, 3.75], [0.28, 3.81], [0.50, 3.85], [0.67, 4.03], [0.87, 4.17], [1.17, 4.33], [1.58, 4.43], [2.01, 4.44]],
  [[-0.18, 0.00], [-0.06, 0.42], [0.09, 0.85], [0.17, 1.21], [0.18, 1.51], [0.14, 1.82], [0.02, 2.08], [-0.12, 2.30], [-0.27, 2.44], [-0.34, 2.59], [-0.31, 2.70], [-0.20, 2.81], [-0.03, 2.87], [0.09, 2.98], [0.13, 3.13], [0.15, 3.29], [0.21, 3.40], [0.16, 3.53], [0.13, 3.63], [0.18, 3.71], [0.47, 3.75], [0.67, 3.80], [0.87, 4.00], [1.12, 4.17], [1.48, 4.33], [2.01, 4.37]],
  [[-0.03, 0.00], [0.11, 0.50], [0.24, 0.94], [0.33, 1.29], [0.33, 1.60], [0.26, 1.86], [0.14, 2.10], [-0.01, 2.30], [-0.10, 2.47], [-0.12, 2.60], [-0.05, 2.71], [0.09, 2.78], [0.21, 2.90], [0.24, 3.03], [0.26, 3.18], [0.32, 3.31], [0.30, 3.43], [0.26, 3.52], [0.30, 3.59], [0.52, 3.64], [0.72, 3.70], [0.92, 3.87], [1.17, 4.07], [1.53, 4.23], [2.01, 4.29]],
  [[0.12, 0.00], [0.23, 0.41], [0.40, 0.94], [0.47, 1.29], [0.47, 1.60], [0.40, 1.91], [0.28, 2.17], [0.14, 2.37], [0.04, 2.50], [0.03, 2.61], [0.14, 2.72], [0.28, 2.83], [0.32, 2.97], [0.35, 3.08], [0.33, 3.19], [0.40, 3.29], [0.42, 3.39], [0.38, 3.45], [0.47, 3.53], [0.72, 3.58], [0.92, 3.71], [1.12, 3.88], [1.38, 4.06], [1.69, 4.15], [2.01, 4.19]],
  [[0.29, 0.00], [0.33, 0.32], [0.48, 0.80], [0.59, 1.20], [0.61, 1.56], [0.57, 1.87], [0.49, 2.18], [0.38, 2.37], [0.28, 2.53], [0.27, 2.63], [0.33, 2.77], [0.42, 2.88], [0.44, 2.99], [0.50, 3.08], [0.50, 3.17], [0.45, 3.28], [0.52, 3.37], [0.72, 3.45], [0.92, 3.53], [1.12, 3.70], [1.33, 3.87], [1.64, 4.03], [2.01, 4.10]],
  [[0.44, 0.00], [0.50, 0.36], [0.62, 0.80], [0.71, 1.20], [0.73, 1.51], [0.70, 1.87], [0.62, 2.18], [0.50, 2.40], [0.40, 2.53], [0.40, 2.66], [0.47, 2.82], [0.50, 2.93], [0.57, 3.04], [0.60, 3.16], [0.58, 3.27], [0.67, 3.36], [0.87, 3.45], [1.07, 3.53], [1.20, 3.71], [1.43, 3.86], [1.69, 3.95], [2.01, 4.02]],
  [[0.57, 0.00], [0.67, 0.48], [0.77, 0.93], [0.83, 1.38], [0.84, 1.74], [0.78, 2.05], [0.70, 2.31], [0.60, 2.47], [0.53, 2.60], [0.57, 2.76], [0.60, 2.91], [0.72, 3.03], [0.75, 3.16], [0.73, 3.27], [0.87, 3.34], [1.10, 3.43], [1.20, 3.57], [1.38, 3.69], [1.64, 3.81], [2.01, 3.88]],
];

/** A rounded line through the traced points, moved `off` metres sideways. */
function smooth(line: [number, number][], off: number): T.Vector2[] {
  const curve = new T.CatmullRomCurve3(line.map(([s, y]) => new T.Vector3(s, y, 0)), false, 'centripetal'), n = line.length * 4;
  return Array.from({length: n + 1}, (_, i) => {
    const p = curve.getPoint(i / n), t = curve.getTangent(i / n), end = i === 0 || i === n;
    // the foot stays on the grass and the hair ends on one upright line
    return end ? new T.Vector2(i ? p.x : p.x + off, i ? p.y - off : 0) : new T.Vector2(p.x + t.y * off, Math.max(0.01, p.y - t.x * off));
  });
}

export function buildDeSchreeuwOosterpark(_w: number, _d: number, b: BuildingTools) {
  for (let i = 0; i + 1 < LINES.length; i++) {
    const front = smooth(LINES[i], i ? GAP / 2 : 0), back = smooth(LINES[i + 1], i + 2 < LINES.length ? -GAP / 2 : 0);
    const g = new T.ExtrudeGeometry(new T.Shape([...back, ...front.reverse()]), {depth: THICK, bevelEnabled: false});
    g.translate(0, 0, -THICK / 2).rotateY(Math.PI + HEADING);
    b.add(g, 'frame', 0, 0, 0);
  }
  // the small plate in the grass on the side of the path, with the title in raised letters
  const {box, lettering} = memorialFrame(b, 21);
  box(-0.5, 0, 1.3, 0.42, 0.02, 0.42, 'concrete');
  lettering('DE SCHREEUW', 0.03, 0.3, -0.5, 0.021, 1.3, 'up', 'frame', 0.004);
}
