import type {BuildingTools} from './cultural-builders';
import type {KioskDecal, KioskSpec} from '../../src/canalRecall/kiosks/kioskKit';
import {addKiosk} from './kiosk-kit-tools';
import footprints from './kiosk-stubbes-haring-footprints.json';

/**
 * Stubbe's Haring, on the Haarlemmersluis (Singel bridge 14): BAG standplaats 0363030011957763 (Singel 8 M, 6.0 x 3.0 m,
 * registered 2016), which carries OSM node 5203239222 "Stubbe's Haring" at its centroid. Kit variant `herring`, drawn
 * shut as every panorama shows it (03:46 captures): a white box of closed shutter panels (a white roller shutter on the
 * south-east end) under a low grey zinc hip roof, a white "STUBBE HARING" board on the ridge with a blue leaping fish at
 * each end.
 *
 * Detail pass (feedback 2203c245 "building needs detail", 2026-12-17): the serving side's counter panel, roller shutters
 * and two rolled-in awning cassettes, the north-west end's window with its roller box and the seamed lift-up shutter,
 * and fish-shaped finials (kit `shape: 'fish'`) instead of lozenges.
 *
 * Measured from Gemeente Amsterdam panoramas (CC BY 4.0), see kiosk-stubbes-haring-inventory.json:
 * recording_2025-06-16_03-46-32_01055 (east, 21 m) and _01048 (north-west, 11 m), artifacts/kiosks/stubbes/zoom.jpg.
 */
