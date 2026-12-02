import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Acc, blockLetters} from './tier-kit';

/**
 * The free-standing screen colonnade between Kleine-Gartmanplantsoen and Max Euweplein (Zaanen Spanjers Architects,
 * 1991), whose frieze reads HOMO SAPIENS NON URINAT IN VENTUM. It stands in the 19.7 m gap between the pale building of
 * BAG pand 0363100012174384 (SE) and De Balie, BAG 0363100012168684 (NW), on their common front line (RD
 * 120682.20,486220.63 -> 120674.22,486238.60, front bearing 66.1 deg).
 *
 * Read from Gemeente Amsterdam panoramas (CC BY 4.0) rectified onto that line at 50 px/m
 * (artifacts/landmark-r6/fronts2/colonnade, tools/front-edge.ts): 2023-02-27 TMX7316010203-002985_pano_0003_000430
 * (obliquity 1 deg) and 2024-12-11 b_20241211_0954_Track09_Sphere_00068 (5 deg), cross-checked on 2022-04-22 and
 * 2025-07-14. Two frames agree within 0.2 m:
 * - seven columns, axes 2.68 m apart (u = 1.70 ... 17.80 m from the SE corner).
 * - an entablature 18.64 m long (u 0.45-19.1), with its cornice top at 11.9 m, its soffit at ~9.6 m and the
 *   inscription centred at ~10.9 m in letters ~0.44 m tall.
 * - one word per bay over six bays, with blocks over each column.
 * - square pedestals ~0.95 m wide to ~2.9 m, then plain round shafts with a simple capital.
 * Depth (1.0 m) and the shaft taper come from the Wikimedia Commons photos (2008, 2021, 2024; CC BY / CC BY-SA). No
 * photo pixels are used.
 *
 * Local frame: x along the colonnade (SE -> NW, the viewer's left -> right from the plantsoen), +z out to the
 * plantsoen, the frieze face at z = 0. It is turned to native east/south at the end. Lane landmark-r6-20261202.
 */
export const colonnade = {frontBearingDegrees: 66.06, anchor: [4.883325032619018, 52.362881944905155] as [number, number],
  bay: 2.683, half: 9.32, depth: 1.0, pedestalTop: 2.9, capitalTop: 9.6, architraveTop: 10.1, friezeTop: 11.4, top: 11.9,
  words: ['HOMO', 'SAPIENS', 'NON', 'URINAT', 'IN', 'VENTUM']};

export function buildHomoSapiensColonnade(b: BuildingTools) {
  const yaw = (180 - colonnade.frontBearingDegrees) * Math.PI / 180;
  const add: BuildingTools['add'] = (g, c, x = 0, y = 0, z = 0, a = 0) => { g.rotateY(a); g.translate(x, y, z); g.rotateY(yaw); b.add(g, c); };
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: Parameters<BuildingTools['add']>[1]) => add(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z);
  const cyl = (x: number, y: number, z: number, r0: number, r1: number, h: number, c: Parameters<BuildingTools['add']>[1]) => add(new T.CylinderGeometry(r1, r0, h, 18), c, x, y + h / 2, z);
  const {bay, half, depth, pedestalTop, capitalTop, architraveTop, friezeTop, top} = colonnade, zc = -depth / 2;
  for (let k = 0; k < 7; k++) {
    const x = (k - 3) * bay;
    box(x, 0, zc, 1.07, .18, 1.07, 'stone');                 // plinth
    box(x, .18, zc, .95, pedestalTop - .36, .95, 'stone');    // pedestal die
    box(x, pedestalTop - .18, zc, 1.03, .18, 1.03, 'stone');  // pedestal cap
    cyl(x, pedestalTop, zc, .4, .36, .16, 'stone');           // column base
    cyl(x, pedestalTop + .16, zc, .31, .26, capitalTop - pedestalTop - .16 - .55, 'stone'); // tapered shaft
    cyl(x, capitalTop - .55, zc, .29, .29, .08, 'stone');     // necking
    cyl(x, capitalTop - .47, zc, .29, .4, .22, 'stone');      // echinus
    box(x, capitalTop - .25, zc, .86, .25, .86, 'stone');     // abacus
    // the block over each column, through architrave and frieze, a little proud of the frieze
    box(x, capitalTop, zc + .03, .62, friezeTop - capitalTop, depth + .06, 'stone');
  }
  box(0, capitalTop, zc, half * 2, architraveTop - capitalTop, depth, 'stone');            // architrave
  box(0, architraveTop - .06, zc, half * 2, .06, depth + .04, 'stone');                      // fillet under the frieze
  box(0, architraveTop, zc, half * 2, friezeTop - architraveTop, depth, 'stone');           // frieze
  box(0, friezeTop, zc + .05, half * 2 + .1, .2, depth + .1, 'stone');                      // bed moulding
  box(0, friezeTop + .2, zc + .1, half * 2 + .2, top - friezeTop - .2, depth + .2, 'stone'); // cornice
  // The inscription: dark channel letters 1.5 cm proud of the frieze, one word per bay, narrowed to the photo's
  // letter proportions (SAPIENS spans ~1.76 m at ~0.44 m cap height).
  const px = .063, squeeze = .68;
  const letters: BuildingTools = {...b, add: (g, c, x = 0, y = 0, z = 0, a = 0) => { g.scale(squeeze, 1, 1); add(g, c, x, y, z, a); }};
  const acc = new Acc(letters), frame = {origin: [0, 0] as [number, number], tangent: [1, 0] as [number, number], n: [0, 1] as [number, number]};
  colonnade.words.forEach((word, i) => blockLetters(acc, frame, word, (i - 2.5) * bay / squeeze, 10.9 - 3.5 * px, .015, .03, px, 'dark'));
  acc.flush();
}