type Pts = [number, number][];
/** A painted stroke along `line` ([along, up] metres on the panel), `w` wide: one closed outline, so it never overlaps itself. */
const stroke = (role: KioskDecal['role'], line: Pts, w = 0.035): KioskDecal => {
  const side = (sg: number) => line.map(([x, y], k): [number, number] => {
    const [a, b] = [line[Math.max(0, k - 1)], line[Math.min(line.length - 1, k + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [x - sg * (b[1] - a[1]) / l * w / 2, y + sg * (b[0] - a[0]) / l * w / 2];
  });
  return outline(role, [...side(1), ...side(-1).reverse()]);
};
const outline = (role: KioskDecal['role'], pts: Pts, holes: Pts[] = []): KioskDecal => {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  const f = (p: [number, number]): [number, number] => [(p[0] - x0) / w, (p[1] - y0) / h];
  return {role, shape: 'outline', along: x0 + w / 2, bottom: y0, width: w, height: h, points: pts.map(f), holes: holes.map(o => o.map(f))};
};
/**
 * The closed back wall, painted over from end to end in the 2025 panorama (note 2203c245): fat red shapes above the seam and
 * thin tags round them. The red word is the one on the wall, redrawn as plain blocks in its size, place and colour; the tags
 * are made-up zigzags.
 */
const BACK_PAINT: KioskDecal[] = [
  outline('awning', [[-2.7, 1.98], [-2.42, 2.22], [-2.02, 2.26], [-1.86, 1.3], [-2.02, 1.04], [-2.42, 1.02]], [[[-2.32, 1.78], [-2.2, 1.78], [-2.16, 1.52], [-2.28, 1.52]]]),
  outline('awning', [[-1.72, 2.24], [-1.02, 2.2], [-0.94, 1.66], [-1.3, 1.44], [-1.36, 1.04], [-1.76, 1.08]], [[[-1.42, 1.94], [-1.28, 1.92], [-1.26, 1.72], [-1.4, 1.7]]]),
  outline('awning', [[-0.86, 2.12], [-0.12, 2.18], [-0.1, 1.76], [-0.42, 1.5], [-0.12, 1.4], [-0.14, 1.02], [-0.98, 1.04], [-0.94, 1.38], [-0.62, 1.66], [-0.84, 1.8]]),
  outline('awning', [[0.04, 2.22], [0.88, 2.24], [0.9, 1.88], [0.68, 1.76], [0.68, 1.5], [0.92, 1.38], [0.86, 1.02], [0.02, 1.04], [0.0, 1.4], [0.24, 1.52], [0.24, 1.76], [0.02, 1.86]]),
  outline('awning', [[1.04, 1.9], [1.3, 2.24], [1.78, 2.2], [1.82, 1.84], [1.46, 1.8], [1.4, 1.5], [1.86, 1.46], [1.88, 1.1], [1.36, 1.0], [1.06, 1.3]]),
  outline('awning', [[1.98, 2.24], [2.3, 2.22], [2.32, 1.8], [2.44, 1.8], [2.46, 2.2], [2.74, 2.18], [2.72, 1.02], [2.46, 1.02], [2.46, 1.42], [2.32, 1.42], [2.3, 1.02], [2.0, 1.04]]),
  stroke('vinylDark', [[0.35, 2.44], [0.4, 2.32], [0.5, 2.34], [0.56, 2.45], [0.64, 2.33], [0.72, 2.45], [0.82, 2.33], [0.94, 2.44], [1.1, 2.34], [1.3, 2.42], [1.7, 2.44], [2.1, 2.36]]),
  stroke('vinylDark', [[-2.4, 2.4], [-2.28, 2.32], [-2.18, 2.42], [-2.04, 2.33], [-1.9, 2.41], [-1.74, 2.33]], 0.03),
  stroke('vinylDark', [[0.8, 0.56], [0.94, 0.78], [1.08, 0.54], [1.2, 0.76], [1.32, 0.54], [1.46, 0.78], [1.62, 0.56], [1.9, 0.72]], 0.03),
  stroke('vinylDark', [[2.0, 0.5], [2.12, 0.68], [2.22, 0.5], [2.34, 0.68], [2.48, 0.5], [2.66, 0.62]], 0.03),
  stroke('vinylAccent', [[-2.5, 0.74], [-2.34, 0.52], [-2.2, 0.76], [-2.02, 0.54], [-1.86, 0.72]], 0.05),
];
const tag = (role: KioskDecal['role'], x: number, y: number, k: number, w = 0.04) => stroke(role, ([[-0.3, 0.1], [-0.18, -0.12], [-0.06, 0.14], [0.06, -0.1], [0.18, 0.12], [0.32, -0.06]] as Pts).map(([a, b]): [number, number] => [x + a * k, y + b * k]), w);

export const STUBBES: KioskSpec = {
  variant: 'herring', width: 5.7, depth: 2.75, wallHeight: 2.6, plinth: 0.1, post: 0.08, mullion: 0.05, frameDepth: 0.08,
  baseRail: 0.06, headRail: 0.08,
  faces: {
    // the south-west serving side: a closed panel to counter height, the white roller shutters above it, an awning
    // cassette (rolled in) over each at the eaves (TMX7316010203-003013_pano_0012_000013, 2023)
    front: {panels: [{kind: 'louvre', width: 1, louvreFrom: 0.95}, {kind: 'louvre', width: 1, louvreFrom: 0.95}]},
    back: {panels: [{kind: 'solid', width: 1, seams: [0.93], decals: BACK_PAINT}]},
    right: {panels: [{kind: 'louvre', width: 1, louvreFrom: 0}]},
    // the north-west end: a framed window with its roller box above (north-east half), a two-leaf lift-up shutter
    // with its seam at 1.2 m (b_20241121_1354_Track01_Sphere_00409, 2024); the glass stands 8 cm behind the panel face in a
    // lined reveal (window-sticker ratchet, lane stickers 2026-12-17)
    left: {panels: [{kind: 'solid', width: 0.45, window: {sill: 1.24, head: 2.22, inset: 0.1, box: 0.16, reveal: 0.08}, decals: [tag('vinylAccent', 0, 0.86, 1.3, 0.05), tag('vinylDark', 0.05, 0.46, 1.2)]}, {kind: 'solid', width: 0.55, seams: [1.2], decals: [tag('awning', -0.05, 2.2, 1.5, 0.07), tag('vinylAccent', 0, 1.82, 1.7, 0.08), tag('vinylDark', 0.05, 1.45, 1.4), tag('vinylAccent', -0.05, 0.95, 1.6, 0.06), tag('vinylDark', 0, 0.5, 1.8, 0.06)]}]},
  },
  cassettes: [-1.4, 1.4].map(along => ({face: 'front' as const, along, width: 2.6, top: 2.5, height: 0.17, proud: 0.2})),
  roof: {kind: 'hip', rise: 0.32, overhang: 0.12, eaveThickness: 0.08, ridge: 'width'},
  signs: [{face: 'front', along: 0.8, bottom: 2.98, width: 1.9, height: 0.45, proud: 0.06, mount: 'ridge',
    lettering: {text: 'STUBBE HARING', height: 0.17, bottom: 3.12, maxWidth: 1.7, flat: true},
    finials: {role: 'vinylAccent', width: 0.3, height: 0.55, leanDeg: 25, shape: 'fish', eyeRole: 'sign'}}],
};

export function buildKioskStubbesHaring(_w: number, _d: number, b: BuildingTools) {
  addKiosk(b, STUBBES, {centre: footprints.rect.centre as [number, number], frontBearing: footprints.rect.frontBearing}, {
    frame: 'stone', solid: 'stone', plinth: 'bronze', roof: 'copper', fascia: 'slate', sign: 'stone', lettering: 'gold', awning: 'pink', trim: 'stone', vinylDark: 'dark', vinylAccent: 'blue',
  });
}
